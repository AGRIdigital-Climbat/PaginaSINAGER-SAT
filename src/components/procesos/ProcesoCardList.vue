<template>
  <div class="pcl-wrap">
    <!-- ═══════ GUÍA DEL PROCEDIMIENTO (collapsable, misma fuente que el modal) ═══════ -->
    <GuiaInline :motor="motor" :id-evento-rida="idEventoRida" />

    <!-- ═══════ MOTOR DE APROBACIÓN (cadena visible en la ruta) ═══════ -->
    <div class="pcl-cadena">
      <span class="pcl-cadena-tit">Motor · {{ cadena.length }} niveles</span>
      <div class="pcl-cadena-flow">
        <template v-for="(n, i) in cadena" :key="n.nivel">
          <span v-if="i > 0" class="pcl-cadena-arrow">→</span>
          <span class="pcl-cadena-node" :title="n.rol + (n.gate ? ' · requiere: ' + n.gate : '')">
            {{ n.label }}
          </span>
        </template>
      </div>
    </div>

    <!-- ═══════ FILTROS SEGMENTADOS (ESTADOS) ═══════ -->
    <div class="filtros-bar">
      <button
        v-for="s in segments"
        :key="s.key"
        type="button"
        class="filtro-item"
        :class="{ active: filtroEstado === s.key }"
        @click="filtroEstado = s.key"
      >
        <span class="filtro-dot" :style="{ background: s.color }"></span>
        {{ s.label }}
        <span class="filtro-count">{{ s.count }}</span>
      </button>
    </div>

    <div class="pcl-filtros">
      <div class="filtro-group">
        <label>Municipio</label>
        <select v-model="filtroMunicipio" class="input">
          <option :value="null">Todos</option>
          <option v-for="m in municipiosOptions" :key="m" :value="m">{{ m }}</option>
        </select>
      </div>
      <div class="search-bar">
        <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="query" type="text" placeholder="Buscar código RIDA, municipio o solicitud…" class="search-input" />
      </div>
      <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando" @click="cargar">Actualizar</button>
    </div>

    <div v-if="cargando && !rows.length" class="loading-area">
      <div class="loading-spinner" style="width: 36px; height: 36px"></div>
    </div>

    <div v-else-if="errorText" class="empty-state">
      <p class="empty-state-title">No se pudo cargar</p>
      <p class="empty-state-text">{{ errorText }}</p>
    </div>

    <div v-else-if="filtered.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      </div>
      <p class="empty-state-title">{{ hayFiltros ? 'Sin resultados para los filtros' : 'Todavía no hay expedientes' }}</p>
      <p class="empty-state-text">
        {{ hayFiltros
          ? 'Ajusta los filtros o limpia la búsqueda para ver más expedientes.'
          : 'Para iniciar un expediente de ' + nombreMotor + ' sigue la guía: pasos, documentos iniciales y motor de aprobación.' }}
      </p>
      <div v-if="!hayFiltros" class="empty-cta">
        <button type="button" class="btn btn-primary btn-sm" @click="router.push('/sinagersat/rida/eventos')">Iniciar desde un evento RIDA</button>
      </div>
    </div>

    <div v-else class="cards-list">
      <div
        v-for="p in filtered"
        :key="p.idSolicitud"
        class="edan-card"
        @click="abrir(p)"
      >
        <div class="card-row-top">
          <span class="estado-dot" :style="{ background: colorEstado(p) }"></span>
          <span class="card-tipo">{{ p.nombreMunicipio || 'Municipio' }} — {{ p.nombreMotor || nombreMotor }}</span>
          <div class="card-aprob">
            <MotorMini
              :motor="p.motor || motor"
              :nivel-actual="p.nivelActual"
              :estado-global="p.estadoGlobal"
            />
          </div>
          <button class="card-expand" aria-label="Abrir expediente" title="Abrir expediente" @click.stop="abrir(p)">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>

        <div class="card-codigo">#{{ p.idSolicitud }} · {{ p.codigoRida || '—' }}</div>

        <div class="card-row-meta">
          <span class="meta-item">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            {{ p.nombreDepartamento || '—' }}
          </span>
          <span class="meta-sep">·</span>
          <span class="meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {{ fechaUltima(p.fechaUltimoEvento) }}
          </span>
          <span v-if="p.asignadoNombre" class="meta-sep">·</span>
          <span v-if="p.asignadoNombre" class="meta-item">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            {{ p.asignadoNombre }}
          </span>
        </div>

        <div class="mini-status">
          <div class="status-chip" :class="p.documentosValidos > 0 ? 'done' : 'warn'">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
            <span>Docs {{ p.documentosValidos }}/{{ p.documentosTotal }}</span>
          </div>
          <div class="status-chip" :class="daysWarn(p) ? 'warn' : 'done'">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>{{ p.diasEnEstado ? 0 }} día(s) en estado</span>
          </div>
          <span class="estado-badge" :style="{ background: colorEstado(p) }">{{ etiquetaEstado(p) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { procesosService } from '../../api/procesos'
import type { ProcesoBandeja } from '../../api/procesos'
import MotorMini from './MotorMini.vue'
import GuiaInline from '../rida/GuiaInline.vue'
import { CADENAS_RIDA } from '../../utils/guiaRida'

const props = defineProps<{
  motor: 'AYUDA_HUMANITARIA' | 'RESPUESTA_INMEDIATA' | 'REHABILITACION_INSUMOS'
  /** Vista única al hacer clic en la card. */
  target?: 'proceso' | 'umee' | 'ayuda' | 'rehab'
  /** Filtro por evento RIDA (viene de ?evento= en la URL). */
  idEventoRida?: number | null
}>()

const router = useRouter()
const cargando = ref(false)
const errorText = ref('')
const rows = ref<ProcesoBandeja[]>([])

const cadena = computed(() => CADENAS_RIDA[props.motor] || [])

const filtroEstado = ref<string>('todos')
const filtroMunicipio = ref<string | null>(null)
const query = ref('')

const nombreMotor = computed(() =>
  props.motor === 'AYUDA_HUMANITARIA' ? 'Ayuda Humanitaria'
    : props.motor === 'RESPUESTA_INMEDIATA' ? 'Respuesta Inmediata'
    : 'Rehabilitación e Insumos'
)

const municipiosOptions = computed(() =>
  [...new Set(rows.value.map((r) => r.nombreMunicipio).filter(Boolean) as string[])].sort()
)

function upper(p: ProcesoBandeja) { return (p.estadoGlobal || '').toUpperCase() }
function colorEstado(p: ProcesoBandeja): string {
  const g = upper(p)
  if (g === 'CERRADA') return '#16a34a'
  if (g === 'RECHAZADA') return '#dc2626'
  if (g === 'OBSERVADA') return '#d97706'
  return '#2563eb'
}
function etiquetaEstado(p: ProcesoBandeja): string {
  const g = upper(p)
  if (g === 'CERRADA') return 'Cerrada'
  if (g === 'RECHAZADA') return 'Rechazada'
  if (g === 'OBSERVADA') return 'Observada'
  return p.nivelActual ? `En: ${p.nivelActual}` : (p.estadoGlobal || '—')
}
function daysWarn(p: ProcesoBandeja): boolean { return (p.diasEnEstado ?? 0) > 7 }
function fechaUltima(f: string | null): string {
  if (!f) return '—'
  const d = new Date(f)
  if (isNaN(d.getTime())) return f
  return d.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const segments = computed(() => {
  const all = rows.value
  const count = (fn: (p: ProcesoBandeja) => boolean) => all.filter(fn).length
  return [
    { key: 'todos', label: 'Todos', color: 'var(--gray-400)', count: all.length },
    { key: 'en_curso', label: 'En curso', color: '#2563eb', count: count((p) => ['EN_APROBACION', 'VALIDACION', 'EVALUACION', 'DETERMINACION', 'AUTORIZACION', 'ALMACEN', 'DESPACHO', 'ENTREGA', 'CIERRE'].includes(upper(p)) || (!['CERRADA', 'RECHAZADA', 'OBSERVADA'].includes(upper(p)))) },
    { key: 'observadas', label: 'Observadas', color: '#d97706', count: count((p) => upper(p) === 'OBSERVADA') },
    { key: 'rechazadas', label: 'Rechazadas', color: '#dc2626', count: count((p) => upper(p) === 'RECHAZADA') },
    { key: 'cerradas', label: 'Cerradas', color: '#16a34a', count: count((p) => upper(p) === 'CERRADA') }
  ]
})

const hayFiltros = computed(() => filtroEstado.value !== 'todos' || !!filtroMunicipio.value || !!query.value.trim())

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return rows.value.filter((p) => {
    if (filtroMunicipio.value && p.nombreMunicipio !== filtroMunicipio.value) return false
    const g = upper(p)
    if (filtroEstado.value === 'observadas' && g !== 'OBSERVADA') return false
    if (filtroEstado.value === 'rechazadas' && g !== 'RECHAZADA') return false
    if (filtroEstado.value === 'cerradas' && g !== 'CERRADA') return false
    if (filtroEstado.value === 'en_curso' && ['CERRADA', 'RECHAZADA', 'OBSERVADA'].includes(g)) return false
    if (q) {
      const hay = `${p.idSolicitud} ${p.codigoRida || ''} ${p.nombreMunicipio || ''} ${p.nombreDepartamento || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

function abrir(p: ProcesoBandeja) {
  const t = props.target || 'proceso'
  if (t === 'umee') {
    router.push(`/sinagersat/umee/expediente/${p.idSolicitud}`)
  } else if (t === 'rehab') {
    router.push(`/sinagersat/rehabilitacion/${p.idSolicitud}`)
  } else if (t === 'ayuda' && p.idEventoRida) {
    router.push(`/sinagersat/rida/evento/${p.idEventoRida}/ayuda-humanitaria?solicitud=${p.idSolicitud}`)
  } else if (props.motor === 'REHABILITACION_INSUMOS') {
    router.push(`/sinagersat/rehabilitacion/${p.idSolicitud}`)
  } else {
    router.push(`/sinagersat/proceso/${p.idSolicitud}`)
  }
}

async function cargar() {
  cargando.value = true
  errorText.value = ''
  try {
    const r = await procesosService.listar({ motor: props.motor, idEventoRida: props.idEventoRida ?? undefined, todos: true })
    rows.value = r.rows
  } catch (e: any) {
    errorText.value = e?.response?.data?.detail || e?.message || 'No se pudo cargar la lista.'
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
watch(() => props.idEventoRida, cargar)
</script>

<style scoped>
.pcl-wrap { display: flex; flex-direction: column; gap: 12px; }

/* Cadena del motor visible en la ruta */
.pcl-cadena {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 7px 12px; border-radius: 9px;
  background: var(--white); border: 1px solid var(--gray-200);
}
.pcl-cadena-tit {
  font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .5px;
  color: var(--gray-500); white-space: nowrap;
}
.pcl-cadena-flow { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.pcl-cadena-arrow { color: var(--gray-300); font-size: 10px; }
.pcl-cadena-node {
  font-size: 10.5px; font-weight: 600; color: var(--gray-600); cursor: help;
  padding: 2px 9px; border-radius: 999px;
  background: var(--gray-50); border: 1px solid var(--gray-200); white-space: nowrap;
}

.empty-cta { display: flex; gap: 8px; justify-content: center; margin-top: 10px; }

.pcl-filtros { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; }
.pcl-filtros .search-bar { flex: 1; min-width: 220px; margin: 0; }
.filtro-group { display: flex; flex-direction: column; gap: 4px; }
.filtro-group label { font-size: 11px; font-weight: 700; color: var(--gray-500); }
.input { padding: 8px 10px; border: 1px solid var(--gray-200); border-radius: var(--radius, 8px); font-size: 13px; background: var(--white); color: var(--gray-800); }

.filtros-bar { display: flex; gap: 8px; flex-wrap: wrap; }
.filtro-item {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 999px;
  border: 1px solid var(--gray-200); background: var(--white);
  font-size: 12px; font-weight: 600; color: var(--gray-500); cursor: pointer;
  transition: all 0.15s;
}
.filtro-item:hover { border-color: var(--primary-200); color: var(--primary); }
.filtro-item.active { background: var(--primary-50, #eff6ff); border-color: var(--primary); color: var(--primary); }
.filtro-dot { width: 8px; height: 8px; border-radius: 50%; }
.filtro-count { font-weight: 800; color: var(--gray-400); }
.filtro-item.active .filtro-count { color: var(--primary); }

.search-bar { position: relative; display: flex; align-items: center; }
.search-icon { position: absolute; left: 12px; color: var(--gray-400); pointer-events: none; }
.search-input {
  width: 100%; padding: 10px 36px; border: 1px solid var(--gray-200);
  border-radius: var(--radius, 8px); font-size: 13px; background: var(--white); color: var(--gray-800);
}
.search-input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-100, #dbeafe); }

.loading-area { display: flex; justify-content: center; padding: 40px 0; }
.loading-spinner { border: 3px solid var(--gray-200); border-top-color: var(--primary); border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.empty-state { text-align: center; padding: 40px 20px; background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg, 12px); }
.empty-state-icon { color: var(--gray-300); }
.empty-state-title { font-size: 15px; font-weight: 600; color: var(--gray-700); margin-top: 12px; }
.empty-state-text { font-size: 13px; color: var(--gray-400); margin-top: 4px; }

.cards-list { display: flex; flex-direction: column; gap: 8px; }

.edan-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 16px;
  cursor: pointer;
  transition: box-shadow 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}
.edan-card:hover { box-shadow: var(--shadow-md); border-color: var(--primary-200); transform: translateY(-1px); }
.edan-card:active { transform: translateY(0); box-shadow: var(--shadow-sm); }

.card-row-top { display: flex; align-items: flex-start; gap: 10px; }
.estado-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 0 2px rgba(255,255,255,0.8); margin-top: 5px; }
.estado-badge { flex-shrink: 0; padding: 3px 9px; border-radius: 999px; color: #fff; font-size: 10.5px; font-weight: 600; white-space: nowrap; line-height: 1.2; }
.card-tipo { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; color: var(--gray-900); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-expand {
  flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; padding: 0; border: none; border-radius: var(--radius);
  background: transparent; color: var(--gray-400); cursor: pointer; transition: color 0.15s, background 0.15s;
}
.card-expand:hover { color: var(--primary); background: var(--gray-50); }
.card-expand svg { transition: transform 0.15s; }
.card-codigo { padding-left: 20px; margin-top: 4px; font-size: 12px; font-weight: 500; color: var(--gray-500); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.card-row-meta { display: flex; align-items: center; gap: 6px; padding-left: 20px; margin-top: 4px; font-size: 12px; color: var(--gray-500); min-width: 0; }
.card-row-meta svg { flex-shrink: 0; opacity: 0.7; }
.card-row-meta span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta-item { display: inline-flex; align-items: center; gap: 4px; }
.meta-sep { color: var(--gray-300); }

.mini-status { display: flex; align-items: center; gap: 14px; padding: 8px 0 0 20px; margin-top: 8px; border-top: 1px dashed var(--gray-100); }
.mini-status .estado-badge { margin-left: auto; }
.status-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; color: var(--gray-400); transition: color 0.15s; }
.status-chip svg { flex-shrink: 0; }
.status-chip.done { color: #16a34a; }
.status-chip.warn { color: #dc2626; }

.card-aprob { flex: 0 0 auto; min-width: 0; display: flex; justify-content: flex-end; }

.btn { border: none; border-radius: var(--radius-md, 8px); cursor: pointer; font-weight: 700; padding: 8px 14px; font-size: 12px; }
.btn-ghost { background: transparent; border: 1px solid var(--gray-200); color: var(--gray-600); }
.btn-ghost:hover { color: var(--primary); border-color: var(--primary); }
.btn-sm { padding: 6px 12px; }

@media (max-width: 640px) {
  .card-row-top { flex-wrap: wrap; }
}
</style>