import { apiV2 as api } from './config'
import type { Municipio, Provincia, ResumenPoblacion } from '../types'

export interface CensoFiltros {
  id_departamento?: number
  id_provincia?: number
  id_municipio?: number
}

export interface UnidadCenso {
  codigo_ine: string
  tipo_unidad: string
  nombre: string
  id_municipio: number
  id_departamento?: number | null
  id_provincia?: number | null
  personas?: number
  viviendas?: number
  hogares?: number | null
  personas_por_hogar?: number | null
  lat?: number | null
  lon?: number | null
  area_oficial?: string | null
  municipio?: { id: number; nombre: string } | null
}

export interface ResumenPoblacionUnidad {
  codigo_ine: string
  tipo_unidad: string
  nombre: string
  poblacion: number
  viviendas: number
  hogares?: number | null
  personas_por_hogar?: number | null
}

function extraer<T>(resp: any): T {
  const items = resp?.data?.data ?? resp?.data
  return items as T
}

/** Descargas pesadas (GeoJSON/listas de miles de registros) del censo. */
const TIMEOUT_PESADO = 120000

/** Reporta bytes descargados (loaded) y totales (0 si el servidor no informa). */
export type ProgresoDescarga = (loaded: number, total: number) => void

export const censoService = {
  async resumenNacional(): Promise<ResumenPoblacion> {
    const { data } = await api.get('/shared/censo/poblacion/nacional')
    return extraer<ResumenPoblacion>(data)
  },

  async porDepartamentos(params?: CensoFiltros): Promise<ResumenPoblacion[]> {
    const { data } = await api.get('/shared/censo/poblacion/departamentos', { params })
    return extraer<ResumenPoblacion[]>(data)
  },

  async porProvincias(params?: CensoFiltros): Promise<ResumenPoblacion[]> {
    const { data } = await api.get('/shared/censo/poblacion/provincias', { params })
    return extraer<ResumenPoblacion[]>(data)
  },

  async porMunicipios(params?: CensoFiltros): Promise<ResumenPoblacion[]> {
    const { data } = await api.get('/shared/censo/poblacion/municipios', { params })
    return extraer<ResumenPoblacion[]>(data)
  },

  async departamento(id: number): Promise<ResumenPoblacion> {
    const { data } = await api.get(`/shared/censo/poblacion/departamento/${id}`)
    return extraer<ResumenPoblacion>(data)
  },

  async provincia(id: number): Promise<ResumenPoblacion> {
    const { data } = await api.get(`/shared/censo/poblacion/provincia/${id}`)
    return extraer<ResumenPoblacion>(data)
  },

  async municipio(id: number): Promise<ResumenPoblacion> {
    const { data } = await api.get(`/shared/censo/poblacion/municipio/${id}`)
    return extraer<ResumenPoblacion>(data)
  },

  async todasProvincias(): Promise<Provincia[]> {
    const { data } = await api.get('/shared/provincias')
    return extraer<Provincia[]>(data)
  },

  async todosMunicipios(): Promise<Municipio[]> {
    const { data } = await api.get('/shared/municipios')
    return extraer<Municipio[]>(data)
  },

  async buscarComunidades(q: string, idMunicipio?: number, limit = 50): Promise<UnidadCenso[]> {
    const { data } = await api.get('/shared/comunidades', {
      params: { q, id_municipio: idMunicipio ?? undefined, limit },
      timeout: TIMEOUT_PESADO
    })
    return extraer<UnidadCenso[]>(data)
  },

  async buscarManzanos(q: string, idMunicipio?: number, limit = 50): Promise<UnidadCenso[]> {
    const { data } = await api.get('/shared/manzanos', {
      params: { q, id_municipio: idMunicipio ?? undefined, limit },
      timeout: TIMEOUT_PESADO
    })
    return extraer<UnidadCenso[]>(data)
  },

  async poblacionComunidad(codigoIne: string): Promise<ResumenPoblacionUnidad> {
    const { data } = await api.get(`/shared/comunidades/${codigoIne}/poblacion`)
    return extraer<ResumenPoblacionUnidad>(data)
  },

  async poblacionManzano(codigoIne: string): Promise<ResumenPoblacionUnidad> {
    const { data } = await api.get(`/shared/manzanos/${codigoIne}/poblacion`)
    return extraer<ResumenPoblacionUnidad>(data)
  },

  /**
   * Manzanos del municipio AGRUPADOS POR NOMBRE — es la llamada que usa la app
   * para el selector de lugar urbano (`getManzanosPorMunicipio`, sin `q`:
   * se baja el municipio completo y la búsqueda es local).
   */
  async manzanosPorMunicipio(idMunicipio: number): Promise<UnidadCenso[]> {
    const { data } = await api.get('/shared/censo/manzanos/por-nombre', {
      params: { id_municipio: idMunicipio },
      timeout: TIMEOUT_PESADO
    })
    return extraer<UnidadCenso[]>(data)
  },

  /**
   * Comunidades del municipio (lista completa, `limit=500`, como
   * `getComunidadesPorMunicipio` de la app).
   */
  async comunidadesPorMunicipio(idMunicipio: number): Promise<UnidadCenso[]> {
    const { data } = await api.get('/shared/comunidades', {
      params: { id_municipio: idMunicipio, limit: 500 },
      timeout: TIMEOUT_PESADO
    })
    return extraer<UnidadCenso[]>(data)
  },

  async comunidadesGeoJson(idMunicipio?: number, onProgress?: ProgresoDescarga): Promise<any> {
    const { data } = await api.get('/shared/comunidades/geojson', {
      params: { id_municipio: idMunicipio ?? undefined, limit: 50000 },
      timeout: TIMEOUT_PESADO,
      onDownloadProgress: onProgress ? (e) => onProgress(e.loaded, e.total ?? 0) : undefined
    })
    return data
  },

  async manzanosGeoJson(idMunicipio?: number, onProgress?: ProgresoDescarga): Promise<any> {
    const { data } = await api.get('/shared/manzanos/geojson', {
      params: { id_municipio: idMunicipio ?? undefined, limit: 50000 },
      timeout: TIMEOUT_PESADO,
      onDownloadProgress: onProgress ? (e) => onProgress(e.loaded, e.total ?? 0) : undefined
    })
    return data
  }
}