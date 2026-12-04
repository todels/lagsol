import { Suspense, useCallback, useEffect, useId, useState, type ReactNode } from 'react'
import type { ColourOption, LampId } from '../lib/products'

/* ---------- Document title per page ---------- */
export function useTitle(title: string) {
  useEffect(() => {
    document.title = title
  }, [title])
}

/* ---------- Lamp silhouettes, drawn to the same proportions as the lamps ---------- */
export function LampGlyph({ id, colour, className = '' }: { id: LampId; colour: string; className?: string }) {
  const stroke = 'rgb(0 0 0 / 0.28)'
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {id === 'dagg' && (
        <>
          <circle cx="32" cy="31" r="7" fill="#f3efe4" stroke={stroke} strokeWidth="0.8" />
          <path d="M11 30a21 15 0 0 1 42 0Z" fill={colour} stroke={stroke} strokeWidth="0.8" />
          <rect x="31" y="36" width="2" height="19" fill={colour} stroke={stroke} strokeWidth="0.5" />
          <path d="M20 58h24v-2.4a2 2 0 0 0-2-2H22a2 2 0 0 0-2 2Z" fill={colour} stroke={stroke} strokeWidth="0.8" />
        </>
      )}
      {id === 'stam' && (
        <>
          <path d="M22.5 6h19l1.5 13h-22Z" fill="#cdbfa3" stroke={stroke} strokeWidth="0.8" />
          <rect x="31.2" y="19" width="1.6" height="38" fill={colour} stroke={stroke} strokeWidth="0.5" />
          <path d="M23 60h18v-1.6a1.6 1.6 0 0 0-1.6-1.6H24.6a1.6 1.6 0 0 0-1.6 1.6Z" fill={colour} stroke={stroke} strokeWidth="0.8" />
        </>
      )}
      {id === 'kupa' && (
        <>
          <rect x="31.5" y="2" width="1" height="22" fill="#2a2826" />
          <path d="M29 24h6v3.5c9 2 14.5 12 15 26H14c.5-14 6-24 15-26Z" fill={colour} stroke={stroke} strokeWidth="0.8" />
          <path d="M17 53.5h30" stroke="#f3efe4" strokeWidth="1.6" />
        </>
      )}
    </svg>
  )
}

