
import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router'
import { Icon } from '@/components/common/Icon'
import { QuantityStepper } from '@/components/common/QuantityStepper'
import { formatPrice } from '@/lib/format'
import { productsApi } from '../api/products.api'
import { ProductCard } from './ProductCard'
import { useCart } from '@/stores/cartContextDef'
import type { ProductResponse } from '../../../types/api'

export function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>()

  const [product, setProduct] = useState<ProductResponse | null>(null)
  const [recommendations, setRecommendations] = useState<ProductResponse[]>([])
  const [quantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState(0)
  const [brokenImages, setBrokenImages] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState(false)

  const { addToCart } = useCart()

  useEffect(() => {
    if (!productId) return

    let cancelled = false

    const fetchProduct = async () => {
      setIsLoading(true)
      setError(null)
      setProduct(null)
      setRecommendations([])
      setSelectedImage(0)
      setBrokenImages([])
      setQuantity(1)

      try {
        const data = await productsApi.getProduct(productId)

        if (cancelled) return

        setProduct(data)

        if (data.category_id) {
          const recs = await productsApi.getCategoryRecommendations(
            data.category_id,
            4
          )

          if (!cancelled) {
            setRecommendations(
              recs.filter((p) => p.id !== data.id).slice(0, 3)
            )
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError('Failed to load product details.')
          console.error(err)
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    fetchProduct()

    return () => {
      cancelled = true
    }
  }, [productId])

  const handleAdd = () => {
    if (!product || product.stock === 0) return

    addToCart(product, quantity)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  const handleImageError = (image: string) => {
    setBrokenImages((current) =>
      current.includes(image) ? current : [...current, image]
    )
  }

  const validImages = (product?.images ?? []).filter(
    (image) => image && !brokenImages.includes(image)
  )

  const selectedImageUrl = validImages[selectedImage]

  const stockClass = !product || product.stock === 0
    ? 'text-secondary/65'
    : product.stock <= 5
      ? 'text-warning'
      : 'text-success'

  if (isLoading) {
    return (
      <div className="py-24 text-center">
        <div className="inline-block w-8 h-8 border-2 border-action border-t-transparent rounded-full animate-spin" />
        <p className="mt-3 text-xs text-secondary/65">
          Loading product details...
        </p>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center">
        <h2 className="text-xl font-semibold text-secondary">
          Product Not Found
        </h2>

        <p className="mt-2 text-sm text-secondary/65">
          {error || 'The requested product could not be located.'}
        </p>

        <Link
          to="/"
          className="mt-6 inline-block px-5 py-2.5 rounded-lg bg-secondary text-secondary-foreground text-xs font-semibold"
        >
          Return to Catalog
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Breadcrumb */}
      <nav className="text-sm text-secondary/65 mb-8 flex items-center space-x-2">
        <Link to="/" className="hover:text-secondary">
          Catalog
        </Link>

        <span>/</span>

        <span className="text-secondary font-medium">
          {product.name}
        </span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">

        {/* Product Image Gallery */}
        <div className="space-y-4">

          {/* Main Image */}
          <div className="aspect-square w-full rounded-2xl border border-secondary/10 bg-white overflow-hidden flex items-center justify-center">

            {selectedImageUrl ? (
              <img
                key={selectedImageUrl}
                src={selectedImageUrl}
                alt={product.name}
                onError={() => handleImageError(selectedImageUrl)}
                className="w-full h-full object-contain p-6 transition-opacity duration-300"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-muted">
                <span className="text-7xl font-semibold text-secondary/25 uppercase">
                  {product.name.slice(0, 3)}
                </span>

              </div>
            )}

          </div>

          {/* Thumbnail Gallery */}
          {validImages.length > 1 && (
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-3">
              {validImages.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setSelectedImage(index)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={selectedImage === index}
                  className={`aspect-square rounded-lg border overflow-hidden bg-white transition cursor-pointer ${
                    selectedImage === index
                      ? 'border-secondary ring-1 ring-secondary'
                      : 'border-secondary/15 hover:border-secondary/50'
                  }`}
                >
                  <img
                    src={image}
                    alt={`${product.name} thumbnail ${index + 1}`}
                    loading="lazy"
                    onError={() => handleImageError(image)}
                    className="w-full h-full object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="flex flex-col md:py-4">
          <h1 className="text-3xl font-semibold tracking-tight text-secondary sm:text-4xl">
            {product.name}
          </h1>

          <p className="mt-4 text-2xl font-semibold tabular-nums text-secondary">
            {formatPrice(product.price)}
          </p>

          <p className={`mt-4 flex items-center gap-2 text-sm font-semibold ${stockClass}`}>
            <span className="size-2 rounded-full bg-current" aria-hidden="true" />
            {product.stock === 0
              ? 'Out of stock'
              : product.stock <= 5
                ? `Only ${product.stock} left in stock`
                : `In stock, ${product.stock} available`}
          </p>

          <p className="mt-6 max-w-prose text-base leading-relaxed text-secondary/75">
            {product.description ||
              'A core staple crafted with precise tailoring and premium materials for daily aesthetic versatility.'}
          </p>

          <div className="mt-8 flex items-stretch gap-3">
            <QuantityStepper
              label="Quantity"
              value={quantity}
              min={1}
              max={Math.max(1, product.stock)}
              onChange={setQuantity}
            />
            <button
              type="button"
              onClick={handleAdd}
              disabled={product.stock === 0}
              className={`btn flex-1 py-3.5 text-base ${
                added
                  ? 'bg-success/10 text-success'
                  : product.stock === 0
                    ? 'bg-muted text-secondary'
                    : 'btn-action'
              }`}
            >
              {added
                ? '✓ Added to cart'
                : product.stock === 0
                  ? 'Out of stock'
                  : 'Add to cart'}
            </button>
          </div>

          <ul className="mt-8 space-y-3 border-t border-secondary/10 pt-6 text-sm text-secondary/75">
            <li className="flex items-center gap-3">
              <Icon name="truck" className="size-5 text-success" />
              Free shipping on this order
            </li>
            <li className="flex items-center gap-3">
              <Icon name="lock" className="size-5 text-success" />
              Secure payment with Stripe or bKash
            </li>
          </ul>

          <p className="mt-6 text-sm text-secondary/65">SKU: {product.sku}</p>
        </div>
      </div>

      {/* Category Recommendations */}
      {recommendations.length > 0 && (
        <section className="mt-20 pt-10 border-t border-secondary/10">

          <h2 className="text-2xl font-semibold tracking-tight text-secondary mb-6">
            You might also like
          </h2>

          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
            {recommendations.map((rec) => (
              <ProductCard key={rec.id} product={rec} />
            ))}
          </div>
        </section>
      )}

    </div>
  )
}
