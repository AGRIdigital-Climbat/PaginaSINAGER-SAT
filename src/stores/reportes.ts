import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ReporteResumen, ReporteFormData, ReporteEstadoFiltro } from '../types'
import { reportesService } from '../api/reportes'
import { useAuthStore } from './auth'
import { getEstadoCounts, ESTADO_FILTRO_MAP } from '../utils/estados'

export const useReportesStore = defineStore('reportes', () => {
  const reportes = ref<ReporteResumen[]>([])
  const allReportes = ref<ReporteResumen[]>([])
  const isLoading = ref(false)
  const isLoadingAll = ref(false)
  const isSubmitting = ref(false)
  const isSyncing = ref(false)
  const lastSyncTime = ref<string | null>(localStorage.getItem('rea_last_sync'))
  const syncMessage = ref<string | null>(null)
  const error = ref<string | null>(null)
  const filtroEstado = ref<ReporteEstadoFiltro>('todos')
  const searchQuery = ref('')

  const totalReportes = computed(() => reportes.value.length)
  const totalAllReportes = computed(() => allReportes.value.length)
  const isMunicipalUser = computed(() => {
    const auth = useAuthStore()
    return auth.idRol === 6 || auth.idRol === 1
  })

  const allReportesFiltrados = computed(() => {
    let filtered = [...allReportes.value]
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase()
      filtered = filtered.filter(r =>
        r.comunidad?.toLowerCase().includes(q) ||
        r.descripcion?.toLowerCase().includes(q) ||
        r.tipo_evento?.nombre?.toLowerCase().includes(q) ||
        r.departamento?.nombre?.toLowerCase().includes(q) ||
        r.provincia?.nombre?.toLowerCase().includes(q) ||
        r.municipio?.nombre?.toLowerCase().includes(q)
      )
    }
    return filtered
  })

  const allReportesPorEstado = computed(() => getEstadoCounts(allReportes.value))

  const reportesFiltrados = computed(() => {
    let filtered = [...reportes.value]
    if (filtroEstado.value !== 'todos') {
      const nombresPermitidos = ESTADO_FILTRO_MAP[filtroEstado.value] || []
      filtered = filtered.filter(r => {
        const estadoNombre = r.estado?.nombre || ''
        return nombresPermitidos.some(n => n.toLowerCase() === estadoNombre.toLowerCase())
      })
    }
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase()
      filtered = filtered.filter(r =>
        r.comunidad?.toLowerCase().includes(q) ||
        r.descripcion?.toLowerCase().includes(q) ||
        r.tipo_evento?.nombre?.toLowerCase().includes(q) ||
        r.departamento?.nombre?.toLowerCase().includes(q) ||
        r.provincia?.nombre?.toLowerCase().includes(q) ||
        r.municipio?.nombre?.toLowerCase().includes(q)
      )
    }
    return filtered
  })

  const reportesPorEstado = computed(() => getEstadoCounts(reportes.value))

  async function loadReportes() {
    const auth = useAuthStore()
    if (!auth.userId) return

    if (auth.idRol === 1) {
      isLoading.value = true
      error.value = null
      try {
        reportes.value = await reportesService.getReportesAll()
      } catch (e: any) {
        error.value = e.response?.data?.detail || 'Error al cargar todos los reportes'
      } finally {
        isLoading.value = false
      }
      return
    }

    if (auth.idRol === 6 && auth.idMunicipio) {
      isLoading.value = true
      error.value = null
      try {
        reportes.value = await reportesService.getReportesMunicipio(auth.idMunicipio)
      } catch (e: any) {
        error.value = e.response?.data?.detail || 'Error al cargar reportes del municipio'
      } finally {
        isLoading.value = false
      }
      return
    }

    isLoading.value = true
    error.value = null
    try {
      reportes.value = await reportesService.getMisReportes(auth.userId)
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar reportes'
    } finally {
      isLoading.value = false
    }
  }

  async function loadAllReportes() {
    isLoadingAll.value = true
    error.value = null
    try {
      allReportes.value = await reportesService.getReportesAll()
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar reportes del sistema'
    } finally {
      isLoadingAll.value = false
    }
  }

  async function crearReporte(formData: ReporteFormData, imagen?: File | null) {
    isSubmitting.value = true
    error.value = null
    const auth = useAuthStore()
    try {
      if (imagen) {
        const fd = new FormData()
        fd.append('file', imagen)
        fd.append('id_usuario', String(auth.userId))
        fd.append('id_departamento', String(formData.id_departamento))
        fd.append('id_provincia', String(formData.id_provincia))
        fd.append('id_municipio', String(formData.id_municipio))
        fd.append('comunidad', formData.comunidad)
        fd.append('fecha_evento', formData.fecha_evento)
        fd.append('hora_evento', formData.hora_evento)
        fd.append('id_tipo_evento', String(formData.id_tipo_evento))
        fd.append('descripcion', formData.descripcion || '')
        fd.append('id_estado', String(formData.id_estado))
        if (formData.coordenada_lat) fd.append('coordenada_lat', String(formData.coordenada_lat))
        if (formData.coordenada_lon) fd.append('coordenada_lon', String(formData.coordenada_lon))
        if (formData.categoria_ids.length) {
          fd.append('categorias', JSON.stringify(formData.categoria_ids))
        }
        await reportesService.createReporteConFoto(fd)
      } else {
        await reportesService.createReporte({
          id_usuario: auth.userId!,
          ...formData
        })
      }
      await loadReportes()
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al crear reporte'
      return false
    } finally {
      isSubmitting.value = false
    }
  }

  async function cambiarEstado(id: number, idEstado: number): Promise<boolean> {
    isLoading.value = true
    error.value = null
    try {
      const updated = await reportesService.actualizarEstado(id, idEstado)
      const idx = reportes.value.findIndex(r => r.id_reporte === id)
      if (idx !== -1) {
        reportes.value[idx] = { ...reportes.value[idx], estado: updated.estado, id_estado: idEstado }
      }
      return true
    } catch (e: any) {
      const detail = e.response?.data?.detail
      error.value = Array.isArray(detail) ? detail.map((d: any) => d.msg).join(', ') : detail || e.response?.data?.message || 'Error al cambiar estado del reporte'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function eliminarReporte(id: number) {
    isLoading.value = true
    error.value = null
    try {
      await reportesService.deleteReporte(id)
      reportes.value = reportes.value.filter(r => r.id_reporte !== id)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al eliminar reporte'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function refreshAll() {
    const auth = useAuthStore()
    if (!auth.userId) return
    isLoading.value = true
    error.value = null
    try {
      if (auth.idRol === 1) {
        reportes.value = await reportesService.getReportesAll()
      } else if (auth.idRol === 6 && auth.idMunicipio) {
        reportes.value = await reportesService.getReportesMunicipio(auth.idMunicipio)
      } else {
        reportes.value = await reportesService.getMisReportes(auth.userId)
      }
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al actualizar'
    } finally {
      isLoading.value = false
    }
  }

  async function syncAll(): Promise<{ success: boolean; reportesActualizados: number; mensaje: string }> {
    const auth = useAuthStore()
    if (!auth.userId) return { success: false, reportesActualizados: 0, mensaje: 'Usuario no autenticado' }

    isSyncing.value = true
    syncMessage.value = null
    error.value = null

    try {
      const catalogos = (await import('./catalogos')).useCatalogosStore()

      let reportesData: ReporteResumen[]
      if (auth.idRol === 1) {
        reportesData = await reportesService.getReportesAll()
      } else if (auth.idRol === 6 && auth.idMunicipio) {
        reportesData = await reportesService.getReportesMunicipio(auth.idMunicipio)
      } else {
        reportesData = await reportesService.getMisReportes(auth.userId)
      }

      await catalogos.fetchCatalogs()

      const prevCount = reportes.value.length
      reportes.value = reportesData
      const newCount = reportes.value.length

      const now = new Date()
      const timeStr = now.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
      const dateStr = now.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
      lastSyncTime.value = `${dateStr} ${timeStr}`
      localStorage.setItem('rea_last_sync', lastSyncTime.value)

      const diff = newCount - prevCount
      let msg = `Sincronizacion completada. ${newCount} reportes obtenidos.`
      if (diff > 0) msg += ` ${diff} nuevo(s) desde la ultima consulta.`
      else if (diff < 0) msg += ` ${Math.abs(diff)} reporte(s) menos.`
      else msg += ' Sin cambios.'

      syncMessage.value = msg
      return { success: true, reportesActualizados: newCount, mensaje: msg }
    } catch (e: any) {
      const msg = e.response?.data?.detail || e.message || 'Error al sincronizar con el servidor'
      error.value = msg
      syncMessage.value = `Error: ${msg}`
      return { success: false, reportesActualizados: 0, mensaje: msg }
    } finally {
      isSyncing.value = false
    }
  }

  function setFiltro(filtro: ReporteEstadoFiltro) {
    filtroEstado.value = filtro
  }

  function setSearch(q: string) {
    searchQuery.value = q
  }

  return {
    reportes, allReportes, isLoading, isLoadingAll, isSubmitting, isSyncing, lastSyncTime, syncMessage, error, filtroEstado, searchQuery,
    totalReportes, totalAllReportes, isMunicipalUser, reportesFiltrados, reportesPorEstado, allReportesFiltrados, allReportesPorEstado,
    loadReportes, loadAllReportes, crearReporte, cambiarEstado, eliminarReporte, refreshAll, syncAll, setFiltro, setSearch
  }
})
