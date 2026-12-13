import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type Ref, type RefObject } from 'react'
import { Icon } from '../ui/Icon'
import './store-interface.css'

const focusable = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex="0"]'

export function StorePanel({
  id,
  variant,
  title,
  open,
  onClose,
  children,
  footer,
  initialFocus,
  closeButtonRef,
}: {
  id: string
  variant: 'menu' | 'search' | 'cart'
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  initialFocus?: RefObject<HTMLElement | null>
  closeButtonRef?: Ref<HTMLButtonElement>
}) {
  const panel = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = panel.current
    if (!dialog) return
    if (!open) {
      dialog.setAttribute('aria-hidden', 'true')
      return
    }

    dialog.removeAttribute('aria-hidden')

    const body = document.body
    const previousOverflow = body.style.overflow
    dialog.showModal()
    body.style.overflow = 'hidden'
    initialFocus?.current?.focus({ preventScroll: true })

    return () => {
      body.style.overflow = previousOverflow
      dialog.close()
      dialog.setAttribute('aria-hidden', 'true')
    }
  }, [open, initialFocus])

  const loopTab = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusable))
      .filter((item) => item.getClientRects().length > 0)
    const first = items[0]
    const last = items.at(-1)
    const active = document.activeElement
    if (event.shiftKey && active === first && last) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last && first) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <dialog
      id={id}
      className={'store-panel store-panel--' + variant}
      ref={panel}
      inert={!open}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={loopTab}
    >
      <div className="store-panel__frame">
        <header className="store-panel__header">
          <h2 id={titleId} className={variant === 'menu' ? 'store-panel__menu-title' : 'display-tight'}>
            {title}
          </h2>
          <button ref={closeButtonRef} type="button" className="store-panel__close" onClick={onClose} aria-label="Cerrar">
            <Icon name="close" size={24} />
          </button>
        </header>
        <div className="store-panel__content">{children}</div>
        {footer && <div className="store-panel__footer">{footer}</div>}
      </div>
    </dialog>
  )
}
