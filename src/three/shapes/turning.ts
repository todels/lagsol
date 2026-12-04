/* Helpers for parts that are turned on a lathe, bent from tube or simply moved into place. */
import { BufferGeometry, CatmullRomCurve3, LatheGeometry, SplineCurve, TubeGeometry, Vector2, Vector3 } from 'three'

export const v2 = (r: number, y: number) => new Vector2(Math.max(r, 1e-4), y)

/** Circle arc in the profile plane, angles in degrees. */
export function arc(cx: number, cy: number, r: number, from: number, to: number, steps = 6) {
  const pts: Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    pts.push(v2(cx + r * Math.cos(a), cy + r * Math.sin(a)))
  }
  return pts
}

/** A dome with a soft shoulder: a superellipse from the rim up to the crown. */
export function dome(rx: number, ry: number, y0: number, power: number, steps: number) {
  const pts: Vector2[] = []
  for (let i = 0; i <= steps; i++) {
    // More points near the rim and the crown, where the curve turns fastest.
    const s = i / steps
    const t = (s * s * (3 - 2 * s) * Math.PI) / 2
    pts.push(v2(rx * Math.pow(Math.cos(t), 2 / power), y0 + ry * Math.pow(Math.sin(t), 2 / power)))
  }
  return pts
}

export const smooth = (pts: Vector2[], n: number) => new SplineCurve(pts).getPoints(n).map((p) => v2(p.x, p.y))

export const lathe = (pts: Vector2[], seg = 96) => new LatheGeometry(pts, seg)

export function at<T extends BufferGeometry>(g: T, x: number, y: number, z: number) {
  g.translate(x, y, z)
  return g
}

/** Turns a surface to face the other way: for the inside of a shade. */
export function inward<T extends BufferGeometry>(g: T) {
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

export function tube(points: [number, number, number][], radius: number, segments: number) {
  const curve = new CatmullRomCurve3(
    points.map((p) => new Vector3(p[0], p[1], p[2])),
    false,
    'centripetal',
  )
  return new TubeGeometry(curve, segments, radius, 10, false)
}
