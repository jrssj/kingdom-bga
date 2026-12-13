# KINGDOM BGA 2.0 — Continuación de sesión interrumpida para Claude Code

**INSTRUCCIÓN PRINCIPAL:** Lee este documento completo. Continúa la implementación existente; no reinicies el rediseño. El apéndice contiene el prompt original recuperado íntegramente de los registros de Codex. El estado y los próximos pasos que siguen tienen prioridad sobre las instrucciones de volver a iniciar la fase de investigación o creación. Usa los agentes y Skills ya instalados en Claude Code; no reinstales nada ni simules herramientas ausentes.

## 1. Identificación del trabajo real

- Proyecto: KINGDOM BGA — CREATIVE COMMERCE EXPERIENCE 2.0.
- Repositorio original: https://github.com/sebastianjaimesr/kingdom-bga
- Base: `main`, commit `8daedb3c0c52b220ceecef42b7b09f8330bba02b`.
- Rama local de desarrollo: `feature/kingdom-creative-motion`.
- Inicio: 13 de diciembre de 2026 a las 15:43:51 (Colombia).
- Interrupción: 13 de diciembre de 2026 a las 15:56:33 (Colombia), por `usage_limit_exceeded` / falta de créditos.
- Último `git status --short` registrado: numerosos archivos modificados y nuevos sin commit; no hay evidencia en los registros de commit/push posterior. Clonar `main` solamente no recupera esos cambios.

## 2. Recuperación segura desde GitHub

Este documento está preparado para acompañar el código de la rama `feature/kingdom-creative-motion`, después de recuperar las modificaciones locales y subirlas al remoto. Comprueba `git branch --show-current`, `git status --short`, `git log -8 --oneline` y que estén presentes los archivos de la sección 3. Si falta el código del rediseño, no asumas que el archivo de continuidad lo reemplaza: informa el bloqueo y solicita la copia del worktree. No borres ni reescribas cambios existentes.

Instala dependencias con `npm ci` y recrea las variables de entorno locales desde `.env.example` y tu instancia local de Supabase. No se adjuntan credenciales, datos locales de la base de datos, capturas privadas ni registros de sesiones. Repite las pruebas de integración y la revisión visual.

## 3. Estado de implementación que debes conservar

Stack: React 19 + TypeScript + Vite + Tailwind v4 + React Router + Supabase/Postgres/RLS/Auth/Storage + Vitest + Zod. Se añadió GSAP 3.15.1 como única librería de movimiento. No migrar de framework, no duplicar animaciones ni instalar Three.js por defecto.

Dirección creativa: «El cartel de la calle en movimiento», firma provisional **RULE YOUR STYLE.**, Archivo Variable, papel #F3F3F0, tinta #000000, azul real #2B3FE0, grafito #5E5E5A y negro azulado #08090E en escenas; gráfica editorial con marcas de registro y corona provisional. La identidad oficial y las fotos autorizadas aún no estaban disponibles. Debe conservarse la configuración de contenido desde el panel.

Archivos nuevos según el último status comprobado:

- `MOTION.md`, `RESEARCH.md`
- `src/components/store/Poster.tsx`
- `src/components/store/ProductRail.tsx`
- `src/components/store/ProductTransition.tsx`
- `src/components/store/StorePanel.tsx`
- `src/components/store/homeMotion.ts`
- `src/components/store/printShader.ts`
- `src/components/store/product-editorial.css`
- `src/components/store/store-interface.css`
- `src/components/store/useCartValueMotion.ts`
- `src/pages/store/home.css`

Archivos modificados en el mismo status:

- `DESIGN.md`, `index.html`, `package.json`, `package-lock.json`, `src/App.tsx`
- `src/components/store/CartDrawer.tsx`, `CartLine.tsx`, `CookieConsent.tsx`, `Footer.tsx`, `Header.tsx`, `ProductCard.tsx`, `ProductGallery.tsx`, `QuantityStepper.tsx`, `SearchDialog.tsx`
- `src/layouts/StoreLayout.tsx`
- `src/pages/store/CartPage.tsx`, `CatalogPage.tsx`, `CheckoutPage.tsx`, `HomePage.tsx`, `ProductPage.tsx`

El rediseño ya incluía poster/hero, corona de registro, entrada tipográfica, capas, narrativa por scroll nativo, colecciones asimétricas, rail de productos, promoción, shader WebGL local diferido para la corona con fallback SVG, tarjetas y galería editorial, transición de imagen compartida con View Transitions/fallback, navegación, búsqueda, paneles, carrito y checkout refinados. No vuelvas a implementarlos desde cero; verifica el código real y termina sus detalles.

MOTION.md documentó: introducción máx. 1,18 s una vez por sesión, omitible; microinteracciones 120–200 ms; paneles 180–420 ms; galería 220–390 ms; ScrollTrigger sin anclaje obligatorio, móvil nativo, WebGL activado por interacción con DPR hasta 1,25 y 800 px de dimensión mayor, sin bucle continuo, limpieza de efectos y movimiento reducido. Mantén esos criterios; las decisiones ya están tomadas.

