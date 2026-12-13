import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { CartDrawer } from '../components/store/CartDrawer'
import { CookieConsent } from '../components/store/CookieConsent'
import { Footer } from '../components/store/Footer'
import { Header } from '../components/store/Header'
import { WhatsAppFab } from '../components/store/WhatsAppFab'
import { trackPageView } from '../lib/trackers'

export function StoreLayout() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])

  useEffect(() => {
    trackPageView(pathname + search)
  }, [pathname, search])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only z-[90] rounded bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppFab />
      <CookieConsent />
    </div>
  )
}
