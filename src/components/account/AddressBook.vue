<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { deleteAddress, listAddresses, setDefaultAddress, type CustomerAddress } from '../../lib/api'
import { askConfirm, notify } from '../../lib/ui'
import AddressForm from './AddressForm.vue'

const addresses = ref<CustomerAddress[]>([])
const editing = ref<CustomerAddress | null>(null)
const formOpen = ref(false)
const loading = ref(true)
const error = ref('')

async function load() {
  error.value = ''
  try {
    addresses.value = await listAddresses()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not load your addresses'
  } finally {
    loading.value = false
  }
}

function open(address: CustomerAddress | null) {
  editing.value = address
  formOpen.value = true
}

async function onSaved() {
  formOpen.value = false
  await load()
}

async function run(action: () => Promise<unknown>, message: string) {
  try {
    await action()
    notify(message)
    await load()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not update the address'
  }
}

async function remove(a: CustomerAddress) {
  const ok = await askConfirm({ title: 'Delete this address?', message: a.label || a.street, confirmLabel: 'Delete', cancelLabel: 'Keep it', danger: true })
  if (ok) run(() => deleteAddress(a.id), 'Address deleted')
}

onMounted(load)
</script>

<template>
  <section class="bg-card p-6 space-y-5">
    <div class="flex items-center justify-between gap-3">
      <h2 class="text-lg font-bold">{{ formOpen ? (editing ? 'Edit address' : 'New address') : 'My addresses' }}</h2>
      <button v-if="!formOpen" type="button" class="bg-btn bg-btn--primary bg-btn--sm" @click="open(null)">Add address</button>
    </div>

    <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
    <AddressForm v-if="formOpen" :address="editing" @saved="onSaved" @cancel="formOpen = false" />

    <template v-else>
      <p v-if="loading" class="text-sm bg-soft">Loading</p>
      <p v-else-if="!addresses.length" class="text-sm bg-soft">No saved addresses yet. Add one to check out faster.</p>
      <article v-for="a in addresses" :key="a.id" class="rounded-3xl p-4 space-y-2 text-sm" style="background: var(--color-canvas)">
        <div class="flex flex-wrap items-center gap-2">
          <strong>{{ a.label || a.recipient_name }}</strong>
          <span v-if="a.is_default" class="bg-pill">Default</span>
        </div>
        <p class="bg-soft">
          {{ a.recipient_name }}<br />
          {{ a.street }}, {{ a.number }}{{ a.complement ? `, ${a.complement}` : '' }}<br />
          {{ [a.neighborhood, a.city, a.state].filter(Boolean).join(', ') }}, {{ a.zip }}
        </p>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="bg-btn bg-btn--sm" @click="open(a)">Edit</button>
          <button v-if="!a.is_default" type="button" class="bg-btn bg-btn--sm" @click="run(() => setDefaultAddress(a.id), 'Default address changed')">Make default</button>
          <button type="button" class="bg-btn bg-btn--sm" @click="remove(a)">Delete</button>
        </div>
      </article>
    </template>
  </section>
</template>
