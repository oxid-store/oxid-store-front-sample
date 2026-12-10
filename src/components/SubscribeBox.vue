<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, customer, formatCents, type PaymentMethod } from '../lib/api'
import { notify } from '../lib/ui'

interface Plan {
  id: string
  name: string
  variant_id: string
  price_cents: number
  billing_interval: 'week' | 'month' | 'year'
}

const props = defineProps<{ variantIds: string[]; only?: boolean }>()
const router = useRouter()
const plans = ref<Plan[]>([])
const loaded = ref(false)
const busy = ref('')
const error = ref('')

const mine = computed(() => plans.value.filter((p) => props.variantIds.includes(p.variant_id)))

onMounted(async () => {
  try {
    plans.value = await api<Plan[]>('/api/v1/storefront/subscription-plans')
  } catch {
    plans.value = []
  } finally {
    loaded.value = true
  }
})

async function subscribe(plan: Plan) {
  error.value = ''
  busy.value = plan.id
  try {
    const methods = await api<PaymentMethod[]>('/api/v1/storefront/payment-methods')
    const started = await api<{ order_id: string }>('/api/v1/storefront/subscriptions', {
      method: 'POST',
      body: JSON.stringify({ plan_id: plan.id, payment_plugin_id: methods[0]?.slug ?? null }),
    })
    notify('Subscription created', 'Pay the order to activate it.')
    router.push(`/orders/${started.order_id}`)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not subscribe'
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <p v-if="only && loaded && !mine.length" class="bg-card p-5 text-sm bg-soft">Sold by subscription only. No plan is on sale right now.</p>
  <section v-if="mine.length" class="bg-card p-5 space-y-3">
    <h2 class="font-bold">Subscribe and save the trip</h2>
    <div v-for="p in mine" :key="p.id" class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="font-bold text-sm">{{ p.name }}</p>
        <p class="text-xs bg-soft">{{ formatCents(p.price_cents) }} every {{ p.billing_interval }}</p>
      </div>
      <button v-if="customer" type="button" class="bg-btn bg-btn--primary bg-btn--sm" :disabled="busy === p.id" @click="subscribe(p)">{{ busy === p.id ? 'Subscribing' : 'Subscribe' }}</button>
      <router-link v-else to="/account" class="bg-btn bg-btn--sm">Sign in to subscribe</router-link>
    </div>
    <p v-if="error" class="text-sm" style="color: var(--color-candy-pink)" role="alert">{{ error }}</p>
  </section>
</template>
