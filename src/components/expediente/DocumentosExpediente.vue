<template>
  <section class="dxdoc-franja">
    <div class="dxdoc-head">
      <div class="dxdoc-titulos">
        <h2>{{ titulo }}</h2>
        <p v-if="subtitulo" class="dxdoc-sub">{{ subtitulo }}</p>
      </div>
      <div class="dxdoc-head-actions">
        <slot name="actions" />
        <span class="dxdoc-count">{{ total }} documento(s)</span>
      </div>
    </div>

    <div v-if="cargando" class="dxdoc-cargando">
      <div class="loading-spinner" style="width:22px;height:22px"></div>
      <span>Cargando documentos del EDAN y del RIDA…</span>
    </div>

    <div v-else-if="error && !docs.length" class="dxdoc-alert">{{ error }}</div>

    <div v-else-if="!docs.length" class="dxdoc-vacia">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      <p>Este expediente todavía no tiene documentos del EDAN ni del RIDA.</p>
      <p class="dxdoc-vacia-sub">Los documentos del EDAN y del evento RIDA aparecen aquí automáticamente.</p>
    </div>

    <div v-else class="dxdoc-scroll">
      <article v-for="d in docs" :key="d.key" class="dxdoc-card">
        <div class="dxdoc-top">
          <span class="dxdoc-nombre" :title="d.nombre">{{ d.nombre }}</span>
          <span
            class="dxdoc-origen"
            :class="d.origenClase"
            :title="d.origen === 'RIDA' ? 'Documento subido en un formulario del RIDA' : (d.origen === 'EDAN' ? 'Documento del EDAN' : 'Documento del expediente')"
          >{{ d.origen }}</span>
        </div>
        <span class="dxdoc-tipo" :title="d.tipo">{{ d.tipo }}</span>
        <div class="dxdoc-row">
          <span v-if="d.fecha" class="dxdoc-meta" :title="d.fecha">{{ d.fecha }}</span>
          <span v-if="d.firmaLabel" class="dxdoc-firma" :class="d.firmaOk ? 'sig-ok' : 'sig-none'" :title="d.firmaTooltip">
            <svg v-if="d.firmaOk" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <em>{{ d.firmaLabel }}</em>
          </span>
          <span v-else-if="d.chip" class="dxdoc-firma sig-none"><em>{{ d.chip }}</em></span>
        </div>
        <div class="dxdoc-actions">
          <button
            v-if="puedeVer(d)"
            type="button"
            class="btn btn-sm btn-primary dxdoc-btn"
            :disabled="abriendo === d.key"
            title="Ver documento"
            @click="verDoc(d)"
          >
            <svg v-if="abriendo === d.key" class="dxdoc-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
            <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            <span>{{ abriendo === d.key ? 'Abriendo…' : 'Ver documento' }}</span>
          </button>
          <button
            v-if="d.repoId"
            type="button"
            class="dxdoc-icon"
            :disabled="descargando === d.key"
            title="Descargar"
            @click="descargarDoc(d)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { repositorioService, origenLabel, origenClase, parseResultadoFirma, soloEdan } from '../../api/repositorio'
import type { RepositorioDoc } from '../../api/repositorio'
import { ridaEventosService } from '../../api/ridaEventos'

interface Props {
  idEventoRida?: number | null
  idEdan?: number | null
  titulo?: string
  subtitulo?: string
  /** Documentos propios del expediente (UMEE, REHAB…) que no viven en el repositorio. */
  extra?: any[]
  /** Etiqueta de origen para los documentos de `extra`. */
  origenExtra?: string
  /** Abre un documento de `extra` (los del repositorio se resuelven internamente). */
  verExtra?: (doc: any) => void | Promise<void>
}

const props = withDefaults(defineProps<Props>(), {
  idEventoRida: null,
  idEdan: null,
  titulo: 'Documentación de respaldo',
  subtitulo: '',
  extra: () => [],
  origenExtra: 'UMEE'
})

const emit = defineEmits<{ (e: 'total', total: number): void }>()

const docsRepo = ref<RepositorioDoc[]>([])
const cargando = ref(false)
const error = ref('')
const abriendo = ref<string | null>(null)
const descargando = ref<string | null>(null)

