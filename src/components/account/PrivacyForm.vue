<script setup lang="ts">
import { ref } from 'vue'
import { api, logoutCustomer } from '../../lib/api'
import { preferencesOpen } from '../../lib/privacy'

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
    error.value = err instanceof Error ? err.message : 'Could not prepare the file'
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
  <section class="bg-card p-6 space-y-5">
    <h2 class="text-lg font-bold">Your data</h2>
    <div class="flex flex-wrap gap-3">
      <button type="button" class="bg-btn" @click="download">Download my data</button>
      <button type="button" class="bg-btn" @click="preferencesOpen = true">Cookie preferences</button>
    </div>
    <form class="space-y-3 max-w-md pt-5" style="border-top: 1px solid var(--color-hairline)" @submit.prevent="remove">
      <p class="text-sm bg-soft">Deleting your account erases your personal data and cannot be undone. Orders are kept without your name, as tax law requires.</p>
      <label class="block space-y-1.5"><span class="text-xs bg-soft">Password</span><input v-model="password" class="bg-field" type="password" required autocomplete="current-password" /></label>
      <label class="flex gap-2 text-sm"><input v-model="confirmed" type="checkbox" required style="accent-color: var(--color-primary)" /> I want to delete my account</label>
      <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
      <button type="submit" class="bg-btn" style="background: #ff4fa3; color: #17261d" :disabled="busy || !confirmed">{{ busy ? 'Deleting' : 'Delete account' }}</button>
    </form>
  </section>
</template>
