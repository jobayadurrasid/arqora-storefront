import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '@/stores/authContextDef'
import { useCart } from '@/stores/cartContextDef'
import { ThemeSwitcher } from './ThemeSwitcher'
import { BrandLogo } from './BrandLogo'
import { Icon } from './Icon'

const NAV_ITEMS = [
  { to: '/', label: 'Shop' },
  { to: '/orders', label: 'My orders' },
]

function NavItems() {
  return NAV_ITEMS.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        `border-b-2 py-2 transition-colors ${
          isActive
            ? 'border-secondary text-secondary'
            : 'border-transparent text-secondary/65 hover:text-secondary'
        }`
      }
    >
      {item.label}
    </NavLink>
  ))
}

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const { totalCount } = useCart()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <>
      <p className="bg-hero px-4 py-2 text-center text-xs font-medium text-hero-foreground">
        Free shipping on every order
        <span className="hidden sm:inline">
          {' '}
          · Pay securely with Stripe or bKash
        </span>
      </p>

      <header className="sticky top-0 z-40 w-full border-b border-secondary/10 bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-10">
            <Link to="/" className="flex items-center" aria-label="Home">
              <BrandLogo size="md" />
            </Link>
            <nav
              aria-label="Main"
              className="hidden items-center gap-7 text-sm font-medium md:flex"
            >
              <NavItems />
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-sm sm:gap-3">
            <ThemeSwitcher />

            {isAuthenticated ? (
              <>
                <span className="hidden max-w-40 truncate text-sm text-secondary/70 lg:inline">
                  Hi, {user?.first_name || user?.email}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="cursor-pointer px-2 py-2 text-sm font-medium whitespace-nowrap text-secondary/70 transition-colors hover:text-secondary"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-2 py-2 font-medium whitespace-nowrap text-secondary/70 transition-colors hover:text-secondary"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="btn btn-outline hidden px-4 py-2 whitespace-nowrap sm:inline-flex"
                >
                  Create account
                </Link>
              </>
            )}

            <Link
              to="/cart"
              aria-label={`Cart, ${totalCount} ${totalCount === 1 ? 'item' : 'items'}`}
              className="relative flex size-10 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-muted"
            >
              <Icon name="bag" className="size-6" />
              {totalCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-action px-1 text-xs font-semibold tabular-nums text-action-foreground">
                  {totalCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        <nav
          aria-label="Main"
          className="flex items-center gap-7 border-t border-secondary/10 px-4 text-sm font-medium sm:px-6 md:hidden"
        >
          <NavItems />
        </nav>
      </header>
    </>
  )
}
