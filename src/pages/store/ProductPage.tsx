import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ProductGallery } from '../../components/store/ProductGallery'
import { ProductGrid } from '../../components/store/ProductCard'
import { QuantityStepper } from '../../components/store/QuantityStepper'
import { Container, SectionHeading } from '../../components/store/Section'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Skeleton } from '../../components/ui/Spinner'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { MAX_QTY_PER_LINE } from '../../features/cart/cartLogic'
import { colorOptions, defaultColor, resolveVariant, sizeOptions } from '../../features/product/variantSelection'
import { useAsync } from '../../hooks/useAsync'
import { siteOrigin } from '../../lib/env'
import { discountPercent, formatCOP } from '../../lib/format'
import { useSeo } from '../../lib/seo'
import { fetchProductBySlug, fetchRelated } from '../../services/catalog'
import type { ProductDetail } from '../../types/domain'

export default function ProductPage() {
  const { slug = '' } = useParams()
  const { data: product, loading, error, reload } = useAsync(() => fetchProductBySlug(slug), [slug])

  if (loading && !product) return <ProductSkeleton />
  if (error) {
    return (
      <Container className="py-24 text-center">
        <p className="text-lg font-semibold">No pudimos cargar este producto.</p>
        <Button variant="outline" className="mt-4" onClick={reload}>
          Intentar de nuevo
        </Button>
      </Container>
    )
  }
  if (!product) return <ProductNotFound />
  return <ProductView key={product.id} product={product} />
}

