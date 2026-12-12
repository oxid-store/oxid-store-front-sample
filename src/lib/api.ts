import { ref } from 'vue'
import { notify } from './ui'
import { FLAVOR_PRESETS, STORE_CONFIG, type FlavorPreset } from '../store.config'

const CART_ID_KEY = 'oxidstore_cart_id'
const PENDING_COUPON_KEY = 'oxidstore_pending_coupon'
const CUSTOMER_TOKEN_KEY = 'oxidstore_customer_token'
const FLAVOR_KEY = 'bangul_flavor'
const THEME_KEY = 'bangul_theme'

export interface CollectionDto {
  id: string
  name: string
  slug: string
  description: string | null
  position: number
}

export interface VariantDto {
  id: string
  product_id: string
  sku: string
  title: string
  price_cents: number
  compare_at_price_cents: number | null
  stock_quantity: number
  reserved_quantity: number
  available_stock: number
  image_url: string | null
  attributes: Record<string, unknown>
}

export interface ProductImage {
  id: string
  product_id: string
  url: string
  position: number
}

export interface ProductDetail {
  id: string
  title: string
  slug: string
  description: string | null
  brand: string | null
  status: string
  /** Sold through its plans only: no price, no bag. */
  subscription_only?: boolean
  /** The price is hidden; the shopper asks for it (see `priceRequestLink`). */
  price_on_request?: boolean
  metadata: Record<string, unknown>
  collections?: CollectionDto[]
  variants: VariantDto[]
  images: ProductImage[]
}

export interface Paginated<T> {
  items: T[]
  page: number
  per_page: number
  total: number
}

export interface CartItemView {
  id: string
  variant_id: string
  product_id: string
  product_title: string
  product_slug: string
  sku: string
  variant_title: string
  quantity: number
  unit_price_cents: number
  line_total_cents: number
  available_stock: number
}

export interface CartView {
  id: string
  customer_id: string | null
  currency: string
  items: CartItemView[]
  items_count: number
  subtotal_cents: number
  discount_code?: string | null
  discount_cents?: number
  total_cents?: number
}

export interface PublicUser {
  id: string
  email: string
  name: string
  document?: string | null
  phone?: string | null
  role: string
}

export interface AuthResponse {
  token: string
  user: PublicUser
}

export interface PaymentMethod {
  slug: string
  name: string
  is_native: boolean
  /** The ways to pay this plugin offers (`pix`, `boleto`, `credit_card`); empty when it has one. */
  methods?: string[]
  /** The checkout must ask for the payer's name and CPF or CNPJ. */
  requires_document?: boolean
  /** The checkout shows a card form when the customer picks `credit_card`. */
  card_form?: boolean
  /** The plugin splits a card charge into installments; show the picker only when true. */
  supports_installments?: boolean
}

/** Card typed in the checkout. Sent to the server once and never kept. */
export interface CardInput {
  holder_name: string
  number: string
  expiry_month: string
  expiry_year: string
  cvv: string
  /** The card holder's address, asked when the order has no delivery address. */
  billing_zip?: string
  billing_number?: string
  billing_phone?: string
}

export interface OrderItem {
  id: string
  variant_id: string
  sku_snapshot: string
  title_snapshot: string
  quantity: number
  unit_price_cents: number
}

export interface OrderDetail {
  id: string
  order_number: string
  customer_id: string | null
  customer_name?: string | null
  status: string
  subtotal_cents: number
  shipping_cents: number
  discount_cents: number
  total_cents: number
  /** Card installments chosen (1 = in full) and the fee they added, already inside `total_cents`. */
  installments?: number
  installment_fee_cents?: number
  payment_plugin_id: string | null
  payment_external_id: string | null
  payment_payload: Record<string, unknown>
  items: OrderItem[]
  reservation_expires_at?: string | null
  shipping_address: Record<string, unknown>
  created_at: string
}

