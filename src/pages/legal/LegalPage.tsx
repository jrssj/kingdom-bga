import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Container } from '../../components/store/Section'
import { useConsent } from '../../context/ConsentContext'
import { useSettings } from '../../context/SettingsContext'
import { useSeo } from '../../lib/seo'
import type { StoreSettings } from '../../types/domain'
import NotFoundPage from '../store/NotFoundPage'

/**
 * Páginas legales con base en la normativa colombiana:
 * Ley 1581 de 2012 y Decreto 1377 de 2013 (compilado en el Decreto 1074 de 2015),
 * Ley 1480 de 2011 (Estatuto del Consumidor) y Ley 527 de 1999 (comercio electrónico).
 *
 * IMPORTANTE: los datos marcados como PENDIENTE deben completarse en
 * /admin/configuracion y el texto final debe revisarlo un abogado antes de publicar.
 */

const LAST_UPDATED = '13 de diciembre de 2026'

/** Valor configurado o marca visible de dato pendiente. */
function Pending({ value, label }: { value?: string | null; label: string }) {
  if (value && value.trim()) return <strong>{value}</strong>
  return (
    <mark className="rounded bg-warning-soft px-1 py-0.5 font-semibold text-warning [box-decoration-break:clone]" title="Dato pendiente de completar por el propietario">
      [PENDIENTE: {label}]
    </mark>
  )
}

interface Doc {
  title: string
  description: string
  render: (s: StoreSettings | undefined, ctx: { storeName: string; openPreferences: () => void }) => ReactNode
}

const responsable = (s: StoreSettings | undefined, storeName: string) => (
  <ul>
    <li>Nombre comercial: <strong>{storeName}</strong></li>
    <li>Razón social o nombre del titular: <Pending value={s?.legal_name} label="razón social o nombre completo" /></li>
    <li>NIT o cédula: <Pending value={s?.legal_id} label="NIT" /></li>
    <li>Domicilio y dirección: <Pending value={s?.legal_address} label="dirección física" /></li>
    <li>Correo para asuntos de datos personales: <Pending value={s?.privacy_email ?? s?.contact_email} label="correo de contacto" /></li>
    <li>Teléfono: <Pending value={s?.contact_phone} label="teléfono de contacto" /></li>
  </ul>
)

