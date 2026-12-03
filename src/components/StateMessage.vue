<script setup lang="ts">
defineProps<{ big: string; title: string; text: string }>()
</script>

<template>
  <div class="text-center py-10 space-y-4">
    <div class="relative mx-auto w-64 h-64 sm:w-80 sm:h-80 grid place-items-center">
      <span class="bg-film inset-0" aria-hidden="true"></span>
      <span class="font-deco text-7xl sm:text-8xl" style="color: var(--color-primary)">{{ big }}</span>
    </div>
    <h1 class="bg-title">{{ title }}</h1>
    <p class="bg-soft max-w-md mx-auto">{{ text }}</p>
    <div class="flex justify-center gap-3"><slot /></div>
  </div>
</template>
