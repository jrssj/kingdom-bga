import { Button } from '../../../components/ui/Button'
import { Icon } from '../../../components/ui/Icon'
import { slugify } from '../../../lib/text'
import type { DeliveryMethod } from '../../../types/domain'

/** Editor de métodos de entrega que el cliente elige en el checkout. */
export function DeliveryMethodsEditor({ value, onChange }: { value: DeliveryMethod[]; onChange: (v: DeliveryMethod[]) => void }) {
  const update = (index: number, patch: Partial<DeliveryMethod>) =>
    onChange(value.map((m, i) => (i === index ? { ...m, ...patch } : m)))

  const add = () => {
    let id = `metodo-${value.length + 1}`
    while (value.some((m) => m.id === id)) id = `${id}-1`
    onChange([...value, { id, label: '', description: '' }])
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Métodos de entrega</p>
      <ul className="space-y-3">
        {value.map((m, i) => (
          <li key={i} className="rounded-md border border-line p-3">
            <div className="flex gap-2">
              <input
                value={m.label}
                maxLength={60}
                placeholder="Nombre, p. ej. Envío a domicilio"
                aria-label={`Nombre del método ${i + 1}`}
                onChange={(e) => update(i, { label: e.target.value, ...(m.label ? {} : { id: slugify(e.target.value) || m.id }) })}
                className="h-9 flex-1 rounded-md border border-line px-3 text-sm"
              />
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                disabled={value.length <= 1}
                className="rounded p-2 text-danger hover:bg-danger-soft disabled:opacity-30"
                aria-label={`Eliminar método ${m.label || i + 1}`}
              >
                <Icon name="trash" size={16} />
              </button>
            </div>
            <input
              value={m.description ?? ''}
              maxLength={160}
              placeholder="Descripción para el cliente"
              aria-label={`Descripción del método ${i + 1}`}
              onChange={(e) => update(i, { description: e.target.value })}
              className="mt-2 h-9 w-full rounded-md border border-line px-3 text-sm"
            />
          </li>
        ))}
      </ul>
      <Button size="sm" variant="outline" className="mt-3" onClick={add} disabled={value.length >= 6}>
        Agregar método
      </Button>
    </div>
  )
}
