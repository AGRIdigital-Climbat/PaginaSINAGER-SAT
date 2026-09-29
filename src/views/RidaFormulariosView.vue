<template>
  <div class="rida-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">RIDA · Empadronamiento de familias</h1>
        <p class="page-subtitle">
          Registros derivados de localidades de un EDAN aprobado · {{ formularios.length }} formulario{{ formularios.length === 1 ? '' : 's' }}
        </p>
      </div>
      <span
        class="rida-tooltip-wrap"
        :title="sinAprobados ? 'No hay EDAN aprobados. No es posible registrar familias RIDA.' : ''"
      >
        <button type="button" class="btn btn-primary" @click="abrirSelector" :disabled="sinAprobados || cargandoAprobados">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nuevo Registro
        </button>
      </span>
    </div>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>

    <div v-if="sinAprobados && !cargandoAprobados" class="rida-bloqueo">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      <div>
        <strong>No hay EDAN aprobados</strong>
        <p>Para registrar familias RIDA debe existir al menos un EDAN consolidado en estado <b>Aprobado</b> dentro de su alcance.</p>
      </div>
    </div>

    <div v-if="formularios.length" class="rida-kpis">
      <RidaKpiCard label="Formularios" :value="formularios.length" tone="rida" :icon="ICON_FORM" />
      <RidaKpiCard label="Familias" :value="totalFamilias" tone="info" :icon="ICON_FAM" />
      <RidaKpiCard label="Integrantes" :value="totalIntegrantes" tone="success" :icon="ICON_PERS" />
    </div>

    <div v-if="formularios.length" class="rida-toolbar">
      <div class="search-box rida-search">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busqueda" type="text" class="search-input" placeholder="Buscar por localidad, municipio o código EDAN…" />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">✕</button>
      </div>
      <select v-model="filtroEstado" class="input rida-filter">
        <option value="todos">Todos los estados</option>
        <option v-for="e in estadosDisponibles" :key="e" :value="e">{{ e }}</option>
      </select>
      <div class="btn-toggle">
        <button type="button" class="btn-toggle-btn" :class="{ active: vista === 'tarjetas' }" @click="vista = 'tarjetas'">Tarjetas</button>
        <button type="button" class="btn-toggle-btn" :class="{ active: vista === 'tabla' }" @click="vista = 'tabla'">Tabla</button>
      </div>
    </div>

    <RidaSkeleton v-if="store.loading && !formularios.length" :filas="4" height="84px" />

    <div v-else-if="!formularios.length" class="rida-empty card">
      <p>Aún no hay formularios RIDA. Crea uno desde una localidad de un EDAN aprobado.</p>
      <span class="rida-tooltip-wrap" :title="sinAprobados ? 'No hay EDAN aprobados. No es posible registrar familias RIDA.' : ''">
        <button type="button" class="btn btn-primary btn-sm" @click="abrirSelector" :disabled="sinAprobados || cargandoAprobados">Nuevo Registro</button>
      </span>
    </div>

    <div v-else-if="!filtrados.length" class="rida-empty card">
      <p>No se encontraron formularios con esos filtros.</p>
    </div>

    <!-- Vista tarjetas -->
    <div v-else-if="vista === 'tarjetas'" class="rida-grid">
      <button
        v-for="f in filtrados"
        :key="f.idFormulario"
        type="button"
        class="rida-card"
        @click="abrir(f)"
      >
        <div class="rida-card-top">
          <span class="rida-card-id">#{{ f.idFormulario }}</span>
          <span class="badge" :class="estadoBadge(f.estadoNombre)">{{ f.estadoNombre || 'Borrador' }}</span>
        </div>
        <h3 class="rida-card-title">{{ f.localidadNombre || 'Localidad' }}</h3>
        <p class="rida-card-sub">
          <span v-if="f.codigoEdan">EDAN {{ f.codigoEdan }}</span>
          <span v-if="f.municipioNombre"> · {{ f.municipioNombre }}</span>
        </p>
        <div class="rida-card-foot">
          <span class="rida-card-stat">
            <b>{{ (f.familias || []).length }}</b> familias
          </span>
          <span class="rida-card-stat">
            <b>{{ totalIntegrantesDe(f) }}</b> integrantes
          </span>
          <span class="rida-card-fecha">{{ fecha(f.fechaCreacion) }}</span>
        </div>
      </button>
    </div>

    <!-- Vista tabla -->
    <div v-else class="card">
      <div class="card-body">
        <table class="rida-table">
          <thead>
            <tr>
              <th>#</th><th>Localidad</th><th>Municipio</th><th>Estado</th><th>Familias</th><th>Fecha</th><th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in filtrados" :key="f.idFormulario" @click="abrir(f)">
              <td class="rida-id">#{{ f.idFormulario }}</td>
              <td>
                <strong>{{ f.localidadNombre || '—' }}</strong>
                <span v-if="f.codigoEdan" class="rida-codigo">EDAN {{ f.codigoEdan }}</span>
              </td>
              <td>{{ f.municipioNombre || '—' }}</td>
              <td><span class="badge" :class="estadoBadge(f.estadoNombre)">{{ f.estadoNombre || 'Borrador' }}</span></td>
              <td><strong>{{ (f.familias || []).length }}</strong></td>
              <td>{{ fecha(f.fechaCreacion) }}</td>
              <td class="rida-actions">
                <button type="button" class="btn btn-ghost btn-sm" @click.stop="abrir(f)">Abrir</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ═══════ SELECTOR DE LOCALIDAD ═══════ -->
    <div v-if="selectorAbierto" class="rida-overlay" @click.self="cerrarSelector">
      <div class="rida-modal">
        <div class="rida-modal-head">
          <h2>Seleccionar localidad EDAN</h2>
          <button type="button" class="btn-close" @click="cerrarSelector">✕</button>
        </div>
        <div class="rida-modal-body">
          <div class="search-box rida-search">
            <input v-model="busquedaLoc" type="text" class="search-input" placeholder="Buscar localidad o municipio…" />
          </div>
          <div v-if="cargandoLocalidades" class="rida-empty">Cargando localidades…</div>
          <div v-else-if="!localidadesFiltradas.length" class="rida-empty">
            No hay comunidades pendientes por registrar. Todas las de tus EDAN aprobados ya tienen un formulario RIDA.
          </div>
          <div v-else class="rida-grupos">
            <div v-for="g in localidadesAgrupadas" :key="g.idEdan" class="rida-grupo">
              <div class="rida-grupo-head">
                <span class="rida-grupo-codigo">{{ g.codigoEdan }}</span>
                <span class="badge badge-success">{{ g.estado }}</span>
              </div>
              <ul class="rida-list">
                <li v-for="l in g.localidades" :key="l.idEdanLocalidad" @click="crearDesde(l)">
                  <div>
                    <strong>{{ nombreLocalidad(l) }}</strong>
                    <span class="rida-list-sub">{{ municipioLocalidad(l) }}</span>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" :disabled="store.guardando">Habilitar registro</button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ConfirmDialog />

    <RidaFamiliaModal
      :visible="modalAbierto"
      :id-formulario="modalIdFormulario"
      :id-familia="null"
      @close="cerrarModal"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRidaStore } from '../stores/rida'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { edanV2Service } from '../api/edanV2'
