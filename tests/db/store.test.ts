import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  anon, createProduct, orderPayload, randomPhone, service, setPolicy, stockOf, uid, userWithRole,
} from './helpers'

type OrderResult = { id: string; order_number: string; subtotal: number; total: number; items: { unit_price: number }[] }

beforeAll(async () => {
  await setPolicy('reserve_on_order')
})
afterAll(async () => {
  await setPolicy('reserve_on_order')
})

describe('Catálogo público y RLS para visitantes', () => {
  it('un visitante ve productos activos pero no borradores ni programados', async () => {
    const active = await createProduct()
    const draft = await createProduct({ status: 'draft' })
    const future = await createProduct({ published_at: new Date(Date.now() + 86_400_000).toISOString() })
    const db = anon()
    const { data } = await db.from('products').select('id').in('id', [active.productId, draft.productId, future.productId])
    expect(data?.map((p) => p.id)).toEqual([active.productId])

    const { data: variants } = await db.from('product_variants').select('id').eq('product_id', draft.productId)
    expect(variants).toEqual([])

    const { data: catalog } = await db.from('catalog_products').select('id,total_stock').eq('id', active.productId).single()
    expect(catalog?.total_stock).toBe(6)
  })

  it('un visitante no puede leer pedidos, clientes, movimientos ni auditoría', async () => {
    const db = anon()
    for (const table of ['orders', 'customers', 'order_items', 'inventory_movements', 'audit_log', 'data_requests', 'profiles'] as const) {
      const { data, error } = await db.from(table).select('*').limit(1)
      expect(error, `tabla ${table}`).not.toBeNull()
      expect(data).toBeNull()
    }
  })

  it('un visitante no puede crear, editar ni borrar productos o configuración', async () => {
    const db = anon()
    const fx = await createProduct()
    const ins = await db.from('products').insert({ name: 'Hack', slug: `hack-${uid()}`, price: 1 })
    expect(ins.error).not.toBeNull()
    await db.from('products').update({ price: 1 }).eq('id', fx.productId)
    const { data } = await service.from('products').select('price').eq('id', fx.productId).single()
    expect(data?.price).toBe(fx.price)
    const upd = await db.from('store_settings').update({ whatsapp_number: '573000000000' }).eq('id', 1)
    expect(upd.error).not.toBeNull()
    const stock = await db.from('product_variants').update({ stock: 999 }).eq('id', fx.variants[0].id)
    expect(stock.error).not.toBeNull()
    expect(await stockOf(fx.variants[0].id)).toBe(5)
  })

  it('un visitante sí puede leer la configuración pública de la tienda', async () => {
    const { data, error } = await anon().from('store_settings').select('store_name,instagram_url').single()
    expect(error).toBeNull()
    expect(data?.store_name).toBeTruthy()
  })

  it('un visitante no puede ejecutar funciones administrativas', async () => {
    const db = anon()
    const r1 = await db.rpc('admin_dashboard_stats')
    expect(r1.error).not.toBeNull()
    const fx = await createProduct()
    const r2 = await db.rpc('admin_adjust_stock', { p_variant_id: fx.variants[0].id, p_mode: 'set', p_value: 100 })
    expect(r2.error).not.toBeNull()
    expect(await stockOf(fx.variants[0].id)).toBe(5)
  })
})

