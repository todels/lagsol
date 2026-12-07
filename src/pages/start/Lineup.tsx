import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { StageSlot } from '../../components/StageSlot'
import { POSTERS } from '../../lib/posters'
import { products, type LampId } from '../../lib/products'
import { lineupActive, lineupReady } from '../../lib/views'

/* ------------------------------------------------------------------
   Line-up: three lamps in one room. Pointing at one leaves only that lamp on.
------------------------------------------------------------------- */
export function Lineup() {
  const ready = lineupReady.use()
  const [active, setActive] = useState<LampId | null>(null)
  const [near, setNear] = useState(false)

  // The line-up view outlives this page; it is told which lamp is pointed at.
  useEffect(() => {
    lineupActive.set(active)
    return () => lineupActive.set(null)
  }, [active])
  const host = useRef<HTMLDivElement>(null)

  // The view is only moved into place when the visitor is about to reach it.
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
        <StageSlot view="trio" ready={ready} attach={near} decorative poster={POSTERS.trio} className="relative aspect-[2.5] w-full" />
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
