import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Container } from '../../components/store/Section'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Checkbox, TextArea, TextField } from '../../components/ui/Field'
import { Icon, WhatsAppGlyph, CrownMark } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { saveLastOrder } from '../../features/checkout/lastOrder'
import { logError, userMessage } from '../../lib/errors'
import { formatCOP, formatPhone } from '../../lib/format'
import { useSeo } from '../../lib/seo'
import { checkoutSchema, fieldErrors, type CheckoutForm, focusFirstInvalid } from '../../lib/validation'
import { buildOrderMessage, buildWhatsAppUrl, isValidWhatsAppNumber } from '../../lib/whatsapp'
import { createOrder } from '../../services/store'

const emptyForm: CheckoutForm = {
  full_name: '',
  phone: '',
  city: '',
  address: '',
  neighborhood: '',
  notes: '',
  delivery_method: '',
  privacy_accepted: false as unknown as true,
}

export default function CheckoutPage() {
  const cart = useCart()
  const navigate = useNavigate()
  const { settings, storeName, loading: settingsLoading } = useSettings()
  const [form, setForm] = useState<CheckoutForm>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [step, setStep] = useState<'form' | 'review'>('form')
  const [checking, setChecking] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const submittedRef = useRef(false)

  useSeo({ title: 'Finalizar pedido', noindex: true }, storeName)

  const methods = settings?.delivery_methods ?? []
  const whatsappReady = isValidWhatsAppNumber(settings?.whatsapp_number)
  const blocked = cart.items.some((i) => i.maxStock <= 0)

  useEffect(() => {
    if (methods.length === 1 && !form.delivery_method) setForm((f) => ({ ...f, delivery_method: methods[0].id }))
  }, [methods, form.delivery_method])

  // Verificación inicial de inventario.
  useEffect(() => {
    let active = true
    cart
      .revalidate()
      .then((r) => active && r.changed && setNotice('Actualizamos tu carrito con el inventario y los precios actuales. Revísalo antes de continuar.'))
      .catch((e) => logError('checkout.revalidate', e))
      .finally(() => active && setChecking(false))
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = <K extends keyof CheckoutForm>(key: K, value: CheckoutForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key as string]) setErrors(({ [key as string]: _removed, ...rest }) => rest)
  }

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const review = (e: FormEvent) => {
    e.preventDefault()
    setServerError(null)
    const parsed = checkoutSchema.safeParse(form)
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error)
      setErrors(errs)
      const first = Object.keys(errs)[0]
      document.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    setErrors({})
    setStep('review')
    scrollTop()
  }

  const finalize = async () => {
    if (submittedRef.current) return
    setServerError(null)
    const parsed = checkoutSchema.safeParse(form)
    if (!parsed.success) {
      setStep('form')
      setErrors(fieldErrors(parsed.error))
      focusFirstInvalid()
      return
    }
    if (!whatsappReady || !settings?.whatsapp_number) {
      setServerError('La tienda aún no ha configurado su número de WhatsApp. Intenta más tarde.')
      return
    }
    submittedRef.current = true
    setSubmitting(true)
    try {
      // 1. Se valida otra vez el inventario justo antes de crear el pedido.
      const check = await cart.revalidate()
      if (!check.ok || check.changed) {
        setServerError(
          check.ok
            ? 'El inventario o los precios cambiaron. Revisa el resumen actualizado y confirma de nuevo.'
            : 'Algunos productos se agotaron. Quítalos del carrito para continuar.',
        )
        scrollTop()
        return
      }
      // 2. El pedido se guarda en la base de datos con un identificador único.
      const order = await createOrder({ ...parsed.data, phone: parsed.data.phone }, cart.items)
      // 3. Solo después se prepara la redirección a WhatsApp.
      const message = buildOrderMessage(order, storeName)
      const whatsappUrl = buildWhatsAppUrl(settings.whatsapp_number, message)
      saveLastOrder({ order, whatsappUrl, autoOpened: false })
      cart.clear()
      navigate(`/pedido/${encodeURIComponent(order.order_number)}`, { replace: true })
    } catch (e) {
      logError('checkout.createOrder', e)
      setServerError(userMessage(e, 'No pudimos crear tu pedido. Revisa tu conexión e intenta de nuevo.'))
      // Si el problema fue de stock, se refleja en el carrito.
      cart.revalidate().catch(() => undefined)
      scrollTop()
    } finally {
      submittedRef.current = false
      setSubmitting(false)
    }
  }

  if (!cart.items.length && !submitting) {
    return (
      <Container className="py-24 text-center">
        <h1 className="display-tight text-5xl">No hay productos en tu carrito</h1>
        <ButtonLink to="/tienda" className="mt-8" size="lg">
          Ir a la tienda
        </ButtonLink>
      </Container>
    )
  }
  if (settingsLoading) return <PageLoader />

  const selectedMethod = methods.find((m) => m.id === form.delivery_method)

  return (
    <Container className="pt-10">
      <div ref={topRef} className="scroll-mt-28" />
      <ol className="mb-6 flex items-center gap-3 text-sm" aria-label="Pasos del pedido">
        <li className="flex items-center gap-2 font-semibold">
          <span className={`flex size-6 items-center justify-center rounded-full text-xs ${step === 'form' ? 'bg-ink text-white' : 'bg-success text-white'}`}>
            {step === 'form' ? '1' : <Icon name="check" size={14} />}
          </span>
          Datos de entrega
        </li>
        <li aria-hidden="true" className="h-px w-8 bg-line" />
        <li className={`flex items-center gap-2 ${step === 'review' ? 'font-semibold' : 'text-graphite'}`} aria-current={step === 'review' ? 'step' : undefined}>
          <span className={`flex size-6 items-center justify-center rounded-full text-xs ${step === 'review' ? 'bg-ink text-white' : 'border border-line'}`}>2</span>
          Revisar y enviar
        </li>
      </ol>
      <h1 className="display-tight border-b border-ink pb-4 text-5xl sm:text-7xl">
        {step === 'form' ? 'Tus datos' : 'Revisa tu pedido'}
      </h1>

      {!whatsappReady && (
        <p className="mt-5 flex items-start gap-2 rounded-md bg-warning-soft px-4 py-3 text-sm text-warning" role="alert">
          <Icon name="alert" size={18} className="shrink-0" />
          La tienda todavía no tiene configurado su WhatsApp, por eso no es posible finalizar pedidos en este momento.
        </p>
      )}
      {notice && !serverError && (
        <p className="mt-5 flex items-start gap-2 rounded-md bg-warning-soft px-4 py-3 text-sm text-warning" role="status">
          <Icon name="info" size={18} className="shrink-0" /> {notice}
        </p>
      )}
      {serverError && (
        <p className="mt-5 flex items-start gap-2 rounded-md bg-danger-soft px-4 py-3 text-sm font-medium text-danger" role="alert">
          <Icon name="alert" size={18} className="shrink-0" /> {serverError}
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {step === 'form' ? (
            <form onSubmit={review} noValidate className="space-y-5">
              <TextField
                label="Nombre completo"
                name="full_name"
                autoComplete="name"
                required
                maxLength={120}
                value={form.full_name}
                onChange={(e) => set('full_name', e.target.value)}
                error={errors.full_name}
              />
              <TextField
                label="Número de celular"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                maxLength={20}
                placeholder="300 123 4567"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                error={errors.phone}
                hint="Te contactaremos por WhatsApp a este número."
              />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <TextField
                  label="Ciudad"
                  name="city"
                  autoComplete="address-level2"
                  required
                  maxLength={80}
                  value={form.city}
                  onChange={(e) => set('city', e.target.value)}
                  error={errors.city}
                />
                <TextField
                  label="Barrio"
                  name="neighborhood"
                  maxLength={100}
                  value={form.neighborhood}
                  onChange={(e) => set('neighborhood', e.target.value)}
                  error={errors.neighborhood}
                />
              </div>
              <TextField
                label="Dirección de entrega"
                name="address"
                autoComplete="street-address"
                required
                maxLength={200}
                placeholder="Calle, número, apartamento o casa"
                value={form.address}
                onChange={(e) => set('address', e.target.value)}
                error={errors.address}
              />
              <TextArea
                label="Información adicional"
                name="notes"
                maxLength={500}
                rows={3}
                placeholder="Indicaciones para la entrega, horario, punto de referencia…"
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                error={errors.notes}
              />

              <fieldset>
                <legend className="mb-2 text-sm font-medium">
                  Método de entrega <span className="text-danger">*</span>
                </legend>
                <div className="space-y-2" role="radiogroup">
                  {methods.map((m) => (
                    <label
                      key={m.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors ${
                        form.delivery_method === m.id ? 'border-ink bg-surface' : 'border-line bg-surface hover:border-ink/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="delivery_method"
                        value={m.id}
                        checked={form.delivery_method === m.id}
                        onChange={() => set('delivery_method', m.id)}
                        className="mt-1 accent-royal"
                      />
                      <span>
                        <span className="block font-semibold">{m.label}</span>
                        {m.description && <span className="mt-0.5 block text-sm text-graphite">{m.description}</span>}
                      </span>
                    </label>
                  ))}
                  {methods.length === 0 && <p className="text-sm text-danger">La tienda no tiene métodos de entrega configurados.</p>}
                </div>
                {errors.delivery_method && (
                  <p className="mt-1.5 text-xs font-medium text-danger" role="alert">
                    {errors.delivery_method}
                  </p>
                )}
              </fieldset>

              <Checkbox
                checked={form.privacy_accepted === true}
                onChange={(v) => set('privacy_accepted', v as true)}
                error={errors.privacy_accepted}
                label={
                  <>
                    Autorizo el tratamiento de mis datos personales para gestionar este pedido, según la{' '}
                    <Link to="/legal/tratamiento-de-datos" target="_blank" className="font-semibold underline underline-offset-2">
                      política de tratamiento de datos
                    </Link>
                    .
                  </>
                }
              />

              <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={checking || blocked}>
                Revisar pedido
              </Button>
              {blocked && (
                <p className="text-sm text-danger">
                  Hay productos agotados en tu carrito. <Link to="/carrito" className="font-semibold underline">Revisar carrito</Link>
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-6">
              <section className="rounded-lg border border-line bg-surface p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold">Datos de entrega</h2>
                  <button type="button" onClick={() => setStep('form')} className="text-sm font-semibold underline underline-offset-4">
                    Editar
                  </button>
                </div>
                <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  <Info label="Nombre" value={form.full_name} />
                  <Info label="Celular" value={formatPhone(checkoutSchema.shape.phone.safeParse(form.phone).data ?? form.phone)} />
                  <Info label="Ciudad" value={form.city} />
                  <Info label="Barrio" value={form.neighborhood || '—'} />
                  <Info label="Dirección" value={form.address} />
                  <Info label="Entrega" value={selectedMethod?.label ?? ''} />
                  {form.notes && <Info label="Información adicional" value={form.notes} wide />}
                </dl>
              </section>
              <section className="rounded-lg bg-royal-soft p-5 text-sm leading-relaxed">
                <p className="font-semibold">¿Qué pasa al finalizar?</p>
                <ol className="mt-2 list-decimal space-y-1 pl-5">
                  <li>Guardamos tu pedido con un número único.</li>
                  <li>Se abre WhatsApp con el mensaje del pedido listo para enviar.</li>
                  <li>La tienda te confirma disponibilidad, costo de envío y forma de pago. El pedido no está pagado hasta ese momento.</li>
                </ol>
              </section>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  size="lg"
                  variant="whatsapp"
                  className="flex-1"
                  onClick={finalize}
                  loading={submitting}
                  disabled={!whatsappReady || blocked}
                  icon={<WhatsAppGlyph size={20} />}
                >
                  {submitting ? 'Creando pedido…' : 'Finalizar pedido por WhatsApp'}
                </Button>
                <Button size="lg" variant="outline" onClick={() => setStep('form')} disabled={submitting}>
                  Volver
                </Button>
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-5" aria-label="Resumen del pedido">
          <div className="rounded-lg border border-line bg-surface p-5 lg:sticky lg:top-24">
            <h2 className="font-bold">Resumen del pedido</h2>
            <ul className="mt-4 divide-y divide-line">
              {cart.items.map((i) => (
                <li key={i.variantId} className="flex gap-3 py-3">
                  <div className="h-18 w-14 shrink-0 overflow-hidden bg-[#e8e8e4]">
                    {i.imageUrl ? (
                      <img src={i.imageUrl} alt="" className="size-full object-cover" loading="lazy" />
                    ) : (
                      <span className="flex size-full items-center justify-center text-ink/20">
                        <CrownMark size={18} />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold">{i.name}</p>
                    <p className="text-graphite">
                      Talla {i.sizeName} · {i.colorName}
                    </p>
                    <p className="text-graphite tabular-nums">
                      {i.quantity} × {formatCOP(i.unitPrice)}
                    </p>
                    {i.issue && <p className={`mt-1 text-xs font-medium ${i.maxStock <= 0 ? 'text-danger' : 'text-warning'}`}>{i.issue}</p>}
                  </div>
                  <p className="text-sm font-semibold tabular-nums">{formatCOP(i.unitPrice * i.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-graphite">Subtotal ({cart.count} {cart.count === 1 ? 'artículo' : 'artículos'})</dt>
                <dd className="tabular-nums">{formatCOP(cart.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-graphite">Envío</dt>
                <dd>Por confirmar</dd>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold">
                <dt>Total productos</dt>
                <dd className="tabular-nums">{formatCOP(cart.subtotal)}</dd>
              </div>
            </dl>
            <Link to="/carrito" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">
              Modificar carrito
            </Link>
          </div>
        </aside>
      </div>
    </Container>
  )
}

function Info({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-graphite">{label}</dt>
      <dd className="mt-0.5 font-medium break-words">{value}</dd>
    </div>
  )
}
