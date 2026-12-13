import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Checkbox, SelectField, TextArea, TextField } from '../../../components/ui/Field'
import { Modal } from '../../../components/ui/Modal'
import { useToast } from '../../../context/ToastContext'
import { userMessage } from '../../../lib/errors'
import { slugify } from '../../../lib/text'
import { saveCategory, uploadCategoryImage } from '../../../services/admin'
import type { Category } from '../../../types/domain'

export function CategoryModal({
  category,
  parents,
  onClose,
  onSaved,
}: {
  category: Category | null
  parents: Category[]
  onClose: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState(category?.name ?? '')
  const [slug, setSlug] = useState(category?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(Boolean(category))
  const [parentId, setParentId] = useState(category?.parent_id ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [sortOrder, setSortOrder] = useState(String(category?.sort_order ?? 0))
  const [isActive, setIsActive] = useState(category?.is_active ?? true)
  const [imageUrl, setImageUrl] = useState(category?.image_url ?? '')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadCategoryImage(file)
      setImageUrl(url)
    } catch (e) {
      toast.error(userMessage(e, 'No se pudo subir la imagen.'))
    } finally {
      setUploading(false)
    }
  }

  const save = async () => {
    setError(null)
    const cleanName = name.trim()
    if (cleanName.length < 2) return setError('El nombre debe tener al menos 2 caracteres.')
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return setError('La URL solo puede tener minúsculas, números y guiones.')
    setSaving(true)
    try {
      await saveCategory(
        {
          name: cleanName,
          slug,
          parent_id: parentId || null,
          description: description.trim() || null,
          sort_order: Number.parseInt(sortOrder, 10) || 0,
          is_active: isActive,
          image_url: imageUrl || null,
        },
        category?.id,
      )
      toast.success(category ? 'Categoría actualizada.' : 'Categoría creada.')
      onSaved()
    } catch (e) {
      setError(userMessage(e, 'No se pudo guardar la categoría.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={category ? 'Editar categoría' : 'Nueva categoría'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} loading={saving} disabled={uploading}>Guardar</Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-danger" role="alert">{error}</p>}
        <TextField
          label="Nombre"
          required
          maxLength={60}
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (!slugTouched) setSlug(slugify(e.target.value))
          }}
        />
        <TextField
          label="URL"
          required
          maxLength={80}
          value={slug}
          hint={`/categoria/${slug || 'nombre'}`}
          onChange={(e) => {
            setSlugTouched(true)
            setSlug(slugify(e.target.value))
          }}
        />
        <SelectField label="Categoría principal" value={parentId} onChange={(e) => setParentId(e.target.value)} hint="Elige una si esta es una subcategoría.">
          <option value="">Ninguna (es una categoría principal)</option>
          {parents.filter((p) => p.id !== category?.id).map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </SelectField>
        <TextArea label="Descripción" rows={3} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} hint="Se usa como descripción para buscadores." />
        <TextField label="Orden" inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value.replace(/[^\d-]/g, '').slice(0, 5))} hint="Menor número = aparece primero." />
        <div>
          <p className="mb-1.5 text-sm font-medium">Imagen de portada (opcional)</p>
          {imageUrl && <img src={imageUrl} alt="" className="mb-2 h-32 w-24 rounded object-cover" />}
          <div className="flex gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-line px-3 text-sm font-semibold hover:border-ink">
              {uploading ? 'Subiendo…' : imageUrl ? 'Cambiar imagen' : 'Subir imagen'}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => upload(e.target.files?.[0])} />
            </label>
            {imageUrl && <Button size="sm" variant="ghost" onClick={() => setImageUrl('')}>Quitar</Button>}
          </div>
        </div>
        <Checkbox label="Visible en la tienda" checked={isActive} onChange={setIsActive} />
      </div>
    </Modal>
  )
}
