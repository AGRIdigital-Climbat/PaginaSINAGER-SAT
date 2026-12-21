<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useOndStore, type OndTabId } from '../stores/ond'
import ManualModal from '../../components/rida/ManualModal.vue'
import { manualOndPages } from '../../utils/manualOnd'
import { exportarOndExcelCompleto } from '../utils/exportar'
import {
  colsPorDepartamento, colsPorProvincia, colsPorEvento, colsPorMunicipio, colsProyeccion,
  colsSolicitudes, colsTrazabilidad, colsInconsistentes, columnasDinamicas,
  fmtFechaHora
} from '../utils/columnas'
import OndFiltrosBar from '../components/OndFiltrosBar.vue'
import OndKpiCards from '../components/OndKpiCards.vue'
import OndKpiDetalleModal, { type KpiCardDef } from '../components/OndKpiDetalleModal.vue'
import TabSituacion from '../components/tabs/TabSituacion.vue'
import TabDepartamento from '../components/tabs/TabDepartamento.vue'
import TabEvento from '../components/tabs/TabEvento.vue'
import TabMunicipio from '../components/tabs/TabMunicipio.vue'
import TabDeclaratorias from '../components/tabs/TabDeclaratorias.vue'
import TabAtenciones from '../components/tabs/TabAtenciones.vue'
import TabProyeccion from '../components/tabs/TabProyeccion.vue'
import TabCalidad from '../components/tabs/TabCalidad.vue'
import TabEdan from '../components/tabs/TabEdan.vue'
import TabReporteAfectacion from '../components/tabs/TabReporteAfectacion.vue'
import OndReportePdfModal from '../components/OndReportePdfModal.vue'

/* ═══════════════════════════════════════════════════════════════════
   Dashboard OND — Reportes del Observatorio Nacional de Desastres.
   Público (sin login). Mismas secciones que el Requerimiento
   «FORTALECIMIENTO SINAGER»: afectación, declaratorias, atenciones,
   situación nacional, proyección, auditoría y cortes.
   ═══════════════════════════════════════════════════════════════════ */
const ond = useOndStore()
const activo = computed(() => ond.tab)
const mostrarManual = ref(false)
const reportePdfAbierto = ref(false)
const manualPerfil = computed(() => 'Público / Visitante')
const manualPaginas = manualOndPages

