import { loadBake } from './bake'
import { ROOM_IDS } from './shapes/index.ts'
import { ash, boards, braid, brushed, lacquer, linen, plaster, stoneware } from './surfaces'

const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/** Generates every procedural surface and unpacks every room's light, one piece at a time so the page stays responsive. */
export async function warmSurfaces() {
  for (const make of [plaster, ash, boards, linen, lacquer, brushed, stoneware, braid]) {
    make()
    await pause()
  }
  for (const id of ROOM_IDS) {
    await loadBake(id)
    await pause()
  }
}
