<template>
  <div class="consolidar-page edan-theme">
    <!-- ═══════ HEADER ═══════ -->
    <div class="page-head">
      <div>
        <h1 class="page-title">Localidades</h1>
        <p class="page-subtitle">{{ resumen.total }} localidad{{ resumen.total === 1 ? '' : 'es' }} · {{ resumen.sinConsolidar }} sin consolidar · {{ resumen.consolidadas }} consolidada{{ resumen.consolidadas === 1 ? '' : 's' }}</p>
      </div>
      <button v-if="!modoConsolidacion" type="button" class="btn btn-primary btn-head" :class="{ 'btn-no-permiso': [2, 3, 4, 9].includes(auth.idRol ?? -1) }" @click="activarConsolidacion" :disabled="aprobadasSinConsolidar.length === 0">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
        Consolidar EDAN
      </button>
    </div>

    <!-- ═══════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <template v-if="!isLockedGeo">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" @change="onDeptoChange" class="input">
              <option :value="null">Todos</option>
              <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input" :disabled="!filtroDepto">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <template v-else-if="alcanceGeo === 'departamento'">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" class="input" disabled>
              <option :value="auth.idDepartamento">{{ auth.departamentoNombre ?? '' }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <div class="filtro-group" v-else>
          <label>Municipio</label>
          <input type="text" class="input" :value="auth.municipioNombre ?? ''" disabled />
        </div>
        <div class="filtro-group">
          <label>Tipo Evento</label>
          <select v-model="filtroTipoEvento" @change="onTipoEventoChange" class="input">
            <option :value="null">Todos</option>
            <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Desde</label>
          <input type="date" v-model="filtroDesde" @change="onFechasChange" class="input" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" v-model="filtroHasta" @change="onFechasChange" class="input" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <!-- ═══════ FILTROS SEGMENTADOS (ESTADOS) ═══════ -->
    <div class="filtros-bar">
      <button
        v-for="s in stats"
        :key="s.key"
        type="button"
        class="filtro-item"
        :class="{ active: vistaLocal === s.key }"
        @click="vistaLocal = s.key"
      >
        {{ s.label }}
        <span class="filtro-count">{{ s.count }}</span>
      </button>
    </div>

    <!-- ═══════ TOOLBAR: BUSCADOR ═══════ -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busquedaLocal" type="text" class="search-input" placeholder="Buscar por nombre o tipo de localidad..." />
        <button v-if="busquedaLocal" type="button" class="search-clear" @click="busquedaLocal = ''">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ filtradas.length }} localidad{{ filtradas.length === 1 ? '' : 'es' }}</span>
    </div>

    <!-- ═══════ AVISO: LOCALIDADES PENDIENTES DE REVISIÓN ═══════ -->
    <div v-if="pendientesRevision.length > 0 && !modoConsolidacion" class="cp-alert">
      <div class="cp-alert-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      </div>
      <div class="cp-alert-body">
        <strong class="cp-alert-title">{{ pendientesRevision.length }} localidad{{ pendientesRevision.length === 1 ? ' requiere' : 'es requieren' }} revisión</strong>
        <p class="cp-alert-text">Revise la información, verifique los datos y proceda a <b>aprobar</b> o <b>rechazar</b> para poder consolidar en un EDAN municipal.</p>
      </div>
    </div>

    <!-- ═══════ BANNER CONSOLIDACIÓN ═══════ -->
    <div v-if="modoConsolidacion" class="cp-consol-banner">
      <div class="cb-info">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span><b>{{ seleccionadas.size }}</b> seleccionado{{ seleccionadas.size === 1 ? '' : 's' }} de {{ aprobadasSinConsolidar.length }} aprobada{{ aprobadasSinConsolidar.length === 1 ? '' : 's' }}</span>
      </div>
      <div class="cb-actions">
        <button type="button" class="btn btn-ghost btn-sm" @click="cancelarConsolidacion">Cancelar</button>
        <button type="button" class="btn btn-primary btn-sm" :disabled="seleccionadas.size === 0" @click="vistaPreviaConsolidacion">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          Vista previa EDAN
        </button>
      </div>
    </div>

    <!-- ═══════ TOAST ═══════ -->
    <div v-if="store.mensaje" class="cp-toast" :class="store.mensajeTipo">
      <svg v-if="store.mensajeTipo === 'ok'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      <span>{{ store.mensaje }}</span>
      <button type="button" class="toast-close" @click="store.mensaje = ''">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>

    <!-- ═══════ CARGA / VACÍO ═══════ -->
    <div v-if="loading" class="cp-loading">
      <div class="loading-spinner" style="width:34px;height:34px"></div>
    </div>

    <div v-else-if="store.error" class="cp-empty cp-empty-error">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p class="cp-empty-title">{{ store.error }}</p>
      <p class="cp-empty-text">Revisa tu sesión y vuelve a cargar la pantalla.</p>
      <button type="button" class="btn btn-secondary btn-sm cp-retry" @click="store.cargar()">Reintentar</button>
    </div>

    <div v-else-if="listaVacia" class="cp-empty">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      <p class="cp-empty-title">{{ busquedaLocal ? 'Sin resultados' : (modoConsolidacion ? 'No hay localidades aprobadas para consolidar' : 'No hay localidades registradas') }}</p>
      <p class="cp-empty-text">{{ busquedaLocal ? 'Intente con otro término' : (modoConsolidacion ? 'Solo las aprobadas y sin consolidar aparecen aquí' : 'Las localidades de tu área aparecerán aquí') }}</p>
    </div>

    <!-- ═══════ MODO NORMAL: TIMELINE ═══════ -->
    <div v-else-if="!modoConsolidacion" class="cp-timeline">
      <div v-for="grupo in gruposPorFecha" :key="grupo.key" class="tl-group">
        <div class="tl-label">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          {{ grupo.label }}
        </div>
        <div
          v-for="l in grupo.items"
          :key="idLoc(l)"
          class="tl-card"
          :class="{ 'tl-card-pending': esRevisable(l) }"
          @click="onCardClick(l)"
        >
          <span class="tl-dot" :style="{ background: colorEstado(l) }"></span>
          <div class="tl-body">
            <div class="tl-top">
              <div class="tl-ident">
                <span class="tl-id">#{{ idLoc(l) }}</span>
                <span v-if="tipoLocalidad(l)" class="tl-tag">{{ tipoLocalidad(l) }}</span>
              </div>
              <div class="tl-badges">
                <span v-if="consolidada(l)" class="tl-badge tl-badge-consolidada">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                  Consolidada
                </span>
                <span class="tl-badge" :style="badgeStyle(l)">{{ labelEstado(l) }}</span>
              </div>
            </div>
            <h4 class="tl-nombre">{{ nombreLoc(l) }}</h4>
            <div class="tl-meta">
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                {{ fecha(l) }}
              </span>
              <span class="tl-meta-sep">·</span>
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {{ ubicacion(l) }}
              </span>
            </div>
            <div class="tl-stats">
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><b>{{ num(l.totalPoblacionAfectada) }}</b> personas</span>
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><b>{{ num(l.totalFamiliasAfectadas) }}</b> familias</span>
              <span v-if="num(l.totalFamiliasDamnificadas) > 0" class="tl-stat tl-stat-warn"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg><b>{{ num(l.totalFamiliasDamnificadas) }}</b> damnificadas</span>
            </div>
            <div v-if="impactos(l).length" class="tl-impactos">
              <span v-for="imp in impactos(l)" :key="imp" class="imp-tag">{{ imp }}</span>
            </div>
            <div class="tl-foot">
              <span v-if="consolidada(l)" class="tl-edan">Consolidada en EDAN #{{ l.idEdan || l.id_edan }}</span>
              <p v-else-if="esRevisable(l)" class="tl-nota tl-nota-alert">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                Revise la información y proceda a aprobar o rechazar para consolidar.
              </p>
              <div v-if="esRevisable(l) && auth.idRol !== 1 && ![2, 3, 4, 9].includes(auth.idRol ?? -1)" class="tl-acciones" @click.stop>
                <button type="button" class="btn-acc btn-rechazar" :disabled="store.procesando" @click="rechazar(l)">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  Rechazar
                </button>
                <button type="button" class="btn-acc btn-aprobar" :disabled="store.procesando" @click="aprobar(l)">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  Aprobar
                </button>
              </div>
            </div>
          </div>
          <svg class="tl-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
      </div>
    </div>

    <!-- ═══════ MODO CONSOLIDACIÓN ═══════ -->
    <div v-else class="cp-timeline">
      <div v-for="grupo in gruposPorTipoEvento" :key="grupo.tipo" class="tl-group">
        <div class="tl-label tl-label-consol">
          <span>{{ grupo.tipo }}</span>
          <span class="tl-label-count">{{ grupo.items.length }}</span>
          <button type="button" class="tl-label-btn" @click="seleccionarTodos(grupo)">
            {{ todosSeleccionados(grupo) ? 'Deseleccionar' : 'Seleccionar todos' }}
          </button>
        </div>
        <label
          v-for="l in grupo.items"
          :key="idLoc(l)"
          class="tl-card tl-card-selectable"
          :class="{ 'tl-card-selected': seleccionadas.has(idLoc(l)), 'tl-card-disabled': consolidada(l) }"
        >
          <input
            type="checkbox"
            class="tl-checkbox"
            :checked="seleccionadas.has(idLoc(l))"
            :disabled="consolidada(l)"
            @change="toggle(idLoc(l))"
          />
          <span class="tl-dot" :style="{ background: colorEstado(l) }"></span>
          <div class="tl-body">
            <div class="tl-top">
              <span class="tl-codigo-inline">#{{ idLoc(l) }} · {{ nombreLoc(l) }}</span>
              <span v-if="consolidada(l)" class="tl-badge tl-badge-consolidada">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                Consolidada
              </span>
            </div>
            <div class="tl-meta">
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {{ ubicacion(l) }}
              </span>
              <span class="tl-meta-sep">·</span>
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                {{ fecha(l) }}
              </span>
            </div>
            <div class="tl-stats">
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><b>{{ num(l.totalPoblacionAfectada) }}</b> personas</span>
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><b>{{ num(l.totalFamiliasAfectadas) }}</b> familias</span>
            </div>
          </div>
        </label>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUgrStore, ESTADOS_LOCALIDAD } from '../stores/ugr'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { useCatalogosStore } from '../stores/catalogos'
