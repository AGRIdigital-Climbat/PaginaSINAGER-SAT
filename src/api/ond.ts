import { apiV2 } from './config'
import { toCamelCase } from '../utils/camelCase'

const BASE = '/ond/rida'

function unwrap<T>(raw: any): T {
  const body = raw?.data ?? raw
  return toCamelCase(body) as T
}

function unwrapList<T>(raw: any): T[] {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  return items.map((i) => toCamelCase(i)) as T[]
}

function limpiar(params: Record<string, any>): Record<string, any> {
  const q: Record<string, any> = {}
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') q[k] = v
  })
  return q
}

export const ondService = {
  async kpi(filtro: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/kpi`, { params: limpiar(filtro) })
    return unwrap<any>(data)
  },
  async solicitudes(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/solicitudes`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async procesos(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/procesos`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async stock(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/stock`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async cobertura(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/cobertura`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async trazabilidad(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/trazabilidad`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async beneficiarios(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/beneficiarios`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async apoyos(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/apoyos`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async evidencias(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/evidencias`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async offlineSync(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/offline-sync`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async rehabilitacion(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/rehabilitacion`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async operacion(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/operacion`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async maquinaria(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/maquinaria`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async donantes(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/donantes`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },
  async apoyosExternos(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/apoyos-externos`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  }
}