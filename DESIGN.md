---
name: KINGDOM BGA
description: Streetwear y formal de Bucaramanga. Tienda con titulares de póster y cierre por WhatsApp.
colors:
  paper: "#f3f3f0"
  ink: "#000000"
  graphite: "#5e5e5a"
  line: "#d9d9d4"
  surface: "#ffffff"
  royal: "#2b3fe0"
  royal-deep: "#1b2aa8"
  royal-soft: "#e6e9fd"
  danger: "#b42318"
  danger-soft: "#fdecea"
  success: "#0f7b3e"
  success-soft: "#e5f4ec"
  warning: "#8a4b00"
  warning-soft: "#fdf1df"
  admin-bg: "#f6f6f4"
typography:
  display:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontWeight: 850
    lineHeight: 0.86
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 62"
  display-tight:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontWeight: 800
    lineHeight: 0.95
    fontVariation: "'wdth' 70"
  body:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
rounded:
  sm: "4px"
  md: "6px"
  xl: "12px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.royal}"
  button-royal:
    backgroundColor: "{colors.royal}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    height: "44px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
  admin-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "20px"
---

# Design System: KINGDOM BGA

> **Paleta y logotipo provisionales.** El propietario tiene logo y colores oficiales pendientes de entrega (ver PRODUCT.md). Cuando lleguen, se reemplazan los valores de `royal*` y el logotipo tipográfico; la estructura, la tipografía y las reglas de abajo se mantienen.

## Overview

**Creative North Star: "El cartel de la calle"**

La tienda habla como un cartel pegado en una pared de Bucaramanga: titulares enormes, ultracondensados y en mayúsculas, que se leen desde lejos. Todo lo demás se calla. El fondo papel frío y el negro puro dejan que la ropa y las fotos pongan el color. El azul real es la corona, y se reserva para la acción, el foco y las ofertas.

La energía está en la tipografía, no en la decoración. No hay degradados, sombras de tarjeta ni ilustraciones de relleno. Una sola animación de entrada, el wordmark KINGDOM que sube letra por letra, es el momento memorable. El resto del movimiento responde a lo que hace el usuario: abrir el carrito, cambiar la talla, confirmar.

El panel `/admin` es otra superficie, de modo **Operate**. Mantiene la tipografía y el azul, pero se vuelve sobrio: barra lateral en tinta, fondo `admin-bg`, tarjetas blancas y tablas densas para escanear rápido.

**Key Characteristics:**
- Titulares de póster: Archivo al 62 % de ancho, peso 850, en mayúsculas.
- Monocromo frío (papel, tinta, grafito) con un solo acento: el azul real.
- Las fotos de producto son el único color abundante.
- Plano: sin sombras decorativas. La profundidad viene de bordes de 1 px y del contraste de superficies.
- Los datos pendientes se muestran como tales (`[PENDIENTE: …]`), nunca inventados.

## Colors

Monocromo frío con un único acento azul real.

