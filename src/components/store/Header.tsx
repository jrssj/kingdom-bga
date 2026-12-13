import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useSettings } from '../../context/SettingsContext'
import { useAsync } from '../../hooks/useAsync'
import { fetchCategories } from '../../services/catalog'
import { Icon } from '../ui/Icon'
import { Logo } from './Logo'
import { SearchDialog } from './SearchDialog'
import { StorePanel } from './StorePanel'
import { useCartValueMotion } from './useCartValueMotion'

const baseLinks = [
  { to: '/tienda', label: 'Tienda' },
  { to: '/nuevo', label: 'Lo nuevo' },
  { to: '/ofertas', label: 'Ofertas' },
]

export function Header() {
  const cart = useCart()
  const { settings, storeName } = useSettings()
  const { data: categories } = useAsync(fetchCategories, [])
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const mastheadAnchor = useRef<HTMLSpanElement>(null)
  const countMark = useCartValueMotion<HTMLSpanElement>(cart.count, 'increase')
  const { key: routeKey } = useLocation()

  const collections = (categories ?? []).filter((category) => !category.parent_id)
  const closeMenu = () => setMenuOpen(false)

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [routeKey])

  useEffect(() => {
    const anchor = mastheadAnchor.current
    if (!anchor || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting), {
      rootMargin: '24px 0px 0px',
    })
    observer.observe(anchor)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      {settings?.announcement_text && <div className="store-announcement">{settings.announcement_text}</div>}
      <span className="store-masthead-anchor" ref={mastheadAnchor} aria-hidden="true" />
      <header className="store-masthead" data-compact={compact || undefined}>
        <div className="store-masthead__grid">
          <button
            type="button"
            className="store-masthead__action store-masthead__menu"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
            aria-haspopup="dialog"
            aria-controls="store-menu"
            aria-expanded={menuOpen}
          >
            <span className="store-masthead__menu-icon" aria-hidden="true"><i /><i /></span>
            <span className="store-masthead__word">Menú</span>
          </button>
          <Logo className="store-masthead__logo" />
          <nav className="store-masthead__nav" aria-label="Principal">
            {baseLinks.map(({ to, label }) => (
              <NavLink key={to} to={to} end>{label}</NavLink>
            ))}
          </nav>
          <div className="store-masthead__actions">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="store-masthead__action"
              aria-label="Buscar productos"
              aria-haspopup="dialog"
              aria-controls="store-search"
              aria-expanded={searchOpen}
            >
              <Icon name="search" size={20} />
              <span className="store-masthead__word">Buscar</span>
            </button>
            <button
              type="button"
              onClick={cart.open}
              className="store-masthead__action store-masthead__bag"
              aria-label={'Abrir carrito, ' + cart.count + ' ' + (cart.count === 1 ? 'artículo' : 'artículos')}
              aria-haspopup="dialog"
              aria-controls="store-cart"
              aria-expanded={cart.isOpen}
            >
              <Icon name="bag" size={21} />
              <span ref={countMark} className="store-masthead__count" aria-hidden="true">
                {cart.count > 99 ? '99+' : cart.count}
              </span>
            </button>
          </div>
        </div>
      </header>

      <StorePanel id="store-menu" variant="menu" open={menuOpen} onClose={closeMenu} title="Menú">
        <div className="store-menu">
          <div className="store-menu__main">
            <nav aria-label="Tienda y colecciones">
              <ul className="store-menu__links">
                {[{ to: '/tienda', label: 'Tienda' }, ...collections.map((category) => ({
                  to: '/categoria/' + category.slug,
                  label: category.name,
                }))].map(({ to, label }, index) => (
                  <li key={to} style={{ '--menu-delay': Math.min(index, 5) * 35 + 'ms' } as CSSProperties}>
                    <NavLink to={to} onClick={closeMenu}>
                      <span>{label}</span>
                      <Icon name="arrowUp" size={28} strokeWidth={1.5} className="store-menu__arrow" />
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <nav className="store-menu__utility" aria-label="Más opciones">
              {baseLinks.slice(1).map(({ to, label }) => (
                <NavLink key={to} to={to} onClick={closeMenu}>{label}</NavLink>
              ))}
              <Link to="/carrito" onClick={closeMenu}>Ver carrito ({cart.count})</Link>
              {settings?.instagram_url && (
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer">
                  Instagram <Icon name="external" size={14} />
                </a>
              )}
            </nav>
          </div>
          <div className="store-menu__visual" aria-hidden="true">
            {settings?.hero_image_url ? (
              <img src={settings.hero_image_url} alt="" loading="lazy" width={800} height={1000} />
            ) : (
              <span className="display">{storeName.split(' ')[0]}</span>
            )}
          </div>
        </div>
      </StorePanel>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  )
}
