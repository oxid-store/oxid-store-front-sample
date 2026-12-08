<script setup lang="ts">
import { ref } from 'vue'
import { api, logoutCustomer } from '../lib/api'

const password = ref('')
const confirmed = ref(false)
const busy = ref(false)
const error = ref('')

async function download() {
  error.value = ''
  try {
    const data = await api<unknown>('/api/v1/storefront/account/export')
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'my-data.json'
    link.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not build the file'
  }
}

async function remove() {
  error.value = ''
  busy.value = true
  try {
    await api('/api/v1/storefront/account/delete', { method: 'POST', body: JSON.stringify({ password: password.value }) })
    logoutCustomer()
    localStorage.removeItem('oxidstore_cart_id')
    window.location.assign('/')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not delete the account'
    busy.value = false
  }
}
</script>

<template>
  <details class="bg-card p-6">
    <summary class="font-bold cursor-pointer">Your data</summary>
    <div class="space-y-5 pt-5">
      <button type="button" class="bg-btn bg-btn--sm" @click="download">Download my data</button>
      <form class="space-y-3 max-w-md" @submit.prevent="remove">
        <p class="text-sm bg-soft">Deleting your account erases your personal data and cannot be undone. Orders are kept without your identity for tax records.</p>
        <input v-model="password" class="bg-field" type="password" required placeholder="Your password" aria-label="Your password" autocomplete="current-password" />
        <label class="flex gap-2 text-sm"><input v-model="confirmed" type="checkbox" required /> I want to delete my account</label>
        <p v-if="error" class="bg-card bg-error p-4 text-sm" role="alert">{{ error }}</p>
        <button type="submit" class="bg-btn bg-btn--sm" :disabled="busy || !confirmed">{{ busy ? 'Deleting' : 'Delete account' }}</button>
      </form>
    </div>
  </details>
</template>
