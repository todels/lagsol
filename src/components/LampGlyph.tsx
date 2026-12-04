import type { LampId } from '../lib/products'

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
