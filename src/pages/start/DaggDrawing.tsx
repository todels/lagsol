/* ------------------------------------------------------------------
   Section drawing of Dagg, to scale (1 unit = 1 mm).
------------------------------------------------------------------- */
export function DaggDrawing() {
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
