import { useState } from 'react'
import { Card, OrderStatusBadge } from '../../../components/admin/AdminUI'
import { Button } from '../../../components/ui/Button'
import { SelectField, TextArea } from '../../../components/ui/Field'
import { ConfirmDialog } from '../../../components/ui/Modal'
import { useToast } from '../../../context/ToastContext'
import { userMessage } from '../../../lib/errors'
import { formatDateTime } from '../../../lib/format'
import { updateOrderStatus, type OrderDetail } from '../../../services/admin'
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABEL, type OrderStatus } from '../../../types/domain'

const COMMITTED: OrderStatus[] = ['confirmed', 'preparing', 'shipped', 'delivered']

/** Cambio de estado con explicación del efecto sobre el inventario e historial. */
export function OrderStatusCard({ order, onChanged }: { order: OrderDetail; onChanged: () => void }) {
  const toast = useToast()
  const [next, setNext] = useState<OrderStatus>(order.status)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const terminal = order.status === 'delivered' || order.status === 'cancelled'

  const effect = (() => {
    if (next === order.status) return null
    if (next === 'cancelled' && order.stock_committed) return 'Las unidades de este pedido volverán al inventario.'
    if (COMMITTED.includes(next) && !order.stock_committed) return 'Se descontarán las unidades del inventario. Si no hay stock suficiente, no se podrá confirmar.'
    if (next === 'cancelled' || next === 'delivered') return 'Después de este cambio el pedido ya no podrá cambiar de estado.'
    return null
  })()

  const apply = async () => {
    setSaving(true)
    try {
      await updateOrderStatus(order.id, next, note.trim())
      toast.success(`Pedido ${order.order_number}: ${ORDER_STATUS_LABEL[next]}.`)
      setNote('')
      setConfirmOpen(false)
      onChanged()
    } catch (e) {
      toast.error(userMessage(e, 'No se pudo cambiar el estado.'))
      setConfirmOpen(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card title="Estado del pedido">
      <div className="flex items-center gap-2">
        <span className="text-sm text-graphite">Estado actual:</span>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-2 text-xs text-graphite">
        Inventario: {order.stock_committed ? 'unidades descontadas/reservadas.' : 'aún no descontado.'}
      </p>

      {terminal ? (
        <p className="mt-4 text-sm text-graphite">Este pedido está {order.status === 'delivered' ? 'entregado' : 'cancelado'} y ya no cambia de estado.</p>
      ) : (
        <div className="mt-4 space-y-3">
          <SelectField label="Cambiar a" value={next} onChange={(e) => setNext(e.target.value as OrderStatus)}>
            {ORDER_STATUS_FLOW.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </SelectField>
          {effect && <p className="rounded-md bg-royal-soft px-3 py-2 text-xs text-royal-deep">{effect}</p>}
          <TextArea label="Nota (opcional)" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej.: Pago recibido por transferencia" />
          <Button className="w-full" disabled={next === order.status} onClick={() => (next === 'cancelled' ? setConfirmOpen(true) : apply())} loading={saving && !confirmOpen}>
            Actualizar estado
          </Button>
        </div>
      )}

      <h3 className="mt-6 text-sm font-semibold">Historial</h3>
      <ol className="mt-3 space-y-3 border-l border-line pl-4 text-sm">
        {order.order_status_history.map((h) => (
          <li key={h.id} className="relative">
            <span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-royal" aria-hidden="true" />
            <span className="font-medium">{ORDER_STATUS_LABEL[h.to_status]}</span>
            <span className="block text-xs text-graphite">{formatDateTime(h.created_at)}</span>
            {h.note && <span className="mt-0.5 block text-xs">{h.note}</span>}
          </li>
        ))}
      </ol>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancelar pedido"
        message={<>¿Cancelar el pedido <strong>{order.order_number}</strong>? {order.stock_committed && 'Las unidades volverán al inventario.'} Esta acción no se puede deshacer.</>}
        confirmLabel="Cancelar pedido"
        danger
        loading={saving}
        onConfirm={apply}
        onCancel={() => setConfirmOpen(false)}
      />
    </Card>
  )
}
