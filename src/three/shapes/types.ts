/* Types shared by everything that describes the lamps and the rooms. */
import type { BufferGeometry, Vector3 } from 'three'
import type { RoomId } from '../../lib/light.ts'
import type { LampId } from '../../lib/products.ts'

export type Slot =
  | 'body'
  | 'inner'
  | 'glass'
  | 'fabric'
  | 'cord'
  | 'dark'
  | 'ceramic'
  | 'wall'
  | 'floor'
  | 'wood'
  | 'trim'
  | 'none'

/** Light leaving a surface, for the bake. One side only: the side facing away from, or toward, a point. */
export type Emit = { radiance: number; away?: [number, number, number]; toward?: [number, number, number] }

export type Part = {
  key: string
  geometry: BufferGeometry
  slot: Slot
  /** Diffuse reflectance used when light bounces off this part in the bake. */
  albedo: number
  emit?: Emit
  /** Lets light through in the bake (the glass around a light source). */
  ghost?: boolean
  /** Only exists for the bake, never drawn. */
  hidden?: boolean
  /** A closed volume. Light-map texels that end up inside one are filled in from their neighbours. */
  solid?: boolean
  /** A thin ring (a rolled rim). Half of it sits inside the wall it finishes, in the dark; the site gives each cross-section the light of its brightest side. */
  ring?: boolean
  /** A white surface right next to a light source. The bake works out how bright the source makes it and treats it as a light source too. */
  reflector?: boolean
}

/** A surface that receives baked light, described as a function so the bake and the mesh agree exactly. */
export type Patch = {
  id: string
  slot: Slot
  albedo: number
  cols: number
  rows: number
  /** u repeats (a surface of revolution). */
  wrapU?: boolean
  uStops: number[]
  vStops: number[]
  at: (u: number, v: number, p: Vector3, n: Vector3) => void
  /** Material coordinates in metres. */
  tex: (u: number, v: number) => [number, number]
}

export type Placement = { id: LampId; position: [number, number, number]; drop?: number }

export type RoomDef = {
  id: RoomId
  /** Lamp n lights channel n + 1 of the light maps. Channel 0 is the dusk from the window. */
  lamps: Placement[]
  patches: Patch[]
  props: Part[]
  /** The rest of the room, for the bake only. */
  shell: Part[]
}
