import { useEffect } from 'react'

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title
  }, [title])
}

/* ---------- Lamp silhouettes, drawn to the same proportions as the lamps ---------- */