Última corrección importante del agente principal: evitar una entrada tardía (ventana de 900 ms), mantener la posición de las letras durante cambios de peso/ancho mediante `data-letter` y pseudo-elementos reservando espacio, corregir actualización/fallo de imagen y desmontaje. Typecheck posterior registrado como correcto.

## 4. Agentes realmente usados y estado

- Agente principal: implementación del hero, motion, WebGL, estilos, documentación, integración y QA.
- `brand_research` (Dewey, `agency-design-brand-guardian`): terminó `RESEARCH.md` con seis referentes colombianos, siete internacionales y guía fotográfica ligada al admin. No logró verificar publicaciones/destacados de Instagram; usó la bio y el público de `PRODUCT.md`. No repetir toda la investigación.
- `commerce` (Bohr, `agency-engineering-frontend-developer`): trabajó en catálogo, tarjetas, galería, ficha de producto, transiciones compartidas y QA visual. La sesión se interrumpió después de una prueba satisfactoria de transición y mientras preparaba comparativas adicionales. Verificar últimos cambios.
- `navigation_cart` (Anscombe, `agency-engineering-frontend-developer`): trabajó en header, menú, búsqueda, carrito, diálogos y checkout. La primera comprobación de accesibilidad falló; corrigió `StorePanel.tsx` (estado `aria-hidden`) y la revisión posterior pasó. La sesión se cortó mientras refinaba estilos y ejecutaba comprobaciones adicionales.

En el PC nuevo, utiliza tus agentes y Skills equivalentes ya instalados (Agency Agents, Wshobson Agents, Addy Agent Skills, Impeccable, quauro-motion-studio u otra habilidad disponible). Asigna tareas acotadas a un especialista de frontend/motion, otro de commerce/QA y otro de accesibilidad/rendimiento si hace falta. Evita escrituras simultáneas sobre un mismo archivo y coordina la integración. No vuelvas a lanzar una investigación completa ni reinstales los agentes.

## 5. Evidencia de pruebas y límites

Lo siguiente son resultados históricos de los registros, NO resultados recién ejecutados en el PC nuevo:

- Base original: `npm ci` exitoso; `npm run build` exitoso; `npm test` exitoso: 3 archivos y 23 tests. El sitemap se omitió porque VITE_SITE_URL no estaba configurado.
- Rama creativa: `npm run typecheck` terminó con código 0 en la última comprobación visible (línea 483 del log principal). Puede haber cambios posteriores de subagentes; repetirlo.
- Se iniciaron pruebas unitarias de la rama creativa y builds de ambas versiones, pero no consta el resultado final: **no declarar que pasaron**.
- Capturas `antes-{1920,1440,1280,768,390,360}.png` y `ronda1-{1440,390}.png` se generaron. La base todavía no tenía Supabase local listo durante las capturas iniciales; validar comparativas con condiciones de datos equivalentes.
- Portada primera ronda: `RULE YOUR STYLE.` visible a 1440 y 390 px, `scrollWidth` igual al viewport.
- Prueba commerce: 1920, 1440, 1280 y 360 px completaron transición nativa de fotografía compartida; 768 px probó navegador sin API y 390 px movimiento reducido, ambos sin transición nativa. Sin desbordamiento ni errores de página en esa prueba. Verificar condiciones reales con fotos oficiales o fixture de test claramente marcado.
- Prueba navigation/cart en Chrome 158: bucle de foco, Escape y retorno de foco, categorías, búsqueda, restauración de foco después de eliminar producto, cantidad/persistencia, navegación a checkout y movimiento reducido: positivos. `mobileOverflow:false`, axe sin hallazgos en menú y carrito, errores `[]`. Repetir tras los refinamientos posteriores.
- Supabase local: Docker arrancó, se aplicaron las tres migraciones y el seed. `supabase_db_tienda-ropa` saludable y API local accesible en `127.0.0.1:54321`. La carga del catálogo DEMO terminó con `COMMIT`, con los conteos de inserción 4, 4, 2, 1, 6 y 52 (consultar el SQL para confirmar las tablas). Se crearon archivos `.env.local` y `tests/db/.env.test` ignorados por Git. No copiar sus claves desde el registro. Generar nuevas credenciales locales en el equipo nuevo.
- No consta una ejecución terminada de `npm run test:db`, un checkout real de prueba completo, una segunda ronda integral, métricas finales de rendimiento, una grabación definitiva ni despliegue.
- La última acción del agente principal fue lanzar `npm run build` en la base original y en la rama creativa y consultar disponibilidad de Docker/Playwright/web-vitals. Se cortó antes de recoger los resultados.

## 6. Continúa EXACTAMENTE desde aquí

