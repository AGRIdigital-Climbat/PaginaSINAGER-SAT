import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'

const BASE = '/rida/respuesta-inmediata/expedientes'

function unwrap<T>(raw: any): T {
  const body = raw?.data ?? raw
  return toCamelCase(body) as T
}



export const respuestaInmediataService = {
  async aprobacion(idSolicitud: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/aprobacion`)
    return unwrap<any>(data)
  },

  async aprobarNivel(idSolicitud: number, nivel: string, payload: { aprobado: boolean; observacion?: string | null }): Promise<any> {
    const { data } = await apiV2.put(`${BASE}/${idSolicitud}/aprobacion/${nivel}`, toSnakeCase(payload))
    return unwrap<any>(data)
  }
}

export const umeePuenteService = {
  // Puente UMEE → motor Respuesta Inmediata
  async enviar(idSolicitud: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`/rida/umee/expedientes/${idSolicitud}/enviar`, toSnakeCase(payload))
    return unwrap<any>(data)
  }
}