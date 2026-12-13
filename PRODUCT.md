# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Principal:** público mixto. Jóvenes urbanos que buscan streetwear y adultos que buscan ropa formal con diseño premium. Compran sobre todo desde el celular, en Bucaramanga y el resto de Colombia. (Confirmado por el propietario el 2026-12-13.)
- **Secundario:** el propietario y su personal. Usan el panel privado (`/admin`) a diario para registrar prendas, actualizar stock y gestionar pedidos. No saben programar.

## Product Purpose

Tienda virtual de KINGDOM BGA. El cliente explora el catálogo, elige talla y color con stock real y envía el pedido. El pedido se guarda en la base de datos con un número único y continúa por WhatsApp, donde la tienda confirma disponibilidad, envío y pago. El éxito es que el propietario venda y opere la tienda a diario sin depender de un programador.

## Positioning

Marca local de Bucaramanga con atención directa y cercana por WhatsApp. (Confirmado por el propietario.) Cada pedido termina en una conversación con la tienda, no en un checkout automático.

## Operating Context

- Bio pública de Instagram @kingdom.bga: «Kingdom 👑 / Streetwear · Formal · Diseños premium / 📍 Bucaramanga — Envíos a todo Colombia 📦 / Pa' los que chirrean de verdad». Destacados: COLECCIÓN, PREMIOS, ARTISTAS, UBICACIÓN.
- Flujo de venta: catálogo → carrito → checkout → pedido guardado → WhatsApp. No hay pasarela de pagos. Un pedido no está pagado hasta que la tienda lo confirma.
- Inventario por talla × color, con política configurable: reservar al crear el pedido o descontar al confirmarlo.

## Capabilities and Constraints

- Stack existente: React + TypeScript + Vite + Tailwind v4 + Supabase (Postgres con RLS, Auth, Storage).
- Solo en español de Colombia. Precios en COP, sin decimales.
- Marco legal: Ley 1581 de 2012 (habeas data), Ley 1480 de 2011 (Estatuto del Consumidor) y Ley 527 de 1999.
- **Pendiente del propietario:** razón social, NIT, dirección legal, correo de contacto, número de WhatsApp, costos y tiempos de envío, medios de pago, y condiciones de cambios y garantía.

## Brand Commitments

- Nombre: **KINGDOM BGA**. Símbolo: corona 👑.
- Voz: cercana, urbana y directa («Pa' los que chirrean de verdad»), sin promesas infladas.
- **El propietario tiene logo y colores oficiales que aún no ha entregado.** La paleta actual (papel, tinta, azul real) y el logotipo tipográfico son provisionales. Cuando lleguen, el diseño debe adaptarse a ellos. El logo ya se puede subir desde /admin/configuración.

## Evidence on Hand

- No hay fotos de producto, reseñas, testimonios ni cifras de ventas. **No inventarlos.** Las imágenes de producto y de portada se suben desde el panel.
- Los datos de demostración, si se cargan, deben ir claramente marcados como DEMO.

## Product Principles

1. Inventario real: nunca se puede elegir ni comprar una talla o color agotado.
2. WhatsApp es el cierre, no un adorno: primero se guarda el pedido y después se abre el chat.
3. El propietario administra todo desde el panel, sin código.
4. No inventar datos comerciales ni legales: se muestran como PENDIENTE hasta que el propietario los complete.

## Accessibility & Inclusion

Objetivo WCAG 2.1 AA: navegación por teclado, foco visible, contraste AA, respeto por `prefers-reduced-motion` y texto legible en móvil.
