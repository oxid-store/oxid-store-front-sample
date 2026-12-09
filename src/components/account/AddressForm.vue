<script setup lang="ts">
import { reactive, ref } from 'vue'
import { customer, lookupZip, saveAddress, type CustomerAddress } from '../../lib/api'
import { notify } from '../../lib/ui'

const props = defineProps<{ address: CustomerAddress | null }>()
const emit = defineEmits<{ saved: []; cancel: [] }>()

const a = props.address
const form = reactive({
  label: a?.label ?? '',
  recipient_name: a?.recipient_name ?? customer.value?.name ?? '',
  phone: a?.phone ?? '',
  zip: a?.zip ?? '',
  street: a?.street ?? '',
  number: a?.number ?? '',
  complement: a?.complement ?? '',
  neighborhood: a?.neighborhood ?? '',
  city: a?.city ?? '',
  state: a?.state ?? '',
  is_default: a?.is_default ?? false,
})

const saving = ref(false)
const lookingUp = ref(false)
const error = ref('')

// Only when typing: opening a saved address must not overwrite what the customer changed.
async function onZipInput() {
  const zip = form.zip.replace(/\D/g, '')
  if (zip.length !== 8) return
  lookingUp.value = true
  try {
    const found = await lookupZip(zip)
    if (form.zip.replace(/\D/g, '') !== zip) return
    form.street = found.street || form.street
    form.neighborhood = found.neighborhood || form.neighborhood
    form.city = found.city
    form.state = found.state
  } catch {
    // ZIP not found or no address plugin installed: fill in by hand
  } finally {
    lookingUp.value = false
  }
}

async function submit() {
  saving.value = true
  error.value = ''
  try {
    await saveAddress({ ...form }, props.address?.id)
    notify('Address saved')
    emit('saved')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not save the address'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="grid grid-cols-6 gap-3" @submit.prevent="submit">
    <label class="col-span-6 sm:col-span-3 space-y-1.5">
      <span class="text-xs bg-soft">ZIP or postal code{{ lookingUp ? ', looking it up' : '' }}</span>
      <input v-model="form.zip" class="bg-field" required maxlength="20" autocomplete="postal-code" @input="onZipInput" />
    </label>
    <label class="col-span-6 sm:col-span-3 space-y-1.5">
      <span class="text-xs bg-soft">Name of the address</span>
      <input v-model="form.label" class="bg-field" maxlength="60" placeholder="Home, Work" />
    </label>
    <label class="col-span-6 sm:col-span-4 space-y-1.5">
      <span class="text-xs bg-soft">Street</span>
      <input v-model="form.street" class="bg-field" required maxlength="200" autocomplete="address-line1" />
    </label>
    <label class="col-span-6 sm:col-span-2 space-y-1.5">
      <span class="text-xs bg-soft">Number</span>
      <input v-model="form.number" class="bg-field" required maxlength="30" />
    </label>
    <label class="col-span-6 sm:col-span-3 space-y-1.5">
      <span class="text-xs bg-soft">Complement</span>
      <input v-model="form.complement" class="bg-field" maxlength="120" />
    </label>
    <label class="col-span-6 sm:col-span-3 space-y-1.5">
      <span class="text-xs bg-soft">Neighbourhood</span>
      <input v-model="form.neighborhood" class="bg-field" maxlength="120" />
    </label>
    <label class="col-span-6 sm:col-span-4 space-y-1.5">
      <span class="text-xs bg-soft">City</span>
      <input v-model="form.city" class="bg-field" required maxlength="120" autocomplete="address-level2" />
    </label>
    <label class="col-span-6 sm:col-span-2 space-y-1.5">
      <span class="text-xs bg-soft">State</span>
      <input v-model="form.state" class="bg-field" required maxlength="60" autocomplete="address-level1" />
    </label>
    <label class="col-span-6 sm:col-span-3 space-y-1.5">
      <span class="text-xs bg-soft">Recipient</span>
      <input v-model="form.recipient_name" class="bg-field" required maxlength="150" autocomplete="name" />
    </label>
    <label class="col-span-6 sm:col-span-3 space-y-1.5">
      <span class="text-xs bg-soft">Phone</span>
      <input v-model="form.phone" class="bg-field" type="tel" maxlength="32" autocomplete="tel" />
    </label>
    <label v-if="!address?.is_default" class="col-span-6 flex items-center gap-2 text-sm">
      <input v-model="form.is_default" type="checkbox" style="accent-color: var(--color-primary)" />
      Use as my default address
    </label>
    <p v-if="error" class="col-span-6 bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
    <div class="col-span-6 flex gap-3">
      <button type="submit" class="bg-btn bg-btn--primary" :disabled="saving">{{ saving ? 'Saving' : 'Save address' }}</button>
      <button type="button" class="bg-btn" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>
