<template>
  <section class="ap-card">
    <template v-if="esTurno">
    <div class="ap-bar">
      <div class="ap-bar-titulos">
        <h2 class="ap-title">Paso 3 · Autorización</h2>
        <p class="ap-sub">
          La determinación de artículos fue aprobada. Autoriza la solicitud para habilitar
          el almacén y la orden de despacho, o recházala si no corresponde otorgar la ayuda.
        </p>
      </div>
      <span class="ap-chip mid">Turno</span>
    </div>

    <p v-if="error" class="ap-error">{{ error }}</p>
    <p v-if="rechazando" class="ap-aviso">
      Vas a <b>rechazar</b> la solicitud. Describe el motivo (mínimo 10 caracteres) y
      confirma la acción; el flujo quedará detenido.
    </p>

    <div class="ap-form">
      <label class="ap-field ap-field--full">
        <span class="ap-label">
          Observaciones
          <span v-if="rechazando" class="ap-req">*</span>
        </span>
        <textarea
          v-model.trim="observaciones"
          class="ap-textarea"
          rows="4"
          :placeholder="rechazando ? 'Motivo del rechazo (obligatorio)…' : 'Notas de la autorización (opcional)…'"
          :disabled="enviando"
        ></textarea>
      </label>
    </div>

    <div class="ap-acciones">
      <button
        type="button"
        class="btn btn-danger ap-btn"
        :disabled="enviando"
        @click="rechazar"
      >
        <span v-if="enviando && rechazando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
        {{ rechazando ? 'Confirmar rechazo' : 'Rechazar solicitud' }}
      </button>
      <button
        v-if="rechazando"
        type="button"
        class="btn btn-secondary ap-btn"
        :disabled="enviando"
        @click="cancelarRechazo"
      >
        Cancelar
      </button>
      <span class="ap-spacer"></span>
      <button
        type="button"
        class="btn btn-success ap-btn"
        :disabled="enviando || rechazando"
        @click="autorizar"
      >
        <span v-if="enviando && !rechazando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
        {{ enviando && !rechazando ? 'Autorizando…' : 'Autorizar' }}
      </button>
    </div>
    </template>
    <template v-else>
      <div class="ap-bar">
        <div class="ap-bar-titulos">
          <h2 class="ap-title">Paso 3 · Autorización</h2>
          <p class="ap-sub">
            Nivel <b>{{ estadoNivel }}</b> en la cadena de aprobación. Cuando la
            determinación sea aprobada, aquí aparecerán las acciones de autorizar
            o rechazar.
          </p>
        </div>
        <span class="ap-chip mid">{{ estadoNivel === 'aprobado' ? 'Aprobado' : 'Fuera de turno' }}</span>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
/* Paso 3 — «Autorización» del expediente de ayuda humanitaria
 * (AYUDA_HUMANITARIA_BACKEND.md §1, RIDA_FLUJOS.md §5.3).
 *
 * `POST /{id}/autorizar` → aprueba el nivel `autorizacion` y avanza el estado
 * global a `AUTORIZADA`. `POST /{id}/rechazar` → detiene la solicitud. El
 * rechazo se confirma en dos pasos y exige un motivo.
 */
import { ref, toRef } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import { mensajeError, usePasoAyuda } from '../../composables/usePasoAyuda'

const props = defineProps<{ idSolicitud: number }>()
const emit = defineEmits<{ aprobado: [] }>()

const { esTurno, estadoNivel } = usePasoAyuda(toRef(props, 'idSolicitud'), 'autorizacion')

const observaciones = ref('')
const rechazando = ref(false)
const enviando = ref(false)
const error = ref('')

function cancelarRechazo() {
  rechazando.value = false
  error.value = ''
}

async function autorizar() {
  enviando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.autorizar(props.idSolicitud, observaciones.value || null)
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo autorizar la solicitud.')
  } finally {
    enviando.value = false
  }
}

async function rechazar() {
  if (!rechazando.value) {
    rechazando.value = true
    error.value = ''
    return
  }
  if (observaciones.value.trim().length < 10) {
    error.value = 'Describe el motivo del rechazo (mínimo 10 caracteres).'
    return
  }
  enviando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.rechazar(props.idSolicitud, observaciones.value)
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo rechazar la solicitud.')
  } finally {
    enviando.value = false
  }
}
</script>
