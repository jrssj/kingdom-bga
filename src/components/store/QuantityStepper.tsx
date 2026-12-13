import { Icon } from '../ui/Icon'

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  label,
  size = 'md',
  disabled,
}: {
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
  label: string
  size?: 'sm' | 'md'
  disabled?: boolean
}) {
  const h = size === 'sm' ? 'h-9' : 'h-12'
  const w = size === 'sm' ? 'w-9' : 'w-12'
  return (
    <div className={`inline-flex items-center rounded-md border border-line bg-surface ${h}`} role="group" aria-label={label}>
      <button
        type="button"
        className={`flex ${h} ${w} items-center justify-center disabled:opacity-30`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Restar uno"
      >
        <Icon name="minus" size={16} />
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`flex ${h} ${w} items-center justify-center disabled:opacity-30`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Sumar uno"
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  )
}