/* ---------- Quantity stepper ---------- */
export function Stepper({ value, onChange, min = 1, max = 20, label, small = false }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string; small?: boolean }) {
  const size = small ? 'h-11 w-11' : 'h-14 w-12'
  const btn = `grid ${size} cursor-pointer place-items-center text-[1.25rem] transition-colors duration-150 hover:bg-sten/70 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent`
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-[var(--radius-control)] border border-sten-2">
      <button type="button" className={`${btn} rounded-l-[3px]`} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Minska antal">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 6h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      <output className="tnum w-9 text-center text-[1.0625rem] font-medium" aria-live="polite">
        {value}
      </output>
      <button type="button" className={`${btn} rounded-r-[3px]`} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Öka antal">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2 6h8M6 2v8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

/* ---------- Colour picker ---------- */
export function Swatches({ colours, value, onChange, name }: { colours: ColourOption[]; value: string; onChange: (id: string) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label="Färg" className="flex gap-3">
      {colours.map((c) => {
        const checked = c.id === value
        return (
          <label key={c.id} className="group relative cursor-pointer" title={c.name}>
            <input type="radio" name={name} value={c.id} checked={checked} onChange={() => onChange(c.id)} className="peer sr-only" />
            <span
              className={`block h-12 w-12 rounded-full p-[5px] ring-1 transition-[box-shadow] duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-black ${
                checked ? 'ring-[1.5px] ring-black' : 'ring-transparent group-hover:ring-sten-2'
              }`}
            >
              <span
                className="block h-full w-full rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14)] transition-transform duration-200 group-active:scale-95"
                style={{
                  background:
                    c.finish.kind === 'brass'
                      ? 'conic-gradient(from 210deg, #8d6c2f, #e3c88a, #a8853f, #d9bb78, #8d6c2f)'
                      : c.swatch,
                }}
              />
            </span>
            <span className="sr-only">{c.name}</span>
          </label>
        )
      })}
    </div>
  )
}

/* ---------- Switch ---------- */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-8 w-[3.25rem] shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${checked ? 'bg-glod' : 'bg-white/22'}`}
    >
      <span
        className="absolute left-1 top-1 h-6 w-6 rounded-full bg-kalk-2 shadow-[0_1px_3px_rgb(0_0_0/0.35)] transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none"
        style={{ transform: checked ? 'translateX(1.25rem)' : 'none' }}
      />
    </button>
  )
}

/* ---------- Accordion ---------- */
export function AccordionItem({ question, children, defaultOpen = false }: { question: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <div className="border-b border-sten-2">
      <h3>
        <button
          type="button"
          id={`${id}-q`}
          aria-expanded={open}
          aria-controls={`${id}-a`}
          onClick={() => setOpen((o) => !o)}
          className="group flex w-full cursor-pointer items-center justify-between gap-8 py-6 text-left text-h3 font-medium"
        >
          <span>{question}</span>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 ring-sten-2 transition-[background-color,box-shadow] duration-200 group-hover:bg-sten/60" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 14 14">
              <path d="M2 7h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <path
                d="M7 2v10"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                className="origin-center transition-transform duration-300 ease-[var(--ease-out)] motion-reduce:transition-none"
                style={{ transform: open ? 'scaleY(0)' : 'none' }}
              />
            </svg>
          </span>
        </button>
      </h3>
      <div id={`${id}-a`} role="region" aria-labelledby={`${id}-q`} className="acc-panel" data-open={open}>
        <div>
          <div className="prose max-w-[42rem] pb-8 pr-12 text-[1.125rem]">{children}</div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Frame around a 3D stage: branded placeholder, then the picture fades in ---------- */
/**
 * Holds a 3D view. Until the view has drawn its first finished frame, a small blurred picture of the
 * same view stands in for it, so the page looks complete from the first moment.
 */
export function StageFrame({
  children,
  className = '',
  decorative = false,
  poster,
}: {
  children: (onReady: () => void) => ReactNode
  className?: string
  decorative?: boolean
  poster?: string
}) {
  const [ready, setReady] = useState(false)
  const [slow, setSlow] = useState(false)
  const onReady = useCallback(() => setReady(true), [])

  // Only show the indicator if the scene takes a moment; a fast load should not flash one.
  useEffect(() => {
    if (ready) return
    const t = window.setTimeout(() => setSlow(true), 450)
    return () => window.clearTimeout(t)
  }, [ready])

  return (
    <div className={`overflow-hidden bg-natt ${className}`} aria-hidden={decorative || undefined}>
      <div
        aria-hidden={ready}
        className="pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-500"
        style={{ opacity: ready ? 0 : 1, background: 'radial-gradient(60% 50% at 62% 58%, #1b2026 0%, #0e1114 70%)' }}
      >
        {poster && <div className="absolute inset-[-6%] bg-cover bg-center blur-2xl" style={{ backgroundImage: `url(${poster})` }} />}
        <div className="relative flex flex-col items-center gap-4 text-kalk/80 transition-opacity duration-500" style={{ opacity: slow && !ready ? 1 : 0 }} role="status">
          <span className="h-3 w-3 rounded-full bg-glod" style={{ animation: 'breathe 1.6s ease-in-out infinite' }} />
          <span className="text-small">{ready ? '' : 'Tänder lampan'}</span>
        </div>
      </div>
      <div className="absolute inset-0 transition-opacity duration-700" style={{ opacity: ready ? 1 : 0 }}>
        <Suspense fallback={null}>{children(onReady)}</Suspense>
      </div>
    </div>
  )
}
