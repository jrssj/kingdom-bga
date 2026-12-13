# KINGDOM BGA: tienda virtual

Tienda en línea de KINGDOM BGA (streetwear y formal, Bucaramanga). El cliente arma su pedido con talla y color según el stock real. El pedido **se guarda primero en la base de datos** con un número único (`KB-AAMMDD-1001`) y después se abre WhatsApp con el mensaje listo. Abrir WhatsApp no marca el pedido como pagado ni confirmado: eso lo hace el equipo desde el panel.

- **Tienda**: portada, catálogo con filtros, ficha de producto con variantes, carrito persistente, checkout, páginas legales, consentimiento de cookies y formulario de habeas data.
- **Panel `/admin`**: resumen con gráficas, productos y fotos, categorías, tallas y colores, inventario con historial de movimientos, pedidos con estados e historial, configuración, solicitudes de datos personales y equipo.

Stack: React 19 + TypeScript + Vite + Tailwind CSS v4 + Supabase (Postgres con RLS, Auth y Storage).
Documentos de diseño: [`PRODUCT.md`](PRODUCT.md) y [`DESIGN.md`](DESIGN.md).

---

## 1. Requisitos

- Node.js 22 o superior y npm.
- Una cuenta en [Supabase](https://supabase.com) (el plan gratuito sirve para empezar).
- Para desarrollo local con base de datos propia: Docker Desktop.

## 2. Instalación local

```bash
npm install
cp .env.example .env.local      # luego completa los valores (ver sección 4)
```

### Opción A: base de datos local (recomendada para desarrollar)

```bash
npx supabase start               # levanta Postgres, Auth y Storage en Docker
npx supabase status              # muestra la URL (http://127.0.0.1:54321) y la anon key
```

Copia la `API URL` y la `anon key` en `.env.local`. Las migraciones de `supabase/migrations` se aplican solas.

Si quieres probar con productos, carga el catálogo de demostración. Todos sus nombres llevan el prefijo **[DEMO]** y no son productos reales:

```bash
docker exec -i $(docker ps --format '{{.Names}}' | grep supabase_db) \
  psql -U postgres -d postgres < supabase/demo/demo_catalog.sql
```

### Opción B: proyecto de Supabase en la nube

1. Crea un proyecto en Supabase y copia **Project URL** y **anon public key** (Settings → API) en `.env.local`.
2. Vincula y aplica las migraciones:
   ```bash
   npx supabase login
   npx supabase link --project-ref <tu-project-ref>
   npx supabase db push
   ```
3. En **Authentication → Providers → Email**: desactiva «Allow new users to sign up». Solo el equipo usa cuentas.
4. En **Authentication → URL Configuration**: pon la URL de tu sitio como *Site URL*.

Arranca la tienda:

```bash
npm run dev                      # http://localhost:5173
```

## 3. Crear el primer administrador

El registro público está desactivado, así que las cuentas se crean a mano:

1. Supabase → **Authentication → Users → Add user**. Usa correo y contraseña (mínimo 10 caracteres, con mayúsculas, minúsculas y números) y marca *Auto confirm*.
2. Supabase → **SQL Editor**, ejecuta:
   ```sql
   update public.profiles set role = 'admin' where email = 'correo-del-dueno@ejemplo.com';
   ```
3. Entra a `/admin` con ese correo.

Las siguientes personas del equipo se crean igual (paso 1) y se les asigna el rol desde **/admin → Equipo**:

- **Personal**: productos, categorías, inventario y pedidos.
- **Administrador**: además, configuración, datos personales y equipo.

La base de datos impide quitar el rol al último administrador.

## 4. Variables de entorno

| Variable | Obligatoria | Para qué |
|---|---|---|
| `VITE_SUPABASE_URL` | Sí | URL del proyecto de Supabase. |
| `VITE_SUPABASE_ANON_KEY` | Sí | Clave **pública** (anon). Es segura en el navegador porque todo está protegido por RLS. |
| `VITE_SITE_URL` | Para producción | Dominio final, p. ej. `https://kingdombga.com`. Se usa para el sitemap, los enlaces canónicos y Open Graph. |
| `VITE_GA_MEASUREMENT_ID` | No | Google Analytics 4. Solo se carga si el visitante acepta cookies analíticas. |
| `VITE_META_PIXEL_ID` | No | Píxel de Meta. Solo se carga si el visitante acepta cookies de marketing. |

**Nunca** pongas la `service_role` key en variables `VITE_*`: quedaría expuesta en el navegador. El frontend no la necesita. `.env`, `.env.local` y similares están en `.gitignore`.

## 5. Antes de publicar: datos que debe completar el propietario

En **/admin → Configuración** (el resumen del panel avisa lo que falta):

- **Número de WhatsApp** para pedidos, con indicativo (`57…`). Sin él, el checkout no deja finalizar.
- **Datos legales**: razón social o nombre del titular, NIT o cédula, dirección y correo para datos personales.
- **Política de envíos**: costos por ciudad, tiempos, transportadora.
- **Política de cambios y devoluciones**: plazo, estado de la prenda, quién paga el envío.
- Contacto, horario, logo, foto de portada y textos comerciales.
- **Política de inventario**: reservar al crear el pedido o descontar al confirmarlo.

Mientras falten, las páginas legales los muestran como **[PENDIENTE: …]**. Revisa los textos legales con un abogado o contador.

## 6. Pruebas

```bash
npm run typecheck                # TypeScript
npm test                         # pruebas unitarias (carrito, variantes, WhatsApp, validación, cookies)
npm run test:db                  # pruebas de base de datos: RLS, pedidos, stock, concurrencia, roles
```

`test:db` necesita la base local (`npx supabase start`) y un archivo `tests/db/.env.test` (ignorado por git) con:

```
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_ANON_KEY=<anon key local>
SUPABASE_SERVICE_ROLE_KEY=<service_role key local>
```

Estas claves son las de demostración que muestra `npx supabase status`. Nunca uses las de producción.

## 7. Despliegue (Vercel, Netlify o similar)

1. Comando de build: `npm run build` · carpeta de salida: `dist`.
2. Configura las variables de la sección 4 en el panel del hosting.
3. **Reescritura SPA**: toda ruta debe servir `index.html`.
4. **Cabeceras de seguridad** recomendadas (la CSP base ya va en `index.html`; `frame-ancestors` solo funciona como cabecera):

**Vercel** (`vercel.json`):
```json
{
  "rewrites": [{ "source": "/((?!assets/).*)", "destination": "/index.html" }],
  "headers": [{
    "source": "/(.*)",
    "headers": [
      { "key": "Content-Security-Policy", "value": "frame-ancestors 'none'" },
      { "key": "X-Content-Type-Options", "value": "nosniff" },
      { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
      { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" },
      { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains" }
    ]
  }]
}
```

**Netlify** (`public/_redirects` + `public/_headers`):
```
/*  /index.html  200
```
```
/*
  Content-Security-Policy: frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
```

5. En `index.html`, quita de la CSP (`connect-src` e `img-src`) las direcciones locales `127.0.0.1:54321` y `localhost:54321` si no las necesitas en producción.
6. Al compilar con `VITE_SITE_URL` definido, el build genera `dist/sitemap.xml` con los productos publicados y actualiza `robots.txt`.

## 8. Seguridad (resumen)

- RLS activo en todas las tablas. El público solo lee productos publicados y la configuración visible.
- Los pedidos se crean con la función `create_order`, que toma los precios de la base (no del navegador), bloquea las variantes para evitar sobreventa y limita la frecuencia por celular e IP.
- Los cambios de estado e inventario pasan por funciones que exigen rol y dejan historial (`order_status_history`, `inventory_movements`, `audit_log`).
- Imágenes: solo JPEG, PNG, WebP o AVIF, máximo 5 MB, verificadas por contenido y convertidas a WebP.
- Los errores internos nunca se muestran al usuario; solo los mensajes de negocio previstos.

## 9. Estructura

```
src/
  pages/store       tienda (portada, catálogo, producto, carrito, checkout, pedido)
  pages/legal       políticas y formulario de habeas data
  pages/admin       panel administrativo
  components        UI compartida (ui/, store/, admin/)
  services          acceso a Supabase (catalog, store, admin)
  features          lógica pura con pruebas (carrito, variantes, último pedido)
  lib               formato, validación, WhatsApp, cookies, SEO, imágenes
supabase/
  migrations        esquema, seguridad (RLS, Storage) y funciones
  demo              catálogo [DEMO] opcional para desarrollo
tests/db            pruebas de integración contra la base local
```
