-- =============================================================================
-- KINGDOM BGA — Esquema principal
-- Tablas, tipos, restricciones, índices y triggers de mantenimiento.
-- La seguridad (RLS) está en 20261213000002_security.sql
-- La lógica de negocio (RPC) está en 20261213000003_functions.sql
-- =============================================================================

create extension if not exists pg_trgm with schema extensions;

-- Esquema privado: funciones internas que PostgREST NO expone.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Tipos
-- -----------------------------------------------------------------------------
create type public.user_role as enum ('customer', 'staff', 'admin');
create type public.product_status as enum ('draft', 'active', 'disabled');
create type public.order_status as enum (
  'pending',      -- Pendiente
  'contacted',    -- Contactado por WhatsApp
  'confirmed',    -- Confirmado
  'preparing',    -- En preparación
  'shipped',      -- Enviado
  'delivered',    -- Entregado
  'cancelled'     -- Cancelado
);
create type public.inventory_movement_type as enum (
  'initial', 'adjustment', 'restock', 'correction',
  'order_reserve', 'order_deduct', 'order_release'
);
create type public.inventory_policy as enum (
  'reserve_on_order',   -- El stock se descuenta al crear el pedido y se devuelve si se cancela
  'deduct_on_confirm'   -- El stock solo se descuenta cuando el administrador confirma el pedido
);
create type public.data_request_type as enum ('consulta', 'actualizacion', 'rectificacion', 'supresion', 'revocatoria');
create type public.data_request_status as enum ('received', 'in_progress', 'resolved', 'rejected');

-- -----------------------------------------------------------------------------
-- Utilidad: updated_at automático
-- -----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles (1:1 con auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text check (char_length(full_name) <= 120),
  role        public.user_role not null default 'customer',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- Crea el perfil automáticamente al registrar un usuario en Supabase Auth.
-- Todo usuario nuevo nace como 'customer'. El rol admin se asigna manualmente (ver README).
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- -----------------------------------------------------------------------------
-- categories (con subcategorías mediante parent_id)
-- -----------------------------------------------------------------------------
create table public.categories (
  id           uuid primary key default gen_random_uuid(),
  parent_id    uuid references public.categories (id) on delete restrict,
  name         text not null check (char_length(name) between 2 and 60),
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description  text check (char_length(description) <= 500),
  image_url    text check (char_length(image_url) <= 1000),
  sort_order   integer not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint categories_not_self_parent check (parent_id is null or parent_id <> id)
);
create index categories_parent_idx on public.categories (parent_id);
create trigger categories_updated_at before update on public.categories
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- sizes / colors (atributos administrables)
-- -----------------------------------------------------------------------------
create table public.sizes (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(name) between 1 and 20),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table public.colors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique check (char_length(name) between 1 and 40),
  hex         text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- products
-- Precios en pesos colombianos (COP) enteros, sin decimales.
-- -----------------------------------------------------------------------------
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(name) between 2 and 120),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 140),
  description      text not null default '' check (char_length(description) <= 5000),
  price            bigint not null check (price >= 0 and price <= 100000000),
  compare_at_price bigint check (compare_at_price is null or compare_at_price > price),
  category_id      uuid references public.categories (id) on delete set null,
  subcategory_id   uuid references public.categories (id) on delete set null,
  status           public.product_status not null default 'draft',
  is_featured      boolean not null default false,
  is_new           boolean not null default false,
  is_on_sale       boolean not null default false,
  sales_count      integer not null default 0 check (sales_count >= 0),
  published_at     timestamptz,
  seo_title        text check (char_length(seo_title) <= 70),
  seo_description  text check (char_length(seo_description) <= 170),
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index products_status_published_idx on public.products (status, published_at desc);
create index products_category_idx on public.products (category_id);
create index products_subcategory_idx on public.products (subcategory_id);
create index products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);
create trigger products_updated_at before update on public.products
  for each row execute function private.set_updated_at();

-- Al activar un producto sin fecha de publicación, se publica ahora.
create or replace function private.products_set_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'active' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
create trigger products_published_at before insert or update on public.products
  for each row execute function private.products_set_published_at();

