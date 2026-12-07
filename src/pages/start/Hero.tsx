import { lazy, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { StageFrame } from '../../components/StageFrame'
import { fetchLight, fetchLightWhenIdle } from '../../lib/light'
import { POSTERS } from '../../lib/posters'
import { markLoaded } from '../../lib/preload'
import { ScrollTrigger } from '../../lib/scroll'
import { setChrome, useReducedMotion } from '../../lib/ui'

const HeroStage = lazy(() => import('../../three/stages').then((m) => ({ default: m.HeroStage })))

/* ------------------------------------------------------------------
   Hero: the room at dusk, shown in a frame on the light page with the
   header above it. Scrolling opens the frame to the whole screen and
   then switches the lamp on.
------------------------------------------------------------------- */
const OPEN_BY = 0.28

export function Hero() {
  const reduced = useReducedMotion()
  const track = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const cue = useRef<HTMLParagraphElement>(null)
  const progress = useRef(0)
  const wake = useRef<(() => void) | null>(null)

  // The room's light is asked for at once, so it downloads beside the 3D code. The line-up's light follows when the hero is up.
  useEffect(() => void fetchLight('dagg'), [])

  useEffect(() => {
    // The frame's edges are set in whole pixels, so they stay crisp at every step of the opening.
    let open = 0
    const place = () => {
      if (!screen.current || !frame.current || !copy.current) return
      const closed = 1 - open
      const gutter = parseFloat(getComputedStyle(copy.current).paddingLeft)
      const nav = parseFloat(getComputedStyle(document.documentElement).fontSize) * 4.5
      const side = Math.round(closed * gutter)
      frame.current.style.clipPath = `inset(${Math.round(closed * nav)}px ${side}px ${Math.round(closed * gutter * 0.62)}px ${side}px round ${Math.round(closed * 5)}px)`
      screen.current.style.setProperty('--open', open.toFixed(4))
    }
    place()
    window.addEventListener('resize', place)
    const done = () => {
      window.removeEventListener('resize', place)
      setChrome({ overNatt: false, lit: true })
    }

    setChrome({ overNatt: false, lit: reduced })
    if (reduced || !track.current) return done

    let inHero = true
    const header = () => setChrome({ overNatt: inHero && open > 0.82 })
    const drive = ScrollTrigger.create({
      trigger: track.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate(self) {
        progress.current = self.progress
        wake.current?.()
        // The frame opens during the first part of the scroll, eased at both ends.
        const t = Math.min(1, self.progress / OPEN_BY)
        open = t * t * (3 - 2 * t)
        place()
        header()
        setChrome({ lit: self.progress > 0.42 })
        if (cue.current) cue.current.style.opacity = String(Math.max(0, 1 - self.progress * 9))
      },
    })
    const leave = ScrollTrigger.create({
      trigger: track.current,
      start: 'top top',
      end: 'bottom top+=72',
      onToggle(self) {
        inHero = self.isActive
        header()
      },
    })
    return () => {
      drive.kill()
      leave.kill()
      done()
    }
  }, [reduced])

  return (
    <div ref={track} className={reduced ? 'h-screen min-h-[40rem]' : 'h-[250vh]'}>
      <section ref={screen} aria-labelledby="hero-rubrik" className="hero sticky top-0 h-screen min-h-[40rem] overflow-hidden bg-kalk">
        <div ref={frame} className="hero-frame on-natt absolute inset-0 bg-natt text-kalk">
          <StageFrame decorative poster={POSTERS.hero} className="absolute inset-0">
            {(onReady) => (
              <HeroStage
                progressRef={progress}
                wakeRef={wake}
                reduced={reduced}
                onReady={() => {
                  onReady()
                  markLoaded('hero')
                  fetchLightWhenIdle('trio')
                }}
              />
            )}
          </StageFrame>
          {/* Keeps the headline legible when the wall behind it is lit */}
          <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(90deg, rgb(10 12 15 / 0.66) 0%, rgb(10 12 15 / 0.46) 34%, rgb(10 12 15 / 0) 60%)' }} aria-hidden="true" />
          <div ref={copy} className="hero-copy wrap pointer-events-none absolute inset-0 flex flex-col justify-end pb-[clamp(3.5rem,9vh,7rem)]">
            <h1 id="hero-rubrik" className="max-w-[9.5em] text-display font-medium" style={{ animation: 'page-in 900ms var(--ease-out) 120ms both' }}>
              Ljus för den mörka halvan av året.
            </h1>
            <p className="mt-7 max-w-[25rem] text-lead text-kalk/85" style={{ animation: 'page-in 900ms var(--ease-out) 260ms both' }}>
              Lågsol formger och tillverkar lampor i Tranås. En för bordet, en för golvet och en för taket.
            </p>
            <div className="pointer-events-auto mt-9" style={{ animation: 'page-in 900ms var(--ease-out) 380ms both' }}>
              <Link to="/lampor" className="btn btn-light">
                Se lamporna
              </Link>
            </div>
          </div>
          {!reduced && (
            <p ref={cue} className="hero-cue pointer-events-none absolute bottom-8 right-[var(--gutter)] flex items-center gap-3 text-small text-kalk/80" aria-hidden="true">
              Skrolla för att tända
              <span className="relative block h-9 w-px overflow-hidden bg-white/25">
                <span className="absolute inset-x-0 top-0 h-3 bg-glod" style={{ animation: 'cue 1.9s var(--ease-in-out) infinite' }} />
              </span>
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
