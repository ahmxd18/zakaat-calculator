import { SUPPORTED_CURRENCIES, validateQuote } from '../shared/prices.mjs'
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { dirname } from 'node:path'

/** Persist quota reservations before network calls. Invalid/unwritable state fails closed. */
export function createFilePriceStore(path) {
  return {
    async load() {
      try { return JSON.parse(await readFile(path, 'utf8')) }
      catch (error) { if (error.code === 'ENOENT') return null; throw error }
    },
    async save(state) {
      await mkdir(dirname(path), { recursive: true, mode: 0o700 })
      const temporary = `${path}.tmp`
      await writeFile(temporary, JSON.stringify(state), { mode: 0o600 })
      await rename(temporary, path)
    },
  }
}

/** One service owns the store. Reservations/cache survive restarts on persistent storage. */
export function createPriceService({ apiKey, fetchImpl = fetch, now = Date.now,
  monthlyRequestLimit = 150, minIntervalMs = 600, store = { load: async () => null, save: async () => {} } }) {
  if (!Number.isSafeInteger(monthlyRequestLimit) || monthlyRequestLimit < 0) throw new Error('Invalid price request budget.')
  const pending = new Map(), retryAfter = new Map()
  let state, loaded, queue = Promise.resolve(), lastRequestAt = 0
  const month = () => new Date(now()).toISOString().slice(0, 7)
  async function load() {
    if (!loaded) loaded = (async () => {
      const saved = await store.load()
      if (saved && (saved.version !== 1 || !/^\d{4}-\d{2}$/.test(saved.month) || !Number.isSafeInteger(saved.used) || saved.used < 0 || !saved.quotes || typeof saved.quotes !== 'object' || Array.isArray(saved.quotes))) throw new Error('Invalid price budget state.')
      state = saved ?? { version: 1, month: month(), used: 0, quotes: {} }
    })()
    await loaded
  }
  async function obtain(currency) {
    await load()
    const cached = state.quotes[currency]
    if (cached) {
      try { return validateQuote(cached, currency, now()) } catch { delete state.quotes[currency] }
    }
    if ((retryAfter.get(currency) ?? 0) > now()) throw new Error('Provider temporarily unavailable.')
    if (state.month !== month()) { state.month = month(); state.used = 0 }
    if (state.used + 2 > monthlyRequestLimit) throw new Error('Price request budget exhausted.')
    state.used += 2
    await store.save(state)
    const wait = minIntervalMs - (Date.now() - lastRequestAt)
    if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait))
    lastRequestAt = Date.now()
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 10_000)
      let metals
      try {
        metals = await Promise.all(['XAU', 'XAG'].map(async symbol => {
          const response = await fetchImpl(`https://www.goldapi.io/api/price/${symbol}/${currency}`, {
            headers: { 'x-access-token': apiKey }, signal: controller.signal, redirect: 'error',
          })
          if (!response.ok) throw new Error('Provider unavailable.')
          const data = await response.json()
          const price = data.price_per_unit?.gram
          if (data.currency !== currency || data.metal !== symbol || typeof data.timestamp !== 'number' || typeof price !== 'number') throw new Error('Invalid provider response.')
          validateQuote({ currency, prices: { goldPricePerGram: price, silverPricePerGram: price }, updatedAt: data.timestamp * 1000 }, currency, now())
          return { price, updatedAt: data.timestamp * 1000 }
        }))
      } finally { controller.abort(); clearTimeout(timer) }
      const quote = validateQuote({ currency, prices: { goldPricePerGram: metals[0].price, silverPricePerGram: metals[1].price }, updatedAt: Math.min(...metals.map(m => m.updatedAt)) }, currency, now())
      state.quotes[currency] = quote
      await store.save(state)
      retryAfter.delete(currency)
      return quote
    } catch {
      retryAfter.set(currency, now() + 30_000)
      throw new Error('Live prices unavailable.')
    }
  }
  return function quote(currency) {
    if (!SUPPORTED_CURRENCIES.includes(currency)) return Promise.reject(new Error('Unsupported currency.'))
    if (!apiKey) return Promise.reject(new Error('Live prices are not configured.'))
    if (pending.has(currency)) return pending.get(currency)
    const request = queue.then(() => obtain(currency))
    queue = request.then(() => {}, () => {})
    const tracked = request.finally(() => pending.delete(currency))
    pending.set(currency, tracked)
    return tracked
  }
}
