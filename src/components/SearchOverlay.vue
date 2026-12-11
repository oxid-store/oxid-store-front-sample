<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { formatCents, type ProductDetail } from '../lib/api'
import { cheapestVariant, collections, coverImage, listProducts, loadCollections } from '../lib/catalog'
import { closeOverlay } from '../lib/ui'
import OverlayShell from './OverlayShell.vue'

const router = useRouter()
const query = ref('')
const results = ref<ProductDetail[]>([])
const total = ref(0)
const searched = ref('')
const error = ref('')
let timer: number | undefined
let request = 0

watch(query, (value) => {
  window.clearTimeout(timer)
  const term = value.trim()
  const id = ++request
  if (!term) {
    searched.value = ''
    results.value = []
    return
  }
  timer = window.setTimeout(async () => {
    try {
      const data = await listProducts({ search: term, perPage: 5 })
      if (id !== request) return // a newer keystroke owns the results
      results.value = data.items
      total.value = data.total
      searched.value = term
      error.value = ''
    } catch {
      if (id === request) error.value = 'Search is unavailable. Check your connection and try again.'
    }
  }, 250)
})

function seeAll() {
  if (!query.value.trim()) return
  closeOverlay()
  router.push({ path: '/shop', query: { q: query.value.trim() } })
}

onMounted(loadCollections)
onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<template>
  <OverlayShell variant="search" label="Search">
    <div class="p-5 sm:p-7 space-y-4">
      <form class="flex gap-2" role="search" @submit.prevent="seeAll">
        <input v-model="query" type="search" class="bg-field text-lg!" placeholder="Search the shop" aria-label="Search products" data-autofocus />
        <button type="button" class="bg-btn bg-btn--sm" @click="closeOverlay">Close</button>
      </form>
      <div class="flex flex-wrap gap-2">
        <router-link v-for="c in collections" :key="c.id" :to="`/c/${c.slug}`" class="bg-chip no-underline" @click="closeOverlay">{{ c.name }}</router-link>
      </div>
      <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
      <router-link
        v-for="p in results"
        :key="p.id"
        :to="`/p/${p.slug}`"
        class="flex items-center gap-4 rounded-3xl p-2 pr-5 no-underline"
        style="background: var(--color-canvas); color: var(--color-ink)"
        @click="closeOverlay"
      >
        <span class="bg-photo w-16 h-16 rounded-2xl shrink-0"><img v-if="coverImage(p)" :src="coverImage(p)" alt="" /></span>
        <span class="flex-1 min-w-0">
          <strong class="block">{{ p.title }}</strong>
          <span class="text-xs bg-soft">{{ p.collections?.[0]?.name }}</span>
        </span>
        <span v-if="p.price_on_request" class="text-xs bg-soft">Price on request</span>
        <span v-else-if="cheapestVariant(p) && !p.subscription_only" class="bg-price">{{ formatCents(cheapestVariant(p)!.price_cents) }}</span>
      </router-link>
      <div v-if="searched && results.length" class="flex items-center justify-between gap-3 text-sm bg-soft">
        <span aria-live="polite">{{ total }} {{ total === 1 ? 'product matches' : 'products match' }} "{{ searched }}"</span>
        <button type="button" class="bg-btn bg-btn--primary bg-btn--sm" @click="seeAll">See all results</button>
      </div>
      <div v-else-if="searched" class="text-center py-6 space-y-2" aria-live="polite">
        <h3 class="font-deco font-normal text-4xl">no pop here</h3>
        <p class="bg-soft">Nothing matches "{{ searched }}". Try a shorter word or pick a collection.</p>
      </div>
    </div>
  </OverlayShell>
</template>