1. Inspecciona los cambios recuperados sin reescribirlos. Lee DESIGN.md, MOTION.md, RESEARCH.md, PRODUCT.md y README.md. Verifica que no falte ningún archivo del listado; revisa `git diff --check`.
2. Ejecuta `npm ci`, `npm run typecheck`, `npm test`, `npm run build` y registra los resultados reales. Conserva la rama independiente.
3. Levanta Supabase **local** con Docker y `npx supabase start`; usa `npx supabase status` para crear `.env.local` y `tests/db/.env.test` exclusivamente con las claves locales correspondientes. No conectes producción. Si no existe catálogo de prueba, aplica el SQL DEMO siguiendo el README; no dupliques los registros. Usa `npm run test:db` con la base local. Comprueba que Auth, REST y Storage estén disponibles. No deshabilites RLS para arreglar errores.
4. Ejecuta la aplicación creativa con las variables recién creadas (`npm run dev -- --host 127.0.0.1 --port 4183` o un puerto libre). No arranques dos procesos Vite en el mismo worktree. Para comparación, usa una copia independiente del commit base en el puerto 4173 (o libre), con el mismo catálogo y recursos de prueba.
5. Reanuda QA integral: portada completa, scroll, categorías, búsqueda, filtro, ficha, galería y zoom, transición nativa y fallback, variantes agotadas, carrito persistente, checkout y **pedido de prueba en Supabase antes de abrir WhatsApp** (intercepta la salida: no envíes mensajes reales), roles/admin y páginas legales. Verifica apertura/omisión/no repetición de intro, movimiento reducido activo y dinámico, fallback WebGL y limpieza en cambios de ruta. No repitas toda la implementación visual.
6. Haz las dos rondas de refinamiento solicitadas o completa las que falten. Usa 1920, 1440, 1280, 768, 390 y 360 px; revisa capturas antes/después con datos equivalentes, registra consola y overflow, teclado, axe, rendimiento y una grabación del recorrido si es viable. Usa Playwright, Chrome DevTools, FFmpeg y web-vitals disponibles; no inventes resultados. Completa Lighthouse y métricas LCP/CLS/INP con la metodología y límites reales (INP necesita interacciones representativas).
7. Termina el pulido visual conservando la dirección ya implementada. El panel /admin debe seguir sobrio y funcional; no rehacerlo cinematográficamente. No publicar fotos/productos ficticios, ni inventar datos legales o comerciales. No modificar migraciones, roles o stock salvo fallo concreto demostrado y probado.
8. Entrega `HANDOFF.md` con nuevos avances, archivos, pruebas, evidencia, pendientes y siguientes pasos. Guarda un commit local revisable en la rama y genera un bundle si no tienes permisos de push. No hacer merge a `main`. Vercel: verificar autorización, acceso y configuración para un preview; no tocar producción ni crear proyectos remotos duplicados.
9. Reporta el resultado con las calificaciones y entregables originales del apéndice, respaldados por evidencia. Trabaja directamente sobre el proyecto; no te limites a recomendar. Si un recurso, permiso o credencial indispensable falta, señala el bloqueo exacto y continúa con el resto.

## 7. Alcance de la recuperación

El estado anterior se reconstruyó a partir de los registros de la sesión de desarrollo y sus tres subagentes. Los resultados históricos no sustituyen una nueva ejecución de las pruebas. Los registros completos se conservaron por separado y no se incluyen en el repositorio. No hay confirmación histórica de finalización de las pruebas ni del despliegue.

---

# APÉNDICE — Prompt original íntegro, recuperado de la sesión de Codex

Las siguientes instrucciones son los requisitos de alcance y calidad originales. Las fases ya ejecutadas se conservan; no las repitas salvo verificación o corrección justificada.

# KINGDOM BGA — CREATIVE COMMERCE EXPERIENCE 2.0

Actúa como un estudio internacional de diseño digital especializado en marcas de moda, comercio electrónico premium, creative development, dirección artística, WebGL y motion graphics.

Tu misión es transformar radicalmente el proyecto existente:

https://github.com/sebastianjaimesr/kingdom-bga

Quiero una experiencia digital visualmente extraordinaria, comparable con proyectos creativos destacados en Awwwards, CSS Design Awards y Behance.

NO quiero una simple tienda bonita. Quiero que la página tenga personalidad, movimiento, impacto visual y una dirección artística memorable.

La experiencia debe parecer realizada por un equipo profesional de diseñadores, animadores y creative developers, no por una inteligencia artificial que genera plantillas.

# 1. ACTIVACIÓN DE HERRAMIENTAS Y AGENTES

Inspecciona mi entorno y selecciona las herramientas realmente disponibles de:

- Agency Agents.
- Wshobson Agents.
- Agent Skills de Addy Osmani.
- Knowledge Work Plugins.
- Hallmark.
- Impeccable.
- UI/UX Pro Max.
- Taste Skill.
- Ponytail.
- Herramientas de motion graphics.
- Herramientas de navegador y testing visual.
- Cualquier otra skill instalada que contribuya al objetivo.

