<template>
  <div class="ah-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Gestión de Ayuda Humanitaria</h1>
        <p class="page-subtitle">
          Centro de trabajo VIDECI: expedientes de ayuda humanitaria sobre los RIDA habilitados,
          listos para las etapas de evaluación, determinación, autorización, almacén, entrega y cierre.
        </p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn btn-ghost" :disabled="cargando" @click="recargarTodo">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div v-if="mostrarKpis" class="kpis-fila">
      <RidaKpiCard label="En trámite" :value="kpis.enTramite" tone="warning" compact :icon="ICONO_RELOJ" />
      <RidaKpiCard label="Almacén / despacho" :value="kpis.almacen" tone="info" compact :icon="ICONO_ALMACEN" />
      <RidaKpiCard label="Entregadas" :value="kpis.entregadas" tone="success" compact :icon="ICONO_ENTREGA" />
      <RidaKpiCard label="Cerradas" :value="kpis.cerradas" tone="gray" compact :icon="ICONO_CIERRE" />
    </div>

    <div v-if="error" class="ah-alert">{{ error }}</div>

    <!-- ═══════ FILTROS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group">
          <label>Estado</label>
          <select v-model="filtroEstado" class="input" @change="recargar">
            <option value="">Todos</option>
            <option v-for="e in estadosOptions" :key="e.codigo" :value="e.codigo">
              {{ e.nombre }}
            </option>
          </select>
        </div>

        <div class="filtro-group">
          <label>Municipio</label>
          <select v-model="filtroMunicipio" class="input" @change="recargar">
            <option :value="null">Todos</option>
            <option v-for="m in municipiosOptions" :key="m.id" :value="m.id">
              {{ m.nombre }}
            </option>
          </select>
        </div>

        <div class="filtro-group">
          <label>Tipo de evento</label>
          <select v-model="filtroTipo" class="input" @change="recargar">
            <option value="">Todos</option>
            <option v-for="t in tiposOptions" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>

        <div class="filtro-group">
          <label>Desde</label>
          <input v-model="fechaDesde" type="date" class="input" @change="recargar" />
        </div>

        <div class="filtro-group">
          <label>Hasta</label>
          <input v-model="fechaHasta" type="date" class="input" @change="recargar" />
        </div>

        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros">Limpiar</button>
        </div>
      </div>
    </div>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input
          v-model="busqueda"
          type="text"
          class="search-input"
          placeholder="Buscar por código RIDA o municipio..."
          @keyup.enter="buscar"
        />
        <button v-if="busqueda" type="button" class="search-clear" @click="buscar">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ total }} expediente{{ total === 1 ? '' : 's' }}</span>
    </div>

    <!-- ═══════ TABLA ═══════ -->
    <div v-if="cargando && !filas.length" class="ah-vacio-inline">Cargando expedientes…</div>

    <div v-else-if="!filas.length" class="ah-vacio">
      <strong>No hay expedientes con estos filtros</strong>
      <p>Los expedientes se crean al enviar la solicitud de ayuda humanitaria desde un RIDA habilitado.</p>
    </div>

    <div v-else class="ah-tabla-wrap">
      <table class="ah-tabla">
        <thead>
          <tr>
            <th>Código RIDA</th>
            <th>Municipio / Evento</th>
            <th>Tipo</th>
            <th>Fecha de solicitud</th>
            <th>Estado</th>
            <th>Días en estado</th>
            <th class="ah-th-accion">Gestión</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in filas" :key="e.idSolicitud">
            <td>
              <strong class="ah-codigo">{{ e.codigoRida || `#${e.idSolicitud}` }}</strong>
              <span v-if="e.nombreTecnico" class="ah-sub">{{ e.nombreTecnico }}</span>
            </td>
            <td>
              {{ e.nombreMunicipio || '—' }}
              <span class="ah-sub">{{ e.nombreDepartamento || '' }}</span>
            </td>
            <td>{{ e.tipoEvento || '—' }}</td>
            <td class="ah-fecha">{{ fecha(e.fechaSolicitud) }}</td>
            <td>
              <span
                class="ah-badge"
                :class="`ah-badge--${tonoBadge(e.estado?.tono)}`"
              >{{ e.estado?.nombre || '—' }}</span>
            </td>
            <td class="ah-fecha">
              <span v-if="e.diasEnEstado != null" :class="claseDias(e.diasEnEstado)">
                {{ e.diasEnEstado }} día{{ e.diasEnEstado === 1 ? '' : 's' }}
              </span>
              <span v-else>—</span>
            </td>
            <td class="ah-td-accion">
              <div class="ah-acciones">
                <button type="button" class="btn btn-sm btn-primary" :disabled="!e.idEventoRida" @click="gestionar(e)">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                  Gestionar
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ═══════ PAGINACIÓN ═══════ -->
    <div v-if="filas.length && totalPaginas > 1" class="paginacion">
      <button type="button" class="btn btn-ghost btn-sm" :disabled="paginaActual <= 1" @click="irPagina(paginaActual - 1)">
        Anterior
      </button>
      <span class="result-count">Página {{ paginaActual }} de {{ totalPaginas }}</span>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="paginaActual >= totalPaginas"
        @click="irPagina(paginaActual + 1)"
      >
        Siguiente
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import { fecha } from '../utils/solicitudes'
import type { Expediente, ExpedienteEstado } from '../types/ayudaHumanitaria'

