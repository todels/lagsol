import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { StageSlot } from '../components/StageSlot'
import { Stepper, Swatches, Switch } from '../components/controls'
import { useTitle } from '../lib/useTitle'
import { MAX_CART_QTY, useCart } from '../lib/cart'
import { colourOf, kr, KELVIN_DEFAULT, KELVIN_MAX, KELVIN_MIN, productById, products, type Product as ProductT } from '../lib/products'
import { fetchLight } from '../lib/light'
import { POSTERS } from '../lib/posters'
import { productAsk, productHandlers, productShown } from '../lib/views'
import NotFound from './NotFound'

function kelvinWord(k: number) {
  if (k < 2500) return 'Glödvarmt'
  if (k < 3000) return 'Varmvitt'
  if (k < 3500) return 'Mjukt vitt'
  return 'Neutralt vitt'
}

function LightControls({ on, setOn, kelvin, setKelvin, name }: { on: boolean; setOn: (v: boolean) => void; kelvin: number; setKelvin: (k: number) => void; name: string }) {
  return (
    <div className="on-natt absolute bottom-6 left-6 flex items-center gap-7 rounded-lg bg-natt/72 py-3 pl-4 pr-6 text-kalk shadow-[0_0_0_1px_rgb(255_255_255/0.08)] backdrop-blur-md">
      <div className="flex items-center gap-3">
        <Switch checked={on} onChange={setOn} label={`${name} tänd`} />
        <span className="w-[3.6rem] text-small" aria-hidden="true">
          {on ? 'Tänd' : 'Släckt'}
        </span>
      </div>
      <div className="h-9 w-px bg-white/14" aria-hidden="true" />
      <label className={`flex items-center gap-4 transition-opacity duration-300 ${on ? '' : 'opacity-45'}`}>
        <span className="text-small leading-tight">
          <span className="block text-dim-natt">Färgtemperatur</span>
          <span className="tnum block w-[9.5rem]">
            {kelvin} K · {kelvinWord(kelvin)}
          </span>
        </span>
        <input
          type="range"
          className="kelvin w-52"
          aria-label="Färgtemperatur"
          min={KELVIN_MIN}
          max={KELVIN_MAX}
          step={50}
          value={kelvin}
          onChange={(e) => setKelvin(Number(e.target.value))}
          aria-valuetext={`${kelvin} kelvin, ${kelvinWord(kelvin).toLowerCase()}`}
        />
      </label>
    </div>
  )
}

