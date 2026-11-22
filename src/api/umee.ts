import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'

const BASE = '/rida/umee/expedientes'

/** El backend envuelve en `{ success, message, data, total }`. */
function unwrap<T>(raw: any): T {
  const body = raw?.data ?? raw
  return toCamelCase(body) as T
}

function unwrapList<T>(raw: any): T[] {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  return items.map((i) => toCamelCase(i)) as T[]
}

/** `{ success, message, data, total }` → filas + total para el listado. */
export interface Paginado<T> {
  rows: T[]
  total: number
}

function unwrapPaginado<T>(raw: any): Paginado<T> {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  const rows = items.map((i) => toCamelCase(i)) as T[]
  const total = Number(raw?.total ?? raw?.data?.total ?? rows.length)
  return { rows, total: Number.isFinite(total) ? total : rows.length }
}

/** Quita null/undefined/vacío para no mandar parámetros sucios en el query. */
function limpiar(params: Record<string, any>): Record<string, any> {
  const q: Record<string, any> = {}
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') q[k] = v
  })
  return q
}

export const umeeService = {
  /* ═══════ Catálogos ═══════ */
  async unidadesMilitares(): Promise<any[]> {
    const { data } = await apiV2.get('/rida/umee/cat-unidades-militares')
    return unwrapList<any>(data)
  },

  /* ═══════ Expedientes ═══════ */
  async listar(filtro: Record<string, any> = {}): Promise<Paginado<any>> {
    const { data } = await apiV2.get(BASE, {
      params: limpiar({
        id_evento_rida: filtro.idEventoRida ?? undefined,
        id_departamento: filtro.idDepartamento ?? undefined,
        id_municipio: filtro.idMunicipio ?? undefined,
        fecha_desde: filtro.fechaDesde ?? undefined,
        fecha_hasta: filtro.fechaHasta ?? undefined,
        q: filtro.q ?? undefined,
        limit: filtro.limit,
        skip: filtro.skip,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<any>(data)
  },

  async obtener(idSolicitud: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}`)
    return unwrap<any>(data)
  },

  async crear(payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(BASE, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async checklist(idSolicitud: number): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/checklist`)
    return unwrapList<any>(data)
  },

  /* ═══════ Documentos ═══════ */
  async subirDocumento(idSolicitud: number, formData: FormData): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/documentos`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
    return unwrap<any>(data)
  },

  async documentos(idSolicitud: number, filtro: Record<string, any> = {}): Promise<Paginado<any>> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/documentos`, {
      params: limpiar({
        limit: filtro.limit,
        skip: filtro.skip,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<any>(data)
  },

  async obtenerDocumento(idSolicitud: number, idSolicitudDocumento: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/documentos/${idSolicitudDocumento}`)
    return unwrap<any>(data)
  },

  async actualizarDocumento(
    idSolicitud: number,
    idSolicitudDocumento: number,
    payload: Record<string, any>
  ): Promise<any> {
    const { data } = await apiV2.put(
      `${BASE}/${idSolicitud}/documentos/${idSolicitudDocumento}`,
      toSnakeCase(payload)
    )
    return unwrap<any>(data)
  },

  async descargarDocumento(idSolicitud: number, idSolicitudDocumento: number): Promise<any> {
    const { data } = await apiV2.get(
      `${BASE}/${idSolicitud}/documentos/${idSolicitudDocumento}/descargar`
    )
    return data
  },

  /* ═══════ Comandos de incidente ═══════ */
  async comandos(idSolicitud: number, filtro: Record<string, any> = {}): Promise<Paginado<any>> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/comandos`, {
      params: limpiar({
        limit: filtro.limit,
        skip: filtro.skip,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<any>(data)
  },

  async crearComando(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/comandos`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async obtenerComando(idSolicitud: number, idComando: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/comandos/${idComando}`)
    return unwrap<any>(data)
  },

  async actualizarComando(
    idSolicitud: number,
    idComando: number,
    payload: Record<string, any>
  ): Promise<any> {
    const { data } = await apiV2.put(
      `${BASE}/${idSolicitud}/comandos/${idComando}`,
      toSnakeCase(payload)
    )
    return unwrap<any>(data)
  },

  /* ═══════ Requerimientos ═══════ */
  async requerimientos(idSolicitud: number, filtro: Record<string, any> = {}): Promise<Paginado<any>> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/requerimientos`, {
      params: limpiar({
        limit: filtro.limit,
        skip: filtro.skip,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<any>(data)
  },

  async crearRequerimiento(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/requerimientos`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async obtenerRequerimiento(idSolicitud: number, idRequerimiento: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/requerimientos/${idRequerimiento}`)
    return unwrap<any>(data)
  },

  async actualizarRequerimiento(
    idSolicitud: number,
    idRequerimiento: number,
    payload: Record<string, any>
  ): Promise<any> {
    const { data } = await apiV2.put(
      `${BASE}/${idSolicitud}/requerimientos/${idRequerimiento}`,
      toSnakeCase(payload)
    )
    return unwrap<any>(data)
  },

  /* ═══════ Disponibilidad ═══════ */
  async disponibilidad(idSolicitud: number, filtro: Record<string, any> = {}): Promise<Paginado<any>> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/disponibilidad`, {
      params: limpiar({
        id_almacen: filtro.idAlmacen ?? undefined,
        id_articulo: filtro.idArticulo ?? undefined,
        q: filtro.q ?? undefined,
        limit: filtro.limit,
        skip: filtro.skip,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<any>(data)
  },

  /* ═══════ Solicitudes de salida (logística) ═══════ */
  async solicitudesSalida(idSolicitud: number, filtro: Record<string, any> = {}): Promise<Paginado<any>> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/solicitudes-salida`, {
      params: limpiar({
        limit: filtro.limit,
        skip: filtro.skip,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<any>(data)
  },

  async crearSolicitudSalida(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/solicitudes-salida`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async obtenerSolicitudSalida(idSolicitud: number, idSolicitudSalida: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/solicitudes-salida/${idSolicitudSalida}`)
    return unwrap<any>(data)
  },

  /* ═══════ Entregas / despachos ═══════ */
  async entregas(idSolicitud: number, filtro: Record<string, any> = {}): Promise<Paginado<any>> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/entregas`, {
      params: limpiar({
        limit: filtro.limit,
        skip: filtro.skip,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<any>(data)
  },

  async crearEntrega(idSolicitud: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/entregas`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async obtenerEntrega(idSolicitud: number, idEntrega: number): Promise<any> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/entregas/${idEntrega}`)
    return unwrap<any>(data)
  },

  async actualizarEntrega(
    idSolicitud: number,
    idEntrega: number,
    payload: Record<string, any>
  ): Promise<any> {
    const { data } = await apiV2.put(
      `${BASE}/${idSolicitud}/entregas/${idEntrega}`,
      toSnakeCase(payload)
    )
    return unwrap<any>(data)
  },

  async actualizarDetalleEntrega(
    idSolicitud: number,
    idEntrega: number,
    idDetalle: number,
    payload: Record<string, any>
  ): Promise<any> {
    const { data } = await apiV2.put(
      `${BASE}/${idSolicitud}/entregas/${idEntrega}/detalle/${idDetalle}`,
      toSnakeCase(payload)
    )
    return unwrap<any>(data)
  }
}