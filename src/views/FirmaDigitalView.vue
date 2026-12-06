<template>
  <div class="firma-digital-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Validar firma digital</h1>
        <p class="page-subtitle">Valida aquí los PDF firmados con tu token USB (Jacobitus) y revisa el detalle de cada firma</p>
      </div>
      <div class="header-actions">
        <div class="download-wrap">
          <button class="btn btn-secondary btn-download" @click="showDownloadMenu = !showDownloadMenu" title="Descargar e instalar Jacobitus">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Descargar Jacobitus
            <svg class="chevron" :class="{ open: showDownloadMenu }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
          <div v-if="showDownloadMenu" class="menu-backdrop" @click="showDownloadMenu = false"></div>
          <div v-if="showDownloadMenu" class="download-menu card">
            <a v-for="d in jacobitusDownloads" :key="d.label" :href="d.url" target="_blank" rel="noopener" download @click="showDownloadMenu = false">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
              <span class="menu-label">{{ d.label }}</span>
              <span class="menu-hint">{{ d.hint }}</span>
            </a>
            <a class="menu-oficial" :href="jacobitusOficialUrl" target="_blank" rel="noopener" @click="showDownloadMenu = false">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              <span class="menu-label">Página oficial</span>
              <span class="menu-hint">Versiones actuales</span>
            </a>
          </div>
        </div>
      </div>
    </div>

    <div class="aviso" role="note">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <div>
        <b>Tu firma se realiza en tu equipo.</b>
        <p>Conecta tu token, abre <b>Jacobitus Escritorio</b>, firma tu documento y guárdalo. Aquí te mostramos cómo hacerlo y luego puedes validar tu PDF firmado.</p>
      </div>
    </div>

    <div class="main-layout">
      <aside class="sidebar">
        <section class="card">
          <h3 class="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            ¿Qué necesitas?
          </h3>
          <ul class="req-lista">
            <li>
              <span class="req-check">✓</span>
              Token USB con certificado digital vigente
            </li>
            <li>
              <span class="req-check">✓</span>
              Jacobitus Escritorio instalado en tu PC
            </li>
            <li>
              <span class="req-check">✓</span>
              PIN del token (entregado por tu ECA)
            </li>
            <li>
              <span class="req-check">✓</span>
              Documento PDF original a firmar
            </li>
          </ul>
        </section>

        <section class="card card-guia">
          <h3 class="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
            </svg>
            Pasos para firmar
          </h3>
          <ol class="pasos-lista">
            <li v-for="paso in pasos" :key="paso.numero" class="paso-item">
              <span class="paso-num">{{ paso.numero }}</span>
              <div class="paso-contenido">
                <strong>{{ paso.titulo }}</strong>
                <p>{{ paso.detalle }}</p>
              </div>
            </li>
          </ol>
        </section>
      </aside>

      <main class="content">
        <section id="validar" class="card val-card">
          <div class="val-head">
            <h3 class="card-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
              Validar PDF firmado
            </h3>
          </div>

          <div
            class="dropzone"
            :class="{ dragover, 'has-file': !!documentFile }"
            @dragover.prevent="dragover = true"
            @dragleave="dragover = false"
            @drop.prevent="handleDrop"
          >
            <input type="file" ref="fileInput" @change="handleFile" accept=".pdf,application/pdf" hidden />
            <template v-if="!documentFile">
              <div class="dropzone-content" @click="fileInput?.click()">
                <span class="dz-icono">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                    <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
                    <polyline points="12 12 12 22"/>
                    <path d="m8 16 4-4 4 4"/>
                  </svg>
                </span>
                <div>
                  <p class="dropzone-title">Arrastra tu PDF firmado</p>
                  <p class="dropzone-hint">o haz clic para seleccionarlo · máx. 20 MB</p>
                </div>
              </div>
            </template>
            <div v-else class="file-load">
              <span class="file-load-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                <span class="file-load-check">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </span>
              </span>
              <div class="file-load-info">
                <strong :title="documentFile.name">{{ documentFile.name }}</strong>
                <span>{{ formatSize(documentFile.size) }} · Listo para validar</span>
              </div>
              <button type="button" class="btn-quitar" @click="limpiarArchivo" title="Quitar documento">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
                Quitar
              </button>
            </div>
          </div>

          <div v-if="documentFile && pdfPreviewUrl" class="preview-window">
            <div class="preview-toolbar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              <span class="preview-name" :title="documentFile.name">{{ documentFile.name }}</span>
              <a :href="pdfPreviewUrl" target="_blank" rel="noopener" class="preview-open" title="Abrir en pestaña nueva">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                  <polyline points="15 3 21 3 21 9"/>
                  <line x1="10" y1="14" x2="21" y2="3"/>
                </svg>
                Abrir
              </a>
            </div>
            <iframe :src="pdfPreviewUrl" title="Previsualización del PDF" class="pdf-frame"></iframe>
            <div class="meta-chips">
              <div class="meta-chip">
                <span class="meta-chip-label">Tamaño</span>
                <span class="meta-chip-value">{{ formatSize(documentFile.size) }}</span>
              </div>
              <div class="meta-chip">
                <span class="meta-chip-label">Tipo</span>
                <span class="meta-chip-value">{{ documentFile.type || 'application/pdf' }}</span>
              </div>
              <div class="meta-chip">
                <span class="meta-chip-label">Modificado</span>
                <span class="meta-chip-value">{{ formatoFechaModificada(documentFile.lastModified ? new Date(documentFile.lastModified) : null) }}</span>
              </div>
            </div>
          </div>

          <button class="btn btn-block btn-validar" :class="documentFile ? 'btn-success' : 'btn-primary'" :disabled="!documentFile || cargando" @click="validar">
            <svg v-if="!cargando" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
            <span v-if="cargando" class="spinner"></span>
            {{ cargando ? 'Validando…' : 'Validar firmas' }}
          </button>

          <div v-if="cargando" class="val-aviso">
            <span class="spinner"></span>
            Consultando el servicio de validación de AGETIC, esto puede tardar unos segundos…
          </div>

          <div v-if="errorMensaje" class="result-box result-error">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <div class="result-texto">
              <strong>No se pudo validar el documento</strong>
              <p>{{ errorMensaje }}</p>
            </div>
          </div>

          <div v-if="resultado" class="result-wrap">
            <div class="result-box" :class="resultadoOk ? 'result-ok' : 'result-error'">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <template v-if="resultadoOk">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </template>
                <template v-else>
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="15" y1="9" x2="9" y2="15"/>
                  <line x1="9" y1="9" x2="15" y2="15"/>
                </template>
              </svg>
              <div class="result-texto">
                <strong>{{ resultadoOk ? 'Firma(s) válida(s)' : 'Sin firmas válidas' }}</strong>
                <p>{{ resultado.mensaje }}</p>
                <p v-if="resultado.codigoHash" class="result-hash" :title="resultado.codigoHash">
                  Hash: <code>{{ resultado.codigoHash }}</code>
                </p>
              </div>
              <span class="result-count">{{ resultado.cantidad_firmas }}</span>
            </div>

            <div v-for="(firma, idx) in resultado.firmas" :key="idx" class="signature-card">
              <div class="sig-header">
                <div class="sig-idx">Firma {{ idx + 1 }}</div>
                <span class="sig-badge" :class="firmaValida(firma) ? 'sig-badge-ok' : 'sig-badge-bad'">
                  {{ firmaValida(firma) ? 'Válida' : 'Rechazada' }}
                </span>
              </div>
              <div class="sig-details">
                <div class="sig-detail">
                  <span class="sig-label">Firmante</span>
                  <span class="sig-value">{{ firma.certificado?.nombreSignatario || '—' }}</span>
                </div>
                <div class="sig-detail">
                  <span class="sig-label">C.I.</span>
                  <span class="sig-value">{{ firma.certificado?.ciSignatario || firma.certificado?.ci || '—' }}</span>
                </div>
                <div class="sig-detail">
                  <span class="sig-label">Organización</span>
                  <span class="sig-value">{{ firma.certificado?.organizacionSignatario || '—' }}</span>
                </div>
                <div class="sig-detail">
                  <span class="sig-label">Cargo</span>
                  <span class="sig-value">{{ firma.certificado?.cargoSignatario || '—' }}</span>
                </div>
                <div class="sig-detail">
                  <span class="sig-label">Email</span>
                  <span class="sig-value">{{ firma.certificado?.correoElectronicoSignatario || firma.certificado?.emailSignatario || '—' }}</span>
                </div>
                <div class="sig-detail">
                  <span class="sig-label">Fecha de firma</span>
                  <span class="sig-value">{{ formatearFechaFirma(firma.fechaFirma) || '—' }}</span>
                </div>
              </div>
              <div class="sig-checks">
                <span class="sig-check" :class="checkClase(firma.noModificado)">Documento no modificado</span>
                <span class="sig-check" :class="checkClase(firma.cadenaConfianza)">Cadena de confianza</span>
                <span class="sig-check" :class="checkClase(firma.firmadoDuranteVigencia)">Firmado en vigencia</span>
                <span class="sig-check" :class="checkClase(firma.firmadoAntesRevocacion)">Firmado antes de revocación</span>
                <span class="sig-check" :class="checkClase(firma.timeStamp)">Sello de tiempo</span>
              </div>
              <div v-if="firma.certificado?.nombreECA" class="sig-footer">
                Certificado emitido por: <b>{{ firma.certificado.nombreECA }}</b>
                <template v-if="firma.certificado?.organizacionECA"> ({{ firma.certificado.organizacionECA }})</template>
                <template v-if="firma.certificado?.tipoCertificado"> · {{ firma.certificado.tipoCertificado }}</template>
              </div>
            </div>
          </div>
        </section>

        <section class="card seg-card">
          <h3 class="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            Seguridad
          </h3>
          <p>La firma se genera dentro de tu token USB con tu PIN personal. Tus claves y documentos no salen de tu equipo.</p>
        </section>

        <section class="enlaces">
          <h3 class="card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
            </svg>
            Enlaces útiles
          </h3>
          <div class="enlaces-grid">
            <a v-for="enlace in enlaces" :key="enlace.titulo" :href="enlace.url" target="_blank" rel="noopener" class="enlace-item">
              <span class="enlace-icono" :class="enlace.tipo">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" v-html="enlace.svgPath"></svg>
              </span>
              <span class="enlace-info">
                <strong>{{ enlace.titulo }}</strong>
              </span>
              <svg class="enlace-flecha" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </a>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  firmaDigitalService,
  formatearFechaFirma,
  type FirmaDigitalResultado,
  type FirmaInfo,
} from '../api/firmaDigital'

