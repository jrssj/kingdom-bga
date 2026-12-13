-- =============================================================================
-- KINGDOM BGA — Lógica de negocio en el servidor (RPC)
--
-- Todas las funciones son SECURITY DEFINER con search_path vacío, validan sus
-- entradas y, cuando corresponde, el rol del usuario. Los errores de negocio usan
-- el código P0001 y un mensaje seguro para mostrar al cliente; cualquier otro error
-- se muestra en el frontend como un mensaje genérico.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Utilidades internas
-- -----------------------------------------------------------------------------
create or replace function private.clean_text(p_value text, p_max integer)
returns text
language sql
immutable
set search_path = ''
as $$
  -- Elimina caracteres de control y < >, colapsa espacios y recorta longitud.
  select nullif(
    left(btrim(regexp_replace(regexp_replace(coalesce(p_value, ''), '[\u0000-\u001F\u007F<>]', ' ', 'g'), '\s+', ' ', 'g')), p_max),
    ''
  );
$$;

create or replace function private.clean_multiline(p_value text, p_max integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(
    left(btrim(regexp_replace(coalesce(p_value, ''), '[\u0000-\u0009\u000B-\u001F\u007F<>]', ' ', 'g')), p_max),
    ''
  );
$$;

-- Normaliza un celular colombiano: 3001234567 -> 573001234567
create or replace function private.normalize_phone(p_value text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := regexp_replace(coalesce(p_value, ''), '[^0-9]', '', 'g');
begin
  if v ~ '^3[0-9]{9}$' then
    return '57' || v;
  end if;
  return v;
end;
$$;

create or replace function private.request_ip()
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_headers json;
begin
  v_headers := nullif(current_setting('request.headers', true), '')::json;
  -- cf-connecting-ip la fija Cloudflare (no la controla el cliente). x-forwarded-for
  -- puede ser falsificado, por eso el límite por IP es solo una defensa secundaria.
  return coalesce(
    nullif(btrim(v_headers ->> 'cf-connecting-ip'), ''),
    nullif(btrim(split_part(v_headers ->> 'x-forwarded-for', ',', 1)), ''),
    'unknown'
  );
exception when others then
  return 'unknown';
end;
$$;

-- Control de solicitudes por ventana de tiempo.
create or replace function private.check_rate_limit(p_bucket text, p_max integer, p_window interval)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := date_bin(p_window, now(), timestamptz '2000-01-01');
  v_hits integer;
begin
  insert into private.rate_limits as rl (bucket, window_start, hits)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set hits = rl.hits + 1
  returning hits into v_hits;

  -- Limpieza de ventanas antiguas de este bucket
  delete from private.rate_limits where bucket = p_bucket and window_start < v_window;

  if v_hits > p_max then
    raise exception 'Has realizado demasiadas solicitudes. Intenta de nuevo más tarde.' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function private.require_staff()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'No autorizado.' using errcode = '42501';
  end if;
end;
$$;

-- Aplica un cambio de stock a todas las líneas de un pedido.
-- p_direction = -1 descuenta, +1 devuelve. Bloquea filas en orden para evitar interbloqueos.
create or replace function private.apply_order_stock(
  p_order_id uuid,
  p_direction integer,
  p_type public.inventory_movement_type,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  perform set_config('app.movement_type', p_type::text, true);
  perform set_config('app.movement_reason', p_reason, true);
  perform set_config('app.movement_order', p_order_id::text, true);

  for r in
    select oi.variant_id, sum(oi.quantity)::integer as qty,
           min(oi.product_name) as product_name, min(oi.size_name) as size_name, min(oi.color_name) as color_name
      from public.order_items oi
     where oi.order_id = p_order_id and oi.variant_id is not null
     group by oi.variant_id
     order by oi.variant_id
  loop
    perform 1 from public.product_variants where id = r.variant_id for update;

    if p_direction < 0 then
      update public.product_variants
         set stock = stock - r.qty
       where id = r.variant_id and stock >= r.qty;
      if not found then
        raise exception 'Stock insuficiente para % (talla %, color %).', r.product_name, r.size_name, r.color_name
          using errcode = 'P0001';
      end if;
    else
      update public.product_variants set stock = stock + r.qty where id = r.variant_id;
    end if;
  end loop;

  perform set_config('app.movement_type', '', true);
  perform set_config('app.movement_reason', '', true);
  perform set_config('app.movement_order', '', true);
end;
$$;

-- -----------------------------------------------------------------------------
-- create_order: crea un pedido desde el checkout público.
-- Los precios se toman SIEMPRE de la base de datos, nunca del navegador.
-- -----------------------------------------------------------------------------
create or replace function public.create_order(
  p_customer jsonb,
  p_items jsonb,
  p_delivery_method text,
  p_notes text default null,
  p_privacy_accepted boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings     public.store_settings;
  v_name         text := private.clean_text(p_customer ->> 'full_name', 120);
  v_phone        text := private.normalize_phone(p_customer ->> 'phone');
  v_city         text := private.clean_text(p_customer ->> 'city', 80);
  v_address      text := private.clean_text(p_customer ->> 'address', 200);
  v_neighborhood text := private.clean_text(p_customer ->> 'neighborhood', 100);
  v_notes        text := private.clean_multiline(p_notes, 500);
  v_delivery     jsonb;
  v_customer_id  uuid;
  v_order_id     uuid := gen_random_uuid();
  v_order_number text;
  v_subtotal     bigint := 0;
  v_total_qty    integer := 0;
  v_items_out    jsonb := '[]'::jsonb;
  v_lines        jsonb;
  r              record;
  v              record;
begin
  -- 1. Validación de entradas -------------------------------------------------
  if coalesce(p_privacy_accepted, false) is not true then
    raise exception 'Debes aceptar la política de tratamiento de datos personales.' using errcode = 'P0001';
  end if;
  if v_name is null or char_length(v_name) < 3 then
    raise exception 'Escribe tu nombre completo.' using errcode = 'P0001';
  end if;
  if v_phone !~ '^573[0-9]{9}$' and v_phone !~ '^[0-9]{11,15}$' then
    raise exception 'Escribe un número de celular válido.' using errcode = 'P0001';
  end if;
  if v_city is null or char_length(v_city) < 2 then
    raise exception 'Escribe tu ciudad.' using errcode = 'P0001';
  end if;
  if v_address is null or char_length(v_address) < 5 then
    raise exception 'Escribe la dirección de entrega.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Tu carrito está vacío.' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'El pedido tiene demasiados productos.' using errcode = 'P0001';
  end if;

  -- 2. Control de solicitudes ---------------------------------------------------
  perform private.check_rate_limit('order:phone:' || v_phone, 5, interval '1 hour');
  perform private.check_rate_limit('order:ip:' || private.request_ip(), 60, interval '1 hour');

  select * into v_settings from public.store_settings where id = 1;

  select elem into v_delivery
    from jsonb_array_elements(v_settings.delivery_methods) elem
   where elem ->> 'id' = p_delivery_method
   limit 1;
  if v_delivery is null then
    raise exception 'Selecciona un método de entrega válido.' using errcode = 'P0001';
  end if;

  -- 3. Verificación de inventario con bloqueo de filas ------------------------
  -- Se agrupan líneas repetidas de la misma variante (sin tablas temporales).
  begin
    select jsonb_agg(jsonb_build_object('variant_id', l.variant_id, 'quantity', l.quantity) order by l.variant_id)
      into v_lines
      from (
        select x.variant_id, sum(x.quantity)::integer as quantity
          from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity integer)
         group by x.variant_id
      ) l;
  exception when others then
    raise exception 'El carrito contiene datos no válidos.' using errcode = 'P0001';
  end;

  if exists (
    select 1 from jsonb_to_recordset(v_lines) as l(variant_id uuid, quantity integer)
     where l.variant_id is null or l.quantity is null or l.quantity < 1 or l.quantity > 20
  ) then
    raise exception 'La cantidad por producto debe estar entre 1 y 20.' using errcode = 'P0001';
  end if;

  select coalesce(sum(l.quantity), 0) into v_total_qty
    from jsonb_to_recordset(v_lines) as l(variant_id uuid, quantity integer);
  if v_total_qty > v_settings.max_items_per_order then
    raise exception 'El pedido supera el máximo de % unidades. Escríbenos por WhatsApp para pedidos al por mayor.',
      v_settings.max_items_per_order using errcode = 'P0001';
  end if;

  for r in select * from jsonb_to_recordset(v_lines) as l(variant_id uuid, quantity integer) order by l.variant_id loop
    select pv.id, pv.stock, pv.is_active, p.id as product_id, p.name, p.price, p.status, p.published_at,
           s.name as size_name, c.name as color_name,
           (select pi.url from public.product_images pi
             where pi.product_id = p.id
             order by (pi.color_id = pv.color_id) desc nulls last, pi.sort_order, pi.created_at
             limit 1) as image_url
      into v
      from public.product_variants pv
      join public.products p on p.id = pv.product_id
      join public.sizes s on s.id = pv.size_id
      join public.colors c on c.id = pv.color_id
     where pv.id = r.variant_id
       for update of pv;

    if not found or not v.is_active or v.status <> 'active' or v.published_at > now() then
      raise exception 'Uno de los productos de tu carrito ya no está disponible. Actualiza tu carrito.' using errcode = 'P0001';
    end if;
    if v.stock < r.quantity then
      if v.stock = 0 then
        raise exception '% (talla %, color %) se agotó. Quítalo del carrito para continuar.',
          v.name, v.size_name, v.color_name using errcode = 'P0001';
      end if;
      raise exception 'Solo quedan % unidades de % (talla %, color %).',
        v.stock, v.name, v.size_name, v.color_name using errcode = 'P0001';
    end if;

    v_subtotal := v_subtotal + v.price * r.quantity;
    v_items_out := v_items_out || jsonb_build_object(
      'variant_id', v.id, 'product_id', v.product_id, 'product_name', v.name,
      'size_name', v.size_name, 'color_name', v.color_name, 'image_url', v.image_url,
      'unit_price', v.price, 'quantity', r.quantity, 'line_total', v.price * r.quantity
    );
  end loop;

  -- 4. Cliente ----------------------------------------------------------------
  insert into public.customers (full_name, phone, city, address, neighborhood, privacy_accepted_at, privacy_policy_version)
  values (v_name, v_phone, v_city, v_address, v_neighborhood, now(), v_settings.privacy_policy_version)
  on conflict (phone) do update
    set full_name = excluded.full_name,
        city = excluded.city,
        address = excluded.address,
        neighborhood = excluded.neighborhood,
        privacy_accepted_at = excluded.privacy_accepted_at,
        privacy_policy_version = excluded.privacy_policy_version
  returning id into v_customer_id;

  -- 5. Pedido -----------------------------------------------------------------
  v_order_number := 'KB-' || to_char(now() at time zone 'America/Bogota', 'YYMMDD') || '-' || nextval('public.order_number_seq');

  insert into public.orders (
    id, order_number, customer_id, customer_name, customer_phone, city, address, neighborhood, notes,
    delivery_method, delivery_label, status, subtotal, shipping_cost, total, inventory_policy
  ) values (
    v_order_id, v_order_number, v_customer_id, v_name, v_phone, v_city, v_address, v_neighborhood, v_notes,
    v_delivery ->> 'id', left(coalesce(v_delivery ->> 'label', v_delivery ->> 'id'), 120), 'pending',
    v_subtotal, null, v_subtotal, v_settings.inventory_policy
  );

  insert into public.order_items (order_id, product_id, variant_id, product_name, size_name, color_name, image_url, unit_price, quantity, line_total)
  select v_order_id, (i ->> 'product_id')::uuid, (i ->> 'variant_id')::uuid, i ->> 'product_name', i ->> 'size_name',
         i ->> 'color_name', i ->> 'image_url', (i ->> 'unit_price')::bigint, (i ->> 'quantity')::integer, (i ->> 'line_total')::bigint
    from jsonb_array_elements(v_items_out) i;

  insert into public.order_status_history (order_id, from_status, to_status, note)
  values (v_order_id, null, 'pending', 'Pedido creado desde la tienda.');

  -- 6. Reserva de inventario según política ----------------------------------
  if v_settings.inventory_policy = 'reserve_on_order' then
    perform private.apply_order_stock(v_order_id, -1, 'order_reserve', 'Reserva por pedido ' || v_order_number);
    update public.orders set stock_committed = true where id = v_order_id;
  end if;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'created_at', now(),
    'customer_name', v_name,
    'customer_phone', v_phone,
    'city', v_city,
    'address', v_address,
    'neighborhood', v_neighborhood,
    'notes', v_notes,
    'delivery_label', v_delivery ->> 'label',
    'items', v_items_out,
    'subtotal', v_subtotal,
    'total', v_subtotal
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_update_order_status: cambia el estado de un pedido y aplica el inventario
-- de acuerdo con la política configurada.
-- -----------------------------------------------------------------------------
create or replace function public.admin_update_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order     public.orders;
  v_committed public.order_status[] := array['confirmed', 'preparing', 'shipped', 'delivered']::public.order_status[];
  v_was_sale  boolean;
  v_is_sale   boolean;
  v_old       public.order_status;
begin
  perform private.require_staff();

  select * into v_order from public.orders where id = p_order_id for update;
  v_old := v_order.status;
  if v_order.id is null then
    raise exception 'El pedido no existe.' using errcode = 'P0001';
  end if;
  if v_order.status = p_status then
    return v_order;
  end if;
  if v_order.status in ('delivered', 'cancelled') then
    raise exception 'Un pedido entregado o cancelado ya no puede cambiar de estado.' using errcode = 'P0001';
  end if;

  v_was_sale := v_order.status = any (v_committed);
  v_is_sale  := p_status = any (v_committed);

  -- Descontar inventario al confirmar (si aún no se había descontado)
  if v_is_sale and not v_order.stock_committed then
    perform private.apply_order_stock(p_order_id, -1, 'order_deduct', 'Pedido ' || v_order.order_number || ' confirmado');
    v_order.stock_committed := true;
  end if;

  -- Devolver inventario al cancelar
  if p_status = 'cancelled' and v_order.stock_committed then
    perform private.apply_order_stock(p_order_id, 1, 'order_release', 'Pedido ' || v_order.order_number || ' cancelado');
    v_order.stock_committed := false;
  end if;

  -- Contador de más vendidos (solo ventas confirmadas)
  if v_is_sale <> v_was_sale then
    update public.products p
       set sales_count = greatest(0, p.sales_count + (case when v_is_sale then 1 else -1 end) * q.qty)
      from (select product_id, sum(quantity)::integer as qty
              from public.order_items
             where order_id = p_order_id and product_id is not null
             group by product_id) q
     where p.id = q.product_id;
  end if;

  update public.orders
     set status = p_status,
         stock_committed = v_order.stock_committed,
         confirmed_at = case when v_is_sale and confirmed_at is null then now() else confirmed_at end
   where id = p_order_id
  returning * into v_order;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order_id, v_old, p_status, private.clean_multiline(p_note, 500), auth.uid());

  return v_order;
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_update_order_details: notas internas y costo de envío.
-- -----------------------------------------------------------------------------
create or replace function public.admin_update_order_details(
  p_order_id uuid,
  p_admin_notes text,
  p_shipping_cost bigint
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  perform private.require_staff();
  if p_shipping_cost is not null and (p_shipping_cost < 0 or p_shipping_cost > 10000000) then
    raise exception 'El costo de envío no es válido.' using errcode = 'P0001';
  end if;

  update public.orders
     set admin_notes = private.clean_multiline(p_admin_notes, 2000),
         shipping_cost = p_shipping_cost,
         total = subtotal + coalesce(p_shipping_cost, 0)
   where id = p_order_id
  returning * into v_order;

  if v_order.id is null then
    raise exception 'El pedido no existe.' using errcode = 'P0001';
  end if;
  return v_order;
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_adjust_stock: ajuste manual de inventario con motivo y trazabilidad.
-- p_mode: 'set' (fijar cantidad) o 'delta' (sumar/restar).
-- -----------------------------------------------------------------------------
create or replace function public.admin_adjust_stock(
  p_variant_id uuid,
  p_mode text,
  p_value integer,
  p_type public.inventory_movement_type default 'adjustment',
  p_reason text default null
)
returns public.product_variants
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_variant public.product_variants;
  v_new     integer;
begin
  perform private.require_staff();

  if p_type not in ('adjustment', 'restock', 'correction', 'initial') then
    raise exception 'Tipo de movimiento no permitido.' using errcode = 'P0001';
  end if;
  if p_mode not in ('set', 'delta') or p_value is null then
    raise exception 'Ajuste de inventario no válido.' using errcode = 'P0001';
  end if;

  select * into v_variant from public.product_variants where id = p_variant_id for update;
  if v_variant.id is null then
    raise exception 'La variante no existe.' using errcode = 'P0001';
  end if;

  v_new := case when p_mode = 'set' then p_value else v_variant.stock + p_value end;
  if v_new < 0 then
    raise exception 'El inventario no puede quedar negativo (actual: %).', v_variant.stock using errcode = 'P0001';
  end if;
  if v_new > 100000 then
    raise exception 'La cantidad es demasiado alta.' using errcode = 'P0001';
  end if;

  perform set_config('app.movement_type', p_type::text, true);
  perform set_config('app.movement_reason', coalesce(private.clean_text(p_reason, 300), ''), true);
  update public.product_variants set stock = v_new where id = p_variant_id returning * into v_variant;
  perform set_config('app.movement_type', '', true);
  perform set_config('app.movement_reason', '', true);

  return v_variant;
end;
$$;

-- -----------------------------------------------------------------------------
-- submit_data_request: solicitudes de habeas data (consulta, actualización,
-- rectificación, supresión, revocatoria) — Ley 1581 de 2012.
-- -----------------------------------------------------------------------------
create or replace function public.submit_data_request(
  p_type public.data_request_type,
  p_full_name text,
  p_email text,
  p_message text,
  p_document_id text default null,
  p_phone text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := nullif(private.normalize_phone(p_phone), '');
  v_id    uuid;
begin
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 160 then
    raise exception 'Escribe un correo electrónico válido.' using errcode = 'P0001';
  end if;
  if char_length(coalesce(private.clean_text(p_full_name, 120), '')) < 3 then
    raise exception 'Escribe tu nombre completo.' using errcode = 'P0001';
  end if;
  if char_length(coalesce(private.clean_multiline(p_message, 2000), '')) < 10 then
    raise exception 'Describe tu solicitud (mínimo 10 caracteres).' using errcode = 'P0001';
  end if;
  if v_phone is not null and v_phone !~ '^[0-9]{10,15}$' then
    raise exception 'Escribe un número de celular válido.' using errcode = 'P0001';
  end if;

  perform private.check_rate_limit('datareq:email:' || v_email, 3, interval '1 day');
  perform private.check_rate_limit('datareq:ip:' || private.request_ip(), 10, interval '1 day');

  insert into public.data_requests (request_type, full_name, document_id, email, phone, message)
  values (p_type, private.clean_text(p_full_name, 120), private.clean_text(p_document_id, 30), v_email, v_phone,
          private.clean_multiline(p_message, 2000))
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'created_at', now());
end;
$$;

-- -----------------------------------------------------------------------------
-- admin_dashboard_stats: métricas del panel principal.
-- -----------------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_threshold integer;
  v_result    jsonb;
begin
  perform private.require_staff();
  select low_stock_threshold into v_threshold from public.store_settings where id = 1;

  with product_stock as (
    select p.id, p.status, coalesce(sum(pv.stock) filter (where pv.is_active), 0) as stock
      from public.products p
      left join public.product_variants pv on pv.product_id = p.id
     group by p.id
  ),
  sales as (
    select * from public.orders where status in ('confirmed', 'preparing', 'shipped', 'delivered')
  )
  select jsonb_build_object(
    'products_total',        (select count(*) from public.products),
    'products_active',       (select count(*) from product_stock where status = 'active' and stock > 0),
    'products_out_of_stock', (select count(*) from product_stock where status = 'active' and stock = 0),
    'products_draft',        (select count(*) from public.products where status <> 'active'),
    'orders_total',          (select count(*) from public.orders),
    'orders_pending',        (select count(*) from public.orders where status in ('pending', 'contacted')),
    'orders_confirmed',      (select count(*) from sales),
    'orders_cancelled',      (select count(*) from public.orders where status = 'cancelled'),
    'sales_total',           (select coalesce(sum(total), 0) from sales),
    'sales_month',           (select coalesce(sum(total), 0) from sales
                               where confirmed_at >= date_trunc('month', now() at time zone 'America/Bogota') at time zone 'America/Bogota'),
    'low_stock_threshold',   v_threshold,
    'orders_by_status',      (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
                                from (select status, count(*) as n from public.orders group by status) s),
    'sales_by_day',          (select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date, 'total', coalesce(s.total, 0), 'orders', coalesce(s.n, 0)) order by d.day), '[]'::jsonb)
                                from generate_series(((now() at time zone 'America/Bogota')::date - 29), (now() at time zone 'America/Bogota')::date, interval '1 day') as d(day)
                                left join (select (confirmed_at at time zone 'America/Bogota')::date as day, sum(total) as total, count(*) as n
                                             from sales group by 1) s on s.day = d.day::date),
    'low_stock',             (select coalesce(jsonb_agg(x order by x.stock, x.product_name), '[]'::jsonb) from (
                                select pv.id as variant_id, p.id as product_id, p.name as product_name,
                                       sz.name as size_name, co.name as color_name, pv.stock,
                                       coalesce(pv.low_stock_threshold, v_threshold) as threshold
                                  from public.product_variants pv
                                  join public.products p on p.id = pv.product_id
                                  join public.sizes sz on sz.id = pv.size_id
                                  join public.colors co on co.id = pv.color_id
                                 where pv.is_active and p.status = 'active'
                                   and pv.stock <= coalesce(pv.low_stock_threshold, v_threshold)
                                 order by pv.stock, p.name
                                 limit 15) x),
    'low_stock_count',       (select count(*) from public.product_variants pv
                                join public.products p on p.id = pv.product_id
                               where pv.is_active and p.status = 'active'
                                 and pv.stock <= coalesce(pv.low_stock_threshold, v_threshold)),
    'top_products',          (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
                                select id, name, sales_count from public.products
                                 where sales_count > 0 order by sales_count desc limit 5) t),
    'recent_activity',       (select coalesce(jsonb_agg(a order by a.at desc), '[]'::jsonb) from (
                                (select 'order_created' as kind, o.created_at as at, o.id::text as ref,
                                        o.order_number || ' · ' || o.customer_name as label, o.total::text as detail
                                   from public.orders o order by o.created_at desc limit 8)
                                union all
                                (select 'order_status', h.created_at, h.order_id::text, o.order_number, h.to_status::text
                                   from public.order_status_history h join public.orders o on o.id = h.order_id
                                  where h.from_status is not null order by h.created_at desc limit 8)
                                union all
                                (select 'inventory', m.created_at, coalesce(m.product_id::text, ''),
                                        coalesce(p.name, 'Producto eliminado'), m.quantity_change::text
                                   from public.inventory_movements m left join public.products p on p.id = m.product_id
                                  where m.order_id is null order by m.created_at desc limit 8)
                                order by at desc limit 12) a)
  ) into v_result;

  return v_result;
end;
$$;

-- -----------------------------------------------------------------------------
-- Permisos de ejecución
-- -----------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function public.current_user_role() to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.create_order(jsonb, jsonb, text, text, boolean) to anon, authenticated;
grant execute on function public.submit_data_request(public.data_request_type, text, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_update_order_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.admin_update_order_details(uuid, text, bigint) to authenticated;
grant execute on function public.admin_adjust_stock(uuid, text, integer, public.inventory_movement_type, text) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
