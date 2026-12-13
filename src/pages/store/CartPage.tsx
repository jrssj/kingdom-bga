import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CartItems } from '../../components/store/CartLine'
import { Container } from '../../components/store/Section'
import { useCartValueMotion } from '../../components/store/useCartValueMotion'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { formatCOP } from '../../lib/format'
import { useSeo } from '../../lib/seo'

export default function CartPage() {
  const cart = useCart()
  const navigate = useNavigate()
  const { storeName } = useSettings()
  const [checking, setChecking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const total = useCartValueMotion<HTMLElement>(cart.subtotal)
  const empty = cart.items.length === 0
  const blocked = cart.items.some((item) => item.maxStock <= 0)

  useSeo({ title: 'Carrito', noindex: true }, storeName)

  useEffect(() => {
    let active = true
    if (!cart.items.length) return
    setChecking(true)
    cart
      .revalidate()
      .then((result) => active && result.changed && setNotice('Actualizamos tu carrito con el inventario y los precios actuales.'))
      .catch(() => active && setNotice('No pudimos verificar el inventario. Lo haremos de nuevo antes de crear el pedido.'))
      .finally(() => active && setChecking(false))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Container className="store-cart-main">
      <h1 ref={heading} tabIndex={-1} className="display store-cart-page-heading">{empty ? 'Tu carrito está vacío' : 'Carrito'}</h1>
      {notice && !empty && (
        <p className="my-4 flex items-center gap-2 bg-warning-soft px-4 py-3 text-sm text-warning" role="status">
          <Icon name="info" size={18} /> {notice}
        </p>
      )}
      <div className="mt-4 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <CartItems items={cart.items} focusFallback={heading} />
          {empty && (
            <div className="store-cart-empty">
              <p>Explora la tienda y agrega tus prendas favoritas.</p>
              <ButtonLink to="/tienda" size="lg" className="store-cart-checkout">
                Ir a la tienda <Icon name="chevronRight" />
              </ButtonLink>
            </div>
          )}
        </div>
        {!empty && (
          <aside className="lg:col-span-4" aria-labelledby="store-cart-summary">
            <div className="store-cart-summary">
              <h2 id="store-cart-summary" className="display-tight">Resumen</h2>
              <dl className="space-y-2 text-sm">
                <div><dt>Artículos</dt><dd>{cart.count}</dd></div>
                <div><dt>Subtotal</dt><dd>{formatCOP(cart.subtotal)}</dd></div>
                <div><dt>Envío</dt><dd>Se confirma por WhatsApp</dd></div>
                <div aria-live="polite" aria-atomic="true">
                  <dt className="font-semibold">Total productos</dt>
                  <dd className="text-lg font-bold"><span ref={total} className="store-cart-total">{formatCOP(cart.subtotal)}</span></dd>
                </div>
              </dl>
              {blocked && (
                <p className="mt-4 text-sm font-medium text-danger" role="alert">
                  Cambia o elimina las variantes agotadas para continuar.
                </p>
              )}
              <Button
                variant="royal"
                size="lg"
                className="store-cart-checkout mt-6 w-full"
                disabled={blocked}
                loading={checking}
                onClick={() => navigate('/checkout')}
              >
                {checking ? 'Verificando inventario…' : 'Continuar con el pedido'}
                {!checking && <Icon name="chevronRight" />}
              </Button>
              <ButtonLink to="/tienda" variant="ghost" className="mt-2 w-full">Seguir comprando</ButtonLink>
            </div>
          </aside>
        )}
      </div>
    </Container>
  )
}
