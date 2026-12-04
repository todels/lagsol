import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { colourOf, productById, type LampId } from './products'

export type CartLine = { id: LampId; colour: string; qty: number }
export type Notice = { key: number; id: LampId; colour: string; qty: number }

type CartApi = {
  lines: CartLine[]
  count: number
  total: number
  notice: Notice | null
  add: (id: LampId, colour: string, qty: number) => void
  setQty: (id: LampId, colour: string, qty: number) => void
  remove: (id: LampId, colour: string) => void
  dismissNotice: () => void
}

const STORAGE_KEY = 'lagsol.varukorg.v1'
const MAX_QTY = 20

const CartContext = createContext<CartApi | null>(null)

function read(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((l): l is CartLine => {
      const p = productById(l?.id)
      return !!p && p.colours.some((c) => c.id === l.colour) && Number.isInteger(l.qty) && l.qty > 0 && l.qty <= MAX_QTY
    })
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(read)
  const [notice, setNotice] = useState<Notice | null>(null)
  const noticeKey = useRef(0)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
      /* storage can be unavailable in private windows; the cart then lives for the visit */
    }
  }, [lines])

  // Keep two open tabs in step.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setLines(read())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback((id: LampId, colour: string, qty: number) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.id === id && l.colour === colour)
      if (i === -1) return [...prev, { id, colour, qty: Math.min(qty, MAX_QTY) }]
      const next = prev.slice()
      next[i] = { ...next[i], qty: Math.min(next[i].qty + qty, MAX_QTY) }
      return next
    })
    noticeKey.current += 1
    setNotice({ key: noticeKey.current, id, colour, qty })
  }, [])

  const setQty = useCallback((id: LampId, colour: string, qty: number) => {
    setLines((prev) =>
      prev.map((l) => (l.id === id && l.colour === colour ? { ...l, qty: Math.max(1, Math.min(qty, MAX_QTY)) } : l)),
    )
  }, [])

  const remove = useCallback((id: LampId, colour: string) => {
    setLines((prev) => prev.filter((l) => !(l.id === id && l.colour === colour)))
  }, [])

  const dismissNotice = useCallback(() => setNotice(null), [])

  const api = useMemo<CartApi>(() => {
    const count = lines.reduce((n, l) => n + l.qty, 0)
    const total = lines.reduce((sum, l) => {
      const p = productById(l.id)
      return p ? sum + colourOf(p, l.colour).price * l.qty : sum
    }, 0)
    return { lines, count, total, notice, add, setQty, remove, dismissNotice }
  }, [lines, notice, add, setQty, remove, dismissNotice])

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}

export const MAX_CART_QTY = MAX_QTY
