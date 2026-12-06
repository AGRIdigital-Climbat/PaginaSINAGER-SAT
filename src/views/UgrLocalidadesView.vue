<template>
  <div class="ugr-localidades-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Localidades del Municipio</h1>
        <p class="page-subtitle">Revise, apruebe, rechace o consolide las localidades enviadas por los responsables locales</p>
      </div>
    </div>

    <UgrLocalidadesPanel />
  </div>
</template>

<script setup lang="ts">
import UgrLocalidadesPanel from '../components/ugr/UgrLocalidadesPanel.vue'
</script>

<style scoped>
.ugr-localidades-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.edan-theme { }
</style>