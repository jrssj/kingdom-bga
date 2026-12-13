import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../ui/Icon'

interface PosterProps {
  title: string
  wordmark: string
  subtitle?: string | null
  image?: string | null
  imageAlt?: string
  logo?: string | null
  nextSection: string
}

export function Poster({ title, wordmark, subtitle, image, imageAlt = '', logo, nextSection }: PosterProps) {
  const scene = useRef<HTMLElement>(null)
  const [intro, setIntro] = useState(false)

  useEffect(() => {
    const element = scene.current
    const preference = window.matchMedia('(prefers-reduced-motion: no-preference)')
    if (!element) return
    let cleanup: (() => void) | undefined
    let generation = 0
    const started = performance.now()
    const apply = async () => {
      const run = ++generation
      cleanup?.()
      if (!preference.matches) return
      try {
        const { directPoster } = await import('./homeMotion')
        if (run === generation && preference.matches) cleanup = directPoster(element, setIntro, performance.now() - started < 900)
      } catch {
        // La portada ya es visible y navegable.
      }
    }

    void apply()
    preference.addEventListener('change', apply)
    return () => {
      generation++
      cleanup?.()
      preference.removeEventListener('change', apply)
    }
  }, [])

  return (
    <section ref={scene} className="king-poster" aria-labelledby="hero-title">
      <div className="king-poster__inner">
        <div className="king-poster__mast">
          <span>Bucaramanga, Colombia</span>
          <a href={nextSection} className="king-poster__index">
            Explorar portada <Icon name="arrowDown" size={15} />
          </a>
        </div>
        <p className="king-poster__word" aria-hidden="true" style={{ '--word-length': Math.max(7, Array.from(wordmark).length) } as React.CSSProperties}>
          {Array.from(wordmark, (letter, index) => (
            <span className="king-poster__letter" data-letter={letter} key={index}><span data-poster-letter>{letter}</span></span>
          ))}
        </p>
        <PosterPlate image={image} imageAlt={imageAlt} logo={logo} />
        <div className="king-poster__copy">
          <h1 id="hero-title">{title}</h1>
          {subtitle && <p>{subtitle}</p>}
          <div className="king-poster__actions">
            <Link className="king-ticket" to="/tienda">Ver la colección <DiagonalArrow /></Link>
            <Link className="king-text-link" to="/nuevo">Lo nuevo <Icon name="chevronRight" size={16} /></Link>
          </div>
        </div>
        {intro && (
          <button type="button" className="king-poster__skip" onClick={() => scene.current?.dispatchEvent(new Event('kingdom:skip-intro'))}>
            Omitir animación
          </button>
        )}
      </div>
    </section>
  )
}

function PosterPlate({ image, imageAlt, logo }: Pick<PosterProps, 'image' | 'imageAlt' | 'logo'>) {
  const plate = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failedImage, setFailedImage] = useState('')
  const [failedLogo, setFailedLogo] = useState('')
  const hasImage = !!image && image !== failedImage
  const hasLogo = !!logo && logo !== failedLogo

  useEffect(() => {
    const element = plate.current
    const target = canvas.current
    const eligible = window.matchMedia('(min-width: 1000px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    if (!element || !target || hasImage || hasLogo) return
    let active = true
    let requested = false
    let dispose: (() => void) | undefined
    const reset = () => {
      dispose?.()
      dispose = undefined
      requested = false
    }
    const load = async () => {
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      if (!eligible.matches || requested || connection?.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4)) return
      requested = true
      try {
        const { mountPrintShader } = await import('./printShader')
        if (active && eligible.matches) dispose = mountPrintShader(element, target) ?? undefined
      } catch {
        // El SVG permanece visible si no se puede dibujar la capa GPU.
      }
    }
    element.addEventListener('pointerenter', load)
    eligible.addEventListener('change', reset)
    return () => {
      active = false
      reset()
      eligible.removeEventListener('change', reset)
      element.removeEventListener('pointerenter', load)
    }
  }, [hasImage, hasLogo])

  return (
    <div ref={plate} className={`king-poster__plate${hasImage ? ' king-poster__plate--photo' : ''}`} data-poster-plate>
      <div className="king-poster__camera" data-poster-camera>
        {hasImage ? (
          <img className="king-poster__photo" src={image} alt={imageAlt} width={1200} height={1440} fetchPriority="high" onError={() => setFailedImage(image)} />
        ) : (
          <>
            <PrintGraphic showCrown={!hasLogo} />
            {!hasLogo && <canvas ref={canvas} className="king-poster__shader" aria-hidden="true" />}
          </>
        )}
      </div>
      <span className="king-poster__register" aria-hidden="true" />
      {hasLogo && <img className="king-poster__logo" src={logo} alt="" onError={() => setFailedLogo(logo)} />}
    </div>
  )
}

function PrintGraphic({ showCrown }: { showCrown: boolean }) {
  const dots = useId()
  const hatch = useId()
  return (
    <svg className="king-poster__print" aria-hidden="true" viewBox="0 0 700 720" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id={dots} width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#070b33" opacity=".43" /></pattern>
        <pattern id={hatch} width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 7 0" stroke="#f3f3f0" strokeWidth="1" opacity=".56" /></pattern>
      </defs>
      <rect width="700" height="720" fill={`url(#${dots})`} />
      <g transform="translate(360 359) rotate(-12)" fill="none">
        <circle r="274" stroke="#f3f3f0" strokeOpacity=".24" strokeWidth="1" />
        <circle r="250" stroke="#f3f3f0" strokeOpacity=".54" strokeWidth="9" strokeDasharray="1 7" />
        <circle r="226" stroke="#05091f" strokeWidth="1" />
        <circle r="156" stroke="#f3f3f0" strokeOpacity=".31" />
        <circle r="101" stroke="#f3f3f0" strokeOpacity=".3" />
        <path d="M-350 0H350M0-352V352M-200-200 200 200M-200 200 200-200" stroke="#f3f3f0" strokeOpacity=".21" />
        <path d="M-278 46a282 282 0 0 0 232 232m92-556a282 282 0 0 1 232 232" stroke="#f3f3f0" strokeWidth="2" />
        {showCrown && (
          <g transform="translate(6 15)" data-poster-crown>
            <path d="M-181-96-181 31-155 115 147 115 176-16 176-104 79-23 0-133-80-23Z" fill="#0c164f" opacity=".75" transform="translate(10 13)" />
            <path d="M-181-96-80-23 0-133 79-23 176-104 147 115H-155Z" fill={`url(#${hatch})`} stroke="#f3f3f0" strokeWidth="2" />
            <path d="M-164-77-80-9 0-116 79-9 159-82 136 77H-140Z" fill="#f3f3f0" />
            <path d="m-131 47 36-8 26 10 69-38 68 38 31-10 30 8M-148 96H141" fill="none" stroke="#2b3fe0" strokeWidth="3" />
            <path data-poster-stroke pathLength="1" d="M-189-109-83-34 0-146 83-34 187-118 155 124H-163ZM-198 138h396" fill="none" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </g>
      <path d="M65 610h92m-92 0v-28m565-472h-92m92 0v28M65 614h42m523-508h-42" fill="none" stroke="#f3f3f0" strokeWidth="1" opacity=".64" />
    </svg>
  )
}

export function DiagonalArrow({ size = 22 }: { size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 20 20 4M7 4h13v13" /></svg>
}
