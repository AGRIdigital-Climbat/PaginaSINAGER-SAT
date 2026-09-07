<template>
  <div class="historial-page admin-theme">
    <!-- ═══════ HEADER ═══════ -->
    <div class="page-head">
      <div>
        <h1 class="page-title">Reportes EDAN</h1>
        <p class="page-subtitle">{{ isMunicipalUser ? 'Localidades EDAN de su municipio' : 'Localidades EDAN registradas por su equipo' }}</p>
      </div>
      <router-link to="/reportes/nuevo" class="btn btn-primary btn-head">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nuevo Reporte
      </router-link>
    </div>

    <!-- ═══════ FILTROS SEGMENTADOS ═══════ -->
    <div class="filtros-bar">
      <button
        v-for="s in stats"
        :key="s.key"
        type="button"
        class="filtro-item"
        :class="{ active: filtro === s.key }"
        @click="filtro = s.key"
      >
        {{ s.label }}
        <span class="filtro-count">{{ s.count }}</span>
      </button>
    </div>

    <!-- ═══════ TOOLBAR: BUSCADOR + CONTEOS ═══════ -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="searchInput" type="text" class="search-input" placeholder="Buscar por nombre o tipo de localidad..." />
        <button v-if="searchInput" type="button" class="search-clear" @click="searchInput = ''">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ filtered.length }} localidad{{ filtered.length === 1 ? '' : 'es' }}</span>
    </div>

    <!-- ═══════ CARGA / VACÍO ═══════ -->
    <div v-if="reportes.isLoading" class="loading-area">
      <div class="loading-spinner" style="width:34px;height:34px"></div>
    </div>

    <div v-else-if="filtered.length === 0" class="empty-state">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
      <p class="empty-title">{{ searchInput ? 'Sin resultados' : 'No hay localidades registradas' }}</p>
      <p class="empty-text">{{ searchInput ? 'Pruebe con otro nombre o tipo de localidad' : 'Cree su primer reporte desde "Nuevo Reporte"' }}</p>
    </div>

    <!-- ═══════ LISTA DE TARJETAS ═══════ -->
    <div v-else class="admin-list">
      <article v-for="r in filtered" :key="r.id_reporte" class="loc-card" @click="goDetail(r)">
        <div class="lc-body">
          <div class="lc-head">
            <h3 class="lc-title">{{ tituloLocalidad(r) }}</h3>
            <span class="lc-badge" :style="badgeStyle(r)">
              <span class="lc-dot" :style="{ background: estadoInfo(r).color }"></span>
              {{ estadoInfo(r).label }}
            </span>
          </div>

          <p class="lc-meta">
            Reportado por <strong>{{ reporterName(r) }}</strong>
          </p>

          <div class="lc-chips">
            <span class="lc-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              {{ tipoEvento(r) }}
            </span>
            <span class="lc-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              {{ formatDate((r as any).fechaEvento || '') }}
            </span>
          </div>

          <div v-if="seccionesActivas(r).length" class="lc-sections">
            <span v-for="s in seccionesActivas(r)" :key="s" class="lc-seccion">{{ s }}</span>
          </div>

          <div v-if="esPendienteEnvio(r)" class="lc-nota" :class="esCompleta(r) ? 'is-listo' : 'is-incompleto'">
            {{ esCompleta(r)
              ? 'Listo para enviar. Revise la localidad y envíe al UGR.'
              : 'Incompleta. Revise la localidad para completarla o guardar el borrador.' }}
          </div>
          <div v-else class="lc-nota is-info">
            La información debe ser enviada cuando esté completa desde la vista previa.
          </div>
        </div>

        <div class="lc-foot">
          <span class="lc-link">Ver detalle
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <div class="lc-actions">
            <button v-if="esBorrador(r)" type="button" class="lc-btn lc-btn-edit" @click.stop="editLocalidad(r)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Editar
            </button>
            <button v-if="esBorrador(r)" type="button" class="lc-btn lc-btn-del" @click.stop="pedirEliminar(r)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              Eliminar
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- ═══════ MODAL ═══════ -->
    <div v-if="confirm.open" class="modal-overlay" @click.self="confirm.open = false">
      <div class="modal-card">
        <h3 class="modal-title">{{ confirm.titulo }}</h3>
        <p class="modal-mensaje">{{ confirm.mensaje }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="confirm.open = false">Cancelar</button>
          <button type="button" class="btn btn-danger" :disabled="deleting" @click="confirmarEliminar">
            {{ deleting ? 'Eliminando...' : 'Eliminar localidad' }}
          </button>
        </div>
      </div>
    </div>

    <Transition name="toast-fade">
      <div v-if="toast.visible" class="toast" :class="{ 'is-error': toast.error }">{{ toast.message }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import type { ReporteResumen } from '../types'

const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()

const searchInput = ref('')
const filtro = ref<'todos' | 'borrador' | 'enviadoUgr' | 'aprobadoUgr' | 'rechazadoUgr'>('todos')
const confirm = ref<{ open: boolean; titulo: string; mensaje: string; id: number | null }>({ open: false, titulo: '', mensaje: '', id: null })
const deleting = ref(false)
const toast = ref<{ visible: boolean; message: string; error?: boolean }>({ visible: false, message: '' })
let toastTimer: ReturnType<typeof setTimeout> | null = null

/* ══════════════ ESTADOS (espejo UgrLocalidadEstado) ══════════════ */

interface EstadoInfo {
  key: 'borrador' | 'enviadoUgr' | 'enRevisionUgr' | 'aprobadoUgr' | 'rechazadoUgr' | 'aprobadoAjuste'
  label: string
  color: string
}

/* Colores apagados, tono profesional */
const ESTADOS: Record<number, EstadoInfo> = {
  1: { key: 'borrador', label: 'Borrador', color: '#B45309' },
  2: { key: 'enviadoUgr', label: 'Enviado UGR', color: '#475569' },
  6: { key: 'enRevisionUgr', label: 'En revisión UGR', color: '#D97706' },
  3: { key: 'aprobadoUgr', label: 'Aprobado UGR', color: '#047857' },
  4: { key: 'rechazadoUgr', label: 'Rechazado UGR', color: '#B91C1C' },
  5: { key: 'aprobadoAjuste', label: 'Aprobado con ajuste', color: '#047857' }
}

const FILTRO_A_ESTADO: Record<string, string> = {
  borrador: 'borrador',
  enviadoUgr: 'enviadoUgr',
  aprobadoUgr: 'aprobadoUgr',
  rechazadoUgr: 'rechazadoUgr'
}

function estadoInfo(r: any): EstadoInfo {
  let id = r.idEdanLocalidadEstado ?? r.id_estado ?? r.estado?.id_estado
  if (id == null) {
    const n = String(r.estado?.nombre || r.estadoLocalidad || '').toLowerCase()
    if (n.includes('borrador')) id = 1
    else if (n.includes('revisi')) id = 6
    else if (n.includes('rechazado')) id = 4
    else if (n.includes('aprobado')) id = 3
    else if (n.includes('enviado')) id = 2
    else id = 1
  }
  return ESTADOS[Number(id)] || ESTADOS[1]
}

/* ══════════════ LISTA FILTRADA ══════════════ */

const filtered = computed(() => {
  let list = reportes.reportes.filter((r: any) => !r.pendienteEliminacion)
  if (filtro.value !== 'todos') {
    const target = FILTRO_A_ESTADO[filtro.value]
    list = list.filter((r: any) => estadoInfo(r).key === target)
  }
  const q = searchInput.value.trim().toLowerCase()
  if (q) {
    list = list.filter((r: any) =>
      String(r.comunidad || r.nombre || '').toLowerCase().includes(q) ||
      tipoLocalidadNombre(r).toLowerCase().includes(q)
    )
  }
  return [...list].sort((a: any, b: any) =>
    String(b.fechaModificacion || b.fechaLlenado || '').localeCompare(String(a.fechaModificacion || a.fechaLlenado || ''))
  )
})

type FiltroKey = 'todos' | 'borrador' | 'enviadoUgr' | 'aprobadoUgr' | 'rechazadoUgr'

const stats = computed(() => {
  const base = reportes.reportes.filter((r: any) => !r.pendienteEliminacion)
  const contar = (keys: string[]) => base.filter((r: any) => keys.includes(estadoInfo(r).key)).length
  const items: Array<{ key: FiltroKey; label: string; count: number }> = [
    { key: 'todos', label: 'Todas', count: base.length },
    { key: 'borrador', label: 'Borrador', count: contar(['borrador']) },
    { key: 'enviadoUgr', label: 'Enviado', count: contar(['enviadoUgr', 'enRevisionUgr']) },
    { key: 'aprobadoUgr', label: 'Aprobado', count: contar(['aprobadoUgr', 'aprobadoAjuste']) },
    { key: 'rechazadoUgr', label: 'Rechazado', count: contar(['rechazadoUgr']) }
  ]
  return items
})

/* ══════════════ HELPERS DE TARJETA ══════════════ */

function tipoLocalidadNombre(r: any): string {
  const t = r.tipoLocalidad ?? r.tipo_localidad
  if (t && typeof t === 'object') return String(t.nombre ?? t.tipo_localidad_nombre ?? '')
  return String(t || '')
}

function tituloLocalidad(r: any): string {
  const nombre = r.comunidad || r.nombre || 'Sin nombre'
  const tipo = tipoLocalidadNombre(r)
  return tipo ? `${tipo}: ${nombre}` : nombre
}

function reporterName(r: any): string {
  return r.usuario?.nombre || r.usuarioName || r.nombreReportero || 'Sin reportante'
}

function tipoEvento(r: any): string {
  return r.tipoEventoNombre || r.tipoEvento?.nombre || 'Sin evento'
}

function badgeStyle(r: any) {
  const c = estadoInfo(r).color
  return { color: c, background: `${c}0d`, borderColor: `${c}30` }
}

function esBorrador(r: any): boolean {
  return estadoInfo(r).key === 'borrador'
}

function esPendienteEnvio(r: any): boolean {
  return esBorrador(r) && !r.sincronizado
}

const SECCION_LABELS: Array<[string, string]> = [
  ['impPoblacion', 'Población'],
  ['impSalud', 'Salud'],
  ['impInfraestructura', 'Infraestructura'],
  ['impServicios', 'Servicios'],
  ['impEducacion', 'Educación'],
  ['impVivienda', 'Vivienda'],
  ['impAgropecuario', 'Agropecuario'],
  ['impProteccion', 'Protección'],
  ['impNecesidades', 'Necesidades']
]

function seccionesActivas(r: any): string[] {
  return SECCION_LABELS.filter(([flag]) => r[flag]).map(([, label]) => label)
}

function arr(r: any, key: string): any[] {
  return Array.isArray(r[key]) ? r[key] : []
}

function num(v: any): number {
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

function bool(v: any): boolean {
  return v === true || v === 1
}

function esCompleta(r: any): boolean {
  const faltan: string[] = []

  if (!r.idDepartamento || !r.idProvincia || !r.idMunicipio) faltan.push('Ubicación')
  if (!(r.fechaLlenado || r.fechaModificacion)) faltan.push('Fecha de llenado')
  if (!r.fechaEvento) faltan.push('Fecha del evento')
  if (!tipoEvento(r) || tipoEvento(r) === 'Sin evento') faltan.push('Tipo de evento')

  const tieneAlcaldeDatos = r.idUsuarioAlcalde != null || (r.nombreAlcalde ?? '') !== '' || (r.fonoAlcalde ?? '') !== ''
  if (tieneAlcaldeDatos && (!r.idUsuarioAlcalde || !String(r.nombreAlcalde || '').trim() || !String(r.fonoAlcalde || '').trim())) {
    faltan.push('Alcalde responsable')
  }

  if (r.impPoblacion && !arr(r, 'impactoPoblacion').some((i: any) => bool(i.marcado) || num(i.fallecidos) > 0 || num(i.heridos) > 0 || num(i.desaparecidos) > 0)) {
    faltan.push('Impacto en población')
  }

  if (r.impSalud) {
    const haySalud = arr(r, 'establecimientosSalud').some((s: any) => String(s.nombreEstablecimiento || '').trim() !== '') ||
      bool(r.necesidadSalud?.botiquines) || num(r.necesidadSalud?.numeroPersonas) > 0
    if (!haySalud) faltan.push('Salud')
  }

  if (r.impInfraestructura) {
    const hayInfra = arr(r, 'danosViales').some((d: any) => String(d.viaPuente || '').trim() !== '') ||
      arr(r, 'danosInfraPublica').some((d: any) => String(d.tipoEstructura || '').trim() !== '')
    if (!hayInfra) faltan.push('Infraestructura')
  }

  if (r.impServicios && !arr(r, 'serviciosBasicos').some((s: any) =>
    bool(s.danoParcial) || bool(s.danoTotal) || bool(s.afectado) ||
    String(s.observaciones || '').trim() !== '' || String(s.necesidadesInmediatas || '').trim() !== ''
  )) {
    faltan.push('Servicios básicos')
  }

  if (r.impEducacion && !arr(r, 'unidadesEducativas').some((u: any) =>
    String(u.nombreEstablecimiento || '').trim() !== '' || num(u.estudiantes) > 0 || num(u.profesores) > 0 || num(u.administrativos) > 0
  )) {
    faltan.push('Educación')
  }

  if (r.impVivienda && !arr(r, 'danosVivienda').some((v: any) => num(v.danoParcial) > 0 || num(v.danoTotal) > 0)) {
    faltan.push('Vivienda')
  }

  if (r.impAgropecuario) {
    const hayAgro = arr(r, 'danosAgricultura').some((a: any) => String(a.tipoCultivo || '').trim() !== '') ||
      arr(r, 'danosPecuarios').some((p: any) => String(p.especie || '').trim() !== '') ||
      arr(r, 'infraProductiva').some((i: any) => String(i.tipo || '').trim() !== '')
    if (!hayAgro) faltan.push('Agropecuario')
  }

  if (r.impProteccion && !arr(r, 'proteccion').some((g: any) =>
    num(g.mujeres) > 0 || num(g.hombres) > 0 || bool(g.apoyoPsicologico) || bool(g.reposicionDocumentos) || String(g.observaciones || '').trim() !== ''
  )) {
    faltan.push('Protección')
  }

  if (r.impNecesidades && r.necesidadHumanitaria) {
    const nh = r.necesidadHumanitaria
    const elegida = Object.keys(nh).some((k) => k !== 'observaciones' && k !== 'obs' && bool(nh[k]))
    if (!elegida) faltan.push('Necesidades humanitarias')
  }

  return faltan.length === 0
}

/* ══════════════ ACCIONES ══════════════ */

function goDetail(r: any) {
  router.push(`/reportes/${r.id_reporte}`)
}

function editLocalidad(reporte: ReporteResumen) {
  sessionStorage.setItem('localidad_edit', JSON.stringify(reporte))
  router.push({ name: 'reporte-nuevo', query: { editar: String(reporte.id_reporte) } })
}

function pedirEliminar(r: any) {
  confirm.value = {
    open: true,
    titulo: 'Eliminar localidad',
    mensaje: '¿Está seguro de eliminar esta localidad?\n\nEsta acción no se puede deshacer.',
    id: r.id_reporte
  }
}

async function confirmarEliminar() {
  if (confirm.value.id == null) return
  deleting.value = true
  const ok = await reportes.deleteLocalidad(confirm.value.id)
  deleting.value = false
  confirm.value.open = false
  if (ok) {
    toastShow('Localidad eliminada')
  } else {
    toastShow(reportes.error || 'Error al eliminar la localidad', true)
  }
}

function toastShow(message: string, error?: boolean) {
  if (toastTimer) clearTimeout(toastTimer)
  toast.value = { visible: true, message, error }
  toastTimer = setTimeout(() => {
    toast.value.visible = false
  }, 3000)
}

function formatDate(d: string) {
  if (!d) return 'Sin fecha'
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}

const isMunicipalUser = computed(() => auth.idRol === 6)

onMounted(() => {
  reportes.loadReportes()
})
</script>

<style scoped>
.historial-page { max-width: 1080px; margin: 0 auto; }

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; }
.btn-head { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }

/* ═══════ FILTROS ═══════ */

.filtros-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius);
  padding: 4px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}