describe('Creación de pedidos (create_order)', () => {
  it('crea el pedido con precios del servidor y reserva stock (política reserve_on_order)', async () => {
    const fx = await createProduct({ price: 120000, stocks: [5] })
    const { data, error } = await anon().rpc(
      'create_order',
      orderPayload([{ variant_id: fx.variants[0].id, quantity: 2, unit_price: 1 }]),
    )
    expect(error).toBeNull()
    const order = data as unknown as OrderResult
    expect(order.order_number).toMatch(/^KB-\d{6}-\d+$/)
    expect(order.items[0].unit_price).toBe(120000) // el precio enviado por el cliente se ignora
    expect(order.total).toBe(240000)
    expect(await stockOf(fx.variants[0].id)).toBe(3)

    const { data: saved } = await service.from('orders').select('status,stock_committed,total').eq('id', order.id).single()
    expect(saved).toMatchObject({ status: 'pending', stock_committed: true, total: 240000 })

    const { data: moves } = await service.from('inventory_movements').select('*').eq('order_id', order.id)
    expect(moves).toHaveLength(1)
    expect(moves?.[0]).toMatchObject({ movement_type: 'order_reserve', quantity_change: -2, stock_before: 5, stock_after: 3 })
  })

  it('agrupa líneas repetidas de la misma variante', async () => {
    const fx = await createProduct({ stocks: [5] })
    const v = fx.variants[0].id
    const { data, error } = await anon().rpc('create_order', orderPayload([{ variant_id: v, quantity: 1 }, { variant_id: v, quantity: 2 }]))
    expect(error).toBeNull()
    expect((data as unknown as OrderResult).items).toHaveLength(1)
    expect(await stockOf(v)).toBe(2)
  })

  it('rechaza pedidos sin stock suficiente sin modificar inventario', async () => {
    const fx = await createProduct({ stocks: [2, 0] })
    const r1 = await anon().rpc('create_order', orderPayload([{ variant_id: fx.variants[0].id, quantity: 3 }]))
    expect(r1.error?.code).toBe('P0001')
    expect(r1.error?.message).toMatch(/Solo quedan 2/)
    const r2 = await anon().rpc('create_order', orderPayload([{ variant_id: fx.variants[1].id, quantity: 1 }]))
    expect(r2.error?.message).toMatch(/se agotó/)
    expect(await stockOf(fx.variants[0].id)).toBe(2)
  })

  it('una falla en una línea revierte todo el pedido (atomicidad)', async () => {
    const fx = await createProduct({ stocks: [5, 1] })
    const r = await anon().rpc(
      'create_order',
      orderPayload([{ variant_id: fx.variants[0].id, quantity: 2 }, { variant_id: fx.variants[1].id, quantity: 4 }]),
    )
    expect(r.error).not.toBeNull()
    expect(await stockOf(fx.variants[0].id)).toBe(5)
    expect(await stockOf(fx.variants[1].id)).toBe(1)
  })

  it('rechaza productos no publicados o variantes desactivadas', async () => {
    const draft = await createProduct({ status: 'draft' })
    const r = await anon().rpc('create_order', orderPayload([{ variant_id: draft.variants[0].id, quantity: 1 }]))
    expect(r.error?.message).toMatch(/ya no está disponible/)

    const fx = await createProduct()
    await service.from('product_variants').update({ is_active: false }).eq('id', fx.variants[0].id)
    const r2 = await anon().rpc('create_order', orderPayload([{ variant_id: fx.variants[0].id, quantity: 1 }]))
    expect(r2.error?.message).toMatch(/ya no está disponible/)
  })

  it('valida datos del cliente, cantidades y consentimiento', async () => {
    const fx = await createProduct()
    const v = fx.variants[0].id
    const db = anon()
    const noConsent = { ...orderPayload([{ variant_id: v, quantity: 1 }]), p_privacy_accepted: false }
    expect((await db.rpc('create_order', noConsent)).error?.message).toMatch(/tratamiento de datos/)

    const badPhone = orderPayload([{ variant_id: v, quantity: 1 }], '123')
    expect((await db.rpc('create_order', badPhone)).error?.message).toMatch(/celular/)

    expect((await db.rpc('create_order', orderPayload([{ variant_id: v, quantity: 0 }]))).error?.message).toMatch(/entre 1 y 20/)
    expect((await db.rpc('create_order', orderPayload([{ variant_id: v, quantity: 50 }]))).error?.message).toMatch(/entre 1 y 20/)
    expect((await db.rpc('create_order', orderPayload([]))).error?.message).toMatch(/vacío/)

    const garbage = { ...orderPayload([]), p_items: [{ variant_id: 'no-es-uuid', quantity: 'x' }] }
    expect((await db.rpc('create_order', garbage)).error?.message).toMatch(/no válidos/)

    const badDelivery = { ...orderPayload([{ variant_id: v, quantity: 1 }]), p_delivery_method: 'inventado' }
    expect((await db.rpc('create_order', badDelivery)).error?.message).toMatch(/método de entrega/)
    expect(await stockOf(v)).toBe(5)
  })

  it('limpia HTML y caracteres de control de los datos del cliente', async () => {
    const fx = await createProduct()
    const payload = orderPayload([{ variant_id: fx.variants[0].id, quantity: 1 }])
    payload.p_customer.full_name = '<script>alert(1)</script> Ana'
    const { data, error } = await anon().rpc('create_order', payload)
    expect(error).toBeNull()
    const { data: saved } = await service.from('orders').select('customer_name').eq('id', (data as unknown as OrderResult).id).single()
    expect(saved?.customer_name).not.toMatch(/[<>]/)
  })

  it('dos pedidos simultáneos por la última unidad: solo uno se aprueba', async () => {
    const fx = await createProduct({ stocks: [1] })
    const v = fx.variants[0].id
    const results = await Promise.all(
      Array.from({ length: 5 }, () => anon().rpc('create_order', orderPayload([{ variant_id: v, quantity: 1 }]))),
    )
    expect(results.filter((r) => !r.error)).toHaveLength(1)
    expect(await stockOf(v)).toBe(0)
  })

  it('limita la cantidad de pedidos por celular (control de solicitudes)', async () => {
    const fx = await createProduct({ stocks: [50] })
    const phone = randomPhone()
    const db = anon()
    const results = []
    for (let i = 0; i < 6; i++) {
      results.push(await db.rpc('create_order', orderPayload([{ variant_id: fx.variants[0].id, quantity: 1 }], phone)))
    }
    expect(results.slice(0, 5).every((r) => !r.error)).toBe(true)
    expect(results[5].error?.message).toMatch(/demasiadas solicitudes/)
  })
})

