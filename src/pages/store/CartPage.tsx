import { useEffect, useState } from 'react'
import { CartLine } from '../../components/store/CartLine'
import { Container } from '../../components/store/Section'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { formatCOP } from '../../lib/format'
import { useSeo } from '../../lib/seo'
import { useNavigate } from 'react-router-dom'

export default function CartPage() {
  const cart = useCart()
  const navigate = useNavigate()
  const { storeName } = useSettings()
  const [checking, setChecking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  useSeo({ title: 'Carrito', noindex: true }, storeName)

  // Al abrir el carrito se verifica stock y precios reales.
  useEffect(() => {
    let active = true
    if (!cart.items.length) return
    setChecking(true)
    cart
      .revalidate()
      .then((r) => active && r.changed && setNotice('Actualizamos tu carrito con el inventario y los precios actuales.'))
      .catch(() => active && setNotice('No pudimos verificar el inventario. Lo haremos de nuevo antes de crear el pedido.'))
      .finally(() => active && setChecking(false))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const blocked = cart.items.some((i) => i.maxStock <= 0)

  if (!cart.items.length) {
    return (
      <Container className="flex flex-col items-center py-24 text-center">
        <Icon name="bag" size={48} className="text-ink/20" />
        <h1 className="display-tight mt-6 text-5xl">Tu carrito está vacío</h1>
        <p className="mt-3 text-graphite">Explora la tienda y agrega tus prendas favoritas.</p>
        <ButtonLink to="/tienda" size="lg" className="mt-8">
          Ir a la tienda
        </ButtonLink>
      </Container>
    )
  }

  return (
    <Container className="pt-10">
      <h1 className="display-tight border-b border-ink pb-4 text-5xl sm:text-7xl">Carrito</h1>
      {notice && (
        <p className="mt-5 flex items-center gap-2 rounded-md bg-warning-soft px-4 py-3 text-sm text-warning" role="status">
          <Icon name="info" size={18} /> {notice}
        </p>
      )}
      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <ul className="divide-y divide-line lg:col-span-8">
          {cart.items.map((item) => (
            <li key={item.variantId} className="py-5">
              <CartLine item={item} />
            </li>
          ))}
        </ul>
        <aside className="lg:col-span-4" aria-label="Resumen">
          <div className="rounded-lg border border-line bg-surface p-6 lg:sticky lg:top-24">
            <h2 className="font-bold">Resumen</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-graphite">Artículos</dt>
                <dd className="tabular-nums">{cart.count}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-graphite">Subtotal</dt>
                <dd className="tabular-nums">{formatCOP(cart.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-graphite">Envío</dt>
                <dd>Se confirma por WhatsApp</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-bold">
                <dt>Total productos</dt>
                <dd className="tabular-nums">{formatCOP(cart.subtotal)}</dd>
              </div>
            </dl>
            {blocked && (
              <p className="mt-4 text-sm font-medium text-danger" role="alert">
                Quita los productos agotados para continuar.
              </p>
            )}
            <Button size="lg" className="mt-6 w-full" disabled={blocked} loading={checking} onClick={() => navigate('/checkout')}>
              {checking ? 'Verificando inventario…' : 'Continuar con el pedido'}
            </Button>
            <ButtonLink to="/tienda" variant="ghost" className="mt-2 w-full">
              Seguir comprando
            </ButtonLink>
          </div>
        </aside>
      </div>
    </Container>
  )
}
