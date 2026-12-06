import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { ReporteResumen, ReporteEstadoFiltro } from '../types'
import { useAuthStore } from './auth'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { mergeScopeParams } from '../utils/scope'
import { edanV2Service } from '../api/edanV2'
import { getEstadoCounts, ESTADO_FILTRO_MAP } from '../utils/estados'
import { normalizarLocalidadDocumento } from '../utils/edanGrupos'
import { fechaEdanBruta } from '../utils/fechas'

export const useReportesStore = defineStore('reportes', () => {
  const reportes = ref<ReporteResumen[]>([])
  const allReportes = ref<ReporteResumen[]>([])
  const isLoading = ref(false)
const isLoadingAll = ref(false)
const isSyncing = ref(false)
  const lastSyncTime = ref<string | null>(localStorage.getItem('edan_last_sync'))
  const syncMessage = ref<string | null>(null)
  const error = ref<string | null>(null)
  const filtroEstado = ref<ReporteEstadoFiltro>('todos')
  const searchQuery = ref('')

  /* ── Paginación server-side (GET /edan/localidades/filtrar con skip/limit) ── */
  const pagina = ref(1)
  const porPagina = ref(25)
  /** Total real del filtro (envelope `total`); `null` = el server no lo trajo. */
  const totalServidor = ref<number | null>(null)

  const totalReportes = computed(() => reportes.value.length)
  const totalAllReportes = computed(() => allReportes.value.length)
  const isMunicipalUser = computed(() => {
    const auth = useAuthStore()
    return auth.idRol === 6 || auth.idRol === 1 || auth.idRol === 18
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

  // Mapa: un expediente por localidad (todas sus secciones y fotos)
  const mapExpedientes = computed(() => {
    const list: any[] = []
    reportes.value.forEach(localidad => {
      const exp = extractLocalidadExpediente(localidad)
      if (exp) list.push(exp)
    })
    return list
  })

  // Mapa: todos los marcadores con coordenadas (puede haber múltiples por localidad)
  const mapMarkers = computed(() => {
    const markers: any[] = []
    reportes.value.forEach(localidad => {
      markers.push(...extractMapMarkers(localidad))
    })
    return markers
  })

  // Valida coordenadas como en Flutter
  const SECCIONES_META: Record<string, { label: string; color: string }> = {
    establecimientosSalud: { label: 'Salud', color: '#ef4444' },
    danosViales: { label: 'Vías y puentes', color: '#3b82f6' },
    danosInfraPublica: { label: 'Infraestructura pública', color: '#f97316' },
    unidadesEducativas: { label: 'Educación', color: '#8b5cf6' },
    danosVivienda: { label: 'Viviendas', color: '#22c55e' },
    danosAgricultura: { label: 'Agricultura', color: '#eab308' },
    danosPecuarios: { label: 'Pecuario', color: '#ec4899' },
    infraProductiva: { label: 'Infraestructura productiva', color: '#64748b' }
  }

  // Datos clave por sección/ítem, usados en popup-expediente y en marcadores
  function seccionDatos(section: string, item: any): Record<string, string> {
    const datos: Record<string, string> = {}
    if (section === 'establecimientosSalud') {
      if (item.nombreEstablecimiento) datos['Establecimiento'] = item.nombreEstablecimiento
      if (item.comunidad) datos['Comunidad'] = item.comunidad
      if (item.nivelAtencion) datos['Nivel'] = item.nivelAtencion
      if (item.medicosAfectados > 0) datos['Médicos'] = String(item.medicosAfectados)
      if (item.enfermerasAfectados > 0) datos['Enfermeras'] = String(item.enfermerasAfectados)
    } else if (section === 'danosViales') {
      if (item.viaPuente || item.tipo) datos['Tipo'] = item.viaPuente || item.tipo
      if (item.tramo) datos['Tramo'] = item.tramo
      if (item.kmDanio > 0) datos['Km daño'] = String(item.kmDanio)
    } else if (section === 'danosInfraPublica') {
      if (item.comunidad) datos['Comunidad'] = item.comunidad
      if (item.tipoEstructura) datos['Estructura'] = item.tipoEstructura
    } else if (section === 'unidadesEducativas') {
      if (item.nombreEstablecimiento) datos['Establecimiento'] = item.nombreEstablecimiento
      if (item.comunidad) datos['Comunidad'] = item.comunidad
    } else if (section === 'danosVivienda') {
      if (item.comunidad) datos['Comunidad'] = item.comunidad
      if (item.danoParcial > 0) datos['Daño parcial'] = String(item.danoParcial)
      if (item.danoTotal > 0) datos['Daño total'] = String(item.danoTotal)
    } else if (section === 'danosAgricultura') {
      if (item.tipoCultivo) datos['Cultivo'] = item.tipoCultivo
      if (item.hectareasAfectadas > 0) datos['Hect. afectadas'] = String(item.hectareasAfectadas)
    } else if (section === 'danosPecuarios') {
      if (item.especie) datos['Especie'] = item.especie
      if (item.raza) datos['Raza'] = item.raza
      if (item.animalesAfectados > 0) datos['Afectados'] = String(item.animalesAfectados)
    } else if (section === 'infraProductiva') {
      if (item.tipo) datos['Tipo'] = item.tipo
    }

    // Daño (común a varias secciones)
    const danoParcial = item.danoParcial === true || item.danoParcial > 0
    const danoTotal = item.danoTotal === true || item.danoTotal > 0
    if (danoParcial || danoTotal) {
      if (danoParcial && danoTotal) datos['Daño'] = 'Parcial y total'
      else if (danoParcial) datos['Daño'] = 'Parcial'
      else if (danoTotal) datos['Daño'] = 'Total'
    }
    return datos
  }

  function coordsValidas(lat: any, lon: any): boolean {
    const la = Number(lat)
    const lo = Number(lon)
    return la !== 0 && lo !== 0 &&
      !isNaN(la) && !isNaN(lo) &&
      !isFinite(la) || !isFinite(lo) ? false :
      la >= -90 && la <= 90 &&
      lo >= -180 && lo <= 180
  }

  // Extrae marcadores siguiendo el patrón exacto de Flutter
  function extractMapMarkers(localidad: any): any[] {
    const markers: any[] = []
    const vistos = new Set<string>()
    
    // Iterar sobre cada sección como en Flutter
    Object.keys(SECCIONES_META).forEach(section => {
      const items = (localidad as any)[section]
      if (!Array.isArray(items) || items.length === 0) return
      const { label, color } = SECCIONES_META[section]

      items.forEach((item: any) => {
        // Extraer coordenadas del item
        let coordLat = item.coordenadaLat || item.coordenada_lat || 0
        let coordLon = item.coordenadaLon || item.coordenada_lon || 0

        // Generar clave única como en Flutter
        const idLugar = localidad.idLocal || localidad.idEdanLocalidad || localidad.localidad || ''
        const clave = `${idLugar}|${label}|${coordLat},${coordLon}`
        
        if (!vistos.has(clave) && coordsValidas(coordLat, coordLon)) {
          vistos.add(clave)
          markers.push({
            id_edan_localidad: localidad.idEdanLocalidad || localidad.id_localidad,
            id_usuario: localidad.idUsuario,
            comunidad: localidad.localidad || localidad.comunidad,
            localidad_nombre: localidad.localidad,
            fecha_evento: localidad.fechaEvento,
            tipo_evento: localidad.tipoEvento,
            tipo_evento_nombre: localidad.tipoEvento?.nombre || localidad.tipoEventoNombre,
            departamento: localidad.departamento,
            provincia: localidad.provincia,
            municipio: localidad.municipio,
            usuario: localidad.usuario,
            lat: Number(coordLat),
            lon: Number(coordLon),
            seccion: label,
            color,
            datos: seccionDatos(section, item),
            fotografia: item.fotografia || null,
            fotos: item.fotos || []
          })
        }
      })
    })

    return markers
  }

  // Expediente: agrupa TODA una localidad en un solo marcador con sus secciones y fotos
  function extractLocalidadExpediente(localidad: any): any {
    const secciones: any[] = []
    let lat = 0
    let lon = 0
    let total_fotos = 0

    Object.keys(SECCIONES_META).forEach(section => {
      const items = (localidad as any)[section]
      if (!Array.isArray(items) || items.length === 0) return
      const { label, color } = SECCIONES_META[section]
      const expItems: any[] = []

      items.forEach((item: any, idx: number) => {
        const coordLat = Number(item.coordenadaLat || item.coordenada_lat || 0)
        const coordLon = Number(item.coordenadaLon || item.coordenada_lon || 0)
        const valida = coordsValidas(coordLat, coordLon)
        if (valida && lat === 0 && lon === 0) {
          lat = coordLat
          lon = coordLon
        }
        const fotos = (item.fotos || []).map((f: any) => f.ruta || f).filter(Boolean)
        const fotografia = item.fotografia || null
        // UUIDs de las fotos (mismo orden que `fotos`) + uuid de la fila dueña:
        // permiten descargar por /edan/fotografias/{uuid}/descargar (v2).
        const fotoUuids = (item.fotos || [])
          .map((f: any) => f?.uuidFotografia || f?.uuid_fotografia || null)
          .filter(Boolean)
        const uuidRegistro = item.uuidRegistro || item.uuid_registro || null
        total_fotos += fotos.length + (fotografia ? 1 : 0)
        expItems.push({
          itemKey: `${section}|${idx}`,
          seccionLabel: label,
          coords: valida ? [coordLat, coordLon] : null,
          fotoCount: fotos.length + (fotografia ? 1 : 0),
          datos: seccionDatos(section, item),
          fotos,
          fotoUuids,
          uuidRegistro,
          fotografia
        })
      })

      if (expItems.length) secciones.push({ clave: section, label, color, items: expItems })
    })

    if (secciones.length === 0) return null

    const itemsFlatten = secciones.flatMap(s => s.items)
    return {
      id_edan_localidad: localidad.idEdanLocalidad || localidad.id_localidad || localidad.idLocal || '',
      id_usuario: localidad.idUsuario,
      comunidad: localidad.localidad || localidad.comunidad,
      localidad_nombre: localidad.localidad,
      fecha_evento: localidad.fechaEvento,
      tipo_evento: localidad.tipoEvento,
      tipo_evento_nombre: localidad.tipoEvento?.nombre || localidad.tipoEventoNombre,
      estado: localidad.estado,
      estado_nombre: localidad.estadoLocalidad?.nombre || localidad.estado?.nombre,
      descripcion: localidad.descripcion,
      departamento: localidad.departamento,
      provincia: localidad.provincia,
      municipio: localidad.municipio,
      lat,
      lon,
      secciones,
      total_fotos,
      total_items: itemsFlatten.length,
      puntos_con_coords: itemsFlatten.filter(it => it.coords).length,
      puntos_sin_coords: itemsFlatten.filter(it => !it.coords).length,
      color: secciones[0].color
    }
  }

  function localidadToReporte(localidad: any): ReporteResumen {
    // Deserialización canónica del documento "EDAN localidad" (paridad app
    // models/edan.dart): estado desde id_edan_localidad_estado, secciones
    // normalizadas por cardinalidad (1:1 → objeto, 1:N → array), nombres,
    // responsable y aliases snake/camel.
    const doc = normalizarLocalidadDocumento(localidad ?? {})

    // Extraer la primera coordenada disponible para el resumen
    const markers = extractMapMarkers(doc)
    const firstMarker = markers.length > 0 ? markers[0] : null

    return {
      ...doc,
      id_reporte: Number(doc.id_reporte || doc.id_edan_localidad || doc.idEdanLocalidad || doc.id_localidad || 0),
      id_usuario: doc.idUsuario || doc.id_usuario || null,
      comunidad: doc.comunidad || doc.localidad || doc.nombre || '',
      fecha_reporte: doc.fecha_reporte || fechaEdanBruta(doc),
      fecha_evento: doc.fechaEvento || doc.fecha_evento || '',
      id_tipo_evento: doc.idTipoEvento || doc.id_tipo_evento || null,
      tipo_evento: doc.tipo_evento || doc.tipoEvento || undefined,
      coordenada_lat: firstMarker?.lat || doc.coordenadaLat || doc.coordenada_lat,
      coordenada_lon: firstMarker?.lon || doc.coordenadaLon || doc.coordenada_lon,
      estado: doc.estado
    } as ReporteResumen
  }


  /**
   * Carga una PÁGINA del historial desde `GET /edan/localidades/filtrar` (v2)
   * con paginación server-side (`skip`/`limit`) y `total` real del filtro.
   * La API ya escopea por rol (nacional/departamento/municipio); el rol 7
   * se estrecha a sus propios datos con `id_usuario` (alcancePropioParams).
   * Los filtros de fecha van al servidor (`fecha_evento_desde/hasta`).
   */
  let ultimosParamsFiltrar: Record<string, unknown> = {}
  async function loadLocalidadesFiltradas(
    params: Record<string, unknown> = {},
    opts: { resetPagina?: boolean } = {}
  ) {
    if (opts.resetPagina && pagina.value !== 1) pagina.value = 1
    ultimosParamsFiltrar = { ...params }
    isLoading.value = true
    error.value = null
    try {
      // El alcance por rol manda: los params del componente solo pueden
      // restringirlo, nunca ampliarlo (un null/undefined no puede borrar el scope).
      const skip = (pagina.value - 1) * porPagina.value
      const { items, total } = await edanLocalidadesService.getFiltradasServer(
        mergeScopeParams(params),
        skip,
        porPagina.value
      )
      reportes.value = items.map(localidadToReporte)
      totalServidor.value = total
      // Tras un borrado la página puede quedar vacía: retrocede una página.
      if (!items.length && pagina.value > 1) {
        pagina.value -= 1
        return loadLocalidadesFiltradas(params)
      }
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar localidades'
    } finally {
      isLoading.value = false
    }
  }

  /** Navega a una página del listado server-side (recarga con los últimos params). */
  function irPagina(p: number) {
    if (p < 1 || p === pagina.value) return
    pagina.value = p
    loadLocalidadesFiltradas(ultimosParamsFiltrar)
  }

  /** Cambia el tamaño de página y vuelve a la primera. */
  function setPorPagina(n: number) {
    const v = Number(n) || 25
    if (v === porPagina.value) return
    porPagina.value = v
    pagina.value = 1
    loadLocalidadesFiltradas(ultimosParamsFiltrar)
  }

  /* ── MAPA: loader dedicado (páginas de 1000, "cargar más", sin tope duro) ──
   * Independiente de la paginación del historial: el mapa acumula páginas de
   * 1000 (`limit` máximo de la API) y el usuario pide más con `cargarMasMapa`. */
  const totalMapa = ref<number | null>(null)
  const mapaSkip = ref(0)
  const mapaCargandoMas = ref(false)
  const MAPA_PAGE = 1000
  let ultimosParamsMapa: Record<string, unknown> = {}

  /** Carga (reset) o appenda la siguiente página de localidades del mapa. */
  async function loadLocalidadesMapa(
    params: Record<string, unknown> = {},
    opts: { reset?: boolean } = {}
  ) {
    ultimosParamsMapa = { ...params }
    if (opts.reset) {
      mapaSkip.value = 0
      reportes.value = []
      totalMapa.value = null
    }
    mapaCargandoMas.value = true
    error.value = null
    try {
      const { items, total } = await edanLocalidadesService.getFiltradasServer(
        mergeScopeParams(params),
        mapaSkip.value,
        MAPA_PAGE
      )
      const docs = items.map(localidadToReporte)
      reportes.value = opts.reset ? docs : [...reportes.value, ...docs]
      totalMapa.value = total
      mapaSkip.value += items.length
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar localidades del mapa'
    } finally {
      mapaCargandoMas.value = false
    }
  }

  /** "Cargar más": appenda la siguiente página de 1000 con los últimos params. */
  function cargarMasMapa() {
    if (mapaCargandoMas.value) return
    return loadLocalidadesMapa(ultimosParamsMapa)
  }

  async function loadReportes() {
    const auth = useAuthStore()
    if (!auth.userId) return

    isLoading.value = true
    error.value = null
    try {
      let localidades: any[]
      if (auth.idRol === 6 && auth.idMunicipio) {
        localidades = await edanLocalidadesService.getByMunicipio(auth.idMunicipio)
      } else {
        localidades = await edanLocalidadesService.getMine()
      }
      reportes.value = localidades.map(localidadToReporte)
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar reportes'
    } finally {
      isLoading.value = false
    }
  }

  /** Carga los reportes desde la API v2 (documento comprimido). Útil para el mapa. */
  async function loadReportesV2(): Promise<boolean> {
    const auth = useAuthStore()
    if (!auth.userId) return false
    isLoading.value = true
    error.value = null
    try {
      let localidades: any[]
      if (auth.idRol === 6 && auth.idMunicipio) {
        localidades = await edanV2Service.getByMunicipio(auth.idMunicipio)
      } else if (auth.idRol === 1 || auth.idRol === 18) {
        localidades = await edanV2Service.listarMisReportes({})
      } else {
        localidades = await edanV2Service.listarMisReportes({ idUsuario: auth.userId })
      }
      reportes.value = localidades.map(localidadToReporte)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar reportes (v2)'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function loadAllReportes() {
    isLoadingAll.value = true
    error.value = null
    try {
      const auth = useAuthStore()
      let localidades: any[]
      if (auth.idRol === 6 && auth.idMunicipio) {
        localidades = await edanV2Service.getByMunicipio(auth.idMunicipio)
      } else {
        localidades = await edanV2Service.listarMisReportes({})
      }
      allReportes.value = localidades.map(localidadToReporte)
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al cargar reportes del sistema'
    } finally {
      isLoadingAll.value = false
    }
  }

  async function actualizarLocalidad(idLocalidad: number, payload: Record<string, unknown>) {
    const auth = useAuthStore()
    const localidad = reportes.value.find(item => item.id_reporte === idLocalidad) as any
    if (localidad?.idUsuario && localidad.idUsuario !== auth.userId) {
      error.value = 'Solo el usuario propietario puede editar esta localidad'
      return false
    }

    try {
      const updated = await edanLocalidadesService.update(idLocalidad, payload)
      const index = reportes.value.findIndex(item => item.id_reporte === idLocalidad)
      if (index !== -1) reportes.value[index] = localidadToReporte(updated)
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al actualizar la localidad'
      return false
    }
  }

  async function deleteLocalidad(idLocalidad: number): Promise<boolean> {
    isLoading.value = true
    error.value = null
    try {
      await edanLocalidadesService.deleteLocalidad(idLocalidad)
      reportes.value = reportes.value.filter(r => r.id_reporte !== idLocalidad)
      // Tras el borrado se recarga la página actual para refrescar el total.
      if (Object.keys(ultimosParamsFiltrar).length) {
        await loadLocalidadesFiltradas(ultimosParamsFiltrar)
      }
      return true
    } catch (e: any) {
      error.value = e.response?.data?.detail || 'Error al eliminar la localidad'
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function syncAll() {
    isSyncing.value = true
    syncMessage.value = null
    error.value = null

    try {
      const auth = useAuthStore()
      let localidades: any[]
      if (auth.idRol === 6 && auth.idMunicipio) {
        localidades = await edanLocalidadesService.getByMunicipio(auth.idMunicipio)
      } else {
        localidades = await edanLocalidadesService.getMine()
      }
      const prevCount = reportes.value.length
      reportes.value = localidades.map(localidadToReporte)
      const newCount = reportes.value.length

      const now = new Date()
      const timeStr = now.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
      const dateStr = now.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
      lastSyncTime.value = `${dateStr} ${timeStr}`
      localStorage.setItem('edan_last_sync', lastSyncTime.value)

      const diff = newCount - prevCount
      let msg = `Sincronizacion completada. ${newCount} reportes obtenidos.`
      if (diff > 0) msg += ` ${diff} nuevo(s) desde la ultima consulta.`
      else if (diff < 0) msg += ` ${Math.abs(diff)} reporte(s) menos.`
      else msg += ' Sin cambios.'

      syncMessage.value = msg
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
    reportes, allReportes, isLoading, isLoadingAll, isSyncing, lastSyncTime, syncMessage, error, filtroEstado, searchQuery,
    pagina, porPagina, totalServidor, totalMapa, mapaSkip, mapaCargandoMas,
    totalReportes, totalAllReportes, isMunicipalUser, reportesFiltrados, reportesPorEstado, allReportesFiltrados, allReportesPorEstado, mapMarkers, mapExpedientes, SECCIONES_META,
    loadReportes, loadReportesV2, loadLocalidadesFiltradas, loadLocalidadesMapa, cargarMasMapa, loadAllReportes, deleteLocalidad, actualizarLocalidad, syncAll, setFiltro, setSearch, localidadToReporte,
    irPagina, setPorPagina
  }
})
