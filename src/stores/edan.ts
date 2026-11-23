import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { edanV2Service } from '../api/edanV2'
import { edanService } from '../api/edan'
import { useAuthStore } from './auth'
import { filterByAlcance } from '../utils/roles'

export const useEdanStore = defineStore('edan', () => {
  const evaluaciones = ref<any[]>([])
  /** Todos los EDANs consolidados visibles por rol (GET /edan/): el mapa de
   *  calor no puede usar `evaluaciones` (mis-reportes = solo los del usuario
   *  del token), necesita el mismo listado que la vista /consolidado. */
  const consolidadosTodos = ref<any[]>([])
  const isLoading = ref(false)
  const isSubmitting = ref(false)
  const error = ref<string | null>(null)

  const totalEvaluaciones = computed(() => evaluaciones.value.length)

  const isMunicipalUser = computed(() => {
    const auth = useAuthStore()
    return auth.idRol === 6
  })

  /** Carga EDANs consolidados del municipio o del usuario, filtrados por alcance. */
  async function loadEvaluaciones() {
    const auth = useAuthStore()
    if (!auth.userId) return

    isLoading.value = true
    error.value = null
    try {
      evaluaciones.value = await cargarFiltrado(auth)
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar evaluaciones'
    } finally {
      isLoading.value = false
    }
  }

  /** Carga todos los EDANs (admin), filtrados por alcance. */
  async function loadAllEvaluaciones() {
    isLoading.value = true
    error.value = null
    try {
      const auth = useAuthStore()
      evaluaciones.value = await cargarFiltrado(auth)
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar evaluaciones'
    } finally {
      isLoading.value = false
    }
  }

  async function cargarFiltrado(auth: any) {
    const data = await edanV2Service.misReportes()
    return filterByAlcance(data, {
      idRol: auth.idRol,
      idMunicipio: auth.idMunicipio,
      idDepartamento: auth.idDepartamento,
      userId: auth.userId
    })
  }

  /** Sync silencioso. */
  async function syncEvaluaciones() {
    const auth = useAuthStore()
    if (!auth.userId) return
    try {
      evaluaciones.value = await cargarFiltrado(auth)
    } catch { /* silent */ }
  }

  /** Elimina un EDAN. */
  async function eliminarEvaluacion(id: number) {
    isLoading.value = true
    error.value = null
    try {
      await edanV2Service.eliminarEdan(id)
      evaluaciones.value = evaluaciones.value.filter(e => e.idEdan !== id)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al eliminar evaluacion'
      return false
    } finally {
      isLoading.value = false
    }
  }

  /* ═══════ ACCIONES DE CONSOLIDACIÓN ═══════ */

  /**
   * Consolida N localidades en un EDAN. Items `{ id, uuid }`: si todos traen
   * uuid va la forma canónica `{ localidades: [uuids] }`; si no, fallback
   * legacy `{ id_municipio, id_tipo_evento, localidad_ids }` (§20.17 B.3).
   */
  async function consolidar(
    localidades: Array<{ id?: number; uuid?: string }>,
    opts: { uuidEdan?: string; idMunicipio?: number; idTipoEvento?: number } = {},
  ) {
    isSubmitting.value = true
    error.value = null
    try {
      const result = await edanV2Service.consolidar(localidades, opts)
      await loadEvaluaciones()
      return result
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al consolidar'
      throw e
    } finally {
      isSubmitting.value = false
    }
  }

  /** Auto-consolida todas las localidades pendientes de un municipio. */
  async function consolidarAuto(idMunicipio: number) {
    isSubmitting.value = true
    error.value = null
    try {
      const result = await edanV2Service.consolidarAuto(idMunicipio)
      await loadEvaluaciones()
      return result
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al auto-consolidar'
      throw e
    } finally {
      isSubmitting.value = false
    }
  }

  /** Deshace consolidación completa de un EDAN (solo borrador). */
  async function deshacerConsolidacion(idEdan: number) {
    isSubmitting.value = true
    error.value = null
    try {
      await edanV2Service.deshacerConsolidacion(idEdan)
      await loadEvaluaciones()
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al deshacer consolidación'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  /** Cambia estado del EDAN (catálogo vivo: 1 Pendiente aprobaciones · 2 Rechazado · 3 Aprobado · 4 Observado). */
  async function cambiarEstadoEdan(idEdan: number, idEstado: number) {
    isSubmitting.value = true
    error.value = null
    try {
      await edanV2Service.cambiarEstadoEdan(idEdan, idEstado)
      await loadEvaluaciones()
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cambiar estado'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  /** Obtiene un EDAN por ID (completo o compacto). */
  async function getEdan(idEdan: number, modo: 'detallado' | 'compacto' = 'detallado') {
    try {
      return await edanV2Service.getEdan(idEdan, modo)
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar EDAN'
      return null
    }
  }

  /** Actualiza responsable/alcalde del EDAN. */
  async function updateEdan(idEdan: number, payload: Record<string, unknown>) {
    isSubmitting.value = true
    error.value = null
    try {
      await edanV2Service.updateEdan(idEdan, payload)
      await loadEvaluaciones()
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al actualizar EDAN'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  /** Carga todos los EDANs consolidados (GET /edan/, alcance por rol en el
   *  servidor) para el mapa de calor. */
  async function loadConsolidadosTodos() {
    isLoading.value = true
    error.value = null
    try {
      consolidadosTodos.value = await edanV2Service.listarEdanes({})
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar los EDANs consolidados'
    } finally {
      isLoading.value = false
    }
  }

  /** Crea un EDAN nuevo (v1 — el backend aún no expone creación v2 para EDAN consolidado). */
  async function crearEvaluacion(formData: Record<string, unknown>) {
    isSubmitting.value = true
    error.value = null
    const auth = useAuthStore()
    try {
      await edanService.create({
        id_usuario: auth.userId,
        ...formData
      } as any)
      await loadEvaluaciones()
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al crear evaluacion'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  return {
    evaluaciones, consolidadosTodos, isLoading, isSubmitting, error, totalEvaluaciones, isMunicipalUser,
    loadEvaluaciones, loadAllEvaluaciones, loadConsolidadosTodos, syncEvaluaciones, eliminarEvaluacion,
    consolidar, consolidarAuto, deshacerConsolidacion, cambiarEstadoEdan, getEdan, updateEdan,
    crearEvaluacion
  }
})
