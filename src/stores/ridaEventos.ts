import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ridaEventosService } from '../api/ridaEventos'
import { mergeScopeParams } from '../utils/scope'
import { etiquetaEstadoEvento, claveEstadoEdanAprobado } from '../utils/rida'
import type {
  BloqueoAnulacion,
  CatEstadoEvento,
  EventoRida,
  LocalidadEvento,
  RidaEdanAprobado,
  RidaEdanAprobadosFiltro,
  RidaEventosFiltro
} from '../types/rida'

/**
 * Extrae el mensaje del backend. FastAPI responde `detail` como texto en los
 * errores de negocio, pero como array de `{loc, msg, type}` en un 422
 * (`HTTPValidationError`), así que hay que normalizar ambos casos.
 */
function errMsg(e: any): string {
  const d = e?.response?.data
  if (typeof d?.detail === 'string' && d.detail) return d.detail
  if (Array.isArray(d?.detail)) {
    const texto = d.detail.map((x: any) => x?.msg || String(x)).join(' ')
    if (texto) return texto
  }
  if (d?.message) return d.message
  if (e?.code === 'ERR_NETWORK' || e?.message?.includes('Network Error')) {
    return 'Sin conexión al servidor. Verifica tu red.'
  }
  return e?.message || 'Ocurrió un error'
}

