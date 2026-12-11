import {
  useMemo,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { isAxiosError } from 'axios'
import { productsApi } from '@/features/products/api/products.api'
import { formatMoney, toAmount } from '../utils/adminAnalytics'
import type {
  CategoryResponse,
  ProductCreate,
  ProductResponse,
  ProductUpdate,
} from '@/types/api'

interface ProductsManagementPanelProps {
  products: ProductResponse[]
  categories: CategoryResponse[]
  categoriesById: Record<string, CategoryResponse>
  currency: string
  isLoading: boolean
  onRefreshData: () => Promise<void>
  onActionMessage: (msg: { type: 'success' | 'error'; text: string } | null) => void
}

interface ProductFormState {
  name: string
  slug: string
  sku: string
  description: string
  price: string
  stock: number
  category_id: string
  images: string[]
  is_active: boolean
}

const INITIAL_FORM: ProductFormState = {
  name: '',
  slug: '',
  sku: '',
  description: '',
  price: '',
  stock: 0,
  category_id: '',
  images: [],
  is_active: true,
}

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function extractApiError(err: unknown, fallback: string): string {
  if (!isAxiosError(err)) return fallback
  const msg = err.response?.data?.detail || err.response?.data?.message
  if (!msg) return fallback
  return typeof msg === 'string' ? msg : JSON.stringify(msg)
}

export function ProductsManagementPanel({
  products,
  categories,
  categoriesById,
  currency,
  isLoading,
  onRefreshData,
  onActionMessage,
}: ProductsManagementPanelProps) {
  const [productSearch, setProductSearch] = useState('')
  const [editingProductId, setEditingProductId] = useState<string | null>(null)
  const [form, setForm] = useState<ProductFormState>(INITIAL_FORM)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isEditing = editingProductId !== null

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (categoriesById[p.category_id]?.name || '').toLowerCase().includes(q)
    )
  }, [products, productSearch, categoriesById])

  const resetForm = () => {
    setEditingProductId(null)
    setForm(INITIAL_FORM)
    setImageUrlInput('')
    setBrokenImages({})
  }

  const handleStartEdit = (product: ProductResponse) => {
    onActionMessage(null)
    setEditingProductId(product.id)
    setForm({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      description: product.description ?? '',
      price: String(product.price),
      stock: product.stock,
      category_id: product.category_id,
      images: Array.isArray(product.images) ? [...product.images] : [],
      is_active: product.is_active,
    })
    setImageUrlInput('')
    setBrokenImages({})
  }

  const addImageUrl = () => {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    setForm((prev) => ({
      ...prev,
      images: prev.images.includes(trimmed)
        ? prev.images
        : [...prev.images, trimmed],
    }))
    setImageUrlInput('')
  }

  const handleImageKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addImageUrl()
    }
  }

  const removeImageAt = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }))
  }

  const moveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= form.images.length) return
    setForm((prev) => {
      const next = [...prev.images]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, moved)
      return { ...prev, images: next }
    })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    onActionMessage(null)

    const pendingImage = imageUrlInput.trim()
    const finalImages =
      pendingImage && !form.images.includes(pendingImage)
        ? [...form.images, pendingImage]
        : form.images

    const trimmedName = form.name.trim()
    const normalizedSlug = form.slug.trim() || generateSlug(trimmedName)
    const normalizedSku = form.sku.trim().toUpperCase()

    try {
      if (editingProductId) {
        const updatePayload: ProductUpdate = {
          name: trimmedName,
          slug: normalizedSlug,
          sku: normalizedSku,
          description: form.description.trim() || null,
          price: Number(form.price),
          stock: Number(form.stock),
          category_id: form.category_id,
          images: finalImages,
          is_active: form.is_active,
        }
        await productsApi.updateProduct(editingProductId, updatePayload)
        onActionMessage({
          type: 'success',
          text: `Product "${trimmedName}" updated successfully!`,
        })
      } else {
        const createPayload: ProductCreate = {
          name: trimmedName,
          slug: normalizedSlug,
          sku: normalizedSku,
          description: form.description.trim() || null,
          price: Number(form.price),
          stock: Number(form.stock),
          category_id: form.category_id,
          images: finalImages,
          is_active: form.is_active,
        }
        await productsApi.createProduct(createPayload)
        onActionMessage({
          type: 'success',
          text: `Product "${trimmedName}" created successfully!`,
        })
      }

      resetForm()
      await onRefreshData()
    } catch (err: unknown) {
      onActionMessage({
        type: 'error',
        text: extractApiError(
          err,
          editingProductId
            ? 'Failed to update product'
            : 'Failed to create product'
        ),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return
    try {
      await productsApi.deleteProduct(id)
      if (editingProductId === id) {
        resetForm()
      }
      onActionMessage({ type: 'success', text: `Product "${name}" deleted.` })
      await onRefreshData()
    } catch (err: unknown) {
      onActionMessage({
        type: 'error',
        text: extractApiError(err, 'Delete failed'),
      })
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* Create / Edit Product Form */}
      <div className="lg:col-span-5">
        <div className="p-6 border border-secondary/15 rounded-xl bg-surface sticky top-24">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-secondary">
              {isEditing ? 'Edit Product' : 'Add New Product'}
            </h2>
            {isEditing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-secondary/70 hover:text-secondary underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-secondary mb-1">
                Product Name <span className="text-action">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Minimalist Wool Trench"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value
                  setForm((prev) => ({
                    ...prev,
                    name,
                    slug:
                      !isEditing &&
                      (prev.slug === '' ||
                        prev.slug === generateSlug(prev.name))
                        ? generateSlug(name)
                        : prev.slug,
                  }))
                }}
                className="w-full px-3 py-2 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Slug <span className="text-action">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="minimalist-wool-trench"
                  value={form.slug}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, slug: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  SKU <span className="text-action">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="ARQ-TR-01"
                  value={form.sku}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, sku: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Price ({currency}) <span className="text-action">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="145.00"
                  value={form.price}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-secondary mb-1">
                  Stock Units <span className="text-action">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  placeholder="50"
                  value={form.stock}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      stock: parseInt(e.target.value, 10) || 0,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-secondary mb-1">
                Category <span className="text-action">*</span>
              </label>
              <select
                required
                value={form.category_id}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category_id: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs bg-surface text-secondary border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
              >
                <option value="">Select a Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Product Images Section */}
            <div className="pt-2 border-t border-secondary/10">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-secondary">
                  Product Images ({form.images.length})
                </label>
                <span className="text-[10px] text-secondary/50">
                  First image is primary
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://example.com/product.jpg"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  onKeyDown={handleImageKeyDown}
                  className="flex-1 min-w-0 px-3 py-2 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
                />
                <button
                  type="button"
                  onClick={addImageUrl}
                  disabled={!imageUrlInput.trim()}
                  className="px-3 py-2 rounded-md border border-secondary/20 bg-muted text-secondary text-xs font-semibold hover:border-secondary disabled:opacity-40 transition cursor-pointer shrink-0"
                >
                  + Add
                </button>
              </div>

              {form.images.length > 0 && (
                <div className="mt-3 space-y-2 max-h-52 overflow-y-auto pr-1">
                  {form.images.map((url, index) => (
                    <div
                      key={`${url}-${index}`}
                      className="flex items-center gap-2.5 p-2 rounded-lg border border-secondary/15 bg-muted/40"
                    >
                      <div className="w-10 h-10 rounded bg-muted border border-secondary/10 overflow-hidden shrink-0 flex items-center justify-center">
                        {brokenImages[url] ? (
                          <span className="text-[9px] text-danger font-semibold text-center leading-tight px-0.5">
                            Bad URL
                          </span>
                        ) : (
                          <img
                            src={url}
                            alt={`Product preview ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={() =>
                              setBrokenImages((prev) => ({
                                ...prev,
                                [url]: true,
                              }))
                            }
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          {index === 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-action/15 text-action text-[9px] font-bold uppercase tracking-wider shrink-0">
                              Primary
                            </span>
                          )}
                          <span className="text-[11px] text-secondary/75 truncate">
                            {url}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => moveImage(index, 0)}
                            title="Set as primary image"
                            className="px-1.5 py-1 text-[10px] font-semibold text-secondary/70 hover:text-secondary border border-secondary/15 rounded bg-surface cursor-pointer"
                          >
                            ★
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => moveImage(index, index - 1)}
                          disabled={index === 0}
                          title="Move up"
                          className="px-1.5 py-1 text-[10px] font-semibold text-secondary/70 hover:text-secondary border border-secondary/15 rounded bg-surface disabled:opacity-30 cursor-pointer"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(index, index + 1)}
                          disabled={index === form.images.length - 1}
                          title="Move down"
                          className="px-1.5 py-1 text-[10px] font-semibold text-secondary/70 hover:text-secondary border border-secondary/15 rounded bg-surface disabled:opacity-30 cursor-pointer"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImageAt(index)}
                          title="Remove image"
                          className="px-1.5 py-1 text-[10px] font-semibold text-danger hover:bg-danger hover:text-danger-foreground border border-danger/30 rounded bg-surface cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-secondary mb-1">
                Description
              </label>
              <textarea
                rows={2}
                placeholder="Short product highlights and specifications..."
                value={form.description}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, description: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary resize-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                }
                className="rounded border-secondary/30 accent-action"
              />
              <span>Active (visible in storefront)</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-md bg-action text-action-foreground font-bold text-xs uppercase tracking-wide hover:opacity-90 disabled:opacity-40 transition cursor-pointer"
            >
              {isSubmitting
                ? isEditing
                  ? 'Updating Product...'
                  : 'Saving Product...'
                : isEditing
                ? 'Save Changes'
                : '+ Create Product'}
            </button>
          </form>
        </div>
      </div>

      {/* Existing Products List */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-secondary">
            Catalog Items ({filteredProducts.length})
          </h2>
          <input
            type="search"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            placeholder="Filter by name, SKU or category..."
            className="w-full sm:w-64 px-3 py-1.5 text-xs bg-surface text-secondary placeholder:text-secondary/40 border border-secondary/20 rounded-md focus:outline-none focus:border-secondary"
          />
        </div>

        {isLoading ? (
          <div className="py-16 text-center text-xs text-secondary/60">
            Loading products...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 border border-secondary/15 rounded-xl text-center text-xs text-secondary/50 bg-muted">
            {products.length === 0
              ? 'No products in the catalog yet. Use the form on the left to add your first product.'
              : 'No products match your search filter.'}
          </div>
        ) : (
          <div className="divide-y divide-secondary/10 border border-secondary/15 rounded-xl bg-surface">
            {filteredProducts.map((p) => {
              const categoryName = categoriesById[p.category_id]?.name
              const primaryImage = p.images?.[0]
              const imageCount = p.images?.length ?? 0
              const isCurrentlyEditing = editingProductId === p.id
              const stockBadge =
                p.stock === 0
                  ? {
                      label: 'Out of Stock',
                      cls: 'bg-danger/10 text-danger border-danger/30',
                    }
                  : p.stock <= 5
                  ? {
                      label: `Low Stock (${p.stock})`,
                      cls: 'bg-action/10 text-action border-action/30',
                    }
                  : {
                      label: `In Stock (${p.stock})`,
                      cls: 'bg-success/10 text-success border-success/30',
                    }

              return (
                <div
                  key={p.id}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition ${
                    isCurrentlyEditing ? 'bg-action/5' : 'hover:bg-muted'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg border border-secondary/15 bg-muted overflow-hidden shrink-0 flex items-center justify-center">
                      {primaryImage ? (
                        <img
                          src={primaryImage}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] text-secondary/40 font-semibold">
                          No Img
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-secondary text-sm truncate">
                          {p.name}
                        </span>
                        {!p.is_active && (
                          <span className="px-2 py-0.5 rounded bg-secondary/10 text-secondary/70 text-[10px] font-semibold">
                            Inactive
                          </span>
                        )}
                        {categoryName && (
                          <span className="px-2 py-0.5 rounded bg-muted text-secondary/70 text-[10px] font-semibold">
                            {categoryName}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${stockBadge.cls}`}
                        >
                          {stockBadge.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-secondary/50 mt-1">
                        <span>SKU: {p.sku}</span>
                        <span>•</span>
                        <span className="font-semibold text-secondary">
                          {formatMoney(toAmount(p.price), currency)}
                        </span>
                        <span>•</span>
                        <span>
                          {imageCount} {imageCount === 1 ? 'image' : 'images'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(p)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-secondary border border-secondary/25 rounded hover:border-secondary hover:bg-muted transition cursor-pointer"
                    >
                      {isCurrentlyEditing ? 'Editing' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-danger border border-danger/30 rounded hover:bg-danger hover:text-danger-foreground transition cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
