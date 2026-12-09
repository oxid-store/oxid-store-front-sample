<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { cart, ensureCart, formatCents } from '../lib/api'
import { closeOverlay } from '../lib/ui'
import { STORE_CONFIG } from '../store.config'
import CartLines from './CartLines.vue'
import CartSummary from './CartSummary.vue'
import OverlayShell from './OverlayShell.vue'
import { trackCart } from '../lib/analytics'

const count = computed(() => cart.value?.items_count ?? 0)
const goal = STORE_CONFIG.freeShippingCents
const missing = computed(() => (goal ? Math.max(0, goal - (cart.value?.subtotal_cents ?? 0)) : 0))
onMounted(() => ensureCart().then((c) => trackCart('view_cart', c), () => {}))
</script>

<template>
  <OverlayShell variant="sheet" label="Your bag">
    <div class="min-h-full flex flex-col gap-4 p-5 sm:p-6">
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-deco font-normal text-3xl">your bag<span v-if="count"> ({{ count }})</span></h2>
        <button type="button" class="bg-btn bg-btn--sm" data-autofocus @click="closeOverlay">Close</button>
      </div>

      <template v-if="cart?.items.length">
        <div v-if="goal" class="rounded-3xl p-4 text-sm" style="border: 1.5px solid var(--color-hairline)">
          <p class="mb-2">{{ missing ? `Add ${formatCents(missing)} more for free shipping` : 'You have free shipping' }}</p>
          <progress class="w-full h-2" style="accent-color: var(--color-primary)" :max="goal" :value="goal - missing"></progress>
        </div>
        <CartLines />
        <div class="mt-auto space-y-4">
          <CartSummary />
          <router-link to="/checkout" class="bg-btn bg-btn--primary w-full py-4!" @click="closeOverlay">Go to checkout</router-link>
          <router-link to="/cart" class="block text-center text-xs bg-soft" @click="closeOverlay">Open full bag</router-link>
        </div>
      </template>

      <div v-else class="m-auto text-center space-y-4">
        <div class="relative mx-auto w-44 h-44"><span class="bg-film inset-0"></span></div>
        <h3 class="font-deco font-normal text-3xl">all air so far</h3>
        <p class="bg-soft text-sm">Your bag is empty. Start with this week's drop.</p>
        <router-link to="/shop" class="bg-btn bg-btn--primary" @click="closeOverlay">Shop the drop</router-link>
      </div>
    </div>
  </OverlayShell>
</template>
