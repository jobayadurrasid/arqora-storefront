import { Link } from 'react-router'
import type { HeroTile } from '../hooks/useShowcase'

/** Layout for 1, 2 or 3 photo tiles beside the headline (which takes the left half). */
const TILE_LAYOUTS: Record<number, string[]> = {
  1: ['col-span-2 lg:row-span-2'],
  2: ['lg:row-span-2', 'lg:row-span-2'],
  3: ['row-span-2', '', ''],
}

interface CatalogHeroProps {
  /** null while loading */
  tiles: HeroTile[] | null
}

export function CatalogHero({ tiles }: CatalogHeroProps) {
  const count = tiles ? tiles.length : 3
  const layout = TILE_LAYOUTS[count] ?? []

  return (
    <section className="mx-auto grid max-w-[1440px] auto-rows-[10.5rem] grid-cols-2 gap-2 p-2 sm:auto-rows-[15rem] sm:gap-3 sm:p-3 lg:auto-rows-[18.5rem] lg:grid-cols-4">
      <div
        className={`col-span-2 row-span-2 flex flex-col justify-between rounded-2xl bg-hero p-6 text-hero-foreground sm:p-10 lg:p-12 ${
          count === 0 ? 'lg:col-span-4' : ''
        }`}
      >
        <h1 className="text-5xl leading-[0.95] font-semibold tracking-[-0.04em] text-balance sm:text-7xl lg:text-[5.25rem]">
          Better things for every day
        </h1>
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
          <a href="#products" className="btn btn-action shrink-0 rounded-full px-8 py-4 text-base">
            Shop now
          </a>
          <p className="max-w-60 text-base leading-snug text-hero-foreground/75">
            Tech, fashion, home and more, all with free shipping.
          </p>
        </div>
      </div>

      {tiles
        ? tiles.map(({ category, image }, i) => (
            <Link
              key={category.id}
              to={`/?category=${category.id}`}
              className={`group relative isolate product-tile overflow-hidden rounded-2xl ${layout[i] ?? ''}`}
            >
              <img
                src={image}
                alt=""
                className="h-full w-full object-contain p-6 pb-16 transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <span className="absolute bottom-3 left-3 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-secondary transition-colors group-hover:bg-secondary group-hover:text-secondary-foreground sm:bottom-4 sm:left-4">
                {category.name}
              </span>
            </Link>
          ))
        : layout.map((className, i) => (
            <div
              key={i}
              aria-hidden="true"
              className={`animate-pulse rounded-2xl bg-secondary/10 ${className}`}
            />
          ))}
    </section>
  )
}
