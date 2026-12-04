/* ------------------------------------------------------------------
   Shapes and room layout, in metres.

   Plain geometry with no React in it. It is read twice: by the site,
   which draws it, and by scripts/bake.mjs, which traces light through
   exactly the same triangles and writes the light maps in public/ljus.
   Change a measure here and run `npm run bake`.

   The files import each other with their .ts ending because Node
   runs them directly for the bake.
------------------------------------------------------------------- */
export { BENCH_TOP, CEILING_Y } from './constants.ts'
export { DAGG, KUPA, STAM, UNIT_CANDELA, lampParts } from './lamps.ts'
export { patchGeometry } from './patches.ts'
export { ROOM_IDS, buildRoom } from './rooms.ts'
export type { Emit, Part, Patch, Placement, RoomDef, Slot } from './types.ts'
