<script setup lang="ts">
import { ref } from 'vue'
import { customer, updateProfile } from '../../lib/api'
import { notify } from '../../lib/ui'

const name = ref(customer.value?.name ?? '')
const document = ref(customer.value?.document ?? '')
const phone = ref(customer.value?.phone ?? '')
const saving = ref(false)
const error = ref('')

async function submit() {
  saving.value = true
  error.value = ''
  try {
    await updateProfile({ name: name.value, document: document.value, phone: phone.value })
    document.value = customer.value?.document ?? ''
    phone.value = customer.value?.phone ?? ''
    notify('Details saved')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not save your details'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="bg-card p-6 space-y-5">
    <h2 class="text-lg font-bold">My details</h2>
    <form class="space-y-4 max-w-md" @submit.prevent="submit">
      <label class="block space-y-1.5"><span class="text-xs bg-soft">Name</span><input v-model="name" class="bg-field" required maxlength="150" autocomplete="name" /></label>
      <label class="block space-y-1.5"><span class="text-xs bg-soft">Email</span><input :value="customer?.email" class="bg-field" disabled /></label>
      <label class="block space-y-1.5"><span class="text-xs bg-soft">Tax ID (CPF, CNPJ or similar)</span><input v-model="document" class="bg-field" maxlength="64" placeholder="Optional" /></label>
      <label class="block space-y-1.5"><span class="text-xs bg-soft">Phone</span><input v-model="phone" class="bg-field" type="tel" maxlength="32" autocomplete="tel" placeholder="Optional" /></label>
      <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
      <button type="submit" class="bg-btn bg-btn--primary" :disabled="saving">{{ saving ? 'Saving' : 'Save details' }}</button>
    </form>
  </section>
</template>
