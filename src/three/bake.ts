import { createContext, useContext } from 'react'
import { ClampToEdgeWrapping, DataTexture, DataUtils, Float16BufferAttribute, HalfFloatType, LinearFilter, RepeatWrapping, RGBAFormat, ShaderChunk, type Color, type BufferGeometry, type Material, type Object3D, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'
import { fetchLight, type RoomId } from '../lib/light'

/* ------------------------------------------------------------------
   Baked light.

   scripts/bake.mjs has traced how much light every light source puts
   on the walls, the floor and the furniture. A light map holds one
   channel per source: 0 is the dusk from the window, 1 to 3 are the
   lamps in the room. The site only decides how strong and what colour
   each source is right now, so switching a lamp, dimming it or turning
   the colour temperature costs nothing.
------------------------------------------------------------------- */
type BakedPatch = { cols: number; rows: number; wrapU: boolean; data: Uint16Array }
export type Baked = { patches: Record<string, BakedPatch>; objects: Record<string, Uint16Array> }

const loads = new Map<RoomId, Promise<Baked>>()

async function fetchBake(id: RoomId): Promise<Baked> {
  let buf = await fetchLight(id)
  const head = new Uint8Array(buf, 0, 2)
  // The file is gzip. A server may already have unpacked it on the way.
  if (head[0] === 0x1f && head[1] === 0x8b) {
    buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }
  const view = new DataView(buf)
  const length = view.getUint32(4, true)
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, length))) as {
    patches: { id: string; cols: number; rows: number; wrapU: boolean; offset: number; length: number }[]
    objects?: { key: string; offset: number; length: number }[]
  }
  const base = 8 + length
  const out: Baked = { patches: {}, objects: {} }
  for (const p of header.patches) out.patches[p.id] = { cols: p.cols, rows: p.rows, wrapU: p.wrapU, data: new Uint16Array(buf, base + p.offset * 2, p.length) }
  for (const o of header.objects ?? []) out.objects[o.key] = new Uint16Array(buf, base + o.offset * 2, o.length)
  return out
}

/** If a light map cannot be fetched the room is still drawn, evenly and dimly lit, instead of failing. */
export function loadBake(id: RoomId) {
  let hit = loads.get(id)
  if (!hit) {
    hit = fetchBake(id).catch(() => ({ patches: {}, objects: {} }) as Baked)
    loads.set(id, hit)
  }
  return hit
}

const EVEN: BakedPatch = { cols: 1, rows: 1, wrapU: false, data: new Uint16Array([DataUtils.toHalfFloat(0.1), 0, 0, 0]) }

export function lightMap(patch: BakedPatch = EVEN) {
  const tex = new DataTexture(patch.data, patch.cols, patch.rows, RGBAFormat, HalfFloatType)
  tex.minFilter = tex.magFilter = LinearFilter
  tex.wrapS = patch.wrapU ? RepeatWrapping : ClampToEdgeWrapping
  tex.wrapT = ClampToEdgeWrapping
  tex.channel = 1
  tex.needsUpdate = true
  return tex
}

/** Gives a lamp part or a small thing its baked light, one value per vertex. */
export function vertexLight(geometry: BufferGeometry, data: Uint16Array | undefined) {
  const count = geometry.attributes.position.count
  let values = data
  if (!values || values.length !== count * 4) {
    values = new Uint16Array(count * 4)
    const dim = DataUtils.toHalfFloat(0.1)
    for (let i = 0; i < count; i++) values[i * 4] = dim
  }
  geometry.setAttribute('bake', new Float16BufferAttribute(values, 4))
  return geometry
}

/**
 * For a thin ring: every cross-section takes the light of its brightest vertex. The vertices that sit
 * inside the wall the ring finishes were baked in the dark, and would otherwise bleed out as specks.
 * `along` is the number of vertices round the ring (the mesh is rows of that length).
 */
export function ringLight(data: Uint16Array | undefined, along: number) {
  if (!data || (data.length / 4) % along !== 0) return data
  const rows = data.length / 4 / along
  const out = new Uint16Array(data.length)
  for (let i = 0; i < along; i++) {
    for (let c = 0; c < 4; c++) {
      // Half floats above zero keep their order as integers, so the largest bit pattern is the brightest value.
      let best = 0
      for (let j = 0; j < rows; j++) best = Math.max(best, data[(j * along + i) * 4 + c])
      for (let j = 0; j < rows; j++) out[(j * along + i) * 4 + c] = best
    }
  }
  return out
}

/** Strength and colour of each baked light source, shared by every baked surface on a stage. */
export type BakeUniform = { value: Color[] }

export type StageLightValue = {
  bake: BakeUniform
  room: RoomId
  /** Lamps step out of the picture while the room is captured for their reflections. */
  lamps: Set<Object3D>
  /** Set when a lamp's light has changed, so the reflections are captured again. */
  stale: { current: boolean }
}

export const StageLight = createContext<StageLightValue | null>(null)
export const useStageLight = () => useContext(StageLight)!

const swap = (source: string, find: string, put: string) => {
  if (!source.includes(find)) throw new Error(`bake: shader text not found: ${find}`)
  return source.replace(find, put)
}

// Diffuse light on a baked surface comes from its light map alone. Lamps still give it their highlight.
const PARS = swap(
  swap(ShaderChunk.lights_physical_pars_fragment, 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );', ''),
  'reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );',
  '',
)
const MAPS = swap(
  swap(
    swap(
      ShaderChunk.lights_fragment_maps,
      'vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;',
      'vec3 lightMapIrradiance = lightMapTexel.r * uBake[ 0 ] + lightMapTexel.g * uBake[ 1 ] + lightMapTexel.b * uBake[ 2 ] + lightMapTexel.a * uBake[ 3 ];',
    ),
    'irradiance += lightMapIrradiance;',
    'irradiance = lightMapIrradiance;',
  ),
  'iblIrradiance += getIBLIrradiance( geometryNormal );',
  '',
)

const SUM = 'r * uBake[ 0 ] + BAKE.g * uBake[ 1 ] + BAKE.b * uBake[ 2 ] + BAKE.a * uBake[ 3 ]'
const MAPS_VERTEX = swap(
  swap(ShaderChunk.lights_fragment_maps, '#if defined( RE_IndirectDiffuse )', `#if defined( RE_IndirectDiffuse )\n\n\tirradiance = vBake.${SUM.replaceAll('BAKE', 'vBake')};`),
  'iblIrradiance += getIBLIrradiance( geometryNormal );',
  '',
)

/** `map`: light from a light map (walls, floor, furniture). `vertex`: light stored on the vertices (lamps, small things). */
export function withBakedLight<T extends Material>(material: T, bake: BakeUniform, mode: 'map' | 'vertex' = 'map'): T {
  const before = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.uBake = bake
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uBake[ 4 ];${mode === 'vertex' ? '\nvarying vec4 vBake;' : ''}`)
      .replace('#include <lights_physical_pars_fragment>', PARS)
      .replace('#include <lights_fragment_maps>', mode === 'vertex' ? MAPS_VERTEX : MAPS)
    if (mode === 'vertex') {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 bake;\nvarying vec4 vBake;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvBake = bake;')
    }
  }
  material.customProgramCacheKey = () => `lagsol-baked-${mode}-${key}`
  return material
}
