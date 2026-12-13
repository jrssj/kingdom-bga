import { useState } from 'react'
import { ErrorBox, PageHeader, Table, td, th } from '../../components/admin/AdminUI'
import { Skeleton } from '../../components/ui/Spinner'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { formatDate } from '../../lib/format'
import { listTeam, setRole } from '../../services/admin'
import type { UserRole } from '../../types/domain'

const ROLE_LABEL: Record<UserRole, string> = {
  admin: 'Administrador',
  staff: 'Personal',
  customer: 'Sin acceso',
}

/**
 * Roles del equipo. Las cuentas se crean desde el panel de Supabase
 * (Authentication → Add user): el registro público está desactivado.
 */
export default function TeamPage() {
  const { data, loading, error, reload } = useAsync(listTeam, [])
  const { session } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const change = async (id: string, role: UserRole) => {
    setBusy(id)
    try {
      await setRole(id, role)
      toast.success('Rol actualizado.')
      reload()
    } catch (e) {
      toast.error(userMessage(e, 'No se pudo cambiar el rol.'))
      reload()
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Equipo"
        description="Quién puede entrar al panel. Para agregar a alguien, crea su cuenta en Supabase (Authentication → Add user) y asígnale un rol aquí."
      />
      {error ? (
        <ErrorBox message={userMessage(error)} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : (
        <Table label="Equipo" responsive>
          <thead>
            <tr>
              <th className={th}>Cuenta</th>
              <th className={`${th} hidden sm:table-cell`}>Desde</th>
              <th className={th}>Rol</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((p) => (
              <tr key={p.id}>
                <td className={td}>
                  <span className="font-medium break-all">{p.email ?? p.id}</span>
                  {p.id === session?.user.id && <span className="ml-2 text-xs text-graphite">(tú)</span>}
                </td>
                <td className={`${td} hidden text-graphite sm:table-cell`}>{formatDate(p.created_at)}</td>
                <td className={td}>
                  <select
                    value={p.role}
                    disabled={busy === p.id}
                    onChange={(e) => change(p.id, e.target.value as UserRole)}
                    aria-label={`Rol de ${p.email ?? 'usuario'}`}
                    className="h-9 rounded-md border border-line bg-white px-2 text-sm"
                  >
                    {Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <dl className="mt-4 space-y-1 text-sm text-graphite">
        <div><dt className="inline font-semibold text-ink">Administrador:</dt> <dd className="inline">todo el panel, incluida la configuración, los datos personales y el equipo.</dd></div>
        <div><dt className="inline font-semibold text-ink">Personal:</dt> <dd className="inline">productos, categorías, inventario y pedidos.</dd></div>
        <div><dt className="inline font-semibold text-ink">Sin acceso:</dt> <dd className="inline">no puede entrar al panel.</dd></div>
        <div>No es posible quitar el rol al último administrador.</div>
      </dl>
    </>
  )
}
