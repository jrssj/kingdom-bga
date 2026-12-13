-- =============================================================================
-- KINGDOM BGA — Seguridad: roles, Row Level Security, privilegios y Storage
--
-- Principio: el frontend NUNCA es la barrera de seguridad. Cada tabla tiene RLS
-- activado y las escrituras sensibles (pedidos, stock por pedidos, estados) solo
-- son posibles a través de funciones RPC que validan permisos en el servidor.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Funciones de rol (SECURITY DEFINER para poder leer profiles sin recursión RLS)
-- -----------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('staff', 'admin')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke execute on function public.current_user_role() from public;
revoke execute on function public.is_staff() from public;
revoke execute on function public.is_admin() from public;
grant execute on function public.current_user_role() to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Impide quedarse sin administradores.
create or replace function private.protect_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin' and (tg_op = 'DELETE' or new.role <> 'admin') then
    if (select count(*) from public.profiles where role = 'admin' and id <> old.id) = 0 then
      raise exception 'No se puede quitar el último administrador.' using errcode = 'P0001';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;
create trigger profiles_protect_last_admin
  before update of role or delete on public.profiles
  for each row execute function private.protect_last_admin();

-- -----------------------------------------------------------------------------
-- Activar RLS en todas las tablas
-- -----------------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.categories           enable row level security;
alter table public.sizes                enable row level security;
alter table public.colors               enable row level security;
alter table public.products             enable row level security;
alter table public.product_images       enable row level security;
alter table public.product_variants     enable row level security;
alter table public.customers            enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;
alter table public.inventory_movements  enable row level security;
alter table public.store_settings       enable row level security;
alter table public.data_requests        enable row level security;
alter table public.audit_log            enable row level security;

-- -----------------------------------------------------------------------------
-- Privilegios de tabla (defensa en profundidad además de RLS)
-- Los visitantes anónimos solo pueden LEER el catálogo público y la configuración.
-- -----------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
grant select on public.categories, public.sizes, public.colors, public.products,
                public.product_images, public.product_variants, public.store_settings,
                public.catalog_products
  to anon;

revoke all on all tables in schema public from authenticated;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on public.categories, public.sizes, public.colors, public.products,
                                public.product_images, public.product_variants
  to authenticated;
grant update on public.store_settings, public.profiles, public.data_requests to authenticated;
-- orders, order_items, customers, inventory_movements, order_status_history y audit_log
-- NO tienen privilegios de escritura directa: solo se modifican mediante RPC.

-- Nuevas tablas futuras no heredan privilegios amplios por accidente.
alter default privileges in schema public revoke all on tables from anon;

-- -----------------------------------------------------------------------------
-- Políticas: profiles
-- -----------------------------------------------------------------------------
create policy "profiles: cada usuario ve su perfil"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "profiles: solo admin actualiza"
  on public.profiles for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Políticas: catálogo (lectura pública restringida, escritura staff)
-- -----------------------------------------------------------------------------
create policy "categories: lectura pública de activas"
  on public.categories for select to anon, authenticated
  using (is_active or (select public.is_staff()));
create policy "categories: staff inserta" on public.categories for insert to authenticated
  with check ((select public.is_staff()));
create policy "categories: staff actualiza" on public.categories for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "categories: admin elimina" on public.categories for delete to authenticated
  using ((select public.is_admin()));

create policy "sizes: lectura pública" on public.sizes for select to anon, authenticated using (true);
create policy "sizes: staff inserta" on public.sizes for insert to authenticated with check ((select public.is_staff()));
create policy "sizes: staff actualiza" on public.sizes for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "sizes: staff elimina" on public.sizes for delete to authenticated using ((select public.is_staff()));

create policy "colors: lectura pública" on public.colors for select to anon, authenticated using (true);
create policy "colors: staff inserta" on public.colors for insert to authenticated with check ((select public.is_staff()));
create policy "colors: staff actualiza" on public.colors for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "colors: staff elimina" on public.colors for delete to authenticated using ((select public.is_staff()));

