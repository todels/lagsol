/* The four rooms: which lamps stand where, what receives baked light, the furniture and the small things. */
import { BoxGeometry, CylinderGeometry, PlaneGeometry, Vector3, type BufferGeometry } from 'three'
import type { RoomId } from '../../lib/light.ts'
import { BENCH_TOP, CEILING_Y, HALF_WIDTH, TABLE_TOP, WALL_Z } from './constants.ts'
import { arcPV, extrudePatch, lathePatch, planePatch, type PV } from './patches.ts'
import { arc, at, lathe, smooth, tube, v2 } from './turning.ts'
import type { Emit, Part, Patch, RoomDef } from './types.ts'

export const ROOM_IDS: RoomId[] = ['dagg', 'stam', 'kupa', 'trio']

const HALF = HALF_WIDTH
const BENCH = { top: BENCH_TOP, thick: 0.05, back: WALL_Z + 0.012, front: -0.74 }

function shell(): Part[] {
  const wall = (key: string, g: BufferGeometry, albedo: number, emit?: Emit): Part => ({ key, geometry: g, slot: 'none', albedo, emit, hidden: true })
  const x = 4.5
  const z = 5
  const depth = z - WALL_Z
  return [
    wall('back', at(new PlaneGeometry(2 * x, CEILING_Y), 0, CEILING_Y / 2, WALL_Z - 0.002), 0.62),
    wall('floor', at(new PlaneGeometry(2 * x, depth).rotateX(-Math.PI / 2), 0, -0.002, WALL_Z + depth / 2), 0.42),
    wall('ceiling', at(new PlaneGeometry(2 * x, depth).rotateX(Math.PI / 2), 0, CEILING_Y, WALL_Z + depth / 2), 0.8),
    wall('left', at(new PlaneGeometry(depth, CEILING_Y).rotateY(Math.PI / 2), -x, CEILING_Y / 2, WALL_Z + depth / 2), 0.62),
    wall('right', at(new PlaneGeometry(depth, CEILING_Y).rotateY(-Math.PI / 2), x, CEILING_Y / 2, WALL_Z + depth / 2), 0.62),
    wall('front', at(new PlaneGeometry(2 * x, CEILING_Y).rotateY(Math.PI), 0, CEILING_Y / 2, z), 0.5),
    // The window in the left wall, and the faint light of the rest of the home behind the camera.
    wall('window', at(new PlaneGeometry(2.0, 1.25).rotateY(Math.PI / 2), -x + 0.02, 1.6, 1.5), 0, { radiance: 1, toward: [0, 1.4, 1.2] }),
    wall('fill', at(new PlaneGeometry(8, 2.3).rotateY(Math.PI), 0, 1.25, z - 0.02), 0, { radiance: 0.1, toward: [0, 1.3, 0] }),
  ]
}

// Light maps are as fine as the closest view of each room needs, and no finer: they are most of what a visitor downloads.
const wallPatch = (texel: number) => planePatch('wall', 'wall', 0.62, new Vector3(-HALF, 0, WALL_Z), new Vector3(2 * HALF, 0, 0), new Vector3(0, CEILING_Y, 0), texel)
const ceilingPatch = () => planePatch('ceiling', 'wall', 0.8, new Vector3(-HALF, CEILING_Y, WALL_Z), new Vector3(2 * HALF, 0, 0), new Vector3(0, 0, 3.8), 0.07)
const floorPatch = (texel: number) => planePatch('floor', 'floor', 0.42, new Vector3(-HALF, 0, 2.6), new Vector3(2 * HALF, 0, 0), new Vector3(0, 0, WALL_Z - 2.6), texel)

function skirtPatch() {
  const z = WALL_Z + 0.014
  const verts: PV[] = [
    { a: z, b: 0, na: 1, nb: 0 },
    { a: z, b: 0.082, na: 1, nb: 0 },
    ...arcPV(z - 0.004, 0.082, 0.004, 0, 90, 4),
    { a: WALL_Z, b: 0.086, na: 0, nb: 1 },
  ]
  return extrudePatch('skirt', 'trim', 0.7, -HALF, HALF, verts, 0.016)
}

