<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useOndStore, type OndTabId } from '../stores/ond'
import { exportarOndExcelCompleto } from '../utils/exportar'
import {
  colsPorDepartamento, colsPorEvento, colsPorMunicipio, colsProyeccion,
  colsSolicitudes, colsTrazabilidad, colsInconsistentes, columnasDinamicas,
  fmtFechaHora
} from '../utils/columnas'
import OndFiltrosBar from '../components/OndFiltrosBar.vue'
import OndKpiCards from '../components/OndKpiCards.vue'
import TabSituacion from '../components/tabs/TabSituacion.vue'
import TabDepartamento from '../components/tabs/TabDepartamento.vue'
import TabEvento from '../components/tabs/TabEvento.vue'
import TabMunicipio from '../components/tabs/TabMunicipio.vue'
import TabDeclaratorias from '../components/tabs/TabDeclaratorias.vue'
import TabAtenciones from '../components/tabs/TabAtenciones.vue'
import TabProyeccion from '../components/tabs/TabProyeccion.vue'
import TabCalidad from '../components/tabs/TabCalidad.vue'
import TabEdan from '../components/tabs/TabEdan.vue'

/* ═══════════════════════════════════════════════════════════════════
   Dashboard OND — Reportes del Observatorio Nacional de Desastres.
   Público (sin login). Mismas secciones que el Requerimiento
   «FORTALECIMIENTO SINAGER»: afectación, declaratorias, atenciones,
   situación nacional, proyección, auditoría y cortes.
   ═══════════════════════════════════════════════════════════════════ */
const ond = useOndStore()
const activo = computed(() => ond.tab)

