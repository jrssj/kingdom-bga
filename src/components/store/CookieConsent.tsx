import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useConsent } from '../../context/ConsentContext'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { Switch } from '../ui/Field'

/** Banner de primera visita + panel de preferencias reutilizable. */
export function CookieConsent() {
  const { needsDecision, acceptAll, rejectOptional, openPreferences, preferencesOpen } = useConsent()

  return (
    <>
      {needsDecision && !preferencesOpen && (
        <section
          role="region"
          aria-label="Aviso de cookies"
          className="fixed inset-x-3 bottom-3 z-50 animate-rise rounded-lg border border-line bg-surface p-5 shadow-2xl sm:inset-x-auto sm:left-6 sm:bottom-6 sm:max-w-md"
        >
          <h2 className="font-bold">Tu privacidad, tus reglas</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink/80">
            Usamos almacenamiento necesario para que el carrito y la tienda funcionen. Con tu permiso, también usaríamos
            cookies analíticas y de marketing para entender visitas y mostrar publicidad relevante. Puedes cambiar tu decisión
            cuando quieras. <Link to="/legal/cookies" className="font-semibold underline underline-offset-2">Política de cookies</Link>
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="primary" onClick={acceptAll}>
              Aceptar todas
            </Button>
            <Button variant="outline" onClick={rejectOptional}>
              Rechazar opcionales
            </Button>
            <Button variant="ghost" className="sm:col-span-2" onClick={openPreferences}>
              Configurar preferencias
            </Button>
          </div>
        </section>
      )}
      <CookiePreferences />
    </>
  )
}

function CookiePreferences() {
  const { consent, preferencesOpen, closePreferences, save, needsDecision } = useConsent()
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)

  useEffect(() => {
    if (preferencesOpen) {
      setAnalytics(consent?.analytics ?? false)
      setMarketing(consent?.marketing ?? false)
    }
  }, [preferencesOpen, consent])

  const categories = [
    {
      key: 'necessary',
      title: 'Necesarias',
      text: 'Guardan tu carrito, esta preferencia y la sesión del panel administrativo. Sin ellas la tienda no funciona, por eso siempre están activas.',
      value: true,
      locked: true,
      onChange: () => undefined,
    },
    {
      key: 'analytics',
      title: 'Analíticas',
      text: 'Nos ayudan a saber cuántas personas visitan la tienda y qué páginas usan, de forma agregada.',
      value: analytics,
      locked: false,
      onChange: setAnalytics,
    },
    {
      key: 'marketing',
      title: 'Marketing',
      text: 'Permiten medir campañas y mostrarte anuncios relacionados en otras plataformas.',
      value: marketing,
      locked: false,
      onChange: setMarketing,
    },
  ]

  return (
    <Modal
      open={preferencesOpen}
      onClose={closePreferences}
      title="Preferencias de cookies"
      footer={
        <>
          {needsDecision && (
            <Button variant="ghost" onClick={() => save({ analytics: false, marketing: false })}>
              Rechazar opcionales
            </Button>
          )}
          <Button variant="primary" onClick={() => save({ analytics, marketing })}>
            Guardar preferencias
          </Button>
        </>
      }
    >
      <ul className="space-y-5">
        {categories.map((c) => (
          <li key={c.key} className="flex items-start justify-between gap-6">
            <div>
              <p className="font-semibold">
                {c.title}
                {c.locked && <span className="ml-2 text-xs font-medium text-graphite">Siempre activas</span>}
              </p>
              <p className="mt-1 text-sm text-graphite">{c.text}</p>
            </div>
            <Switch checked={c.value} onChange={c.onChange} label={`Cookies ${c.title.toLowerCase()}`} disabled={c.locked} />
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-graphite">
        Más detalles en la <Link to="/legal/cookies" className="underline" onClick={closePreferences}>política de cookies</Link>.
      </p>
    </Modal>
  )
}
