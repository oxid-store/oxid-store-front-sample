<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { answerConfirm, confirmState } from '../lib/ui'

const safeButton = ref<HTMLButtonElement | null>(null)
const okButton = ref<HTMLButtonElement | null>(null)
let opener: HTMLElement | null = null

watch(confirmState, async (state) => {
  if (state) {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    await nextTick()
    // An action that cannot be undone starts on the safe button, so Enter does not delete by accident.
    ;(state.danger ? safeButton.value : okButton.value)?.focus()
  } else {
    opener?.focus()
    opener = null
  }
})

function onKey(e: KeyboardEvent) {
  if (confirmState.value && e.key === 'Escape') answerConfirm(false)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <Transition name="overlay">
    <div v-if="confirmState" class="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4" style="background: rgba(23, 38, 29, 0.55)" @click.self="answerConfirm(false)">
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" :aria-describedby="confirmState.message ? 'confirm-message' : undefined" class="bg-card w-full max-w-sm p-6 space-y-5">
        <div class="space-y-1.5">
          <h2 id="confirm-title" class="text-lg font-bold">{{ confirmState.title }}</h2>
          <p v-if="confirmState.message" id="confirm-message" class="text-sm bg-soft break-words">{{ confirmState.message }}</p>
        </div>
        <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button ref="safeButton" type="button" class="bg-btn" @click="answerConfirm(false)">{{ confirmState.cancelLabel ?? 'Cancel' }}</button>
          <button ref="okButton" type="button" class="bg-btn" :class="{ 'bg-btn--primary': !confirmState.danger }" :style="confirmState.danger ? 'background: #ff4fa3; color: #17261d' : ''" @click="answerConfirm(true)">
            {{ confirmState.confirmLabel ?? 'Confirm' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
