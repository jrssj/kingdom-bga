import { Card, ErrorBox } from '../../../components/admin/AdminUI'
import { Skeleton } from '../../../components/ui/Spinner'
import { useAsync } from '../../../hooks/useAsync'
import { userMessage } from '../../../lib/errors'
import { formatDateTime } from '../../../lib/format'
import { listMovements } from '../../../services/admin'
import { MOVEMENT_LABEL } from '../../../types/domain'

/** Historial de movimientos de inventario (trazabilidad). */
export function MovementsCard({ refreshKey }: { refreshKey: number }) {
  const { data, loading, error, reload } = useAsync(() => listMovements({ limit: 60 }), [refreshKey])
  return (
    <Card title="Últimos movimientos">
      {error ? (
        <ErrorBox message={userMessage(error)} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="h-40" />
      ) : !data?.length ? (
        <p className="text-sm text-graphite">Todavía no hay movimientos.</p>
      ) : (
        <div className="max-h-[480px] overflow-y-auto">
          <ul className="divide-y divide-line text-sm">
            {data.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {m.product?.name ?? 'Producto eliminado'}
                    {m.variant?.size && ` · ${m.variant.size.name}`}
                    {m.variant?.color && ` · ${m.variant.color.name}`}
                  </span>
                  <span className="block text-xs text-graphite">
                    {MOVEMENT_LABEL[m.movement_type]}
                    {m.order && ` · ${m.order.order_number}`}
                    {m.reason && !m.order && ` · ${m.reason}`}
                  </span>
                  <span className="text-xs text-graphite">{formatDateTime(m.created_at)}</span>
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className={`block font-semibold ${m.quantity_change > 0 ? 'text-success' : 'text-danger'}`}>
                    {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                  </span>
                  <span className="text-xs text-graphite">
                    {m.stock_before} → {m.stock_after}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
