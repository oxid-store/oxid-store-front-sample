<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  api,
  formatCents,
  listCollections,
  resolveMediaUrl,
  type CollectionDto,
  type Paginated,
  type ProductDetail,
} from '../lib/api'
import { STORE_CONFIG } from '../store.config'

const products = ref<ProductDetail[]>([])
const collections = ref<CollectionDto[]>([])
const activeCollection = ref<string>('')
const search = ref('')
const loading = ref(true)
const error = ref('')

function lowestPrice(p: ProductDetail): { price: number; compareAt: number | null } {
  if (!p.variants.length) return { price: 0, compareAt: null }
  const sorted = [...p.variants].sort((a, b) => a.price_cents - b.price_cents)
  const v = sorted[0]
  return {
    price: v.price_cents,
    compareAt: v.compare_at_price_cents && v.compare_at_price_cents > v.price_cents
      ? v.compare_at_price_cents
      : null,
  }
}

function totalStock(p: ProductDetail): number {
  return p.variants.reduce((acc, v) => acc + v.available_stock, 0)
}

function coverImage(p: ProductDetail): string {
  const first = p.images[0]?.url || p.variants.find((v) => v.image_url)?.image_url
  return resolveMediaUrl(first)
}

async function loadProducts() {
  loading.value = true
  error.value = ''
  try {
    const qs = new URLSearchParams()
    if (search.value.trim()) qs.set('search', search.value.trim())
    if (activeCollection.value) qs.set('collection', activeCollection.value)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''
    const data = await api<Paginated<ProductDetail>>(`/api/v1/storefront/products${suffix}`)
    products.value = data.items
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to load catalog'
  } finally {
    loading.value = false
  }
}

function selectCollection(slug: string) {
  activeCollection.value = activeCollection.value === slug ? '' : slug
  loadProducts()
}

onMounted(async () => {
  try {
    collections.value = await listCollections()
  } catch {
    // collections optional
  }
  await loadProducts()
})
</script>

<template>
  <div class="space-y-12">
    <!-- Bangul Floating-Bubble Hero -->
    <section class="bg-card p-8 sm:p-12 overflow-hidden relative">
      <!-- Floating decorative bubbles -->
      <div
        class="bg-bubble hidden sm:grid pointer-events-none absolute -top-6 right-12 opacity-85"
        style="--size: 92px"
        aria-hidden="true"
      >
        <span class="font-deco text-xl" style="color: var(--color-on-primary)" lang="ko">톡!</span>
      </div>
      <div
        class="bg-bubble bg-bubble--alt hidden md:grid pointer-events-none absolute bottom-6 right-40 opacity-75"
        style="--size: 56px"
        aria-hidden="true"
      ></div>

      <div class="max-w-2xl space-y-5 relative z-10">
        <span
          class="inline-block font-mono-bangul text-xs tracking-widest uppercase px-3 py-1 rounded-full"
          style="border: 1px solid var(--color-hairline); color: var(--color-ink-soft)"
        >
          {{ STORE_CONFIG.hero.eyebrow }}
        </span>

        <h1 class="text-4xl sm:text-5xl font-bold leading-tight tracking-tight" style="color: var(--color-ink)">
          {{ STORE_CONFIG.hero.headline }}
        </h1>

        <p class="text-base leading-relaxed" style="color: var(--color-ink-soft)">
          {{ STORE_CONFIG.hero.subtitle }}
        </p>

        <form class="flex flex-col sm:flex-row gap-3 pt-2 max-w-lg" @submit.prevent="loadProducts">
          <input
            v-model="search"
            type="search"
            placeholder="Search products, SKUs, collections..."
            class="bg-field flex-1"
          />
          <button type="submit" class="bg-btn bg-btn--primary shrink-0">
            Search
          </button>
        </form>
      </div>
    </section>

    <!-- Collections Filter Chips -->
    <section v-if="collections.length" class="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        class="bg-chip"
        :class="{ 'bg-chip--on': activeCollection === '' }"
        @click="selectCollection('')"
      >
        All
      </button>
      <button
        v-for="col in collections"
        :key="col.id"
        type="button"
        class="bg-chip"
        :class="{ 'bg-chip--on': activeCollection === col.slug }"
        @click="selectCollection(col.slug)"
      >
        {{ col.name }}
      </button>
    </section>

    <!-- Error state -->
    <div
      v-if="error"
      class="bg-card p-5 text-sm font-mono-bangul"
      style="border-color: var(--color-candy-pink); color: var(--color-candy-pink)"
    >
      {{ error }}
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
      <div
        v-for="n in 6"
        :key="n"
        class="bg-card h-96 animate-pulse opacity-60"
      ></div>
    </div>

    <!-- Empty state -->
    <div v-else-if="!products.length" class="bg-card p-12 text-center space-y-3">
      <p class="text-lg font-bold" style="color: var(--color-ink)">No active products found.</p>
      <p class="text-sm" style="color: var(--color-ink-soft)">
        Publish products in your OxidStore Admin (status: active) to see them appear here.
      </p>
    </div>

    <!-- Product Grid -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
      <router-link
        v-for="p in products"
        :key="p.id"
        :to="`/p/${p.slug}`"
        class="bg-card bg-card--lift p-4 flex flex-col gap-4 no-underline group"
      >
        <div
          class="relative aspect-square rounded-[26px] overflow-hidden flex items-center justify-center"
          style="background: color-mix(in srgb, var(--color-canvas) 65%, transparent)"
        >
          <img
            v-if="coverImage(p)"
            :src="coverImage(p)"
            :alt="p.title"
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <span v-else class="font-deco text-4xl opacity-30" lang="ko">방울</span>

          <!-- Sale Badge -->
          <span
            v-if="lowestPrice(p).compareAt"
            class="absolute top-3 left-3 text-[11px] font-bold px-3 py-1 rounded-full"
            style="background: var(--color-primary); color: var(--color-on-primary)"
          >
            SALE
          </span>

          <!-- Out of Stock Badge -->
          <span
            v-if="totalStock(p) === 0"
            class="absolute top-3 right-3 text-[11px] font-mono-bangul px-3 py-1 rounded-full"
            style="background: rgba(8, 18, 14, 0.78); color: #f2f7e6"
          >
            SOLD OUT
          </span>
        </div>

        <div class="px-2 pb-2 flex-1 flex flex-col justify-between gap-3">
          <div>
            <p
              v-if="p.brand"
              class="text-[11px] font-mono-bangul uppercase tracking-widest mb-1"
              style="color: var(--color-ink-soft)"
            >
              {{ p.brand }}
            </p>
            <h2 class="text-lg font-bold leading-snug" style="color: var(--color-ink)">
              {{ p.title }}
            </h2>
          </div>

          <div class="flex items-baseline justify-between gap-2 pt-2" style="border-top: 1px solid var(--color-hairline)">
            <div class="flex items-baseline gap-2">
              <span class="text-lg font-bold font-mono-bangul" style="color: var(--color-primary)">
                {{ formatCents(lowestPrice(p).price) }}
              </span>
              <span
                v-if="lowestPrice(p).compareAt"
                class="text-xs line-through font-mono-bangul"
                style="color: var(--color-ink-soft)"
              >
                {{ formatCents(lowestPrice(p).compareAt!) }}
              </span>
            </div>
            <span class="text-xs font-mono-bangul" style="color: var(--color-ink-soft)">
              {{ p.variants.length }} {{ p.variants.length === 1 ? 'SKU' : 'SKUs' }}
            </span>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>
