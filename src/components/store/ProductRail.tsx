import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../ui/Icon'
import { ProductCard, ProductGrid } from './ProductCard'
import type { CatalogProduct } from '../../types/domain'

export function ProductRail({ products }: { products: CatalogProduct[] }) {
  const list = useRef<HTMLUListElement>(null)
  const id = useId()
  const [grid, setGrid] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [range, setRange] = useState({ position: 0, movable: true })
  const useGrid = products.length < 3 || grid || reduced

  useEffect(() => {
    const pattern = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(pattern.matches)
    pattern.addEventListener('change', update)
    return () => pattern.removeEventListener('change', update)
  }, [])

  const step = (direction: number) => {
    const row = list.current
    const item = row?.firstElementChild
    if (!row || !item) return
    const spacing = parseFloat(getComputedStyle(row).columnGap) || 0
    row.scrollBy({ left: direction * (item.getBoundingClientRect().width + spacing), behavior: 'smooth' })
  }

  useEffect(() => {
    const row = list.current
    if (!row || useGrid) return
    const update = () => {
      const max = row.scrollWidth - row.clientWidth
      const position = max > 2 ? Math.max(0, Math.min(1, row.scrollLeft / max)) : 0
      setRange({ position, movable: max > 2 })
    }
    const observer = new ResizeObserver(update)
    observer.observe(row)
    row.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      observer.disconnect()
      row.removeEventListener('scroll', update)
    }
  }, [useGrid, products.length])

  if (products.length < 3 || reduced) return <ProductGrid products={products} />

  return (
    <div className="king-rail">
      <div className="king-rail__controls">
        <button type="button" className="king-text-link" aria-controls={id} onClick={() => setGrid(!grid)}>
          {grid ? 'Ver en galería' : 'Ver en cuadrícula'}
        </button>
        {!grid && range.movable && (
          <div className="king-rail__arrows">
            <button type="button" aria-label="Anteriores" aria-controls={id} disabled={range.position <= .005} onClick={() => step(-1)}><Icon name="chevronLeft" /></button>
            <button type="button" aria-label="Siguientes" aria-controls={id} disabled={range.position >= .995} onClick={() => step(1)}><Icon name="chevronRight" /></button>
          </div>
        )}
      </div>
      {grid ? (
        <div id={id}><ProductGrid products={products} /></div>
      ) : (
        <>
          <ul className="king-rail__list" ref={list} id={id} aria-label="Galería de novedades" tabIndex={range.movable ? 0 : undefined}
            onKeyDown={(event) => {
              if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
              event.preventDefault()
              step(event.key === 'ArrowLeft' ? -1 : 1)
            }}
          >
            {products.map((product, index) => (
              <li key={product.id}>
                <span className="king-rail__number" aria-hidden="true">{String(index + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}</span>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
          {range.movable && <progress className="king-rail__progress" aria-label="Progreso de la galería" value={range.position} max={1} />}
        </>
      )}
    </div>
  )
}