import { usePermiso } from '../composables/usePermiso'
import { edanV2Service } from '../api/edanV2'

const router = useRouter()
const store = useUgrStore()
const auth = useAuthStore()
const catalogos = useCatalogosStore()
const { mostrar: mostrarPermiso } = usePermiso()

/** Catálogo de estados de localidad cargado desde /edan/localidades-estado. */
const localidadEstados = ref<any[]>([])

const busquedaLocal = ref('')
const vistaLocal = ref<string | number>('todos')
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)
const filtroDesde = ref('')
const filtroHasta = ref('')
const modoConsolidacion = ref(false)
const seleccionadas = ref<Set<number>>(new Set())

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

onMounted(() => {
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    // Rol 9: deja el departamento fijo y carga sus provincias para los selectores.
    filtroDepto.value = auth.idDepartamento
    catalogos.fetchProvincias(auth.idDepartamento)
  }
  store.cargar()
  if (!catalogos.departamentos.length) catalogos.fetchDepartamentos()
  if (!catalogos.tiposEvento.length) catalogos.fetchCatalogs()
  edanV2Service.getLocalidadesEstados()
    .then((d) => { localidadEstados.value = d || [] })
    .catch(() => { localidadEstados.value = [] })
})
onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  if (!store.modoConsolidacion) store.salir()
})

