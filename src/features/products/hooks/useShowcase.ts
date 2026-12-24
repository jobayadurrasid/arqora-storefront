import { useEffect, useState } from 'react'
import { productsApi } from '../api/products.api'
import type { CategoryResponse, ProductResponse } from '@/types/api'

/** Departments shown in the hero mosaic, in order. The first one gets the tall tile. */
const HERO_SLUGS = ['home-kitchen', 'clothing-fashion', 'electronics']
const MAX_CATEGORIES = 8
const IMAGE_TIMEOUT_MS = 5000

export interface HeroTile {
  category: CategoryResponse
  image: string
}

export interface Showcase {
  tiles: HeroTile[]
  picks: ProductResponse[]
}

const EMPTY: Showcase = { tiles: [], picks: [] }
let cached: Showcase | null = null

function imageLoads(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(() => resolve(false), IMAGE_TIMEOUT_MS)
    const finish = (ok: boolean) => {
      clearTimeout(timer)
      resolve(ok)
    }
    img.onload = () => finish(true)
    img.onerror = () => finish(false)
    img.src = url
  })
}

/** One product per department, skipping broken photos and photos already on the page. */
async function loadShowcase(categories: CategoryResponse[]): Promise<Showcase> {
  const rank = (c: CategoryResponse) => {
    const index = HERO_SLUGS.indexOf(c.slug)
    return index === -1 ? HERO_SLUGS.length : index
  }
  const departments = categories
    .filter((c) => c.is_active)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_CATEGORIES)

  const productLists = await Promise.all(
    departments.map((category) =>
      productsApi
        .getProducts({ category_id: category.id, page: 1, page_size: 8, is_active: true })
        .then((data) => data.items.filter((p) => p.stock > 0 && p.images?.[0]))
        .catch(() => [] as ProductResponse[])
    )
  )

  const usedImages = new Set<string>()
  const pickFrom = async (products: ProductResponse[]) => {
    for (const product of products) {
      const image = product.images[0]
      if (usedImages.has(image)) continue
      usedImages.add(image)
      if (await imageLoads(image)) return product
    }
    return undefined
  }

  const heroProducts = await Promise.all(
    productLists.slice(0, HERO_SLUGS.length).map(pickFrom)
  )
  const picks = await Promise.all(productLists.map(pickFrom))

  return {
    tiles: heroProducts.flatMap((product, i) =>
      product ? [{ category: departments[i], image: product.images[0] }] : []
    ),
    picks: picks.filter((p) => p !== undefined),
  }
}

/** Pass null until categories have settled. Returns null while loading. */
export function useShowcase(categories: CategoryResponse[] | null): Showcase | null {
  const [showcase, setShowcase] = useState<Showcase | null>(cached)

  useEffect(() => {
    if (!categories || cached) return
    let cancelled = false
    loadShowcase(categories)
      .catch(() => EMPTY)
      .then((result) => {
        if (result.tiles.length > 0) cached = result
        if (!cancelled) setShowcase(result)
      })
    return () => {
      cancelled = true
    }
  }, [categories])

  return showcase
}
