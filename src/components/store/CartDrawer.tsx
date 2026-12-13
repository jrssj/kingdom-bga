import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { formatCOP } from '../../lib/format'
import { Button } from '../ui/Button'
import { Drawer } from '../ui/Modal'
import { Icon } from '../ui/Icon'
import { CartLine } from './CartLine'

export function CartDrawer() {
  const cart = useCart()
  const navigate = useNavigate()

  const goTo = (path: string) => {
    cart.close()
    navigate(path)
  }

  return (
    <Drawer
      open={cart.isOpen}
      onClose={cart.close}
      title={`Tu carrito${cart.count ? ` (${cart.count})` : ''}`}
      footer={
        cart.items.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-graphite">Subtotal</span>
              <span className="text-lg font-bold tabular-nums">{formatCOP(cart.subtotal)}</span>
            </div>
            <p className="text-xs text-graphite">El costo de envío se confirma por WhatsApp.</p>
            <Button variant="primary" size="lg" className="w-full" onClick={() => goTo('/checkout')}>
              Continuar con el pedido
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => goTo('/carrito')}>
              Ver carrito completo
            </Button>
          </div>
        )
      }
    >
      {cart.items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-4 px-8 py-16 text-center">
          <Icon name="bag" size={40} className="text-ink/25" />
          <p className="font-semibold">Tu carrito está vacío</p>
          <p className="text-sm text-graphite">Agrega prendas desde la tienda para armar tu pedido.</p>
          <Link to="/tienda" onClick={cart.close} className="text-sm font-semibold text-royal underline underline-offset-4">
            Ir a la tienda
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-line px-5">
          {cart.items.map((item) => (
            <li key={item.variantId} className="py-4">
              <CartLine item={item} compact onNavigate={cart.close} />
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  )
}
