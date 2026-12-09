<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import ConfirmDialog from './components/ConfirmDialog.vue'
import CookieNotice from './components/CookieNotice.vue'
import CartSheet from './components/CartSheet.vue'
import MegaMenu from './components/MegaMenu.vue'
import MobileMenu from './components/MobileMenu.vue'
import SearchOverlay from './components/SearchOverlay.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import ToastHost from './components/ToastHost.vue'
import { closeOverlay, overlay } from './lib/ui'

const route = useRoute()
const focused = computed(() => route.name === 'checkout')
watch(() => route.fullPath, closeOverlay)
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header v-if="focused" class="bg-wrap h-20 flex items-center justify-between">
      <router-link to="/" class="bg-seal text-base! no-underline" lang="ko" aria-label="Home">방울</router-link>
      <router-link to="/cart" class="bg-btn bg-btn--sm">Back to bag</router-link>
    </header>
    <SiteHeader v-else />

    <main class="flex-1 w-full py-6 sm:py-10">
      <router-view :key="route.path" />
    </main>

    <SiteFooter v-if="!focused" />
    <ToastHost />
    <ConfirmDialog />
    <CookieNotice />
    <Transition name="overlay">
      <CartSheet v-if="overlay === 'bag'" />
      <MegaMenu v-else-if="overlay === 'menu'" />
      <SearchOverlay v-else-if="overlay === 'search'" />
      <MobileMenu v-else-if="overlay === 'mobile'" />
    </Transition>
  </div>
</template>
