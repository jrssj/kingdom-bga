import { Link } from 'react-router-dom'
import { useConsent } from '../../context/ConsentContext'
import { useSettings } from '../../context/SettingsContext'
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../../lib/whatsapp'
import { formatPhone } from '../../lib/format'
import { Icon, CrownMark } from '../ui/Icon'

export function Footer() {
  const { settings, storeName } = useSettings()
  const { openPreferences } = useConsent()
  const year = new Date().getFullYear()
  const wa = settings?.whatsapp_number

  return (
    <footer className="mt-24 bg-ink text-white">
      <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-16 sm:px-6 lg:px-10">
        <p className="display text-[19vw] leading-[0.8] text-white/95 lg:text-[15.5vw]" aria-hidden="true">
          {storeName.split(' ')[0]}
        </p>

        <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="flex items-center gap-2 font-semibold">
              <CrownMark size={18} className="text-royal" /> {storeName}
            </p>
            {settings?.tagline && <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/65">{settings.tagline}</p>}
          </div>

          <nav aria-label="Tienda">
            <h2 className="text-sm font-semibold text-white/50">Tienda</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link className="hover:text-royal-soft" to="/tienda">Todos los productos</Link></li>
              <li><Link className="hover:text-royal-soft" to="/nuevo">Lo nuevo</Link></li>
              <li><Link className="hover:text-royal-soft" to="/ofertas">Ofertas</Link></li>
              <li><Link className="hover:text-royal-soft" to="/carrito">Carrito</Link></li>
            </ul>
          </nav>

          <nav aria-label="Información legal">
            <h2 className="text-sm font-semibold text-white/50">Ayuda y legal</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link className="hover:text-royal-soft" to="/legal/envios">Envíos</Link></li>
              <li><Link className="hover:text-royal-soft" to="/legal/cambios-y-devoluciones">Cambios y devoluciones</Link></li>
              <li><Link className="hover:text-royal-soft" to="/legal/terminos">Términos y condiciones</Link></li>
              <li><Link className="hover:text-royal-soft" to="/legal/privacidad">Política de privacidad</Link></li>
              <li><Link className="hover:text-royal-soft" to="/legal/tratamiento-de-datos">Tratamiento de datos personales</Link></li>
              <li><Link className="hover:text-royal-soft" to="/legal/cookies">Política de cookies</Link></li>
              <li><Link className="hover:text-royal-soft" to="/datos-personales">Ejercer mis derechos (habeas data)</Link></li>
              <li>
                <button type="button" onClick={openPreferences} className="hover:text-royal-soft">
                  Preferencias de cookies
                </button>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="text-sm font-semibold text-white/50">Contacto</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {isValidWhatsAppNumber(wa) && (
                <li>
                  <a className="inline-flex items-center gap-2 hover:text-royal-soft" href={buildWhatsAppUrl(wa)} target="_blank" rel="noopener noreferrer">
                    <Icon name="chat" size={16} /> WhatsApp {formatPhone(wa)}
                  </a>
                </li>
              )}
              {settings?.instagram_url && (
                <li>
                  <a className="inline-flex items-center gap-2 hover:text-royal-soft" href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
                    <Icon name="instagram" size={16} /> Instagram
                  </a>
                </li>
              )}
              {settings?.contact_email && (
                <li>
                  <a className="hover:text-royal-soft" href={`mailto:${settings.contact_email}`}>
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings?.contact_address && <li className="text-white/65">{settings.contact_address}</li>}
              {settings?.business_hours && <li className="text-white/65">{settings.business_hours}</li>}
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-white/50 sm:flex-row sm:justify-between">
          <p>
            © {year} {settings?.legal_name || storeName}
            {settings?.legal_id ? ` · NIT ${settings.legal_id}` : ''}
          </p>
          <p>Precios en pesos colombianos (COP).</p>
        </div>
      </div>
    </footer>
  )
}
