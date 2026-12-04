import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { Canvas, invalidate, useFrame, useThree } from '@react-three/fiber'
import { Bloom, BrightnessContrast, DepthOfField, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import { Color, CubeCamera, HalfFloatType, SRGBColorSpace, Vector3, WebGLCubeRenderTarget, type Object3D, type PerspectiveCamera } from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { KELVIN_DEFAULT, products, type Finish, type LampId } from '../lib/products'
import { StageLight, useStageLight, type StageLightValue } from './bake'
import { Lamp } from './Lamp'
import { Set as Room } from './Set'
import { BENCH_TOP, CEILING_Y, buildScene, type SceneId } from './shapes'

/* ------------------------------------------------------------------
   Stage: one canvas with the shared look. Renders on demand only.

   The picture is exposed like a photograph taken at dusk: the window
   gives a little cool light, and a lamp that is on is by far the
   brightest thing in the room.
------------------------------------------------------------------- */
const MAX_DPR = 1.5

/** The dusk: colour and strength of the baked window light. */
const DUSK = new Color().setRGB(0.77, 0.83, 0.95, SRGBColorSpace).multiplyScalar(3.7)

type StageProps = {
  scene: SceneId
  children: ReactNode
  fov: number
  position: [number, number, number]
  lookAt: [number, number, number]
  /** Where the lens is focused, and how strongly what is nearer or farther blurs. */
  focus: [number, number, number]
  blur?: number
  /** Where the room is captured from for reflections: at the lamp. */
  probe: [number, number, number]
  onReady?: () => void
  className?: string
}

/**
 * Reflections. The room is captured into a cube map from where the lamp stands, with the lamp itself
 * out of the picture, each time the light changes. Brass, glass and lacquer then reflect the actual
 * room: the window with its bars, the wall the lamp lights, the bench under it.
 */
function Reflections({ probe }: { probe: [number, number, number] }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const { lamps, stale } = useStageLight()
  const rig = useMemo(() => {
    const target = new WebGLCubeRenderTarget(256, { type: HalfFloatType })
    const camera = new CubeCamera(0.05, 30, target)
    // Layer 1 holds what only the reflections see: the window and the far walls.
    camera.layers.enable(1)
    return { target, camera }
  }, [])
  const run = useRef({ tick: 0, owed: true })

  useEffect(() => {
    scene.environment = rig.target.texture
    return () => {
      scene.environment = null
      rig.target.dispose()
    }
  }, [scene, rig])

  const capture = () => {
    const hidden: Object3D[] = []
    lamps.forEach((lamp) => {
      if (lamp.visible) {
        lamp.visible = false
        hidden.push(lamp)
      }
    })
    rig.camera.position.set(...probe)
    rig.camera.update(gl, scene)
    hidden.forEach((lamp) => (lamp.visible = true))
    rig.target.texture.needsPMREMUpdate = true
  }

  useFrame(() => {
    const r = run.current
    if (stale.current) {
      // While a lamp is fading, every third frame is enough.
      if (r.tick % 3 === 0) capture()
      r.tick += 1
      r.owed = true
      stale.current = false
      invalidate()
    } else if (r.owed) {
      capture()
      r.owed = false
      r.tick = 0
    }
  })

  const pane = DUSK
  const dim = useMemo(() => DUSK.clone().multiplyScalar(0.02), [])
  // The lit rest of the home behind the camera, as a photographer's soft card: it is what gives lacquer and brass their sheen.
  const card = useMemo(() => new Color().setRGB(1, 0.93, 0.84, SRGBColorSpace).multiplyScalar(0.6), [])
  const x = 4.5
  return (
    <group>
      {/* Four panes of dusk sky in the left wall. */}
      {[
        [1.27, 0.97],
        [1.27, 2.03],
        [1.93, 0.97],
        [1.93, 2.03],
      ].map(([y, z]) => (
        <mesh key={`${y}${z}`} layers={1} position={[-x + 0.02, y, z]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[0.92, 0.56]} />
          <meshBasicMaterial color={pane} toneMapped={false} />
        </mesh>
      ))}
      <mesh layers={1} position={[-x, CEILING_Y / 2, 1.9]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[6.2, CEILING_Y]} />
        <meshBasicMaterial color={dim} toneMapped={false} />
      </mesh>
      <mesh layers={1} position={[x, CEILING_Y / 2, 1.9]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[6.2, CEILING_Y]} />
        <meshBasicMaterial color={dim} toneMapped={false} />
      </mesh>
      <mesh layers={1} position={[0.6, 1.5, 4.9]} rotation-y={Math.PI}>
        <planeGeometry args={[3.4, 1.7]} />
        <meshBasicMaterial color={card} toneMapped={false} />
      </mesh>
      <mesh layers={1} position={[0, CEILING_Y / 2, 5]} rotation-y={Math.PI}>
        <planeGeometry args={[2 * x, CEILING_Y]} />
        <meshBasicMaterial color={dim} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Reports that a finished picture is on screen. Mounted beside the room, so it waits for the baked light. */
function FirstFrames({ onReady }: { onReady?: () => void }) {
  const n = useRef(0)
  useEffect(() => {
    invalidate()
  }, [])
  useFrame(() => {
    if (n.current > 5) return
    n.current += 1
    if (n.current === 4) onReady?.()
    invalidate()
  })
  return null
}

/** Watches frame time while the picture is actually animating and steps quality down once if the machine struggles. */
function Governor({ onLow }: { onLow: () => void }) {
  const run = useRef({ frames: 0, time: 0, done: false })
  useFrame((_, delta) => {
    const r = run.current
    if (r.done) return
    if (delta > 0.12) {
      r.frames = 0
      r.time = 0
      return
    }
    r.frames += 1
    r.time += delta
    if (r.frames >= 50) {
      if (r.time / r.frames > 1 / 40) {
        r.done = true
        onLow()
      }
      r.frames = 0
      r.time = 0
    }
  })
  return null
}

function Look({ lookAt }: { lookAt: [number, number, number] }) {
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    camera.lookAt(...lookAt)
    invalidate()
  }, [camera, lookAt])
  return null
}

let slow: boolean | undefined

/**
 * Integrated Intel graphics and software renderers start without depth of field, ambient occlusion
 * and multisampling, at pixel ratio 1. Everything else starts with them and is stepped down only if
 * frames turn out slow.
 */
function slowGraphics() {
  if (slow !== undefined) return slow
  slow = false
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return (slow = true)
    let name = String(gl.getParameter(gl.RENDERER))
    // Chromium only names the card through this extension. Firefox names it above, and warns if the extension is asked for.
    if (!/intel|apple|nvidia|amd|radeon|adreno|mali|llvmpipe|swiftshader/i.test(name)) {
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    slow = /swiftshader|llvmpipe|software|basic render/i.test(name) || (/intel/i.test(name) && !/arc/i.test(name))
  } catch {
    slow = false
  }
  return slow
}

function Stage({ scene, children, fov, position, lookAt, focus, blur = 2.4, probe, onReady, className }: StageProps) {
  const [low, setLow] = useState(slowGraphics)
  const dpr = low ? 1 : Math.min(window.devicePixelRatio || 1, MAX_DPR)
  const goLow = useCallback(() => setLow(true), [])
  const light = useMemo<StageLightValue>(
    () => ({ bake: { value: [DUSK.clone(), new Color(0, 0, 0), new Color(0, 0, 0), new Color(0, 0, 0)] }, scene, lamps: new Set(), stale: { current: true } }),
    [scene],
  )
  const focusAt = useMemo(() => new Vector3(...focus), [focus])

  return (
    <Canvas
      className={className}
      flat
      frameloop="demand"
      dpr={dpr}
      gl={{ antialias: false, stencil: false, powerPreference: 'high-performance' }}
      camera={{ fov, near: 0.1, far: 40, position }}
    >
      <color attach="background" args={['#07080a']} />
      <StageLight.Provider value={light}>
        <Look lookAt={lookAt} />
        <Suspense fallback={null}>
          <Room scene={scene} />
          {children}
          <Reflections probe={probe} />
          <FirstFrames onReady={onReady} />
        </Suspense>
      </StageLight.Provider>
      <EffectComposer multisampling={low ? 0 : 4} enableNormalPass={false}>
        {!low && <N8AO halfRes quality="medium" aoRadius={0.12} distanceFalloff={0.5} intensity={2} />}
        {!low && blur > 0 && <DepthOfField target={focusAt} worldFocusRange={0.55} bokehScale={blur} />}
        <Bloom mipmapBlur luminanceThreshold={1.6} luminanceSmoothing={0.6} intensity={0.75} radius={0.86} levels={8} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <BrightnessContrast brightness={0} contrast={0.1} />
        <Vignette offset={0.18} darkness={0.34} />
        <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.06} />
      </EffectComposer>
      <Governor onLow={goLow} />
    </Canvas>
  )
}

