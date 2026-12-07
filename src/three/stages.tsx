import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3, type PerspectiveCamera } from 'three'
import { KELVIN_DEFAULT, products, type Finish, type LampId } from '../lib/products'
import { Lamp } from './Lamp'
import { Orbit, UP_AXIS, type OrbitControls } from './Orbit'
import { BENCH_TOP, buildRoom } from './shapes/index.ts'
import { Stage } from './Stage'

/* ------------------------------------------------------------------
   The three 3D views of the site: the hero, the line-up and the
   product view. Each is a Stage with a room, its lamps and a camera.
------------------------------------------------------------------- */
const finishOf = (id: LampId, colour: number): Finish => products.find((p) => p.id === id)!.colours[colour].finish

/* ------------------------------------------------------------------
   Hero: Dagg on the ash bench at dusk. Scroll switches it on.
------------------------------------------------------------------- */
const HERO_FROM = new Vector3(-0.42, 0.985, 1.25)
const HERO_TO = new Vector3(-0.32, 0.955, 0.92)
const HERO_START: [number, number, number] = [HERO_FROM.x, HERO_FROM.y, HERO_FROM.z]
const HERO_LOOK: [number, number, number] = [-0.35, 0.93, -0.95]
const HERO_FOCUS: [number, number, number] = [0, BENCH_TOP + 0.2, -0.94]
const DAGG_PROBE: [number, number, number] = [0, BENCH_TOP + 0.26, -0.94]

type HeroLink = {
  progressRef: RefObject<number>
  wakeRef: RefObject<(() => void) | null>
  /** Set by the page when it has just been opened: go to the scroll position at once, without easing. */
  jumpRef: RefObject<boolean>
}

function HeroRig({ progressRef, wakeRef, jumpRef, powerRef, reduced }: HeroLink & { powerRef: RefObject<number>; reduced: boolean }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const invalidate = useThree((s) => s.invalidate)
  const eased = useRef(-1)
  // The page tells the scene when the scroll position has changed.
  useEffect(() => {
    wakeRef.current = () => invalidate()
    return () => {
      wakeRef.current = null
    }
  }, [wakeRef, invalidate])
  useFrame((_, delta) => {
    const target = reduced ? 1 : (progressRef.current ?? 0)
    if (eased.current < 0 || jumpRef.current) eased.current = target
    jumpRef.current = false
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

export function HeroStage({ progressRef, wakeRef, jumpRef, reduced, onReady }: HeroLink & { reduced: boolean; onReady?: () => void }) {
  const power = useRef(reduced ? 1 : 0)
  const lamp = buildRoom('dagg').lamps[0]
  return (
    <Stage room="dagg" fov={30} position={HERO_START} lookAt={HERO_LOOK} focus={HERO_FOCUS} blur={3} probe={DAGG_PROBE} onReady={onReady}>
      <HeroRig progressRef={progressRef} wakeRef={wakeRef} jumpRef={jumpRef} powerRef={power} reduced={reduced} />
      <Lamp id="dagg" channel={1} finish={finishOf('dagg', 0)} on kelvin={KELVIN_DEFAULT} powerRef={power} reduced={reduced} position={lamp.position} />
    </Stage>
  )
}

/* ------------------------------------------------------------------
   Line-up: all three lamps in one room. `active` lights one, null lights all.
------------------------------------------------------------------- */
const LINEUP_LOOK: [number, number, number] = [0.05, 1.02, -0.8]
const LINEUP_CAMERA: [number, number, number] = [-1.15, 1.2, 6.3]
const LINEUP_PROBE: [number, number, number] = [0.1, 1.15, -0.5]
const LINEUP_COLOUR: Record<LampId, number> = { dagg: 1, stam: 2, kupa: 1 }

export function LineupStage({ active, reduced, onReady }: { active: LampId | null; reduced: boolean; onReady?: () => void }) {
  const def = buildRoom('trio')
  return (
    <Stage room="trio" fov={21} position={LINEUP_CAMERA} lookAt={LINEUP_LOOK} focus={LINEUP_LOOK} blur={0} probe={LINEUP_PROBE} onReady={onReady}>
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
  const lamp = buildRoom(id).lamps[0]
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
    // The controls notice the move and ask for the redraw themselves.
    c.update()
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
      {/* The stage stays when the lamp changes: only what is in the room is exchanged. */}
      <Stage room={id} fov={shot.fov} position={shot.camera} lookAt={shot.target} focus={centre} blur={id === 'dagg' ? 2.6 : 1.6} probe={centre} onReady={onReady}>
        <Lamp key={id} id={id} channel={1} finish={finish} on={on} kelvin={kelvin} reduced={reduced} position={lamp.position} drop={lamp.drop} onToggle={onToggle} />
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