export interface OrderMessage {
  id: string
  from_staff: boolean
  body: string
  created_at: string
}

export interface AddressLookup {
  zip: string
  street: string
  complement: string
  neighborhood: string
  city: string
  state: string
}

export interface AddressInput {
  label: string | null
  recipient_name: string
  phone: string | null
  zip: string
  street: string
  number: string | null
  complement: string | null
  neighborhood: string | null
  city: string
  state: string
  is_default: boolean
}

export interface CustomerAddress extends AddressInput {
  id: string
}

export interface ShippingRate {
  service_code: string
  service_name: string
  price_cents: number
  estimated_days: number
}

export interface ShippingQuote {
  plugin_slug: string
  plugin_name: string
  rates: ShippingRate[]
}

export interface StoreSettings {
  store_name: string
  store_description: string | null
  support_email: string | null
  default_locale: string
  default_currency: string
  accepted_currencies: string[]
  country_code: string
  timezone: string
  weight_unit: string
  dimension_unit: string
  whatsapp_number?: string | null
  price_request_url?: string | null
  /** `password`, `both` or `code`; the server falls back to `password` without e-mail delivery. */
  customer_login_mode?: string
  show_cookie_notice?: boolean
  customer_messages_enabled?: boolean
  tracking_scripts?: import('./privacy').TrackingScript[]
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

export const cart = ref<CartView | null>(null)
/** Told about every change the customer makes to the bag (analytics). */
export const cartListeners: ((before: CartView, after: CartView) => void)[] = []

function changed(before: CartView, after: CartView): CartView {
  cart.value = after
  cartListeners.forEach((listen) => listen(before, after))
  return after
}
export const customer = ref<PublicUser | null>(null)
export const storeSettings = ref<StoreSettings | null>(null)
export const activeFlavorId = ref<string>(localStorage.getItem(FLAVOR_KEY) || STORE_CONFIG.defaultFlavor)
export const activeTheme = ref<'dark' | 'light'>(
  (localStorage.getItem(THEME_KEY) as 'dark' | 'light') || STORE_CONFIG.defaultTheme,
)

export function applyFlavor(preset: FlavorPreset) {
  document.documentElement.style.setProperty('--color-primary', preset.hex)
  document.documentElement.style.setProperty('--color-on-primary', preset.onHex)
  activeFlavorId.value = preset.id
  localStorage.setItem(FLAVOR_KEY, preset.id)
}

export function applyThemeMode(mode: 'dark' | 'light') {
  document.documentElement.setAttribute('data-theme', mode)
  activeTheme.value = mode
  localStorage.setItem(THEME_KEY, mode)
}

export function initTheme() {
  applyThemeMode(activeTheme.value)
  const found = FLAVOR_PRESETS.find((f) => f.id === activeFlavorId.value) || FLAVOR_PRESETS[0]
  applyFlavor(found)
}

export function formatCents(cents: number): string {
  const locale = storeSettings.value?.default_locale || 'en-US'
  const currency = storeSettings.value?.default_currency || 'USD'
  return (cents / 100).toLocaleString(locale, {
    style: 'currency',
    currency,
  })
}

export function getCustomerToken(): string | null {
  return localStorage.getItem(CUSTOMER_TOKEN_KEY)
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  return `${API_BASE}${url}`
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getCustomerToken()
  const headers = new Headers(options.headers || {})
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    let msg = `HTTP Error ${res.status}`
    try {
      const err = await res.json()
      msg = err.description || err.error || msg
    } catch {
      // ignore non-JSON error
    }
    throw new ApiError(msg, res.status)
  }

  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export async function listCollections(): Promise<CollectionDto[]> {
  return api<CollectionDto[]>('/api/v1/storefront/collections')
}

let settingsRequest: Promise<void> | null = null

/** Fetches store settings once; a failed attempt can be retried. */
export function loadSettings(): Promise<void> {
  settingsRequest ??= api<StoreSettings>('/api/v1/storefront/settings')
    .then((settings) => {
      storeSettings.value = settings
      if (settings.store_name) document.title = settings.store_name
    })
    .catch(() => {
      settingsRequest = null
    })
  return settingsRequest
}

let cartRequest: Promise<CartView> | null = null

/** Concurrent callers share one request, so only one cart is ever created. */
export function ensureCart(): Promise<CartView> {
  cartRequest ??= loadCart().finally(() => {
    cartRequest = null
  })
  return cartRequest
}

async function loadCart(): Promise<CartView> {
  const savedId = localStorage.getItem(CART_ID_KEY)
  if (savedId) {
    try {
      const existing = await api<CartView>(`/api/v1/storefront/carts/${savedId}`)
      cart.value = existing
      return applyPendingCoupon(existing)
    } catch (err) {
      // Only forget the bag when the server says it is gone, never on a network failure.
      if (!(err instanceof ApiError) || err.status !== 404) throw err
      localStorage.removeItem(CART_ID_KEY)
    }
  }

  await loadSettings()
  const currency = storeSettings.value?.default_currency || 'USD'
  const created = await api<CartView>('/api/v1/storefront/carts', {
    method: 'POST',
    body: JSON.stringify({ currency }),
  })
  localStorage.setItem(CART_ID_KEY, created.id)
  cart.value = created
  return created
}

export async function addToCart(variantId: string, quantity = 1): Promise<CartView> {
  const c = await ensureCart()
  const updated = await api<CartView>(`/api/v1/storefront/carts/${c.id}/items`, {
    method: 'POST',
    body: JSON.stringify({ variant_id: variantId, quantity }),
  })
  return applyPendingCoupon(changed(c, updated))
}

export async function updateCartItemQty(itemId: string, quantity: number): Promise<CartView> {
  const c = await ensureCart()
  const updated = await api<CartView>(`/api/v1/storefront/carts/${c.id}/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  })
  return applyPendingCoupon(changed(c, updated))
}

export async function removeCartItem(itemId: string): Promise<CartView> {
  const c = await ensureCart()
  const updated = await api<CartView>(`/api/v1/storefront/carts/${c.id}/items/${itemId}`, {
    method: 'DELETE',
  })
  return changed(c, updated)
}

/** Keeps the coupon of a shared link (`?cupom=CODE` or `?coupon=CODE`) until the bag can use it. */
function captureCouponFromUrl() {
  const params = new URLSearchParams(window.location.search)
  const code = (params.get('cupom') ?? params.get('coupon'))?.trim().toUpperCase()
  if (!code) return
  localStorage.setItem(PENDING_COUPON_KEY, code)
  notify(`Coupon ${code} will be applied in your bag`)
}

/** Never fails: a coupon problem must not break the bag action that triggered it. */
async function applyPendingCoupon(current: CartView): Promise<CartView> {
  const code = localStorage.getItem(PENDING_COUPON_KEY)
  if (!code || current.items.length === 0) return current
  try {
    const updated = await api<CartView>(`/api/v1/storefront/carts/${current.id}/coupon`, {
      method: 'POST',
      body: JSON.stringify({ code }),
    })
    localStorage.removeItem(PENDING_COUPON_KEY)
    cart.value = updated
    notify(`Coupon ${code} applied`)
    return updated
  } catch (err) {
    // Below the minimum order it stays pending; an invalid or expired code is dropped.
    if (err instanceof ApiError && err.status === 400 && !err.message.includes('minimum order')) {
      localStorage.removeItem(PENDING_COUPON_KEY)
      notify(`The coupon ${code} is not valid`)
    }
    return current
  }
}

export async function applyCoupon(code: string): Promise<CartView> {
  const c = await ensureCart()
  const updated = await api<CartView>(`/api/v1/storefront/carts/${c.id}/coupon`, {
    method: 'POST',
    body: JSON.stringify({ code: code.trim() }),
  })
  cart.value = updated
  return updated
}

export async function removeCoupon(): Promise<CartView> {
  localStorage.removeItem(PENDING_COUPON_KEY)
  const c = await ensureCart()
  const updated = await api<CartView>(`/api/v1/storefront/carts/${c.id}/coupon`, {
    method: 'DELETE',
  })
  cart.value = updated
  return updated
}

export async function refreshCustomer() {
  if (!getCustomerToken()) {
    customer.value = null
    return
  }
  try {
    customer.value = await api<PublicUser>('/api/v1/storefront/auth/me')
  } catch {
    localStorage.removeItem(CUSTOMER_TOKEN_KEY)
    customer.value = null
  }
}

export async function saveCustomerAuth(res: AuthResponse) {
  localStorage.setItem(CUSTOMER_TOKEN_KEY, res.token)
  customer.value = res.user
  const savedCartId = localStorage.getItem(CART_ID_KEY)
  if (savedCartId) {
    try {
      cart.value = await api<CartView>(`/api/v1/storefront/carts/${savedCartId}/attach`, {
        method: 'POST',
      })
    } catch {
      // ignore if cart belonged to another account
    }
  }
}

export function logoutCustomer() {
  localStorage.removeItem(CUSTOMER_TOKEN_KEY)
  customer.value = null
}

/* ---------- Customer account ---------- */

const ACCOUNT = '/api/v1/storefront/account'

export async function updateProfile(input: { name: string; document?: string; phone?: string }) {
  customer.value = await api<PublicUser>(`${ACCOUNT}/profile`, { method: 'PATCH', body: JSON.stringify(input) })
}

/** The server ends the other sessions: keep the new token so this one stays signed in. */
export async function changePassword(currentPassword: string, newPassword: string) {
  const res = await api<AuthResponse>(`${ACCOUNT}/password`, {
    method: 'POST',
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  })
  localStorage.setItem(CUSTOMER_TOKEN_KEY, res.token)
  customer.value = res.user
}

export const listAddresses = () => api<CustomerAddress[]>(`${ACCOUNT}/addresses`)

export const saveAddress = (input: AddressInput, id?: string) =>
  api<CustomerAddress>(id ? `${ACCOUNT}/addresses/${id}` : `${ACCOUNT}/addresses`, {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(input),
  })

export const setDefaultAddress = (id: string) => api<CustomerAddress>(`${ACCOUNT}/addresses/${id}/default`, { method: 'POST' })

export const deleteAddress = (id: string) => api<void>(`${ACCOUNT}/addresses/${id}`, { method: 'DELETE' })

export const lookupZip = (zip: string) => api<AddressLookup>(`/api/v1/storefront/address/${zip}`)

/* ---------- Orders ---------- */

const ORDERS = '/api/v1/storefront/orders'

export const getOrder = (id: string) => api<OrderDetail>(`${ORDERS}/${id}`)

export interface PayInput {
  card?: CardInput
  /** Subscriptions: charge the renewals to this card. Only after the customer agreed. */
  save_card?: boolean
  payment_method?: string
  customer_name?: string
  customer_document?: string
}

export const orderAction = (id: string, action: 'pay' | 'cancel' | 'received', input?: PayInput) =>
  api<OrderDetail>(`${ORDERS}/${id}/${action}`, { method: 'POST', ...(input ? { body: JSON.stringify(input) } : {}) })

export const listOrderMessages = (id: string) => api<OrderMessage[]>(`${ORDERS}/${id}/messages`)

export const sendOrderMessage = (id: string, body: string) =>
  api<OrderMessage>(`${ORDERS}/${id}/messages`, { method: 'POST', body: JSON.stringify({ body }) })

const STATUS: Record<string, [string, string]> = {
  pending_payment: ['Waiting for payment', '#FFE14A'],
  paid: ['Paid', '#C6FF1F'],
  processing: ['Preparing', '#3DE0FF'],
  shipped: ['Shipped', '#3DE0FF'],
  delivered: ['Delivered', '#C6FF1F'],
  returned: ['Returned', '#9DB3A5'],
  canceled: ['Canceled', '#FF4FA3'],
}
/** Label and dot colour of an order status. */
export const statusMeta = (status: string): [string, string] => STATUS[status] ?? [status, '#9DB3A5']

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(storeSettings.value?.default_locale, { day: 'numeric', month: 'long', year: 'numeric' })
}

export async function initStorefront() {
  initTheme()
  captureCouponFromUrl()
  await Promise.all([loadSettings(), refreshCustomer()])
  if (localStorage.getItem(CART_ID_KEY)) {
    await ensureCart().catch(() => {})
  }
}

const WHATSAPP_LINK = /^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i
const PRICE_LINK_SCHEMES = /^(https?:\/\/|mailto:|tel:)/i

/** True when the link opens a WhatsApp chat. */
export function isWhatsAppLink(href: string): boolean {
  return WHATSAPP_LINK.test(href)
}

/** True for http(s) links, which open in a new tab; mailto: and tel: open in place. */
export function isWebLink(href: string): boolean {
  return /^https?:\/\//i.test(href)
}

/**
 * Where a shopper goes to ask the price of a product; null when the store has no link.
 * Uses `price_request_url` (placeholders {product}, {url}, {slug}); a mailto: link without a
 * subject and a wa.me link without a text get them filled in. Without `price_request_url`, the
 * old `whatsapp_number` still builds a WhatsApp chat.
 */
export function priceRequestLink(product: { title: string; slug: string }): string | null {
  const pageUrl = `${window.location.origin}/p/${product.slug}`
  const text = `Hi! What is the price of ${product.title}? ${pageUrl}`
  const configured = storeSettings.value?.price_request_url?.trim()
  if (!configured) {
    const number = storeSettings.value?.whatsapp_number
    if (!number) return null
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`
  }
  if (!PRICE_LINK_SCHEMES.test(configured)) return null
  const values: Record<string, string> = { product: product.title, url: pageUrl, slug: product.slug }
  const link = configured.replace(/\{(product|url|slug)\}/g, (_, key: string) =>
    encodeURIComponent(values[key]),
  )
  const joiner = link.includes('?') ? '&' : '?'
  if (/^mailto:/i.test(link)) {
    const extra: string[] = []
    if (!/[?&]subject=/i.test(link)) extra.push(`subject=${encodeURIComponent(`Price of ${product.title}`)}`)
    if (!/[?&]body=/i.test(link)) extra.push(`body=${encodeURIComponent(text)}`)
    return extra.length ? `${link}${joiner}${extra.join('&')}` : link
  }
  if (WHATSAPP_LINK.test(link) && !/[?&]text=/i.test(link)) {
    return `${link}${joiner}text=${encodeURIComponent(text)}`
  }
  return link
}

/** One way to pay by card, worked out by the server. Only for showing: send the `installments` number back. */
export interface InstallmentOption {
  installments: number
  fee_percent: number
  fee_cents: number
  /** Order total plus the fee. */
  total_cents: number
  installment_cents: number
  last_installment_cents: number
  interest_free: boolean
}

/** The installment options for an amount (order total with shipping). The server works them out again at checkout. */
export function quoteInstallments(totalCents: number): Promise<InstallmentOption[]> {
  return api<InstallmentOption[]>(`/api/v1/storefront/installments?total_cents=${Math.round(totalCents)}`)
}

export function installmentLabel(option: InstallmentOption): string {
  const each = formatCents(option.installment_cents)
  if (option.installments === 1) return `1x of ${each}`
  if (option.interest_free) return `${option.installments}x of ${each}, no interest`
  return `${option.installments}x of ${each} (total ${formatCents(option.total_cents)})`
}
