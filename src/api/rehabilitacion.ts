import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'

const BASE = '/rida/rehabilitacion-insumos/expedientes'

function unwrap<T>(raw: any): T {
  const body = raw?.data ?? raw
  return toCamelCase(body) as T
}



export const rehabilitacionService = {
  async operacion(idSolicitud: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/operacion`)
    return unwrap<any>(data)
  },

  async iniciar(idSolicitud: number): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/iniciar`)
    return unwrap<any>(data)
  },

  async aprobacion(idSolicitud: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/aprobacion`)
    return unwrap<any>(data)
  },

  async aprobarNivel(idSolicitud: number, nivel: string, payload: { aprobado: boolean; observacion?: string | null }): Promise<any> {
    const { data } = await apiV2.put(`${BASE}/${idSolicitud}/aprobacion/${nivel}`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async pecosa(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/pecosa`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async maquinaria(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/maquinaria`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async entregaMunicipio(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/entrega-municipio`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async descargo(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/descargo`, toSnakeCase(payload))
    return unwrap<any>(data)
  }
}