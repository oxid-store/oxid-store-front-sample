<script setup lang="ts">
import { computed, ref } from 'vue'
import { applyCoupon, cart, formatCents, removeCoupon } from '../lib/api'

const props = defineProps<{ shippingCents?: number | null; installmentFeeCents?: number }>()
const code = ref('')
const busy = ref(false)
const error = ref('')

const total = computed(() => (cart.value?.total_cents ?? cart.value?.subtotal_cents ?? 0) + (props.shippingCents ?? 0) + (props.installmentFeeCents ?? 0))

async function run(action: () => Promise<unknown>) {
  busy.value = true
  error.value = ''
  try {
    await action()
    code.value = ''
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'That coupon could not be applied'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div v-if="cart" class="space-y-3 text-sm">
    <div v-if="cart.discount_code" class="flex items-center justify-between gap-3 rounded-full px-5 py-2.5" style="border: 1.5px dashed var(--color-primary)">
      <strong>{{ cart.discount_code }} applied</strong>
      <button type="button" class="bg-link-btn" style="color: var(--color-candy-pink)" :disabled="busy" @click="run(removeCoupon)">Remove</button>
    </div>
    <form v-else class="flex gap-2" @submit.prevent="code.trim() && run(() => applyCoupon(code))">
      <input v-model="code" class="bg-field uppercase" placeholder="Coupon code" aria-label="Coupon code" />
      <button type="submit" class="bg-btn shrink-0" :disabled="busy">Apply</button>
    </form>
    <p v-if="error" class="" style="color: var(--color-candy-pink)" role="alert">{{ error }}</p>

    <div class="flex justify-between"><span class="bg-soft">Subtotal</span><strong>{{ formatCents(cart.subtotal_cents) }}</strong></div>
    <div v-if="cart.discount_cents" class="flex justify-between">
      <span class="bg-soft">Discount</span><strong class="bg-price">−{{ formatCents(cart.discount_cents) }}</strong>
    </div>
    <div v-if="shippingCents != null" class="flex justify-between"><span class="bg-soft">Shipping</span><strong>{{ formatCents(shippingCents) }}</strong></div>
    <div v-if="installmentFeeCents" class="flex justify-between"><span class="bg-soft">Installment fee</span><strong>{{ formatCents(installmentFeeCents) }}</strong></div>
    <div class="flex justify-between items-baseline text-lg font-bold pt-3" style="border-top: 1px solid var(--color-hairline)">
      <span>Total</span><span class="bg-price text-2xl">{{ formatCents(total) }}</span>
    </div>
  </div>
</template>