/** A long bench of ash fixed to the wall, with a shadow gap behind it. */
function benchPatches(x0: number, x1: number, ends: boolean, texel: number): Patch[] {
  const b = BENCH
  const r = 0.005
  const r2 = 0.003
  const under = b.top - b.thick
  const verts: PV[] = [
    { a: b.back, b: b.top, na: 0, nb: 1 },
    ...arcPV(b.front - r, b.top - r, r, 90, 0, 6),
    ...arcPV(b.front - r2, under + r2, r2, 0, -90, 4),
    { a: b.front - 0.04, b: under, na: 0, nb: -1 },
  ]
  const out = [extrudePatch('bench', 'wood', 0.5, x0, x1, verts, texel)]
  if (ends) {
    const d = b.front - b.back
    out.push(planePatch('bench-right', 'wood', 0.5, new Vector3(x1, under, b.front), new Vector3(0, 0, -d), new Vector3(0, b.thick, 0), 0.012))
    out.push(planePatch('bench-left', 'wood', 0.5, new Vector3(x0, under, b.back), new Vector3(0, 0, d), new Vector3(0, b.thick, 0), 0.012))
  }
  return out
}

function tablePatch(x: number, z: number): Patch {
  const R = 0.52
  const r = 0.006
  const verts: PV[] = [
    { a: 0, b: 0, na: 0, nb: 1 },
    ...arcPV(R - r, -r, r, 90, 0, 6),
    ...arcPV(R - r, -0.024 + r, r, 0, -90, 6),
    { a: R - 0.05, b: -0.024, na: 0, nb: -1 },
  ]
  return lathePatch('table', 'wood', 0.5, [x, TABLE_TOP, z], verts, 96, 44)
}

function tableLeg(x: number, z: number): Part[] {
  const column = [v2(0.034, 0.02), v2(0.03, 0.06), v2(0.027, 0.4), v2(0.027, 0.7), v2(0.06, 0.712), v2(0.06, TABLE_TOP - 0.024)]
  const foot = [v2(0, 0), v2(0.246, 0), ...arc(0.246, 0.004, 0.004, -90, 0), ...arc(0.246, 0.008, 0.004, 0, 90), v2(0.12, 0.016), v2(0.045, 0.022), v2(0, 0.022)]
  return [
    { key: 'table-column', geometry: at(lathe(column, 48), x, 0, z), slot: 'dark', albedo: 0.06 },
    { key: 'table-foot', geometry: at(lathe(foot, 96), x, 0, z), slot: 'dark', albedo: 0.06, solid: true },
  ]
}

function bowl(x: number, z: number): Part {
  const outside = smooth([v2(0.044, 0), v2(0.062, 0.006), v2(0.09, 0.026), v2(0.108, 0.05), v2(0.113, 0.062)], 24)
  const inside = smooth([v2(0.109, 0.0625), v2(0.104, 0.05), v2(0.086, 0.028), v2(0.058, 0.011), v2(0.03, 0.007)], 24)
  const pts = [v2(0, 0), ...outside, v2(0.1115, 0.0635), ...inside, v2(0, 0.007)]
  return { key: `bowl${x}`, geometry: at(lathe(pts, 96), x, TABLE_TOP, z), slot: 'ceramic', albedo: 0.5, solid: true }
}

function vase(x: number, z: number): Part {
  const outline = smooth([v2(0.034, 0), v2(0.05, 0.018), v2(0.058, 0.066), v2(0.051, 0.112), v2(0.031, 0.146), v2(0.0215, 0.164), v2(0.023, 0.18), v2(0.0275, 0.188)], 40)
  const pts = [v2(0, 0), ...outline, v2(0.0262, 0.1895), v2(0.0235, 0.1885), v2(0.0185, 0.172), v2(0.0185, 0.166), v2(0, 0.166)]
  return { key: `vase${x}`, geometry: at(lathe(pts, 96), x, BENCH.top, z), slot: 'ceramic', albedo: 0.5, solid: true }
}