Organiza especialistas en:

- Dirección artística.
- Creative development.
- Motion design.
- Frontend avanzado.
- Diseño UI/UX.
- Branding.
- Comercio electrónico.
- Fotografía editorial.
- Rendimiento.
- Accesibilidad.
- Seguridad.
- Control de calidad.

Utiliza agentes selectivamente. No desperdicies contexto activando cientos de especialistas.

No simules herramientas ni agentes que no estén instalados.

# 2. COMPRENSIÓN DEL PROYECTO ACTUAL

Lee completamente:

- PRODUCT.md.
- DESIGN.md.
- README.md.
- package.json.
- Arquitectura de src/.
- Componentes de la tienda.
- Sistema de estilos.
- Servicios de Supabase.
- Pruebas existentes.

El stack actual es:

- React.
- TypeScript.
- Vite.
- Tailwind CSS v4.
- React Router.
- Supabase.
- Vitest.
- Zod.

No migres a Next.js ni cambies el framework innecesariamente.

El proyecto ya dispone de catálogo, inventario, variantes por talla y color, carrito persistente, checkout, registro de pedidos y panel administrativo.

Conserva completamente esas funcionalidades.

Trabaja en una rama separada denominada feature/kingdom-creative-motion. Si no tienes permiso de escritura sobre el repositorio remoto, utiliza una rama local o un fork autorizado.

# 3. MODIFICACIÓN DEL SISTEMA DE DISEÑO

El DESIGN.md actual establece una filosofía visual llamada «El cartel de la calle» y limita las animaciones a la entrada del wordmark KINGDOM.

Quiero evolucionar deliberadamente esa restricción.

Conserva la esencia de la dirección artística original, pero crea un sistema de movimiento avanzado que permita experiencias cinematográficas.

Actualiza DESIGN.md para documentar esta nueva filosofía.

No elimines las reglas de accesibilidad, autenticidad, claridad comercial y legibilidad.

El concepto provisional será:

KINGDOM — RULE YOUR STYLE.

La marca también utiliza la expresión:

Pa' los que chirrean de verdad.

Estudia su tono real y utiliza expresiones naturales de Colombia.

# 4. INVESTIGACIÓN DE MARCA

Investiga:

- Instagram @kingdom.bga.
- Identidad visual publicada.
- Productos y colecciones reales.
- Fotografías disponibles.
- Público objetivo.
- Streetwear colombiano.
- Moda formal contemporánea.
- Competidores nacionales.
- Experiencias digitales de marcas internacionales.

Estudia referencias de Kith, Represent, Fear of God, Stüssy, Supreme, A-COLD-WALL y otros proyectos relevantes.

No copies sus interfaces. Extrae principios de composición, fotografía, movimiento y narrativa.

Guarda la investigación con fuentes en RESEARCH.md.

El logo y los colores oficiales todavía están pendientes de entrega según PRODUCT.md. No presentes la identidad provisional como definitiva.

# 5. DIRECCIÓN ARTÍSTICA PREMIUM

Trabaja inicialmente con los tokens existentes:

- Papel: #F3F3F0.
- Negro: #000000.
- Azul real: #2B3FE0.
- Grafito: #5E5E5A.
- Blanco: #FFFFFF.

Mantén Archivo Variable como punto de partida.

Explora creativamente sus ejes de peso y ancho para producir animaciones tipográficas.

Combina:

- Editorial brutalista.
- Streetwear de lujo.
- Carteles urbanos.
- Fotografía de moda.
- Tipografía monumental.
- Gráficas industriales.
- Composiciones asimétricas.
- Texturas sutiles.
- Movimiento cinematográfico.
- Espacios negativos intencionales.

La página debe ser expresiva sin parecer visualmente desordenada.

Evita coronas doradas genéricas, estética medieval, fondos de lujo artificiales y otros clichés derivados del nombre KINGDOM.

# 6. PROHIBICIONES VISUALES

No utilices:

- Plantillas genéricas de IA.
- Glassmorphism innecesario.
- Gradientes decorativos arbitrarios.
- Tarjetas repetitivas.
- Sombras exageradas.
- Bordes excesivamente redondeados.
- Emojis como iconografía principal.
- Textos de relleno.
- Animaciones idénticas en todas las secciones.
- Efectos de partículas genéricos.
- Scroll secuestrado.
- Introducciones excesivamente largas.
- Fotografías falsas de productos.
- Insignias inventadas de escasez.
- Testimonios ficticios.
- Botones que no funcionen.

Quiero creative development auténtico, no un conjunto de efectos copiados y pegados.

# 7. MOTOR DE ANIMACIONES

Evalúa e instala únicamente las dependencias compatibles necesarias.

Tecnologías preferentes:

