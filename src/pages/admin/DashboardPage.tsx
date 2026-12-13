import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, ErrorBox, PageHeader, StatTile } from '../../components/admin/AdminUI'
import { Skeleton } from '../../components/ui/Spinner'
import { Icon } from '../../components/ui/Icon'
import { useAuth } from '../../context/AuthContext'
import { useSettings } from '../../context/SettingsContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { formatCOP, formatDate, formatDateTime } from '../../lib/format'
import { isValidWhatsAppNumber } from '../../lib/whatsapp'
import { fetchDashboard, type DashboardStats } from '../../services/admin'
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABEL } from '../../types/domain'

export default function DashboardPage() {
  const { data, loading, error, reload } = useAsync(fetchDashboard, [])
  const { settings } = useSettings()
  const { isAdmin } = useAuth()

  const setupWarnings = [
    !isValidWhatsAppNumber(settings?.whatsapp_number) && 'Configura el número de WhatsApp: sin él los clientes no pueden finalizar pedidos.',
    !settings?.legal_name && 'Completa la razón social, NIT y dirección para las páginas legales.',
    !settings?.shipping_policy && 'Escribe la política de envíos (costos y tiempos).',
    !settings?.returns_policy && 'Escribe la política de cambios y devoluciones.',
  ].filter(Boolean) as string[]

  return (
    <>
      <PageHeader title="Resumen" description="Lo más importante de la tienda hoy." />

      {setupWarnings.length > 0 && (
        <div className="mb-6 rounded-xl border border-warning/30 bg-warning-soft p-5 text-sm text-warning">
          <p className="flex items-center gap-2 font-semibold">
            <Icon name="alert" size={18} /> Pendientes antes de publicar
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {setupWarnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          {isAdmin && (
            <Link to="/admin/configuracion" className="mt-3 inline-block font-semibold underline">
              Ir a configuración
            </Link>
          )}
        </div>
      )}

      {error ? (
        <ErrorBox message={userMessage(error, 'No pudimos cargar el resumen.')} onRetry={reload} />
      ) : loading && !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : data ? (
        <DashboardContent data={data} />
      ) : null}
    </>
  )
}

function DashboardContent({ data }: { data: DashboardStats }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Ventas confirmadas del mes" value={formatCOP(data.sales_month)} hint={`Total histórico: ${formatCOP(data.sales_total)}`} tone="royal" />
        <StatTile label="Pedidos pendientes" value={data.orders_pending} hint="Pendientes o contactados" tone={data.orders_pending ? 'warning' : 'default'} />
        <StatTile label="Pedidos confirmados" value={data.orders_confirmed} hint={`${data.orders_total} pedidos en total`} />
        <StatTile label="Variantes con poco stock" value={data.low_stock_count} hint={`${data.low_stock_threshold} unidades o menos`} tone={data.low_stock_count ? 'danger' : 'default'} />
        <StatTile label="Productos" value={data.products_total} hint={`${data.products_draft} en borrador o deshabilitados`} />
        <StatTile label="Productos activos" value={data.products_active} hint="Publicados y con stock" />
        <StatTile label="Productos agotados" value={data.products_out_of_stock} tone={data.products_out_of_stock ? 'danger' : 'default'} />
        <StatTile label="Pedidos cancelados" value={data.orders_cancelled} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card title="Ventas confirmadas · últimos 30 días" className="xl:col-span-2">
          <SalesChart series={data.sales_by_day} />
        </Card>
        <Card title="Pedidos por estado">
          <StatusBars counts={data.orders_by_status} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card title="Inventario bajo" actions={<Link to="/admin/inventario?filtro=bajo" className="text-sm font-semibold text-royal">Ver inventario</Link>}>
          {data.low_stock.length === 0 ? (
            <p className="text-sm text-graphite">Todo el inventario está por encima del mínimo.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {data.low_stock.slice(0, 8).map((v) => (
                <li key={v.variant_id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <Link to={`/admin/productos/${v.product_id}`} className="block truncate font-medium hover:underline">
                      {v.product_name}
                    </Link>
                    <span className="text-graphite">
                      Talla {v.size_name} · {v.color_name}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${v.stock === 0 ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning'}`}>
                    {v.stock === 0 ? 'Agotado' : `${v.stock} und.`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Más vendidos">
          {data.top_products.length === 0 ? (
            <p className="text-sm text-graphite">Aún no hay ventas confirmadas.</p>
          ) : (
            <ol className="space-y-2 text-sm">
              {data.top_products.map((p) => (
                <li key={p.id} className="flex justify-between gap-3">
                  <Link to={`/admin/productos/${p.id}`} className="truncate hover:underline">{p.name}</Link>
                  <span className="shrink-0 font-semibold tabular-nums">{p.sales_count} und.</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card title="Actividad reciente">
          {data.recent_activity.length === 0 ? (
            <p className="text-sm text-graphite">Sin actividad todavía.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {data.recent_activity.map((a, i) => (
                <li key={i} className="flex gap-3">
                  <Icon name={a.kind === 'inventory' ? 'box' : 'receipt'} size={16} className="mt-0.5 shrink-0 text-graphite" />
                  <span className="min-w-0">
                    <span className="block truncate">
                      {a.kind === 'order_created' && (
                        <Link to={`/admin/pedidos/${a.ref}`} className="hover:underline">Nuevo pedido {a.label} · {formatCOP(Number(a.detail))}</Link>
                      )}
                      {a.kind === 'order_status' && (
                        <Link to={`/admin/pedidos/${a.ref}`} className="hover:underline">
                          {a.label} → {ORDER_STATUS_LABEL[a.detail as keyof typeof ORDER_STATUS_LABEL] ?? a.detail}
                        </Link>
                      )}
                      {a.kind === 'inventory' && (
                        <>Stock de {a.label}: {Number(a.detail) > 0 ? `+${a.detail}` : a.detail}</>
                      )}
                    </span>
                    <span className="text-xs text-graphite">{formatDateTime(a.at)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

/** Barras verticales de una sola serie con tooltip y tabla accesible. */
function SalesChart({ series }: { series: DashboardStats['sales_by_day'] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(...series.map((d) => d.total), 0)
  const total = series.reduce((s, d) => s + d.total, 0)
  if (!series.length || max === 0) {
    return <p className="py-10 text-center text-sm text-graphite">Aún no hay ventas confirmadas en los últimos 30 días.</p>
  }
  const W = 600
  const H = 180
  const gap = 2
  const bw = W / series.length - gap
  const ticks = [0, max / 2, max]
  const active = hover != null ? series[hover] : null

  return (
    <div>
      <p className="mb-3 text-sm text-graphite">
        Total del periodo: <strong className="text-ink tabular-nums">{formatCOP(total)}</strong>
      </p>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H + 22}`} className="h-auto w-full overflow-visible" role="img" aria-label={`Ventas por día, total ${formatCOP(total)}`}>
          {ticks.map((t) => (
            <line key={t} x1={0} x2={W} y1={H - (t / max) * H} y2={H - (t / max) * H} stroke="#e7e7e3" strokeWidth={1} />
          ))}
          {series.map((d, i) => {
            const h = d.total > 0 ? Math.max(5, (d.total / max) * H) : 0
            const x = i * (bw + gap)
            return (
              <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                {/* zona de interacción más grande que la barra */}
                <rect x={x} y={0} width={bw + gap} height={H} fill="transparent" />
                {h > 0 && (
                  <path
                    d={`M${x},${H} v${-(h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${h - 4} z`}
                    fill="#2b3fe0"
                    opacity={hover == null || hover === i ? 1 : 0.45}
                  />
                )}
              </g>
            )
          })}
          <text x={0} y={H + 16} fontSize={11} fill="#5e5e5a">{formatDate(series[0].day + 'T12:00:00')}</text>
          <text x={W} y={H + 16} fontSize={11} fill="#5e5e5a" textAnchor="end">{formatDate(series[series.length - 1].day + 'T12:00:00')}</text>
        </svg>
        {active && hover != null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md bg-ink px-3 py-2 text-xs text-white shadow"
            style={{ left: `${((hover + 0.5) / series.length) * 100}%` }}
          >
            <p className="font-semibold">{formatDate(active.day + 'T12:00:00')}</p>
            <p className="tabular-nums">{formatCOP(active.total)} · {active.orders} {active.orders === 1 ? 'pedido' : 'pedidos'}</p>
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-graphite">Ver como tabla</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-graphite"><th className="py-1 font-medium">Día</th><th className="py-1 font-medium">Pedidos</th><th className="py-1 text-right font-medium">Ventas</th></tr>
          </thead>
          <tbody>
            {series.filter((d) => d.total > 0).map((d) => (
              <tr key={d.day} className="border-t border-line"><td className="py-1">{formatDate(d.day + 'T12:00:00')}</td><td className="py-1 tabular-nums">{d.orders}</td><td className="py-1 text-right tabular-nums">{formatCOP(d.total)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}

function StatusBars({ counts }: { counts: DashboardStats['orders_by_status'] }) {
  const max = Math.max(...ORDER_STATUS_FLOW.map((s) => counts[s] ?? 0), 0)
  if (max === 0) return <p className="text-sm text-graphite">Aún no hay pedidos.</p>
  return (
    <ul className="space-y-3">
      {ORDER_STATUS_FLOW.map((s) => {
        const n = counts[s] ?? 0
        return (
          <li key={s}>
            <Link to={`/admin/pedidos?estado=${s}`} className="group block text-sm">
              <span className="flex justify-between">
                <span className="group-hover:underline">{ORDER_STATUS_LABEL[s]}</span>
                <span className="font-semibold tabular-nums">{n}</span>
              </span>
              <span className="mt-1 block h-2 rounded-full bg-paper">
                <span className="block h-2 rounded-full bg-royal" style={{ width: `${(n / max) * 100}%` }} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
