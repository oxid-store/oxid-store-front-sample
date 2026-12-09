<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { api, formatCents, formatDate, type OrderDetail } from '../../lib/api'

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

const SHIPMENT: Record<string, string> = { preparing: 'Being prepared', shipped: 'On its way', delivered: 'Delivered', failed: 'Delivery problem' }
const RETURN: Record<string, string> = { requested: 'Waiting for the store', approved: 'Approved', rejected: 'Declined', received: 'Received by the store', canceled: 'Canceled' }

const props = defineProps<{ order: OrderDetail }>()

const data = ref<AfterSales | null>(null)
const asking = ref(false)
const busy = ref(false)
const error = ref('')
const reason = ref('')
const quantities = reactive<Record<string, number>>({})

/** Units that are not in another return yet. */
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

async function load() {
  try {
    data.value = await api<AfterSales>(`/api/v1/storefront/orders/${props.order.id}/after-sales`)
  } catch {
    // The order page is still useful without this part.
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
    error.value = 'Could not finish. Reload the page and try again.'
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
  <section v-if="data?.shipments.length" class="bg-card p-6 space-y-3 text-sm">
    <h2 class="text-lg font-bold">Tracking</h2>
    <div v-for="s in data.shipments" :key="s.id" class="flex flex-wrap items-center justify-between gap-3">
      <p>
        {{ s.carrier }}
        <span v-if="s.tracking_code" class="select-all font-bold"> {{ s.tracking_code }}</span>
      </p>
      <p class="flex items-center gap-3">
        <span class="font-bold">{{ SHIPMENT[s.status] ?? s.status }}</span>
        <a v-if="s.tracking_url" :href="s.tracking_url" target="_blank" rel="noopener noreferrer" class="underline">Track it</a>
      </p>
    </div>
  </section>

  <section v-if="data && (data.returns.length || refunds.length || (order.status === 'delivered' && returnable.length))" class="bg-card p-6 space-y-4 text-sm">
    <h2 class="text-lg font-bold">Returns and refunds</h2>

    <div v-for="r in data.returns" :key="r.id" class="space-y-1 pb-3" style="border-bottom: 1px solid var(--color-hairline)">
      <div class="flex flex-wrap justify-between gap-3">
        <span class="bg-soft">{{ r.items.map((i) => `${i.quantity} × ${i.title}`).join(', ') }}</span>
        <span class="font-bold">{{ RETURN[r.status] ?? r.status }}</span>
      </div>
      <p class="text-xs bg-soft">Asked on {{ formatDate(r.created_at) }}</p>
      <p v-if="r.store_note">{{ r.store_note }}</p>
      <p v-if="r.return_code">Return code: <span class="font-bold select-all">{{ r.return_code }}</span></p>
      <a v-if="r.return_url" :href="r.return_url" target="_blank" rel="noopener noreferrer" class="underline">Shipping instructions</a>
      <button v-if="r.status === 'requested'" type="button" class="block underline bg-soft cursor-pointer" :disabled="busy" @click="send(`/api/v1/storefront/returns/${r.id}/cancel`)">Cancel this return</button>
    </div>

    <p v-for="r in refunds" :key="r.id" class="flex justify-between gap-3">
      <span class="bg-soft">{{ r.status === 'completed' ? 'Refund done' : 'Refund in progress' }}</span>
      <span class="bg-price">{{ formatCents(r.amount_cents) }}</span>
    </p>

    <template v-if="order.status === 'delivered' && returnable.length">
      <button v-if="!asking" type="button" class="bg-btn" @click="asking = true">Ask for a return</button>
      <form v-else class="space-y-3" @submit.prevent="submit">
        <label v-for="item in returnable" :key="item.id" class="flex items-center justify-between gap-3">
          <span class="bg-soft">{{ item.title }}</span>
          <select v-model.number="quantities[item.id]" class="bg-field w-auto!" :aria-label="`How many ${item.title} to return`">
            <option :value="undefined">0</option>
            <option v-for="n in item.left" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <textarea v-model="reason" class="bg-field" required rows="3" maxlength="1000" aria-label="Reason" placeholder="Why do you want to return it?"></textarea>
        <div class="flex gap-3">
          <button type="submit" class="bg-btn bg-btn--primary" :disabled="busy">{{ busy ? 'Sending' : 'Send the request' }}</button>
          <button type="button" class="bg-btn" @click="asking = false">Go back</button>
        </div>
      </form>
    </template>

    <p v-if="error" class="bg-card bg-error p-3" role="alert">{{ error }}</p>
  </section>
</template>
