<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { api, resolveMediaUrl } from '../../lib/api'

interface DownloadItem {
  grant_id: string
  file_name: string
  size_bytes: number
  downloads_left: number
  max_downloads: number
  revoked: boolean
  url: string | null
}

const props = defineProps<{ orderId: string; status: string }>()
const items = ref<DownloadItem[]>([])

function size(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

async function load() {
  try {
    items.value = await api<DownloadItem[]>(`/api/v1/storefront/orders/${props.orderId}/downloads`)
  } catch {
    items.value = []
  }
}

onMounted(load)
// Payment confirmed or refunded: ask again.
watch(() => props.status, load)
</script>

<template>
  <section v-if="items.length" class="bg-card p-6 space-y-3">
    <h2 class="text-lg font-bold">Your downloads</h2>
    <p v-if="status === 'pending_payment'" class="text-sm bg-soft">The files are available as soon as the payment is confirmed.</p>
    <ul class="space-y-3">
      <li v-for="d in items" :key="d.grant_id" class="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div class="min-w-0">
          <p class="break-all">{{ d.file_name }}</p>
          <p class="text-xs bg-soft">{{ size(d.size_bytes) }}, {{ d.downloads_left }} of {{ d.max_downloads }} downloads left</p>
        </div>
        <a v-if="d.url && d.downloads_left > 0" :href="resolveMediaUrl(d.url)" class="bg-btn bg-btn--sm bg-btn--primary">Download</a>
        <span v-else-if="d.revoked || status === 'canceled'" class="text-xs bg-soft">Access ended</span>
        <span v-else-if="d.downloads_left === 0" class="text-xs bg-soft">Limit reached. Ask the store in the messages of this order.</span>
        <span v-else class="text-xs bg-soft">Waiting for payment</span>
      </li>
    </ul>
  </section>
</template>
