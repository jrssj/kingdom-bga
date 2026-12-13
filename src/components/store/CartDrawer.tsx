import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { formatCOP } from '../../lib/format'
import { Button, ButtonLink } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { CartItems } from './CartLine'
import { StorePanel } from './StorePanel'
import { useCartValueMotion } from './useCartValueMotion'

export function CartDrawer() {
  const cart = useCart()
  const navigate = useNavigate()
  const { key: routeKey } = useLocation()
  const previousRoute = useRef(routeKey)
  const closeButton = useRef<HTMLButtonElement>(null)
  const total = useCartValueMotion<HTMLSpanElement>(cart.subtotal)
  const blocked = cart.items.some((item) => item.maxStock <= 0)

  useEffect(() => {
    if (previousRoute.current === routeKey) return
    previousRoute.current = routeKey
    if (cart.isOpen) cart.close()
  }, [routeKey, cart.isOpen, cart.close])

  return (
    <StorePanel
      id="store-cart"
      variant="cart"
      open={cart.isOpen}
      onClose={cart.close}
      closeButtonRef={closeButton}
      title={'Tu carrito' + (cart.count ? ' (' + cart.count + ')' : '')}
      footer={cart.items.length > 0 && (
        <div className="space-y-2">
          <p className="flex items-baseline justify-between gap-2" aria-live="polite" aria-atomic="true">
            <span className="text-sm font-semibold">Subtotal</span>
            <span ref={total} className="store-cart-total text-xl font-bold">{formatCOP(cart.subtotal)}</span>
          </p>
          <p className="text-xs text-graphite">El costo de envío se confirma por WhatsApp.</p>
          {blocked && <p className="text-sm text-danger" role="status">Cambia o elimina las variantes agotadas para continuar.</p>}
          <Button
            variant="royal"
            size="lg"
            className="store-cart-checkout w-full"
            disabled={blocked}
            onClick={() => {
              cart.close()
              navigate('/checkout')
            }}
          >
            Continuar con el pedido <Icon name="chevronRight" />
          </Button>
          <Link to="/carrito" onClick={cart.close} className="store-text-link">Ver carrito completo</Link>
        </div>
      )}
    >
      <CartItems items={cart.items} compact onNavigate={cart.close} focusFallback={closeButton} />
      {!cart.items.length && (
        <div className="store-cart-empty">
          <Icon name="bag" size={33} />
          <strong>Tu carrito está vacío</strong>
          <p>Agrega prendas desde la tienda para armar tu pedido.</p>
          <ButtonLink to="/tienda" onClick={cart.close} className="store-cart-checkout">Ir a la tienda <Icon name="chevronRight" /></ButtonLink>
        </div>
      )}
    </StorePanel>
  )
}
