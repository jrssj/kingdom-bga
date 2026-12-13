/**
 * Consentimiento de cookies y tecnologías similares.
 *
 * - necessary: siempre activas (carrito, sesión del panel, esta preferencia).
 * - analytics: medición de visitas. Solo se cargan tras aceptar.
 * - marketing: píxeles publicitarios. Solo se cargan tras aceptar.
 *
 * La preferencia se guarda en el navegador con la fecha y la versión de la
 * política, para poder volver a pedir consentimiento si la política cambia.
 */
export const CONSENT_STORAGE_KEY = 'kb_cookie_consent'
export const CONSENT_VERSION = 1

export interface ConsentState {
  necessary: true
  analytics: boolean
  marketing: boolean
  version: number
  updatedAt: string
}

export function readConsent(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): ConsentState | null {
  try {
    const raw = storage?.getItem(CONSENT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ConsentState>
    if (parsed.version !== CONSENT_VERSION) return null
    if (typeof parsed.analytics !== 'boolean' || typeof parsed.marketing !== 'boolean') return null
    return {
      necessary: true,
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      version: CONSENT_VERSION,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function writeConsent(
  choice: { analytics: boolean; marketing: boolean },
  storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage,
): ConsentState {
  const state: ConsentState = {
    necessary: true,
    analytics: choice.analytics,
    marketing: choice.marketing,
    version: CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  }
  try {
    storage?.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Si el almacenamiento está bloqueado, la elección vale solo para esta visita.
  }
  return state
}

/** Borra cookies de terceros conocidas cuando se retira el consentimiento. */
export function clearTrackingCookies(prefixes: string[]) {
  if (typeof document === 'undefined') return
  const host = window.location.hostname
  const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`]
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0]?.trim()
    if (!name || !prefixes.some((p) => name.startsWith(p))) continue
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ''}`
    }
  }
}
