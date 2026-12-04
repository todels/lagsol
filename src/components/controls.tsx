import type { ColourOption } from '../lib/products'

/* The small form controls of the site: a quantity stepper, colour swatches and an on/off switch. */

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