const jacobitusDownloads = [
  { label: 'Windows (64 bits)', url: 'https://descargar.firmadigital.bo/jacobitus-escritorio/2.0.0/jacobitus-escritorio-2.0.0-x64.msi', hint: 'Instalador .msi' },
  { label: 'Windows (32 bits)', url: 'https://descargar.firmadigital.bo/jacobitus-escritorio/2.0.0/jacobitus-escritorio-2.0.0-x86.msi', hint: 'Instalador .msi' },
  { label: 'Linux (Deb/Ubuntu)', url: 'https://descargar.firmadigital.bo/jacobitus-escritorio/2.0.0/jacobitus-escritorio-2.0.0-x64.deb', hint: 'Paquete .deb' },
]
const jacobitusOficialUrl = 'https://firmadigital.bo/herramientas/jacobitus-escritorio/'

const showDownloadMenu = ref(false)
const dragover = ref(false)
const documentFile = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const cargando = ref(false)
const errorMensaje = ref('')
const resultado = ref<FirmaDigitalResultado | null>(null)
const pdfPreviewUrl = ref<string | null>(null)

const resultadoOk = computed(() => {
  const r = resultado.value
  if (!r || r.tipoRespuesta !== 'Exito') return false
  const n = Number(r.cantidad_firmas)
  return Number.isFinite(n) && n > 0
})
const MAX_SIZE = 20 * 1024 * 1024

