import { use, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Color, DoubleSide, LinearSRGBColorSpace, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, type Group, type Material, type PointLight, type Texture } from 'three'
import type { Finish, LampId } from '../lib/products'
import { loadBake, ringLight, useStageLight, vertexLight, withBakedLight } from './bake'
import { DAGG, KUPA, STAM, UNIT_CANDELA, lampParts, type Slot } from './shapes/index.ts'
import { kelvinToColor } from './kelvin'
import { braid, brushed, lacquer, linen, tiled } from './surfaces'

/* ------------------------------------------------------------------
   How bright each lamp is. `candela` is the opal globe that is the
   light source in all three. The baked light on the room and on the
   lamp itself is scaled from it.
------------------------------------------------------------------- */
type Spec = {
  candela: number
  /** How bright the centre of the globe is drawn. Far below its true value, as in any photograph that keeps the room visible. */
  glass: number
  /** How bright the linen is drawn when lit from within. */
  fabric: number
  /** Height of the light source above the lamp's origin. */
  source: number
}

const SPEC: Record<LampId, Spec> = {
  dagg: { candela: 0.125, glass: 15, fabric: 0, source: DAGG.globeY },
  stam: { candela: 1.1, glass: 15, fabric: 1.5, source: STAM.bulbY },
  kupa: { candela: 1.5, glass: 15, fabric: 0, source: KUPA.bulbY },
}

/** Segments round a rolled rim, as built in shapes/lamps.ts. */
const RING_SEGMENTS = 96

const BRASS = new Color().setRGB(0.89, 0.72, 0.36, LinearSRGBColorSpace)
const PAINT = { metal: 0, rough: 0.5, bump: 0.07 }
const METAL = { metal: 1, rough: 0.3, bump: 0.14 }

export type LampProps = {
  id: LampId
  finish: Finish
  on: boolean
  kelvin: number
  /** Which channel of the room's baked light this lamp drives (1 to 3). */
  channel: number
  /** When set, power follows this value (0 to 1) instead of `on`. Used by the scroll-driven hero. */
  powerRef?: RefObject<number>
  reduced?: boolean
  position?: [number, number, number]
  /** Kupa only: distance from the lower rim up to the ceiling. */
  drop?: number
  onToggle?: () => void
}

