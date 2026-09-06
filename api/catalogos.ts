import api from './config'
import type { Departamento, Provincia, Municipio, TipoEvento, Estado, Categoria, Rol } from '../types'

function sortByName<T extends { nombre?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' }))
}

function sortByGroup<T extends { grupo?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.grupo || '').localeCompare(b.grupo || '', 'es', { sensitivity: 'base' }))
}

export const catalogosService = {
  async getDepartamentos(): Promise<Departamento[]> {
    const { data } = await api.get('/shared/departamentos')
    return sortByName(data.data || data)
  },

  async getProvincias(idDepartamento: number): Promise<Provincia[]> {
    const { data } = await api.get('/shared/provincias', {
      params: { id_departamento: idDepartamento }
    })
    return sortByName(data.data || data)
  },

  async getMunicipios(idProvincia: number, idDepartamento: number): Promise<Municipio[]> {
    const { data } = await api.get('/shared/municipios', {
      params: { id_provincia: idProvincia, id_departamento: idDepartamento }
    })
    return sortByName(data.data || data)
  },

  async getTiposEvento(): Promise<TipoEvento[]> {
    const { data } = await api.get('/edan/tipo-evento')
    return sortByName(data.data || data)
  },

  async getTiposLocalidad(): Promise<any[]> {
    const { data } = await api.get('/edan/tipo-localidad')
    return sortByName(data.data || data)
  },

  async getEstados(): Promise<Estado[]> {
    const { data } = await api.get('/rea/estados')
    return sortByName(data.data || data)
  },

  async getCategorias(): Promise<Categoria[]> {
    const { data } = await api.get('/rea/categorias')
    return sortByName(data.data || data)
  },

  async getRoles(): Promise<Rol[]> {
    const { data } = await api.get('/usuarios/roles')
    return sortByName(data.data || data)
  },

  async getGruposCultivo(): Promise<Array<{ grupo: string }>> {
    const { data } = await api.get('/shared/cultivos/grupos')
    return sortByGroup(data.data || data)
  },

  async getCultivos(grupo?: string): Promise<any[]> {
    const { data } = await api.get('/shared/cultivos', { params: grupo ? { grupo } : undefined })
    return sortByName(data.data || data)
  },

  async getGruposPecuario(): Promise<Array<{ grupo: string }>> {
    const { data } = await api.get('/shared/pecuario/grupos')
    return sortByGroup(data.data || data)
  },

  async getPecuario(grupo?: string): Promise<any[]> {
    const { data } = await api.get('/shared/pecuario', { params: grupo ? { grupo } : undefined })
    return sortByName(data.data || data)
  },

  async getGeoJson(): Promise<any> {
    const { data } = await api.get('/shared/municipios/geojson')
    return data
  },

  async getMunicipioGeoJson(idMunicipio: number): Promise<any> {
    const { data } = await api.get(`/shared/municipios/${idMunicipio}/geojson`)
    return data
  }
}
