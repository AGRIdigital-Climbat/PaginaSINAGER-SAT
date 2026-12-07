<template>
  <section class="ap-card">
    <div class="ap-bar">
      <div class="ap-bar-titulos">
        <h2 class="ap-title">Paso 1 · Evaluación nacional</h2>
        <p class="ap-sub">
          Registra el técnico VIDECI a cargo y las observaciones de la evaluación. Al
          guardar, el nivel queda aprobado y se habilita la determinación de artículos.
        </p>
      </div>
      <span class="ap-chip mid">{{ esTurno ? 'Turno' : 'Fuera de turno' }}</span>
    </div>

    <div v-if="cargandoDatos" class="ap-loading">
      <div class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
      <span>Cargando datos de la evaluación…</span>
    </div>

    <template v-else>
      <p v-if="error" class="ap-error">{{ error }}</p>

      <p v-if="!esTurno" class="ap-info">
        El nivel evaluación está <b>{{ estadoNivel }}</b> en la cadena. Puedes revisar el
        registro, pero se guarda cuando el turno llega a este paso.
      </p>

      <div class="ap-form">
        <label class="ap-field">
          <span class="ap-label">Técnico VIDECI a cargo <span class="ap-req">*</span></span>
          <select v-model="idUsuarioTecnico" class="ap-select" :disabled="enviando || !esTurno">
            <option :value="null">— Selecciona un técnico —</option>
            <option v-for="u in tecnicos" :key="u.id_usuario" :value="u.id_usuario">
              {{ u.nombre }}{{ u.cargo ? ` — ${u.cargo}` : '' }}
            </option>
          </select>
        </label>

        <label class="ap-field ap-field--full">
          <span class="ap-label">Observaciones de la evaluación</span>
          <textarea
            v-model.trim="observaciones"
            class="ap-textarea"
            rows="4"
            placeholder="Daños verificados, criterios de elegibilidad, recomendaciones…"
            :disabled="enviando || !esTurno"
          ></textarea>
        </label>
      </div>

      <div class="ap-acciones">
        <span class="ap-spacer"></span>
        <button
          type="button"
          class="btn btn-success ap-btn"
          :disabled="enviando || !idUsuarioTecnico || !esTurno"
          @click="guardar"
        >
          <span v-if="enviando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ enviando ? 'Guardando…' : 'Guardar evaluación y aprobar' }}
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
/* Paso 1 — «Evaluación nacional» del expediente de ayuda humanitaria
 * (AYUDA_HUMANITARIA_BACKEND.md §1/§2.4). El nivel es el primero de la cadena:
 * al registrarse queda aprobado y el motor habilita la determinación.
 *
 * Endpoint: `POST /{id}/evaluacion` → guarda `solicitud_evaluacion` + aprueba
 * el nivel `evaluacion`. El único campo obligatorio es el técnico a cargo.
 */
import { computed, ref, toRef, watch } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import { usuariosService } from '../../api/usuarios'
import { mensajeError, usePasoAyuda } from '../../composables/usePasoAyuda'
import type { Usuario } from '../../types'

const props = defineProps<{ idSolicitud: number }>()
const emit = defineEmits<{ aprobado: [] }>()

const { esTurno, estadoNivel } = usePasoAyuda(toRef(props, 'idSolicitud'), 'evaluacion')

const usuarios = ref<Usuario[]>([])
const idUsuarioTecnico = ref<number | null>(null)
const observaciones = ref('')
const cargandoDatos = ref(false)
const enviando = ref(false)
const error = ref('')

/** Técnicos VIDECI (roles 3 y 9); si no hay ninguno, ofrece todos los usuarios. */
const tecnicos = computed(() => {
  const conRol = usuarios.value.filter((u) => u.id_rol === 3 || u.id_rol === 9)
  return conRol.length ? conRol : usuarios.value
})

async function cargarDatos() {
  cargandoDatos.value = true
  error.value = ''
  try {
    const [det, us] = await Promise.all([
      ayudaHumanitariaService.obtener(props.idSolicitud).catch(() => null),
      usuariosService.getUsuarios().catch(() => [])
    ])
    usuarios.value = us
    const asignado = det?.idUsuarioAsignado ?? null
    idUsuarioTecnico.value = asignado ?? tecnicos.value[0]?.id_usuario ?? null
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudieron cargar los técnicos.')
  } finally {
    cargandoDatos.value = false
  }
}

async function guardar() {
  if (!idUsuarioTecnico.value) return
  if (!idUsuarioTecnico.value) return
  enviando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.evaluar(props.idSolicitud, {
      idUsuarioTecnico: idUsuarioTecnico.value,
      observaciones: observaciones.value || null
    })
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo registrar la evaluación.')
  } finally {
    enviando.value = false
  }
}

watch(esTurno, () => { cargarDatos() }, { immediate: true })
</script>
