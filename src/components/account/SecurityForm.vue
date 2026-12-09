<script setup lang="ts">
import { reactive, ref } from 'vue'
import { changePassword, customer } from '../../lib/api'
import { notify } from '../../lib/ui'

const form = reactive({ current: '', next: '', confirm: '' })
const saving = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  if (form.next !== form.confirm) {
    error.value = 'The confirmation does not match the new password.'
    return
  }
  saving.value = true
  try {
    await changePassword(form.current, form.next)
    Object.assign(form, { current: '', next: '', confirm: '' })
    notify('Password changed', 'Your other sessions were signed out.')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not change the password'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="bg-card p-6 space-y-5">
    <h2 class="text-lg font-bold">Change password</h2>
    <form class="space-y-4 max-w-md" @submit.prevent="submit">
      <input :value="customer?.email" autocomplete="username" class="hidden" readonly />
      <label class="block space-y-1.5"><span class="text-xs bg-soft">Current password</span><input v-model="form.current" class="bg-field" type="password" required autocomplete="current-password" /></label>
      <label class="block space-y-1.5"><span class="text-xs bg-soft">New password, 8 characters or more</span><input v-model="form.next" class="bg-field" type="password" required minlength="8" autocomplete="new-password" /></label>
      <label class="block space-y-1.5"><span class="text-xs bg-soft">Confirm the new password</span><input v-model="form.confirm" class="bg-field" type="password" required minlength="8" autocomplete="new-password" /></label>
      <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
      <button type="submit" class="bg-btn bg-btn--primary" :disabled="saving">{{ saving ? 'Saving' : 'Change password' }}</button>
    </form>
  </section>
</template>
