<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeSettings } from '../lib/api'
import { INFO_PAGES } from '../content/pages'
import { legalPage, textBlocks, type LegalPage } from '../lib/privacy'
import TextBlocks from '../components/TextBlocks.vue'

const route = useRoute()
const page = computed(() => INFO_PAGES.find((p) => p.slug === route.meta.slug))

// The legal pages are written in the OxidStore Admin; the text in `content/pages` is only the fallback.
const LEGAL = ['privacy', 'terms']
const legal = ref<LegalPage | null>(null)
watch(
  () => route.meta.slug,
  async (slug) => {
    legal.value = LEGAL.includes(String(slug)) ? await legalPage(String(slug)).catch(() => null) : null
  },
  { immediate: true },
)
const legalBlocks = computed(() => textBlocks(legal.value?.content ?? ''))
</script>

<template>
  <article v-if="legal" class="bg-wrap max-w-3xl! space-y-8">
    <h1 class="font-deco text-5xl sm:text-6xl leading-none" style="color: var(--color-ink)">{{ legal.title }}</h1>
    <div class="bg-card p-7 sm:p-10"><TextBlocks :blocks="legalBlocks" /></div>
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
