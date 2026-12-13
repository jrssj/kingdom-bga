import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatCOP } from '../../lib/format'
import { searchProducts } from '../../services/catalog'
import type { CatalogProduct } from '../../types/domain'
import { Icon, CrownMark } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import { Spinner } from '../ui/Spinner'

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<CatalogProduct[]>([])
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const q = term.trim()
    if (q.length < 2) {
      setResults([])
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setFailed(false)
    const timer = window.setTimeout(() => {
      searchProducts(q)
        .then((r) => active && setResults(r))
        .catch(() => active && setFailed(true))
        .finally(() => active && setLoading(false))
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [term, open])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = term.trim()
    if (!q) return
    onClose()
    navigate(`/tienda?q=${encodeURIComponent(q)}`)
  }

  return (
    <Modal open={open} onClose={onClose} title="Buscar productos" size="lg">
      <form onSubmit={submit} role="search" className="relative">
        <Icon name="search" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-graphite" />
        <input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Busca por nombre: camiseta, pantalón, chaqueta…"
          aria-label="Buscar productos por nombre"
          maxLength={60}
          className="h-13 w-full rounded-md border border-line bg-paper pl-11 pr-4 text-base focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/30"
        />
      </form>
      <div className="mt-4 min-h-24" aria-live="polite">
        {loading && (
          <p className="flex items-center gap-2 text-sm text-graphite">
            <Spinner size={16} /> Buscando…
          </p>
        )}
        {!loading && failed && <p className="text-sm text-danger">No pudimos buscar en este momento. Intenta de nuevo.</p>}
        {!loading && !failed && term.trim().length >= 2 && results.length === 0 && (
          <p className="text-sm text-graphite">No encontramos productos con «{term.trim()}». Prueba con otra palabra.</p>
        )}
        {results.length > 0 && (
          <ul className="divide-y divide-line">
            {results.map((p) => (
              <li key={p.id}>
                <Link to={`/producto/${p.slug}`} onClick={onClose} className="flex items-center gap-4 py-3 hover:bg-paper">
                  <span className="h-16 w-13 shrink-0 overflow-hidden bg-[#e8e8e4]">
                    {p.images?.[0] ? (
                      <img src={p.images[0].url} alt="" className="size-full object-cover" loading="lazy" />
                    ) : (
                      <span className="flex size-full items-center justify-center text-ink/20">
                        <CrownMark size={18} />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="text-sm text-graphite">
                      {(p.total_stock ?? 0) > 0 ? formatCOP(p.price) : 'Agotado'}
                    </span>
                  </span>
                  <Icon name="chevronRight" size={18} className="text-graphite" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {results.length > 0 && (
          <button type="button" onClick={submit} className="mt-3 text-sm font-semibold text-royal underline underline-offset-4">
            Ver todos los resultados
          </button>
        )}
      </div>
    </Modal>
  )
}
