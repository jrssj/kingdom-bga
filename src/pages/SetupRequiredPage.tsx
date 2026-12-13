/**
 * Se muestra si faltan las variables de conexión con Supabase.
 * La tienda NO simula datos: sin base de datos configurada no hay catálogo.
 */
export function SetupRequiredPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-6 py-16">
      <p className="display text-7xl">Kingdom</p>
      <h1 className="mt-8 text-2xl font-bold">Falta conectar la base de datos</h1>
      <p className="mt-3 leading-relaxed text-ink/80">
        La tienda necesita las variables <code className="rounded bg-ink/5 px-1">VITE_SUPABASE_URL</code> y{' '}
        <code className="rounded bg-ink/5 px-1">VITE_SUPABASE_ANON_KEY</code> para mostrar el catálogo real y recibir pedidos.
      </p>
      <ol className="mt-6 list-decimal space-y-2 pl-6 text-ink/80">
        <li>Copia <code>.env.example</code> como <code>.env</code>.</li>
        <li>Completa los valores con los datos de tu proyecto en Supabase (Project Settings → API).</li>
        <li>Reinicia el servidor de desarrollo o vuelve a desplegar.</li>
      </ol>
      <p className="mt-6 text-sm text-graphite">Las instrucciones completas están en el archivo README.md del proyecto.</p>
    </main>
  )
}
