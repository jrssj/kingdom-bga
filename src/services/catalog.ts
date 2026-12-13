import { getSupabase } from '../lib/supabase'
import { safeSearchTerm } from '../lib/text'
import type { CatalogProduct, Category, Color, ProductDetail, Size } from '../types/domain'
import type { VariantSnapshot } from '../features/cart/cartLogic'

export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'best_sellers'

export interface CatalogFilters {
  category?: string
  subcategory?: string
  sizes?: string[]
  color?: string
  minPrice?: number
  maxPrice?: number
  tag?: 'new' | 'sale' | 'featured'
  q?: string
  sort?: SortOption
  inStockOnly?: boolean
  page?: number
  pageSize?: number
}

const CATALOG_COLUMNS =
  'id,name,slug,price,compare_at_price,category_id,subcategory_id,category_slug,category_name,subcategory_slug,subcategory_name,status,is_featured,is_new,is_on_sale,sales_count,published_at,created_at,total_stock,available_size_ids,available_color_ids,colors,images,description'

/** Productos visibles al público (filtro explícito además de RLS). */
function publicCatalog() {
  return getSupabase()
    .from('catalog_products')
    .select(CATALOG_COLUMNS, { count: 'exact' })
    .eq('status', 'active')
    .lte('published_at', new Date().toISOString())
}

export async function fetchCatalog(filters: CatalogFilters = {}) {
  const pageSize = filters.pageSize ?? 24
  const page = Math.max(1, filters.page ?? 1)
  let query = publicCatalog()

  if (filters.category) query = query.eq('category_slug', filters.category)
  if (filters.subcategory) query = query.eq('subcategory_slug', filters.subcategory)
  if (filters.sizes?.length) query = query.overlaps('available_size_ids', filters.sizes)
  if (filters.color) query = query.contains('available_color_ids', [filters.color])
  if (filters.minPrice != null) query = query.gte('price', filters.minPrice)
  if (filters.maxPrice != null) query = query.lte('price', filters.maxPrice)
  if (filters.tag === 'new') query = query.eq('is_new', true)
  if (filters.tag === 'sale') query = query.or('is_on_sale.eq.true,compare_at_price.not.is.null')
  if (filters.tag === 'featured') query = query.eq('is_featured', true)
  if (filters.inStockOnly) query = query.gt('total_stock', 0)
  if (filters.q) {
    const term = safeSearchTerm(filters.q)
    if (term) query = query.ilike('name', `%${term}%`)
  }

  switch (filters.sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true })
      break
    case 'price_desc':
      query = query.order('price', { ascending: false })
      break
    case 'best_sellers':
      query = query.order('sales_count', { ascending: false }).order('published_at', { ascending: false })
      break
    default:
      query = query.order('published_at', { ascending: false })
  }
  query = query.order('id').range((page - 1) * pageSize, page * pageSize - 1)

  const { data, error, count } = await query
  if (error) throw error
  return { products: (data ?? []) as unknown as CatalogProduct[], total: count ?? 0, page, pageSize }
}

export async function fetchRail(kind: 'new' | 'best_sellers' | 'sale' | 'featured', limit = 8) {
  const filters: CatalogFilters = { pageSize: limit, inStockOnly: kind !== 'new' }
  if (kind === 'new') {
    filters.sort = 'newest'
  } else if (kind === 'best_sellers') {
    filters.sort = 'best_sellers'
  } else {
    filters.tag = kind
  }
  const { products } = await fetchCatalog(filters)
  return products
}

export async function searchProducts(term: string, limit = 6) {
  const clean = safeSearchTerm(term)
  if (clean.length < 2) return []
  const { products } = await fetchCatalog({ q: clean, pageSize: limit })
  return products
}

export async function fetchProductBySlug(slug: string): Promise<ProductDetail | null> {
  const { data, error } = await getSupabase()
    .from('products')
    .select(
      `*,
      category:categories!products_category_id_fkey(id,name,slug),
      subcategory:categories!products_subcategory_id_fkey(id,name,slug),
      product_images(*),
      product_variants(*, size:sizes(*), color:colors(*))`,
    )
    .eq('slug', slug)
    .eq('status', 'active')
    .lte('published_at', new Date().toISOString())
    .order('sort_order', { referencedTable: 'product_images' })
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const product = data as unknown as ProductDetail
  product.product_variants = product.product_variants
    .filter((v) => v.is_active)
    .sort((a, b) => a.size.sort_order - b.size.sort_order || a.color.sort_order - b.color.sort_order)
  return product
}

export async function fetchRelated(product: Pick<ProductDetail, 'id' | 'category_id'>, limit = 4) {
  let query = publicCatalog().neq('id', product.id).gt('total_stock', 0)
  if (product.category_id) query = query.eq('category_id', product.category_id)
  const { data, error } = await query.order('sales_count', { ascending: false }).limit(limit)
  if (error) throw error
  let items = (data ?? []) as unknown as CatalogProduct[]
  if (items.length < limit) {
    const { data: more } = await publicCatalog()
      .neq('id', product.id)
      .gt('total_stock', 0)
      .order('published_at', { ascending: false })
      .limit(limit * 2)
    const seen = new Set(items.map((i) => i.id))
    for (const p of (more ?? []) as unknown as CatalogProduct[]) {
      if (items.length >= limit) break
      if (!seen.has(p.id)) items = [...items, p]
    }
  }
  return items
}

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await getSupabase()
    .from('categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order')
    .order('name')
  if (error) throw error
  return data ?? []
}

export async function fetchSizes(): Promise<Size[]> {
  const { data, error } = await getSupabase().from('sizes').select('*').order('sort_order').order('name')
  if (error) throw error
  return data ?? []
}

export async function fetchColors(): Promise<Color[]> {
  const { data, error } = await getSupabase().from('colors').select('*').order('sort_order').order('name')
  if (error) throw error
  return data ?? []
}

/** Estado real de las variantes del carrito (stock, precio, disponibilidad). */
export async function fetchVariantSnapshots(variantIds: string[]): Promise<VariantSnapshot[]> {
  if (!variantIds.length) return []
  const { data, error } = await getSupabase()
    .from('product_variants')
    .select('id, stock, is_active, product:products!inner(id, name, price, status, published_at)')
    .in('id', variantIds)
  if (error) throw error
  const now = Date.now()
  return (data ?? []).map((v) => {
    const p = v.product as unknown as { name: string; price: number; status: string; published_at: string | null }
    const visible = p.status === 'active' && p.published_at != null && new Date(p.published_at).getTime() <= now
    return {
      variantId: v.id,
      available: v.is_active && visible,
      stock: v.stock,
      unitPrice: p.price,
      name: p.name,
    }
  })
}

/** Lista para el sitemap y enlaces internos. */
export async function fetchAllPublicSlugs() {
  const { data, error } = await getSupabase()
    .from('products')
    .select('slug, updated_at')
    .eq('status', 'active')
    .lte('published_at', new Date().toISOString())
  if (error) throw error
  return data ?? []
}
