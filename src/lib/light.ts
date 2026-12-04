/* ------------------------------------------------------------------
   The baked light of a room, as a download.

   This lives outside the 3D code on purpose: a page can ask for a
   room's light the moment it starts to render, so the file comes down
   beside the 3D code instead of after it.
------------------------------------------------------------------- */
export type RoomId = 'dagg' | 'stam' | 'kupa' | 'trio'

const pending = new Map<RoomId, Promise<ArrayBuffer>>()

export function fetchLight(id: RoomId): Promise<ArrayBuffer> {
  let hit = pending.get(id)
  if (!hit) {
    hit = fetch(`${import.meta.env.BASE_URL}ljus/${id}.ljus`).then((res) => {
      if (!res.ok) throw new Error(`Ljuset för ${id} gick inte att hämta`)
      return res.arrayBuffer()
    })
    // A failed download is handled where the light is used; here it must only not go unhandled.
    hit.catch(() => undefined)
    pending.set(id, hit)
  }
  return hit
}

/** Fetches a room's light when the browser has nothing better to do. */
export function fetchLightWhenIdle(id: RoomId) {
  const run = () => void fetchLight(id)
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 4000 })
  else setTimeout(run, 1500)
}
