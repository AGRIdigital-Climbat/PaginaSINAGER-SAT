import api from './config'
import type {
  DashboardResumen,
  GeograficoRow,
  AgriculturaRow,
  PecuarioRow,
  LocalidadRow,
  FotoItem,
  DashboardFilters
} from '../types/dashboardEdan'

function toParams(filters: DashboardFilters): Record<string, any> {
  const p: Record<string, any> = {}
  if (filters.id_departamento) p.id_departamento = filters.id_departamento
  if (filters.id_provincia) p.id_provincia = filters.id_provincia
  if (filters.id_municipio) p.id_municipio = filters.id_municipio
  if (filters.id_tipo_evento) p.id_tipo_evento = filters.id_tipo_evento
  if (filters.id_estado) p.id_estado = filters.id_estado
  if (filters.fecha_evento_desde) p.fecha_evento_desde = filters.fecha_evento_desde
  if (filters.fecha_evento_hasta) p.fecha_evento_hasta = filters.fecha_evento_hasta
  return p
}

export const dashboardEdanService = {
  async resumen(filters: DashboardFilters = {}, signal?: AbortSignal): Promise<DashboardResumen> {
    const { data } = await api.get('/edan/reportes/resumen', {
      params: toParams(filters),
      signal
    })
    return data.data || data
  },

  async geografico(filters: DashboardFilters = {}, signal?: AbortSignal): Promise<GeograficoRow[]> {
    const { data } = await api.get('/edan/reportes/geografico', {
      params: toParams(filters),
      signal
    })
    return data.data || data
  },

  async agricultura(filters: DashboardFilters = {}, signal?: AbortSignal): Promise<AgriculturaRow[]> {
    const { data } = await api.get('/edan/reportes/agricultura', {
      params: toParams(filters),
      signal
    })
    return data.data || data
  },

  async pecuario(filters: DashboardFilters = {}, signal?: AbortSignal): Promise<PecuarioRow[]> {
    const { data } = await api.get('/edan/reportes/pecuario', {
      params: toParams(filters),
      signal
    })
    return data.data || data
  },

  async localidades(filters: DashboardFilters = {}, skip = 0, limit = 50, signal?: AbortSignal): Promise<LocalidadRow[]> {
    const { data } = await api.get('/edan/reportes/localidades', {
      params: { ...toParams(filters), skip, limit },
      signal
    })
    return data.data || data
  },

  async fotos(idMunicipio: number, signal?: AbortSignal): Promise<Record<string, FotoItem[]>> {
    const { data } = await api.get(`/edan/municipios/${idMunicipio}/fotos`, {
      params: { con_foto: true },
      signal
    })
    return data.data || data
  },

  async geoJson(signal?: AbortSignal): Promise<any> {
    const { data } = await api.get('/shared/municipios/geojson', { signal })
    return data
  }
}