const router = useRouter()
const PAGE_SIZE = 20

const filas = ref<Expediente[]>([])
const total = ref(0)
const cargando = ref(false)
const error = ref('')

const busqueda = ref('')
const filtroEstado = ref('')
const filtroMunicipio = ref<number | null>(null)
const filtroTipo = ref('')
const fechaDesde = ref('')
const fechaHasta = ref('')
const skip = ref(0)

/* ═══ Catálogos ═══ */
const estadosOptions = ref<ExpedienteEstado[]>([])
const estadosPorDefecto: ExpedienteEstado[] = [
  { idEstadoRida: 1, codigo: 'EN_APROBACION', nombre: 'En aprobación', tono: 'warning' },
  { idEstadoRida: 2, codigo: 'APROBADA', nombre: 'Aprobada', tono: 'info' },
  { idEstadoRida: 3, codigo: 'AUTORIZADA', nombre: 'Autorizada', tono: 'success' },
  { idEstadoRida: 4, codigo: 'EN_PREPARACION', nombre: 'En preparación', tono: 'warning' },
  { idEstadoRida: 5, codigo: 'DESPACHADA', nombre: 'Despachada', tono: 'info' },
  { idEstadoRida: 6, codigo: 'ENTREGADA', nombre: 'Entregada', tono: 'success' },
  { idEstadoRida: 7, codigo: 'CERRADA', nombre: 'Cerrada', tono: 'neutral' },
  { idEstadoRida: 8, codigo: 'RECHAZADA', nombre: 'Rechazada', tono: 'danger' }
]

type OpcionMunicipio = { id: number; nombre: string }

const pilaCompleta = ref<Expediente[]>([])
const municipiosOptions = ref<OpcionMunicipio[]>([])
const tiposOptions = ref<string[]>([])

function derivarOpciones(expedientes: Expediente[]) {
  const municipios = new Map<number, string>()
  const tipos = new Set<string>()
  expedientes.forEach((e) => {
    if (e.idMunicipio && e.nombreMunicipio) municipios.set(e.idMunicipio, e.nombreMunicipio)
    if (e.tipoEvento) tipos.add(e.tipoEvento)
  })
  municipiosOptions.value = Array.from(municipios.entries())
    .map(([id, nombre]) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
  tiposOptions.value = Array.from(tipos).sort((a, b) => a.localeCompare(b))
}

/* ═══ KPIs (desde una carga `todos=true`, con fallo silencioso) ═══ */
const ICONO_RELOJ =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
const ICONO_ALMACEN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20"/><path d="M4 20V8l8-5 8 5v12"/><path d="M9 20v-4h6v4"/></svg>'
const ICONO_ENTREGA =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>'
const ICONO_CIERRE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>'
const mostrarKpis = ref(false)
const kpis = computed(() => {
  const enTramite = pilaCompleta.value.filter((e) =>
    ['EN_APROBACION', 'APROBADA', 'AUTORIZADA'].includes(e.estado?.codigo ?? '')).length
  const almacen = pilaCompleta.value.filter((e) =>
    ['EN_PREPARACION', 'PREPARADA', 'DESPACHADA'].includes(e.estado?.codigo ?? '')).length
  const entregadas = pilaCompleta.value.filter((e) => e.estado?.codigo === 'ENTREGADA').length
  const cerradas = pilaCompleta.value.filter((e) => e.estado?.codigo === 'CERRADA').length
  return { enTramite, almacen, entregadas, cerradas }
})

function tonoBadge(tono?: string): string {
  return ['warning', 'success', 'info', 'danger', 'neutral'].includes(String(tono)) ? String(tono) : 'neutral'
}

function claseDias(dias: number): string {
  if (dias > 10) return 'ah-dias ah-dias--danger'
  if (dias > 5) return 'ah-dias ah-dias--warning'
  return 'ah-dias'
}

const totalPaginas = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const paginaActual = computed(() => Math.floor(skip.value / PAGE_SIZE) + 1)

/* ═══ Cargas ═══ */
async function cargarEstados() {
  try {
    estadosOptions.value = await ayudaHumanitariaService.estados()
  } catch {
    estadosOptions.value = estadosPorDefecto
  }
}

async function cargarResumen() {
  try {
    const r = await ayudaHumanitariaService.listar({ todos: true, limit: 500 })
    pilaCompleta.value = r.rows
    derivarOpciones(r.rows)
    mostrarKpis.value = true
  } catch {
    pilaCompleta.value = []
    mostrarKpis.value = false
  }
}

function filtrosActuales() {
  return {
    estado: filtroEstado.value || null,
    idMunicipio: filtroMunicipio.value,
    tipoEvento: filtroTipo.value || null,
    q: busqueda.value.trim() || null,
    fechaDesde: fechaDesde.value || null,
    fechaHasta: fechaHasta.value || null
  }
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const r = await ayudaHumanitariaService.listar({
      ...filtrosActuales(),
      skip: skip.value,
      limit: PAGE_SIZE
    })
    filas.value = r.rows
    total.value = r.total
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'No se pudieron cargar los expedientes.'
    filas.value = []
    total.value = 0
  } finally {
    cargando.value = false
  }
}

