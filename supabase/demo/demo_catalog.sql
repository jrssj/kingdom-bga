-- ============================================================================
-- CATÁLOGO DE DEMOSTRACIÓN — NO SON PRODUCTOS REALES DE KINGDOM BGA
-- ----------------------------------------------------------------------------
-- Úsalo solo en desarrollo local para probar la tienda y el panel:
--   npx supabase db reset            (base limpia)
--   psql "$DB_URL" -f supabase/demo/demo_catalog.sql
-- Todos los nombres llevan el prefijo [DEMO] y los slugs empiezan por "demo-".
-- Precios y stock son inventados con fines de prueba.
-- Para borrarlo:  delete from public.products where slug like 'demo-%';
--                 delete from public.categories where slug like 'demo-%';
-- No ejecutar en producción.
-- ============================================================================

begin;

insert into public.sizes (name, sort_order) values
  ('S', 1), ('M', 2), ('L', 3), ('XL', 4)
on conflict (name) do nothing;

insert into public.colors (name, hex, sort_order) values
  ('Negro', '#111111', 1), ('Blanco', '#F5F5F2', 2), ('Azul', '#2B3FE0', 3), ('Gris', '#8A8A85', 4)
on conflict (name) do nothing;

insert into public.categories (name, slug, description, sort_order) values
  ('[DEMO] Streetwear', 'demo-streetwear', 'Categoría de demostración.', 1),
  ('[DEMO] Formal', 'demo-formal', 'Categoría de demostración.', 2)
on conflict (slug) do nothing;

insert into public.categories (name, slug, parent_id, sort_order)
select '[DEMO] Camisetas', 'demo-camisetas', id, 1 from public.categories where slug = 'demo-streetwear'
on conflict (slug) do nothing;

with p(name, slug, price, compare_at, cat, sub, is_new, featured, sale) as (
  values
    ('[DEMO] Camiseta oversize', 'demo-camiseta-oversize', 89000, null::bigint, 'demo-streetwear', 'demo-camisetas', true, true, false),
    ('[DEMO] Hoodie básico', 'demo-hoodie-basico', 159000, 189000, 'demo-streetwear', null, false, true, true),
    ('[DEMO] Jogger cargo', 'demo-jogger-cargo', 129000, null, 'demo-streetwear', null, true, false, false),
    ('[DEMO] Camisa formal', 'demo-camisa-formal', 119000, 139000, 'demo-formal', null, false, true, true),
    ('[DEMO] Pantalón de vestir', 'demo-pantalon-vestir', 149000, null, 'demo-formal', null, false, false, false),
    ('[DEMO] Camiseta agotada', 'demo-camiseta-agotada', 79000, null, 'demo-streetwear', 'demo-camisetas', false, false, false)
)
insert into public.products (name, slug, description, price, compare_at_price, category_id, subcategory_id, status, is_new, is_featured, is_on_sale)
select p.name, p.slug,
       'Producto de demostración para probar la tienda. No es un producto real.',
       p.price, p.compare_at,
       (select id from public.categories where slug = p.cat),
       (select id from public.categories where slug = p.sub),
       'active', p.is_new, p.featured, p.sale
from p
on conflict (slug) do nothing;

-- Variantes: cada producto en Negro y Blanco (más Azul en la camiseta) en tallas S–XL.
-- Stock variado para probar tallas agotadas y stock bajo; la "agotada" queda en 0.
insert into public.product_variants (product_id, size_id, color_id, stock)
select pr.id, s.id, c.id,
       case
         when pr.slug = 'demo-camiseta-agotada' then 0
         when s.name = 'S' and c.name = 'Blanco' then 0
         when s.name = 'XL' then 2
         else 6 + (s.sort_order * 2)
       end
from public.products pr
cross join public.sizes s
cross join public.colors c
where pr.slug like 'demo-%'
  and s.name in ('S', 'M', 'L', 'XL')
  and (c.name in ('Negro', 'Blanco') or (c.name = 'Azul' and pr.slug = 'demo-camiseta-oversize'))
on conflict (product_id, size_id, color_id) do nothing;

commit;
