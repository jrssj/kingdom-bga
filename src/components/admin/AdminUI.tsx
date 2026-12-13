import type { ReactNode } from 'react'
import { ORDER_STATUS_LABEL, PRODUCT_STATUS_LABEL, type OrderStatus, type ProductStatus } from '../../types/domain'

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display-tight text-4xl sm:text-5xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-graphite">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Card({ children, className = '', title, actions }: { children: ReactNode; className?: string; title?: string; actions?: ReactNode }) {
  return (
    <section className={`rounded-xl border border-line bg-surface ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-semibold">{title}</h2>
          {actions}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function StatTile({ label, value, hint, tone = 'default' }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'default' | 'warning' | 'danger' | 'royal' }) {
  const toneClass = { default: '', warning: 'text-warning', danger: 'text-danger', royal: 'text-royal' }[tone]
  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <p className="text-sm text-graphite">{label}</p>
      <p className={`mt-2 text-3xl font-bold tabular-nums tracking-tight ${toneClass}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-graphite">{hint}</p>}
    </div>
  )
}

const orderTone: Record<OrderStatus, string> = {
  pending: 'bg-warning-soft text-warning',
  contacted: 'bg-royal-soft text-royal-deep',
  confirmed: 'bg-success-soft text-success',
  preparing: 'bg-success-soft text-success',
  shipped: 'bg-royal-soft text-royal-deep',
  delivered: 'bg-ink text-white',
  cancelled: 'bg-danger-soft text-danger',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${orderTone[status]}`}>{ORDER_STATUS_LABEL[status]}</span>
}

export function ProductStatusBadge({ status, soldOut }: { status: ProductStatus; soldOut?: boolean }) {
  if (status === 'active' && soldOut) return <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-semibold text-danger">Agotado</span>
  const tone = { active: 'bg-success-soft text-success', draft: 'bg-ink/5 text-graphite', disabled: 'bg-warning-soft text-warning' }[status]
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{PRODUCT_STATUS_LABEL[status]}</span>
}

/** responsive: en móvil la tabla se ajusta a la pantalla (las columnas secundarias se ocultan con sm:table-cell). */
export function Table({ children, label, responsive = false }: { children: ReactNode; label: string; responsive?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      <table className={`w-full text-left text-sm ${responsive ? 'sm:min-w-[640px]' : 'min-w-[640px]'}`} aria-label={label}>
        {children}
      </table>
    </div>
  )
}
export const th = 'border-b border-line bg-paper/60 px-4 py-3 text-xs font-semibold text-graphite'
export const td = 'border-b border-line px-4 py-3 align-middle'

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-14 text-center">
      <p className="font-semibold">{title}</p>
      {text && <p className="mx-auto mt-1 max-w-md text-sm text-graphite">{text}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-danger/30 bg-danger-soft px-5 py-4 text-sm text-danger" role="alert">
      {message}
      {onRetry && (
        <button type="button" onClick={onRetry} className="ml-3 font-semibold underline">
          Reintentar
        </button>
      )}
    </div>
  )
}
