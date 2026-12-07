<template>
  <div class="documentos-view">
    <header class="doc-header">
      <div>
        <h2>Repositorio de Documentos</h2>
        <p class="sub">Aquí encontrarás los documentos anexados como respaldo a cada EDAN; este repositorio preserva el acervo documental de tu municipio.</p>
      </div>
      <button class="btn btn-ghost btn-sm" @click="cargar">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 11-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
        Actualizar
      </button>
    </header>

    <!-- ═══════ FILTROS GEOGRAFÍA / FECHAS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="qRapida" type="text" class="input" placeholder="Dpto, provincia, municipio…" autocomplete="off"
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
        <div class="filtro-group" v-else>
          <label>{{ alcanceGeo === 'departamento' ? 'Departamento' : 'Municipio' }}</label>
          <input type="text" class="input" :value="alcanceGeo === 'departamento' ? (auth.departamentoNombre ?? '') : (auth.municipioNombre ?? '')" disabled />
        </div>
        <div class="filtro-group filtro-tipo">
          <label>Tipo de documento</label>
          <select v-model="filtroTipo" class="input">
            <option :value="null">Todos ({{ statsTipo[0]?.count ?? 0 }})</option>
            <option v-for="s in statsTipo.slice(1)" :key="s.key" :value="s.key">{{ s.label }} ({{ s.count }})</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Desde</label>
          <input type="date" v-model="filtroDesde" @change="aplicarFiltros" class="input" />
        </div>
        <div class="filtro-group">
          <label>Hasta</label>
          <input type="date" v-model="filtroHasta" @change="aplicarFiltros" class="input" />
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <div class="filters">
      <div class="search-box">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busqueda" type="text" placeholder="Buscar documento..." class="search-input" />
      </div>
      <div class="chip-filters">
        <span class="view-toggle-label">Ver</span>
        <button class="view-toggle-btn" :class="{ active: !agruparEdan }" @click="agruparEdan = false">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
          Lista
        </button>
        <button class="view-toggle-btn" :class="{ active: agruparEdan }" @click="agruparEdan = true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/><line x1="12" y1="11" x2="12" y2="17"/><polyline points="9 14 12 17 15 14"/></svg>
          Agrupar por EDAN
        </button>
      </div>
    </div>

    <div v-if="aviso" class="aviso-flotante">{{ aviso }}</div>
    <div v-if="cargando" class="loading-area"><div class="spinner"></div></div>

    <div v-else-if="error" class="error-msg">{{ error }}</div>

    <div v-else-if="documentosFiltrados.length === 0" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      <p>No se encontraron documentos</p>
    </div>

    <div v-else class="edan-groups">
      <div v-for="g in gruposEdan" :key="g.key" class="edan-group">
        <div v-if="agruparEdan" class="edan-group-head">
          <span class="edan-group-code">{{ g.codigo }}</span>
          <span class="edan-group-count">{{ g.items.length }} documento{{ g.items.length === 1 ? '' : 's' }}</span>
        </div>
        <div class="docs-grid">
          <div v-for="d in g.items" :key="d.idDocumento || d.id_documento" class="doc-card">
            <div class="doc-card-top">
                <span class="doc-type-badge">{{ tipoNombre(d) }}</span>
                <span v-if="firmaBadge(d).clase === 'sig-ok'" class="doc-sig" :class="firmaBadge(d).clase" :title="firmaBadge(d).tooltip">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                  {{ firmaBadge(d).label }}
                </span>
              </div>
            <div class="doc-info-list">
              <div class="doc-info-row">
                <span class="doc-info-label">Nombre documento:</span>
                <h4 class="doc-title">{{ d.nombreDocumento || d.nombre_documento || 'Sin nombre' }}</h4>
              </div>
              <div class="doc-info-row">
                <span class="doc-info-label">Relacionado con EDAN:</span>
                <span class="doc-edan-tag">{{ etiquetaEdan(d) }}</span>
              </div>
              <div class="doc-info-row">
                <span class="doc-info-label">Fecha de subida:</span>
                <span class="doc-date">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  {{ fechaMostrada(d) }}
                </span>
              </div>
            </div>
            <p v-if="d.observaciones" class="doc-obs">{{ d.observaciones }}</p>
            <div class="doc-actions">
              <button class="btn btn-ghost btn-sm" @click="verDocumento(d)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                Ver
              </button>
              <button class="btn btn-ghost btn-sm" @click="descargarDocumento(d)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Descargar
              </button>
              <button v-if="firmaBadge(d).clase === 'sig-ok'" class="btn btn-ghost btn-sm" @click="verFirma(d)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                Ver firma
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal información de la firma digital -->
    <div v-if="firmaInfo" class="modal-overlay" @click.self="firmaInfo = null">
      <div class="modal-firma">
        <div class="modal-firma-header">
          <h3>Información de la firma digital</h3>
          <button class="modal-close" @click="firmaInfo = null" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-firma-body">
          <p class="firma-doc-name">{{ nombreFirmaDoc }}</p>
          <div class="firma-resumen">
            <span class="firma-chip" :class="firmaOk ? 'ok' : 'bad'">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path v-if="firmaOk" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path v-if="firmaOk" d="m9 12 2 2 4-4"/><circle v-if="!firmaOk" cx="12" cy="12" r="10"/><line v-if="!firmaOk" x1="12" y1="8" x2="12" y2="12"/><line v-if="!firmaOk" x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {{ firmaOk ? 'Firma válida' : 'Revisar firma' }}
            </span>
            <span class="firma-meta">Firmas detectadas: {{ firmaCantidad }}</span>
            <span v-if="firmaFechaValidacion" class="firma-meta">Validado: {{ firmaFechaValidacion }}</span>
          </div>
          <p v-if="firmaMensaje" class="firma-mensaje">{{ firmaMensaje }}</p>
          <div v-if="firmaHash" class="firma-hash">
            <span class="fl">Hash del documento</span>
            <code>{{ firmaHash }}</code>
          </div>

          <div v-if="!firmasDetalle.length" class="firma-sin-firmas">No hay información detallada de firmas registrada.</div>
          <div v-for="(f, i) in firmasDetalle" :key="i" class="firma-card">
            <div class="firma-card-head">
              <span class="firma-idx">Firma {{ i + 1 }}</span>
              <span class="firma-estado" :class="firmaValida(f) ? 'ok' : 'bad'">{{ firmaValida(f) ? 'Válida' : 'Rechazada' }}</span>
            </div>
            <div class="firma-grid">
              <div class="firma-item"><span class="fl">Firmante</span><span class="fv">{{ f.certificado?.nombreSignatario || f.certificado?.nombre || '—' }}</span></div>
              <div class="firma-item"><span class="fl">CI / NIT</span><span class="fv">{{ f.certificado?.ciSignatario || f.certificado?.ci || f.certificado?.nitSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="fl">Cargo</span><span class="fv">{{ f.certificado?.cargoSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="fl">Organización</span><span class="fv">{{ f.certificado?.organizacionSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="fl">Correo electrónico</span><span class="fv">{{ f.certificado?.correoElectronicoSignatario || f.certificado?.emailSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="fl">Fecha de firma</span><span class="fv">{{ f.fechaFirma ? formatearFechaFirma(f.fechaFirma) : '—' }}</span></div>
            </div>
            <div class="firma-checks">
              <span :class="checkClase(f.noModificado)">No modificado</span>
              <span :class="checkClase(f.cadenaConfianza)">Cadena de confianza</span>
              <span :class="checkClase(f.firmadoDuranteVigencia)">Firmado en vigencia</span>
              <span :class="checkClase(f.timeStamp)">Sello de tiempo</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { repositorioService, parseResultadoFirma, type RepositorioDoc } from '../api/repositorio'
import { edanV2Service } from '../api/edanV2'
import { formatearFechaFirma } from '../api/firmaDigital'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'

interface BadgeFirma { clase: 'sig-ok' | 'sig-none'; label: string; tooltip: string }

function firmaBadge(d: RepositorioDoc): BadgeFirma {
  const rf = parseResultadoFirma(d.resultado_firma ?? d.resultadoFirma)
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? rf?.cantidad_firmas ?? 0)
  const tiene = d.tiene_firma_digital === true || d.tieneFirmaDigital === true || n > 0
  const fecha = d.fecha_validacion_firma || d.fechaValidacionFirma
  const fechaTxt = fecha
    ? ' · Validado ' + new Date(fecha).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : ''

  if (tiene) {
    const total = Math.max(n, 1)
    return {
      clase: 'sig-ok',
      label: `Firmado · ${total} ${total === 1 ? 'firma' : 'firmas'}`,
      tooltip: (rf?.mensaje || `Documento con firma digital válida (${total} ${total === 1 ? 'firma' : 'firmas'})`) + fechaTxt,
    }
  }
  return {
    clase: 'sig-none',
    label: 'Sin firma',
    tooltip: (rf?.mensaje || 'Sin registro de validación de firma') + fechaTxt,
  }
}

const documentos = ref<RepositorioDoc[]>([])
const tipos = ref<any[]>([])
const cargando = ref(true)
const error = ref('')
const busqueda = ref('')
const filtroTipo = ref<number | string | null>(null)
const agruparEdan = ref(false)
const mapaCodigos = ref<Record<string | number, string>>({})
const aviso = ref('')
let avisoTimer: ReturnType<typeof setTimeout> | null = null

const auth = useAuthStore()
const catalogos = useCatalogosStore()

const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroDesde = ref('')
const filtroHasta = ref('')

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

let debounceFiltros: ReturnType<typeof setTimeout> | null = null

const firmaInfo = ref<RepositorioDoc | null>(null)

function verFirma(d: RepositorioDoc) { firmaInfo.value = d }

const firmaResumen = computed(() => {
  const d = firmaInfo.value
  if (!d) return null
  return parseResultadoFirma(d.resultado_firma ?? d.resultadoFirma)
})
const firmaOk = computed(() => {
  const rf = firmaResumen.value
  if (!rf) return false
  return rf.finalizado !== false && rf.tipoRespuesta === 'Exito'
})
const firmaCantidad = computed(() => {
  const d = firmaInfo.value
  if (!d) return 0
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? firmaResumen.value?.cantidad_firmas)
  if (Number.isFinite(n) && n > 0) return n
  return Array.isArray(firmaResumen.value?.firmas) ? firmaResumen.value.firmas.length : 0
})
const firmaMensaje = computed(() => firmaResumen.value?.mensaje || '')
const firmaHash = computed(() => firmaResumen.value?.codigoHash || '')
const firmaFechaValidacion = computed(() => {
  const d = firmaInfo.value
  const f = d?.fecha_validacion_firma ?? d?.fechaValidacionFirma
  return f ? formatoFechaHora(String(f)) : ''
})
const nombreFirmaDoc = computed(() => {
  const d = firmaInfo.value
  return d ? (d.nombreDocumento || d.nombre_documento || 'Documento') : ''
})
const firmasDetalle = computed<any[]>(() => {
  const rf = firmaResumen.value
  return Array.isArray(rf?.firmas) ? rf.firmas : []
})

function firmaValida(f: any): boolean {
  return Boolean(f?.noModificado && f?.cadenaConfianza)
}

function checkClase(valor: boolean | undefined): string {
  if (valor === undefined) return 'na'
  return valor ? 'ok' : 'bad'
}

function mostrarAviso(mensaje: string) {
  aviso.value = mensaje
  if (avisoTimer) clearTimeout(avisoTimer)
  avisoTimer = setTimeout(() => { aviso.value = '' }, 5000)
}

const documentosFiltrados = computed(() => {
  let lista = documentos.value
  if (filtroTipo.value !== null) {
    lista = lista.filter(d => {
      const tid = typeof d.tipo_documento === 'object' ? d.tipo_documento?.id : d.tipoDocumento?.id ?? d.tipo_documento
      return String(tid) === String(filtroTipo.value)
    })
  }
  if (busqueda.value.trim()) {
    const q = busqueda.value.toLowerCase()
    lista = lista.filter(d => {
      const nombre = (d.nombreDocumento || d.nombre_documento || '').toLowerCase()
      return nombre.includes(q)
    })
  }
  return lista
})

interface GrupoEdan { key: string; codigo: string; items: RepositorioDoc[] }

function tipoDocId(d: RepositorioDoc): number | string | null {
  const tid = typeof d.tipo_documento === 'object' ? d.tipo_documento?.id : d.tipoDocumento?.id ?? d.tipo_documento
  return tid === null || tid === undefined || tid === '' ? null : tid
}

/** Barra segmentada de tipos de documento (espejo del filtro de estados en historial/consolidado). */
const statsTipo = computed(() => {
  const base = documentos.value
  const items: Array<{ key: string | number; label: string; count: number }> = [
    { key: 'todos', label: 'Todos', count: base.length }
  ]
  for (const t of tipos.value) {
    const id = t?.id_tipo_documento ?? t?.id
    if (id === null || id === undefined) continue
    const count = base.filter((d) => String(tipoDocId(d)) === String(id)).length
    items.push({ key: id, label: String(t?.nombre ?? 'Tipo'), count })
  }
  return items
})

function idEdanDe(d: RepositorioDoc): number | string | null {
  const id = d.id_edan ?? d.idEdan
  if (id === null || id === undefined || id === '') return null
  return Number(id) || String(id)
}

function codigoDe(d: RepositorioDoc): string | null {
  const propio = d.codigo_edan ?? d.codigoEdan
  if (propio) return String(propio)
  const id = idEdanDe(d)
  if (id === null) return null
  const c = mapaCodigos.value[id]
  return c ? String(c) : null
}

function etiquetaEdan(d: RepositorioDoc): string {
  const c = codigoDe(d)
  if (c) return c
  const id = idEdanDe(d)
  if (id !== null) return 'EDAN #' + id
  return 'Sin EDAN'
}

const gruposEdan = computed<GrupoEdan[]>(() => {
  if (!agruparEdan.value) {
    return [{ key: 'plana', codigo: '', items: [...documentosFiltrados.value] }]
  }
  const map = new Map<string, GrupoEdan>()
  for (const d of documentosFiltrados.value) {
    const id = idEdanDe(d)
    const key = id === null ? 'sin-edan' : String(id)
    if (!map.has(key)) {
      map.set(key, {
        key,
        codigo: id === null ? 'Sin EDAN vinculado' : codigoDe(d) || 'EDAN #' + id,
        items: []
      })
    }
    map.get(key)!.items.push(d)
  }
  const grupos = Array.from(map.values())
  grupos.sort((a, b) => {
    const sinA = a.key === 'sin-edan' ? 1 : 0
    const sinB = b.key === 'sin-edan' ? 1 : 0
    if (sinA !== sinB) return sinA - sinB
    return a.codigo.localeCompare(b.codigo, undefined, { numeric: true })
  })
  for (const g of grupos) {
    g.items.sort((a, b) => {
      const fa = String(a.fecha_documento || a.fechaDocumento || '')
      const fb = String(b.fecha_documento || b.fechaDocumento || '')
      return fb.localeCompare(fa)
    })
  }
  return grupos
})

function tipoNombre(d: RepositorioDoc): string {
  if (d.tipo_nombre) return String(d.tipo_nombre)
  const td = d.tipo_documento || d.tipoDocumento
  if (td && typeof td === 'object') return td.nombre || 'Documento'
  if (typeof td === 'string') return td
  const idTipo = d.id_tipo_documento ?? d.idTipoDocumento
  if (typeof idTipo === 'number') {
    const encontrado = tipos.value.find((t: any) => (t.id_tipo_documento ?? t.id) === idTipo)
    return encontrado?.nombre || 'Tipo ' + idTipo
  }
  return 'Sin tipo'
}

function formatoFechaHora(fecha?: string): string {
  if (!fecha) return ''
  try {
    const dt = new Date(fecha)
    if (Number.isNaN(dt.getTime())) return fecha
    return dt.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' ' + dt.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
  } catch { return fecha }
}

function fechaMostrada(d: RepositorioDoc): string {
  const subida = d.fecha_subida ?? d.fechaSubida
  if (subida) return formatoFechaHora(String(subida))
  const doc = d.fecha_documento || d.fechaDocumento
  if (doc) return formatoFechaHora(String(doc))
  return '—'
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const [docs, t, reportes] = await Promise.all([
      repositorioService.filtrarDocumentos(paramsFiltros()),
      repositorioService.listarTipos(),
      edanV2Service.misReportes().catch(() => [])
    ])
    documentos.value = docs
    tipos.value = t.sort((a: any, b: any) => (a.nombre || '').localeCompare(b.nombre || ''))
    mapaCodigos.value = {}
    for (const r of Array.isArray(reportes) ? reportes : []) {
      const id = r?.idEdan ?? r?.id_edan
      if (id !== null && id !== undefined) {
        const c = r?.codigoEdan ?? r?.codigo_edan
        if (c) mapaCodigos.value[id] = String(c)
      }
    }
  } catch (e: any) {
    error.value = 'Error al cargar los documentos: ' + (e?.message || e)
  } finally {
    cargando.value = false
  }
}

function paramsFiltros(): Record<string, any> {
  const p: Record<string, any> = {}
  if (!isLockedGeo.value) {
    if (filtroDepto.value != null) p.idDepartamento = filtroDepto.value
    if (filtroProv.value != null) p.idProvincia = filtroProv.value
    if (filtroMun.value != null) p.idMunicipio = filtroMun.value
  }
  if (filtroDesde.value) p.fechaDesde = filtroDesde.value
  if (filtroHasta.value) p.fechaHasta = filtroHasta.value
  return p
}

function aplicarFiltros() {
  if (debounceFiltros) clearTimeout(debounceFiltros)
  debounceFiltros = setTimeout(() => { cargar() }, 350)
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  aplicarFiltros()
}

async function onProvChange() {
  filtroMun.value = null
  if (filtroProv.value && filtroDepto.value) await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
  aplicarFiltros()
}

function onMunChange() {
  aplicarFiltros()
}


/* B?squeda r?pida (sugerencias geo) */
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
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (isLockedGeo.value) return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null; aplicarFiltros()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id; aplicarFiltros()
}
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; qRapida.value = s.val; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter') { ev.preventDefault(); elegirSugg(sugerencias.value[Math.max(0, qActIdx.value)]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(qRapida.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

function clearFiltros() {
  filtroDepto.value = null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipo.value = null
  filtroDesde.value = ''
  filtroHasta.value = ''
  qRapida.value = ''
  qAbierto.value = false
  aplicarFiltros()
}

async function verDocumento(d: RepositorioDoc) {
  const id = Number(d.idDocumento ?? d.id_documento)
  if (!id) return
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch (e: any) {
    mostrarAviso('No se pudo abrir el documento: ' + (e?.message || e))
  }
}

async function descargarDocumento(d: RepositorioDoc) {
  const id = Number(d.idDocumento ?? d.id_documento)
  if (!id) return
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = (d.nombreDocumento || d.nombre_documento || 'documento') + '.pdf'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (e: any) {
    mostrarAviso('No se pudo descargar el documento: ' + (e?.message || e))
  }
}

onMounted(async () => {
  if (!isLockedGeo.value && !catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  await cargar()
})
</script>

<style scoped>
.documentos-view {
  display: flex;
  flex-direction: column; padding: 24px;
  width: 100%;
}

.doc-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24px; flex-wrap: wrap; gap: 12px; }
.doc-header h2 { font-size: 22px; font-weight: 800; color: var(--primary-dark); }
.doc-header .sub { font-size: 13px; color: var(--gray-500); margin-top: 4px; }

.filters { display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; }

/* ═══════ FILTROS CARD (GEOGRAFÍA / FECHAS) ═══════ */

.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 14px 20px;
  margin-bottom: 16px;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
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
  border-radius: 8px;
  font-size: 13px;
  background: var(--white);
  color: var(--gray-800);
  transition: border-color 0.2s;
}

.filtro-group .input:focus {
  border-color: var(--primary-light);
  outline: none;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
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
.search-box { display: flex; align-items: center; gap: 8px; background: white; border: 1.5px solid var(--gray-200); border-radius: 10px; padding: 8px 14px; }
.search-box:focus-within { border-color: var(--primary-light); box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
.search-input { border: none; outline: none; font-size: 14px; font-family: inherit; flex: 1; background: transparent; }
.chip-filters { display: flex; gap: 8px; flex-wrap: wrap; }

.view-toggle-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--gray-400); padding: 4px 8px; }
.view-toggle-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border: none; border-radius: 9px; background: transparent; font-size: 12px; font-weight: 600; color: var(--gray-500); cursor: pointer; transition: all 0.15s; }
.view-toggle-btn svg { opacity: 0.7; }
.view-toggle-btn:hover { color: var(--gray-700); background: var(--gray-100); }
.view-toggle-btn.active { background: var(--primary); color: white; box-shadow: 0 1px 3px rgba(37,99,235,0.35); }
.view-toggle-btn.active svg { opacity: 1; }
.view-toggle-btn.active:hover { background: var(--primary); color: white; }

.filtro-tipo {
  flex: 1.6;
  min-width: 240px;
}

.loading-area { display: flex; justify-content: center; padding: 60px; }
.spinner { width: 32px; height: 32px; border: 3px solid var(--gray-200); border-top-color: var(--primary-light); border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.error-msg { padding: 14px 18px; background: rgba(220,38,38,0.08); border: 1px solid rgba(220,38,38,0.25); border-radius: 10px; color: var(--danger); font-size: 13px; }

.aviso-flotante {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 2000;
  max-width: 380px;
  padding: 12px 16px;
  background: var(--gray-900);
  color: #fff;
  border-radius: 10px;
  font-size: 13px;
  box-shadow: 0 6px 18px rgba(0,0,0,0.2);
}

.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; text-align: center; }
.empty-state p { font-size: 14px; color: var(--gray-400); margin-top: 12px; }

.docs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }

.edan-groups { display: flex; flex-direction: column; gap: 28px; }
.edan-group-head { display: flex; align-items: center; gap: 10px; padding: 8px 14px; background: var(--primary-50); border: 1px solid var(--primary-200); border-radius: 10px; margin-bottom: 12px; }
.edan-group-code { font-size: 13px; font-weight: 800; color: var(--primary-dark); letter-spacing: 0.02em; }
.edan-group-count { font-size: 11px; font-weight: 600; color: var(--primary); margin-left: auto; }

.doc-title { font-size: 14px; font-weight: 700; color: var(--gray-900); line-height: 1.3; }
.doc-info-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
.doc-info-row { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex-wrap: wrap; }
.doc-info-label { flex-shrink: 0; font-size: 11px; font-weight: 600; color: var(--gray-400); }
.doc-info-row .doc-title { flex: 1; min-width: 0; }
.doc-edan-tag { display: inline-flex; align-items: center; padding: 3px 8px; border-radius: 6px; background: var(--gray-100); color: var(--gray-600); font-size: 11px; font-weight: 600; letter-spacing: 0.02em; }
.doc-date { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--gray-400); }
.doc-sig { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; white-space: nowrap; }
.doc-sig.sig-ok { background: var(--success-light); color: var(--success); }
.doc-sig.sig-none { background: var(--gray-100); color: var(--gray-500); }

