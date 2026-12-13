import { useState } from 'react'
import { EmptyState, ErrorBox, PageHeader, Table, td, th } from '../../components/admin/AdminUI'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/Modal'
import { Skeleton } from '../../components/ui/Spinner'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { deleteCategory, listAllCategories } from '../../services/admin'
import type { Category } from '../../types/domain'
import { CategoryModal } from './categories/CategoryModal'

export default function CategoriesPage() {
  const { data, loading, error, reload } = useAsync(listAllCategories, [])
  const toast = useToast()
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [toDelete, setToDelete] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState(false)

  const parents = (data ?? []).filter((c) => !c.parent_id)
  const childrenOf = (id: string) => (data ?? []).filter((c) => c.parent_id === id)
  const ordered = parents.flatMap((p) => [p, ...childrenOf(p.id)])

  const remove = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await deleteCategory(toDelete.id)
      toast.success(`Se eliminó la categoría ${toDelete.name}.`)
      setToDelete(null)
      reload()
    } catch (e) {
      toast.error(userMessage(e, 'No se pudo eliminar. Quita primero sus subcategorías.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Categorías"
        description="Organiza el catálogo. Las tres primeras categorías principales aparecen en el menú y en la portada."
        actions={<Button onClick={() => setEditing('new')}>Nueva categoría</Button>}
      />
      {error ? (
        <ErrorBox message={userMessage(error)} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="h-60 rounded-xl" />
      ) : !ordered.length ? (
        <EmptyState
          title="Aún no hay categorías"
          text="Por ejemplo: Camisetas, Pantalones, Chaquetas, Formal."
          action={<Button onClick={() => setEditing('new')}>Crear categoría</Button>}
        />
      ) : (
        <Table label="Categorías" responsive>
          <thead>
            <tr>
              <th className={th}>Nombre</th>
              <th className={`${th} hidden sm:table-cell`}>URL</th>
              <th className={`${th} hidden sm:table-cell`}>Orden</th>
              <th className={th}>Estado</th>
              <th className={`${th} text-right`}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((c) => (
              <tr key={c.id}>
                <td className={td}>
                  <span className={c.parent_id ? 'pl-6 text-graphite before:mr-2 before:content-["↳"]' : 'font-semibold'}>{c.name}</span>
                </td>
                <td className={`${td} hidden text-graphite sm:table-cell`}>/categoria/{c.slug}</td>
                <td className={`${td} hidden tabular-nums sm:table-cell`}>{c.sort_order}</td>
                <td className={td}>
                  {c.is_active ? (
                    <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">Visible</span>
                  ) : (
                    <span className="rounded-full bg-ink/5 px-2.5 py-0.5 text-xs font-semibold text-graphite">Oculta</span>
                  )}
                </td>
                <td className={`${td} text-right`}>
                  <div className="flex flex-col items-end sm:flex-row sm:justify-end">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(c)}>Editar</Button>
                    <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(c)}>Eliminar</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {editing && (
        <CategoryModal
          category={editing === 'new' ? null : editing}
          parents={parents}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Eliminar categoría"
        message={<>¿Eliminar <strong>{toDelete?.name}</strong>? Los productos de esta categoría quedarán sin categoría, pero no se borran.</>}
        confirmLabel="Eliminar"
        danger
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </>
  )
}
