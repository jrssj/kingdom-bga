import type { Database } from './supabase'

type PublicSchema = Database['public']
export type Row<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type Insert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
export type Update<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
export type Enum<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T]

export type OrderStatus = Enum<'order_status'>
export type ProductStatus = Enum<'product_status'>
export type InventoryPolicy = Enum<'inventory_policy'>
export type MovementType = Enum<'inventory_movement_type'>
export type UserRole = Enum<'user_role'>

export interface DeliveryMethod {
  id: string
  label: string
  description?: string
}

export type StoreSettings = Omit<Row<'store_settings'>, 'delivery_methods'> & {
  delivery_methods: DeliveryMethod[]
}

export interface ImageRef {
  url: string
  alt: string
}
export interface ColorRef {
  id: string
  name: string
  hex: string
}

export type CatalogProduct = Omit<PublicSchema['Views']['catalog_products']['Row'], 'images' | 'colors'> & {
  images: ImageRef[] | null
  colors: ColorRef[] | null
}

export type Category = Row<'categories'>
export type Size = Row<'sizes'>
export type Color = Row<'colors'>
export type ProductImage = Row<'product_images'>

export type VariantWithAttrs = Row<'product_variants'> & { size: Size; color: Color }

export type ProductDetail = Row<'products'> & {
  category: Pick<Category, 'id' | 'name' | 'slug'> | null
  subcategory: Pick<Category, 'id' | 'name' | 'slug'> | null
  product_images: ProductImage[]
  product_variants: VariantWithAttrs[]
}

export interface CreatedOrderItem {
  variant_id: string
  product_id: string
  product_name: string
  size_name: string
  color_name: string
  image_url: string | null
  unit_price: number
  quantity: number
  line_total: number
}

export interface CreatedOrder {
  id: string
  order_number: string
  created_at: string
  customer_name: string
  customer_phone: string
  city: string
  address: string
  neighborhood: string | null
  notes: string | null
  delivery_label: string | null
  items: CreatedOrderItem[]
  subtotal: number
  total: number
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  contacted: 'Contactado por WhatsApp',
  confirmed: 'Confirmado',
  preparing: 'En preparación',
  shipped: 'Enviado',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
}

export const ORDER_STATUS_FLOW: OrderStatus[] = ['pending', 'contacted', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled']

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  draft: 'Borrador',
  active: 'Publicado',
  disabled: 'Deshabilitado',
}

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  initial: 'Inventario inicial',
  adjustment: 'Ajuste manual',
  restock: 'Entrada de mercancía',
  correction: 'Corrección',
  order_reserve: 'Reserva por pedido',
  order_deduct: 'Descuento por pedido confirmado',
  order_release: 'Devolución por pedido cancelado',
}

/** Estado comercial visible de un producto. */
export function availabilityOf(p: { status: ProductStatus; total_stock: number | null }): 'available' | 'sold_out' | 'disabled' {
  if (p.status !== 'active') return 'disabled'
  return (p.total_stock ?? 0) > 0 ? 'available' : 'sold_out'
}
