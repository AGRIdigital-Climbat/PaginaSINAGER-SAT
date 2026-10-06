import client from './client'
import { extraerLista, extraerTotal } from './env'
import type { Departamento, Provincia, Municipio, Comunidad } from '../types'

/* Territorio compartido — GET /api/v2/shared/* (catálogos públicos para filtros). */

export async function getDepartamentos(): Promise<Departamento[]> {
  const res = await client.get('/shared/departamentos')
  return extraerLista<Departamento>(res.data)
}

export async function getProvincias(idDepartamento: number): Promise<Provincia[]> {
  const res = await client.get('/shared/provincias', { params: { id_departamento: idDepartamento } })
  return extraerLista<Provincia>(res.data)
}

export async function getMunicipios(idProvincia: number, idDepartamento: number): Promise<Municipio[]> {
  const res = await client.get('/shared/municipios', {
    params: { id_provincia: idProvincia, id_departamento: idDepartamento }
  })
  return extraerLista<Municipio>(res.data)
}

export interface FiltroComunidades {
  id_municipio?: number
  codigo_ine?: string
  q?: string
  limit?: number
  offset?: number
}

export async function getComunidades(filtro: FiltroComunidades = {}): Promise<Comunidad[]> {
  const res = await client.get('/shared/comunidades', { params: filtro })
  return extraerLista<Comunidad>(res.data)
}

export async function getComunidadesTotal(filtro: FiltroComunidades = {}): Promise<{ items: Comunidad[]; total: number }> {
  const res = await client.get('/shared/comunidades', { params: filtro })
  return { items: extraerLista<Comunidad>(res.data), total: extraerTotal(res.data) ?? 0 }
}

export async function getComunidad(codigoIne: string): Promise<Comunidad | null> {
  const res = await client.get(`/shared/comunidades/${codigoIne}`)
  const lista = extraerLista<Comunidad>(res.data)
  return lista[0] ?? null
}