### Primary
- **Azul real** (#2b3fe0): botón "Comprar por WhatsApp" secundario, foco de teclado, enlaces de acción, insignia de oferta, barras del gráfico del panel. Contraste AA sobre blanco y papel.
- **Azul real profundo** (#1b2aa8): hover de los botones azules y texto sobre `royal-soft`.
- **Azul real suave** (#e6e9fd): fondos de avisos informativos y de la casilla de efecto de inventario.

### Neutral
- **Papel** (#f3f3f0): fondo de la tienda. Frío, para no teñir las prendas.
- **Tinta** (#000000): texto, titulares y botón primario. Negro puro, no un casi-negro.
- **Grafito** (#5e5e5a): texto secundario, metadatos y etiquetas de formulario (AA sobre papel).
- **Línea** (#d9d9d4): bordes de 1 px, divisores y contorno de inputs.
- **Superficie** (#ffffff): tarjetas, modales, drawer del carrito y tablas.
- **Fondo del panel** (#f6f6f4): solo en `/admin`.

### Estados
- **Peligro** (#b42318 / #fdecea): errores, agotado, cancelar.
- **Éxito** (#0f7b3e / #e5f4ec): pedido registrado, guardado.
- **Advertencia** (#8a4b00 / #fdf1df): stock bajo, datos pendientes antes de publicar.

### Named Rules
**The One Crown Rule.** El azul real es el único color de marca en pantalla. Si un elemento nuevo pide color, usa tinta. El azul se gana por ser acción, foco u oferta.
**The Clothes Bring Color Rule.** Ningún fondo de sección lleva color saturado. El color abundante solo entra con las fotos de producto.

## Typography

**Familia única:** Archivo Variable (autoalojada, con eje de ancho `wdth`), con respaldo `ui-sans-serif, system-ui`. Una sola familia que cambia de carácter con el eje de ancho: condensada para gritar, normal para leer.

### Hierarchy
- **Display** (`.display`: 850, ancho 62 %, interlineado 0,86, mayúsculas): wordmark KINGDOM del hero, titulares de sección de la tienda, número del pedido registrado, 404.
- **Display tight** (`.display-tight`: 800, ancho 70 %, interlineado 0,95, mayúsculas): títulos de página (catálogo, producto, legales, checkout) y títulos del panel.
- **Title** (600–700, 1–1,25 rem): nombres de producto, encabezados de tarjeta y h2 legales (`.prose-legal h2`, 1,25 rem en negrita).
- **Body** (400, 1 rem, interlineado 1,5; legales con `leading-relaxed` y tinta al 85 %): textos y descripciones. Medida de hasta ~70 caracteres (`max-w-prose`/`max-w-2xl`).
- **Label** (500, 0,75–0,875 rem, grafito): etiquetas de formularios, metadatos y encabezados de tabla.

### Named Rules
**The Shout Once Rule.** Una pantalla lleva un solo titular `.display`. Los demás encabezados usan `display-tight` o peso de título.
**The Tabular Money Rule.** Precios, cantidades y totales siempre en `tabular-nums` y formateados como `$ 89.000` (COP, sin decimales).

## Layout

- Contenedor de tienda: ancho máximo ~1440 px, con márgenes de 16 px en móvil, 24 px en tablet y 40 px en escritorio (`Container`).
- Cuadrícula de productos: 2 columnas en móvil, 3 en `md` y 4 en `lg`, con separación de 12–24 px. Las tarjetas no llevan caja: la foto (3:4) más el texto debajo.
- Ritmo vertical de secciones: 64 px en móvil y 96 px en escritorio.
- Puntos de quiebre de Tailwind: sm 640, md 768, lg 1024, xl 1280. Se diseña móvil primero y se verifica a 390 px.
- Panel: barra lateral fija de 240 px en `lg`, drawer en móvil, contenido con 16–32 px de margen.
- Legales: una columna de lectura `max-w-3xl`, con ruta de navegación arriba y enlaces a las demás políticas al final.

## Elevation & Depth

Plano por regla. La profundidad se expresa con bordes de 1 px (`line`) y con el contraste papel ↔ superficie blanca.

**Shadow Vocabulary:**
- `shadow-2xl` (Tailwind: `0 25px 50px -12px rgb(0 0 0 / .25)`): solo superficies que flotan sobre la página (modales, drawer del carrito, banner de cookies).
- `shadow-lg`: avisos (toasts) y botón flotante de WhatsApp.

**The Flat Floor Rule.** Ninguna tarjeta, botón ni producto lleva sombra en reposo. Solo lo que está por encima del contenido (overlays) proyecta sombra.

## Shapes

- Botones e inputs: esquinas de 6 px (`rounded-md`). Firmes y sin forma de píldora.
- Tarjetas y paneles del admin: 12 px (`rounded-xl`).
- Muestras de color e insignias de estado: círculo o píldora completos.
- Fotos de producto: sin redondeo en la tienda (corte de cartel) y 4 px en miniaturas del panel.
- Bordes siempre de 1 px. El foco es un contorno azul real de 2 px con 2 px de separación.

## Components

**Botones:** firmes y directos, siempre con verbo ("Agregar al carrito", "Guardar cambios").
- Primario: tinta y texto blanco; en hover pasa a azul real. Altura 44 px (md), 36 px (sm) o 52 px (lg).
- Real: azul y hover azul profundo. Outline: borde de tinta que se rellena en hover. Ghost: hover con tinta al 5 %. Danger: rojo.
- Estados: `active:scale(.98)`; deshabilitado con opacidad 45 %; cargando con spinner y `aria-busy`.

**Inputs y campos** (`FieldShell`): etiqueta arriba en 0,875 rem y 500, input blanco con borde `line` de 44 px y 6 px de radio. El error va en rojo debajo y se enlaza por `aria-describedby`. La ayuda va en grafito.

**Tarjeta de producto:** foto 3:4 sobre fondo papel, insignias arriba a la izquierda: "−X %" (azul real), "Nuevo" (blanco con tinta) y "Agotado" (tinta), nombre, precio tabular y precio tachado si hay descuento. Las muestras de color disponibles van debajo. Si está agotado, la foto se atenúa (opacidad 60 % y escala de grises parcial).

**Selector de talla y color:** botones cuadrados con borde. El seleccionado va en tinta con texto blanco. Los agotados quedan tachados, deshabilitados y con `aria-disabled`. No se pueden elegir.

**Drawer del carrito y modales:** superficie blanca, sombra flotante, foco atrapado y cierre con Esc.

**Aviso PENDIENTE** (firma del proyecto): marca `[PENDIENTE: …]` en `warning-soft` con texto `warning`, para datos legales o comerciales que el propietario aún no ha llenado.

**Panel (`AdminUI`):** `PageHeader` (título `display-tight` con acciones a la derecha), `Card` blanca de 12 px con borde `line`, tablas densas con encabezado grafito en 0,75 rem, e insignias de estado del pedido con color semántico y texto.

## Do's and Don'ts

### Do:
- **Do** usar `.display` para un solo titular por pantalla y `display-tight` para títulos de página.
- **Do** reservar el azul real (#2b3fe0) para acción, foco, ofertas y datos del panel.
- **Do** mostrar `[PENDIENTE: …]` cuando falte un dato legal o comercial.
- **Do** formatear el dinero como `$ 89.000` con `tabular-nums`.
- **Do** verificar cada página a 390 px y en escritorio.

### Don't:
- **Don't** agregar sombras a tarjetas o productos en reposo.
- **Don't** usar degradados, fondos de color saturado ni ilustraciones de relleno.
- **Don't** introducir una segunda familia tipográfica ni un monoespaciado para etiquetas.
- **Don't** inventar reseñas, cifras, testimonios ni datos de contacto.
- **Don't** animar entradas de cada sección. El único momento coreografiado es el wordmark del hero.
