import { Link } from 'react-router'
import { Icon } from '@/components/common/Icon'
import { ProductImage } from '@/components/common/ProductImage'
import { formatPrice } from '@/lib/format'
import type { ProductResponse } from '@/types/api'

interface ProductCardProps {
  product: ProductResponse
  /** Omit to render a browse-only card without the cart button. */
  onAdd?: (product: ProductResponse) => void
  justAdded?: boolean
}

export function ProductCard({ product, onAdd, justAdded }: ProductCardProps) {
  const soldOut = product.stock === 0
  const lowStock = product.stock > 0 && product.stock <= 5

  return (
    <article className="group relative">
      <div className="relative aspect-square isolate product-tile overflow-hidden rounded-2xl">
        <div
          className={`h-full w-full transition-transform duration-700 ease-out group-hover:scale-105 ${
            soldOut ? 'opacity-50' : ''
          }`}
        >
          <ProductImage product={product} className="p-5 sm:p-7" />
        </div>
        {(lowStock || soldOut) && (
          <span
            className={`absolute top-3 left-3 rounded-full bg-surface px-3 py-1 text-xs font-semibold ${
              soldOut ? 'text-secondary/70' : 'text-warning'
            }`}
          >
            {soldOut ? 'Sold out' : `Only ${product.stock} left`}
          </span>
        )}
      </div>

      <div className="flex items-start justify-between gap-3 pt-3.5">
        <div className="min-w-0">
          <h3 className="text-[15px] leading-snug font-medium text-secondary">
            {/* The stretched link makes the whole card clickable */}
            <Link
              to={`/products/${product.id}`}
              className="line-clamp-2 after:absolute after:inset-0 after:rounded-2xl"
            >
              {product.name}
            </Link>
          </h3>
          <p className="mt-1 text-base font-semibold tabular-nums text-secondary">
            {formatPrice(product.price)}
          </p>
        </div>

        {onAdd && !soldOut && (
          <button
            type="button"
            onClick={() => onAdd(product)}
            aria-label={
              justAdded
                ? `${product.name} added to cart`
                : `Add ${product.name} to cart`
            }
            title="Add to cart"
            className={`relative z-10 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${
              justAdded
                ? 'bg-success text-primary'
                : 'bg-action text-action-foreground hover:bg-action-hover'
            }`}
          >
            <Icon name={justAdded ? 'check' : 'bagPlus'} className="size-5" />
          </button>
        )}
      </div>
    </article>
  )
}
