import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { SelectField, TextField } from '../../../components/ui/Field'
import { Modal } from '../../../components/ui/Modal'
import { useToast } from '../../../context/ToastContext'
import { userMessage } from '../../../lib/errors'
import { adjustStock, type InventoryRow } from '../../../services/admin'
import type { MovementType } from '../../../types/domain'

const TYPES: { value: MovementType; label: string }[] = [
  { value: 'restock', label: 'Entrada de mercancía' },
  { value: 'adjustment', label: 'Ajuste manual' },
  { value: 'correction', label: 'Corrección de conteo' },
]

/** Ajuste de stock con motivo obligatorio. El servidor impide cantidades negativas. */
export function AdjustStockModal({ row, onClose, onSaved }: { row: InventoryRow; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const [mode, setMode] = useState<'delta' | 'set'>('delta')
  const [value, setValue] = useState('')
  const [type, setType] = useState<MovementType>('restock')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const n = Number.parseInt(value, 10)
  const result = Number.isFinite(n) ? (mode === 'set' ? n : row.stock + n) : null

  const save = async () => {
    setError(null)
    if (result === null) return setError('Escribe una cantidad.')
    if (result < 0) return setError(`El inventario no puede quedar negativo. Actualmente hay ${row.stock}.`)
    if (reason.trim().length < 3) return setError('Escribe el motivo del ajuste.')
    setSaving(true)
    try {
      await adjustStock(row.id, mode, n, type, reason.trim())
      toast.success(`Stock actualizado: ${row.product.name} (${row.size.name}, ${row.color.name}) ahora tiene ${result}.`)
      onSaved()
    } catch (e) {
      setError(userMessage(e, 'No se pudo ajustar el inventario.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Ajustar inventario"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} loading={saving}>Guardar ajuste</Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm">
          <strong>{row.product.name}</strong>
          <span className="block text-graphite">Talla {row.size.name} · {row.color.name} · Stock actual: <strong className="text-ink">{row.stock}</strong></span>
        </p>
        {error && <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de ajuste">
          {(['delta', 'set'] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
              className={`h-10 rounded-md border text-sm font-semibold ${mode === m ? 'border-ink bg-ink text-white' : 'border-line'}`}>
              {m === 'delta' ? 'Sumar / restar' : 'Fijar cantidad'}
            </button>
          ))}
        </div>
        <TextField
          label={mode === 'delta' ? 'Unidades (usa - para restar)' : 'Nueva cantidad total'}
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(mode === 'delta' ? /[^\d-]/g : /\D/g, '').slice(0, 7))}
          hint={result !== null ? `Quedará en ${result} unidades.` : undefined}
        />
        <SelectField label="Tipo de movimiento" value={type} onChange={(e) => setType(e.target.value as MovementType)}>
          {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </SelectField>
        <TextField label="Motivo" required maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: Llegó pedido del proveedor" />
      </div>
    </Modal>
  )
}
