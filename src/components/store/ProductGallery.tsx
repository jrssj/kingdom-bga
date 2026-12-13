import { useId, useRef, useState } from 'react'
import type { ImageRef } from '../../types/domain'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import './product-editorial.css'

export function ProductGallery({ images, name }: { images: ImageRef[]; name: string }) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [magnified, setMagnified] = useState(false)
  const [failed, setFailed] = useState<string[]>([])
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const didSwipe = useRef(false)
  const imageDescriptionId = useId()
  const current = images[index]
  const canSeePhoto = current && !failed.includes(current.url)
  const multiple = images.length > 1
  const description = current?.alt || `${name}, foto ${index + 1}`
  const count = `${String(index + 1).padStart(2, '0')} / ${String(images.length).padStart(2, '0')}`

  if (!current) {
    return (
      <div className="product-photo-stage product-image-empty">
        <Icon name="image" size={30} />
        <span>Esta prenda aún no tiene fotos.</span>
      </div>
    )
  }

  const go = (delta: number) => setIndex((i) => (i + delta + images.length) % images.length)

  return (
    <section
      className="product-gallery"
      aria-label={`Fotos de ${name}`}
      onKeyDown={(event) => {
        if (zoom || !multiple || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return
        event.preventDefault()
        go(event.key === 'ArrowRight' ? 1 : -1)
      }}
    >
      <div
        className="product-photo-stage"
        onPointerDown={(event) => {
          didSwipe.current = false
          touchStart.current = event.pointerType === 'touch' ? { x: event.clientX, y: event.clientY } : null
        }}
        onPointerUp={(event) => {
          const start = touchStart.current
          touchStart.current = null
          if (!start || event.pointerType !== 'touch' || !multiple) return
          const dx = event.clientX - start.x
          const dy = event.clientY - start.y
          if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.3) return
          didSwipe.current = true
          go(dx < 0 ? 1 : -1)
        }}
        onPointerCancel={() => { touchStart.current = null }}
      >
        {canSeePhoto ? (
          <>
            <button
              type="button"
              className="product-photo-trigger"
              aria-label={`Ampliar foto ${index + 1} de ${images.length}`}
              aria-describedby={imageDescriptionId}
              onClick={(event) => {
                if (event.detail !== 0 && didSwipe.current) return
                setMagnified(false)
                setZoom(true)
              }}
            >
              <img
                key={current.url}
                src={current.url}
                alt=""
                className="product-photo-image product-photo-current"
                fetchPriority={index === 0 ? 'high' : 'auto'}
                width={800}
                height={1000}
                onError={() => setFailed((urls) => [...urls, current.url])}
                draggable={false}
              />
              <span className="product-photo-zoom" aria-hidden="true"><Icon name="plus" size={18} /> Ampliar</span>
            </button>
            <span id={imageDescriptionId} className="sr-only">{description}</span>
          </>
        ) : (
          <div className="product-image-empty"><Icon name="image" size={30} /><span>No pudimos cargar esta foto.</span></div>
        )}
      </div>

      {multiple && (
        <>
          <div className="product-gallery-tools">
            <p className="product-gallery-count" aria-hidden="true">{count}</p>
            <p className="sr-only" role="status">Foto {index + 1} de {images.length}</p>
            <div className="flex">
              <button type="button" className="product-gallery-arrow" onClick={() => go(-1)} aria-label="Foto anterior">
                <Icon name="chevronLeft" size={20} />
              </button>
              <button type="button" className="product-gallery-arrow" onClick={() => go(1)} aria-label="Foto siguiente">
                <Icon name="chevronRight" size={20} />
              </button>
            </div>
          </div>
          <ul className="product-gallery-thumbnails" aria-label="Miniaturas">
            {images.map((image, i) => (
              <li key={`${image.url}-${i}`}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Ver foto ${i + 1} de ${images.length}`}
                  aria-current={i === index ? 'true' : undefined}
                  className="product-gallery-thumb"
                >
                  <img src={image.url} alt="" loading="lazy" decoding="async" width={64} height={80} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {zoom && canSeePhoto && (
        <Modal open onClose={() => setZoom(false)} title={`Foto de ${name}`} size="lg">
          <div className="product-zoom-tools">
            <button
              type="button"
              className="product-gallery-arrow"
              onClick={() => setMagnified((value) => !value)}
              aria-pressed={magnified}
              aria-label="Acercar foto"
            >
              <Icon name={magnified ? 'minus' : 'plus'} size={20} />
            </button>
          </div>
          <div
            className="product-zoom-image"
            data-magnified={magnified || undefined}
            tabIndex={magnified ? 0 : undefined}
            aria-label={magnified ? 'Foto ampliada, desplázate para ver los detalles' : undefined}
            role={magnified ? 'region' : undefined}
          >
            <img src={current.url} alt={description} width={1200} height={1500} />
          </div>
        </Modal>
      )}
    </section>
  )
}
