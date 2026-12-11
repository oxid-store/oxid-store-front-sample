<script setup lang="ts">
import { computed } from 'vue'
import { formatCents, type ProductDetail } from '../lib/api'
import FavoriteButton from './FavoriteButton.vue'
import { cheapestVariant, coverImage, isSoldOut, onSale } from '../lib/catalog'

const props = defineProps<{ product: ProductDetail }>()
const variant = computed(() => cheapestVariant(props.product))
const soldOut = computed(() => isSoldOut(props.product))
const cover = computed(() => coverImage(props.product))
</script>

<template>
  <router-link :to="`/p/${product.slug}`" class="bg-card bg-card--lift group flex flex-col gap-3 p-2.5 sm:p-3 no-underline">
    <div class="bg-photo bg-blob">
      <img v-if="cover" :src="cover" :alt="product.title" loading="lazy" />
      <span v-else class="absolute inset-0 grid place-items-center font-deco text-4xl opacity-30" lang="ko">방울</span>
      <span class="absolute top-2 right-2 z-10"><FavoriteButton :slug="product.slug" :title="product.title" /></span>
      <span v-if="soldOut && !product.price_on_request && !product.subscription_only" class="bg-badge bg-badge--out">Sold out</span>
      <span v-else-if="!product.price_on_request && !product.subscription_only && onSale(variant)" class="bg-badge">Sale</span>
    </div>
    <div class="px-2 pb-2">
      <p class="text-xs bg-soft">{{ product.collections?.[0]?.name || product.brand }}</p>
      <h3 class="text-sm sm:text-[17px] font-bold leading-snug" style="color: var(--color-ink)">{{ product.title }}</h3>
      <p v-if="product.subscription_only" class="bg-price text-base sm:text-lg">By subscription</p>
      <p v-else-if="product.price_on_request" class="text-sm bg-soft">Price on request</p>
      <p v-else-if="variant" class="flex flex-wrap items-baseline gap-2">
        <span class="bg-price text-base sm:text-lg">{{ formatCents(variant.price_cents) }}</span>
        <s v-if="onSale(variant)" class="text-xs bg-soft">{{ formatCents(variant.compare_at_price_cents!) }}</s>
      </p>
    </div>
  </router-link>
</template>
