<template>
  <div class="ah-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Gestión de Ayuda Humanitaria</h1>
        <p class="page-subtitle">
          Solicitudes de ayuda humanitaria sobre los RIDA habilitados, listas para las etapas de
          evaluación, determinación, autorización, almacén, entrega y cierre.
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
      <RidaKpiCard label="Aprobadas" :value="kpis.aprobadas" tone="info" compact :icon="ICONO_ALMACEN" />
      <RidaKpiCard label="Entrega" :value="kpis.entrega" tone="success" compact :icon="ICONO_ENTREGA" />
      <RidaKpiCard label="Cerradas" :value="kpis.cerradas" tone="gray" compact :icon="ICONO_CIERRE" />
    </div>

    <div v-if="error" class="ah-alert">{{ error }}</div>

    <!-- ═══════ FILTROS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group">
          <label>Estado</label>
          <select v-model="filtroEtapa" class="input" @change="recargar">
            <option value="">Todos</option>
            <option v-for="e in etapasOptions" :key="e.codigo" :value="e.codigo">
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
      <span class="result-count">{{ total }} solicitud{{ total === 1 ? '' : 'es' }}</span>
    </div>

    <!-- ═══════ TABLA ═══════ -->
    <div v-if="cargando && !filas.length" class="ah-vacio-inline">Cargando solicitudes…</div>

    <div v-else-if="!filas.length" class="ah-vacio">
      <strong>No hay solicitudes con estos filtros</strong>
      <p>Las solicitudes se crean al enviar la ayuda humanitaria desde un RIDA habilitado.</p>
    </div>

    <div v-else class="ah-tabla-wrap">
      <table class="ah-tabla">
        <thead>
          <tr>
            <th>Código RIDA</th>
            <th>Municipio / Evento</th>
            <th>Modalidad</th>
            <th>Fecha de solicitud</th>
            <th>Estado</th>
            <th class="ah-th-accion">Gestión</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in filas" :key="s.idSolicitud">
            <td>
              <strong class="ah-codigo">{{ codigoRida(s) }}</strong>
              <span v-if="s.codigoEdan" class="ah-sub">{{ s.codigoEdan }}</span>
            </td>
            <td>
              {{ s.nombreMunicipio || '—' }}
              <span class="ah-sub">{{ s.nombreDepartamento || '' }}</span>
            </td>
            <td>{{ s.nombreModalidad || '—' }}</td>
            <td class="ah-fecha">{{ fecha(s.fechaInicio) }}</td>
            <td>
              <span class="ah-badge" :class="`ah-badge--${tonoEtapa(s.etapa)}`">
                {{ etiquetaEtapa(s.etapa) }}
              </span>
            </td>
            <td class="ah-td-accion">
              <div class="ah-acciones">
                <button type="button" class="btn btn-sm btn-primary" :disabled="!s.idEventoRida" @click="gestionar(s)">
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
/* Bandeja de Ayuda Humanitaria.
 * El listado sale del endpoint RIDA (`GET /api/v2/rida/solicitudes`, vía
 * `solicitudesService.listar`) filtrado por la modalidad «Ayuda humanitaria».
 * El id de la modalidad se resuelve del catálogo, nunca se asume.
 *
 * Filtros soportados por el endpoint: `etapa`, `id_municipio`, `id_modalidad`,
 * `q`, `skip`, `limit`, `todos` (más el alcance geográfico por rol).
 */
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import { etiquetaEtapa, fecha, tonoEtapa } from '../utils/solicitudes'
import { useSolicitudesStore } from '../stores/solicitudes'
import type { Solicitud } from '../types/solicitud'

const router = useRouter()
const store = useSolicitudesStore()
const PAGE_SIZE = 20
const NOMBRE_MODALIDAD = 'ayuda humanitaria'

const filas = ref<Solicitud[]>([])
const total = ref(0)
const cargando = ref(false)
const error = ref('')

const busqueda = ref('')
const filtroEtapa = ref('')
const filtroMunicipio = ref<number | null>(null)
const skip = ref(0)
const idModalidadAH = ref<number | null>(null)

/* ═══ Catálogos / opciones ═══ */
const etapasOptions = computed(() => store.etapas)
type OpcionMunicipio = { id: number; nombre: string }
const municipiosOptions = ref<OpcionMunicipio[]>([])

