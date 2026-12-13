import { Card } from '../../../components/admin/AdminUI'
import { SelectField, TextArea, TextField } from '../../../components/ui/Field'
import { formatPhone } from '../../../lib/format'
import { ImageSetting } from './ImageSetting'

export type SettingsForm = {
  store_name: string
  tagline: string
  logo_url: string
  whatsapp_number: string
  instagram_url: string
  contact_email: string
  contact_phone: string
  contact_address: string
  business_hours: string
  announcement_text: string
  hero_title: string
  hero_subtitle: string
  hero_image_url: string
  promo_title: string
  promo_text: string
  promo_image_url: string
  promo_link: string
  shipping_policy: string
  returns_policy: string
  inventory_policy: 'reserve_on_order' | 'deduct_on_confirm'
  low_stock_threshold: string
  max_items_per_order: string
  legal_name: string
  legal_id: string
  legal_address: string
  privacy_email: string
  privacy_policy_version: string
}

export interface SectionProps {
  form: SettingsForm
  set: <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => void
  errors: Record<string, string>
}

export function StoreSection({ form, set, errors }: SectionProps) {
  const wa = form.whatsapp_number.replace(/\D/g, '')
  return (
    <Card title="Tienda y contacto">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextField label="Nombre de la tienda" required maxLength={60} value={form.store_name} onChange={(e) => set('store_name', e.target.value)} error={errors.store_name} />
        <TextField label="Frase de la marca" maxLength={160} value={form.tagline} onChange={(e) => set('tagline', e.target.value)} error={errors.tagline} />
        <TextField
          label="WhatsApp para pedidos"
          inputMode="tel"
          maxLength={20}
          value={form.whatsapp_number}
          onChange={(e) => set('whatsapp_number', e.target.value)}
          error={errors.whatsapp_number}
          hint={wa.length >= 10 ? `Los pedidos llegarán a ${formatPhone(wa.length === 10 ? `57${wa}` : wa)}` : 'Con indicativo de país, por ejemplo 573001234567. Sin este número no se pueden finalizar pedidos.'}
        />
        <TextField label="Instagram" maxLength={200} value={form.instagram_url} onChange={(e) => set('instagram_url', e.target.value)} error={errors.instagram_url} placeholder="https://www.instagram.com/kingdom.bga/" />
        <TextField label="Correo de contacto" type="email" maxLength={160} value={form.contact_email} onChange={(e) => set('contact_email', e.target.value)} error={errors.contact_email} />
        <TextField label="Teléfono de contacto" maxLength={30} value={form.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} error={errors.contact_phone} />
        <TextField label="Dirección o punto de atención" maxLength={200} value={form.contact_address} onChange={(e) => set('contact_address', e.target.value)} error={errors.contact_address} />
        <TextField label="Horario de atención" maxLength={200} value={form.business_hours} onChange={(e) => set('business_hours', e.target.value)} error={errors.business_hours} placeholder="Lunes a sábado, 9:00 a. m. a 7:00 p. m." />
      </div>
      <div className="mt-5">
        <ImageSetting label="Logo" value={form.logo_url} onChange={(v) => set('logo_url', v)} kind="logo" aspect="aspect-[3/1]" hint="PNG con fondo transparente, idealmente horizontal. Vacío = logotipo tipográfico." />
      </div>
    </Card>
  )
}

export function HomeSection({ form, set, errors }: SectionProps) {
  return (
    <Card title="Portada y mensajes comerciales">
      <div className="space-y-4">
        <TextField label="Barra de anuncio (arriba de toda la tienda)" maxLength={160} value={form.announcement_text} onChange={(e) => set('announcement_text', e.target.value)} error={errors.announcement_text} hint="Ej.: Envíos a toda Colombia. Vacío = no se muestra." />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField label="Título principal" maxLength={80} value={form.hero_title} onChange={(e) => set('hero_title', e.target.value)} error={errors.hero_title} />
          <TextField label="Texto principal" maxLength={200} value={form.hero_subtitle} onChange={(e) => set('hero_subtitle', e.target.value)} error={errors.hero_subtitle} />
        </div>
        <ImageSetting label="Foto principal de la portada" value={form.hero_image_url} onChange={(v) => set('hero_image_url', v)} kind="hero" hint="Horizontal, mínimo 1600 px de ancho. Vacío = se usa la foto de un producto destacado." />
        <div className="grid gap-4 border-t border-line pt-4 md:grid-cols-2">
          <TextField label="Banner promocional: título" maxLength={80} value={form.promo_title} onChange={(e) => set('promo_title', e.target.value)} error={errors.promo_title} />
          <TextField label="Banner promocional: enlace" maxLength={200} value={form.promo_link} onChange={(e) => set('promo_link', e.target.value)} error={errors.promo_link} placeholder="/ofertas" />
        </div>
        <TextArea label="Banner promocional: texto" maxLength={240} rows={2} value={form.promo_text} onChange={(e) => set('promo_text', e.target.value)} error={errors.promo_text} />
        <ImageSetting label="Banner promocional: imagen" value={form.promo_image_url} onChange={(v) => set('promo_image_url', v)} kind="promo" aspect="aspect-[4/3]" />
      </div>
    </Card>
  )
}

