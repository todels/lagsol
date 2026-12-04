import { lazy, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { StageFrame, useTitle } from '../components/ui'
import { fetchLight, fetchLightWhenIdle } from '../lib/light'
import { POSTERS } from '../lib/posters'
import { products, type LampId } from '../lib/products'
import { ScrollTrigger } from '../lib/scroll'
import { setChrome, useReducedMotion } from '../lib/ui'

const HeroStage = lazy(() => import('../three/stages').then((m) => ({ default: m.HeroStage })))
const LineupStage = lazy(() => import('../three/stages').then((m) => ({ default: m.LineupStage })))

/* ------------------------------------------------------------------
   Hero: the room at dusk, shown in a frame on the light page with the
   header above it. Scrolling opens the frame to the whole screen and
   then switches the lamp on.
------------------------------------------------------------------- */
const OPEN_BY = 0.28

function Hero() {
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

/* ------------------------------------------------------------------
   Line-up: three lamps in one room. Pointing at one leaves only that lamp on.
------------------------------------------------------------------- */
function Lineup() {
  const reduced = useReducedMotion()
  const [active, setActive] = useState<LampId | null>(null)
  const [near, setNear] = useState(false)
  const host = useRef<HTMLDivElement>(null)

  // The second scene is only built when the visitor is about to reach it.
  useEffect(() => {
    if (!host.current) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          io.disconnect()
        }
      },
      { rootMargin: '700px 0px' },
    )
    io.observe(host.current)
    return () => io.disconnect()
  }, [])

  return (
    <section aria-labelledby="lamporna" className="pt-[clamp(6rem,11vw,10rem)]">
      <div className="wrap">
        <div className="grid-12 items-start border-t border-black pt-5">
          <p className="col-span-3 text-dim">Sortiment</p>
          <h2 id="lamporna" className="col-span-6 text-h1">
            Tre lampor, och inga fler.
          </h2>
          <p className="col-span-3 pt-2 text-dim">Håll pekaren över en lampa för att se vad just den gör med rummet.</p>
        </div>
      </div>
      <div ref={host} className="relative mt-12">
        <StageFrame decorative poster={POSTERS.trio} className="relative aspect-[2.5] w-full">{(onReady) => (near ? <LineupStage active={active} reduced={reduced} onReady={onReady} /> : null)}</StageFrame>
        <ul className="wrap absolute inset-0 grid grid-cols-3" onPointerLeave={() => setActive(null)}>
          {products.map((p) => (
            <li key={p.id} className="relative">
              <Link
                to={`/lampor/${p.id}`}
                aria-label={`${p.name}, ${p.type.toLowerCase()}`}
                className="on-natt group absolute inset-0 flex items-end outline-offset-[-8px]"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(p.id)}
                onFocus={() => setActive(p.id)}
                onBlur={() => setActive(null)}
              >
                <span
                  className="mb-6 ml-1 flex items-baseline gap-3 rounded-full bg-natt/72 px-5 py-2.5 text-kalk backdrop-blur-md transition-[background-color] duration-300 group-hover:bg-natt/90"
                  aria-hidden="true"
                >
                  <span className="text-[1.25rem] font-medium">{p.name}</span>
                  <span className="text-small text-kalk/85">{p.type}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="wrap grid grid-cols-3 gap-x-[clamp(1rem,1.6vw,2rem)] pt-8">
        {products.map((p) => (
          <p key={p.id} className="max-w-[22rem] pl-1 text-[1.125rem] leading-normal text-dim">
            {p.tagline}
          </p>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------
   Section drawing of Dagg, to scale (1 unit = 1 mm).
------------------------------------------------------------------- */
function DaggDrawing() {
  const s = 'var(--color-black)'
  const d = 'var(--color-dim)'
  return (
    <svg viewBox="-70 -52 500 500" className="h-auto w-full" role="img" aria-label="Måttskiss av bordslampan Dagg: höjd 380 millimeter, kupa 280 millimeter i diameter, fot 160 millimeter i diameter.">
      <g fill="none" stroke={s} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
        {/* shade */}
        <path d="M40 104A140 98 0 0 1 320 104" />
        <path d="M40 104h280" />
        <path d="M43 104A137 95 0 0 1 317 104" strokeWidth="0.7" stroke={d} />
        {/* globe */}
        <path d="M134.6 104a52 52 0 1 0 90.8 0" />
        {/* stem and foot */}
        <path d="M173.5 195.5V346M186.5 195.5V346" />
        <path d="M169 346h22M169 354h22" strokeWidth="0.9" />
        <path d="M150 359l19-5h22l19 5" />
        <path d="M100 380v-13a4 4 0 0 1 4-4h152a4 4 0 0 1 4 4v13Z" />
      </g>
      {/* centre line */}
      <path d="M180 -12V392" stroke={d} strokeWidth="0.7" strokeDasharray="14 4 2 4" />
      {/* dimensions */}
      <g stroke={d} strokeWidth="0.8" fill="none">
        <path d="M370 6v374M364 6h12M364 380h12" />
        <path d="M40 -18h280M40 -24v12M320 -24v12" />
        <path d="M100 410h160M100 404v12M260 404v12" />
        <path d="M-34 104v276M-40 104h12M-40 380h12" />
      </g>
      <g fill={d} fontSize="17" fontFamily="var(--font-sans)" textAnchor="middle">
        <text x="398" y="197" transform="rotate(90 398 197)">
          380
        </text>
        <text x="180" y="-28" dy="-2">
          Ø 280
        </text>
        <text x="180" y="436">
          Ø 160
        </text>
        <text x="-48" y="246" transform="rotate(-90 -48 246)">
          276
        </text>
      </g>
    </svg>
  )
}

const materials = [
  {
    name: 'Tryckt metall',
    text: 'Skärmarna trycks för hand över en form i svarven, en i taget. Metoden kallas metalltryckning och ger en skärm helt utan skarvar.',
  },
  {
    name: 'Opalglas',
    text: 'Globen till Dagg blåses i tre lager opalglas på ett glasbruk i Glasriket, sju mil från verkstaden.',
  },
  {
    name: 'Linne',
    text: 'Skärmen till Stam sys i oblekt linne från Hälsingland. Tyget är tätt nog att dölja ljuskällan och glest nog att släppa igenom ett sken.',
  },
  {
    name: 'Mässing',
    text: 'Mässingen borstas och lämnas olackad. Den mörknar med åren och kan poleras upp igen när du vill.',
  },
]

const facts = [
  { name: '2200–4000 K', text: 'Alla våra lampor kan ställas från 2200 kelvin, som en sen eftermiddag i december, till 4000 kelvin, som en klar förmiddag i mars.' },
  { name: 'Ett vrid', text: 'Du vrider en gång och sedan minns lampan ditt val.' },
  { name: 'Dold ljuskälla', text: 'Ljuskällan sitter alltid dold bakom glas, tyg eller en djup skärm. Du ska se ljuset, inte lampan som bländar.' },
]

export default function Start() {
  useTitle('Lågsol – lampor från Tranås')

  return (
    <main id="innehall" tabIndex={-1} className="outline-none">
      <Hero />

      {/* A strict grid: a rule, a narrow label column, the statement, then three facts on the same columns. */}
      <section aria-labelledby="ide" className="wrap pt-[clamp(5rem,9vw,8.5rem)]">
        <div className="grid-12 items-start border-t border-black pt-5">
          <p className="col-span-3 text-dim">Om ljuset</p>
          <h2 id="ide" className="col-span-9 text-[clamp(2rem,3.05vw,3.35rem)] font-medium leading-[1.1] tracking-[-0.026em]">
            Mellan oktober och mars står solen lågt över Sverige. Ljuset är varmt, kommer från sidan och tar slut tidigt på eftermiddagen. Det är det ljuset vi tar med in.
          </h2>
        </div>
        <dl className="grid-12 mt-[clamp(3.5rem,6vw,6rem)]">
          {facts.map((f, i) => (
            <div key={f.name} className={`col-span-3 border-t border-sten-2 pt-5 ${i === 0 ? 'col-start-4' : ''}`}>
              <dt className="tnum text-h3 font-medium">{f.name}</dt>
              <dd className="mt-3 max-w-[22rem] leading-[1.55] text-dim">{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Lineup />

      {/* Same grid as above: a narrow text column, the drawing as a sheet with its title block, then the materials. */}
      <section aria-labelledby="hantverk" className="wrap py-[clamp(5rem,9vw,8.5rem)]">
        <div className="grid-12 items-start border-t border-black pt-5">
          <p className="col-span-3 text-dim">Hantverk</p>
          <h2 id="hantverk" className="col-span-8 text-h1">
            Gjorda i Småland, av material som tål att användas.
          </h2>
        </div>
        <div className="grid-12 mt-[clamp(3.5rem,6vw,6rem)] items-start">
          <div className="col-span-3 pr-[8%]">
            <p className="leading-[1.55] text-dim">
              Vi ritar, trycker, monterar och provar lamporna i vår verkstad i Tranås. Det vi inte kan göra själva köper vi av verkstäder vi kan cykla eller köra till samma dag.
            </p>
            <Link to="/om-oss" className="btn btn-quiet mt-8">
              Läs om verkstaden
            </Link>
          </div>
          <figure className="col-span-4 border border-sten-2 bg-kalk-2">
            <div className="px-[7%] pb-[3%] pt-[6%]">
              <DaggDrawing />
            </div>
            <figcaption className="grid grid-cols-[1fr_1.2fr_1fr] border-t border-sten-2 text-small text-dim">
              <span className="px-4 py-3 font-medium text-black">Dagg</span>
              <span className="border-l border-sten-2 px-4 py-3">Genomskärning</span>
              <span className="border-l border-sten-2 px-4 py-3">Mått i mm</span>
            </figcaption>
          </figure>
          <dl className="col-span-4 col-start-9 border-t border-sten-2">
            {materials.map((m) => (
              <div key={m.name} className="border-b border-sten-2 py-6">
                <dt className="text-h3 font-medium">{m.name}</dt>
                <dd className="mt-2 leading-[1.55] text-dim">{m.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  )
}