- GSAP.
- GSAP ScrollTrigger.
- GSAP SplitText, cuando sea compatible.
- GSAP Flip.
- Motion.
- Lenis, opcional.
- Three.js.
- React Three Fiber, únicamente para escenas justificadas.
- WebGL y shaders GLSL.
- SVG.
- CSS View Transitions cuando exista soporte apropiado.

Verifica la documentación y compatibilidad de cada librería.

Utiliza GSAP como motor principal de las secuencias complejas.

Reserva CSS para interacciones sencillas.

Evita que GSAP y Motion controlen simultáneamente las mismas propiedades.

Crea una arquitectura reutilizable de animaciones con hooks, timelines, referencias y limpieza correcta al desmontar componentes.

Las animaciones deben responder correctamente a cambios de ruta y a la carga asíncrona de productos desde Supabase.

# 8. CINEMATIC INTRO

Diseña una introducción visual de aproximadamente 0,8 a 1,5 segundos cuando los recursos estén disponibles.

Secuencia propuesta:

- Aparece la corona de KINGDOM mediante un revelado vectorial.
- La corona se construye mediante trazos o máscaras.
- El wordmark KINGDOM entra con una coreografía tipográfica.
- Las letras cambian de ancho y peso utilizando Archivo Variable.
- Una transición gráfica conecta la introducción con el hero.

No bloquees innecesariamente el contenido.

La animación debe poder omitirse, ejecutarse solamente cuando corresponda y respetar movimiento reducido.

No repitas una introducción completa cada vez que el usuario navegue.

# 9. HERO — MOMENTO PRINCIPAL

Reconstruye src/pages/store/HomePage.tsx.

Actualmente el hero utiliza un wordmark animado letra por letra, texto comercial y una imagen configurable.

Quiero convertirlo en una composición editorial inmersiva.

Diseña:

- Wordmark KINGDOM monumental.
- Fotografías auténticas de prendas o modelos cuando estén disponibles.
- Composición en diferentes planos.
- Tipografía parcialmente superpuesta a las imágenes.
- Máscaras de revelado.
- Profundidad visual.
- Movimiento vinculado al scroll.
- Animación sutil de cámara.
- CTA claramente visible.
- Corona integrada como elemento gráfico dinámico.

Experimenta con una composición que cambie progresivamente mientras el usuario comienza a desplazarse.

La fotografía debe sentirse integrada con la tipografía y no colocada simplemente dentro de un contenedor rectangular.

Mantén los textos, logo e imagen de portada configurables desde Supabase y el panel administrativo.

No codifiques imágenes ni mensajes comerciales de forma que el propietario pierda el control desde /admin.

# 10. ANIMACIÓN TIPOGRÁFICA AVANZADA

Quiero que la tipografía sea uno de los protagonistas.

Utiliza:

- Split por líneas, palabras o caracteres.
- Máscaras con overflow.
- Transformaciones de escala.
- Variable font animation.
- Estiramiento controlado.
- Cambios de ancho.
- Contraste de pesos.
- Desplazamiento por capas.
- Transiciones tipográficas entre escenas.

Diseña secuencias con anticipación, aceleración y desaceleración.

No abuses de los efectos.

Los lectores de pantalla deben conservar una representación semántica completa del texto.

# 11. SCROLL STORYTELLING

Crea una secuencia narrativa principal en la portada.

Concepto:

Del cartel de la calle a la colección.

La composición inicial se transforma progresivamente en una presentación de prendas.

Explora:

- Secciones ancladas con ScrollTrigger.
- Scrubbing controlado.
- Transiciones por máscaras.
- Fotografías que cambian de escala.
- Cambios de composición.
- Tipografía que se desplaza alrededor de los productos.
- Elementos gráficos inspirados en carteles urbanos.

Construye tres o cuatro momentos principales con suficiente personalidad.

No conviertas toda la página en una sucesión interminable de secciones ancladas.

En dispositivos móviles, adapta o reemplaza las secuencias que afecten la navegación.

# 12. COLECCIONES — EXPERIENCIAS CINEMATOGRÁFICAS

Transforma la sección actual de colecciones.

Conserva las categorías reales provenientes de fetchCategories().

En lugar de utilizar únicamente tarjetas rectangulares, crea una experiencia editorial con:

- Imágenes de gran formato.
- Titulares gigantes.
- Composiciones asimétricas.
- Revelados personalizados.
- Movimiento de cámara.
- Transiciones entre fotografías.
- Navegación clara hacia las categorías.

Diferencia visualmente streetwear y moda formal si ambas categorías están disponibles.

Cada colección debe sentirse como una campaña fotográfica.

No inventes categorías ni productos.

# 13. GALERÍA HORIZONTAL INTERACTIVA

Crea, si existe contenido suficiente, una experiencia horizontal para descubrir prendas destacadas o novedades.

Utiliza una secuencia que pueda incluir:

