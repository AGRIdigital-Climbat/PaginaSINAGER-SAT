<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOndStore } from '../../stores/ond'
import { columnasDinamicas, fmtFechaHora } from '../../utils/columnas'
import { donut } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import { API_HOST } from '../../../api/config'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'
import PdfPreviewModal from '../../../components/motoria/PdfPreviewModal.vue'

/* Pestaña Declaratorias: 4 tipos (municipal/departamental x emergencia/desastre),
   detalle de documentos y visor PDF reutilizado. */
const ond = useOndStore()
const est = computed(() => ond.estados.declaratorias)
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)

const filas = computed(() => ond.declaratorias)
const cols = computed(() => filas.value.length ? columnasDinamicas(filas.value) : [{ key: 'nota', label: 'Declaratorias', get: () => '' }] as any)

const vista = ref<'tarjetas' | 'tabla'>('tarjetas')

const metricas = computed(() => {
  const base = [
    { codigo: 'declaratoria_emergencia_departamental', nombre: 'Declaratoria de emergencia departamental', nivel: 'departamental', tipo: 'emergencia', nivelLabel: 'Departamental', tipoLabel: 'Emergencia' },
    { codigo: 'declaratoria_desastre_departamental', nombre: 'Declaratoria de desastre departamental', nivel: 'departamental', tipo: 'desastre', nivelLabel: 'Departamental', tipoLabel: 'Desastre' },
    { codigo: 'declaratoria_emergencia', nombre: 'Declaratoria de emergencia municipal', nivel: 'municipal', tipo: 'emergencia', nivelLabel: 'Municipal', tipoLabel: 'Emergencia' },
    { codigo: 'declaratoria_desastre', nombre: 'Declaratoria de desastre municipal', nivel: 'municipal', tipo: 'desastre', nivelLabel: 'Municipal', tipoLabel: 'Desastre' }
  ]
  /* Las tarjetas deben coincidir con el detalle ya filtrado por la barra.
     `catalogo_tipos` puede venir con un alcance más amplio, así que no se
     usa como cifra oficial cuando el listado está cargado. */
  const codigoDeFila = (r: any) => {
    const nivel = String(r?.nivel || '').toLowerCase()
    const tipo = String(r?.tipo || '').toLowerCase()
    const esDesastre = tipo.includes('desastre')
    const esDptal = nivel.includes('dep')
    return `declaratoria_${esDesastre ? 'desastre' : 'emergencia'}${esDptal ? '_departamental' : ''}`
  }
  const cuenta = new Map<string, number>()
  for (const r of filas.value) {
    const c = codigoDeFila(r)
    cuenta.set(c, (cuenta.get(c) || 0) + 1)
  }
  const byCode = new Map((ond.declaratoriasCatalogo || []).map((x: any) => [x.codigo, x]))
  return base.map(b => {
    const found: any = byCode.get(b.codigo)
    return {
      ...b,
      cantidad: (ond.declaratoriasCatalogo.length || filas.value.length) ? (cuenta.get(b.codigo) || 0) : null,
      id_tipo_documento: found?.id_tipo_documento ?? null,
      descripcion: found?.descripcion ?? '',
      activa: ond.nivelDeclaratoria === b.nivel && ond.tipoDeclaratoria === b.tipo
    }
  })
})

const metricasGrupos = computed(() => [
  { nivel: 'Departamental', nivelKey: 'departamental', items: metricas.value.filter(m => m.nivel === 'departamental') },
  { nivel: 'Municipal', nivelKey: 'municipal', items: metricas.value.filter(m => m.nivel === 'municipal') }
])

/* Distribución por nivel/tipo cuando existan esas claves. */
const chartNiveles = computed(() => {
  const cuenta = new Map<string, number>()
  for (const r of filas.value) {
    const k = [r.nivel || 'sin nivel', r.tipo || 'sin tipo'].join(' · ')
    cuenta.set(k, (cuenta.get(k) || 0) + 1)
  }
  return donut([...cuenta].map(([nombre, valor]) => ({ nombre, valor })))
})

function aplicarMetrica(m: any) {
  const mismo = ond.nivelDeclaratoria === m.nivel && ond.tipoDeclaratoria === m.tipo
  ond.nivelDeclaratoria = mismo ? null : m.nivel
  ond.tipoDeclaratoria = mismo ? null : m.tipo
  ond.cargarDeclaratorias()
}

function limpiarFiltrosTipo() {
  ond.nivelDeclaratoria = null
  ond.tipoDeclaratoria = null
  ond.cargarDeclaratorias()
}