import { scopeParamsPorRol } from '../utils/scope'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import RidaFamiliaModal from '../components/rida/RidaFamiliaModal.vue'
import ConfirmDialog from '../components/motoria/ConfirmDialog.vue'
import type { FormularioRida } from '../types/rida'

const ICON_FORM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
const ICON_FAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
const ICON_PERS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg>'

const route = useRoute()
const router = useRouter()
const store = useRidaStore()

const selectorAbierto = ref(false)
const cargandoLocalidades = ref(false)
const cargandoAprobados = ref(false)
const edanesAprobados = ref<any[]>([])
const localidades = ref<any[]>([])
const busquedaLoc = ref('')
const busqueda = ref('')
const filtroEstado = ref('todos')
const vista = ref<'tarjetas' | 'tabla'>('tarjetas')

const modalAbierto = ref(false)
const modalIdFormulario = ref<number | null>(null)

const formularios = computed<FormularioRida[]>(() => store.formularios)
const sinAprobados = computed(() => !cargandoAprobados.value && edanesAprobados.value.length === 0)
const totalFamilias = computed(() => formularios.value.reduce((a, f) => a + (f.familias?.length || 0), 0))
const totalIntegrantes = computed(() =>
  formularios.value.reduce((a, f) => a + (f.familias || []).reduce((b, x) => b + (x.integrantes?.length || 0), 0), 0)
)

const estadosDisponibles = computed(() => {
  const set = new Set<string>()
  formularios.value.forEach((f) => { if (f.estadoNombre) set.add(f.estadoNombre) })
  return [...set].sort()
})

const filtrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return formularios.value.filter((f) => {
    if (filtroEstado.value !== 'todos' && (f.estadoNombre || '') !== filtroEstado.value) return false
    if (!q) return true
    return [f.localidadNombre, f.municipioNombre, f.codigoEdan]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

function totalIntegrantesDe(f: FormularioRida): number {
  return (f.familias || []).reduce((a, x) => a + (x.integrantes?.length || 0), 0)
}

function estadoBadge(estado: string | null): string {
  const n = (estado || '').toLowerCase()
  if (n.includes('aprobado') && !n.includes('ajuste')) return 'badge-success'
  if (n.includes('rechazado')) return 'badge-danger'
  if (n.includes('revis')) return 'badge-review'
  if (n.includes('enviado')) return 'badge-sent'
  if (n.includes('borrador')) return 'badge-gray'
  return 'badge-gray'
}

const localidadesFiltradas = computed(() => {
  const q = busquedaLoc.value.trim().toLowerCase()
  if (!q) return localidades.value
  return localidades.value.filter(
    (l) => nombreLocalidad(l).toLowerCase().includes(q) || municipioLocalidad(l).toLowerCase().includes(q)
  )
})

const localidadesAgrupadas = computed(() => {
  const map = new Map<number, { idEdan: number; codigoEdan: string; estado: string; localidades: any[] }>()
  for (const l of localidadesFiltradas.value) {
    const idEdan = Number(l.idEdan ?? l.id_edan)
    if (!map.has(idEdan)) {
      const edan = edanesAprobados.value.find((e) => Number(e.idEdan ?? e.id_edan) === idEdan)
      map.set(idEdan, {
        idEdan,
        codigoEdan: edan?.codigoEdan || edan?.codigo_edan || `EDAN #${idEdan}`,
        estado: edan?.estadoNombre || 'Aprobado',
        localidades: []
      })
    }
    map.get(idEdan)!.localidades.push(l)
  }
  return [...map.values()]
})

function norm(s: any): string {
  return String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function nombreLocalidad(l: any): string {
  return l.localidad || l.comunidad || l.nombre || 'Sin nombre'
}

function municipioLocalidad(l: any): string {
  const m = l.municipio?.nombre || l.municipioNombre || l.nombreMunicipio
  const t = l.tipoEvento?.nombre || l.tipoEventoNombre
  return [m, t].filter(Boolean).join(' · ') || `Municipio #${l.idMunicipio ?? '—'}`
}

function fecha(f: string | null): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

async function cargar() {
  await store.cargarFormularios()
}

async function idEstadoAprobado(): Promise<number> {
  try {
    const estados = await edanV2Service.getEstadosEdan()
    const est = estados.find((e: any) => norm(e.nombre) === 'aprobado')
    const id = Number(est?.idEstado ?? est?.id_estado ?? est?.idEdan)
    if (Number.isFinite(id) && id > 0) return id
  } catch { /* fallback */ }
  return 3
}

async function cargarEdanesAprobados(): Promise<void> {
  if (cargandoAprobados.value) return
  cargandoAprobados.value = true
  try {
    const aprobadoId = await idEstadoAprobado()
    edanesAprobados.value = await edanV2Service.listarEdanes({ ...scopeParamsPorRol(), id_estado: aprobadoId })
  } catch {
    edanesAprobados.value = []
  } finally {
    cargandoAprobados.value = false
  }
}

async function abrirSelector() {
  if (sinAprobados.value) return
  selectorAbierto.value = true
  busquedaLoc.value = ''
  localidades.value = []
  await cargar()
  cargarLocalidades()
}

function cerrarSelector() {
  selectorAbierto.value = false
}

async function cargarLocalidades() {
  if (cargandoLocalidades.value) return
  cargandoLocalidades.value = true
  try {
    const aprobadoId = await idEstadoAprobado()
    const edanes = await edanV2Service.listarEdanes({ ...scopeParamsPorRol(), id_estado: aprobadoId })
    edanesAprobados.value = edanes
    const idsAprobados = new Set(
      edanes.map((e: any) => Number(e.idEdan ?? e.id_edan)).filter((n: number) => Number.isFinite(n))
    )
    // Comunidades que ya tienen formulario RIDA (no se vuelven a ofrecer).
    const yaRegistradas = new Set(
      store.formularios
        .map((f) => Number(f.idEdanLocalidad))
        .filter((n) => Number.isFinite(n) && n > 0)
    )
    const todas = await edanLocalidadesService.getFiltradasPaginado(scopeParamsPorRol())
    localidades.value = todas.filter((l: any) => {
      const idLocalidad = Number(l.idEdanLocalidad ?? l.id_edan_localidad)
      return idsAprobados.has(Number(l.idEdan ?? l.id_edan)) && !yaRegistradas.has(idLocalidad)
    })
  } catch {
    localidades.value = []
  } finally {
    cargandoLocalidades.value = false
  }
}

async function crearDesde(l: any) {
  const creado = await store.crearFormulario({
    idEdanLocalidad: Number(l.idEdanLocalidad ?? l.id_edan_localidad),
    idEdan: l.idEdan ? Number(l.idEdan) : null
  })
  if (creado) {
    cerrarSelector()
    modalIdFormulario.value = creado.idFormulario
    modalAbierto.value = true
  }
}

async function cerrarModal() {
  modalAbierto.value = false
  modalIdFormulario.value = null
  store.cerrarFamilia()
  await cargar()
}

function abrir(f: FormularioRida) {
  router.push({ name: 'rida-formulario-detalle', params: { id: String(f.idFormulario) } })
}

onMounted(async () => {
  await Promise.all([cargar(), cargarEdanesAprobados()])
  if (route.query.nuevo && !sinAprobados.value) abrirSelector()
})
</script>

<style scoped>
.rida-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}
.page-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--rida-dark);
}
.page-subtitle {
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 4px;
}
.rida-toast {
  padding: 12px 16px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 600;
}
.rida-toast.ok { background: var(--success-light); color: var(--success-dark); }
.rida-toast.error { background: var(--danger-light); color: var(--danger-dark); }
.rida-alert {
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
}
.rida-tooltip-wrap { display: inline-flex; }
.rida-bloqueo {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  border: 1px solid var(--warning-light);
  border-left: 4px solid var(--warning);
  background: var(--warning-light);
  color: var(--gray-800);
}
.rida-bloqueo svg { color: var(--warning); flex-shrink: 0; margin-top: 2px; }
.rida-bloqueo strong { font-size: 14px; font-weight: 700; }
.rida-bloqueo p { font-size: 13px; color: var(--gray-600); margin-top: 2px; }
.rida-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.rida-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.rida-search { flex: 1; min-width: 220px; }
.rida-filter { max-width: 220px; }
.rida-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 14px;
}
.rida-card {
  text-align: left;
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 16px 18px;
  cursor: pointer;
  transition: var(--transition);
  font-family: inherit;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rida-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
  border-color: var(--rida-accent);
}
.rida-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.rida-card-id {
  font-family: monospace;
  font-size: 12px;
  color: var(--gray-400);
}
.rida-card-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--gray-800);
}
.rida-card-sub {
  font-size: 12px;
  color: var(--gray-500);
}
.rida-card-foot {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 4px;
  padding-top: 10px;
  border-top: 1px solid var(--gray-100);
}
.rida-card-stat {
  font-size: 12px;
  color: var(--gray-500);
}
.rida-card-stat b {
  color: var(--rida-dark);
  font-weight: 800;
}
.rida-card-fecha {
  margin-left: auto;
  font-size: 12px;
  color: var(--gray-400);
}
.rida-empty {
  text-align: center;
  color: var(--gray-500);
  padding: 40px 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  align-items: center;
}
.rida-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.rida-table th {
  text-align: left;
  padding: 10px 12px;
  background: var(--gray-50);
  color: var(--gray-500);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  border-bottom: 1px solid var(--gray-100);
}
.rida-table td { padding: 12px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
.rida-table tbody tr { cursor: pointer; transition: var(--transition); }
.rida-table tbody tr:hover { background: var(--gray-50); }
.rida-id { font-family: monospace; color: var(--gray-500); }
.rida-codigo { display: block; font-size: 11px; color: var(--gray-400); }
.rida-actions { text-align: right; }
.rida-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}
.rida-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: min(680px, 100%);
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-xl);
}
.rida-modal-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px 22px;
  border-bottom: 1px solid var(--gray-100);
}
.rida-modal-head h2 { font-size: 16px; font-weight: 700; color: var(--gray-800); }
.rida-modal-body { padding: 18px 22px; overflow-y: auto; }
.rida-search { margin-bottom: 14px; }
.rida-grupos { display: flex; flex-direction: column; gap: 18px; }
.rida-grupo-head { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.rida-grupo-codigo {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.03em;
  color: var(--rida);
  text-transform: uppercase;
}
.rida-list { list-style: none; display: flex; flex-direction: column; gap: 8px; }
.rida-list li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--gray-100);
  border-radius: var(--radius);
  cursor: pointer;
  transition: var(--transition);
}
.rida-list li:hover { border-color: var(--rida-accent); background: var(--rida-light); }
.rida-list-sub { display: block; font-size: 12px; color: var(--gray-400); }
</style>
