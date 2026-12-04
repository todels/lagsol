import { Link } from 'react-router-dom'
import { LampGlyph } from '../components/LampGlyph'
import { useTitle } from '../lib/useTitle'
import { kr, lowestPrice, products } from '../lib/products'

export default function Lampor() {
  useTitle('Lampor – Lågsol')
  return (
    <main id="innehall" tabIndex={-1} className="outline-none page-enter pt-[var(--nav-h)]">
      <div className="wrap grid-12 pt-[clamp(4rem,7vw,7rem)]">
        <h1 className="col-span-7 text-display font-medium">Lampor</h1>
        <p className="col-span-4 col-start-9 self-end pb-3 text-lead text-dim">
          En bordslampa, en golvlampa och en pendel. Alla med dimring och ställbar färgtemperatur från 2200 till 4000 kelvin.
        </p>
      </div>

      <ul className="wrap mt-[clamp(3.5rem,6vw,6rem)] pb-[clamp(6rem,10vw,9rem)]">
        {products.map((p) => (
          <li key={p.id} className="border-t border-sten-2 last:border-b">
            <Link to={`/lampor/${p.id}`} className="group grid-12 items-center py-9 transition-colors duration-300 hover:bg-kalk-2">
              <span className="col-span-2 flex justify-center">
                <LampGlyph id={p.id} colour={p.colours[0].swatch} className="h-36 w-36 transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-1 motion-reduce:transform-none" />
              </span>
              <span className="col-span-4">
                <span className="block text-small text-dim">{p.type}</span>
                <span className="mt-1 block text-h1">
                  <span className="draw">{p.name}</span>
                </span>
              </span>
              <span className="col-span-3 text-[1.125rem] leading-normal text-dim">{p.tagline}</span>
              <span className="col-span-2 col-start-11 flex flex-col items-end gap-3 pr-2">
                <span className="tnum text-[1.25rem] font-medium">Från {kr(lowestPrice(p))}</span>
                <span className="flex gap-1.5" aria-label={`Finns i ${p.colours.map((c) => c.name.toLowerCase()).join(', ')}`}>
                  {p.colours.map((c) => (
                    <span
                      key={c.id}
                      className="h-4 w-4 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.16)]"
                      style={{ background: c.finish.kind === 'brass' ? 'conic-gradient(from 210deg, #8d6c2f, #e3c88a, #a8853f, #d9bb78, #8d6c2f)' : c.swatch }}
                    />
                  ))}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
