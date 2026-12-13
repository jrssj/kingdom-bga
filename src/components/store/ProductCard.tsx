import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { discountPercent, formatCOP } from '../../lib/format'
import { availabilityOf, type CatalogProduct } from '../../types/domain'
import { Icon } from '../ui/Icon'
import { Skeleton } from '../ui/Spinner'
import { SharedProductPhoto, type ProductPhotoPreview } from './ProductTransition'

export function ProductCard({ product, priority = false }: { product: CatalogProduct; priority?: boolean }) {
  const [primary, secondary] = product.images ?? []
  const availability = availabilityOf(product)
  const off = discountPercent(product.price, product.compare_at_price)
  const colors = product.colors ?? []
  const name = `kingdom-photo-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`
  const [ready, setReady] = useState('')
  const [failed, setFailed] = useState('')
  const hasPhoto = primary && primary.url !== failed
  const state: ProductPhotoPreview | undefined = hasPhoto && ready === primary.url
    ? { productPhoto: { name, slug: product.slug, image: primary } }
    : undefined

  return (
    <article className="product-card">
      <Link to={`/producto/${product.slug}`} state={state} className="product-card-link">
        <div className="product-card-photo" data-sold-out={availability === 'sold_out' || undefined}>
          {hasPhoto ? (
            <>
              <SharedProductPhoto name={name}>
                <img
                  src={primary.url}
                  alt={primary.alt || ''}
                  loading={priority ? 'eager' : 'lazy'}
                  fetchPriority={priority ? 'high' : 'auto'}
                  decoding="async"
                  width={800}
                  height={1000}
                  onLoad={() => setReady(primary.url)}
                  onError={() => setFailed(primary.url)}
                  className="product-card-image"
                />
              </SharedProductPhoto>
              {secondary && availability !== 'sold_out' && (
                <img
                  key={secondary.url}
                  src={secondary.url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={800}
                  height={1000}
                  className="product-card-image product-card-image-alt"
                  onError={(event) => { event.currentTarget.hidden = true }}
                />
              )}
            </>
          ) : (
            <div className="product-image-empty">
              <Icon name="image" size={25} />
              <span>Sin foto</span>
            </div>
          )}
          <div className="product-card-tags">
            {availability === 'sold_out' && <Tag className="bg-ink text-white">Agotado</Tag>}
            {availability !== 'sold_out' && off && <Tag className="bg-royal text-white">−{off}%</Tag>}
            {availability !== 'sold_out' && product.is_new && <Tag className="bg-white text-ink">Nuevo</Tag>}
          </div>
          <span className="product-card-arrow" aria-hidden="true"><Icon name="chevronRight" size={16} /></span>
        </div>

        <div className="product-card-details">
          {product.category_name && <p className="product-card-category">{product.category_name}</p>}
          <div className="product-card-label">
            <h3 className="product-card-name">{product.name}</h3>
            <div className="product-card-prices">
              <p className={off ? 'text-royal' : undefined}>{formatCOP(product.price)}</p>
              {off && product.compare_at_price && (
                <p className="product-card-was">
                  <span className="sr-only">Antes </span>
                  {formatCOP(product.compare_at_price)}
                </p>
              )}
            </div>
          </div>
          {colors.length > 1 && (
            <ul className="mt-2 flex gap-1.5" aria-label={`${colors.length} colores disponibles`}>
              {colors.slice(0, 6).map((color) => (
                <li key={color.id} className="size-3 rounded-full ring-1 ring-ink/20" style={{ backgroundColor: color.hex }} title={color.name}>
                  <span className="sr-only">{color.name}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Link>
    </article>
  )
}

function Tag({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`product-card-tag ${className}`}>{children}</span>
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="product-card-photo w-full rounded-none" />
      <Skeleton className="mt-3 h-3 w-1/3" />
      <Skeleton className="mt-2 h-4 w-3/4" />
    </div>
  )
}

export function ProductGrid({
  products,
  loading,
  skeletonCount = 8,
  priorityCount = 0,
}: {
  products: CatalogProduct[] | undefined
  loading?: boolean
  skeletonCount?: number
  priorityCount?: number
}) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4" aria-busy={loading || undefined}>
      {loading && !products
        ? Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />)
        : products?.map((p, i) => <ProductCard key={p.id} product={p} priority={i < priorityCount} />)}
    </div>
  )
}