function ProductView({ product }: { product: ProductT }) {
  const cart = useCart()
  const [colourId, setColourId] = useState(product.colours[0].id)
  const [qty, setQty] = useState(1)
  const [on, setOn] = useState(true)
  const [kelvin, setKelvin] = useState(KELVIN_DEFAULT)
  const [hint, setHint] = useState(true)
  const [added, setAdded] = useState(false)
  const addedTimer = useRef<number | undefined>(undefined)
  const colour = colourOf(product, colourId)

  useTitle(`${product.name} ${product.type.toLowerCase()} – Lågsol`)
  // The room's light is asked for at once, so it downloads beside the 3D code.
  useEffect(() => void fetchLight(product.id), [product.id])
  useEffect(() => () => window.clearTimeout(addedTimer.current), [])

  const toggle = useCallback(() => setOn((v) => !v), [])
  const hideHint = useCallback(() => setHint(false), [])

  // The 3D view outlives this page. The page tells it which lamp to show and how, and hears back when the lamp is clicked or turned.
  const shown = productShown.use()
  const label = `3D-vy av ${product.name}. Dra för att vrida, eller använd vänster och höger piltangent.`
  useLayoutEffect(() => {
    productAsk.set({ id: product.id, finish: colour.finish, on, kelvin, label })
  }, [product.id, colour.finish, on, kelvin, label])
  useLayoutEffect(() => {
    productHandlers.toggle = toggle
    productHandlers.interact = hideHint
    return () => productAsk.set(null)
  }, [toggle, hideHint])

  const add = () => {
    cart.add(product.id, colour.id, qty)
    setAdded(true)
    window.clearTimeout(addedTimer.current)
    addedTimer.current = window.setTimeout(() => setAdded(false), 2200)
  }

  const others = products.filter((p) => p.id !== product.id)

  return (
    <main id="innehall" tabIndex={-1} className="outline-none page-enter pt-[var(--nav-h)]">
      <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* 3D view */}
        <section aria-label={`${product.name} i 3D`} className="sticky top-[var(--nav-h)] h-[calc(100vh-var(--nav-h))] min-h-[34rem]">
          <StageSlot view="product" ready={shown === product.id} poster={POSTERS[product.id]} className="relative h-full w-full" />
          <p
            className="pointer-events-none absolute left-6 top-6 flex items-center gap-2.5 rounded-full bg-natt/60 px-4 py-2 text-small text-kalk backdrop-blur-md transition-opacity duration-500"
            style={{ opacity: hint ? 1 : 0 }}
            aria-hidden="true"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M3 9h12M3 9l3-3M3 9l3 3M15 9l-3-3M15 9l-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Dra för att vrida
          </p>
          <LightControls on={on} setOn={setOn} kelvin={kelvin} setKelvin={setKelvin} name={product.name} />
        </section>

        {/* Buy panel */}
        <div className="px-[clamp(2rem,3.6vw,4.5rem)] pb-24 pt-10">
          <nav aria-label="Brödsmulor" className="text-small text-dim">
            <Link to="/lampor" className="link">
              Lampor
            </Link>
            <span aria-hidden="true" className="mx-2">
              /
            </span>
            <span>{product.type}</span>
          </nav>

          <h1 className="mt-5 text-h1">{product.name}</h1>
          <p className="mt-3 max-w-[26rem] text-lead text-dim">{product.tagline}</p>

          <p className="tnum mt-7 text-[2rem] font-medium leading-none tracking-[-0.02em]" aria-live="polite" aria-atomic="true">
            <span key={colour.id} data-testid="price" className="inline-block" style={{ animation: 'price-in 260ms ease both' }}>
              {kr(colour.price)}
            </span>
          </p>
          <p className="mt-2 text-small text-dim">Inklusive moms. Fri frakt inom Sverige.</p>

          <fieldset className="mt-8">
            <legend className="text-body">
              <span className="text-dim">Färg:</span> <span className="font-medium">{colour.name}</span>
            </legend>
            <div className="mt-3 -ml-1">
              <Swatches colours={product.colours} value={colour.id} onChange={setColourId} name={`farg-${product.id}`} />
            </div>
          </fieldset>

          <div className="mt-8 flex items-stretch gap-3">
            <Stepper value={qty} onChange={setQty} max={MAX_CART_QTY} label="Antal" />
            <button type="button" className="btn btn-primary min-w-0 flex-1" onClick={add} data-testid="add-to-cart">
              <span className="relative grid place-items-center">
                <span className="col-start-1 row-start-1 transition-opacity duration-200" style={{ opacity: added ? 0 : 1 }}>
                  Lägg i varukorg
                </span>
                <span className="col-start-1 row-start-1 flex items-center gap-2 transition-opacity duration-200" style={{ opacity: added ? 1 : 0 }} aria-hidden={!added}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="m3 8.5 3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Tillagd
                </span>
              </span>
            </button>
          </div>
          <p className="mt-4 flex items-start gap-2.5 text-small text-dim">
            <span className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: colour.delivery.startsWith('Finns') ? '#4f7a4a' : 'var(--color-glod)' }} aria-hidden="true" />
            {colour.delivery}
          </p>

          <div className="prose mt-12 max-w-[32rem] border-t border-sten-2 pt-9">
            {product.description.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>

          <section aria-labelledby="spec" className="mt-12">
            <h2 id="spec" className="text-h3">
              Specifikation
            </h2>
            <dl className="mt-4 border-t border-sten-2">
              {product.specs.map((s) => (
                <div key={s.label} className="grid grid-cols-[9.5rem_1fr] gap-4 border-b border-sten-2 py-3.5">
                  <dt className="text-dim">{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-small text-dim">
              Frågor om leverans, retur eller skötsel? Svaren finns under{' '}
              <Link to="/support" className="link text-black">
                Support
              </Link>
              .
            </p>
          </section>

          <section aria-labelledby="fler" className="mt-14">
            <h2 id="fler" className="text-h3">
              Fler lampor
            </h2>
            <ul className="mt-4 border-t border-sten-2">
              {others.map((p) => (
                <li key={p.id} className="border-b border-sten-2">
                  <Link to={`/lampor/${p.id}`} className="draw-host flex items-baseline justify-between py-4">
                    <span className="text-[1.25rem] font-medium">
                      <span className="draw">{p.name}</span>
                    </span>
                    <span className="text-dim">{p.type}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  )
}

export default function Product() {
  const { id } = useParams()
  const product = productById(id)
  if (!product) return <NotFound />
  // Keyed, so colour, quantity and light settings start fresh for each lamp.
  return <ProductView key={product.id} product={product} />
}
