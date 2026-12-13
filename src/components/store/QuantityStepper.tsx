import { Icon } from '../ui/Icon'
import { useCartValueMotion } from './useCartValueMotion'

export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  label,
  size = 'md',
  disabled,
  motion = false,
}: {
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
  label: string
  size?: 'sm' | 'md'
  disabled?: boolean
  motion?: boolean
}) {
  const quantity = useCartValueMotion<HTMLSpanElement>(value, motion ? 'change' : false)
  const height = size === 'sm' ? 'h-11' : 'h-12'
  const width = size === 'sm' ? 'w-11' : 'w-12'
  return (
    <div className={'inline-flex items-center border border-line bg-surface ' + height + (size === 'sm' ? '' : ' rounded-md')} role="group" aria-label={label}>
      <button
        type="button"
        className={'flex ' + height + ' ' + width + ' items-center justify-center disabled:opacity-30'}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Restar uno"
      >
        <Icon name="minus" size={16} />
      </button>
      <span ref={quantity} className="min-w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={'flex ' + height + ' ' + width + ' items-center justify-center disabled:opacity-30'}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Sumar uno"
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  )
}
