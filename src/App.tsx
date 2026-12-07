import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Footer } from './components/Footer'
import { Logo } from './components/Logo'
import { Nav } from './components/Nav'
import { SurveyLink } from './components/SurveyLink'
import { CartProvider } from './lib/cart'
import { lockScroll, scrollToTop, startSmoothScroll } from './lib/scroll'
import { setChrome, useMediaQuery, useReducedMotion } from './lib/ui'
import { wantedViews } from './lib/views'
import { Hub } from './pages/Hub'
import Kassa from './pages/Kassa'
import Lampor from './pages/Lampor'
import NotFound from './pages/NotFound'
import OmOss from './pages/OmOss'
import Product from './pages/Product'
import Start from './pages/Start'
import Support from './pages/Support'
import Varukorg from './pages/Varukorg'

function DesktopOnly() {
  return (
    <main className="on-natt grid min-h-screen place-items-center bg-natt px-8 text-center text-kalk">
      <div>
        <Logo className="text-[2.75rem]" />
        <p className="sr-only">Lågsol</p>
        <h1 className="mx-auto mt-10 max-w-[18rem] text-[1.75rem] font-medium leading-tight tracking-[-0.02em]">Den här sidan är gjord för dator.</h1>
        <p className="mt-4 text-[1.125rem] text-dim-natt">Öppna länken på en dator.</p>
      </div>
    </main>
  )
}

// The 3D views. Loaded when the first of them is asked for, then kept for as long as the site is open.
const Views = lazy(() => import('./three/Views'))

const isHome = (pathname: string) => pathname === '/' || pathname === '/hem'

function RouteEffects() {
  const { pathname, hash } = useLocation()
  const reduced = useReducedMotion()

  useEffect(() => startSmoothScroll(reduced), [reduced])

  useLayoutEffect(() => {
    // The start page takes over the header while its dark hero is in view.
    if (!isHome(pathname)) setChrome({ overNatt: false, lit: true })
    if (!hash) scrollToTop()
  }, [pathname, hash])

  // While the entry page lies over the site, the site behind it does not scroll.
  useEffect(() => {
    lockScroll(pathname === '/')
    return () => lockScroll(false)
  }, [pathname, reduced])

  // After a navigation, keyboard and screen reader users continue from the top of the new page.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    document.getElementById('innehall')?.focus({ preventScroll: true })
  }, [pathname])

  return null
}

function Site() {
  const { pathname } = useLocation()
  const atHub = pathname === '/'
  const views = wantedViews.use().length > 0
  // The entry page stays mounted for the moment it takes to fade away.
  const [hub, setHub] = useState(atHub)
  useEffect(() => {
    if (atHub) return setHub(true)
    const t = window.setTimeout(() => setHub(false), 600)
    return () => window.clearTimeout(t)
  }, [atHub])

  return (
    <CartProvider>
      <RouteEffects />
      {/* "/" is the entry page over the start page, "/hem" the start page itself. Both show the same
          mounted start page, so what loaded behind the entry page is what the visitor walks into. */}
      <div inert={atHub}>
        <Nav />
        {isHome(pathname) ? (
          <Start />
        ) : (
          <Routes>
            <Route path="/lampor" element={<Lampor />} />
            <Route path="/lampor/:id" element={<Product />} />
            <Route path="/om-oss" element={<OmOss />} />
            <Route path="/support" element={<Support />} />
            <Route path="/varukorg" element={<Varukorg />} />
            <Route path="/kassa" element={<Kassa />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
        <Footer />
      </div>
      {views && (
        <Suspense fallback={null}>
          <Views />
        </Suspense>
      )}
      {!atHub && <SurveyLink />}
      {hub && <Hub leaving={!atHub} />}
    </CartProvider>
  )
}

export default function App() {
  const desktop = useMediaQuery('(min-width: 1024px)')
  if (!desktop) return <DesktopOnly />
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
      <Site />
    </BrowserRouter>
  )
}
