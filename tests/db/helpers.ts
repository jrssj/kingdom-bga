import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Database } from '../../src/types/supabase'

const envFile = resolve(import.meta.dirname, '.env.test')
if (existsSync(envFile)) process.loadEnvFile(envFile)

const URL = process.env.SUPABASE_URL ?? ''
const ANON = process.env.SUPABASE_ANON_KEY ?? ''
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''

if (!URL || !ANON || !SERVICE) {
  throw new Error('Faltan SUPABASE_URL, SUPABASE_ANON_KEY o SUPABASE_SERVICE_ROLE_KEY (tests/db/.env.test).')
}

type Client = SupabaseClient<Database>

const opts = (ip?: string) => ({
  auth: { persistSession: false, autoRefreshToken: false },
  global: { headers: { 'x-forwarded-for': ip ?? `10.${rand(255)}.${rand(255)}.${rand(255)}` } },
})
const rand = (n: number) => Math.floor(Math.random() * n)

/** Cliente con privilegios totales: SOLO para preparar datos de prueba. */
export const service: Client = createClient<Database>(URL, SERVICE, opts())

/** Cliente anónimo, como un visitante de la tienda. */
export const anon = (): Client => createClient<Database>(URL, ANON, opts())

export const uid = () => randomUUID().slice(0, 8)

/** Número de celular colombiano aleatorio (evita chocar con el límite por teléfono). */
export const randomPhone = () => `3${String(100000000 + rand(899999999)).padStart(9, '0')}`

/** Crea un usuario con el rol indicado y devuelve un cliente autenticado. */
export async function userWithRole(role: 'customer' | 'staff' | 'admin') {
  const email = `test-${role}-${uid()}@example.test`
  const password = `Pw-${randomUUID()}A1`
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true })
  if (error || !data.user) throw error ?? new Error('No se creó el usuario')
  if (role !== 'customer') {
    const { error: e2 } = await service.from('profiles').update({ role }).eq('id', data.user.id)
    if (e2) throw e2
  }
  const client = createClient<Database>(URL, ANON, opts())
  const { error: e3 } = await client.auth.signInWithPassword({ email, password })
  if (e3) throw e3
  return { client, userId: data.user.id, email }
}

export interface Fixture {
  productId: string
  slug: string
  price: number
  variants: { id: string; sizeName: string; colorName: string; stock: number }[]
}

/** Crea un producto activo con variantes y stock usando el cliente de servicio. */
export async function createProduct(opts: {
  price?: number
  status?: 'draft' | 'active' | 'disabled'
  published_at?: string | null
  stocks?: number[]
} = {}): Promise<Fixture> {
  const suffix = uid()
  const stocks = opts.stocks ?? [5, 1]
  const { data: color, error: ec } = await service
    .from('colors')
    .insert({ name: `Color ${suffix}`, hex: '#112233' })
    .select()
    .single()
  if (ec) throw ec
  const sizes = await Promise.all(
    stocks.map(async (_, i) => {
      const { data, error } = await service.from('sizes').insert({ name: `T${i}-${suffix}`, sort_order: i }).select().single()
      if (error) throw error
      return data
    }),
  )
  const price = opts.price ?? 89000
  const { data: product, error: ep } = await service
    .from('products')
    .insert({
      name: `Prueba ${suffix}`,
      slug: `prueba-${suffix}`,
      price,
      status: opts.status ?? 'active',
      published_at: opts.published_at === undefined ? new Date(Date.now() - 60_000).toISOString() : opts.published_at,
    })
    .select()
    .single()
  if (ep) throw ep
  const variants = []
  for (let i = 0; i < stocks.length; i++) {
    const { data, error } = await service
      .from('product_variants')
      .insert({ product_id: product.id, size_id: sizes[i].id, color_id: color.id, stock: stocks[i] })
      .select()
      .single()
    if (error) throw error
    variants.push({ id: data.id, sizeName: sizes[i].name, colorName: color.name, stock: stocks[i] })
  }
  return { productId: product.id, slug: product.slug, price, variants }
}

export async function stockOf(variantId: string) {
  const { data, error } = await service.from('product_variants').select('stock').eq('id', variantId).single()
  if (error) throw error
  return data.stock
}

export async function setPolicy(policy: 'reserve_on_order' | 'deduct_on_confirm') {
  const { error } = await service.from('store_settings').update({ inventory_policy: policy }).eq('id', 1)
  if (error) throw error
}

export function orderPayload(items: { variant_id: string; quantity: number; unit_price?: number }[], phone = randomPhone()) {
  return {
    p_customer: {
      full_name: 'Cliente de Prueba',
      phone,
      city: 'Bucaramanga',
      address: 'Calle 1 # 2-3',
      neighborhood: 'Centro',
    },
    p_items: items,
    p_delivery_method: 'envio-nacional',
    p_notes: 'Prueba automatizada',
    p_privacy_accepted: true,
  }
}
