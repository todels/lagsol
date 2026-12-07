import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { parkView, viewHost, wantView, type ViewName } from '../lib/views'

/**
 * The place on a page where one of the standing 3D views is shown. The view's element is moved in
 * when the slot appears and parked again when it goes. If the view has no finished picture yet, a
 * small blurred picture of the same view stands in for it.
 */
export function StageSlot({
  view,
  ready,
  poster,
  className = '',
  decorative = false,
  attach = true,
}: {
  view: ViewName
  /** The view has a finished picture of what this page shows. */
  ready: boolean
  poster?: string
  className?: string
  decorative?: boolean
  /** Set to false to hold the view back, for a slot that is still far down the page. */
  attach?: boolean
}) {
  const slot = useRef<HTMLDivElement>(null)
  // A view that has just been moved in needs a few frames to redraw at its new size.
  const [settled, setSettled] = useState(false)
  const [slow, setSlow] = useState(false)

  useLayoutEffect(() => {
    if (!attach || !slot.current) return
    wantView(view)
    slot.current.appendChild(viewHost(view))
    let left = 3
    let frame = requestAnimationFrame(function wait() {
      left -= 1
      if (left > 0) frame = requestAnimationFrame(wait)
      else setSettled(true)
    })
    return () => {
      cancelAnimationFrame(frame)
      setSettled(false)
      parkView(view)
    }
  }, [view, attach])

  const shown = ready && settled

  // Only say that something is loading if it actually takes a moment.
  useEffect(() => {
    if (shown || !attach) return setSlow(false)
    const t = window.setTimeout(() => setSlow(true), 600)
    return () => window.clearTimeout(t)
  }, [shown, attach])

  return (
    <div className={`overflow-hidden bg-natt ${className}`} aria-hidden={decorative || undefined}>
      <div
        aria-hidden={shown}
        className="pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-200"
        style={{ opacity: shown ? 0 : 1, background: 'radial-gradient(60% 50% at 62% 58%, #1b2026 0%, #0e1114 70%)' }}
      >
        {poster && <div className="absolute inset-[-6%] bg-cover bg-center blur-2xl" style={{ backgroundImage: `url(${poster})` }} />}
        <div className="relative flex flex-col items-center gap-4 text-kalk/80 transition-opacity duration-500" style={{ opacity: slow && !shown ? 1 : 0 }} role="status">
          <span className="h-3 w-3 rounded-full bg-glod" style={{ animation: 'breathe 1.6s ease-in-out infinite' }} />
          <span className="text-small">{slow && !shown ? 'Tänder lampan' : ''}</span>
        </div>
      </div>
      <div ref={slot} className="absolute inset-0 transition-opacity duration-200" style={{ opacity: shown ? 1 : 0 }} />
    </div>
  )
}
