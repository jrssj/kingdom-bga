import { env } from './env'

/**
 * Carga de herramientas de terceros SOLO tras el consentimiento correspondiente.
 * Si no hay IDs configurados en las variables de entorno, no se carga nada.
 */
declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown; callMethod?: (...args: unknown[]) => void }
    _fbq?: unknown
    [key: `ga-disable-${string}`]: boolean | undefined
  }
}

const loaded = new Set<string>()

function injectScript(id: string, src: string) {
  if (document.getElementById(id)) return
  const s = document.createElement('script')
  s.id = id
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

export function enableAnalytics() {
  const id = env.gaMeasurementId
  if (!id || !/^G-[A-Z0-9]+$/.test(id)) return false
  window[`ga-disable-${id}`] = false
  if (loaded.has('ga')) return true
  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args)
  }
  window.gtag('js', new Date())
  window.gtag('config', id, { anonymize_ip: true })
  injectScript('kb-ga', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`)
  loaded.add('ga')
  return true
}

export function disableAnalytics() {
  const id = env.gaMeasurementId
  if (id) window[`ga-disable-${id}`] = true
}

export function enableMarketing() {
  const id = env.metaPixelId
  if (!id || !/^\d{5,20}$/.test(id)) return false
  if (loaded.has('pixel')) return true
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args)
      else fbq.queue!.push(args)
    } as NonNullable<Window['fbq']>
    fbq.queue = []
    fbq.loaded = true
    fbq.version = '2.0'
    fbq.push = fbq
    window.fbq = fbq
    window._fbq = fbq
  }
  injectScript('kb-pixel', 'https://connect.facebook.net/en_US/fbevents.js')
  window.fbq('init', id)
  window.fbq('track', 'PageView')
  loaded.add('pixel')
  return true
}

export function trackPageView(path: string) {
  if (loaded.has('ga') && window.gtag && env.gaMeasurementId) {
    window.gtag('event', 'page_view', { page_path: path })
  }
  if (loaded.has('pixel') && window.fbq) window.fbq('track', 'PageView')
}
