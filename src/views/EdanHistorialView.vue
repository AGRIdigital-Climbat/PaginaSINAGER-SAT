<template>
  <div class="consolidar-page edan-theme">
    <!-- ═══════ HEADER ═══════ -->
    <div class="page-head">
      <div>
        <h1 class="page-title">Localidades</h1>
        <p class="page-subtitle">{{ resumen.total }} localidad{{ resumen.total === 1 ? '' : 'es' }} · {{ resumen.sinConsolidar }} sin consolidar · {{ resumen.consolidadas }} consolidada{{ resumen.consolidadas === 1 ? '' : 's' }}</p>
      </div>
      <button v-if="!modoConsolidacion" type="button" class="btn btn-primary btn-head" @click="activarConsolidacion" :disabled="aprobadasSinConsolidar.length === 0">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
        Consolidar EDAN
      </button>
    </div>

    <!-- ═══════ FILTROS SEGMENTADOS ═══════ -->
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

    <div v-else-if="filtradas.length === 0" class="cp-empty">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      <p class="cp-empty-title">{{ busquedaLocal ? 'Sin resultados' : 'No hay localidades registradas' }}</p>
      <p class="cp-empty-text">{{ busquedaLocal ? 'Intente con otro término' : 'Las localidades del municipio aparecerán aquí' }}</p>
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
          :style="{ borderLeftColor: colorEstado(l) }"
          @click="onCardClick(l)"
        >
          <span class="tl-dot" :style="{ background: colorEstado(l) }"></span>
          <div class="tl-body">
            <div class="tl-top">
              <div class="tl-ident">
                <span class="tl-id">#{{ idLoc(l) }}</span>
                <span v-if="tipoLocalidad(l)" class="tl-tag">{{ tipoLocalidad(l) }}</span>
              </div>
              <span class="tl-badge" :style="badgeStyle(l)">{{ labelEstado(l) }}</span>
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
              <div v-if="esRevisable(l)" class="tl-acciones" @click.stop>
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
          :class="{ 'tl-card-selected': seleccionadas.has(idLoc(l)) }"
        >
          <input
            type="checkbox"
            class="tl-checkbox"
            :checked="seleccionadas.has(idLoc(l))"
            @change="toggle(idLoc(l))"
          />
          <span class="tl-dot" :style="{ background: colorEstado(l) }"></span>
          <div class="tl-body">
            <div class="tl-top">
              <span class="tl-codigo-inline">#{{ idLoc(l) }} · {{ nombreLoc(l) }}</span>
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

const router = useRouter()
const store = useUgrStore()

const busquedaLocal = ref('')
const vistaLocal = ref<'todas' | 'sinConsolidar' | 'consolidadas'>('todas')
const modoConsolidacion = ref(false)
const seleccionadas = ref<Set<number>>(new Set())

onMounted(() => { store.cargar() })
onUnmounted(() => {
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
  return id === 2 || id === 6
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

/* ── Datos ── */

const loading = computed(() => store.loading)

const aprobadasSinConsolidar = computed(() =>
  store.localidades.filter(l => estadoId(l) === 3 && !(Number(l.idEdan || l.id_edan) > 0))
)

const pendientesRevision = computed(() =>
  store.localidades.filter(l => {
    const id = estadoId(l)
    return (id === 2 || id === 6) && !(Number(l.idEdan || l.id_edan) > 0)
  })
)

const resumen = computed(() => ({
  total: store.localidades.length,
  sinConsolidar: store.localidades.filter(l => !(Number(l.idEdan || l.id_edan) > 0)).length,
  consolidadas: store.localidades.filter(l => Number(l.idEdan || l.id_edan) > 0).length
}))

const stats = computed(() => [
  { key: 'todas' as const, label: 'Todas', count: resumen.value.total },
  { key: 'sinConsolidar' as const, label: 'Sin consolidar', count: resumen.value.sinConsolidar },
  { key: 'consolidadas' as const, label: 'Consolidadas', count: resumen.value.consolidadas }
])

const filtradas = computed(() => {
  let lista = [...store.localidades]
  if (vistaLocal.value === 'sinConsolidar') lista = lista.filter(l => !(Number(l.idEdan || l.id_edan) > 0))
  else if (vistaLocal.value === 'consolidadas') lista = lista.filter(l => Number(l.idEdan || l.id_edan) > 0)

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

const gruposPorTipoEvento = computed(() => agruparPorTipoEvento(filtradas.value))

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
.consolidar-page { max-width: 1080px; margin: 0 auto; }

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

/* ═══════ AVISO REVISIÓN ═══════ */

.cp-alert {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 14px 16px; margin-bottom: 16px;
  background: #FFFBEB; border: 1px solid #FCD34D; border-radius: var(--radius-md);
}
.cp-alert-icon {
  flex-shrink: 0; width: 32px; height: 32px;
  display: flex; align-items: center; justify-content: center;
  background: #FEF3C7; border-radius: 50%; color: #D97706;
}
.cp-alert-body { flex: 1; }
.cp-alert-title { font-size: 13px; font-weight: 700; color: #92400E; display: block; margin-bottom: 2px; }
.cp-alert-text { font-size: 12px; color: #A16207; margin: 0; line-height: 1.5; }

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
.cp-empty-title { font-size: 15px; font-weight: 600; color: var(--gray-700); margin-top: 12px; }
.cp-empty-text { font-size: 13px; color: var(--gray-400); margin-top: 4px; }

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
  border: 1px solid var(--gray-200); border-left: 3px solid var(--gray-200);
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

/* Card pendiente de revisión (enviado UGR / en revisión UGR) */
.tl-card-pending {
  border-left: 4px solid #D97706;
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
