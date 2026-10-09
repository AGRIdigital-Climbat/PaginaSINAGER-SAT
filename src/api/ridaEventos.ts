import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'
import type {
  CatEstadoEvento,
  EventoIntegrantes,
  EventoReporte,
  EventoRida,
  LocalidadEvento,
  RidaEdanAprobado,
  RidaEdanAprobadosFiltro,
  RidaEventosFiltro
} from '../types/rida'

const BASE = '/rida'

function unwrap<T>(raw: any): T {
  return (raw?.data ?? raw) as T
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

function nombreDe(val: any): string | null {
  if (val == null) return null
  if (typeof val === 'string') return val.trim() || null
  if (typeof val === 'object') return String(val.nombre ?? val.name ?? '').trim() || null
  return null
}

/**
 * `GET /rida/edan-aprobados` devuelve `DataListResponse[dict]`. El item no está
 * tipado en el schema, pero la descripción del endpoint documenta las marcas
 * `rida_habilitado`, `puede_habilitar`, `evento_estado_codigo`/`_nombre`,
 * `id_evento_rida`, `fecha_habilitacion` y `fecha_cierre`.
 */
function normalizarEdanAprobado(raw: any): RidaEdanAprobado {
  const r = toCamelCase(raw || {})
  const idEdan = Number(r.idEdan ?? r.id ?? 0)
  const idEvento = r.idEventoRida != null ? Number(r.idEventoRida) : null
  return {
    ...r,
    idEdan: Number.isFinite(idEdan) ? idEdan : 0,
    codigoEdan: r.codigoEdan ?? r.codigo ?? null,
    municipioNombre: nombreDe(r.municipio) ?? r.municipioNombre ?? null,
    departamentoNombre: nombreDe(r.departamento) ?? r.departamentoNombre ?? null,
    provinciaNombre: nombreDe(r.provincia) ?? r.provinciaNombre ?? null,
    tipoEventoNombre: nombreDe(r.tipoEvento) ?? r.tipoEventoNombre ?? null,
    fechaEvento: r.fechaEvento ?? null,
    ridaHabilitado: r.ridaHabilitado === true || (r.puedeHabilitar === false && idEvento != null),
    puedeHabilitar: r.puedeHabilitar === true,
    eventoEstadoCodigo: r.eventoEstadoCodigo ?? null,
    eventoEstadoNombre: r.eventoEstadoNombre ?? null,
    idEventoRida: idEvento,
    fechaHabilitacion: r.fechaHabilitacion ?? null,
    fechaCierre: r.fechaCierre ?? null,
    nLocalidades: r.nLocalidades ?? r.numLocalidades ?? null
  }
}

export const ridaEventosService = {
  /* ═══════ Catálogo de estados del evento (padre) ═══════ */
  async catalogoEstadoEvento(): Promise<CatEstadoEvento[]> {
    const { data } = await apiV2.get(`${BASE}/evento/cat-estado-evento`)
    return unwrapList<any>(data).map((c: any) => ({
      idEstadoEvento: Number(c.idEstadoEvento ?? c.id_estado_evento),
      codigo: c.codigo ?? '',
      nombre: c.nombre ?? ''
    }))
  },

  /* ═══════ EDANs aprobados para habilitar RIDA ═══════ */
  async listarEdanAprobados(filtros: RidaEdanAprobadosFiltro = {}): Promise<RidaEdanAprobado[]> {
    const { data } = await apiV2.get(`${BASE}/edan-aprobados`, {
      params: limpiar({ ...toSnakeCase(filtros), todos: filtros.todos ?? true })
    })
    return unwrapList<any>(data).map(normalizarEdanAprobado)
  },

  /* ═══════ Padre: eventos ═══════ */
  async listar(filtros: RidaEventosFiltro = {}): Promise<EventoRida[]> {
    const { data } = await apiV2.get(`${BASE}/eventos`, {
      params: limpiar({ ...toSnakeCase(filtros), todos: filtros.todos ?? true })
    })
    return unwrapList<EventoRida>(data)
  },

  async obtener(idEventoRida: number): Promise<EventoRida> {
    const { data } = await apiV2.get(`${BASE}/evento/${idEventoRida}`)
    return toCamelCase(unwrap<any>(data)) as EventoRida
  },

  /**
   * Crea el evento padre desde un EDAN aprobado y un formulario PENDIENTE por localidad.
   * El OpenAPI no documenta cuerpo de respuesta, por eso puede venir vacío.
   */
  async habilitarDesdeEdan(idEdan: number): Promise<EventoRida | null> {
    const { data } = await apiV2.post(`${BASE}/evento/${idEdan}/habilitar`)
    const body = data?.data ?? data
    return body && typeof body === 'object' && body.idEventoRida
      ? (toCamelCase(body) as EventoRida)
      : null
  },

  /**
   * Marca el evento RIDA como ATENDIDO: `POST /rida/evento/{id_evento_rida}/atender`.
   * Sin body; el backend puede devolver el evento actualizado o una respuesta
   * vacía, por eso se devuelve null cuando no trae `id_evento_rida`.
   */
  async atender(idEventoRida: number): Promise<EventoRida | null> {
    const { data } = await apiV2.post(`${BASE}/evento/${idEventoRida}/atender`)
    const body = data?.data ?? data
    return body && typeof body === 'object' && body.idEventoRida
      ? (toCamelCase(body) as EventoRida)
      : null
  },

  async cerrar(idEventoRida: number): Promise<EventoRida> {
    const { data } = await apiV2.post(`${BASE}/evento/${idEventoRida}/cerrar`)
    return toCamelCase(unwrap<any>(data)) as EventoRida
  },

  /**
   * Deshabilita el evento RIDA (habilitado por error): `POST /rida/evento/{id}/deshabilitar`.
   * Borra físicamente el evento y sus formularios auto-creados, dejando el EDAN
   * libre para volver a habilitarlo. Sin body; error 400 si el evento está
   * CERRADO o si algún formulario ya tiene datos (familias, necesidades o
   * solicitudes).
   */
  async deshabilitar(idEventoRida: number): Promise<void> {
    await apiV2.post(`${BASE}/evento/${idEventoRida}/deshabilitar`)
  },

  /* ═══════ Hijos: localidades del evento ═══════ */
  async listarLocalidades(
    idEventoRida: number,
    filtros: RidaEventosFiltro = {}
  ): Promise<LocalidadEvento[]> {
    const { data } = await apiV2.get(`${BASE}/evento/${idEventoRida}/localidades`, {
      params: limpiar({ ...toSnakeCase(filtros), todos: filtros.todos ?? true })
    })
    return unwrapList<LocalidadEvento>(data)
  },

  /* ═══════ Reporte consolidado del evento (PDF Exportar RIDA) ═══════ */
  /**
   * `GET /rida/evento/reporte?id={id}` — consolidado del evento: `evento`,
   * `edan`, `resumen` (total del evento con las 3 secciones) y `formularios`
   * (cada localidad con las mismas 3 secciones). Acepta también `?codigo=`
   * (el código RIDA contiene `/`), pero aquí se usa el id numérico.
   */
  async reporteEvento(idEventoRida: number): Promise<EventoReporte> {
    const { data } = await apiV2.get(`${BASE}/evento/reporte`, {
      params: { id: idEventoRida }
    })
    return toCamelCase(unwrap<any>(data)) as EventoReporte
  },

  /**
   * `GET /rida/evento/{identificador}/integrantes` — padrón nominal de
   * integrantes por localidad (`personas[]` con datos individuales).
   * El identificador acepta `id_evento_rida` o el código RIDA (contiene `/`).
   * Endpoint no documentado aún en el OpenAPI v2 cacheado.
   */
  async integrantesEvento(identificador: number | string): Promise<EventoIntegrantes> {
    const { data } = await apiV2.get(`${BASE}/evento/${encodeURIComponent(identificador)}/integrantes`)
    return toCamelCase(unwrap<any>(data)) as EventoIntegrantes
  }
}
