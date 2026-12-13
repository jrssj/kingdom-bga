import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { MAX_QTY_PER_LINE, type CartItem } from '../../features/cart/cartLogic'
import { formatCOP } from '../../lib/format'
import { userMessage } from '../../lib/errors'
import { fetchProductBySlug } from '../../services/catalog'
import type { VariantWithAttrs } from '../../types/domain'
import { Icon } from '../ui/Icon'
import { Spinner } from '../ui/Spinner'
import { QuantityStepper } from './QuantityStepper'
import { useCartValueMotion } from './useCartValueMotion'
import './store-interface.css'

export function CartItems({
  items,
  compact = false,
  onNavigate,
  focusFallback,
}: {
  items: CartItem[]
  compact?: boolean
  onNavigate?: () => void
  focusFallback: RefObject<HTMLElement | null>
}) {
  const list = useRef<HTMLUListElement>(null)
  const pending = useRef<{ top: Map<string, number>; focusId: string | undefined } | null>(null)

  const rememberLayout = (focusId: string | undefined) => {
    const top = new Map<string, number>()
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      list.current?.querySelectorAll<HTMLElement>('[data-cart-line]').forEach((row) => {
        const id = row.dataset.cartLine
        if (id) top.set(id, row.getBoundingClientRect().top)
      })
    }
    pending.current = { top, focusId }
  }

  useLayoutEffect(() => {
    const previous = pending.current
    if (!previous) return
    pending.current = null
    const rows = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-cart-line]') ?? [])
    const target = rows.find((row) => row.dataset.cartLine === previous.focusId)
    const nextFocus = target?.querySelector<HTMLElement>('[data-cart-line-title]')
    if (nextFocus) nextFocus.focus({ preventScroll: true })
    else focusFallback.current?.focus()

    if (!previous.top.size || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animations: Animation[] = []
    const movements = rows.map((row) => {
      const oldTop = previous.top.get(row.dataset.cartLine ?? '')
      return { row, distance: oldTop == null ? 0 : oldTop - row.getBoundingClientRect().top }
    })

    movements.forEach(({ row, distance }) => {
      if (Math.abs(distance) < 1 || !row.animate) return
      animations.push(row.animate(
        [{ transform: 'translateY(' + distance + 'px)' }, { transform: 'none' }],
        { duration: 250, easing: 'cubic-bezier(.2,.8,.2,1)' },
      ))
    })
    return () => animations.forEach((animation) => animation.cancel())
  }, [items, focusFallback])

  return (
    <ul ref={list} className="store-cart-lines" aria-label="Prendas en el carrito" hidden={!items.length}>
      {items.map((item, index) => (
        <li key={item.variantId} data-cart-line={item.variantId} style={{ '--cart-line-index': Math.min(index, 5) } as CSSProperties}>
          <CartLine
            item={item}
            compact={compact}
            onNavigate={onNavigate}
            onChangeLine={(replacement) => rememberLayout(replacement ?? (items[index + 1] ?? items[index - 1])?.variantId)}
          />
        </li>
      ))}
    </ul>
  )
}

