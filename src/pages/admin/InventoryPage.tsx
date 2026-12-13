import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EmptyState, ErrorBox, PageHeader, Table, td, th } from '../../components/admin/AdminUI'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { Skeleton } from '../../components/ui/Spinner'
import { useSettings } from '../../context/SettingsContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { listInventory, type InventoryRow } from '../../services/admin'
import { AdjustStockModal } from './inventory/AdjustStockModal'
import { MovementsCard } from './inventory/MovementsCard'

export default function InventoryPage() {
  const { data, loading, error, reload } = useAsync(listInventory, [])
  const { settings } = useSettings()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<InventoryRow | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const onlyLow = params.get('filtro') === 'bajo'
  const generalThreshold = settings?.low_stock_threshold ?? 3

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (data ?? [])
      .filter((r) => r.is_active)
      .filter((r) => !term || r.product.name.toLowerCase().includes(term))
      .filter((r) => !onlyLow || r.stock <= (r.low_stock_threshold ?? generalThreshold))
      .sort((a, b) => a.product.name.localeCompare(b.product.name) || a.size.sort_order - b.size.sort_order || a.color.name.localeCompare(b.color.name))
  }, [data, q, onlyLow, generalThreshold])

  const lowCount = (data ?? []).filter((r) => r.is_active && r.stock <= (r.low_stock_threshold ?? generalThreshold)).length

  return (
    <>
      <PageHeader title="Inventario" description="Stock por talla y color. Cada cambio queda registrado con su motivo." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Buscar producto</span>
          <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-graphite" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto" className="h-10 w-full rounded-md border border-line bg-surface pl-10 pr-3 text-sm" />
        </label>
        <div className="flex rounded-md border border-line bg-surface p-0.5 text-sm" role="group" aria-label="Filtro de stock">
          <button type="button" aria-pressed={!onlyLow} onClick={() => setParams({})} className={`rounded px-3 py-1.5 font-medium ${!onlyLow ? 'bg-ink text-white' : ''}`}>Todo</button>
          <button type="button" aria-pressed={onlyLow} onClick={() => setParams({ filtro: 'bajo' })} className={`rounded px-3 py-1.5 font-medium ${onlyLow ? 'bg-ink text-white' : ''}`}>
            Stock bajo ({lowCount})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          {error ? (
            <ErrorBox message={userMessage(error)} onRetry={reload} />
          ) : loading && !data ? (
            <Skeleton className="h-80 rounded-xl" />
          ) : !rows.length ? (
            <EmptyState
              title={onlyLow ? 'Ninguna variante tiene stock bajo' : 'No hay variantes registradas'}
              text={onlyLow ? undefined : 'Agrega tallas y colores desde la ficha de cada producto.'}
            />
          ) : (
            <>
            <ul className="space-y-2 sm:hidden">
              {rows.map((r) => {
                const threshold = r.low_stock_threshold ?? generalThreshold
                const tone = r.stock === 0 ? 'bg-danger-soft text-danger' : r.stock <= threshold ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'
                return (
                  <li key={r.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
                    <span className="min-w-0 flex-1">
                      <Link to={`/admin/productos/${r.product.id}`} className="block truncate font-medium">{r.product.name}</Link>
                      <span className="flex items-center gap-1.5 text-sm text-graphite">
                        Talla {r.size.name} ·
                        <span className="size-3 rounded-full ring-1 ring-black/15" style={{ backgroundColor: r.color.hex }} aria-hidden="true" />
                        {r.color.name}
                      </span>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${tone}`}>
                        {r.stock === 0 ? 'Agotado' : `${r.stock} und.`}
                      </span>
                    </span>
                    <Button size="sm" variant="outline" onClick={() => setEditing(r)}>Ajustar</Button>
                  </li>
                )
              })}
            </ul>
            <div className="hidden sm:block">
            <Table label="Inventario por variante">
              <thead>
                <tr>
                  <th className={th}>Producto</th>
                  <th className={th}>Talla</th>
                  <th className={th}>Color</th>
                  <th className={th}>Stock</th>
                  <th className={`${th} text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const threshold = r.low_stock_threshold ?? generalThreshold
                  const tone = r.stock === 0 ? 'bg-danger-soft text-danger' : r.stock <= threshold ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'
                  return (
                    <tr key={r.id}>
                      <td className={td}>
                        <Link to={`/admin/productos/${r.product.id}`} className="font-medium hover:underline">{r.product.name}</Link>
                        {r.product.status !== 'active' && <span className="ml-2 text-xs text-graphite">(no publicado)</span>}
                      </td>
                      <td className={`${td} font-semibold`}>{r.size.name}</td>
                      <td className={td}>
                        <span className="flex items-center gap-2">
                          <span className="size-3.5 rounded-full ring-1 ring-black/15" style={{ backgroundColor: r.color.hex }} />
                          {r.color.name}
                        </span>
                      </td>
                      <td className={td}>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${tone}`}>
                          {r.stock === 0 ? 'Agotado' : `${r.stock} und.`}
                        </span>
                      </td>
                      <td className={`${td} text-right`}>
                        <Button size="sm" variant="outline" onClick={() => setEditing(r)}>Ajustar</Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
            </div>
            </>
          )}
        </div>
        <MovementsCard refreshKey={refreshKey} />
      </div>

      {editing && (
        <AdjustStockModal
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
            setRefreshKey((k) => k + 1)
          }}
        />
      )}
    </>
  )
}
