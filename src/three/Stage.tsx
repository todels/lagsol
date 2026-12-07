import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, BrightnessContrast, DepthOfField, EffectComposer, N8AO, Noise, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'
import { Color, Vector3, type PerspectiveCamera } from 'three'
import type { RoomId } from '../lib/light'
import { StageLight, type StageLightValue } from './bake'
import { DUSK } from './dusk'
import { Reflections } from './Reflections'
import { Room } from './Room'

/* ------------------------------------------------------------------
   Stage: one canvas with the shared look. Renders on demand only.

   The picture is exposed like a photograph taken at dusk: the window
   gives a little cool light, and a lamp that is on is by far the
   brightest thing in the room.
------------------------------------------------------------------- */
const MAX_DPR = 1.5
/** The most pixels a view is drawn with. Above this the picture is drawn smaller and scaled up: a large or dense screen would otherwise cost several times more per frame for a difference that is hard to see. */
const PIXEL_BUDGET = 2.3e6

function pixelRatio(low: boolean) {
  const fits = Math.sqrt((low ? 1.3e6 : PIXEL_BUDGET) / (window.innerWidth * window.innerHeight))
  return Math.max(0.7, Math.min(low ? 1 : MAX_DPR, window.devicePixelRatio || 1, fits))
}

type StageProps = {
  room: RoomId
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

/** Reports that a finished picture is on screen. Mounted beside the room, so it waits for the baked light. */
function FirstFrames({ onReady }: { onReady?: () => void }) {
  const invalidate = useThree((s) => s.invalidate)
  const n = useRef(0)
  useEffect(() => {
    invalidate()
  }, [invalidate])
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

/** Puts the camera where the view wants it. A stage outlives a change of room, so this follows its props. */
function Lens({ fov, position, lookAt }: { fov: number; position: [number, number, number]; lookAt: [number, number, number] }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    camera.position.set(...position)
    camera.fov = fov
    camera.updateProjectionMatrix()
    camera.lookAt(...lookAt)
    invalidate()
  }, [camera, invalidate, fov, position, lookAt])
  return null
}

const RESIZE = { scroll: false, debounce: 0 }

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

export function Stage({ room, children, fov, position, lookAt, focus, blur = 2.4, probe, onReady, className }: StageProps) {
  const [low, setLow] = useState(slowGraphics)
  const dpr = pixelRatio(low)
  const goLow = useCallback(() => setLow(true), [])
  const light = useMemo<StageLightValue>(
    () => ({ bake: { value: [DUSK.clone(), new Color(0, 0, 0), new Color(0, 0, 0), new Color(0, 0, 0)] }, room, lamps: new Set(), stale: { current: true } }),
    [room],
  )
  const focusAt = useMemo(() => new Vector3(...focus), [focus])

  return (
    <Canvas
      className={className}
      flat
      frameloop="demand"
      dpr={dpr}
      // The view takes a new size the moment its element does. The default waits until scrolling has stopped, which leaves a view that is moved into the page mid-scroll at the size it was parked at.
      resize={RESIZE}
      gl={{ antialias: false, stencil: false, powerPreference: 'high-performance' }}
      camera={{ fov, near: 0.1, far: 40, position }}
    >
      <color attach="background" args={['#07080a']} />
      <StageLight.Provider value={light}>
        <Lens fov={fov} position={position} lookAt={lookAt} />
        <Suspense fallback={null}>
          <Room room={room} />
          {children}
          <Reflections probe={probe} />
          <FirstFrames key={room} onReady={onReady} />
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
