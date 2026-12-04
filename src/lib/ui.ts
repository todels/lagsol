import { useEffect, useState, useSyncExternalStore } from 'react'

/* ---------- prefers-reduced-motion, live ---------- */
const REDUCE = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia(REDUCE).matches
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion)
  useEffect(() => {
    const mq = window.matchMedia(REDUCE)
    const onChange = () => setReduced(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

/* ---------- viewport gate ---------- */
export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

/* ---------- tiny shared state: is the hero lamp lit, is the header over the dark room ---------- */
type Chrome = { lit: boolean; overNatt: boolean }
let chrome: Chrome = { lit: true, overNatt: false }
const listeners = new Set<() => void>()

export function setChrome(patch: Partial<Chrome>) {
  const next = { ...chrome, ...patch }
  if (next.lit === chrome.lit && next.overNatt === chrome.overNatt) return
  chrome = next
  listeners.forEach((l) => l())
}

export function useChrome() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => chrome,
  )
}
