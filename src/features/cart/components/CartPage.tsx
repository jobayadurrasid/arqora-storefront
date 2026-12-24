import { Link } from 'react-router'
import { Icon } from '@/components/common/Icon'
import { ProductImage } from '@/components/common/ProductImage'
import { QuantityStepper } from '@/components/common/QuantityStepper'
import { formatPrice, toPrice } from '@/lib/format'
import { useCart, type CartItem } from '@/stores/cartContextDef'

export function CartPage() {
  const { items, updateQuantity, removeFromCart, subtotal, clearCart } =
    useCart()

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <span className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-muted text-secondary/70">
          <Icon name="bag" className="size-8" />
        </span>
        <h1 className="text-2xl font-semibold text-secondary">Your cart is empty</h1>
        <p className="mt-2 text-sm text-secondary/60">
          Looks like you haven&apos;t added anything yet.
        </p>
        <Link
          to="/"
          className="btn btn-action mt-6 px-7 py-3"
        >
          Shop all products
        </Link>
      </div>
    )
  }

  const estimatedTax = subtotal * 0.05
  const estimatedTotal = subtotal + estimatedTax

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-secondary">
          Your cart
        </h1>
        <button
          type="button"
          onClick={clearCart}
          className="cursor-pointer text-sm text-secondary/65 underline underline-offset-4 hover:text-danger"
        >
          Clear cart
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <ul className="card divide-y divide-secondary/10 lg:col-span-8">
          {items.map(({ product, quantity }: CartItem) => (
            <li key={product.id} className="flex gap-4 p-4 sm:gap-6 sm:p-5">
              <Link
                to={`/products/${product.id}`}
                tabIndex={-1}
                aria-hidden="true"
                className="size-24 shrink-0 overflow-hidden rounded-xl border border-secondary/10 sm:size-28"
              >
                <ProductImage
                  product={product}
                  className="p-2"
                  fallbackClassName="text-xl"
                />
              </Link>

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/products/${product.id}`}
                      className="font-semibold text-secondary hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 text-sm tabular-nums text-secondary/65">
                      {formatPrice(product.price)} each
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(product.id)}
                    aria-label={`Remove ${product.name}`}
                    className="-mt-1 -mr-1 cursor-pointer rounded-lg p-2 text-secondary/65 transition-colors hover:bg-danger/10 hover:text-danger"
                  >
                    <Icon name="close" className="size-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <QuantityStepper
                    label={`Quantity of ${product.name}`}
                    value={quantity}
                    onChange={(next) => updateQuantity(product.id, next)}
                  />
                  <span className="text-lg font-semibold tabular-nums text-secondary">
                    {formatPrice(toPrice(product.price) * quantity)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="card p-6 lg:sticky lg:top-24 lg:col-span-4">
          <h2 className="mb-5 text-lg font-semibold text-secondary">
            Order summary
          </h2>

          <dl className="space-y-3 border-b border-secondary/10 pb-5 text-sm text-secondary/75">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="tabular-nums text-secondary">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Estimated tax (5%)</dt>
              <dd className="tabular-nums text-secondary">{formatPrice(estimatedTax)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd className="font-semibold text-success">Free</dd>
            </div>
          </dl>

          <div className="flex items-baseline justify-between py-5 font-semibold text-secondary">
            <span>Total</span>
            <span className="text-2xl tabular-nums">{formatPrice(estimatedTotal)}</span>
          </div>

          <Link to="/checkout" className="btn btn-action w-full py-3.5 text-base">
            Proceed to checkout
          </Link>
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-secondary/65">
            <Icon name="lock" className="size-4 text-success" />
            Secure payment with Stripe or bKash
          </p>
        </div>
      </div>
    </div>
  )
}