let ultimaClave = ''
let secuencia = 0
const urlsTemporales = new Set<string>()

interface BadgeFirma {
  ok: boolean
  label: string
  tooltip: string
}

interface DocVista {
  key: string
  nombre: string
  tipo: string
  fecha: string
  origen: string
  origenClase: string
  firmaLabel: string | null
  firmaTooltip: string
  firmaOk: boolean
  chip: string | null
  repoId: number | null
  raw: any
  extra: boolean
}

function docId(d: RepositorioDoc): number | null {
  const n = Number(d.id_documento ?? d.idDocumento)
  return Number.isFinite(n) && n > 0 ? n : null
}

function docNombre(d: RepositorioDoc): string {
  return String(d.nombre_documento ?? d.nombreDocumento ?? 'documento.pdf')
}

function docTipo(d: RepositorioDoc): string {
  if (d.tipo_nombre) return String(d.tipo_nombre)
  const td = d.tipo_documento ?? d.tipoDocumento
  if (td && typeof td === 'object') return String(td.nombre || 'Documento')
  if (typeof td === 'string' && td) return td
  return 'Documento'
}

function docFecha(d: RepositorioDoc): string {
  return String(d.fecha_documento ?? d.fechaDocumento ?? '')
}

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
      ok: true,
      label: `Firmado · ${total} ${total === 1 ? 'firma' : 'firmas'}`,
      tooltip: (rf?.mensaje || `Documento con firma digital (${total} ${total === 1 ? 'firma' : 'firmas'})`) + fechaTxt
    }
  }
  return {
    ok: false,
    label: 'Sin firma',
    tooltip: (rf?.mensaje || 'Sin registro de validación de firma') + fechaTxt
  }
}

function tipoExtra(d: any): string {
  const t = d?.tipoNombre ?? d?.tipo_nombre ?? d?.tipoDocumento ?? d?.tipo_documento
  if (t && typeof t === 'object') return String(t.nombre || 'Documento')
  if (typeof t === 'string' && t) return t
  return 'Documento'
}

const docsExtra = computed<any[]>(() => {
  const base = Array.isArray(props.extra) ? props.extra : []
  if (!base.length) return []
  const idsRepo = new Set<string>()
  for (const d of docsRepo.value) {
    const id = docId(d)
    if (id) idsRepo.add(String(id))
  }
  return base.filter((d) => {
    const id = Number(d?.idDocumento ?? d?.id_documento ?? 0)
    return !(Number.isFinite(id) && id > 0 && idsRepo.has(String(id)))
  })
})

const docs = computed<DocVista[]>(() => {
  const salida: DocVista[] = []
  for (const d of docsRepo.value) {
    const id = docId(d)
    const badge = firmaBadge(d)
    salida.push({
      key: `repo:${id ?? docNombre(d)}`,
      nombre: docNombre(d),
      tipo: docTipo(d),
      fecha: docFecha(d),
      origen: origenLabel(d),
      origenClase: origenClase(d),
      firmaLabel: badge.label,
      firmaTooltip: badge.tooltip,
      firmaOk: badge.ok,
      chip: null,
      repoId: id,
      raw: d,
      extra: false
    })
  }
  for (const d of docsExtra.value) {
    const id = Number(d?.idDocumento ?? d?.id_documento ?? d?.idSolicitudDocumento ?? 0)
    const nombre = String(d?.nombreDocumento ?? d?.nombre_documento ?? d?.nombre ?? `Documento #${id || ''}`)
    const valido = d?.valido
    salida.push({
      key: `extra:${id || nombre}`,
      nombre,
      tipo: tipoExtra(d),
      fecha: String(d?.fechaDocumento ?? d?.fecha_documento ?? d?.fechaSubida ?? d?.fecha ?? ''),
      origen: props.origenExtra,
      origenClase: 'es-umee',
      firmaLabel: null,
      firmaTooltip: '',
      firmaOk: false,
      chip: valido === true ? 'válido' : valido === false ? 'no válido' : null,
      repoId: Number.isFinite(id) && id > 0 ? id : null,
      raw: d,
      extra: true
    })
  }
  return salida
})

