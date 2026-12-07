import { useSyncExternalStore } from 'react'
import type { Finish, LampId } from './products'

/* ------------------------------------------------------------------
   The 3D views that stay alive.

   There are three: the hero, the line-up and the product view. Each
   is built once and then kept for as long as the site is open. A page
   does not build its view; it has a slot, and the view's element is
   moved into the slot when the page is shown and parked out of sight
   when it is not. That is why a view never has to load a second time.

   The pages and the views do not meet as components, so what they
   share lives here: which views exist, which are ready, and what the
   page wants the view to show.
------------------------------------------------------------------- */
export type ViewName = 'hero' | 'trio' | 'product'

/** A value with listeners: the smallest store that React can read. */
function shared<T>(initial: T) {
  let value = initial
  const listeners = new Set<() => void>()
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }
  return {
    get: () => value,
    set(next: T) {
      if (Object.is(next, value)) return
      value = next
      listeners.forEach((l) => l())
    },
    use: () => useSyncExternalStore(subscribe, () => value),
  }
}

/* ---------- where the views live in the page ---------- */
let park: HTMLDivElement | null = null
const hosts = new Map<ViewName, HTMLDivElement>()

/** Out of sight and small, so a parked view holds almost no memory. */
function parking() {
  if (!park) {
    park = document.createElement('div')
    park.setAttribute('aria-hidden', 'true')
    park.inert = true
    park.style.cssText = 'position:fixed;left:0;top:0;width:96px;height:60px;opacity:0;pointer-events:none;z-index:-1;overflow:hidden'
    document.body.appendChild(park)
  }
  return park
}

/** The element a view is drawn in. It is created parked. */
export function viewHost(name: ViewName) {
  let host = hosts.get(name)
  if (!host) {
    host = document.createElement('div')
    host.style.cssText = 'position:absolute;inset:0'
    hosts.set(name, host)
    parking().appendChild(host)
  }
  return host
}

export function parkView(name: ViewName) {
  parking().appendChild(viewHost(name))
}

/* ---------- which views exist ---------- */
export const wantedViews = shared<ViewName[]>([])

/** Asks for a view to be built, if it has not been already. */
export function wantView(name: ViewName) {
  if (!wantedViews.get().includes(name)) wantedViews.set([...wantedViews.get(), name])
}

/* ---------- which views have a finished picture ---------- */
export const heroReady = shared(false)
export const lineupReady = shared(false)
/** The lamp the product view is showing a finished picture of, if any. */
export const productShown = shared<LampId | null>(null)

/* ---------- what the pages ask the views to show ---------- */
/** The hero follows the page's scroll. `jump` tells it to go there at once instead of easing. */
export const hero = {
  progress: { current: 0 },
  wake: { current: null as (() => void) | null },
  jump: { current: false },
}

/** The lamp pointed at in the line-up, or null for all three. */
export const lineupActive = shared<LampId | null>(null)

export type ProductAsk = { id: LampId; finish: Finish; on: boolean; kelvin: number; label: string }
export const productAsk = shared<ProductAsk | null>(null)

/** What the product view calls when the lamp is clicked or the view is turned. Set by the page that is showing it. */
export const productHandlers = { toggle: () => {}, interact: () => {} }
