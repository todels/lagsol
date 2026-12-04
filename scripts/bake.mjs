/* ------------------------------------------------------------------
   Light bake.

   Traces light from every light source through the same triangles the
   site draws (src/three/shapes.ts) and writes, for each room, how much
   light reaches each receiving surface: public/ljus/<room>.ljus.

   One channel per light, so the site can dim and tint each on its own:
     0  dusk from the window
     1+ one per lamp in the room, at one unit of radiance

   The value stored is irradiance. Light sources are sampled as the
   areas they are (a glowing globe, a diffuser disc), which is what
   gives the soft edges a point light cannot. Three bounces of diffuse
   light are followed.

   Run: npm run bake            all rooms, in parallel
        node scripts/bake.mjs dagg
        BAKE=draft npm run bake fast and noisy, for trying things out
------------------------------------------------------------------- */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { BufferAttribute, BufferGeometry, DataUtils, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { buildRoom, lampParts, patchGeometry, ROOM_IDS } from '../src/three/shapes/index.ts'

const DRAFT = process.env.BAKE === 'draft'
const DIRECT = DRAFT ? 32 : 128
const BOUNCE = DRAFT ? 32 : 224
// Lamps and small things are baked per vertex.
const DIRECT_V = DRAFT ? 16 : 64
const BOUNCE_V = DRAFT ? 16 : 128
const DEPTH = 3
const EPS = 2e-4
const OUT = fileURLToPath(new URL('../public/ljus/', import.meta.url))

const only = process.argv[2]
if (!only) {
  // One process per room.
  const jobs = ROOM_IDS.map(
    (id) =>
      new Promise((resolve, reject) => {
        const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', fileURLToPath(import.meta.url), id], { stdio: 'inherit', env: process.env })
        child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${id} failed`))))
      }),
  )
  await Promise.all(jobs)
  process.exit(0)
}

/* ------------------------------------------------------------------
   Gather triangles
------------------------------------------------------------------- */
const scene = buildRoom(only)
const CHANNELS = 1 + scene.lamps.length

const positions = []
const albedo = []
const solidSign = [] // 0: open surface, +1 / -1: closed volume, sign turns the winding normal outward
const ghost = []
const emitters = Array.from({ length: CHANNELS }, () => [])
const reflector = [] // per triangle: 0, or the channel whose source lights this white surface
const objects = [] // what is baked per vertex

function addPart(part, offset, channel) {
  const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry
  const src = g.attributes.position.array
  const first = albedo.length
  const count = src.length / 9
  let volume = 0
  for (let t = 0; t < count; t++) {
    const o = t * 9
    const ax = src[o] + offset[0], ay = src[o + 1] + offset[1], az = src[o + 2] + offset[2]
    const bx = src[o + 3] + offset[0], by = src[o + 4] + offset[1], bz = src[o + 5] + offset[2]
    const cx = src[o + 6] + offset[0], cy = src[o + 7] + offset[1], cz = src[o + 8] + offset[2]
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    albedo.push(part.albedo)
    ghost.push(part.ghost ? 1 : 0)
    solidSign.push(0)
    reflector.push(part.reflector ? channel : 0)
    // Signed volume against the part's own origin tells which way a closed mesh is wound.
    const px = ax - offset[0], py = ay - offset[1], pz = az - offset[2]
    const qx = bx - offset[0], qy = by - offset[1], qz = bz - offset[2]
    const rx = cx - offset[0], ry = cy - offset[1], rz = cz - offset[2]
    volume += px * (qy * rz - qz * ry) + py * (qz * rx - qx * rz) + pz * (qx * ry - qy * rx)
  }
  if (part.solid) for (let t = 0; t < count; t++) solidSign[first + t] = volume >= 0 ? 1 : -1
  if (part.emit) {
    const ref = part.emit.away ?? part.emit.toward
    const sign = part.emit.away ? 1 : -1
    for (let t = 0; t < count; t++) emitters[channel].push({ tri: first + t, radiance: part.emit.radiance, ref: [ref[0] + offset[0], ref[1] + offset[1], ref[2] + offset[2]], sign })
  }
}

const ZERO = [0, 0, 0]
for (const patch of scene.patches) addPart({ key: patch.id, geometry: patchGeometry(patch), slot: patch.slot, albedo: patch.albedo }, ZERO, 0)
for (const part of scene.shell) addPart(part, ZERO, 0)
for (const part of scene.props) {
  addPart(part, ZERO, 0)
  objects.push({ key: `prop:${part.key}`, geometry: part.geometry, offset: ZERO })
}
scene.lamps.forEach((lamp, i) => {
  for (const part of lampParts(lamp.id, lamp.drop)) {
    addPart(part, lamp.position, i + 1)
    if (!part.hidden) objects.push({ key: `lamp${i}:${part.key}`, geometry: part.geometry, offset: lamp.position })
  }
})

const P = new Float32Array(positions)
const TRIS = albedo.length
const N = new Float32Array(TRIS * 3) // winding normal, unit
const AREA = new Float32Array(TRIS)
for (let t = 0; t < TRIS; t++) {
  const o = t * 9
  const ux = P[o + 3] - P[o], uy = P[o + 4] - P[o + 1], uz = P[o + 5] - P[o + 2]
  const vx = P[o + 6] - P[o], vy = P[o + 7] - P[o + 1], vz = P[o + 8] - P[o + 2]
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
  const len = Math.hypot(nx, ny, nz)
  AREA[t] = len / 2
  if (len > 0) {
    N[t * 3] = nx / len
    N[t * 3 + 1] = ny / len
    N[t * 3 + 2] = nz / len
  }
}

// Occluders: everything light cannot pass.
const occluder = []
for (let t = 0; t < TRIS; t++) if (!ghost[t] && AREA[t] > 0) occluder.push(t)
const occPos = new Float32Array(occluder.length * 9)
occluder.forEach((t, k) => occPos.set(P.subarray(t * 9, t * 9 + 9), k * 9))
const occGeo = new BufferGeometry()
occGeo.setAttribute('position', new BufferAttribute(occPos, 3))
occGeo.setIndex(new BufferAttribute(Uint32Array.from({ length: occluder.length * 3 }, (_, i) => i), 1))
const bvh = new MeshBVH(occGeo, { maxLeafTris: 5 })
const occIndex = occGeo.index.array

// Light sources, each set with a table for picking a triangle in proportion to the light it gives.
const buildSet = (list) => {
  const live = list.filter((e) => AREA[e.tri] > 0)
  const cdf = new Float64Array(live.length)
  const tri = new Int32Array(live.length)
  const nrm = new Float32Array(live.length * 3)
  let total = 0
  live.forEach((e, k) => {
    const t = e.tri
    const cx = (P[t * 9] + P[t * 9 + 3] + P[t * 9 + 6]) / 3
    const cy = (P[t * 9 + 1] + P[t * 9 + 4] + P[t * 9 + 7]) / 3
    const cz = (P[t * 9 + 2] + P[t * 9 + 5] + P[t * 9 + 8]) / 3
    // A reflector shines from its front. Other sources shine away from, or toward, a point.
    const d = e.ref ? (cx - e.ref[0]) * N[t * 3] + (cy - e.ref[1]) * N[t * 3 + 1] + (cz - e.ref[2]) * N[t * 3 + 2] : 1
    const s = !e.ref || d * e.sign >= 0 ? 1 : -1
    nrm[k * 3] = N[t * 3] * s
    nrm[k * 3 + 1] = N[t * 3 + 1] * s
    nrm[k * 3 + 2] = N[t * 3 + 2] * s
    total += AREA[t] * e.radiance
    cdf[k] = total
    tri[k] = t
  })
  return { cdf, tri, nrm, total, count: live.length }
}
const sets = emitters.map(buildSet)

/* ------------------------------------------------------------------
   Tracing
------------------------------------------------------------------- */
function mulberry(seed) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rnd = mulberry(ROOM_IDS.indexOf(only) * 7919 + 17)
const frac = (x) => x - Math.floor(x)
const G1 = 0.7548776662466927
const G2 = 0.5698402909980532

const ray = new Ray()
let rays = 0

function blocked(ox, oy, oz, dx, dy, dz, far) {
  ray.origin.set(ox, oy, oz)
  ray.direction.set(dx, dy, dz)
  rays++
  return bvh.raycastFirst(ray, DoubleSide, 0, far) !== null
}

/** Irradiance at a point from one sample of a light set. */
function sampleLight(set, x, y, z, nx, ny, nz, r1, r2, r3, minDist2) {
  if (set.count === 0) return 0
  const want = r1 * set.total
  let lo = 0
  let hi = set.count - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (set.cdf[mid] < want) lo = mid + 1
    else hi = mid
  }
  const t = set.tri[lo] * 9
  const su = Math.sqrt(r2)
  const b0 = 1 - su
  const b1 = r3 * su
  const b2 = 1 - b0 - b1
  const px = P[t] * b0 + P[t + 3] * b1 + P[t + 6] * b2
  const py = P[t + 1] * b0 + P[t + 4] * b1 + P[t + 7] * b2
  const pz = P[t + 2] * b0 + P[t + 5] * b1 + P[t + 8] * b2
  let dx = px - x
  let dy = py - y
  let dz = pz - z
  const d2 = dx * dx + dy * dy + dz * dz
  const d = Math.sqrt(d2)
  dx /= d
  dy /= d
  dz /= d
  const cosR = nx * dx + ny * dy + nz * dz
  if (cosR <= 0) return 0
  const cosE = -(set.nrm[lo * 3] * dx + set.nrm[lo * 3 + 1] * dy + set.nrm[lo * 3 + 2] * dz)
  if (cosE <= 0) return 0
  if (blocked(x, y, z, dx, dy, dz, d - 4 * EPS)) return 0
  return (set.total * cosR * cosE) / Math.max(d2, minDist2)
}

const tx = new Vector3()
const ty = new Vector3()
function frame(nx, ny, nz) {
  if (Math.abs(nx) > 0.9) tx.set(0, 1, 0)
  else tx.set(1, 0, 0)
  ty.set(ny * tx.z - nz * tx.y, nz * tx.x - nx * tx.z, nx * tx.y - ny * tx.x).normalize()
  tx.set(ty.y * nz - ty.z * ny, ty.z * nx - ty.x * nz, ty.x * ny - ty.y * nx)
}

const hitInfo = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, albedo: 0, inside: false, reflector: 0 }
/** Follows one cosine-weighted direction from a surface point. Returns false if nothing is hit. */
function bounce(x, y, z, nx, ny, nz, r1, r2) {
  frame(nx, ny, nz)
  const r = Math.sqrt(r1)
  const phi = 2 * Math.PI * r2
  const a = r * Math.cos(phi)
  const b = r * Math.sin(phi)
  const c = Math.sqrt(Math.max(0, 1 - r1))
  const dx = tx.x * a + ty.x * b + nx * c
  const dy = tx.y * a + ty.y * b + ny * c
  const dz = tx.z * a + ty.z * b + nz * c
  ray.origin.set(x, y, z)
  ray.direction.set(dx, dy, dz)
  rays++
  const hit = bvh.raycastFirst(ray, DoubleSide, 0, Infinity)
  if (!hit) return false
  const t = occluder[(occIndex[hit.faceIndex * 3] / 3) | 0]
  let hx = N[t * 3], hy = N[t * 3 + 1], hz = N[t * 3 + 2]
  const facing = hx * dx + hy * dy + hz * dz
  // Coming out through the wall of a closed volume means the starting point was inside it.
  hitInfo.inside = solidSign[t] !== 0 && facing * solidSign[t] > 0
  if (facing > 0) {
    hx = -hx
    hy = -hy
    hz = -hz
  }
  hitInfo.x = hit.point.x + hx * EPS
  hitInfo.y = hit.point.y + hy * EPS
  hitInfo.z = hit.point.z + hz * EPS
  hitInfo.nx = hx
  hitInfo.ny = hy
  hitInfo.nz = hz
  hitInfo.albedo = albedo[t]
  hitInfo.reflector = reflector[t]
  return true
}

const p = new Vector3()
const n = new Vector3()
const acc = new Float64Array(CHANNELS)

/** Irradiance at one point: straight from the sources into `direct`, after bounces into `soft`. Returns true if the point is inside a solid. */
function gather(x, y, z, nx0, ny0, nz0, nd, nb, direct, soft, k) {
  for (let c = 0; c < CHANNELS; c++) {
    const set = sets[c]
    direct[k + c] = 0
    if (set.count === 0) continue
    const o1 = rnd()
    const o2 = rnd()
    const o3 = rnd()
    let sum = 0
    for (let s = 0; s < nd; s++) sum += sampleLight(set, x, y, z, nx0, ny0, nz0, (s + o1) / nd, frac(o2 + s * G1), frac(o3 + s * G2), 0)
    direct[k + c] = sum / nd
  }
  acc.fill(0)
  let inside = 0
  const q1 = rnd()
  const q2 = rnd()
  for (let s = 0; s < nb; s++) {
    let px = x, py = y, pz = z, nx = nx0, ny = ny0, nz = nz0
    let through = 1
    for (let depth = 0; depth < DEPTH; depth++) {
      const r1 = depth === 0 ? frac(q1 + s * G1) : rnd()
      const r2 = depth === 0 ? frac(q2 + s * G2) : rnd()
      if (!bounce(px, py, pz, nx, ny, nz, r1, r2)) break
      if (depth === 0 && hitInfo.inside) inside++
      through *= hitInfo.albedo
      if (through < 0.004) break
      px = hitInfo.x
      py = hitInfo.y
      pz = hitInfo.z
      nx = hitInfo.nx
      ny = hitInfo.ny
      nz = hitInfo.nz
      const own = hitInfo.reflector
      for (let c = 0; c < CHANNELS; c++) {
        // A reflector already counts as a source for its own lamp's light, so that light is not added here a second time.
        if (own !== 0 && c === own) continue
        acc[c] += through * sampleLight(sets[c], px, py, pz, nx, ny, nz, rnd(), rnd(), rnd(), 0.0025)
      }
    }
  }
  for (let c = 0; c < CHANNELS; c++) soft[k + c] = acc[c] / nb
  return inside > nb * 0.4
}

// The white inside of a shade: how bright its own lamp makes each triangle, then added to that lamp's sources.
{
  const extra = Array.from({ length: CHANNELS }, () => [])
  for (let t = 0; t < TRIS; t++) {
    const c = reflector[t]
    if (!c || AREA[t] === 0) continue
    const x = (P[t * 9] + P[t * 9 + 3] + P[t * 9 + 6]) / 3 + N[t * 3] * EPS
    const y = (P[t * 9 + 1] + P[t * 9 + 4] + P[t * 9 + 7]) / 3 + N[t * 3 + 1] * EPS
    const z = (P[t * 9 + 2] + P[t * 9 + 5] + P[t * 9 + 8]) / 3 + N[t * 3 + 2] * EPS
    let sum = 0
    const count = 48
    for (let s = 0; s < count; s++) sum += sampleLight(sets[c], x, y, z, N[t * 3], N[t * 3 + 1], N[t * 3 + 2], (s + rnd()) / count, rnd(), rnd(), 0)
    const radiance = ((sum / count) * albedo[t]) / Math.PI
    if (radiance > 1e-5) extra[c].push({ tri: t, radiance })
  }
  for (let c = 1; c < CHANNELS; c++) {
    if (!extra[c].length) continue
    emitters[c].push(...extra[c])
    sets[c] = buildSet(emitters[c])
  }
}

function bakePatch(patch) {
  const { cols, rows } = patch
  // Kept apart until the end: light straight from a source keeps its edges, light that has bounced is smooth by nature.
  const out = new Float32Array(cols * rows * 4)
  const soft = new Float32Array(cols * rows * 4)
  const invalid = new Uint8Array(cols * rows)
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      patch.at((i + 0.5) / cols, (j + 0.5) / rows, p, n)
      if (gather(p.x + n.x * EPS, p.y + n.y * EPS, p.z + n.z * EPS, n.x, n.y, n.z, DIRECT, BOUNCE, out, soft, (j * cols + i) * 4)) invalid[j * cols + i] = 1
    }
  }

  // Texels buried inside a solid take the light of their nearest lit neighbours, so no dark rim leaks out around it.
  const wrap = (i) => (patch.wrapU ? (i + cols) % cols : i)
  const inside = (i, j) => j >= 0 && j < rows && (patch.wrapU || (i >= 0 && i < cols))
  for (let pass = 0; pass < 12; pass++) {
    const fixed = []
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        if (!invalid[j * cols + i]) continue
        const a = [0, 0, 0, 0]
        const b = [0, 0, 0, 0]
        let count = 0
        for (let dj = -1; dj <= 1; dj++) {
          for (let di = -1; di <= 1; di++) {
            if (!inside(i + di, j + dj)) continue
            const at = (j + dj) * cols + wrap(i + di)
            if (invalid[at]) continue
            for (let c = 0; c < 4; c++) {
              a[c] += out[at * 4 + c]
              b[c] += soft[at * 4 + c]
            }
            count++
          }
        }
        if (count) fixed.push([j * cols + i, a.map((v) => v / count), b.map((v) => v / count)])
      }
    }
    if (!fixed.length) break
    for (const [at, a, b] of fixed) {
      out.set(a, at * 4)
      soft.set(b, at * 4)
      invalid[at] = 0
    }
  }

  // Sampling grain is taken out with a blur measured in centimetres: a narrow one for direct light, a wide one for bounced light.
  patch.at(0.5, 0.5, p, n)
  const centre = p.clone()
  patch.at(0.5 + 1 / cols, 0.5, p, n)
  const stepU = Math.max(p.distanceTo(centre), 1e-4)
  patch.at(0.5, 0.5 + 1 / rows, p, n)
  const stepV = Math.max(p.distanceTo(centre), 1e-4)

  function blur(src, metres) {
    const pass = (from, sigma, horizontal) => {
      const s = Math.min(Math.max(sigma, 0.6), 6)
      const r = Math.ceil(s * 2.5)
      const weights = []
      for (let d = -r; d <= r; d++) weights.push(Math.exp((-d * d) / (2 * s * s)))
      const to = new Float32Array(from.length)
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          let w = 0
          const sum = [0, 0, 0, 0]
          for (let d = -r; d <= r; d++) {
            const ii = horizontal ? i + d : i
            const jj = horizontal ? j : j + d
            if (!inside(ii, jj)) continue
            const at = (jj * cols + wrap(ii)) * 4
            const f = weights[d + r]
            sum[0] += from[at] * f
            sum[1] += from[at + 1] * f
            sum[2] += from[at + 2] * f
            sum[3] += from[at + 3] * f
            w += f
          }
          const k = (j * cols + i) * 4
          to[k] = sum[0] / w
          to[k + 1] = sum[1] / w
          to[k + 2] = sum[2] / w
          to[k + 3] = sum[3] / w
        }
      }
      return to
    }
    return pass(pass(src, metres / stepU, true), metres / stepV, false)
  }

  const direct = blur(out, DRAFT ? 0.03 : 0.011)
  const bounced = blur(soft, DRAFT ? 0.09 : 0.055)
  for (let i = 0; i < direct.length; i++) direct[i] += bounced[i]
  return direct
}

/* ------------------------------------------------------------------
   Run and write
------------------------------------------------------------------- */
const started = Date.now()
const header = { version: 1, scene: only, channels: CHANNELS, patches: [] }
const chunks = []
let offset = 0
for (const patch of scene.patches) {
  const data = bakePatch(patch)
  const half = new Uint16Array(data.length)
  const mean = [0, 0, 0, 0]
  const max = [0, 0, 0, 0]
  for (let i = 0; i < data.length; i++) {
    // Half floats, with the three lowest bits dropped so the file packs well. The step is 0.8 %.
    half[i] = DataUtils.toHalfFloat(Math.min(data[i], 60000)) & 0xfff8
    mean[i & 3] += data[i] / (data.length / 4)
    max[i & 3] = Math.max(max[i & 3], data[i])
  }
  header.patches.push({ id: patch.id, cols: patch.cols, rows: patch.rows, wrapU: !!patch.wrapU, offset, length: half.length })
  offset += half.length
  chunks.push(Buffer.from(half.buffer))
  console.log(
    `${only.padEnd(5)} ${patch.id.padEnd(12)} ${String(patch.cols).padStart(4)} x ${String(patch.rows).padEnd(4)}` +
      mean.slice(0, CHANNELS).map((m, c) => `  ch${c} mean ${m.toFixed(4)} max ${max[c].toFixed(3)}`).join(''),
  )
}

/** Light on a lamp part or a small thing, one value per vertex. */
function bakeObject(object) {
  const pos = object.geometry.attributes.position
  const nor = object.geometry.attributes.normal
  const index = object.geometry.index
  const count = pos.count
  // Vertices that share a place and a direction (the seam of a turned part) share one value.
  const groupOf = new Int32Array(count)
  const seen = new Map()
  const reps = []
  for (let i = 0; i < count; i++) {
    const key = `${Math.round(pos.getX(i) * 1e5)},${Math.round(pos.getY(i) * 1e5)},${Math.round(pos.getZ(i) * 1e5)},${Math.round(nor.getX(i) * 50)},${Math.round(nor.getY(i) * 50)},${Math.round(nor.getZ(i) * 50)}`
    let g = seen.get(key)
    if (g === undefined) {
      g = reps.length
      seen.set(key, g)
      reps.push(i)
    }
    groupOf[i] = g
  }
  const groups = reps.length
  const direct = new Float32Array(groups * 4)
  const soft = new Float32Array(groups * 4)
  const invalid = new Uint8Array(groups)
  for (let g = 0; g < groups; g++) {
    const i = reps[g]
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i)
    const x = pos.getX(i) + object.offset[0] + nx * EPS * 2
    const y = pos.getY(i) + object.offset[1] + ny * EPS * 2
    const z = pos.getZ(i) + object.offset[2] + nz * EPS * 2
    if (gather(x, y, z, nx, ny, nz, DIRECT_V, BOUNCE_V, direct, soft, g * 4)) invalid[g] = 1
  }
  let value = new Float32Array(groups * 4)
  for (let i = 0; i < value.length; i++) value[i] = direct[i] + soft[i]

  const near = Array.from({ length: groups }, () => new Set())
  if (index) {
    for (let t = 0; t < index.count; t += 3) {
      const a = groupOf[index.getX(t)], b = groupOf[index.getX(t + 1)], c = groupOf[index.getX(t + 2)]
      if (a !== b) { near[a].add(b); near[b].add(a) }
      if (b !== c) { near[b].add(c); near[c].add(b) }
      if (a !== c) { near[a].add(c); near[c].add(a) }
    }
  }
  // Vertices buried in another part take the light of their neighbours.
  for (let pass = 0; pass < 8; pass++) {
    const fixed = []
    for (let g = 0; g < groups; g++) {
      if (!invalid[g]) continue
      const sum = [0, 0, 0, 0]
      let k = 0
      for (const o of near[g]) {
        if (invalid[o]) continue
        for (let c = 0; c < 4; c++) sum[c] += value[o * 4 + c]
        k++
      }
      if (k) fixed.push([g, sum.map((v) => v / k)])
    }
    if (!fixed.length) break
    for (const [g, v] of fixed) {
      value.set(v, g * 4)
      invalid[g] = 0
    }
  }
  // Three passes of smoothing over the mesh take out sampling grain.
  for (let pass = 0; pass < 3; pass++) {
    const next = new Float32Array(value.length)
    for (let g = 0; g < groups; g++) {
      const size = near[g].size
      for (let c = 0; c < 4; c++) {
        let sum = 0
        for (const o of near[g]) sum += value[o * 4 + c]
        next[g * 4 + c] = size ? value[g * 4 + c] * 0.5 + (sum / size) * 0.5 : value[g * 4 + c]
      }
    }
    value = next
  }
  const out = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) out.set(value.subarray(groupOf[i] * 4, groupOf[i] * 4 + 4), i * 4)
  return out
}

header.objects = []
let vertices = 0
for (const object of objects) {
  const data = bakeObject(object)
  const half = new Uint16Array(data.length)
  for (let i = 0; i < data.length; i++) half[i] = DataUtils.toHalfFloat(Math.min(data[i], 60000)) & 0xfff8
  header.objects.push({ key: object.key, offset, length: half.length })
  offset += half.length
  vertices += data.length / 4
  chunks.push(Buffer.from(half.buffer))
}
console.log(`${only.padEnd(5)} ${objects.length} lamp parts and props, ${vertices} vertices`)

let json = Buffer.from(JSON.stringify(header), 'utf8')
if (json.length % 2) json = Buffer.concat([json, Buffer.from(' ')])
const head = Buffer.alloc(8)
head.write('LJUS', 0, 'latin1')
head.writeUInt32LE(json.length, 4)
const file = gzipSync(Buffer.concat([head, json, ...chunks]), { level: 9 })
mkdirSync(OUT, { recursive: true })
writeFileSync(`${OUT}${only}.ljus`, file)
console.log(`${only.padEnd(5)} done: ${TRIS} triangles, ${(rays / 1e6).toFixed(1)} M rays, ${((Date.now() - started) / 1000).toFixed(0)} s, ${(file.length / 1024).toFixed(0)} kB`)
