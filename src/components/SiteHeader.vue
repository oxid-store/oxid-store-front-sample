<script setup lang="ts">
import { activeFlavorId, activeTheme, applyFlavor, applyThemeMode, cart, customer, storeSettings } from '../lib/api'
import { openOverlay } from '../lib/ui'
import { FLAVOR_PRESETS, STORE_CONFIG } from '../store.config'
</script>

<template>
  <div v-if="STORE_CONFIG.announcement" class="text-center text-xs font-bold py-2 px-4" style="background: var(--color-primary); color: var(--color-on-primary)">
    {{ STORE_CONFIG.announcement }}
  </div>
  <header class="sticky top-0 z-30 backdrop-blur-md" style="background: color-mix(in srgb, var(--color-canvas) 84%, transparent); border-bottom: 1px solid var(--color-hairline)">
    <div class="bg-wrap h-18 flex items-center justify-between gap-3">
      <button type="button" class="lg:hidden bg-btn w-11 h-11 p-0! text-lg" aria-label="Open menu" @click="openOverlay('mobile')">≡</button>

      <router-link to="/" class="flex items-center gap-2.5 no-underline mr-auto lg:mr-0 min-w-0">
        <span class="bg-seal text-base! py-1.5! px-2.5!" lang="ko">{{ STORE_CONFIG.hero.hangulSeal }}</span>
        <span class="hidden min-[400px]:block text-lg font-bold truncate" style="color: var(--color-ink)">{{ storeSettings?.store_name || 'OxidStore' }}</span>
      </router-link>

      <nav class="hidden lg:flex items-center gap-7 text-sm font-bold mx-auto">
        <router-link to="/shop" class="no-underline" style="color: var(--color-ink)">Shop</router-link>
        <button type="button" class="font-bold cursor-pointer" aria-haspopup="dialog" @click="openOverlay('menu')">Collections</button>
        <router-link to="/favourites" class="no-underline" style="color: var(--color-ink)">Favourites</router-link>
        <router-link to="/account" class="no-underline" style="color: var(--color-ink)">{{ customer ? customer.name.split(' ')[0] : 'Account' }}</router-link>
      </nav>

      <div class="flex items-center gap-2">
        <div v-if="STORE_CONFIG.showFlavorSwitcher" class="hidden lg:flex items-center gap-1.5 pr-2">
          <button
            v-for="f in FLAVOR_PRESETS"
            :key="f.id"
            type="button"
            class="w-5 h-5 rounded-full cursor-pointer transition-transform hover:scale-125"
            :style="{ background: f.hex, outline: activeFlavorId === f.id ? '2px solid var(--color-ink)' : 'none', outlineOffset: '2px' }"
            :aria-label="f.name"
            :aria-pressed="activeFlavorId === f.id"
            @click="applyFlavor(f)"
          ></button>
          <button
            type="button"
            class="ml-1 text-xs px-2.5 py-1 rounded-full cursor-pointer"
            style="border: 1px solid var(--color-hairline)"
            :aria-label="activeTheme === 'dark' ? 'Switch to day mode' : 'Switch to night mode'"
            @click="applyThemeMode(activeTheme === 'dark' ? 'light' : 'dark')"
          >
            {{ activeTheme === 'dark' ? '☀' : '☾' }}
          </button>
        </div>
        <button type="button" class="bg-btn bg-btn--sm" aria-haspopup="dialog" @click="openOverlay('search')">Search</button>
        <button type="button" class="bg-btn bg-btn--primary bg-btn--sm bg-bag-btn" data-bag-button aria-haspopup="dialog" @click="openOverlay('bag')">
          Bag <span class="text-xs px-2 py-0.5 rounded-full" style="background: rgba(23, 38, 29, 0.16)">{{ cart?.items_count ?? 0 }}</span>
        </button>
      </div>
    </div>
  </header>
</template>
