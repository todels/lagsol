import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

/** Smooth wheel scrolling. Not started at all when the visitor asks for reduced motion. */
export function startSmoothScroll(reduced: boolean) {
  if (reduced) return
  const instance = new Lenis({ lerp: 0.115, wheelMultiplier: 0.95 })
  lenis = instance
  instance.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => instance.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    instance.destroy()
    if (lenis === instance) lenis = null
  }
}

/** Holds the page still, for as long as something lies over it. */
export function lockScroll(locked: boolean) {
  document.documentElement.style.overflow = locked ? 'hidden' : ''
  if (locked) lenis?.stop()
  else {
    lenis?.start()
    ScrollTrigger.refresh()
  }
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  window.scrollTo(0, 0)
}

export function scrollToElement(el: HTMLElement, offset = 0) {
  if (lenis) lenis.scrollTo(el, { offset, duration: 0.9 })
  else el.scrollIntoView({ block: 'start' })
}

export { ScrollTrigger }
