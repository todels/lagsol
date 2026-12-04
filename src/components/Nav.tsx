import { useEffect, useId, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCart } from '../lib/cart'
import { colourOf, productById, products } from '../lib/products'
import { useChrome } from '../lib/ui'
import { Logo } from './Logo'

function LamporMenu({ dark }: { dark: boolean }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const closeTimer = useRef<number | undefined>(undefined)
  const id = useId()
  const { pathname } = useLocation()
  const active = pathname.startsWith('/lampor')

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        root.current?.querySelector<HTMLButtonElement>('button')?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    window.clearTimeout(closeTimer.current)
    setOpen(true)
  }
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    closeTimer.current = window.setTimeout(() => setOpen(false), 140)
  }

  return (
    <div
      ref={root}
      className="relative"
      onPointerEnter={hoverOpen}
      onPointerLeave={hoverClose}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 cursor-pointer items-center gap-1.5 px-1"
      >
        <span className="draw" style={active ? { backgroundSize: '100% 1px' } : undefined}>
          Lampor
        </span>
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden="true"
          className="mt-0.5 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'none' }}
        >
          <path d="M1.5 3.5 5 7l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        id={id}
        hidden={!open}
        className={`absolute left-[-1.25rem] top-full w-[19rem] origin-top-left rounded-lg p-2 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.28),0_0_0_1px_rgb(0_0_0/0.06)] ${
          dark ? 'bg-natt-2 text-kalk' : 'bg-kalk-2 text-black'
        }`}
        style={{ animation: open ? 'page-in 160ms var(--ease-out) both' : undefined }}
      >
        <ul>
          {products.map((p) => (
            <li key={p.id}>
              <Link
                to={`/lampor/${p.id}`}
                className={`flex items-baseline justify-between rounded px-3 py-2.5 transition-colors duration-150 ${
                  dark ? 'hover:bg-white/8' : 'hover:bg-sten/60'
                }`}
              >
                <span className="text-[1.0625rem] font-medium">{p.name}</span>
                <span className={`text-small ${dark ? 'text-dim-natt' : 'text-dim'}`}>{p.type}</span>
              </Link>
            </li>
          ))}
          <li className={`mt-1 border-t pt-1 ${dark ? 'border-white/12' : 'border-sten'}`}>
            <Link
              to="/lampor"
              className={`block rounded px-3 py-2.5 text-small transition-colors duration-150 ${
                dark ? 'hover:bg-white/8' : 'hover:bg-sten/60'
              }`}
            >
              Visa alla lampor
            </Link>
          </li>
        </ul>
      </div>
    </div>
  )
}

function CartLink() {
  const { count } = useCart()
  const [bump, setBump] = useState(false)
  const prev = useRef(count)

  useEffect(() => {
    if (count > prev.current) {
      setBump(true)
      const t = window.setTimeout(() => setBump(false), 450)
      prev.current = count
      return () => window.clearTimeout(t)
    }
    prev.current = count
  }, [count])

  const label = count === 0 ? 'Varukorg, tom' : `Varukorg, ${count} ${count === 1 ? 'vara' : 'varor'}`

  return (
    <NavLink to="/varukorg" aria-label={label} className="relative flex h-11 items-center gap-2 px-1">
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <path d="M4 7.5h14l-1.1 10.2a1.5 1.5 0 0 1-1.5 1.3H6.6a1.5 1.5 0 0 1-1.5-1.3L4 7.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M7.75 7.5V6.25a3.25 3.25 0 0 1 6.5 0V7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span
        data-testid="cart-count"
        className={`tnum grid h-[1.4rem] min-w-[1.4rem] place-items-center rounded-full px-1.5 text-[0.8125rem] font-semibold leading-none transition-colors duration-300 ${
          count > 0 ? 'bg-glod text-natt' : 'bg-transparent text-current ring-1 ring-current/40'
        } ${bump ? 'bump' : ''}`}
      >
        {count}
      </span>
    </NavLink>
  )
}

function AddedNotice() {
  const { notice, dismissNotice } = useCart()
  const { pathname } = useLocation()

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(dismissNotice, 5200)
    return () => window.clearTimeout(t)
  }, [notice, dismissNotice])

  useEffect(() => {
    if (pathname === '/varukorg') dismissNotice()
  }, [pathname, dismissNotice])

  const product = notice ? productById(notice.id) : undefined
  const colour = product && notice ? colourOf(product, notice.colour) : undefined

  return (
    <div aria-live="polite" role="status" className="pointer-events-none absolute right-[var(--gutter)] top-[calc(var(--nav-h)+0.25rem)] z-50 w-[22rem]">
      {notice && product && colour && (
        <div data-testid="added-notice" className="notice pointer-events-auto flex items-center gap-4 rounded-lg bg-black p-4 pr-3 text-kalk shadow-[0_18px_40px_-12px_rgb(0_0_0/0.4)]">
          <span className="h-9 w-9 shrink-0 rounded-full ring-1 ring-white/25" style={{ background: colour.swatch }} aria-hidden="true" />
          <div className="min-w-0 flex-1 leading-snug">
            <p className="font-medium">Tillagd i varukorgen</p>
            <p className="text-small text-dim-natt">
              {notice.qty} st {product.name}, {colour.name.toLowerCase()}
            </p>
          </div>
          <Link to="/varukorg" className="on-natt link shrink-0 px-2 py-2 text-small">
            Visa
          </Link>
        </div>
      )}
    </div>
  )
}

export function Nav() {
  const { lit, overNatt } = useChrome()
  const dark = overNatt

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,color,box-shadow] duration-500 ${
        dark ? 'on-natt bg-transparent text-kalk' : 'bg-kalk/92 text-black shadow-[0_1px_0_rgb(0_0_0/0.07)] backdrop-blur-md'
      }`}
    >
      <a
        href="#innehall"
        className="absolute left-4 top-3 z-50 -translate-y-20 rounded bg-black px-4 py-2 text-kalk transition-transform duration-150 focus-visible:translate-y-0"
      >
        Hoppa till innehållet
      </a>
      <div className="wrap flex h-[var(--nav-h)] items-center justify-between">
        <Link to="/" aria-label="Lågsol, till startsidan" className="-ml-1 px-1 py-2 text-[1.75rem]">
          <Logo lit={lit} />
        </Link>
        <nav aria-label="Huvudmeny" className="flex items-center gap-9 text-[1.0625rem]">
          <LamporMenu dark={dark} />
          <NavLink to="/om-oss" className="flex h-11 items-center px-1">
            <span className="draw">Om oss</span>
          </NavLink>
          <NavLink to="/support" className="flex h-11 items-center px-1">
            <span className="draw">Support</span>
          </NavLink>
          <CartLink />
        </nav>
      </div>
      <AddedNotice />
    </header>
  )
}