- Desplazamiento horizontal vinculado al scroll vertical.
- Fotografías de gran tamaño.
- Numeración editorial.
- Indicador de progreso.
- Transiciones entre productos.
- Movimiento tipográfico coordinado.

Permite navegar mediante teclado, botones o gestos táctiles.

Proporciona una alternativa vertical accesible.

No ocultes el catálogo principal detrás de una animación.

# 14. WEBGL Y SHADERS

Quiero al menos evaluar una animación visual realmente avanzada basada en GPU.

Posibles experimentos:

- Distorsión controlada de una fotografía mediante displacement shader.
- Transición entre dos imágenes utilizando una textura de desplazamiento.
- Deformación ondulada sutil al interactuar con una campaña.
- Corona vectorial o tridimensional que responde al movimiento del cursor.

Implementa únicamente la opción que mejor encaje con la identidad visual.

No deformes las fotografías hasta impedir que el cliente aprecie el producto.

Aplica estos efectos en zonas editoriales, no en las imágenes destinadas a verificar detalles de compra.

WebGL debe cargarse de forma diferida y tener una alternativa estática para dispositivos incompatibles o de bajo rendimiento.

No instales Three.js solo para afirmar que la página utiliza 3D.

# 15. PRODUCT CARDS 2.0

Rediseña src/components/store/ProductCard.tsx.

La versión actual incluye imagen principal, imagen secundaria en hover, disponibilidad, etiquetas, precios y colores.

Conserva esa lógica.

Eleva la experiencia mediante:

- Revelado fotográfico personalizado.
- Transición entre imágenes con máscaras.
- Movimiento de profundidad sutil.
- Microinteracción del nombre y precio.
- Indicador editorial de categoría.
- Acciones rápidas cuando sean funcionales.
- Estados hover refinados.
- Animación de transición hacia la ficha.

Conserva los productos agotados correctamente identificados.

No permitas agregar variantes sin stock.

La experiencia móvil no debe depender del hover.

Mantén las fotografías, precios, descuentos y variantes procedentes del backend real.

# 16. SHARED ELEMENT TRANSITIONS

Implementa una transición visual entre las tarjetas del catálogo y ProductPage.tsx.

Quiero que, cuando sea técnicamente viable, la fotografía seleccionada parezca expandirse desde su posición en el catálogo hasta ocupar la galería de producto.

Evalúa GSAP Flip o View Transitions API según compatibilidad.

Conserva:

- React Router.
- Historial de navegación.
- Enlaces directos.
- Accesibilidad.
- Scroll restoration.
- Navegación mediante teclado.

Crea una alternativa fluida sin shared elements cuando el navegador o la carga de datos no permitan realizar la transición.

# 17. PRODUCT PAGE EXPERIENCE

Eleva la ficha de producto existente.

Incluye:

- Galería visual refinada.
- Transiciones entre imágenes.
- Zoom.
- Interacciones táctiles.
- Presentación editorial del nombre.
- Selector de talla y color con feedback.
- Información de stock.
- Precio visible.
- Botón de agregar al carrito.

La selección debe seguir dependiendo del inventario real.

Utiliza animaciones rápidas para confirmar acciones, cambios de variante y estados.

No sacrifiques la claridad del proceso de compra por la estética.

# 18. CARRITO CON ANIMACIONES PROFESIONALES

Mejora CartDrawer.tsx, CartLine.tsx y CartPage.tsx.

Implementa:

- Apertura y cierre coreografiados.
- Aparición escalonada de productos.
- Animaciones de cantidad.
- Eliminación de productos con transición de layout.
- Feedback al agregar una prenda.
- Actualización animada del total.
- Transición visual hacia checkout.

Puedes implementar una animación donde la imagen del producto se dirige visualmente hacia el indicador del carrito.

Esa animación no debe retrasar la actualización real del estado ni interceptar clics.

El drawer debe conservar el foco atrapado, cierre con Escape y navegación accesible.

# 19. HEADER Y MENÚ DE NAVEGACIÓN

Rediseña Header.tsx.

Quiero un header minimalista, editorial y premium.

Explora:

- Transición del logotipo según el scroll.
- Indicadores animados de navegación.
- Menú desplegable a pantalla completa.
- Tipografía gigante para categorías.
- Revelado de enlaces mediante máscaras.
- Fotografías configurables dentro del menú, si existen.
- Animación de búsqueda.
- Indicador de carrito.

El menú debe seguir siendo rápido, accesible y fácil de cerrar.

No añadas efectos magnéticos que dificulten pulsar enlaces.

# 20. BANNER PROMOCIONAL

La portada actual incluye un banner configurable mediante promo_title, promo_text, promo_link y promo_image_url.

Transfórmalo en una sección editorial de alto impacto.

Utiliza:

- Tipografía de póster.
- Imágenes configurables.
- Movimiento sincronizado con el scroll.
- Transición gráfica de fondo.
- CTA visible.

Respeta las promociones y mensajes configurados por el propietario.

