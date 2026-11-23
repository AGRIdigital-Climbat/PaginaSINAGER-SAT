<template>
  <div class="ugr-panel">
    <!-- Toolbar -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="store.busqueda" type="text" :placeholder="store.modoConsolidacion ? 'Buscar entre las localidades...' : 'Buscar por localidad, tipo de evento o responsable...'" />
        <button v-if="store.busqueda" type="button" class="search-clear" @click="store.busqueda = ''" title="Limpiar">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <button type="button" class="btn-consolidar" :class="{ activo: store.modoConsolidacion }" :disabled="store.procesando" @click="activarConsolidacion()">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
        <span>{{ store.modoConsolidacion ? 'Seleccionando...' : 'Consolidar' }}</span>
      </button>
    </div>

    <!-- Filtros -->
    <div class="segmented">
      <button
        v-for="f in filtros"
        :key="f.value"
        type="button"
        class="seg-btn"
        :class="{ active: store.vista === f.value }"
        @click="store.vista = f.value"
      >
        {{ f.label }}
        <span class="seg-count">{{ f.count }}</span>
      </button>
    </div>

    <!-- Banner consolidación -->
    <div v-if="store.modoConsolidacion" class="consol-banner">
      <div class="cb-info">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span><b>{{ store.seleccionadas.length }}</b> seleccionada{{ store.seleccionadas.length === 1 ? '' : 's' }} de {{ store.aprobadasSinConsolidar.length }} aprobada{{ store.aprobadasSinConsolidar.length === 1 ? '' : 's' }} disponibles</span>
      </div>
      <div class="cb-actions">
        <button type="button" class="btn btn-ghost btn-sm" @click="cancelarConsolidacion">Cancelar</button>
        <button type="button" class="btn btn-consolidar-sm" :disabled="store.seleccionadas.length === 0" @click="abrirPreviewConsolidacion">Vista previa EDAN</button>
      </div>
    </div>

    <!-- Mensajes -->
    <div v-if="store.error || store.mensaje" class="alert" :class="store.error || store.mensajeTipo === 'error' ? 'alert-error' : 'alert-success'">
      <span>{{ store.error || store.mensaje }}</span>
      <button type="button" class="alert-close" @click="store.error = ''; store.mensaje = ''">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>

    <!-- Carga -->
    <div v-if="store.loading" class="loading-area">
      <div class="loading-spinner" style="width:34px;height:34px"></div>
      <p>Cargando localidades...</p>
    </div>

    <!-- Vacío -->
    <div v-else-if="store.filtradas.length === 0" class="empty-state">
      <p class="empty-state-title">{{ store.busqueda ? 'Sin resultados' : vistaVacioTexto }}</p>
      <p class="empty-state-text">{{ store.busqueda ? 'Pruebe con otra búsqueda' : 'No hay localidades que coincidan con este filtro' }}</p>
    </div>

    <!-- Tarjetas por localidad (id_edan_local), agrupadas por tipo de evento adverso -->
    <div v-else class="cards">
      <template v-for="g in gruposPorEvento" :key="g.nombreEvento">
        <div class="grupo-head">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          <span class="grupo-nombre">{{ g.nombreEvento }}</span>
          <span class="grupo-count">{{ g.count }}</span>
          <span class="grupo-line"></span>
        </div>

        <div
          v-for="l in g.localidades"
          :key="idLoc(l)"
          class="loc-card"
          :style="{ borderLeftColor: estadoColor(l) }"
          :class="{
            seleccionada: seleccionada(l),
            opacidad: store.modoConsolidacion && !store.esSeleccionable(l)
          }"
          @click="onCardClick(l)"
        >
        <div class="lc-head">
          <div class="lc-select">
            <span v-if="store.modoConsolidacion" class="checkbox" :class="{ checked: seleccionada(l) }" @click.stop="toggle(l)">
              <svg v-if="seleccionada(l)" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
            </span>
          </div>

          <div class="lc-ident">
            <div class="lc-id-y-line">
              <span class="lc-id">Localidad #{{ idLoc(l) }}</span>
              <span v-if="store.tipoLocalidadNombre(l)" class="l-tag">{{ store.tipoLocalidadNombre(l) }}</span>
            </div>
            <h4 class="lc-nombre">{{ nombreLoc(l) }}</h4>
          </div>

          <span class="lc-badge" :style="badgeStyle(l)">{{ store.estado(l).label }}</span>
        </div>

        <div class="lc-meta">
          <span class="lc-meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {{ fechaCorta(fechaLoc(l)) }}
          </span>
          <span class="dotsep"></span>
          <span class="lc-meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
            Reportado por <strong>{{ reportere(l) }}</strong>
          </span>
        </div>

        <div class="lc-stats">
          <span class="stat"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><b>{{ num(l.totalPoblacionAfectada) }}</b> personas</span>
          <span class="stat"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><b>{{ num(l.totalFamiliasAfectadas) }}</b> familias</span>
          <span v-if="num(l.totalFamiliasDamnificadas) > 0" class="stat stat-warn"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg><b>{{ num(l.totalFamiliasDamnificadas) }}</b> damnificadas</span>
        </div>

        <div v-if="impactos(l).length" class="lc-impactos">
          <span v-for="imp in impactos(l)" :key="imp" class="imp">{{ imp }}</span>
        </div>

        <div class="lc-foot">
          <span v-if="Number(l.idEdan || l.id_edan) > 0" class="lc-edan">Consolidada en EDAN #{{ l.idEdan || l.id_edan }}</span>
          <p v-else-if="!store.modoConsolidacion && esEnviado(l)" class="lc-nota">Se abrirá en revisión al ver el detalle.</p>

          <div v-if="!store.modoConsolidacion && store.esRevisable(l)" class="lc-acciones">
            <button type="button" class="btn b-acc b-rechazar" :disabled="store.procesando" @click.stop="rechazar(l)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              Rechazar
            </button>
            <button type="button" class="btn b-acc b-aprobar" :disabled="store.procesando" @click.stop="aprobar(l)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              Aprobar
            </button>
          </div>
        </div>
        </div>
      </template>
    </div>

    <!-- Modal detalle localidad -->
    <div v-if="detalleLocal" class="modal-overlay" @click.self="cerrarDetalle">
      <div class="modal-card detalle-card">
        <header class="modal-head">
          <div>
            <h3 class="modal-title">{{ store.tipoLocalidadNombre(detalleLocal) ? store.tipoLocalidadNombre(detalleLocal) + ': ' : '' }}{{ nombreLoc(detalleLocal) }}</h3>
            <p class="modal-sub">{{ tipoEvento(detalleLocal) }} <template v-if="fechaLoc(detalleLocal)">· {{ fechaCorta(fechaLoc(detalleLocal)) }}</template></p>
          </div>
          <div class="modal-head-actions">
            <span class="lc-badge" :style="badgeStyle(detalleLocal)">{{ store.estado(detalleLocal).label }}</span>
            <button type="button" class="modal-close" @click="cerrarDetalle">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </header>

        <div class="dc-grid">
          <div class="dc-item"><label>ID local</label><span>#{{ idLoc(detalleLocal) }}</span></div>
          <div class="dc-item"><label>Tipo de evento</label><span>{{ tipoEvento(detalleLocal) }}</span></div>
          <div class="dc-item"><label>Departamento</label><span>{{ nombreDe(detalleLocal.departamento) || '-' }}</span></div>
          <div class="dc-item"><label>Provincia</label><span>{{ nombreDe(detalleLocal.provincia) || '-' }}</span></div>
          <div class="dc-item"><label>Municipio</label><span>{{ nombreDe(detalleLocal.municipio) || '-' }}</span></div>
          <div class="dc-item"><label>Fecha del evento</label><span>{{ fechaCorta(detalleLocal.fechaEvento || '') }}</span></div>
          <div class="dc-item"><label>Reportado por</label><span>{{ reportere(detalleLocal) }}</span></div>
        </div>

        <div class="dc-seccion">
          <h4 class="dc-sn">Población afectada</h4>
          <div class="dc-stats">
            <span class="dc-stat"><b>{{ num(detalleLocal.totalPoblacionAfectada) }}</b> personas</span>
            <span class="dc-stat"><b>{{ num(detalleLocal.totalFamiliasAfectadas) }}</b> familias</span>
            <span class="dc-stat stat-warn"><b>{{ num(detalleLocal.totalFamiliasDamnificadas) }}</b> damnificadas</span>
          </div>
        </div>

        <div v-if="impactos(detalleLocal).length" class="dc-seccion">
          <h4 class="dc-sn">Impactos registrados</h4>
          <div class="lc-impactos"><span v-for="imp in impactos(detalleLocal)" :key="imp" class="imp">{{ imp }}</span></div>
        </div>

        <div class="dc-seccion">
          <h4 class="dc-sn">Secciones</h4>
          <div class="dc-stats">
            <span class="dc-stat"><b>{{ totalItems(detalleLocal) }}</b> registros</span>
            <span class="dc-stat"><b>{{ totalFotos(detalleLocal) }}</b> fotos</span>
            <span class="dc-stat"><b>{{ seccionesConDatos(detalleLocal).length }}</b> secciones con datos</span>
          </div>
        </div>

        <footer class="modal-actions">
          <template v-if="store.esRevisable(detalleLocal)">
            <button type="button" class="btn b-acc b-rechazar" :disabled="store.procesando" @click="rechazar(detalleLocal); cerrarDetalle()">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
              Rechazar
            </button>
            <button type="button" class="btn b-acc b-aprobar" :disabled="store.procesando" @click="aprobar(detalleLocal); cerrarDetalle()">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              Aprobar
            </button>
          </template>
          <button type="button" class="btn btn-secondary" @click="cerrarDetalle">Cerrar</button>
        </footer>
      </div>
    </div>

    </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUgrStore } from '../../stores/ugr'
