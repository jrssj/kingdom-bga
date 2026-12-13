import { z } from 'zod'
import { normalizePhone } from './text'

/** Celular colombiano (3XX XXX XXXX) o número internacional de 11 a 15 dígitos. */
export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Escribe tu número de celular.')
  .transform(normalizePhone)
  .refine((v) => /^573\d{9}$/.test(v) || /^\d{11,15}$/.test(v), 'Escribe un celular válido, por ejemplo 300 123 4567.')

const text = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, min <= 1 ? `Escribe ${label}.` : `${label[0].toUpperCase()}${label.slice(1)} debe tener al menos ${min} caracteres.`)
    .max(max, `Máximo ${max} caracteres.`)
    .refine((v) => !/[<>]/.test(v), 'No uses los caracteres < ni >.')

export const checkoutSchema = z.object({
  full_name: text('tu nombre completo', 3, 120),
  phone: phoneSchema,
  city: text('tu ciudad', 2, 80),
  address: text('la dirección', 5, 200),
  neighborhood: z.string().trim().max(100, 'Máximo 100 caracteres.').refine((v) => !/[<>]/.test(v), 'No uses < ni >.'),
  notes: z.string().trim().max(500, 'Máximo 500 caracteres.').refine((v) => !/[<>]/.test(v), 'No uses < ni >.'),
  delivery_method: z.string().min(1, 'Selecciona un método de entrega.'),
  privacy_accepted: z.literal(true, { error: 'Debes aceptar el tratamiento de datos para continuar.' }),
})
export type CheckoutForm = z.input<typeof checkoutSchema>

export const dataRequestSchema = z.object({
  request_type: z.enum(['consulta', 'actualizacion', 'rectificacion', 'supresion', 'revocatoria']),
  full_name: text('tu nombre completo', 3, 120),
  document_id: z.string().trim().max(30, 'Máximo 30 caracteres.'),
  email: z.string().trim().toLowerCase().email('Escribe un correo válido.').max(160),
  phone: z
    .string()
    .trim()
    .transform((v) => (v ? normalizePhone(v) : ''))
    .refine((v) => v === '' || /^\d{10,15}$/.test(v), 'Escribe un celular válido.'),
  message: z.string().trim().min(10, 'Describe tu solicitud (mínimo 10 caracteres).').max(2000, 'Máximo 2000 caracteres.'),
})

export const productSchema = z
  .object({
    name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(120),
    slug: z
      .string()
      .trim()
      .min(2, 'La URL es obligatoria.')
      .max(140)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones.'),
    description: z.string().trim().max(5000, 'Máximo 5000 caracteres.'),
    price: z.number({ error: 'Escribe el precio.' }).int('Sin decimales.').min(0, 'El precio no puede ser negativo.').max(100_000_000),
    compare_at_price: z.number().int().min(0).max(100_000_000).nullable(),
    category_id: z.string().uuid().nullable(),
    subcategory_id: z.string().uuid().nullable(),
    status: z.enum(['draft', 'active', 'disabled']),
    is_featured: z.boolean(),
    is_new: z.boolean(),
    is_on_sale: z.boolean(),
    published_at: z.string().nullable(),
    seo_title: z.string().trim().max(70, 'Máximo 70 caracteres.'),
    seo_description: z.string().trim().max(170, 'Máximo 170 caracteres.'),
  })
  .refine((v) => v.compare_at_price === null || v.compare_at_price > v.price, {
    path: ['compare_at_price'],
    message: 'El precio anterior debe ser mayor que el precio actual.',
  })

const optionalUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === '' || /^https?:\/\//.test(v), 'Debe ser un enlace web (https://…)')

export const settingsSchema = z.object({
  store_name: z.string().trim().min(2).max(60),
  tagline: z.string().trim().max(160),
  whatsapp_number: z
    .string()
    .trim()
    .transform((v) => (v ? normalizePhone(v) : ''))
    .refine((v) => v === '' || /^\d{10,15}$/.test(v), 'Escribe el número con indicativo, por ejemplo 573001234567.'),
  instagram_url: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https:\/\/(www\.)?instagram\.com\//.test(v), 'Debe ser un enlace de instagram.com'),
  contact_email: z.string().trim().refine((v) => v === '' || z.string().email().safeParse(v).success, 'Correo no válido.'),
  contact_phone: z.string().trim().max(30),
  contact_address: z.string().trim().max(200),
  business_hours: z.string().trim().max(200),
  announcement_text: z.string().trim().max(160),
  hero_title: z.string().trim().max(80),
  hero_subtitle: z.string().trim().max(200),
  hero_image_url: optionalUrl,
  promo_title: z.string().trim().max(80),
  promo_text: z.string().trim().max(240),
  promo_image_url: optionalUrl,
  promo_link: z.string().trim().max(200).refine((v) => v === '' || /^\/[a-z0-9\-/?=&]*$/i.test(v), 'Debe ser una ruta interna, por ejemplo /ofertas'),
  logo_url: optionalUrl,
  shipping_policy: z.string().trim().max(10000),
  returns_policy: z.string().trim().max(10000),
  inventory_policy: z.enum(['reserve_on_order', 'deduct_on_confirm']),
  low_stock_threshold: z.number().int().min(0).max(1000),
  max_items_per_order: z.number().int().min(1).max(100),
  legal_name: z.string().trim().max(160),
  legal_id: z.string().trim().max(40),
  legal_address: z.string().trim().max(200),
  privacy_email: z.string().trim().refine((v) => v === '' || z.string().email().safeParse(v).success, 'Correo no válido.'),
  privacy_policy_version: z.string().trim().min(1).max(20),
})

/** Devuelve un mapa campo -> primer mensaje de error. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.')
    if (!out[key]) out[key] = issue.message
  }
  return out
}

/** Lleva el foco al primer campo marcado como inválido (después de pintar los errores). */
export function focusFirstInvalid(root: ParentNode = document) {
  requestAnimationFrame(() => {
    const el = root.querySelector<HTMLElement>('[aria-invalid="true"]')
    el?.focus()
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  })
}
