import { describe, expect, it } from 'vitest'
import { colorOptions, defaultColor, resolveVariant, sizeOptions, type SelectableVariant } from './variantSelection'

const S = (id: string, order: number) => ({ id, name: id.toUpperCase(), sort_order: order })
const C = (id: string) => ({ id, name: id, hex: '#000000', sort_order: 0 })
const v = (id: string, size: string, color: string, stock: number, order = 0, is_active = true): SelectableVariant => ({
  id,
  stock,
  is_active,
  size: S(size, order),
  color: C(color),
})

const variants = [
  v('a', 's', 'negro', 0, 1),
  v('b', 'm', 'negro', 3, 2),
  v('c', 's', 'blanco', 0, 1),
  v('d', 'm', 'blanco', 0, 2),
  v('e', 'l', 'negro', 5, 3, false),
]

describe('selección de talla y color', () => {
  it('marca como no disponible un color sin stock en ninguna talla', () => {
    expect(colorOptions(variants)).toEqual([
      { id: 'blanco', name: 'blanco', hex: '#000000', available: false },
      { id: 'negro', name: 'negro', hex: '#000000', available: true },
    ])
  })

  it('elige por defecto el primer color con stock', () => {
    expect(defaultColor(variants)).toBe('negro')
  })

  it('deshabilita tallas agotadas e ignora variantes inactivas', () => {
    const sizes = sizeOptions(variants, 'negro')
    expect(sizes.map((s) => [s.id, s.available])).toEqual([
      ['s', false],
      ['m', true],
    ])
  })

  it('no permite resolver una combinación sin stock', () => {
    expect(resolveVariant(variants, 'negro', 's')).toBeNull()
    expect(resolveVariant(variants, 'negro', 'l')).toBeNull()
    expect(resolveVariant(variants, 'negro', 'm')?.id).toBe('b')
  })
})
