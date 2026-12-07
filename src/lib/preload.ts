import { useSyncExternalStore } from 'react'
import { fetchLight, type RoomId } from './light'

/* ------------------------------------------------------------------
   Loading the whole site ahead of time.

   The entry page starts this. Everything the site needs later is
   fetched and prepared while the visitor is still there: the 3D code,
   the baked light of all four rooms, the procedural surfaces, the
   hero view itself and a first drawing of every other 3D view. Each
   finished step is reported here, which is what the progress bar shows.
------------------------------------------------------------------- */
const ROOMS: RoomId[] = ['dagg', 'stam', 'kupa', 'trio']

/** How much of the wait each step stands for. */
const WEIGHT: Record<string, number> = {
  code: 3,
  surfaces: 2,
  hero: 2,
  ...Object.fromEntries(ROOMS.map((id) => [`light:${id}`, 1])),
  ...Object.fromEntries(ROOMS.map((id) => [`view:${id}`, 1])),
}
const TOTAL = Object.values(WEIGHT).reduce((a, b) => a + b, 0)

const done = new Set<string>()
const listeners = new Set<() => void>()
let fraction = 0
let started = false

export function markLoaded(step: string) {
  if (!(step in WEIGHT) || done.has(step)) return
  done.add(step)
  let sum = 0
  done.forEach((s) => (sum += WEIGHT[s]))
  fraction = sum / TOTAL
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** 0 to 1. The site is ready to open at 1. */
export function useLoadProgress() {
  return useSyncExternalStore(subscribe, () => fraction)
}

export function startPreload() {
  if (started) return
  started = true
  const lights = ROOMS.map((id) => fetchLight(id).then(() => markLoaded(`light:${id}`), () => markLoaded(`light:${id}`)))
  import('../three/stages').then(
    () => markLoaded('code'),
    () => markLoaded('code'),
  )
  // The surfaces are generated once the light is down, so they do not compete with the downloads.
  Promise.all(lights)
    .then(() => import('../three/warm'))
    .then((m) => m.warmSurfaces())
    .then(
      () => markLoaded('surfaces'),
      () => markLoaded('surfaces'),
    )
  // Nobody is kept waiting for ever: after this long the site opens with whatever is ready.
  window.setTimeout(() => Object.keys(WEIGHT).forEach(markLoaded), 30000)
}
