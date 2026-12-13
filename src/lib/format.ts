const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

/** Formatea un valor entero en pesos colombianos: 89000 -> "$ 89.000" */
export function formatCOP(value: number): string {
  // Espacio no separable: «$» y la cifra nunca se separan en dos líneas.
  return copFormatter.format(Math.round(value)).replace(/\s/g, '\u00a0')
}

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
})
const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeZone: 'America/Bogota' })

export function formatDateTime(value: string | Date): string {
  return dateTimeFormatter.format(typeof value === 'string' ? new Date(value) : value)
}

export function formatDate(value: string | Date): string {
  return dateFormatter.format(typeof value === 'string' ? new Date(value) : value)
}

/** Porcentaje de descuento entre precio anterior y actual. */
export function discountPercent(price: number, compareAt: number | null | undefined): number | null {
  if (!compareAt || compareAt <= price) return null
  return Math.round(((compareAt - price) / compareAt) * 100)
}

/** Muestra un celular de forma legible: 573001234567 -> "+57 300 123 4567" */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (/^57\d{10}$/.test(digits)) {
    return `+57 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
  }
  return digits ? `+${digits}` : ''
}
