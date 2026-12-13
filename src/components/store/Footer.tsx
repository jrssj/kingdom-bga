import { Link } from 'react-router-dom'
import { useConsent } from '../../context/ConsentContext'
import { useSettings } from '../../context/SettingsContext'
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../../lib/whatsapp'
import { formatPhone } from '../../lib/format'
import { Icon } from '../ui/Icon'

export function Footer() {
  const { settings, storeName } = useSettings()
  const { openPreferences } = useConsent()
  const year = new Date().getFullYear()
  const wa = settings?.whatsapp_number

  return (
    <footer className="mt-16 overflow-clip bg-ink text-white focus-within:[&_a:focus-visible]:outline-white focus-within:[&_button:focus-visible]:outline-white">
      <div className="mx-auto max-w-[106rem] px-[clamp(1rem,4.15vw,5rem)] pt-10 sm:pt-14">
        <div className="grid gap-7 border-t border-white/45 pt-5 min-[470px]:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.25fr_1fr]">
          <div>
            <p className="display-tight text-4xl lg:text-6xl">
              {storeName}
            </p>
            {settings?.tagline && <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/65">{settings.tagline}</p>}
          </div>

          <nav aria-label="Tienda">
            <h2 className="text-sm font-semibold text-white/50">Tienda</h2>
            <ul className="mt-2 space-y-1 text-sm">
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/tienda">Todos los productos</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/nuevo">Lo nuevo</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/ofertas">Ofertas</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/carrito">Carrito</Link></li>
            </ul>
          </nav>

          <nav aria-label="Información legal">
            <h2 className="text-sm font-semibold text-white/50">Ayuda y legal</h2>
            <ul className="mt-2 space-y-1 text-sm">
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/legal/envios">Envíos</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/legal/cambios-y-devoluciones">Cambios y devoluciones</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/legal/terminos">Términos y condiciones</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/legal/privacidad">Política de privacidad</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/legal/tratamiento-de-datos">Tratamiento de datos personales</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/legal/cookies">Política de cookies</Link></li>
              <li><Link className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" to="/datos-personales">Ejercer mis derechos (habeas data)</Link></li>
              <li>
                <button type="button" onClick={openPreferences} className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4">
                  Preferencias de cookies
                </button>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold text-white/50">Contacto</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {isValidWhatsAppNumber(wa) && (
                <li>
                  <a className="inline-flex items-center gap-2 min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" href={buildWhatsAppUrl(wa)} target="_blank" rel="noopener noreferrer">
                    <Icon name="chat" size={16} /> WhatsApp {formatPhone(wa)}
                  </a>
                </li>
              )}
              {settings?.instagram_url && (
                <li>
                  <a className="inline-flex items-center gap-2 min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
                    <Icon name="instagram" size={16} /> Instagram
                  </a>
                </li>
              )}
              {settings?.contact_email && (
                <li>
                  <a className="inline-block min-h-8 py-1 hover:text-royal-soft hover:underline underline-offset-4" href={`mailto:${settings.contact_email}`}>
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings?.contact_address && <li className="text-white/65">{settings.contact_address}</li>}
              {settings?.business_hours && <li className="text-white/65">{settings.business_hours}</li>}
            </ul>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 border-t border-white/15 py-5 text-xs text-white/50 sm:flex-row sm:justify-between">
          <p>
            © {year} {settings?.legal_name || storeName}
            {settings?.legal_id ? ` · NIT ${settings.legal_id}` : ''}
          </p>
          <p>Precios en pesos colombianos (COP).</p>
          <a href="#contenido" className="inline-flex items-center gap-2 text-white"><Icon name="arrowUp" size={16} /> Volver arriba</a>
        </div>
        <p aria-hidden="true" className="display select-none overflow-hidden break-all text-[clamp(4.5rem,17vw,18rem)] leading-[.72] text-white/12">
          {storeName.trim().split(' ')[0]}
        </p>
      </div>
    </footer>
  )
}
