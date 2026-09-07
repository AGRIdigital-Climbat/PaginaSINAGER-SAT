<template>
  <div class="eda-aviso" role="note">
    <svg class="eda-aviso-icon" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
    </svg>
    <span class="eda-aviso-texto"><slot>{{ texto }}</slot></span>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ texto?: string }>(),
  { texto: '' }
)
</script>

<style scoped>
.eda-aviso {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px;
  border: 1px solid #FFB300;
  border-radius: 8px;
  background: #FFF8E1;
}
.eda-aviso-icon {
  flex-shrink: 0;
  margin-top: 1px;
  color: #B26A00;
}
.eda-aviso-texto {
  font-size: 12px;
  line-height: 1.45;
  color: #6B4A00;
}
</style>