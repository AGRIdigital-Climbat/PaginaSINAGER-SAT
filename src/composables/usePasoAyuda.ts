import { ref, watch, type Ref } from 'vue'
import { ayudaHumanitariaService, NIVELES_AYUDA } from '../api/ayudaHumanitaria'
import type { NivelAprobacionAyuda } from '../types/ayudaHumanitaria'

/**
 * Mensaje legible de un error de axios/FastAPI (mismo formato que usan los
 * paneles de ayuda humanitaria).
 */
export function mensajeError(e: any, fallback = 'No se pudo completar la acción.'): string {
  const detail = e?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(' · ')
  }
  if (typeof detail === 'string') return detail
  return e?.message || fallback
}

/**
 * Estado del turno del motor de aprobación para un expediente de ayuda
 * humanitaria. Carga `GET /{id}/aprobacion` (§5.3), resuelve el primer nivel no
 * aprobado y expone si el turno corresponde al paso indicado.
 *
 * Reutilizado por los paneles de cada paso (evaluación, autorización, almacén,
 * despacho, entrega y cierre) para decidir cuándo mostrarse y habilitar acciones.
 */
export function usePasoAyuda(idSolicitud: Ref<number>, nivel: NivelAprobacionAyuda) {
  const cargando = ref(true)
  const esTurno = ref(false)
  /** Primer nivel de la cadena que aún no está aprobado (`null` si ya cerró). */
  const pasoActivo = ref<NivelAprobacionAyuda | null>(null)
  /** Estado del nivel del panel (`pendiente`/`aprobado`/`observado`/…). */
  const estadoNivel = ref<string>('pendiente')

  let cadena: NivelAprobacionAyuda[] = NIVELES_AYUDA.slice()
  let estados: Record<string, string> = {}

  /**
   * Todos los niveles de la cadena participan en el turno, incluido el paso 1
   * (Evaluación Nacional): el motor lo devuelve `pendiente` tras `POST /iniciar`
   * y `POST /{id}/evaluacion` lo aprueba, por lo que omitirlo adelantaba de más
   * el `esTurno` de los paneles siguientes.
   */
  function resolver() {
    for (const n of cadena) {
      if (estados[n] !== 'aprobado') return n
    }
    return null
  }

  async function recargar() {
    cargando.value = true
    try {
      const aprob = await ayudaHumanitariaService
        .obtenerAprobacion(idSolicitud.value)
        .catch(() => null)
      if (!aprob) {
        esTurno.value = false
        pasoActivo.value = null
        estadoNivel.value = 'pendiente'
        return
      }
      cadena = aprob.cadena?.length ? aprob.cadena.slice() : NIVELES_AYUDA.slice()
      estados = Object.fromEntries(
        cadena.map((n) => [n, aprob.niveles[n]?.estado ?? 'pendiente'])
      )
      pasoActivo.value = resolver()
      estadoNivel.value = estados[nivel] ?? 'pendiente'
      esTurno.value = pasoActivo.value === nivel
    } finally {
      cargando.value = false
    }
  }

  watch(idSolicitud, recargar, { immediate: true })

  return { cargando, esTurno, pasoActivo, estadoNivel, recargar }
}
