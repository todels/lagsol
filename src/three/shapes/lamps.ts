/* The three lamps, in metres. Origin: Dagg and Stam stand on it, Kupa hangs with its lower rim on it. */
import { CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import type { LampId } from '../../lib/products.ts'
import { arc, at, dome, inward, lathe, smooth, tube, v2 } from './turning.ts'
import type { Part } from './types.ts'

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
    { key: 'rim', geometry: at(new TorusGeometry(g.rimR - wall / 2, 0.0021, 10, 96).rotateX(Math.PI / 2), 0, g.rimY, 0), slot: 'body', albedo: 0.5, ring: true },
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
    { key: 'ring-top', geometry: at(new TorusGeometry(s.topR, 0.0027, 10, 96).rotateX(Math.PI / 2), 0, top, 0), slot: 'body', albedo: 0.5, ring: true },
    { key: 'ring-bottom', geometry: at(new TorusGeometry(s.bottomR, 0.0027, 10, 96).rotateX(Math.PI / 2), 0, bottom, 0), slot: 'body', albedo: 0.5, ring: true },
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
    { key: 'rim', geometry: new TorusGeometry(k.rimR - 0.0015, 0.0022, 10, 96).rotateX(Math.PI / 2), slot: 'body', albedo: 0.5, ring: true },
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
