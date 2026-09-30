<template>
  <router-view />
  <FloatingChat />
  <SinPermisoModal />
</template>

<script setup lang="ts">
import FloatingChat from './components/motoria/FloatingChat.vue'
import SinPermisoModal from './components/common/SinPermisoModal.vue'
</script>
