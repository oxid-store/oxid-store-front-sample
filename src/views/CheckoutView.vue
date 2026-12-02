<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import {
  api,
  cart,
  customer,
  ensureCart,
  formatCents,
  type OrderDetail,
  type PaymentMethod,
} from '../lib/api'

const paymentMethods = ref<PaymentMethod[]>([])
const selectedPayment = ref('')
const shippingCents = ref(0)
const submitting = ref(false)
const confirmingMock = ref(false)
const error = ref('')
const createdOrder = ref<OrderDetail | null>(null)

const form = reactive({
  customer_email: customer.value?.email || '',
  street: '',
  number: '',
  city: '',
  state: '',
  zip: '',
})

async function submitCheckout() {
  if (!cart.value || !cart.value.items.length) return
  submitting.value = true
  error.value = ''
  try {
    const order = await api<OrderDetail>('/api/v1/storefront/checkout', {
      method: 'POST',
      body: JSON.stringify({
        cart_id: cart.value.id,
        payment_plugin_id: selectedPayment.value || undefined,
        customer_email: form.customer_email,
        shipping_cents: shippingCents.value,
        shipping_address: {
          street: form.street,
          number: form.number,
          city: form.city,
          state: form.state,
          zip: form.zip,
        },
      }),
    })
    createdOrder.value = order
    cart.value = null
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Checkout failed'
  } finally {
    submitting.value = false
  }
}

async function simulateMockPayment() {
  if (!createdOrder.value?.payment_external_id) return
  confirmingMock.value = true
  error.value = ''
  try {
    await api('/api/v1/webhooks/plugins/pix-mock', {
      method: 'POST',
      body: JSON.stringify({
        external_id: createdOrder.value.payment_external_id,
        event: 'payment.paid',
      }),
    })
    createdOrder.value = { ...createdOrder.value, status: 'paid' }
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Webhook failed'
  } finally {
    confirmingMock.value = false
  }
}

onMounted(async () => {
  if (customer.value?.email) form.customer_email = customer.value.email
  await ensureCart().catch(() => {})
  try {
    paymentMethods.value = await api<PaymentMethod[]>('/api/v1/storefront/payment-methods')
    if (paymentMethods.value.length) {
      selectedPayment.value = paymentMethods.value[0].slug
    }
  } catch {
    // ignore
  }
})
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-8">
    <h1 class="text-3xl sm:text-4xl font-bold" style="color: var(--color-ink)">Checkout</h1>

    <div
      v-if="error"
      class="bg-card p-4 text-sm font-mono-bangul"
      style="border-color: var(--color-candy-pink); color: var(--color-candy-pink)"
    >
      {{ error }}
    </div>

    <!-- Order Created -->
    <div v-if="createdOrder" class="bg-card p-8 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-xs font-mono-bangul uppercase tracking-widest" style="color: var(--color-ink-soft)">
            Order Confirmed
          </p>
          <h2 class="text-2xl font-bold font-mono-bangul">{{ createdOrder.order_number }}</h2>
        </div>
        <span class="bg-chip bg-chip--on uppercase font-mono-bangul text-xs">
          {{ createdOrder.status }}
        </span>
      </div>

      <div class="flex justify-between text-lg font-bold pt-4" style="border-top: 1px solid var(--color-hairline)">
        <span>Total</span>
        <span class="font-mono-bangul" style="color: var(--color-primary)">
          {{ formatCents(createdOrder.total_cents) }}
        </span>
      </div>

      <div
        v-if="createdOrder.payment_payload?.copy_paste && createdOrder.status === 'pending_payment'"
        class="p-5 rounded-3xl space-y-3"
        style="background: var(--color-canvas); border: 1.5px solid var(--color-hairline)"
      >
        <p class="text-xs font-mono-bangul uppercase tracking-widest" style="color: var(--color-ink-soft)">
          Payment Payload (Copy &amp; Paste)
        </p>
        <code class="block text-xs font-mono-bangul break-all select-all">
          {{ createdOrder.payment_payload.copy_paste }}
        </code>

        <button
          v-if="createdOrder.payment_plugin_id === 'pix-mock'"
          type="button"
          class="bg-btn bg-btn--primary bg-btn--sm"
          :disabled="confirmingMock"
          @click="simulateMockPayment"
        >
          {{ confirmingMock ? 'Confirming...' : 'Simulate Payment Paid (Dev Mock)' }}
        </button>
      </div>

      <div class="flex gap-3">
        <router-link to="/" class="bg-btn bg-btn--sm">Back to Shop</router-link>
        <router-link to="/account" class="bg-btn bg-btn--primary bg-btn--sm">View My Orders</router-link>
      </div>
    </div>

    <!-- Checkout Form -->
    <form v-else-if="cart && cart.items.length" class="bg-card p-7 sm:p-9 space-y-6" @submit.prevent="submitCheckout">
      <div class="space-y-4">
        <h2 class="text-lg font-bold">Contact &amp; Shipping Address</h2>

        <input
          v-model="form.customer_email"
          type="email"
          required
          placeholder="Email address"
          class="bg-field"
        />

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input v-model="form.street" required placeholder="Street" class="bg-field sm:col-span-2" />
          <input v-model="form.number" required placeholder="Number" class="bg-field" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input v-model="form.city" required placeholder="City" class="bg-field" />
          <input v-model="form.state" required placeholder="State" class="bg-field" />
          <input v-model="form.zip" required placeholder="ZIP / Postal Code" class="bg-field" />
        </div>
      </div>

      <div v-if="paymentMethods.length" class="space-y-3 pt-4" style="border-top: 1px solid var(--color-hairline)">
        <h2 class="text-lg font-bold">Payment Method</h2>
        <div class="flex flex-wrap gap-2.5">
          <button
            v-for="m in paymentMethods"
            :key="m.slug"
            type="button"
            class="bg-chip"
            :class="{ 'bg-chip--on': selectedPayment === m.slug }"
            @click="selectedPayment = m.slug"
          >
            {{ m.name }}
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between pt-4" style="border-top: 1px solid var(--color-hairline)">
        <div>
          <p class="text-xs font-mono-bangul uppercase" style="color: var(--color-ink-soft)">Order Total</p>
          <p class="text-2xl font-bold font-mono-bangul" style="color: var(--color-primary)">
            {{ formatCents((cart.total_cents ?? cart.subtotal_cents) + shippingCents) }}
          </p>
        </div>
        <button type="submit" class="bg-btn bg-btn--primary" :disabled="submitting">
          {{ submitting ? 'Placing Order...' : 'Complete Order' }}
        </button>
      </div>
    </form>

    <div v-else class="bg-card p-10 text-center space-y-4">
      <p style="color: var(--color-ink-soft)">Your bag is empty.</p>
      <router-link to="/" class="bg-btn bg-btn--primary">Back to Shop</router-link>
    </div>
  </div>
</template>