function ProductView({ product }: { product: ProductDetail }) {
  const cart = useCart()
  const toast = useToast()
  const { storeName } = useSettings()
  const variants = product.product_variants
  const [colorId, setColorId] = useState<string | null>(() => defaultColor(variants))
  const [sizeId, setSizeId] = useState<string | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [sizeError, setSizeError] = useState(false)
  const related = useAsync(() => fetchRelated(product), [product.id])

  const colors = useMemo(() => colorOptions(variants), [variants])
  const sizes = useMemo(() => sizeOptions(variants, colorId), [variants, colorId])
  const variant = resolveVariant(variants, colorId, sizeId)
  const totalStock = variants.reduce((s, v) => s + v.stock, 0)
  const soldOut = totalStock <= 0
  const off = discountPercent(product.price, product.compare_at_price)
  const selectedColor = colors.find((c) => c.id === colorId)
  const inCart = cart.items.find((i) => i.variantId === variant?.id)?.quantity ?? 0
  const maxQty = variant ? Math.max(0, Math.min(variant.stock - inCart, MAX_QTY_PER_LINE - inCart)) : 1

  // Si cambia el color y la talla elegida no tiene stock en ese color, se deselecciona.
  useEffect(() => {
    if (sizeId && !sizes.find((s) => s.id === sizeId)?.available) setSizeId(null)
  }, [sizes, sizeId])
  useEffect(() => setQuantity((q) => Math.max(1, Math.min(q, maxQty || 1))), [maxQty])

  // Fotos: primero las del color elegido.
  const images = useMemo(() => {
    const sorted = [...product.product_images].sort((a, b) => a.sort_order - b.sort_order)
    if (!colorId) return sorted
    const ofColor = sorted.filter((i) => i.color_id === colorId)
    const rest = sorted.filter((i) => i.color_id !== colorId)
    return [...ofColor, ...rest]
  }, [product.product_images, colorId])

  useSeo(
    {
      title: product.seo_title || product.name,
      description: product.seo_description || product.description.slice(0, 160) || `${product.name} en ${storeName}.`,
      image: images[0]?.url,
      path: `/producto/${product.slug}`,
      type: 'product',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description: product.description || product.name,
        image: images.map((i) => i.url),
        sku: product.id,
        brand: { '@type': 'Brand', name: storeName },
        ...(product.category ? { category: product.category.name } : {}),
        offers: {
          '@type': 'Offer',
          url: `${siteOrigin()}/producto/${product.slug}`,
          priceCurrency: 'COP',
          price: product.price,
          availability: soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      },
    },
    storeName,
  )

  const addToCart = () => {
    if (!variant) {
      setSizeError(true)
      return
    }
    if (maxQty <= 0) {
      toast.info('Ya tienes en el carrito todas las unidades disponibles de esta talla.')
      return
    }
    cart.add(
      {
        variantId: variant.id,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sizeId: variant.size.id,
        sizeName: variant.size.name,
        colorId: variant.color.id,
        colorName: variant.color.name,
        colorHex: variant.color.hex,
        unitPrice: product.price,
        imageUrl: images[0]?.url ?? null,
        maxStock: variant.stock,
      },
      quantity,
    )
    toast.success(`${product.name} (talla ${variant.size.name}) se agregó al carrito.`)
    cart.open()
  }

  return (
    <>
      <Container className="pt-6 sm:pt-10">
        <nav aria-label="Ruta de navegación" className="mb-5 text-sm text-graphite">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-ink">Inicio</Link></li>
            <li aria-hidden="true">/</li>
            {product.category ? (
              <li><Link to={`/categoria/${product.category.slug}`} className="hover:text-ink">{product.category.name}</Link></li>
            ) : (
              <li><Link to="/tienda" className="hover:text-ink">Tienda</Link></li>
            )}
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="truncate text-ink">{product.name}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <ProductGallery images={images} name={product.name} />
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <div className="flex flex-wrap gap-2">
                {product.is_new && <span className="rounded-sm bg-ink px-2 py-0.5 text-xs font-bold text-white">Nuevo</span>}
                {off && <span className="rounded-sm bg-royal px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>}
                {soldOut && <span className="rounded-sm border border-ink px-2 py-0.5 text-xs font-bold">Agotado</span>}
              </div>
              <h1 className="display-tight mt-3 text-5xl sm:text-6xl">{product.name}</h1>
              <div className="mt-4 flex items-baseline gap-3">
                <p className={`text-2xl font-bold tabular-nums ${off ? 'text-royal' : ''}`}>{formatCOP(product.price)}</p>
                {off && product.compare_at_price && (
                  <p className="text-lg text-graphite line-through tabular-nums">
                    <span className="sr-only">Precio anterior: </span>
                    {formatCOP(product.compare_at_price)}
                  </p>
                )}
              </div>

              {/* COLOR */}
              {colors.length > 0 && (
                <fieldset className="mt-8">
                  <legend className="mb-3 text-sm font-semibold">
                    Color: <span className="font-normal text-graphite">{selectedColor?.name ?? 'Selecciona'}</span>
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {colors.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => c.available && setColorId(c.id)}
                        disabled={!c.available}
                        aria-pressed={c.id === colorId}
                        aria-label={`${c.name}${c.available ? '' : ', agotado'}`}
                        title={c.available ? c.name : `${c.name} (agotado)`}
                        className={`relative size-10 rounded-full ring-1 ring-ink/20 ring-offset-2 ring-offset-paper transition-shadow disabled:cursor-not-allowed ${
                          c.id === colorId ? 'ring-2 ring-ink' : ''
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {!c.available && (
                          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                            <span className="h-px w-[130%] rotate-45 bg-ink/70" />
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {/* TALLA */}
              {sizes.length > 0 && (
                <fieldset className="mt-7">
                  <legend className="mb-3 flex w-full justify-between text-sm font-semibold">
                    <span>
                      Talla{variant ? `: ${variant.size.name}` : ''}
                    </span>
                  </legend>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {sizes.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!s.available}
                        aria-pressed={s.id === sizeId}
                        aria-label={`Talla ${s.name}${s.available ? '' : ', agotada'}`}
                        onClick={() => {
                          setSizeId(s.id)
                          setSizeError(false)
                        }}
                        className={`h-12 rounded-md border text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-ink/30 disabled:line-through ${
                          s.id === sizeId ? 'border-ink bg-ink text-white' : 'border-line bg-surface hover:border-ink'
                        }`}
                      >
                        {s.name}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 min-h-5 text-sm" aria-live="polite">
                    {sizeError && !variant && <p className="font-medium text-danger">Selecciona una talla disponible.</p>}
                    {variant && variant.stock <= 5 && (
                      <p className="font-medium text-warning">
                        {variant.stock === 1 ? 'Queda 1 unidad' : `Quedan ${variant.stock} unidades`} en esta talla.
                      </p>
                    )}
                    {variant && variant.stock > 5 && <p className="text-success">Disponible</p>}
                  </div>
                </fieldset>
              )}

              {/* AGREGAR */}
              <div className="mt-6 flex gap-3">
                {!soldOut && (
                  <QuantityStepper
                    value={quantity}
                    max={Math.max(1, maxQty)}
                    onChange={setQuantity}
                    label="Cantidad"
                    disabled={!variant || maxQty <= 0}
                  />
                )}
                <Button size="lg" className="min-w-0 flex-1 px-4" onClick={addToCart} disabled={soldOut} icon={<Icon name="bag" size={18} />}>
                  {soldOut ? 'Agotado' : variant ? 'Agregar al carrito' : 'Elige tu talla'}
                </Button>
              </div>
              {inCart > 0 && (
                <p className="mt-3 text-sm text-graphite">
                  Tienes {inCart} en el carrito.{' '}
                  <button type="button" onClick={cart.open} className="font-semibold text-ink underline underline-offset-2">
                    Ver carrito
                  </button>
                </p>
              )}
              {soldOut && (
                <p className="mt-4 text-sm text-graphite">
                  Este producto está agotado por ahora. Escríbenos por WhatsApp para saber si vuelve a llegar.
                </p>
              )}

              {product.description && (
                <div className="mt-10 border-t border-line pt-6">
                  <h2 className="font-semibold">Descripción</h2>
                  <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/80">{product.description}</p>
                </div>
              )}
              <ul className="mt-8 space-y-3 border-t border-line pt-6 text-sm">
                <li className="flex gap-3">
                  <Icon name="truck" size={18} className="shrink-0 text-royal" />
                  <span>
                    Envíos a toda Colombia. <Link to="/legal/envios" className="underline underline-offset-2">Condiciones de envío</Link>
                  </span>
                </li>
                <li className="flex gap-3">
                  <Icon name="refresh" size={18} className="shrink-0 text-royal" />
                  <span>
                    <Link to="/legal/cambios-y-devoluciones" className="underline underline-offset-2">Política de cambios y devoluciones</Link>
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Container>

      {(related.data?.length ?? 0) > 0 && (
        <section className="mt-24" aria-labelledby="relacionados">
          <Container>
            <SectionHeading id="relacionados" title="También te puede gustar" />
            <ProductGrid products={related.data} />
          </Container>
        </section>
      )}
    </>
  )
}

function ProductSkeleton() {
  return (
    <Container className="pt-10" >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14" aria-busy="true" aria-label="Cargando producto">
        <Skeleton className="aspect-[4/5] w-full rounded-none lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <Skeleton className="h-14 w-3/4" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="mt-8 h-10 w-2/3" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </Container>
  )
}

function ProductNotFound() {
  useSeo({ title: 'Producto no disponible', noindex: true })
  return (
    <Container className="py-24 text-center">
      <p className="display text-8xl">404</p>
      <h1 className="mt-4 text-2xl font-bold">Este producto no está disponible</h1>
      <p className="mt-2 text-graphite">Puede que se haya retirado de la tienda.</p>
      <ButtonLink to="/tienda" className="mt-6">
        Ver la tienda
      </ButtonLink>
    </Container>
  )
}