const total = computed(() => docs.value.length)

watch(total, (n) => emit('total', n), { immediate: true })

function registrarUrl(url: string): string {
  urlsTemporales.add(url)
  return url
}

/** Abre una URL en otra pestaña sin exponer la ventana de origen. */
function abrirUrl(url: string) {
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

function liberarUrls() {
  for (const url of urlsTemporales) URL.revokeObjectURL(url)
  urlsTemporales.clear()
}

async function cargar() {
  const idEv = Number(props.idEventoRida)
  if (!Number.isFinite(idEv) || idEv <= 0) {
    docsRepo.value = []
    error.value = ''
    return
  }

  let idEd = props.idEdan != null ? Number(props.idEdan) : null
  if (idEd != null && (!Number.isFinite(idEd) || idEd <= 0)) idEd = null

  if (idEd == null) {
    try {
      const ev = await ridaEventosService.obtener(idEv)
      const raw = Number(ev?.idEdan ?? 0)
      idEd = Number.isFinite(raw) && raw > 0 ? raw : null
    } catch {
      idEd = null
    }
  }

  const clave = `${idEv}::${idEd ?? 0}`
  if (clave === ultimaClave) return
  ultimaClave = clave
  const miSecuencia = ++secuencia
  cargando.value = true
  error.value = ''

  try {
    const [deRida, deEdan] = await Promise.allSettled([
      repositorioService.listarDocumentosEventoRida(idEv),
      idEd
        ? repositorioService.listarDocumentosEdan(idEd).then((lista) => lista.filter(soloEdan))
        : Promise.resolve<RepositorioDoc[]>([])
    ])
    if (miSecuencia !== secuencia) return

    if (deRida.status === 'rejected' && deEdan.status === 'rejected') {
      docsRepo.value = []
      error.value = 'No se pudieron cargar los documentos del EDAN ni del RIDA.'
      return
    }

    const deRidaLista = deRida.status === 'fulfilled' ? deRida.value : []
    const deEdanLista = deEdan.status === 'fulfilled' ? deEdan.value : []
    const vistos = new Set<string>()
    const combinados: RepositorioDoc[] = []
    for (const d of [...deRidaLista, ...deEdanLista]) {
      const k = String(d.id_documento ?? d.idDocumento ?? '')
      if (k) {
        if (vistos.has(k)) continue
        vistos.add(k)
      }
      combinados.push(d)
    }
    docsRepo.value = combinados
  } catch (e: any) {
    if (miSecuencia !== secuencia) return
    docsRepo.value = []
    error.value = 'No se pudieron cargar los documentos' + (e?.message ? `: ${e.message}` : '.')
  } finally {
    if (miSecuencia === secuencia) cargando.value = false
  }
}

watch(
  () => [props.idEventoRida, props.idEdan] as const,
  () => { void cargar() },
  { immediate: true }
)

function puedeVer(d: DocVista): boolean {
  if (d.extra) {
    return Boolean(d.raw?.url || props.verExtra)
  }
  return d.repoId != null
}

async function verDoc(d: DocVista) {
  if (d.extra) {
    if (d.raw?.url) {
      abrirUrl(String(d.raw.url))
      return
    }
    if (!props.verExtra) return
    abriendo.value = d.key
    try {
      await props.verExtra(d.raw)
    } finally {
      abriendo.value = null
    }
    return
  }

  if (!d.repoId) return
  // Abrimos la pestaña de inmediato (gesto del usuario) para que el navegador
  // no bloquee la descarga asíncrona del PDF.
  const ventana = window.open('', '_blank')
  abriendo.value = d.key
  error.value = ''
  try {
    const blob = await repositorioService.descargarDocumento(d.repoId)
    const url = registrarUrl(URL.createObjectURL(blob))
    if (ventana) ventana.location.href = url
    else abrirUrl(url)
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
      urlsTemporales.delete(url)
    }, 60000)
  } catch {
    if (ventana) ventana.close()
    error.value = 'No se pudo abrir el documento.'
  } finally {
    abriendo.value = null
  }
}

