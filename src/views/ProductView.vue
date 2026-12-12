<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { addToCart, ApiError, cart, formatCents, isWebLink, isWhatsAppLink, priceRequestLink, resolveMediaUrl, type ProductDetail, type VariantDto } from '../lib/api'
import { getProduct, listProducts, onSale, swatchColor } from '../lib/catalog'
import { popToBag, showToast } from '../lib/ui'
import FavoriteButton from '../components/FavoriteButton.vue'
import SubscribeBox from '../components/SubscribeBox.vue'
import { rememberViewed } from '../lib/saved'
import ProductGrid from '../components/ProductGrid.vue'
import QtyStepper from '../components/QtyStepper.vue'
import StateMessage from '../components/StateMessage.vue'
import { trackProduct } from '../lib/analytics'

const route = useRoute()
const product = ref<ProductDetail | null>(null)
const selected = ref<VariantDto | null>(null)
const mainImage = ref('')
const quantity = ref(1)
const related = ref<ProductDetail[]>([])
const loading = ref(true)
const adding = ref(false)
const missing = ref(false)
const error = ref('')
const photo = ref<HTMLElement | null>(null)
// A draft opened from the Admin's "View in store" link: shown for one hour, never for sale.
const preview = computed(() => (typeof route.query.preview === 'string' ? route.query.preview : ''))
const askLink = computed(() => (product.value?.price_on_request ? priceRequestLink(product.value) : null))

const inBag = computed(() => cart.value?.items.find((i) => i.variant_id === selected.value?.id)?.quantity ?? 0)
const left = computed(() => Math.max(0, (selected.value?.available_stock ?? 0) - inBag.value))
const collection = computed(() => product.value?.collections?.[0])

const gallery = computed(() => {
  if (!product.value) return []
  const urls = [...product.value.images.map((i) => i.url), ...product.value.variants.map((v) => v.image_url)]
  return [...new Set(urls.filter(Boolean).map((u) => resolveMediaUrl(u)))]
})

function selectVariant(variant: VariantDto) {
  selected.value = variant
  quantity.value = 1
  error.value = ''
  mainImage.value = resolveMediaUrl(variant.image_url || product.value?.images[0]?.url)
}

async function add() {
  if (preview.value || product.value?.price_on_request) return
  if (!selected.value || !product.value || !left.value) return
  adding.value = true
  error.value = ''
  try {
    await addToCart(selected.value.id, Math.min(quantity.value, left.value))
    popToBag(photo.value, mainImage.value)
    showToast({ title: 'Added to your bag', detail: `${product.value.title}, ${selected.value.title}`, image: mainImage.value })
    quantity.value = 1
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not add this item to your bag'
  } finally {
    adding.value = false
  }
}

