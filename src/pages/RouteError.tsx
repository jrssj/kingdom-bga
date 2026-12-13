import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'
import { logError } from '../lib/errors'

/** Error inesperado de una ruta: mensaje claro, sin detalles técnicos para el visitante. */
export function RouteError() {
  const error = useRouteError()
  logError('route', error)
  const notFound = isRouteErrorResponse(error) && error.status === 404
  // Un fallo al cargar un fragmento (nuevo despliegue) se resuelve recargando.
  const chunkFailed = error instanceof Error && /dynamically imported module|Importing a module script failed/i.test(error.message)

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-16">
      <p className="display text-8xl">{notFound ? '404' : 'Ups'}</p>
      <h1 className="mt-6 text-2xl font-bold">{notFound ? 'Esta página no existe' : 'No pudimos cargar esta página'}</h1>
      <p className="mt-3 text-ink/75">
        {chunkFailed
          ? 'Publicamos una versión nueva de la tienda. Recarga la página para continuar.'
          : 'Recarga la página o vuelve al inicio. Tu carrito sigue guardado.'}
      </p>
      <div className="mt-8 flex gap-3">
        <button type="button" onClick={() => window.location.reload()} className="h-11 rounded-md bg-ink px-5 font-semibold text-white">
          Recargar
        </button>
        <Link to="/" className="flex h-11 items-center rounded-md border border-ink px-5 font-semibold" reloadDocument>
          Ir al inicio
        </Link>
      </div>
    </main>
  )
}
