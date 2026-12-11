import { STORE_CONFIG } from '../store.config'
import { api, listCollections, resolveMediaUrl, type CollectionDto, type Paginated, type ProductDetail, type VariantDto } from './api'
import { ref } from 'vue'

export const collections = ref<CollectionDto[]>([])
let collectionsRequest: Promise<void> | null = null

export function loadCollections(): Promise<void> {
  collectionsRequest ??= listCollections()
    .then((list) => {
      collections.value = list
    })
    .catch(() => {
      collectionsRequest = null
    })
  return collectionsRequest
}

export function listProducts(params: { search?: string; collection?: string; page?: number; perPage?: number } = {}) {
  const qs = new URLSearchParams()
  if (params.search) qs.set('search', params.search)
  if (params.collection) qs.set('collection', params.collection)
  qs.set('page', String(params.page ?? 1))
  qs.set('per_page', String(params.perPage ?? 20))
  return api<Paginated<ProductDetail>>(`/api/v1/storefront/products?${qs}`)
}

/** `preview` is the token of the Admin's "View in store" link; it shows a draft product. */
export const getProduct = (slug: string, preview?: string) =>
  api<ProductDetail>(`/api/v1/storefront/products/${encodeURIComponent(slug)}${preview ? `?preview=${encodeURIComponent(preview)}` : ''}`)

export function cheapestVariant(product: ProductDetail): VariantDto | undefined {
  const inStock = product.variants.filter((v) => v.available_stock > 0)
  return [...(inStock.length ? inStock : product.variants)].sort((a, b) => a.price_cents - b.price_cents)[0]
}

export function isSoldOut(product: ProductDetail): boolean {
  return !product.variants.some((v) => v.available_stock > 0)
}

export function onSale(variant: VariantDto | null | undefined): boolean {
  return Boolean(variant?.compare_at_price_cents && variant.compare_at_price_cents > variant.price_cents)
}

export function coverImage(product: ProductDetail): string {
  return resolveMediaUrl(product.images[0]?.url || product.variants.find((v) => v.image_url)?.image_url)
}

const PALETTE = ['#3DE0FF', '#FF4FA3', '#FFE14A', '#9B7BFF', '#FF9A3D', '#C6FF1F']

export function collectionStyle(slug: string, index = 0): { color: string; art?: string } {
  return STORE_CONFIG.collections[slug] ?? { color: PALETTE[index % PALETTE.length] }
}

const SWATCHES: [RegExp, string][] = [
  [/soda|blue|azul/i, '#3DE0FF'],
  [/pink|rosa/i, '#FF4FA3'],
  [/yuja|yellow|amarel/i, '#FFE14A'],
  [/lime|lima/i, '#C6FF1F'],
  [/grape|purple|roxo/i, '#9B7BFF'],
  [/mint|green|verde/i, '#4DF0B4'],
  [/coral|red|vermelh/i, '#FF6B6B'],
  [/orange|laranja/i, '#FF9A3D'],
  [/black|preto/i, '#17261D'],
  [/white|branco/i, '#FCFFF2'],
]

/** Swatch colour from `attributes.color` or the variant title; `null` when no colour is recognised. */
export function swatchColor(variant: VariantDto): string | null {
  const text = `${String(variant.attributes?.color ?? '')} ${variant.title}`
  return SWATCHES.find(([pattern]) => pattern.test(text))?.[1] ?? null
}