/* ── Helpers ── */

function idLoc(l: any): number {
  return Number(l.idEdanLocalidad ?? l.id_edan_localidad ?? l.id_local ?? 0)
}

function nombreLoc(l: any): string {
  return l.localidad || l.comunidad || l.nombre || 'Sin nombre'
}

function tipoEvento(l: any): string {
  return l.tipoEvento?.nombre || l.tipoEventoNombre || 'Sin tipo'
}

function tipoLocalidad(l: any): string {
  const t = l.tipoLocalidad ?? l.tipoLocalidadNombre
  if (t && typeof t === 'object') return t.nombre || ''
  return String(t || '')
}

function municipio(l: any): string {
  return l.municipio?.nombre || l.municipioNombre || ''
}

function departamento(l: any): string {
  return l.departamento?.nombre || l.departamentoNombre || ''
}

function ubicacion(l: any): string {
  return [municipio(l), departamento(l)].filter(s => s.trim()).join(', ') || 'Sin ubicación'
}

function estadoId(l: any): number {
  const id = Number(l.idEdanLocalidadEstado ?? l.id_edan_localidad_estado)
  if (Number.isFinite(id) && id > 0) return id
  const n = String(l.estadoLocalidad?.nombre || l.estado?.nombre || '').toLowerCase()
  if (n.includes('borrador')) return 1
  if (n.includes('revisi')) return 6
  if (n.includes('rechazado')) return 4
  if (n.includes('aprobado')) return 3
  if (n.includes('enviado')) return 2
  return 1
}

