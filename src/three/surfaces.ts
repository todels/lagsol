import { CanvasTexture, Color, RepeatWrapping, SRGBColorSpace, type Texture } from 'three'

/* ------------------------------------------------------------------
   Colour temperature
   Black-body approximation (Tanner Helland), then white-balanced as a
   camera set to about 4300 K would see it: 4000 K reads as a clean
   white with a little warmth, 2200 K as amber.
------------------------------------------------------------------- */
function blackBody(kelvin: number): [number, number, number] {
  const t = kelvin / 100
  const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592)
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492)
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307
  const c = (v: number) => Math.min(255, Math.max(0, v)) / 255
  return [c(r), c(g), c(b)]
}

const WB = blackBody(4300)

export function kelvinToColor(kelvin: number, target: Color) {
  const [r, g, b] = blackBody(kelvin)
  const rr = r / WB[0]
  const gg = g / WB[1]
  const bb = b / WB[2]
  const m = Math.max(rr, gg, bb)
  return target.setRGB(rr / m, gg / m, bb / m, SRGBColorSpace)
}

/* ------------------------------------------------------------------
   Procedural surfaces. Every texture is computed from tiling value
   noise the first time it is asked for, then shared.
------------------------------------------------------------------- */
function mulberry(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Field = Float32Array
/** [cells across, cells down, weight] */
type Octave = [number, number, number]

/** Tiling value noise, summed over octaves. Roughly -1 to 1. */
function noise(w: number, h: number, seed: number, octaves: Octave[]): Field {
  const rnd = mulberry(seed)
  const out = new Float32Array(w * h)
  let total = 0
  for (const [cx, cy, weight] of octaves) {
    total += weight
    const lat = new Float32Array(cx * cy)
    for (let i = 0; i < lat.length; i++) lat[i] = rnd() * 2 - 1
    const xs0 = new Int32Array(w)
    const xs1 = new Int32Array(w)
    const xt = new Float32Array(w)
    for (let x = 0; x < w; x++) {
      const f = (x / w) * cx
      const i = Math.floor(f)
      const t = f - i
      xs0[x] = i % cx
      xs1[x] = (i + 1) % cx
      xt[x] = t * t * (3 - 2 * t)
    }
    for (let y = 0; y < h; y++) {
      const f = (y / h) * cy
      const j = Math.floor(f)
      const t = f - j
      const ty = t * t * (3 - 2 * t)
      const r0 = (j % cy) * cx
      const r1 = ((j + 1) % cy) * cx
      const row = y * w
      for (let x = 0; x < w; x++) {
        const a = lat[r0 + xs0[x]]
        const b = lat[r0 + xs1[x]]
        const c = lat[r1 + xs0[x]]
        const d = lat[r1 + xs1[x]]
        const top = a + (b - a) * xt[x]
        const bot = c + (d - c) * xt[x]
        out[row + x] += (top + (bot - top) * ty) * weight
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return out
}

function texture(w: number, h: number, fill: (data: Uint8ClampedArray) => void, srgb: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const img = ctx.createImageData(w, h)
  fill(img.data)
  ctx.putImageData(img, 0, 0)
  const tex = new CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = RepeatWrapping
  tex.anisotropy = 8
  if (srgb) tex.colorSpace = SRGBColorSpace
  return tex
}

const grey = (w: number, h: number, value: (i: number) => number, srgb = false) =>
  texture(
    w,
    h,
    (d) => {
      for (let i = 0; i < w * h; i++) {
        const v = value(i) * 255
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v
        d[i * 4 + 3] = 255
      }
    },
    srgb,
  )

/** Tangent-space normal map from a height field. `strength` is the slope a full step of height gives. */
function normalMap(w: number, h: number, height: Field, strength: number) {
  return texture(
    w,
    h,
    (d) => {
      for (let y = 0; y < h; y++) {
        const yu = ((y + h - 1) % h) * w
        const yd = ((y + 1) % h) * w
        for (let x = 0; x < w; x++) {
          const xl = (x + w - 1) % w
          const xr = (x + 1) % w
          const dx = (height[y * w + xr] - height[y * w + xl]) * strength
          // Canvas rows run downward, texture v runs upward.
          const dy = (height[yu + x] - height[yd + x]) * strength
          const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1)
          const i = (y * w + x) * 4
          d[i] = (-dx * inv * 0.5 + 0.5) * 255
          d[i + 1] = (-dy * inv * 0.5 + 0.5) * 255
          d[i + 2] = (inv * 0.5 + 0.5) * 255
          d[i + 3] = 255
        }
      }
    },
    false,
  )
}

const cache = new Map<string, unknown>()
function once<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** Limewashed plaster: slow clouds of tone, the drag of the brush, a fine tooth. One tile is about 2.4 m. */
export function plaster() {
  return once('plaster', () => {
    const s = 512
    const cloud = noise(s, s, 3, [
      [3, 3, 0.5],
      [7, 6, 0.3],
      [5, 22, 0.2],
    ])
    const tooth = noise(s, s, 4, [
      [40, 40, 0.3],
      [110, 110, 0.4],
      [256, 256, 0.3],
    ])
    const swell = noise(s, s, 6, [
      [5, 5, 0.6],
      [12, 12, 0.4],
    ])
    const height = new Float32Array(s * s)
    for (let i = 0; i < height.length; i++) height[i] = swell[i] * 0.35 + tooth[i] * 0.3
    return {
      map: grey(s, s, (i) => 0.95 + cloud[i] * 0.022 + tooth[i] * 0.02, true),
      normalMap: normalMap(s, s, height, 5),
    }
  })
}

/** Ash, straight-grained: growth rings drawn out along x, fibres and pores. One tile is 1.6 x 0.8 m. */
function ashPixels() {
  return once('ash-pixels', () => {
    const w = 1024
    const h = 512
    const warp = noise(w, h, 11, [
      [3, 3, 0.55],
      [7, 8, 0.3],
      [15, 26, 0.15],
    ])
    const faint = noise(w, h, 15, [
      [4, 9, 0.6],
      [9, 20, 0.4],
    ])
    const fibre = noise(w, h, 12, [
      [9, 180, 0.5],
      [22, 380, 0.5],
    ])
    const pore = noise(w, h, 13, [[70, 260, 1]])
    const tone = noise(w, h, 14, [
      [2, 2, 0.6],
      [3, 7, 0.4],
    ])
    const rgb = new Uint8ClampedArray(w * h * 3)
    const height = new Float32Array(w * h)
    const gloss = new Float32Array(w * h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const phase = (y / h) * 11 + warp[i] * 3.4
        const wave = 0.5 + 0.5 * Math.cos(phase * Math.PI * 2)
        // Narrow dark late wood between wide pale early wood, some rings strong and some barely there.
        const ring = Math.pow(wave, 4) * (0.45 + 0.55 * clamp01(0.5 + faint[i] * 1.6))
        const p = Math.max(0, pore[i] - 0.38) * 1.6
        const dark = ring * 0.085 + fibre[i] * 0.03 + p * 0.09 - tone[i] * 0.06
        const v = 1 - dark
        rgb[i * 3] = 222 * v * (1 + dark * 0.05)
        rgb[i * 3 + 1] = 199 * v
        rgb[i * 3 + 2] = 163 * v * (1 - dark * 0.22)
        height[i] = -p * 0.8 + fibre[i] * 0.25
        gloss[i] = ring * 0.5 + p
      }
    }
    return { w, h, rgb, height, gloss }
  })
}

export function ash() {
  return once('ash', () => {
    const { w, h, rgb, height, gloss } = ashPixels()
    return {
      map: texture(
        w,
        h,
        (d) => {
          for (let i = 0; i < w * h; i++) {
            d[i * 4] = rgb[i * 3]
            d[i * 4 + 1] = rgb[i * 3 + 1]
            d[i * 4 + 2] = rgb[i * 3 + 2]
            d[i * 4 + 3] = 255
          }
        },
        true,
      ),
      normalMap: normalMap(w, h, height, 1.6),
      // Green is roughness: the pores and the late wood take less polish.
      roughnessMap: grey(w, h, (i) => clamp01(0.78 + gloss[i] * 0.22)),
    }
  })
}

/** A floor of pale oiled boards running along x, cut from the ash above. One tile is 2.56 m square, sixteen boards. */
export function boards() {
  return once('boards', () => {
    const src = ashPixels()
    const s = 1024
    const board = 64
    const rnd = mulberry(31)
    const count = s / board
    const rows = Array.from({ length: count }, () => ({
      ox: Math.floor(rnd() * src.w),
      oy: Math.floor(rnd() * src.h),
      tint: 0.9 + rnd() * 0.13,
      warm: (rnd() - 0.5) * 0.05,
      joints: [Math.floor(rnd() * s), Math.floor(rnd() * s)],
      tints: [0.93 + rnd() * 0.1, 0.93 + rnd() * 0.1],
    }))
    const height = new Float32Array(s * s).fill(1)
    const map = texture(
      s,
      s,
      (d) => {
        for (let y = 0; y < s; y++) {
          const r = rows[Math.floor(y / board)]
          const inRow = y % board
          for (let x = 0; x < s; x++) {
            // Each board is two lengths; the second starts at a butt joint.
            const second = (x - r.joints[0] + s) % s < (r.joints[1] - r.joints[0] + s) % s
            const sx = (Math.floor(x * 1.45) + r.ox + (second ? 377 : 0)) % src.w
            const sy = (Math.floor(inRow * 1.45) + r.oy + (second ? 131 : 0)) % src.h
            const k = (sy * src.w + sx) * 3
            const joint = x === r.joints[0] || x === r.joints[1]
            const seam = inRow === 0 || joint ? 0.62 : inRow === 1 || inRow === board - 1 ? 0.9 : 1
            const t = r.tint * (second ? r.tints[0] : r.tints[1]) * seam * 0.97
            const i = (y * s + x) * 4
            // White-oiled: paler and less yellow than the bench.
            const g = src.rgb[k + 1]
            d[i] = (g + (src.rgb[k] - g) * 0.72) * t * (1 + r.warm)
            d[i + 1] = g * t
            d[i + 2] = (g + (src.rgb[k + 2] - g) * 0.72) * t * (1 - r.warm)
            d[i + 3] = 255
            if (inRow === 0 || joint) height[y * s + x] = 0
            else if (inRow === 1 || inRow === board - 1) height[y * s + x] = 0.7
          }
        }
      },
      true,
    )
    return { map, normalMap: normalMap(s, s, height, 1.4) }
  })
}

/** Unbleached linen in plain weave, with the uneven threads linen always has. */
export function linen() {
  return once('linen', () => {
    const s = 512
    const threads = 64
    const weft = noise(s, s, 41, [
      [3, 64, 0.6],
      [6, 128, 0.4],
    ])
    const warp = noise(s, s, 42, [
      [64, 3, 0.6],
      [128, 6, 0.4],
    ])
    const height = new Float32Array(s * s)
    const tone = new Float32Array(s * s)
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x
        const a = Math.cos((x / s) * threads * Math.PI * 2)
        const b = Math.cos((y / s) * threads * Math.PI * 2)
        // Plain weave: bumps in a chequer, each thread a little thicker or thinner along its length.
        height[i] = a * b * (0.75 + weft[i] * 0.35 + warp[i] * 0.25)
        tone[i] = 0.9 + a * b * 0.045 + Math.max(0, weft[i]) * 0.1 - Math.max(0, -warp[i]) * 0.06
      }
    }
    // What the shade looks like lit from within: brightest at the height of the light source, with the threads showing.
    const g = 256
    const streakX = noise(g, g, 43, [
      [2, 90, 0.6],
      [4, 200, 0.4],
    ])
    const streakY = noise(g, g, 44, [
      [120, 2, 0.6],
      [220, 3, 0.4],
    ])
    return {
      map: grey(s, s, (i) => tone[i], true),
      normalMap: normalMap(s, s, height, 2.2),
      glow: grey(
        g,
        g,
        (i) => {
          const v = 1 - Math.floor(i / g) / g
          // Brightest level with the globe, darker toward both rings and darkest right at them, where the hem is double.
          const band = 0.26 + 0.74 * Math.exp(-Math.pow((v - 0.52) / 0.3, 2))
          const hem = v < 0.035 || v > 0.965 ? 0.55 : 1
          const lin = band * hem * (1 + streakX[i] * 0.1 + streakY[i] * 0.07)
          return Math.pow(clamp01(lin), 1 / 2.2)
        },
        true,
      ),
    }
  })
}

