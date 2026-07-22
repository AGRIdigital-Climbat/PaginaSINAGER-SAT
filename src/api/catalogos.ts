import api from './config'
import type { Departamento, Provincia, Municipio, TipoEvento, Estado, Categoria } from '../types'

export const catalogosService = {
  async getDepartamentos(): Promise<Departamento[]> {
    const { data } = await api.get('/shared/departamentos')
    return data.data || data
  },

  async getProvincias(idDepartamento: number): Promise<Provincia[]> {
    const { data } = await api.get('/shared/provincias', {
      params: { id_departamento: idDepartamento }
    })
    return data.data || data
  },

  async getMunicipios(idProvincia: number, idDepartamento: number): Promise<Municipio[]> {
    const { data } = await api.get('/shared/municipios', {
      params: { id_provincia: idProvincia, id_departamento: idDepartamento }
    })
    return data.data || data
  },

  async getTiposEvento(): Promise<TipoEvento[]> {
    const { data } = await api.get('/edan/tipo-evento')
    return data.data || data
  },

  async getEstados(): Promise<Estado[]> {
    const { data } = await api.get('/rea/estados')
    return data.data || data
  },

  async getCategorias(): Promise<Categoria[]> {
    const { data } = await api.get('/rea/categorias')
    return data.data || data
  }
}
