import { use, useEffect, useMemo } from 'react'
import { MeshStandardMaterial, Vector2, type Material, type Texture } from 'three'
import type { RoomId } from '../lib/light'
import { lightMap, loadBake, useStageLight, vertexLight, withBakedLight } from './bake'
import { buildRoom, patchGeometry, type Slot } from './shapes/index.ts'
import { ash, boards, braid, lacquer, plaster, stoneware, tiled } from './surfaces'

/**
 * The room: a limewashed wall, a floor of pale boards, an ash bench or table.
 * These surfaces take their light from the bake. The small things that stand
 * on them are lit live.
 */
export function Room({ room }: { room: RoomId }) {
  const def = buildRoom(room)
  const baked = use(loadBake(room))
  const { bake } = useStageLight()

  const built = useMemo(() => {
    const textures: Texture[] = []
    const materials: Material[] = []
    const own = <T extends Texture>(t: T) => {
      textures.push(t)
      return t
    }
    const keep = <T extends Material>(m: T) => {
      materials.push(m)
      return m
    }

    const wall = plaster()
    const wood = ash()
    const floor = boards()
    const coat = lacquer()

    // Patch coordinates are in metres, so a repeat is one over the size of a tile.
    const surface: Partial<Record<Slot, () => MeshStandardMaterial>> = {
      wall: () =>
        new MeshStandardMaterial({
          color: '#dcd7cc',
          roughness: 0.94,
          map: own(tiled(wall.map, 1 / 2.4, 1 / 2.4)),
          normalMap: own(tiled(wall.normalMap, 1 / 2.4, 1 / 2.4)),
          normalScale: new Vector2(0.45, 0.45),
        }),
      floor: () =>
        new MeshStandardMaterial({
          roughness: 0.4,
          map: own(tiled(floor.map, 1 / 2.56, 1 / 2.56)),
          normalMap: own(tiled(floor.normalMap, 1 / 2.56, 1 / 2.56)),
          normalScale: new Vector2(0.6, 0.6),
        }),
      wood: () =>
        new MeshStandardMaterial({
          roughness: 0.66,
          map: own(tiled(wood.map, 1 / 1.6, 1 / 0.8)),
          normalMap: own(tiled(wood.normalMap, 1 / 1.6, 1 / 0.8)),
          roughnessMap: own(tiled(wood.roughnessMap, 1 / 1.6, 1 / 0.8)),
          normalScale: new Vector2(0.35, 0.35),
        }),
      trim: () => new MeshStandardMaterial({ color: '#e7e4dd', roughness: 0.5 }),
    }

    const patches = def.patches.map((patch) => {
      const material = keep(withBakedLight(surface[patch.slot]!(), bake))
      material.lightMap = own(lightMap(baked.patches[patch.id]))
      return { id: patch.id, geometry: patchGeometry(patch), material }
    })

    const slots: Partial<Record<Slot, Material>> = {
      trim: keep(new MeshStandardMaterial({ color: '#e9e7e1', roughness: 0.42 })),
      cord: keep(new MeshStandardMaterial({ color: '#2b2a28', roughness: 0.85, normalMap: own(tiled(braid().normalMap, 260, 2)), normalScale: new Vector2(0.8, 0.8) })),
      dark: keep(new MeshStandardMaterial({ color: '#1b1b1a', roughness: 0.5, normalMap: own(tiled(coat.normalMap, 10, 10)), normalScale: new Vector2(0.2, 0.2) })),
      ceramic: keep(
        new MeshStandardMaterial({
          color: '#cdc6b8',
          roughness: 0.8,
          map: own(tiled(stoneware().map, 5, 3)),
          normalMap: own(tiled(stoneware().normalMap, 5, 3)),
          normalScale: new Vector2(0.4, 0.4),
        }),
      ),
    }
    Object.values(slots).forEach((m) => withBakedLight(m, bake, 'vertex'))
    const props = def.props.map((part) => ({ key: part.key, slot: part.slot, geometry: vertexLight(part.geometry, baked.objects[`prop:${part.key}`]) }))
    return { patches, props, slots, textures, materials }
  }, [def, baked, bake])

  useEffect(
    () => () => {
      built.patches.forEach((p) => p.geometry.dispose())
      built.materials.forEach((m) => m.dispose())
      built.textures.forEach((t) => t.dispose())
    },
    [built],
  )

  return (
    <group>
      {built.patches.map((p) => (
        <mesh key={p.id} geometry={p.geometry} material={p.material} />
      ))}
      {built.props.map((part) => (
        <mesh key={part.key} geometry={part.geometry} material={built.slots[part.slot]} />
      ))}
    </group>
  )
}