function useLampRig({ id, finish, on, kelvin, channel, powerRef, reduced }: LampProps) {
  const { bake, stale } = useStageLight()
  // Only this lamp's own view is asked to redraw, not every view on the page.
  const invalidate = useThree((s) => s.invalidate)

  const mats = useMemo(() => {
    const coat = lacquer()
    const brass = brushed()
    // Only Stam has a linen shade; the other lamps do not pay for weaving it.
    const cloth = id === 'stam' ? linen() : null
    const owned: Texture[] = []
    const own = (t: Texture) => {
      owned.push(t)
      return t
    }
    const paintMaps = { normalMap: own(tiled(coat.normalMap, 14, 5)), roughnessMap: own(tiled(coat.roughnessMap, 2, 1)) }
    const brassMaps = { normalMap: own(tiled(brass.normalMap, 2, 3)), roughnessMap: own(tiled(brass.roughnessMap, 2, 3)) }

    const body = new MeshPhysicalMaterial({ ...paintMaps, normalScale: new Vector2(PAINT.bump, PAINT.bump), side: DoubleSide })

    // Opal glass: glossy on the outside, white-hot where you look into the middle of it and cooler toward its edge.
    const glass = new MeshPhysicalMaterial({ color: '#f3f0e8', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06, side: DoubleSide })
    glass.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= mix( 0.2, 1.0, pow( saturate( dot( normal, normalize( vViewPosition ) ) ), 2.0 ) );',
      )
    }
    glass.customProgramCacheKey = () => 'opal'

    const fabric = new MeshPhysicalMaterial({ color: '#d6cab4', roughness: 0.96, side: DoubleSide })
    if (cloth) {
      fabric.setValues({
        sheen: 0.35,
        sheenRoughness: 0.6,
        sheenColor: new Color('#efe6d6'),
        map: own(tiled(cloth.map, 30, 8)),
        normalMap: own(tiled(cloth.normalMap, 30, 8)),
        normalScale: new Vector2(0.9, 0.9),
        emissiveMap: cloth.glow,
      })
    }

    const cord = new MeshStandardMaterial({ color: '#2b2a28', roughness: 0.85, normalMap: own(tiled(braid().normalMap, 120, 2)), normalScale: new Vector2(0.8, 0.8) })
    const inner = new MeshStandardMaterial({ color: '#f1eee7', roughness: 0.7, side: DoubleSide })

    const slots: Partial<Record<Slot, Material>> = { body, glass, fabric, cord, inner }
    // Every part takes its diffuse light from the bake; the live light below only adds highlights.
    Object.values(slots).forEach((m) => withBakedLight(m, bake, 'vertex'))
    return { body, glass, fabric, slots, paintMaps, brassMaps, owned }
  }, [bake, id])

  useEffect(
    () => () => {
      Object.values(mats.slots).forEach((m) => m.dispose())
      mats.owned.forEach((t) => t.dispose())
    },
    [mats],
  )

  const source = useRef<PointLight>(null)

  const sim = useRef({
    power: powerRef ? (powerRef.current ?? 0) : on ? 1 : 0,
    kelvin,
    metal: finish.kind === 'brass' ? 1 : 0,
    colour: finish.kind === 'brass' ? BRASS.clone() : new Color(finish.hex),
    first: true,
  })
  const target = useMemo(() => new Color(), [])
  const light = useMemo(() => new Color(), [])
  const spec = SPEC[id]

  // A discrete change (switch, slider, colour) asks for a frame; the frame loop below keeps asking until it has settled.
  useEffect(() => {
    invalidate()
  }, [invalidate, on, kelvin, finish, reduced])

  // Leave the room dark behind us if the lamp is taken away.
  useEffect(
    () => () => {
      bake.value[channel].setScalar(0)
    },
    [bake, channel],
  )

  useFrame((_, delta) => {
    const s = sim.current
    const dt = Math.min(delta, 1 / 30)
    const instant = reduced || s.first
    let moving = s.first

    const powerTarget = powerRef ? (powerRef.current ?? 0) : on ? 1 : 0
    const kp = instant ? 1 : 1 - Math.exp(-dt * (powerTarget > s.power ? 7.5 : 5.5))
    if (Math.abs(powerTarget - s.power) > 0.0015) {
      s.power += (powerTarget - s.power) * kp
      moving = true
    } else s.power = powerTarget

    const kk = instant ? 1 : 1 - Math.exp(-dt * 10)
    if (Math.abs(kelvin - s.kelvin) > 2) {
      s.kelvin += (kelvin - s.kelvin) * kk
      moving = true
    } else s.kelvin = kelvin

    const brass = finish.kind === 'brass'
    if (brass) target.copy(BRASS)
    else target.set(finish.hex)
    const metalT = brass ? 1 : 0
    const kf = instant ? 1 : 1 - Math.exp(-dt * 9)
    const dc = Math.abs(target.r - s.colour.r) + Math.abs(target.g - s.colour.g) + Math.abs(target.b - s.colour.b)
    if (dc > 0.003 || Math.abs(metalT - s.metal) > 0.003) {
      s.colour.lerp(target, kf)
      s.metal += (metalT - s.metal) * kf
      moving = true
    } else {
      s.colour.copy(target)
      s.metal = metalT
    }
    s.first = false

    // Lacquer or brass: everything about the surface follows the same blend, and the fine texture changes over halfway.
    const m = s.metal
    const body = mats.body
    body.color.copy(s.colour)
    body.metalness = m
    body.roughness = PAINT.rough + (METAL.rough - PAINT.rough) * m
    const maps = m > 0.5 ? mats.brassMaps : mats.paintMaps
    if (body.normalMap !== maps.normalMap) {
      body.normalMap = maps.normalMap
      body.roughnessMap = maps.roughnessMap
      body.normalScale.setScalar(m > 0.5 ? METAL.bump : PAINT.bump)
    }

    // A filament-like response: light output lags a little behind the switch.
    const p = s.power * s.power * (3 - 2 * s.power)
    kelvinToColor(s.kelvin, light)

    mats.glass.emissive.copy(light)
    mats.glass.emissiveIntensity = p * spec.glass
    mats.fabric.emissive.copy(light)
    mats.fabric.emissiveIntensity = p * spec.fabric

    // This lamp's share of the baked light, on the room and on itself.
    bake.value[channel].copy(light).multiplyScalar((p * spec.candela) / UNIT_CANDELA[id])

    // The live light gives only the highlight of the source in what is near it.
    if (source.current) {
      source.current.color.copy(light)
      source.current.intensity = p * spec.candela
    }

    if (moving) {
      stale.current = true
      invalidate()
    }
  })

  return { mats, source }
}

function useTap(onToggle?: () => void) {
  return useMemo(() => {
    if (!onToggle) return {}
    return {
      onClick: (e: ThreeEvent<MouseEvent>) => {
        if (e.delta > 6) return
        e.stopPropagation()
        onToggle()
      },
    }
  }, [onToggle])
}

export function Lamp(props: LampProps) {
  const { id, drop, channel } = props
  const { room, lamps } = useStageLight()
  const baked = use(loadBake(room))
  const { mats, source } = useLampRig(props)
  const tap = useTap(props.onToggle)
  const group = useRef<Group>(null)

  const parts = useMemo(
    () =>
      lampParts(id, drop)
        .filter((p) => !p.hidden)
        .map((p) => {
          const light = baked.objects[`lamp${channel - 1}:${p.key}`]
          // A torus is built as rows of (segments + 1) vertices round the ring.
          return { ...p, geometry: vertexLight(p.geometry, p.ring ? ringLight(light, RING_SEGMENTS + 1) : light) }
        }),
    [id, drop, baked, channel],
  )
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts])

  useEffect(() => {
    const g = group.current
    if (!g) return
    lamps.add(g)
    return () => {
      lamps.delete(g)
    }
  }, [lamps])

  return (
    <group ref={group} position={props.position} {...tap}>
      {parts.map((p) => (
        <mesh key={p.key} geometry={p.geometry} material={mats.slots[p.slot]} />
      ))}
      <pointLight ref={source} position={[0, SPEC[id].source, 0]} decay={2} intensity={0} />
    </group>
  )
}
