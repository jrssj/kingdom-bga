import { useSettings } from '../../context/SettingsContext'
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../../lib/whatsapp'
import { WhatsAppGlyph } from '../ui/Icon'

/** Botón flotante de WhatsApp. Solo aparece si el número está configurado. */
export function WhatsAppFab() {
  const { settings, storeName } = useSettings()
  const number = settings?.whatsapp_number
  if (!isValidWhatsAppNumber(number)) return null
  return (
    <a
      href={buildWhatsAppUrl(number, `Hola ${storeName}, tengo una pregunta.`)}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-30 flex size-14 items-center justify-center rounded-full bg-[#1f8f4e] text-white shadow-lg transition-transform hover:scale-105 focus-visible:scale-105 sm:bottom-7 sm:right-7"
      aria-label="Escribir a la tienda por WhatsApp"
    >
      <WhatsAppGlyph size={28} />
    </a>
  )
}
