import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatCOP } from '../../lib/format'
import { searchProducts } from '../../services/catalog'
import type { CatalogProduct } from '../../types/domain'
import { Icon } from '../ui/Icon'
import { Spinner } from '../ui/Spinner'
import { StorePanel } from './StorePanel'

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = useState('')
  const [lookup, setLookup] = useState<{ query: string; results: CatalogProduct[]; failed: boolean } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const query = term.trim()
  const current = query.length >= 2 && lookup?.query === query ? lookup : null
  const loading = open && query.length >= 2 && !current

  useEffect(() => {
    if (!open || query.length < 2) return
    let active = true
    const timer = window.setTimeout(() => {
      searchProducts(query)
        .then((results) => active && setLookup({ query, results, failed: false }))
        .catch(() => active && setLookup({ query, results: [], failed: true }))
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [query, open])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!query) return
    onClose()
    navigate('/tienda?q=' + encodeURIComponent(query))
  }

  return (
    <StorePanel id="store-search" variant="search" open={open} onClose={onClose} initialFocus={input} title="Buscar productos">
      <form id="store-search-form" onSubmit={submit} role="search" className="store-search__form">
        <input
          ref={input}
          type="search"
          value={term}
          onChange={(event) => {
            setTerm(event.target.value)
            if (event.target.value.trim() !== query) setLookup(null)
          }}
          placeholder="¿Qué prenda buscas?"
          aria-label="Buscar productos por nombre"
          maxLength={60}
        />
        <button type="submit" aria-label="Ver resultados de búsqueda" disabled={!query}>
          <Icon name="search" size={23} />
        </button>
      </form>
      <div className="store-search__results">
        <p className="store-search__status" role="status">
          {loading && <><Spinner size={16} /> Buscando…</>}
          {current?.failed && 'No pudimos buscar en este momento. Intenta de nuevo.'}
          {current && !current.failed && !current.results.length && <>No encontramos productos con «{query}».</>}
          {!!current?.results.length && <span className="sr-only">Resultados de búsqueda disponibles.</span>}
        </p>
        {!!current?.results.length && (
          <>
            <ul className="store-search__list">
              {current.results.map((product) => (
                <li key={product.id}>
                  <Link to={'/producto/' + product.slug} onClick={onClose}>
                    {product.images?.[0] ? (
                      <img src={product.images[0].url} alt="" width={48} height={60} loading="lazy" />
                    ) : (
                      <span className="store-search__placeholder" aria-hidden="true"><Icon name="image" size={20} /></span>
                    )}
                    <span>
                      <strong>{product.name}</strong>
                      <small>{(product.total_stock ?? 0) > 0 ? formatCOP(product.price) : 'Agotado'}</small>
                    </span>
                    <Icon name="chevronRight" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
            <button type="submit" form="store-search-form" className="store-text-link">
              Ver todos los resultados <Icon name="chevronRight" size={16} />
            </button>
          </>
        )}
      </div>
    </StorePanel>
  )
}
