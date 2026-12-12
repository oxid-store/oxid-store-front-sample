<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { addToCart, customer, formatCents, formatDate, getOrder, orderAction, sendOrderMessage, statusMeta, storeSettings, type OrderDetail } from '../lib/api'
import { askConfirm, notify } from '../lib/ui'
import OrderAfterSales from '../components/order/OrderAfterSales.vue'
import OrderChat from '../components/order/OrderChat.vue'
import OrderDownloads from '../components/order/OrderDownloads.vue'
import OrderPayment from '../components/order/OrderPayment.vue'
import { trackPurchase } from '../lib/analytics'

const STEPS = ['pending_payment', 'paid', 'processing', 'shipped', 'delivered']

const route = useRoute()
const router = useRouter()
const order = ref<OrderDetail | null>(null)
const error = ref('')
const reordering = ref(false)
const confirming = ref(false)
const cancelling = ref(false)
const asked = ref(false)

const orderId = computed(() => String(route.params.id))
const step = computed(() => STEPS.indexOf(order.value?.status ?? ''))
const address = computed(() => {
  const a = order.value?.shipping_address ?? {}
  const line = (...keys: string[]) => keys.map((k) => a[k]).filter(Boolean).join(', ')
  return [line('recipient_name', 'phone'), line('street', 'number', 'complement'), line('neighborhood', 'city', 'state'), line('zip')].filter(Boolean)
})

async function load() {
  if (!customer.value) {
    order.value = null
    return
  }
  try {
    order.value = await getOrder(orderId.value)
    trackPurchase(order.value)
    error.value = ''
  } catch {
    if (!order.value) error.value = 'We could not find this order.'
  }
}

/** Paid and not yet in preparation: the customer cancels and the payment is refunded. */
async function cancelPaid() {
  if (!order.value) return
  const ok = await askConfirm({
    title: 'Cancel this order?',
    message: `${formatCents(order.value.total_cents)} will be refunded through the payment method. This cannot be undone.`,
    confirmLabel: 'Cancel and refund',
    cancelLabel: 'Go back',
    danger: true,
  })
  if (!ok) return
  cancelling.value = true
  try {
    order.value = await orderAction(order.value.id, 'cancel')
    notify('Order canceled. The refund was requested from the payment method.')
  } catch (err) {
    notify(err instanceof Error ? err.message : 'Could not cancel right now')
    await load()
  } finally {
    cancelling.value = false
  }
}

/** Already in preparation: only the store decides, so the request goes through the order conversation. */
async function askCancel() {
  if (!order.value) return
  cancelling.value = true
  try {
    await sendOrderMessage(order.value.id, 'Cancellation request: I would like to cancel this order.')
    asked.value = true
    notify('Cancellation request sent. The store answers in the conversation of this order.')
  } catch (err) {
    notify(err instanceof Error ? err.message : 'Could not send right now')
  } finally {
    cancelling.value = false
  }
}

async function markReceived() {
  if (!order.value) return
  confirming.value = true
  try {
    order.value = await orderAction(order.value.id, 'received')
    notify('Thanks for letting us know', 'If something is not right, you can ask for a return here.')
  } catch (err) {
    notify('Could not confirm right now', err instanceof Error ? err.message : '')
  } finally {
    confirming.value = false
  }
}

/** Prices and stock are today's: a canceled order is not reopened. */
async function buyAgain() {
  if (!order.value) return
  reordering.value = true
  let missing = 0
  try {
    for (const item of order.value.items) {
      try {
        await addToCart(item.variant_id, item.quantity)
      } catch {
        missing++
      }
    }
    if (missing === order.value.items.length) {
      notify('Not available any more', 'The items of this order are out of stock.')
      return
    }
    if (missing) notify('Some items were left out', `${missing} item(s) are not available.`)
    router.push('/cart')
  } finally {
    reordering.value = false
  }
}

watch([() => customer.value?.id, orderId], () => {
  order.value = null
  load()
}, { immediate: true })

