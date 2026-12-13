import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchCategories } from '../../services/catalog'
import { Icon } from '../ui/Icon'
import { Drawer } from '../ui/Modal'
import { Logo } from './Logo'
import { SearchDialog } from './SearchDialog'

const baseLinks = [
  { to: '/tienda', label: 'Tienda' },
  { to: '/nuevo', label: 'Lo nuevo' },
  { to: '/ofertas', label: 'Ofertas' },
]

export function Header() {
  const cart = useCart()
  const { settings } = useSettings()
  const { data: categories } = useAsync(fetchCategories, [])
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [bump, setBump] = useState(false)
  const location = useLocation()

  const topCategories = (categories ?? []).filter((c) => !c.parent_id).slice(0, 3)

  useEffect(() => setMenuOpen(false), [location.pathname])

  // Microinteracción: el contador del carrito "salta" al agregar productos.
  useEffect(() => {
    if (!cart.count) return
    setBump(true)
    const t = window.setTimeout(() => setBump(false), 300)
    return () => window.clearTimeout(t)
  }, [cart.count])

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-[0.95rem] font-medium transition-colors hover:text-royal ${isActive ? 'text-royal' : ''}`

  return (
    <>
      {settings?.announcement_text && (
        <div className="bg-royal px-4 py-2 text-center text-[0.8rem] font-medium text-white">{settings.announcement_text}</div>
      )}
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:h-18 lg:px-10">
          <button
            type="button"
            className="-ml-2 rounded-md p-2 hover:bg-ink/5 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
          >
            <Icon name="menu" />
          </button>

          <Logo />

          <nav className="ml-10 hidden items-center gap-7 lg:flex" aria-label="Principal">
            {baseLinks.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
            {topCategories.map((c) => (
              <NavLink key={c.id} to={`/categoria/${c.slug}`} className={linkClass}>
                {c.name}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-md p-2 hover:bg-ink/5 sm:border sm:border-line sm:bg-surface sm:px-3 sm:hover:border-ink/40 sm:hover:bg-surface"
              aria-label="Buscar productos"
            >
              <Icon name="search" size={19} />
              <span className="hidden w-36 text-left text-sm text-graphite md:inline">Buscar prendas</span>
            </button>
            <button
              type="button"
              onClick={cart.open}
              className="relative rounded-md p-2 hover:bg-ink/5"
              aria-label={`Abrir carrito, ${cart.count} ${cart.count === 1 ? 'artículo' : 'artículos'}`}
            >
              <Icon name="bag" size={22} />
              {cart.count > 0 && (
                <span
                  className={`absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-royal px-1 text-[0.7rem] font-bold leading-5 text-white transition-transform ${
                    bump ? 'scale-125' : 'scale-100'
                  }`}
                >
                  {cart.count > 99 ? '99+' : cart.count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title="Menú" side="left">
        <nav className="flex flex-col px-5 py-4" aria-label="Menú móvil">
          {[...baseLinks, ...(categories ?? []).filter((c) => !c.parent_id).map((c) => ({ to: `/categoria/${c.slug}`, label: c.name }))].map(
            (l) => (
              <NavLink key={l.to} to={l.to} className="display-tight border-b border-line py-4 text-3xl hover:text-royal">
                {l.label}
              </NavLink>
            ),
          )}
          <Link to="/carrito" className="mt-6 text-sm font-semibold">
            Ver carrito ({cart.count})
          </Link>
          {settings?.instagram_url && (
            <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm">
              <Icon name="instagram" size={18} /> Instagram
            </a>
          )}
        </nav>
      </Drawer>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