import { fechaEdanBruta } from '../../utils/fechas'

const router = useRouter()
const store = useUgrStore()

const detalleLocal = ref<any>(null)

onMounted(() => {
  store.cargar()
})

const filtros = computed(() => [
  { value: 'todas', label: 'Todas', count: store.resumen.total },
  { value: 'sinConsolidar', label: 'Sin consolidar', count: store.resumen.sinConsolidar },
  { value: 'consolidadas', label: 'Consolidadas', count: store.resumen.consolidadas }
] as const)

const vistaVacioTexto = computed(() => {
  if (store.vista === 'sinConsolidar') return 'No hay localidades sin consolidar'
  if (store.vista === 'consolidadas') return 'No hay localidades consolidadas'
  return 'No hay localidades'
})

const gruposPorEvento = computed(() => {
  const map = new Map<string, any[]>()
  for (const l of store.filtradas) {
    const k = tipoEvento(l)
    if (!map.has(k)) map.set(k, [])
    map.get(k)!.push(l)
  }
  return [...map.entries()]
    .map(([nombreEvento, localidades]) => ({ nombreEvento, localidades, count: localidades.length }))
    .sort((a, b) => a.nombreEvento.localeCompare(b.nombreEvento))
})

const SECCION_KEYS = [
  'danosViales', 'danosInfraPublica', 'establecimientosSalud', 'serviciosBasicos',
  'unidadesEducativas', 'danosVivienda', 'danosAgricultura', 'danosPecuarios',
  'infraProductiva', 'proteccion', 'necesidadSalud', 'impactoPoblacion'
]