function labelEstado(l: any): string {
  return ESTADOS_LOCALIDAD[estadoId(l)]?.label || 'Sin estado'
}

function colorEstado(l: any): string {
  return ESTADOS_LOCALIDAD[estadoId(l)]?.color || '#64748B'
}

function badgeStyle(l: any): Record<string, string> {
  const c = colorEstado(l)
  return { background: c + '18', color: c, border: '1px solid ' + c + '40' }
}

function esRevisable(l: any): boolean {
  const id = estadoId(l)
  return (id === 2 || id === 6) && !consolidada(l)
}

function consolidada(l: any): boolean {
  return Number(l.idEdan || l.id_edan) > 0
}

function impactos(l: any): string[] {
  const labels: Array<[string, string]> = [
    ['impPoblacion', 'Población'], ['impSalud', 'Salud'],
    ['impInfraestructura', 'Infraestructura'], ['impServicios', 'Servicios'],
    ['impEducacion', 'Educación'], ['impVivienda', 'Vivienda'],
    ['impAgropecuario', 'Agropecuario'], ['impProteccion', 'Protección'],
    ['impNecesidades', 'Necesidades']
  ]
  return labels.filter(([flag]) => l[flag]).map(([, label]) => label)
}

function num(v: any): number { return Number(v) || 0 }

