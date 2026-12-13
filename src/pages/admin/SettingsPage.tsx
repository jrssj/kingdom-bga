import { useState, type FormEvent } from 'react'
import { Card, ErrorBox, PageHeader } from '../../components/admin/AdminUI'
import { Button } from '../../components/ui/Button'
import { PageLoader } from '../../components/ui/Spinner'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { userMessage } from '../../lib/errors'
import { fieldErrors, settingsSchema, focusFirstInvalid } from '../../lib/validation'
import { updateSettings } from '../../services/admin'
import type { DeliveryMethod, StoreSettings } from '../../types/domain'
import { DeliveryMethodsEditor } from './settings/DeliveryMethodsEditor'
import { HomeSection, LegalSection, OperationSection, PoliciesSection, StoreSection, type SettingsForm } from './settings/SettingsSections'

const toForm = (s: StoreSettings): SettingsForm => ({
  store_name: s.store_name,
  tagline: s.tagline ?? '',
  logo_url: s.logo_url ?? '',
  whatsapp_number: s.whatsapp_number ?? '',
  instagram_url: s.instagram_url ?? '',
  contact_email: s.contact_email ?? '',
  contact_phone: s.contact_phone ?? '',
  contact_address: s.contact_address ?? '',
  business_hours: s.business_hours ?? '',
  announcement_text: s.announcement_text ?? '',
  hero_title: s.hero_title ?? '',
  hero_subtitle: s.hero_subtitle ?? '',
  hero_image_url: s.hero_image_url ?? '',
  promo_title: s.promo_title ?? '',
  promo_text: s.promo_text ?? '',
  promo_image_url: s.promo_image_url ?? '',
  promo_link: s.promo_link ?? '',
  shipping_policy: s.shipping_policy ?? '',
  returns_policy: s.returns_policy ?? '',
  inventory_policy: s.inventory_policy,
  low_stock_threshold: String(s.low_stock_threshold),
  max_items_per_order: String(s.max_items_per_order),
  legal_name: s.legal_name ?? '',
  legal_id: s.legal_id ?? '',
  legal_address: s.legal_address ?? '',
  privacy_email: s.privacy_email ?? '',
  privacy_policy_version: s.privacy_policy_version,
})

export default function SettingsPage() {
  const { settings, loading, error, reload } = useSettings()
  if (error) return <ErrorBox message={userMessage(error)} onRetry={reload} />
  if (loading || !settings) return <PageLoader />
  return <SettingsEditor key={settings.updated_at} settings={settings} onSaved={reload} />
}

function SettingsEditor({ settings, onSaved }: { settings: StoreSettings; onSaved: () => void }) {
  const toast = useToast()
  const [form, setForm] = useState<SettingsForm>(() => toForm(settings))
  const [methods, setMethods] = useState<DeliveryMethod[]>(settings.delivery_methods)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const set = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors(({ [key as string]: _r, ...rest }) => rest)
  }

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setServerError(null)
    const parsed = settingsSchema.safeParse({
      ...form,
      low_stock_threshold: Number.parseInt(form.low_stock_threshold || '0', 10),
      max_items_per_order: Number.parseInt(form.max_items_per_order || '0', 10),
    })
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error))
      focusFirstInvalid()
      toast.error('Revisa los campos marcados.')
      return
    }
    const cleanMethods = methods
      .map((m) => ({ id: m.id.trim(), label: m.label.trim(), description: m.description?.trim() ?? '' }))
      .filter((m) => m.id && m.label)
    if (!cleanMethods.length) {
      toast.error('Debe existir al menos un método de entrega con nombre.')
      return
    }
    if (new Set(cleanMethods.map((m) => m.id)).size !== cleanMethods.length) {
      toast.error('Hay dos métodos de entrega con el mismo nombre.')
      return
    }
    const d = parsed.data
    const nullable = (v: string) => (v.trim() ? v.trim() : null)
    setSaving(true)
    try {
      await updateSettings({
        store_name: d.store_name,
        tagline: nullable(d.tagline),
        logo_url: nullable(d.logo_url),
        whatsapp_number: nullable(d.whatsapp_number),
        instagram_url: nullable(d.instagram_url),
        contact_email: nullable(d.contact_email),
        contact_phone: nullable(d.contact_phone),
        contact_address: nullable(d.contact_address),
        business_hours: nullable(d.business_hours),
        announcement_text: nullable(d.announcement_text),
        hero_title: nullable(d.hero_title),
        hero_subtitle: nullable(d.hero_subtitle),
        hero_image_url: nullable(d.hero_image_url),
        promo_title: nullable(d.promo_title),
        promo_text: nullable(d.promo_text),
        promo_image_url: nullable(d.promo_image_url),
        promo_link: nullable(d.promo_link),
        shipping_policy: nullable(d.shipping_policy),
        returns_policy: nullable(d.returns_policy),
        inventory_policy: d.inventory_policy,
        low_stock_threshold: d.low_stock_threshold,
        max_items_per_order: d.max_items_per_order,
        legal_name: nullable(d.legal_name),
        legal_id: nullable(d.legal_id),
        legal_address: nullable(d.legal_address),
        privacy_email: nullable(d.privacy_email),
        privacy_policy_version: d.privacy_policy_version,
        delivery_methods: cleanMethods,
      })
      toast.success('Configuración guardada. Los cambios ya se ven en la tienda.')
      onSaved()
    } catch (err) {
      setServerError(userMessage(err, 'No se pudo guardar la configuración.'))
    } finally {
      setSaving(false)
    }
  }

  const props = { form, set, errors }
  return (
    <form onSubmit={save} noValidate>
      <PageHeader title="Configuración" description="Todo lo que ven tus clientes, sin tocar código." actions={<Button type="submit" loading={saving}>Guardar cambios</Button>} />
      {serverError && <div className="mb-5"><ErrorBox message={serverError} /></div>}
      <div className="space-y-6">
        <StoreSection {...props} />
        <HomeSection {...props} />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <OperationSection {...props} />
          <Card title="Entrega">
            <DeliveryMethodsEditor value={methods} onChange={setMethods} />
          </Card>
        </div>
        <PoliciesSection {...props} />
        <LegalSection {...props} />
      </div>
      <div className="sticky bottom-0 -mx-4 mt-8 flex justify-end border-t border-line bg-[#f6f6f4]/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <Button type="submit" loading={saving}>Guardar cambios</Button>
      </div>
    </form>
  )
}
