<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { current, needsChoice, preferencesOpen, saveConsent } from '../lib/privacy'

const visible = computed(() => needsChoice.value || preferencesOpen.value)
const detailed = ref(false)
const analytics = ref(false)
const marketing = ref(false)

watch(
  [preferencesOpen, current],
  () => {
    detailed.value = preferencesOpen.value
    analytics.value = current.value?.analytics ?? false
    marketing.value = current.value?.marketing ?? false
  },
  { immediate: true },
)
</script>

<template>
  <section v-if="visible" aria-label="Cookie preferences" class="bg-card fixed bottom-3 inset-x-3 z-50 mx-auto max-w-2xl p-6 space-y-4" style="border: 1.5px solid var(--color-hairline)">
    <p class="text-sm">
      We keep what your bag and account need. Analytics and marketing cookies only with your permission.
      <router-link to="/privacy" class="underline">Privacy policy</router-link>
    </p>
    <fieldset v-if="detailed" class="space-y-2 text-sm">
      <legend class="sr-only">Categories</legend>
      <label class="flex gap-2"><input type="checkbox" checked disabled /> Necessary (always on)</label>
      <label class="flex gap-2"><input v-model="analytics" type="checkbox" /> Analytics</label>
      <label class="flex gap-2"><input v-model="marketing" type="checkbox" /> Marketing</label>
    </fieldset>
    <div class="flex flex-wrap gap-2">
      <button type="button" class="bg-btn bg-btn--sm bg-btn--primary" @click="saveConsent(true, true)">Accept all</button>
      <button type="button" class="bg-btn bg-btn--sm bg-btn--primary" @click="saveConsent(false, false)">Reject</button>
      <button v-if="detailed" type="button" class="bg-btn bg-btn--sm" @click="saveConsent(analytics, marketing)">Save choices</button>
      <button v-else type="button" class="bg-btn bg-btn--sm" @click="detailed = true">Preferences</button>
    </div>
  </section>
</template>