.filtro-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: none;
  border-radius: calc(var(--radius) - 3px);
  background: transparent;
  color: var(--gray-500);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
  white-space: nowrap;
}

.filtro-item:hover { color: var(--gray-700); background: var(--gray-50); }

.filtro-item.active {
  background: var(--gray-800);
  color: #fff;
}

.filtro-count {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--gray-200);
  color: var(--gray-600);
}

.filtro-item.active .filtro-count { background: rgba(255, 255, 255, 0.18); color: #fff; }

/* ═══════ TOOLBAR ═══════ */

.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 480px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 0 12px;
  transition: var(--transition);
}

.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-100);
}

.search-input {
  border: none;
  outline: none;
  padding: 9px 0;
  font-family: inherit;
  font-size: 13px;
  background: transparent;
  color: var(--gray-800);
  flex: 1;
}

.search-clear {
  border: none;
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
  padding: 3px;
  display: flex;
}
.search-clear:hover { color: var(--gray-600); }

.result-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-400);
}

/* ═══════ CARGA / VACÍO ═══════ */

.loading-area { display: flex; justify-content: center; padding: 70px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 70px 20px;
  background: var(--white);
  border: 1px dashed var(--gray-200);
  border-radius: var(--radius-lg);
}
.empty-state svg { opacity: 0.5; margin-bottom: 6px; }
.empty-title { font-size: 14px; font-weight: 700; color: var(--gray-500); margin: 0; }
.empty-text { font-size: 12.5px; color: var(--gray-400); margin: 0; }

