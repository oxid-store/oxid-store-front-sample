<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CardForm from '../components/CardForm.vue'
import { api, cart, customer, ensureCart, formatCents, listAddresses, lookupZip, saveAddress, installmentLabel, quoteInstallments, type CardInput, type InstallmentOption, type CustomerAddress, type OrderDetail, type PaymentMethod, type ShippingQuote, type ShippingRate } from '../lib/api'
import CartLines from '../components/CartLines.vue'
import CartSummary from '../components/CartSummary.vue'
import StateMessage from '../components/StateMessage.vue'
import { STORE_CONFIG } from '../store.config'
import { track, trackCart, trackPurchase } from '../lib/analytics'

const router = useRouter()
const methods = ref<PaymentMethod[]>([])
const payment = ref('')
const method = ref('')
const payerName = ref('')
const payerDocument = ref('')
const card = ref<CardInput | null>(null)
const METHOD_LABELS: Record<string, string> = { pix: 'Pix', boleto: 'Boleto', credit_card: 'Credit card' }
const currentPayment = computed(() => methods.value.find((m) => m.slug === payment.value))
const showCardChoice = computed(() => method.value === 'credit_card')
const showCardForm = computed(() => !!currentPayment.value?.card_form && method.value === 'credit_card')
// A plugin with several ways to pay starts on its first one.
watch(currentPayment, (plugin) => (method.value = plugin?.methods?.[0] ?? ''), { immediate: true })

/** CPF and CNPJ with the mask as the customer types; the server checks the digits. */
function maskDocument(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 14)
  if (d.length <= 11) {
    return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2')
  }
  return d
    .replace(/(\d{2})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2')
}
type RateOption = ShippingRate & { plugin_slug: string }
const rates = ref<RateOption[]>([])
const rate = ref<RateOption | null>(null)
const quoting = ref(false)
const loading = ref(true)
const submitting = ref(false)
const copied = ref(false)
const error = ref('')
const order = ref<OrderDetail | null>(null)
let poll: number | undefined

const form = reactive({
  email: customer.value?.email ?? '',
  recipient_name: customer.value?.name ?? '',
  phone: '',
  zip: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
})
const saved = ref<CustomerAddress[]>([])
const savedId = ref('')
const remember = ref(true)

function useAddress(a: CustomerAddress) {
  savedId.value = a.id
  Object.assign(form, {
    recipient_name: a.recipient_name,
    phone: a.phone ?? '',
    zip: a.zip,
    street: a.street,
    number: a.number ?? '',
    complement: a.complement ?? '',
    neighborhood: a.neighborhood ?? '',
    city: a.city,
    state: a.state,
  })
  quoteShipping()
}

// Only when typing: choosing a saved address must not overwrite what the customer changed.
async function onZipInput() {
  savedId.value = ''
  const zip = form.zip.replace(/\D/g, '')
  if (zip.length !== 8) return
  try {
    const found = await lookupZip(zip)
    if (form.zip.replace(/\D/g, '') !== zip) return
    form.street = found.street || form.street
    form.neighborhood = found.neighborhood || form.neighborhood
    form.city = found.city
    form.state = found.state
  } catch {
    // ZIP not found, or no address plugin installed: fill in by hand
  }
}

async function loadSaved() {
  saved.value = []
  if (!customer.value) return
  try {
    saved.value = await listAddresses()
  } catch {
    return // the form still works by hand
  }
  const preferred = saved.value.find((a) => a.is_default)
  if (preferred && !form.zip) useAddress(preferred)
}

const shippingCents = computed(() => rate.value?.price_cents ?? 0)
const baseTotal = computed(() => (cart.value?.total_cents ?? cart.value?.subtotal_cents ?? 0) + shippingCents.value)

