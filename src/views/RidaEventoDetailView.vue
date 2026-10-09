<template>
  <div class="rida-page">
    <!-- ═══════ CABECERA DEL RIDA ═══════ -->
    <section class="rida-hero">
      <div class="hero-top">
        <div class="hero-texto">
          <h1 class="hero-title">RIDA #{{ id }}</h1>
          <p class="hero-sub" v-if="evento">
            <span v-if="codigoRida" class="hero-chip">RIDA {{ codigoRida }}</span>
            <span v-if="evento.codigoEdan" class="hero-chip hero-chip-edan">EDAN {{ evento.codigoEdan }}</span>
          </p>
        </div>

        <button
          v-if="evento"
          type="button"
          class="btn btn-solicitudes hero-exportar"
          :disabled="exportarCargando"
          title="Reporte consolidado del evento desde la API: datos del RIDA, resumen, grupos etarios, capacidades y necesidades"
          @click="abrirExportarRida"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          {{ exportarCargando ? 'Generando…' : 'Exportar RIDA' }}
        </button>
      </div>

      <!-- ═══════ METADATOS DEL EVENTO ═══════ -->
      <dl class="hero-meta" v-if="evento">
        <div class="hero-meta-item">
          <dt>Tipo de evento</dt>
          <dd>{{ evento.tipoEvento?.nombre || '—' }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Fecha del evento</dt>
          <dd>{{ fecha(evento.fechaEvento) }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Hora</dt>
          <dd>{{ horaCorta(evento.horaEvento) }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Ubicación</dt>
          <dd>{{ ubicacion || '—' }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Habilitado</dt>
          <dd>{{ fecha(evento.fechaHabilitacion) }}</dd>
        </div>
      </dl>

      <!-- ═══════ FASES DE ATENCIÓN ═══════ -->
      <nav class="rida-fases" aria-label="Fases de atención del RIDA">
        <span class="rida-fases-label">Crear solicitud a:</span>
        <button
          v-for="f in fases"
          :key="f.id"
          type="button"
          class="rida-fase"
          :class="{ active: fase === f.id }"
          :aria-pressed="fase === f.id"
          @click="fase = f.id"
        >
          {{ f.label }}
        </button>
      </nav>
    </section>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>
    <div v-if="exportarError" class="rida-alert">{{ exportarError }}</div>

    <div v-if="evento?.anulado" class="rida-bloqueo rida-bloqueo-danger">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      <div>
        <strong>RIDA anulado</strong>
        <p v-if="evento.motivoAnulacion">Motivo: {{ evento.motivoAnulacion }}</p>
        <p v-else>Este RIDA fue anulado y ya no admite registros.</p>
      </div>
    </div>

    <!-- ═══════ FRANJA DE DOCUMENTOS (EDAN + RIDA) ═══════ -->
    <section v-if="evento" class="rida-docs-franja">
      <div class="rida-docs-franja-head">
        <div class="rida-docs-franja-titulos">
          <h2>Documentación del EDAN y RIDA para verificación y respaldo</h2>
        </div>
        <span class="rida-count-badge">{{ documentos.length }}</span>
      </div>

      <div v-if="docsCargando" class="rida-docs-cargando">
        <div class="loading-spinner" style="width:24px;height:24px"></div>
        <span>Cargando documentos…</span>
      </div>
      <div v-else-if="docsError" class="rida-alert">{{ docsError }}</div>
      <div v-else-if="!documentos.length" class="rida-docs-vacia">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <p>Este EDAN todavía no tiene documentos en el repositorio.</p>
        <p class="rida-docs-vacia-sub">Aquí aparecerán en un carrusel horizontal.</p>
      </div>
      <div v-else class="rida-docs-scroll">
        <article v-for="d in documentos" :key="docId(d)" class="rida-doc-card">
          <div class="rida-doc-top">
            <span class="rida-doc-nombre" :title="docNombre(d)">{{ docNombre(d) }}</span>
            <span
              class="rida-doc-origen"
              :class="docOrigen(d) === 'rida' ? 'es-rida' : 'es-edan'"
              :title="docOrigen(d) === 'rida' ? 'Documento subido en un formulario del RIDA' : 'Documento del EDAN'"
            >
              {{ docOrigen(d) === 'rida' ? 'RIDA' : 'EDAN' }}
            </span>
          </div>
          <span class="rida-doc-tipo" :title="docTipoNombre(d)">{{ docTipoNombre(d) }}</span>
          <div class="rida-doc-row">
            <span v-if="docMeta(d)" class="rida-doc-meta" :title="docMeta(d)">{{ docMeta(d) }}</span>
            <span
              class="rida-doc-firma"
              :class="docFirmaBadge(d).clase"
              :title="docFirmaBadge(d).tooltip"
            >
              <svg v-if="docFirmaBadge(d).clase === 'sig-ok'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
              <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <em>{{ docFirmaBadge(d).label }}</em>
            </span>
          </div>
          <div class="rida-doc-acciones">
            <button
              type="button"
              class="btn btn-sm btn-primary rida-doc-btn"
              :disabled="docsAbriendo === docId(d) || docsDescargando === docId(d)"
              title="Abrir vista previa del PDF"
              @click="abrirDocumento(d)"
            >
              <svg v-if="docsAbriendo === docId(d)" class="rida-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
              <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              <span>Abrir</span>
            </button>
            <button
              type="button"
              class="btn btn-sm btn-ghost rida-doc-btn"
              :disabled="docsDescargando === docId(d) || docsAbriendo === docId(d)"
              title="Descargar PDF"
              @click="descargarDocumento(d)"
            >
              <svg v-if="docsDescargando === docId(d)" class="rida-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
              <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>Descargar</span>
            </button>
            <button
              v-if="docFirmaBadge(d).clase === 'sig-ok'"
              type="button"
              class="btn btn-sm btn-ghost rida-doc-btn rida-doc-btn-firma"
              title="Ver todas las firmas digitales del documento"
              @click="verFirma(d)"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- ═══════ RIDA POR LOCALIDAD ═══════ -->
    <div class="rida-seccion" v-if="evento && localidades.length">
      <div class="rida-seccion-texto">
        <h2>RIDA por localidad</h2>
        <p>
          El EDAN municipal se conformó por {{ localidades.length }}
          {{ localidades.length === 1 ? 'comunidad' : 'comunidades' }}. En cada una se lleva su
          propio registro de familias.
        </p>
      </div>
      <span class="rida-count-badge">{{ filtradas.length }} de {{ localidades.length }}</span>
    </div>

    <!-- Filtro por estado (patrón de las demás rutas) -->
    <div v-if="localidades.length" class="rida-segment">
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'todos' }" @click="filtroEstado = 'todos'">
        Todas <span class="rida-seg-count">{{ localidades.length }}</span>
      </button>
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'pendiente' }" @click="filtroEstado = 'pendiente'">
        Pendientes <span class="rida-seg-count">{{ conteo('pendiente') }}</span>
      </button>
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'proceso' }" @click="filtroEstado = 'proceso'">
        En proceso <span class="rida-seg-count">{{ conteo('proceso') }}</span>
      </button>
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'cerrado' }" @click="filtroEstado = 'cerrado'">
        Cerradas <span class="rida-seg-count">{{ conteo('cerrado') }}</span>
      </button>
    </div>

    <div v-if="localidades.length" class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busqueda" type="text" class="search-input" placeholder="Buscar por nombre de comunidad o localidad..." />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ filtradas.length }} de {{ localidades.length }}</span>
    </div>

    <RidaSkeleton v-if="store.loading && !localidades.length" :filas="3" height="120px" />

    <div v-else-if="!localidades.length" class="rida-empty card">
      <p v-if="evento">Este RIDA todavía no tiene localidades registradas.</p>
      <p v-else>No se pudo cargar el RIDA.</p>
    </div>

    <div v-else-if="!filtradas.length" class="rida-empty card">
      <p>Ninguna localidad coincide con los filtros.</p>
      <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros">Limpiar filtros</button>
    </div>

    <div v-else class="rida-lista">
      <article
        v-for="l in filtradas"
        :key="String(l.idFormulario ?? l.idEdanLocalidad)"
        class="rida-row"
        :class="`es-${claveEstadoFormularioDe(l)}`"
      >
        <div class="rida-row-main">
          <div class="rida-row-titulo">
            <span class="rida-row-icono">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            </span>
            <h3 class="rida-row-title">{{ l.localidad || 'Localidad' }}</h3>
          </div>
          <p class="rida-row-sub">
            {{ [l.municipioNombre, l.departamentoNombre].filter(Boolean).join(' · ') || '—' }}
            <span class="rida-row-id">#{{ l.idFormulario ?? l.idEdanLocalidad ?? '—' }}</span>
          </p>
        </div>

        <div class="rida-row-stats">
          <span class="rida-row-stat"><b>{{ l.nFamilias || 0 }}</b> familias</span>
          <span class="rida-row-stat"><b>{{ l.nIntegrantes || 0 }}</b> integrantes</span>
          <span class="rida-row-stat"><b>{{ l.nNecesidades || 0 }}</b> necesidades</span>
        </div>

        <button
          v-if="l.idFormulario"
          type="button"
          class="btn btn-sm rida-row-btn"
          :class="claveEstadoFormularioDe(l) === 'cerrado' ? 'btn-ghost' : 'btn-primary'"
          @click="abrirFormulario(l)"
        >
          {{ etiquetaAccion(l) }}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
      </article>
    </div>

    <RidaReporteModal
      :visible="reporteModalAbierto"
      :pdf="reportePdf?.pdf"
      :nombre-archivo="reportePdf?.nombreArchivo || ''"
      :cargando="reporteCargando"
      :error="reporteError"
      @close="cerrarReporteModal"
      @descargar="descargarReporte"
    />

    <EdanPdfPreview
      :visible="exportarModalAbierto"
      :html="exportarHtml"
      :nombre-archivo="exportarNombre"
      :mostrar-toggle="false"
      titulo="Vista previa del RIDA"
      color-icono="#2980B9"
      :cargando="exportarCargando"
      :texto-carga="exportarProgreso"
      @cerrar="exportarModalAbierto = false"
    />

    <!-- ═══════ Modal información de la firma digital ═══════ -->
    <div v-if="firmaInfo" class="firma-overlay" @click.self="firmaInfo = null">
      <div class="firma-modal">
        <div class="firma-modal-head">
          <h3>Información de la firma digital</h3>
          <button class="firma-modal-close" @click="firmaInfo = null" aria-label="Cerrar">&times;</button>
        </div>
        <div class="firma-modal-body">
          <p class="firma-doc-name">{{ nombreFirmaDoc }}</p>
          <div class="firma-resumen">
            <span class="firma-chip" :class="firmaOk ? 'ok' : 'bad'">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path v-if="firmaOk" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path v-if="firmaOk" d="m9 12 2 2 4-4"/><template v-else><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></template></svg>
              {{ firmaOk ? 'Firma válida' : 'Revisar firma' }}
            </span>
            <span class="firma-meta">Firmas detectadas: {{ firmaCantidad }}</span>
            <span v-if="firmaFechaValidacion" class="firma-meta">Validado: {{ firmaFechaValidacion }}</span>
          </div>
          <p v-if="firmaMensaje" class="firma-mensaje">{{ firmaMensaje }}</p>
          <div v-if="firmaHash" class="firma-hash">
            <span class="firma-fl">Hash del documento</span>
            <code>{{ firmaHash }}</code>
          </div>

          <div v-if="!firmasDetalle.length" class="firma-vacio">No hay información detallada de firmas registrada.</div>
          <div v-for="(f, i) in firmasDetalle" :key="i" class="firma-card">
            <div class="firma-card-head">
              <span class="firma-idx">Firma {{ i + 1 }}</span>
              <span class="firma-estado" :class="firmaValida(f) ? 'ok' : 'bad'">{{ firmaValida(f) ? 'Válida' : 'Rechazada' }}</span>
            </div>
            <div class="firma-grid">
              <div class="firma-item"><span class="firma-fl">Firmante</span><span class="firma-fv">{{ f.certificado?.nombreSignatario || f.certificado?.nombre || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">CI / NIT</span><span class="firma-fv">{{ f.certificado?.ciSignatario || f.certificado?.ci || f.certificado?.nitSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Cargo</span><span class="firma-fv">{{ f.certificado?.cargoSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Organización</span><span class="firma-fv">{{ f.certificado?.organizacionSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Correo electrónico</span><span class="firma-fv">{{ f.certificado?.correoElectronicoSignatario || f.certificado?.emailSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Fecha de firma</span><span class="firma-fv">{{ f.fechaFirma ? formatearFechaFirma(f.fechaFirma) : '—' }}</span></div>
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
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRidaEventosStore } from '../stores/ridaEventos'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import RidaReporteModal from '../components/rida/RidaReporteModal.vue'
import EdanPdfPreview from '../components/edan/EdanPdfPreview.vue'
import { claveEstadoFormulario } from '../utils/rida'
import { repositorioService, parseResultadoFirma, type RepositorioDoc } from '../api/repositorio'
import { formatearFechaFirma } from '../api/firmaDigital'
import type { ClaveEstadoFormulario } from '../utils/rida'
import { ridaEventosService } from '../api/ridaEventos'
import { generarHtmlFormularioRida } from '../services/ridaExportarHtml'
import type { EventoIntegrantes, LocalidadEvento } from '../types/rida'

const route = useRoute()
const router = useRouter()
const store = useRidaEventosStore()

const id = computed(() => Number(route.params.id))
const evento = computed(() => store.eventoActivo)
const localidades = computed<LocalidadEvento[]>(() => store.localidades)

const busqueda = ref('')
const filtroEstado = ref('todos')

const ubicacion = computed(() =>
  evento.value
    ? [evento.value.municipio?.nombre, evento.value.provincia?.nombre, evento.value.departamento?.nombre]
        .filter(Boolean)
        .join(' · ')
    : ''
)

/**
 * Código del RIDA padre: el `codigo` del evento (`<codigo_edan>-R`, v2.46.0)
 * o, si el backend aún no lo trae, el mismo formato derivado del EDAN.
 */
const codigoRida = computed(() => {
  const e = evento.value
  if (!e) return null
  if (e.codigo) return e.codigo
  return e.codigoEdan ? `${e.codigoEdan}-R` : null
})

/** Fases de atención del RIDA (tabs bajo la cabecera). */
const fases = [
  { id: 'ayuda-humanitaria', label: 'Ayuda humanitaria' },
  { id: 'respuesta-inmediata', label: 'Respuesta inmediata' },
  { id: 'rehabilitacion-insumos', label: 'Rehabilitación e insumos' },
  { id: 'rehabilitacion-reconstruccion', label: 'Rehabilitación y reconstrucción' }
] as const

const fase = ref<string>('ayuda-humanitaria')

const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return localidades.value.filter((l) => {
    if (filtroEstado.value !== 'todos' && claveEstadoFormularioDe(l) !== filtroEstado.value) return false
    if (!q) return true
    return [l.localidad, l.municipioNombre, l.departamentoNombre]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

function claveEstadoFormularioDe(l: LocalidadEvento): ClaveEstadoFormulario {
  return claveEstadoFormulario(l.estadoCodigo || l.estadoNombre)
}

function conteo(clave: ClaveEstadoFormulario): number {
  return localidades.value.filter((l) => claveEstadoFormularioDe(l) === clave).length
}

function etiquetaAccion(l: LocalidadEvento): string {
  const k = claveEstadoFormularioDe(l)
  if (k === 'cerrado') return 'Ver registro'
  if (k === 'proceso') return 'Continuar empadronamiento'
  return 'Registrar familias'
}

function limpiarFiltros() {
  busqueda.value = ''
  filtroEstado.value = 'todos'
}

function fecha(f: string | null | undefined): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

/** Hora del evento en formato corto (HH:MM). Acepta ISO completo u hora simple. */
function horaCorta(h: string | null | undefined): string {
  if (!h) return '—'
  // Si viene como ISO completo, extrae solo la parte de hora.
  const s = String(h)
  const m = s.match(/(\d{2}):(\d{2})/)
  return m ? `${m[1]}:${m[2]}` : s
}

function abrirFormulario(l: LocalidadEvento) {
  if (!l.idFormulario) return
  router.push({ name: 'rida-formulario-detalle', params: { id: String(l.idFormulario) } })
}

/* ═══════ Reportes: PDF a nivel comunidad y resumen municipal ═══════ */
const reporteCargando = ref(false)
const reporteError = ref('')
const reporteModalAbierto = ref(false)
const reportePdf = ref<{ pdf: any; nombreArchivo: string } | null>(null)

/* ═══════ Exportar RIDA (consolidado oficial desde la API) ═══════ */
const exportarCargando = ref(false)
const exportarError = ref('')
const exportarModalAbierto = ref(false)
const exportarHtml = ref('')
const exportarNombre = ref('')
const exportarProgreso = ref('')

const PENDIENTE_RIDA_KEY = 'rida_export_pendiente'

/**
 * Mismo comportamiento que "Exportar PDF" del EDAN consolidado: marca la
 * solicitud en sessionStorage y recarga la página; al terminar de cargar,
 * `onMounted` detecta el pendiente y lanza `generarPreviewRida()`.
 */
function abrirExportarRida() {
  if (!evento.value || exportarCargando.value) return
  try {
    sessionStorage.setItem(PENDIENTE_RIDA_KEY, JSON.stringify({ idEvento: id.value }))
  } catch { /* storage no disponible */ }
  window.location.reload()
}

/**
 * Abre el modal al instante y va mostrando el progreso de descarga:
 * `GET /rida/evento/reporte` (1/3), `GET /rida/evento/{id}/integrantes` (2/3,
 * con reintento por código si el id numérico da 404) y generación del HTML
 * (3/3). El padrón de integrantes es opcional: si falla, el PDF se genera sin
 * esa sección y se avisa con un alert.
 */
async function generarPreviewRida() {
  const e = evento.value
  if (!e || exportarCargando.value) return
  exportarCargando.value = true
  exportarError.value = ''
  exportarHtml.value = ''
  exportarModalAbierto.value = true
  try {
    exportarProgreso.value = '1/3 · Descargando reporte consolidado del evento…'
    const reporte = await ridaEventosService.reporteEvento(id.value)

    exportarProgreso.value = '2/3 · Descargando padrón de integrantes…'
    let integrantes: EventoIntegrantes | null = null
    try {
      try {
        integrantes = await ridaEventosService.integrantesEvento(id.value)
      } catch (errInt: any) {
        if (errInt?.response?.status === 404 && e.codigo) {
          integrantes = await ridaEventosService.integrantesEvento(String(e.codigo))
        } else {
          throw errInt
        }
      }
    } catch (errInt2: any) {
      exportarError.value = 'El PDF se generó sin el padrón de integrantes: '
        + (errInt2?.response?.data?.detail || errInt2?.message || 'endpoint no disponible')
    }

    exportarProgreso.value = '3/3 · Generando documento…'
    const resultado = generarHtmlFormularioRida(reporte, integrantes)
    exportarNombre.value = resultado.nombreArchivo
    exportarHtml.value = resultado.html
  } catch (e2: any) {
    exportarError.value = e2?.response?.data?.detail || e2?.message || 'No se pudo generar el reporte consolidado.'
    exportarModalAbierto.value = false
  } finally {
    exportarCargando.value = false
    exportarProgreso.value = ''
  }
}

function cerrarReporteModal() {
  reporteModalAbierto.value = false
}

function descargarReporte() {
  const r = reportePdf.value
  if (r?.pdf) r.pdf.download(r.nombreArchivo)
}

/* ═══════ Documentos del repositorio (EDAN + RIDA) ═══════ */
const documentos = ref<RepositorioDoc[]>([])
const docsCargando = ref(false)
const docsError = ref('')
const docsAbriendo = ref<string | null>(null)
const docsDescargando = ref<string | null>(null)

/**
 * `GET /repositorio/edan/{id_edan}/documentos` devuelve todos los PDFs del
 * EDAN **y** los de sus formularios RIDA (el doc RIDA hereda `id_edan`);
 * el campo `origen` permite separarlos.
 */
async function cargarDocumentos() {
  const idEdan = evento.value?.idEdan
  documentos.value = []
  if (!idEdan) return
  docsCargando.value = true
  docsError.value = ''
  try {
    documentos.value = await repositorioService.listarDocumentosEdan(Number(idEdan))
  } catch (e: any) {
    docsError.value =
      'No se pudieron cargar los documentos del EDAN' + (e?.message ? `: ${e.message}` : '.')
  } finally {
    docsCargando.value = false
  }
}

function docId(d: RepositorioDoc): string {
  return String(d.id_documento ?? d.idDocumento ?? d.nombre_documento ?? '')
}

function docNombre(d: RepositorioDoc): string {
  return String(d.nombre_documento ?? d.nombreDocumento ?? 'documento.pdf')
}

function docMeta(d: RepositorioDoc): string {
  return String(d.fecha_documento ?? d.fechaDocumento ?? '')
}

/** Nombre del tipo de documento (badge). Espejo de DocumentosView. */
function docTipoNombre(d: RepositorioDoc): string {
  if (d.tipo_nombre) return String(d.tipo_nombre)
  const td = d.tipo_documento ?? d.tipoDocumento
  if (td && typeof td === 'object') return td.nombre || 'Documento'
  if (typeof td === 'string' && td) return td
  return 'Documento'
}

interface BadgeFirma { clase: 'sig-ok' | 'sig-none'; label: string; tooltip: string }

/** Badge de estado de firma digital del documento. */
function docFirmaBadge(d: RepositorioDoc): BadgeFirma {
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
      tooltip: (rf?.mensaje || `Documento con firma digital (${total} ${total === 1 ? 'firma' : 'firmas'})`) + fechaTxt
    }
  }
  return { clase: 'sig-none', label: 'Sin firma', tooltip: (rf?.mensaje || 'Sin registro de validación de firma') + fechaTxt }
}

/* ═══════ Modal de firmas digitales ═══════ */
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
  return Array.isArray(firmaResumen.value?.firmas) ? firmaResumen.value!.firmas.length : 0
})
const firmaMensaje = computed(() => firmaResumen.value?.mensaje || '')
const firmaHash = computed(() => firmaResumen.value?.codigoHash || '')
const firmaFechaValidacion = computed(() => {
  const d = firmaInfo.value
  const f = d?.fecha_validacion_firma ?? d?.fechaValidacionFirma
  if (!f) return ''
  const dt = new Date(String(f))
  if (Number.isNaN(dt.getTime())) return String(f)
  return dt.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + dt.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
})
const nombreFirmaDoc = computed(() => {
  const d = firmaInfo.value
  return d ? String(d.nombre_documento ?? d.nombreDocumento ?? 'Documento') : ''
})
const firmasDetalle = computed<any[]>(() => {
  const rf = firmaResumen.value
  return Array.isArray(rf?.firmas) ? rf!.firmas : []
})

