<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { api, customer, formatCents, storeSettings, formatDate, logoutCustomer, saveCustomerAuth, statusMeta, type AuthResponse, type OrderDetail, type Paginated } from '../lib/api'
import AccountSubscriptions from '../components/account/AccountSubscriptions.vue'
import AddressBook from '../components/account/AddressBook.vue'
import PrivacyForm from '../components/account/PrivacyForm.vue'
import ProfileForm from '../components/account/ProfileForm.vue'
import SecurityForm from '../components/account/SecurityForm.vue'

const mode = ref<'login' | 'register'>('login')
const orders = ref<OrderDetail[]>([])
const loadingOrders = ref(false)
const busy = ref(false)
const error = ref('')
const form = reactive({ name: '', email: '', password: '' })

// Sign-in by e-mailed code: `both` shows a toggle, `code` replaces the password form.
const loginMode = computed(() => storeSettings.value?.customer_login_mode ?? 'password')
const wantsCode = ref(true)
const useCode = computed(() => loginMode.value === 'code' || (loginMode.value === 'both' && wantsCode.value))
const challengeId = ref('')
const code = ref('')

async function sendCode() {
  busy.value = true
  error.value = ''
  try {
    const res = await api<{ challenge_id: string }>('/api/v1/storefront/auth/code/request', {
      method: 'POST',
      body: JSON.stringify({ email: form.email }),
    })
    challengeId.value = res.challenge_id
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not send the code'
  } finally {
    busy.value = false
  }
}

async function verifyCode() {
  busy.value = true
  error.value = ''
  try {
    const res = await api<AuthResponse>('/api/v1/storefront/auth/code/verify', {
      method: 'POST',
      body: JSON.stringify({ challenge_id: challengeId.value, code: code.value.trim() }),
    })
    challengeId.value = ''
    code.value = ''
    await saveCustomerAuth(res)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'That code did not work'
  } finally {
    busy.value = false
  }
}

const TABS = [
  ['orders', 'Orders'],
  ['addresses', 'Addresses'],
  ['details', 'My details'],
  ['password', 'Password'],
  ['subscriptions', 'Subscriptions'],
  ['privacy', 'Privacy'],
] as const
const tab = ref<(typeof TABS)[number][0]>('orders')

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
      <nav class="flex flex-wrap gap-2" aria-label="Account sections">
        <button v-for="[id, label] in TABS" :key="id" type="button" class="bg-chip" :class="{ 'bg-chip--on': tab === id }" :aria-pressed="tab === id" @click="tab = id">{{ label }}</button>
      </nav>

      <template v-if="tab === 'orders'">
        <div v-if="loadingOrders" class="bg-skeleton bg-blob h-28"></div>
        <div v-else-if="!orders.length" class="bg-card p-12 text-center space-y-4">
          <p class="bg-soft">No orders yet.</p>
          <router-link to="/shop" class="bg-btn bg-btn--primary">Shop the drop</router-link>
        </div>
        <article v-for="o in orders" :key="o.id" class="bg-card p-5 sm:p-6">
          <div class="flex flex-wrap items-center gap-4">
            <div class="mr-auto"><h2 class="text-lg">{{ o.order_number }}</h2><p class="text-sm bg-soft">{{ formatDate(o.created_at) }}</p></div>
            <span class="bg-pill" :style="{ borderColor: statusMeta(o.status)[1] }">
              <span class="w-2 h-2 rounded-full" :style="{ background: statusMeta(o.status)[1] }"></span>{{ statusMeta(o.status)[0] }}
            </span>
            <strong class="bg-price text-xl">{{ formatCents(o.total_cents) }}</strong>
            <router-link :to="`/orders/${o.id}`" class="bg-btn bg-btn--sm" :class="{ 'bg-btn--primary': o.status === 'pending_payment' }">{{ o.status === 'pending_payment' ? 'Pay this order' : 'View order' }}</router-link>
          </div>
        </article>
      </template>
      <AddressBook v-else-if="tab === 'addresses'" />
      <ProfileForm v-else-if="tab === 'details'" />
      <SecurityForm v-else-if="tab === 'password'" />
      <AccountSubscriptions v-else-if="tab === 'subscriptions'" />
      <PrivacyForm v-else />
    </template>

    <div v-else class="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
      <div class="bg-blob--lg hidden lg:block relative aspect-square overflow-hidden" style="background: linear-gradient(135deg, #ff4fa3, #9b7bff); color: #17261d">
        <div class="bg-float left-[15%] top-[10%] w-[70%] aspect-square"><span class="bg-film inset-0"></span><img src="/collections/sound.png" alt="" /></div>
        <p class="absolute left-10 bottom-6 font-deco text-6xl">come on in</p>
      </div>
      <div v-if="useCode" class="bg-card p-7 sm:p-10 space-y-4 w-full max-w-lg mx-auto">
        <h1 class="font-deco font-normal text-5xl">your code</h1>
        <form v-if="!challengeId" class="space-y-4" @submit.prevent="sendCode">
          <p class="text-sm bg-soft">Enter your e-mail and we send a 6-digit code. New here? The account is created for you.</p>
          <input v-model="form.email" class="bg-field" type="email" required placeholder="Email address" aria-label="Email address" autocomplete="email" />
          <button type="submit" class="bg-btn bg-btn--primary w-full py-4!" :disabled="busy">{{ busy ? 'Please wait' : 'Send me a code' }}</button>
        </form>
        <form v-else class="space-y-4" @submit.prevent="verifyCode">
          <p class="text-sm bg-soft">We sent a code to {{ form.email }}. It lasts 10 minutes.</p>
          <input v-model="code" class="bg-field" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required placeholder="6-digit code" aria-label="6-digit code" />
          <button type="submit" class="bg-btn bg-btn--primary w-full py-4!" :disabled="busy || code.trim().length !== 6">{{ busy ? 'Please wait' : 'Sign in' }}</button>
          <button type="button" class="block text-sm underline bg-soft" @click="challengeId = ''; code = ''">Use another e-mail</button>
        </form>
        <button v-if="loginMode === 'both'" type="button" class="block text-sm underline bg-soft" @click="wantsCode = false; challengeId = ''">Sign in with a password</button>
        <p class="text-xs bg-soft">Your bag comes with you when you sign in.</p>
      </div>
      <form v-else class="bg-card p-7 sm:p-10 space-y-4 w-full max-w-lg mx-auto" @submit.prevent="submit">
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
        <button v-if="loginMode === 'both' && mode === 'login'" type="button" class="block text-sm underline bg-soft" @click="wantsCode = true">Sign in with an e-mailed code</button>
        <p class="text-xs bg-soft">Your bag comes with you when you sign in.</p>
      </form>
    </div>
  </div>
</template>
