import { apiV2 } from './config'
import { toCamelCase } from '../utils/camelCase'
import type {
  DashboardFilters,
  LocalidadDocumento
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
  /**
   * Única fuente del dashboard EDAN: `GET /api/v2/edan/localidades/filtrar`.
   * Devuelve documentos completos (ubicación, estado y las 14 secciones),
   * la MISMA data que muestra el Historial.
   */
  async filtrarLocalidades(extraParams: Record<string, any> = {}, signal?: AbortSignal): Promise<LocalidadDocumento[]> {
    const { data } = await apiV2.get('/edan/localidades/filtrar', {
      params: { skip: 0, limit: 1000, ...toParams(extraParams as DashboardFilters), ...extraParams },
      signal
    })
    const rows = data?.data ?? data
    return (Array.isArray(rows) ? rows : []).map(toCamelCase) as LocalidadDocumento[]
  }
}