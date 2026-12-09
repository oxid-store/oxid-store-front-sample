<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api, formatCents, orderAction, type CardInput, type OrderDetail, type PaymentMethod } from '../../lib/api'
import { askConfirm, notify } from '../../lib/ui'
import CardForm from '../CardForm.vue'

const props = defineProps<{ order: OrderDetail }>()
const emit = defineEmits<{ changed: [] }>()

const busy = ref(false)
const error = ref('')
const now = ref(Date.now())
const timer = setInterval(() => (now.value = Date.now()), 1000)
onBeforeUnmount(() => clearInterval(timer))

const secondsLeft = computed(() => {
  const at = props.order.reservation_expires_at
  return at ? Math.max(0, Math.floor((Date.parse(at) - now.value) / 1000)) : null
})
const expired = computed(() => secondsLeft.value === 0)
const countdown = computed(() => {
  const s = secondsLeft.value ?? 0
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
})

/** Whatever the payment plugin put in the payload. Only the keys below are read. */
function text(key: string): string {
  const value = props.order.payment_payload?.[key]
  return typeof value === 'string' ? value : ''
}
const METHODS: Record<string, string> = { pix: 'Pix', boleto: 'Boleto', credit_card: 'Credit card' }
const methodLabel = computed(() => METHODS[text('method')] ?? '')
const code = computed(() => text('copy_paste'))
// The QR code arrives as base64 PNG; only that is accepted, so nothing else can be injected.
const qrImage = computed(() => (/^[A-Za-z0-9+/=]{100,}$/.test(text('qr_code_image')) ? `data:image/png;base64,${text('qr_code_image')}` : ''))
const digitableLine = computed(() => text('digitable_line'))
const notice = computed(() => text('notice'))

// A card paid in the store: shown when the plugin has its own card form on and the order still has
// no charge (the first card failed, or the page was left before paying).
const card = ref<CardInput | null>(null)
const cardFormOn = ref(false)
onMounted(async () => {
  if (props.order.payment_external_id || !props.order.payment_plugin_id) return
  try {
    const list = await api<PaymentMethod[]>('/api/v1/storefront/payment-methods')
    cardFormOn.value = !!list.find((m) => m.slug === props.order.payment_plugin_id)?.card_form
  } catch {
    cardFormOn.value = false
  }
})
const askForCard = computed(() => cardFormOn.value && !props.order.payment_external_id && text('method') === 'credit_card')
// An order without delivery (digital) has no address to give the gateway.
const hasAddress = computed(() => {
  const a = props.order.shipping_address ?? {}
  return typeof a.zip === 'string' && !!a.zip && typeof a.number === 'string' && !!a.number
})
async function payWithCard() {
  if (!card.value) return
  const sent = card.value
  await run(() => orderAction(props.order.id, 'pay', sent), 'Payment created')
  card.value = null
}
const https = (value: string) => (value.startsWith('https://') ? value : '')
const boletoUrl = computed(() => https(text('boleto_url')))
const paymentUrl = computed(() => ['checkout_url', 'payment_url', 'url'].map((k) => https(text(k))).find(Boolean) ?? '')

async function run(action: () => Promise<unknown>, done: string) {
  busy.value = true
  error.value = ''
  try {
    await action()
    notify(done)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not update the order'
  } finally {
    busy.value = false
    emit('changed')
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    notify('Code copied')
  } catch {
    error.value = 'Select the code and copy it by hand.'
  }
}

async function cancel() {
  const ok = await askConfirm({
    title: 'Cancel this order?',
    message: 'The reserved stock is released. If you already paid, do not cancel: the payment is confirmed in a moment.',
    confirmLabel: 'Cancel order',
    cancelLabel: 'Go back',
    danger: true,
  })
  if (ok) run(() => orderAction(props.order.id, 'cancel'), 'Order canceled')
}
</script>

<template>
  <section class="bg-card p-6 space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-sm bg-soft">Waiting for payment{{ methodLabel ? `, ${methodLabel}` : '' }}</p>
        <p class="bg-price text-3xl">{{ formatCents(order.total_cents) }}</p>
      </div>
      <p v-if="secondsLeft !== null && !expired" class="bg-pill">Reserved for {{ countdown }}</p>
    </div>

    <p v-if="expired" class="text-sm bg-soft">The time to pay is over. The order is canceled in a moment, so do not pay the earlier code.</p>

    <template v-else>
      <div v-if="code" class="grid sm:grid-cols-[auto_1fr] gap-6 items-center">
        <img v-if="qrImage" :src="qrImage" alt="Pix QR code" width="176" height="176" class="mx-auto rounded-3xl" />
        <div class="space-y-3 min-w-0">
          <p class="text-sm bg-soft">Open your bank app, choose to pay with Pix and scan the code, or copy the code below.</p>
          <code class="block text-xs break-all select-all rounded-3xl p-4 max-h-24 overflow-auto" style="background: var(--color-canvas)">{{ code }}</code>
          <button type="button" class="bg-btn bg-btn--primary" @click="copy">Copy code</button>
        </div>
      </div>

      <div v-else-if="boletoUrl || digitableLine" class="space-y-3">
        <p class="text-sm bg-soft">Pay the boleto in your bank app with the number below, or open it to print.</p>
        <code v-if="digitableLine" class="block text-xs break-all select-all rounded-3xl p-4" style="background: var(--color-canvas)">{{ digitableLine }}</code>
        <a v-if="boletoUrl" :href="boletoUrl" target="_blank" rel="noopener noreferrer" class="bg-btn bg-btn--primary">Open the boleto</a>
      </div>

      <div v-else-if="paymentUrl" class="space-y-3">
        <p class="text-sm bg-soft">You finish the payment on the payment provider's secure page and come back here.</p>
        <a :href="paymentUrl" target="_blank" rel="noopener noreferrer" class="bg-btn bg-btn--primary">Go to payment</a>
      </div>

      <form v-else-if="askForCard" class="space-y-4 max-w-md" @submit.prevent="payWithCard">
        <p v-if="notice" class="bg-card bg-error p-3 text-sm" role="alert">The payment did not go through: {{ notice }} Check the details or use another card.</p>
        <CardForm v-model="card" :ask-address="!hasAddress" />
        <button type="submit" class="bg-btn bg-btn--primary" :disabled="busy || !card">{{ busy ? 'Processing' : `Pay ${formatCents(order.total_cents)}` }}</button>
      </form>

      <button v-else-if="!order.payment_external_id" type="button" class="bg-btn bg-btn--primary" :disabled="busy" @click="run(() => orderAction(order.id, 'pay'), 'Payment created')">Create the payment</button>
      <p v-else class="text-sm bg-soft">Follow the instructions of the payment method you chose.</p>
    </template>

    <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
    <button type="button" class="text-xs bg-soft underline cursor-pointer" :disabled="busy" @click="cancel">Cancel this order</button>
  </section>
</template>
