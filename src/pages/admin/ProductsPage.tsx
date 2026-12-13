import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState, ErrorBox, PageHeader, ProductStatusBadge, Table, td, th } from '../../components/admin/AdminUI'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Icon, CrownMark } from '../../components/ui/Icon'
import { ConfirmDialog } from '../../components/ui/Modal'
import { Skeleton } from '../../components/ui/Spinner'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { formatCOP } from '../../lib/format'
import { deleteProduct, listAllCategories, listProducts, setProductStatus, type AdminProductRow } from '../../services/admin'

export default function ProductsPage() {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const { data, loading, error, reload } = useAsync(() => listProducts({ q, status, categoryId }), [q, status, categoryId])
  const categories = useAsync(listAllCategories, [])
  const { isAdmin } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [toDelete, setToDelete] = useState<AdminProductRow | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const toggle = async (p: AdminProductRow) => {
    const next = p.status === 'active' ? 'disabled' : 'active'
    setBusy(p.id)
    try {
      await setProductStatus(p.id, next)
      toast.success(next === 'active' ? `${p.name} está publicado.` : `${p.name} quedó deshabilitado.`)
      reload()
    } catch (e) {
      toast.error(userMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(toDelete.id)
    try {
      await deleteProduct(toDelete.id)
      toast.success(`${toDelete.name} se eliminó.`)
      setToDelete(null)
      reload()
    } catch (e) {
      toast.error(userMessage(e, 'No se pudo eliminar el producto.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Productos"
        description="Crea, edita, publica o deshabilita prendas."
        actions={<ButtonLink to="/admin/productos/nuevo">Nuevo producto</ButtonLink>}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Buscar por nombre</span>
          <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-graphite" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre"
            className="h-10 w-full rounded-md border border-line bg-surface pl-10 pr-3 text-sm"
          />
        </label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-md border border-line bg-surface px-3 text-sm" aria-label="Filtrar por estado">
          <option value="">Todos los estados</option>
          <option value="active">Publicados</option>
          <option value="draft">Borradores</option>
          <option value="disabled">Deshabilitados</option>
        </select>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="h-10 rounded-md border border-line bg-surface px-3 text-sm" aria-label="Filtrar por categoría">
          <option value="">Todas las categorías</option>
          {(categories.data ?? []).filter((c) => !c.parent_id).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {error ? (
        <ErrorBox message={userMessage(error)} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : !data?.length ? (
        <EmptyState
          title={q || status || categoryId ? 'No hay productos con estos filtros' : 'Aún no tienes productos'}
          text="Crea tu primera prenda con fotos, tallas, colores e inventario."
          action={<Button onClick={() => navigate('/admin/productos/nuevo')}>Crear producto</Button>}
        />
      ) : (
        <Table label="Lista de productos" responsive>
          <thead>
            <tr>
              <th className={th}>Producto</th>
              <th className={`${th} hidden sm:table-cell`}>Precio</th>
              <th className={`${th} hidden sm:table-cell`}>Stock</th>
              <th className={`${th} hidden sm:table-cell`}>Estado</th>
              <th className={`${th} text-right`}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => {
              const stock = p.product_variants.filter((v) => v.is_active).reduce((s, v) => s + v.stock, 0)
              const img = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]
              return (
                <tr key={p.id} className="hover:bg-paper/40">
                  <td className={td}>
                    <Link to={`/admin/productos/${p.id}`} className="flex items-center gap-3">
                      <span className="h-14 w-11 shrink-0 overflow-hidden rounded bg-paper">
                        {img ? <img src={img.url} alt="" className="size-full object-cover" loading="lazy" /> : (
                          <span className="flex size-full items-center justify-center text-ink/20"><CrownMark size={16} /></span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold hover:underline sm:truncate">{p.name}</span>
                        <span className="text-xs text-graphite">
                          {p.category?.name ?? 'Sin categoría'}
                          {p.is_featured && ' · Destacado'}
                          {p.is_new && ' · Nuevo'}
                          {(p.is_on_sale || p.compare_at_price) && ' · Oferta'}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:hidden">
                          <span className="font-semibold tabular-nums">{formatCOP(p.price)}</span>
                          <span className={stock === 0 ? 'font-semibold text-danger' : 'text-graphite'}>{stock} und.</span>
                          <ProductStatusBadge status={p.status} soldOut={stock === 0} />
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className={`${td} hidden tabular-nums whitespace-nowrap sm:table-cell`}>
                    {formatCOP(p.price)}
                    {p.compare_at_price && <span className="block text-xs text-graphite line-through">{formatCOP(p.compare_at_price)}</span>}
                  </td>
                  <td className={`${td} hidden tabular-nums sm:table-cell`}>
                    <span className={stock === 0 ? 'font-semibold text-danger' : ''}>{stock}</span>
                    <span className="block text-xs text-graphite">{p.product_variants.filter((v) => v.is_active).length} variantes</span>
                  </td>
                  <td className={`${td} hidden sm:table-cell`}>
                    <ProductStatusBadge status={p.status} soldOut={stock === 0} />
                  </td>
                  <td className={`${td} text-right`}>
                    <div className="flex flex-col items-end gap-1 sm:flex-row sm:justify-end">
                      <Button size="sm" variant="ghost" onClick={() => toggle(p)} loading={busy === p.id}>
                        {p.status === 'active' ? 'Deshabilitar' : 'Publicar'}
                      </Button>
                      <ButtonLink size="sm" variant="ghost" className="max-sm:hidden" to={`/admin/productos/${p.id}`}>Editar</ButtonLink>
                      {isAdmin && (
                        <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(p)} aria-label={`Eliminar ${p.name}`}>
                          <Icon name="trash" size={16} />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </Table>
      )}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar producto"
        message={
          <>
            ¿Eliminar <strong>{toDelete?.name}</strong> con sus fotos y variantes? Los pedidos anteriores conservan el detalle. Si solo
            quieres ocultarlo, usa «Deshabilitar».
          </>
        }
        confirmLabel="Eliminar"
        danger
        loading={Boolean(busy)}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