function seccionesConDatos(l: any): string[] {
  return SECCION_KEYS.filter(k => {
    const v = l[k]
    return (Array.isArray(v) && v.length > 0) || (v && typeof v === 'object')
  })
}

function totalItems(l: any): number {
  return SECCION_KEYS.reduce((acc, k) => {
    const v = l[k]
    return Array.isArray(v) ? acc + v.length : acc
  }, 0)
}

function totalFotos(l: any): number {
  let n = 0
  SECCION_KEYS.forEach(k => {
    const v = l[k]
    if (!Array.isArray(v)) return
    v.forEach((item: any) => {
      if (Array.isArray(item?.fotos)) n += item.fotos.length
      if (item?.fotografia) n += 1
    })
  })
  return n
}

function idLoc(l: any): string {
  return String(l.idEdanLocalidad || l.id_edan_localidad || l.idLocal || l.localidad || '')
}

function nombreLoc(l: any): string {
  return l.localidad || l.comunidad || l.nombre || 'Sin nombre'
}

function tipoEvento(l: any): string {
  return l.tipoEvento?.nombre || l.tipoEventoNombre || 'Sin evento'
}

function nombreDe(o: any): string {
  if (o && typeof o === 'object') return o.nombre || ''
  return String(o || '')
}

function reportere(l: any): string {
  return l.usuario?.nombre || l.usuarioNombre || 'Sin reportante'
}

function fechaLoc(l: any): string {
  return fechaEdanBruta(l)
}

