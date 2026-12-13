import { useLayoutEffect, useRef } from 'react'

export function useCartValueMotion<T extends HTMLElement>(value: number, mode: 'change' | 'increase' | false = 'change') {
  const element = useRef<T>(null)
  const previous = useRef(value)

  useLayoutEffect(() => {
    const oldValue = previous.current
    const node = element.current
    previous.current = value
    if (!mode || oldValue === value || (mode === 'increase' && oldValue > value) || !node?.animate) return
    if (node.closest('dialog:not([open])') || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const motion = mode === 'increase'
      ? [{ transform: 'scale(.84)' }, { transform: 'scale(1.16)', offset: 0.45 }, { transform: 'scale(1)' }]
      : [{ transform: 'translateY(.2em)', opacity: 0.55 }, { transform: 'none', opacity: 1 }]
    const animation = node.animate(motion, { duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)' })
    return () => animation.cancel()
  }, [mode, value])

  return element
}
