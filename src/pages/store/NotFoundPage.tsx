import { Container } from '../../components/store/Section'
import { ButtonLink } from '../../components/ui/Button'
import { useSettings } from '../../context/SettingsContext'
import { useSeo } from '../../lib/seo'

export default function NotFoundPage() {
  const { storeName } = useSettings()
  useSeo({ title: 'Página no encontrada', noindex: true }, storeName)
  return (
    <Container className="py-24">
      <p className="display text-[30vw] leading-none sm:text-[220px]">404</p>
      <h1 className="mt-4 text-2xl font-bold">Esta página no existe</h1>
      <p className="mt-2 text-graphite">Revisa la dirección o vuelve a la tienda.</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink to="/tienda">Ir a la tienda</ButtonLink>
        <ButtonLink to="/" variant="outline">
          Inicio
        </ButtonLink>
      </div>
    </Container>
  )
}
