<script setup lang="ts">
import { computed } from 'vue'
import { favorites, toggleFavorite } from '../lib/saved'

const props = defineProps<{ slug: string; title: string }>()
const saved = computed(() => favorites.value.includes(props.slug))
</script>

<template>
  <button
    type="button"
    class="bg-btn w-11 h-11 p-0! shrink-0"
    :style="saved ? 'color: #ff4fa3; border-color: #ff4fa3' : ''"
    :aria-pressed="saved"
    :aria-label="saved ? `Remove ${title} from favourites` : `Save ${title} to favourites`"
    @click.prevent.stop="toggleFavorite(slug)"
  >
    <svg class="w-5 h-5" viewBox="0 0 24 24" :fill="saved ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" />
    </svg>
  </button>
</template>
