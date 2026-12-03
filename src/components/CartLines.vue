<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { api, cart, formatCents, removeCartItem, resolveMediaUrl, updateCartItemQty, type CartItemView, type ProductDetail } from '../lib/api'
import { closeOverlay } from '../lib/ui'
import QtyStepper from './QtyStepper.vue'

const error = ref('')
const images = reactive<Record<string, string>>({})

// Cart lines carry no image, so it is read from the product (variant photo first).
watch(
  () => cart.value?.items ?? [],
  (items) => {
    for (const item of items) {
      if (item.variant_id in images) continue
      images[item.variant_id] = ''
      api<ProductDetail>(`/api/v1/storefront/products/${item.product_slug}`)
        .then((p) => {
          const variant = p.variants.find((v) => v.id === item.variant_id)
          images[item.variant_id] = resolveMediaUrl(variant?.image_url || p.images[0]?.url)
        })
        .catch(() => delete images[item.variant_id])
    }
  },
  { immediate: true },
)

async function run(action: () => Promise<unknown>) {
  error.value = ''
  try {
    await action()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not update your bag'
  }
}

const setQty = (item: CartItemView, qty: number) => run(() => updateCartItemQty(item.id, qty))
</script>

<template>
  <div>
    <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
    <ul class="list-none p-0">
      <li v-for="item in cart?.items" :key="item.id" class="flex gap-4 py-4" style="border-bottom: 1px solid var(--color-hairline)">
        <div class="bg-photo w-20 h-20 shrink-0 rounded-3xl">
          <img v-if="images[item.variant_id]" :src="images[item.variant_id]" alt="" />
        </div>
        <div class="flex-1 min-w-0 space-y-1">
          <router-link :to="`/p/${item.product_slug}`" class="block text-sm font-bold no-underline" style="color: var(--color-ink)" @click="closeOverlay">
            {{ item.product_title }}
          </router-link>
          <p class="text-xs bg-soft">{{ item.variant_title }}</p>
          <div class="flex flex-wrap items-center gap-3">
            <QtyStepper small :quantity="item.quantity" :max="item.available_stock" @change="setQty(item, $event)" />
            <button type="button" class="bg-link-btn" style="color: var(--color-candy-pink)" @click="run(() => removeCartItem(item.id))">Remove</button>
          </div>
        </div>
        <span class="bg-price text-sm whitespace-nowrap">{{ formatCents(item.line_total_cents) }}</span>
      </li>
    </ul>
  </div>
</template>
