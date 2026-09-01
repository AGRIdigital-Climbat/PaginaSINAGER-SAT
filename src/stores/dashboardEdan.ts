import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth'
import { dashboardEdanService } from '../api/dashboardEdan'
import type {
  DashboardFilters,
  DashboardResumen,
  GeograficoRow,
  AgriculturaRow,
  PecuarioRow,
  LocalidadRow,
  FotoItem
} from '../types/dashboardEdan'

export const useDashboardEdanStore = defineStore('dashboardEdan', () => {
  const auth = useAuthStore()

  const filters = ref<DashboardFilters>({})
  const activeTab = ref<'resumen' | 'mapa' | 'geografico' | 'agricultura' | 'pecuario' | 'datos'>('resumen')

  const resumen = ref<DashboardResumen | null>(null)
  const geografico = ref<GeograficoRow[]>([])
  const agricultura = ref<AgriculturaRow[]>([])
  const pecuario = ref<PecuarioRow[]>([])
  const localidades = ref<LocalidadRow[]>([])
  const fotos = ref<Record<string, FotoItem[]>>({})
  const geoJson = ref<any>(null)

  const isLoadingResumen = ref(false)
  const isLoadingGeografico = ref(false)
  const isLoadingAgricultura = ref(false)
  const isLoadingPecuario = ref(false)
  const isLoadingLocalidades = ref(false)
  const isLoadingFotos = ref(false)
  const isLoadingGeoJson = ref(false)
  const error = ref<string | null>(null)

  let controllerResumen: AbortController | null = null
  let controllerGeografico: AbortController | null = null
  let controllerAgricultura: AbortController | null = null
  let controllerPecuario: AbortController | null = null
  let controllerLocalidades: AbortController | null = null
  let controllerFotos: AbortController | null = null

  const isLockedByRole = computed(() => auth.idRol === 6)

  function initFilters() {
    if (isLockedByRole.value && auth.idMunicipio) {
      filters.value = {
        id_departamento: auth.idDepartamento,
        id_provincia: auth.idProvincia,
        id_municipio: auth.idMunicipio
      }
    } else {
      filters.value = {}
    }
  }

  function clearFilters() {
    if (isLockedByRole.value) {
      filters.value = {
        id_departamento: auth.idDepartamento,
        id_provincia: auth.idProvincia,
        id_municipio: auth.idMunicipio
      }
    } else {
      filters.value = {}
    }
  }

  function abortPrevious(controller: AbortController | null): AbortController {
    controller?.abort()
    return new AbortController()
  }

  async function fetchResumen() {
    controllerResumen = abortPrevious(controllerResumen)
    isLoadingResumen.value = true
    error.value = null
    try {
      resumen.value = await dashboardEdanService.resumen(filters.value, controllerResumen.signal)
    } catch (e: any) {
      if (e.name !== 'AbortError') error.value = 'Error cargando resumen'
    } finally {
      isLoadingResumen.value = false
    }
  }

  async function fetchGeografico() {
    controllerGeografico = abortPrevious(controllerGeografico)
    isLoadingGeografico.value = true
    try {
      geografico.value = await dashboardEdanService.geografico(filters.value, controllerGeografico.signal)
    } catch (e: any) {
      if (e.name !== 'AbortError') geografico.value = []
    } finally {
      isLoadingGeografico.value = false
    }
  }

  async function fetchAgricultura() {
    controllerAgricultura = abortPrevious(controllerAgricultura)
    isLoadingAgricultura.value = true
    try {
      agricultura.value = await dashboardEdanService.agricultura(filters.value, controllerAgricultura.signal)
    } catch (e: any) {
      if (e.name !== 'AbortError') agricultura.value = []
    } finally {
      isLoadingAgricultura.value = false
    }
  }

  async function fetchPecuario() {
    controllerPecuario = abortPrevious(controllerPecuario)
    isLoadingPecuario.value = true
    try {
      pecuario.value = await dashboardEdanService.pecuario(filters.value, controllerPecuario.signal)
    } catch (e: any) {
      if (e.name !== 'AbortError') pecuario.value = []
    } finally {
      isLoadingPecuario.value = false
    }
  }

  async function fetchLocalidades(skip = 0, limit = 50) {
    controllerLocalidades = abortPrevious(controllerLocalidades)
    isLoadingLocalidades.value = true
    try {
      localidades.value = await dashboardEdanService.localidades(filters.value, skip, limit, controllerLocalidades.signal)
    } catch (e: any) {
      if (e.name !== 'AbortError') localidades.value = []
    } finally {
      isLoadingLocalidades.value = false
    }
  }

  async function fetchFotos(idMunicipio: number) {
    controllerFotos = abortPrevious(controllerFotos)
    isLoadingFotos.value = true
    try {
      fotos.value = await dashboardEdanService.fotos(idMunicipio, controllerFotos.signal)
    } catch (e: any) {
      if (e.name !== 'AbortError') fotos.value = {}
    } finally {
      isLoadingFotos.value = false
    }
  }

  async function fetchGeoJson() {
    if (geoJson.value) return
    isLoadingGeoJson.value = true
    try {
      geoJson.value = await dashboardEdanService.geoJson()
    } catch {
      geoJson.value = null
    } finally {
      isLoadingGeoJson.value = false
    }
  }

  async function fetchTabData() {
    switch (activeTab.value) {
      case 'resumen':
        await Promise.all([fetchResumen(), fetchGeoJson()])
        break
      case 'mapa':
        await Promise.all([fetchGeografico(), fetchGeoJson()])
        break
      case 'geografico':
        await fetchGeografico()
        break
      case 'agricultura':
        await fetchAgricultura()
        break
      case 'pecuario':
        await fetchPecuario()
        break
      case 'datos':
        await fetchLocalidades()
        break
    }
  }

  async function refreshAll() {
    await Promise.all([fetchResumen(), fetchGeografico(), fetchAgricultura(), fetchPecuario()])
  }

  function $reset() {
    resumen.value = null
    geografico.value = []
    agricultura.value = []
    pecuario.value = []
    localidades.value = []
    fotos.value = {}
    geoJson.value = null
    error.value = null
    initFilters()
  }

  initFilters()

  return {
    filters,
    activeTab,
    resumen,
    geografico,
    agricultura,
    pecuario,
    localidades,
    fotos,
    geoJson,
    isLoadingResumen,
    isLoadingGeografico,
    isLoadingAgricultura,
    isLoadingPecuario,
    isLoadingLocalidades,
    isLoadingFotos,
    isLoadingGeoJson,
    isLockedByRole,
    error,
    initFilters,
    clearFilters,
    fetchResumen,
    fetchGeografico,
    fetchAgricultura,
    fetchPecuario,
    fetchLocalidades,
    fetchFotos,
    fetchGeoJson,
    fetchTabData,
    refreshAll,
    $reset
  }
})
