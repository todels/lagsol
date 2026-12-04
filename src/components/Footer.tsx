import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { products } from '../lib/products'
import { scrollToTop } from '../lib/scroll'
import { Logo } from './Logo'

/** Sets the type size of `text` so that it is exactly as wide as `box`. */
function useFitWidth() {
  const box = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const fit = () => {
      const mark = text.current?.firstElementChild
      if (!box.current || !text.current || !mark) return
      text.current.style.fontSize = '100px'
      const perPixel = mark.getBoundingClientRect().width / 100
      // The letters themselves are a little narrower than their box: the l has space on its left, and the tight tracking pulls the box in on the right.
      if (perPixel > 0) text.current.style.fontSize = `${(box.current.clientWidth / (perPixel - 0.026)).toFixed(2)}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    if (box.current) observer.observe(box.current)
    document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [])
  return { box, text }
}

/**
 * Footer: a ruled grid of small type above the wordmark set as wide as the page,
 * cut off by the bottom edge. The ring of the å, the low sun, lights when the
 * footer comes into view.
 */
export function Footer() {
  const { box, text } = useFitWidth()
  const [lit, setLit] = useState(false)

  useEffect(() => {
    if (!box.current) return
    const io = new IntersectionObserver(([entry]) => setLit(entry.isIntersecting), { threshold: 0.35 })
    io.observe(box.current)
    return () => io.disconnect()
  }, [box])

  return (
    <footer className="on-natt overflow-hidden bg-natt text-kalk">
      <div className="wrap pt-[clamp(4.5rem,7vw,6.5rem)]">
        <div className="grid-12 gap-y-12 border-t border-white/25 pt-6">
          <p className="col-span-5 max-w-[26rem] text-h3 leading-[1.3]">
            Lampor för den mörka halvan av året. <span className="text-dim-natt">Formgivna och tillverkade i Tranås sedan 2015.</span>
          </p>
          <nav aria-label="Lampor" className="col-span-2 col-start-7">
            <h2 className="text-small text-dim-natt">Lampor</h2>
            <ul className="mt-4 space-y-2">
              {products.map((p) => (
                <li key={p.id}>
                  <Link to={`/lampor/${p.id}`} className="inline-flex min-h-7 items-center">
                    <span className="draw">
                      {p.name} <span className="text-dim-natt">{p.type.toLowerCase()}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Företaget" className="col-span-2">
            <h2 className="text-small text-dim-natt">Lågsol</h2>
            <ul className="mt-4 space-y-2">
              {[
                ['/om-oss', 'Om oss'],
                ['/support', 'Support och vanliga frågor'],
                ['/varukorg', 'Varukorg'],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="inline-flex min-h-7 items-center">
                    <span className="draw">{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="col-span-2">
            <h2 className="text-small text-dim-natt">Kontakt</h2>
            <ul className="mt-4 space-y-2">
              <li>
                <a href="mailto:hej@lagsol.se" className="inline-flex min-h-7 items-center">
                  <span className="draw">hej@lagsol.se</span>
                </a>
              </li>
              <li className="text-dim-natt">Verkstad och kontor i Tranås, Småland</li>
            </ul>
          </div>
        </div>

        <div className="grid-12 mt-[clamp(3.5rem,6vw,5.5rem)] items-baseline border-t border-white/12 pt-5 text-small text-dim-natt">
          <p className="col-span-3">© 2026 Lågsol AB</p>
          <p className="col-span-4 col-start-7">Vi levererar inom Sverige, Norge, Danmark och Finland.</p>
          <p className="col-span-2 col-start-11 justify-self-end">
            <button type="button" onClick={() => scrollToTop()} className="group -my-2 inline-flex cursor-pointer items-center gap-2 py-2 text-kalk">
              <span className="draw">Till toppen</span>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="transition-transform duration-200 ease-[var(--ease-out)] group-hover:-translate-y-0.5">
                <path d="M6 10.5v-9M2 5.5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </p>
        </div>
      </div>

      {/* The wordmark, as wide as the page and cut by its lower edge */}
      <div className="wrap pointer-events-none mt-[clamp(1.5rem,3vw,3rem)]" aria-hidden="true">
        <div ref={box} className="-mb-[0.5vw]">
          <span ref={text} className="footer-mark block whitespace-nowrap text-[18vw] leading-[0.74]">
            <Logo lit={lit} className="ml-[-0.067em] text-[1em] font-medium tracking-[-0.055em]" />
          </span>
        </div>
      </div>
    </footer>
  )
}
