import { useEffect } from 'react'
import { siteOrigin } from './env'

export interface SeoOptions {
  title: string
  description?: string
  image?: string | null
  path?: string
  type?: 'website' | 'product' | 'article'
  noindex?: boolean
  jsonLd?: Record<string, unknown> | Record<string, unknown>[] | null
}

const DEFAULT_DESCRIPTION =
  'KINGDOM BGA: streetwear y formal con diseños premium. Desde Bucaramanga, con envíos a toda Colombia. Haz tu pedido y confírmalo por WhatsApp.'

function setMeta(attr: 'name' | 'property', key: string, content: string | null) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (content === null) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.rel = rel
    document.head.appendChild(el)
  }
  el.href = href
}

/** Gestiona título, meta descripción, Open Graph, canonical y datos estructurados por página. */
export function useSeo(options: SeoOptions, storeName = 'KINGDOM BGA') {
  const { title, description, image, path, type = 'website', noindex = false, jsonLd } = options
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    const fullTitle = title.includes(storeName) ? title : `${title} | ${storeName}`
    const desc = (description || DEFAULT_DESCRIPTION).slice(0, 170)
    const origin = siteOrigin()
    const url = `${origin}${path ?? window.location.pathname}`
    const img = image ? (image.startsWith('http') ? image : `${origin}${image}`) : `${origin}/og-default.png`

    document.title = fullTitle
    setMeta('name', 'description', desc)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', desc)
    setMeta('property', 'og:type', type === 'product' ? 'product' : type)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', img)
    setMeta('property', 'og:site_name', storeName)
    setMeta('property', 'og:locale', 'es_CO')
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', fullTitle)
    setMeta('name', 'twitter:description', desc)
    setMeta('name', 'twitter:image', img)
    setLink('canonical', url)

    let script: HTMLScriptElement | null = null
    if (jsonLdString) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.dataset.kbSeo = 'true'
      // JSON.stringify no escapa "</script>": se neutraliza "<" para evitar inyección.
      script.textContent = jsonLdString.replace(/</g, '\\u003c')
      document.head.appendChild(script)
    }
    return () => {
      script?.remove()
    }
  }, [title, description, image, path, type, noindex, jsonLdString, storeName])
}
