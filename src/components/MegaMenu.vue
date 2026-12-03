<script setup lang="ts">
import { onMounted } from 'vue'
import { collections, loadCollections } from '../lib/catalog'
import { closeOverlay } from '../lib/ui'
import CollectionTile from './CollectionTile.vue'
import OverlayShell from './OverlayShell.vue'

onMounted(loadCollections)
</script>

<template>
  <OverlayShell variant="menu" label="Collections">
    <div class="bg-wrap py-8 space-y-6">
      <div class="flex items-center justify-between">
        <h2 class="bg-title">pick a pop</h2>
        <button type="button" class="bg-btn bg-btn--sm" data-autofocus @click="closeOverlay">Close</button>
      </div>
      <p v-if="!collections.length" class="bg-soft">No collections yet.</p>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <CollectionTile v-for="(c, i) in collections" :key="c.id" :collection="c" :index="i" class="h-44" />
      </div>
      <router-link to="/shop" class="bg-btn bg-btn--primary" @click="closeOverlay">All products</router-link>
    </div>
  </OverlayShell>
</template>