function derivarOpciones(rows: Solicitud[]) {
  const municipios = new Map<number, string>()
  rows.forEach((s) => {
    if (s.idMunicipio && s.nombreMunicipio) municipios.set(s.idMunicipio, s.nombreMunicipio)
  })
  municipiosOptions.value = Array.from(municipios.entries())
    .map(([id, nombre]) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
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
const pilaCompleta = ref<Solicitud[]>([])
const kpis = computed(() => {
  const contar = (codigos: string[]) =>
    pilaCompleta.value.filter((s) => codigos.includes(String(s.etapa || '').toUpperCase())).length
  return {
    enTramite: contar(['BORRADOR', 'ENVIADA', 'EN_REVISION', 'OBSERVADA', 'CORREGIDA', 'VALIDADA', 'EN_APROBACION']),
    aprobadas: contar(['APROBADA', 'AUTORIZADA']),
    entrega: contar([
      'EN_PREPARACION',
      'PREPARADA',
      'DESPACHADA',
      'EN_TRANSITO',
      'RECIBIDA',
      'EN_DISTRIBUCION',
      'ENTREGADA'
    ]),
    cerradas: contar(['CERRADA', 'RECHAZADA'])
  }
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const paginaActual = computed(() => Math.floor(skip.value / PAGE_SIZE) + 1)

function codigoRida(s: Solicitud): string {
  return s.eventoCodigo || s.codigoEdan || `#${s.idSolicitud}`
}

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
}

/* ═══ Cargas ═══ */
async function cargarResumen() {
  const { rows, bloqueo } = await store.listarFilas({
    todos: true,
    limit: 500,
    idModalidad: idModalidadAH.value ?? undefined
  })
  if (bloqueo) {
    pilaCompleta.value = []
    mostrarKpis.value = false
    return
  }
  pilaCompleta.value = rows
  derivarOpciones(rows)
  mostrarKpis.value = true
}

function filtrosActuales() {
  return {
    etapa: filtroEtapa.value || null,
    idMunicipio: filtroMunicipio.value ?? null,
    idModalidad: idModalidadAH.value ?? null,
    q: busqueda.value.trim() || null
  }
}

async function cargar() {
  cargando.value = true
  error.value = ''
  const { rows, total: t, bloqueo } = await store.listarFilas({
    ...filtrosActuales(),
    skip: skip.value,
    limit: PAGE_SIZE
  })
  filas.value = rows
  total.value = t
  error.value = bloqueo
  cargando.value = false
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
  filtroEtapa.value = ''
  filtroMunicipio.value = null
  recargar()
}

async function resolverModalidad() {
  await store.cargarCatalogos()
  const lista = store.modalidades
  const hit =
    lista.find((m) => normalizar(m.nombre) === NOMBRE_MODALIDAD) ??
    lista.find((m) => normalizar(m.nombre).includes(NOMBRE_MODALIDAD))
  idModalidadAH.value = hit?.idModalidad ?? null
}

async function recargarTodo() {
  await resolverModalidad()
  error.value = ''
  if (idModalidadAH.value == null) {
    filas.value = []
    total.value = 0
    mostrarKpis.value = false
    error.value = 'No se encontró la modalidad «Ayuda humanitaria» en el catálogo de solicitudes.'
    return
  }
  await cargarResumen()
  await cargar()
}

function gestionar(s: Solicitud) {
  if (!s.idEventoRida) return
  router.push({
    name: 'rida-evento-ayuda-humanitaria',
    params: { id: String(s.idEventoRida) },
    query: s.idSolicitud != null ? { solicitud: String(s.idSolicitud) } : undefined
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
  gap: 10px;
  flex: 1;
  max-width: 420px;
  padding: 8px 12px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
}
.search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 13px;
  color: var(--gray-800);
  background: transparent;
}
.search-clear { background: none; border: none; cursor: pointer; padding: 2px; display: inline-flex; color: var(--gray-400); }
.result-count { font-size: 12.5px; color: var(--gray-500); }

.ah-tabla-wrap {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow-x: auto;
}
.ah-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.ah-tabla thead th {
  text-align: left;
  padding: 11px 14px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--gray-500);
  border-bottom: 1px solid var(--gray-200);
  background: var(--gray-50);
  white-space: nowrap;
}
.ah-tabla tbody td { padding: 12px 14px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); vertical-align: top; }
.ah-tabla tbody tr:last-child td { border-bottom: none; }
.ah-codigo { color: var(--gray-800); }
.ah-sub { display: block; font-size: 11.5px; color: var(--gray-400); margin-top: 2px; }
.ah-fecha { color: var(--gray-500); white-space: nowrap; }
.ah-th-accion, .ah-td-accion { text-align: right; }

.ah-badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}
.ah-badge--neutral { background: var(--gray-100); color: var(--gray-600); }
.ah-badge--info { background: #DBEAFE; color: #1D4ED8; }
.ah-badge--warning { background: #FEF3C7; color: #92400E; }
.ah-badge--success { background: #DCFCE7; color: #15803D; }
.ah-badge--danger { background: #FEE2E2; color: #B91C1C; }

.paginacion { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 18px; }
.ah-vacio {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 28px 22px;
  text-align: center;
}
.ah-vacio strong { display: block; font-size: 14px; color: var(--gray-700); margin-bottom: 4px; }
.ah-vacio p { margin: 0; font-size: 13px; color: var(--gray-500); }
.ah-vacio-inline {
  padding: 22px;
  font-size: 13px;
  color: var(--gray-500);
  text-align: center;
}
</style>
