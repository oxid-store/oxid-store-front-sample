<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api, formatCents, orderAction, type CardInput, type OrderDetail, type PayInput, type PaymentMethod } from '../../lib/api'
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
const gateway = ref<PaymentMethod | null>(null)
// A subscription's order: it can be created without the way to pay, and its card can be kept.
const isSubscription = ref(false)
const method = ref('')
const payerName = ref(props.order.customer_name ?? '')
const payerDocument = ref('')
const saveCard = ref(true)
onMounted(async () => {
  if (props.order.payment_external_id || !props.order.payment_plugin_id) return
  try {
    const list = await api<PaymentMethod[]>('/api/v1/storefront/payment-methods')
    gateway.value = list.find((m) => m.slug === props.order.payment_plugin_id) ?? null
    method.value = gateway.value?.methods?.[0] ?? ''
  } catch {
    gateway.value = null
  }
  try {
    const subs = await api<{ open_order_id: string | null }[]>('/api/v1/storefront/subscriptions')
    isSubscription.value = subs.some((s) => s.open_order_id === props.order.id)
  } catch {
    isSubscription.value = false
  }
})
const needsPayer = computed(
  () => isSubscription.value && !text('method') && !!(gateway.value?.methods?.length || gateway.value?.requires_document),
)
const chosenMethod = computed(() => (needsPayer.value ? method.value : text('method')))
const askForCard = computed(
  () => !!gateway.value?.card_form && !props.order.payment_external_id && chosenMethod.value === 'credit_card',
)
// An order without delivery (digital) has no address to give the gateway.
const hasAddress = computed(() => {
  const a = props.order.shipping_address ?? {}
  return typeof a.zip === 'string' && !!a.zip && typeof a.number === 'string' && !!a.number
})
async function pay() {
  if (askForCard.value && !card.value) return
  const input: PayInput = {
    ...(needsPayer.value
      ? { payment_method: method.value || undefined, customer_name: payerName.value, customer_document: payerDocument.value }
      : {}),
    ...(askForCard.value ? { card: card.value!, save_card: isSubscription.value && saveCard.value } : {}),
  }
  await run(() => orderAction(props.order.id, 'pay', input), 'Payment created')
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

      <form v-else-if="askForCard || (needsPayer && !order.payment_external_id)" class="space-y-4 max-w-md" @submit.prevent="pay">
        <p v-if="notice" class="bg-card bg-error p-3 text-sm" role="alert">The payment did not go through: {{ notice }} Check the details or use another card.</p>
        <template v-if="needsPayer">
          <fieldset v-if="gateway?.methods?.length" class="flex flex-wrap gap-4 text-sm">
            <legend class="sr-only">Payment method</legend>
            <label v-for="m in gateway.methods" :key="m" class="flex items-center gap-2 cursor-pointer">
              <input v-model="method" type="radio" :value="m" /> {{ METHODS[m] ?? m }}
            </label>
          </fieldset>
          <div v-if="gateway?.requires_document" class="grid sm:grid-cols-2 gap-3">
            <input v-model="payerName" class="bg-field" required maxlength="150" autocomplete="name" aria-label="Payer name" placeholder="Payer name" />
            <input v-model="payerDocument" class="bg-field" required inputmode="numeric" autocomplete="off" aria-label="CPF or CNPJ" placeholder="CPF or CNPJ" />
          </div>
        </template>
        <template v-if="askForCard">
          <CardForm v-model="card" :has-delivery="hasAddress" />
          <label v-if="isSubscription" class="flex items-start gap-2 text-sm cursor-pointer">
            <input v-model="saveCard" type="checkbox" class="mt-1" />
            Charge the next renewals to this card. You can cancel the subscription in your account at any time.
          </label>
        </template>
        <button type="submit" class="bg-btn bg-btn--primary" :disabled="busy || (askForCard && !card)">{{ busy ? 'Processing' : `Pay ${formatCents(order.total_cents)}` }}</button>
      </form>

      <button v-else-if="!order.payment_external_id" type="button" class="bg-btn bg-btn--primary" :disabled="busy" @click="run(() => orderAction(order.id, 'pay'), 'Payment created')">Create the payment</button>
      <p v-else class="text-sm bg-soft">Follow the instructions of the payment method you chose.</p>
    </template>

    <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
    <button type="button" class="text-xs bg-soft underline cursor-pointer" :disabled="busy" @click="cancel">Cancel this order</button>
  </section>
</template>