describe('Gestión de pedidos e inventario por el administrador', () => {
  it('cancelar un pedido devuelve el stock y registra el historial', async () => {
    const { client: staff } = await userWithRole('staff')
    const fx = await createProduct({ stocks: [4] })
    const v = fx.variants[0].id
    const { data } = await anon().rpc('create_order', orderPayload([{ variant_id: v, quantity: 3 }]))
    const order = data as unknown as OrderResult
    expect(await stockOf(v)).toBe(1)

    const { error } = await staff.rpc('admin_update_order_status', { p_order_id: order.id, p_status: 'cancelled', p_note: 'Cliente desistió' })
    expect(error).toBeNull()
    expect(await stockOf(v)).toBe(4)

    const { data: history } = await staff.from('order_status_history').select('from_status,to_status').eq('order_id', order.id).order('created_at')
    expect(history).toEqual([{ from_status: null, to_status: 'pending' }, { from_status: 'pending', to_status: 'cancelled' }])

    const again = await staff.rpc('admin_update_order_status', { p_order_id: order.id, p_status: 'confirmed' })
    expect(again.error?.message).toMatch(/ya no puede cambiar/)
  })

  it('confirmar cuenta como venta (más vendidos) y no descuenta dos veces', async () => {
    const { client: staff } = await userWithRole('staff')
    const fx = await createProduct({ stocks: [10] })
    const v = fx.variants[0].id
    const { data } = await anon().rpc('create_order', orderPayload([{ variant_id: v, quantity: 2 }]))
    const order = data as unknown as OrderResult
    await staff.rpc('admin_update_order_status', { p_order_id: order.id, p_status: 'contacted' })
    await staff.rpc('admin_update_order_status', { p_order_id: order.id, p_status: 'confirmed' })
    await staff.rpc('admin_update_order_status', { p_order_id: order.id, p_status: 'shipped' })
    expect(await stockOf(v)).toBe(8)
    const { data: p } = await service.from('products').select('sales_count').eq('id', fx.productId).single()
    expect(p?.sales_count).toBe(2)
  })

  it('política deduct_on_confirm: el stock se descuenta solo al confirmar', async () => {
    await setPolicy('deduct_on_confirm')
    try {
      const { client: staff } = await userWithRole('staff')
      const fx = await createProduct({ stocks: [3] })
      const v = fx.variants[0].id
      const r1 = await anon().rpc('create_order', orderPayload([{ variant_id: v, quantity: 2 }]))
      const r2 = await anon().rpc('create_order', orderPayload([{ variant_id: v, quantity: 2 }]))
      expect(r1.error).toBeNull()
      expect(r2.error).toBeNull()
      expect(await stockOf(v)).toBe(3)

      const ok = await staff.rpc('admin_update_order_status', { p_order_id: (r1.data as unknown as OrderResult).id, p_status: 'confirmed' })
      expect(ok.error).toBeNull()
      expect(await stockOf(v)).toBe(1)

      // El segundo pedido ya no puede confirmarse: no hay unidades suficientes.
      const fail = await staff.rpc('admin_update_order_status', { p_order_id: (r2.data as unknown as OrderResult).id, p_status: 'confirmed' })
      expect(fail.error?.message).toMatch(/Stock insuficiente/)
      expect(await stockOf(v)).toBe(1)

      // Cancelar un pedido nunca confirmado no devuelve stock que no se descontó.
      await staff.rpc('admin_update_order_status', { p_order_id: (r2.data as unknown as OrderResult).id, p_status: 'cancelled' })
      expect(await stockOf(v)).toBe(1)
    } finally {
      await setPolicy('reserve_on_order')
    }
  })

  it('ajustes manuales de stock: registra movimiento e impide negativos', async () => {
    const { client: staff } = await userWithRole('staff')
    const fx = await createProduct({ stocks: [5] })
    const v = fx.variants[0].id
    const r1 = await staff.rpc('admin_adjust_stock', { p_variant_id: v, p_mode: 'delta', p_value: 10, p_type: 'restock', p_reason: 'Llegó mercancía' })
    expect(r1.error).toBeNull()
    expect(await stockOf(v)).toBe(15)
    const r2 = await staff.rpc('admin_adjust_stock', { p_variant_id: v, p_mode: 'delta', p_value: -20 })
    expect(r2.error?.message).toMatch(/negativo/)
    const r3 = await staff.from('product_variants').update({ stock: -1 }).eq('id', v)
    expect(r3.error).not.toBeNull()
    expect(await stockOf(v)).toBe(15)

    const { data: moves } = await staff.from('inventory_movements').select('movement_type,quantity_change,reason').eq('variant_id', v).order('created_at')
    expect(moves).toEqual([
      { movement_type: 'initial', quantity_change: 5, reason: null },
      { movement_type: 'restock', quantity_change: 10, reason: 'Llegó mercancía' },
    ])
  })
})

