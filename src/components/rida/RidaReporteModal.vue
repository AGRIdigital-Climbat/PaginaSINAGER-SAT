<template>
  <Teleport to="body">
    <div v-if="visible" class="rrep-overlay" @click.self="emit('close')">
      <div class="rrep-modal">
        <header class="rrep-head">
          <div>
            <h2 class="rrep-title">Reporte de necesidades e integrantes</h2>
            <p class="rrep-sub">{{ nombreArchivo || 'Vista previa del PDF' }}</p>
          </div>
          <div class="rrep-actions">
            <button type="button" class="btn btn-primary btn-sm" :disabled="!pdf" @click="emit('descargar')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Descargar PDF
            </button>
            <button type="button" class="btn-close" title="Cerrar" @click="emit('close')">✕</button>
          </div>
        </header>

        <div class="rrep-body">
          <div v-if="error || errorRender" class="rrep-aviso rrep-aviso--error">{{ error || errorRender }}</div>
          <div v-else-if="cargando" class="rrep-aviso">Generando reporte…</div>
          <div v-else-if="!pdf" class="rrep-aviso">Sin reporte generado.</div>
          <template v-else>
            <div v-if="renderizando" class="rrep-progreso">
              <span class="rrep-spin"></span>
              Renderizando vista previa… {{ paginaActual }}/{{ paginasTotal }}
            </div>
            <div ref="paginas" class="rrep-paginas"></div>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
/**
 * Vista previa del reporte RIDA: renderiza el PDF de pdfmake con pdfjs-dist
 * como páginas canvas (patrón de `EdanPdfPreview.vue.stable`).
 * En pdfmake 0.3.11 `getBuffer()` devuelve una
 * promesa (no usa callbacks); se mantiene un respaldo por callback por si
 * cambia la firma.
 */
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import * as pdfjsLib from 'pdfjs-dist'

const props = withDefaults(
  defineProps<{
    visible: boolean
    pdf?: any
    nombreArchivo?: string
    cargando?: boolean
    error?: string
  }>(),
  { pdf: null, nombreArchivo: '', cargando: false, error: '' }
)

const emit = defineEmits<{ close: []; descargar: [] }>()

const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const paginas = ref<HTMLElement | null>(null)
const renderizando = ref(false)
const paginaActual = ref(0)
const paginasTotal = ref(0)
const errorRender = ref('')
let pdfDoc: any = null
let renderToken = 0

/** Buffer del PDF: promesa (0.3.11) con respaldo por callback. */
async function obtenerBuffer(pdf: any): Promise<Uint8Array> {
  const directo = await pdf.getBuffer()
  if (directo) return new Uint8Array(directo as ArrayBuffer)
  return await new Promise<Uint8Array>((resolve, reject) => {
    try {
      pdf.getBuffer((b: any) => resolve(new Uint8Array(b)))
    } catch (e) {
      reject(e)
    }
  })
}

async function renderizar(): Promise<void> {
  if (!props.pdf) return
  const token = ++renderToken
  renderizando.value = true
  errorRender.value = ''
  paginaActual.value = 0
  paginasTotal.value = 0
  try {
    const buf = await obtenerBuffer(props.pdf)
    if (token !== renderToken) return

    pdfDoc = await pdfjsLib.getDocument({ data: buf }).promise
    if (token !== renderToken) return
    paginasTotal.value = pdfDoc.numPages

    await nextTick()
    const cont = paginas.value
    if (!cont) return
    cont.innerHTML = ''

    const contW = cont.clientWidth || 612
    const scale = Math.min(1.1, contW / 612) // LETTER ≈ 612pt
    for (let i = 1; i <= pdfDoc.numPages; i++) {
      if (token !== renderToken) return
      const page = await pdfDoc.getPage(i)
      const viewport = page.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.className = 'rrep-pagina'
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      cont.appendChild(canvas)
      const ctx = canvas.getContext('2d')!
      await page.render({ canvasContext: ctx, viewport }).promise
      paginaActual.value = i
    }
  } catch (e: any) {
    if (token === renderToken) {
      errorRender.value = e?.message || 'No se pudo renderizar la vista previa del PDF.'
    }
  } finally {
    if (token === renderToken) renderizando.value = false
  }
}

function limpiar() {
  renderToken++
  renderizando.value = false
  paginaActual.value = 0
  paginasTotal.value = 0
  errorRender.value = ''
  if (pdfDoc) {
    pdfDoc.destroy?.()
    pdfDoc = null
  }
  if (paginas.value) paginas.value.innerHTML = ''
}

watch(
  () => [props.visible, props.pdf] as const,
  ([visible]) => {
    if (visible && props.pdf && !props.cargando) {
      renderizar()
    } else if (!visible) {
      limpiar()
    }
  }
)

onBeforeUnmount(limpiar)
</script>

<style scoped>
.rrep-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1150;
  padding: 24px;
}
.rrep-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: min(780px, 100%);
  height: min(820px, calc(100vh - 48px));
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.rrep-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--gray-100);
  background: linear-gradient(135deg, var(--rida) 0%, var(--rida-dark) 100%);
  flex-shrink: 0;
}
.rrep-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--white);
  margin: 0;
}
.rrep-sub {
  font-size: 12px;
  color: var(--rida-light);
  margin: 2px 0 0;
  opacity: 0.9;
}
.rrep-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.rrep-head .btn-close {
  background: rgba(255, 255, 255, 0.15);
  color: var(--white);
}
.rrep-head .btn-close:hover {
  background: rgba(255, 255, 255, 0.3);
  color: var(--white);
}
.rrep-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 16px;
  background: #1E293B; /* slate-800: la hoja blanca del PDF resalta sobre el fondo */
  display: flex;
  flex-direction: column;
  align-items: center;
}
.rrep-paginas {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  align-items: center;
}
.rrep-pagina {
  background: var(--white);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  border-radius: 4px;
  max-width: 100%;
}
.rrep-aviso {
  margin: auto;
  padding: 14px 18px;
  border-radius: var(--radius-md);
  background: var(--rida-light);
  color: var(--rida-dark);
  font-size: 13px;
  font-weight: 600;
}
.rrep-aviso--error {
  background: var(--danger-light);
  color: var(--danger-dark);
}
.rrep-progreso {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  color: var(--rida-dark);
  font-size: 12.5px;
  font-weight: 700;
  box-shadow: var(--shadow-sm);
  margin-bottom: 12px;
}
.rrep-spin {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--rida-light);
  border-top-color: var(--rida);
  animation: rrep-girar 0.7s linear infinite;
}
@keyframes rrep-girar {
  to { transform: rotate(360deg); }
}
</style>
