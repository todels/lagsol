/* ------------------------------------------------------------------
   Shapes and scene layout, in metres.

   This file is plain geometry with no React in it. It is read twice:
   by the site, which draws it, and by scripts/bake.mjs, which traces
   light through exactly the same triangles and writes the light maps
   in public/ljus. Change a measure here and run `npm run bake`.
------------------------------------------------------------------- */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  PlaneGeometry,
  SphereGeometry,
  SplineCurve,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import type { LampId } from '../lib/products'

export const WALL_Z = -1.2
export const CEILING_Y = 2.5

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

/* ------------------------------------------------------------------
   Small helpers
------------------------------------------------------------------- */
const v2 = (r: number, y: number) => new Vector2(Math.max(r, 1e-4), y)

/** Circle arc in the profile plane, angles in degrees. */
function arc(cx: number, cy: number, r: number, from: number, to: number, steps = 6) {
  const pts: Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    pts.push(v2(cx + r * Math.cos(a), cy + r * Math.sin(a)))
  }
  return pts
}

/** A dome with a soft shoulder: a superellipse from the rim up to the crown. */
function dome(rx: number, ry: number, y0: number, power: number, steps: number) {
  const pts: Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    // More points near the rim and the crown, where the curve turns fastest.
    const s = i / steps
    const t = (s * s * (3 - 2 * s) * Math.PI) / 2
    pts.push(v2(rx * Math.pow(Math.cos(t), 2 / power), y0 + ry * Math.pow(Math.sin(t), 2 / power)))
  }
  return pts
}

const smooth = (pts: Vector2[], n: number) => new SplineCurve(pts).getPoints(n).map((p) => v2(p.x, p.y))

const lathe = (pts: Vector2[], seg = 96) => new LatheGeometry(pts, seg)

function at<T extends BufferGeometry>(g: T, x: number, y: number, z: number) {
  g.translate(x, y, z)
  return g
}

/** Turns a surface to face the other way: for the inside of a shade. */
function inward<T extends BufferGeometry>(g: T) {
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  const idx = g.index!
  for (let i = 0; i < idx.count; i += 3) {
    const b = idx.getX(i + 1)
    idx.setX(i + 1, idx.getX(i + 2))
    idx.setX(i + 2, b)
  }
  return g
}

function tube(points: [number, number, number][], radius: number, segments: number) {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(p[0], p[1], p[2])),
    false,
    'centripetal',
  )
  return new TubeGeometry(curve, segments, radius, 10, false)
}

/* ------------------------------------------------------------------
   Lamps. Origin: Dagg and Stam stand on it, Kupa hangs with its lower
   rim on it.
------------------------------------------------------------------- */
export const DAGG = { globeY: 0.236, globeR: 0.052, rimY: 0.276, rimR: 0.14 }
export const STAM = { shadeY: 1.364, shadeH: 0.27, topR: 0.165, bottomR: 0.18, bulbY: 1.374, bulbR: 0.045 }
export const KUPA = { rimR: 0.16, bulbY: 0.192, bulbR: 0.036, capY: 0.314 }

/** Candela for one unit of radiance from each lamp's light source, an opal globe in all three. */
export const UNIT_CANDELA: Record<LampId, number> = {
  dagg: Math.PI * DAGG.globeR * DAGG.globeR,
  stam: Math.PI * STAM.bulbR * STAM.bulbR,
  kupa: Math.PI * KUPA.bulbR * KUPA.bulbR,
}

