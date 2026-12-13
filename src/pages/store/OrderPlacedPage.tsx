import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Container } from '../../components/store/Section'
import { ButtonLink, buttonClass } from '../../components/ui/Button'
import { Icon, WhatsAppGlyph } from '../../components/ui/Icon'
import { useSettings } from '../../context/SettingsContext'
import { markAutoOpened, readLastOrder } from '../../features/checkout/lastOrder'
import { formatCOP } from '../../lib/format'
import { useSeo } from '../../lib/seo'
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../../lib/whatsapp'

export default function OrderPlacedPage() {
  const { orderNumber = '' } = useParams()
  const { settings, storeName } = useSettings()
  const [last] = useState(() => readLastOrder(orderNumber))
  const [redirecting, setRedirecting] = useState(Boolean(last && !last.autoOpened))
  useSeo({ title: 'Pedido registrado', noindex: true }, storeName)

  // Abre WhatsApp automáticamente una sola vez (no al recargar la página).
  useEffect(() => {
    if (!last || last.autoOpened) return
    markAutoOpened(last)
    const t = window.setTimeout(() => {
      setRedirecting(false)
      window.location.assign(last.whatsappUrl)
    }, 1200)
    return () => window.clearTimeout(t)
  }, [last])

  const fallbackUrl = isValidWhatsAppNumber(settings?.whatsapp_number)
    ? buildWhatsAppUrl(settings.whatsapp_number, `Hola, acabo de hacer el pedido ${orderNumber} en la tienda.`)
    : null
  const whatsappUrl = last?.whatsappUrl ?? fallbackUrl

  return (
    <Container className="max-w-3xl py-16">
      <div className="flex size-14 items-center justify-center rounded-full bg-success text-white">
        <Icon name="check" size={30} strokeWidth={2.2} />
      </div>
      <h1 className="display-tight mt-6 text-5xl sm:text-7xl">Pedido registrado</h1>
      <p className="mt-4 text-lg">
        Tu número de pedido es <strong className="font-bold">{orderNumber}</strong>.
      </p>
      <p className="mt-2 text-ink/75" aria-live="polite">
        {redirecting
          ? 'Abriendo WhatsApp con el detalle de tu pedido…'
          : 'Envía el mensaje de WhatsApp para que la tienda confirme disponibilidad, costo de envío y forma de pago. Tu pedido aún no está pagado ni confirmado.'}
      </p>

      {whatsappUrl && (
        <a href={whatsappUrl} className={buttonClass('primary', 'lg', 'mt-8 bg-[#1f8f4e] hover:bg-[#18733e]')} rel="noopener noreferrer">
          <WhatsAppGlyph size={20} /> {last ? 'Abrir WhatsApp con mi pedido' : 'Escribir a la tienda por WhatsApp'}
        </a>
      )}

      {last && (
        <section className="mt-12 rounded-lg border border-line bg-surface p-6" aria-labelledby="detalle">
          <h2 id="detalle" className="font-bold">
            Detalle del pedido
          </h2>
          <ul className="mt-4 divide-y divide-line text-sm">
            {last.order.items.map((i) => (
              <li key={i.variant_id} className="flex justify-between gap-4 py-3">
                <span>
                  <span className="font-semibold">{i.product_name}</span>
                  <span className="block text-graphite">
                    Talla {i.size_name} · {i.color_name} · {i.quantity} × {formatCOP(i.unit_price)}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{formatCOP(i.line_total)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-line pt-4 font-bold">
            <span>Total productos</span>
            <span className="tabular-nums">{formatCOP(last.order.total)}</span>
          </div>
          <p className="mt-1 text-xs text-graphite">El costo de envío se confirma por WhatsApp.</p>
        </section>
      )}

      <ButtonLink to="/tienda" variant="ghost" className="mt-8">
        Seguir comprando
      </ButtonLink>
    </Container>
  )
}