describe('Roles y permisos', () => {
  it('un usuario sin rol de personal no accede a datos ni funciones administrativas', async () => {
    const { client, userId } = await userWithRole('customer')
    expect((await client.rpc('admin_dashboard_stats')).error).not.toBeNull()
    const { data: orders } = await client.from('orders').select('id').limit(1)
    expect(orders).toEqual([])
    const ins = await client.from('products').insert({ name: 'No', slug: `no-${uid()}`, price: 1 })
    expect(ins.error).not.toBeNull()
    // No puede autoasignarse el rol de administrador
    await client.from('profiles').update({ role: 'admin' }).eq('id', userId)
    const { data: profile } = await service.from('profiles').select('role').eq('id', userId).single()
    expect(profile?.role).toBe('customer')
  })

  it('staff gestiona catálogo pero solo admin cambia configuración y elimina productos', async () => {
    const { client: staff } = await userWithRole('staff')
    const { client: admin } = await userWithRole('admin')
    const slug = `staff-${uid()}`
    const created = await staff.from('products').insert({ name: 'Creado por staff', slug, price: 50000 }).select().single()
    expect(created.error).toBeNull()

    const s1 = await staff.from('store_settings').update({ announcement_text: 'staff' }).eq('id', 1).select()
    expect(s1.data ?? []).toEqual([])

    const del1 = await staff.from('products').delete().eq('id', created.data!.id).select()
    expect(del1.data ?? []).toEqual([])
    const del2 = await admin.from('products').delete().eq('id', created.data!.id).select()
    expect(del2.data).toHaveLength(1)

    const { data: stats, error } = await staff.rpc('admin_dashboard_stats')
    expect(error).toBeNull()
    expect(stats).toHaveProperty('orders_total')
  })

  it('no se puede quitar el rol al último administrador', async () => {
    const { data: admins } = await service.from('profiles').select('id').eq('role', 'admin')
    // Deja un único admin y comprueba que no puede degradarse
    const { userId } = await userWithRole('admin')
    const others = (admins ?? []).map((a) => a.id)
    if (others.length) await service.from('profiles').update({ role: 'staff' }).in('id', others)
    const r = await service.from('profiles').update({ role: 'staff' }).eq('id', userId)
    expect(r.error?.message).toMatch(/último administrador/)
  })

  it('los cambios de precio quedan en la auditoría', async () => {
    const { client: staff } = await userWithRole('staff')
    const fx = await createProduct({ price: 100000 })
    await staff.from('products').update({ price: 90000 }).eq('id', fx.productId)
    const { data } = await staff.from('audit_log').select('action,changes').eq('record_id', fx.productId).eq('action', 'update')
    expect(data?.[0].changes).toMatchObject({ price: [100000, 90000] })
  })
})