No inventes porcentajes de descuento.

# 21. CORONA INTERACTIVA

Utiliza la corona de KINGDOM como elemento gráfico distintivo.

Crea una animación personalizada mediante SVG, CSS o WebGL según convenga.

Puede aparecer como:

- Sello de campaña.
- Elemento de transición.
- Marca de agua gráfica.
- Objeto que responde sutilmente al cursor.
- Cierre cinematográfico de la portada.

No repitas la corona decorativamente en todas las secciones.

Cuando el propietario entregue el logo oficial, debe poder sustituirse sin reconstruir toda la aplicación.

# 22. MOTION SYSTEM

Crea un documento MOTION.md.

Define:

- Duraciones.
- Curvas de movimiento.
- Tipos de transición.
- Reglas para entradas y salidas.
- Comportamiento según dispositivo.
- Movimiento reducido.
- Animaciones de interfaz.
- Animaciones cinematográficas.
- Presupuesto de rendimiento.
- Reglas de limpieza y desmontaje.

Usa una jerarquía de movimiento:

Microinteracciones: rápidas y discretas.

Transiciones de interfaz: fluidas y funcionales.

Secuencias editoriales: expresivas y cinematográficas.

Momentos protagonistas: ambiciosos y memorables.

Cada sección debe tener una identidad de movimiento coherente con su propósito.

# 23. EXPERIENCIA MÓVIL DE NIVEL PREMIUM

Diseña específicamente para móviles.

El público de KINGDOM compra principalmente desde el celular.

Prioriza:

- Hero diseñado para formato vertical.
- Navegación con una mano.
- Interacciones táctiles.
- Fotografías correctamente encuadradas.
- Catálogo de exploración rápida.
- Botones accesibles.
- Movimiento fluido.
- Menú móvil personalizado.
- Carrito fácil de utilizar.
- Checkout sin distracciones.

Adapta las escenas WebGL, parallax y scroll storytelling al rendimiento real de dispositivos móviles.

No simules gestos de ratón en pantallas táctiles.

No permitas desbordamientos horizontales accidentales.

# 24. PANEL ADMINISTRATIVO

NO conviertas /admin en una experiencia cinematográfica.

El panel es una herramienta de trabajo diario.

Conserva:

- Productos.
- Fotografías.
- Categorías.
- Tallas.
- Colores.
- Inventario.
- Pedidos.
- Historial.
- Configuración.
- Gestión del equipo.
- Solicitudes de datos personales.
- Permisos de usuario.

Mejora únicamente coherencia visual, legibilidad y microinteracciones funcionales cuando resulte necesario.

No rompas la capacidad del propietario para administrar la tienda sin conocimientos técnicos.

# 25. BACKEND Y SEGURIDAD — NO ROMPER

Conserva Supabase y su arquitectura actual.

No modifiques innecesariamente:

- Migraciones.
- RLS.
- Auth.
- Storage.
- Roles.
- Políticas de inventario.
- Funciones de pedidos.
- Historial de movimientos.
- Auditoría.
- Validaciones de precio.
- Seguridad de los datos personales.

El pedido debe guardarse primero en la base de datos mediante el mecanismo existente y después abrir WhatsApp.

Abrir WhatsApp no significa que el pedido esté confirmado o pagado.

No sustituyas el backend real por datos ficticios para facilitar el rediseño.

Nunca expongas la service_role key.

Utiliza entornos locales o de prueba para cualquier operación relacionada con pedidos, usuarios e inventario.

# 26. FOTOGRAFÍAS Y RECURSOS

PRODUCT.md indica que todavía faltan fotografías oficiales y otros materiales.

Utiliza:

- Fotografías auténticas cargadas desde el panel.
- Imágenes del catálogo existente.
- Fotografías oficiales autorizadas.
- Recursos gráficos originales que no falseen productos.

Si necesitas datos para probar la experiencia, utiliza el catálogo DEMO existente únicamente en un entorno de desarrollo y conserva su identificación.

No publiques productos DEMO como reales.

Si faltan fotografías de campaña, utiliza una composición gráfica basada en tipografía y recursos propios hasta que el propietario las entregue.

Documenta las fotografías necesarias para alcanzar el resultado definitivo.

# 27. RENDIMIENTO EXTREMO

Las animaciones deben ser impresionantes sin destruir la velocidad de la página.

Implementa:

- Carga diferida de dependencias pesadas.
- Code splitting.
- Imágenes optimizadas.
- Animaciones basadas en transform y opacity cuando corresponda.
- Pausa de escenas fuera del viewport.
- Límites de resolución y device pixel ratio en WebGL.
- Limpieza de timelines y listeners.
- Eliminación de animaciones duplicadas.
- Prevención de layout shifts.
- Fallbacks para GPU de bajo rendimiento.

No cargues Three.js y escenas WebGL pesadas antes de que sean necesarias.

