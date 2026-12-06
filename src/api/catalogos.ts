import { apiV2 } from './edanV2'
import type {
  Departamento,
  Provincia,
  Municipio,
  TipoEvento,
  Estado,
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

/**
 * Los catálogos no responden todos con el mismo envoltorio: unos devuelven el
 * array crudo, otros `{ data: [...] }` y algunos `{ data: { items: [...] } }`.
 * Con `data.data || data` un envoltorio distinto producía un objeto (no array)
 * que `sortByName` rompía; el store lo tragaba en su `catch` y el dropdown
 * quedaba VACÍO SIN NINGÚN MENSAJE. Se centraliza el desenrollado aquí.
 */
function extraerLista(raw: any): any[] {
  if (Array.isArray(raw)) return raw
  const d = raw?.data
  if (Array.isArray(d)) return d
  for (const k of ['items', 'results', 'registros', 'lista']) {
    if (Array.isArray(d?.[k])) return d[k]
    if (Array.isArray(raw?.[k])) return raw[k]
  }
  return []
}

/**
 * GET de catálogo: retorna SIEMPRE array. Los errores de red se PROPAGAN
 * (el store los registra en `fallas`), y una respuesta con envoltorio
 * inesperado también: así un "select vacío" siempre tiene causa visible.
 */
async function listar<T>(path: string, params?: Record<string, any>): Promise<T[]> {
  const { data } = await apiV2.get(path, { params })
  const lista = extraerLista(data)
  const veniaComoLista = Array.isArray(data) || Array.isArray(data?.data)
  if (!lista.length && !veniaComoLista) {
    throw new Error(`Respuesta inesperada de ${path}`)
  }
  return sortByName(lista as Array<T & { nombre?: string }>) as T[]
}

export const catalogosService = {
  async getDepartamentos(): Promise<Departamento[]> {
    return listar<Departamento>('/shared/departamentos')
  },

  async getProvincias(idDepartamento: number): Promise<Provincia[]> {
    return listar<Provincia>('/shared/provincias', { id_departamento: idDepartamento })
  },

  async getMunicipios(idProvincia: number, idDepartamento: number): Promise<Municipio[]> {
    return listar<Municipio>('/shared/municipios', { id_provincia: idProvincia, id_departamento: idDepartamento })
  },

  /** Todos los municipios del país (sin paginar) — para el buscador
   *  rápido de la barra de filtros OND. Cada fila trae su departamento
   *  y provincia anidados, con lo que además indexa provincias. */
  async getTodosMunicipios(): Promise<Municipio[]> {
    return listar<Municipio>('/shared/municipios')
  },

  async getTiposEvento(): Promise<TipoEvento[]> {
    return listar<TipoEvento>('/edan/tipo-evento')
  },

  async getTiposLocalidad(): Promise<TipoLocalidad[]> {
    return listar<TipoLocalidad>('/edan/tipo-localidad')
  },

  async getCultivos(): Promise<CultivoCatalogo[]> {
    return listar<CultivoCatalogo>('/shared/cultivos')
  },

  async getPecuario(): Promise<PecuarioCatalogo[]> {
    return listar<PecuarioCatalogo>('/shared/pecuario')
  },

  async getGruposEtarios(): Promise<GrupoEtarioCatalogo[]> {
    return listar<GrupoEtarioCatalogo>('/edan/grupo-etario')
  },

  async getGruposVulnerables(): Promise<GrupoVulnerableCatalogo[]> {
    return listar<GrupoVulnerableCatalogo>('/edan/grupo-vulnerable')
  },

  async getEstados(): Promise<Estado[]> {
    return listar<Estado>('/edan/estados')
  },

  async getRoles(): Promise<Rol[]> {
    return listar<Rol>('/usuarios/roles')
  },

  async getGeoJson(): Promise<any> {
    const { data } = await apiV2.get('/shared/municipios/geojson')
    return data
  },

  async getMunicipioGeoJson(idMunicipio: number): Promise<any> {
    const { data } = await apiV2.get(`/shared/municipios/${idMunicipio}/geojson`)
    return data
  }
}