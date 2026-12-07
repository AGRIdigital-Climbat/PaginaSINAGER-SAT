<template>
  <section class="ap-card">
    <template v-if="esTurno">
    <div class="ap-bar">
      <div class="ap-bar-titulos">
        <h2 class="ap-title">Paso 5 · Entrega y acta de recepción</h2>
        <p class="ap-sub">
          Registra el acta de recepción firmada por los beneficiarios. Al guardar,
          el nivel <b>entrega</b> queda aprobado y solo resta el cierre de la solicitud.
        </p>
      </div>
      <span class="ap-chip mid">Turno</span>
    </div>

    <p v-if="error" class="ap-error">{{ error }}</p>

    <div class="ap-form">
      <label class="ap-field">
        <span class="ap-label">ID del documento del acta</span>
        <input
          v-model.number="idDocumento"
          type="number"
          min="1"
          class="ap-input"
          placeholder="Opcional — id en el repositorio"
          :disabled="enviando"
        />
        <span class="ap-hint">
          Sube el acta al repositorio de documentos y coloca aquí su identificador.
        </span>
      </label>

      <label class="ap-field ap-field--full">
        <span class="ap-label">Observaciones de la entrega</span>
        <textarea
          v-model.trim="observaciones"
          class="ap-textarea"
          rows="4"
          placeholder="Receptores, lugar y fecha de entrega, incidencias…"
          :disabled="enviando"
        ></textarea>
      </label>
    </div>

    <div class="ap-acciones">
      <span class="ap-spacer"></span>
      <button type="button" class="btn btn-success ap-btn" :disabled="enviando" @click="guardar">
        <span v-if="enviando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
        {{ enviando ? 'Registrando…' : 'Registrar acta y aprobar entrega' }}
      </button>
    </div>
    </template>
    <template v-else>
      <div class="ap-bar">
        <div class="ap-bar-titulos">
          <h2 class="ap-title">Paso 5 · Entrega y acta de recepción</h2>
          <p class="ap-sub">
            Nivel <b>{{ estadoNivel }}</b> en la cadena. Cuando el despacho sea
            aprobado aparecerán aquí el registro de la entrega y el acta de recepción.
          </p>
        </div>
        <span class="ap-chip mid">{{ estadoNivel === 'aprobado' ? 'Aprobado' : 'Fuera de turno' }}</span>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
/* Paso 5 — «Entrega / acta de recepción» (AYUDA_HUMANITARIA_BACKEND.md §1/§2.4).
 *
 * `POST /{id}/acta-recepcion` guarda `acta_recepcion` y aprueba el nivel
 * `entrega`. El acta se sube previamente al repositorio de documentos; aquí se
 * referencia su id (`id_documento`), que es opcional.
 */
import { ref, toRef } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import { mensajeError, usePasoAyuda } from '../../composables/usePasoAyuda'

const props = defineProps<{ idSolicitud: number }>()
const emit = defineEmits<{ aprobado: [] }>()

const { esTurno, estadoNivel } = usePasoAyuda(toRef(props, 'idSolicitud'), 'entrega')

const idDocumento = ref<number | null>(null)
const observaciones = ref('')
const enviando = ref(false)
const error = ref('')

async function guardar() {
  enviando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.actaRecepcion(props.idSolicitud, {
      idDocumento: idDocumento.value ?? null,
      observaciones: observaciones.value || null
    })
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo registrar el acta de recepción.')
  } finally {
    enviando.value = false
  }
}
</script>
