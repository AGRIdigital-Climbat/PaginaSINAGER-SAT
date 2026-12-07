<template>
  <section class="ap-card">
    <template v-if="esTurno">
    <div class="ap-bar">
      <div class="ap-bar-titulos">
        <h2 class="ap-title">Paso 6 · Cierre</h2>
        <p class="ap-sub">
          Todo el despacho y la entrega fueron aprobados. Cierra la solicitud para
          finalizar el flujo de ayuda humanitaria.
        </p>
      </div>
      <span class="ap-chip mid">Turno</span>
    </div>

    <p v-if="error" class="ap-error">{{ error }}</p>

    <div class="ap-form">
      <label class="ap-field">
        <span class="ap-label">Fecha de cierre</span>
        <input v-model="fechaCierre" type="date" class="ap-input" :disabled="enviando" />
      </label>

      <label class="ap-field ap-field--full">
        <span class="ap-label">Observaciones de cierre</span>
        <textarea
          v-model.trim="observaciones"
          class="ap-textarea"
          rows="4"
          placeholder="Balance de la atención, incidencias finales, documentación adjunta…"
          :disabled="enviando"
        ></textarea>
      </label>
    </div>

    <div class="ap-acciones">
      <span class="ap-spacer"></span>
      <button type="button" class="btn btn-primary ap-btn" :disabled="enviando" @click="confirmarCierre">
        <span v-if="enviando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
        {{ enviando ? 'Cerrando…' : 'Cerrar solicitud' }}
      </button>
    </div>
    </template>
    <template v-else>
      <div class="ap-bar">
        <div class="ap-bar-titulos">
          <h2 class="ap-title">Paso 6 · Cierre</h2>
          <p class="ap-sub">
            Nivel <b>{{ estadoNivel }}</b> en la cadena. Cuando la entrega esté
            aprobada aparecerá aquí la confirmación de cierre de la solicitud.
          </p>
        </div>
        <span class="ap-chip mid">{{ estadoNivel === 'aprobado' ? 'Aprobado' : 'Fuera de turno' }}</span>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
/* Paso 6 — «Cierre» del expediente de ayuda humanitaria
 * (AYUDA_HUMANITARIA_BACKEND.md §1 y tabla de endpoints §5.3).
 *
 * `POST /{id}/cerrar` → aprueba el nivel `cierre` y deja la solicitud `CERRADA`.
 */
import { ref, toRef } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import { mensajeError, usePasoAyuda } from '../../composables/usePasoAyuda'

const props = defineProps<{ idSolicitud: number }>()
const emit = defineEmits<{ aprobado: [] }>()

const { esTurno, estadoNivel } = usePasoAyuda(toRef(props, 'idSolicitud'), 'cierre')

const fechaCierre = ref<string>(new Date().toISOString().slice(0, 10))
const observaciones = ref('')
const enviando = ref(false)
const error = ref('')

async function confirmarCierre() {
  enviando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.cerrar(props.idSolicitud, {
      fechaCierre: fechaCierre.value || null,
      observaciones: observaciones.value || null
    })
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo cerrar la solicitud.')
  } finally {
    enviando.value = false
  }
}
</script>
