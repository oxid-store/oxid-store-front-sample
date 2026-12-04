<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { api, formatCents, storeSettings, type OrderDetail } from '../lib/api'

interface Shipment {
  id: string
  carrier: string
  tracking_code: string | null
  tracking_url: string | null
  status: string
}

interface ReturnRequest {
  id: string
  status: string
  store_note: string | null
  return_code: string | null
  return_url: string | null
  created_at: string
  items: { order_item_id: string; title: string; quantity: number }[]
}

interface AfterSales {
  shipments: Shipment[]
  returns: ReturnRequest[]
  refunds: { id: string; amount_cents: number; status: string }[]
}

const SHIPMENT: Record<string, string> = { preparing: 'Preparing', shipped: 'On the way', delivered: 'Delivered', failed: 'Delivery problem' }
const RETURN: Record<string, string> = { requested: 'Waiting for the store', approved: 'Approved', rejected: 'Declined', received: 'Received by the store', canceled: 'Canceled' }

const props = defineProps<{ order: OrderDetail }>()

const data = ref<AfterSales | null>(null)
const asking = ref(false)
const busy = ref(false)
const error = ref('')
const reason = ref('')
const quantities = reactive<Record<string, number>>({})

/** Units that are not already part of another return. */
const returnable = computed(() =>
  props.order.items
    .map((item) => {
      const taken = (data.value?.returns ?? [])
        .filter((r) => r.status !== 'rejected' && r.status !== 'canceled')
        .flatMap((r) => r.items)
        .filter((i) => i.order_item_id === item.id)
        .reduce((sum, i) => sum + i.quantity, 0)
      return { id: item.id, title: item.title_snapshot, left: item.quantity - taken }
    })
    .filter((item) => item.left > 0),
)

const refunds = computed(() => data.value?.refunds.filter((r) => r.status !== 'failed') ?? [])

const date = (iso: string) => new Date(iso).toLocaleDateString(storeSettings.value?.default_locale, { day: 'numeric', month: 'long', year: 'numeric' })

async function load() {
  try {
    data.value = await api<AfterSales>(`/api/v1/storefront/orders/${props.order.id}/after-sales`)
  } catch {
    // The order stays readable without this part.
  }
}

async function send(path: string, body?: unknown) {
  busy.value = true
  error.value = ''
  try {
    await api(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined })
    await load()
    return true
  } catch {
    error.value = 'That did not work. Reload the page and try again.'
    return false
  } finally {
    busy.value = false
  }
}

async function submit() {
  const items = returnable.value
    .map((item) => ({ order_item_id: item.id, quantity: Number(quantities[item.id] ?? 0) }))
    .filter((item) => item.quantity > 0)
  if (!items.length) {
    error.value = 'Choose at least one item.'
    return
  }
  if (await send(`/api/v1/storefront/orders/${props.order.id}/returns`, { reason: reason.value, items })) {
    asking.value = false
    reason.value = ''
    for (const key of Object.keys(quantities)) delete quantities[key]
  }
}

watch(() => props.order.status, load)
onMounted(load)
</script>

<template>
  <div v-if="data?.shipments.length" class="space-y-2 pt-3" style="border-top: 1px solid var(--color-hairline)">
    <h3 class="font-bold">Tracking</h3>
    <div v-for="s in data.shipments" :key="s.id" class="flex flex-wrap justify-between gap-3">
      <span class="bg-soft">{{ s.carrier }} <code v-if="s.tracking_code" class="select-all">{{ s.tracking_code }}</code></span>
      <span class="flex gap-3">
        <strong>{{ SHIPMENT[s.status] ?? s.status }}</strong>
        <a v-if="s.tracking_url" :href="s.tracking_url" target="_blank" rel="noopener noreferrer" class="underline">Track it</a>
      </span>
    </div>
  </div>

  <div v-if="data && (data.returns.length || refunds.length || (order.status === 'delivered' && returnable.length))" class="space-y-3 pt-3" style="border-top: 1px solid var(--color-hairline)">
    <h3 class="font-bold">Returns and refunds</h3>

    <div v-for="r in data.returns" :key="r.id" class="space-y-1">
      <div class="flex flex-wrap justify-between gap-3">
        <span class="bg-soft">{{ r.items.map((i) => `${i.quantity} × ${i.title}`).join(', ') }}</span>
        <strong>{{ RETURN[r.status] ?? r.status }}</strong>
      </div>
      <p class="text-xs bg-soft">Requested on {{ date(r.created_at) }}</p>
      <p v-if="r.store_note">{{ r.store_note }}</p>
      <p v-if="r.return_code">Return code: <code class="select-all">{{ r.return_code }}</code></p>
      <a v-if="r.return_url" :href="r.return_url" target="_blank" rel="noopener noreferrer" class="underline">Shipping instructions</a>
      <button v-if="r.status === 'requested'" type="button" :disabled="busy" class="block underline bg-soft cursor-pointer" @click="send(`/api/v1/storefront/returns/${r.id}/cancel`)">Cancel this return</button>
    </div>

    <p v-for="r in refunds" :key="r.id" class="flex justify-between gap-4">
      <span class="bg-soft">{{ r.status === 'completed' ? 'Refunded' : 'Refund in progress' }}</span>
      <span>{{ formatCents(r.amount_cents) }}</span>
    </p>

    <template v-if="order.status === 'delivered' && returnable.length">
      <button v-if="!asking" type="button" class="bg-btn bg-btn--sm" @click="asking = true">Return items</button>
      <form v-else class="space-y-3 max-w-md" @submit.prevent="submit">
        <label v-for="item in returnable" :key="item.id" class="flex items-center justify-between gap-3">
          <span>{{ item.title }}</span>
          <select v-model.number="quantities[item.id]" class="bg-field" style="width: 6rem">
            <option :value="undefined">0</option>
            <option v-for="n in item.left" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <textarea v-model="reason" class="bg-field" required rows="3" maxlength="1000" aria-label="Reason" placeholder="Why are you returning it?"></textarea>
        <div class="flex gap-3 items-center">
          <button type="submit" class="bg-btn bg-btn--primary bg-btn--sm" :disabled="busy">{{ busy ? 'Sending' : 'Request return' }}</button>
          <button type="button" class="underline bg-soft cursor-pointer" @click="asking = false">Back</button>
        </div>
      </form>
    </template>

    <p v-if="error" class="bg-card bg-error p-4" role="alert">{{ error }}</p>
  </div>
</template>