describe('Habeas data', () => {
  it('un visitante envía una solicitud y solo el admin la puede leer', async () => {
    const email = `titular-${uid()}@example.test`
    const r = await anon().rpc('submit_data_request', {
      p_type: 'supresion', p_full_name: 'Titular Prueba', p_email: email, p_message: 'Quiero eliminar mis datos personales.',
    })
    expect(r.error).toBeNull()
    const { client: staff } = await userWithRole('staff')
    expect((await staff.from('data_requests').select('id').eq('email', email)).data).toEqual([])
    const { client: admin } = await userWithRole('admin')
    expect((await admin.from('data_requests').select('id').eq('email', email)).data).toHaveLength(1)
  })
})

describe('Almacenamiento de imágenes', () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  )

  it('un visitante no puede subir archivos', async () => {
    const r = await anon().storage.from('product-images').upload(`test/${uid()}.png`, png, { contentType: 'image/png' })
    expect(r.error).not.toBeNull()
  })

  it('el personal sube imágenes válidas, pero no SVG ni archivos demasiado grandes', async () => {
    const { client: staff } = await userWithRole('staff')
    const ok = await staff.storage.from('product-images').upload(`test/${uid()}.png`, png, { contentType: 'image/png' })
    expect(ok.error).toBeNull()
    const svg = await staff.storage
      .from('product-images')
      .upload(`test/${uid()}.svg`, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), {
        contentType: 'image/svg+xml',
      })
    expect(svg.error).not.toBeNull()
    const big = await staff.storage
      .from('product-images')
      .upload(`test/${uid()}.png`, Buffer.alloc(6 * 1024 * 1024), { contentType: 'image/png' })
    expect(big.error).not.toBeNull()
  })

  it('staff no puede modificar los recursos de la tienda (solo admin)', async () => {
    const { client: staff } = await userWithRole('staff')
    const r = await staff.storage.from('store-assets').upload(`logo-${uid()}.png`, png, { contentType: 'image/png' })
    expect(r.error).not.toBeNull()
    const { client: admin } = await userWithRole('admin')
    const r2 = await admin.storage.from('store-assets').upload(`logo-${uid()}.png`, png, { contentType: 'image/png' })
    expect(r2.error).toBeNull()
  })
})
