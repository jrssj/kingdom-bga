import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Icon, type IconName } from '../../components/ui/Icon'
import { ProductGrid } from '../../components/store/ProductCard'
import { DiagonalArrow, Poster } from '../../components/store/Poster'
import { ProductRail } from '../../components/store/ProductRail'
import { useSettings } from '../../context/SettingsContext'
import { useAsync } from '../../hooks/useAsync'
import { siteOrigin } from '../../lib/env'
import { useSeo } from '../../lib/seo'
import { fetchCategories, fetchRail } from '../../services/catalog'
import type { Category, CatalogProduct } from '../../types/domain'
import './home.css'

export function HomePage() {
  const { settings, storeName } = useSettings()
  const newIn = useAsync(() => fetchRail('new', 8), [])
  const best = useAsync(() => fetchRail('best_sellers', 8), [])
  const sale = useAsync(() => fetchRail('sale', 4), [])
  const featured = useAsync(() => fetchRail('featured', 3), [])
  const categories = useAsync(fetchCategories, [])
  const editorial = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const scope = editorial.current
    const desktopMotion = window.matchMedia('(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    if (!scope) return
    let generation = 0
    let cleanup: (() => void) | undefined
    const apply = async () => {
      const run = ++generation
      cleanup?.()
      if (!desktopMotion.matches) return
      try {
        const { directEditorial } = await import('../../components/store/homeMotion')
        if (run === generation && desktopMotion.matches) cleanup = directEditorial(scope)
      } catch {
        // Las colecciones y la promoción conservan su composición estática.
      }
    }

    void apply()
    desktopMotion.addEventListener('change', apply)
    return () => {
      generation++
      desktopMotion.removeEventListener('change', apply)
      cleanup?.()
    }
  }, [categories.data, featured.data, newIn.data, settings?.promo_image_url])

  useSeo(
    {
      title: settings?.tagline ? `${storeName} — ${settings.tagline}` : storeName,
      description: settings?.hero_subtitle ?? undefined,
      image: settings?.hero_image_url,
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ClothingStore',
        name: storeName,
        url: siteOrigin(),
        ...(settings?.logo_url ? { logo: settings.logo_url } : {}),
        ...(settings?.instagram_url ? { sameAs: [settings.instagram_url] } : {}),
        areaServed: 'CO',
      },
    },
    storeName,
  )

  const collections = (categories.data ?? []).filter((category) => !category.parent_id).slice(0, 3)
  const products = newIn.data ?? []
  const featuredImage = [...(featured.data ?? []), ...products].find((product) => product.images?.[0])?.images?.[0]
  const heroImage = settings?.hero_image_url || featuredImage?.url
  const instagramHandle = settings?.instagram_url?.match(/instagram\.com\/([^/?#]+)/)?.[1]
  const collectionProducts = [...(featured.data ?? []), ...products]
  const nextSection = collections.length ? '#colecciones' : '#nuevo'

  return (
    <div className="king-home">
      <Poster
        title={settings?.hero_title || 'Rule your style.'}
        wordmark={storeName.trim().split(/\s+/)[0].toUpperCase() || 'KINGDOM'}
        subtitle={settings?.hero_subtitle}
        image={heroImage}
        imageAlt={settings?.hero_image_url ? '' : featuredImage?.alt}
        logo={settings?.logo_url}
        nextSection={nextSection}
      />

      <div ref={editorial}>
        {collections.length > 0 && (
          <section className="king-wrap king-chapter" aria-labelledby="colecciones">
            <ChapterHeading id="colecciones" title="Colecciones" to="/tienda" link="Ver la tienda" />
            <div className="king-collections">
              {collections.map((category, index) => (
                <Collection key={category.id} category={category} products={collectionProducts} index={index} />
              ))}
            </div>
          </section>
        )}

        <section className="king-wrap king-chapter" aria-labelledby="nuevo">
          <ChapterHeading id="nuevo" title="Lo nuevo" to="/nuevo" link="Ver lo nuevo" />
          {newIn.error ? (
            <div className="king-empty">
              <p>No pudimos cargar los productos.</p>
              <button type="button" className="king-text-link" onClick={newIn.reload}>Intentar de nuevo <DiagonalArrow size={16} /></button>
            </div>
          ) : newIn.loading && !products.length ? (
            <ProductGrid products={undefined} loading skeletonCount={4} />
          ) : products.length > 0 ? (
            <ProductRail products={products} />
          ) : (
            <div className="king-empty">
              <p>Estamos preparando la colección.</p>
              <Link className="king-text-link" to="/tienda">Ir al catálogo <DiagonalArrow size={16} /></Link>
            </div>
          )}
        </section>

        {(best.data?.length ?? 0) > 0 && (
          <section className="king-wrap king-chapter" aria-labelledby="mas-vendidos">
            <ChapterHeading id="mas-vendidos" title="Más vendidos" to="/tienda?orden=best_sellers" link="Ver más vendidos" />
            <ProductGrid products={best.data?.slice(0, 4)} />
          </section>
        )}

        <section className="king-promo" data-promo aria-labelledby="promo">
          <div className="king-promo__ink" aria-hidden="true" />
          <div className="king-wrap king-promo__content">
            <div className="king-promo__copy">
              <h2 id="promo">{settings?.promo_title || 'Pide fácil por WhatsApp'}</h2>
              <p>{settings?.promo_text || 'Elige tus prendas, talla y color. Te llevamos a WhatsApp con el pedido listo para confirmar envío y pago.'}</p>
              <PromoLink to={settings?.promo_link || '/tienda'} />
            </div>
            <div className={`king-promo__graphic${settings?.promo_image_url ? ' king-promo__graphic--photo' : ''}`} data-promo-graphic>
              {settings?.promo_image_url ? (
                <img src={settings.promo_image_url} alt="" width={900} height={1000} loading="lazy" decoding="async" />
              ) : (
                <svg aria-hidden="true" viewBox="0 0 300 300" fill="none" stroke="currentColor">
                  <path d="M31 269 240 60M94 60h146v146M15 251 222 44M78 44h146v146M46 284 256 76M110 76h146v146" strokeWidth="1.5" />
                  <circle cx="240" cy="60" r="24" strokeWidth="1" strokeDasharray="1 4" />
                  <path d="M240 20v80m-40-40h80" strokeWidth="1" />
                </svg>
              )}
            </div>
          </div>
        </section>

        {(sale.data?.length ?? 0) > 0 && (
          <section className="king-wrap king-chapter" aria-labelledby="ofertas">
            <ChapterHeading id="ofertas" title="Ofertas" to="/ofertas" link="Ver todas las ofertas" />
            <ProductGrid products={sale.data} />
          </section>
        )}
      </div>

      <section className="king-wrap king-chapter king-service" aria-labelledby="beneficios">
        <h2 id="beneficios" className="sr-only">Información de compra</h2>
        <ul>
          {benefits.map(({ icon, title, text, link }) => (
            <li key={title}>
              <Icon name={icon} size={25} />
              <h3>{title}</h3>
              <p>{text}</p>
              {link && <Link to={link.to} className="king-text-link">{link.label} <DiagonalArrow size={14} /></Link>}
            </li>
          ))}
        </ul>
      </section>

      {settings?.instagram_url && (
        <div className="king-wrap king-social">
          <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
            <span><Icon name="instagram" /> Instagram</span>
            <strong>@{instagramHandle ?? 'instagram'}</strong>
            <DiagonalArrow size={30} />
          </a>
        </div>
      )}
    </div>
  )
}

function PromoLink({ to }: { to: string }) {
  const label = to === '/ofertas' ? 'Ver ofertas' : 'Empezar a comprar'
  const contents = <>{label} <DiagonalArrow /></>
  return /^https?:\/\//i.test(to)
    ? <a href={to} className="king-ticket">{contents}</a>
    : <Link to={to.startsWith('/') && !to.startsWith('//') ? to : '/tienda'} className="king-ticket">{contents}</Link>
}

function ChapterHeading({ id, title, to, link }: { id: string; title: string; to: string; link: string }) {
  return (
    <div className="king-chapter__head">
      <h2 id={id} tabIndex={-1}>{title}</h2>
      <Link className="king-text-link" to={to}>{link} <DiagonalArrow size={17} /></Link>
    </div>
  )
}

function Collection({ category, products, index }: { category: Category; products: CatalogProduct[]; index: number }) {
  const image = category.image_url || products.find((product) => product.category_id === category.id && product.images?.length)?.images?.[0]?.url
  const formal = /formal|sastrer/i.test(`${category.slug} ${category.name}`)
  const demo = category.name.startsWith('[DEMO]')
  const name = demo ? category.name.slice(6).trim() : category.name

  return (
    <Link className={`king-collection${formal ? ' king-collection--formal' : ''}`} to={`/categoria/${category.slug}`} data-collection>
      <div className="king-collection__media" aria-hidden="true">
        {image ? (
          <img src={image} alt="" width={900} height={1080} loading="lazy" decoding="async" data-collection-image onError={(event) => { event.currentTarget.hidden = true }} />
        ) : (
          <svg viewBox="0 0 500 540" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="1">
            {formal ? (
              <path d="M-150 685 510 24M-128 694 540 25M-105 708 563 25M-82 730 585 25M-55 739 610 25M-32 753 634 25M-10 772 658 25m-640 760L683 25M43 799 709 25" />
            ) : (
              <path d="M16 518 16 164 219 30m-178 488V176L250 38M65 518V189L281 46M90 518V202L312 54m-198 464V215L343 62M138 518V227L374 70M163 518V240L405 78M187 518V253L436 86M211 518V267L466 94M235 518V280L497 102" />
            )}
          </svg>
        )}
      </div>
      <div className="king-collection__copy">
        <span className="king-collection__number" aria-hidden="true">/{String(index + 1).padStart(2, '0')}</span>
        <h3>{demo && <small>[DEMO]</small>}{name}</h3>
        <span className="king-collection__action">Explorar <DiagonalArrow /></span>
      </div>
    </Link>
  )
}

const benefits: { icon: IconName; title: string; text: string; link?: { to: string; label: string } }[] = [
  { icon: 'truck', title: 'Envíos a Colombia', text: 'Despachamos desde Bucaramanga. El costo se confirma contigo antes de pagar.', link: { to: '/legal/envios', label: 'Ver envíos' } },
  { icon: 'chat', title: 'Pedido por WhatsApp', text: 'Confirma el envío y la forma de pago en el chat de la tienda.' },
  { icon: 'box', title: 'Tallas y colores', text: 'Consulta la disponibilidad de cada combinación en la página del producto.' },
  { icon: 'refresh', title: 'Cambios y devoluciones', text: 'Consulta las condiciones antes de comprar.', link: { to: '/legal/cambios-y-devoluciones', label: 'Ver política' } },
]
