<template>
  <div class="filtros-bar">
    <div class="filtros-row">
      <div class="filtro-group" v-if="!store.isLockedByRole">
        <label>Departamento</label>
        <select v-model="localDepto" @change="onDeptoChange" class="input">
          <option :value="null">Todos</option>
          <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">
            {{ d.nombre }}
          </option>
        </select>
      </div>
      <div class="filtro-group" v-if="!store.isLockedByRole">
        <label>Provincia</label>
        <select v-model="localProv" @change="onProvChange" class="input" :disabled="!localDepto">
          <option :value="null">Todas</option>
          <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">
            {{ p.nombre }}
          </option>
        </select>
      </div>
      <div class="filtro-group" v-if="!store.isLockedByRole">
        <label>Municipio</label>
        <select v-model="localMun" @change="onMunChange" class="input" :disabled="!localProv">
          <option :value="null">Todos</option>
          <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">
            {{ m.nombre }}
          </option>
        </select>
      </div>
      <div class="filtro-group" v-if="store.isLockedByRole">
        <label>Municipio</label>
        <input type="text" class="input" :value="auth.municipioNombre" disabled />
      </div>
      <div class="filtro-group">
        <label>Tipo Evento</label>
        <select v-model="localTipoEvento" @change="applyFilters" class="input">
          <option :value="null">Todos</option>
          <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">
            {{ t.nombre }}
          </option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Estado</label>
        <select v-model="localEstado" @change="applyFilters" class="input">
          <option :value="null">Todos</option>
          <option v-for="e in edanEstados" :key="e.id" :value="e.id">
            {{ e.nombre }}
          </option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Desde</label>
        <input type="date" v-model="localDesde" @change="applyFilters" class="input" />
      </div>
      <div class="filtro-group">
        <label>Hasta</label>
        <input type="date" v-model="localHasta" @change="applyFilters" class="input" />
      </div>
      <div class="filtros-actions">
        <button class="btn btn-ghost btn-sm" @click="clearAll" title="Limpiar filtros">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
          Limpiar
        </button>
        <button class="btn btn-primary btn-sm" @click="$emit('export')" title="Exportar a Excel">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Excel
        </button>
      </div>
    </div>

    <div class="datos-strip">
      <span v-if="mostrando === total" class="strip-chip strip-all">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        Todos los datos cargados — {{ total }} localidades EDAN
      </span>
      <template v-else>
        <span class="strip-chip strip-partial">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 3H2l8 9.46V19l4 2v-8.54z"/></svg>
          Mostrando {{ mostrando }} de {{ total }} localidades EDAN
        </span>
        <span v-for="chip in filtrosActivos" :key="chip" class="strip-chip strip-filter">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>
          {{ chip }}
        </span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useDashboardEdanStore } from '../../stores/dashboardEdan'
import { useCatalogosStore } from '../../stores/catalogos'
import { useAuthStore } from '../../stores/auth'
import { edanV2Service } from '../../api/edanV2'
import { rangoUltimoAnio } from '../../utils/fechas'

const emit = defineEmits<{ export: [] }>()

const store = useDashboardEdanStore()
const catalogos = useCatalogosStore()
const auth = useAuthStore()

/** Regla de negocio: 1 enero del año actual → hoy (pre-marcado y en "Limpiar"). */
const rangoDefecto = rangoUltimoAnio()

const localDepto = ref<number | null>(store.filters.id_departamento ?? null)
const localProv = ref<number | null>(store.filters.id_provincia ?? null)
const localMun = ref<number | null>(store.filters.id_municipio ?? null)
const localTipoEvento = ref<number | null>(store.filters.id_tipo_evento ?? null)
const localEstado = ref<number | null>(store.filters.id_estado ?? null)
const localDesde = ref<string>(store.filters.fecha_evento_desde ?? rangoDefecto.desde)
const localHasta = ref<string>(store.filters.fecha_evento_hasta ?? rangoDefecto.hasta)

/** Catálogo de estados de localidad desde /edan/localidades-estado (mismo id que el filtro del server). */
const edanEstados = ref<Array<{ id: number; nombre: string }>>([
  { id: 1, nombre: 'Borrador' },
  { id: 2, nombre: 'Enviado' },
  { id: 3, nombre: 'Aprobado' },
  { id: 4, nombre: 'Rechazado' },
  { id: 5, nombre: 'Cerrado' }
])

/** Total de registros del server (contadores) con respaldo local. */
const total = computed(() => store.totalRegistros)
const mostrando = computed(() => store.docsFiltrados.length)

