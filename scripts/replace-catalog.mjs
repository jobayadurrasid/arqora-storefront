/**
 * Replaces the store catalog with scripts/catalog/products.json.
 *
 *   node scripts/replace-catalog.mjs                preview, changes nothing
 *   node scripts/replace-catalog.mjs --apply        add new products, then hide the old ones
 *   node scripts/replace-catalog.mjs --undo         show the old products, hide the new ones
 *   node scripts/replace-catalog.mjs --delete-old   permanently delete the old products
 *
 * "Old" always means the products recorded in previous-products.json, so anything you
 * add yourself is never touched. Every mode is safe to run again if it is interrupted.
 */
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'

const CONCURRENCY = 4
const MODES = ['--apply', '--undo', '--delete-old']

const args = process.argv.slice(2)
const mode = args[0] ?? 'preview'
if (args.length > 1 || (args.length === 1 && !MODES.includes(mode))) {
  console.error(`Unknown option. Use one of: ${MODES.join(', ')}, or no option to preview.`)
  process.exit(1)
}

const readJson = (name) =>
  JSON.parse(readFileSync(new URL(`./catalog/${name}`, import.meta.url), 'utf8'))
const newProducts = readJson('products.json')
const oldProducts = readJson('previous-products.json')

function apiBase() {
  if (process.env.VITE_API_BASE_URL) return process.env.VITE_API_BASE_URL
  const env = readFileSync(new URL('../.env', import.meta.url), 'utf8')
  const value = env.match(/^VITE_API_BASE_URL\s*=\s*["']?([^"'\r\n#]+)/m)?.[1].trim()
  if (!value) throw new Error('VITE_API_BASE_URL is missing from .env')
  return value
}
const BASE = `${apiBase().replace(/\/$/, '')}/v1`

let credentials = null
let token = null
let loginInProgress = null

function login() {
  loginInProgress ??= (async () => {
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    })
    if (!res.ok) throw new Error(`Sign-in failed (${res.status}). Check the email and password.`)
    token = (await res.json()).access_token
  })().finally(() => {
    loginInProgress = null
  })
  return loginInProgress
}

async function request(method, path, body) {
  for (let attempt = 1; ; attempt++) {
    let res
    try {
      res = await fetch(BASE + path, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      })
    } catch (err) {
      // A create may have succeeded before the connection dropped, so leave it to a re-run
      if (attempt >= 4 || method === 'POST') throw err
    }
    if (res?.ok) return res.status === 204 ? null : res.json()
    if (res?.status === 401 && credentials && attempt < 3) {
      await login()
      continue
    }
    if (res && (attempt >= 4 || (res.status < 500 && res.status !== 429))) {
      const text = (await res.text()).slice(0, 200)
      throw Object.assign(new Error(`${res.status} ${text}`), { status: res.status })
    }
    await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
  }
}

async function listAll(filter = '') {
  const items = []
  for (let page = 1; ; page++) {
    const data = await request('GET', `/products/?page=${page}&page_size=100${filter}`)
    items.push(...data.items)
    if (page >= data.total_pages) return items
  }
}

/** Active and hidden products, whichever the API returns by default. */
async function loadLive() {
  const lists = [await listAll(), await listAll('&is_active=false')]
  return [...new Map(lists.flat().map((p) => [p.id, p])).values()]
}

/** Runs a task per item and returns how many failed. */
async function runAll(label, items, task) {
  const queue = [...items]
  const failures = []
  let done = 0
  const worker = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      try {
        await task(item)
      } catch (err) {
        failures.push(`${item.name}: ${err.message}`)
      }
      process.stdout.write(`\r${label}: ${++done}/${items.length}`)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  if (items.length) process.stdout.write('\n')
  failures.slice(0, 10).forEach((f) => console.error(`  failed  ${f}`))
  if (failures.length > 10) console.error(`  ...and ${failures.length - 10} more`)
  return failures.length
}

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY })
    rl.question(question, (answer) => {
      rl.close()
      if (hidden) process.stdout.write('\n')
      resolve(answer)
    })
    if (hidden) rl._writeToOutput = () => {}
  })
}

