<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { formatCents, type ProductDetail } from '../lib/api'
import { cheapestVariant, collections, listProducts, loadCollections } from '../lib/catalog'
import CollectionTile from '../components/CollectionTile.vue'
import ProductGrid from '../components/ProductGrid.vue'
import StateMessage from '../components/StateMessage.vue'
import { STORE_CONFIG } from '../store.config'
import { trackList } from '../lib/analytics'

const products = ref<ProductDetail[]>([])
const loading = ref(true)
const offline = ref(false)
const copied = ref(false)

const features = computed(() =>
  STORE_CONFIG.hero.features.map((f) => ({ ...f, product: products.value.find((p) => p.slug === f.slug) })),
)
const showcase = computed(() => collections.value.slice(0, 5))

async function load() {
  loading.value = true
  offline.value = false
  loadCollections()
  try {
    products.value = (await listProducts({ perPage: 24 })).items
    trackList('home', products.value)
  } catch {
    offline.value = true
  } finally {
    loading.value = false
  }
}

async function copyCode(code: string) {
  try {
    await navigator.clipboard.writeText(code)
    copied.value = true
    window.setTimeout(() => (copied.value = false), 2000)
  } catch {
    // clipboard needs HTTPS; the code stays visible to copy by hand
  }
}

// Position and size of the three hero bubbles.
const SPOTS = [
  { box: 'left-[18%] top-[6%] w-[70%]', tag: 'right-0 top-[36%] rotate-3' },
  { box: 'left-0 top-0 w-[28%]', tag: 'left-0 top-[44%] -rotate-6' },
  { box: 'right-0 bottom-[2%] w-[27%]', tag: '' },
]

onMounted(load)
</script>

<template>
  <div class="space-y-16 sm:space-y-24 -mt-6 sm:-mt-10">
    <div>
      <section class="bg-wrap grid lg:grid-cols-12 items-center gap-6 py-8 sm:py-12">
        <div class="lg:col-span-5 space-y-6 order-2 lg:order-1">
          <h1 class="font-deco font-normal leading-[0.94] text-[clamp(52px,9vw,118px)]">{{ STORE_CONFIG.hero.headline }}</h1>
          <p class="text-lg bg-soft max-w-md">{{ STORE_CONFIG.hero.subtitle }}</p>
          <div class="flex flex-wrap gap-3">
            <router-link to="/shop" class="bg-btn bg-btn--primary px-9! py-4! text-base!">{{ STORE_CONFIG.hero.ctaLabel }}</router-link>
            <router-link v-if="showcase.length" :to="`/c/${showcase[0].slug}`" class="bg-btn px-7! py-4!">Start with {{ showcase[0].name }}</router-link>
          </div>
        </div>

        <div class="lg:col-span-7 order-1 lg:order-2 relative aspect-[1/0.92] w-full max-w-2xl mx-auto">
          <div v-for="(f, i) in features" :key="f.slug" class="bg-float aspect-square" :class="SPOTS[i % 3].box" :style="{ animationDelay: `${i * -1.7}s` }">
            <span class="bg-film inset-0"></span>
            <img :src="f.art" alt="" />
            <router-link v-if="f.product" :to="`/p/${f.slug}`" class="absolute inset-0 rounded-full" :aria-label="f.product.title"></router-link>
          </div>
          <template v-for="(f, i) in features.slice(0, 2)" :key="'t' + f.slug">
            <router-link v-if="f.product && cheapestVariant(f.product)" :to="`/p/${f.slug}`" class="bg-tag no-underline hidden sm:flex" :class="SPOTS[i].tag">
              <span>{{ f.product.title }}<br /><small>{{ f.product.subscription_only ? 'By subscription' : f.product.price_on_request ? 'Price on request' : formatCents(cheapestVariant(f.product)!.price_cents) }}</small></span>
              <span class="w-9 h-9 grid place-items-center rounded-full text-lg" style="background: #17261d; color: #fcfff2" aria-hidden="true">+</span>
            </router-link>
          </template>
        </div>
      </section>

      <div v-if="STORE_CONFIG.marquee.length" class="bg-marquee" aria-hidden="true">
        <div class="bg-marquee__track font-deco text-2xl sm:text-3xl py-4">
          <template v-for="copy in 2" :key="copy">
            <template v-for="n in 2" :key="n">
              <span v-for="text in STORE_CONFIG.marquee" :key="text" class="whitespace-nowrap px-5">{{ text }} <span class="pl-8">pop!</span></span>
            </template>
          </template>
        </div>
      </div>
    </div>

    <StateMessage v-if="offline" big="oops" title="we lost the shop" text="The store did not answer. Check your connection; your bag is saved.">
      <button type="button" class="bg-btn bg-btn--primary" @click="load">Try again</button>
    </StateMessage>

    <template v-else>
      <section v-if="showcase.length" class="bg-wrap space-y-7">
        <h2 class="bg-title">pick a pop</h2>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 auto-rows-[170px] sm:auto-rows-[248px]">
          <CollectionTile v-for="(c, i) in showcase" :key="c.id" :collection="c" :index="i" :large="i === 0" :class="i === 0 ? 'col-span-2 row-span-2' : ''" />
        </div>
      </section>

      <section class="bg-wrap space-y-7">
        <div class="flex items-end justify-between gap-4">
          <h2 class="bg-title">fresh this week</h2>
          <router-link to="/shop" class="bg-btn bg-btn--sm shrink-0">View all</router-link>
        </div>
        <ProductGrid :products="products.slice(0, 8)" :loading="loading" />
        <p v-if="!loading && !products.length" class="bg-card p-10 text-center bg-soft">No products yet. Publish products with status "active" to see them here.</p>
      </section>

      <section v-if="STORE_CONFIG.promo" class="bg-wrap">
        <div class="bg-blob--lg relative overflow-hidden p-8 sm:p-14 grid sm:grid-cols-2 items-center gap-6" style="background: linear-gradient(135deg, #ffe14a, #ff9a3d, #ff4fa3); color: #17261d">
          <div class="space-y-5">
            <h2 class="font-deco font-normal leading-[0.95] text-[clamp(44px,7vw,92px)]">{{ STORE_CONFIG.promo.title }}</h2>
            <p class="text-lg">{{ STORE_CONFIG.promo.text }}</p>
            <div class="inline-flex items-center gap-4 rounded-full py-2 pr-2 pl-6" style="background: #fcfff2; border: 1.5px dashed #17261d">
              <strong class="text-lg">{{ STORE_CONFIG.promo.code }}</strong>
              <button type="button" class="bg-btn bg-btn--sm" style="background: #17261d; color: #fcfff2" @click="copyCode(STORE_CONFIG.promo!.code)">
                {{ copied ? 'Code copied' : 'Copy code' }}
              </button>
            </div>
          </div>
          <div class="bg-float relative! aspect-square w-full max-w-80 mx-auto">
            <span class="bg-film inset-0"></span>
            <img :src="STORE_CONFIG.promo.art" alt="" />
          </div>
        </div>
      </section>

      <section class="bg-wrap grid md:grid-cols-3 gap-4 sm:gap-6">
        <div v-for="(perk, i) in STORE_CONFIG.perks" :key="perk.title" class="bg-card p-8 space-y-3">
          <span class="block w-11 h-11 rounded-full" :style="{ background: ['var(--color-primary)', 'var(--color-candy-pink)', 'var(--color-candy-soda)'][i % 3] }"></span>
          <h3 class="text-xl">{{ perk.title }}</h3>
          <p class="text-sm bg-soft">{{ perk.text }}</p>
        </div>
      </section>
    </template>
  </div>
</template>