/* ═══════ LISTA ═══════ */

.admin-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  gap: 14px;
}

.loc-card {
  display: flex;
  flex-direction: column;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  cursor: pointer;
  transition: var(--transition);
}

.loc-card:hover {
  border-color: var(--gray-200);
  box-shadow: var(--shadow-md);
  transform: translateY(-1px);
}

.lc-body { display: flex; flex-direction: column; gap: 10px; padding: 16px 16px 14px; flex: 1; }

.lc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.lc-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--gray-800);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lc-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  white-space: nowrap;
  flex-shrink: 0;
}

.lc-dot { width: 6px; height: 6px; border-radius: 50%; }

.lc-meta {
  font-size: 12px;
  color: var(--gray-500);
  margin: -4px 0 0;
}
.lc-meta strong { font-weight: 700; color: var(--gray-700); }

.lc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
}

.lc-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gray-500);
}
.lc-chip svg { color: var(--gray-400); }

.lc-sections {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.lc-seccion {
  padding: 2px 8px;
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-500);
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: 5px;
}

.lc-nota {
  padding: 8px 10px;
  border: 1px solid var(--gray-200);
  border-radius: 6px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--gray-500);
  background: var(--gray-50);
}

.lc-nota.is-listo {
  border-color: #BFE3D4;
  background: #F1F8F4;
  color: #1F6B4E;
}