// Card installments: the server lists the options; only the chosen number is sent back.
const installmentOptions = ref<InstallmentOption[]>([])
const selectedInstallments = ref(1)
const chosenInstallment = computed(() => installmentOptions.value.find((o) => o.installments === selectedInstallments.value) ?? null)
const showInstallments = computed(() => showCardChoice.value && !!currentPayment.value?.supports_installments && installmentOptions.value.length > 1)
const installmentFeeCents = computed(() => (showInstallments.value ? chosenInstallment.value?.fee_cents ?? 0 : 0))
const total = computed(() => baseTotal.value + installmentFeeCents.value)
watch(
  [showCardChoice, () => currentPayment.value?.supports_installments, baseTotal],
  async ([isCard, supported, amount]) => {
    if (!isCard || !supported || amount <= 0) {
      installmentOptions.value = []
      selectedInstallments.value = 1
      return
    }
    try {
      installmentOptions.value = await quoteInstallments(amount)
    } catch {
      installmentOptions.value = []
    }
    if (!installmentOptions.value.some((o) => o.installments === selectedInstallments.value)) selectedInstallments.value = 1
  },
  { immediate: true },
)
const paid = computed(() => Boolean(order.value && !['pending_payment', 'canceled'].includes(order.value.status)))
const step = computed(() => (!order.value ? 0 : paid.value ? 2 : 1))
const code = computed(() => String(order.value?.payment_payload?.copy_paste ?? ''))
const payload = (key: string) => String(order.value?.payment_payload?.[key] ?? '')
// The QR code arrives as base64 PNG; only that is accepted, so nothing else can be injected.
const qrImage = computed(() => (/^[A-Za-z0-9+/=]{100,}$/.test(payload('qr_code_image')) ? `data:image/png;base64,${payload('qr_code_image')}` : ''))
const digitableLine = computed(() => payload('digitable_line'))
const boletoUrl = computed(() => (payload('boleto_url').startsWith('https://') ? payload('boleto_url') : ''))
const paymentUrl = computed(() => (payload('payment_url').startsWith('https://') ? payload('payment_url') : ''))
const awaitingPayment = computed(() => order.value?.status === 'pending_payment' && Boolean(code.value || digitableLine.value || boletoUrl.value || paymentUrl.value))
const expires = computed(() => {
  const at = order.value?.reservation_expires_at
  return at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
})

async function quoteShipping() {
  if (!form.zip.trim() || !cart.value?.items.length) return
  quoting.value = true
  try {
    const quotes = await api<ShippingQuote[]>('/api/v1/storefront/shipping/rates', {
      method: 'POST',
      body: JSON.stringify({
        // Newer OxidStore releases use the origin ZIP from the store settings instead.
        origin_zip: STORE_CONFIG.shippingOriginZip || undefined,
        dest_zip: form.zip.trim(),
        // Cart lines carry no weight; shipping plugins that need it must look it up by SKU.
        items: cart.value.items.map((i) => ({ sku: i.sku, quantity: i.quantity, weight_grams: 0 })),
      }),
    })
    rates.value = quotes.flatMap((q) => q.rates.map((r) => ({ ...r, plugin_slug: q.plugin_slug })))
    rate.value = rates.value[0] ?? null
  } catch {
    rates.value = []
    rate.value = null
    error.value = 'Could not quote shipping for this ZIP code.'
  } finally {
    quoting.value = false
  }
}

async function submit() {
  if (!cart.value?.items.length) return
  submitting.value = true
  error.value = ''
  try {
    const { email, ...address } = form
    const isNew = Boolean(customer.value) && !savedId.value && remember.value
    const bought = cart.value
    order.value = await api<OrderDetail>('/api/v1/storefront/checkout', {
      method: 'POST',
      body: JSON.stringify({
        cart_id: cart.value.id,
        payment_plugin_id: payment.value || undefined,
        payment_method: method.value || undefined,
        card: showCardForm.value ? card.value : undefined,
        installments: showInstallments.value ? selectedInstallments.value : undefined,
        customer_name: currentPayment.value?.requires_document ? payerName.value : undefined,
        customer_document: currentPayment.value?.requires_document ? payerDocument.value : undefined,
        customer_email: email,
        // The server prices the chosen service itself. `shipping_cents` is only read by
        // OxidStore 0.0.3-alpha and older.
        shipping_service_code: rate.value?.service_code,
        shipping_plugin_slug: rate.value?.plugin_slug,
        shipping_cents: shippingCents.value,
        shipping_address: address,
      }),
    })
    card.value = null
    trackCart('add_shipping_info', bought, { shipping_tier: rate.value?.service_name })
    trackCart('add_payment_info', bought, { payment_type: method.value || payment.value })
    track('order_placed', { transaction_id: order.value.order_number })
    ensureCart().catch(() => {}) // the server empties the bag after an order
    if (isNew) saveAddress({ ...address, label: null, is_default: !saved.value.length }).catch(() => {})
    // A signed-in customer follows and pays on the page of the order.
    if (order.value.customer_id && customer.value) return router.push(`/orders/${order.value.id}`)
    // A guest cannot come back to the order, so the reason a card was refused is shown here.
    const refused = !order.value.payment_external_id && order.value.payment_payload?.notice
    if (refused) error.value = `The payment did not go through: ${String(refused)}`
    window.scrollTo({ top: 0 })
    watchPayment()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Checkout failed. Nothing was charged.'
  } finally {
    submitting.value = false
  }
}

