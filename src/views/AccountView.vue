<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import {
  api,
  customer,
  formatCents,
  logoutCustomer,
  saveCustomerAuth,
  type AuthResponse,
  type OrderDetail,
} from '../lib/api'

const mode = ref<'login' | 'register'>('login')
const orders = ref<OrderDetail[]>([])
const loading = ref(false)
const error = ref('')

const form = reactive({
  name: '',
  email: '',
  password: '',
})

async function loadOrders() {
  if (!customer.value) return
  try {
    orders.value = await api<OrderDetail[]>('/api/v1/storefront/orders')
  } catch {
    orders.value = []
  }
}

async function submitAuth() {
  loading.value = true
  error.value = ''
  try {
    const endpoint =
      mode.value === 'login' ? '/api/v1/storefront/auth/login' : '/api/v1/storefront/auth/register'
    const payload =
      mode.value === 'login'
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password }

    const res = await api<AuthResponse>(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    await saveCustomerAuth(res)
    await loadOrders()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Authentication failed'
  } finally {
    loading.value = false
  }
}

function handleLogout() {
  logoutCustomer()
  orders.value = []
}

onMounted(loadOrders)
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-8">
    <h1 class="text-3xl sm:text-4xl font-bold" style="color: var(--color-ink)">Account</h1>

    <div
      v-if="error"
      class="bg-card p-4 text-sm font-mono-bangul"
      style="border-color: var(--color-candy-pink); color: var(--color-candy-pink)"
    >
      {{ error }}
    </div>

    <!-- Authenticated View -->
    <template v-if="customer">
      <div class="bg-card p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-xs font-mono-bangul uppercase tracking-widest" style="color: var(--color-ink-soft)">
            Signed in as
          </p>
          <p class="text-xl font-bold">{{ customer.name }}</p>
          <p class="text-sm font-mono-bangul" style="color: var(--color-ink-soft)">{{ customer.email }}</p>
        </div>
        <button type="button" class="bg-btn bg-btn--sm" @click="handleLogout">
          Sign Out
        </button>
      </div>

      <div class="space-y-4">
        <h2 class="text-xl font-bold">Order History</h2>

        <div v-if="!orders.length" class="bg-card p-8 text-center text-sm" style="color: var(--color-ink-soft)">
          No orders yet.
        </div>

        <div
          v-for="order in orders"
          :key="order.id"
          class="bg-card p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div class="space-y-1">
            <p class="font-mono-bangul font-bold">{{ order.order_number }}</p>
            <p class="text-xs font-mono-bangul" style="color: var(--color-ink-soft)">
              {{ new Date(order.created_at).toLocaleString() }} · {{ order.items.length }} item(s)
            </p>
          </div>

          <div class="flex items-center gap-4">
            <span class="bg-chip text-xs font-mono-bangul uppercase">{{ order.status }}</span>
            <span class="font-mono-bangul font-bold" style="color: var(--color-primary)">
              {{ formatCents(order.total_cents) }}
            </span>
          </div>
        </div>
      </div>
    </template>

    <!-- Guest Login / Register -->
    <form v-else class="bg-card p-7 sm:p-9 space-y-5 max-w-md mx-auto" @submit.prevent="submitAuth">
      <div class="flex gap-2">
        <button
          type="button"
          class="bg-chip flex-1 justify-center"
          :class="{ 'bg-chip--on': mode === 'login' }"
          @click="mode = 'login'"
        >
          Sign In
        </button>
        <button
          type="button"
          class="bg-chip flex-1 justify-center"
          :class="{ 'bg-chip--on': mode === 'register' }"
          @click="mode = 'register'"
        >
          Create Account
        </button>
      </div>

      <input
        v-if="mode === 'register'"
        v-model="form.name"
        required
        placeholder="Full name"
        class="bg-field"
      />
      <input v-model="form.email" type="email" required placeholder="Email address" class="bg-field" />
      <input
        v-model="form.password"
        type="password"
        required
        minlength="8"
        placeholder="Password (min. 8 characters)"
        class="bg-field"
      />

      <button type="submit" class="bg-btn bg-btn--primary w-full" :disabled="loading">
        {{ loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account' }}
      </button>
    </form>
  </div>
</template>
