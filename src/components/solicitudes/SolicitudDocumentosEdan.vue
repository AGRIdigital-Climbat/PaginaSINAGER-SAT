<script setup lang="ts">
/* Documentos de la solicitud: se leen del repositorio EDAN/RIDA del formulario
   (`GET /repositorio/rida/formularios/{id}/documentos` y el filtro equivalente).
   Solo la nota de solicitud se carga aquí; el resto llega desde EDAN. */
import { ref, watch } from 'vue'
import { solicitudesService } from '../../api/solicitudes'
import { repositorioService } from '../../api/repositorio'
import type { RepositorioDoc } from '../../api/repositorio'
import { fecha, mensajeError } from '../../utils/solicitudes'

const props = defineProps<{ idFormularios: number[]; nombreModalidad?: string | null }>()

const docs = ref<RepositorioDoc[]>([])
const cargando = ref(false)
const error = ref('')
const descargando = ref<number | null>(null)

/** Documentos de un formulario; respaldo por el filtro del repositorio. */
async function cargarDocsDeFormulario(idFormulario: number): Promise<RepositorioDoc[]> {
  try {
    return await solicitudesService.documentosFormulario(idFormulario)
  } catch (e: any) {
    console.error('[solicitudes] no se pudieron listar los documentos EDAN', idFormulario, e.response?.status, e.response?.data)
    try {
      return await solicitudesService.filtrarDocumentosEdan({ idFormularioRida: idFormulario })
    } catch (e2) {
      console.error('[solicitudes] tampoco se pudo consultar el repositorio', idFormulario, e2)
      return []
    }
  }
}

async function cargar() {
  const ids = props.idFormularios ?? []
  if (!ids.length) {
    docs.value = []
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const lotes = await Promise.all(ids.map(cargarDocsDeFormulario))
    const vistos = new Set<string>()
    const unicos: RepositorioDoc[] = []
    for (const d of lotes.flat()) {
      const k = String(d.idDocumento ?? d.id_documento ?? d.nombre_documento ?? '')
      if (k && vistos.has(k)) continue
      if (k) vistos.add(k)
      unicos.push(d)
    }
    docs.value = unicos
  } finally {
    cargando.value = false
  }
}

async function descargar(doc: RepositorioDoc) {
  const id = doc.idDocumento ?? doc.id_documento
  if (!id) return
  descargando.value = id
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = doc.nombreDocumento ?? doc.nombre_documento ?? `documento-${id}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    descargando.value = null
  }
}

function nombre(doc: RepositorioDoc): string {
  return doc.nombreDocumento ?? doc.nombre_documento ?? `Documento #${doc.idDocumento ?? doc.id_documento}`
}

function tipo(doc: RepositorioDoc): string {
  const t: any = doc.tipoDocumento ?? doc.tipo_documento
  if (!t) return 'Documento'
  return t.nombre ?? t.nombreTipo ?? t.descripcion ?? 'Documento'
}

function fechaDoc(doc: RepositorioDoc): string {
  return fecha(doc.fechaDocumento ?? doc.fecha_documento)
}

watch(() => props.idFormularios.join(','), cargar, { immediate: true })
defineExpose({ recargar: cargar })
</script>

<template>
  <div class="sol-panel">
    <header class="sol-panel-head">
      <div>
        <h3>Documentos del EDAN</h3>
        <p class="sol-panel-sub">
          Adjuntos generados al llenar el formulario EDAN de esta localidad
          <template v-if="nombreModalidad"> · {{ nombreModalidad }}</template>.
        </p>
      </div>
      <button type="button" class="btn btn-sm btn-ghost" :disabled="cargando" @click="cargar">
        Recargar
      </button>
    </header>

    <div v-if="cargando" class="sol-hint">Cargando documentos…</div>
    <div v-else-if="error" class="sol-error">{{ error }}</div>
    <p v-else-if="!docs.length" class="sol-hint">
      Este formulario EDAN no tiene documentos cargados.
    </p>

    <ul v-else class="sol-docs">
      <li v-for="d in docs" :key="d.idDocumento ?? d.id_documento" class="sol-doc">
        <span class="sol-doc-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </span>
        <div class="sol-doc-main">
          <strong>{{ nombre(d) }}</strong>
          <span class="sol-doc-meta">
            {{ tipo(d) }} · {{ fechaDoc(d) }}
            <span v-if="d.cantidadFirmas ?? d.cantidad_firmas" class="sol-doc-firma">
              · {{ (d.cantidadFirmas ?? d.cantidad_firmas) }} firma(s)
            </span>
          </span>
        </div>
        <button
          type="button"
          class="btn btn-sm btn-ghost"
          :disabled="descargando === (d.idDocumento ?? d.id_documento)"
          @click="descargar(d)"
        >
          {{ descargando === (d.idDocumento ?? d.id_documento) ? 'Descargando…' : 'Descargar' }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.sol-panel {
  background: var(--white, #fff);
  border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-md, 10px);
  padding: 16px;
}
.sol-panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sol-panel-head h3 { font-size: 14px; font-weight: 700; color: var(--gray-800, #1f2937); margin: 0 0 3px; }
.sol-panel-sub { font-size: 12px; color: var(--gray-500, #6b7280); margin: 0; }
.sol-hint { padding: 16px; text-align: center; font-size: 13px; color: var(--gray-500, #6b7280); }
.sol-error { padding: 12px; font-size: 13px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }

.sol-docs { list-style: none; margin: 14px 0 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.sol-doc { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px; }
.sol-doc-icon { display: inline-flex; color: var(--gray-400, #9ca3af); }
.sol-doc-icon svg { width: 18px; height: 18px; }
.sol-doc-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.sol-doc-main strong { font-size: 13px; font-weight: 600; color: var(--gray-800, #1f2937); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sol-doc-meta { font-size: 11.5px; color: var(--gray-500, #6b7280); }
.sol-doc-firma { color: #15803d; }
</style>
