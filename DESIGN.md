---
name: KINGDOM BGA
description: Streetwear y formal de Bucaramanga. Cartel de calle en movimiento, con catálogo y cierre por WhatsApp.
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

# Sistema de diseño de KINGDOM BGA

> Identidad provisional. El propietario puede cargar su logo oficial desde el panel. La paleta oficial sigue pendiente.

## El cartel de la calle en movimiento

KINGDOM es una marca urbana de Bucaramanga. La portada parte de un cartel urbano con tinta negra, una plancha azul real y un wordmark que atraviesa ambos planos. La corona provisional sale de las marcas de registro de la plancha. La fotografía de portada configurada desde el panel toma ese espacio cuando existe.

«Rule your style.» es la firma provisional de la portada. «Pa' los que chirrean de verdad» pertenece a la voz de KINGDOM y aparece cuando el propietario la usa en los textos configurables. Los botones y mensajes de compra hablan en español de Colombia, con verbos y términos naturales como «Ver la colección», «Talla», «Carrito» y «Revisar pedido».

## Color y forma

- Papel `#F3F3F0` para lectura, catálogo y espacio alrededor de la fotografía. Tinta `#000000` para texto, estructura y acciones primarias. El cartel usa un negro azulado de escena `#08090E` y conserva negro puro en la interfaz.
- Azul real `#2B3FE0` para la plancha de campaña, promoción, foco sobre papel, acciones y oferta. Los estados semánticos conservan los colores existentes.
- Grafito `#5E5E5A` sobre papel para metadatos, ayudas y etiquetas secundarias. Blanco `#FFFFFF` para texto sobre tinta y superficies de lectura.
- Los planos se distinguen por contraste, recortes y líneas de registro. Los marcos de producto, botones editoriales y paneles de tienda usan cortes rectos. La interfaz muestra un foco de alto contraste acorde con el fondo.

## Tipografía y fotografía

Archivo Variable autoalojada unifica titulares, interfaz y administración. El cartel llega a peso 900 y ancho 62 %. La entrada cambia los ejes de peso y ancho sin dividir el texto accesible. El catálogo y las fichas usan títulos condensados con un ritmo más corto. Los textos largos usan el ancho normal. Precios, cantidades y totales se alinean con cifras tabulares y se formatean en pesos colombianos sin decimales.

La foto de portada atraviesa parcialmente el titular y admite recorte. Las fotos de campaña y categoría pueden moverse dentro de su plano. La ficha y el zoom protegen la lectura del detalle con la foto auténtica. Cuando faltan imágenes se usa gráfica original para las escenas editoriales y una indicación de foto pendiente en el producto. Las fichas, imágenes, variantes, promociones y disponibilidad vienen del catálogo y de la configuración del propietario.

## Jerarquía de la tienda

1. El cartel ofrece acceso inmediato a la tienda y a novedades.
2. Las colecciones toman su nombre, enlace e imagen de Supabase. La puesta en página alterna proporciones y cambia el tratamiento de formal cuando existe.
3. La galería ofrece exploración horizontal y una vista en cuadrícula. El catálogo ofrece filtros, búsqueda, precio, stock y acceso directo a cada ficha.
4. La promoción toma su mensaje, CTA e imagen del panel. Luego aparecen las condiciones de compra y contacto disponibles.

La ficha y el carrito dan prioridad a talla, color, precio y stock. La apertura del menú muestra rutas con espacio para navegar por teclado o con una mano. La revisión y el resumen del pedido mantienen el enfoque en la compra. El pedido se registra en la base antes de abrir WhatsApp, donde la tienda confirma disponibilidad, envío y pago.

## Accesibilidad y contenido

El objetivo es WCAG 2.1 AA. Las rutas, encabezados, nombres de controles y estados son semánticos. Los diálogos contienen el foco, cierran con Escape y devuelven el foco a su origen. El texto dividido queda oculto a lectores de pantalla y tiene encabezados semánticos equivalentes. La preferencia de movimiento reducido apaga la apertura, las escenas de scroll, la transición compartida y la trama WebGL.

Los estados de error, carga, vacío, sin fotos y agotado tienen tratamiento explícito y legible. La tienda muestra precios, descuentos, fotografías, disponibilidad y contacto reales. Se conserva la marca `[PENDIENTE: …]` en datos legales o comerciales sin completar y `[DEMO]` en el entorno de pruebas.

## Administración

El panel diario conserva la jerarquía, los tokens y los controles existentes. Sus tablas, formularios, permisos, inventario, pedidos, historial y datos personales priorizan lectura y precisión. Las escenas editoriales viven en la tienda pública.

Consulta [MOTION.md](MOTION.md) para la coreografía y [RESEARCH.md](RESEARCH.md) para referentes y producción fotográfica.
