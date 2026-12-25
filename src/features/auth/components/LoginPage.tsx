import { useState, type FormEvent, type ChangeEvent } from 'react'
import { isAxiosError } from 'axios'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '@/stores/authContextDef'
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher'
import { BrandLogo } from '@/components/common/BrandLogo'
import type { LoginRequest } from '../../../types/api'

export function LoginPage() {
  const [credentials, setCredentials] = useState<LoginRequest>({
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({})
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect') || '/'

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setCredentials((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined, general: undefined }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const nextErrors: { email?: string; password?: string } = {}

    if (!credentials.email.trim()) {
      nextErrors.email = 'Email is required'
    }
    if (!credentials.password) {
      nextErrors.password = 'Password is required'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setIsSubmitting(true)
    try {
      await login(credentials)
      const storedUser = localStorage.getItem('auth_user')
      const parsedUser = storedUser ? JSON.parse(storedUser) : null
      if (parsedUser?.role === 'admin') {
        navigate('/admin', { replace: true })
      } else {
        navigate(redirect, { replace: true })
      }
    } catch (err: unknown) {
      if (isAxiosError(err)) {
        const msg =
          err.response?.data?.detail ||
          err.response?.data?.message ||
          'Invalid credentials. Please verify your email and password.'
        setErrors({ general: typeof msg === 'string' ? msg : 'Login failed.' })
      } else {
        setErrors({ general: 'Failed to sign in. Please try again.' })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-svh w-full bg-primary text-secondary flex flex-col">
      {/* Top Brand Link & Theme Switcher */}
      <header className="w-full px-4 pt-5 pb-2 sm:px-8 sm:pt-7 md:px-12 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center">
          <BrandLogo size="lg" />
        </Link>
        <ThemeSwitcher />
      </header>

      {/* Centered Sign-in card */}
      <div className="flex-1 w-full flex items-center justify-center px-4 py-8 sm:px-6">
        <main className="w-full max-w-md card p-6 sm:p-9">
          <header className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-secondary">
              Sign In
            </h1>
            <p className="mt-1 text-sm text-secondary/65">
              Welcome back to Arqora Store.
            </p>
          </header>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {errors.general && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-sm font-medium text-danger"
              >
                ⚠ {errors.general}
              </div>
            )}

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-secondary mb-1.5"
              >
                Email Address <span className="text-danger">*</span>
              </label>
              <input
                id="email"
                name="email"
                  aria-invalid={Boolean(errors.email)}
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={credentials.email}
                onChange={handleChange}
                required
                className="field"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-danger">{errors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-secondary mb-1.5"
              >
                Password <span className="text-danger">*</span>
              </label>
              <div className="relative flex items-center">
                <input
                  id="password"
                  name="password"
                  aria-invalid={Boolean(errors.password)}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={credentials.password}
                  onChange={handleChange}
                  required
                  className="field pr-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 text-sm text-secondary/65 hover:text-secondary cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-danger">{errors.password}</p>
              )}
            </div>

            {/* Action button in Theme Action Color */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-2.5 px-4 rounded-lg bg-action text-action-foreground text-sm font-medium hover:bg-action-hover disabled:opacity-50 transition cursor-pointer"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>

            <p className="text-center text-sm text-secondary/65 pt-2">
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="text-secondary font-semibold underline underline-offset-4 hover:no-underline"
              >
                Create account
              </Link>
            </p>
          </form>
        </main>
      </div>
    </div>
  )
}
