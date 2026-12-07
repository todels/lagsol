import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { markLoaded } from '../lib/preload'
import { KELVIN_DEFAULT, products, type LampId } from '../lib/products'
import { useReducedMotion } from '../lib/ui'
import { hero, heroReady, lineupActive, lineupReady, productAsk, productHandlers, productShown, viewHost, wantView, wantedViews } from '../lib/views'
import { HeroStage, LineupStage, ProductStage } from './stages'

const LAMPS: LampId[] = ['dagg', 'stam', 'kupa']
const toggle = () => productHandlers.toggle()
const interact = () => productHandlers.interact()

function HeroView() {
  const reduced = useReducedMotion()
  return (
    <HeroStage
      progressRef={hero.progress}
      wakeRef={hero.wake}
      jumpRef={hero.jump}
      reduced={reduced}
      onReady={() => {
        heroReady.set(true)
        markLoaded('hero')
      }}
    />
  )
}

function LineupView() {
  const reduced = useReducedMotion()
  const active = lineupActive.use()
  return (
    <LineupStage
      active={active}
      reduced={reduced}
      onReady={() => {
        lineupReady.set(true)
        markLoaded('view:trio')
      }}
    />
  )
}

/**
 * One view for all three lamps. Before any page has asked for a lamp it draws each of them once, so
 * that their rooms and shaders exist in this very view; after that a change of lamp is a change of
 * what is in the room, not a new view.
 */
function ProductView() {
  const reduced = useReducedMotion()
  const ask = productAsk.use()
  const [warmed, setWarmed] = useState(0)
  const last = useRef<LampId>(LAMPS[0])
  const id = ask?.id ?? (warmed < LAMPS.length ? LAMPS[warmed] : last.current)
  last.current = id

  // The picture on screen is of another lamp until the new one has been drawn.
  useLayoutEffect(() => {
    if (productShown.get() !== id) productShown.set(null)
  }, [id])

  // When all three have been drawn, the line-up is next.
  useEffect(() => {
    if (warmed >= LAMPS.length) wantView('trio')
  }, [warmed])

  const first = products.find((p) => p.id === id)!.colours[0].finish
  return (
    <ProductStage
      id={id}
      finish={ask?.finish ?? first}
      on={ask?.on ?? true}
      kelvin={ask?.kelvin ?? KELVIN_DEFAULT}
      reduced={reduced}
      label={ask?.label ?? ''}
      onToggle={toggle}
      onInteract={interact}
      onReady={() => {
        productShown.set(id)
        markLoaded(`view:${id}`)
        if (!productAsk.get()) setWarmed((n) => (LAMPS[n] === id ? n + 1 : n))
      }}
    />
  )
}

const VIEW = { hero: HeroView, trio: LineupView, product: ProductView }

/** Draws every view that has been asked for, each into its own standing element. Mounted once, never unmounted. */
export default function Views() {
  const names = wantedViews.use()
  return (
    <>
      {names.map((name) => {
        const View = VIEW[name]
        return createPortal(<View />, viewHost(name), name)
      })}
    </>
  )
}
