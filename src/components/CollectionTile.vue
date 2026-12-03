<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { CollectionDto } from '../lib/api'
import { collectionStyle, coverImage, listProducts } from '../lib/catalog'
import { closeOverlay } from '../lib/ui'

const props = defineProps<{ collection: CollectionDto; index: number; large?: boolean }>()
const style = computed(() => collectionStyle(props.collection.slug, props.index))
const count = ref<number | null>(null)
const fallback = ref('')

onMounted(async () => {
  try {
    const data = await listProducts({ collection: props.collection.slug, perPage: 1 })
    count.value = data.total
    if (data.items[0]) fallback.value = coverImage(data.items[0])
  } catch {
    // the tile still links to the collection without a count
  }
})
</script>

<template>
  <router-link
    :to="`/c/${collection.slug}`"
    class="bg-card--lift group relative block overflow-hidden no-underline bg-blob transition-transform hover:-translate-y-1"
    :style="{ background: style.color, color: '#17261D' }"
    @click="closeOverlay"
  >
    <span class="absolute -right-6 -top-6 w-3/4 aspect-square rounded-full bg-white/25"></span>
    <img
      v-if="style.art || fallback"
      :src="style.art || fallback"
      alt=""
      class="absolute right-1 top-2 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3"
      :class="[large ? 'w-3/5 right-6! top-8!' : 'w-3/5', style.art ? '' : 'rounded-full object-cover aspect-square']"
    />
    <span class="absolute left-5 bottom-4 right-3">
      <span class="block font-deco leading-none break-words" :class="large ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'">{{ collection.name.toLowerCase() }}</span>
      <span v-if="count !== null" class="text-xs font-bold">{{ count }} {{ count === 1 ? 'product' : 'products' }}</span>
    </span>
  </router-link>
</template>
