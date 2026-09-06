import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Edan, EdanFormData } from '../types'
import { edanService } from '../api/edan'
import { useAuthStore } from './auth'

export const useEdanStore = defineStore('edan', () => {
  const evaluaciones = ref<Edan[]>([])
  const isLoading = ref(false)
  const isSubmitting = ref(false)
  const error = ref<string | null>(null)

  const totalEvaluaciones = computed(() => evaluaciones.value.length)

  const isMunicipalUser = computed(() => {
    const auth = useAuthStore()
    return auth.idRol === 6
  })

  async function loadEvaluaciones() {
    const auth = useAuthStore()
    if (!auth.userId) return

    if (auth.idRol === 6 && auth.idMunicipio) {
      isLoading.value = true
      error.value = null
      try {
        evaluaciones.value = await edanService.getByMunicipio(auth.idMunicipio)
      } catch (e: any) {
        error.value = e.response?.data?.detail || 'Error al cargar evaluaciones del municipio'
      } finally {
        isLoading.value = false
      }
      return
    }

    isLoading.value = true
    error.value = null
    try {
      evaluaciones.value = await edanService.getByUsuario(auth.userId)
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar evaluaciones'
    } finally {
      isLoading.value = false
    }
  }

  async function loadAllEvaluaciones() {
    isLoading.value = true
    error.value = null
    try {
      evaluaciones.value = await edanService.getAll()
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar evaluaciones'
    } finally {
      isLoading.value = false
    }
  }

  async function syncEvaluaciones() {
    const auth = useAuthStore()
    if (!auth.userId) return
    const nuevas = await edanService.getByUsuario(auth.userId)
    evaluaciones.value = nuevas
  }

  async function crearEvaluacion(formData: EdanFormData) {
    isSubmitting.value = true
    error.value = null
    const auth = useAuthStore()
    try {
      await edanService.create({
        id_usuario: auth.userId!,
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

  async function eliminarEvaluacion(id: number) {
    isLoading.value = true
    error.value = null
    try {
      await edanService.delete(id)
      evaluaciones.value = evaluaciones.value.filter(e => e.idEdan !== id)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al eliminar evaluacion'
      return false
    } finally {
      isLoading.value = false
    }
  }

  return {
    evaluaciones, isLoading, isSubmitting, error, totalEvaluaciones, isMunicipalUser,
    loadEvaluaciones, loadAllEvaluaciones, syncEvaluaciones, crearEvaluacion, eliminarEvaluacion
  }
})