const finishOf = (id: LampId, colour: number): Finish => products.find((p) => p.id === id)!.colours[colour].finish

/* ------------------------------------------------------------------
   Hero: Dagg on the ash bench at dusk. Scroll switches it on.
------------------------------------------------------------------- */
const HERO_FROM = new Vector3(-0.42, 0.985, 1.25)
const HERO_TO = new Vector3(-0.32, 0.955, 0.92)
const HERO_LOOK: [number, number, number] = [-0.35, 0.93, -0.95]
const HERO_FOCUS: [number, number, number] = [0, BENCH_TOP + 0.2, -0.94]
const DAGG_PROBE: [number, number, number] = [0, BENCH_TOP + 0.26, -0.94]

function HeroRig({ progressRef, wakeRef, powerRef, reduced }: { progressRef: RefObject<number>; wakeRef: RefObject<(() => void) | null>; powerRef: RefObject<number>; reduced: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const eased = useRef(-1)
  // The page tells the scene when the scroll position has changed.
  useEffect(() => {
    wakeRef.current = () => invalidate()
    return () => {
      wakeRef.current = null
    }
  }, [wakeRef])
  useFrame((_, delta) => {
    const target = reduced ? 1 : (progressRef.current ?? 0)
    if (eased.current < 0) eased.current = target
    const diff = target - eased.current
    if (Math.abs(diff) > 0.0005) {
      eased.current += diff * (1 - Math.exp(-Math.min(delta, 1 / 30) * 6))
      invalidate()
    } else eased.current = target
    const p = eased.current
    // The frame opens first (see the page), then the lamp comes on; the camera keeps easing in to the end.
    const sw = Math.min(1, Math.max(0, (p - 0.24) / 0.4))
    powerRef.current = reduced ? 1 : sw
    const move = reduced ? 0.6 : p * p * (3 - 2 * p)
    camera.position.lerpVectors(HERO_FROM, HERO_TO, move)
    camera.lookAt(HERO_LOOK[0], HERO_LOOK[1], HERO_LOOK[2])
  })
  return null
}

export function HeroStage({ progressRef, wakeRef, reduced, onReady }: { progressRef: RefObject<number>; wakeRef: RefObject<(() => void) | null>; reduced: boolean; onReady?: () => void }) {
  const power = useRef(reduced ? 1 : 0)
  const lamp = buildScene('dagg').lamps[0]
  return (
    <Stage scene="dagg" fov={30} position={[HERO_FROM.x, HERO_FROM.y, HERO_FROM.z]} lookAt={HERO_LOOK} focus={HERO_FOCUS} blur={3} probe={DAGG_PROBE} onReady={onReady}>
      <HeroRig progressRef={progressRef} wakeRef={wakeRef} powerRef={power} reduced={reduced} />
      <Lamp id="dagg" channel={1} finish={finishOf('dagg', 0)} on kelvin={KELVIN_DEFAULT} powerRef={power} reduced={reduced} position={lamp.position} />
    </Stage>
  )
}

/* ------------------------------------------------------------------
   Line-up: all three lamps in one room. `active` lights one, null lights all.
------------------------------------------------------------------- */
const LINEUP_LOOK: [number, number, number] = [0.05, 1.02, -0.8]
const LINEUP_COLOUR: Record<LampId, number> = { dagg: 1, stam: 2, kupa: 1 }

export function LineupStage({ active, reduced, onReady }: { active: LampId | null; reduced: boolean; onReady?: () => void }) {
  const def = buildScene('trio')
  return (
    <Stage scene="trio" fov={21} position={[-1.15, 1.2, 6.3]} lookAt={LINEUP_LOOK} focus={LINEUP_LOOK} blur={0} probe={[0.1, 1.15, -0.5]} onReady={onReady}>
      {def.lamps.map((lamp, i) => (
        <Lamp
          key={lamp.id}
          id={lamp.id}
          channel={i + 1}
          finish={finishOf(lamp.id, LINEUP_COLOUR[lamp.id])}
          on={active === null || active === lamp.id}
          kelvin={KELVIN_DEFAULT}
          reduced={reduced}
          position={lamp.position}
          drop={lamp.drop}
        />
      ))}
    </Stage>
  )
}

/* ------------------------------------------------------------------
   Product: one lamp, drag to turn the view around it.
------------------------------------------------------------------- */
const UP_AXIS = new Vector3(0, 1, 0)

type OrbitProps = {
  controlsRef: RefObject<OrbitControls | null>
  target: [number, number, number]
  damping: boolean
  azimuth: [number, number]
  polar: [number, number]
  onStart: () => void
  onEnd: () => void
}

/** Drag to turn the view about the lamp: no pan, no zoom, limits in both directions, and a soft stop. */
function Orbit({ controlsRef, target, damping, azimuth, polar, onStart, onEnd }: OrbitProps) {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const handlers = useRef({ onStart, onEnd })
  handlers.current = { onStart, onEnd }

  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.target.set(...target)
    c.enablePan = false
    c.enableZoom = false
    c.enableDamping = damping
    c.dampingFactor = 0.075
    c.rotateSpeed = 0.55
    c.minAzimuthAngle = azimuth[0]
    c.maxAzimuthAngle = azimuth[1]
    c.minPolarAngle = polar[0]
    c.maxPolarAngle = polar[1]
    const change = () => invalidate()
    const start = () => handlers.current.onStart()
    const end = () => handlers.current.onEnd()
    c.addEventListener('change', change)
    c.addEventListener('start', start)
    c.addEventListener('end', end)
    c.update()
    controlsRef.current = c
    return () => {
      c.removeEventListener('change', change)
      c.removeEventListener('start', start)
      c.removeEventListener('end', end)
      c.dispose()
      controlsRef.current = null
    }
  }, [camera, gl, target, damping, azimuth, polar, controlsRef])

  // With damping the view keeps gliding after the pointer lets go; each step asks for the next frame until it has stopped.
  useFrame(() => {
    const c = controlsRef.current
    if (c?.enableDamping) c.update()
  }, -1)
  return null
}