Mide Core Web Vitals y Lighthouse antes y después.

Objetivos:

- LCP ≤ 2,5 segundos.
- CLS ≤ 0,1.
- INP ≤ 200 ms.
- Lighthouse móvil superior a 90 cuando sea viable.

No inventes resultados ni garantices métricas que dependen del dispositivo y la conexión.

# 28. ACCESIBILIDAD

Mantén el objetivo WCAG AA.

Comprueba:

- Navegación por teclado.
- Foco visible.
- Etiquetas semánticas.
- Contraste.
- Lectores de pantalla.
- Movimiento reducido.
- Objetivos táctiles.
- Modales accesibles.
- Estados de carga, error y vacío.

Cuando prefers-reduced-motion esté activo, desactiva también las animaciones JavaScript, ScrollTrigger y WebGL innecesarias.

No te limites a reducir las duraciones mediante CSS.

El contenido debe seguir siendo completamente funcional sin animaciones.

# 29. CONTROL DE CALIDAD VISUAL OBLIGATORIO

Antes de modificar, ejecuta la versión original y toma capturas.

Después del rediseño:

1. Abre el sitio en un navegador real.
2. Recorre toda la página.
3. Graba secuencias de desplazamiento.
4. Evalúa las animaciones.
5. Detecta problemas de composición.
6. Comprueba la carga de imágenes.
7. Inspecciona la tienda en móviles.
8. Comprueba que el producto sigue siendo protagonista.
9. Corrige cualquier apariencia de plantilla genérica.
10. Realiza al menos dos rondas de revisión y refinamiento.

Prueba resoluciones:

- 1920 px.
- 1440 px.
- 1280 px.
- 768 px.
- 390 px.
- 360 px.

Utiliza Playwright y las herramientas visuales disponibles.

Captura comparativas antes y después.

No declares que una animación funciona correctamente solo porque el código compila.

# 30. PRUEBAS FUNCIONALES

Ejecuta los comandos existentes:

- npm run typecheck
- npm test
- npm run build

Ejecuta npm run test:db únicamente contra la base de datos local de pruebas correctamente configurada.

Comprueba:

- Inicio.
- Navegación.
- Categorías.
- Filtros.
- Búsqueda.
- Fichas de producto.
- Tallas y colores.
- Stock.
- Carrito persistente.
- Checkout.
- Registro de pedidos de prueba.
- Flujo de WhatsApp sin enviar mensajes reales.
- Panel administrativo.
- Permisos.
- Movimiento reducido.
- Errores de consola.
- Cambios de ruta.
- Rendimiento.

Las funcionalidades anteriores al rediseño deben seguir funcionando.

# 31. CRITERIOS DE ACEPTACIÓN

Califica el resultado del 1 al 10 en:

- Dirección artística.
- Originalidad.
- Identidad de marca.
- Motion graphics.
- Calidad de transiciones.
- Tipografía.
- Fotografía.
- Experiencia móvil.
- Rendimiento.
- Accesibilidad.
- Funcionalidad comercial.
- Calidad del código.

Justifica la evaluación con capturas y pruebas.

No te otorgues puntuaciones perfectas sin evidencia.

Si detectas problemas importantes, corrígelos antes de finalizar.

# 32. ENTREGABLES

Entrega:

- Proyecto KINGDOM BGA completamente mejorado.
- Rama independiente con cambios revisables.
- Vista previa funcional.
- DESIGN.md actualizado.
- MOTION.md.
- RESEARCH.md.
- Informe de animaciones implementadas.
- Comparativas antes y después.
- Capturas móviles y de escritorio.
- Grabación del recorrido, cuando las herramientas lo permitan.
- Pruebas funcionales.
- Métricas reales de rendimiento.
- Relación de agentes y skills utilizados.
- Limitaciones y recursos pendientes.

Prepara un despliegue de vista previa en Vercel cuando exista autorización y configuración disponible.

No sobrescribas producción, no hagas merge a main y no modifiques la base de datos real sin autorización.

# INSTRUCCIÓN FINAL

NO quiero solamente un plan.

NO quiero una tienda genérica.

NO quiero que cambies los colores y agregues tres animaciones de aparición.

Quiero una experiencia creativa extraordinaria.

Investiga, diseña, implementa, anima, ejecuta, observa, critica y perfecciona.

Tienes libertad para realizar un rediseño ambicioso de toda la tienda pública, pero debes conservar su arquitectura comercial, datos reales, seguridad y funcionamiento.

Si una animación parece básica, vuelve a trabajarla.

Si una sección parece una plantilla, rediseñala.

Si la experiencia móvil es mediocre, reconstruye su composición.

Si una dependencia perjudica el rendimiento, reemplázala.

El resultado debe ser una tienda que genere una reacción de sorpresa desde el primer segundo y que, al mismo tiempo, permita comprar ropa de manera rápida, natural y segura.

Construye KINGDOM BGA 2.0.
