<script setup lang="ts">
defineProps<{ quantity: number; max: number; min?: number; small?: boolean }>()
defineEmits<{ change: [value: number] }>()
</script>

<template>
  <div class="inline-flex items-center rounded-full" style="border: 1.5px solid var(--color-line)">
    <button
      type="button"
      class="rounded-full font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
      :class="small ? 'w-8 h-7' : 'w-12 h-13'"
      aria-label="Decrease quantity"
      :disabled="quantity <= (min ?? 1)"
      @click="$emit('change', quantity - 1)"
    >
      −
    </button>
    <span class="min-w-6 text-center text-sm font-bold" aria-live="polite">{{ quantity }}</span>
    <button
      type="button"
      class="rounded-full font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
      :class="small ? 'w-8 h-7' : 'w-12 h-13'"
      aria-label="Increase quantity"
      :disabled="quantity >= max"
      @click="$emit('change', quantity + 1)"
    >
      +
    </button>
  </div>
</template>