.lc-nota.is-incompleto {
  border-color: #F0CDCD;
  background: #FBF4F4;
  color: #8E3030;
}

.lc-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 16px;
  border-top: 1px solid var(--gray-100);
}

.lc-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
  cursor: pointer;
}
.lc-link:hover { color: var(--primary-light); }

.lc-actions { display: flex; gap: 6px; }

.lc-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--gray-200);
  font-size: 11.5px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  transition: var(--transition);
}

.lc-btn-edit {
  color: var(--gray-700);
  background: var(--white);
}
.lc-btn-edit:hover { background: var(--gray-50); color: var(--primary); }

.lc-btn-del {
  color: #B91C1C;
  background: var(--white);
  border-color: #E8D0D0;
}
.lc-btn-del:hover { background: #FBF4F4; }

/* ═══════ MODAL ═══════ */

.modal-overlay {
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5);
  display: flex; align-items: center; justify-content: center;
  z-index: 1100; padding: 16px;
}
.modal-card {
  width: 100%; max-width: 420px;
  background: var(--white); border-radius: var(--radius-lg);
  padding: 24px; box-shadow: var(--shadow-xl);
}
.modal-title { font-size: 16px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }
.modal-mensaje { font-size: 13px; color: var(--gray-500); line-height: 1.5; margin-bottom: 20px; white-space: pre-line; }
.modal-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
.modal-actions .btn { padding: 8px 14px; font-size: 13px; }

/* ═══════ TOAST ═══════ */

.toast {
  position: fixed; bottom: 24px; right: 24px; z-index: 1200;
  padding: 12px 20px; border-radius: var(--radius);
  background: var(--gray-800); color: #fff;
  font-size: 13px; font-weight: 600; box-shadow: var(--shadow-lg);
}
.toast.is-error { background: var(--danger); }
.toast-fade-enter-active, .toast-fade-leave-active { transition: all 0.25s ease; }
.toast-fade-enter-from { opacity: 0; transform: translateY(12px); }
.toast-fade-leave-to { opacity: 0; transform: translateY(12px); }

@media (max-width: 768px) {
  .page-head { flex-direction: column; align-items: flex-start; }
  .filtros-bar { width: 100%; }
  .admin-list { grid-template-columns: 1fr; }
  .lc-foot { flex-direction: column; align-items: stretch; }
  .lc-actions { justify-content: flex-end; }
}
</style>