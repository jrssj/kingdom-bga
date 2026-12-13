/**
 * Validación y optimización de imágenes antes de subirlas.
 * - Solo JPG, PNG, WebP o AVIF (SVG no: puede contener scripts).
 * - Se verifica la firma real del archivo, no solo la extensión.
 * - Se redimensiona a máximo 1600 px y se convierte a WebP para cargar rápido.
 * El servidor (Storage) vuelve a aplicar límite de tamaño y tipos permitidos.
 */
export const MAX_SOURCE_BYTES = 10 * 1024 * 1024
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

export async function sniffImageType(file: Blob): Promise<string | null> {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  if (String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp'
  if (String.fromCharCode(...b.slice(4, 8)) === 'ftyp' && /avi[fs]/.test(String.fromCharCode(...b.slice(8, 12)))) return 'image/avif'
  return null
}

export async function validateImage(file: File): Promise<string | null> {
  if (!ALLOWED.includes(file.type)) return `«${file.name}» no es una imagen permitida. Usa JPG, PNG, WebP o AVIF.`
  if (file.size > MAX_SOURCE_BYTES) return `«${file.name}» pesa más de 10 MB.`
  const real = await sniffImageType(file)
  if (!real || !ALLOWED.includes(real)) return `«${file.name}» no es una imagen válida.`
  return null
}

/** Redimensiona y convierte a WebP. Si el navegador no puede, devuelve el original. */
export async function optimizeImage(file: File, maxSize = 1600, quality = 0.85): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
    if (!blob || blob.type !== 'image/webp') return file
    return blob.size < file.size || scale < 1 ? blob : file
  } catch {
    return file
  }
}
