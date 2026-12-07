<template>
  <div class="consolidado-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">EDANs consolidados del municipio</h1>
        <p class="page-subtitle">Desde aquí revise, descargue o administre documentos</p>
      </div>
      <div class="header-actions">
        <button v-if="auth.idRol === 6" class="btn btn-secondary" @click="load">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 11-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div class="consolidado-aviso" role="note">
      <span class="aviso-icono">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>
      </span>
      <div>
        <b>Adjunta aquí los PDF firmados de cada EDAN.</b>
        <p>Haz clic en el EDAN y anexa sus documentos firmados.</p>
      </div>
    </div>

    <!-- ═══════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="qRapida" type="text" class="input" placeholder="Dpto, provincia, municipio, evento…" autocomplete="off"
              @focus="qAbierto = true; cargarGeo()" @blur="qAbierto = false" @input="qAbierto = true; qActIdx = -1" @keydown="tecladoRapido" />
            <ul v-if="qAbierto && sugerencias.length" class="fb-sug">
              <li v-for="(s, i) in sugerencias" :key="s.cat + '|' + s.val" :class="{ 'fb-act': i === qActIdx }" @mousedown.prevent="elegirSugg(s)" @mouseenter="qActIdx = i">
                <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                <span class="fb-txt"><template v-for="(p, pi) in partesRapida(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template><i v-if="s.sub" class="fb-sub">{{ s.sub }}</i></span>
              </li>
            </ul>
          </div>
        </div>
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
          <input type="date" v-model="filtroDesde" @change="programarRefetch" class="input" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" v-model="filtroHasta" @change="programarRefetch" class="input" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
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
        @click="toggleEstado(s.key)"
      >
        <span class="filtro-dot" :style="{ background: estadoColorDinamico(s.label) }"></span>
        {{ s.label }}
        <span class="filtro-count">{{ s.count }}</span>
      </button>
    </div>

    <div class="search-bar">
      <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input
        v-model="query"
        type="text"
        placeholder="Buscar código, municipio, departamento o tipo..."
        class="search-input"
      />
    </div>

    <!-- ═══════ SELECTOR DE VISTA (tarjetas / tabla) ═══════ -->
    <div v-if="!loading && !loadError && edanes.length" class="vista-bar">
      <div class="vista-toggle" role="group" aria-label="Selector de vista">
        <button
          type="button"
          class="vista-btn"
          :class="{ active: vista === 'tarjetas' }"
          @click="vista = 'tarjetas'"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
          Tarjetas
        </button>
        <button
          type="button"
          class="vista-btn"
          :class="{ active: vista === 'tabla' }"
          @click="vista = 'tabla'"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
          Tabla
        </button>
      </div>
      <div v-if="vista === 'tabla'" class="vista-acciones">
        <button type="button" class="btn btn-excel" :disabled="!filtered.length" @click="tablaRef?.descargarExcel?.()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Descargar Excel
        </button>
      </div>
    </div>

    <div v-if="loading" class="loading-area">
      <div class="loading-spinner" style="width: 36px; height: 36px"></div>
    </div>

    <div v-else-if="loadError" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      </div>
      <p class="empty-state-title">No se pudo cargar</p>
      <p class="empty-state-text">{{ loadError }}</p>
    </div>

    <div v-else-if="filtered.length === 0" class="empty-state">
      <div class="empty-state-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      </div>
      <p class="empty-state-title">{{ hayFiltrosActivos ? 'Sin resultados para los filtros' : (query.trim() ? 'Sin resultados para la búsqueda' : 'No hay EDANs en este municipio') }}</p>
      <p class="empty-state-text">{{ hayFiltrosActivos ? 'Ajuste los filtros para ver más resultados' : (query.trim() ? 'Intente con otro término' : 'Los EDANs consolidados aparecerán aquí') }}</p>
    </div>

    <EdanConsolidadoTabla
      ref="tablaRef"
      v-else-if="vista === 'tabla'"
      :edanes="filtered"
      :docs-por-edan="docsPorEdan"
      :nombre-estado="estadoNombre"
    />

    <div v-else class="cards-list">
      <div
        v-for="e in filtered"
        :key="e.idEdan"
        class="edan-card"
        @click="router.push(`/sinagersat/edanmunicipal/consolidado/${e.idEdan}`)"
      >
        <div class="card-row-top">
          <span class="estado-dot" :style="{ background: estadoColor(e) }"></span>
          <span class="card-tipo">{{ tipoEvento(e) || codigo(e) }}</span>
          <div class="card-aprob" @click.stop>
            <AprobacionMini
              :id-edan="Number(e.idEdan ?? e.id_edan)"
              :data="aprobPorEdan[Number(e.idEdan ?? e.id_edan)] ?? null"
            />
          </div>
          <button
            class="card-expand"
            :class="{ 'is-open': expandedId === e.idEdan }"
            :aria-label="expandedId === e.idEdan ? 'Cerrar lista de llenado' : 'Abrir lista de llenado'"
            :title="expandedId === e.idEdan ? 'Cerrar lista de llenado' : 'Abrir lista de llenado'"
            @click.stop="toggleExpand(e.idEdan)"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
        <div class="card-codigo">{{ codigo(e) }}</div>
        <div v-if="ubicacion(e)" class="card-row-meta">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span>{{ ubicacion(e) }}</span>
        </div>
        <div class="card-row-meta">
          <span class="meta-item" v-if="localidades(e) !== 0">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            {{ localidades(e) }} localidad{{ localidades(e) === 1 ? '' : 'es' }}
          </span>
          <span v-if="localidades(e) !== 0 && fechaLegible(e)" class="meta-sep">·</span>
          <span v-if="fechaLegible(e)" class="meta-item">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {{ fechaLegible(e) }}
          </span>
        </div>

        <div class="mini-status">
          <div class="status-chip" :class="{ done: alcaldeAsignado(e), warn: !alcaldeAsignado(e) }">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>{{ alcaldeAsignado(e) ? 'Alcalde asignado' : 'Alcalde pendiente' }}</span>
          </div>
          <div class="status-chip" :class="{ done: docsCompleto(e), warn: !docsCompleto(e) }">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
            <span>{{ docsContador(e) }}</span>
          </div>
          <span class="estado-badge" :style="{ background: estadoColor(e) }">{{ estadoNombre(e) }}</span>
        </div>

        <div v-if="expandedId === e.idEdan" class="fill-list">
          <p class="fill-list-title">Lista de llenado</p>

          <div class="fill-row" :class="alcaldeAsignado(e) ? 'is-done' : 'is-pending'">
            <span class="fill-check">
              <svg v-if="alcaldeAsignado(e)" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/></svg>
            </span>
            <div class="fill-info">
              <span class="fill-label">Asignación de alcalde</span>
              <span class="fill-state">{{ alcaldeAsignado(e) ? 'Completada' : 'Pendiente — asignar en el detalle' }}</span>
            </div>
          </div>

          <div class="fill-row" :class="docsCompleto(e) ? 'is-done' : 'is-pending'">
            <span class="fill-check">
              <svg v-if="docsCompleto(e)" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
              <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/></svg>
            </span>
            <div class="fill-info">
              <span class="fill-label">Documentos requeridos ({{ docsProgreso(e) }})</span>
              <span class="fill-state">{{ docsCompleto(e) ? 'Completados' : requeridosFaltantes(e) + ' pendiente(s)' }}</span>
            </div>
          </div>

          <div class="doc-checks">
            <div
              v-for="t in tiposRequeridos"
              :key="tVal(t)"
              class="doc-check-row"
              :class="{ done: tipoSubido(e, t) }"
            >
              <span class="doc-check-icon">
                <svg v-if="tipoSubido(e, t)" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/></svg>
              </span>
              <span class="doc-check-name">{{ tLabel(t) }}</span>
            </div>
            <div
              v-for="t in tiposOpcionales"
              :key="tVal(t)"
              class="doc-check-row opcional"
              :class="{ done: tipoSubido(e, t) }"
            >
              <span class="doc-check-icon">
                <svg v-if="tipoSubido(e, t)" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/></svg>
              </span>
              <span class="doc-check-name">{{ tLabel(t) }}</span>
              <span class="doc-check-note">opcional</span>
            </div>
          </div>

          <router-link class="fill-cta" :to="`/sinagersat/edanmunicipal/consolidado/${e.idEdan}`" @click.stop>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Ver y subir documentos
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { edanV2Service, type AprobacionesEdan } from '../api/edanV2'
import { repositorioService, soloEdan } from '../api/repositorio'
import { useEstadosEdan } from '../composables/useEstadosEdan'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { mergeScopeParams } from '../utils/scope'
import { parseFechaLocal, fechaEdanBruta, rangoUltimoAnio } from '../utils/fechas'
import AprobacionMini from '../components/edan/AprobacionMini.vue'
import EdanConsolidadoTabla from '../components/edan/EdanConsolidadoTabla.vue'