let timer: ReturnType<typeof setInterval>
onMounted(() => {
  timer = setInterval(() => {
    const status = order.value?.status
    if (!document.hidden && status && status !== 'delivered' && status !== 'canceled') load()
  }, 10000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="bg-wrap max-w-3xl! space-y-6">
    <router-link to="/account" class="text-sm bg-soft no-underline">← My orders</router-link>

    <p v-if="!customer" class="text-sm bg-soft"><router-link to="/account" class="underline">Sign in</router-link> to see this order.</p>
    <p v-else-if="error" class="bg-card bg-error p-4 text-sm" role="alert">{{ error }}</p>
    <div v-else-if="!order" class="bg-skeleton bg-blob h-40"></div>

    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="bg-title">{{ order.order_number }}</h1>
          <p class="text-sm bg-soft">{{ formatDate(order.created_at) }}</p>
        </div>
        <span class="bg-pill" :style="{ borderColor: statusMeta(order.status)[1] }">
          <span class="w-2 h-2 rounded-full" :style="{ background: statusMeta(order.status)[1] }"></span>{{ statusMeta(order.status)[0] }}
        </span>
      </div>

      <ol v-if="step >= 0" class="grid grid-cols-5 gap-2 text-[11px] text-center">
        <li v-for="(s, i) in STEPS" :key="s" class="space-y-1.5">
          <div class="h-1.5 rounded-full" :style="{ background: i <= step ? 'var(--color-primary)' : 'var(--color-hairline)' }"></div>
          <span :class="i <= step ? 'font-bold' : 'bg-soft'">{{ statusMeta(s)[0] }}</span>
        </li>
      </ol>

      <OrderPayment v-if="order.status === 'pending_payment'" :order="order" @changed="load" />
      <section v-if="order.status === 'shipped'" class="bg-card p-6 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm bg-soft">Did your order arrive? Tell us to finish the purchase.</p>
        <button type="button" class="bg-btn bg-btn--primary" :disabled="confirming" @click="markReceived">{{ confirming ? 'Confirming' : 'I received my order' }}</button>
      </section>
      <section v-if="order.status === 'paid'" class="bg-card p-6 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm bg-soft">Changed your mind? You can cancel until the order goes into preparation, and what you paid is refunded.</p>
        <button type="button" class="bg-btn" :disabled="cancelling" @click="cancelPaid">{{ cancelling ? 'Canceling' : 'Cancel order' }}</button>
      </section>
      <section v-if="order.status === 'processing'" class="bg-card p-6 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm bg-soft">{{ asked ? 'Cancellation request sent. The store answers in the conversation of this order.' : 'Your order is already being prepared. To cancel, ask the store: it decides and answers in the conversation.' }}</p>
        <button v-if="!asked && storeSettings?.customer_messages_enabled !== false" type="button" class="bg-btn" :disabled="cancelling" @click="askCancel">{{ cancelling ? 'Sending' : 'Ask to cancel' }}</button>
      </section>
      <OrderDownloads :order-id="order.id" :status="order.status" />

      <section v-if="order.status === 'canceled'" class="bg-card p-6 flex flex-wrap items-center justify-between gap-3">
        <p class="text-sm bg-soft">This order was canceled. You can put its items back in your bag.</p>
        <button type="button" class="bg-btn bg-btn--primary" :disabled="reordering" @click="buyAgain">{{ reordering ? 'Adding' : 'Buy again' }}</button>
      </section>

      <section class="bg-card p-6 space-y-2 text-sm">
        <div v-for="item in order.items" :key="item.id" class="flex justify-between gap-4"><span class="bg-soft">{{ item.quantity }} × {{ item.title_snapshot }}</span><span>{{ formatCents(item.unit_price_cents * item.quantity) }}</span></div>
        <div v-if="order.discount_cents" class="flex justify-between"><span class="bg-soft">Discount</span><span class="bg-price">−{{ formatCents(order.discount_cents) }}</span></div>
        <div class="flex justify-between"><span class="bg-soft">Shipping</span><span>{{ formatCents(order.shipping_cents) }}</span></div>
        <div v-if="order.installment_fee_cents" class="flex justify-between"><span class="bg-soft">Installment fee</span><span>{{ formatCents(order.installment_fee_cents) }}</span></div>
        <div class="flex justify-between text-lg font-bold pt-3" style="border-top: 1px solid var(--color-hairline)"><span>Total</span><span class="bg-price">{{ formatCents(order.total_cents) }}</span></div>
      </section>

      <section v-if="address.length" class="bg-card p-6 text-sm space-y-1">
        <h2 class="text-lg font-bold mb-2">Delivery</h2>
        <p v-for="line in address" :key="line" class="bg-soft">{{ line }}</p>
      </section>

      <OrderAfterSales :key="order.id" :order="order" />
      <OrderChat v-if="storeSettings?.customer_messages_enabled !== false" :key="order.id" :order-id="order.id" />
    </template>
  </div>
</template>
