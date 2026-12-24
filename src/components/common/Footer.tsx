import { Link } from 'react-router'
import config from '@/config/config'

export function Footer() {
  return (
    <footer className="mt-auto w-full bg-hero text-hero-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-lg font-semibold">{config.app.name}</p>
          <p className="mt-2 max-w-xs text-sm text-hero-foreground/75">
            Tech, fashion, home and more, with free worldwide delivery.
          </p>
        </div>
        <div className="flex flex-col gap-4 text-sm sm:items-end">
          <nav aria-label="Footer" className="flex gap-6 font-medium">
            <Link to="/" className="hover:text-hero-accent">
              Shop
            </Link>
            <Link to="/orders" className="hover:text-hero-accent">
              My orders
            </Link>
            <Link to="/cart" className="hover:text-hero-accent">
              Cart
            </Link>
          </nav>
          <p className="text-hero-foreground/75">
            © {new Date().getFullYear()} {config.app.name}. All rights reserved.
            {' '}
            <a href="/image-credits.txt" className="underline underline-offset-4 hover:text-hero-accent">
              Image credits
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