async function signInAsAdmin() {
  credentials = {
    email: (process.env.ADMIN_EMAIL ?? (await ask('Admin email: '))).trim(),
    password: process.env.ADMIN_PASSWORD ?? (await ask('Admin password (hidden): ', { hidden: true })),
  }
  await login()
  const me = await request('GET', '/auth/me')
  if (me.role !== 'admin') throw new Error('That account is not an admin.')
}

const setActive = (is_active) => (p) => request('PUT', `/products/${p.id}`, { is_active })

async function main() {
  console.log(`Store: ${BASE}`)
  if (mode !== 'preview') await signInAsAdmin()

  const categories = await request('GET', '/categories/')
  const categoryIds = new Map(categories.map((c) => [c.slug, c.id]))
  const missing = [...new Set(newProducts.map((p) => p.department))].filter((d) => !categoryIds.has(d))
  if (missing.length) throw new Error(`These categories do not exist in the store: ${missing.join(', ')}`)

  const live = await loadLive()
  const oldIds = new Set(oldProducts.map((p) => p.id))
  const newSkus = new Set(newProducts.map((p) => p.sku))
  const liveOld = live.filter((p) => oldIds.has(p.id))
  const liveNew = live.filter((p) => newSkus.has(p.sku) && !oldIds.has(p.id))
  const liveNewSkus = new Set(liveNew.map((p) => p.sku))
  const toCreate = newProducts.filter((p) => !liveNewSkus.has(p.sku))

  console.log(`New products to add: ${toCreate.length} (${liveNew.length} already added)`)
  console.log(`Old products in the store: ${liveOld.length} (${liveOld.filter((p) => p.is_active).length} visible)`)
  console.log(`Other products, left alone: ${live.length - liveOld.length - liveNew.length}`)

  if (mode === 'preview') {
    console.log('\nPreview only, nothing was changed. Run with --apply to make the change.')
    return 0
  }

  if (mode === '--apply') {
    let failed = await runAll('Adding new products', toCreate, ({ department, ...product }) =>
      request('POST', '/products/', {
        ...product,
        category_id: categoryIds.get(department),
        is_active: true,
      })
    )
    failed += await runAll('Showing new products', liveNew.filter((p) => !p.is_active), setActive(true))
    if (failed) {
      console.error('\nSome new products were not added, so the old ones are still visible. Run it again to continue.')
      return 1
    }
    failed = await runAll('Hiding old products', liveOld.filter((p) => p.is_active), setActive(false))
    console.log(failed ? '\nSome old products are still visible. Run it again.' : '\nDone. To go back, run with --undo.')
    return failed ? 1 : 0
  }

  if (mode === '--undo') {
    let failed = await runAll('Showing old products', liveOld.filter((p) => !p.is_active), setActive(true))
    if (!failed) failed = await runAll('Hiding new products', liveNew.filter((p) => p.is_active), setActive(false))
    return failed ? 1 : 0
  }

  // --delete-old
  if (toCreate.length || liveOld.some((p) => p.is_active)) {
    console.error('\nRun --apply first. Old products are only deleted once the new catalog is live.')
    return 1
  }
  if (!liveOld.length) return 0
  const answer = await ask(`\nPermanently delete ${liveOld.length} old products? This cannot be undone. Type DELETE: `)
  if (answer.trim() !== 'DELETE') {
    console.log('Nothing was deleted.')
    return 0
  }
  return (await runAll('Deleting old products', liveOld, (p) => request('DELETE', `/products/${p.id}`))) ? 1 : 0
}

try {
  process.exitCode = await main()
} catch (err) {
  console.error(`\nStopped: ${err.message}`)
  process.exitCode = 1
}