function fecha(l: any): string {
  const raw = l.fechaModificacion || l.fechaLlenado || l.fechaEvento || ''
  if (!raw) return ''
  try {
    const dt = new Date(raw)
    if (isNaN(dt.getTime())) return raw
    const f = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`
    const hora = l.horaEvento || ''
    if (hora) {
      const t = String(hora).trim()
      const h = /^\d{1,2}:\d{2}/.test(t) ? t.slice(0, 5) : t
      return `${f} ${h}`
    }
    return f
  } catch { return raw }
}

/* ── Filtros (geo/tipo → servidor, fechas → cliente) ── */

let debounceTimer: ReturnType<typeof setTimeout> | undefined

function filtrosServer(): Record<string, number> {
  const p: Record<string, number> = {}
  if (alcanceGeo.value === 'nacional') {
    if (filtroDepto.value != null) p.id_departamento = filtroDepto.value
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  } else if (alcanceGeo.value === 'departamento') {
    if (auth.idDepartamento != null) p.id_departamento = auth.idDepartamento
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  }
  if (filtroTipoEvento.value != null) p.id_tipo_evento = filtroTipoEvento.value
  return p
}

function programarRefetch() {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.cargar(filtrosServer())
  }, 350)
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  programarRefetch()
}

async function onProvChange() {
  filtroMun.value = null
  // En alcance departamento (rol 9) el depto es fijo: se usa el del usuario.
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (filtroProv.value && depto) await catalogos.fetchMunicipios(filtroProv.value, depto)
  programarRefetch()
}

function onMunChange() {
  programarRefetch()
}

function onTipoEventoChange() {
  programarRefetch()
}

function onFechasChange() {
  /* cambio reactivo, no requiere nada más */
}

function limpiarFiltros() {
  // El departamento del rol 9 es su alcance fijo: "Limpiar" no puede borrarlo.
  filtroDepto.value = alcanceGeo.value === 'departamento' ? auth.idDepartamento : null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  filtroDesde.value = ''
  filtroHasta.value = ''
  programarRefetch()
}

function matchFiltros(l: any): boolean {
  if (!filtroDesde.value && !filtroHasta.value) return true
  const fe = fechaTSDe(l)
  if (!fe) return false
  if (filtroDesde.value && fe < new Date(`${filtroDesde.value}T00:00:00`).getTime()) return false
  if (filtroHasta.value && fe > new Date(`${filtroHasta.value}T23:59:59`).getTime()) return false
  return true
}

function fechaTSDe(l: any): number {
  const raw = l.fechaEvento ?? l.fecha_evento ?? l.fechaModificacion ?? l.fecha_modificacion ?? l.fechaLlenado ?? l.fecha_llenado ?? ''
  const t = raw ? new Date(raw).getTime() : 0
  return Number.isFinite(t) ? t : 0
}

/* ── Datos ── */

const loading = computed(() => store.loading)

/** Base ya filtrada: geo/tipo llegan filtrados del servidor (store) y las fechas se aplican aquí. */
const baseLocalidades = computed(() => store.localidades.filter(matchFiltros))

const aprobadasSinConsolidar = computed(() =>
  baseLocalidades.value.filter(l => estadoId(l) === 3 && !(Number(l.idEdan || l.id_edan) > 0))
)

const consolidadoras = computed(() => {
  const q = busquedaLocal.value.trim().toLowerCase()
  let lista = aprobadasSinConsolidar.value.filter(matchFiltros)
  if (q) {
    lista = lista.filter(l =>
      nombreLoc(l).toLowerCase().includes(q) ||
      tipoEvento(l).toLowerCase().includes(q) ||
      municipio(l).toLowerCase().includes(q)
    )
  }
  return [...lista].sort((a, b) => {
    const fa = String(a.fechaModificacion || a.fechaLlenado || a.fechaEvento || '')
    const fb = String(b.fechaModificacion || b.fechaLlenado || b.fechaEvento || '')
    return fb.localeCompare(fa)
  })
})

const pendientesRevision = computed(() =>
  baseLocalidades.value.filter(l => esRevisable(l))
)

const resumen = computed(() => ({
  total: baseLocalidades.value.length,
  sinConsolidar: baseLocalidades.value.filter(l => !(Number(l.idEdan || l.id_edan) > 0)).length,
  consolidadas: baseLocalidades.value.filter(l => Number(l.idEdan || l.id_edan) > 0).length
}))

const stats = computed(() => {
  const base = baseLocalidades.value
  const contadores = new Map<number, number>()
  for (const l of base) {
    const id = estadoId(l)
    contadores.set(id, (contadores.get(id) ?? 0) + 1)
  }
  const items: Array<{ key: string | number; label: string; count: number }> = []
  const catalogo = [...localidadEstados.value].sort((a, b) => (Number(a?.orden ?? 0)) - (Number(b?.orden ?? 0)))
  if (catalogo.length) {
    for (const est of catalogo) {
      const id = Number(est?.idEdanLocalidadEstado ?? est?.id_edan_localidad_estado ?? est?.id ?? 0)
      if (!id) continue
      items.push({ key: id, label: String(est?.nombre ?? ESTADOS_LOCALIDAD[id]?.label ?? `Estado ${id}`), count: contadores.get(id) ?? 0 })
    }
  } else {
    for (const [id, e] of Object.entries(ESTADOS_LOCALIDAD)) {
      const nid = Number(id)
      items.push({ key: nid, label: e.label, count: contadores.get(nid) ?? 0 })
    }
  }
  items.unshift({ key: 'todos' as const, label: 'Todas', count: base.length })
  return items
})

const filtradas = computed(() => {
  let lista = [...baseLocalidades.value]
  if (typeof vistaLocal.value === 'number') lista = lista.filter(l => estadoId(l) === vistaLocal.value)

  const q = busquedaLocal.value.trim().toLowerCase()
  if (q) {
    lista = lista.filter(l =>
      nombreLoc(l).toLowerCase().includes(q) ||
      tipoEvento(l).toLowerCase().includes(q) ||
      municipio(l).toLowerCase().includes(q)
    )
  }
  return lista.sort((a, b) => {
    const fa = String(a.fechaModificacion || a.fechaLlenado || a.fechaEvento || '')
    const fb = String(b.fechaModificacion || b.fechaLlenado || b.fechaEvento || '')
    return fb.localeCompare(fa)
  })
})

/* ── Agrupación por fecha ── */

interface GrupoFecha { key: string; label: string; items: any[] }

function agruparPorFecha(items: any[]): GrupoFecha[] {
  const hoy = new Date()
  const ayer = new Date(hoy); ayer.setDate(ayer.getDate() - 1)
  const map = new Map<string, GrupoFecha>()

  for (const l of items) {
    const raw = l.fechaModificacion || l.fechaLlenado || l.fechaEvento || ''
    let key: string, label: string

    if (!raw) {
      key = 'sin-fecha'; label = 'Sin fecha'
    } else {
      const dt = new Date(raw)
      if (isNaN(dt.getTime())) {
        key = 'sin-fecha'; label = 'Sin fecha'
      } else if (dt.toDateString() === hoy.toDateString()) {
        key = 'hoy'; label = 'Hoy'
      } else if (dt.toDateString() === ayer.toDateString()) {
        key = 'ayer'; label = 'Ayer'
      } else {
        key = dt.toISOString().slice(0, 10)
        label = dt.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' })
        label = label.charAt(0).toUpperCase() + label.slice(1)
      }
    }

    if (!map.has(key)) map.set(key, { key, label, items: [] })
    map.get(key)!.items.push(l)
  }

  return Array.from(map.values())
}

const gruposPorFecha = computed(() => agruparPorFecha(filtradas.value))

/* ── Agrupación por tipo de evento ── */

interface GrupoTipo { tipo: string; items: any[] }

function agruparPorTipoEvento(items: any[]): GrupoTipo[] {
  const map = new Map<string, GrupoTipo>()
  for (const l of items) {
    const tipo = tipoEvento(l)
    if (!map.has(tipo)) map.set(tipo, { tipo, items: [] })
    map.get(tipo)!.items.push(l)
  }
  return Array.from(map.values()).sort((a, b) => b.items.length - a.items.length)
}

const gruposPorTipoEvento = computed(() => agruparPorTipoEvento(consolidadoras.value))

const listaVacia = computed(() =>
  modoConsolidacion.value ? consolidadoras.value.length === 0 : filtradas.value.length === 0
)

/* ── Acciones ── */

async function onCardClick(l: any) {
  if (modoConsolidacion.value) {
    toggle(idLoc(l))
    return
  }
  await store.pasarARevision(l)
  router.push(`/sinagersat/edanlocal/${idLoc(l)}`)
}

async function aprobar(l: any) {
  await store.cambiarEstado(l, 3)
}

async function rechazar(l: any) {
  if (!confirm(`¿Rechazar la localidad "${nombreLoc(l)}"?`)) return
  await store.cambiarEstado(l, 4)
}

/* ── Consolidación ── */

function activarConsolidacion() {
  if ([2, 3, 4, 9].includes(auth.idRol ?? -1)) {
    mostrarPermiso({ mensaje: 'Solo la UGR puede consolidar EDANs, luego de verificar y revisar la información.' })
    return
  }
  modoConsolidacion.value = true
  seleccionadas.value = new Set()
}

function cancelarConsolidacion() {
  modoConsolidacion.value = false
  seleccionadas.value = new Set()
}

function toggle(id: number) {
  const s = new Set(seleccionadas.value)
  if (s.has(id)) s.delete(id); else s.add(id)
  seleccionadas.value = s
}

function seleccionarTodos(grupo: GrupoTipo) {
  const s = new Set(seleccionadas.value)
  const ids = grupo.items.map(l => idLoc(l))
  const allSelected = ids.every(id => s.has(id))
  if (allSelected) ids.forEach(id => s.delete(id))
  else ids.forEach(id => s.add(id))
  seleccionadas.value = s
}

function todosSeleccionados(grupo: GrupoTipo): boolean {
  return grupo.items.every(l => seleccionadas.value.has(idLoc(l)))
}

function vistaPreviaConsolidacion() {
  if (seleccionadas.value.size === 0) return
  store.modoConsolidacion = true
  store.idsSeleccionados = new Set(seleccionadas.value)
  router.push({ name: 'edanmunicipal-consolidado-preview' })
}
</script>

<style scoped>
.consolidar-page { max-width: 1400px; margin: 0 auto; }

/* ═══════ HEADER ═══════ */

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
.btn-no-permiso { opacity: 0.55; cursor: not-allowed; }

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

/* ═══════ FILTROS CARD (GEOGRAFÍA / TIPO / FECHAS) ═══════ */

.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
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

@media (max-width: 768px) {
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
}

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

/* ═══════ AVISO REVISIÓN ═══════ */

.cp-alert {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 14px 16px; margin-bottom: 16px;
  background: rgba(255, 247, 237, 0.9);
  border: 1px solid rgba(234, 88, 12, 0.35);
  border-left: 4px solid #ea580c;
  border-radius: 10px;
  color: var(--gray-800);
}
.cp-alert-icon {
  flex-shrink: 0; width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: #ea580c; border-radius: 9px; color: #fff;
}
.cp-alert-body { flex: 1; min-width: 0; }
.cp-alert-title { font-size: 13.5px; font-weight: 700; color: #7c2d12; display: block; margin-bottom: 3px; }
.cp-alert-text { font-size: 12.5px; color: #57534e; margin: 0; line-height: 1.5; }

/* ═══════ BANNER CONSOLIDACIÓN ═══════ */

.cp-consol-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px 16px; background: var(--primary-50); border: 1px solid var(--primary-200);
  border-radius: var(--radius-md); margin-bottom: 16px;
}
.cb-info { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--primary-dark); }
.cb-info svg { color: var(--primary); flex-shrink: 0; }
.cb-actions { display: flex; gap: 8px; }

/* ═══════ TOAST ═══════ */

.cp-toast {
  display: flex; align-items: center; gap: 8px; padding: 10px 14px;
  border-radius: var(--radius-md); margin-bottom: 16px; font-size: 13px;
}
.cp-toast.ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.cp-toast.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.cp-toast svg { flex-shrink: 0; }
.toast-close {
  margin-left: auto; border: none; background: transparent; cursor: pointer;
  color: inherit; opacity: 0.6; transition: opacity 0.15s;
}
.toast-close:hover { opacity: 1; }

/* ═══════ CARGA / VACÍO ═══════ */

.cp-loading { display: flex; justify-content: center; padding: 60px 0; }
.cp-empty { text-align: center; padding: 60px 16px; background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg); }
.cp-empty-error { border-color: #fecaca; }
.cp-empty-title { font-size: 15px; font-weight: 600; color: var(--gray-700); margin-top: 12px; }
.cp-empty-error .cp-empty-title { color: #b91c1c; }
.cp-empty-text { font-size: 13px; color: var(--gray-400); margin-top: 4px; }
.cp-retry { margin-top: 14px; }

/* ═══════ TIMELINE ═══════ */

.cp-timeline { display: flex; flex-direction: column; gap: 24px; padding-bottom: 24px; }
.tl-group { display: flex; flex-direction: column; gap: 8px; }
.tl-label {
  font-size: 12px; font-weight: 700; color: var(--gray-500);
  text-transform: uppercase; letter-spacing: 0.05em;
  padding-left: 4px; display: flex; align-items: center; gap: 6px;
}
.tl-label svg { opacity: 0.6; }
.tl-label-consol { text-transform: none; letter-spacing: 0; font-size: 13px; color: var(--gray-700); }
.tl-label-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 20px; height: 20px; padding: 0 6px;
  background: var(--gray-100); border-radius: 10px;
  font-size: 11px; font-weight: 700; color: var(--gray-600);
}
.tl-label-btn {
  margin-left: auto; font-size: 12px; font-weight: 500; color: var(--primary);
  background: none; border: none; cursor: pointer; padding: 2px 6px;
  border-radius: var(--radius-sm); transition: var(--transition);
}
.tl-label-btn:hover { background: var(--primary-50); }

/* Card */
.tl-card {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 14px 16px; background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  cursor: pointer; transition: box-shadow 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}
.tl-card:hover {
  box-shadow: var(--shadow-md); transform: translateY(-1px);
}
.tl-card:active { transform: translateY(0); box-shadow: var(--shadow-sm); }

.tl-card-selectable { cursor: pointer; }
.tl-card-selected { border-color: var(--primary); background: var(--primary-50); }
.tl-card-selected:hover { border-color: var(--primary); }

.tl-card-disabled { opacity: 0.55; cursor: not-allowed; }
.tl-card-disabled:hover { transform: none; box-shadow: none; }
.tl-card-disabled.tl-card-selected { border-color: var(--gray-200); background: var(--white); }

/* Card pendiente de revisión (enviado UGR / en revisión UGR) */
.tl-card-pending {
  box-shadow: 0 1px 3px rgba(217, 119, 6, 0.1);
}
.tl-card-pending:hover {
  box-shadow: 0 4px 12px rgba(217, 119, 6, 0.18);
  transform: translateY(-2px);
}
.tl-card-pending .tl-badge {
  animation: badge-pulse 2s ease-in-out infinite;
}
@keyframes badge-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.tl-dot {
  width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; margin-top: 4px;
  box-shadow: 0 0 0 2px rgba(255,255,255,0.8);
}

.tl-checkbox {
  width: 18px; height: 18px; accent-color: var(--primary); flex-shrink: 0; cursor: pointer; margin-top: 2px;
}

.tl-body { flex: 1; min-width: 0; }
.tl-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.tl-ident { display: flex; align-items: center; gap: 6px; }
.tl-id { font-size: 12px; font-weight: 700; color: var(--gray-500); }
.tl-tag {
  display: inline-flex; align-items: center; padding: 2px 8px;
  background: var(--gray-100); border-radius: 6px;
  font-size: 11px; font-weight: 600; color: var(--gray-600);
}
.tl-nombre { font-size: 14px; font-weight: 600; color: var(--gray-900); margin: 4px 0 0; }
.tl-codigo-inline { font-size: 13px; font-weight: 600; color: var(--gray-800); }

.tl-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px; border-radius: 10px;
  font-size: 11px; font-weight: 700; letter-spacing: 0.02em; flex-shrink: 0;
}

.tl-badges { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

.tl-badge-consolidada {
  background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0;
}
.tl-badge-consolidada svg { flex-shrink: 0; }

.tl-meta {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  margin-top: 4px; font-size: 12px; color: var(--gray-500);
}
.tl-meta-item { display: inline-flex; align-items: center; gap: 4px; }
.tl-meta-item svg { opacity: 0.7; flex-shrink: 0; }
.tl-meta-sep { color: var(--gray-300); }

.tl-stats {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  margin-top: 6px; font-size: 12px; color: var(--gray-600);
}
.tl-stat { display: inline-flex; align-items: center; gap: 4px; }
.tl-stat svg { opacity: 0.6; flex-shrink: 0; }
.tl-stat-warn { color: var(--amber-600); }

.tl-impactos {
  display: flex; gap: 4px; flex-wrap: wrap; margin-top: 6px;
}
.imp-tag {
  display: inline-flex; align-items: center; padding: 2px 7px;
  background: var(--gray-100); border-radius: 6px;
  font-size: 11px; font-weight: 500; color: var(--gray-600);
}

.tl-foot {
  display: flex; align-items: center; gap: 8px;
  margin-top: 8px; flex-wrap: wrap;
}
.tl-edan { font-size: 11px; font-weight: 600; color: var(--primary); }
.tl-nota { font-size: 11px; color: var(--gray-400); margin: 0; }
.tl-nota-alert {
  display: inline-flex; align-items: center; gap: 4px;
  color: #92400E; font-weight: 600;
}
.tl-nota-alert svg { color: #D97706; flex-shrink: 0; }

.tl-acciones { display: flex; gap: 6px; margin-left: auto; }
.btn-acc {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 5px 10px; font-size: 12px; font-weight: 600; font-family: inherit;
  border-radius: var(--radius-sm); cursor: pointer; border: none; transition: var(--transition);
}
.btn-rechazar { background: #fef2f2; color: #dc2626; }
.btn-rechazar:hover { background: #fee2e2; }
.btn-aprobar { background: #ecfdf5; color: #059669; }
.btn-aprobar:hover { background: #d1fae5; }
.btn-acc:disabled { opacity: 0.5; cursor: not-allowed; }

.tl-chevron { color: var(--gray-300); flex-shrink: 0; transition: color 0.15s, transform 0.15s; margin-top: 4px; }
.tl-card:hover .tl-chevron { color: var(--primary); transform: translateX(2px); }
</style>