type Shot = {
  target: [number, number, number]
  camera: [number, number, number]
  fov: number
  /** Height above the lamp's origin where the lens is focused and the reflections are captured. */
  centre: number
}

const SHOTS: Record<LampId, Shot> = {
  dagg: { target: [0.1, BENCH_TOP + 0.185, -0.94], camera: [0.54, 0.99, 0.72], fov: 25, centre: 0.26 },
  stam: { target: [0, 0.74, -0.66], camera: [0.9, 0.86, 3.25], fov: 27, centre: 1.2 },
  kupa: { target: [0, 1.07, -0.42], camera: [0.7, 1.16, 2.5], fov: 27, centre: 0.1 },
}

export type ProductStageProps = {
  id: LampId
  finish: Finish
  on: boolean
  kelvin: number
  reduced: boolean
  label: string
  onToggle: () => void
  onReady?: () => void
  onInteract?: () => void
}

export function ProductStage({ id, finish, on, kelvin, reduced, label, onToggle, onReady, onInteract }: ProductStageProps) {
  const controls = useRef<OrbitControls | null>(null)
  const shot = SHOTS[id]
  const lamp = buildScene(id).lamps[0]
  const centre = useMemo<[number, number, number]>(() => [lamp.position[0], lamp.position[1] + shot.centre, lamp.position[2]], [lamp, shot])
  const [grabbing, setGrabbing] = useState(false)

  // Keep the camera on the room side of the wall: limits are measured from the starting angle.
  const limits = useMemo(() => {
    const dx = shot.camera[0] - shot.target[0]
    const dz = shot.camera[2] - shot.target[2]
    const dy = shot.camera[1] - shot.target[1]
    const azimuth = Math.atan2(dx, dz)
    const polar = Math.acos(dy / Math.hypot(dx, dy, dz))
    return {
      azimuth: [azimuth - 0.85, azimuth + 0.6] as [number, number],
      polar: [Math.max(0.9, polar - 0.32), Math.min(1.62, polar + 0.2)] as [number, number],
    }
  }, [shot])

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const c = controls.current
    if (!c) return
    const step = e.key === 'ArrowLeft' ? 0.16 : e.key === 'ArrowRight' ? -0.16 : 0
    if (!step) return
    e.preventDefault()
    // Turn the camera about the vertical axis through the target, within the same limits as the drag.
    const from = c.getAzimuthalAngle()
    const to = Math.min(Math.max(from + step, c.minAzimuthAngle), c.maxAzimuthAngle)
    c.object.position.sub(c.target).applyAxisAngle(UP_AXIS, to - from).add(c.target)
    c.update()
    invalidate()
    onInteract?.()
  }

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={label}
      onKeyDown={onKey}
      className="on-natt absolute inset-0 outline-offset-[-6px]"
      style={{ cursor: grabbing ? 'grabbing' : 'grab', touchAction: 'pan-y' }}
    >
      <Stage key={id} scene={id} fov={shot.fov} position={shot.camera} lookAt={shot.target} focus={centre} blur={id === 'dagg' ? 2.6 : 1.6} probe={centre} onReady={onReady}>
        <Lamp id={id} channel={1} finish={finish} on={on} kelvin={kelvin} reduced={reduced} position={lamp.position} drop={lamp.drop} onToggle={onToggle} />
        <Orbit
          controlsRef={controls}
          target={shot.target}
          damping={!reduced}
          azimuth={limits.azimuth}
          polar={limits.polar}
          onStart={() => {
            setGrabbing(true)
            onInteract?.()
          }}
          onEnd={() => setGrabbing(false)}
        />
      </Stage>
    </div>
  )
}
