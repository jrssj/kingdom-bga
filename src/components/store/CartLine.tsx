import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { MAX_QTY_PER_LINE, type CartItem } from '../../features/cart/cartLogic'
import { formatCOP } from '../../lib/format'
import { userMessage } from '../../lib/errors'
import { fetchProductBySlug } from '../../services/catalog'
import type { VariantWithAttrs } from '../../types/domain'
import { Icon, CrownMark } from '../ui/Icon'
import { Spinner } from '../ui/Spinner'
import { QuantityStepper } from './QuantityStepper'

export function CartLine({ item, compact = false, onNavigate }: { item: CartItem; compact?: boolean; onNavigate?: () => void }) {
  const cart = useCart()
  const [editing, setEditing] = useState(false)
  const [variants, setVariants] = useState<VariantWithAttrs[] | null>(null)
  const [loadingVariants, setLoadingVariants] = useState(false)
  const [variantError, setVariantError] = useState<string | null>(null)
  const max = Math.min(item.maxStock, MAX_QTY_PER_LINE)
  const unavailable = item.maxStock <= 0

  const startEditing = async () => {
    setEditing(true)
    setVariantError(null)
    if (variants) return
    setLoadingVariants(true)
    try {
      const product = await fetchProductBySlug(item.slug)
      if (!product) {
        setVariantError('Este producto ya no está disponible.')
        return
      }
      setVariants(product.product_variants)
    } catch (e) {
      setVariantError(userMessage(e, 'No pudimos cargar las tallas y colores.'))
    } finally {
      setLoadingVariants(false)
    }
  }

  const onPickVariant = (variantId: string) => {
    const v = variants?.find((x) => x.id === variantId)
    if (!v || v.stock <= 0) return
    cart.changeVariant(item.variantId, {
      ...item,
      variantId: v.id,
      sizeId: v.size.id,
      sizeName: v.size.name,
      colorId: v.color.id,
      colorName: v.color.name,
      colorHex: v.color.hex,
      maxStock: v.stock,
    })
    setEditing(false)
  }

  return (
    <div className="flex gap-4">
      <Link
        to={`/producto/${item.slug}`}
        onClick={onNavigate}
        className={`relative shrink-0 overflow-hidden bg-[#e8e8e4] ${compact ? 'h-28 w-22' : 'h-36 w-28'}`}
      >
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.name} className="size-full object-cover" loading="lazy" width={112} height={144} />
        ) : (
          <span className="flex size-full items-center justify-center text-ink/20">
            <CrownMark size={28} />
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/producto/${item.slug}`} onClick={onNavigate} className="line-clamp-2 font-semibold leading-tight hover:underline">
              {item.name}
            </Link>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-graphite">
              <span className="inline-block size-3 rounded-full ring-1 ring-ink/20" style={{ backgroundColor: item.colorHex }} aria-hidden="true" />
              {item.colorName} · Talla {item.sizeName}
            </p>
          </div>
          <p className="shrink-0 font-bold tabular-nums">{formatCOP(item.unitPrice * item.quantity)}</p>
        </div>

        {item.issue && (
          <p className={`mt-2 flex items-start gap-1.5 text-xs font-medium ${unavailable ? 'text-danger' : 'text-warning'}`} role="status">
            <Icon name="alert" size={14} className="mt-px shrink-0" />
            {item.issue}
          </p>
        )}

        {editing && (
          <div className="mt-3 rounded-md border border-line bg-paper p-3">
            {loadingVariants ? (
              <span className="flex items-center gap-2 text-sm text-graphite">
                <Spinner size={14} /> Cargando opciones…
              </span>
            ) : variantError ? (
              <p className="text-sm text-danger">{variantError}</p>
            ) : (
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Talla y color</span>
                <select
                  className="h-10 w-full rounded-md border border-line bg-white px-2"
                  value={item.variantId}
                  onChange={(e) => onPickVariant(e.target.value)}
                >
                  {variants?.map((v) => (
                    <option key={v.id} value={v.id} disabled={v.stock <= 0 && v.id !== item.variantId}>
                      Talla {v.size.name} · {v.color.name}
                      {v.stock <= 0 ? ' (agotado)' : v.stock <= 3 ? ` (quedan ${v.stock})` : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button type="button" className="mt-2 text-xs font-semibold underline" onClick={() => setEditing(false)}>
              Cerrar
            </button>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          {unavailable ? (
            <span className="text-sm text-graphite">Sin unidades</span>
          ) : (
            <QuantityStepper
              value={item.quantity}
              min={1}
              max={max}
              onChange={(q) => cart.setQuantity(item.variantId, q)}
              label={`Cantidad de ${item.name}`}
              size="sm"
            />
          )}
          <div className="flex items-center gap-1">
            {!editing && (
              <button type="button" onClick={startEditing} className="rounded px-2 py-1 text-xs font-semibold underline-offset-4 hover:underline">
                Cambiar talla/color
              </button>
            )}
            <button
              type="button"
              onClick={() => cart.remove(item.variantId)}
              className="rounded p-1.5 text-graphite hover:bg-ink/5 hover:text-danger"
              aria-label={`Eliminar ${item.name} del carrito`}
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
        </div>
        {!unavailable && item.quantity >= max && max > 0 && (
          <p className="mt-1 text-xs text-graphite">Máximo disponible: {max}</p>
        )}
      </div>
    </div>
  )
}
