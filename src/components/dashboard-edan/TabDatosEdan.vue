<template>
  <div class="tab-datos">
    <div class="datos-header">
      <div class="datos-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="text" v-model="search" placeholder="Buscar localidad, comunidad, municipio..." class="input" />
      </div>
      <div class="datos-info">
        <span>{{ filtered.length }} localidades</span>
        <button class="btn btn-primary btn-sm" @click="exportar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Exportar
        </button>
      </div>
    </div>
    <div class="tabla-card">
      <div v-if="store.isLoadingLocalidades" class="loading-overlay">
        <div class="loading-spinner"></div>
      </div>
      <div class="tabla-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th @click="sort('nombre')">Localidad {{ sortKey === 'nombre' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th @click="sort('comunidad')">Comunidad {{ sortKey === 'comunidad' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th @click="sort('municipio')">Municipio {{ sortKey === 'municipio' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th @click="sort('departamento')">Departamento {{ sortKey === 'departamento' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th @click="sort('tipo_localidad')">Tipo {{ sortKey === 'tipo_localidad' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th class="num" @click="sort('poblacion_afectada')">Población {{ sortKey === 'poblacion_afectada' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
              <th @click="sort('fecha_evento')">Fecha {{ sortKey === 'fecha_evento' ? (sortDir === 1 ? '↑' : '↓') : '' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in paginated" :key="row.id_localidad">
              <td>{{ row.nombre }}</td>
              <td>{{ row.comunidad }}</td>
              <td>{{ row.municipio }}</td>
              <td>{{ row.departamento }}</td>
              <td><span class="badge badge-gray">{{ row.tipo_localidad }}</span></td>
              <td class="num">{{ row.poblacion_afectada.toLocaleString('es-BO') }}</td>
              <td>{{ formatDate(row.fecha_evento) }}</td>
            </tr>
            <tr v-if="!paginated.length && !store.isLoadingLocalidades">
              <td colspan="7" class="empty-row">Sin localidades registradas</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pagination" v-if="totalPages > 1">
        <button class="btn btn-ghost btn-sm" :disabled="page === 1" @click="page = 1">«</button>
        <button class="btn btn-ghost btn-sm" :disabled="page === 1" @click="page--">‹</button>
        <span class="page-info">{{ page }} / {{ totalPages }}</span>
        <button class="btn btn-ghost btn-sm" :disabled="page === totalPages" @click="page++">›</button>
        <button class="btn btn-ghost btn-sm" :disabled="page === totalPages" @click="page = totalPages">»</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'

const store = useDashboardEdanStore()

const search = ref('')
const sortKey = ref('fecha_evento')
const sortDir = ref<-1 | 1>(-1)
const page = ref(1)
const perPage = 20

function sort(key: string) {
  if (sortKey.value === key) sortDir.value *= -1 as any
  else { sortKey.value = key; sortDir.value = key === 'nombre' ? 1 : -1 }
  page.value = 1
}

const filtered = computed(() => {
  const q = search.value.toLowerCase()
  if (!q) return store.localidades
  return store.localidades.filter(r =>
    r.nombre?.toLowerCase().includes(q) ||
    r.comunidad?.toLowerCase().includes(q) ||
    r.municipio?.toLowerCase().includes(q) ||
    r.departamento?.toLowerCase().includes(q)
  )
})

const sorted = computed(() => {
  return [...filtered.value].sort((a: any, b: any) => {
    const va = a[sortKey.value] ?? ''
    const vb = b[sortKey.value] ?? ''
    if (typeof va === 'number') return (va - vb) * sortDir.value
    return String(va).localeCompare(String(vb), 'es') * sortDir.value
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(sorted.value.length / perPage)))
const paginated = computed(() => {
  const start = (page.value - 1) * perPage
  return sorted.value.slice(start, start + perPage)
})

function formatDate(d: string): string {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

import { exportDashboardToExcel } from '../../utils/exportExcelEdan'

function exportar() {
  exportDashboardToExcel({ localidades: filtered.value }, 'localidades_edan.xlsx')
}

watch(() => store.localidades, () => { page.value = 1 })
watch(search, () => { page.value = 1 })
</script>

<style scoped>
.tab-datos {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.datos-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.datos-search {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 0 12px;
  flex: 1;
  max-width: 400px;
}
.datos-search .input {
  border: none;
  outline: none;
  padding: 10px 0;
  background: transparent;
  font-size: 13px;
  flex: 1;
}
.datos-info {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--gray-500);
  font-size: 13px;
}
.tabla-card {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  position: relative;
}
.tabla-scroll { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.data-table th {
  text-align: left;
  padding: 12px 16px;
  font-weight: 600;
  color: var(--gray-600);
  border-bottom: 2px solid var(--gray-200);
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
  position: sticky;
  top: 0;
  background: var(--bg-card);
}
.data-table th:hover { color: var(--primary); }
.data-table td { padding: 10px 16px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
.data-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.data-table tbody tr:hover { background: var(--gray-50); }
.empty-row { text-align: center; color: var(--gray-400); padding: 48px !important; }
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid var(--gray-100);
}
.page-info {
  font-size: 13px;
  color: var(--gray-500);
  margin: 0 8px;
}
.loading-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.8);
  z-index: 1;
}
</style>
