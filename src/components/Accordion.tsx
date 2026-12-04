import { useId, useState, type ReactNode } from 'react'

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
