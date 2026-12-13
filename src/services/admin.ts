import { getSupabase, PRODUCT_IMAGES_BUCKET, STORE_ASSETS_BUCKET } from '../lib/supabase'
import { MAX_UPLOAD_BYTES, optimizeImage, validateImage } from '../lib/images'
import { safeSearchTerm } from '../lib/text'
import type { Insert, MovementType, OrderStatus, Row, Update } from '../types/domain'

/**
 * Operaciones del panel administrativo. Todas pasan por RLS o por funciones RPC
 * que verifican el rol en el servidor: ocultar la interfaz no es la protección.
 */
const db = () => getSupabase()

function must<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error
  return res.data
}

// ---------------------------------------------------------------- Dashboard
export interface DashboardStats {
  products_total: number
  products_active: number
  products_out_of_stock: number
  products_draft: number
  orders_total: number
  orders_pending: number
  orders_confirmed: number
  orders_cancelled: number
  sales_total: number
  sales_month: number
  low_stock_threshold: number
  low_stock_count: number
  orders_by_status: Partial<Record<OrderStatus, number>>
  sales_by_day: { day: string; total: number; orders: number }[]
  low_stock: { variant_id: string; product_id: string; product_name: string; size_name: string; color_name: string; stock: number; threshold: number }[]
  top_products: { id: string; name: string; sales_count: number }[]
  recent_activity: { kind: 'order_created' | 'order_status' | 'inventory'; at: string; ref: string; label: string; detail: string }[]
}

export async function fetchDashboard(): Promise<DashboardStats> {
  return must(await db().rpc('admin_dashboard_stats')) as unknown as DashboardStats
}

// ---------------------------------------------------------------- Productos
export type AdminProductRow = Row<'products'> & {
  category: { name: string } | null
  product_images: { url: string; sort_order: number }[]
  product_variants: { stock: number; is_active: boolean }[]
}

export async function listProducts(opts: { q?: string; status?: string; categoryId?: string }) {
  let query = db()
    .from('products')
    .select('*, category:categories!products_category_id_fkey(name), product_images(url, sort_order), product_variants(stock, is_active)')
    .order('created_at', { ascending: false })
    .limit(500)
  if (opts.status) query = query.eq('status', opts.status as Row<'products'>['status'])
  if (opts.categoryId) query = query.eq('category_id', opts.categoryId)
  const term = safeSearchTerm(opts.q ?? '')
  if (term) query = query.ilike('name', `%${term}%`)
  return must(await query) as unknown as AdminProductRow[]
}

export type AdminProductDetail = Row<'products'> & {
  product_images: Row<'product_images'>[]
  product_variants: Row<'product_variants'>[]
}

export async function getProduct(id: string): Promise<AdminProductDetail> {
  return must(
    await db().from('products').select('*, product_images(*), product_variants(*)').eq('id', id).order('sort_order', { referencedTable: 'product_images' }).single(),
  ) as unknown as AdminProductDetail
}

export async function createProduct(values: Insert<'products'>) {
  const { data: auth } = await db().auth.getUser()
  return must(await db().from('products').insert({ ...values, created_by: auth.user?.id ?? null }).select().single())
}

export async function updateProduct(id: string, values: Update<'products'>) {
  return must(await db().from('products').update(values).eq('id', id).select().single())
}

export async function deleteProduct(id: string) {
  const images = must(await db().from('product_images').select('storage_path').eq('product_id', id))
  must(await db().from('products').delete().eq('id', id).select('id').single())
  const paths = (images ?? []).map((i) => i.storage_path).filter((p): p is string => Boolean(p))
  if (paths.length) await db().storage.from(PRODUCT_IMAGES_BUCKET).remove(paths)
}

export async function setProductStatus(id: string, status: Row<'products'>['status']) {
  return updateProduct(id, { status })
}

