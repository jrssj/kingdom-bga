import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

let entered = false

function takeIntro() {
  if (entered || window.scrollY > 20) return false
  entered = true
  try {
    if (sessionStorage.getItem('kingdom:poster-seen')) return false
    sessionStorage.setItem('kingdom:poster-seen', '1')
  } catch {
    // El estado del módulo cubre navegadores que restringen sessionStorage.
  }
  return true
}

export function directPoster(scene: HTMLElement, onIntro: (playing: boolean) => void, canEnter: boolean) {
  const media = gsap.matchMedia(scene)
  const plate = scene.querySelector<HTMLElement>('[data-poster-plate]')
  const camera = scene.querySelector<HTMLElement>('[data-poster-camera]')
  let intro: gsap.core.Timeline | undefined
  const finish = () => onIntro(false)
  const skip = () => intro?.progress(1)

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const letters = gsap.utils.toArray<HTMLElement>('[data-poster-letter]', scene)
    const stroke = scene.querySelector('[data-poster-stroke]')
    const crown = scene.querySelector('[data-poster-crown]')
    if (!canEnter || !takeIntro()) return

    onIntro(true)
    intro = gsap.timeline({ defaults: { ease: 'power4.out' }, onComplete: finish, onInterrupt: finish })
    if (stroke && crown) {
      intro.fromTo(stroke, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .88 }, 0)
        .from(crown, { scale: .92, opacity: .55, transformOrigin: '50% 50%', duration: .86 }, 0)
    }
    if (plate) intro.from(plate, { clipPath: 'inset(0 0 13% 16%)', duration: .94, clearProps: 'clipPath' }, 0)
    if (letters.length) {
      intro.fromTo(letters, {
        yPercent: 42, scaleX: .85, opacity: .7, '--poster-weight': 670, '--poster-width': 70,
      }, {
        yPercent: 0, scaleX: 1, opacity: 1, '--poster-weight': 900, '--poster-width': 62,
        duration: .68, stagger: { amount: .34, from: 'start' }, clearProps: 'transform,opacity,--poster-weight,--poster-width',
      }, .16)
    }
    scene.addEventListener('kingdom:skip-intro', skip)
    return () => scene.removeEventListener('kingdom:skip-intro', skip)
  })

  media.add('(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    if (!camera) return
    const flight = gsap.timeline({
      scrollTrigger: { trigger: scene, start: 'top 64px', end: 'bottom top', scrub: .48, invalidateOnRefresh: true },
      defaults: { ease: 'none' },
    })
    flight.to(camera, { yPercent: 16, scale: 1.12 }, 0)
    flight.to(scene.querySelector('.king-poster__word'), { yPercent: -19, xPercent: -2.8 }, 0)
  })

  return () => {
    media.revert()
    finish()
  }
}

export function directEditorial(scope: HTMLElement) {
  const media = gsap.matchMedia(scope)
  media.add('(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    for (const collection of scope.querySelectorAll<HTMLElement>('[data-collection]')) {
      const image = collection.querySelector('[data-collection-image]')
      if (!image) continue
      gsap.fromTo(image, { yPercent: -6, scale: 1.12 }, {
        yPercent: 6, scale: 1.12, ease: 'none',
        scrollTrigger: { trigger: collection, start: 'top bottom', end: 'bottom top', scrub: .5 },
      })
      gsap.fromTo(collection.querySelector('.king-collection__media'), { clipPath: 'inset(0 4% 8% 0)' }, {
        clipPath: 'inset(0 0 0 0)', duration: .8, ease: 'power3.out',
        scrollTrigger: { trigger: collection, start: 'top 86%', once: true },
      })
    }

    const promo = scope.querySelector('[data-promo]')
    const promoGraphic = promo?.querySelector('[data-promo-graphic]')
    if (promo && promoGraphic) {
      gsap.fromTo(promoGraphic, { xPercent: 13, yPercent: 14 }, {
        xPercent: -5, yPercent: -9, ease: 'none',
        scrollTrigger: { trigger: promo, start: 'top bottom', end: 'bottom top', scrub: .5 },
      })
      gsap.fromTo(promo.querySelector('.king-promo__ink'), { scaleX: .15 }, {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: promo, start: 'top 95%', end: 'top 40%', scrub: .4 },
      })
    }
  })
  ScrollTrigger.refresh()
  return () => media.revert()
}
