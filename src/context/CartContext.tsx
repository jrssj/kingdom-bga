import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import {
  CART_STORAGE_KEY,
  cartReducer,
  cartTotals,
  loadCart,
  reconcileCart,
  saveCart,
  type CartItem,
} from '../features/cart/cartLogic'
import { fetchVariantSnapshots } from '../services/catalog'

type NewItem = Omit<CartItem, 'quantity' | 'issue'>

interface CartValue {
  items: CartItem[]
  count: number
  subtotal: number
  isOpen: boolean
  open: () => void
  close: () => void
  add: (item: NewItem, quantity: number) => void
  remove: (variantId: string) => void
  setQuantity: (variantId: string, quantity: number) => void
  changeVariant: (fromVariantId: string, item: NewItem) => void
  clear: () => void
  /** Revisa stock y precios reales. Devuelve true si el carrito puede pedirse sin bloqueos. */
  revalidate: () => Promise<{ ok: boolean; changed: boolean }>
}

const CartContext = createContext<CartValue | null>(null)

const storage = () => (typeof window !== 'undefined' ? window.localStorage : undefined)

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, undefined, () => loadCart(storage()))
  const [isOpen, setOpen] = useState(false)

  // Persistencia: el carrito se mantiene al recargar la página.
  useEffect(() => saveCart(storage(), state), [state])

  // Sincroniza entre pestañas abiertas.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) dispatch({ type: 'replace', items: loadCart(storage()).items })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const revalidate = useCallback(async () => {
    const current = loadCart(storage()).items
    if (!current.length) return { ok: true, changed: false }
    const snapshots = await fetchVariantSnapshots(current.map((i) => i.variantId))
    const result = reconcileCart(current, snapshots)
    if (result.changed) dispatch({ type: 'replace', items: result.items })
    return { ok: !result.blocking, changed: result.changed }
  }, [])

  const value = useMemo<CartValue>(() => {
    const { count, subtotal } = cartTotals(state.items)
    return {
      items: state.items,
      count,
      subtotal,
      isOpen,
      open: () => setOpen(true),
      close: () => setOpen(false),
      add: (item, quantity) => dispatch({ type: 'add', item, quantity }),
      remove: (variantId) => dispatch({ type: 'remove', variantId }),
      setQuantity: (variantId, quantity) => dispatch({ type: 'setQuantity', variantId, quantity }),
      changeVariant: (fromVariantId, item) => dispatch({ type: 'changeVariant', fromVariantId, item }),
      clear: () => dispatch({ type: 'clear' }),
      revalidate,
    }
  }, [state.items, isOpen, revalidate])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart debe usarse dentro de CartProvider')
  return ctx
}