function daggParts(): Part[] {
  const g = DAGG
  const foot = [
    v2(0, 0),
    v2(0.077, 0),
    ...arc(0.077, 0.003, 0.003, -90, 0),
    ...arc(0.077, 0.011, 0.003, 0, 90),
    v2(0.05, 0.0158),
    v2(0.03, 0.018),
    v2(0.018, 0.021),
    v2(0.0125, 0.026),
    v2(0.0118, 0.034),
    v2(0.0085, 0.036),
    v2(0, 0.036),
  ]
  const cup = [v2(0, 0.17), v2(0.0075, 0.17), v2(0.011, 0.173), v2(0.019, 0.181), v2(0.0235, 0.187), v2(0.0235, 0.19), v2(0.0215, 0.19), v2(0, 0.186)]
  const collar = [v2(0.0275, 0.2805), v2(0.0275, 0.286), v2(0.02, 0.291), v2(0.0075, 0.2935), v2(0.0055, 0.296), v2(0.0055, 0.371), v2(0, 0.371)]
  const finial = [v2(0, 0.371), v2(0.009, 0.371), v2(0.0105, 0.373), v2(0.0105, 0.3755), v2(0.0075, 0.3785), v2(0.003, 0.3798), v2(0, 0.38)]
  const knob = [v2(0, 0), v2(0.0095, 0), v2(0.0095, 0.008), v2(0.0086, 0.0095), v2(0, 0.0095)]
  const wall = 0.0028
  return [
    { key: 'foot', geometry: lathe(foot, 96), slot: 'body', albedo: 0.5, solid: true },
    { key: 'stem', geometry: at(new CylinderGeometry(0.006, 0.006, 0.14, 32, 14, true), 0, 0.104, 0), slot: 'body', albedo: 0.5 },
    { key: 'knob', geometry: at(lathe(knob, 40), 0.041, 0.0152, 0.034), slot: 'body', albedo: 0.5, solid: true },
    { key: 'cup', geometry: lathe(cup, 64), slot: 'body', albedo: 0.5, solid: true },
    {
      key: 'globe',
      geometry: at(new SphereGeometry(g.globeR, 48, 32), 0, g.globeY, 0),
      slot: 'glass',
      albedo: 0.8,
      emit: { radiance: 1, away: [0, g.globeY, 0] },
      ghost: true,
    },
    { key: 'collar', geometry: lathe(collar, 64), slot: 'body', albedo: 0.5 },
    { key: 'shade', geometry: lathe(dome(g.rimR, 0.098, g.rimY, 2.3, 40), 96), slot: 'body', albedo: 0.5 },
    {
      key: 'shade-in',
      geometry: inward(lathe(dome(g.rimR - wall, 0.098 - wall, g.rimY, 2.3, 40), 96)),
      slot: 'inner',
      albedo: 0.85,
      reflector: true,
    },
    { key: 'rim', geometry: at(new TorusGeometry(g.rimR - wall / 2, 0.0021, 10, 96).rotateX(Math.PI / 2), 0, g.rimY, 0), slot: 'body', albedo: 0.5 },
    { key: 'finial', geometry: lathe(finial, 48), slot: 'body', albedo: 0.5, solid: true },
  ]
}

