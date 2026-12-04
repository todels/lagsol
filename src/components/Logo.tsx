/**
 * Logotype: "lågsol" set in Familjen Grotesk. The ring of the å is drawn as a
 * separate circle, the low sun. It fills with Glöd while a lamp is lit.
 */
export function Logo({ lit = true, className = '' }: { lit?: boolean; className?: string }) {
  return (
    <span
      className={`inline-flex select-none items-baseline font-sans font-semibold leading-none tracking-[-0.045em] ${className}`}
      aria-hidden="true"
    >
      <span>l</span>
      <span className="relative">
        a
        <span
          className="absolute left-1/2 top-[-0.015em] block h-[0.25em] w-[0.25em] -translate-x-1/2 rounded-full border-[0.055em] transition-[background-color,border-color,box-shadow] duration-500"
          style={{
            borderColor: lit ? 'var(--color-glod)' : 'currentColor',
            backgroundColor: lit ? 'var(--color-glod)' : 'transparent',
            boxShadow: lit ? '0 0 0.5em 0.04em rgb(232 160 75 / 0.55)' : 'none',
          }}
        />
      </span>
      <span>gsol</span>
    </span>
  )
}