// ---------------------------------------------------------------- Imágenes
async function uploadTo(bucket: string, folder: string, file: File) {
  const problem = await validateImage(file)
  if (problem) throw Object.assign(new Error(problem), { code: 'P0001' })
  const blob = await optimizeImage(file)
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw Object.assign(new Error(`«${file.name}» sigue pesando más de 5 MB después de optimizarla. Usa una foto más liviana.`), { code: 'P0001' })
  }
  const ext = blob.type === 'image/webp' ? 'webp' : (file.type.split('/')[1] ?? 'jpg').replace('jpeg', 'jpg')
  const path = `${folder}/${crypto.randomUUID()}.${ext}`
  must(await db().storage.from(bucket).upload(path, blob, { contentType: blob.type || file.type, cacheControl: '31536000', upsert: false }))
  const { data } = db().storage.from(bucket).getPublicUrl(path)
  return { path, url: data.publicUrl }
}

export async function uploadProductImage(productId: string, file: File, sortOrder: number, alt: string, colorId: string | null) {
  const { path, url } = await uploadTo(PRODUCT_IMAGES_BUCKET, `products/${productId}`, file)
  try {
    return must(
      await db().from('product_images').insert({ product_id: productId, storage_path: path, url, alt: alt.slice(0, 200), sort_order: sortOrder, color_id: colorId }).select().single(),
    )
  } catch (e) {
    await db().storage.from(PRODUCT_IMAGES_BUCKET).remove([path])
    throw e
  }
}

export async function updateProductImage(id: string, values: Update<'product_images'>) {
  return must(await db().from('product_images').update(values).eq('id', id))
}

export async function deleteProductImage(image: Pick<Row<'product_images'>, 'id' | 'storage_path'>) {
  must(await db().from('product_images').delete().eq('id', image.id))
  if (image.storage_path) await db().storage.from(PRODUCT_IMAGES_BUCKET).remove([image.storage_path])
}

/** Imágenes de categorías: bucket de productos (el personal puede gestionarlas). */
export async function uploadCategoryImage(file: File) {
  return uploadTo(PRODUCT_IMAGES_BUCKET, 'categories', file)
}

export async function uploadStoreAsset(file: File, kind: string) {
  return uploadTo(STORE_ASSETS_BUCKET, kind, file)
}

// ---------------------------------------------------------------- Variantes e inventario
export async function createVariant(values: Insert<'product_variants'>) {
  return must(await db().from('product_variants').insert(values).select().single())
}

export async function updateVariant(id: string, values: Omit<Update<'product_variants'>, 'stock'>) {
  return must(await db().from('product_variants').update(values).eq('id', id))
}

export async function adjustStock(variantId: string, mode: 'set' | 'delta', value: number, type: MovementType, reason: string) {
  return must(await db().rpc('admin_adjust_stock', { p_variant_id: variantId, p_mode: mode, p_value: value, p_type: type, p_reason: reason }))
}

export type InventoryRow = Row<'product_variants'> & {
  product: { id: string; name: string; status: Row<'products'>['status'] }
  size: { name: string; sort_order: number }
  color: { name: string; hex: string }
}

export async function listInventory() {
  return must(
    await db()
      .from('product_variants')
      .select('*, product:products!inner(id, name, status), size:sizes(name, sort_order), color:colors(name, hex)')
      .order('product_id')
      .limit(5000),
  ) as unknown as InventoryRow[]
}

export type MovementRow = Row<'inventory_movements'> & {
  product: { name: string } | null
  variant: { size: { name: string } | null; color: { name: string } | null } | null
  order: { order_number: string } | null
}

export async function listMovements(opts: { variantId?: string; limit?: number } = {}) {
  let q = db()
    .from('inventory_movements')
    .select('*, product:products(name), variant:product_variants(size:sizes(name), color:colors(name)), order:orders(order_number)')
    .order('created_at', { ascending: false })
    .limit(opts.limit ?? 100)
  if (opts.variantId) q = q.eq('variant_id', opts.variantId)
  return must(await q) as unknown as MovementRow[]
}

// ---------------------------------------------------------------- Categorías y atributos
export async function listAllCategories() {
  return must(await db().from('categories').select('*').order('sort_order').order('name'))
}
export async function saveCategory(values: Insert<'categories'>, id?: string) {
  return id
    ? must(await db().from('categories').update(values).eq('id', id).select().single())
    : must(await db().from('categories').insert(values).select().single())
}
export async function deleteCategory(id: string) {
  must(await db().from('categories').delete().eq('id', id).select('id').single())
}