function stamParts(): Part[] {
  const s = STAM
  const foot = [
    v2(0, 0),
    v2(0.136, 0),
    ...arc(0.136, 0.004, 0.004, -90, 0),
    ...arc(0.136, 0.012, 0.004, 0, 90),
    v2(0.08, 0.0185),
    v2(0.04, 0.022),
    v2(0.022, 0.027),
    v2(0.0165, 0.036),
    v2(0.0165, 0.052),
    v2(0.0125, 0.055),
    v2(0, 0.055),
  ]
  const top = s.shadeY + s.shadeH / 2
  const bottom = s.shadeY - s.shadeH / 2
  const holder = [v2(0.0105, 1.284), v2(0.017, 1.291), v2(0.0195, 1.3), v2(0.0195, 1.331), v2(0.0145, 1.337), v2(0, 1.337)]
  // Three thin arms carry the shade from the lamp holder to the lower ring.
  const arms: Part[] = [0, 1, 2].map((i) => {
    const a = (i * Math.PI * 2) / 3 + 0.5
    return {
      key: `arm${i}`,
      geometry: tube(
        [
          [0.018 * Math.cos(a), 1.303, 0.018 * Math.sin(a)],
          [(s.bottomR - 0.002) * Math.cos(a), bottom + 0.002, (s.bottomR - 0.002) * Math.sin(a)],
        ],
        0.0019,
        2,
      ),
      slot: 'body',
      albedo: 0.5,
    }
  })
  return [
    { key: 'foot', geometry: lathe(foot, 96), slot: 'body', albedo: 0.5, solid: true },
    { key: 'pole', geometry: at(new CylinderGeometry(0.0105, 0.0105, 1.236, 40, 80, true), 0, 0.668, 0), slot: 'body', albedo: 0.5 },
    { key: 'holder', geometry: lathe(holder, 48), slot: 'body', albedo: 0.5 },
    ...arms,
    {
      key: 'bulb',
      geometry: at(new SphereGeometry(s.bulbR, 48, 32), 0, s.bulbY, 0),
      slot: 'glass',
      albedo: 0.8,
      emit: { radiance: 1, away: [0, s.bulbY, 0] },
      ghost: true,
    },
    // Linen lets through about a third of the light that falls on it.
    {
      key: 'shade',
      geometry: at(new CylinderGeometry(s.topR, s.bottomR, s.shadeH, 96, 16, true), 0, s.shadeY, 0),
      slot: 'fabric',
      albedo: 0.6,
      emit: { radiance: 0.028, away: [0, s.shadeY, 0] },
    },
    {
      key: 'liner',
      geometry: inward(at(new CylinderGeometry(s.topR - 0.0015, s.bottomR - 0.0015, s.shadeH - 0.002, 96, 16, true), 0, s.shadeY, 0)),
      slot: 'inner',
      albedo: 0.85,
      reflector: true,
    },
    { key: 'ring-top', geometry: at(new TorusGeometry(s.topR, 0.0027, 10, 96).rotateX(Math.PI / 2), 0, top, 0), slot: 'body', albedo: 0.5 },
    { key: 'ring-bottom', geometry: at(new TorusGeometry(s.bottomR, 0.0027, 10, 96).rotateX(Math.PI / 2), 0, bottom, 0), slot: 'body', albedo: 0.5 },
  ]
}

function kupaParts(drop: number): Part[] {
  const k = KUPA
  const outer = smooth(
    [v2(0.16, 0), v2(0.1595, 0.012), v2(0.156, 0.05), v2(0.148, 0.1), v2(0.134, 0.15), v2(0.112, 0.195), v2(0.082, 0.228), v2(0.05, 0.248), v2(0.03, 0.256), v2(0.026, 0.262)],
    44,
  )
  const inner = outer.map((p) => v2(p.x - 0.003, p.y + 0.0006))
  const cap = [
    v2(0, 0.258),
    v2(0.027, 0.258),
    v2(0.029, 0.262),
    v2(0.029, 0.284),
    ...arc(0.024, 0.284, 0.005, 0, 70, 4),
    v2(0.012, 0.2955),
    v2(0.0068, 0.2985),
    v2(0.0068, 0.311),
    v2(0.0048, k.capY),
    v2(0, k.capY),
  ]
  const holder = [v2(0, 0.221), v2(0.015, 0.221), v2(0.0185, 0.226), v2(0.0185, 0.262)]
  const cup = [v2(0, 0), v2(0.05, 0), v2(0.05, -0.012), v2(0.043, -0.03), v2(0.016, -0.042), v2(0.006, -0.046), v2(0, -0.046)]
  const cordTop = drop - 0.044
  return [
    { key: 'shade', geometry: lathe(outer, 96), slot: 'body', albedo: 0.5 },
    { key: 'shade-in', geometry: inward(lathe(inner, 96)), slot: 'inner', albedo: 0.85, reflector: true },
    { key: 'rim', geometry: new TorusGeometry(k.rimR - 0.0015, 0.0022, 10, 96).rotateX(Math.PI / 2), slot: 'body', albedo: 0.5 },
    { key: 'cap', geometry: lathe(cap, 64), slot: 'body', albedo: 0.5, solid: true },
    { key: 'holder', geometry: inward(lathe(holder, 48)), slot: 'inner', albedo: 0.85 },
    {
      key: 'bulb',
      geometry: at(new SphereGeometry(k.bulbR, 48, 32), 0, k.bulbY, 0),
      slot: 'glass',
      albedo: 0.8,
      emit: { radiance: 1, away: [0, k.bulbY, 0] },
      ghost: true,
    },
    { key: 'cord', geometry: at(new CylinderGeometry(0.0028, 0.0028, cordTop - k.capY, 12, 48, true), 0, (cordTop + k.capY) / 2, 0), slot: 'cord', albedo: 0.2 },
    { key: 'ceiling-cup', geometry: at(lathe(cup, 64), 0, drop, 0), slot: 'body', albedo: 0.5, solid: true },
  ]
}