function fechaCorta(d: string): string {
  if (!d) return '-'
  try {
    const date = new Date(d.includes('T') ? d : `${d}T00:00:00`)
    if (isNaN(date.getTime())) return d
    return date.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return d
  }
}

function num(v: any): number {
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

function impactos(l: any): string[] {
  return store.impactosActivos(l)
}

function esEnviado(l: any): boolean {
  return store.estado(l).key === 'enviadoUgr'
}

function seleccionada(l: any): boolean {
  return store.idsSeleccionados.has(Number(idLoc(l)))
}

function badgeStyle(l: any) {
  const c = store.estado(l).color
  return { color: c, background: `${c}0d`, borderColor: `${c}30` }
}

function estadoColor(l: any): string {
  return store.estado(l).color
}

function toggle(l: any) {
  const warn = store.toggleSeleccion(l)
  if (warn) {
    store.mensaje = warn
    store.mensajeTipo = 'error'
  }
}

async function onCardClick(l: any) {
  if (store.modoConsolidacion) {
    toggle(l)
    return
  }
  await store.pasarARevision(l)
  router.push(`/sinagersat/edanlocal/${idLoc(l)}`)
}

function cerrarDetalle() {
  detalleLocal.value = null
}

async function aprobar(l: any) {
  await store.cambiarEstado(l, 3)
}

async function rechazar(l: any) {
  if (!confirm(`¿Rechazar la localidad "${nombreLoc(l)}"?`)) return
  await store.cambiarEstado(l, 4)
}

function cancelarConsolidacion() {
  store.modoConsolidacion = false
  store.idsSeleccionados = new Set()
}

function abrirPreviewConsolidacion() {
  const lista = store.seleccionadas
  if (lista.length === 0) return
  sessionStorage.setItem('edan_consolidar_preview', JSON.stringify(lista))
  router.push({ name: 'edanmunicipal-consolidado-preview' })
}

function activarConsolidacion() {
  if (store.activarConsolidacion()) {
    store.busqueda = ''
    store.vista = 'todas'
  }
}

defineExpose({ activarConsolidacion })
</script>

<style scoped>
.ugr-panel { display: flex; flex-direction: column; gap: 12px; }

/* ── Toolbar ── */
.toolbar { display: flex; align-items: center; gap: 12px; }
.search-box {
  flex: 1;
  display: flex; align-items: center; gap: 8px;
  padding: 10px 14px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  box-shadow: var(--shadow-sm);
  transition: var(--transition);
}
.search-box svg { color: var(--gray-400); flex-shrink: 0; }
.search-box input { flex: 1; border: none; outline: none; font-size: 13.5px; background: transparent; font-family: inherit; color: var(--gray-800); }
.search-box:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-100); }
.search-clear {
  border: none; background: var(--gray-100); border-radius: 50%;
  width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center;
  color: var(--gray-500); cursor: pointer; flex-shrink: 0;
}
.search-clear:hover { background: var(--gray-200); color: var(--gray-700); }

.btn-consolidar {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 11px 22px;
  border: none; border-radius: 10px;
  background: linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%);
  color: #fff;
  font-family: inherit; font-size: 14px; font-weight: 700;
  cursor: pointer;
  transition: var(--transition);
  box-shadow: 0 8px 18px -6px rgba(99, 102, 241, 0.55);
}
.btn-consolidar svg { flex-shrink: 0; }
.btn-consolidar:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 12px 22px -8px rgba(99, 102, 241, 0.65); }
.btn-consolidar:active:not(:disabled) { transform: translateY(0); }
.btn-consolidar:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-consolidar.activo { background: linear-gradient(135deg, #059669 0%, #0D9488 100%); box-shadow: 0 8px 18px -6px rgba(16, 185, 129, 0.5); }

/* ── Filtros ── */
.segmented {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 2px;
  padding: 3px;
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  overflow: hidden;
}
.seg-btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 7px 14px;
  border: none; border-radius: 8px;
  background: transparent; color: var(--gray-500);
  font-family: inherit; font-size: 12.5px; font-weight: 600;
  cursor: pointer; transition: var(--transition);
}
.seg-btn:hover:not(.active) { color: var(--gray-700); background: var(--white); }
.seg-btn.active { background: var(--white); color: var(--primary); box-shadow: var(--shadow-sm); }
.seg-count { font-size: 11px; font-weight: 800; padding: 1px 7px; border-radius: 999px; background: var(--gray-200); color: var(--gray-600); }
.seg-btn.active .seg-count { background: var(--primary-50); color: var(--primary); }

/* ── Banner consolidación ── */
.consol-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 11px 16px;
  background: linear-gradient(90deg, rgba(76, 175, 80, 0.1), rgba(15, 132, 122, 0.06));
  border: 1px solid rgba(76, 175, 80, 0.35);
  border-left: 4px solid var(--success);
  border-radius: 10px;
}
.cb-info { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--gray-700); font-weight: 500; }
.cb-info svg { color: var(--success); flex-shrink: 0; }
.cb-info b { color: var(--success); font-size: 15px; }
.cb-actions { display: flex; gap: 8px; }
.btn-consolidar-sm {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 7px 14px;
  border: none; border-radius: 8px;
  background: linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%);
  color: #fff; font-family: inherit; font-size: 12.5px; font-weight: 700;
  cursor: pointer; transition: var(--transition);
}
.btn-consolidar-sm:disabled { opacity: 0.5; cursor: not-allowed; }