/** Lacquer: the faint orange-peel of a powder coat, and slow changes in how matt it is. */
export function lacquer() {
  return once('lacquer', () => {
    const s = 256
    const peel = noise(s, s, 51, [
      [36, 36, 0.6],
      [90, 90, 0.4],
    ])
    const wear = noise(s, s, 52, [
      [3, 3, 0.6],
      [9, 9, 0.4],
    ])
    return { normalMap: normalMap(s, s, peel, 0.55), roughnessMap: grey(s, s, (i) => clamp01(0.9 + wear[i] * 0.1)) }
  })
}

/** Brushed brass: fine scratches that run around the turned part. */
export function brushed() {
  return once('brushed', () => {
    const w = 512
    const h = 512
    const scratch = noise(w, h, 61, [
      [3, 256, 0.45],
      [8, 512, 0.55],
    ])
    const wear = noise(w, h, 62, [
      [4, 4, 0.6],
      [10, 8, 0.4],
    ])
    return { normalMap: normalMap(w, h, scratch, 0.5), roughnessMap: grey(w, h, (i) => clamp01(0.8 + scratch[i] * 0.16 + wear[i] * 0.08)) }
  })
}

/** Speckled stoneware. */
export function stoneware() {
  return once('stoneware', () => {
    const s = 256
    const fine = noise(s, s, 71, [[128, 128, 1]])
    const body = noise(s, s, 72, [
      [5, 5, 0.6],
      [20, 20, 0.4],
    ])
    return {
      map: grey(s, s, (i) => clamp01(0.9 + body[i] * 0.06 - Math.max(0, fine[i] - 0.62) * 1.5), true),
      normalMap: normalMap(s, s, fine, 0.35),
    }
  })
}

/** Braided textile cable. */
export function braid() {
  return once('braid', () => {
    const s = 32
    const height = new Float32Array(s * s)
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) height[y * s + x] = Math.sin(((x + y) / s) * Math.PI * 4) * Math.sin(((x - y) / s) * Math.PI * 4)
    return { normalMap: normalMap(s, s, height, 1.6) }
  })
}

/** A copy of a shared texture with its own repeat. The pixels stay shared. */
export function tiled(tex: Texture, rx: number, ry: number) {
  const t = tex.clone()
  t.repeat.set(rx, ry)
  t.needsUpdate = true
  return t
}
