<script setup lang="ts">
import { ref } from 'vue'
import { useModals } from '../../composables/useModals'
import { useTipos } from '../../composables/useTipos'
import { fechaHora } from '../../utils/motoria'
import { motoriaApi } from '../../api/motoria'
import AppIcon from './AppIcon.vue'
import QualityChart from './QualityChart.vue'

const { state, closeDocDetail } = useModals()
const { claseDe } = useTipos()

const verificando = ref(false)
const verificacion = ref<any>(null)

async function ejecutarVerificacion() {
  if (!state.docDetail.doc) return
  verificando.value = true; verificacion.value = null
  try { const r = await motoriaApi.verificar(state.docDetail.doc.id); verificacion.value = await r.json() }
  catch { verificacion.value = { error: 'Error al ejecutar la verificación' } }
  finally { verificando.value = false }
}
</script>

<template>
  <Transition name="modal">
    <div v-if="state.docDetail.show" class="mi-modal-overlay" @click.self="closeDocDetail">
      <div class="mi-modal mi-modal--sm">
        <div class="mi-modal-head">
          <h3>{{ state.docDetail.doc ? state.docDetail.doc.titulo : 'Detalle del documento' }}</h3>
          <button class="mi-modal-close" @click="closeDocDetail"><AppIcon name="x" :size="18" /></button>
        </div>
        <div class="mi-modal-body">
          <div v-if="state.docDetail.loading" class="mi-skeleton" style="height:200px;border-radius:var(--radius-md)"></div>
          <p v-else-if="state.docDetail.error" class="mi-empty">{{ state.docDetail.error }}</p>

          <template v-else-if="state.docDetail.doc">
            <table class="mi-table" style="font-size:13.5px">
              <tbody>
                <tr><td style="color:var(--gray-400);width:42%">Tipo</td><td><span v-if="state.docDetail.doc.tipo_nombre" class="mi-badge" :class="claseDe(state.docDetail.doc.prioridad ?? state.docDetail.doc.tipo_id)">{{ state.docDetail.doc.tipo_nombre }}</span><span v-else style="color:var(--gray-400)">No asignado</span></td></tr>
                <tr><td>Fecha de publicación</td><td>{{ state.docDetail.doc.fecha_publicacion || 'No registrada' }}</td></tr>
                <tr><td>Páginas</td><td>{{ state.docDetail.doc.num_paginas || 'No registrado' }}</td></tr>
                <tr><td>Secciones indexadas</td><td>{{ state.docDetail.doc.total_chunks || 0 }}</td></tr>
                <tr><td>Fecha de carga</td><td>{{ fechaHora(state.docDetail.doc.creado_en) }}</td></tr>
              </tbody>
            </table>

            <div v-if="state.docDetail.doc.metadatos && Object.keys(state.docDetail.doc.metadatos).length" style="margin-top:18px">
              <h4 style="font-size:11.5px;color:var(--gray-500);margin-bottom:10px;text-transform:uppercase;letter-spacing:.6px">Metadatos del PDF</h4>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                <span v-for="([k, v], i) in Object.entries(state.docDetail.doc.metadatos)" :key="i" style="font-size:12px;color:var(--gray-600);background:var(--gray-50);border:1px solid var(--gray-200);border-radius:6px;padding:4px 10px"><strong>{{ k }}:</strong> {{ String(v) }}</span>
              </div>
            </div>

            <div style="margin-top:18px">
              <h4 style="font-size:11.5px;color:var(--gray-500);margin-bottom:10px;text-transform:uppercase;letter-spacing:.6px">Secciones indexadas</h4>
              <p v-if="!state.docDetail.chunks.length" class="mi-empty" style="padding:20px">Este documento no tiene secciones.</p>
              <div v-else style="display:flex;flex-direction:column;gap:10px;max-height:260px;overflow-y:auto">
                <div v-for="c in state.docDetail.chunks" :key="c.id" style="background:var(--gray-50);border:1px solid var(--gray-200);border-radius:10px;padding:10px 12px">
                  <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
                    <span style="font-family:monospace;font-size:12px;font-weight:700;color:var(--primary)">#{{ c.orden + 1 }}</span>
                    <span v-if="c.numeral" class="mi-badge" style="background:var(--gray-100);color:var(--gray-500)">{{ c.numeral }}</span>
                  </div>
                  <div style="font-size:13px;color:var(--gray-500);line-height:1.55">{{ c.contenido }}</div>
                </div>
              </div>
            </div>

            <div style="margin-top:18px;padding-top:14px;border-top:1px dashed var(--gray-200)">
              <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                <h4 style="font-size:11.5px;color:var(--gray-500);text-transform:uppercase;letter-spacing:.6px;margin-bottom:0">Calidad de indexación</h4>
                <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="ejecutarVerificacion" :disabled="verificando">
                  <span v-if="verificando" class="mi-spin"></span>
                  <AppIcon v-else name="zap" :size="14" />
                  {{ verificando ? 'Verificando...' : 'Verificar' }}
                </button>
              </div>
              <div v-if="verificacion && verificacion.total_queries > 0" style="background:var(--gray-50);border:1px solid var(--gray-200);border-radius:10px;padding:16px">
                <QualityChart :verificacion="verificacion" />
              </div>
              <p v-else-if="verificacion && verificacion.total_queries === 0" class="mi-empty" style="padding:20px">No hay suficientes datos para evaluar.</p>
              <p v-else-if="verificacion && verificacion.error" class="mi-alert mi-alert--error">{{ verificacion.error }}</p>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity 0.2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
</style>
