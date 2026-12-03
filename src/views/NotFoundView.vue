<script setup lang="ts">
import StateMessage from '../components/StateMessage.vue'
</script>

<template>
  <StateMessage big="404" title="this one popped" text="The page moved or never existed. The shop is still here.">
    <router-link to="/" class="bg-btn bg-btn--primary">Back to the shop</router-link>
  </StateMessage>
</template>
