import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Container } from '../../components/store/Section'
import { Button } from '../../components/ui/Button'
import { SelectField, TextArea, TextField } from '../../components/ui/Field'
import { Icon } from '../../components/ui/Icon'
import { useSettings } from '../../context/SettingsContext'
import { userMessage } from '../../lib/errors'
import { useSeo } from '../../lib/seo'
import { dataRequestSchema, fieldErrors, focusFirstInvalid } from '../../lib/validation'
import { submitDataRequest } from '../../services/store'

const TYPES = [
  { value: 'consulta', label: 'Consultar qué datos tienen sobre mí' },
  { value: 'actualizacion', label: 'Actualizar mis datos' },
  { value: 'rectificacion', label: 'Corregir datos incorrectos' },
  { value: 'supresion', label: 'Eliminar mis datos' },
  { value: 'revocatoria', label: 'Revocar la autorización de tratamiento' },
] as const

const empty = { request_type: 'consulta', full_name: '', document_id: '', email: '', phone: '', message: '' }

/** Formulario de derechos de habeas data (Ley 1581 de 2012). */
export default function DataRequestPage() {
  const { storeName } = useSettings()
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [sending, setSending] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  useSeo({ title: 'Derechos sobre tus datos personales', description: 'Consulta, actualiza o elimina tus datos personales.' }, storeName)

  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setServerError(null)
    const parsed = dataRequestSchema.safeParse(form)
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      focusFirstInvalid()
      return
    }
    setErrors({})
    setSending(true)
    try {
      await submitDataRequest(parsed.data)
      setSent(true)
    } catch (err) {
      setServerError(userMessage(err, 'No pudimos enviar tu solicitud. Intenta de nuevo.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <Container className="max-w-2xl pt-12">
      <h1 className="display-tight border-b border-ink pb-4 text-5xl sm:text-6xl">Tus datos, tus derechos</h1>
      {sent ? (
        <div ref={(el) => { if (el) { el.focus(); el.scrollIntoView({ block: "center" }) } }} tabIndex={-1} className="mt-8 rounded-lg bg-success-soft p-6 outline-none" role="status">
          <p className="flex items-center gap-2 font-semibold text-success">
            <Icon name="check" /> Recibimos tu solicitud
          </p>
          <p className="mt-2 text-sm leading-relaxed">
            Responderemos al correo que indicaste. Las consultas se atienden en máximo 10 días hábiles y los reclamos en máximo 15
            días hábiles, según la Ley 1581 de 2012.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-5 leading-relaxed text-ink/80">
            Usa este formulario para consultar, actualizar, corregir o eliminar tus datos personales, o para revocar la autorización
            que nos diste. Más información en la{' '}
            <Link to="/legal/tratamiento-de-datos" className="font-semibold underline underline-offset-2">
              política de tratamiento de datos
            </Link>
            .
          </p>
          {serverError && (
            <p className="mt-5 rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
              {serverError}
            </p>
          )}
          <form onSubmit={submit} noValidate className="mt-8 space-y-5">
            <SelectField label="¿Qué necesitas?" required value={form.request_type} onChange={(e) => set('request_type', e.target.value)}>
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </SelectField>
            <TextField label="Nombre completo" required autoComplete="name" maxLength={120} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} error={errors.full_name} />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <TextField label="Correo electrónico" type="email" required autoComplete="email" maxLength={160} value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} hint="Aquí te enviaremos la respuesta." />
              <TextField label="Celular usado en tus pedidos" type="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} />
            </div>
            <TextField label="Documento de identidad" maxLength={30} value={form.document_id} onChange={(e) => set('document_id', e.target.value)} error={errors.document_id} hint="Opcional. Nos ayuda a verificar que eres el titular." />
            <TextArea label="Describe tu solicitud" required rows={5} maxLength={2000} value={form.message} onChange={(e) => set('message', e.target.value)} error={errors.message} />
            <Button type="submit" size="lg" loading={sending}>
              Enviar solicitud
            </Button>
          </form>
        </>
      )}
    </Container>
  )
}
