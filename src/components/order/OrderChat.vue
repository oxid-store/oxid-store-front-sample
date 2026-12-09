<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { formatDate, listOrderMessages, sendOrderMessage, type OrderMessage } from '../../lib/api'

const props = defineProps<{ orderId: string }>()

const messages = ref<OrderMessage[]>([])
const draft = ref('')
const sending = ref(false)
const error = ref('')

async function load() {
  try {
    messages.value = await listOrderMessages(props.orderId)
  } catch {
    // keep what is on screen; the next refresh tries again
  }
}

async function send() {
  if (!draft.value.trim()) return
  sending.value = true
  error.value = ''
  try {
    await sendOrderMessage(props.orderId, draft.value)
    draft.value = ''
    await load()
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not send the message'
  } finally {
    sending.value = false
  }
}

const time = (iso: string) => `${formatDate(iso)}, ${new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`

let timer: ReturnType<typeof setInterval>
onMounted(() => {
  load()
  timer = setInterval(() => !document.hidden && load(), 15000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <section class="bg-card p-6 space-y-4">
    <h2 class="text-lg font-bold">Messages with the store</h2>
    <p v-if="!messages.length" class="text-sm bg-soft">Questions about this order? Write to us here.</p>
    <div class="space-y-2">
      <div v-for="m in messages" :key="m.id" class="rounded-3xl p-4 text-sm max-w-[85%]" :class="m.from_staff ? '' : 'ml-auto'" :style="m.from_staff ? 'background: var(--color-canvas)' : 'background: var(--color-primary); color: var(--color-on-primary)'">
        <p class="whitespace-pre-wrap break-words">{{ m.body }}</p>
        <p class="text-xs opacity-70 mt-1">{{ m.from_staff ? 'Store' : 'You' }}, {{ time(m.created_at) }}</p>
      </div>
    </div>
    <form class="space-y-3" @submit.prevent="send">
      <textarea v-model="draft" class="bg-field" rows="3" maxlength="2000" placeholder="Write a message" aria-label="Message to the store"></textarea>
      <p v-if="error" class="bg-card bg-error p-3 text-sm" role="alert">{{ error }}</p>
      <button type="submit" class="bg-btn bg-btn--primary" :disabled="sending || !draft.trim()">{{ sending ? 'Sending' : 'Send message' }}</button>
    </form>
  </section>
</template>
