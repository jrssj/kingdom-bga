import { describe, expect, it } from 'vitest'
import { cartReducer, cartTotals, loadCart, reconcileCart, saveCart, CART_STORAGE_KEY, type CartItem } from './cartLogic'

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const base = (variant: number, overrides: Partial<CartItem> = {}): Omit<CartItem, 'quantity' | 'issue'> => ({
  variantId: uuid(variant),
  productId: uuid(100),
  slug: 'camiseta',
  name: 'Camiseta',
  sizeId: uuid(200 + variant),
  sizeName: 'M',
  colorId: uuid(300),
  colorName: 'Negro',
  colorHex: '#000000',
  unitPrice: 50000,
  imageUrl: null,
  maxStock: 5,
  ...overrides,
})

describe('cartReducer', () => {
  it('agrega, suma cantidades de la misma variante y respeta el stock', () => {
    let s = cartReducer({ items: [] }, { type: 'add', item: base(1), quantity: 2 })
    s = cartReducer(s, { type: 'add', item: base(1), quantity: 10 })
    expect(s.items).toHaveLength(1)
    expect(s.items[0].quantity).toBe(5)
  })

  it('no agrega variantes agotadas', () => {
    const s = cartReducer({ items: [] }, { type: 'add', item: base(1, { maxStock: 0 }), quantity: 1 })
    expect(s.items).toHaveLength(0)
  })

  it('modifica cantidades, elimina en 0 y elimina por variante', () => {
    let s = cartReducer({ items: [] }, { type: 'add', item: base(1), quantity: 1 })
    s = cartReducer(s, { type: 'setQuantity', variantId: uuid(1), quantity: 3 })
    expect(s.items[0].quantity).toBe(3)
    s = cartReducer(s, { type: 'setQuantity', variantId: uuid(1), quantity: 99 })
    expect(s.items[0].quantity).toBe(5)
    s = cartReducer(s, { type: 'setQuantity', variantId: uuid(1), quantity: 0 })
    expect(s.items).toHaveLength(0)
  })

  it('cambia talla/color y fusiona si la nueva variante ya estaba', () => {
    let s = cartReducer({ items: [] }, { type: 'add', item: base(1), quantity: 2 })
    s = cartReducer(s, { type: 'add', item: base(2), quantity: 1 })
    s = cartReducer(s, { type: 'changeVariant', fromVariantId: uuid(1), item: base(2, { maxStock: 10 }) })
    expect(s.items).toHaveLength(1)
    expect(s.items[0]).toMatchObject({ variantId: uuid(2), quantity: 3 })
  })

  it('no cambia a una variante sin stock', () => {
    const s0 = cartReducer({ items: [] }, { type: 'add', item: base(1), quantity: 1 })
    const s1 = cartReducer(s0, { type: 'changeVariant', fromVariantId: uuid(1), item: base(3, { maxStock: 0 }) })
    expect(s1).toBe(s0)
  })

  it('calcula subtotal y cantidad de artículos', () => {
    let s = cartReducer({ items: [] }, { type: 'add', item: base(1), quantity: 2 })
    s = cartReducer(s, { type: 'add', item: base(2, { unitPrice: 30000 }), quantity: 1 })
    expect(cartTotals(s.items)).toEqual({ count: 3, subtotal: 130000 })
  })
})

describe('persistencia', () => {
  it('guarda y recupera el carrito', () => {
    const mem = new Map<string, string>()
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) }
    const s = cartReducer({ items: [] }, { type: 'add', item: base(1), quantity: 2 })
    saveCart(storage, s)
    expect(loadCart(storage).items).toEqual(s.items)
  })

  it('descarta datos corruptos o manipulados', () => {
    const bad = (raw: string) => loadCart({ getItem: (k) => (k === CART_STORAGE_KEY ? raw : null) })
    expect(bad('no-json').items).toEqual([])
    expect(bad(JSON.stringify([{ variantId: 'x', quantity: -5 }])).items).toEqual([])
    expect(bad(JSON.stringify([{ ...base(1), quantity: 500 }])).items).toEqual([])
  })
})

describe('reconcileCart (validación de inventario)', () => {
  const item = (q: number): CartItem => ({ ...base(1), quantity: q, issue: null })

  it('reduce la cantidad al stock disponible y actualiza el precio', () => {
    const r = reconcileCart([item(4)], [{ variantId: uuid(1), available: true, stock: 2, unitPrice: 55000, name: 'Camiseta' }])
    expect(r.changed).toBe(true)
    expect(r.blocking).toBe(false)
    expect(r.items[0]).toMatchObject({ quantity: 2, unitPrice: 55000, maxStock: 2 })
    expect(r.items[0].issue).toMatch(/Solo quedan 2/)
  })

  it('bloquea el pedido si una variante se agotó o ya no existe', () => {
    expect(reconcileCart([item(1)], [{ variantId: uuid(1), available: true, stock: 0, unitPrice: 50000, name: 'Camiseta' }]).blocking).toBe(true)
    expect(reconcileCart([item(1)], []).blocking).toBe(true)
  })

  it('no marca cambios si todo coincide', () => {
    const r = reconcileCart([item(2)], [{ variantId: uuid(1), available: true, stock: 5, unitPrice: 50000, name: 'Camiseta' }])
    expect(r.changed).toBe(false)
  })
})
