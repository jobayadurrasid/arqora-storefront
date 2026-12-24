import { useState, useEffect, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { isAxiosError, isCancel } from 'axios'
import { Icon } from '@/components/common/Icon'
import { productsApi } from '@/features/products/api/products.api'
import { categoriesApi } from '@/features/categories/api/categories.api'
import { CatalogHero } from './CatalogHero'
import { ProductCard } from './ProductCard'
import { useShowcase } from '../hooks/useShowcase'
import { useCart } from '@/stores/cartContextDef'
import type { CategoryResponse, ProductResponse } from '@/types/api'

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState<CategoryResponse[] | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  const selectedCategory = searchParams.get('category') || ''
  const searchQuery = searchParams.get('q') || ''
  const rawPage = parseInt(searchParams.get('page') || '1', 10)
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1

  const queryKey = `${selectedCategory}|${searchQuery}|${page}|${reloadTick}`

  const [fetchState, setFetchState] = useState<{
    key: string
    products: ProductResponse[]
    totalPages: number
    error: string | null
  }>({
    key: '',
    products: [],
    totalPages: 1,
    error: null,
  })

  const isLoading = fetchState.key !== queryKey
  const products = fetchState.key === queryKey ? fetchState.products : []
  const totalPages = fetchState.totalPages
  const error = fetchState.key === queryKey ? fetchState.error : null

  const { addToCart } = useCart()
  const [addedId, setAddedId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    const fetchCategories = async () => {
      try {
        const data = await categoriesApi.getCategories(controller.signal)
        if (!controller.signal.aborted && Array.isArray(data)) {
          setCategories(data)
        }
      } catch (err) {
        if (!controller.signal.aborted && !isCancel(err)) {
          console.error('Failed to load categories', err)
          setCategories([])
        }
      }
    }

    fetchCategories()
    return () => {
      controller.abort()
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    const fetchProducts = async () => {
      try {
        const data = await productsApi.getProducts(
          {
            category_id: selectedCategory || undefined,
            search: searchQuery || undefined,
            page,
            page_size: 12,
            is_active: true,
          },
          controller.signal
        )
        if (!controller.signal.aborted) {
          setFetchState({
            key: queryKey,
            products: data.items || [],
            totalPages: data.total_pages || 1,
            error: null,
          })
        }
      } catch (err) {
        if (!controller.signal.aborted && !isCancel(err)) {
          let message =
            'Unable to load products from server. Please try again later.'
          if (isAxiosError(err)) {
            const detail = err.response?.data?.detail || err.response?.data?.message
            if (typeof detail === 'string' && detail.trim()) {
              message = detail
            }
          }
          setFetchState({
            key: queryKey,
            products: [],
            totalPages: 1,
            error: message,
          })
          console.error(err)
        }
      }
    }

    fetchProducts()

    return () => {
      controller.abort()
    }
  }, [selectedCategory, searchQuery, page, reloadTick, queryKey])

  const handleCategoryClick = (categoryId: string) => {
    if (categoryId === selectedCategory && page === 1) {
      setReloadTick((t) => t + 1)
      return
    }
    const params = new URLSearchParams(searchParams)
    if (categoryId) {
      params.set('category', categoryId)
    } else {
      params.delete('category')
    }
    params.set('page', '1')
    setSearchParams(params)
  }

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const input = form.elements.namedItem('search') as HTMLInputElement
    const nextQuery = input.value.trim()

    if (nextQuery === searchQuery && page === 1) {
      setReloadTick((t) => t + 1)
      return
    }

    const params = new URLSearchParams(searchParams)
    if (nextQuery) {
      params.set('q', nextQuery)
    } else {
      params.delete('q')
    }
    params.set('page', '1')
    setSearchParams(params)
  }

  const handleAddToCart = (product: ProductResponse) => {
    addToCart(product, 1)
    setAddedId(product.id)
    setTimeout(() => setAddedId(null), 1500)
  }

  const goToPage = (nextPage: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
    window.scrollTo({ top: 0 })
  }

  const isLanding = !selectedCategory && !searchQuery && page === 1
  const showcase = useShowcase(isLanding ? categories : null)
  const activeCategory = categories?.find((c) => c.id === selectedCategory)
  const heading = searchQuery
    ? `Results for “${searchQuery}”`
    : activeCategory?.name || 'All products'

  const pillClass = (isActive: boolean) =>
    `shrink-0 cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'border-secondary bg-secondary text-secondary-foreground'
        : 'border-secondary/15 bg-surface text-secondary hover:border-secondary/60'
    }`

  return (
    <>
      {isLanding && <CatalogHero tiles={showcase ? showcase.tiles : null} />}

      {isLanding && showcase && showcase.picks.length >= 4 && (
        <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8">
          <h2 className="mb-8 text-3xl font-semibold tracking-[-0.03em] text-secondary sm:text-4xl">
            From every department
          </h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
            {showcase.picks.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={handleAddToCart}
                justAdded={addedId === product.id}
              />
            ))}
          </div>
        </section>
      )}

      <div
        id="products"
        className="mx-auto max-w-7xl scroll-mt-28 px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          {isLanding ? (
            <h2 className="text-3xl font-semibold tracking-[-0.03em] text-secondary sm:text-4xl">
              {heading}
            </h2>
          ) : (
            <h1 className="text-3xl font-semibold tracking-[-0.03em] text-secondary sm:text-4xl">
              {heading}
            </h1>
          )}

          <form
            onSubmit={handleSearchSubmit}
            role="search"
            className="relative w-full md:w-96"
          >
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-secondary/65"
            />
            <input
              key={searchQuery}
              name="search"
              type="search"
              aria-label="Search products"
              defaultValue={searchQuery}
              placeholder="Search products"
              className="field py-3 pr-24 pl-11"
            />
            <button
              type="submit"
              className="btn btn-solid absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md px-3.5 py-1.5"
            >
              Search
            </button>
          </form>
        </div>

        <div
          role="group"
          aria-label="Filter by category"
          className="scrollbar-none -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-6 sm:mx-0 sm:px-0"
        >
          <button
            type="button"
            aria-pressed={!selectedCategory}
            onClick={() => handleCategoryClick('')}
            className={pillClass(!selectedCategory)}
          >
            All items
          </button>
          {categories?.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={selectedCategory === cat.id}
              onClick={() => handleCategoryClick(cat.id)}
              className={pillClass(selectedCategory === cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div role="status">
            <span className="sr-only">Loading catalog...</span>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-square rounded-2xl bg-secondary/10" />
                  <div className="mt-4 h-4 w-3/4 rounded bg-secondary/10" />
                  <div className="mt-2 h-4 w-1/3 rounded bg-secondary/10" />
                </div>
              ))}
            </div>
          </div>
        ) : error ? (
          <div role="alert" className="card mx-auto max-w-lg px-6 py-14 text-center">
            <Icon name="alert" className="mx-auto size-8 text-danger" />
            <p className="mt-3 text-sm font-medium text-secondary">{error}</p>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="btn btn-solid mt-5"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="card px-6 py-20 text-center">
            <p className="text-lg font-semibold text-secondary">
              No products found
            </p>
            <p className="mt-1 text-sm text-secondary/65">
              Try a different search or category.
            </p>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="btn btn-outline mt-5"
            >
              Show all products
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={handleAddToCart}
                  justAdded={addedId === product.id}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-12 flex items-center justify-center gap-4"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => goToPage(page - 1)}
                  className="btn btn-outline"
                >
                  Previous
                </button>
                <span className="text-sm tabular-nums text-secondary/70">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => goToPage(page + 1)}
                  className="btn btn-outline"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </>
  )
}
