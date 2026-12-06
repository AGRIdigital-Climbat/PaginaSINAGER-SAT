import { apiV2 } from './config'
import { toCamelCase } from '../utils/camelCase'

const BASE = '/rida/procesos'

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

function unwrapPaginado<T>(raw: any): { rows: T[]; total: number } {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  const rows = items.map((i) => toCamelCase(i)) as T[]
  const total = Number(raw?.total ?? raw?.data?.total ?? rows.length)
  return { rows, total: Number.isFinite(total) ? total : rows.length }
}

function limpiar(params: Record<string, any>): Record<string, any> {
  const q: Record<string, any> = {}
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') q[k] = v
  })
  return q
}

/* ═══════ Tipos (basados en MOTOR_APROBACION_RIDA.md §7) ═══════ */

export interface ProcesoBandeja {
  idSolicitud: number
  idEventoRida?: number | null
  codigoRida?: string | null
  motor: string
  nombreMotor: string
  idMunicipio?: number | null
  nombreMunicipio?: string | null
  idDepartamento?: number | null
  nombreDepartamento?: string | null
  idModalidad?: number | null
  nombreModalidad?: string | null
  observaciones?: string | null
  fechaInicio?: string | null
  etapa: string
  estadoGlobal: string
  nivelActual: string | null
  rolesResponsables: number[]
  asignadoId: number | null
  asignadoNombre: string | null
  diasEnEstado: number | null
  fechaUltimoEvento: string | null
  documentosTotal: number
  documentosValidos: number
  ultimoDocumento: string | null
  tieneMotor: boolean
  motorIniciado: boolean
  puedeIniciar: boolean
  /* §14: categorías operativas de la bandeja */
  categoria?: string | null
  accion?: string | null
  faltante?: string | null
}

/* ═══════ Panel operativo (MD §14.2) ═══════ */

export interface ProcesoPanelEvento {
  idEventoRida: number
  codigo?: string | null
  estadoEvento?: string | null
  municipio?: string | null
  departamento?: string | null
  codigoEdan?: string | null
  solicitudes?: number
  pendientes?: number
  bloqueados?: number
  porIniciar?: number
  seguimiento?: number
  observadas?: number
  cerradas?: number
  rechazadas?: number
  ultimoEvento?: string | null
}

export interface ProcesoPanel {
  usuarioRol: number
  alcance: { tipo?: string; idMunicipio?: number | null; idDepartamento?: number | null }
  totales: Record<string, number>
  misPendientes: number
  eventos: ProcesoPanelEvento[]
  accionesRecomendadas: Array<Record<string, any>> | string[]
}

export interface ProcesoNivel {
  nivel: string
  orden: number
  estado: 'pendiente' | 'aprobado' | 'observado' | 'espera_correccion'
  observacion: string | null
  por: number | null
  fecha: string | null
  roles: number[]
  alcance: string
  puedeAprobar: boolean
  puedeDevolver: boolean
  esMio: boolean
}

export interface ProcesoDocumento {
  idDocumento: number
  nombre: string
  fecha: string | null
  valido: boolean
  url: string | null
}

export interface ProcesoTimelineEvento {
  fecha: string
  tipoEvento: string
  motor: string | null
  idWorkflow: number | null
  nivel: string | null
  accion: string | null
  estadoResultante: string | null
  observaciones: string | null
  usuarioNombre: string | null
  usuarioRolNombre: string | null
  metadata: any
}

export interface ProcesoSeguimiento {
  idSolicitud: number
  codigoRida?: string | null
  motor: string | null
  nombreMotor?: string | null
  etapa?: string | null
  estadoGlobal: string
  nivelActual: string | null
  proximoPaso?: string | null
  asignadoNombre?: string | null
  diasEnEstado: number | null
  documentosTotal?: number
  documentosValidos?: number
  niveles: ProcesoNivel[]
  documentos: ProcesoDocumento[]
  timeline: ProcesoTimelineEvento[]
}

export const procesosService = {
  async listar(filtro: Record<string, any> = {}): Promise<{ rows: ProcesoBandeja[]; total: number }> {
    const { data } = await apiV2.get(BASE, {
      params: limpiar({
        motor: filtro.motor ?? undefined,
        estado: filtro.estado ?? undefined,
        /* §14.3: todas | pendientes | bloqueados | por_iniciar | seguimiento | historial */
        vista: filtro.vista ?? undefined,
        id_modalidad: filtro.idModalidad ?? undefined,
        id_evento_rida: filtro.idEventoRida ?? undefined,
        id_municipio: filtro.idMunicipio ?? undefined,
        id_departamento: filtro.idDepartamento ?? undefined,
        etapa: filtro.etapa ?? undefined,
        q: filtro.q ?? undefined,
        skip: filtro.skip,
        limit: filtro.limit,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<ProcesoBandeja>(data)
  },

  /** §14.2 Tablero operativo: totales por categoría, eventos, acciones recomendadas. */
  async panel(): Promise<ProcesoPanel> {
    const { data } = await apiV2.get(`${BASE}/panel`)
    return unwrap<ProcesoPanel>(data)
  },

  async misPendientes(): Promise<ProcesoBandeja[]> {
    const { data } = await apiV2.get(`${BASE}/mis-pendientes`)
    return unwrapList<ProcesoBandeja>(data)
  },

  async obtener(idSolicitud: number): Promise<ProcesoBandeja> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}`)
    return unwrap<ProcesoBandeja>(data)
  },

  async iniciar(idSolicitud: number): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/iniciar`)
    return unwrap<any>(data)
  },

  async rechazar(idSolicitud: number, observacion: string): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/rechazar`, { observacion })
    return unwrap<any>(data)
  },

  async seguimiento(idSolicitud: number): Promise<ProcesoSeguimiento> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/seguimiento`)
    return unwrap<ProcesoSeguimiento>(data)
  }
}