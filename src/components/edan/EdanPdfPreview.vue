<template>
  <Teleport to="body">
    <div v-if="visible" class="pdf-modal-overlay">
      <div class="pdf-modal">
        <div class="pdf-modal-header">
          <div class="pdf-modal-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
            <span>Vista previa del EDAN</span>
            <span class="pdf-modal-sub">{{ nombreArchivo }}</span>
          </div>
          <div class="pdf-modal-actions">
            <label class="modo-toggle" title="Desactivado (por defecto): muestra todas las secciones completas; las tablas sin datos se rellenan con filas en blanco. Activado: muestra solo las secciones con datos. Aplica a la vista previa y al PDF descargado.">
              <input type="checkbox" :checked="modoPrueba" @change="toggleModo($event)" />
              <span class="modo-toggle-slider"></span>
              <span class="modo-toggle-label">Mostrar solo secciones con datos</span>
            </label>
            <button type="button" class="btn btn-primary btn-sm" :disabled="generandoPdf || !pdfListo" @click="descargarPdf">
              <div v-if="generandoPdf" class="spinner-mini"></div>
              <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              {{ generandoPdf ? 'Generando...' : pdfListo ? 'Descargar PDF' : 'Ajustando...' }}
            </button>
            <button type="button" class="btn-close" @click="cerrar">&times;</button>
          </div>
        </div>
        <div class="pdf-modal-body">
          <template v-if="pdfRaw && visible">
            <div ref="pagesRef" class="pdf-pages"></div>
            <div v-if="renderizando" class="pdf-loading">
              <div class="spinner-mini"></div>
              <span>Generando vista previa del PDF...</span>
            </div>
            <div v-else-if="!pdfListo" class="pdf-loading">
              <span>{{ errorPreview || 'No se pudo previsualizar el PDF.' }}</span>
            </div>
          </template>
          <iframe v-else ref="iframeRef" v-if="visible" :srcdoc="html" class="pdf-frame" title="Vista previa del EDAN"></iframe>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount, watch, nextTick } from 'vue'
import { descargarEdanPdf } from '../../services/edanPdfMake'
import { generarPdfEdan } from '../../services/edanPdfMake'
import * as pdfjsLib from 'pdfjs-dist'

const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const props = defineProps<{
  visible: boolean
  html: string
  nombreArchivo: string
  modoPrueba: boolean
  pdfRaw?: Record<string, any> | null
  pdfTiposEvento?: any[] | null
}>()

const emit = defineEmits<{
  (e: 'cerrar'): void
  (e: 'modoPruebaCambio', valor: boolean): void
}>()

const iframeRef = ref<HTMLIFrameElement | null>(null)
const pagesRef = ref<HTMLDivElement | null>(null)
const generandoPdf = ref(false)
const renderizando = ref(false)
const pdfListo = ref(false)
const errorPreview = ref('')
let pdfDoc: any = null
let renderToken = 0
let pollingTimer: ReturnType<typeof setInterval> | null = null
let readyTimer: ReturnType<typeof setInterval> | null = null

function toggleModo(e: Event) {
  emit('modoPruebaCambio', (e.target as HTMLInputElement).checked)
}

function cerrar() {
  emit('cerrar')
}

async function renderVistaVectorial() {
  if (!props.pdfRaw) return
  renderToken++
  const token = renderToken
  renderizando.value = true
  pdfListo.value = false
  errorPreview.value = ''
  detenerPollingListo()
  try {
    if (pdfDoc) {
      await pdfDoc.destroy().catch(() => {})
      pdfDoc = null
    }
    const { pdf } = await generarPdfEdan({ ...props.pdfRaw, modoPrueba: !props.modoPrueba }, props.pdfTiposEvento || undefined)
    const buf = await pdf.getBuffer()
    const data = new Uint8Array(buf)
    pdfDoc = await pdfjsLib.getDocument({ data }).promise
    if (token !== renderToken) return
    await nextTick()
    const container = pagesRef.value
    if (!container) return
    container.innerHTML = ''
    const contW = container.clientWidth || 800
    const scale = Math.min(1.1, contW / 612)
    for (let i = 1; i <= pdfDoc.numPages; i++) {
      const page = await pdfDoc.getPage(i)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.className = 'pdf-page'
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      container.appendChild(canvas)
      const ctx = canvas.getContext('2d')!
      await page.render({ canvasContext: ctx, viewport }).promise
    }
    if (token === renderToken) pdfListo.value = true
  } catch (e) {
    console.error('Error al previsualizar PDF vectorial:', e)
    if (token === renderToken) {
      pdfListo.value = false
      errorPreview.value = e instanceof Error ? e.message : 'No se pudo previsualizar el PDF.'
    }
  } finally {
    if (token === renderToken) renderizando.value = false
  }
}

function detenerPollingListo() {
  if (readyTimer) {
    clearInterval(readyTimer)
    readyTimer = null
  }
}

function iniciarPollingListo() {
  detenerPollingListo()
  readyTimer = setInterval(() => {
    const win = iframeRef.value?.contentWindow as any
    pdfListo.value = win?.__edanPdfReady === true
  }, 250)
}

watch(
  () => props.visible,
  (v) => {
    if (!v) {
      pdfListo.value = false
      renderizando.value = false
      detenerPollingListo()
      renderToken++
      if (pdfDoc) {
        pdfDoc.destroy().catch(() => {})
        pdfDoc = null
      }
      return
    }
    if (props.pdfRaw) renderVistaVectorial()
    else iniciarPollingListo()
  },
  { immediate: true }
)

