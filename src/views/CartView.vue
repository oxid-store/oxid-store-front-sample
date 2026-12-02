<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  applyCoupon,
  cart,
  ensureCart,
  formatCents,
  removeCartItem,
  removeCoupon,
  updateCartItemQty,
} from '../lib/api'

const couponCode = ref('')
const applyingCoupon = ref(false)
const couponFeedback = ref('')
const error = ref('')

async function changeQty(itemId: string, qty: number) {
  error.value = ''
  try {
    await updateCartItemQty(itemId, qty)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to update quantity'
  }
}

async function handleRemove(itemId: string) {
  error.value = ''
  try {
    await removeCartItem(itemId)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to remove item'
  }
}

async function handleApplyCoupon() {
  if (!couponCode.value.trim()) return
  applyingCoupon.value = true
  error.value = ''
  couponFeedback.value = ''
  try {
    await applyCoupon(couponCode.value)
    couponFeedback.value = `Coupon ${couponCode.value.toUpperCase()} applied!`
    couponCode.value = ''
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Invalid coupon'
  } finally {
    applyingCoupon.value = false
  }
}

async function handleRemoveCoupon() {
  error.value = ''
  couponFeedback.value = ''
  try {
    await removeCoupon()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not remove coupon'
  }
}

onMounted(() => {
  ensureCart().catch(() => {})
})
</script>

<template>
  <div class="space-y-8">
    <div class="flex items-center justify-between gap-4">
      <h1 class="text-3xl sm:text-4xl font-bold" style="color: var(--color-ink)">Your Bag</h1>
      <router-link to="/" class="bg-btn bg-btn--sm">Continue Shopping</router-link>
    </div>

    <div
      v-if="error"
      class="bg-card p-4 text-sm font-mono-bangul"
      style="border-color: var(--color-candy-pink); color: var(--color-candy-pink)"
    >
      {{ error }}
    </div>

    <div v-if="!cart || !cart.items.length" class="bg-card p-12 text-center space-y-5">
      <div class="bg-bubble mx-auto" style="--size: 76px">
        <span class="font-deco text-xl" style="color: var(--color-on-primary)" lang="ko">텅</span>
      </div>
      <p class="text-lg font-bold" style="color: var(--color-ink)">Your bag is empty.</p>
      <router-link to="/" class="bg-btn bg-btn--primary">Browse Products</router-link>
    </div>

    <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <!-- Items -->
      <div class="lg:col-span-8 space-y-4">
        <div
          v-for="item in cart.items"
          :key="item.id"
          class="bg-card p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div class="space-y-1">
            <router-link
              :to="`/p/${item.product_slug}`"
              class="text-base font-bold no-underline hover:underline"
              style="color: var(--color-ink)"
            >
              {{ item.product_title }}
            </router-link>
            <p class="text-xs font-mono-bangul" style="color: var(--color-ink-soft)">
              {{ item.variant_title }} · SKU {{ item.sku }} · {{ formatCents(item.unit_price_cents) }} each
            </p>
          </div>

          <div class="flex items-center gap-4">
            <div
              class="inline-flex items-center rounded-full px-1.5 py-0.5"
              style="border: 1.5px solid var(--color-line); background: var(--color-canvas)"
            >
              <button
                type="button"
                class="w-8 h-8 rounded-full font-bold cursor-pointer"
                @click="changeQty(item.id, item.quantity - 1)"
              >
                −
              </button>
              <span class="w-8 text-center font-mono-bangul text-sm font-bold">{{ item.quantity }}</span>
              <button
                type="button"
                class="w-8 h-8 rounded-full font-bold cursor-pointer"
                :disabled="item.quantity >= item.available_stock"
                @click="changeQty(item.id, item.quantity + 1)"
              >
                +
              </button>
            </div>

            <span class="font-mono-bangul font-bold min-w-20 text-right" style="color: var(--color-primary)">
              {{ formatCents(item.line_total_cents) }}
            </span>

            <button
              type="button"
              class="text-xs font-mono-bangul cursor-pointer opacity-70 hover:opacity-100"
              style="color: var(--color-candy-pink)"
              @click="handleRemove(item.id)"
            >
              Remove
            </button>
          </div>
        </div>
      </div>

      <!-- Summary + Coupon -->
      <aside class="lg:col-span-4 bg-card p-6 sm:p-7 space-y-6">
        <h2 class="text-lg font-bold" style="color: var(--color-ink)">Order Summary</h2>

        <!-- Coupon Form -->
        <div class="space-y-2">
          <div v-if="cart.discount_code" class="flex items-center justify-between gap-2 px-4 py-2.5 rounded-full" style="background: color-mix(in srgb, var(--color-primary) 18%, transparent)">
            <span class="font-mono-bangul text-xs font-bold">
              COUPON: {{ cart.discount_code }}
            </span>
            <button
              type="button"
              class="text-xs font-bold cursor-pointer underline"
              @click="handleRemoveCoupon"
            >
              Remove
            </button>
          </div>
          <form v-else class="flex gap-2" @submit.prevent="handleApplyCoupon">
            <input
              v-model="couponCode"
              type="text"
              placeholder="Coupon code"
              class="bg-field py-2.5! px-4! text-sm! font-mono-bangul uppercase"
            />
            <button
              type="submit"
              class="bg-btn bg-btn--sm shrink-0"
              :disabled="applyingCoupon"
            >
              {{ applyingCoupon ? '...' : 'Apply' }}
            </button>
          </form>
          <p v-if="couponFeedback" class="text-xs font-bold" style="color: var(--color-primary)">
            {{ couponFeedback }}
          </p>
        </div>

        <div class="space-y-2.5 text-sm pt-2" style="border-top: 1px solid var(--color-hairline)">
          <div class="flex justify-between">
            <span style="color: var(--color-ink-soft)">Subtotal</span>
            <span class="font-mono-bangul">{{ formatCents(cart.subtotal_cents) }}</span>
          </div>
          <div v-if="cart.discount_cents && cart.discount_cents > 0" class="flex justify-between">
            <span style="color: var(--color-primary)">Discount</span>
            <span class="font-mono-bangul" style="color: var(--color-primary)">
              −{{ formatCents(cart.discount_cents) }}
            </span>
          </div>
          <div
            class="flex justify-between text-lg font-bold pt-3"
            style="border-top: 1px solid var(--color-hairline)"
          >
            <span>Total</span>
            <span class="font-mono-bangul" style="color: var(--color-primary)">
              {{ formatCents(cart.total_cents ?? cart.subtotal_cents) }}
            </span>
          </div>
        </div>

        <router-link to="/checkout" class="bg-btn bg-btn--primary w-full">
          Proceed to Checkout →
        </router-link>
      </aside>
    </div>
  </div>
</template>
