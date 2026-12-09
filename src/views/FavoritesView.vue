<script setup lang="ts">
import { ref, watch } from 'vue'
import { getProduct } from '../lib/catalog'
import type { ProductDetail } from '../lib/api'
import { favorites } from '../lib/saved'
import ProductGrid from '../components/ProductGrid.vue'
import StateMessage from '../components/StateMessage.vue'

const products = ref<ProductDetail[]>([])
const loading = ref(true)

// A product that was removed from the store just drops out of the list.
watch(
  favorites,
  async (slugs) => {
    const found = await Promise.all(slugs.map((slug) => getProduct(slug).catch(() => null)))
    products.value = found.filter((p): p is ProductDetail => p !== null)
    loading.value = false
  },
  { immediate: true },
)
</script>

<template>
  <div class="bg-wrap space-y-7">
    <div>
      <h1 class="bg-title">favourites</h1>
      <p class="text-sm bg-soft">Saved in this browser.</p>
    </div>
    <ProductGrid v-if="loading || products.length" :products="products" :loading="loading" :skeletons="favorites.length || 4" />
    <StateMessage v-else big="♡" title="nothing saved yet" text="Tap the heart on a product to keep it here.">
      <router-link to="/shop" class="bg-btn bg-btn--primary">Browse the shop</router-link>
    </StateMessage>
  </div>
</template>
