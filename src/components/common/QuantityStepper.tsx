interface QuantityStepperProps {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  label: string
}

export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = Infinity,
  label,
}: QuantityStepperProps) {
  const buttonClass =
    'flex size-10 cursor-pointer items-center justify-center text-base text-secondary transition-colors hover:bg-muted disabled:opacity-35'

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex shrink-0 items-center overflow-hidden rounded-lg border border-secondary/20 bg-surface"
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className={buttonClass}
      >
        −
      </button>
      <span
        aria-live="polite"
        className="min-w-9 text-center text-sm font-semibold tabular-nums text-secondary"
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className={buttonClass}
      >
        +
      </button>
    </div>
  )
}
