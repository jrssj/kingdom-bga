import { getSupabase } from '../lib/supabase'
import { cleanMultiline, cleanText } from '../lib/text'
import type { CheckoutForm } from '../lib/validation'
import type { CreatedOrder, DeliveryMethod, Enum, StoreSettings } from '../types/domain'
import type { CartItem } from '../features/cart/cartLogic'

export async function fetchStoreSettings(): Promise<StoreSettings> {
  const { data, error } = await getSupabase().from('store_settings').select('*').eq('id', 1).single()
  if (error) throw error
  const methods = Array.isArray(data.delivery_methods) ? (data.delivery_methods as unknown as DeliveryMethod[]) : []
  return { ...data, delivery_methods: methods.filter((m) => m && typeof m.id === 'string' && typeof m.label === 'string') }
}

/**
 * Crea el pedido en la base de datos. El servidor valida stock, recalcula precios
 * y devuelve el pedido con su identificador único. Solo después se abre WhatsApp.
 */
export async function createOrder(form: CheckoutForm & { phone: string }, items: CartItem[]): Promise<CreatedOrder> {
  const { data, error } = await getSupabase().rpc('create_order', {
    p_customer: {
      full_name: cleanText(form.full_name, 120),
      phone: form.phone,
      city: cleanText(form.city, 80),
      address: cleanText(form.address, 200),
      neighborhood: cleanText(form.neighborhood ?? '', 100),
    },
    p_items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    p_delivery_method: form.delivery_method,
    p_notes: cleanMultiline(form.notes ?? '', 500),
    p_privacy_accepted: form.privacy_accepted === true,
  })
  if (error) throw error
  return data as unknown as CreatedOrder
}

export async function submitDataRequest(input: {
  request_type: Enum<'data_request_type'>
  full_name: string
  document_id: string
  email: string
  phone: string
  message: string
}) {
  const { error } = await getSupabase().rpc('submit_data_request', {
    p_type: input.request_type,
    p_full_name: cleanText(input.full_name, 120),
    p_email: input.email,
    p_message: cleanMultiline(input.message, 2000),
    p_document_id: cleanText(input.document_id, 30) || undefined,
    p_phone: input.phone || undefined,
  })
  if (error) throw error
}
