# Movimiento de KINGDOM BGA

El cartel se imprime en la primera visita. Al bajar, la plancha se separa del wordmark, las colecciones muestran sus fotos y la composición cede el espacio a la compra. Cada acción conserva su significado con movimiento reducido.

| Uso | Tiempo | Curva y tratamiento |
| --- | --- | --- |
| Foco y selección | 120–200 ms | Respuesta inmediata del control. Cambios breves de color o escala cuando aportan confirmación. |
| Navegación, búsqueda, carrito | 180–420 ms | Salidas más cortas que las entradas. Máscaras de enlaces y desplazamientos con desaceleración. |
| Galería de producto | 220–390 ms | Cambio de foto, zoom y transición nativa cuando existe la foto de origen. El control sigue activo durante el cambio. |
| Cartel de apertura | 1,18 s como máximo | El contorno de la corona, la placa y las letras tienen entradas solapadas. El texto cambia el peso y el ancho de Archivo y emerge desde una máscara. |
| Planos editoriales | Scroll nativo con interpolación de 0,4–0,5 s | Profundidad en la cubierta, encuadre en las colecciones y barrido de tinta en la promoción. Cada escena usa su propio disparador y carece de anclaje. |

## Comportamiento

- La apertura visual conserva la navegación y el CTA en el mismo documento. Se puede omitir durante la secuencia, y se ejecuta una vez por sesión. Los montajes siguientes conservan el cartel y el movimiento de scroll compatible.
- El escritorio con puntero preciso tiene profundidad de scroll. El móvil usa un cartel vertical y una galería horizontal nativa con botones, teclado y opción de cuadrícula. El modo reducido presenta la cuadrícula directamente.
- La ficha conserva su espacio fotográfico durante la carga. Con una foto disponible, la transición nativa de React captura la imagen de origen y la enlaza con la ficha o su esqueleto. El acceso directo, las fotos ausentes y los navegadores incompatibles mantienen la navegación normal.
- La trama WebGL se reserva para la corona provisional, carga al acercar el puntero, y dibuja como máximo una vez por fotograma únicamente en respuesta a eventos. El cartel SVG mantiene el encuadre y la identidad provisional aunque falle la GPU.
- Cambiar la preferencia de movimiento desmonta las secuencias y desconecta el shader. Los componentes públicos conservan el contenido, la selección, el foco y las acciones.

## Presupuesto y limpieza

- GSAP es la única dependencia de movimiento añadida. ScrollTrigger usa scroll nativo. WebGL usa un triángulo y un fragment shader locales, sin texturas externas. La capa usa DPR de hasta 1,25 y un máximo de 800 px en su dimensión mayor.
- Las imágenes editoriales reservan dimensiones. La foto de portada solicita prioridad alta. La galería y las escenas bajo el primer pliegue difieren imágenes según su posición.
- Las animaciones CSS gobiernan estados instantáneos y los diálogos. GSAP gobierna la apertura y los planos editoriales. La API nativa anima la imagen compartida y Web Animations API anima valores y reordenamientos perceptibles del carrito.
- Cada efecto revierte el contexto GSAP o cancela sus animaciones y elimina sus observadores, listeners y fotogramas pendientes. Los resultados de importaciones asíncronas se descartan tras desmontar o cambiar preferencias. Los datos de categoría y promoción permiten volver a calcular disparadores cuando cambia la composición.
- El objetivo de producción sigue siendo LCP ≤ 2,5 s, CLS ≤ 0,1 e INP ≤ 200 ms. Los valores de laboratorio corresponden al dispositivo, escenario y navegador descritos en el informe.

[GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) · [GSAP matchMedia](https://gsap.com/docs/v3/GSAP/gsap.matchMedia%28%29/) · [View Transitions en React](https://react.dev/reference/react/ViewTransition) · [Buenas prácticas WebGL](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)
