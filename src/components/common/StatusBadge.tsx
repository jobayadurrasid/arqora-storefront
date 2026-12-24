import type { OrderStatus } from '@/types/api'

const STATUS_CLASSES: Record<OrderStatus, string> = {
  paid: 'bg-success/10 text-success',
  pending: 'bg-warning/10 text-warning',
  cancelled: 'bg-danger/10 text-danger',
  failed: 'bg-danger/10 text-danger',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_CLASSES[status] ?? STATUS_CLASSES.pending}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  )
}