const DOCS: Record<string, Doc> = {
  privacidad: {
    title: 'Política de privacidad',
    description: 'Cómo recolectamos, usamos y protegemos tus datos personales cuando compras en la tienda.',
    render: (s, { storeName }) => (
      <>
        <p>
          En {storeName} respetamos tu privacidad. Esta política explica qué datos recolectamos en esta tienda virtual, para qué los
          usamos y cómo puedes ejercer tus derechos. El tratamiento detallado está en la{' '}
          <Link to="/legal/tratamiento-de-datos">Política de tratamiento de datos personales</Link>, que forma parte de este documento.
        </p>
        <h2>Responsable</h2>
        {responsable(s, storeName)}
        <h2>Qué datos recolectamos</h2>
        <ul>
          <li>Al hacer un pedido: nombre completo, número de celular, ciudad, dirección, barrio e información adicional de entrega.</li>
          <li>Al enviar una solicitud de datos personales: nombre, correo, documento (opcional), celular (opcional) y el contenido de la solicitud.</li>
          <li>Datos técnicos mínimos necesarios para el funcionamiento y la seguridad del sitio (por ejemplo, la dirección IP usada para limitar solicitudes abusivas).</li>
        </ul>
        <p>No solicitamos datos sensibles ni datos de tarjetas. En esta tienda no se procesan pagos en línea.</p>
        <h2>Para qué los usamos</h2>
        <ul>
          <li>Registrar y gestionar tu pedido, confirmar disponibilidad, coordinar el pago y la entrega.</li>
          <li>Comunicarnos contigo por WhatsApp o teléfono sobre tu pedido.</li>
          <li>Atender garantías, cambios, devoluciones, peticiones, quejas y reclamos.</li>
          <li>Cumplir obligaciones legales, contables y tributarias.</li>
        </ul>
        <h2>WhatsApp</h2>
        <p>
          Al finalizar un pedido se abre WhatsApp con un mensaje que contiene los datos del pedido. WhatsApp es un servicio de un tercero
          con sus propias políticas de privacidad; el mensaje solo se envía si tú decides enviarlo.
        </p>
        <h2>Con quién compartimos tus datos</h2>
        <p>
          Solo con proveedores necesarios para operar: el proveedor de infraestructura en la nube donde se aloja la base de datos (que
          puede estar ubicado fuera de Colombia) y la empresa transportadora que realice la entrega. No vendemos tus datos.
        </p>
        <h2>Cookies</h2>
        <p>
          Consulta la <Link to="/legal/cookies">Política de cookies</Link>. Las cookies analíticas y de marketing solo se activan si las aceptas.
        </p>
        <h2>Tus derechos</h2>
        <p>
          Puedes conocer, actualizar, rectificar y suprimir tus datos o revocar la autorización. Hazlo desde el{' '}
          <Link to="/datos-personales">formulario de derechos de habeas data</Link> o escribiendo a{' '}
          <Pending value={s?.privacy_email ?? s?.contact_email} label="correo de contacto" />.
        </p>
      </>
    ),
  },

  'tratamiento-de-datos': {
    title: 'Política de tratamiento de datos personales',
    description: 'Política de tratamiento de datos personales conforme a la Ley 1581 de 2012 y sus normas reglamentarias.',
    render: (s, { storeName }) => (
      <>
        <p>
          Esta política se expide en cumplimiento de la Ley Estatutaria 1581 de 2012, el Decreto 1377 de 2013 (compilado en el Decreto
          Único Reglamentario 1074 de 2015) y demás normas que las modifiquen o complementen.
        </p>
        <h2>1. Responsable del tratamiento</h2>
        {responsable(s, storeName)}
        <h2>2. Tratamiento y finalidades</h2>
        <p>Los datos se recolectan, almacenan, usan, circulan y suprimen con las siguientes finalidades:</p>
        <ul>
          <li>Gestionar pedidos: registro, confirmación, facturación cuando aplique, despacho y entrega.</li>
          <li>Contactar al titular por WhatsApp, llamada o mensaje sobre el estado de su pedido.</li>
          <li>Atender peticiones, quejas, reclamos, garantías, cambios y devoluciones.</li>
          <li>Cumplir obligaciones legales y requerimientos de autoridades competentes.</li>
          <li>Solo con autorización adicional y expresa: enviar información comercial y promocional.</li>
        </ul>
        <h2>3. Derechos del titular (art. 8, Ley 1581 de 2012)</h2>
        <ul>
          <li>Conocer, actualizar y rectificar sus datos personales.</li>
          <li>Solicitar prueba de la autorización otorgada.</li>
          <li>Ser informado sobre el uso que se ha dado a sus datos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC), una vez agotado el trámite ante el responsable.</li>
          <li>Revocar la autorización y/o solicitar la supresión de sus datos cuando no exista un deber legal o contractual de conservarlos.</li>
          <li>Acceder gratuitamente a sus datos personales.</li>
        </ul>
        <h2>4. Autorización</h2>
        <p>
          La autorización se obtiene de forma previa, expresa e informada mediante la casilla de aceptación del formulario de pedido. Se
          conserva registro de la fecha y la versión de la política aceptada (versión vigente:{' '}
          <strong>{s?.privacy_policy_version ?? '1.0'}</strong>).
        </p>
        <h2>5. Procedimiento para consultas y reclamos</h2>
        <h3>Canales</h3>
        <ul>
          <li>Formulario en línea: <Link to="/datos-personales">solicitud de derechos de habeas data</Link>.</li>
          <li>Correo electrónico: <Pending value={s?.privacy_email ?? s?.contact_email} label="correo de contacto" />.</li>
        </ul>
        <h3>Consultas (art. 14)</h3>
        <p>
          Se atienden en un término máximo de diez (10) días hábiles contados a partir de su recibo. Si no es posible atenderla en ese
          término, se informarán los motivos y la nueva fecha, que no podrá superar cinco (5) días hábiles adicionales.
        </p>
        <h3>Reclamos (art. 15)</h3>
        <p>
          Para corrección, actualización, supresión o por presunto incumplimiento. El reclamo debe incluir identificación del titular,
          descripción de los hechos, dirección o medio de respuesta y los documentos que se quieran hacer valer. Si está incompleto, se
          pedirá completarlo dentro de los cinco (5) días siguientes; si pasan dos (2) meses sin respuesta, se entenderá desistido. El
          término máximo de respuesta es de quince (15) días hábiles, prorrogable hasta por ocho (8) días hábiles más, informando los
          motivos.
        </p>
        <h2>6. Seguridad</h2>
        <p>
          Aplicamos medidas técnicas y administrativas razonables: acceso restringido por roles, cifrado en tránsito, contraseñas
          gestionadas por un proveedor de autenticación y registro de cambios.
        </p>
        <h2>7. Transferencia y transmisión</h2>
        <p>
          Los datos se alojan en servicios de infraestructura en la nube que pueden estar ubicados fuera de Colombia, bajo condiciones de
          seguridad y confidencialidad. Se comparten con transportadoras únicamente los datos necesarios para la entrega.
        </p>
        <h2>8. Vigencia</h2>
        <p>
          Esta política rige desde su publicación. Los datos se conservarán durante el tiempo necesario para las finalidades descritas y
          para cumplir obligaciones legales.
        </p>
      </>
    ),
  },

  cookies: {
    title: 'Política de cookies',
    description: 'Qué cookies y almacenamiento usa la tienda, para qué sirven y cómo cambiar tus preferencias.',
    render: (_s, { openPreferences }) => (
      <>
        <p>
          Las cookies y tecnologías similares (como el almacenamiento local del navegador) guardan pequeñas piezas de información en tu
          dispositivo. Las clasificamos así:
        </p>
        <h2>1. Necesarias (siempre activas)</h2>
        <ul>
          <li><code>kb_cart_v1</code>: guarda tu carrito para que no se pierda al recargar. Almacenamiento local, hasta que lo vacíes.</li>
          <li><code>kb_cookie_consent</code>: guarda tu decisión sobre cookies. Almacenamiento local.</li>
          <li><code>kb_last_order</code>: muestra la confirmación del pedido recién creado. Se borra al cerrar la pestaña.</li>
          <li><code>kb-auth</code>: sesión del panel administrativo. Solo para personal autorizado.</li>
        </ul>
        <h2>2. Analíticas (opcionales)</h2>
        <p>
          Si la tienda activa una herramienta de medición (por ejemplo, Google Analytics), solo se carga si aceptas esta categoría. Sirve
          para conocer de forma agregada cuántas personas visitan la tienda.
        </p>
        <h2>3. Marketing (opcionales)</h2>
        <p>
          Si la tienda activa un píxel publicitario (por ejemplo, el de Meta), solo se carga si aceptas esta categoría. Sirve para medir
          campañas y mostrar anuncios relacionados.
        </p>
        <h2>Cambiar tus preferencias</h2>
        <p>
          Puedes cambiar tu decisión en cualquier momento:{' '}
          <button type="button" onClick={openPreferences} className="font-semibold text-royal underline underline-offset-2">
            abrir preferencias de cookies
          </button>
          . También puedes borrar las cookies desde la configuración de tu navegador.
        </p>
        <p>
          Esta tienda no incrusta contenido de redes sociales: los enlaces a Instagram y WhatsApp te llevan a esos servicios solo cuando
          haces clic.
        </p>
      </>
    ),
  },

  terminos: {
    title: 'Términos y condiciones',
    description: 'Condiciones de uso de la tienda virtual y del proceso de pedidos por WhatsApp.',
    render: (s, { storeName }) => (
      <>
        <p>
          Estos términos regulan el uso de la tienda virtual de {storeName} y la realización de pedidos. Al hacer un pedido aceptas estas
          condiciones, en concordancia con la Ley 1480 de 2011 (Estatuto del Consumidor) y la Ley 527 de 1999.
        </p>
        <h2>1. Identificación del vendedor</h2>
        {responsable(s, storeName)}
        <h2>2. Cómo funciona un pedido</h2>
        <ol className="mb-4 list-decimal space-y-1 pl-6">
          <li>Seleccionas productos, talla, color y cantidad, y completas tus datos de entrega.</li>
          <li>El pedido se registra con un número único y se abre WhatsApp con el detalle.</li>
          <li>La tienda confirma disponibilidad, costo de envío, forma de pago y tiempo de entrega.</li>
          <li>El contrato de compraventa se perfecciona cuando ambas partes confirman el pedido y se acuerda el pago.</li>
        </ol>
        <p>Registrar un pedido o abrir WhatsApp no implica pago ni confirmación de la compra.</p>
        <h2>3. Precios y disponibilidad</h2>
        <p>
          Los precios se muestran en pesos colombianos (COP) e incluyen los impuestos aplicables, salvo indicación en contrario. El costo
          del envío no está incluido y se informa antes de confirmar. El inventario se valida en tiempo real; si una unidad deja de estar
          disponible antes de la confirmación, se informará y no se cobrará.
        </p>
        <h2>4. Formas de pago</h2>
        <p>
          Medios de pago aceptados: <Pending value={null} label="medios de pago (transferencia, Nequi, contra entrega, etc.)" />. Los
          datos de pago solo se comparten por los canales oficiales de la tienda.
        </p>
        <h2>5. Derecho de retracto</h2>
        <p>
          En las ventas a distancia, el consumidor puede ejercer el derecho de retracto dentro de los cinco (5) días hábiles siguientes a
          la entrega del producto (art. 47, Ley 1480 de 2011). El producto debe devolverse en las mismas condiciones en que se recibió y
          los costos de transporte de la devolución corren por cuenta del consumidor. El dinero se reintegra dentro de los treinta (30)
          días calendario siguientes al ejercicio del derecho. Las excepciones legales están en el mismo artículo.
        </p>
        <h2>6. Garantía</h2>
        <p>
          Los productos cuentan con la garantía legal de calidad, idoneidad y seguridad. Término de garantía:{' '}
          <Pending value={null} label="término de garantía de las prendas" />. Detalles en la{' '}
          <Link to="/legal/cambios-y-devoluciones">Política de cambios y devoluciones</Link>.
        </p>
        <h2>7. Peticiones, quejas y reclamos</h2>
        <p>
          Puedes presentarlos por WhatsApp o al correo <Pending value={s?.contact_email} label="correo de contacto" />. Si no quedas
          satisfecho, puedes acudir a la Superintendencia de Industria y Comercio.
        </p>
        <h2>8. Propiedad intelectual</h2>
        <p>Las marcas, diseños, fotografías y contenidos del sitio pertenecen a {storeName} o a sus titulares y no pueden usarse sin autorización.</p>
      </>
    ),
  },

  'cambios-y-devoluciones': {
    title: 'Política de cambios y devoluciones',
    description: 'Condiciones para cambios de talla, devoluciones, retracto y garantía.',
    render: (s) => (
      <>
        {s?.returns_policy ? (
          <div className="whitespace-pre-line">{s.returns_policy}</div>
        ) : (
          <>
            <p>
              <Pending value={null} label="el propietario debe redactar sus condiciones comerciales de cambios en /admin/configuración" />
            </p>
            <h2>Cambios</h2>
            <ul>
              <li>Plazo para solicitar un cambio: <Pending value={null} label="número de días" />.</li>
              <li>Condiciones de la prenda: <Pending value={null} label="por ejemplo, sin uso, con etiquetas" />.</li>
              <li>Costo del envío del cambio: <Pending value={null} label="quién asume el costo" />.</li>
            </ul>
          </>
        )}
        <h2>Derecho de retracto (siempre aplica)</h2>
        <p>
          Puedes retractarte de la compra dentro de los cinco (5) días hábiles siguientes a la entrega, conforme al artículo 47 de la Ley
          1480 de 2011, devolviendo el producto en las mismas condiciones en que lo recibiste. Los costos de transporte de la devolución
          corren por tu cuenta y el dinero se reintegra dentro de los treinta (30) días calendario siguientes.
        </p>
        <h2>Garantía legal (siempre aplica)</h2>
        <p>
          Si un producto presenta defectos de calidad, tienes derecho a la garantía legal: reparación, cambio o devolución del dinero en
          los términos de la Ley 1480 de 2011. Escríbenos por WhatsApp con tu número de pedido y fotos del defecto.
        </p>
      </>
    ),
  },

  envios: {
    title: 'Política de envíos',
    description: 'Cobertura, costos y tiempos de entrega de los pedidos.',
    render: (s) => (
      <>
        {s?.shipping_policy ? (
          <div className="whitespace-pre-line">{s.shipping_policy}</div>
        ) : (
          <>
            <p>Realizamos envíos desde Bucaramanga a toda Colombia.</p>
            <ul>
              <li>Costo de envío: <Pending value={null} label="tarifas o forma de cálculo" />. Siempre se confirma por WhatsApp antes del pago.</li>
              <li>Tiempo de despacho: <Pending value={null} label="días hábiles para despachar" />.</li>
              <li>Tiempo de entrega estimado: <Pending value={null} label="días hábiles según la ciudad" />.</li>
              <li>Transportadora: <Pending value={null} label="empresa transportadora" />.</li>
              <li>Entregas locales en Bucaramanga y área metropolitana: <Pending value={null} label="condiciones" />.</li>
            </ul>
          </>
        )}
        <p>
          Cuando el pedido sea despachado te compartiremos por WhatsApp el número de guía, si aplica. Verifica que la dirección y el
          teléfono sean correctos: los errores en los datos de entrega pueden generar costos adicionales.
        </p>
      </>
    ),
  },
}

