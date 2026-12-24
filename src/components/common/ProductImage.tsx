import { useState } from 'react'
import type { ProductResponse } from '@/types/api'

interface ProductImageProps {
  product: Pick<ProductResponse, 'name' | 'images'>
  className?: string
  fallbackClassName?: string
}

/** First product image, or a quiet monogram when it is missing or fails to load. */
export function ProductImage({
  product,
  className = '',
  fallbackClassName = 'text-3xl',
}: ProductImageProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const url = product.images?.[0]

  if (!url || url === failedUrl) {
    return (
      <span
        aria-hidden="true"
        className={`flex h-full w-full items-center justify-center bg-muted font-semibold uppercase text-secondary/25 ${fallbackClassName}`}
      >
        {product.name.slice(0, 2)}
      </span>
    )
  }

  return (
    <img
      src={url}
      alt={product.name}
      loading="lazy"
      onError={() => setFailedUrl(url)}
      className={`h-full w-full bg-white object-contain ${className}`}
    />
  )
}
