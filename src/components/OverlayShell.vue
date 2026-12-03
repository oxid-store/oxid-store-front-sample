<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { closeOverlay } from '../lib/ui'

defineProps<{ variant: 'sheet' | 'menu' | 'search' | 'full'; label: string }>()
const panel = ref<HTMLElement | null>(null)
let previous: HTMLElement | null = null

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled])'

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') return closeOverlay()
  if (event.key !== 'Tab' || !panel.value) return
  const items = [...panel.value.querySelectorAll<HTMLElement>(FOCUSABLE)]
  if (!items.length) return
  const edge = event.shiftKey ? items[0] : items[items.length - 1]
  if (document.activeElement === edge || !panel.value.contains(document.activeElement)) {
    event.preventDefault()
    ;(event.shiftKey ? items[items.length - 1] : items[0]).focus()
  }
}

onMounted(async () => {
  previous = document.activeElement as HTMLElement | null
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKey)
  await nextTick()
  ;(panel.value?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.value)?.focus()
})

onBeforeUnmount(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKey)
  previous?.focus()
})
</script>

<template>
  <div class="bg-scrim" @click.self="closeOverlay">
    <div ref="panel" class="bg-panel" :class="`bg-panel--${variant}`" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1">
      <slot />
    </div>
  </div>
</template>
