import { SRGBColorSpace, type Color } from 'three'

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
