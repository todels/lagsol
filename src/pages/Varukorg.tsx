import { Link } from 'react-router-dom'
import { LampGlyph } from '../components/LampGlyph'
import { Stepper } from '../components/controls'
import { useTitle } from '../lib/useTitle'
import { MAX_CART_QTY, useCart } from '../lib/cart'
import { colourOf, kr, productById } from '../lib/products'

export default function Varukorg() {
  const cart = useCart()
  useTitle(cart.count > 0 ? `Varukorg (${cart.count}) – Lågsol` : 'Varukorg – Lågsol')

  return (
    <main id="innehall" tabIndex={-1} className="outline-none page-enter min-h-[82vh] pt-[var(--nav-h)]">
      <div className="wrap pt-[clamp(4rem,7vw,7rem)]">
        <h1 className="text-display font-medium">Varukorg</h1>
      </div>

      {cart.lines.length === 0 ? (
        <div className="wrap pb-32 pt-12">
          <p className="max-w-[30rem] text-lead text-dim">Varukorgen är tom. När du lägger en lampa i den hamnar den här.</p>
          <Link to="/lampor" className="btn btn-primary mt-9">
            Se lamporna
          </Link>
        </div>
      ) : (
        <div className="wrap grid-12 pb-[clamp(6rem,10vw,9rem)] pt-[clamp(3rem,5vw,5rem)]">
          <section aria-label="Varor" className="col-span-8">
            <ul className="border-t border-sten-2">
              {cart.lines.map((line) => {
                const product = productById(line.id)!
                const colour = colourOf(product, line.colour)
                return (
                  <li key={`${line.id}-${line.colour}`} data-testid="cart-line" className="grid grid-cols-[7rem_1fr_auto_9rem] items-center gap-6 border-b border-sten-2 py-7">
                    <LampGlyph id={product.id} colour={colour.swatch} className="h-28 w-28 rounded-md bg-kalk-2" />
                    <div>
                      <p className="text-small text-dim">{product.type}</p>
                      <h2 className="text-[1.75rem] font-medium leading-tight tracking-[-0.02em]">
                        <Link to={`/lampor/${product.id}`}>
                          <span className="draw">{product.name}</span>
                        </Link>
                      </h2>
                      <p className="mt-1.5 flex items-center gap-2 text-body">
                        <span className="h-3.5 w-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.16)]" style={{ background: colour.swatch }} aria-hidden="true" />
                        <span>
                          <span className="text-dim">Färg:</span> {colour.name}
                        </span>
                      </p>
                      <p className="tnum mt-1 text-small text-dim">{kr(colour.price)} per st</p>
                    </div>
                    <div className="flex flex-col items-center gap-0.5">
                      <Stepper small value={line.qty} max={MAX_CART_QTY} onChange={(n) => cart.setQty(line.id, line.colour, n)} label={`Antal ${product.name}, ${colour.name.toLowerCase()}`} />
                      <button
                        type="button"
                        onClick={() => cart.remove(line.id, line.colour)}
                        className="link flex h-11 cursor-pointer items-center px-3 text-small text-dim hover:text-black"
                        aria-label={`Ta bort ${product.name}, ${colour.name.toLowerCase()}`}
                      >
                        Ta bort
                      </button>
                    </div>
                    <p className="tnum self-start pt-7 text-right text-[1.375rem] font-medium" data-testid="line-total">
                      {kr(colour.price * line.qty)}
                    </p>
                  </li>
                )
              })}
            </ul>
            <Link to="/lampor" className="mt-8 inline-flex h-11 items-center text-dim">
              <span className="draw">Fortsätt handla</span>
            </Link>
          </section>

          <aside aria-labelledby="summa" className="col-span-4 self-start rounded-lg bg-kalk-2 p-8 shadow-[0_0_0_1px_rgb(0_0_0/0.06)]">
            <h2 id="summa" className="text-h3">
              Summa
            </h2>
            <dl className="mt-6 space-y-3">
              <div className="flex justify-between">
                <dt className="text-dim">
                  {cart.count} {cart.count === 1 ? 'vara' : 'varor'}
                </dt>
                <dd className="tnum">{kr(cart.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-dim">Frakt inom Sverige</dt>
                <dd>Fri</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-sten-2 pt-5">
                <dt className="text-[1.25rem] font-medium">Totalt</dt>
                <dd className="tnum text-[1.75rem] font-medium tracking-[-0.02em]" data-testid="cart-total" aria-live="polite">
                  {kr(cart.total)}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-right text-small text-dim">Varav moms {kr(Math.round(cart.total * 0.2))}</p>
            <Link to="/kassa" className="btn btn-primary mt-8 w-full">
              Gå till kassan
            </Link>
          </aside>
        </div>
      )}
    </main>
  )
}