export default function LegalPage() {
  const { doc = '' } = useParams()
  const { settings, storeName } = useSettings()
  const { openPreferences } = useConsent()
  const page = DOCS[doc]
  useSeo({ title: page?.title ?? 'Página no encontrada', description: page?.description, noindex: !page }, storeName)
  if (!page) return <NotFoundPage />

  return (
    <Container className="max-w-3xl pt-12">
      <nav aria-label="Ruta de navegación" className="mb-4 text-sm text-graphite">
        <Link to="/" className="hover:text-ink">Inicio</Link> / <span>Legal</span>
      </nav>
      <h1 className="display-tight border-b border-ink pb-4 text-5xl sm:text-6xl">{page.title}</h1>
      <p className="mt-4 text-sm text-graphite">Última actualización: {LAST_UPDATED}</p>
      <article className="prose-legal mt-8 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2">
        {page.render(settings, { storeName, openPreferences })}
      </article>
      <nav aria-label="Otras políticas" className="mt-16 border-t border-line pt-6">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {Object.entries(DOCS)
            .filter(([key]) => key !== doc)
            .map(([key, d]) => (
              <li key={key}>
                <Link to={`/legal/${key}`} className="underline underline-offset-4 hover:text-royal">
                  {d.title}
                </Link>
              </li>
            ))}
        </ul>
      </nav>
    </Container>
  )
}