-- -----------------------------------------------------------------------------
-- product_images
-- -----------------------------------------------------------------------------
create table public.product_images (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  storage_path  text check (char_length(storage_path) <= 500),
  url           text not null check (char_length(url) <= 1000 and url ~ '^https?://'),
  alt           text not null default '' check (char_length(alt) <= 200),
  color_id      uuid references public.colors (id) on delete set null,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

-- -----------------------------------------------------------------------------
-- product_variants (stock por talla y color)
-- -----------------------------------------------------------------------------
create table public.product_variants (
  id                   uuid primary key default gen_random_uuid(),
  product_id           uuid not null references public.products (id) on delete cascade,
  size_id              uuid not null references public.sizes (id) on delete restrict,
  color_id             uuid not null references public.colors (id) on delete restrict,
  sku                  text unique check (char_length(sku) <= 60),
  stock                integer not null default 0 check (stock >= 0 and stock <= 100000),
  low_stock_threshold  integer check (low_stock_threshold is null or low_stock_threshold >= 0),
  is_active            boolean not null default true,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (product_id, size_id, color_id)
);
create index product_variants_product_idx on public.product_variants (product_id);
create index product_variants_size_idx on public.product_variants (size_id);
create index product_variants_color_idx on public.product_variants (color_id);
create trigger product_variants_updated_at before update on public.product_variants
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- customers
-- -----------------------------------------------------------------------------
create table public.customers (
  id                     uuid primary key default gen_random_uuid(),
  full_name              text not null check (char_length(full_name) between 3 and 120),
  phone                  text not null unique check (phone ~ '^[0-9]{10,15}$'),
  city                   text not null check (char_length(city) between 2 and 80),
  address                text not null check (char_length(address) between 5 and 200),
  neighborhood           text check (char_length(neighborhood) <= 100),
  privacy_accepted_at    timestamptz,
  privacy_policy_version text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index customers_name_trgm_idx on public.customers using gin (full_name extensions.gin_trgm_ops);
create trigger customers_updated_at before update on public.customers
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- orders / order_items / order_status_history
-- -----------------------------------------------------------------------------
create sequence public.order_number_seq start 1001;

create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  order_number       text not null unique,
  customer_id        uuid references public.customers (id) on delete set null,
  -- Copia de los datos tal como se enviaron (el pedido no cambia si el cliente se actualiza)
  customer_name      text not null check (char_length(customer_name) between 3 and 120),
  customer_phone     text not null check (customer_phone ~ '^[0-9]{10,15}$'),
  city               text not null check (char_length(city) between 2 and 80),
  address            text not null check (char_length(address) between 5 and 200),
  neighborhood       text check (char_length(neighborhood) <= 100),
  notes              text check (char_length(notes) <= 500),
  delivery_method    text not null check (char_length(delivery_method) <= 60),
  delivery_label     text not null check (char_length(delivery_label) <= 120),
  status             public.order_status not null default 'pending',
  subtotal           bigint not null check (subtotal >= 0),
  shipping_cost      bigint check (shipping_cost is null or shipping_cost >= 0),
  total              bigint not null check (total >= 0),
  inventory_policy   public.inventory_policy not null,
  stock_committed    boolean not null default false,
  admin_notes        text check (char_length(admin_notes) <= 2000),
  confirmed_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index orders_status_created_idx on public.orders (status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_customer_idx on public.orders (customer_id);
create index orders_phone_idx on public.orders (customer_phone);
create index orders_name_trgm_idx on public.orders using gin (customer_name extensions.gin_trgm_ops);
create trigger orders_updated_at before update on public.orders
  for each row execute function private.set_updated_at();

create table public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  variant_id    uuid references public.product_variants (id) on delete set null,
  product_name  text not null,
  size_name     text not null,
  color_name    text not null,
  image_url     text,
  unit_price    bigint not null check (unit_price >= 0),
  quantity      integer not null check (quantity between 1 and 20),
  line_total    bigint not null check (line_total >= 0),
  constraint order_items_line_total check (line_total = unit_price * quantity)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_variant_idx on public.order_items (variant_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  from_status  public.order_status,
  to_status    public.order_status not null,
  note         text check (char_length(note) <= 500),
  changed_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

-- -----------------------------------------------------------------------------
-- inventory_movements (trazabilidad de TODO cambio de stock)
-- -----------------------------------------------------------------------------
create table public.inventory_movements (
  id               uuid primary key default gen_random_uuid(),
  variant_id       uuid references public.product_variants (id) on delete set null,
  product_id       uuid references public.products (id) on delete set null,
  order_id         uuid references public.orders (id) on delete set null,
  movement_type    public.inventory_movement_type not null,
  quantity_change  integer not null,
  stock_before     integer not null,
  stock_after      integer not null check (stock_after >= 0),
  reason           text check (char_length(reason) <= 300),
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now()
);
create index inventory_movements_variant_idx on public.inventory_movements (variant_id, created_at desc);
create index inventory_movements_created_idx on public.inventory_movements (created_at desc);

-- Registra automáticamente cualquier cambio de stock. Las funciones RPC indican el
-- tipo de movimiento y el motivo mediante variables locales de la transacción.
create or replace function private.log_stock_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type   public.inventory_movement_type;
  v_reason text;
  v_order  uuid;
  v_before integer;
begin
  if tg_op = 'INSERT' then
    v_before := 0;
    if new.stock = 0 then
      return new;
    end if;
  else
    v_before := old.stock;
    if new.stock = old.stock then
      return new;
    end if;
  end if;

  v_type := coalesce(
    nullif(current_setting('app.movement_type', true), '')::public.inventory_movement_type,
    case when tg_op = 'INSERT' then 'initial'::public.inventory_movement_type
         else 'adjustment'::public.inventory_movement_type end
  );
  v_reason := nullif(current_setting('app.movement_reason', true), '');
  v_order  := nullif(current_setting('app.movement_order', true), '')::uuid;

  insert into public.inventory_movements
    (variant_id, product_id, order_id, movement_type, quantity_change, stock_before, stock_after, reason, created_by)
  values
    (new.id, new.product_id, v_order, v_type, new.stock - v_before, v_before, new.stock, v_reason, auth.uid());
  return new;
end;
$$;

create trigger product_variants_log_stock
  after insert or update of stock on public.product_variants
  for each row execute function private.log_stock_change();

-- -----------------------------------------------------------------------------
-- store_settings (fila única, id = 1)
-- Los campos NULL se muestran como "pendiente de configurar".
-- -----------------------------------------------------------------------------
create table public.store_settings (
  id                     smallint primary key default 1 check (id = 1),
  store_name             text not null default 'KINGDOM BGA' check (char_length(store_name) between 2 and 60),
  tagline                text check (char_length(tagline) <= 160),
  logo_url               text check (char_length(logo_url) <= 1000),
  whatsapp_number        text check (whatsapp_number ~ '^[0-9]{10,15}$'),
  instagram_url          text check (instagram_url ~ '^https://(www\.)?instagram\.com/'),
  contact_email          text check (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone          text check (char_length(contact_phone) <= 30),
  contact_address        text check (char_length(contact_address) <= 200),
  business_hours         text check (char_length(business_hours) <= 200),
  announcement_text      text check (char_length(announcement_text) <= 160),
  hero_title             text check (char_length(hero_title) <= 80),
  hero_subtitle          text check (char_length(hero_subtitle) <= 200),
  hero_image_url         text check (char_length(hero_image_url) <= 1000),
  promo_title            text check (char_length(promo_title) <= 80),
  promo_text             text check (char_length(promo_text) <= 240),
  promo_image_url        text check (char_length(promo_image_url) <= 1000),
  promo_link             text check (char_length(promo_link) <= 200 and promo_link ~ '^/'),
  shipping_policy        text check (char_length(shipping_policy) <= 10000),
  returns_policy         text check (char_length(returns_policy) <= 10000),
  delivery_methods       jsonb not null default '[
    {"id": "envio-nacional", "label": "Envío a domicilio", "description": "El costo y el tiempo de entrega se confirman por WhatsApp."},
    {"id": "acordar", "label": "Acordar entrega por WhatsApp", "description": "Coordinamos contigo la forma de entrega."}
  ]'::jsonb check (jsonb_typeof(delivery_methods) = 'array'),
  inventory_policy       public.inventory_policy not null default 'reserve_on_order',
  low_stock_threshold    integer not null default 3 check (low_stock_threshold between 0 and 1000),
  max_items_per_order    integer not null default 20 check (max_items_per_order between 1 and 100),
  -- Datos legales: el propietario DEBE completarlos antes de publicar.
  legal_name             text check (char_length(legal_name) <= 160),
  legal_id               text check (char_length(legal_id) <= 40),
  legal_address          text check (char_length(legal_address) <= 200),
  privacy_email          text check (privacy_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  privacy_policy_version text not null default '1.0',
  updated_by             uuid references auth.users (id) on delete set null,
  updated_at             timestamptz not null default now()
);
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function private.set_updated_at();

-- Valores iniciales: solo datos verificados en el perfil público de Instagram de la marca.
insert into public.store_settings (id, store_name, tagline, instagram_url, hero_title, hero_subtitle)
values (
  1,
  'KINGDOM BGA',
  'Streetwear y formal. Diseños premium desde Bucaramanga.',
  'https://www.instagram.com/kingdom.bga/',
  'Pa'' los que chirrean de verdad',
  'Streetwear y formal con diseños premium. Desde Bucaramanga, con envíos a toda Colombia.'
);

-- -----------------------------------------------------------------------------
-- data_requests (derechos de habeas data — Ley 1581 de 2012)
-- -----------------------------------------------------------------------------
create table public.data_requests (
  id             uuid primary key default gen_random_uuid(),
  request_type   public.data_request_type not null,
  full_name      text not null check (char_length(full_name) between 3 and 120),
  document_id    text check (char_length(document_id) <= 30),
  email          text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 160),
  phone          text check (phone ~ '^[0-9]{10,15}$'),
  message        text not null check (char_length(message) between 10 and 2000),
  status         public.data_request_status not null default 'received',
  response_notes text check (char_length(response_notes) <= 2000),
  resolved_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index data_requests_status_idx on public.data_requests (status, created_at desc);
create trigger data_requests_updated_at before update on public.data_requests
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- audit_log (cambios importantes: precios, estados, configuración)
-- -----------------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  record_id   text not null,
  action      text not null,
  changes     jsonb,
  changed_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_record_idx on public.audit_log (table_name, record_id);

create or replace function private.audit_products()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changes jsonb := '{}'::jsonb;
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log (table_name, record_id, action, changes, changed_by)
    values ('products', new.id::text, 'create', jsonb_build_object('name', new.name, 'price', new.price, 'status', new.status), auth.uid());
    return new;
  elsif tg_op = 'DELETE' then
    insert into public.audit_log (table_name, record_id, action, changes, changed_by)
    values ('products', old.id::text, 'delete', jsonb_build_object('name', old.name), auth.uid());
    return old;
  end if;

  if new.price is distinct from old.price then
    v_changes := v_changes || jsonb_build_object('price', jsonb_build_array(old.price, new.price));
  end if;
  if new.compare_at_price is distinct from old.compare_at_price then
    v_changes := v_changes || jsonb_build_object('compare_at_price', jsonb_build_array(old.compare_at_price, new.compare_at_price));
  end if;
  if new.status is distinct from old.status then
    v_changes := v_changes || jsonb_build_object('status', jsonb_build_array(old.status, new.status));
  end if;
  if new.name is distinct from old.name then
    v_changes := v_changes || jsonb_build_object('name', jsonb_build_array(old.name, new.name));
  end if;
  if v_changes <> '{}'::jsonb then
    insert into public.audit_log (table_name, record_id, action, changes, changed_by)
    values ('products', new.id::text, 'update', v_changes, auth.uid());
  end if;
  return new;
end;
$$;
create trigger products_audit after insert or update or delete on public.products
  for each row execute function private.audit_products();

create or replace function private.audit_settings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changes jsonb;
begin
  select jsonb_object_agg(n.key, jsonb_build_array(o.value, n.value))
    into v_changes
    from jsonb_each(to_jsonb(new)) n
    join jsonb_each(to_jsonb(old)) o using (key)
   where n.value is distinct from o.value
     and n.key not in ('updated_at', 'updated_by');
  if v_changes is not null then
    insert into public.audit_log (table_name, record_id, action, changes, changed_by)
    values ('store_settings', '1', 'update', v_changes, auth.uid());
  end if;
  return new;
end;
$$;
create trigger store_settings_audit after update on public.store_settings
  for each row execute function private.audit_settings();

-- -----------------------------------------------------------------------------
-- rate_limits (control de solicitudes para funciones públicas)
-- -----------------------------------------------------------------------------
create table private.rate_limits (
  bucket        text not null,
  window_start  timestamptz not null,
  hits          integer not null default 0,
  primary key (bucket, window_start)
);

-- -----------------------------------------------------------------------------
-- Vista de catálogo (respeta RLS del usuario que consulta: security_invoker)
-- -----------------------------------------------------------------------------
create view public.catalog_products
with (security_invoker = true) as
select
  p.id,
  p.name,
  p.slug,
  p.description,
  p.price,
  p.compare_at_price,
  p.category_id,
  p.subcategory_id,
  c.slug  as category_slug,
  c.name  as category_name,
  sc.slug as subcategory_slug,
  sc.name as subcategory_name,
  p.status,
  p.is_featured,
  p.is_new,
  p.is_on_sale,
  p.sales_count,
  p.published_at,
  p.created_at,
  coalesce(v.total_stock, 0)::integer as total_stock,
  coalesce(v.size_ids, '{}')  as available_size_ids,
  coalesce(v.color_ids, '{}') as available_color_ids,
  coalesce(v.colors, '[]'::jsonb) as colors,
  img.images
from public.products p
left join public.categories c  on c.id = p.category_id
left join public.categories sc on sc.id = p.subcategory_id
left join lateral (
  select
    sum(pv.stock) filter (where pv.is_active) as total_stock,
    array_agg(distinct pv.size_id)  filter (where pv.is_active and pv.stock > 0) as size_ids,
    array_agg(distinct pv.color_id) filter (where pv.is_active and pv.stock > 0) as color_ids,
    (select jsonb_agg(distinct jsonb_build_object('id', co.id, 'name', co.name, 'hex', co.hex))
       from public.product_variants pv2
       join public.colors co on co.id = pv2.color_id
      where pv2.product_id = p.id and pv2.is_active) as colors
  from public.product_variants pv
  where pv.product_id = p.id
) v on true
left join lateral (
  select jsonb_agg(jsonb_build_object('url', pi.url, 'alt', pi.alt) order by pi.sort_order, pi.created_at) as images
  from (
    select * from public.product_images pi0
    where pi0.product_id = p.id
    order by pi0.sort_order, pi0.created_at
    limit 2
  ) pi
) img on true;
