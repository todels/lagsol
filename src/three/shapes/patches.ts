/* Surfaces that receive baked light. Each is described as a function, so the bake and the mesh agree exactly. */
import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import type { Patch, Slot } from './types.ts'

const stops = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)

export function planePatch(id: string, slot: Slot, albedo: number, origin: Vector3, U: Vector3, V: Vector3, texel: number): Patch {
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
export type PV = { a: number; b: number; na: number; nb: number }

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

export function arcPV(ca: number, cb: number, r: number, from: number, to: number, steps = 6): PV[] {
  const out: PV[] = []
  for (let i = 0; i <= steps; i++) {
    const t = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    out.push({ a: ca + r * Math.cos(t), b: cb + r * Math.sin(t), na: Math.cos(t), nb: Math.sin(t) })
  }
  return out
}

/** A profile in the (z, y) plane swept along x. */
export function extrudePatch(id: string, slot: Slot, albedo: number, x0: number, x1: number, verts: PV[], texel: number): Patch {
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
export function lathePatch(id: string, slot: Slot, albedo: number, centre: [number, number, number], verts: PV[], cols: number, rows: number): Patch {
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