const filtrosActivos = computed<string[]>(() => {
  const chips: string[] = []
  if (!store.isLockedByRole) {
    if (localDepto.value != null) chips.push('Depto: ' + (catalogos.departamentos.find(d => d.id === localDepto.value)?.nombre ?? localDepto.value))
    if (localProv.value != null) chips.push('Provincia: ' + (catalogos.provincias.find(p => p.id === localProv.value)?.nombre ?? localProv.value))
    if (localMun.value != null) chips.push('Municipio: ' + (catalogos.municipios.find(m => m.id === localMun.value)?.nombre ?? localMun.value))
  }
  if (localTipoEvento.value != null) chips.push('Evento: ' + (catalogos.tiposEvento.find(t => t.id_tipo_evento === localTipoEvento.value)?.nombre ?? localTipoEvento.value))
  if (localEstado.value != null) chips.push('Estado: ' + (edanEstados.value.find(e => e.id === localEstado.value)?.nombre ?? localEstado.value))
  if (localDesde.value && localDesde.value !== rangoDefecto.desde) chips.push('Desde: ' + localDesde.value)
  if (localHasta.value && localHasta.value !== rangoDefecto.hasta) chips.push('Hasta: ' + localHasta.value)
  return chips
})

onMounted(async () => {
  if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  if (!catalogos.tiposEvento.length) await catalogos.fetchCatalogs()
  edanV2Service.getLocalidadesEstados()
    .then((d: any[]) => {
      const lista = (d || [])
        .map((e: any) => ({
          id: Number(e?.idEdanLocalidadEstado ?? e?.id_edan_localidad_estado ?? e?.id ?? 0),
          nombre: String(e?.nombre ?? ''),
          orden: Number(e?.orden ?? 0)
        }))
        .filter(e => e.id && e.nombre)
        .sort((a, b) => a.orden - b.orden)
        .map(({ id, nombre }) => ({ id, nombre }))
      if (lista.length) edanEstados.value = lista
    })
    .catch(() => {})
})

async function onDeptoChange() {
  localProv.value = null
  localMun.value = null
  if (localDepto.value) await catalogos.fetchProvincias(localDepto.value)
  applyFilters()
}

async function onProvChange() {
  localMun.value = null
  if (localProv.value && localDepto.value) await catalogos.fetchMunicipios(localProv.value, localDepto.value)
  applyFilters()
}

function onMunChange() {
  applyFilters()
}

let debounceTimer: ReturnType<typeof setTimeout>
function applyFilters() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.filters = {
      id_departamento: localDepto.value,
      id_provincia: localProv.value,
      id_municipio: localMun.value,
      id_tipo_evento: localTipoEvento.value,
      id_estado: localEstado.value,
      fecha_evento_desde: localDesde.value || null,
      fecha_evento_hasta: localHasta.value || null
    }
    store.aplicarFiltrosDashboard()
  }, 300)
}

function clearAll() {
  localDepto.value = store.isLockedByRole ? auth.idDepartamento : null
  localProv.value = store.isLockedByRole ? auth.idProvincia : null
  localMun.value = store.isLockedByRole ? auth.idMunicipio : null
  localTipoEvento.value = null
  localEstado.value = null
  localDesde.value = rangoDefecto.desde
  localHasta.value = rangoDefecto.hasta
  store.clearFilters()
  store.aplicarFiltrosDashboard()
}
</script>

<style scoped>
.filtros-bar {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 16px 20px;
  margin-bottom: 20px;
}
.filtros-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}
.filtro-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 150px;
  flex: 1;
}
.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.filtro-group .input {
  padding: 8px 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: var(--white);
  color: var(--gray-800);
  transition: border-color 0.2s;
}
.filtro-group .input:focus {
  border-color: var(--primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.filtro-group .input:disabled {
  background: var(--gray-100);
  color: var(--gray-400);
  cursor: not-allowed;
}
.filtros-actions {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  padding-bottom: 2px;
}
.datos-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--gray-200);
}
.strip-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
.strip-all {
  background: #ecfdf5;
  color: #059669;
  border: 1px solid #a7f3d0;
}
.strip-partial {
  background: #fffbeb;
  color: #b45309;
  border: 1px solid #fde68a;
}
.strip-filter {
  background: var(--primary-50);
  color: var(--primary);
  border: 1px solid var(--primary-200);
  font-weight: 500;
}
@media (max-width: 768px) {
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
}
</style>
