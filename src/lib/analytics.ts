/**
 * E-commerce events for Google Analytics 4 and Tag Manager. Nothing is recorded before the visitor
 * accepts analytics, and no event carries personal data. See docs/ANALYTICS.md.
 */
import { nextTick } from 'vue'
import { cartListeners, loadSettings, storeSettings, type CartView, type OrderDetail, type ProductDetail, type VariantDto } from './api'
import { current, privacyReady } from './privacy'

export interface Item {
  item_id: string
  item_name: string
  item_variant?: string
  item_brand?: string
  price: number
  quantity: number
}

/** Analytics tools want units of the currency, not cents. */
const money = (cents: number) => Math.round(cents) / 100

export const productItem = (product: ProductDetail, variant = product.variants[0], quantity = 1): Item => ({
  item_id: variant?.sku ?? product.slug,
  item_name: product.title,
  item_variant: variant?.title,
  item_brand: product.brand ?? undefined,
  price: money(variant?.price_cents ?? 0),
  quantity,
})

const cartItems = (cart: CartView): Item[] =>
  cart.items.map((i) => ({
    item_id: i.sku,
    item_name: i.product_title,
    item_variant: i.variant_title,
    price: money(i.unit_price_cents),
    quantity: i.quantity,
  }))

const total = (items: Item[]) => Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100

type Queue = unknown[]
function queue(): Queue {
  const w = window as unknown as { dataLayer?: Queue }
  return (w.dataLayer ??= [])
}

/** Sends one event. `sent` runs only when it was really recorded. */
export async function track(event: string, data: Record<string, unknown> = {}, sent?: () => void) {
  // The consent in force and the tracking scripts must be known first.
  await Promise.all([privacyReady, loadSettings()])
  await nextTick()
  if (!current.value?.analytics) return
  const payload = { currency: storeSettings.value?.default_currency, ...data }
  const direct = storeSettings.value?.tracking_scripts?.some((s) => s.src.includes('googletagmanager.com/gtag/js'))
  if (direct) {
    // gtag.js reads only its own calls, which must be the `arguments` object.
    const gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      queue().push(arguments)
    } as (...args: unknown[]) => void
    gtag('event', event, payload)
  } else {
    // Tag Manager: clear the previous products so they do not mix with these.
    queue().push({ ecommerce: null })
    queue().push({ event, ecommerce: payload })
  }
  sent?.()
}

export function trackList(name: string, products: ProductDetail[]) {
  if (products.length) track('view_item_list', { item_list_name: name, items: products.map((p) => productItem(p)) })
}

export function trackProduct(product: ProductDetail, variant?: VariantDto) {
  const item = productItem(product, variant)
  track('view_item', { value: item.price, items: [item] })
}

export function trackCart(event: 'view_cart' | 'begin_checkout' | 'add_shipping_info' | 'add_payment_info', cart: CartView, extra: Record<string, unknown> = {}) {
  const items = cartItems(cart)
  if (items.length) track(event, { value: total(items), coupon: cart.discount_code ?? undefined, items, ...extra })
}

/** Every change of the bag, wherever it was made. */
cartListeners.push((before, after) => {
  const was = new Map(cartItems(before).map((i) => [i.item_id, i]))
  const now = new Map(cartItems(after).map((i) => [i.item_id, i]))
  for (const id of new Set([...was.keys(), ...now.keys()])) {
    const delta = (now.get(id)?.quantity ?? 0) - (was.get(id)?.quantity ?? 0)
    if (!delta) continue
    const items = [{ ...(now.get(id) ?? was.get(id)!), quantity: Math.abs(delta) }]
    track(delta > 0 ? 'add_to_cart' : 'remove_from_cart', { value: total(items), items })
  }
})

const PURCHASED = 'oxidstore_purchases'
const PAID = ['paid', 'processing', 'shipped', 'delivered']
const WEEK = 7 * 24 * 60 * 60 * 1000

/** Once per order, and only when paid: an abandoned Pix code is not a sale. */
export function trackPurchase(order: OrderDetail) {
  const done = (): string[] => JSON.parse(localStorage.getItem(PURCHASED) || '[]')
  // An old order opened on another device must not count again.
  if (!PAID.includes(order.status) || Date.now() - Date.parse(order.created_at) > WEEK || done().includes(order.id)) return
  const items = order.items.map((i) => ({
    item_id: i.sku_snapshot,
    item_name: i.title_snapshot,
    price: money(i.unit_price_cents),
    quantity: i.quantity,
  }))
  track(
    'purchase',
    {
      transaction_id: order.order_number,
      value: money(order.total_cents - order.shipping_cents),
      shipping: money(order.shipping_cents),
      items,
    },
    () => localStorage.setItem(PURCHASED, JSON.stringify([...done(), order.id].slice(-50))),
  )
}