const pasos = [
  { numero: '1', titulo: 'Conecta tu token USB', detalle: 'Inserta tu token en un puerto USB y espera a que el sistema lo reconozca.' },
  { numero: '2', titulo: 'Abre Jacobitus Escritorio', detalle: 'Ábrelo desde tu menú Inicio o escritorio y déjalo activo.' },
  { numero: '3', titulo: 'Selecciona tu certificado', detalle: 'Elige el certificado de tu token emitido por tu Entidad de Certificación.' },
  { numero: '4', titulo: 'Ingresa tu PIN', detalle: 'Escribe el PIN que te entregó tu ECA al emitir el certificado.' },
  { numero: '5', titulo: 'Firma tu documento', detalle: 'Abre tu PDF en Jacobitus, ubica el espacio de firma y confirma.' },
  { numero: '6', titulo: 'Guarda el PDF firmado', detalle: 'Guarda el archivo y valídalo en la sección Validar PDF firmado.' },
]

const enlaces = [
  { titulo: 'Descargar Jacobitus', url: jacobitusOficialUrl, tipo: 'icono-primary', svgPath: '<polyline points="8 17 16 11"/><line x1="6" y1="6" x2="7" y2="7"/><polyline points="8 8 15 15"/>' },
  { titulo: 'Validador oficial de AGETIC', url: 'https://validar.firmadigital.bo/', tipo: 'icono-success', svgPath: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>' },
  { titulo: 'Portal de Firma Digital', url: 'https://www.firmadigital.gob.bo/', tipo: 'icono-accent', svgPath: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>' },
  { titulo: 'AGETIC Bolivia', url: 'https://agetic.gob.bo/', tipo: 'icono-info', svgPath: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>' },
]

function handleDrop(e: DragEvent) {
  dragover.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) asignarArchivo(file)
}

function handleFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) asignarArchivo(file)
  input.value = ''
}

