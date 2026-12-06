import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'

const BASE = '/almacenes'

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

export const almacenesService = {
  async listar(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(BASE, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },

  async stock(idAlmacen: number): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/${idAlmacen}/stock`)
    return unwrapList<any>(data)
  },

  async kardex(idAlmacen: number): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/${idAlmacen}/kardex`)
    return unwrapList<any>(data)
  },

  async listarEntradas(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/entradas`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },

  async detalleEntrada(idEntrada: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/entradas/${idEntrada}`)
    return unwrap<any>(data)
  },

  async crearEntrada(idAlmacen: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idAlmacen}/entradas`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async listarPecosas(filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/salidas`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },

  async pecosasPorSolicitud(idSolicitud: number): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/solicitudes/${idSolicitud}/pecosas`)
    return unwrapList<any>(data)
  },

  async detallePecosa(idEntrega: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/salidas/${idEntrega}`)
    return unwrap<any>(data)
  },

  async crearPecosa(idAlmacen: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idAlmacen}/salidas`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async despachar(idEntrega: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/salidas/${idEntrega}/despachar`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async pendienteEntregar(idAlmacen: number, idEntrega: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idAlmacen}/salidas/${idEntrega}/pendiente-entregar`)
    return unwrap<any>(data)
  },

  async cerrarPecosa(idAlmacen: number, idEntrega: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idAlmacen}/salidas/${idEntrega}/cerrar`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async syncEntregas(payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/entregas/sync/push`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async subirEvidenciaOffline(formData: FormData): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/evidencias/offline`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
    return unwrap<any>(data)
  },

  /* ═══════ CRUD de almacenes ═══════ */

  async crearAlmacen(payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(BASE, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async actualizarAlmacen(idAlmacen: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.put(`${BASE}/${idAlmacen}`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async eliminarAlmacen(idAlmacen: number): Promise<void> {
    await apiV2.delete(`${BASE}/${idAlmacen}`)
  },

  /* ═══════ Stock / Kardex con filtros ═══════ */

  async stockFiltrado(idAlmacen: number, filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/${idAlmacen}/stock`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },

  async kardexFiltrado(idAlmacen: number, filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/${idAlmacen}/kardex`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },

  /* ═══════ Entregas por beneficiario (dentro de una PECOSA) ═══════ */

  async listarEntregasBeneficiario(idEntrega: number, filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/salidas/${idEntrega}/entregas-beneficiario`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },

  /** Duplicado de listarEntregasBeneficiario; se conserva por compatibilidad. */
  async entregasBeneficiario(idEntrega: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/salidas/${idEntrega}/entregas-beneficiario`)
    return unwrap<any>(data)
  },

  async entregarBeneficiario(idEntrega: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/salidas/${idEntrega}/entregar-beneficiario`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  /* ═══════ Actas ═══════ */

  async actaDescargo(idEntrega: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/salidas/${idEntrega}/descargo`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async actaMunicipio(idEntrega: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/salidas/${idEntrega}/acta-municipio`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  /* ═══════ Solicitudes de salida (workflow aprobar/rechazar) ═══════ */

  async listarSolicitudesSalida(idAlmacen: number, filtro: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/${idAlmacen}/solicitudes-salida`, { params: limpiar(filtro) })
    return unwrapList<any>(data)
  },

  async crearSolicitudSalida(idAlmacen: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idAlmacen}/solicitudes-salida`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async aprobarSolicitudSalida(idAlmacen: number, idSolicitudSalida: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idAlmacen}/solicitudes-salida/${idSolicitudSalida}/aprobar`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async rechazarSolicitudSalida(idAlmacen: number, idSolicitudSalida: number, motivoRechazo: string): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idAlmacen}/solicitudes-salida/${idSolicitudSalida}/rechazar`,
      toSnakeCase({ motivo_rechazo: motivoRechazo }))
    return unwrap<any>(data)
  },

  /* ═══════ Cobertura ═══════ */

  async coberturaNecesidadesRida(filtro: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/cobertura/necesidades-rida`, { params: limpiar(filtro) })
    return unwrap<any>(data)
  }
}