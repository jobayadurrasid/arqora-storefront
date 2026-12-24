import config from '@/config/config'

const formatters = new Map<string, Intl.NumberFormat>()

/** Accepts an ISO 4217 code, e.g. USD → $, BDT → ৳, EUR → €, CNY → ¥. */
function getFormatter(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency)
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: /^[a-z]{3}$/i.test(currency.trim()) ? currency.trim() : 'XXX',
      // 'symbol' would print BDT as a code and CNY as "CN¥"
      currencyDisplay: 'narrowSymbol',
    })
    formatters.set(currency, formatter)
  }
  return formatter
}

export function toPrice(value: string | number): number {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

/** Not a valid code: Intl prints the generic ¤, so show the configured text instead. */
function withConfiguredText(text: string, currency: string): string {
  return text.replace('¤', () => `${currency} `)
}

export function formatMoney(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return withConfiguredText(getFormatter(currency).format(safe), currency)
}

export function formatPrice(value: string | number): string {
  return formatMoney(toPrice(value), config.app.currency)
}

export function currencySymbol(currency: string): string {
  const symbol = getFormatter(currency)
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value
  return withConfiguredText(symbol ?? currency, currency).trim()
}
