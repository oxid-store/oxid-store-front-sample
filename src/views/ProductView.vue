<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  addToCart,
  api,
  formatCents,
  resolveMediaUrl,
  type ProductDetail,
  type VariantDto,
} from '../lib/api'

const route = useRoute()
const router = useRouter()

const product = ref<ProductDetail | null>(null)
const selectedVariant = ref<VariantDto | null>(null)
const selectedImageUrl = ref<string>('')
const quantity = ref(1)
const loading = ref(true)
const adding = ref(false)
const feedback = ref('')
const error = ref('')

const canAdd = computed(
  () => Boolean(selectedVariant.value && selectedVariant.value.available_stock > 0 && !adding.value),
)

function selectVariant(v: VariantDto) {
  selectedVariant.value = v
  quantity.value = 1
  if (v.image_url) {
    selectedImageUrl.value = resolveMediaUrl(v.image_url)
  } else if (product.value?.images.length) {
    selectedImageUrl.value = resolveMediaUrl(product.value.images[0].url)
  }
}

async function handleAddToCart() {
  if (!selectedVariant.value) return
  adding.value = true
  error.value = ''
  feedback.value = ''
  try {
    await addToCart(selectedVariant.value.id, quantity.value)
    feedback.value = 'Added to your bag!'
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not add item to bag'
  } finally {
    adding.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const slug = String(route.params.slug)
    const p = await api<ProductDetail>(`/api/v1/storefront/products/${slug}`)
    product.value = p
    if (p.images.length) {
      selectedImageUrl.value = resolveMediaUrl(p.images[0].url)
    }
    if (p.variants.length) {
      const firstAvailable = p.variants.find((v) => v.available_stock > 0) || p.variants[0]
      selectVariant(firstAvailable)
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Product not found'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="space-y-8">
    <router-link to="/" class="bg-btn bg-btn--sm">
      ← Back to Shop
    </router-link>

    <div v-if="loading" class="bg-card h-96 animate-pulse opacity-60"></div>

    <div v-else-if="!product" class="bg-card p-10 text-center">
      <p class="font-bold" style="color: var(--color-candy-pink)">{{ error || 'Product not found.' }}</p>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <!-- Left: Product Gallery -->
      <div class="lg:col-span-6 space-y-4">
        <div
          class="bg-card p-3 aspect-square flex items-center justify-center overflow-hidden"
        >
          <img
            v-if="selectedImageUrl"
            :src="selectedImageUrl"
            :alt="product.title"
            class="w-full h-full object-cover rounded-[26px]"
          />
          <span v-else class="font-deco text-6xl opacity-25" lang="ko">방울</span>
        </div>

        <div v-if="product.images.length > 1" class="flex flex-wrap gap-3">
          <button
            v-for="img in product.images"
            :key="img.id"
            type="button"
            class="w-20 h-20 rounded-2xl overflow-hidden cursor-pointer transition-transform hover:scale-105"
            :style="{
              border:
                selectedImageUrl === resolveMediaUrl(img.url)
                  ? '2.5px solid var(--color-primary)'
                  : '1.5px solid var(--color-hairline)',
            }"
            @click="selectedImageUrl = resolveMediaUrl(img.url)"
          >
            <img :src="resolveMediaUrl(img.url)" :alt="product.title" class="w-full h-full object-cover" />
          </button>
        </div>
      </div>

      <!-- Right: Product Info & Variant Selector -->
      <div class="lg:col-span-6 bg-card p-7 sm:p-9 space-y-6">
        <div>
          <p
            v-if="product.brand"
            class="text-xs font-mono-bangul uppercase tracking-widest mb-2"
            style="color: var(--color-ink-soft)"
          >
            {{ product.brand }}
          </p>
          <h1 class="text-3xl font-bold leading-tight" style="color: var(--color-ink)">
            {{ product.title }}
          </h1>
        </div>

        <div v-if="selectedVariant" class="flex items-baseline gap-3">
          <span class="text-3xl font-bold font-mono-bangul" style="color: var(--color-primary)">
            {{ formatCents(selectedVariant.price_cents) }}
          </span>
          <span
            v-if="
              selectedVariant.compare_at_price_cents &&
              selectedVariant.compare_at_price_cents > selectedVariant.price_cents
            "
            class="text-base line-through font-mono-bangul"
            style="color: var(--color-ink-soft)"
          >
            {{ formatCents(selectedVariant.compare_at_price_cents) }}
          </span>
        </div>

        <p
          v-if="product.description"
          class="text-sm leading-relaxed whitespace-pre-line"
          style="color: var(--color-ink-soft)"
        >
          {{ product.description }}
        </p>

        <!-- Variants -->
        <div v-if="product.variants.length" class="space-y-3">
          <div class="flex items-center justify-between text-xs font-mono-bangul uppercase tracking-wider">
            <span style="color: var(--color-ink-soft)">Select Variant</span>
            <span v-if="selectedVariant" style="color: var(--color-ink-soft)">
              SKU: {{ selectedVariant.sku }} ·
              {{
                selectedVariant.available_stock > 0
                  ? `${selectedVariant.available_stock} in stock`
                  : 'Out of stock'
              }}
            </span>
          </div>

          <div class="flex flex-wrap gap-2.5">
            <button
              v-for="v in product.variants"
              :key="v.id"
              type="button"
              class="bg-chip"
              :class="{ 'bg-chip--on': selectedVariant?.id === v.id }"
              :disabled="v.available_stock <= 0"
              @click="selectVariant(v)"
            >
              <span>{{ v.title }}</span>
            </button>
          </div>
        </div>

        <!-- Quantity + Add to Bag -->
        <div class="flex flex-wrap items-center gap-3 pt-2">
          <div
            class="inline-flex items-center rounded-full px-2 py-1"
            style="border: 1.5px solid var(--color-line); background: var(--color-canvas)"
          >
            <button
              type="button"
              class="w-9 h-9 rounded-full font-bold cursor-pointer"
              @click="quantity = Math.max(1, quantity - 1)"
            >
              −
            </button>
            <span class="w-10 text-center font-mono-bangul font-bold">{{ quantity }}</span>
            <button
              type="button"
              class="w-9 h-9 rounded-full font-bold cursor-pointer"
              @click="quantity = Math.min(selectedVariant?.available_stock || 1, quantity + 1)"
            >
              +
            </button>
          </div>

          <button
            type="button"
            class="bg-btn bg-btn--primary flex-1"
            :disabled="!canAdd"
            @click="handleAddToCart"
          >
            {{
              adding
                ? 'Adding...'
                : selectedVariant && selectedVariant.available_stock > 0
                  ? 'Add to Bag'
                  : 'Sold Out'
            }}
          </button>
        </div>

        <div
          v-if="feedback"
          class="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm"
          style="background: color-mix(in srgb, var(--color-primary) 18%, transparent)"
        >
          <span class="font-bold">{{ feedback }}</span>
          <button type="button" class="bg-btn bg-btn--primary bg-btn--sm" @click="router.push('/cart')">
            View Bag →
          </button>
        </div>

        <p v-if="error" class="text-sm font-mono-bangul" style="color: var(--color-candy-pink)">
          {{ error }}
        </p>
      </div>
    </div>
  </div>
</template>
