<script setup lang="ts">
import { reactive, ref, computed } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useTipos } from '../../composables/useTipos'
import AppIcon from './AppIcon.vue'
import QualityChart from './QualityChart.vue'

const props = defineProps<{ show: boolean }>()
const emit = defineEmits<{ close: []; subido: [id: number] }>()

const { activos } = useTipos()
const form = reactive({ titulo: '', tipo_id: '', fecha_publicacion: '', archivo: null as File | null })
const enviando = ref(false)
const resultado = ref<any>(null)
const metadatos = ref<[string, any][]>([])
const verificacion = ref<any>(null)
const arrastrando = ref(false)
const fileInput = ref<HTMLInputElement>()

const archivoNombre = computed(() => form.archivo?.name || '')

function onArchivo(e: Event) { form.archivo = (e.target as HTMLInputElement).files?.[0] || null; resultado.value = null }
function onDrop(e: DragEvent) { arrastrando.value = false; const f = e.dataTransfer?.files?.[0]; if (f) { form.archivo = f; resultado.value = null } }
function elegirArchivo() { fileInput.value?.click() }

async function onSubmit() {
  resultado.value = null; metadatos.value = []; verificacion.value = null
  if (!form.titulo.trim()) { resultado.value = { tipo: 'error', texto: 'El título es obligatorio' }; return }
  if (!form.tipo_id) { resultado.value = { tipo: 'error', texto: 'Seleccione un tipo de norma' }; return }
  if (!form.archivo) { resultado.value = { tipo: 'error', texto: 'Seleccione un archivo PDF' }; return }

  enviando.value = true
  try {
    const fd = new FormData()
    fd.append('titulo', form.titulo.trim()); fd.append('tipo_id', form.tipo_id)
    fd.append('fecha_publicacion', form.fecha_publicacion || ''); fd.append('archivo', form.archivo)
    const r = await motoriaApi.subir(fd); const d = await r.json()
    if (r.ok) {
      resultado.value = { tipo: 'success', texto: `"${d.titulo}" procesado: ${d.total_chunks} secciones y ${d.num_paginas} páginas indexadas.` }
      if (d.verificacion) verificacion.value = d.verificacion
      const det = await (await motoriaApi.documento(d.documento_id)).json()
      if (det.metadatos && Object.keys(det.metadatos).length) metadatos.value = Object.entries(det.metadatos)
      form.titulo = ''; form.tipo_id = ''; form.fecha_publicacion = ''; form.archivo = null
      if (fileInput.value) fileInput.value.value = ''
      emit('subido', d.documento_id)
    } else { resultado.value = { tipo: 'error', texto: d.detail || 'Error al procesar' } }
  } catch (err: any) { resultado.value = { tipo: 'error', texto: 'Error de conexión: ' + err.message } }
  finally { enviando.value = false }
}
</script>

<template>
  <Transition name="modal">
    <div v-if="show" class="mi-modal-overlay" @click.self="emit('close')">
      <div class="mi-modal" style="width:min(620px,calc(100vw - 40px))">
        <div class="mi-modal-head">
          <h3>Subir documento normativo</h3>
          <button class="mi-modal-close" @click="emit('close')"><AppIcon name="x" :size="18" /></button>
        </div>
        <div class="mi-modal-body">
          <p style="font-size:13px;color:var(--gray-500);margin-bottom:18px">El sistema extrae el texto del PDF, lo organiza en secciones y lo incorpora a la biblioteca.</p>

          <form @submit.prevent="onSubmit">
            <div class="mi-field">
              <span class="mi-field-label">Título del documento</span>
              <input v-model="form.titulo" class="mi-field-input" placeholder="Ej: Ley de Gestión de Riesgos" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
              <div class="mi-field">
                <span class="mi-field-label">Tipo de norma</span>
                <select v-model="form.tipo_id" class="mi-field-input">
                  <option value="">Seleccione...</option>
                  <option v-for="t in activos" :key="t.id" :value="t.id">{{ t.prioridad }} . {{ t.nombre }}</option>
                </select>
              </div>
              <div class="mi-field">
                <span class="mi-field-label">Fecha de publicación</span>
                <input v-model="form.fecha_publicacion" type="date" class="mi-field-input" />
              </div>
            </div>
            <div class="mi-field">
              <span class="mi-field-label">Archivo PDF</span>
              <input ref="fileInput" type="file" accept=".pdf" style="display:none" @change="onArchivo" />
              <div class="dropzone" :class="{ dragging: arrastrando, filled: form.archivo }" @click="elegirArchivo" @dragover.prevent="arrastrando = true" @dragleave="arrastrando = false" @drop.prevent="onDrop" style="width:100%;min-height:96px;border:1.5px dashed var(--gray-300);border-radius:10px;background:var(--gray-50);color:var(--gray-500);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:16px;cursor:pointer;transition:all .15s">
                <AppIcon name="upload" :size="22" />
                <template v-if="form.archivo">
                  <strong style="font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:90%">{{ archivoNombre }}</strong>
                  <span style="font-size:12px;opacity:.85">Listo para procesar</span>
                </template>
                <template v-else>
                  <strong style="font-size:13.5px">Arrastre el PDF aquí</strong>
                  <span style="font-size:12px;opacity:.85">o haga clic para seleccionar</span>
                </template>
              </div>
            </div>
            <button class="mi-btn mi-btn-primary" type="submit" :disabled="enviando" style="width:100%;padding:12px;justify-content:center">
              <span v-if="enviando" class="mi-spin mi-spin--white"></span>
              <AppIcon v-else name="upload" :size="16" />
              {{ enviando ? 'Procesando...' : 'Subir y procesar' }}
            </button>
          </form>

          <div v-if="resultado" class="mi-alert" :class="resultado.tipo === 'success' ? 'mi-alert--success' : 'mi-alert--error'" style="margin-top:14px">{{ resultado.texto }}</div>

          <div v-if="metadatos.length" style="margin-top:18px;padding-top:16px;border-top:1px dashed var(--gray-200)">
            <p style="font-size:12.5px;font-weight:600;color:var(--gray-500)">Metadatos detectados del PDF:</p>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
              <span v-for="([k, v], i) in metadatos" :key="i" style="font-size:12px;color:var(--gray-600);background:var(--gray-50);border:1px solid var(--gray-200);border-radius:6px;padding:4px 10px"><strong>{{ k }}:</strong> {{ String(v) }}</span>
            </div>
          </div>

          <div v-if="verificacion && verificacion.total_queries > 0" style="margin-top:18px;padding-top:16px;border-top:1px dashed var(--gray-200)">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;color:var(--gray-900)">
              <AppIcon name="zap" :size="16" style="color:var(--primary)" />
              <strong>Calidad de indexación</strong>
              <span style="margin-left:auto;font-size:11px;color:var(--gray-400);background:var(--gray-100);padding:3px 8px;border-radius:6px">{{ verificacion.total_queries }} consultas</span>
            </div>
            <QualityChart :verificacion="verificacion" />
          </div>

          <div class="mi-modal-foot" style="padding:16px 0 0;border-top:none;margin-top:18px">
            <button class="mi-btn mi-btn-ghost" @click="emit('close')">Cerrar</button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.dropzone:hover, .dropzone.dragging { border-color: var(--primary); background: var(--primary-50); color: var(--primary); }
.dropzone.filled { border-color: var(--success); background: rgba(16,185,129,.08); color: #166534; }
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