function CartLine({
  item,
  compact,
  onNavigate,
  onChangeLine,
}: {
  item: CartItem
  compact: boolean
  onNavigate?: () => void
  onChangeLine: (replacement?: string) => void
}) {
  const cart = useCart()
  const [editing, setEditing] = useState(false)
  const [variants, setVariants] = useState<VariantWithAttrs[] | null>(null)
  const [loadingVariants, setLoadingVariants] = useState(false)
  const [variantError, setVariantError] = useState<string | null>(null)
  const pickerId = useId()
  const lineTotal = item.unitPrice * item.quantity
  const amount = useCartValueMotion<HTMLSpanElement>(lineTotal)
  const max = Math.min(item.maxStock, MAX_QTY_PER_LINE)
  const unavailable = item.maxStock <= 0
  const productPath = '/producto/' + item.slug

  const toggleEditing = async () => {
    setEditing(!editing)
    if (editing || variants || loadingVariants) return
    setVariantError(null)
    setLoadingVariants(true)
    try {
      const product = await fetchProductBySlug(item.slug)
      if (!product) {
        setVariantError('Este producto ya no está disponible.')
        return
      }
      setVariants(product.product_variants)
    } catch (error) {
      setVariantError(userMessage(error, 'No pudimos cargar las tallas y colores.'))
    } finally {
      setLoadingVariants(false)
    }
  }

  const onPickVariant = (variantId: string) => {
    const variant = variants?.find((option) => option.id === variantId)
    if (!variant || variant.stock <= 0 || variant.id === item.variantId) return
    onChangeLine(variant.id)
    cart.changeVariant(item.variantId, {
      ...item,
      variantId: variant.id,
      sizeId: variant.size.id,
      sizeName: variant.size.name,
      colorId: variant.color.id,
      colorName: variant.color.name,
      colorHex: variant.color.hex,
      maxStock: variant.stock,
    })
    setEditing(false)
  }

  return (
    <div className="store-cart-line" data-compact={compact || undefined}>
      <Link to={productPath} onClick={onNavigate} className="store-cart-line__image" aria-label={'Ver ' + item.name}>
        {item.imageUrl ? (
          <img src={item.imageUrl} alt="" loading="lazy" width={112} height={144} />
        ) : (
          <span aria-hidden="true"><Icon name="image" size={24} /></span>
        )}
      </Link>
      <div className="min-w-0">
        <div className="store-cart-line__meta">
          <div className="min-w-0">
            <Link to={productPath} onClick={onNavigate} data-cart-line-title className="store-cart-line__title">{item.name}</Link>
            <p className="mt-1.5 flex items-center gap-1.5 break-words text-sm text-graphite">
              <span className="inline-block size-3 shrink-0 rounded-full ring-1 ring-ink/20" style={{ backgroundColor: item.colorHex }} aria-hidden="true" />
              <span>{item.colorName} · Talla {item.sizeName}</span>
            </p>
          </div>
          <span ref={amount} className="store-cart-total font-bold">{formatCOP(lineTotal)}</span>
        </div>
        {item.issue && (
          <p className={'mt-2 flex items-start gap-1.5 text-xs font-medium ' + (unavailable ? 'text-danger' : 'text-warning')} role="status">
            <Icon name="alert" size={14} className="mt-px shrink-0" />
            {item.issue}
          </p>
        )}

        <div className="store-cart-line__actions">
          {unavailable ? <span className="text-sm text-graphite">Sin unidades</span> : (
            <QuantityStepper
              value={item.quantity}
              min={1}
              max={max}
              onChange={(quantity) => cart.setQuantity(item.variantId, quantity)}
              label={'Cantidad de ' + item.name}
              size="sm"
              motion
            />
          )}
          <div className="flex items-center">
            <button
              type="button"
              onClick={toggleEditing}
              className="store-text-link px-1.5"
              aria-controls={pickerId}
              aria-expanded={editing}
            >
              {editing ? 'Cerrar opciones' : 'Cambiar talla/color'}
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeLine()
                cart.remove(item.variantId)
              }}
              className="store-cart-line__remove"
              aria-label={'Eliminar ' + item.name + ' del carrito'}
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
        </div>

        <div id={pickerId} hidden={!editing} className="store-cart-line__edit-picker">
          {loadingVariants ? (
            <span className="flex items-center gap-2 text-sm text-graphite" role="status">
              <Spinner size={14} /> Cargando opciones…
            </span>
          ) : variantError ? (
            <p className="text-sm text-danger" role="status">{variantError}</p>
          ) : (
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Talla y color</span>
              <select
                className="h-11 w-full border border-ink bg-white px-2"
                value={item.variantId}
                onChange={(event) => onPickVariant(event.target.value)}
              >
                {variants?.map((variant) => (
                  <option key={variant.id} value={variant.id} disabled={variant.stock <= 0 && variant.id !== item.variantId}>
                    Talla {variant.size.name} · {variant.color.name}
                    {variant.stock <= 0 ? ' (agotado)' : variant.stock <= 3 ? ' (quedan ' + variant.stock + ')' : ''}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {!unavailable && item.quantity >= max && max > 0 && (
          <p className="mt-1 text-xs text-graphite">Máximo disponible: {max}</p>
        )}
      </div>
    </div>
  )
}
