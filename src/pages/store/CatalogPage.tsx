import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ProductGrid } from '../../components/store/ProductCard'
import { Container } from '../../components/store/Section'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Drawer } from '../../components/ui/Modal'
import { useSettings } from '../../context/SettingsContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { useSeo } from '../../lib/seo'
import { fetchCatalog, fetchCategories, fetchColors, fetchSizes, type CatalogFilters, type SortOption } from '../../services/catalog'
import type { CatalogProduct } from '../../types/domain'

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Más recientes',
  best_sellers: 'Más vendidos',
  price_asc: 'Precio: menor a mayor',
  price_desc: 'Precio: mayor a menor',
}
const PAGE_SIZE = 24
const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v)
const toInt = (v: string | null) => {
  if (!v) return undefined
  const n = Number.parseInt(v, 10)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export default function CatalogPage({ preset }: { preset?: 'new' | 'sale' }) {
  const { category, subcategory } = useParams()
  const [params, setParams] = useSearchParams()
  const { storeName } = useSettings()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const categories = useAsync(fetchCategories, [])
  const sizes = useAsync(fetchSizes, [])
  const colors = useAsync(fetchColors, [])

  const order = params.get('orden') as SortOption
  const sort = Object.hasOwn(SORT_LABELS, order) ? order : 'newest'
  const sizeIds = params.getAll('talla').filter(isUuid)
  const color = params.get('color') && isUuid(params.get('color')!) ? params.get('color')! : undefined
  const minPrice = toInt(params.get('min'))
  const maxPrice = toInt(params.get('max'))
  const q = params.get('q')?.slice(0, 60) ?? ''
  const inStockOnly = params.get('disponible') === '1'

  const filters: CatalogFilters = useMemo(
    () => ({
      category,
      subcategory,
      sizes: sizeIds,
      color,
      minPrice,
      maxPrice,
      q,
      sort,
      inStockOnly,
      tag: preset,
      pageSize: PAGE_SIZE,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [category, subcategory, sizeIds.join(','), color, minPrice, maxPrice, q, sort, inStockOnly, preset],
  )
  const filterKey = JSON.stringify(filters)

  const [products, setProducts] = useState<CatalogProduct[] | undefined>()
  const [total, setTotal] = useState(0)
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const setPage = (next: number) => setPageState({ key: filterKey, page: next })
  const [retry, setRetry] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    if (page === 1) setProducts(undefined)
    fetchCatalog({ ...filters, page })
      .then((r) => {
        if (!active) return
        setProducts((prev) => (page === 1 ? r.products : [...(prev ?? []), ...r.products]))
        setTotal(r.total)
      })
      .catch((e) => active && setError(userMessage(e, 'No pudimos cargar los productos.')))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, page, retry])

  const currentCategory = categories.data?.find((c) => c.slug === category)
  const currentSub = categories.data?.find((c) => c.slug === subcategory)
  const subcategories = currentCategory ? (categories.data ?? []).filter((c) => c.parent_id === currentCategory.id) : []

  const title = q
    ? `Resultados para «${q}»`
    : currentSub?.name ?? currentCategory?.name ?? (preset === 'new' ? 'Lo nuevo' : preset === 'sale' ? 'Ofertas' : 'Tienda')

  useSeo(
    {
      title,
      description:
        currentCategory?.description ||
        `${title} en ${storeName}: streetwear y formal con diseños premium. Envíos a toda Colombia y pedidos por WhatsApp.`,
      path: window.location.pathname,
      noindex: Boolean(q) || params.toString().length > 0,
    },
    storeName,
  )

  const update = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(params)
    mutate(next)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const toggleSize = (id: string) =>
    update((p) => {
      const current = p.getAll('talla')
      p.delete('talla')
      const nextSizes = current.includes(id) ? current.filter((s) => s !== id) : [...current, id]
      nextSizes.forEach((s) => p.append('talla', s))
    })

  const activeCount = sizeIds.length + (color ? 1 : 0) + (minPrice != null ? 1 : 0) + (maxPrice != null ? 1 : 0) + (inStockOnly ? 1 : 0)
  const clearFilters = () =>
    update((p) => {
      ;['talla', 'color', 'min', 'max', 'disponible'].forEach((k) => p.delete(k))
    })

  const filterPanel = (
    <FilterPanel
      sizes={sizes.data ?? []}
      colors={colors.data ?? []}
      sizeIds={sizeIds}
      color={color}
      minPrice={minPrice}
      maxPrice={maxPrice}
      inStockOnly={inStockOnly}
      onToggleSize={toggleSize}
      onColor={(id) => update((p) => (id ? p.set('color', id) : p.delete('color')))}
      onPrice={(min, max) =>
        update((p) => {
          min != null ? p.set('min', String(min)) : p.delete('min')
          max != null ? p.set('max', String(max)) : p.delete('max')
        })
      }
      onInStock={(v) => update((p) => (v ? p.set('disponible', '1') : p.delete('disponible')))}
      onClear={clearFilters}
      activeCount={activeCount}
    />
  )

  return (
    <Container className="pt-8 sm:pt-12">
      <nav aria-label="Ruta de navegación" className="mb-4 text-sm text-graphite">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link to="/" className="hover:text-ink">Inicio</Link></li>
          <li aria-hidden="true">/</li>
          <li><Link to="/tienda" className="hover:text-ink">Tienda</Link></li>
          {currentCategory && (
            <>
              <li aria-hidden="true">/</li>
              <li><Link to={`/categoria/${currentCategory.slug}`} className="hover:text-ink">{currentCategory.name}</Link></li>
            </>
          )}
          {currentSub && (
            <>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-ink">{currentSub.name}</li>
            </>
          )}
        </ol>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
        <div>
          <h1 className="display-tight break-words text-[clamp(2.7rem,8vw,7rem)]">{title}</h1>
          <p className="mt-2 text-sm text-graphite" aria-live="polite">
            {loading && !products ? 'Cargando productos…' : `${total} ${total === 1 ? 'producto' : 'productos'}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="min-h-11 rounded-none lg:hidden" icon={<Icon name="filter" size={16} />} onClick={() => setFiltersOpen(true)}>
            Filtrar{activeCount ? ` (${activeCount})` : ''}
          </Button>
          <label className="flex items-center gap-2 text-sm">
            <span className="hidden text-graphite sm:inline">Ordenar por</span>
            <select
              value={sort}
              onChange={(e) => update((p) => (e.target.value === 'newest' ? p.delete('orden') : p.set('orden', e.target.value)))}
              className="h-11 border border-ink bg-surface px-2 text-sm font-medium"
              aria-label="Ordenar productos"
            >
              {Object.entries(SORT_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {subcategories.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            to={`/categoria/${currentCategory!.slug}`}
            className={`inline-flex min-h-11 items-center border px-4 py-1.5 text-sm font-medium ${!subcategory ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}
          >
            Todo
          </Link>
          {subcategories.map((s) => (
            <Link
              key={s.id}
              to={`/categoria/${currentCategory!.slug}/${s.slug}`}
              className={`inline-flex min-h-11 items-center border px-4 py-1.5 text-sm font-medium ${subcategory === s.slug ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}
            >
              {s.name}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[230px_1fr]">
        <aside className="hidden lg:block" aria-label="Filtros">
          {filterPanel}
        </aside>
        <div>
          {error ? (
            <div className="py-16 text-center">
              <p className="text-graphite">{error}</p>
              <Button variant="outline" className="mt-4" onClick={() => setRetry((r) => r + 1)}>
                Intentar de nuevo
              </Button>
            </div>
          ) : !loading && products?.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-lg font-semibold">No hay productos con estos filtros</p>
              <p className="mt-2 text-graphite">Prueba quitando algún filtro o buscando otra prenda.</p>
              {activeCount > 0 && (
                <Button variant="outline" className="mt-5" onClick={clearFilters}>
                  Quitar filtros
                </Button>
              )}
            </div>
          ) : (
            <>
              <ProductGrid products={products} loading={loading} priorityCount={4} />
              {products && products.length < total && (
                <div className="mt-12 flex justify-center">
                  <Button variant="outline" loading={loading} onClick={() => setPage(page + 1)}>
                    Cargar más productos
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtrar"
        side="left"
        footer={
          <Button className="w-full" onClick={() => setFiltersOpen(false)}>
            Ver {total} {total === 1 ? 'producto' : 'productos'}
          </Button>
        }
      >
        <div className="p-5">{filterPanel}</div>
      </Drawer>
    </Container>
  )
}

function FilterPanel(props: {
  sizes: { id: string; name: string }[]
  colors: { id: string; name: string; hex: string }[]
  sizeIds: string[]
  color?: string
  minPrice?: number
  maxPrice?: number
  inStockOnly: boolean
  onToggleSize: (id: string) => void
  onColor: (id: string | null) => void
  onPrice: (min?: number, max?: number) => void
  onInStock: (v: boolean) => void
  onClear: () => void
  activeCount: number
}) {
  const [min, setMin] = useState(props.minPrice?.toString() ?? '')
  const [max, setMax] = useState(props.maxPrice?.toString() ?? '')
  useEffect(() => {
    setMin(props.minPrice?.toString() ?? '')
    setMax(props.maxPrice?.toString() ?? '')
  }, [props.minPrice, props.maxPrice])

  const applyPrice = (e: FormEvent) => {
    e.preventDefault()
    const parse = (v: string) => {
      const n = Number.parseInt(v.replace(/\D/g, ''), 10)
      return Number.isFinite(n) ? n : undefined
    }
    let lo = parse(min)
    let hi = parse(max)
    if (lo != null && hi != null && lo > hi) [lo, hi] = [hi, lo]
    props.onPrice(lo, hi)
  }

  return (
    <div className="space-y-8">
      {props.activeCount > 0 && (
        <button type="button" onClick={props.onClear} className="text-sm font-semibold underline underline-offset-4">
          Quitar filtros ({props.activeCount})
        </button>
      )}

      <fieldset>
        <legend className="mb-3 font-semibold">Talla</legend>
        <div className="flex flex-wrap gap-2">
          {props.sizes.map((s) => {
            const on = props.sizeIds.includes(s.id)
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => props.onToggleSize(s.id)}
                className={`h-11 min-w-11 border px-3 text-sm font-semibold transition-colors ${
                  on ? 'border-ink bg-ink text-white' : 'border-line bg-surface hover:border-ink'
                }`}
              >
                {s.name}
              </button>
            )
          })}
          {props.sizes.length === 0 && <p className="text-sm text-graphite">Sin tallas registradas.</p>}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-semibold">Color</legend>
        <div className="flex flex-wrap gap-2.5">
          {props.colors.map((c) => {
            const on = props.color === c.id
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                aria-label={c.name}
                title={c.name}
                onClick={() => props.onColor(on ? null : c.id)}
                className={`size-10 rounded-full ring-1 ring-ink/20 ring-offset-2 ring-offset-paper transition-shadow ${on ? 'ring-2 ring-ink' : ''}`}
                style={{ backgroundColor: c.hex }}
              />
            )
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-semibold">Precio (COP)</legend>
        <form onSubmit={applyPrice} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              inputMode="numeric"
              placeholder="Mínimo"
              aria-label="Precio mínimo"
              value={min}
              onChange={(e) => setMin(e.target.value.replace(/\D/g, '').slice(0, 9))}
              className="h-11 min-w-0 w-full border border-line bg-surface px-3 text-sm"
            />
            <span className="text-graphite">–</span>
            <input
              inputMode="numeric"
              placeholder="Máximo"
              aria-label="Precio máximo"
              value={max}
              onChange={(e) => setMax(e.target.value.replace(/\D/g, '').slice(0, 9))}
              className="h-11 min-w-0 w-full border border-line bg-surface px-3 text-sm"
            />
          </div>
          <Button type="submit" variant="outline" size="sm" className="w-full">
            Aplicar precio
          </Button>
        </form>
      </fieldset>

      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
        <input type="checkbox" checked={props.inStockOnly} onChange={(e) => props.onInStock(e.target.checked)} className="size-4 accent-royal" />
        Solo productos disponibles
      </label>
    </div>
  )
}
