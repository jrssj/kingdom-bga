import { Link } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'
import { CrownMark } from '../ui/Icon'

/** Logo configurable: usa la imagen subida en el panel o el logotipo tipográfico. */
export function Logo({ className = '', inverted = false }: { className?: string; inverted?: boolean }) {
  const { settings, storeName } = useSettings()
  const [first, ...rest] = storeName.split(' ')
  return (
    <Link to="/" className={`group inline-flex items-center gap-2 ${className}`} aria-label={`${storeName}, ir al inicio`}>
      {settings?.logo_url ? (
        <img src={settings.logo_url} alt={storeName} className="h-9 w-auto max-w-[180px] object-contain" width={140} height={36} />
      ) : (
        <>
          <CrownMark size={24} className={`transition-colors ${inverted ? 'text-white' : 'text-royal'}`} />
          <span className="display text-[1.85rem] leading-none tracking-tight">
            {first}
            {rest.length > 0 && <span className={`ml-1 ${inverted ? 'text-white/60' : 'text-graphite'}`}>{rest.join(' ')}</span>}
          </span>
        </>
      )}
    </Link>
  )
}