/** `drop` is Kupa's distance from its lower rim up to the ceiling. */
export function lampParts(id: LampId, drop = 1): Part[] {
  if (id === 'dagg') return daggParts()
  if (id === 'stam') return stamParts()
  return kupaParts(drop)
}

/* ------------------------------------------------------------------
   Patches
------------------------------------------------------------------- */
const stops = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)

function planePatch(id: string, slot: Slot, albedo: number, origin: Vector3, U: Vector3, V: Vector3, texel: number): Patch {
  const normal = new Vector3().crossVectors(U, V).normalize()
  const lu = U.length()
  const lv = V.length()
  return {
    id,
    slot,
    albedo,
    cols: Math.max(2, Math.round(lu / texel)),
    rows: Math.max(2, Math.round(lv / texel)),
    uStops: stops(1),
    vStops: stops(1),
    at: (u, v, p, n) => {
      p.copy(origin).addScaledVector(U, u).addScaledVector(V, v)
      n.copy(normal)
    },
    tex: (u, v) => [u * lu, v * lv],
  }
}

/** One vertex of a profile: position and outward normal in the profile plane. A corner is two vertices at one place. */
type PV = { a: number; b: number; na: number; nb: number }

function profile(verts: PV[]) {
  const len = [0]
  for (let i = 1; i < verts.length; i++) len.push(len[i - 1] + Math.hypot(verts[i].a - verts[i - 1].a, verts[i].b - verts[i - 1].b))
  const total = len[len.length - 1]
  const vStops: number[] = []
  len.forEach((l, i) => {
    const s = l / total
    // Keep both sides of a hard corner as separate rows, a hair apart.
    if (i > 0 && l === len[i - 1]) vStops.push(Math.min(1, s + 1e-5))
    else vStops.push(i > 0 && i < len.length - 1 && len[i + 1] === l ? Math.max(0, s - 1e-5) : s)
  })
  const sample = (v: number) => {
    const d = Math.min(Math.max(v, 0), 1) * total
    let i = 1
    while (i < verts.length - 1 && (len[i] < d || len[i] === len[i - 1])) i++
    const seg = len[i] - len[i - 1]
    const t = seg > 0 ? Math.min(Math.max((d - len[i - 1]) / seg, 0), 1) : 0
    const p = verts[i - 1]
    const q = verts[i]
    const na = p.na + (q.na - p.na) * t
    const nb = p.nb + (q.nb - p.nb) * t
    const m = Math.hypot(na, nb) || 1
    return { a: p.a + (q.a - p.a) * t, b: p.b + (q.b - p.b) * t, na: na / m, nb: nb / m }
  }
  return { total, vStops, sample }
}

function arcPV(ca: number, cb: number, r: number, from: number, to: number, steps = 6): PV[] {
  const out: PV[] = []
  for (let i = 0; i <= steps; i++) {
    const t = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    out.push({ a: ca + r * Math.cos(t), b: cb + r * Math.sin(t), na: Math.cos(t), nb: Math.sin(t) })
  }
  return out
}

/** A profile in the (z, y) plane swept along x. */
function extrudePatch(id: string, slot: Slot, albedo: number, x0: number, x1: number, verts: PV[], texel: number): Patch {
  const pr = profile(verts)
  const width = x1 - x0
  return {
    id,
    slot,
    albedo,
    cols: Math.max(2, Math.round(width / texel)),
    rows: Math.max(4, Math.round(pr.total / texel)),
    uStops: stops(1),
    vStops: pr.vStops,
    at: (u, v, p, n) => {
      const s = pr.sample(v)
      p.set(x0 + width * u, s.b, s.a)
      n.set(0, s.nb, s.na)
    },
    tex: (u, v) => [u * width, v * pr.total],
  }
}