/* ── Alertas ── */
.alert {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 14px; border-radius: 10px;
  font-size: 13px; font-weight: 600;
}
.alert-success { background: var(--success-light); color: var(--success); }
.alert-error { background: var(--danger-light); color: var(--danger); }
.alert-close {
  border: none; background: transparent; cursor: pointer;
  color: inherit; opacity: 0.7; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center; padding: 2px;
}
.alert-close:hover { opacity: 1; }

/* ── Carga / vacío ── */
.loading-area { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 60px; }
.loading-area p { font-size: 13px; color: var(--gray-400); margin: 0; }
.empty-state { text-align: center; padding: 70px 20px; background: var(--white); border: 1px dashed var(--gray-200); border-radius: 14px; }
.empty-state-title { font-size: 15px; font-weight: 700; color: var(--gray-600); margin: 0 0 4px; }
.empty-state-text { font-size: 12.5px; color: var(--gray-400); margin: 0; }

/* ── Tarjetas (una por id_edan_local), agrupadas por evento ── */
.cards { display: flex; flex-direction: column; gap: 10px; }

.grupo-head { display: flex; align-items: center; gap: 8px; padding: 8px 4px 2px; }
.grupo-head:first-child { padding-top: 0; }
.grupo-head svg { color: var(--gray-400); flex-shrink: 0; }
.grupo-nombre { font-size: 12.5px; font-weight: 800; color: var(--gray-700); text-transform: uppercase; letter-spacing: 0.02em; }
.grupo-count { font-size: 10.5px; font-weight: 800; padding: 1px 8px; border-radius: 999px; background: var(--primary-50); color: var(--primary); flex-shrink: 0; }
.grupo-line { flex: 1; height: 1px; background: var(--gray-100); margin-left: 4px; }
.loc-card {
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-left: 4px solid var(--gray-200);
  border-radius: 12px;
  padding: 14px 16px;
  cursor: pointer;
  transition: var(--transition);
  box-shadow: var(--shadow-sm);
}
.loc-card:hover { transform: translateY(-1px); box-shadow: var(--shadow-md); border-color: var(--gray-200); }
.loc-card.seleccionada { border-color: var(--primary); border-left-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-100); }
.loc-card.opacidad { opacity: 0.55; }

.lc-head { display: flex; align-items: flex-start; gap: 12px; }
.lc-select { flex-shrink: 0; padding-top: 2px; }
.checkbox {
  width: 20px; height: 20px;
  border: 2px solid var(--gray-300); border-radius: 5px;
  display: inline-flex; align-items: center; justify-content: center;
  color: var(--white); transition: var(--transition);
  box-sizing: border-box;
}
.checkbox.checked { background: var(--primary); border-color: var(--primary); }

.lc-ident { flex: 1; min-width: 0; }
.lc-id-y-line { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; }
.lc-id {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 11px; font-weight: 700; letter-spacing: 0.01em;
  color: var(--gray-500);
}
.l-tag {
  display: inline-flex;
  font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em;
  padding: 2px 7px; border-radius: 4px;
  background: var(--primary-50); color: var(--primary);
}
.lc-nombre { font-size: 15px; font-weight: 700; color: var(--gray-800); margin: 3px 0 0; }
.lc-badge {
  display: inline-flex; flex-shrink: 0;
  padding: 3px 9px; border-radius: 999px;
  border: 1px solid;
  font-size: 10.5px; font-weight: 700; white-space: nowrap;
}

