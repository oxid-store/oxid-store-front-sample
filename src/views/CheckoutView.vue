<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { api, cart, customer, ensureCart, formatCents, type OrderDetail, type PaymentMethod, type ShippingQuote, type ShippingRate } from '../lib/api'
import CartLines from '../components/CartLines.vue'
import CartSummary from '../components/CartSummary.vue'
import StateMessage from '../components/StateMessage.vue'
import { STORE_CONFIG } from '../store.config'

const methods = ref<PaymentMethod[]>([])
const payment = ref('')
type RateOption = ShippingRate & { plugin_slug: string }
const rates = ref<RateOption[]>([])
const rate = ref<RateOption | null>(null)
const quoting = ref(false)
const loading = ref(true)
const submitting = ref(false)
const confirming = ref(false)
const copied = ref(false)
const error = ref('')
const order = ref<OrderDetail | null>(null)
let poll: number | undefined

const form = reactive({ email: customer.value?.email ?? '', street: '', number: '', city: '', state: '', zip: '' })

const shippingCents = computed(() => rate.value?.price_cents ?? 0)
const total = computed(() => (cart.value?.total_cents ?? cart.value?.subtotal_cents ?? 0) + shippingCents.value)
const paid = computed(() => Boolean(order.value && !['pending_payment', 'canceled'].includes(order.value.status)))
const step = computed(() => (!order.value ? 0 : paid.value ? 2 : 1))
const code = computed(() => String(order.value?.payment_payload?.copy_paste ?? ''))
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
    order.value = await api<OrderDetail>('/api/v1/storefront/checkout', {
      method: 'POST',
      body: JSON.stringify({
        cart_id: cart.value.id,
        payment_plugin_id: payment.value || undefined,
        customer_email: email,
        // The server prices the chosen service itself. `shipping_cents` is only read by
        // OxidStore 0.0.3-alpha and older.
        shipping_service_code: rate.value?.service_code,
        shipping_plugin_slug: rate.value?.plugin_slug,
        shipping_cents: shippingCents.value,
        shipping_address: address,
      }),
    })
    window.scrollTo({ top: 0 })
    ensureCart().catch(() => {}) // the server empties the bag after an order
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

async function simulatePayment() {
  if (!order.value?.payment_external_id) return
  confirming.value = true
  error.value = ''
  try {
    await api('/api/v1/webhooks/plugins/pix-mock', {
      method: 'POST',
      body: JSON.stringify({ external_id: order.value.payment_external_id, event: 'payment.paid' }),
    })
    order.value = { ...order.value, status: 'paid' }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'The test payment failed'
  } finally {
    confirming.value = false
  }
}

onMounted(async () => {
  await ensureCart().catch(() => (error.value = 'Could not load your bag.'))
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
        <div class="flex justify-between text-lg font-bold pt-3" style="border-top: 1px solid var(--color-hairline)"><span>{{ paid ? 'Total paid' : 'Total' }}</span><span class="bg-price">{{ formatCents(order.total_cents) }}</span></div>
      </div>

      <div v-if="code && order.status === 'pending_payment'" class="bg-card p-6 space-y-4">
        <p class="text-sm font-bold">Copy and paste this payment code</p>
        <code class="block text-xs break-all select-all rounded-3xl p-4 text-left" style="background: var(--color-canvas)">{{ code }}</code>
        <div class="flex flex-wrap justify-center gap-3">
          <button type="button" class="bg-btn bg-btn--primary" @click="copy">{{ copied ? 'Code copied' : 'Copy code' }}</button>
          <button v-if="order.payment_plugin_id === 'pix-mock'" type="button" class="bg-btn" :disabled="confirming" @click="simulatePayment">
            {{ confirming ? 'Confirming' : 'Simulate payment (test)' }}
          </button>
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
          <input v-model="form.street" class="bg-field col-span-2" required placeholder="Street" aria-label="Street" autocomplete="address-line1" />
          <input v-model="form.number" class="bg-field" required placeholder="Number" aria-label="Number" />
          <input v-model="form.city" class="bg-field col-span-2" required placeholder="City" aria-label="City" autocomplete="address-level2" />
          <input v-model="form.state" class="bg-field" required placeholder="State" aria-label="State" autocomplete="address-level1" />
          <input v-model="form.zip" class="bg-field col-span-3" required placeholder="ZIP or postal code" aria-label="ZIP or postal code" autocomplete="postal-code" @change="quoteShipping" />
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
        </fieldset>
        <button type="submit" class="bg-btn bg-btn--primary w-full py-5! text-base!" :disabled="submitting || quoting || !payment">
          {{ submitting ? 'Placing order' : `Place order, ${formatCents(total)}` }}
        </button>
      </form>
      <aside class="lg:col-span-5 bg-card p-6 space-y-4 lg:sticky lg:top-6">
        <h2 class="font-deco font-normal text-3xl">your bag</h2>
        <CartLines />
        <CartSummary :shipping-cents="rate ? rate.price_cents : null" />
      </aside>
    </div>

    <StateMessage v-else big="텅" title="nothing to check out" text="Your bag is empty.">
      <router-link to="/shop" class="bg-btn bg-btn--primary">Back to the shop</router-link>
    </StateMessage>
  </div>
</template>