watch(
  () => props.html,
  () => {
    if (!props.visible) return
    if (props.pdfRaw) renderVistaVectorial()
    else {
      pdfListo.value = false
      detenerPollingListo()
      iniciarPollingListo()
    }
  }
)

watch(
  () => props.modoPrueba,
  () => {
    if (props.visible && props.pdfRaw) renderVistaVectorial()
  }
)

watch(
  () => props.pdfRaw,
  () => {
    if (props.visible && props.pdfRaw) renderVistaVectorial()
  }
)

async function descargarPdf() {
  if (generandoPdf.value) return

  if (props.pdfRaw) {
    generandoPdf.value = true
    try {
      await descargarEdanPdf({ ...props.pdfRaw, modoPrueba: !props.modoPrueba }, props.pdfTiposEvento || undefined)
    } catch (e: any) {
      console.error('Error al descargar PDF:', e)
      window.alert(e?.message || 'Error al generar el PDF. Intente de nuevo.')
    } finally {
      generandoPdf.value = false
    }
    return
  }

  if (!pdfListo.value) {
    window.alert('La vista previa aún se está ajustando. Espere un momento e intente de nuevo.')
    return
  }

  const iframe = iframeRef.value
  if (!iframe?.contentWindow) {
    window.alert('No se pudo acceder a la vista previa. Intente de nuevo.')
    return
  }

  const win = iframe.contentWindow as any
  if (typeof win.__edanDownloadPDF !== 'function' || win.__edanPdfReady !== true) {
    window.alert('El generador PDF no está listo. Espere a que la vista previa cargue completamente.')
    return
  }

  generandoPdf.value = true

  try {
    win.__edanDownloadPDF()
  } catch (e: any) {
    console.error('Error al descargar PDF:', e)
    window.alert(e?.message || 'Error al generar el PDF. Intente de nuevo.')
    generandoPdf.value = false
    return
  }

  pollingTimer = setInterval(() => {
    try {
      const isStillGenerating = win.__edanIsGenerating?.value
      if (isStillGenerating === false) {
        clearInterval(pollingTimer!)
        pollingTimer = null
        generandoPdf.value = false
      }
    } catch {
      clearInterval(pollingTimer!)
      pollingTimer = null
      generandoPdf.value = false
    }
  }, 300)
}

onBeforeUnmount(() => {
  if (pollingTimer) {
    clearInterval(pollingTimer)
    pollingTimer = null
  }
  if (readyTimer) {
    clearInterval(readyTimer)
    readyTimer = null
  }
})
</script>

<style scoped>
.pdf-modal-overlay {
  position: fixed; inset: 0; background: rgba(9, 13, 20, 0.72); z-index: 300;
  display: flex; align-items: center; justify-content: center; padding: 18px;
}
.pdf-modal {
  background: #fff; border-radius: 12px; width: min(880px, 96vw); height: min(640px, 92vh);
  display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 18px 60px rgba(0,0,0,0.35);
}
.pdf-modal-header {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 12px 16px; border-bottom: 1px solid #e6e2dc;
}
.pdf-modal-title { display: flex; align-items: center; gap: 8px; color: #23313F; font-weight: 700; font-size: 14px; }
.pdf-modal-title svg { color: #F0552D; }
.pdf-modal-sub { color: #8a7a68; font-weight: 500; font-size: 12px; }
.pdf-modal-actions { display: flex; align-items: center; gap: 8px; }
.pdf-modal-body { flex: 1; overflow: hidden; background: #3a434f; position: relative; }
.pdf-frame { width: 100%; height: 100%; border: 0; background: #fff; }
.pdf-pages {
  width: 100%; height: 100%; overflow: auto; display: flex; flex-direction: column;
  align-items: center; gap: 14px; padding: 16px; box-sizing: border-box;
}
.pdf-page {
  max-width: 100%; height: auto; background: #fff; box-shadow: 0 4px 20px rgba(0,0,0,0.45);
  border-radius: 2px;
}
.pdf-loading {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 12px; color: #fff; font-size: 13px; font-weight: 500; background: #3a434f; z-index: 2;
}

.btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid transparent; border-radius: 8px;
  font: inherit; font-size: 13px; font-weight: 600; padding: 8px 14px; cursor: pointer; transition: 0.15s; }
.btn-sm { padding: 6px 10px; font-size: 12px; }
.btn-primary { background: #16a34a; color: #fff; }
.btn-primary:hover { background: #15803d; }
.btn-primary:disabled { opacity: 0.6; cursor: wait; }
.btn-close { border: 0; background: #f2efe9; color: #4a4238; width: 30px; height: 30px; border-radius: 8px;
  font-size: 20px; line-height: 1; cursor: pointer; }
.btn-close:hover { background: #e7e1d6; }

.modo-toggle { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; user-select: none;
  font-size: 12px; font-weight: 600; color: #3d3a36; }
.modo-toggle input { position: absolute; opacity: 0; width: 0; height: 0; }
.modo-toggle-slider { position: relative; width: 34px; height: 18px; background: #d1ccc4; border-radius: 999px;
  transition: 0.18s; flex: none; }
.modo-toggle-slider::after { content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px;
  background: #fff; border-radius: 50%; transition: 0.18s; }
.modo-toggle input:checked + .modo-toggle-slider { background: #16a34a; }
.modo-toggle input:checked + .modo-toggle-slider::after { transform: translateX(16px); }
.modo-toggle-label { white-space: nowrap; }

.spinner-mini {
  width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
