import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState, ErrorBox, OrderStatusBadge, PageHeader, Table, td, th } from '../../components/admin/AdminUI'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Spinner'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { formatCOP, formatDateTime, formatPhone } from '../../lib/format'
import { listOrders, ORDERS_PAGE_SIZE } from '../../services/admin'
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABEL, type OrderStatus } from '../../types/domain'

const isDate = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '')

export default function OrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = (ORDER_STATUS_FLOW as string[]).includes(params.get('estado') ?? '') ? (params.get('estado') as OrderStatus) : ''
  const from = isDate(params.get('desde'))
  const to = isDate(params.get('hasta'))
  const customer = params.get('cliente')?.slice(0, 60) ?? ''
  const page = Math.max(1, Number.parseInt(params.get('pagina') ?? '1', 10) || 1)
  const [search, setSearch] = useState(customer)

  const { data, loading, error, reload } = useAsync(
    () => listOrders({ status, from, to, customer, page }),
    [status, from, to, customer, page],
  )

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'pagina') next.delete('pagina')
    setParams(next, { replace: true })
  }

  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / ORDERS_PAGE_SIZE))
  const hasFilters = Boolean(status || from || to || customer)

  return (
    <>
      <PageHeader title="Pedidos" description="Pedidos recibidos desde la tienda. Actualiza su estado a medida que avanzas por WhatsApp." />
      <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface p-4 lg:grid-cols-5">
        <form
          className="col-span-2"
          onSubmit={(e) => {
            e.preventDefault()
            update('cliente', search.trim())
          }}
        >
          <label className="block text-xs font-medium text-graphite">
            Cliente, celular o número de pedido
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => update('cliente', search.trim())} className="mt-1 h-10 w-full rounded-md border border-line px-3 text-sm text-ink" />
          </label>
        </form>
        <label className="col-span-2 block text-xs font-medium text-graphite lg:col-span-1">
          Estado
          <select value={status} onChange={(e) => update('estado', e.target.value)} className="mt-1 h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink">
            <option value="">Todos</option>
            {ORDER_STATUS_FLOW.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-graphite">
          Desde
          <input type="date" value={from} onChange={(e) => update('desde', e.target.value)} className="mt-1 h-10 w-full rounded-md border border-line px-2 text-sm text-ink" />
        </label>
        <label className="block text-xs font-medium text-graphite">
          Hasta
          <input type="date" value={to} onChange={(e) => update('hasta', e.target.value)} className="mt-1 h-10 w-full rounded-md border border-line px-2 text-sm text-ink" />
        </label>
      </div>
      {hasFilters && (
        <button type="button" className="mb-4 text-sm font-semibold underline" onClick={() => { setSearch(''); setParams({}) }}>
          Quitar filtros
        </button>
      )}

      {error ? (
        <ErrorBox message={userMessage(error)} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : !data?.orders.length ? (
        <EmptyState title={hasFilters ? 'No hay pedidos con estos filtros' : 'Aún no hay pedidos'} text={hasFilters ? undefined : 'Los pedidos de la tienda aparecerán aquí.'} />
      ) : (
        <>
          <ul className="space-y-3 sm:hidden">
            {data.orders.map((o) => (
              <li key={o.id}>
                <Link to={`/admin/pedidos/${o.id}`} className="block rounded-xl border border-line bg-surface p-4 active:bg-paper">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold whitespace-nowrap text-royal">{o.order_number}</span>
                    <OrderStatusBadge status={o.status} />
                  </span>
                  <span className="mt-2 block font-medium">{o.customer_name}</span>
                  <span className="block text-xs text-graphite">{formatPhone(o.customer_phone)} · {o.city}</span>
                  <span className="mt-2 flex justify-between text-sm">
                    <span className="text-graphite">{formatDateTime(o.created_at)}</span>
                    <span className="font-semibold tabular-nums">{formatCOP(o.total)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
          <Table label="Pedidos">
            <thead>
              <tr>
                <th className={th}>Pedido</th>
                <th className={th}>Fecha</th>
                <th className={th}>Cliente</th>
                <th className={th}>Unidades</th>
                <th className={th}>Total</th>
                <th className={th}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id} className="hover:bg-paper/40">
                  <td className={td}>
                    <Link to={`/admin/pedidos/${o.id}`} className="font-semibold whitespace-nowrap text-royal hover:underline">{o.order_number}</Link>
                  </td>
                  <td className={`${td} whitespace-nowrap text-graphite`}>{formatDateTime(o.created_at)}</td>
                  <td className={td}>
                    <span className="block font-medium">{o.customer_name}</span>
                    <span className="text-xs text-graphite">{formatPhone(o.customer_phone)} · {o.city}</span>
                  </td>
                  <td className={`${td} tabular-nums`}>{o.order_items.reduce((s, i) => s + i.quantity, 0)}</td>
                  <td className={`${td} font-semibold tabular-nums`}>{formatCOP(o.total)}</td>
                  <td className={td}><OrderStatusBadge status={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </Table>
          </div>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-graphite">{data.total} {data.total === 1 ? 'pedido' : 'pedidos'}{pages > 1 && ` · página ${page} de ${pages}`}</span>
            {pages > 1 && (
            <span className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => update('pagina', String(page - 1))}>Anterior</Button>
              <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => update('pagina', String(page + 1))}>Siguiente</Button>
            </span>
            )}
          </div>
        </>
      )}
    </>
  )
}