const router = useRouter()
const auth = useAuthStore()
const catalogos = useCatalogosStore()
const { color: estadoColorDinamico, cargar: cargarEstados, estados: estadosCatalog } = useEstadosEdan()

const edanes = ref<any[]>([])
const query = ref('')
const loading = ref(true)
const loadError = ref('')
const aprobPorEdan = ref<Record<number, AprobacionesEdan>>({})

const tipos = ref<any[]>([])
const docsPorEdan = ref<Record<number, any[]>>({})
const expandedId = ref<number | null>(null)

const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)
/* Regla de negocio: DESDE/HASTA siempre pre-marcados con 1 de enero del año
 * actual → hoy (igual que en la lista EDAN historical de consolidar). */
const filtroDesde = ref(rangoUltimoAnio().desde)
const filtroHasta = ref(rangoUltimoAnio().hasta)
const filtroEstado = ref<string>('todos')

/* ── Vista: tarjetas (default) o tabla con todas las columnas ── */
const vista = ref<'tarjetas' | 'tabla'>('tarjetas')
const tablaRef = ref<{ descargarExcel?: () => void } | null>(null)

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

const hayFiltrosActivos = computed(() =>
  filtroDepto.value != null || filtroProv.value != null || filtroMun.value != null ||
  filtroTipoEvento.value != null || filtroEstado.value !== 'todos' ||
  // El rango por defecto (1 ene gestión actual → hoy) va siempre pre-marcado:
  // solo cuenta como filtro activo si se desvió de ese default.
  filtroDesde.value !== rangoUltimoAnio().desde || filtroHasta.value !== rangoUltimoAnio().hasta
)

