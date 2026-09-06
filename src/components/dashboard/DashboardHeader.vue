<template> <div class="welcome-section"> <div class="welcome-content"> <h1>{{ title }}</h1> <p>{{ subtitle }}</p> <p v-if="extra" class="welcome-extra">{{ extra }}</p> </div> <div class="welcome-actions"> <button v-if="showSync" class="btn btn-secondary" @click="$emit('sync')" :disabled="syncing"> <svg class="sync-icon" :class="{ spinning: syncing }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"> <polyline points="23 4 23 10 17 10"/> <polyline points="1 20 1 14 7 14"/> <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/> </svg> {{ syncing ? 'Sincronizando...' : 'Sincronizar' }} </button> <router-link v-if="primaryLink && primaryLabel" :to="primaryLink" class="btn btn-primary "> <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> {{ primaryLabel }} </router-link> </div> </div>
</template> <script setup lang="ts">
defineProps<{
  title: string
  subtitle: string
  extra?: string
  showSync?: boolean
  syncing?: boolean
  primaryLink?: string
  primaryLabel?: string
}>()

defineEmits<{ (e: 'sync'): void }>()
</script> <style scoped>
.welcome-section { display: flex; align-items: center; justify-content: space-between; margin-bottom: 32px; flex-wrap: wrap; gap: 16px;
} .welcome-content h1 { font-size: 28px; font-weight: 800; color: var(--gray-900); letter-spacing: -0.03em;
} .welcome-content p { color: var(--gray-500); font-size: 14px; margin-top: 4px;
} .welcome-extra { font-size: 12px !important; color: var(--gray-400) !important; margin-top: 6px !important;
} .welcome-actions { display: flex; align-items: center; gap: 10px;
} .sync-icon.spinning { animation: syncRotate 1s linear infinite;
} @keyframes syncRotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); }
} @media (max-width: 480px) { .welcome-content h1 { font-size: 22px; }
}
</style>