const tabs: Array<{ id: OndTabId; label: string; icon: string }> = [
  { id: 'edan', label: 'Registro EDAN', icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>' },
  { id: 'situacion', label: 'Situación nacional', icon: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/>' },
  { id: 'deptamento', label: 'Por departamento', icon: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>' },
  { id: 'evento', label: 'Por evento', icon: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>' },
  { id: 'reporte', label: 'Reporte de afectación', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>' },
  { id: 'municipio', label: 'Detalle municipio', icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="4" x2="9" y2="20"/>' },
  { id: 'declaratorias', label: 'Declaratorias', icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>' },
  { id: 'atenciones', label: 'Atenciones', icon: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z"/>' },
  { id: 'proyeccion', label: 'Proyección de riesgo', icon: '<path d="M3 3v18h18"/><path d="M7 15l3-4 3 3 4-6"/>' },
  { id: 'calidad', label: 'Calidad de datos', icon: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>' }
]

const detalleKpi = ref<KpiCardDef | null>(null)
const detalleKpiVisible = ref(false); void abrirDetalleKpi
function abrirDetalleKpi(card: KpiCardDef) { void card;
  detalleKpi.value = card
  detalleKpiVisible.value = true
}

function setTab(t: OndTabId) {
  ond.tab = t
  ond.cargarTab(t)
}

const feedback = ref('')
let fbT: ReturnType<typeof setTimeout> | null = null
function avisar(m: string) { feedback.value = m; if (fbT) clearTimeout(fbT); fbT = setTimeout(() => { feedback.value = '' }, 3000) }

onMounted(() => {
  /* MD §10: catálogos canónicos; `cargarTab` también los asegura antes de
     expandir categorías cuando hace falta. */
  ond.cargarCatalogosFiltros()
  ond.cargarTab()
  // Cargar catálogo de declaratorias para mostrar las 4 métricas en el dashboard.
  if (!ond.declaratoriasCatalogo.length) ond.cargarDeclaratorias()
})

const declaratoriasMetricas = computed(() => {
  const base = [
    { codigo: 'declaratoria_emergencia_departamental', nombre: 'Emergencia departamental', nivel: 'Departamental', tipo: 'Emergencia' },
    { codigo: 'declaratoria_desastre_departamental', nombre: 'Desastre departamental', nivel: 'Departamental', tipo: 'Desastre' },
    { codigo: 'declaratoria_emergencia', nombre: 'Emergencia municipal', nivel: 'Municipal', tipo: 'Emergencia' },
    { codigo: 'declaratoria_desastre', nombre: 'Desastre municipal', nivel: 'Municipal', tipo: 'Desastre' }
  ]
  const codigoDeFila = (r: any) => {
    const nivel = String(r?.nivel || '').toLowerCase()
    const tipo = String(r?.tipo || '').toLowerCase()
    return `declaratoria_${tipo.includes('desastre') ? 'desastre' : 'emergencia'}${nivel.includes('dep') ? '_departamental' : ''}`
  }
  const cuenta = new Map<string, number>()
  for (const r of ond.declaratorias) {
    const c = codigoDeFila(r)
    cuenta.set(c, (cuenta.get(c) || 0) + 1)
  }
  const byCode = new Map((ond.declaratoriasCatalogo || []).map((x: any) => [x.codigo, x]))
  return base.map(b => {
    const found: any = byCode.get(b.codigo)
    const n = (ond.declaratoriasCatalogo.length || ond.declaratorias.length) ? (cuenta.get(b.codigo) || 0) : (found?.cantidad == null ? null : Number(found.cantidad))
    return { ...b, cantidad: Number.isFinite(n as any) ? n : null, id_tipo_documento: found?.id_tipo_documento ?? null }
  })
})

const declaratoriasGrupos = computed(() => [
  { nivel: 'Departamental', items: declaratoriasMetricas.value.filter(m => m.nivel === 'Departamental') },
  { nivel: 'Municipal', items: declaratoriasMetricas.value.filter(m => m.nivel === 'Municipal') }
])

function irDeclaratorias(tipo?: string | null, nivel?: string | null) {
  if (tipo !== undefined) ond.tipoDeclaratoria = tipo
  if (nivel !== undefined) ond.nivelDeclaratoria = nivel
  ond.tab = 'declaratorias'
  ond.cargarTab('declaratorias')
}

function campoDeclaratoria(m: any): string {
  const tipo = String(m?.tipo || '').toLowerCase().includes('desastre') ? 'desastre' : 'emergencia'
  const nivel = String(m?.nivel || '').toLowerCase().includes('dep') ? 'departamental' : 'municipal'
  return `${tipo}_${nivel}`
}

function abrirDetalleDeclaratoria(m: any) {
  const campo = campoDeclaratoria(m)
  abrirDetalleKpi({
    label: m.nombre || 'Declaratoria',
    valor: m.cantidad,
    campo,
    color: String(m?.tipo || '').toLowerCase().includes('desastre') ? '#DC2626' : '#B45309',
    bg: String(m?.tipo || '').toLowerCase().includes('desastre') ? '#FEF2F2' : '#FFFBEB',
    descripcion: `Declaratorias de tipo ${String(m?.tipo || '').toLowerCase()} a nivel ${String(m?.nivel || '').toLowerCase()} según los filtros actuales.`
  })
}

const fechaCorteTxt = computed(() => fmtFechaHora(ond.fechaCorte))

/* Excel completo: todas las secciones ya cargadas + las que falten,
   con los filtros actuales. */
const cargandoTodo = ref(false)
async function excelCompleto() {
  cargandoTodo.value = true
  try {
    await ond.cargarCatalogosFiltros()
    await Promise.all([
      ond.indicadores ? Promise.resolve() : ond.cargarIndicadores(),
      ond.porDepto.length ? Promise.resolve() : ond.cargarPorDepto(),
      ond.porProvincia.length ? Promise.resolve() : ond.cargarPorProvincia(),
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
      { hoja: 'Por provincia', titulo: 'Afectación por provincia', cols: colsPorProvincia, rows: ond.porProvincia },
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
        <button type="button" class="manual-btn" style="--manual-accent:#0F766E" @click="mostrarManual = true" title="Ver manual del dashboard OND">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
        <button class="hbtn hbtn-pdf" @click="reportePdfAbierto = true" title="Generar reporte PDF de afectación (con filtros y selección de láminas)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15h6M9 18h6"/></svg>
          Generar reporte PDF
        </button>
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
    <OndKpiCards @detalle="abrirDetalleKpi" />

    <div v-if="activo !== 'declaratorias'" class="decl-resumen" role="button" tabindex="0" @click="irDeclaratorias()" @keydown.enter="irDeclaratorias()">
      <div class="decl-resumen-head">
        <div>
          <h3>Declaratorias</h3>
          <p>4 tipos (municipal/departamental × emergencia/desastre). Haz clic para ver detalle y documentos.</p>
        </div>
        <span class="decl-resumen-link">Ver detalle →</span>
      </div>
      <div class="decl-resumen-groups">
        <section v-for="g in declaratoriasGrupos" :key="g.nivel" class="decl-group">
          <div class="decl-group-title">{{ g.nivel }}</div>
          <div class="decl-group-grid">
            <button
              v-for="m in g.items"
              :key="m.codigo"
              type="button"
              class="decl-metric"
              :class="[m.tipo === 'Desastre' ? 'is-desastre' : 'is-emergencia', m.nivel === 'Departamental' ? 'is-dep' : 'is-mun']"
              @click.stop="abrirDetalleDeclaratoria(m)"
              :title="`Ver detalle de ${m.nombre}`"
            >
              <span class="decl-metric-label">{{ m.nombre }}</span>
              <span class="decl-metric-value">{{ m.cantidad == null ? '-' : m.cantidad.toLocaleString('es-BO') }}</span>
              <span class="decl-metric-meta">{{ m.nivel }} · {{ m.tipo }}</span>
            </button>
          </div>
        </section>
      </div>
    </div>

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
      <TabReporteAfectacion v-else-if="activo === 'reporte'" />
      <TabMunicipio v-else-if="activo === 'municipio'" />
      <TabDeclaratorias v-else-if="activo === 'declaratorias'" />
      <TabAtenciones v-else-if="activo === 'atenciones'" />
      <TabProyeccion v-else-if="activo === 'proyeccion'" />
      <TabCalidad v-else-if="activo === 'calidad'" />
      <TabEdan v-else-if="activo === 'edan'" />
    </div>
    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="SINAGER - SAT"
      :perfil="manualPerfil"
      badge="OND"
      portada-sub="Guía de uso del dashboard OND"
      accent="#0F766E"
      anchor-id="manual-ond-dashboard"
      titulo="Manual del Dashboard OND"
      titulo-line1="Manual del"
      titulo-line2="Dashboard OND"
    />
    <OndReportePdfModal :visible="reportePdfAbierto" @close="reportePdfAbierto = false" />
    <OndKpiDetalleModal :visible="detalleKpiVisible" :card="detalleKpi" @close="detalleKpiVisible = false" />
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
.hbtn-pdf { color: #b91c1c; border-color: #fecaca; background: #fef2f2; }
.hbtn-pdf:hover:not(:disabled) { background: #fee2e2; border-color: #dc2626; color: #b91c1c; }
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
/* Resumen declaratorias (4 métricas) */
.decl-resumen { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 14px; padding: 14px 16px; margin-bottom: 16px; cursor: pointer; transition: box-shadow .15s, border-color .15s; }
.decl-resumen:hover { border-color: #cbd5e1; box-shadow: 0 4px 14px rgba(15,23,42,.06); }
.decl-resumen-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
.decl-resumen-head h3 { margin: 0; font-size: 15px; font-weight: 800; color: var(--gray-900, #0f172a); }
.decl-resumen-head p { margin: 3px 0 0; font-size: 12px; color: var(--gray-500, #64748b); }
.decl-resumen-link { font-size: 12px; font-weight: 700; color: #D97706; white-space: nowrap; }
.decl-resumen-groups { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.decl-group { min-width: 0; }
.decl-group-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: var(--gray-500, #64748b); margin: 0 0 8px; }
.decl-group-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.decl-metric { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--gray-200, #e2e8f0); background: #f8fafc; cursor: pointer; text-align: left; transition: transform .12s, box-shadow .12s; min-width: 0; }
.decl-metric:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(15,23,42,.06); }
.decl-metric-label { font-size: 12px; font-weight: 700; color: var(--gray-700, #334155); line-height: 1.25; }
.decl-metric-value { font-size: 24px; font-weight: 800; color: var(--gray-900, #0f172a); line-height: 1; }
.decl-metric-meta { font-size: 10.5px; color: var(--gray-500, #64748b); font-weight: 600; }
.decl-metric.is-emergencia { border-color: #fde68a; background: #fffbeb; }
.decl-metric.is-emergencia .decl-metric-value { color: #b45309; }
.decl-metric.is-desastre { border-color: #fecaca; background: #fef2f2; }
.decl-metric.is-desastre .decl-metric-value { color: #b91c1c; }
.decl-metric.is-dep .decl-metric-meta { color: #475569; }

@media (max-width: 1100px) { .decl-resumen-groups { grid-template-columns: 1fr; } }
@media (max-width: 768px) { .tab-btn { flex: 1; justify-content: center; } .dash-head h1 { font-size: 18px; } .decl-group-grid { grid-template-columns: 1fr; } }

.manual-btn{--manual-accent:#0F766E;--manual-accent-contrast:#fff;display:inline-flex;align-items:center;gap:8px;background:var(--manual-accent);color:var(--manual-accent-contrast);border:1px solid var(--manual-accent);font-weight:700;padding:8px 14px;border-radius:9px;font-size:12.5px;cursor:pointer;animation:manual-pulse 1.8s ease-in-out infinite;transform-origin:center}
.manual-btn:hover,.manual-btn:focus-visible{background:color-mix(in srgb,var(--manual-accent) 85%, #000);border-color:color-mix(in srgb,var(--manual-accent) 85%, #000);color:var(--manual-accent-contrast);animation:none;transform:translateY(-1px)}
@keyframes manual-pulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 color-mix(in srgb,var(--manual-accent) 35%, transparent)}50%{transform:scale(1.06);box-shadow:0 0 0 8px color-mix(in srgb,var(--manual-accent) 0%, transparent)}}
@media (prefers-reduced-motion: reduce){.manual-btn{animation:none}}
</style>
