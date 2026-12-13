import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Card, ErrorBox, PageHeader } from '../../components/admin/AdminUI'
import { buttonClass, Button } from '../../components/ui/Button'
import { TextArea, TextField } from '../../components/ui/Field'
import { WhatsAppGlyph } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { formatCOP, formatDateTime, formatPhone } from '../../lib/format'
import { buildWhatsAppUrl } from '../../lib/whatsapp'
import { getOrder, updateOrderDetails, type OrderDetail } from '../../services/admin'
import { OrderStatusCard } from './orders/OrderStatusCard'

export default function OrderDetailPage() {
  const { id = '' } = useParams()
  const { data, loading, error, reload } = useAsync(() => getOrder(id), [id])
  if (error) return <ErrorBox message={userMessage(error, 'No encontramos el pedido.')} onRetry={reload} />
  if (loading && !data) return <PageLoader />
  if (!data) return null
  return <OrderView order={data} reload={reload} />
}

function OrderView({ order, reload }: { order: OrderDetail; reload: () => void }) {
  const units = order.order_items.reduce((s, i) => s + i.quantity, 0)
  const waMessage = `Hola ${order.customer_name.split(' ')[0]}, te escribimos de la tienda sobre tu pedido ${order.order_number}.`

  return (
    <>
      <PageHeader
        title={`Pedido ${order.order_number}`}
        description={<><Link to="/admin/pedidos" className="hover:underline">← Pedidos</Link> · Creado el {formatDateTime(order.created_at)}</>}
        actions={
          <a href={buildWhatsAppUrl(order.customer_phone, waMessage)} target="_blank" rel="noopener noreferrer" className={buttonClass('primary', 'md', 'bg-[#1f8f4e] hover:bg-[#18733e]')}>
            <WhatsAppGlyph size={18} /> Escribir al cliente
          </a>
        }
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title={`Productos (${units} ${units === 1 ? 'unidad' : 'unidades'})`}>
            <ul className="divide-y divide-line">
              {order.order_items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3 text-sm">
                  <span className="h-16 w-12 shrink-0 overflow-hidden rounded bg-paper">
                    {i.image_url && <img src={i.image_url} alt="" className="size-full object-cover" loading="lazy" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    {i.product_id ? (
                      <Link to={`/admin/productos/${i.product_id}`} className="font-semibold hover:underline">{i.product_name}</Link>
                    ) : (
                      <span className="font-semibold">{i.product_name}</span>
                    )}
                    <span className="block text-graphite">Talla {i.size_name} · {i.color_name}</span>
                    <span className="text-graphite tabular-nums">{i.quantity} × {formatCOP(i.unit_price)}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatCOP(i.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-graphite">Subtotal</dt><dd className="tabular-nums">{formatCOP(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-graphite">Envío</dt><dd className="tabular-nums">{order.shipping_cost == null ? 'Por definir' : formatCOP(order.shipping_cost)}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatCOP(order.total)}</dd></div>
            </dl>
          </Card>

          <Card title="Cliente y entrega">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Field label="Nombre" value={order.customer_name} />
              <Field label="Celular" value={formatPhone(order.customer_phone)} />
              <Field label="Ciudad" value={order.city} />
              <Field label="Barrio" value={order.neighborhood || '—'} />
              <Field label="Dirección" value={order.address} />
              <Field label="Método de entrega" value={order.delivery_label} />
              {order.notes && <Field label="Información adicional del cliente" value={order.notes} wide />}
            </dl>
          </Card>

          <InternalCard order={order} onSaved={reload} />
        </div>
        <OrderStatusCard order={order} onChanged={reload} />
      </div>
    </>
  )
}

function Field({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-graphite">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line break-words font-medium">{value}</dd>
    </div>
  )
}

function InternalCard({ order, onSaved }: { order: OrderDetail; onSaved: () => void }) {
  const toast = useToast()
  const [notes, setNotes] = useState(order.admin_notes ?? '')
  const [shipping, setShipping] = useState(order.shipping_cost?.toString() ?? '')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    setNotes(order.admin_notes ?? '')
    setShipping(order.shipping_cost?.toString() ?? '')
  }, [order])

  const save = async () => {
    setSaving(true)
    try {
      await updateOrderDetails(order.id, notes, shipping === '' ? null : Number(shipping))
      toast.success('Datos internos guardados.')
      onSaved()
    } catch (e) {
      toast.error(userMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card title="Datos internos (solo el equipo los ve)">
      <div className="space-y-4">
        <TextField label="Costo de envío acordado (COP)" inputMode="numeric" value={shipping} onChange={(e) => setShipping(e.target.value.replace(/\D/g, '').slice(0, 8))} hint={shipping ? `Total con envío: ${formatCOP(order.subtotal + Number(shipping))}` : 'Vacío = por definir'} />
        <TextArea label="Notas internas" rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Forma de pago, número de guía, acuerdos con el cliente…" />
        <Button variant="outline" onClick={save} loading={saving}>Guardar datos internos</Button>
      </div>
    </Card>
  )
}
