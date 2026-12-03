<script setup lang="ts">
import type { ProductDetail } from '../lib/api'
import ProductCard from './ProductCard.vue'

defineProps<{ products: ProductDetail[]; loading?: boolean; skeletons?: number }>()
</script>

<template>
  <div class="bg-grid">
    <template v-if="loading">
      <div v-for="n in skeletons ?? 8" :key="n" class="bg-card p-3 space-y-3" aria-hidden="true">
        <div class="bg-skeleton bg-blob aspect-square"></div>
        <div class="bg-skeleton h-3 w-1/3"></div>
        <div class="bg-skeleton h-4 w-2/3"></div>
        <div class="bg-skeleton h-4 w-1/4"></div>
      </div>
    </template>
    <ProductCard v-for="p in loading ? [] : products" :key="p.id" :product="p" />
  </div>
</template>
