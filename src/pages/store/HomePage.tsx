import { Link } from 'react-router-dom'
import { ButtonLink } from '../../components/ui/Button'
import { Icon, CrownMark, type IconName } from '../../components/ui/Icon'
import { Skeleton } from '../../components/ui/Spinner'
import { ProductGrid } from '../../components/store/ProductCard'
import { Container, SectionHeading } from '../../components/store/Section'
import { useSettings } from '../../context/SettingsContext'
import { useAsync } from '../../hooks/useAsync'
import { siteOrigin } from '../../lib/env'
import { useSeo } from '../../lib/seo'
import { fetchCategories, fetchRail } from '../../services/catalog'

export function HomePage() {
  const { settings, storeName } = useSettings()
  const newIn = useAsync(() => fetchRail('new', 8), [])
  const best = useAsync(() => fetchRail('best_sellers', 8), [])
  const sale = useAsync(() => fetchRail('sale', 4), [])
  const featured = useAsync(() => fetchRail('featured', 3), [])
  const categories = useAsync(fetchCategories, [])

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

  const collectionTiles = (categories.data ?? []).filter((c) => !c.parent_id).slice(0, 3)
  const heroImage = settings?.hero_image_url || featured.data?.[0]?.images?.[0]?.url || newIn.data?.[0]?.images?.[0]?.url
  const wordmark = storeName.split(' ')[0].toUpperCase()
  const instagramHandle = settings?.instagram_url?.match(/instagram\.com\/([^/?#]+)/)?.[1]
  const hasProducts = (newIn.data?.length ?? 0) > 0

  return (
    <>
      {/* HERO — el wordmark a todo el ancho es el elemento de marca */}
      <section aria-labelledby="hero-title" className="overflow-hidden">
        <Container className="pt-4 sm:pt-6">
          <p className="display flex justify-between text-[23.5vw] leading-[0.78] lg:text-[21.5vw] xl:text-[300px]" aria-hidden="true">
            {wordmark.split('').map((ch, i) => (
              <span key={i} className="inline-block animate-rise" style={{ animationDelay: `${80 + i * 55}ms` }}>
                {ch}
              </span>
            ))}
          </p>
        </Container>
        <Container className="mt-5 grid gap-6 lg:mt-8 lg:grid-cols-12 lg:gap-10">
          <div className="flex flex-col justify-between gap-8 lg:col-span-5 lg:py-2">
            <div>
              <h1 id="hero-title" className="display-tight text-5xl sm:text-6xl lg:text-7xl">
                {settings?.hero_title || storeName}
              </h1>
              {settings?.hero_subtitle && <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/80">{settings.hero_subtitle}</p>}
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/tienda" size="lg">
                Ver la colección
              </ButtonLink>
              <ButtonLink to="/nuevo" size="lg" variant="outline">
                Lo nuevo
              </ButtonLink>
            </div>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden bg-royal sm:aspect-[16/11] lg:col-span-7 lg:aspect-[16/12]">
            {heroImage ? (
              <img
                src={heroImage}
                alt=""
                className="absolute inset-0 size-full object-cover"
                fetchPriority="high"
                loading="eager"
                width={1600}
                height={1200}
              />
            ) : featured.loading || newIn.loading ? (
              <Skeleton className="absolute inset-0 rounded-none" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-white">
                <CrownMark size={180} />
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* COLECCIONES */}
      {collectionTiles.length > 0 && (
        <section aria-labelledby="colecciones" className="mt-24">
          <Container>
            <SectionHeading id="colecciones" title="Colecciones" link={{ to: '/tienda', label: 'Ver todo' }} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-5">
              {collectionTiles.map((c) => (
                <Link
                  key={c.id}
                  to={`/categoria/${c.slug}`}
                  className="group relative flex aspect-[4/5] items-end overflow-hidden bg-ink p-5 text-white sm:aspect-[3/4]"
                >
                  {c.image_url && (
                    <img
                      src={c.image_url}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 size-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" aria-hidden="true" />
                  <span className="relative">
                    <span className="display block text-5xl sm:text-6xl">{c.name}</span>
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold opacity-90 group-hover:underline">
                      Explorar <Icon name="chevronRight" size={16} />
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* LO NUEVO */}
      <section aria-labelledby="nuevo" className="mt-24">
        <Container>
          <SectionHeading id="nuevo" title="Lo nuevo" link={hasProducts ? { to: '/nuevo', label: 'Ver todo lo nuevo' } : undefined} />
          {newIn.error ? (
            <LoadError onRetry={newIn.reload} />
          ) : !newIn.loading && !hasProducts ? (
            <p className="py-10 text-graphite">Estamos preparando la colección. Vuelve pronto o escríbenos por WhatsApp.</p>
          ) : (
            <ProductGrid products={newIn.data} loading={newIn.loading} skeletonCount={4} />
          )}
        </Container>
      </section>

      {/* MÁS VENDIDOS */}
      {(best.loading || (best.data?.length ?? 0) > 0) && (
        <section aria-labelledby="mas-vendidos" className="mt-24">
          <Container>
            <SectionHeading id="mas-vendidos" title="Más vendidos" link={{ to: '/tienda?orden=best_sellers', label: 'Ver más' }} />
            <ProductGrid products={best.data?.slice(0, 4)} loading={best.loading} skeletonCount={4} />
          </Container>
        </section>
      )}

      {/* BANNER PROMOCIONAL */}
      <section aria-labelledby="promo" className="mt-24 bg-royal text-white">
        <Container className="grid items-center gap-8 py-14 md:grid-cols-2 md:py-20">
          <div>
            <h2 id="promo" className="display text-6xl sm:text-7xl lg:text-8xl">
              {settings?.promo_title || 'Pide fácil por WhatsApp'}
            </h2>
            <p className="mt-5 max-w-md text-lg text-white/85">
              {settings?.promo_text ||
                'Elige tus prendas, talla y color. Te llevamos a WhatsApp con el pedido listo para confirmar envío y pago.'}
            </p>
            <ButtonLink to={settings?.promo_link || '/tienda'} variant="light" size="lg" className="mt-8">
              {settings?.promo_link === '/ofertas' ? 'Ver ofertas' : 'Empezar a comprar'}
            </ButtonLink>
          </div>
          {settings?.promo_image_url && (
            <div className="aspect-[4/3] overflow-hidden">
              <img src={settings.promo_image_url} alt="" loading="lazy" className="size-full object-cover" />
            </div>
          )}
        </Container>
      </section>

      {/* OFERTAS */}
      {(sale.data?.length ?? 0) > 0 && (
        <section aria-labelledby="ofertas" className="mt-24">
          <Container>
            <SectionHeading id="ofertas" title="Ofertas" link={{ to: '/ofertas', label: 'Ver todas las ofertas' }} />
            <ProductGrid products={sale.data} />
          </Container>
        </section>
      )}

      {/* BENEFICIOS */}
      <section aria-labelledby="beneficios" className="mt-24">
        <Container>
          <h2 id="beneficios" className="sr-only">
            Por qué comprar en {storeName}
          </h2>
          <ul className="grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((b) => (
              <li key={b.title} className="bg-paper p-6">
                <Icon name={b.icon} size={26} className="text-royal" />
                <p className="mt-4 font-bold">{b.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-graphite">
                  {b.text}{' '}
                  {b.link && (
                    <Link to={b.link.to} className="font-semibold text-ink underline underline-offset-2">
                      {b.link.label}
                    </Link>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* INSTAGRAM (enlace directo: sin incrustaciones que instalen cookies de terceros) */}
      {settings?.instagram_url && (
        <section aria-labelledby="instagram" className="mt-24">
          <Container>
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col gap-6 border-y border-ink py-10 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <h2 id="instagram" className="text-sm font-semibold text-graphite">
                  Síguenos en Instagram
                </h2>
                <p className="display mt-2 break-all text-6xl transition-colors group-hover:text-royal sm:text-8xl">
                  @{instagramHandle ?? 'instagram'}
                </p>
              </div>
              <span className="inline-flex items-center gap-2 font-semibold">
                <Icon name="instagram" /> Ver lanzamientos y looks
                <Icon name="external" size={16} />
              </span>
            </a>
          </Container>
        </section>
      )}
    </>
  )
}

const benefits: { icon: IconName; title: string; text: string; link?: { to: string; label: string } }[] = [
  { icon: 'truck', title: 'Envíos a toda Colombia', text: 'Despachamos desde Bucaramanga. El costo se confirma contigo antes de pagar.', link: { to: '/legal/envios', label: 'Ver envíos' } },
  { icon: 'chat', title: 'Pedido directo por WhatsApp', text: 'Tu pedido llega completo al chat de la tienda para confirmar envío y forma de pago.' },
  { icon: 'box', title: 'Solo tallas disponibles', text: 'El inventario es real: si una talla o color está agotado, no se puede seleccionar.' },
  { icon: 'refresh', title: 'Cambios con política clara', text: 'Conoce las condiciones antes de comprar.', link: { to: '/legal/cambios-y-devoluciones', label: 'Ver política' } },
]

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 py-10">
      <p className="text-graphite">No pudimos cargar los productos.</p>
      <button type="button" onClick={onRetry} className="text-sm font-semibold underline underline-offset-4">
        Intentar de nuevo
      </button>
    </div>
  )
}
