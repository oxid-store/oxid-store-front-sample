<script setup lang="ts">
import {
  activeFlavorId,
  activeTheme,
  applyFlavor,
  applyThemeMode,
  cart,
  customer,
  storeSettings,
} from './lib/api'
import { FLAVOR_PRESETS, STORE_CONFIG } from './store.config'

function toggleTheme() {
  applyThemeMode(activeTheme.value === 'dark' ? 'light' : 'dark')
}
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <!-- Top Announcement Bar -->
    <div
      v-if="STORE_CONFIG.announcement"
      class="text-center text-[11px] font-mono-bangul tracking-widest uppercase py-2 px-4"
      style="background: var(--color-primary); color: var(--color-on-primary)"
    >
      {{ STORE_CONFIG.announcement }}
    </div>

    <!-- Bangul Soap-Film Header -->
    <header
      class="sticky top-0 z-30 backdrop-blur-md"
      style="
        background: color-mix(in srgb, var(--color-canvas) 82%, transparent);
        border-bottom: 1px solid var(--color-hairline);
      "
    >
      <div class="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
        <router-link to="/" class="flex items-center gap-3 no-underline">
          <span class="bg-seal text-lg! py-1.5! px-3!" lang="ko">{{ STORE_CONFIG.hero.hangulSeal }}</span>
          <span class="text-xl font-bold tracking-tight" style="color: var(--color-ink)">
            {{ storeSettings?.store_name || 'OxidStore' }}<span style="color: var(--color-primary)">.</span>
          </span>
        </router-link>

        <nav class="flex items-center gap-3 sm:gap-5 text-sm font-bold">
          <router-link
            to="/"
            class="hidden sm:inline transition-opacity hover:opacity-75"
            style="color: var(--color-ink)"
          >
            Shop
          </router-link>
          <router-link
            to="/account"
            class="transition-opacity hover:opacity-75"
            style="color: var(--color-ink)"
          >
            {{ customer ? customer.name.split(' ')[0] : 'Account' }}
          </router-link>

          <!-- Live Bangul Flavor + Day/Night Switcher -->
          <div v-if="STORE_CONFIG.showFlavorSwitcher" class="hidden md:flex items-center gap-1.5 pl-2">
            <button
              v-for="flavor in FLAVOR_PRESETS"
              :key="flavor.id"
              type="button"
              class="w-5 h-5 rounded-full cursor-pointer transition-transform hover:scale-125"
              :style="{
                background: flavor.hex,
                outline: activeFlavorId === flavor.id ? '2px solid var(--color-ink)' : 'none',
                outlineOffset: '2px',
              }"
              :title="`${flavor.name} (${flavor.hangul})`"
              :aria-label="flavor.name"
              @click="applyFlavor(flavor)"
            ></button>
            <button
              type="button"
              class="ml-1 text-xs font-mono-bangul px-2.5 py-1 rounded-full cursor-pointer"
              style="border: 1px solid var(--color-hairline); color: var(--color-ink-soft)"
              :title="activeTheme === 'dark' ? 'Switch to Day mode' : 'Switch to Night mode'"
              @click="toggleTheme"
            >
              {{ activeTheme === 'dark' ? '☀' : '☾' }}
            </button>
          </div>

          <router-link to="/cart" class="bg-btn bg-btn--primary bg-btn--sm">
            <span>Bag</span>
            <span
              class="font-mono-bangul text-xs px-2 py-0.5 rounded-full"
              style="background: rgba(23, 38, 29, 0.16)"
            >
              {{ cart?.items_count ?? 0 }}
            </span>
          </router-link>
        </nav>
      </div>
    </header>

    <main class="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10">
      <router-view />
    </main>

    <footer
      class="mt-20 py-10"
      style="
        background: color-mix(in srgb, var(--color-card) 70%, transparent);
        border-top: 1px solid var(--color-hairline);
      "
    >
      <div class="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div class="flex items-center gap-3">
          <span class="font-bold" style="color: var(--color-ink)">
            {{ storeSettings?.store_name || 'OxidStore' }}
          </span>
          <span class="font-mono-bangul" style="color: var(--color-ink-soft)">
            · {{ storeSettings?.default_currency || 'USD' }}
          </span>
        </div>
        <span style="color: var(--color-ink-soft)">
          {{ storeSettings?.support_email || STORE_CONFIG.footerTagline }}
        </span>
      </div>
    </footer>
  </div>
</template>