function nombreDepto(r: any) { return r?.departamento?.nombre || r?.departamento_nombre || '—' }
function nombreMuni(r: any) { return r?.municipio?.nombre || r?.municipio_nombre || '—' }
function nombreEvento(r: any) { return r?.evento?.nombre || r?.evento_nombre || r?.tipo_evento?.nombre || '—' }
function fechaDoc(r: any) { return r?.fecha_publicacion || r?.fecha_promulgacion || r?.fecha_documento || r?.fecha || '—' }

const CODIGOS_PUBLICOS = new Set([
  'declaratoria_emergencia',
  'declaratoria_desastre',
  'declaratoria_emergencia_departamental',
  'declaratoria_desastre_departamental'
])

function esPublico(r: any): boolean {
  const cod = r?.tipo_documento_codigo || r?.codigo
  if (cod && CODIGOS_PUBLICOS.has(String(cod))) return true
  const u = String(r?.documento?.url_descarga || r?.url_descarga || '')
  return u.includes('/publico/repositorio/documentos/')
}

function docUrl(r: any): string {
  const idDoc = r?.documento?.id_documento || r?.id_documento
  if (esPublico(r) && idDoc) {
    return `${API_HOST}/api/v2/publico/repositorio/documentos/${idDoc}/descargar`
  }
  const u = r?.documento?.url_descarga || r?.url_descarga
  if (!u) return ''
  if (/^https?:\/\//i.test(u)) return u
  return `${API_HOST}${u}`
}


const pdfModal = ref<{ show: boolean; url: string; doc: any }>({ show: false, url: '', doc: null })

function verDocumento(r: any) {
  const url = docUrl(r)
  if (!url) return
  pdfModal.value = {
    show: true,
    url,
    doc: {
      titulo: r?.tipo_documento_nombre || r?.nombre_documento || 'Declaratoria',
      ...r
    }
  }
}

function cerrarPdf() {
  pdfModal.value = { show: false, url: '', doc: null }
}
</script>

<template>
  <div>
    <div class="metricas-grupos">
      <section v-for="g in metricasGrupos" :key="g.nivelKey" class="metricas-grupo">
        <div class="metrica-grupo-titulo">{{ g.nivel }}</div>
        <div class="metricas-grid">
          <button
            v-for="m in g.items"
            :key="m.codigo"
            type="button"
            class="metrica-card"
            :class="[
              m.tipo === 'desastre' ? 'is-desastre' : 'is-emergencia',
              m.nivel === 'departamental' ? 'is-dep' : 'is-mun',
              { active: m.activa }
            ]"
            @click="aplicarMetrica(m)"
            :title="m.activa ? 'Quitar filtro' : `Filtrar por ${m.nombre}`"
          >
            <div class="metrica-top">
              <span class="metrica-badge">{{ m.nivelLabel }}</span>
              <span class="metrica-badge tipo">{{ m.tipoLabel }}</span>
            </div>
            <div class="metrica-nombre">{{ m.nombre }}</div>
            <div class="metrica-valor">{{ m.cantidad == null ? '-' : m.cantidad.toLocaleString('es-BO') }}</div>
            <div class="metrica-foot">{{ m.activa ? 'Filtro activo (clic para quitar)' : 'Clic para filtrar' }}</div>
          </button>
        </div>
      </section>
    </div>

    <div class="filtros-propio">
      <div class="filtro-group">
        <label>Nivel</label>
        <select v-model="ond.nivelDeclaratoria" @change="ond.cargarDeclaratorias()" class="input">
          <option :value="null">Todos</option>
          <option value="departamental">Departamental</option>
          <option value="municipal">Municipal</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Tipo</label>
        <select v-model="ond.tipoDeclaratoria" @change="ond.cargarDeclaratorias()" class="input">
          <option :value="null">Todos</option>
          <option value="emergencia">Emergencia</option>
          <option value="desastre">Desastre</option>
        </select>
      </div>
      <button v-if="ond.nivelDeclaratoria || ond.tipoDeclaratoria" type="button" class="btn-limpiar" @click="limpiarFiltrosTipo">Limpiar filtro</button>
      <span class="nota">Las 4 métricas corresponden a los tipos de declaratoria (municipal/departamental × emergencia/desastre). Un municipio con varias declaratorias se cuenta una vez; si tiene desastre y emergencia, cuenta como desastre.</span>
    </div>

    <div v-if="filas.length" class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>Declaratorias por nivel y tipo</h3>
          <OndApiLink endpoint="/declaratorias" :query="() => ondQueries.declaratorias(ond)" />
        </div>
        <OndGrafico :option="chartNiveles" :alto="280" />
      </div>
    </div>

    <div class="vista-bar">
      <div class="vista-tabs">
        <button type="button" class="vista-tab" :class="{ active: vista === 'tarjetas' }" @click="vista = 'tarjetas'">Documentos (tarjetas)</button>
        <button type="button" class="vista-tab" :class="{ active: vista === 'tabla' }" @click="vista = 'tabla'">Tabla</button>
      </div>
      <span class="vista-count">{{ filas.length }} registro(s)</span>
    </div>

    <div v-if="est.cargando" class="estado-msg">Cargando declaratorias...</div>
    <div v-else-if="est.error" class="estado-msg error">{{ est.error }}</div>
    <div v-else-if="!filas.length" class="estado-msg">Sin declaratorias registradas con los filtros actuales.</div>

    <div v-else-if="vista === 'tarjetas'" class="docs-grid">
      <article v-for="(r, idx) in filas" :key="r.id_documento || r.id || idx" class="doc-card">
        <div class="doc-card-head">
          <div class="doc-badges">
            <span class="badge" :class="(r.nivel || '').toLowerCase() === 'departamental' ? 'b-dep' : 'b-mun'">{{ r.nivel || '—' }}</span>
            <span class="badge" :class="(r.tipo || '').toLowerCase() === 'desastre' ? 'b-desastre' : 'b-emergencia'">{{ r.tipo || '—' }}</span>
          </div>
          <span class="doc-origen">{{ r.origen || '—' }}</span>
        </div>

        <h4 class="doc-title">{{ r.tipo_documento_nombre || 'Declaratoria' }}</h4>
        <p class="doc-sub">{{ nombreEvento(r) }}</p>

        <dl class="doc-meta">
          <div><dt>Departamento</dt><dd>{{ nombreDepto(r) }}</dd></div>
          <div><dt>Municipio</dt><dd>{{ nombreMuni(r) }}</dd></div>
          <div><dt>Código INE</dt><dd>{{ r.codigo_ine || r?.municipio?.codigo_ine || '—' }}</dd></div>
          <div><dt>Fecha</dt><dd>{{ fechaDoc(r) }}</dd></div>
          <div><dt>N.º ley/decreto</dt><dd>{{ r.numero_ley_decreto || '—' }}</dd></div>
          <div><dt>Código EDAN</dt><dd>{{ r.codigo_edan || '—' }}</dd></div>
        </dl>

        <div class="doc-actions">
          <button type="button" class="btn-ver" :disabled="!docUrl(r) || !esPublico(r)" @click="verDocumento(r)" :title="esPublico(r) ? 'Ver documento' : 'Documento no público'">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            Ver documento
          </button>
          <a v-if="docUrl(r) && esPublico(r)" class="btn-link" :href="docUrl(r)" target="_blank" rel="noopener">Descargar</a>
          <span v-else class="btn-link muted">Solo descarga pública (4 tipos)</span>
        </div>
      </article>
    </div>

    <OndTabla
      v-else
      titulo="Declaratorias de emergencia y desastre"
      :subtitulo="sub"
      endpoint="/declaratorias"
      :query="() => ondQueries.declaratorias(ond)"
      :cols="cols"
      :rows="filas"
      :cargando="est.cargando"
      :error="est.error"
      vacio-texto="Sin declaratorias registradas con los filtros actuales."
      :tam-pagina="20"
    />

    <PdfPreviewModal
      :show="pdfModal.show"
      :doc="pdfModal.doc"
      :url="pdfModal.url"
      @close="cerrarPdf"
    />
  </div>
