<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import type { CardInput } from '../lib/api'

/** Card fields of the checkout. The card goes to the server once, to be charged, and is never kept. */
const model = defineModel<CardInput | null>({ required: true })

const form = reactive({ holder_name: '', number: '', expiry: '', cvv: '' })

function maskNumber(value: string): string {
  return value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim()
}
function maskExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

const complete = computed(() => {
  const [month, year] = form.expiry.split('/')
  return form.holder_name.trim().length > 1 && form.number.replace(/\D/g, '').length >= 12 && month?.length === 2 && year?.length === 2 && form.cvv.length >= 3
})

watch(
  form,
  () => {
    const [month = '', year = ''] = form.expiry.split('/')
    model.value = complete.value
      ? { holder_name: form.holder_name.trim(), number: form.number.replace(/\s/g, ''), expiry_month: month, expiry_year: year, cvv: form.cvv }
      : null
  },
  { deep: true, immediate: true },
)
</script>

<template>
  <div class="space-y-3" role="group" aria-label="Card details">
    <input :value="form.number" class="bg-field" required inputmode="numeric" autocomplete="cc-number" placeholder="Card number" aria-label="Card number" @input="form.number = maskNumber(($event.target as HTMLInputElement).value)" />
    <input v-model="form.holder_name" class="bg-field" required maxlength="100" autocomplete="cc-name" placeholder="Name on the card" aria-label="Name on the card" />
    <div class="grid grid-cols-2 gap-3">
      <input :value="form.expiry" class="bg-field" required inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" aria-label="Expiry date" @input="form.expiry = maskExpiry(($event.target as HTMLInputElement).value)" />
      <input v-model="form.cvv" class="bg-field" required inputmode="numeric" autocomplete="cc-csc" maxlength="4" placeholder="Security code" aria-label="Security code" @input="form.cvv = form.cvv.replace(/\D/g, '')" />
    </div>
    <p class="text-xs bg-soft">The card is sent securely only to charge you. The store does not keep it.</p>
  </div>
</template>
