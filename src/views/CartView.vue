<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { cart, ensureCart } from '../lib/api'
import CartLines from '../components/CartLines.vue'
import CartSummary from '../components/CartSummary.vue'
import StateMessage from '../components/StateMessage.vue'
import { trackCart } from '../lib/analytics'

const loading = ref(true)
const offline = ref(false)

async function load() {
  loading.value = true
  offline.value = false
  try {
    trackCart('view_cart', await ensureCart())
  } catch {
    offline.value = true
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<template>
  <div class="bg-wrap space-y-7">
    <StateMessage v-if="offline" big="oops" title="we lost the shop" text="The store did not answer. Your bag is saved.">
      <button type="button" class="bg-btn bg-btn--primary" @click="load">Try again</button>
    </StateMessage>
    <div v-else-if="loading" class="bg-skeleton bg-blob h-64"></div>
    <StateMessage v-else-if="!cart?.items.length" big="텅" title="all air so far" text="Your bag is empty. Start with this week's drop.">
      <router-link to="/shop" class="bg-btn bg-btn--primary">Shop the drop</router-link>
    </StateMessage>
    <template v-else>
      <h1 class="bg-title">your bag</h1>
      <div class="grid lg:grid-cols-12 gap-8 items-start">
        <CartLines class="lg:col-span-7 bg-card px-5 sm:px-7 py-2" />
        <aside class="lg:col-span-5 bg-card p-6 sm:p-7 space-y-5">
          <CartSummary />
          <router-link to="/checkout" class="bg-btn bg-btn--primary w-full py-4!">Go to checkout</router-link>
          <router-link to="/shop" class="bg-btn w-full">Continue shopping</router-link>
        </aside>
      </div>
    </template>
  </div>
</template>
