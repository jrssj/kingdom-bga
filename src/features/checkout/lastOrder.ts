import type { CreatedOrder } from '../../types/domain'

/**
 * El pedido recién creado se guarda en sessionStorage (solo esta pestaña, se borra
 * al cerrarla) para mostrar la confirmación y reabrir WhatsApp si hace falta.
 */
const KEY = 'kb_last_order'

export interface LastOrder {
  order: CreatedOrder
  whatsappUrl: string
  autoOpened: boolean
}

export function saveLastOrder(value: LastOrder) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // sin almacenamiento disponible: la página de confirmación mostrará un aviso genérico
  }
}

export function readLastOrder(orderNumber: string): LastOrder | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as LastOrder
    return parsed?.order?.order_number === orderNumber && typeof parsed.whatsappUrl === 'string' && parsed.whatsappUrl.startsWith('https://wa.me/')
      ? parsed
      : null
  } catch {
    return null
  }
}

export function markAutoOpened(value: LastOrder) {
  saveLastOrder({ ...value, autoOpened: true })
}
