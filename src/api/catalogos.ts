import apiV1 from './config'
import { apiV2 } from './edanV2'
import type {
  Departamento,
  Provincia,
  Municipio,
  TipoEvento,
  Estado,
  Categoria,
  Rol,
  TipoLocalidad,
  CultivoCatalogo,
  PecuarioCatalogo,
  GrupoEtarioCatalogo,
  GrupoVulnerableCatalogo
} from '../types'

function sortByName<T extends { nombre?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' }))
}

export const catalogosService = {
  async getDepartamentos(): Promise<Departamento[]> {
    const { data } = await apiV2.get('/shared/departamentos')
    return sortByName(data.data || data)
  },

  async getProvincias(idDepartamento: number): Promise<Provincia[]> {
    const { data } = await apiV2.get('/shared/provincias', {
      params: { id_departamento: idDepartamento }
    })
    return sortByName(data.data || data)
  },

  async getMunicipios(idProvincia: number, idDepartamento: number): Promise<Municipio[]> {
    const { data } = await apiV2.get('/shared/municipios', {
      params: { id_provincia: idProvincia, id_departamento: idDepartamento }
    })
    return sortByName(data.data || data)
  },

  async getTiposEvento(): Promise<TipoEvento[]> {
    const { data } = await apiV2.get('/edan/tipo-evento')
    return sortByName(data.data || data)
  },

  async getTiposLocalidad(): Promise<TipoLocalidad[]> {
    const { data } = await apiV2.get('/edan/tipo-localidad')
    return sortByName(data.data || data)
  },

  async getCultivos(): Promise<CultivoCatalogo[]> {
    const { data } = await apiV2.get('/shared/cultivos')
    return sortByName(data.data || data)
  },

  async getPecuario(): Promise<PecuarioCatalogo[]> {
    const { data } = await apiV2.get('/shared/pecuario')
    return sortByName(data.data || data)
  },

  async getGruposEtarios(): Promise<GrupoEtarioCatalogo[]> {
    const { data } = await apiV2.get('/edan/grupo-etario')
    return sortByName(data.data || data)
  },

  async getGruposVulnerables(): Promise<GrupoVulnerableCatalogo[]> {
    const { data } = await apiV2.get('/edan/grupo-vulnerable')
    return sortByName(data.data || data)
  },

  async getEstados(): Promise<Estado[]> {
    const { data } = await apiV1.get('/rea/estados')
    return sortByName(data.data || data)
  },

  async getCategorias(): Promise<Categoria[]> {
    const { data } = await apiV1.get('/rea/categorias')
    return sortByName(data.data || data)
  },

  async getRoles(): Promise<Rol[]> {
    const { data } = await apiV1.get('/usuarios/roles')
    return sortByName(data.data || data)
  },

  async getGeoJson(): Promise<any> {
    const { data } = await apiV1.get('/shared/municipios/geojson')
    return data
  },

  async getMunicipioGeoJson(idMunicipio: number): Promise<any> {
    const { data } = await apiV1.get(`/shared/municipios/${idMunicipio}/geojson`)
    return data
  }
}