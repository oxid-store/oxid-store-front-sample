<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import type { ProductDetail } from '../lib/api'
import { cheapestVariant, collections, collectionStyle, listProducts, loadCollections } from '../lib/catalog'
import ProductGrid from '../components/ProductGrid.vue'
import StateMessage from '../components/StateMessage.vue'
import { track, trackList } from '../lib/analytics'

const PER_PAGE = 12
const route = useRoute()
const slug = computed(() => (route.params.slug ? String(route.params.slug) : ''))
const query = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))

const products = ref<ProductDetail[]>([])
const total = ref(0)
const page = ref(1)
const sort = ref<'newest' | 'low' | 'high'>('newest')
const loading = ref(true)
const loadingMore = ref(false)
const offline = ref(false)
const moreError = ref('')
let request = 0

const index = computed(() => collections.value.findIndex((c) => c.slug === slug.value))
const collection = computed(() => collections.value[index.value])
const style = computed(() => collectionStyle(slug.value, Math.max(0, index.value)))
const title = computed(() => (query.value ? `results for "${query.value}"` : (collection.value?.name || slug.value || 'all products').toLowerCase()))

// The API returns newest first; price order applies to the products loaded so far.
const sorted = computed(() => {
  if (sort.value === 'newest') return products.value
  const price = (p: ProductDetail) => p.price_on_request ? Number.MAX_SAFE_INTEGER : (cheapestVariant(p)?.price_cents ?? 0)
  return [...products.value].sort((a, b) => (sort.value === 'low' ? price(a) - price(b) : price(b) - price(a)))
})

async function load(reset = true) {
  const id = ++request
  const next = reset ? 1 : page.value + 1
  if (reset) loading.value = true
  else loadingMore.value = true
  moreError.value = ''
  try {
    const data = await listProducts({ collection: slug.value, search: query.value, page: next, perPage: PER_PAGE })
    if (id !== request) return
    products.value = reset ? data.items : [...products.value, ...data.items]
    total.value = data.total
    page.value = next
    offline.value = false
    if (reset && query.value) track('search', { search_term: query.value })
    trackList(query.value ? 'search' : slug.value || 'shop', data.items)
  } catch {
    if (id !== request) return
    if (reset) offline.value = true
    else moreError.value = 'Could not load more products. Try again.'
  } finally {
    if (id === request) loading.value = loadingMore.value = false
  }
}

watch(query, () => load())
onMounted(() => {
  loadCollections()
  load()
})
</script>

<template>
  <div class="bg-wrap space-y-7">
    <div v-if="slug" class="bg-blob--lg relative overflow-hidden min-h-56 sm:min-h-72 p-8 sm:p-14 flex flex-col justify-end" :style="{ background: style.color, color: '#17261D' }">
      <img v-if="style.art" :src="style.art" alt="" class="bg-float right-2 sm:right-16 top-2 w-40 sm:w-64" />
      <h1 class="relative font-deco font-normal leading-none text-[clamp(52px,10vw,130px)]">{{ title }}</h1>
      <p class="relative max-w-md">{{ collection?.description }}</p>
    </div>
    <h1 v-else class="bg-title">{{ title }}</h1>

    <div class="flex flex-wrap items-center gap-2.5">
      <router-link to="/shop" class="bg-chip no-underline" :class="{ 'bg-chip--on': !slug && !query }">All</router-link>
      <router-link v-for="c in collections" :key="c.id" :to="`/c/${c.slug}`" class="bg-chip no-underline" :class="{ 'bg-chip--on': c.slug === slug }">{{ c.name }}</router-link>
      <label class="ml-auto flex items-center gap-2 text-sm bg-soft">
        Sort by
        <select v-model="sort" class="bg-chip">
          <option value="newest">Newest</option>
          <option value="low">Price, low to high</option>
          <option value="high">Price, high to low</option>
        </select>
      </label>
    </div>

    <StateMessage v-if="offline" big="oops" title="we lost the shop" text="The store did not answer. Check your connection; your bag is saved.">
      <button type="button" class="bg-btn bg-btn--primary" @click="load()">Try again</button>
    </StateMessage>
    <StateMessage v-else-if="!loading && !products.length" big="0" title="no pop here" text="Nothing matches yet. Try another collection or a shorter search.">
      <router-link to="/shop" class="bg-btn bg-btn--primary">See all products</router-link>
    </StateMessage>
    <template v-else>
      <ProductGrid :products="sorted" :loading="loading" />
      <p v-if="moreError" class="text-center" style="color: var(--color-candy-pink)" role="alert">{{ moreError }}</p>
      <div v-if="!loading && products.length < total" class="text-center">
        <button type="button" class="bg-btn" :disabled="loadingMore" @click="load(false)">{{ loadingMore ? 'Loading' : 'Load more products' }}</button>
      </div>
    </template>
  </div>
</template>
