import { useState } from 'react'
import { markLoaded } from '../lib/preload'
import { KELVIN_DEFAULT, products, type LampId } from '../lib/products'
import { LineupStage, ProductStage } from './stages'

const VIEWS = ['dagg', 'stam', 'kupa', 'trio'] as const
const nothing = () => undefined

/**
 * Draws every 3D view once, small and out of sight, one after the other. The visitor never sees it;
 * it is there so the browser has built the shaders and the rooms before the real views are opened.
 */
export default function Warmup() {
  const [index, setIndex] = useState(0)
  const view = VIEWS[index]
  if (!view) return null
  const next = () => {
    markLoaded(`view:${view}`)
    setIndex((i) => i + 1)
  }
  return (
    <div aria-hidden="true" inert className="pointer-events-none fixed left-0 top-0 -z-10 h-[300px] w-[480px] opacity-0">
      {view === 'trio' ? (
        <LineupStage active={null} reduced onReady={next} />
      ) : (
        <ProductStage
          id={view as LampId}
          finish={products.find((p) => p.id === view)!.colours[0].finish}
          on
          kelvin={KELVIN_DEFAULT}
          reduced
          label=""
          onToggle={nothing}
          onReady={next}
        />
      )}
    </div>
  )
}
