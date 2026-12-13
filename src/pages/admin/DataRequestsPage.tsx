import { useState } from 'react'
import { EmptyState, ErrorBox, PageHeader } from '../../components/admin/AdminUI'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Spinner'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { formatDateTime, formatPhone } from '../../lib/format'
import { listDataRequests, updateDataRequest } from '../../services/admin'
import type { Enum, Row } from '../../types/domain'

const TYPE_LABEL: Record<Enum<'data_request_type'>, string> = {
  consulta: 'Consulta',
  actualizacion: 'Actualización',
  rectificacion: 'Rectificación',
  supresion: 'Supresión',
  revocatoria: 'Revocatoria',
}
const STATUS_LABEL: Record<Enum<'data_request_status'>, string> = {
  received: 'Recibida',
  in_progress: 'En trámite',
  resolved: 'Resuelta',
  rejected: 'Rechazada',
}

/** Plazos de la Ley 1581: consultas 10 días hábiles, reclamos 15 días hábiles. */
function dueDate(r: Row<'data_requests'>) {
  const days = r.request_type === 'consulta' ? 10 : 15
  const d = new Date(r.created_at)
  let added = 0
  while (added < days) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() !== 0 && d.getDay() !== 6) added++
  }
  return d
}

export default function DataRequestsPage() {
  const { data, loading, error, reload } = useAsync(listDataRequests, [])
  return (
    <>
      <PageHeader
        title="Solicitudes de datos personales"
        description="Derechos de habeas data (Ley 1581 de 2012). La fecha límite no descuenta festivos: verifícala en el calendario."
      />
      {error ? (
        <ErrorBox message={userMessage(error)} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="h-60 rounded-xl" />
      ) : !data?.length ? (
        <EmptyState title="No hay solicitudes" text="Las solicitudes enviadas desde /datos-personales aparecerán aquí." />
      ) : (
        <ul className="space-y-4">
          {data.map((r) => (
            <RequestItem key={r.id} request={r} onSaved={reload} />
          ))}
        </ul>
      )}
    </>
  )
}

function RequestItem({ request: r, onSaved }: { request: Row<'data_requests'>; onSaved: () => void }) {
  const toast = useToast()
  const [status, setStatus] = useState(r.status)
  const [notes, setNotes] = useState(r.response_notes ?? '')
  const [saving, setSaving] = useState(false)
  const due = dueDate(r)
  const overdue = (r.status === 'received' || r.status === 'in_progress') && due < new Date()

  const save = async () => {
    setSaving(true)
    try {
      await updateDataRequest(r.id, {
        status,
        response_notes: notes.trim() || null,
        resolved_at: status === 'resolved' || status === 'rejected' ? new Date().toISOString() : null,
      })
      toast.success('Solicitud actualizada.')
      onSaved()
    } catch (e) {
      toast.error(userMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">
            {TYPE_LABEL[r.request_type]} · {r.full_name}
          </p>
          <p className="text-sm text-graphite">
            {r.email}
            {r.phone && ` · ${formatPhone(r.phone)}`}
            {r.document_id && ` · Doc. ${r.document_id}`}
          </p>
          <p className="text-xs text-graphite">Recibida el {formatDateTime(r.created_at)}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${overdue ? 'bg-danger-soft text-danger' : 'bg-paper text-graphite'}`}>
          {overdue ? 'Vencida' : 'Responder antes del'} {due.toLocaleDateString('es-CO')}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-line rounded-md bg-paper p-3 text-sm">{r.message}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end">
        <label className="text-xs font-medium text-graphite">
          Estado
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="mt-1 h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink">
            {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-graphite">
          Respuesta o notas
          <input value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} className="mt-1 h-10 w-full rounded-md border border-line px-3 text-sm text-ink" />
        </label>
        <Button onClick={save} loading={saving} variant="outline">Guardar</Button>
      </div>
    </li>
  )
}
