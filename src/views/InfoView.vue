<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeSettings } from '../lib/api'
import { INFO_PAGES } from '../content/pages'
import { legalPage, textBlocks, type LegalPage } from '../lib/privacy'

const route = useRoute()
const page = computed(() => INFO_PAGES.find((p) => p.slug === route.meta.slug))

// Privacy and terms written in the Admin replace the sample text.
const published = ref<LegalPage | null>(null)
const blocks = computed(() => textBlocks(published.value?.content ?? ''))
watch(
  () => route.meta.slug,
  async (slug) => {
    published.value = null
    if (slug === 'privacy' || slug === 'terms') published.value = await legalPage(slug).catch(() => null)
  },
  { immediate: true },
)
</script>

<template>
  <article v-if="published" class="bg-wrap max-w-3xl! space-y-8">
    <h1 class="font-deco text-5xl sm:text-6xl leading-none" style="color: var(--color-ink)">{{ published.title }}</h1>
    <div class="bg-card p-7 sm:p-10 space-y-5 text-sm leading-relaxed">
      <template v-for="(block, index) in blocks" :key="index">
        <h2 v-if="block.kind === 'heading'" class="text-lg font-bold">{{ block.lines[0] }}</h2>
        <ul v-else-if="block.kind === 'list'" class="list-disc pl-5 space-y-1">
          <li v-for="(line, i) in block.lines" :key="i">{{ line }}</li>
        </ul>
        <p v-else class="whitespace-pre-line">{{ block.lines[0] }}</p>
      </template>
    </div>
  </article>

  <article v-else-if="page" class="bg-wrap max-w-3xl! space-y-8">
    <header class="space-y-3">
      <h1 class="font-deco text-5xl sm:text-6xl leading-none" style="color: var(--color-ink)">
        {{ page.title }}
      </h1>
      <p class="text-lg" style="color: var(--color-ink-soft)">{{ page.intro }}</p>
    </header>

    <div class="bg-card p-7 sm:p-10 space-y-7">
      <section v-for="section in page.sections" :key="section.heading" class="space-y-2">
        <h2 class="text-lg font-bold" style="color: var(--color-ink)">{{ section.heading }}</h2>
        <p class="text-sm leading-relaxed" style="color: var(--color-ink-soft)">{{ section.body }}</p>
      </section>

      <p v-if="page.showSupportEmail && storeSettings?.support_email" class="text-sm font-bold">
        <a :href="`mailto:${storeSettings.support_email}`" style="color: var(--color-primary)">
          {{ storeSettings.support_email }}
        </a>
      </p>
    </div>

    <router-link v-if="page.action" :to="page.action.to" class="bg-btn bg-btn--primary">
      {{ page.action.label }}
    </router-link>
  </article>
</template>
