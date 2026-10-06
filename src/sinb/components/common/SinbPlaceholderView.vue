<template>
  <div class="sinb-placeholder">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">{{ titulo }}</h1>
        <p class="sinb-page-sub">{{ subtitulo }}</p>
      </div>
      <div class="sinb-page-actions">
        <!-- Enlaces a rutas hermanas (ej. Catálogos → Otros catálogos, decisión 27). -->
        <router-link
          v-for="e in enlaces"
          :key="e.to"
          :to="e.to"
          class="btn btn-ghost btn-sm"
        >{{ e.label }}</router-link>
        <span class="sinb-badge sinb-badge-outline">Fase C — en construcción</span>
      </div>
    </div>

    <!-- Bloque geo + contenido: MISMO diseño EDAN (§1.11).
         soloContenido=true → solo filtros de contenido, SIN geografía (decisión 28). -->
    <SinbFiltrosGeo v-if="!sinFiltros" ref="geo" :solo-contenido="soloContenido" @cambio="onGeoChange">
      <template #extra>
        <div v-for="f in filtros" :key="f" class="filtro-group">
          <label>{{ f }}</label>
          <select class="input">
            <option>Todos</option>
          </select>
        </div>
      </template>
    </SinbFiltrosGeo>

    <!-- Segmentos de estado (patrón .filtros-bar EDAN) -->
    <div v-if="segmentos.length" class="filtros-bar">
      <button
        v-for="(s, i) in segmentos"
        :key="s"
        type="button"
        class="filtro-item"
        :class="{ active: i === 0 }"
      >
        {{ s }}
        <span class="filtro-count">0</span>
      </button>
    </div>

    <!-- Toolbar: buscador + conteo -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" :placeholder="`Buscar en ${titulo.toLowerCase()}...`" />
      </div>
      <span class="result-count">0 registros</span>
    </div>

    <div class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p class="empty-state-title">{{ titulo }}</p>
      <p class="empty-state-text">
        {{ descripcion || 'Vista reservada en la Fase C (contenido). La navegación, los filtros geográficos por rol y el diseño ya están operativos.' }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import SinbFiltrosGeo from '../filtros/SinbFiltrosGeo.vue'

/* Placeholder reutilizable de las vistas SIN-B (tarea B4/B5).
   Ya incluye el bloque de filtros geográficos por rol con el mismo
   diseño de EDAN (§1.11); en la Fase C cada vista lo hará funcional. */

withDefaults(
  defineProps<{
    titulo: string
    subtitulo?: string
    descripcion?: string
    /** Filtros de CONTENIDO propios de la ruta (labels de selects). */
    filtros?: string[]
    /** Segmentos de estado (.filtros-bar). */
    segmentos?: string[]
    /** Formularios/detalle: sin bloque geo (§1.11 aplica a listados/mapas/gráficas). */
    sinFiltros?: boolean
    /** Rutas SIN geo (catálogos, rankings): solo filtros de contenido — decisión 28. */
    soloContenido?: boolean
    /** Enlaces a rutas hermanas en el encabezado (sidebar de una sola entrada). */
    enlaces?: { to: string; label: string }[]
  }>(),
  {
    subtitulo: '',
    descripcion: '',
    filtros: () => [],
    segmentos: () => [],
    sinFiltros: false,
    soloContenido: false,
    enlaces: () => []
  }
)

const geo = ref<InstanceType<typeof SinbFiltrosGeo> | null>(null)
const lastParams = ref<Record<string, any>>({})

function onGeoChange(params: Record<string, any>) {
  lastParams.value = params
}

defineExpose({ obtenerParams: () => geo.value?.obtenerParams() ?? lastParams.value })
</script>