export async function listSizes() {
  return must(await db().from('sizes').select('*').order('sort_order').order('name'))
}
export async function saveSize(values: Insert<'sizes'>, id?: string) {
  return id ? must(await db().from('sizes').update(values).eq('id', id)) : must(await db().from('sizes').insert(values))
}
export async function deleteSize(id: string) {
  must(await db().from('sizes').delete().eq('id', id))
}
export async function listColors() {
  return must(await db().from('colors').select('*').order('sort_order').order('name'))
}
export async function saveColor(values: Insert<'colors'>, id?: string) {
  return id ? must(await db().from('colors').update(values).eq('id', id)) : must(await db().from('colors').insert(values))
}
export async function deleteColor(id: string) {
  must(await db().from('colors').delete().eq('id', id))
}

// ---------------------------------------------------------------- Pedidos
export interface OrderFilters {
  status?: OrderStatus | ''
  from?: string
  to?: string
  customer?: string
  page?: number
}
export const ORDERS_PAGE_SIZE = 25

export async function listOrders(f: OrderFilters) {
  const page = Math.max(1, f.page ?? 1)
  let q = db().from('orders').select('*, order_items(quantity)', { count: 'exact' }).order('created_at', { ascending: false })
  if (f.status) q = q.eq('status', f.status)
  if (f.from) q = q.gte('created_at', new Date(`${f.from}T00:00:00-05:00`).toISOString())
  if (f.to) q = q.lte('created_at', new Date(`${f.to}T23:59:59.999-05:00`).toISOString())
  const term = safeSearchTerm(f.customer ?? '')
  if (term) {
    const digits = term.replace(/\D/g, '')
    q = digits.length >= 4 ? q.or(`customer_phone.ilike.%${digits}%,order_number.ilike.%${digits}%`) : q.or(`customer_name.ilike.%${term}%,order_number.ilike.%${term}%`)
  }
  const { data, error, count } = await q.range((page - 1) * ORDERS_PAGE_SIZE, page * ORDERS_PAGE_SIZE - 1)
  if (error) throw error
  return { orders: (data ?? []) as (Row<'orders'> & { order_items: { quantity: number }[] })[], total: count ?? 0 }
}

export type OrderDetail = Row<'orders'> & {
  order_items: Row<'order_items'>[]
  order_status_history: Row<'order_status_history'>[]
}

export async function getOrder(id: string): Promise<OrderDetail> {
  return must(
    await db()
      .from('orders')
      .select('*, order_items(*), order_status_history(*)')
      .eq('id', id)
      .order('created_at', { referencedTable: 'order_status_history' })
      .single(),
  ) as unknown as OrderDetail
}

export async function updateOrderStatus(id: string, status: OrderStatus, note: string) {
  return must(await db().rpc('admin_update_order_status', { p_order_id: id, p_status: status, p_note: note }))
}

export async function updateOrderDetails(id: string, adminNotes: string, shippingCost: number | null) {
  return must(
    await db().rpc('admin_update_order_details', { p_order_id: id, p_admin_notes: adminNotes, p_shipping_cost: shippingCost as number }),
  )
}

// ---------------------------------------------------------------- Configuración
export async function updateSettings(values: Update<'store_settings'>) {
  const { data: auth } = await db().auth.getUser()
  return must(await db().from('store_settings').update({ ...values, updated_by: auth.user?.id ?? null }).eq('id', 1).select().single())
}

// ---------------------------------------------------------------- Habeas data, equipo y auditoría
export async function listDataRequests() {
  return must(await db().from('data_requests').select('*').order('created_at', { ascending: false }).limit(200))
}
export async function updateDataRequest(id: string, values: Update<'data_requests'>) {
  return must(await db().from('data_requests').update(values).eq('id', id))
}

export async function listTeam() {
  return must(await db().from('profiles').select('*').order('role').order('email'))
}
export async function setRole(id: string, role: Row<'profiles'>['role']) {
  return must(await db().from('profiles').update({ role }).eq('id', id).select().single())
}

export async function listAudit(limit = 50) {
  return must(await db().from('audit_log').select('*').order('created_at', { ascending: false }).limit(limit))
}