.doc-card { background: white; border: 1px solid var(--gray-200); border-radius: 12px; padding: 18px; transition: box-shadow 0.15s; }
.doc-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
.doc-card-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 12px; }
.doc-type-badge { font-size: 10px; font-weight: 700; padding: 3px 10px; border-radius: 6px; background: var(--primary-50); color: var(--primary); }
.doc-obs { font-size: 12px; color: var(--gray-500); line-height: 1.4; margin-bottom: 10px; font-style: italic; }
.doc-actions { display: flex; gap: 8px; padding-top: 12px; border-top: 1px solid var(--gray-100); }

.modal-overlay { position: fixed; inset: 0; z-index: 1000; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; padding: 16px; }
.modal-firma { background: #fff; border-radius: 14px; width: 100%; max-width: 560px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); overflow: hidden; }
.modal-firma-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--gray-200); }
.modal-firma-header h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); }
.modal-close { border: none; background: none; font-size: 22px; line-height: 1; color: var(--gray-400); cursor: pointer; padding: 2px 6px; border-radius: 6px; }
.modal-close:hover { background: var(--gray-100); color: var(--gray-700); }
.modal-firma-body { padding: 18px 20px; overflow: auto; }
.firma-doc-name { font-size: 13px; font-weight: 700; color: var(--primary-dark); margin-bottom: 10px; word-break: break-word; }
.firma-resumen { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.firma-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.firma-chip.ok { background: var(--success-light); color: var(--success); }
.firma-chip.bad { background: rgba(234,88,12,0.12); color: #ea580c; }
.firma-meta { font-size: 11px; color: var(--gray-500); }
.firma-mensaje { font-size: 12px; color: var(--gray-600); background: var(--gray-50); border-radius: 8px; padding: 8px 12px; margin-bottom: 10px; }
.firma-hash { display: flex; flex-direction: column; gap: 3px; margin-bottom: 14px; }
.firma-hash code { font-size: 11px; color: var(--gray-600); background: var(--gray-100); padding: 4px 8px; border-radius: 6px; overflow-wrap: anywhere; }
.firma-sin-firmas { font-size: 12px; color: var(--gray-500); }
.firma-card { border: 1px solid var(--gray-200); border-radius: 12px; padding: 14px; margin-bottom: 12px; }
.firma-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.firma-idx { font-size: 12px; font-weight: 700; color: var(--gray-700); }
.firma-estado { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.firma-estado.ok { background: var(--success-light); color: var(--success); }
.firma-estado.bad { background: rgba(220,38,38,0.1); color: var(--danger); }
.firma-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.firma-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.firma-item .fl, .firma-hash .fl { font-size: 10.5px; color: var(--gray-400); font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
.firma-item .fv { font-size: 12.5px; color: var(--gray-800); font-weight: 600; overflow-wrap: anywhere; }
.firma-checks { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--gray-200); }
.firma-checks span { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
.firma-checks span::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--gray-300); }
.firma-checks span.ok { background: var(--success-light); color: var(--success); }
.firma-checks span.ok::before { background: var(--success); }
.firma-checks span.bad { background: rgba(220,38,38,0.08); color: var(--danger); }
.firma-checks span.bad::before { background: var(--danger); }
.firma-checks span.na { background: var(--gray-100); color: var(--gray-500); }

@media (max-width: 768px) {
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
}
</style>