// Order status can only be read by a signed-in customer.
function watchPayment() {
  window.clearInterval(poll)
  if (!customer.value) return
  poll = window.setInterval(async () => {
    if (!order.value || order.value.status !== 'pending_payment') return window.clearInterval(poll)
    try {
      order.value = await api<OrderDetail>(`/api/v1/storefront/orders/${order.value.id}`)
    } catch {
      // keep waiting
    }
  }, 5000)
}

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    copied.value = true
  } catch {
    error.value = 'Select the code and copy it by hand.'
  }
}

watch(() => customer.value?.id, loadSaved)
watch(order, (placed) => placed && trackPurchase(placed))
onMounted(async () => {
  await ensureCart().then((c) => trackCart('begin_checkout', c), () => (error.value = 'Could not load your bag.'))
  // After the bag: choosing a saved address quotes shipping for the items in it.
  loadSaved()
  try {
    methods.value = await api<PaymentMethod[]>('/api/v1/storefront/payment-methods')
    payment.value = methods.value[0]?.slug ?? ''
  } catch {
    error.value = 'Could not load payment methods.'
  }
  loading.value = false
})
onBeforeUnmount(() => window.clearInterval(poll))
</script>

<template>
  <div class="bg-wrap space-y-7">
    <ol v-if="order || cart?.items.length" class="flex gap-5 sm:gap-8 list-none p-0 text-sm font-bold" :class="{ 'justify-center': order }">
      <li v-for="(name, i) in ['Details', 'Payment', 'Done']" :key="name" class="flex items-center gap-2" :class="{ 'bg-soft': i > step }" :aria-current="i === step ? 'step' : undefined">
        <span class="w-7 h-7 grid place-items-center rounded-full text-xs" :style="i <= step ? 'background: var(--color-primary); color: var(--color-on-primary)' : 'background: var(--color-card)'">{{ i + 1 }}</span>
        {{ name }}
      </li>
    </ol>

    <p v-if="error" class="bg-card bg-error p-4 text-sm" role="alert">{{ error }}</p>

    <section v-if="order" class="max-w-xl mx-auto text-center space-y-5">
      <div class="relative mx-auto w-36 h-36"><span class="bg-film inset-0"></span></div>
      <h1 class="font-deco font-normal text-6xl" :style="paid ? 'color: var(--color-primary)' : ''">{{ paid ? 'paid, pop!' : order.status === 'canceled' ? 'order canceled' : 'almost yours' }}</h1>
      <p class="bg-soft">
        Order <strong>{{ order.order_number }}</strong><template v-if="!paid && expires">. Pay before {{ expires }} to keep your items</template>.
      </p>

      <div class="bg-card p-6 space-y-3 text-left text-sm">
        <div v-for="item in order.items" :key="item.id" class="flex justify-between gap-4"><span class="bg-soft">{{ item.quantity }} × {{ item.title_snapshot }}</span><span>{{ formatCents(item.unit_price_cents * item.quantity) }}</span></div>
        <div v-if="order.discount_cents" class="flex justify-between"><span class="bg-soft">Discount</span><span class="bg-price">−{{ formatCents(order.discount_cents) }}</span></div>
        <div v-if="order.shipping_cents" class="flex justify-between"><span class="bg-soft">Shipping</span><span>{{ formatCents(order.shipping_cents) }}</span></div>
        <div v-if="order.installment_fee_cents" class="flex justify-between"><span class="bg-soft">Installment fee</span><span>{{ formatCents(order.installment_fee_cents) }}</span></div>
        <div class="flex justify-between text-lg font-bold pt-3" style="border-top: 1px solid var(--color-hairline)"><span>{{ paid ? 'Total paid' : 'Total' }}</span><span class="bg-price">{{ formatCents(order.total_cents) }}</span></div>
      </div>

      <div v-if="awaitingPayment" class="bg-card p-6 space-y-4">
        <img v-if="qrImage" :src="qrImage" alt="Pix QR code" width="200" height="200" class="mx-auto rounded-3xl" />
        <template v-if="code">
          <p class="text-sm font-bold">Copy and paste this payment code</p>
          <code class="block text-xs break-all select-all rounded-3xl p-4 text-left" style="background: var(--color-canvas)">{{ code }}</code>
        </template>
        <template v-if="digitableLine">
          <p class="text-sm font-bold">Boleto number</p>
          <code class="block text-xs break-all select-all rounded-3xl p-4 text-left" style="background: var(--color-canvas)">{{ digitableLine }}</code>
        </template>
        <div class="flex flex-wrap justify-center gap-3">
          <button v-if="code" type="button" class="bg-btn bg-btn--primary" @click="copy">{{ copied ? 'Code copied' : 'Copy code' }}</button>
          <a v-if="boletoUrl" :href="boletoUrl" target="_blank" rel="noopener noreferrer" class="bg-btn bg-btn--primary">Open the boleto</a>
          <a v-if="paymentUrl && !code && !boletoUrl" :href="paymentUrl" target="_blank" rel="noopener noreferrer" class="bg-btn bg-btn--primary">Go to payment</a>
        </div>
        <p class="text-xs bg-soft">Waiting for payment</p>
      </div>

      <div class="flex justify-center gap-3">
        <router-link v-if="customer" to="/account" class="bg-btn bg-btn--primary">View my orders</router-link>
        <router-link to="/shop" class="bg-btn">Keep shopping</router-link>
      </div>
    </section>

    <div v-else-if="loading" class="bg-skeleton bg-blob h-96"></div>

    <div v-else-if="cart?.items.length" class="grid lg:grid-cols-12 gap-8 items-start">
      <form class="lg:col-span-7 space-y-5" @submit.prevent="submit">
        <h1 class="bg-title">checkout</h1>
        <fieldset class="bg-card p-6 space-y-3">
          <h2 class="text-lg">Contact</h2>
          <input v-model="form.email" class="bg-field" type="email" required placeholder="Email address" aria-label="Email address" autocomplete="email" />
          <p v-if="!customer" class="text-xs bg-soft">Have an account? <router-link to="/account" class="bg-soft">Sign in</router-link> to track this order.</p>
        </fieldset>
        <fieldset class="bg-card p-6 grid grid-cols-3 gap-3">
          <h2 class="col-span-3 text-lg">Shipping address</h2>
          <select v-if="saved.length" v-model="savedId" class="bg-field col-span-3" aria-label="Use a saved address" @change="useAddress(saved.find((a) => a.id === savedId)!)">
            <option value="" disabled>Use a saved address</option>
            <option v-for="a in saved" :key="a.id" :value="a.id">{{ a.label || a.street }}, {{ a.city }}</option>
          </select>
          <input v-model="form.recipient_name" class="bg-field col-span-3 sm:col-span-2" required maxlength="150" placeholder="Recipient" aria-label="Recipient" autocomplete="name" />
          <input v-model="form.phone" class="bg-field col-span-3 sm:col-span-1" type="tel" maxlength="32" placeholder="Phone" aria-label="Phone" autocomplete="tel" />
          <input v-model="form.zip" class="bg-field col-span-3" required placeholder="ZIP or postal code" aria-label="ZIP or postal code" autocomplete="postal-code" @input="onZipInput" @change="quoteShipping" />
          <input v-model="form.street" class="bg-field col-span-2" required placeholder="Street" aria-label="Street" autocomplete="address-line1" />
          <input v-model="form.number" class="bg-field" required placeholder="Number" aria-label="Number" />
          <input v-model="form.complement" class="bg-field col-span-3 sm:col-span-1" maxlength="120" placeholder="Complement" aria-label="Complement" />
          <input v-model="form.neighborhood" class="bg-field col-span-3 sm:col-span-2" maxlength="120" placeholder="Neighbourhood" aria-label="Neighbourhood" />
          <input v-model="form.city" class="bg-field col-span-2" required placeholder="City" aria-label="City" autocomplete="address-level2" />
          <input v-model="form.state" class="bg-field" required placeholder="State" aria-label="State" autocomplete="address-level1" />
          <label v-if="customer && !savedId" class="col-span-3 flex items-center gap-2 text-sm">
            <input v-model="remember" type="checkbox" style="accent-color: var(--color-primary)" /> Save this address to my account
          </label>
        </fieldset>
        <fieldset v-if="rates.length || quoting" class="bg-card p-6 space-y-3">
          <h2 class="text-lg">Shipping</h2>
          <p v-if="quoting" class="bg-soft text-sm">Quoting shipping</p>
          <label v-for="r in rates" :key="`${r.plugin_slug}:${r.service_code}`" class="flex items-center gap-4 rounded-3xl px-5 py-4 cursor-pointer" style="background: var(--color-canvas)">
            <input v-model="rate" type="radio" :value="r" style="accent-color: var(--color-primary)" />
            <span class="flex-1"><strong class="block">{{ r.service_name }}</strong><span class="text-xs bg-soft">{{ r.estimated_days }} days</span></span>
            <span class="bg-price">{{ formatCents(r.price_cents) }}</span>
          </label>
        </fieldset>
        <fieldset v-if="methods.length" class="bg-card p-6 space-y-3">
          <h2 class="text-lg">Payment</h2>
          <label v-for="m in methods" :key="m.slug" class="flex items-center gap-4 rounded-3xl px-5 py-4 cursor-pointer" style="background: var(--color-canvas)">
            <input v-model="payment" type="radio" :value="m.slug" style="accent-color: var(--color-primary)" />
            <strong>{{ m.name }}</strong>
          </label>
          <div v-if="currentPayment?.methods?.length" class="flex flex-wrap gap-2" role="radiogroup" aria-label="How to pay">
            <label v-for="option in currentPayment.methods" :key="option" class="bg-chip cursor-pointer" :class="{ 'bg-chip--on': method === option }" :style="method === option ? 'background: var(--color-primary); color: var(--color-on-primary)' : ''">
              <input v-model="method" type="radio" :value="option" class="sr-only" />
              {{ METHOD_LABELS[option] ?? option }}
            </label>
          </div>
          <CardForm v-if="showCardForm" v-model="card" has-delivery />
          <div v-if="showInstallments" class="space-y-2">
            <label for="installments" class="text-sm font-bold">Installments</label>
            <select id="installments" v-model.number="selectedInstallments" class="bg-field">
              <option v-for="o in installmentOptions" :key="o.installments" :value="o.installments">{{ installmentLabel(o) }}</option>
            </select>
          </div>
          <div v-if="currentPayment?.requires_document" class="grid sm:grid-cols-2 gap-3">
            <input v-model="payerName" class="bg-field" required maxlength="150" placeholder="Name of the payer" aria-label="Name of the payer" autocomplete="name" />
            <input :value="payerDocument" class="bg-field" required inputmode="numeric" placeholder="CPF or CNPJ" aria-label="CPF or CNPJ" autocomplete="off" @input="payerDocument = maskDocument(($event.target as HTMLInputElement).value)" />
          </div>
        </fieldset>
        <button type="submit" class="bg-btn bg-btn--primary w-full py-5! text-base!" :disabled="submitting || quoting || !payment || (showCardForm && !card)">
          {{ submitting ? 'Placing order' : `Place order, ${formatCents(total)}` }}
        </button>
      </form>
      <aside class="lg:col-span-5 bg-card p-6 space-y-4 lg:sticky lg:top-6">
        <h2 class="font-deco font-normal text-3xl">your bag</h2>
        <CartLines />
        <CartSummary :shipping-cents="rate ? rate.price_cents : null" :installment-fee-cents="installmentFeeCents" />
      </aside>
    </div>

    <StateMessage v-else big="텅" title="nothing to check out" text="Your bag is empty.">
      <router-link to="/shop" class="bg-btn bg-btn--primary">Back to the shop</router-link>
    </StateMessage>
  </div>
</template>