function recargar() {
  skip.value = 0
  cargar()
}

function buscar() {
  recargar()
}

function irPagina(pagina: number) {
  skip.value = (pagina - 1) * PAGE_SIZE
  cargar()
}

function limpiarFiltros() {
  busqueda.value = ''
  filtroEstado.value = ''
  filtroMunicipio.value = null
  filtroTipo.value = ''
  fechaDesde.value = ''
  fechaHasta.value = ''
  recargar()
}

async function recargarTodo() {
  await Promise.all([cargarEstados(), cargarResumen(), cargar()])
}

function gestionar(e: Expediente) {
  if (!e.idEventoRida) return
  router.push({
    name: 'rida-evento-ayuda-humanitaria',
    params: { id: String(e.idEventoRida) },
    query: e.idSolicitud != null ? { solicitud: String(e.idSolicitud) } : undefined
  })
}

onMounted(recargarTodo)
</script>

<style scoped>
.ah-page { display: flex; flex-direction: column; }
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
.page-head-actions { display: flex; gap: 8px; align-items: center; }
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; }

.ah-alert {
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #B91C1C;
  border-radius: var(--radius-md);
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 14px;
}

.kpis-fila {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}

.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 14px 20px;
  margin-bottom: 16px;
}
.filtros-row { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.filtro-group { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 150px; }
.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-500);
}
.filtro-group .input {
  padding: 8px 12px;
  font-size: 13px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  color: var(--gray-800);
}
.filtro-group .input:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
.filtros-actions { display: flex; align-items: flex-end; gap: 8px; padding-bottom: 2px; }

.toolbar { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 460px;
  padding: 0 12px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  transition: var(--transition);
}
.search-box:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-100); }
.search-input {
  flex: 1;
  padding: 9px 0;
  border: none;
  outline: none;
  font-size: 13px;
  font-family: inherit;
  background: transparent;
  color: var(--gray-800);
}
.search-clear { display: flex; padding: 3px; border: none; background: transparent; color: var(--gray-400); cursor: pointer; }
.result-count { font-size: 12px; font-weight: 600; color: var(--gray-400); white-space: nowrap; }

.ah-tabla-wrap { background: var(--white); border: 1px solid var(--gray-200); border-radius: 10px; overflow-x: auto; }
.ah-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.ah-tabla thead th {
  text-align: left;
  padding: 12px 14px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--gray-500);
  border-bottom: 1px solid var(--gray-200);
  white-space: nowrap;
}
.ah-tabla tbody td { padding: 12px 14px; border-bottom: 1px solid var(--gray-200); color: var(--gray-700); vertical-align: middle; }
.ah-tabla tbody tr:last-child td { border-bottom: none; }
.ah-tabla tbody tr:hover { background: var(--rida-light); }
.ah-codigo { color: var(--gray-800); white-space: nowrap; }
.ah-sub { display: block; font-size: 11.5px; color: var(--gray-400); margin-top: 2px; }
.ah-fecha { color: var(--gray-500); white-space: nowrap; }
.ah-th-accion, .ah-td-accion { text-align: right; }
.ah-td-accion { white-space: nowrap; }
.ah-acciones { display: inline-flex; gap: 6px; align-items: center; justify-content: flex-end; }

.ah-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.ah-badge--neutral { background: var(--gray-100); color: var(--gray-600); }
.ah-badge--info { background: #DBEAFE; color: #1D4ED8; }
.ah-badge--warning { background: #FEF3C7; color: #92400E; }
.ah-badge--success { background: #DCFCE7; color: #15803D; }
.ah-badge--danger { background: #FEE2E2; color: #B91C1C; }

.ah-dias { color: var(--gray-500); font-weight: 600; }
.ah-dias--warning { color: #B45309; }
.ah-dias--danger { color: #B91C1C; }

.paginacion { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 18px; }

.ah-vacio {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 28px 20px;
  text-align: center;
}
.ah-vacio strong { display: block; font-size: 14px; color: var(--gray-700); margin-bottom: 4px; }
.ah-vacio p { font-size: 13px; color: var(--gray-500); margin: 0; }
.ah-vacio-inline {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 22px;
  font-size: 13px;
  color: var(--gray-500);
  text-align: center;
}

@media (max-width: 768px) {
  .filtro-group { min-width: 100%; }
  .search-box { max-width: none; }
}
</style>