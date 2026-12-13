import { formatCOP, formatDateTime } from './format'

export interface WhatsAppOrderItem {
  product_name: string
  size_name: string
  color_name: string
  quantity: number
  unit_price: number
  line_total: number
}

export interface WhatsAppOrder {
  order_number: string
  created_at: string
  customer_name: string
  customer_phone: string
  city: string
  address: string
  neighborhood?: string | null
  notes?: string | null
  delivery_label?: string | null
  items: WhatsAppOrderItem[]
  subtotal: number
  total: number
}

/** Quita el formato de negrita de WhatsApp (*) de textos escritos por el cliente. */
const plain = (value: string) => value.replace(/[*_~`]/g, '').trim()

/** Construye el mensaje del pedido, organizado y legible en WhatsApp. */
export function buildOrderMessage(order: WhatsAppOrder, storeName: string): string {
  const lines: string[] = []
  lines.push(`👑 *Nuevo pedido — ${plain(storeName)}*`)
  lines.push(`Pedido: *${order.order_number}*`)
  lines.push(`Fecha: ${formatDateTime(order.created_at)}`)
  lines.push('')
  lines.push('*Datos de entrega*')
  lines.push(`Nombre: ${plain(order.customer_name)}`)
  lines.push(`Celular: ${plain(order.customer_phone)}`)
  lines.push(`Ciudad: ${plain(order.city)}`)
  lines.push(`Dirección: ${plain(order.address)}`)
  if (order.neighborhood) lines.push(`Barrio: ${plain(order.neighborhood)}`)
  if (order.delivery_label) lines.push(`Entrega: ${plain(order.delivery_label)}`)
  if (order.notes) lines.push(`Notas: ${plain(order.notes)}`)
  lines.push('')
  lines.push('*Productos*')
  order.items.forEach((item, index) => {
    lines.push(`${index + 1}. ${plain(item.product_name)}`)
    lines.push(`   Talla: ${plain(item.size_name)} | Color: ${plain(item.color_name)}`)
    lines.push(`   Cantidad: ${item.quantity} x ${formatCOP(item.unit_price)}`)
    lines.push(`   Subtotal: ${formatCOP(item.line_total)}`)
  })
  lines.push('')
  lines.push(`Subtotal: ${formatCOP(order.subtotal)}`)
  lines.push('Envío: por confirmar')
  lines.push(`*Total productos: ${formatCOP(order.total)}*`)
  lines.push('')
  lines.push('Hola, quiero confirmar este pedido. Quedo atento(a) a la disponibilidad, el costo del envío y la forma de pago.')
  return lines.join('\n')
}

/** Valida un número de WhatsApp en formato internacional sin "+" (ej. 573001234567). */
export function isValidWhatsAppNumber(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^\d{10,15}$/.test(value)
}

/** URL de WhatsApp (funciona en móvil y escritorio). */
export function buildWhatsAppUrl(number: string, message?: string): string {
  const base = `https://wa.me/${number.replace(/\D/g, '')}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}
