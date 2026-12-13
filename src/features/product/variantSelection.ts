/**
 * Lógica de selección de talla y color.
 * Regla: nunca se puede seleccionar una combinación sin unidades disponibles.
 */
export interface SelectableVariant {
  id: string
  stock: number
  is_active: boolean
  size: { id: string; name: string; sort_order: number }
  color: { id: string; name: string; hex: string; sort_order: number }
}

export interface ColorOption {
  id: string
  name: string
  hex: string
  available: boolean
}
export interface SizeOption {
  id: string
  name: string
  available: boolean
  stock: number
  variantId: string | null
}

export function colorOptions(variants: SelectableVariant[]): ColorOption[] {
  const map = new Map<string, ColorOption & { order: number }>()
  for (const v of variants) {
    if (!v.is_active) continue
    const existing = map.get(v.color.id)
    const available = v.stock > 0
    if (existing) existing.available = existing.available || available
    else map.set(v.color.id, { id: v.color.id, name: v.color.name, hex: v.color.hex, available, order: v.color.sort_order })
  }
  return [...map.values()].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)).map(({ order: _o, ...c }) => c)
}

/** Tallas del producto para el color elegido. Las tallas sin stock aparecen deshabilitadas. */
export function sizeOptions(variants: SelectableVariant[], colorId: string | null): SizeOption[] {
  const allSizes = new Map<string, { id: string; name: string; order: number }>()
  for (const v of variants) if (v.is_active) allSizes.set(v.size.id, { id: v.size.id, name: v.size.name, order: v.size.sort_order })
  return [...allSizes.values()]
    .sort((a, b) => a.order - b.order)
    .map((s) => {
      const variant = variants.find((v) => v.is_active && v.size.id === s.id && v.color.id === colorId)
      return {
        id: s.id,
        name: s.name,
        stock: variant?.stock ?? 0,
        available: Boolean(variant && variant.stock > 0),
        variantId: variant?.id ?? null,
      }
    })
}

/** Color inicial: el primero con unidades disponibles. */
export function defaultColor(variants: SelectableVariant[]): string | null {
  const options = colorOptions(variants)
  return (options.find((c) => c.available) ?? options[0])?.id ?? null
}

/** Devuelve la variante si la combinación existe y tiene stock; si no, null. */
export function resolveVariant(variants: SelectableVariant[], colorId: string | null, sizeId: string | null) {
  if (!colorId || !sizeId) return null
  const v = variants.find((x) => x.is_active && x.color.id === colorId && x.size.id === sizeId)
  return v && v.stock > 0 ? v : null
}
