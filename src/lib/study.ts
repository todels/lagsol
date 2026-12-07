import { useSyncExternalStore } from 'react'

/* ------------------------------------------------------------------
   The survey. There are two versions, and each visitor is given one.
   Which one is decided by a small service that counts the answers to
   both and answers with the address of the one that is behind, so the
   two stay even. The choice is kept for as long as the tab is open, so a
   visitor always comes back to the same version.
------------------------------------------------------------------- */
const SURVEYS = [
  'https://docs.google.com/forms/d/e/1FAIpQLSfn5rDiessxquFsKTPDY_k0BMPPe97i94PE4ssWigZSm_Tl3Q/viewform',
  'https://docs.google.com/forms/d/e/1FAIpQLSdYLk66S0g7915Baoup_7jF9pxhNG0c5aRYf7g8OZa3l6y2Ew/viewform',
]

/** Address of the service that hands out a version. While this is empty no survey is offered at all. */
const ASSIGN_URL = 'https://script.google.com/macros/s/AKfycbwPZIke0eWLj7Aay00rhwiEgzLRi_ruAgHlbWR0ARtZ6o8HVi2OUDHtDxYcuk8s7zQ4aw/exec'

/** Whether a version is handed out at all. */
export const surveyOffered = Boolean(ASSIGN_URL)

/** The second version comes with one more line on the entry page, read before the site is seen. */
export const informed = (url: string | null) => url === SURVEYS[1]

const KEY = 'lagsol.enkat'
/** The service can take a few seconds to wake. The visitor is reading the entry page meanwhile, so there is time. */
const WAIT_MS = 15000

/** Only the two known surveys are ever linked to, whatever the service or the storage says. */
const known = (url: unknown) => {
  const plain = typeof url === 'string' ? url.split('?')[0] : ''
  return SURVEYS.includes(plain) ? plain : null
}

const stored = () => {
  try {
    return known(sessionStorage.getItem(KEY))
  } catch {
    return null
  }
}

let version: string | null = stored()
let asked = false
const listeners = new Set<() => void>()

function settle(url: string) {
  version = url
  try {
    sessionStorage.setItem(KEY, url)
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
    .then((answer: { url?: unknown }) => {
      const url = known(answer.url)
      if (!url) throw new Error('no known survey in the answer')
      settle(url)
    })
    // If the service cannot be reached the visitor still gets a survey: one of the two, by chance.
    .catch(() => settle(SURVEYS[Math.random() < 0.5 ? 0 : 1]))
    .finally(() => window.clearTimeout(timer))
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** The address of this visitor's survey, or null while it is not known (or while no survey is offered). */
export function useSurveyUrl() {
  const url = useSyncExternalStore(subscribe, () => version)
  return ASSIGN_URL ? url : null
}
