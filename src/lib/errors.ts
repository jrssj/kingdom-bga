/**
 * Convierte cualquier error en un mensaje seguro para mostrar al usuario.
 * Solo los errores de negocio controlados (código P0001, lanzados por nuestras
 * funciones en la base de datos) muestran su texto original. El resto se
 * reemplaza por mensajes genéricos para no exponer detalles internos.
 */
type MaybeError = { code?: string; message?: string; status?: number; name?: string } | null | undefined

export function userMessage(error: unknown, fallback = 'Algo salió mal. Intenta de nuevo.'): string {
  const e = error as MaybeError
  if (!e) return fallback

  if (e.code === 'P0001' && e.message) return e.message
  if (e.code === '42501' || e.status === 401 || e.status === 403) {
    return 'No tienes permisos para realizar esta acción.'
  }
  if (e.code === '23505') return 'Ya existe un registro con ese nombre o identificador.'
  if (e.code === '23503') return 'No se puede eliminar porque está en uso por otros registros.'
  if (e.code === '23514') return 'Algún dato no cumple con el formato permitido. Revisa el formulario.'
  if (e.code === 'PGRST116') return 'No encontramos lo que buscas.'
  if (e.name === 'TypeError' && /fetch/i.test(e.message ?? '')) {
    return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.'
  }
  if (e.name === 'AuthApiError' || e.name === 'AuthError') {
    if (/invalid login credentials/i.test(e.message ?? '')) return 'Correo o contraseña incorrectos.'
    if (/email not confirmed/i.test(e.message ?? '')) return 'Debes confirmar tu correo antes de ingresar.'
    if (/rate limit|too many/i.test(e.message ?? '')) return 'Demasiados intentos. Espera unos minutos.'
    return 'No fue posible iniciar sesión.'
  }
  return fallback
}

/** Registra un error en consola solo en desarrollo. */
export function logError(context: string, error: unknown) {
  if (import.meta.env.DEV) console.error(`[${context}]`, error)
}
