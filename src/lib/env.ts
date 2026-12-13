/**
 * Variables de entorno públicas del frontend.
 * Solo valores PÚBLICOS: nunca se coloca aquí una clave privada (service_role).
 */
const read = (value: string | undefined) => (typeof value === 'string' ? value.trim() : '')

export const env = {
  supabaseUrl: read(import.meta.env.VITE_SUPABASE_URL),
  supabaseAnonKey: read(import.meta.env.VITE_SUPABASE_ANON_KEY),
  siteUrl: read(import.meta.env.VITE_SITE_URL).replace(/\/+$/, ''),
  gaMeasurementId: read(import.meta.env.VITE_GA_MEASUREMENT_ID),
  metaPixelId: read(import.meta.env.VITE_META_PIXEL_ID),
}

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey)

/** URL absoluta del sitio (usa la de configuración o el origen actual). */
export function siteOrigin(): string {
  if (env.siteUrl) return env.siteUrl
  if (typeof window !== 'undefined') return window.location.origin
  return ''
}