-- Un producto es público solo si está activo y su fecha de publicación ya pasó.
create policy "products: lectura pública de publicados"
  on public.products for select to anon, authenticated
  using ((status = 'active' and published_at <= now()) or (select public.is_staff()));
create policy "products: staff inserta" on public.products for insert to authenticated
  with check ((select public.is_staff()));
create policy "products: staff actualiza" on public.products for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "products: admin elimina" on public.products for delete to authenticated
  using ((select public.is_admin()));

create policy "product_images: lectura pública de productos publicados"
  on public.product_images for select to anon, authenticated
  using (
    (select public.is_staff())
    or exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'active' and p.published_at <= now()
    )
  );
create policy "product_images: staff inserta" on public.product_images for insert to authenticated
  with check ((select public.is_staff()));
create policy "product_images: staff actualiza" on public.product_images for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "product_images: staff elimina" on public.product_images for delete to authenticated
  using ((select public.is_staff()));

create policy "product_variants: lectura pública de variantes publicadas"
  on public.product_variants for select to anon, authenticated
  using (
    (select public.is_staff())
    or (
      is_active and exists (
        select 1 from public.products p
        where p.id = product_id and p.status = 'active' and p.published_at <= now()
      )
    )
  );
create policy "product_variants: staff inserta" on public.product_variants for insert to authenticated
  with check ((select public.is_staff()));
create policy "product_variants: staff actualiza" on public.product_variants for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "product_variants: staff elimina" on public.product_variants for delete to authenticated
  using ((select public.is_staff()));

-- -----------------------------------------------------------------------------
-- Políticas: datos operativos (solo personal autorizado)
-- -----------------------------------------------------------------------------
create policy "customers: staff lee" on public.customers for select to authenticated
  using ((select public.is_staff()));
create policy "orders: staff lee" on public.orders for select to authenticated
  using ((select public.is_staff()));
create policy "order_items: staff lee" on public.order_items for select to authenticated
  using ((select public.is_staff()));
create policy "order_status_history: staff lee" on public.order_status_history for select to authenticated
  using ((select public.is_staff()));
create policy "inventory_movements: staff lee" on public.inventory_movements for select to authenticated
  using ((select public.is_staff()));
create policy "audit_log: staff lee" on public.audit_log for select to authenticated
  using ((select public.is_staff()));

create policy "data_requests: admin lee" on public.data_requests for select to authenticated
  using ((select public.is_admin()));
create policy "data_requests: admin actualiza" on public.data_requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Políticas: configuración (lectura pública, edición solo admin)
-- La configuración solo contiene información pública de la tienda.
-- -----------------------------------------------------------------------------
create policy "store_settings: lectura pública" on public.store_settings for select to anon, authenticated
  using (true);
create policy "store_settings: admin actualiza" on public.store_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- Storage: buckets con límite de tamaño y tipos MIME permitidos.
-- SVG no se permite (puede contener scripts).
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('store-assets',   'store-assets',   true, 3145728, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Los buckets son públicos: las imágenes se sirven por URL pública sin necesidad de
-- política SELECT. El listado de archivos queda restringido al personal autorizado.
create policy "storage: staff lista imágenes"
  on storage.objects for select to authenticated
  using (bucket_id in ('product-images', 'store-assets') and (select public.is_staff()));

create policy "storage: staff sube imágenes de producto"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.is_staff()));
create policy "storage: staff actualiza imágenes de producto"
  on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and (select public.is_staff()));
create policy "storage: staff elimina imágenes de producto"
  on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and (select public.is_staff()));

create policy "storage: admin sube recursos de tienda"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'store-assets' and (select public.is_admin()));
create policy "storage: admin actualiza recursos de tienda"
  on storage.objects for update to authenticated
  using (bucket_id = 'store-assets' and (select public.is_admin()));
create policy "storage: admin elimina recursos de tienda"
  on storage.objects for delete to authenticated
  using (bucket_id = 'store-assets' and (select public.is_admin()));