.lc-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 10px; font-size: 12px; color: var(--gray-500); }
.lc-meta-item { display: inline-flex; align-items: center; gap: 5px; }
.lc-meta-item svg { color: var(--gray-400); flex-shrink: 0; }
.lc-meta-item strong { color: var(--gray-700); font-weight: 700; }
.dotsep { width: 3px; height: 3px; border-radius: 50%; background: var(--gray-300); flex-shrink: 0; }

.lc-stats { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 10px; font-size: 12px; color: var(--gray-500); }
.stat { display: inline-flex; align-items: center; gap: 5px; }
.stat svg { color: var(--primary); flex-shrink: 0; }
.stat b { color: var(--gray-800); }
.stat-warn { color: var(--danger); }
.stat-warn svg { color: var(--danger); }
.stat-warn b { color: var(--danger); }

.lc-impactos { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 10px; }
.imp { padding: 2px 8px; font-size: 10px; font-weight: 600; border-radius: 5px; background: var(--primary-50); color: var(--primary); }

.lc-foot { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--gray-50); }
.lc-edan {
  font-size: 11px; font-weight: 700; color: var(--success);
  background: var(--success-light); padding: 3px 10px; border-radius: 999px;
}
.lc-nota { font-size: 11px; color: var(--gray-500); margin: 0; }

.lc-acciones { display: flex; gap: 8px; }
.b-acc { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; font-size: 12px; font-weight: 700; }
.b-acc:disabled { opacity: 0.5; cursor: not-allowed; }
.btn.b-rechazar { color: var(--danger); background: var(--danger-light); border: 1px solid rgba(220, 38, 38, 0.3); }
.btn.b-rechazar:hover:not(:disabled) { background: var(--danger); color: #fff; }
.btn.b-aprobar { color: var(--success); background: var(--success-light); border: 1px solid rgba(16, 185, 129, 0.3); }
.btn.b-aprobar:hover:not(:disabled) { background: var(--success); color: #fff; }

/* ── Modales ── */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);
  display: flex; align-items: center; justify-content: center;
  z-index: 1200; padding: 16px; backdrop-filter: blur(2px);
}
.modal-card {
  width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto;
  background: var(--white); border-radius: 14px;
  padding: 22px; box-shadow: var(--shadow-xl);
}
.detalle-card { max-width: 640px; }

.modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.modal-title { font-size: 16px; font-weight: 800; color: var(--gray-800); margin: 0 0 3px; }
.modal-sub { font-size: 12.5px; color: var(--gray-500); margin: 0; }
.modal-head-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.modal-close {
  width: 28px; height: 28px; flex-shrink: 0;
  border: none; border-radius: 8px; background: var(--gray-100); color: var(--gray-500);
  cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
  transition: var(--transition);
}
.modal-close:hover { background: var(--gray-200); color: var(--gray-800); }

.dc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
.dc-item { display: flex; flex-direction: column; gap: 2px; padding: 8px 12px; background: var(--gray-50); border-radius: 10px; }
.dc-item label { font-size: 10.5px; font-weight: 600; color: var(--gray-400); text-transform: uppercase; }
.dc-item span { font-size: 13px; font-weight: 600; color: var(--gray-800); }

.dc-seccion { margin-bottom: 16px; }
.dc-sn { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--gray-400); margin: 0 0 7px; }
.dc-stats { display: flex; flex-wrap: wrap; gap: 8px; }
.dc-stat { padding: 6px 12px; font-size: 12px; color: var(--gray-500); background: var(--gray-50); border-radius: 999px; }
.dc-stat b { color: var(--gray-800); }
.dc-stat.stat-warn { color: var(--danger); }
.dc-stat.stat-warn b { color: var(--danger); }

.modal-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid var(--gray-100); }

/* ── Responsive ── */
@media (max-width: 680px) {
  .toolbar { flex-direction: column; align-items: stretch; }
  .btn-consolidar { justify-content: center; }
  .consol-banner { flex-direction: column; align-items: flex-start; }
  .cb-actions { width: 100%; justify-content: flex-end; }
  .lc-head { flex-wrap: wrap; }
  .lc-foot { flex-direction: column; align-items: flex-start; }
  .dc-grid { grid-template-columns: 1fr; }
}
</style>