/** Convierte un texto en un slug para URL: "Camiseta Oversize Ñ" -> "camiseta-oversize-n" */
export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}

/**
 * Limpia texto libre escrito por usuarios: quita caracteres de control y < >,
 * colapsa espacios y limita longitud. React ya escapa el HTML al renderizar;
 * esto es una capa adicional antes de enviar datos al servidor o a WhatsApp.
 */
export function cleanText(input: string, max = 200): string {
  return input
    .replace(/[\u0000-\u001f\u007f<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** Igual que cleanText pero conserva saltos de línea. */
export function cleanMultiline(input: string, max = 500): string {
  return input
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
}

/**
 * Prepara un término de búsqueda para los filtros de PostgREST.
 * Elimina caracteres con significado especial en filtros (% , ( ) * \ ") para
 * evitar inyección de filtros y limita la longitud.
 */
export function safeSearchTerm(input: string): string {
  return input
    .replace(/[%,()*\\"'.:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

/** Normaliza un celular a solo dígitos con indicativo 57 si es un móvil colombiano. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '')
  if (/^3\d{9}$/.test(digits)) return `57${digits}`
  return digits
}
