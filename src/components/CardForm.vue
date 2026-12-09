<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { CardInput } from '../lib/api'

/** Card fields of the checkout. The card goes to the server once, to be charged, and is never kept. */
const model = defineModel<CardInput | null>({ required: true })
/**
 * `hasDelivery`: the order has a delivery address, so the billing address can be "the same", which is
 * the default. Without it (a digital order) the billing address is always asked, because the gateway
 * needs the zip code, street number and phone of whoever holds the card.
 */
const props = defineProps<{ hasDelivery?: boolean }>()
const sameAsDelivery = ref(true)
const askAddress = computed(() => !props.hasDelivery || !sameAsDelivery.value)

const form = reactive({ holder_name: '', number: '', expiry: '', cvv: '', zip: '', street_number: '', phone: '' })

function maskNumber(value: string): string {
  return value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim()
}
function maskZip(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8)
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
}
function maskExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

const complete = computed(() => {
  const [month, year] = form.expiry.split('/')
  return form.holder_name.trim().length > 1 && form.number.replace(/\D/g, '').length >= 12 && month?.length === 2 && year?.length === 2 && form.cvv.length >= 3 && (!askAddress.value || (form.zip.replace(/\D/g, '').length === 8 && form.street_number.trim() !== '' && form.phone.replace(/\D/g, '').length >= 10))
})

watch(
  [form, sameAsDelivery],
  () => {
    const [month = '', year = ''] = form.expiry.split('/')
    model.value = complete.value
      ? {
          holder_name: form.holder_name.trim(),
          number: form.number.replace(/\s/g, ''),
          expiry_month: month,
          expiry_year: year,
          cvv: form.cvv,
          ...(askAddress.value ? { billing_zip: form.zip, billing_number: form.street_number.trim(), billing_phone: form.phone } : {}),
        }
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
    <label v-if="hasDelivery" class="flex items-center gap-2 text-sm cursor-pointer">
      <input v-model="sameAsDelivery" type="checkbox" style="accent-color: var(--color-primary)" />
      Billing address is the same as delivery
    </label>
    <div v-if="askAddress" class="grid grid-cols-2 gap-3">
      <input :value="form.zip" class="bg-field" required inputmode="numeric" autocomplete="postal-code" placeholder="Zip code" aria-label="Zip code" @input="form.zip = maskZip(($event.target as HTMLInputElement).value)" />
      <input v-model="form.street_number" class="bg-field" required maxlength="20" autocomplete="off" placeholder="Street number" aria-label="Street number" />
      <input v-model="form.phone" class="bg-field col-span-2" required inputmode="tel" autocomplete="tel" placeholder="Phone" aria-label="Phone" />
    </div>
    <p class="text-xs bg-soft">The card is sent securely only to charge you. The store does not keep it.</p>
  </div>
</template>
