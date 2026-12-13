import { useState, type FormEvent } from 'react'
import { Card, ErrorBox, PageHeader } from '../../components/admin/AdminUI'
import { Button } from '../../components/ui/Button'
import { Icon } from '../../components/ui/Icon'
import { useToast } from '../../context/ToastContext'
import { useAsync } from '../../hooks/useAsync'
import { userMessage } from '../../lib/errors'
import { deleteColor, deleteSize, listColors, listSizes, saveColor, saveSize } from '../../services/admin'

/** Tallas y colores que se usan para crear variantes de productos. */
export default function AttributesPage() {
  const sizes = useAsync(listSizes, [])
  const colors = useAsync(listColors, [])
  const toast = useToast()
  const [sizeName, setSizeName] = useState('')
  const [colorName, setColorName] = useState('')
  const [colorHex, setColorHex] = useState('#000000')
  const [busy, setBusy] = useState(false)

  const run = async (fn: () => Promise<unknown>, ok: string, reload: () => void) => {
    setBusy(true)
    try {
      await fn()
      toast.success(ok)
      reload()
      return true
    } catch (e) {
      toast.error(userMessage(e, 'No se pudo completar la acción. Si está en uso por productos, quítala primero de ellos.'))
      return false
    } finally {
      setBusy(false)
    }
  }

  const addSize = async (e: FormEvent) => {
    e.preventDefault()
    const name = sizeName.trim().toUpperCase()
    if (!name) return
    const order = (sizes.data?.length ?? 0) * 10
    if (await run(() => saveSize({ name, sort_order: order }), `Talla ${name} creada.`, sizes.reload)) setSizeName('')
  }

  const addColor = async (e: FormEvent) => {
    e.preventDefault()
    const name = colorName.trim()
    if (!name || !/^#[0-9a-f]{6}$/i.test(colorHex)) return
    const order = (colors.data?.length ?? 0) * 10
    if (await run(() => saveColor({ name, hex: colorHex, sort_order: order }), `Color ${name} creado.`, colors.reload)) setColorName('')
  }

  const moveSize = (index: number, d: -1 | 1) => {
    const list = sizes.data ?? []
    const a = list[index]
    const b = list[index + d]
    if (!a || !b) return
    run(
      async () => {
        await saveSize({ name: a.name, sort_order: b.sort_order === a.sort_order ? a.sort_order + d : b.sort_order }, a.id)
        await saveSize({ name: b.name, sort_order: a.sort_order }, b.id)
      },
      'Orden actualizado.',
      sizes.reload,
    )
  }

  return (
    <>
      <PageHeader title="Tallas y colores" description="Créalos una vez y úsalos en todos los productos." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Tallas">
          {sizes.error ? (
            <ErrorBox message={userMessage(sizes.error)} onRetry={sizes.reload} />
          ) : (
            <>
              <form onSubmit={addSize} className="mb-5 flex gap-2">
                <input value={sizeName} onChange={(e) => setSizeName(e.target.value.slice(0, 20))} placeholder="Ej.: S, M, L, XL, 32" aria-label="Nueva talla" className="h-10 flex-1 rounded-md border border-line px-3 text-sm" />
                <Button type="submit" disabled={busy || !sizeName.trim()}>Agregar</Button>
              </form>
              <ul className="divide-y divide-line">
                {(sizes.data ?? []).map((s, i, list) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5">
                    <span className="font-semibold">{s.name}</span>
                    <span className="flex items-center gap-1">
                      <button type="button" onClick={() => moveSize(i, -1)} disabled={i === 0 || busy} className="rounded p-1.5 hover:bg-ink/5 disabled:opacity-30" aria-label={`Subir talla ${s.name}`}>
                        <Icon name="arrowUp" size={16} />
                      </button>
                      <button type="button" onClick={() => moveSize(i, 1)} disabled={i === list.length - 1 || busy} className="rounded p-1.5 hover:bg-ink/5 disabled:opacity-30" aria-label={`Bajar talla ${s.name}`}>
                        <Icon name="arrowDown" size={16} />
                      </button>
                      <button type="button" onClick={() => run(() => deleteSize(s.id), `Talla ${s.name} eliminada.`, sizes.reload)} disabled={busy} className="rounded p-1.5 text-danger hover:bg-danger-soft" aria-label={`Eliminar talla ${s.name}`}>
                        <Icon name="trash" size={16} />
                      </button>
                    </span>
                  </li>
                ))}
                {!sizes.loading && !sizes.data?.length && <li className="py-3 text-sm text-graphite">Aún no hay tallas.</li>}
              </ul>
            </>
          )}
        </Card>

        <Card title="Colores">
          {colors.error ? (
            <ErrorBox message={userMessage(colors.error)} onRetry={colors.reload} />
          ) : (
            <>
              <form onSubmit={addColor} className="mb-5 flex gap-2">
                <input type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} aria-label="Tono del color" className="h-10 w-12 cursor-pointer rounded-md border border-line p-1" />
                <input value={colorName} onChange={(e) => setColorName(e.target.value.slice(0, 40))} placeholder="Ej.: Negro, Hueso, Azul real" aria-label="Nombre del color" className="h-10 flex-1 rounded-md border border-line px-3 text-sm" />
                <Button type="submit" disabled={busy || !colorName.trim()}>Agregar</Button>
              </form>
              <ul className="divide-y divide-line">
                {(colors.data ?? []).map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2.5">
                    <span className="flex items-center gap-3">
                      <span className="size-6 rounded-full ring-1 ring-black/15" style={{ backgroundColor: c.hex }} />
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs text-graphite uppercase">{c.hex}</span>
                    </span>
                    <button type="button" onClick={() => run(() => deleteColor(c.id), `Color ${c.name} eliminado.`, colors.reload)} disabled={busy} className="rounded p-1.5 text-danger hover:bg-danger-soft" aria-label={`Eliminar color ${c.name}`}>
                      <Icon name="trash" size={16} />
                    </button>
                  </li>
                ))}
                {!colors.loading && !colors.data?.length && <li className="py-3 text-sm text-graphite">Aún no hay colores.</li>}
              </ul>
            </>
          )}
        </Card>
      </div>
    </>
  )
}
