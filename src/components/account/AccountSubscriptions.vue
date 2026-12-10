<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api, formatCents, formatDate } from '../../lib/api'
import { notify } from '../../lib/ui'

interface Sub {
  id: string
  plan_name: string
  status: string
  price_cents: number
  billing_interval: 'week' | 'month' | 'year'
  current_period_end: string
  cancel_at_period_end: boolean
  open_order_id: string | null
  auto_charge: boolean
}

const subs = ref<Sub[]>([])
const loading = ref(true)
const error = ref('')
const EVERY = { week: 'week', month: 'month', year: 'year' }
const STATUS: Record<string, string> = {
  pending: 'Waiting for the first payment',
  active: 'Active',
  past_due: 'Payment is late',
  paused: 'Paused',
  canceled: 'Canceled',
}

async function load() {
  try {
    subs.value = await api<Sub[]>('/api/v1/storefront/subscriptions')
  } finally {
    loading.value = false
  }
}

async function act(sub: Sub, action: string, done: string) {
  error.value = ''
  try {
    await api(`/api/v1/storefront/subscriptions/${sub.id}`, { method: 'POST', body: JSON.stringify({ action }) })
    notify(done)
    await load()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not update the subscription'
  }
}

onMounted(load)
</script>

<template>
  <section class="bg-card p-6 space-y-4">
    <h2 class="text-lg font-bold">My subscriptions</h2>
    <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
    <p v-if="loading" class="text-sm bg-soft">Loading</p>
    <p v-else-if="!subs.length" class="text-sm bg-soft">You have no subscriptions yet.</p>
    <div v-for="s in subs" :key="s.id" class="rounded-3xl p-4 space-y-2" style="background: var(--color-canvas)">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <strong>{{ s.plan_name }}</strong>
        <span class="bg-pill">{{ STATUS[s.status] ?? s.status }}</span>
      </div>
      <p class="text-sm bg-soft">
        {{ formatCents(s.price_cents) }} every {{ EVERY[s.billing_interval] }}
        <template v-if="s.status === 'active' || s.status === 'past_due'">
          , {{ s.cancel_at_period_end ? 'ends on' : 'next charge on' }} {{ formatDate(s.current_period_end) }}
        </template>
        <template v-if="s.auto_charge">, charged to your saved card</template>
      </p>
      <div v-if="s.status !== 'canceled'" class="flex flex-wrap gap-2">
        <router-link v-if="s.open_order_id" :to="`/orders/${s.open_order_id}`" class="bg-btn bg-btn--primary bg-btn--sm">Pay now</router-link>
        <button v-if="s.status === 'active' && !s.cancel_at_period_end" type="button" class="bg-btn bg-btn--sm" @click="act(s, 'pause', 'Subscription paused')">Pause</button>
        <button v-if="s.status === 'paused'" type="button" class="bg-btn bg-btn--sm" @click="act(s, 'resume', 'Subscription resumed')">Resume</button>
        <button v-if="s.cancel_at_period_end" type="button" class="bg-btn bg-btn--sm" @click="act(s, 'keep_subscription', 'Cancellation undone')">Keep subscription</button>
        <button v-else-if="s.status !== 'pending'" type="button" class="bg-btn bg-btn--sm" @click="act(s, 'cancel_at_period_end', 'The subscription ends with this period')">Cancel at the end of the period</button>
      </div>
    </div>
  </section>
</template>
