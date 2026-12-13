import { z } from 'zod'

/**
 * Lógica pura del carrito (sin React), para poder probarla de forma aislada.
 * Los precios del carrito solo sirven para mostrar: el servidor recalcula todo
 * con los precios reales de la base de datos al crear el pedido.
 */

export const MAX_QTY_PER_LINE = 20
export const CART_STORAGE_KEY = 'kb_cart_v1'

export const cartItemSchema = z.object({
  variantId: z.string().uuid(),
  productId: z.string().uuid(),
  slug: z.string().max(140),
  name: z.string().max(120),
  sizeId: z.string().uuid(),
  sizeName: z.string().max(20),
  colorId: z.string().uuid(),
  colorName: z.string().max(40),
  colorHex: z.string().max(7),
  unitPrice: z.number().int().nonnegative(),
  imageUrl: z.string().max(1000).nullable(),
  quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
  /** Stock conocido en el último chequeo. */
  maxStock: z.number().int().nonnegative(),
  /** Mensaje si la última verificación detectó un problema. */
  issue: z.string().max(200).nullable().optional(),
})
export type CartItem = z.infer<typeof cartItemSchema>

export type CartState = { items: CartItem[] }

export type CartAction =
  | { type: 'add'; item: Omit<CartItem, 'quantity' | 'issue'>; quantity: number }
  | { type: 'remove'; variantId: string }
  | { type: 'setQuantity'; variantId: string; quantity: number }
  | { type: 'changeVariant'; fromVariantId: string; item: Omit<CartItem, 'quantity' | 'issue'> }
  | { type: 'replace'; items: CartItem[] }
  | { type: 'clear' }

const clampQty = (qty: number, max: number) =>
  Math.max(1, Math.min(Math.floor(qty), MAX_QTY_PER_LINE, Math.max(max, 1)))

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      if (action.item.maxStock <= 0 || action.quantity <= 0) return state
      const existing = state.items.find((i) => i.variantId === action.item.variantId)
      if (existing) {
        const quantity = clampQty(existing.quantity + action.quantity, action.item.maxStock)
        return {
          items: state.items.map((i) =>
            i.variantId === action.item.variantId ? { ...i, ...action.item, quantity, issue: null } : i,
          ),
        }
      }
      return {
        items: [...state.items, { ...action.item, quantity: clampQty(action.quantity, action.item.maxStock), issue: null }],
      }
    }
    case 'remove':
      return { items: state.items.filter((i) => i.variantId !== action.variantId) }
    case 'setQuantity': {
      if (action.quantity <= 0) return { items: state.items.filter((i) => i.variantId !== action.variantId) }
      return {
        items: state.items.map((i) =>
          i.variantId === action.variantId ? { ...i, quantity: clampQty(action.quantity, i.maxStock), issue: null } : i,
        ),
      }
    }
    case 'changeVariant': {
      const from = state.items.find((i) => i.variantId === action.fromVariantId)
      if (!from || action.item.maxStock <= 0) return state
      if (action.item.variantId === action.fromVariantId) return state
      const others = state.items.filter((i) => i.variantId !== action.fromVariantId)
      const target = others.find((i) => i.variantId === action.item.variantId)
      if (target) {
        // Si la nueva talla/color ya estaba en el carrito, se suman las cantidades.
        const quantity = clampQty(target.quantity + from.quantity, action.item.maxStock)
        return { items: others.map((i) => (i.variantId === target.variantId ? { ...i, quantity, issue: null } : i)) }
      }
      const index = state.items.findIndex((i) => i.variantId === action.fromVariantId)
      const next = [...state.items]
      next[index] = { ...action.item, quantity: clampQty(from.quantity, action.item.maxStock), issue: null }
      return { items: next }
    }
    case 'replace':
      return { items: action.items }
    case 'clear':
      return { items: [] }
    default:
      return state
  }
}

export function cartTotals(items: CartItem[]) {
  const count = items.reduce((sum, i) => sum + i.quantity, 0)
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  return { count, subtotal }
}

/** Carga el carrito desde localStorage descartando datos corruptos o manipulados. */
export function loadCart(storage: Pick<Storage, 'getItem'> | undefined): CartState {
  try {
    const raw = storage?.getItem(CART_STORAGE_KEY)
    if (!raw) return { items: [] }
    const parsed = z.array(cartItemSchema).max(50).safeParse(JSON.parse(raw))
    return parsed.success ? { items: parsed.data } : { items: [] }
  } catch {
    return { items: [] }
  }
}

export function saveCart(storage: Pick<Storage, 'setItem'> | undefined, state: CartState) {
  try {
    storage?.setItem(CART_STORAGE_KEY, JSON.stringify(state.items))
  } catch {
    // Almacenamiento lleno o bloqueado: el carrito sigue funcionando en memoria.
  }
}

/** Información fresca de una variante obtenida del servidor. */
export interface VariantSnapshot {
  variantId: string
  available: boolean
  stock: number
  unitPrice: number
  name: string
}

/**
 * Reconciliación del carrito con el inventario real.
 * Ajusta precios, reduce cantidades al stock disponible y marca líneas agotadas.
 */
export function reconcileCart(items: CartItem[], snapshots: VariantSnapshot[]) {
  const byId = new Map(snapshots.map((s) => [s.variantId, s]))
  let changed = false
  let blocking = false

  const next = items.map((item): CartItem => {
    const snap = byId.get(item.variantId)
    if (!snap || !snap.available) {
      changed = changed || item.issue !== 'Este producto ya no está disponible.'
      blocking = true
      return { ...item, maxStock: 0, issue: 'Este producto ya no está disponible.' }
    }
    if (snap.stock <= 0) {
      changed = changed || item.issue !== 'Agotado en esta talla y color.'
      blocking = true
      return { ...item, maxStock: 0, issue: 'Agotado en esta talla y color.' }
    }
    let issue: string | null = null
    let quantity = item.quantity
    if (item.quantity > snap.stock) {
      quantity = snap.stock
      issue = `Solo quedan ${snap.stock} ${snap.stock === 1 ? 'unidad' : 'unidades'}. Ajustamos la cantidad.`
    }
    if (snap.unitPrice !== item.unitPrice) {
      issue = issue ?? 'El precio de este producto cambió.'
    }
    if (quantity !== item.quantity || snap.unitPrice !== item.unitPrice || snap.stock !== item.maxStock || issue !== (item.issue ?? null)) {
      changed = true
    }
    return { ...item, quantity, unitPrice: snap.unitPrice, maxStock: snap.stock, name: snap.name, issue }
  })

  return { items: next, changed, blocking }
}
