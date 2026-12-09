<script setup lang="ts">
import { onMounted } from 'vue'
import { activeFlavorId, activeTheme, applyFlavor, applyThemeMode, customer } from '../lib/api'
import { collections, collectionStyle, loadCollections } from '../lib/catalog'
import { closeOverlay } from '../lib/ui'
import { FLAVOR_PRESETS, STORE_CONFIG } from '../store.config'
import OverlayShell from './OverlayShell.vue'

onMounted(loadCollections)
</script>

<template>
  <OverlayShell variant="full" label="Menu">
    <div class="min-h-full flex flex-col gap-3 p-5">
      <button type="button" class="bg-btn bg-btn--sm self-end" data-autofocus @click="closeOverlay">Close</button>
      <router-link to="/shop" class="font-deco text-3xl no-underline py-2" style="color: var(--color-ink)" @click="closeOverlay">all products</router-link>
      <router-link
        v-for="(c, i) in collections"
        :key="c.id"
        :to="`/c/${c.slug}`"
        class="flex items-center gap-4 font-deco text-3xl no-underline py-2"
        style="color: var(--color-ink)"
        @click="closeOverlay"
      >
        <span class="w-10 h-10 rounded-full grid place-items-center" :style="{ background: collectionStyle(c.slug, i).color }">
          <img v-if="collectionStyle(c.slug, i).art" :src="collectionStyle(c.slug, i).art" alt="" class="w-9 h-9" />
        </span>
        {{ c.name.toLowerCase() }}
      </router-link>

      <div class="mt-auto space-y-3 pt-6">
        <div v-if="STORE_CONFIG.showFlavorSwitcher" class="flex items-center gap-3">
          <button
            v-for="f in FLAVOR_PRESETS"
            :key="f.id"
            type="button"
            class="w-8 h-8 rounded-full cursor-pointer"
            :style="{ background: f.hex, outline: activeFlavorId === f.id ? '2px solid var(--color-ink)' : 'none', outlineOffset: '2px' }"
            :aria-label="f.name"
            :aria-pressed="activeFlavorId === f.id"
            @click="applyFlavor(f)"
          ></button>
          <button type="button" class="bg-btn bg-btn--sm ml-auto" @click="applyThemeMode(activeTheme === 'dark' ? 'light' : 'dark')">
            {{ activeTheme === 'dark' ? 'Day mode' : 'Night mode' }}
          </button>
        </div>
        <router-link to="/account" class="bg-btn bg-btn--primary w-full" @click="closeOverlay">{{ customer ? 'My account' : 'Sign in' }}</router-link>
        <router-link to="/favourites" class="bg-btn w-full" @click="closeOverlay">Favourites</router-link>
        <router-link to="/track-order" class="bg-btn w-full" @click="closeOverlay">Track an order</router-link>
      </div>
    </div>
  </OverlayShell>
</template>