export function OperationSection({ form, set, errors }: SectionProps) {
  return (
    <Card title="Inventario y pedidos">
      <div className="space-y-4">
        <SelectField
          label="¿Cuándo se descuenta el inventario?"
          value={form.inventory_policy}
          onChange={(e) => set('inventory_policy', e.target.value as SettingsForm['inventory_policy'])}
          hint={
            form.inventory_policy === 'reserve_on_order'
              ? 'Al recibir el pedido las unidades se reservan, y vuelven al stock si lo cancelas. Evita vender dos veces la misma prenda.'
              : 'Las unidades solo se descuentan cuando confirmas el pedido. Varios clientes pueden pedir la misma prenda; el primero que confirmes se la lleva.'
          }
        >
          <option value="reserve_on_order">Al crear el pedido (reserva)</option>
          <option value="deduct_on_confirm">Al confirmar el pedido</option>
        </SelectField>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField label="Alerta de stock bajo (unidades)" inputMode="numeric" value={form.low_stock_threshold} onChange={(e) => set('low_stock_threshold', e.target.value.replace(/\D/g, '').slice(0, 4))} error={errors.low_stock_threshold} />
          <TextField label="Máximo de unidades por pedido" inputMode="numeric" value={form.max_items_per_order} onChange={(e) => set('max_items_per_order', e.target.value.replace(/\D/g, '').slice(0, 3))} error={errors.max_items_per_order} />
        </div>
      </div>
    </Card>
  )
}

export function PoliciesSection({ form, set, errors }: SectionProps) {
  return (
    <Card title="Políticas comerciales">
      <p className="mb-4 text-sm text-graphite">
        Se publican en las páginas de envíos y de cambios. Mientras estén vacías, esas páginas muestran los datos como «PENDIENTE».
      </p>
      <div className="space-y-4">
        <TextArea label="Política de envíos" rows={6} maxLength={10000} value={form.shipping_policy} onChange={(e) => set('shipping_policy', e.target.value)} error={errors.shipping_policy} placeholder="Costos por ciudad, tiempos de despacho y entrega, transportadora…" />
        <TextArea label="Política de cambios y devoluciones" rows={6} maxLength={10000} value={form.returns_policy} onChange={(e) => set('returns_policy', e.target.value)} error={errors.returns_policy} placeholder="Plazo para cambios, estado de la prenda, quién paga el envío…" hint="El derecho de retracto y la garantía legal se agregan automáticamente." />
      </div>
    </Card>
  )
}

export function LegalSection({ form, set, errors }: SectionProps) {
  return (
    <Card title="Datos legales (obligatorios antes de publicar)">
      <p className="mb-4 text-sm text-graphite">Aparecen en las políticas de privacidad, tratamiento de datos y términos. Verifícalos con tu contador o abogado.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextField label="Razón social o nombre del titular" maxLength={160} value={form.legal_name} onChange={(e) => set('legal_name', e.target.value)} error={errors.legal_name} />
        <TextField label="NIT o cédula" maxLength={40} value={form.legal_id} onChange={(e) => set('legal_id', e.target.value)} error={errors.legal_id} />
        <TextField label="Dirección legal" maxLength={200} value={form.legal_address} onChange={(e) => set('legal_address', e.target.value)} error={errors.legal_address} />
        <TextField label="Correo para datos personales" type="email" maxLength={160} value={form.privacy_email} onChange={(e) => set('privacy_email', e.target.value)} error={errors.privacy_email} />
        <TextField label="Versión de la política de datos" maxLength={20} value={form.privacy_policy_version} onChange={(e) => set('privacy_policy_version', e.target.value)} error={errors.privacy_policy_version} hint="Cámbiala si modificas la política: queda registrada en cada nueva autorización." />
      </div>
    </Card>
  )
}
