<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, logoutCustomer } from '../lib/api'

const route = useRoute()
const resetting = computed(() => route.name === 'reset-password')
const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))
const email = ref('')
const password = ref('')
const error = ref('')
const done = ref(false)
const busy = ref(false)

watch(resetting, () => {
  done.value = false
  error.value = ''
})

async function submit() {
  error.value = ''
  busy.value = true
  try {
    if (resetting.value) {
      await api('/api/v1/storefront/auth/password/reset', { method: 'POST', body: JSON.stringify({ token: token.value, password: password.value }) })
      // A new password ends every open session.
      logoutCustomer()
      password.value = ''
    } else {
      await api('/api/v1/storefront/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email: email.value }) })
    }
    done.value = true
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Something went wrong'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="bg-wrap">
    <div class="bg-card p-7 sm:p-10 space-y-4 w-full max-w-lg mx-auto">
      <h1 class="font-deco font-normal text-5xl">{{ resetting ? 'new password' : 'forgot it?' }}</h1>
      <p v-if="error" class="bg-card bg-error p-4 text-sm" role="alert">{{ error }}</p>
      <p v-if="done" role="status">{{ resetting ? 'Password saved. Sign in with the new one.' : 'If that email has an account, a link is on its way.' }}</p>
      <form v-else class="space-y-4" @submit.prevent="submit">
        <input v-if="resetting" v-model="password" class="bg-field" type="password" required minlength="8" placeholder="New password, 8 characters or more" aria-label="New password" autocomplete="new-password" />
        <input v-else v-model="email" class="bg-field" type="email" required placeholder="Email address" aria-label="Email address" autocomplete="email" />
        <button type="submit" class="bg-btn bg-btn--primary w-full py-4!" :disabled="busy">{{ busy ? 'Please wait' : resetting ? 'Save password' : 'Send me a link' }}</button>
      </form>
      <router-link to="/account" class="inline-block text-sm underline bg-soft">Back to sign in</router-link>
    </div>
  </div>
</template>
