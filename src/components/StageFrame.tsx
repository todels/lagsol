import { Suspense, useCallback, useEffect, useState, type ReactNode } from 'react'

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