const DOCS_META = 7

function norm(s: any): string {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function tipoTexto(t: any): string {
  if (t == null) return ''
  if (typeof t === 'string') return t
  const sub = t?.tipo_documento ?? t?.tipoDocumento ?? t?.tipo
  if (sub && typeof sub === 'object') return String(sub?.nombre ?? sub?.tipo_documento ?? sub?.name ?? '')
  if (typeof sub === 'string') return sub
  return String(
    t?.tipo_nombre ?? t?.tipoNombre ?? t?.nombre ?? t?.nombreTipo ?? t?.descripcion ?? sub ?? ''
  )
}

function tVal(t: any): string {
  return String(t?.id ?? t?.id_tipo_documento ?? tipoTexto(t))
}

function tLabel(t: any): string {
  return String(t?.nombre ?? t?.tipo_documento ?? t?.descripcion ?? 'Tipo')
}

const tiposRequeridos = computed(() => tipos.value.filter((t) => norm(tipoTexto(t)) !== 'otros'))
const tiposOpcionales = computed(() => tipos.value.filter((t) => norm(tipoTexto(t)) === 'otros'))

function alcaldeAsignado(e: any): boolean {
  const id = e?.idUsuarioAlcalde ?? e?.id_usuario_alcalde ?? e?.usuarioAlcalde?.id ?? e?.usuario_alcalde?.id
  const nombre = e?.nombreAlcalde ?? e?.nombre_alcalde ?? e?.usuarioAlcalde?.nombre ?? e?.usuario_alcalde?.nombre
  return !!(id || nombre)
}

function docsDe(e: any): any[] {
  const id = Number(e?.idEdan ?? e?.id_edan)
  if (isFinite(id) && id > 0 && docsPorEdan.value[id]) return docsPorEdan.value[id]
  if (Array.isArray(e.documentos)) return e.documentos
  return []
}

function tiposSubidos(e: any): Set<string> {
  const set = new Set<string>()
  for (const d of docsDe(e)) {
    set.add(norm(tipoTexto(d.tipo_documento ?? d.tipoDocumento ?? d.tipo ?? d.nombreTipo)))
  }
  return set
}

function tipoSubido(e: any, t: any): boolean {
  const n = norm(tipoTexto(t))
  if (!n) return false
  return tiposSubidos(e).has(n)
}

function docsPresentes(e: any): number {
  return tiposRequeridos.value.filter((t) => tipoSubido(e, t)).length
}

function docsContador(e: any): string {
  return `Documentos ${docsDe(e).length}`
}

function docsProgreso(e: any): string {
  return `${docsPresentes(e)}/${DOCS_META}`
}

function docsCompleto(e: any): boolean {
  return docsPresentes(e) >= DOCS_META
}

function requeridosFaltantes(e: any): number {
  return Math.max(0, DOCS_META - docsPresentes(e))
}

function toggleExpand(id: number) {
  expandedId.value = expandedId.value === id ? null : id
}

function safeStr(v: any, fallback = ''): string {
  if (v == null) return fallback
  if (typeof v === 'string') return v
  if (typeof v === 'object' && v != null) return String(v.nombre ?? v.name ?? fallback)
  return String(v)
}

function estadoNombre(e: any): string {
  const s = e.estado
  if (s == null) {
    const ed = e.estadoEdan ?? e.estado_edan
    if (ed && typeof ed === 'object') {
      return estadosCatalog.value.find((x: any) => x.idEstado === Number(ed.idEstado ?? ed.id_estado))?.nombre
        || safeStr(ed.nombre, 'Sin estado')
    }
    return 'Sin estado'
  }
  if (typeof s === 'number') {
    return estadosCatalog.value.find((x: any) => x.idEstado === s)?.nombre || 'Sin estado'
  }
  if (typeof s === 'object') {
    const id = Number(s.id_estado ?? s.idEstado)
    if (Number.isFinite(id) && id > 0) {
      return estadosCatalog.value.find((x: any) => x.idEstado === id)?.nombre || safeStr(s.nombre ?? s.label, 'Sin estado')
    }
    return safeStr(s.nombre ?? s.label, 'Sin estado')
  }
  return s
}

function tipoEvento(e: any): string {
  return safeStr(e.tipoEvento?.nombre ?? e.tipoEventoNombre ?? e.tipoEvento?.name ?? '')
}

function codigo(e: any): string {
  return safeStr(e.codigoEdan ?? e.codigo_edan, 'Sin código')
}

function municipio(e: any): string {
  return safeStr(e.municipio?.nombre ?? e.municipioNombre ?? e.municipio?.name ?? '')
}

function departamento(e: any): string {
  return safeStr(
    e.departamento?.nombre ?? e.departamentoNombre ?? e.departamento?.name
      ?? e.municipio?.departamento?.nombre ?? e.provincia?.departamento?.nombre ?? ''
  )
}

function ubicacion(e: any): string {
  return [municipio(e), departamento(e)].filter(s => s.trim().length > 0).join(', ')
}

function localidades(e: any): number {
  const n = Number(e.totalLocalidades ?? e.num_localidades ?? e.localidades?.length ?? 0)
  return isFinite(n) ? n : 0
}

function estadoColor(e: any): string {
  const id = estadoId(e)
  if (id) return estadoColorDinamico(id)
  return estadoColorDinamico(estadoNombre(e))
}

function estadoId(e: any): number {
  const v = e.estado
  if (typeof v === 'number' && v > 0) return v
  const ed = e.estadoEdan ?? e.estado_edan
  const id = e.idEstado ?? e.id_estado ?? v?.idEstado ?? v?.id_estado ?? v?.id ?? ed?.idEstado ?? ed?.id_estado ?? ed?.id
  return Number.isFinite(Number(id)) && Number(id) > 0 ? Number(id) : 0
}

function formatFecha(fecha: string, hora?: string): string {
  let f = ''
  if (fecha) {
    const dt = parseFechaLocal(fecha)
    if (!isNaN(dt.getTime())) {
      f = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`
    } else {
      f = fecha
    }
  }
  let h = ''
  if (hora) {
    const t = String(hora).trim()
    if (/^\d{1,2}:\d{2}/.test(t)) h = t.slice(0, 5)
    else h = t
  }
  if (f && h) return `${f} ${h}`
  return f || h
}

function fechaLegible(e: any): string {
  // Fecha de negocio (evento > llenado > modificación) con fallback a fecha_llenado
  // cuando el EDAN no trae fecha_evento, para que la tarjeta siempre muestre fecha.
  return formatFecha(fechaEdanBruta(e), e.horaEvento ?? e.hora_evento ?? '')
}

/* ── Filtros (server-side vía GET /edan; el endpoint acepta geo/tipo/fechas/estado) ── */

let refetchTimer: ReturnType<typeof setTimeout> | null = null

function programarRefetch() {
  if (refetchTimer) clearTimeout(refetchTimer)
  refetchTimer = setTimeout(() => {
    refetchTimer = null
    load()
  }, 350)
}

function filtrosServer(): Record<string, any> {
  const p: Record<string, any> = {}
  if (alcanceGeo.value === 'nacional') {
    if (filtroDepto.value != null) p.id_departamento = filtroDepto.value
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  }
  if (alcanceGeo.value === 'departamento') {
    // Rol 9: siempre su departamento; provincia/municipio son opcionales.
    p.id_departamento = auth.idDepartamento
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  }
  if (filtroTipoEvento.value != null) p.id_tipo_evento = filtroTipoEvento.value
  if (filtroDesde.value) p.fecha_evento_desde = filtroDesde.value
  if (filtroHasta.value) p.fecha_evento_hasta = filtroHasta.value
  if (filtroEstado.value && filtroEstado.value !== 'todos') {
    const est = estadosCatalog.value.find((x: any) => norm(x.nombre) === filtroEstado.value)
    const id = Number(est?.idEstado ?? 0)
    if (id > 0) p.id_estado = id
  }
  return p
}

function toggleEstado(key: string) {
  filtroEstado.value = key
  programarRefetch()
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


/* B?squeda r?pida (sugerencias) */
const qRapida = ref('')
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() { if (todosMun.value.length || geoCargando) return; geoCargando = true; try { todosMun.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false } }
const todasProv = computed(() => { const m = new Map<number, any>(); for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(qRapida.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = alcanceGeo.value === 'municipio'; const esDepto = alcanceGeo.value === 'departamento'
  if (!esMunicipal) {
    if (!isLockedGeo.value) for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMun.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' ? '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
    for (const p of todasProv.value) { if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) }) }
  }
  for (const e of catalogos.tiposEvento) { if (norm(e.nombre).includes(n)) out.push({ cat: 'Evento', val: String(e.nombre), sub: '', aplicar: () => aplicarEventoRapido((e as any).id_tipo_evento ?? (e as any).id, e.nombre) }) }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2, Evento: 3 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (isLockedGeo.value) return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null; programarRefetch()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id; programarRefetch()
}
function aplicarEventoRapido(id: number, nombre: string) { filtroTipoEvento.value = id; qRapida.value = nombre; onTipoEventoChange() }
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; if (s.cat !== 'Evento') qRapida.value = s.val; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter') { ev.preventDefault(); elegirSugg(sugerencias.value[Math.max(0, qActIdx.value)]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(qRapida.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

function limpiarFiltros() {
  // En alcance departamento/municipio no se puede limpiar la geografía fija.
  filtroDepto.value = alcanceGeo.value === 'departamento' ? auth.idDepartamento : null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  // "Limpiar" restaura el rango por defecto (1 enero del año actual → hoy),
  // igual que en el historial de consolidar: los campos DESDE/HASTA nunca quedan vacíos.
  filtroDesde.value = rangoUltimoAnio().desde
  filtroHasta.value = rangoUltimoAnio().hasta
  filtroEstado.value = 'todos'
  qRapida.value = ''
  qAbierto.value = false
  programarRefetch()
}

const segments = computed(() => {
  const contadores = new Map<string, number>()
  for (const e of edanes.value) {
    const k = norm(estadoNombre(e)) || 'sin estado'
    contadores.set(k, (contadores.get(k) ?? 0) + 1)
  }
  const lista: Array<{ key: string; label: string; count: number }> = []
  const catalogados = new Set<string>()
  for (const est of estadosCatalog.value) {
    const k = norm(est.nombre)
    catalogados.add(k)
    const n = contadores.get(k)
    if (n != null) lista.push({ key: k, label: est.nombre, count: n })
  }
  for (const [k, n] of contadores) {
    if (!catalogados.has(k)) lista.push({ key: k, label: k, count: n })
  }
  lista.sort((a, b) => b.count - a.count)
  lista.unshift({ key: 'todos', label: 'Todos', count: edanes.value.length })
  return lista
})

const filtered = computed(() => {
  const q = norm(query.value)
  let lista = edanes.value
  if (filtroEstado.value && filtroEstado.value !== 'todos') {
    const k = filtroEstado.value
    lista = lista.filter((e) => (norm(estadoNombre(e)) || 'sin estado') === k)
  }
  if (q) {
    lista = lista.filter((e) => {
      const needle = norm([codigo(e), municipio(e), departamento(e), tipoEvento(e)].join(' '))
      return needle.includes(q)
    })
  }
  return lista
})

async function load() {
  loading.value = true
  loadError.value = ''
  if (alcanceGeo.value === 'municipio' && !auth.idMunicipio) {
    loadError.value = 'Su usuario no tiene un municipio asignado.'
    loading.value = false
    return
  }
  if (alcanceGeo.value === 'departamento' && !auth.idDepartamento) {
    loadError.value = 'Su usuario no tiene un departamento asignado.'
    loading.value = false
    return
  }
  try {
    const params = mergeScopeParams(filtrosServer())
    // GET /edan/detallado: mismos filtros/scope que GET /edan/ + items estilo
    // nuevo (cabecera con JSON recursivo, uuid_edan, num_localidades) y
    // localidades[] con las 14 secciones completas (modo detallado).
    edanes.value = await edanV2Service.listarEdanesDetallado({ ...params, modo: 'detallado' })
    cargarCatalogosYDocumentos()
  } catch (e: any) {
    loadError.value = e.response?.data?.detail || e.message || 'Error al cargar los EDANs del municipio.'
  } finally {
    loading.value = false
  }
}

async function cargarCatalogosYDocumentos() {
  try {
    tipos.value = await repositorioService.listarTipos()
  } catch {
    tipos.value = []
  }
  docsPorEdan.value = {}
  aprobPorEdan.value = {}
  const ids = edanes.value
    .map((e) => Number(e?.idEdan ?? e?.id_edan))
    .filter((id) => isFinite(id) && id > 0)
  const tasks = ids.map(async (id) => {
    try {
      const docs = (await repositorioService.listarDocumentosEdan(id)).filter(soloEdan)
      return { id, docs }
    } catch {
      return { id, docs: [] as any[] }
    }
  })
  const results = await Promise.allSettled(tasks)
  results.forEach((r) => {
    if (r.status === 'fulfilled') docsPorEdan.value[r.value.id] = r.value.docs
  })

  const aprobTasks = ids.map(async (id) => {
    try {
      const ap = await edanV2Service.getAprobaciones(id)
      return { id, ap }
    } catch {
      return null
    }
  })
  const aprobResults = await Promise.allSettled(aprobTasks)
  aprobResults.forEach((r) => {
    if (r.status === 'fulfilled' && r.value) {
      aprobPorEdan.value[r.value.id] = r.value.ap
    }
  })
}

onMounted(() => {
  cargarEstados()
  if (!catalogos.departamentos.length) catalogos.fetchDepartamentos()
  if (!catalogos.tiposEvento.length) catalogos.fetchCatalogs()
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    // Rol 9: deja el departamento fijo y cargado para que el selector muestre su nombre.
    filtroDepto.value = auth.idDepartamento
    catalogos.fetchProvincias(auth.idDepartamento)
  }
  load()
})

onUnmounted(() => {
  if (refetchTimer) {
    clearTimeout(refetchTimer)
    refetchTimer = null
  }
})
</script>

<style scoped>
.consolidado-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.consolidado-aviso {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 14px 16px;
  margin-bottom: 16px;
  border: 1px solid rgba(234, 88, 12, 0.35);
  border-left: 4px solid #ea580c;
  background: rgba(255, 247, 237, 0.9);
  border-radius: 10px;
  color: var(--gray-800, #1f2937);
}
.consolidado-aviso .aviso-icono {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  background: #ea580c;
  color: #fff;
}
.consolidado-aviso b { font-size: 13.5px; }
.consolidado-aviso p { font-size: 12.5px; line-height: 1.5; color: var(--gray-600, #4b5563); margin: 3px 0 0; }

.search-bar {
  position: relative;
  margin-bottom: 16px;
}
.search-bar .search-icon {
  position: absolute;
  left: 13px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--gray-400);
  transition: color 0.15s;
}
.search-bar:focus-within .search-icon {
  color: var(--primary);
}
.search-input {
  width: 100%;
  padding: 10px 14px 10px 40px;
  font-size: 14px;
  font-family: inherit;
  border: 1.5px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
  color: var(--gray-900);
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.search-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(26,54,93,0.08); }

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

.filtro-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.filtro-item.active .filtro-count { background: rgba(255, 255, 255, 0.18); color: #fff; }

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


/* B?squeda r?pida */
.filtro-buscador { min-width: 240px; flex: 1.4; position: relative; }
.fb-wrap { position: relative; }
.fb-sug { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40; background: #fff; border: 1px solid #d1d5db; border-radius: 8px; box-shadow: 0 8px 18px rgba(15,23,42,.12); max-height: 280px; overflow-y: auto; list-style: none; margin: 0; padding: 4px 0; }
.fb-sug li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; font-size: 13px; }
.fb-sug li:hover, .fb-sug li.fb-act { background: #f0f9ff; }
.fb-cat { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; padding: 2px 6px; border-radius: 4px; background: #e5e7eb; color: #374151; white-space: nowrap; flex-shrink: 0; }
.fb-cat[data-cat="departamento"] { background: #dbeafe; color: #1d4ed8; }
.fb-cat[data-cat="provincia"] { background: #ede9fe; color: #6d28d9; }
.fb-cat[data-cat="municipio"] { background: #dcfce7; color: #166534; }
.fb-cat[data-cat="evento"] { background: #ffedd5; color: #c2410c; }
.fb-txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-hit { color: #0f766e; }
.fb-sub { margin-left: 6px; color: #6b7280; font-style: normal; font-size: 11px; }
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

.loading-area { display: flex; justify-content: center; padding: 60px 0; }

.empty-state {
  text-align: center;
  padding: 60px 16px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-lg);
}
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
.edan-card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--primary-200);
  transform: translateY(-1px);
}
.edan-card:active {
  transform: translateY(0);
  box-shadow: var(--shadow-sm);
}

.card-row-top { display: flex; align-items: flex-start; gap: 10px; }
.estado-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(255,255,255,0.8);
}
.estado-badge {
  flex-shrink: 0;
  padding: 3px 9px;
  border-radius: 999px;
  color: #fff;
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
  line-height: 1.2;
}
.card-tipo {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--gray-900);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.card-expand {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--radius);
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
}
.card-expand:hover { color: var(--primary); background: var(--gray-50); }
.card-expand svg { transition: transform 0.15s; }
.card-expand.is-open svg { transform: rotate(90deg); }

.card-codigo {
  padding-left: 20px;
  margin-top: 4px;
  font-size: 12px;
  font-weight: 500;
  color: var(--gray-500);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-row-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-left: 20px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--gray-500);
  min-width: 0;
}
.card-row-meta svg { flex-shrink: 0; opacity: 0.7; }
.card-row-meta span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta-item { display: inline-flex; align-items: center; gap: 4px; }
.meta-sep { color: var(--gray-300); }

.mini-status {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 0 0 20px;
  margin-top: 8px;
  border-top: 1px dashed var(--gray-100);
}
.mini-status .estado-badge {
  margin-left: auto;
}
.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--gray-400);
  transition: color 0.15s;
}
.status-chip svg { flex-shrink: 0; }
.status-chip.done { color: #16a34a; }
.status-chip.warn { color: #dc2626; }

.card-aprob {
  flex: 0 1 auto;
  min-width: 0;
  display: flex;
  justify-content: flex-end;
}

.fill-list {
  margin-top: 12px;
  padding: 12px 0 0 20px;
  border-top: 1px solid var(--gray-100);
  cursor: default;
}
.fill-list-title {
  margin: 0 0 8px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--gray-400);
}
.fill-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 0;
}
.fill-check { display: inline-flex; margin-top: 1px; }
.fill-row.is-done .fill-check { color: #16a34a; }
.fill-row.is-pending .fill-check { color: var(--gray-300); }
.fill-info { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.fill-label { font-size: 12px; font-weight: 600; color: var(--gray-800); }
.fill-row.is-pending .fill-label { color: var(--gray-600); }
.fill-state { font-size: 11px; color: var(--gray-400); }

.doc-checks {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin: 4px 0 10px 23px;
}
.doc-check-row {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--gray-500);
}
.doc-check-icon { display: inline-flex; color: var(--gray-300); }
.doc-check-row.done .doc-check-icon { color: #16a34a; }
.doc-check-row.done .doc-check-name { color: var(--gray-600); }
.doc-check-row.opcional .doc-check-name { color: var(--gray-400); }
.doc-check-note {
  margin-left: auto;
  font-size: 10px;
  font-weight: 600;
  color: var(--gray-300);
}
.fill-cta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 2px 0 0 23px;
  font-size: 12px;
  font-weight: 600;
  color: var(--primary);
  cursor: pointer;
}
.fill-cta:hover { text-decoration: underline; }

/* ═══════ SELECTOR DE VISTA + TABLA ═══════ */
.vista-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}
.vista-toggle {
  display: inline-flex;
  gap: 4px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 4px;
  box-shadow: var(--shadow-sm);
}
.vista-btn {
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
}
.vista-btn:hover { color: var(--gray-700); background: var(--gray-50); }
.vista-btn.active { background: var(--gray-800); color: #fff; }
.vista-acciones { display: flex; align-items: center; gap: 8px; }

.btn-excel {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid #bbf7d0;
  border-radius: var(--radius);
  background: #f0fdf4;
  color: #15803d;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: var(--transition);
}
.btn-excel:hover:not(:disabled) { background: #dcfce7; border-color: #15803d; }
.btn-excel:disabled { opacity: 0.45; cursor: not-allowed; }

.tabla-wrap {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}
.tabla-scroll { overflow: auto; max-height: 640px; }
.tabla-edan { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.tabla-edan thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f8fafc;
  border-bottom: 2px solid var(--gray-200);
  padding: 9px 12px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--gray-500);
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}
.tabla-edan thead th:hover { color: var(--primary); background: #eff6ff; }
.tabla-edan thead th.th-ord { color: var(--primary); }
.ord-flecha { font-size: 9px; }
.tabla-edan tbody td {
  padding: 8px 12px;
  border-bottom: 1px solid #f1f5f9;
  color: var(--gray-800);
  white-space: nowrap;
}
.tabla-edan tbody tr { cursor: default; }
.tabla-edan tbody tr:hover { background: #f8fafc; }

/* Encabezado en dos niveles (grupos del PDF + columnas) */
.tabla-edan thead tr.grupo-row th {
  top: 0;
  z-index: 4;
  background: var(--gray-800, #1f2937);
  color: #fff;
  text-align: center;
  padding: 5px 10px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  border-right: 1px solid rgba(255, 255, 255, 0.18);
  border-bottom: 1px solid rgba(255, 255, 255, 0.25);
  cursor: default;
}
.tabla-edan thead tr.grupo-row th:hover { color: #fff; background: var(--gray-800, #1f2937); }
.tabla-edan thead tr.cols-row th { top: 26px; }
.tabla-edan thead th.th-num { text-align: right; }
.tabla-edan tbody td.td-num { text-align: right; font-variant-numeric: tabular-nums; }
.tabla-edan th.sticky-col { left: 0; z-index: 5; }
.tabla-edan td.sticky-col {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--white);
  font-weight: 600;
  box-shadow: 1px 0 0 var(--gray-200);
}
.tabla-edan tbody tr:hover td.sticky-col { background: #f8fafc; }

/* pestañas de secciones 1:N */
.tabs-bar {
  display: flex;
  flex-wrap: nowrap;
  gap: 2px;
  padding: 8px 10px 0;
  border-bottom: 2px solid var(--gray-200);
  background: #f8fafc;
  overflow-x: auto;
  scrollbar-width: thin;
}
.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 8px 13px;
  border: 1px solid transparent;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  background: transparent;
  color: var(--gray-500);
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
  margin-bottom: -2px;
}
.tab-btn:hover { color: var(--gray-800); background: #eef2f7; }
.tab-btn.active {
  background: var(--white);
  color: var(--primary);
  border-color: var(--gray-200);
  box-shadow: inset 0 2px 0 var(--primary);
}
.tab-n {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--gray-200);
  color: var(--gray-600);
}
.tab-btn.active .tab-n { background: var(--primary); color: #fff; }
.tabla-edan thead tr.cols-row.solo th { top: 0; }
.tabla-pie {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 16px;
  border-top: 1px solid var(--gray-200);
  background: #f8fafc;
}
.pie-rango { font-size: 12px; color: var(--gray-500); font-weight: 500; }
.pag { display: flex; align-items: center; gap: 6px; }
.pag-tam {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gray-500);
}
.pag-select {
  padding: 4px 6px;
  border: 1px solid var(--gray-200);
  border-radius: 6px;
  font-size: 12px;
  background: var(--white);
  color: var(--gray-700);
  cursor: pointer;
}
.tpg {
  width: 28px; height: 28px;
  border: 1px solid var(--gray-200);
  border-radius: 7px;
  background: var(--white);
  cursor: pointer;
  font-size: 13px;
  color: var(--gray-600);
}
.tpg:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.tpg:disabled { opacity: 0.4; cursor: not-allowed; }
.tpg-info { font-size: 12px; font-weight: 700; color: var(--gray-700); padding: 0 6px; }
</style>