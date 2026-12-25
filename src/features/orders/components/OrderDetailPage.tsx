import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatPrice } from '@/lib/format'
import { ordersApi } from '../api/orders.api'
import type { OrderResponse } from '../../../types/api'

export function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>()
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isCancelling, setIsCancelling] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!orderId) return
    const fetchOrder = async () => {
      setIsLoading(true)
      try {
        const data = await ordersApi.getOrder(orderId)
        setOrder(data)
      } catch (err) {
        console.error(err)
        setError('Failed to load order.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchOrder()
  }, [orderId])

  const handleCancel = async () => {
    if (!orderId || !window.confirm('Are you sure you want to cancel this order?'))
      return
    setIsCancelling(true)
    try {
      const updated = await ordersApi.cancelOrder(orderId)
      setOrder(updated)
    } catch (err) {
      alert('Could not cancel this order.')
      console.error(err)
    } finally {
      setIsCancelling(false)
    }
  }

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <div className="inline-block w-8 h-8 border-2 border-action border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-3 text-sm text-secondary/65">Loading order...</p>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto py-20 text-center">
        <h2 className="text-xl font-semibold text-secondary">Order Not Found</h2>
        <Link
          to="/orders"
          className="mt-4 inline-block px-4 py-2 bg-secondary text-secondary-foreground text-sm font-semibold rounded-lg"
        >
          Back to Orders
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-secondary/10 gap-4 mb-8">
        <div>
          <span className="text-sm font-medium text-secondary/65">
            Order #{order.order_number}
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-secondary mt-1">
            Order Confirmation
          </h1>
          <p className="text-sm text-secondary/65 mt-1">
            Placed on {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          {order.status === 'pending' && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={isCancelling}
              className="px-3 py-1 text-sm font-semibold rounded-lg border border-danger text-danger hover:bg-danger hover:text-danger-foreground transition cursor-pointer"
            >
              {isCancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Items List */}
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-base font-semibold text-secondary">
            Items Ordered
          </h2>

          <div className="divide-y divide-secondary/10 card">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="p-4 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-semibold text-secondary">
                    Product ID: {item.product_id}
                  </p>
                  <p className="text-secondary/65 mt-0.5">
                    Qty: {item.quantity} × {formatPrice(item.unit_price)}
                  </p>
                </div>
                <span className="font-semibold text-sm text-secondary">
                  {formatPrice(item.subtotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="p-4 card">
            <h3 className="text-sm font-semibold text-secondary mb-1">
              Delivery Address
            </h3>
            <p className="text-sm text-secondary/70">{order.shipping_address}</p>
          </div>
        </div>

        {/* Invoice Summary */}
        <div>
          <div className="p-6 card space-y-3 text-sm">
            <h2 className="text-base font-semibold text-secondary mb-2">
              Payment Breakdown
            </h2>

            <div className="flex justify-between text-secondary/70">
              <span>Subtotal</span>
              <span className="font-semibold text-secondary">
                {formatPrice(order.subtotal)}
              </span>
            </div>
            <div className="flex justify-between text-secondary/70">
              <span>Tax</span>
              <span className="font-semibold text-secondary">
                {formatPrice(order.tax)}
              </span>
            </div>
            <div className="flex justify-between text-secondary/70">
              <span>Shipping</span>
              <span className="font-semibold text-success">Free</span>
            </div>

            <div className="pt-3 border-t border-secondary/10 flex justify-between items-baseline text-sm font-semibold text-secondary">
              <span>Total</span>
              <span className="text-base">
                {formatPrice(order.total_amount)}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <Link
              to="/orders"
              className="block w-full py-2.5 text-center text-sm font-semibold rounded-lg border border-secondary/20 text-secondary hover:bg-secondary hover:text-secondary-foreground transition"
            >
              ← Back to All Orders
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
