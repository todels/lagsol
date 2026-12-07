import { useSyncExternalStore } from 'react'

/* ------------------------------------------------------------------
   The survey. There are two versions, and each visitor is given one.
   Which one is decided by a small service that counts the answers to
   both and hands the next visitor the one that is behind, so the two
   stay even. The choice is kept for as long as the tab is open, so a
   visitor always comes back to the same version.
------------------------------------------------------------------- */
const SURVEYS = [
  'https://docs.google.com/forms/d/e/1FAIpQLSfn5rDiessxquFsKTPDY_k0BMPPe97i94PE4ssWigZSm_Tl3Q/viewform',
  'https://docs.google.com/forms/d/e/1FAIpQLSdYLk66S0g7915Baoup_7jF9pxhNG0c5aRYf7g8OZa3l6y2Ew/viewform',
]

/** Address of the service that hands out a version. While this is empty no survey is offered at all. */
const ASSIGN_URL = ''

const KEY = 'lagsol.enkat'
const WAIT_MS = 6000

const stored = () => {
  try {
    const n = Number(sessionStorage.getItem(KEY))
    return n === 1 || n === 2 ? n : null
  } catch {
    return null
  }
}

let version: number | null = stored()
let asked = false
const listeners = new Set<() => void>()

function settle(n: number) {
  version = n
  try {
    sessionStorage.setItem(KEY, String(n))
  } catch {
    // Without storage the choice still holds until the page is reloaded.
  }
  listeners.forEach((l) => l())
}

/** Asks which version this visitor gets. Safe to call from anywhere, any number of times. */
export function assignSurvey() {
  if (!ASSIGN_URL || version || asked) return
  asked = true
  const timeout = new AbortController()
  const timer = window.setTimeout(() => timeout.abort(), WAIT_MS)
  fetch(ASSIGN_URL, { signal: timeout.signal })
    .then((res) => res.json())
    .then((answer: { group?: unknown }) => {
      if (answer.group !== 1 && answer.group !== 2) throw new Error('no version in the answer')
      settle(answer.group)
    })
    // If the service cannot be reached the visitor still gets a survey: one of the two, by chance.
    .catch(() => settle(Math.random() < 0.5 ? 1 : 2))
    .finally(() => window.clearTimeout(timer))
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** The address of this visitor's survey, or null while it is not known (or while no survey is offered). */
export function useSurveyUrl() {
  const n = useSyncExternalStore(subscribe, () => version)
  return ASSIGN_URL && n ? SURVEYS[n - 1] : null
}