async function load() {
  loading.value = true
  missing.value = false
  error.value = ''
  try {
    const p = await getProduct(String(route.params.slug), preview.value || undefined)
    product.value = p
    if (!preview.value) rememberViewed(p.slug)
    mainImage.value = resolveMediaUrl(p.images[0]?.url)
    const first = p.variants.find((v) => v.available_stock > 0) ?? p.variants[0]
    if (first) selectVariant(first)
    trackProduct(p, first)
    listProducts({ collection: p.collections?.[0]?.slug, perPage: 5 })
      .then((d) => (related.value = d.items.filter((r) => r.id !== p.id).slice(0, 4)))
      .catch(() => {})
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) missing.value = true
    else error.value = 'The store did not answer. Check your connection and try again.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="bg-wrap space-y-10">
    <div v-if="loading" class="grid lg:grid-cols-2 gap-10" aria-hidden="true">
      <div class="bg-skeleton bg-blob--lg aspect-square"></div>
      <div class="space-y-5 pt-6"><div class="bg-skeleton h-14 w-3/4"></div><div class="bg-skeleton h-8 w-1/3"></div><div class="bg-skeleton h-24 w-full"></div></div>
    </div>

    <StateMessage v-else-if="missing" big="404" title="this one popped" text="This product moved or never existed. The shop is still here.">
      <router-link to="/shop" class="bg-btn bg-btn--primary">Back to the shop</router-link>
    </StateMessage>
    <StateMessage v-else-if="!product" big="oops" title="we lost the shop" :text="error">
      <button type="button" class="bg-btn bg-btn--primary" @click="load">Try again</button>
    </StateMessage>

    <template v-else>
      <p v-if="preview" class="bg-card p-4 text-sm" role="status">Preview: only people with this link see this page. It lasts one hour and cannot be bought.</p>
      <nav class="text-sm bg-soft" aria-label="Breadcrumb">
        <router-link to="/shop" class="bg-soft">Shop</router-link>
        <template v-if="collection"> / <router-link :to="`/c/${collection.slug}`" class="bg-soft">{{ collection.name }}</router-link></template>
        / {{ product.title }}
      </nav>

      <div class="grid lg:grid-cols-2 gap-8 lg:gap-16 items-start">
        <div class="space-y-4">
          <div ref="photo" class="bg-photo bg-blob--lg">
            <img v-if="mainImage" :src="mainImage" :alt="`${product.title}, ${selected?.title ?? ''}`" />
            <span v-else class="absolute inset-0 grid place-items-center font-deco text-6xl opacity-25" lang="ko">방울</span>
          </div>
          <div v-if="gallery.length > 1" class="flex flex-wrap gap-3">
            <button
              v-for="(url, i) in gallery"
              :key="url"
              type="button"
              class="bg-photo w-20 h-20 rounded-3xl cursor-pointer"
              :style="{ border: mainImage === url ? '3px solid var(--color-primary)' : '1.5px solid var(--color-hairline)' }"
              :aria-label="`Photo ${i + 1}`"
              :aria-pressed="mainImage === url"
              @click="mainImage = url"
            >
              <img :src="url" alt="" />
            </button>
          </div>
        </div>

        <div class="space-y-6">
          <div>
            <p class="text-sm bg-soft">{{ product.brand }}</p>
            <h1 class="font-deco font-normal leading-[0.96] text-[clamp(42px,6vw,72px)]">{{ product.title.toLowerCase() }}</h1>
          </div>

          <p v-if="product.price_on_request" class="bg-price text-2xl">Price on request</p>
          <div v-else-if="selected && !product.subscription_only" class="flex flex-wrap items-center gap-3">
            <span class="bg-price text-3xl">{{ formatCents(selected.price_cents) }}</span>
            <template v-if="onSale(selected)">
              <s class="text-lg bg-soft">{{ formatCents(selected.compare_at_price_cents!) }}</s>
              <span class="bg-badge static!">Save {{ formatCents(selected.compare_at_price_cents! - selected.price_cents) }}</span>
            </template>
          </div>

          <p v-if="product.description" class="bg-soft whitespace-pre-line">{{ product.description }}</p>

          <fieldset v-if="selected" class="border-0 p-0 space-y-3">
            <legend class="text-sm font-bold mb-3">Option: {{ selected.title }}</legend>
            <div class="flex flex-wrap gap-2.5">
              <button
                v-for="v in product.variants"
                :key="v.id"
                type="button"
                class="bg-chip"
                :style="selected.id === v.id ? { borderColor: 'var(--color-primary)', borderWidth: '2px' } : {}"
                :class="{ 'opacity-45 line-through': v.available_stock <= 0 }"
                :aria-pressed="selected.id === v.id"
                @click="selectVariant(v)"
              >
                <span v-if="swatchColor(v)" class="w-4 h-4 rounded-full" :style="{ background: swatchColor(v)! }"></span>
                {{ v.title }}
              </button>
            </div>
          </fieldset>

          <p v-if="selected && !product.price_on_request && !product.subscription_only" class="flex items-center gap-2 text-sm bg-soft">
            <span class="w-2.5 h-2.5 rounded-full" :style="{ background: selected.available_stock > 0 ? 'var(--color-primary)' : 'var(--color-candy-pink)' }"></span>
            <span v-if="selected.available_stock <= 0">Sold out</span>
            <span v-else-if="!left">All {{ selected.available_stock }} in stock are in your bag</span>
            <span v-else>{{ selected.available_stock }} left in stock</span>
          </p>

          <div v-if="product.price_on_request" class="bg-buybar">
            <a v-if="askLink" :href="askLink" :target="isWebLink(askLink) ? '_blank' : undefined" :rel="isWebLink(askLink) ? 'noopener noreferrer' : undefined" class="bg-btn bg-btn--primary flex-1 py-4!">{{ isWhatsAppLink(askLink) ? 'Ask on WhatsApp' : 'Ask for the price' }}</a>
            <p v-else class="text-sm bg-soft">Contact the store to ask for the price.</p>
            <FavoriteButton :slug="product.slug" :title="product.title" />
          </div>
          <div v-else-if="!product.subscription_only" class="bg-buybar">
            <QtyStepper :quantity="quantity" :max="left" @change="quantity = $event" />
            <button type="button" class="bg-btn bg-btn--primary flex-1 py-4!" :disabled="!left || adding || !!preview" @click="add">
              {{ adding ? 'Adding' : !selected || selected.available_stock <= 0 ? 'Sold out' : left ? `Add to bag, ${formatCents(selected.price_cents * quantity)}` : 'Already in your bag' }}
            </button>
            <FavoriteButton :slug="product.slug" :title="product.title" />
          </div>
          <p v-if="error" class="text-sm" style="color: var(--color-candy-pink)" role="alert">{{ error }}</p>
          <SubscribeBox v-if="!product.price_on_request && !preview" :variant-ids="product.variants.map((v) => v.id)" :only="product.subscription_only" />

          <details v-if="selected" class="py-4" style="border-block: 1px solid var(--color-hairline)">
            <summary class="font-bold cursor-pointer">Details</summary>
            <dl class="grid grid-cols-2 gap-2 text-sm bg-soft mb-0">
              <dt>SKU</dt><dd class="">{{ selected.sku }}</dd>
              <template v-if="product.brand"><dt>Brand</dt><dd class="">{{ product.brand }}</dd></template>
            </dl>
          </details>
          <p class="text-sm bg-soft">
            <router-link to="/shipping" class="bg-soft">Shipping</router-link> and <router-link to="/returns" class="bg-soft">returns</router-link>
          </p>
        </div>
      </div>

      <section v-if="related.length" class="space-y-7 pt-6">
        <h2 class="bg-title">goes well with</h2>
        <ProductGrid :products="related" />
      </section>
    </template>
  </div>
</template>
