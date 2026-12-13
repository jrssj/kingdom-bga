import { useEffect, useRef, useState } from 'react'
import { Icon, CrownMark } from '../ui/Icon'

export function ProductGallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [index, setIndex] = useState(0)
  const touchX = useRef<number | null>(null)

  useEffect(() => setIndex(0), [images])

  if (images.length === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-[#e8e8e4] text-ink/15">
        <CrownMark size={96} />
        <span className="sr-only">{name} sin fotografías</span>
      </div>
    )
  }

  const go = (delta: number) => setIndex((i) => (i + delta + images.length) % images.length)
  const current = images[Math.min(index, images.length - 1)]

  return (
    <div className="flex flex-col-reverse gap-3 lg:flex-row">
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto lg:max-h-[78vh] lg:w-20 lg:flex-col lg:overflow-y-auto" aria-label="Miniaturas">
          {images.map((img, i) => (
            <li key={img.url} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Ver foto ${i + 1} de ${images.length}`}
                aria-current={i === index}
                className={`block aspect-[4/5] w-16 overflow-hidden bg-[#e8e8e4] transition-opacity lg:w-20 ${
                  i === index ? 'ring-2 ring-ink' : 'opacity-60 hover:opacity-100'
                }`}
              >
                <img src={img.url} alt="" loading="lazy" className="size-full object-cover" width={80} height={100} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        className="relative flex-1 overflow-hidden bg-[#e8e8e4]"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return
          const dx = e.changedTouches[0].clientX - touchX.current
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
          touchX.current = null
        }}
        role="region"
        aria-roledescription="carrusel"
        aria-label={`Fotos de ${name}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1)
          if (e.key === 'ArrowLeft') go(-1)
        }}
      >
        <img
          key={current.url}
          src={current.url}
          alt={current.alt || `${name}, foto ${index + 1}`}
          className="aspect-[4/5] w-full animate-fade object-cover"
          fetchPriority={index === 0 ? 'high' : 'auto'}
          width={1200}
          height={1500}
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white"
              aria-label="Foto anterior"
            >
              <Icon name="chevronLeft" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white"
              aria-label="Foto siguiente"
            >
              <Icon name="chevronRight" />
            </button>
            <p className="absolute bottom-3 right-3 rounded bg-ink/70 px-2 py-0.5 text-xs font-semibold text-white tabular-nums">
              {index + 1} / {images.length}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
