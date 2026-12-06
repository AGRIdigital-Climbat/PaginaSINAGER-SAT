<template>
  <div class="modalidad-view">
    <header class="modalidad-header">
      <h2>Respuesta inmediata (UMEE)</h2>
      <span v-if="seguimiento" class="badge">{{ seguimiento.estadoGlobal }}</span>
    </header>

    <div v-if="!idSolicitud" class="empty">
      No hay solicitud asociada. Crea la solicitud desde el evento RIDA.
    </div>

    <template v-else>
      <ProcesoTimeline :seguimiento="seguimiento" :loading="loading" @aprobar="accionarMotor" />

      <div v-if="motorError" class="empty motor-error">{{ motorError }}</div>

      <ProcesoBitacora :eventos="seguimiento?.timeline ?? []" :loading="loading" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { procesosService } from '../api/procesos'
import type { ProcesoSeguimiento } from '../api/procesos'
import { respuestaInmediataService } from '../api/respuestaInmediata'
import ProcesoTimeline from '../components/procesos/ProcesoTimeline.vue'
import ProcesoBitacora from '../components/procesos/ProcesoBitacora.vue'

const route = useRoute()
const idSolicitud = computed(() => {
  const q = route.query.solicitud
  return q ? Number(Array.isArray(q) ? q[0] : q) : null
})

const loading = ref(false)
const seguimiento = ref<ProcesoSeguimiento | null>(null)
const motorError = ref('')

async function cargar() {
  if (!idSolicitud.value) return
  loading.value = true
  try {
    seguimiento.value = await procesosService.seguimiento(idSolicitud.value)
  } finally {
    loading.value = false
  }
}

async function accionarMotor(nivel: string, observacion: string | null) {
  if (!idSolicitud.value) return
  loading.value = true
  motorError.value = ''
  try {
    await respuestaInmediataService.aprobarNivel(idSolicitud.value, nivel, { aprobado: observacion == null, observacion })
    await cargar()
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    motorError.value = typeof detail === 'string' ? detail : (e?.message || 'No se pudo actualizar el nivel.')
    await cargar()
  } finally {
    loading.value = false
  }
}

onMounted(cargar)
</script>

<style scoped>
.modalidad-view { display: flex; flex-direction: column; gap: 1rem;
  width: 100%;
}
.modalidad-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.modalidad-header h2 { font-size: 1.25rem; font-weight: 800; color: var(--gray-900); margin: 0; }
.modalidad-actions { margin-bottom: 1rem; }
.badge { background: var(--primary); color: var(--white); padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.8rem; font-weight: 700; }
.empty { padding: 2rem; text-align: center; color: var(--gray-500); background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg, 12px); }
.btn { padding: 0.4rem 0.8rem; border: none; background: var(--primary); color: var(--white); border-radius: var(--radius-md, 8px); cursor: pointer; text-decoration: none; display: inline-block; font-size: 0.85rem; font-weight: 600; }
</style>