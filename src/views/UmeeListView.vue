<template>
  <div class="umee-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Gestión de Respuesta Inmediata (UMEE)</h1>
        <p class="page-subtitle">
          Expedientes UMEE sobre los RIDA habilitados: comandos, requerimientos, disponibilidad,
          salidas y entregas.
        </p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn btn-ghost" :disabled="cargando" @click="recargar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div v-if="error" class="umee-alert">{{ error }}</div>

    <div class="kpis-fila">
      <div class="umee-kpi"><strong>{{ total }}</strong><span>Expedientes UMEE</span></div>
    </div>

    <!-- ═══════ FILTROS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group">
          <label>Municipio</label>
          <select v-model="filtroMunicipio" class="input" @change="buscar">
            <option :value="null">Todos</option>
            <option v-for="m in municipiosOptions" :key="m.id" :value="m.id">{{ m.nombre }}</option>
          </select>
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros">Limpiar</button>
        </div>
      </div>
    </div>
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busqueda" type="text" class="search-input" placeholder="Buscar por municipio o departamento..." @keyup.enter="buscar" />
        <button v-if="busqueda" type="button" class="search-clear" @click="buscar">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ total }} expediente{{ total === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="cargando && !filas.length" class="umee-vacio-inline">Cargando expedientes UMEE…</div>

    <div v-else-if="!filas.length" class="umee-vacio">
      <strong>No hay expedientes UMEE</strong>
      <p>Los expedientes se crean al enviar una respuesta inmediata desde un RIDA habilitado.</p>
    </div>

    <div v-else class="umee-tabla-wrap">
      <table class="umee-tabla">
        <thead>
          <tr>
            <th>Expediente UMEE</th>
            <th>Municipio / Departamento</th>
            <th>Fecha de recepción</th>
            <th class="umee-th-accion">Gestión</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in filas" :key="e.idSolicitud || e.id">
            <td><strong class="umee-codigo">{{ `UMEE-${String(e.idSolicitud || e.id).padStart(6, '0')}` }}</strong></td>
            <td>
              {{ e.nombreMunicipio || e.municipio || '—' }}
              <span class="umee-sub">{{ e.nombreDepartamento || e.departamento || '' }}</span>
            </td>
            <td class="umee-fecha">{{ fecha(e.fechaInicio) }}</td>
            <td class="umee-td-accion">
              <button type="button" class="btn btn-sm btn-primary" @click="gestionar(e)">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                Gestionar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="filas.length && totalPaginas > 1" class="paginacion">
      <button type="button" class="btn btn-ghost btn-sm" :disabled="paginaActual <= 1" @click="irPagina(paginaActual - 1)">Anterior</button>
      <span class="result-count">Página {{ paginaActual }} de {{ totalPaginas }}</span>
      <button type="button" class="btn btn-ghost btn-sm" :disabled="paginaActual >= totalPaginas" @click="irPagina(paginaActual + 1)">Siguiente</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUmeeStore } from '../stores/umee'
import { fecha } from '../utils/solicitudes'

const router = useRouter()
const store = useUmeeStore()

const PAGE_SIZE = 20
const filas = ref<any[]>([])
const total = ref(0)
const cargando = ref(false)
const error = ref('')
const busqueda = ref('')
const skip = ref(0)

const totalPaginas = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const paginaActual = computed(() => Math.floor(skip.value / PAGE_SIZE) + 1)

const filtroMunicipio = ref<number | null>(null)
const municipiosOptions = ref<{ id: number; nombre: string }[]>([])

function derivarMunicipios(rows: any[]) {
  const m = new Map<number, string>()
  rows.forEach((r) => { if (r.idMunicipio && r.nombreMunicipio) m.set(r.idMunicipio, r.nombreMunicipio) })
  municipiosOptions.value = Array.from(m.entries()).map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre))
}

async function recargar() {
  cargando.value = true
  error.value = ''
  try {
    await store.listar({ limit: PAGE_SIZE, skip: skip.value, q: busqueda.value.trim() || undefined, idMunicipio: filtroMunicipio.value ?? undefined })
    filas.value = store.expedientes
    total.value = store.total
    derivarMunicipios(filas.value)
  } catch (e: any) {
    error.value = e?.message || 'No se pudieron cargar los expedientes UMEE.'
  } finally {
    cargando.value = false
  }
}

function buscar() {
  skip.value = 0
  recargar()
}

function limpiarFiltros() {
  filtroMunicipio.value = null
  busqueda.value = ''
  skip.value = 0
  recargar()
}

function irPagina(p: number) {
  skip.value = (p - 1) * PAGE_SIZE
  recargar()
}

function gestionar(e: any) {
  router.push({ name: 'umee-expediente-detalle', params: { id: String(e.idSolicitud || e.id) } })
}

onMounted(() => {
  recargar()
})
</script>

<style scoped>
.kpis-fila { display: flex; gap: 8px; }
.umee-kpi { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; }
.umee-kpi strong { font-size: 18px; color: var(--gray-800, #1f2937); }
.umee-kpi span { font-size: 11px; color: var(--gray-500, #6b7280); }
.filtros-card { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 12px 16px; }
.filtros-row { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.filtro-group { display: flex; flex-direction: column; gap: 4px; }
.filtro-group label { font-size: 11px; color: var(--gray-500, #6b7280); }
.filtros-actions { margin-left: auto; }
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.page-title { margin: 0; font-size: 20px; font-weight: 700; color: var(--gray-800, #1f2937); }
.page-subtitle { margin: 4px 0 0; font-size: 13px; color: var(--gray-500, #6b7280); }
.page-head-actions { display: flex; gap: 8px; }
.umee-alert { padding: 12px; font-size: 13px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }
.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.search-box { display: flex; align-items: center; gap: 6px; }
.search-input { font-size: 12.5px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--gray-300, #d1d5db); width: 260px; }
.search-clear { background: none; border: none; cursor: pointer; color: var(--gray-400); }
.result-count { font-size: 12px; color: var(--gray-500); }
.umee-vacio, .umee-vacio-inline { padding: 18px; text-align: center; font-size: 13px; color: var(--gray-500, #6b7280); }
.umee-tabla-wrap { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; overflow: hidden; }
.umee-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.umee-tabla th { text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; color: var(--gray-500, #6b7280); border-bottom: 1px solid var(--gray-200, #e5e7eb); }
.umee-tabla td { padding: 10px 12px; border-bottom: 1px solid var(--gray-100, #f3f4f6); color: var(--gray-700, #374151); }
.umee-codigo { font-size: 12px; }
.umee-sub { display: block; font-size: 11px; color: var(--gray-400, #9ca3af); }
.umee-fecha { font-size: 12px; color: var(--gray-500); }
.umee-td-accion { text-align: right; }
.paginacion { display: flex; align-items: center; justify-content: center; gap: 12px; }
</style>