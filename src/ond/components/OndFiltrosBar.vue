<script setup lang="ts">
import { onMounted } from 'vue'
import { useOndStore } from '../stores/ond'
import { useCatalogosStore } from '../../stores/catalogos'

/* ═══════════════════════════════════════════════════════════════════
   Barra de filtros OND — MISMO tipo/estructura que la barra del
   Repositorio Nacional (.filtros-card/.filtros-row/.filtro-group):
   Departamento → Provincia → Municipio en cascada + selects + rango de
   fechas + Limpiar. Aquí se añaden Evento y Procedencia (parámetros
   propios de los endpoints OND).
   ═══════════════════════════════════════════════════════════════════ */
const ond = useOndStore()
const catalogos = useCatalogosStore()

onMounted(async () => {
  if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  ond.cargarEventosFiltro()
})

async function onDeptoChange() {
  ond.idProvincia = null
  ond.idMunicipio = null
  ond.provMunicipioIds = null
  if (ond.idDepartamento != null) await catalogos.fetchProvincias(ond.idDepartamento)
  else catalogos.provincias = []
  recargar()
}

async function onProvChange() {
  ond.idMunicipio = null
  if (ond.idProvincia != null && ond.idDepartamento != null) {
    await catalogos.fetchMunicipios(ond.idProvincia, ond.idDepartamento)
    await ond.cargarProvMunicipios(ond.idProvincia, ond.idDepartamento)
  } else {
    catalogos.municipios = []
    ond.provMunicipioIds = null
  }
  recargar()
}

/* Debounce corto: cambiar un filtro recarga la pestaña activa. */
let timer: ReturnType<typeof setTimeout> | null = null
function recargar() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { ond.tab && ond.cargarTab() }, 180)
}

function limpiar() {
  ond.limpiarFiltros()
  catalogos.provincias = []
  catalogos.municipios = []
  recargar()
}
</script>

<template>
  <div class="filtros-card">
    <div class="filtros-row">
      <div class="filtro-group">
        <label>Departamento</label>
        <select v-model="ond.idDepartamento" @change="onDeptoChange" class="input">
          <option :value="null">Todos</option>
          <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Provincia</label>
        <select v-model="ond.idProvincia" @change="onProvChange" class="input" :disabled="ond.idDepartamento == null">
          <option :value="null">Todas</option>
          <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Municipio</label>
        <select v-model="ond.idMunicipio" @change="recargar" class="input" :disabled="ond.idProvincia == null">
          <option :value="null">Todos</option>
          <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Evento adverso</label>
        <select v-model="ond.idTipoEvento" @change="recargar" class="input">
          <option :value="null">Todos</option>
          <option v-for="e in ond.eventosFiltro" :key="e.id" :value="e.id">{{ e.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Procedencia</label>
        <select v-model="ond.procedencia" @change="recargar" class="input">
          <option :value="null">Todas</option>
          <option value="sistema">Sistema</option>
          <option value="excel_legacy">Excel histórico</option>
          <option value="api_import">Importación API</option>
        </select>
      </div>
      <div class="filtro-group filtro-fechas">
        <label>Rango de fechas</label>
        <div class="fechas-inputs">
          <input type="date" v-model="ond.desde" @change="recargar" class="input" title="Desde" />
          <span class="fechas-sep">–</span>
          <input type="date" v-model="ond.hasta" @change="recargar" class="input" title="Hasta" />
        </div>
      </div>
      <div class="filtros-actions">
        <button type="button" class="btn btn-ghost btn-sm" @click="limpiar" title="Limpiar filtros">Limpiar</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Copia fiel de .filtros-card de GaleriaView.vue (Repositorio Nacional). */
.filtros-card { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 10px 14px; margin-bottom: 10px; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
.filtros-row { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: flex-end; }
.filtro-group { display: flex; flex-direction: column; gap: 3px; min-width: 132px; flex: 0 1 auto; }
.filtro-group label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--gray-500, #64748b); }
.filtro-group .input { padding: 6px 9px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; font-size: 12.5px; background: #fff; color: var(--gray-800, #1e293b); min-height: 32px; }
.filtro-group .input:focus { outline: none; border-color: var(--primary, #1A365D); box-shadow: 0 0 0 3px rgba(26, 54, 93, .12); }
.filtro-group .input:disabled { background: var(--gray-100, #f1f5f9); color: var(--gray-400, #94a3b8); cursor: not-allowed; }
.filtro-fechas { min-width: 230px; }
.fechas-inputs { display: flex; align-items: center; gap: 6px; }
.fechas-inputs .input { flex: 1; min-width: 0; }
.fechas-sep { color: var(--gray-400, #94a3b8); font-weight: 700; }
.filtros-actions { display: flex; align-items: flex-end; gap: 6px; padding-bottom: 1px; }
.btn { display: inline-flex; align-items: center; gap: 6px; border-radius: 8px; font-weight: 600; cursor: pointer; border: 1px solid transparent; }
.btn-sm { padding: 6px 12px; font-size: 12px; }
.btn-ghost { background: #fff; border-color: var(--gray-200, #e2e8f0); color: var(--gray-600, #475569); }
.btn-ghost:hover { border-color: var(--danger, #DC2626); color: var(--danger, #DC2626); background: #fef2f2; }
@media (max-width: 900px) {
  .filtros-row { flex-direction: column; }
  .filtro-group, .filtro-fechas { min-width: 100%; }
}
</style>
