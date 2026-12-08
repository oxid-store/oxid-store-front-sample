<script setup lang="ts">
import { storeSettings } from '../lib/api'
import { preferencesOpen } from '../lib/privacy'
import { INFO_GROUPS } from '../content/pages'
import { STORE_CONFIG } from '../store.config'
</script>

<template>
  <footer class="mt-20 pt-14 pb-8" style="background: var(--color-card); border-top: 1px solid var(--color-hairline)">
    <div class="bg-wrap space-y-10">
      <div class="grid grid-cols-2 md:grid-cols-5 gap-8 text-sm">
        <div class="col-span-2 space-y-3">
          <p class="text-xl font-bold">{{ storeSettings?.store_name || 'OxidStore' }}</p>
          <p class="bg-soft max-w-xs">{{ storeSettings?.store_description || 'Small joys in bright colours.' }}</p>
          <a v-if="storeSettings?.support_email" :href="`mailto:${storeSettings.support_email}`" class="bg-price">{{ storeSettings.support_email }}</a>
        </div>
        <nav v-for="group in INFO_GROUPS" :key="group.name" class="flex flex-col items-start gap-2" :aria-label="group.name">
          <p class="font-bold">{{ group.name }}</p>
          <router-link v-for="page in group.pages" :key="page.slug" :to="`/${page.slug}`" class="bg-soft no-underline hover:underline first-letter:uppercase">
            {{ page.title }}
          </router-link>
        </nav>
      </div>
      <p class="text-center font-deco leading-none whitespace-nowrap text-[12vw] xl:text-[150px]" style="color: var(--color-primary)" aria-hidden="true">pop pop pop!</p>
      <div class="flex flex-wrap justify-between gap-3 text-xs bg-soft">
        <span>{{ STORE_CONFIG.footerTagline }}</span>
        <button type="button" class="underline cursor-pointer" @click="preferencesOpen = true">Cookie preferences</button>
        <span>Prices in {{ storeSettings?.default_currency || 'USD' }}</span>
      </div>
    </div>
  </footer>
</template>
