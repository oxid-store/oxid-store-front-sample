<script setup lang="ts">
import { resolveMediaUrl } from '../lib/api'
import { openOverlay, toast } from '../lib/ui'

function viewBag() {
  toast.value = null
  openOverlay('bag')
}
</script>

<template>
  <div class="fixed z-40 right-3 left-3 sm:left-auto top-24" aria-live="polite">
    <Transition name="toast">
      <div v-if="toast" class="flex items-center gap-3 rounded-full p-2.5 sm:max-w-md" style="background: var(--color-card); border: 1.5px solid var(--color-primary); box-shadow: 0 24px 40px -14px rgba(0, 0, 0, 0.6)">
        <span v-if="!toast.plain" class="bg-photo w-12 h-12 rounded-full shrink-0"><img v-if="toast.image" :src="resolveMediaUrl(toast.image)" alt="" /></span>
        <span class="flex-1 min-w-0 text-sm leading-tight">
          <strong class="block">{{ toast.title }}</strong>
          <span v-if="toast.detail" class="block truncate text-xs bg-soft">{{ toast.detail }}</span>
        </span>
        <button v-if="!toast.plain" type="button" class="bg-btn bg-btn--primary bg-btn--sm shrink-0" @click="viewBag">View bag</button>
      </div>
    </Transition>
  </div>
</template>
