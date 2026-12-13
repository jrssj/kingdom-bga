import { createContext, useContext, type ReactNode } from 'react'
import { useAsync } from '../hooks/useAsync'
import { fetchStoreSettings } from '../services/store'
import type { StoreSettings } from '../types/domain'

interface SettingsValue {
  settings: StoreSettings | undefined
  loading: boolean
  error: unknown
  reload: () => void
  storeName: string
}

const SettingsContext = createContext<SettingsValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { data, loading, error, reload } = useAsync(fetchStoreSettings, [])
  return (
    <SettingsContext.Provider value={{ settings: data, loading, error, reload, storeName: data?.store_name ?? 'KINGDOM BGA' }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings debe usarse dentro de SettingsProvider')
  return ctx
}
