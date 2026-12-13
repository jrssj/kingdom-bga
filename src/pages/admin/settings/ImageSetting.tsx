import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { useToast } from '../../../context/ToastContext'
import { userMessage } from '../../../lib/errors'
import { uploadStoreAsset } from '../../../services/admin'

/** Campo de imagen con vista previa y subida a Storage. */
export function ImageSetting({
  label,
  value,
  onChange,
  kind,
  hint,
  aspect = 'aspect-video',
}: {
  label: string
  value: string
  onChange: (url: string) => void
  kind: string
  hint?: string
  aspect?: string
}) {
  const toast = useToast()
  const [uploading, setUploading] = useState(false)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadStoreAsset(file, kind)
      onChange(url)
      toast.info('Imagen cargada. Recuerda guardar los cambios.')
    } catch (e) {
      toast.error(userMessage(e, 'No se pudo subir la imagen.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className={`relative mb-2 w-full max-w-xs overflow-hidden rounded-md border border-line bg-paper ${aspect}`}>
        {value ? (
          <img src={value} alt="" className="size-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-xs text-graphite">Sin imagen</span>
        )}
      </div>
      <div className="flex gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center rounded-md border border-line bg-surface px-3 text-sm font-semibold hover:border-ink">
          {uploading ? 'Subiendo…' : value ? 'Cambiar' : 'Subir imagen'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploading} onChange={(e) => upload(e.target.files?.[0])} />
        </label>
        {value && (
          <Button size="sm" variant="ghost" onClick={() => onChange('')}>
            Quitar
          </Button>
        )}
      </div>
      {hint && <p className="mt-1.5 text-xs text-graphite">{hint}</p>}
    </div>
  )
}