export const useRidaEventosStore = defineStore('ridaEventos', () => {
  const eventos = ref<EventoRida[]>([])
  const eventoActivo = ref<EventoRida | null>(null)
  const localidades = ref<LocalidadEvento[]>([])
  const estados = ref<CatEstadoEvento[]>([])
  const edanAprobados = ref<RidaEdanAprobado[]>([])

  const loading = ref(false)
  const cargandoEdanes = ref(false)
  const guardando = ref(false)
  const error = ref('')
  const mensaje = ref('')
  const mensajeTipo = ref<'ok' | 'error'>('ok')

  const totalFamilias = computed(() => eventos.value.reduce((a, e) => a + (e.nFamilias || 0), 0))
  const totalIntegrantes = computed(() => eventos.value.reduce((a, e) => a + (e.nIntegrantes || 0), 0))
  const totalNecesidades = computed(() => eventos.value.reduce((a, e) => a + (e.nNecesidades || 0), 0))
  const totalLocalidades = computed(() => eventos.value.reduce((a, e) => a + (e.numLocalidades || 0), 0))

  function notificar(texto: string, tipo: 'ok' | 'error' = 'ok') {
    mensaje.value = texto
    mensajeTipo.value = tipo
    setTimeout(() => {
      if (mensaje.value === texto) mensaje.value = ''
    }, 4000)
  }

  function estadoNombreDe(e: EventoRida): string {
    return etiquetaEstadoEvento(e)
  }

  function aplicarEvento(actualizado: EventoRida) {
    eventoActivo.value = actualizado
    const i = eventos.value.findIndex((e) => e.idEventoRida === actualizado.idEventoRida)
    if (i >= 0) eventos.value = eventos.value.map((e) => (e.idEventoRida === actualizado.idEventoRida ? actualizado : e))
  }

  async function cargarEstados(): Promise<void> {
    if (estados.value.length) return
    try {
      estados.value = await ridaEventosService.catalogoEstadoEvento()
    } catch {
      estados.value = []
    }
  }

  async function cargarEventos(filtros: RidaEventosFiltro = {}): Promise<void> {
    loading.value = true
    error.value = ''
    try {
      eventos.value = await ridaEventosService.listar(mergeScopeParams(filtros))
    } catch (e: any) {
      error.value = errMsg(e)
      eventos.value = []
    } finally {
      loading.value = false
    }
  }

  async function abrirEvento(idEventoRida: number): Promise<EventoRida | null> {
    loading.value = true
    error.value = ''
    try {
      eventoActivo.value = await ridaEventosService.obtener(idEventoRida)
      localidades.value = eventoActivo.value.localidades || []
      if (!localidades.value.length) await cargarLocalidades(idEventoRida)
      return eventoActivo.value
    } catch (e: any) {
      error.value = errMsg(e)
      return null
    } finally {
      loading.value = false
    }
  }

  async function cargarLocalidades(idEventoRida: number): Promise<void> {
    try {
      localidades.value = await ridaEventosService.listarLocalidades(idEventoRida)
    } catch (e: any) {
      error.value = errMsg(e)
      localidades.value = []
    }
  }

  async function cargarEdanAprobados(
    filtros: RidaEdanAprobadosFiltro = {}
  ): Promise<void> {
cargandoEdanes.value = true
    try {
      // mergeScopeParams inyecta id_municipio/id_provincia/id_departamento del
      // UGR logueado (rol 6), así el backend solo devuelve los de su municipio.
      edanAprobados.value = await ridaEventosService.listarEdanAprobados(
        mergeScopeParams(filtros)
      )
    } catch (e: any) {
      edanAprobados.value = []
      error.value = errMsg(e)
    } finally {
      cargandoEdanes.value = false
    }
  }

  /** Habilita el RIDA y devuelve el `id_evento_rida` creado (null si falló). */
  async function habilitarDesdeEdan(idEdan: number): Promise<number | null> {
    guardando.value = true
    try {
      const evento = await ridaEventosService.habilitarDesdeEdan(idEdan)
      let idEvento = evento?.idEventoRida ?? null
      if (evento) {
        eventos.value = [evento, ...eventos.value.filter((e) => e.idEventoRida !== evento.idEventoRida)]
        eventoActivo.value = evento
      } else {
        // El endpoint no devuelve cuerpo: recargamos la lista de EDAN aprobados
        // para obtener el id_evento_rida recién creado.
        await cargarEdanAprobados()
        idEvento = edanAprobados.value.find((e) => e.idEdan === idEdan)?.idEventoRida ?? null
      }
      edanAprobados.value = edanAprobados.value.map((e) =>
        e.idEdan === idEdan
          ? { ...e, ridaHabilitado: true, puedeHabilitar: false, idEventoRida: idEvento ?? e.idEventoRida }
          : e
      )
      notificar('RIDA habilitado correctamente')
      return idEvento
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return null
    } finally {
      guardando.value = false
    }
  }

  async function cerrar(idEventoRida: number): Promise<boolean> {
    guardando.value = true
    try {
      aplicarEvento(await ridaEventosService.cerrar(idEventoRida))
      notificar('Evento RIDA cerrado')
      return true
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return false
    } finally {
      guardando.value = false
    }
  }

  /**
   * Indica si el evento se puede anular según el OpenAPI v2:
   * `POST /api/v2/rida/evento/{id_evento_rida}/anular` documenta una sola
   * condición: "Solo se pueden anular eventos en estado HABILITADO".
   *
   * No hace peticiones: `/rida/edan-aprobados` ya trae `evento_estado_codigo`,
   * de modo que el botón responde al instante.
   */
  function bloqueosAnulacion(edan: RidaEdanAprobado): BloqueoAnulacion[] {
    const clave = claveEstadoEdanAprobado(edan)
    if (clave === 'anulado') {
      return [{ codigo: 'anulado', texto: 'El evento ya está anulado', detalle: null }]
    }
    if (clave === 'cerrado') {
      return [
        {
          codigo: 'estado',
          texto: 'Solo se pueden anular eventos en estado HABILITADO',
          detalle: edan.eventoEstadoNombre || edan.eventoEstadoCodigo || null
        }
      ]
    }
    return []
  }


  async function anular(idEventoRida: number, motivo: string): Promise<boolean> {
    guardando.value = true
    try {
      aplicarEvento(await ridaEventosService.anular(idEventoRida, motivo))
      notificar('Evento RIDA anulado')
      edanAprobados.value = edanAprobados.value.map((e) =>
        e.idEventoRida === idEventoRida
          ? { ...e, ridaHabilitado: false, puedeHabilitar: true, idEventoRida: null, eventoEstadoCodigo: 'ANULADO', eventoEstadoNombre: 'Anulado' }
          : e
      )
      return true
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return false
    } finally {
      guardando.value = false
    }
  }

  function cerrarEvento() {
    eventoActivo.value = null
    localidades.value = []
  }

  return {
    eventos,
    eventoActivo,
    localidades,
    estados,
    edanAprobados,
    loading,
    cargandoEdanes,
    guardando,
    error,
    mensaje,
    mensajeTipo,
    totalFamilias,
    totalIntegrantes,
    totalNecesidades,
    totalLocalidades,
    estadoNombreDe,
    cargarEstados,
    cargarEventos,
    cargarEdanAprobados,
    abrirEvento,
    cargarLocalidades,
    habilitarDesdeEdan,
    cerrar,
    bloqueosAnulacion,
    anular,
    cerrarEvento
  }
})