</template>

<style scoped>
.metricas-grupos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 16px; }
.metricas-grupo { min-width: 0; }
.metrica-grupo-titulo { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: var(--gray-500, #64748b); margin: 0 0 8px; }
.metricas-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.metrica-card { text-align: left; border: 1px solid var(--gray-200, #e2e8f0); background: #fff; border-radius: 12px; padding: 14px; cursor: pointer; transition: transform .12s, box-shadow .12s, border-color .12s; min-width: 0; }
.metrica-card:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(15,23,42,.07); }
.metrica-card.active { outline: 2px solid #D97706; outline-offset: 1px; }
.metrica-card.is-emergencia { background: #fffbeb; border-color: #fde68a; }
.metrica-card.is-desastre { background: #fef2f2; border-color: #fecaca; }
.metrica-top { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.metrica-badge { font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 999px; background: #eef2f7; color: #475569; text-transform: uppercase; letter-spacing: .03em; }
.metrica-badge.tipo { background: rgba(255,255,255,.7); }
.metrica-nombre { font-size: 13px; font-weight: 700; color: var(--gray-800, #1e293b); line-height: 1.3; min-height: 34px; }
.metrica-valor { font-size: 30px; font-weight: 800; line-height: 1; margin: 8px 0; color: var(--gray-900, #0f172a); }
.is-emergencia .metrica-valor { color: #b45309; }
.is-desastre .metrica-valor { color: #b91c1c; }
.metrica-foot { font-size: 11px; color: var(--gray-500, #64748b); }

.filtros-propio { display: flex; align-items: flex-end; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.filtro-group { display: flex; flex-direction: column; gap: 3px; min-width: 150px; }
.filtro-group label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--gray-500, #64748b); }
.input { padding: 6px 9px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; font-size: 12.5px; background: #fff; color: var(--gray-800, #1e293b); min-height: 32px; }
.btn-limpiar { padding: 7px 12px; border: 1px solid var(--gray-200, #e2e8f0); background: #fff; border-radius: 7px; font-size: 12px; font-weight: 600; color: var(--gray-600, #475569); cursor: pointer; }
.nota { font-size: 11.5px; color: var(--gray-500, #64748b); font-style: italic; max-width: 760px; }

.charts-grid { display: grid; grid-template-columns: 1fr; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }

.vista-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 6px 0 12px; flex-wrap: wrap; }
.vista-tabs { display: inline-flex; gap: 6px; }
.vista-tab { padding: 8px 12px; border-radius: 8px; border: 1px solid var(--gray-200, #e2e8f0); background: #fff; font-size: 12px; font-weight: 700; color: var(--gray-600, #475569); cursor: pointer; }
.vista-tab.active { background: var(--primary-50, #EFF6FF); color: var(--primary, #1A365D); border-color: #bfdbfe; }
.vista-count { font-size: 12px; color: var(--gray-500, #64748b); font-weight: 600; }

.estado-msg { padding: 20px; border: 1px dashed var(--gray-300, #cbd5e1); border-radius: 10px; color: var(--gray-500, #64748b); background: #fff; font-size: 13px; }
.estado-msg.error { color: #b91c1c; border-color: #fecaca; background: #fef2f2; }

.docs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.doc-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.doc-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.doc-badges { display: flex; gap: 6px; flex-wrap: wrap; }
.badge { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; padding: 4px 8px; border-radius: 999px; background: #f1f5f9; color: #475569; }
.b-mun { background: #e0f2fe; color: #0369a1; }
.b-dep { background: #ede9fe; color: #6d28d9; }
.b-emergencia { background: #fef3c7; color: #b45309; }
.b-desastre { background: #fee2e2; color: #b91c1c; }
.doc-origen { font-size: 11px; color: var(--gray-500, #64748b); font-weight: 600; }
.doc-title { margin: 0; font-size: 15px; font-weight: 800; color: var(--gray-900, #0f172a); line-height: 1.3; }
.doc-sub { margin: 0; font-size: 12px; color: var(--gray-500, #64748b); }
.doc-meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 12px; margin: 0; }
.doc-meta dt { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--gray-500, #64748b); margin-bottom: 2px; }
.doc-meta dd { margin: 0; font-size: 12.5px; color: var(--gray-800, #1e293b); word-break: break-word; }
.doc-actions { display: flex; align-items: center; gap: 10px; margin-top: auto; padding-top: 4px; flex-wrap: wrap; }
.btn-ver { display: inline-flex; align-items: center; gap: 7px; padding: 8px 12px; border-radius: 8px; border: 1px solid #bfdbfe; background: #eff6ff; color: #1d4ed8; font-size: 12px; font-weight: 700; cursor: pointer; }
.btn-ver:hover:not(:disabled) { background: #dbeafe; }
.btn-ver:disabled { opacity: .55; cursor: not-allowed; }
.btn-link { font-size: 12px; font-weight: 700; color: #0f766e; text-decoration: none; }
.btn-link:hover { text-decoration: underline; }
.btn-link.muted { color: var(--gray-500, #64748b); font-weight: 600; }

@media (max-width: 1200px) { .metricas-grupos { grid-template-columns: 1fr; } }
@media (max-width: 900px) { .docs-grid { grid-template-columns: 1fr; } }
@media (max-width: 700px) { .metricas-grid { grid-template-columns: 1fr; } .doc-meta { grid-template-columns: 1fr; } }
</style>