function asignarArchivo(file: File) {
  if (!file.name.toLowerCase().endsWith('.pdf')) return
  if (file.size > MAX_SIZE) return
  if (pdfPreviewUrl.value) URL.revokeObjectURL(pdfPreviewUrl.value)
  documentFile.value = file
  pdfPreviewUrl.value = URL.createObjectURL(file)
  resultado.value = null
  errorMensaje.value = ''
}

function limpiarArchivo() {
  if (pdfPreviewUrl.value) URL.revokeObjectURL(pdfPreviewUrl.value)
  pdfPreviewUrl.value = null
  documentFile.value = null
  resultado.value = null
  errorMensaje.value = ''
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const raw = reader.result
      if (typeof raw !== 'string' || !raw.includes(',')) {
        reject(new Error('No se pudo leer el archivo.'))
        return
      }
      resolve(raw.split(',')[1])
    }
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'))
    reader.readAsDataURL(file)
  })
}

async function validar() {
  if (!documentFile.value || cargando.value) return
  cargando.value = true
  errorMensaje.value = ''
  resultado.value = null
  try {
    const base64 = await fileToBase64(documentFile.value)
    resultado.value = await firmaDigitalService.validarPdf(base64)
  } catch (e: any) {
    errorMensaje.value = e?.message || 'Error inesperado al validar la firma.'
  } finally {
    cargando.value = false
  }
}

function firmaValida(firma: FirmaInfo): boolean {
  return Boolean(firma.noModificado && firma.cadenaConfianza)
}

function checkClase(valor?: boolean): 'sig-ok' | 'sig-bad' | 'sig-na' {
  if (valor === undefined) return 'sig-na'
  return valor ? 'sig-ok' : 'sig-bad'
}

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function formatoFechaModificada(date: Date | null | undefined) {
  if (!date || Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<style scoped>
.firma-digital-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.download-wrap {
  position: relative;
}

.btn-download {
  position: relative;
  z-index: 1020;
}

.btn-download .chevron {
  transition: transform 0.2s;
}

.btn-download .chevron.open {
  transform: rotate(180deg);
}

.menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1010;
  background: transparent;
}

.download-menu.card {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 1030;
  min-width: 240px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.download-menu a {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius);
  text-decoration: none;
  color: var(--gray-700);
  font-size: 0.85rem;
  transition: background 0.2s;
}

.download-menu a:hover {
  background: var(--gray-100);
}

.download-menu a svg {
  flex-shrink: 0;
  color: var(--primary-light);
}

.download-menu .menu-label {
  font-weight: 500;
  white-space: nowrap;
}

.download-menu .menu-hint {
  margin-left: auto;
  font-size: 0.72rem;
  color: var(--gray-400);
  white-space: nowrap;
}

.download-menu .menu-oficial {
  margin-top: 4px;
  border-top: 1px solid var(--gray-200);
  padding-top: 8px;
}

.card {
  background: var(--white);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow-md);
  border: 1px solid var(--gray-200);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--gray-800);
  padding-bottom: 12px;
  border-bottom: 1px solid var(--gray-200);
}

