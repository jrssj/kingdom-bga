import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { clearTrackingCookies, readConsent, writeConsent, type ConsentState } from '../lib/consent'
import { disableAnalytics, enableAnalytics, enableMarketing } from '../lib/trackers'

interface ConsentValue {
  consent: ConsentState | null
  /** true cuando aún no hay decisión: se muestra el banner. */
  needsDecision: boolean
  preferencesOpen: boolean
  openPreferences: () => void
  closePreferences: () => void
  acceptAll: () => void
  rejectOptional: () => void
  save: (choice: { analytics: boolean; marketing: boolean }) => void
}

const ConsentContext = createContext<ConsentValue | null>(null)

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<ConsentState | null>(() => (typeof window === 'undefined' ? null : readConsent()))
  const [preferencesOpen, setPreferencesOpen] = useState(false)

  // Activa herramientas solo con consentimiento explícito.
  useEffect(() => {
    if (consent?.analytics) enableAnalytics()
    if (consent?.marketing) enableMarketing()
  }, [consent])

  const save = useCallback((choice: { analytics: boolean; marketing: boolean }) => {
    const previous = readConsent()
    const next = writeConsent(choice)
    setConsent(next)
    setPreferencesOpen(false)
    if (!choice.analytics) {
      disableAnalytics()
      clearTrackingCookies(['_ga', '_gid', '_gat'])
    }
    if (!choice.marketing) clearTrackingCookies(['_fbp', '_fbc'])
    // Si se retira un consentimiento ya otorgado, se recarga para descargar los scripts.
    if ((previous?.analytics && !choice.analytics) || (previous?.marketing && !choice.marketing)) {
      window.location.reload()
    }
  }, [])

  return (
    <ConsentContext.Provider
      value={{
        consent,
        needsDecision: consent === null,
        preferencesOpen,
        openPreferences: () => setPreferencesOpen(true),
        closePreferences: () => setPreferencesOpen(false),
        acceptAll: () => save({ analytics: true, marketing: true }),
        rejectOptional: () => save({ analytics: false, marketing: false }),
        save,
      }}
    >
      {children}
    </ConsentContext.Provider>
  )
}

export function useConsent() {
  const ctx = useContext(ConsentContext)
  if (!ctx) throw new Error('useConsent debe usarse dentro de ConsentProvider')
  return ctx
}
