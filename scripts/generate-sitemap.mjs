/**
 * Genera dist/sitemap.xml y ajusta dist/robots.txt después del build.
 * Lee los productos y categorías PUBLICADOS con la clave pública (anon): las
 * políticas RLS garantizan que solo se incluya información pública.
 * Si falta configuración o la base no responde, genera un sitemap con las páginas fijas.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
for (const file of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  const path = resolve(root, file)
  if (existsSync(path)) process.loadEnvFile(path)
}

const site = (process.env.VITE_SITE_URL ?? '').replace(/\/+$/, '')
const supabaseUrl = process.env.VITE_SUPABASE_URL ?? ''
const anonKey = process.env.VITE_SUPABASE_ANON_KEY ?? ''
const dist = resolve(root, 'dist')

if (!site) {
  console.warn('[sitemap] VITE_SITE_URL no está definido: se omite el sitemap.')
  process.exit(0)
}

const xmlEscape = (s) => s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c])

const staticPaths = [
  '/', '/tienda', '/nuevo', '/ofertas',
  '/legal/envios', '/legal/cambios-y-devoluciones', '/legal/terminos',
  '/legal/privacidad', '/legal/tratamiento-de-datos', '/legal/cookies', '/datos-personales',
]

async function fetchJson(path) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

const entries = staticPaths.map((p) => ({ loc: `${site}${p}` }))
if (supabaseUrl && anonKey) {
  try {
    const now = new Date().toISOString()
    const products = await fetchJson(`products?select=slug,updated_at&status=eq.active&published_at=lte.${encodeURIComponent(now)}`)
    const categories = await fetchJson('categories?select=id,slug,parent_id,updated_at&is_active=eq.true')
    const parents = new Map(categories.filter((c) => !c.parent_id).map((c) => [c.id, c.slug]))
    for (const c of categories) {
      if (!c.parent_id) entries.push({ loc: `${site}/categoria/${c.slug}`, lastmod: c.updated_at })
      else if (parents.has(c.parent_id)) entries.push({ loc: `${site}/categoria/${parents.get(c.parent_id)}/${c.slug}`, lastmod: c.updated_at })
    }
    for (const p of products) entries.push({ loc: `${site}/producto/${p.slug}`, lastmod: p.updated_at })
  } catch (e) {
    console.warn(`[sitemap] No se pudo leer el catálogo (${e.message}). Se generan solo las páginas fijas.`)
  }
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map((e) => `  <url><loc>${xmlEscape(e.loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod.slice(0, 10)}</lastmod>` : ''}</url>`)
  .join('\n')}
</urlset>
`
writeFileSync(resolve(dist, 'sitemap.xml'), xml)

const robotsPath = resolve(dist, 'robots.txt')
if (existsSync(robotsPath)) {
  writeFileSync(robotsPath, readFileSync(robotsPath, 'utf8').replace(/^Sitemap:.*$/m, `Sitemap: ${site}/sitemap.xml`))
}
console.log(`[sitemap] ${entries.length} URLs escritas en dist/sitemap.xml`)