.card-title svg {
  color: var(--primary-light);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  border-radius: var(--radius);
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  text-decoration: none;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--primary);
  color: var(--white);
}

.btn-primary:hover:not(:disabled) {
  background: var(--primary-dark);
}

.btn-secondary {
  background: var(--gray-50);
  color: var(--gray-700);
  border: 1px solid var(--gray-300);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--gray-100);
}

.btn-block {
  width: 100%;
}

.aviso {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 16px 0 20px;
  padding: 14px 16px;
  background: var(--primary-50);
  border: 1px solid var(--primary-100);
  border-left: 4px solid var(--primary);
  color: var(--primary);
  border-radius: var(--radius-lg);
  font-size: 0.9rem;
}

.aviso svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.aviso p {
  margin: 4px 0 0 0;
  color: var(--gray-700);
}

.main-layout {
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 24px;
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.req-lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.req-lista li {
  display: flex;
  gap: 8px;
  font-size: 0.85rem;
  line-height: 1.45;
  color: var(--gray-600);
}

.req-check {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--success-light);
  color: var(--success);
  font-size: 11px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-top: 1px;
}

.val-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.val-head .card-title {
  margin: 0;
  padding: 0;
  border: none;
}

.val-card .dropzone {
  margin: 16px 0 14px;
}

.dropzone {
  border: 2px dashed var(--gray-300);
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  min-height: 150px;
  padding: 16px;
  color: var(--gray-400);
}

.dropzone:hover,
.dropzone.dragover {
  border-color: var(--primary-light);
  background: var(--primary-50);
}

.dropzone.has-file {
  border-style: solid;
  border-color: var(--primary-100);
  background: var(--primary-50);
  cursor: default;
  min-height: 0;
}

.dropzone.has-file:hover {
  border-color: var(--primary-100);
  background: var(--primary-50);
}

.dropzone-content {
  display: flex;
  align-items: center;
  gap: 16px;
  text-align: left;
  padding: 8px;
  border-radius: var(--radius-lg);
}

.dz-icono {
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: var(--white);
  border: 1px solid var(--primary-100);
  color: var(--primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.dropzone:hover .dz-icono,
.dropzone.dragover .dz-icono {
  background: var(--primary-100);
  transform: translateY(-2px);
}

.dropzone-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--gray-800);
  margin: 0;
}

.dropzone-hint {
  font-size: 0.8rem;
  color: var(--gray-400);
  margin: 3px 0 0;
}

.file-load {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  text-align: left;
}