const tabs: Array<{ id: OndTabId; label: string; icon: string }> = [
  { id: 'edan', label: 'Registro EDAN', icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>' },
  { id: 'situacion', label: 'Situación nacional', icon: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/>' },
  { id: 'deptamento', label: 'Por departamento', icon: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>' },
  { id: 'evento', label: 'Por evento', icon: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>' },
  { id: 'municipio', label: 'Detalle municipio', icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="4" x2="9" y2="20"/>' },
  { id: 'declaratorias', label: 'Declaratorias', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>' },
  { id: 'atenciones', label: 'Atenciones', icon: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>' },
  { id: 'proyeccion', label: 'Proyección de riesgo', icon: '<path d="M3 3v18h18"/><path d="M7 15l3-4 3 3 4-6"/>' },
  { id: 'calidad', label: 'Calidad de datos', icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>' }
]

function setTab(t: OndTabId) {
  ond.tab = t
  ond.cargarTab(t)
}

const feedback = ref('')
let fbT: ReturnType<typeof setTimeout> | null = null
function avisar(m: string) { feedback.value = m; if (fbT) clearTimeout(fbT); fbT = setTimeout(() => { feedback.value = '' }, 3000) }

onMounted(() => {
  ond.cargarEventosFiltro()
  ond.cargarTab()
})

const fechaCorteTxt = computed(() => fmtFechaHora(ond.fechaCorte))

/* Excel completo: todas las secciones ya cargadas + las que falten,
   con los filtros actuales. */
const cargandoTodo = ref(false)
async function excelCompleto() {
  cargandoTodo.value = true
  try {
    await Promise.all([
      ond.indicadores ? Promise.resolve() : ond.cargarIndicadores(),
      ond.porDepto.length ? Promise.resolve() : ond.cargarPorDepto(),
      ond.porEvento.length ? Promise.resolve() : ond.cargarPorEvento(),
      ond.porMunicipio.length ? Promise.resolve() : ond.cargarPorMunicipio(),
      ond.declaratorias.length ? Promise.resolve() : ond.cargarDeclaratorias(),
      ond.atencionesResumen.length || ond.entregas.length || ond.solicitudes?.items?.length ? Promise.resolve() : ond.cargarAtenciones(),
      ond.proyeccion.length ? Promise.resolve() : ond.cargarProyeccion(),
      ond.inconsistentes.length || ond.cortes.length ? Promise.resolve() : ond.cargarCalidad()
    ])
    const subtitulo = `OND — Reportes oficiales · Corte ${fechaCorteTxt.value} · Fuente: ${ond.fuente}`
    const ok = exportarOndExcelCompleto([
      { hoja: 'Por departamento', titulo: 'Afectación por departamento', cols: colsPorDepartamento, rows: ond.porDepto },
      { hoja: 'Por evento', titulo: 'Afectación por evento adverso', cols: colsPorEvento, rows: ond.porEvento },
      { hoja: 'Detalle municipio', titulo: 'Detalle de afectación por municipio', cols: colsPorMunicipio, rows: ond.porMunicipio },
      { hoja: 'Declaratorias', titulo: 'Declaratorias', cols: ond.declaratorias.length ? columnasDinamicas(ond.declaratorias) : [], rows: ond.declaratorias },
      { hoja: 'Resumen atenciones', titulo: 'Atenciones por dirección', cols: ond.atencionesResumen.length ? columnasDinamicas(ond.atencionesResumen) : [], rows: ond.atencionesResumen },
      { hoja: 'Entregas', titulo: 'Registro de entregas', cols: ond.entregas.length ? columnasDinamicas(ond.entregas) : [], rows: ond.entregas },
      { hoja: 'Solicitudes pend.', titulo: 'Solicitudes de asistencia pendientes', cols: colsSolicitudes, rows: ond.solicitudes?.items || [] },
      { hoja: 'Trazabilidad', titulo: 'Trazabilidad registradas vs atendidas', cols: colsTrazabilidad, rows: ond.trazabilidad },
      { hoja: 'Proyeccion riesgo', titulo: 'Proyección de riesgo a 3 meses', cols: colsProyeccion, rows: ond.proyeccion },
      { hoja: 'Inconsistentes', titulo: 'Registros inconsistentes', cols: colsInconsistentes, rows: ond.inconsistentes },
      { hoja: 'Cortes', titulo: 'Historial de cortes publicados', cols: ond.cortes.length ? columnasDinamicas(ond.cortes) : [], rows: ond.cortes }
    ], subtitulo)
    avisar(ok ? 'Excel completo (.xlsx) descargado con todas las secciones' : 'No hay datos que exportar con los filtros actuales')
  } finally {
    cargandoTodo.value = false
  }
}

</script>

<template>
  <div class="ond-dash">
    <div class="dash-head">
      <div>
        <h1>Dashboard OND — Afectaciones y Atenciones</h1>
        <p>Observatorio Nacional de Desastres · reportes oficiales SINAGER-SAT · datos abiertos sin autenticación</p>
      </div>
      <div class="head-actions">
        <button class="hbtn hbtn-xls" :disabled="cargandoTodo" @click="excelCompleto" title="Descargar UN Excel (.xlsx) con todas las secciones del reporte, una hoja por tabla">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          {{ cargandoTodo ? 'Generando…' : 'Excel completo' }}
        </button>
      </div>
    </div>

    <transition name="fb">
      <div v-if="feedback" class="dash-fb">{{ feedback }}</div>
    </transition>

    <OndFiltrosBar />
    <OndKpiCards />

    <div class="tabs-nav">
      <button
        v-for="t in tabs" :key="t.id"
        class="tab-btn" :class="{ active: activo === t.id }"
        @click="setTab(t.id)"
      >
        <span class="tab-icon"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="t.icon"></svg></span>
        {{ t.label }}
      </button>
    </div>

    <div class="tab-content">
      <TabSituacion v-if="activo === 'situacion'" />
      <TabDepartamento v-else-if="activo === 'deptamento'" />
      <TabEvento v-else-if="activo === 'evento'" />
      <TabMunicipio v-else-if="activo === 'municipio'" />
      <TabDeclaratorias v-else-if="activo === 'declaratorias'" />
      <TabAtenciones v-else-if="activo === 'atenciones'" />
      <TabProyeccion v-else-if="activo === 'proyeccion'" />
      <TabCalidad v-else-if="activo === 'calidad'" />
      <TabEdan v-else-if="activo === 'edan'" />
    </div>
  </div>
</template>

<style scoped>
.ond-dash {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.dash-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 14px; flex-wrap: wrap; margin-bottom: 14px; }
.dash-head h1 { margin: 0; font-size: 23px; font-weight: 800; color: var(--gray-900, #0f172a); letter-spacing: -0.02em; }
.dash-head p { margin: 3px 0 0; font-size: 12.5px; color: var(--gray-500, #64748b); }
.head-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.hbtn { display: inline-flex; align-items: center; gap: 7px; padding: 8px 14px; font-size: 12.5px; font-weight: 700; border-radius: 9px; border: 1px solid var(--gray-200, #e2e8f0); background: #fff; color: var(--gray-600, #475569); cursor: pointer; text-decoration: none; transition: all .15s; }
.hbtn:hover:not(:disabled) { border-color: var(--primary, #1A365D); color: var(--primary, #1A365D); background: var(--primary-50, #EFF6FF); }
.hbtn:disabled { opacity: .5; cursor: wait; }
.hbtn-xls { color: #15803d; border-color: #bbf7d0; background: #f0fdf4; }
.hbtn-xls:hover:not(:disabled) { background: #dcfce7; border-color: #15803d; color: #15803d; }
.dash-fb { margin-bottom: 12px; padding: 9px 14px; border-radius: 9px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; font-size: 12.5px; font-weight: 600; }
.fb-enter-active, .fb-leave-active { transition: opacity .35s; }
.fb-enter-from, .fb-leave-to { opacity: 0; }
.tabs-nav { display: flex; gap: 4px; flex-wrap: wrap; border-bottom: 2px solid var(--gray-200, #e2e8f0); margin-bottom: 18px; }
.tab-btn { display: inline-flex; align-items: center; gap: 7px; padding: 9px 14px; background: transparent; border: none; border-bottom: 2px solid transparent; margin-bottom: -2px; color: var(--gray-500, #64748b); font-size: 12.5px; font-weight: 700; cursor: pointer; transition: color .2s, border-color .2s; }
.tab-btn:hover { color: var(--gray-800, #1e293b); }
.tab-btn.active { color: #D97706; border-bottom-color: #D97706; }
.tab-icon { display: inline-flex; }
.tab-content { min-height: 480px; }
@media (max-width: 768px) { .tab-btn { flex: 1; justify-content: center; } .dash-head h1 { font-size: 18px; } }
</style>