function firmaValida(f: any): boolean {
  return Boolean(f?.noModificado && f?.cadenaConfianza)
}

function checkClase(valor: boolean | undefined): string {
  if (valor === undefined) return 'na'
  return valor ? 'ok' : 'bad'
}

/** Origen del documento: `origen` del backend o, en su defecto, id_formulario_rida. */
function docOrigen(d: RepositorioDoc): 'edan' | 'rida' {
  const o = String(d.origen ?? '').toLowerCase()
  if (o === 'rida' || o === 'edan') return o
  return d.id_formulario_rida != null ? 'rida' : 'edan'
}

/** Vista previa: abre el PDF en una pestaña del navegador. */
async function abrirDocumento(d: RepositorioDoc) {
  const id = Number(d.id_documento ?? d.idDocumento)
  if (!id) return
  docsAbriendo.value = docId(d)
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  } catch {
    docsError.value = 'No se pudo abrir el documento.'
  } finally {
    docsAbriendo.value = null
  }
}

async function descargarDocumento(d: RepositorioDoc) {
  const id = Number(d.id_documento ?? d.idDocumento)
  if (!id) return
  docsDescargando.value = docId(d)
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const nombre = docNombre(d)
    a.download = nombre.toLowerCase().endsWith('.pdf') ? nombre : `${nombre}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    docsError.value = 'No se pudo descargar el documento.'
  } finally {
    docsDescargando.value = null
  }
}

onMounted(async () => {
  if (Number.isFinite(id.value) && id.value > 0) {
    await store.abrirEvento(id.value)
    await cargarDocumentos()
    const pendienteRaw = sessionStorage.getItem(PENDIENTE_RIDA_KEY)
    if (pendienteRaw && evento.value) {
      sessionStorage.removeItem(PENDIENTE_RIDA_KEY)
      try {
        const pendiente = JSON.parse(pendienteRaw)
        if (Number(pendiente?.idEvento) === Number(id.value)) await generarPreviewRida()
      } catch { /* estado inválido: ignorar */ }
    }
  }
})
</script>

<style scoped>
.rida-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

/* ═══════ Cabecera ═══════ */
.rida-hero {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px 22px;
}
.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px 28px;
  flex-wrap: wrap;
}
.hero-exportar {
  flex-shrink: 0;
  white-space: nowrap;
}
.hero-eyebrow {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--rida);
}
.hero-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--gray-800);
  margin: 4px 0 0;
}
.hero-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 6px;
}
.hero-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--rida-light);
  color: var(--rida-dark);
  border: 1px solid #BAE6FD;
  font-size: 12px;
  font-weight: 700;
  font-family: monospace;
}
/* Chip del EDAN: mismo formato, tono neutro para distinguirlo del RIDA */
.hero-chip-edan {
  background: var(--gray-100);
  color: var(--gray-600);
  border-color: var(--gray-200);
}
/* Fila de metadatos del evento, separada del título por una regla. */
.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 10px 28px;
  margin: 14px 0 0;
  padding: 12px 0 0;
  border: none;
  border-top: 1px solid var(--gray-100);
}
.hero-meta-item {
  padding-left: 14px;
  border-left: 2px solid var(--gray-200);
}
.hero-meta-item dt {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-400);
}
.hero-meta-item dd {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 2px 0 0;
  white-space: nowrap;
}

/* ═══════ Fases de atención: etiqueta + 4 botones rectangulares ═══════ */
.rida-fases {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--gray-200);
}
.rida-fases-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-700);
  margin-right: 2px;
}
.rida-fase {
  padding: 6px 12px;
  border: 1px solid var(--gray-300);
  border-radius: 6px;
  background: var(--white);
  color: var(--gray-700);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  cursor: pointer;
  transition: all 0.15s ease;
}
.rida-fase:hover {
  border-color: var(--gray-500);
  color: var(--gray-900);
  background: var(--gray-50);
}
.rida-fase.active {
  border-color: var(--gray-900);
  background: var(--gray-900);
  color: #fff;
}

/* ═══════ Franja de documentos (EDAN / RIDA): carrusel horizontal ═══════ */
.rida-docs-franja {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 10px 14px 4px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rida-docs-franja-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.rida-docs-franja-titulos h2 {
  font-size: 15px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.rida-docs-cargando {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px 8px;
  font-size: 13px;
  color: var(--gray-500);
}
.rida-docs-vacia {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 26px 16px;
  border: 2px dashed var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
  color: var(--gray-400);
  text-align: center;
  font-size: 13px;
}
.rida-docs-vacia p { margin: 0; }
.rida-docs-vacia-sub { font-size: 11.5px; color: var(--gray-400); }
.rida-docs-scroll {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 6px 2px 12px;
  scrollbar-width: thin;
}
.rida-docs-scroll::-webkit-scrollbar { height: 8px; }
.rida-docs-scroll::-webkit-scrollbar-thumb {
  background: var(--gray-300, #CBD5E1);
  border-radius: 999px;
}
.rida-doc-card {
  flex: 0 0 auto;
  width: 240px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 11px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}
.rida-doc-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.rida-doc-nombre {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-800);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.rida-doc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.rida-doc-meta {
  font-size: 10.5px;
  color: var(--gray-500);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  min-width: 0;
}
.rida-doc-origen {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.4px;
}
.rida-doc-origen.es-edan {
  background: var(--rida-light);
  color: var(--rida-dark);
  border-color: #BAE6FD;
}
.rida-doc-origen.es-rida {
  background: #F0FDF4;
  color: #15803D;
  border-color: #BBF7D0;
}
.rida-doc-tipo {
  flex: none;
  min-width: 0;
  display: block;
  font-size: 11px;
  line-height: 1.25;
  font-weight: 700;
  color: var(--primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rida-doc-firma {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 62%;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}
.rida-doc-firma em {
  font-style: normal;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rida-doc-firma.sig-ok { background: var(--success-light); color: var(--success-dark, #15803D); }
.rida-doc-firma.sig-none { background: var(--gray-100); color: var(--gray-500); }
.rida-doc-acciones {
  display: flex;
  gap: 6px;
  margin-top: auto;
  padding-top: 3px;
}
.rida-doc-btn {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 6px;
  gap: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
  font-weight: 700;
}
.rida-doc-btn > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rida-doc-btn > svg { flex-shrink: 0; }
.rida-doc-btn-firma {
  flex: 0 0 28px;
  padding: 0;
  border-color: var(--success, #16a34a);
  color: var(--success, #16a34a);
}
.rida-doc-btn-firma:hover { background: var(--success-light); }

/* ═══════ Modal de firmas digitales ═══════ */
.firma-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.firma-modal {
  background: #fff;
  border-radius: 14px;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}
.firma-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--gray-200);
}
.firma-modal-head h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); margin: 0; }
.firma-modal-close { border: none; background: none; font-size: 22px; line-height: 1; color: var(--gray-400); cursor: pointer; padding: 2px 6px; border-radius: 6px; }
.firma-modal-close:hover { background: var(--gray-100); color: var(--gray-700); }
.firma-modal-body { padding: 18px 20px; overflow: auto; }
.firma-doc-name { font-size: 13px; font-weight: 700; color: var(--gray-800); margin: 0 0 10px; word-break: break-word; }
.firma-resumen { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.firma-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.firma-chip.ok { background: var(--success-light); color: var(--success); }
.firma-chip.bad { background: rgba(234, 88, 12, 0.12); color: #ea580c; }
.firma-meta { font-size: 11px; color: var(--gray-500); }
.firma-mensaje { font-size: 12px; color: var(--gray-600); background: var(--gray-50); border-radius: 8px; padding: 8px 12px; margin: 0 0 10px; }
.firma-hash { display: flex; flex-direction: column; gap: 3px; margin-bottom: 14px; }
.firma-hash code { font-size: 11px; color: var(--gray-600); background: var(--gray-100); padding: 4px 8px; border-radius: 6px; overflow-wrap: anywhere; }
.firma-vacio { font-size: 12px; color: var(--gray-500); }
.firma-card { border: 1px solid var(--gray-200); border-radius: 12px; padding: 14px; margin-bottom: 12px; }
.firma-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.firma-idx { font-size: 12px; font-weight: 700; color: var(--gray-700); }
.firma-estado { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.firma-estado.ok { background: var(--success-light); color: var(--success); }
.firma-estado.bad { background: rgba(220, 38, 38, 0.1); color: var(--danger); }
.firma-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.firma-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.firma-fl { font-size: 10.5px; color: var(--gray-400); font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
.firma-fv { font-size: 12.5px; color: var(--gray-800); font-weight: 600; overflow-wrap: anywhere; }
.firma-checks { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--gray-200); }
.firma-checks span { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
.firma-checks span::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--gray-300); }
.firma-checks span.ok { background: var(--success-light); color: var(--success); }
.firma-checks span.ok::before { background: var(--success); }
.firma-checks span.bad { background: rgba(220, 38, 38, 0.08); color: var(--danger); }
.firma-checks span.bad::before { background: var(--danger); }
.firma-checks span.na { background: var(--gray-100); color: var(--gray-500); }
.rida-spin { animation: rida-spin 0.7s linear infinite; }
@keyframes rida-spin { to { transform: rotate(360deg); } }

/* ═══════ Avisos ═══════ */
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
.rida-bloqueo {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  border: 1px solid var(--danger-light);
  border-left: 4px solid var(--danger);
  background: var(--danger-light);
  color: var(--gray-800);
}
.rida-bloqueo svg { color: var(--danger); flex-shrink: 0; margin-top: 2px; }
.rida-bloqueo strong { font-size: 14px; font-weight: 700; }
.rida-bloqueo p { font-size: 13px; color: var(--gray-600); margin-top: 2px; }

/* ═══════ Mis solicitudes ═══════ */
.rida-acciones {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 14px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
}
.btn-solicitudes {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--primary);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: filter 0.15s ease;
}
.btn-solicitudes:hover { filter: brightness(0.94); }
.rida-acciones-sub {
  font-size: 12px;
  color: var(--gray-500);
}

/* ═══════ Sección: RIDA por localidad ═══════ */
.rida-seccion {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}
.rida-seccion-texto h2 {
  font-size: 17px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.rida-seccion-texto p {
  font-size: 12.5px;
  color: var(--gray-500);
  margin: 4px 0 0;
  max-width: 640px;
}
.rida-count-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  border-radius: 999px;
  padding: 5px 12px;
  white-space: nowrap;
}

/* ═══════ Filtro por estado ═══════ */
.rida-segment {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius);
  padding: 4px;
  box-shadow: var(--shadow-sm);
}
.rida-seg {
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
.rida-seg:hover { color: var(--gray-700); background: var(--gray-50); }
.rida-seg.active { background: var(--gray-800); color: #fff; }
.rida-seg-count {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--gray-200);
  color: var(--gray-600);
}
.rida-seg.active .rida-seg-count { background: rgba(255, 255, 255, 0.18); color: #fff; }

/* ═══════ Buscador ═══════ */
.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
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
  white-space: nowrap;
}

/* ═══════ Lista de localidades (filas) ═══════ */
.rida-lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rida-row {
  display: flex;
  align-items: center;
  gap: 20px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-left: 4px solid var(--gray-300);
  border-radius: var(--radius-md);
  padding: 13px 18px;
  box-shadow: var(--shadow-sm);
  transition: var(--transition);
}
.rida-row:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--gray-300);
  border-left-color: var(--rida);
}
.rida-row.es-pendiente { border-left-color: var(--rida); }
.rida-row.es-proceso { border-left-color: var(--success); }
.rida-row.es-cerrado { border-left-color: var(--gray-400); }
.rida-row-main {
  flex: 1;
  min-width: 0;
}
.rida-row-titulo {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}
.rida-row-icono {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--rida-light);
  color: var(--rida);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.rida-row-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rida-row-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--gray-500);
  margin: 4px 0 0;
  padding-left: 37px;
}
.rida-row-id {
  font-family: monospace;
  font-size: 11px;
  font-weight: 700;
  color: var(--gray-500);
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: 6px;
  padding: 1px 7px;
}
.rida-row-stats {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.rida-row-stat {
  font-size: 12.5px;
  color: var(--gray-500);
  white-space: nowrap;
  padding: 5px 11px;
  background: var(--gray-50);
  border-radius: 999px;
}
.rida-row-stat b {
  font-size: 14px;
  font-weight: 800;
  color: var(--rida-dark);
  margin-right: 3px;
}
.rida-row-btn {
  width: 232px;
  flex-shrink: 0;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
}
.rida-row-btn-pdf {
  flex-shrink: 0;
}

/* ═══════ Vacíos ═══════ */
.rida-empty {
  text-align: center;
  color: var(--gray-500);
  padding: 40px 16px;
}

/* Cards de comunidades: en pantallas medianas/pequeñas se apilan para que
   stats, badge de estado y botones nunca desborden la tarjeta. */
@media (max-width: 900px) {
  .rida-row {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 14px;
  }
  .rida-row-main { min-width: 0; }
  .rida-row-sub { padding-left: 0; }
  .rida-row-title {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .rida-row-stats {
    flex-wrap: wrap;
    width: 100%;
    row-gap: 6px;
  }
  .rida-row-stat { padding: 4px 10px; font-size: 12px; }
  .rida-row-btn {
    width: 100%;
    min-width: 0;
    flex: none;
  }
  .rida-row-btn-pdf {
    width: 100%;
    justify-content: center;
  }
}
@media (max-width: 768px) {
  .hero-top { flex-direction: column; align-items: flex-start; }
  .hero-derecha { justify-content: flex-start; min-width: 0; }
  .hero-meta-item dd { white-space: normal; }
  .rida-seccion { flex-direction: column; align-items: flex-start; }
  .rida-acciones { flex-direction: column; align-items: stretch; }
  .btn-solicitudes { width: 100%; justify-content: center; }
  .toolbar { flex-wrap: wrap; }
  .search-box { max-width: none; flex-basis: 100%; }
  .rida-segment { overflow-x: auto; scrollbar-width: thin; }
  .rida-seg { flex: 0 0 auto; }
}
</style>
