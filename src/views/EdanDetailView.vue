<template>
  <div class="detail-page" v-if="evaluacion">
    <div class="page-header">
      <div>
        <h1 class="page-title">Evaluacion EDAN</h1>
        <p class="page-subtitle">{{ evaluacion.municipio?.nombre }} - {{ evaluacion.fechaEvento }}</p>
      </div>
      <router-link to="/edan" class="btn btn-secondary">Volver</router-link>
    </div>

    <div class="detail-document">
      <div class="doc-header">
        <div><h2>EVALUACION EDAN</h2><p>SINAGER SAT</p></div>
        <span class="badge" :class="getEstadoBadgeClass(evaluacion.estado?.nombre)">{{ evaluacion.estado?.nombre || 'Pendiente' }}</span>
      </div>

      <div class="doc-section"><h3>01 Datos Generales</h3>
        <div class="dg"><div class="df"><label>Alcalde</label><span>{{ evaluacion.nombreAlcalde }}</span></div><div class="df"><label>Fono</label><span>{{ evaluacion.fonoAlcalde }}</span></div><div class="df"><label>Evento</label><span>{{ evaluacion.fechaEvento }} {{ evaluacion.horaEvento }}</span></div></div>
      </div>

      <div class="doc-section"><h3>02 Poblacion</h3>
        <div class="dg"><div class="df"><label>Afectada</label><span>{{ evaluacion.totalPoblacionAfectada }}</span></div><div class="df"><label>Familias afectadas</label><span>{{ evaluacion.totalFamiliasAfectadas }}</span></div><div class="df"><label>Familias damnificadas</label><span>{{ evaluacion.totalFamiliasDamnificadas }}</span></div></div>
      </div>

      <div class="doc-section" v-if="evaluacion.danosVivienda?.length"><h3>Vivienda</h3>
        <div v-for="(v,i) in evaluacion.danosVivienda" :key="i" class="tb"><div class="df"><label>{{ v.comunidad || 'Comunidad' }}</label><span>Parcial: {{ v.danoParcial }} | Total: {{ v.danoTotal }}</span></div></div>
      </div>

      <div class="doc-section" v-if="evaluacion.comunidadesAfectadas?.length"><h3>Comunidades Afectadas</h3>
        <div class="tags"><span v-for="(c,i) in evaluacion.comunidadesAfectadas" :key="i" class="tag">{{ c.nombreComunidad }}</span></div>
      </div>

      <div class="doc-section"><h3>Responsable</h3>
        <div class="dg"><div class="df"><label>Nombre</label><span>{{ evaluacion.responsable?.nombre || '-' }}</span></div><div class="df"><label>Cargo</label><span>{{ evaluacion.responsable?.cargo || '-' }}</span></div></div>
      </div>

      <div class="doc-footer"><p>Declaracion Jurada - El presente documento tiene caracter de declaracion jurada.</p></div>
    </div>
  </div>

  <div v-else-if="isLoading" class="loading-page"><div class="loading-spinner"></div></div>
  <div v-else class="loading-page"><p>Evaluacion no encontrada</p></div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { edanService } from '../api/edan'
import { getEstadoBadgeClass } from '../utils/estados'
import type { Edan } from '../types'

const route = useRoute()
const evaluacion = ref<Edan | null>(null)
const isLoading = ref(true)

onMounted(async () => {
  const id = Number(route.params.id)
  try {
    evaluacion.value = await edanService.getById(id)
  } catch { evaluacion.value = null }
  isLoading.value = false
})
</script>

<style scoped>
.detail-page { max-width: 900px; margin: 0 auto; }
.detail-document { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-md); overflow: hidden; }
.doc-header { background: linear-gradient(135deg, var(--primary-dark), var(--primary)); color: white; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; }
.doc-header h2 { font-size: 16px; font-weight: 800; }
.doc-section { padding: 16px 24px; border-bottom: 1px solid var(--gray-100); }
.doc-section h3 { font-size: 13px; font-weight: 700; color: var(--gray-600); text-transform: uppercase; margin-bottom: 12px; }
.df { display: flex; justify-content: space-between; padding: 4px 0; }
.df label { font-size: 12px; color: var(--gray-400); }
.df span { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.dg { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
.tag { padding: 2px 8px; background: var(--primary-50); color: var(--primary); border-radius: 10px; font-size: 11px; font-weight: 600; }
.tb { border: 1px solid var(--gray-100); border-radius: var(--radius); padding: 8px 12px; margin-bottom: 6px; }
.doc-footer { padding: 16px 24px; text-align: center; background: var(--gray-50); }
.doc-footer p { font-size: 12px; color: var(--gray-400); }
.loading-page { display: flex; justify-content: center; align-items: center; height: 60vh; }
</style>