/** A profile in the (r, y) plane turned around a vertical axis. */
function lathePatch(id: string, slot: Slot, albedo: number, centre: [number, number, number], verts: PV[], cols: number, rows: number): Patch {
  const pr = profile(verts)
  return {
    id,
    slot,
    albedo,
    cols,
    rows,
    wrapU: true,
    uStops: stops(96),
    vStops: pr.vStops,
    at: (u, v, p, n) => {
      const s = pr.sample(v)
      const c = Math.cos(u * Math.PI * 2)
      const d = Math.sin(u * Math.PI * 2)
      p.set(centre[0] + s.a * c, centre[1] + s.b, centre[2] + s.a * d)
      n.set(s.na * c, s.nb, s.na * d)
    },
    tex: (u, v) => {
      const s = pr.sample(v)
      return [s.a * Math.cos(u * Math.PI * 2), s.a * Math.sin(u * Math.PI * 2)]
    },
  }
}

/** The mesh of a patch. `uv` is in metres for the material, `uv1` is the light-map coordinate. */
export function patchGeometry(patch: Patch): BufferGeometry {
  const us = patch.uStops
  const vs = patch.vStops
  const nu = us.length
  const nv = vs.length
  const pos = new Float32Array(nu * nv * 3)
  const nor = new Float32Array(nu * nv * 3)
  const uv = new Float32Array(nu * nv * 2)
  const uv1 = new Float32Array(nu * nv * 2)
  const p = new Vector3()
  const n = new Vector3()
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i
      patch.at(us[i], vs[j], p, n)
      pos.set([p.x, p.y, p.z], k * 3)
      nor.set([n.x, n.y, n.z], k * 3)
      uv.set(patch.tex(us[i], vs[j]), k * 2)
      uv1.set([us[i], vs[j]], k * 2)
    }
  }
  // Wind every quad so that it faces along its normal.
  const index: number[] = []
  const a = new Vector3()
  const b = new Vector3()
  const c = new Vector3()
  const face = new Vector3()
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < nu - 1; i++) {
      const k00 = j * nu + i
      const k10 = k00 + 1
      const k01 = k00 + nu
      const k11 = k01 + 1
      // Normal of the quad from its diagonals, which also holds where one edge has no length.
      a.fromArray(pos, k11 * 3).sub(b.fromArray(pos, k00 * 3))
      c.fromArray(pos, k01 * 3).sub(b.fromArray(pos, k10 * 3))
      face.crossVectors(a, c)
      n.fromArray(nor, k00 * 3).add(b.fromArray(nor, k11 * 3))
      if (face.dot(n) >= 0) index.push(k00, k10, k11, k00, k11, k01)
      else index.push(k00, k11, k10, k00, k01, k11)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('normal', new BufferAttribute(nor, 3))
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  g.setAttribute('uv1', new BufferAttribute(uv1, 2))
  g.setIndex(index)
  return g
}

/* ------------------------------------------------------------------
   Rooms
------------------------------------------------------------------- */
export type SceneId = 'dagg' | 'stam' | 'kupa' | 'trio'
export const SCENE_IDS: SceneId[] = ['dagg', 'stam', 'kupa', 'trio']

export type Placement = { id: LampId; position: [number, number, number]; drop?: number }

export type SceneDef = {
  id: SceneId
  /** Lamp n lights channel n + 1 of the light maps. Channel 0 is the dusk from the window. */
  lamps: Placement[]
  patches: Patch[]
  props: Part[]
  /** The rest of the room, for the bake only. */
  shell: Part[]
}

const HALF = 4.4
const BENCH = { top: 0.72, thick: 0.05, back: WALL_Z + 0.012, front: -0.74 }
export const BENCH_TOP = BENCH.top
export const TABLE_TOP = 0.74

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

const cache = new Map<SceneId, SceneDef>()

export function buildScene(id: SceneId): SceneDef {
  const hit = cache.get(id)
  if (hit) return hit
  let def: SceneDef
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
