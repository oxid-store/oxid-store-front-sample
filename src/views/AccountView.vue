<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { api, customer, formatCents, logoutCustomer, saveCustomerAuth, storeSettings, type AuthResponse, type OrderDetail, type Paginated } from '../lib/api'

const mode = ref<'login' | 'register'>('login')
const orders = ref<OrderDetail[]>([])
const open = ref('')
const loadingOrders = ref(false)
const busy = ref(false)
const error = ref('')
const form = reactive({ name: '', email: '', password: '' })

const STATUS: Record<string, [string, string]> = {
  pending_payment: ['Waiting for payment', '#FFE14A'],
  paid: ['Paid', '#C6FF1F'],
  processing: ['Preparing', '#3DE0FF'],
  shipped: ['Shipped', '#3DE0FF'],
  delivered: ['Delivered', '#C6FF1F'],
  canceled: ['Canceled', '#FF4FA3'],
}
const status = (s: string) => STATUS[s] ?? [s, '#9DB3A5']
const date = (iso: string) => new Date(iso).toLocaleDateString(storeSettings.value?.default_locale, { day: 'numeric', month: 'long', year: 'numeric' })

async function loadOrders() {
  if (!customer.value) return
  loadingOrders.value = true
  error.value = ''
  try {
    orders.value = (await api<Paginated<OrderDetail>>('/api/v1/storefront/orders')).items
  } catch {
    error.value = 'Could not load your orders. Reload the page to try again.'
  } finally {
    loadingOrders.value = false
  }
}

async function submit() {
  busy.value = true
  error.value = ''
  try {
    const { name, email, password } = form
    const res = await api<AuthResponse>(`/api/v1/storefront/auth/${mode.value}`, {
      method: 'POST',
      body: JSON.stringify(mode.value === 'login' ? { email, password } : { name, email, password }),
    })
    form.password = ''
    await saveCustomerAuth(res)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not sign you in'
  } finally {
    busy.value = false
  }
}

function signOut() {
  logoutCustomer()
  orders.value = []
}

watch(() => customer.value?.id, loadOrders)
onMounted(loadOrders)
</script>

<template>
  <div class="bg-wrap space-y-7">
    <p v-if="error" class="bg-card bg-error p-4 text-sm" role="alert">{{ error }}</p>

    <template v-if="customer">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="bg-title">hi, {{ customer.name.split(' ')[0].toLowerCase() }}</h1>
          <p class="text-sm bg-soft">{{ customer.email }}</p>
        </div>
        <button type="button" class="bg-btn bg-btn--sm" @click="signOut">Sign out</button>
      </div>
      <div v-if="loadingOrders" class="bg-skeleton bg-blob h-28"></div>
      <div v-else-if="!orders.length" class="bg-card p-12 text-center space-y-4">
        <p class="bg-soft">No orders yet.</p>
        <router-link to="/shop" class="bg-btn bg-btn--primary">Shop the drop</router-link>
      </div>
      <article v-for="o in orders" :key="o.id" class="bg-card p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center gap-4">
          <div class="mr-auto"><h2 class="text-lg">{{ o.order_number }}</h2><p class="text-sm bg-soft">{{ date(o.created_at) }}</p></div>
          <span class="flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold" :style="{ border: `1.5px solid ${status(o.status)[1]}` }">
            <span class="w-2 h-2 rounded-full" :style="{ background: status(o.status)[1] }"></span>{{ status(o.status)[0] }}
          </span>
          <strong class="bg-price text-xl">{{ formatCents(o.total_cents) }}</strong>
          <button type="button" class="bg-btn bg-btn--sm" :aria-expanded="open === o.id" @click="open = open === o.id ? '' : o.id">{{ open === o.id ? 'Hide order' : 'View order' }}</button>
        </div>
        <div v-if="open === o.id" class="space-y-2 text-sm pt-4" style="border-top: 1px solid var(--color-hairline)">
          <div v-for="item in o.items" :key="item.id" class="flex justify-between gap-4"><span class="bg-soft">{{ item.quantity }} × {{ item.title_snapshot }}</span><span>{{ formatCents(item.unit_price_cents * item.quantity) }}</span></div>
          <div v-if="o.discount_cents" class="flex justify-between"><span class="bg-soft">Discount</span><span class="bg-price">−{{ formatCents(o.discount_cents) }}</span></div>
          <div v-if="o.shipping_cents" class="flex justify-between"><span class="bg-soft">Shipping</span><span>{{ formatCents(o.shipping_cents) }}</span></div>
          <p v-if="o.status === 'pending_payment' && o.payment_payload?.copy_paste" class="">
            <code class="block text-xs break-all select-all rounded-2xl p-3" style="background: var(--color-canvas)">{{ o.payment_payload.copy_paste }}</code>
          </p>
          <p v-if="o.status === 'pending_payment' && o.payment_payload?.digitable_line" class="">
            <code class="block text-xs break-all select-all rounded-2xl p-3" style="background: var(--color-canvas)">{{ o.payment_payload.digitable_line }}</code>
          </p>
          <p v-if="o.status === 'pending_payment' && String(o.payment_payload?.boleto_url ?? o.payment_payload?.payment_url ?? '').startsWith('https://')" class="">
            <a :href="String(o.payment_payload.boleto_url ?? o.payment_payload.payment_url)" target="_blank" rel="noopener noreferrer" class="bg-btn bg-btn--primary">Pay this order</a>
          </p>
        </div>
      </article>
    </template>

    <div v-else class="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
      <div class="bg-blob--lg hidden lg:block relative aspect-square overflow-hidden" style="background: linear-gradient(135deg, #ff4fa3, #9b7bff); color: #17261d">
        <div class="bg-float left-[15%] top-[10%] w-[70%] aspect-square"><span class="bg-film inset-0"></span><img src="/collections/sound.png" alt="" /></div>
        <p class="absolute left-10 bottom-6 font-deco text-6xl">come on in</p>
      </div>
      <form class="bg-card p-7 sm:p-10 space-y-4 w-full max-w-lg mx-auto" @submit.prevent="submit">
        <div class="flex gap-2">
          <button type="button" class="bg-chip" :class="{ 'bg-chip--on': mode === 'login' }" :aria-pressed="mode === 'login'" @click="mode = 'login'">Sign in</button>
          <button type="button" class="bg-chip" :class="{ 'bg-chip--on': mode === 'register' }" :aria-pressed="mode === 'register'" @click="mode = 'register'">Create account</button>
        </div>
        <h1 class="font-deco font-normal text-5xl">{{ mode === 'login' ? 'welcome back' : 'join the pop' }}</h1>
        <input v-if="mode === 'register'" v-model="form.name" class="bg-field" required placeholder="Full name" aria-label="Full name" autocomplete="name" />
        <input v-model="form.email" class="bg-field" type="email" required placeholder="Email address" aria-label="Email address" autocomplete="email" />
        <input v-model="form.password" class="bg-field" type="password" required minlength="8" placeholder="Password, 8 characters or more" aria-label="Password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" />
        <button type="submit" class="bg-btn bg-btn--primary w-full py-4!" :disabled="busy">{{ busy ? 'Please wait' : mode === 'login' ? 'Sign in' : 'Create account' }}</button>
        <router-link v-if="mode === 'login'" to="/account/forgot-password" class="block text-sm underline bg-soft">Forgot your password?</router-link>
        <p class="text-xs bg-soft">Your bag comes with you when you sign in.</p>
      </form>
    </div>
  </div>
</template>