/** Dagg's textile cable: off the back of the foot, across the bench, down the gap at the wall and into a socket under the bench. */
function daggCable(x: number, z: number): Part[] {
  const gap = WALL_Z + 0.006 - z
  const y = BENCH.top
  const sx = x + 0.069
  const pts: [number, number, number][] = [
    [x, y + 0.0075, z - 0.079],
    [x + 0.004, y + 0.0045, z - 0.1],
    [x + 0.022, y + 0.0032, z - 0.15],
    [x + 0.052, y + 0.0032, z - 0.2],
    [x + 0.066, y + 0.0032, z + gap + 0.03],
    [x + 0.068, y + 0.0034, z + gap + 0.009],
    [sx, y - 0.006, z + gap + 0.0005],
    [sx, y - 0.03, z + gap],
    [sx + 0.004, y - 0.16, z + gap + 0.001],
    [sx + 0.016, 0.44, z + gap + 0.004],
    [sx + 0.03, 0.33, z + gap + 0.012],
    [sx + 0.041, 0.262, z + gap + 0.044],
    [sx + 0.045, 0.222, z + gap + 0.062],
    [sx + 0.045, 0.204, z + gap + 0.058],
    [sx + 0.045, 0.2, z + gap + 0.04],
  ]
  const plug = new CylinderGeometry(0.0185, 0.0195, 0.034, 32).rotateX(Math.PI / 2)
  return [
    { key: `cable${x}`, geometry: tube(pts, 0.0029, 150), slot: 'cord', albedo: 0.25 },
    { key: `socket${x}`, geometry: at(new BoxGeometry(0.08, 0.08, 0.009), sx + 0.045, 0.2, WALL_Z + 0.0045), slot: 'trim', albedo: 0.7, solid: true },
    { key: `plug${x}`, geometry: at(plug, sx + 0.045, 0.2, WALL_Z + 0.026), slot: 'dark', albedo: 0.1, solid: true },
  ]
}

/** Stam's cable: along the floor to the wall, then along the skirting and out of the picture. */
function stamCable(x: number, z: number): Part[] {
  const wall = WALL_Z + 0.014 + 0.0033
  const y = 0.0032
  const pts: [number, number, number][] = [
    [x, 0.0075, z - 0.137],
    [x + 0.006, y + 0.001, z - 0.17],
    [x + 0.05, y, z - 0.27],
    [x + 0.16, y, z - 0.37],
    [x + 0.36, y, z - 0.4],
    [x + 0.6, y, z - 0.38],
    [x + 0.86, y, wall + 0.05],
    [x + 1.3, y, wall + 0.004],
    [x + 2.2, y, wall + 0.001],
    [x + 4.2, y, wall],
  ]
  // The foot switch sits on the cable a short step from the base.
  const sw = new CylinderGeometry(0.019, 0.021, 0.012, 40)
  sw.scale(1.75, 1, 1)
  sw.rotateY(-0.18)
  return [
    { key: `cable${x}`, geometry: tube(pts, 0.0031, 160), slot: 'cord', albedo: 0.25 },
    { key: `switch${x}`, geometry: at(sw, x + 0.36, 0.0062, z - 0.4), slot: 'dark', albedo: 0.1, solid: true },
  ]
}

const cache = new Map<RoomId, RoomDef>()

export function buildRoom(id: RoomId): RoomDef {
  const hit = cache.get(id)
  if (hit) return hit
  let def: RoomDef
  if (id === 'dagg') {
    def = {
      id,
      lamps: [{ id: 'dagg', position: [0, BENCH.top, -0.94] }],
      patches: [wallPatch(0.016), ceilingPatch(), floorPatch(0.06), skirtPatch(), ...benchPatches(-3.2, 3.2, false, 0.009)],
      props: [...daggCable(0, -0.94), vase(0.37, -1.0)],
      shell: shell(),
    }
  } else if (id === 'stam') {
    def = {
      id,
      lamps: [{ id: 'stam', position: [0, 0, -0.66] }],
      patches: [wallPatch(0.022), ceilingPatch(), floorPatch(0.034), skirtPatch()],
      props: stamCable(0, -0.66),
      shell: shell(),
    }
  } else if (id === 'kupa') {
    def = {
      id,
      lamps: [{ id: 'kupa', position: [0, 1.34, -0.42], drop: CEILING_Y - 1.34 }],
      patches: [wallPatch(0.022), ceilingPatch(), floorPatch(0.045), skirtPatch(), tablePatch(0, -0.42)],
      props: [...tableLeg(0, -0.42), bowl(-0.16, -0.36)],
      shell: shell(),
    }
  } else {
    def = {
      id,
      lamps: [
        { id: 'dagg', position: [-1.52, BENCH.top, -0.94] },
        { id: 'stam', position: [0.1, 0, -0.7] },
        { id: 'kupa', position: [1.8, 1.36, -0.45], drop: CEILING_Y - 1.36 },
      ],
      patches: [wallPatch(0.028), ceilingPatch(), floorPatch(0.045), skirtPatch(), ...benchPatches(-2.5, -0.78, true, 0.014), tablePatch(1.8, -0.45)],
      props: [...daggCable(-1.52, -0.94), vase(-2.08, -0.98), ...stamCable(0.1, -0.7), ...tableLeg(1.8, -0.45), bowl(1.66, -0.4)],
      shell: shell(),
    }
  }
  cache.set(id, def)
  return def
}