.file-load-icon {
  position: relative;
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: var(--white);
  border: 1px solid var(--primary-100);
  color: var(--primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.file-load-check {
  position: absolute;
  right: -6px;
  bottom: -6px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--success);
  border: 2px solid var(--primary-50);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.file-load-info {
  flex: 1;
  min-width: 0;
}

.file-load-info strong {
  display: block;
  font-weight: 600;
  color: var(--gray-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-load-info span {
  display: block;
  font-size: 0.76rem;
  color: var(--success);
  margin-top: 3px;
}

.btn-quitar {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border: 1px solid var(--gray-300);
  background: var(--white);
  color: var(--gray-600);
  border-radius: var(--radius);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-quitar:hover {
  border-color: var(--danger);
  color: var(--danger);
  background: var(--danger-light);
}

.btn-validar {
  margin-top: 14px;
}

.val-aviso {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding: 12px 14px;
  background: var(--primary-50);
  border: 1px solid var(--primary-100);
  border-radius: var(--radius);
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--gray-700);
}

.spinner {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(0, 0, 0, 0.15);
  border-top-color: currentColor;
  border-radius: 50%;
  animation: rotar 0.7s linear infinite;
  display: inline-block;
}

.result-wrap {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.result-box {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  font-size: 0.85rem;
}

.result-box svg {
  flex-shrink: 0;
  margin-top: 1px;
}

.result-box strong {
  display: block;
  font-weight: 600;
}

.result-box p {
  margin: 3px 0 0;
  font-size: 0.8rem;
  line-height: 1.5;
  color: var(--gray-600);
}

.result-ok {
  background: var(--success-light);
  border: 1px solid var(--success);
  color: var(--success);
}

.result-error {
  background: var(--danger-light);
  border: 1px solid var(--danger);
  color: var(--danger);
}

.result-texto {
  flex: 1;
  min-width: 0;
}

.result-texto strong {
  color: var(--gray-800);
}

.result-hash {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.result-hash code {
  font-size: 0.72rem;
  color: var(--gray-500);
}

.result-count {
  flex-shrink: 0;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 14px;
  background: var(--white);
  border: 1px solid currentColor;
  font-size: 0.8rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.signature-card {
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.sig-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 16px;
  background: var(--gray-50);
  border-bottom: 1px solid var(--gray-100);
}

.sig-idx {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--gray-700);
}

.sig-badge {
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 0.72rem;
  font-weight: 700;
  white-space: nowrap;
}

.sig-badge-ok {
  background: var(--success-light);
  color: var(--success);
}

.sig-badge-bad {
  background: var(--danger-light);
  color: var(--danger);
}

.sig-details {
  padding: 12px 16px 4px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px 16px;
}

.sig-detail {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.sig-label {
  font-size: 0.68rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-400);
}

.sig-value {
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--gray-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sig-checks {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 8px 16px 12px;
}

.sig-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  color: var(--gray-600);
}

.sig-check::before {
  content: '';
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--gray-300);
}

.sig-check.sig-ok::before {
  background: var(--success);
}

.sig-check.sig-bad {
  color: var(--danger);
}

.sig-check.sig-bad::before {
  background: var(--danger);
}

.sig-check.sig-na {
  color: var(--gray-400);
}

.sig-footer {
  padding: 10px 16px;
  border-top: 1px solid var(--gray-100);
  background: var(--gray-50);
  font-size: 0.76rem;
  color: var(--gray-500);
}

.sig-footer b {
  color: var(--gray-700);
}

@keyframes rotar {
  to { transform: rotate(360deg); }
}

.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.pasos-lista {
  list-style: none;
  margin: 0;
  padding: 0;
}

.paso-item {
  display: flex;
  gap: 14px;
  padding: 10px 4px;
  border-bottom: 1px solid var(--gray-100);
}

.paso-item:last-child {
  border-bottom: none;
}

.paso-num {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--primary-50);
  border: 1.5px solid var(--primary-200);
  color: var(--primary);
  font-size: 12px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.paso-contenido {
  flex: 1;
  min-width: 0;
}

.paso-contenido strong {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--gray-800);
}

.paso-contenido p {
  margin: 2px 0 0;
  font-size: 0.83rem;
  line-height: 1.45;
  color: var(--gray-500);
}

.seg-card p {
  margin: 0;
  font-size: 0.85rem;
  line-height: 1.55;
  color: var(--gray-500);
}

.preview-window {
  margin-top: 14px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--white);
}

.preview-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-500);
}

.preview-name {
  flex: 1;
  min-width: 0;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--gray-700);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-open {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--primary);
  text-decoration: none;
  padding: 5px 10px;
  border-radius: var(--radius);
  transition: background 0.2s;
}

.preview-open:hover {
  background: var(--primary-50);
}

.preview-window .pdf-frame {
  display: block;
  width: 100%;
  height: 380px;
  border: none;
  background: var(--gray-50);
}

.meta-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 14px;
  border-top: 1px solid var(--gray-100);
  background: var(--gray-50);
}

.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 999px;
  font-size: 0.74rem;
}

.meta-chip-label {
  color: var(--gray-400);
}

.meta-chip-value {
  font-weight: 600;
  color: var(--gray-700);
}

.enlaces-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
}

.enlace-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  text-decoration: none;
  transition: all 0.2s;
}

.enlace-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--gray-300);
}

.enlace-icono {
  flex-shrink: 0;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.icono-primary { background: var(--primary); }
.icono-success { background: var(--success); }
.icono-accent { background: var(--accent); }
.icono-info { background: var(--info); }

.enlace-info {
  flex: 1;
  min-width: 0;
}

.enlace-info strong {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--gray-800);
}

.enlace-flecha {
  flex-shrink: 0;
  color: var(--gray-300);
  transition: all 0.2s;
}

.enlace-item:hover .enlace-flecha {
  color: var(--primary-light);
  transform: translateX(2px);
}

@media (max-width: 1100px) {
  .main-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .val-head {
    flex-wrap: wrap;
  }
}
</style>