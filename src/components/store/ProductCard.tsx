import { Link } from 'react-router-dom'
import { discountPercent, formatCOP } from '../../lib/format'
import { availabilityOf, type CatalogProduct } from '../../types/domain'
import { Skeleton } from '../ui/Spinner'
import { CrownMark } from '../ui/Icon'

export function ProductCard({ product, priority = false }: { product: CatalogProduct; priority?: boolean }) {
  const images = product.images ?? []
  const [primary, secondary] = images
  const availability = availabilityOf(product)
  const off = discountPercent(product.price, product.compare_at_price)
  const colors = product.colors ?? []

  return (
    <article className="group relative">
      <Link to={`/producto/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative aspect-[4/5] overflow-hidden bg-[#e8e8e4]">
          {primary ? (
            <>
              <img
                src={primary.url}
                alt={primary.alt || product.name}
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : 'auto'}
                decoding="async"
                width={800}
                height={1000}
                className={`absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.03] ${
                  availability === 'sold_out' ? 'opacity-60 grayscale-[35%]' : ''
                }`}
              />
              {secondary && availability !== 'sold_out' && (
                <img
                  src={secondary.url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={800}
                  height={1000}
                  className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-ink/15">
              <CrownMark size={56} />
            </div>
          )}

          <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
            {availability === 'sold_out' && <Tag className="bg-ink text-white">Agotado</Tag>}
            {availability !== 'sold_out' && off && <Tag className="bg-royal text-white">-{off}%</Tag>}
            {availability !== 'sold_out' && product.is_new && <Tag className="bg-white text-ink">Nuevo</Tag>}
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-[0.95rem] font-semibold leading-tight sm:line-clamp-1">{product.name}</h3>
            {product.category_name && <p className="mt-0.5 truncate text-xs text-graphite">{product.category_name}</p>}
          </div>
          <div className="flex shrink-0 items-baseline gap-2 sm:block sm:text-right">
            <p className={`text-[0.95rem] font-bold tabular-nums ${off ? 'text-royal' : ''}`}>{formatCOP(product.price)}</p>
            {off && product.compare_at_price && (
              <p className="text-xs text-graphite line-through tabular-nums">
                <span className="sr-only">Antes </span>
                {formatCOP(product.compare_at_price)}
              </p>
            )}
          </div>
        </div>
        {colors.length > 1 && (
          <ul className="mt-2 flex gap-1.5" aria-label={`${colors.length} colores disponibles`}>
            {colors.slice(0, 6).map((c) => (
              <li key={c.id} className="size-3 rounded-full ring-1 ring-ink/20" style={{ backgroundColor: c.hex }} title={c.name} />
            ))}
          </ul>
        )}
      </Link>
    </article>
  )
}

function Tag({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`rounded-sm px-2 py-0.5 text-[0.7rem] font-bold ${className}`}>{children}</span>
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="aspect-[4/5] w-full rounded-none" />
      <Skeleton className="mt-3 h-4 w-3/4" />
      <Skeleton className="mt-2 h-3 w-1/3" />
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