async function descargarDoc(d: DocVista) {
  if (!d.repoId) return
  descargando.value = d.key
  error.value = ''
  try {
    const blob = await repositorioService.descargarDocumento(d.repoId)
    const url = registrarUrl(URL.createObjectURL(blob))
    const a = document.createElement('a')
    a.href = url
    a.download = d.nombre || 'documento.pdf'
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
      urlsTemporales.delete(url)
    }, 1500)
  } catch {
    error.value = 'No se pudo descargar el documento.'
  } finally {
    descargando.value = null
  }
}

onBeforeUnmount(liberarUrls)
</script>

<style scoped>
.dxdoc-franja {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 12px 14px 6px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dxdoc-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.dxdoc-titulos h2 { font-size: 15px; font-weight: 800; color: var(--gray-800); margin: 0; }
.dxdoc-sub { font-size: 12px; color: var(--gray-500); margin: 3px 0 0; max-width: 620px; }
.dxdoc-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.dxdoc-count { font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }

.dxdoc-cargando { display: flex; align-items: center; gap: 8px; padding: 18px; font-size: 13px; color: var(--gray-500); }
.dxdoc-alert { padding: 10px 12px; font-size: 12.5px; color: var(--danger); background: var(--danger-light); border-radius: 8px; }
.dxdoc-vacia { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 26px 16px; border: 2px dashed var(--gray-200); border-radius: var(--radius-md); background: var(--gray-50); color: var(--gray-400); text-align: center; font-size: 13px; }
.dxdoc-vacia p { margin: 0; }
.dxdoc-vacia-sub { font-size: 11.5px; }

.dxdoc-scroll { display: flex; gap: 10px; overflow-x: auto; padding: 6px 2px 12px; scrollbar-width: thin; }

.dxdoc-card {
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
.dxdoc-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dxdoc-nombre {
  flex: 1;
  min-width: 0;
  min-height: 32px;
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
.dxdoc-origen { flex-shrink: 0; display: inline-flex; align-items: center; padding: 2px 6px; border-radius: 999px; border: 1px solid; font-size: 9px; font-weight: 700; letter-spacing: 0.4px; }
.dxdoc-origen.es-edan { background: #FFF3E9; color: #E67E22; border-color: #F6CFA9; }
.dxdoc-origen.es-rida { background: #EAF3FB; color: #2980B9; border-color: #BFDCF2; }
.dxdoc-origen.es-doc { background: var(--gray-100); color: var(--gray-600); border-color: var(--gray-200); }
.dxdoc-origen.es-umee { background: #F3E8FF; color: #7E22CE; border-color: #E9D5FF; }
.dxdoc-tipo { flex: none; min-width: 0; display: block; font-size: 11px; line-height: 1.25; font-weight: 700; color: var(--primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dxdoc-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.dxdoc-meta { font-size: 10.5px; color: var(--gray-500); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; }
.dxdoc-firma { flex-shrink: 0; display: inline-flex; align-items: center; gap: 4px; max-width: 62%; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 700; }
.dxdoc-firma em { font-style: normal; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dxdoc-firma.sig-ok { background: var(--success-light); color: var(--success-dark, #15803D); }
.dxdoc-firma.sig-none { background: var(--gray-100); color: var(--gray-500); }

.dxdoc-actions { display: flex; align-items: center; gap: 6px; margin-top: auto; padding-top: 6px; border-top: 1px dashed var(--gray-100); }
.dxdoc-btn { flex: 1; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: 5px; background: #C81E45; border: 1px solid #C81E45; color: #fff; font-weight: 700; }
.dxdoc-btn:hover:not(:disabled) { background: #B0193D; border-color: #B0193D; }
.dxdoc-icon { width: 28px; height: 28px; flex-shrink: 0; border-radius: 8px; border: 1px solid var(--gray-200); background: var(--white); color: var(--gray-500); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.dxdoc-icon:hover:not(:disabled) { background: var(--gray-50); color: var(--gray-700); }
.dxdoc-icon:disabled { opacity: 0.6; cursor: wait; }
.dxdoc-spin { animation: dxdocSpin 0.9s linear infinite; }
@keyframes dxdocSpin { to { transform: rotate(360deg); } }
</style>
