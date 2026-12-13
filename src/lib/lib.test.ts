import { describe, expect, it } from 'vitest'
import { readConsent, writeConsent, CONSENT_STORAGE_KEY } from './consent'
import { formatCOP, formatPhone } from './format'
import { safeSearchTerm, slugify } from './text'
import { checkoutSchema } from './validation'
import { buildOrderMessage, buildWhatsAppUrl, isValidWhatsAppNumber } from './whatsapp'

const order = {
  order_number: 'KB-261213-1001',
  created_at: '2026-12-13T20:00:00Z',
  customer_name: 'Ana *Pérez*',
  customer_phone: '573001234567',
  city: 'Bucaramanga',
  address: 'Calle 1 # 2-3',
  neighborhood: 'Cabecera',
  notes: null,
  delivery_label: 'Envío a domicilio',
  items: [{ product_name: 'Camiseta Oversize', size_name: 'M', color_name: 'Negro', quantity: 2, unit_price: 89000, line_total: 178000 }],
  subtotal: 178000,
  total: 178000,
}

describe('mensaje de WhatsApp', () => {
  it('incluye todos los datos del pedido de forma legible', () => {
    const msg = buildOrderMessage(order, 'KINGDOM BGA')
    for (const part of ['KB-261213-1001', 'Ana Pérez', '573001234567', 'Bucaramanga', 'Calle 1 # 2-3', 'Cabecera', 'Camiseta Oversize', 'Talla: M', 'Color: Negro', 'Cantidad: 2', '$\u00a089.000', '$\u00a0178.000']) {
      expect(msg).toContain(part)
    }
    expect(msg).not.toContain('*Pérez*') // el formato de WhatsApp escrito por el cliente se neutraliza
  })

  it('genera una URL wa.me codificada', () => {
    const url = buildWhatsAppUrl('573001234567', 'Hola & más')
    expect(url).toBe('https://wa.me/573001234567?text=Hola%20%26%20m%C3%A1s')
  })

  it('valida números configurados', () => {
    expect(isValidWhatsAppNumber('573001234567')).toBe(true)
    expect(isValidWhatsAppNumber('')).toBe(false)
    expect(isValidWhatsAppNumber('+57 300')).toBe(false)
  })
})

describe('validación del checkout', () => {
  const valid = {
    full_name: 'Ana Pérez',
    phone: '300 123 4567',
    city: 'Bucaramanga',
    address: 'Calle 1 # 2-3',
    neighborhood: '',
    notes: '',
    delivery_method: 'envio-nacional',
    privacy_accepted: true as const,
  }
  it('normaliza el celular colombiano', () => {
    const r = checkoutSchema.safeParse(valid)
    expect(r.success && r.data.phone).toBe('573001234567')
  })
  it('rechaza datos inválidos y la falta de autorización', () => {
    expect(checkoutSchema.safeParse({ ...valid, phone: '123' }).success).toBe(false)
    expect(checkoutSchema.safeParse({ ...valid, full_name: '<b>x</b>' }).success).toBe(false)
    expect(checkoutSchema.safeParse({ ...valid, privacy_accepted: false }).success).toBe(false)
    expect(checkoutSchema.safeParse({ ...valid, delivery_method: '' }).success).toBe(false)
  })
})

describe('utilidades', () => {
  it('formatea pesos y celulares', () => {
    expect(formatCOP(89000)).toBe('$\u00a089.000')
    expect(formatPhone('573001234567')).toBe('+57 300 123 4567')
  })
  it('crea slugs y limpia términos de búsqueda', () => {
    expect(slugify('Camiseta Oversize Ñandú!')).toBe('camiseta-oversize-nandu')
    expect(safeSearchTerm('a%,b(c)*')).toBe('a b c')
  })
})

describe('consentimiento de cookies', () => {
  it('guarda la elección y la recupera; ignora versiones antiguas', () => {
    const mem = new Map<string, string>()
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) }
    expect(readConsent(storage)).toBeNull()
    writeConsent({ analytics: false, marketing: true }, storage)
    expect(readConsent(storage)).toMatchObject({ necessary: true, analytics: false, marketing: true })
    mem.set(CONSENT_STORAGE_KEY, JSON.stringify({ version: 0, analytics: true, marketing: true }))
    expect(readConsent(storage)).toBeNull()
  })
})
