/* Writes the geometry of one room as OBJ files, one per part, for rendering in another program.
   Run: node scripts/export-obj.mjs <room> <folder> */
import { mkdirSync, writeFileSync } from 'node:fs'
import { buildRoom, lampParts, patchGeometry } from '../src/three/shapes/index.ts'

const [room, out] = process.argv.slice(2)
const scene = buildRoom(room)
mkdirSync(out, { recursive: true })

function write(name, geometry, offset = [0, 0, 0]) {
  const pos = geometry.attributes.position
  const nor = geometry.attributes.normal
  const uv = geometry.attributes.uv
  const lines = []
  for (let i = 0; i < pos.count; i++) lines.push(`v ${pos.getX(i) + offset[0]} ${pos.getY(i) + offset[1]} ${pos.getZ(i) + offset[2]}`)
  for (let i = 0; i < pos.count; i++) lines.push(uv ? `vt ${uv.getX(i)} ${uv.getY(i)}` : 'vt 0 0')
  for (let i = 0; i < pos.count; i++) lines.push(`vn ${nor.getX(i)} ${nor.getY(i)} ${nor.getZ(i)}`)
  const index = geometry.index
  const count = index ? index.count : pos.count
  for (let t = 0; t < count; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (index ? index.getX(t + k) : t + k) + 1)
    lines.push(`f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}`)
  }
  writeFileSync(`${out}/${name}.obj`, lines.join('\n'))
}

for (const patch of scene.patches) write(`${patch.slot}__patch-${patch.id}`, patchGeometry(patch))
for (const part of scene.shell) write(`shell__${part.key}`, part.geometry)
for (const part of scene.props) write(`${part.slot}__prop-${part.key.replace(/[^a-z0-9-]/gi, '_')}`, part.geometry)
scene.lamps.forEach((lamp, i) => {
  for (const part of lampParts(lamp.id, lamp.drop)) if (!part.hidden) write(`${part.slot}__lamp${i}-${lamp.id}-${part.key}`, part.geometry, lamp.position)
})
console.log(`${room}: wrote ${scene.patches.length + scene.shell.length + scene.props.length} room parts and the lamps to ${out}`)
