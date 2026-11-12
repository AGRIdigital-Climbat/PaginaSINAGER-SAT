import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'
import type { RepositorioDoc } from './repositorio'
import type {
  AprobacionRequest,
  AprobacionSolicitud,
  CadenasAprobacion,
  NivelAprobacionSolicitud,
  Solicitud,
  SolicitudBitacora,
  SolicitudCreate,
  SolicitudDocumento,
  SolicitudEtapa,
  SolicitudModalidad,
  SolicitudRequisito,
  SolicitudRequisitoEstado,
  SolicitudUpdate,
  SolicitudesFiltro,
  TransicionRequest
} from '../types/solicitud'

const BASE = '/rida/solicitudes'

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

/** Transiciones sin cuerpo propio; el backend acepta `{observaciones?}`. */
export type AccionSolicitud =
  | 'enviar'
  | 'revisar'
  | 'observar'
  | 'corregir'
  | 'validar'
  | 'iniciar-aprobacion'
  | 'rechazar'
  | 'autorizar'
  | 'cerrar'

export interface SubirRequisitoPayload {
  file: File
  idRequisito: number
  fechaDocumento: string
  nombreDocumento: string
  observaciones?: string | null
}

export const solicitudesService = {
  /* ═══════ Catálogos ═══════ */
  async modalidades(): Promise<SolicitudModalidad[]> {
    const { data } = await apiV2.get(`${BASE}/cat-modalidades`)
    return unwrapList<SolicitudModalidad>(data)
  },

  async etapas(): Promise<SolicitudEtapa[]> {
    const { data } = await apiV2.get(`${BASE}/cat-etapas`)
    return unwrapList<SolicitudEtapa>(data)
  },

  async requisitos(idModalidad?: number | null): Promise<SolicitudRequisito[]> {
    const { data } = await apiV2.get(`${BASE}/cat-requisitos`, {
      params: limpiar({ id_modalidad: idModalidad ?? undefined })
    })
    return unwrapList<SolicitudRequisito>(data)
  },

  /**
   * Cadena de aprobación por modalidad de ayuda (`APROBACIONES_RIDA.md` §2.1).
   *
   * Normaliza la respuesta en el cliente en lugar de confiar en `unwrap`: el
   * backend manda `default` (clave reservada) y `por_modalidad`, y queremos
   * exponer `defecto`/`porModalidad` sin sorpresas. Si el endpoint aún no
   * existe, el llamante debe tratarlo como «sin configuración».
   */
  async cadenas(): Promise<CadenasAprobacion> {
    const { data } = await apiV2.get(`${BASE}/cat-cadena-aprobacion`)
    const crudo: any = data?.data ?? data ?? {}
    const camel: any = toCamelCase(crudo) ?? {}
    return {
      niveles: Array.isArray(camel.niveles) ? camel.niveles : [],
      defecto: Array.isArray(camel.defecto)
        ? camel.defecto
        : Array.isArray(camel.default)
          ? camel.default
          : [],
      porModalidad:
        camel.porModalidad && typeof camel.porModalidad === 'object' ? camel.porModalidad : {}
    }
  },

  /* ═══════ Solicitudes ═══════ */
  async listar(filtro: SolicitudesFiltro = {}): Promise<Paginado<Solicitud>> {
    const { data } = await apiV2.get(BASE, {
      params: limpiar({
        id_modalidad: filtro.idModalidad ?? undefined,
        etapa: filtro.etapa ?? undefined,
        id_departamento: filtro.idDepartamento ?? undefined,
        id_municipio: filtro.idMunicipio ?? undefined,
        id_evento_rida: filtro.idEventoRida ?? undefined,
        q: filtro.q ?? undefined,
        skip: filtro.skip,
        limit: filtro.limit,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<Solicitud>(data)
  },

  async obtener(idSolicitud: number): Promise<Solicitud> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}`)
    return unwrap<Solicitud>(data)
  },

  async crear(payload: SolicitudCreate): Promise<Solicitud> {
    const { data } = await apiV2.post(BASE, toSnakeCase(payload))
    return unwrap<Solicitud>(data)
  },

  async actualizar(idSolicitud: number, payload: SolicitudUpdate): Promise<Solicitud> {
    const { data } = await apiV2.put(`${BASE}/${idSolicitud}`, toSnakeCase(payload))
    return unwrap<Solicitud>(data)
  },

  async eliminar(idSolicitud: number): Promise<void> {
    await apiV2.delete(`${BASE}/${idSolicitud}`)
  },

  /* ═══════ Checklist y documentos ═══════ */
  async checklist(idSolicitud: number): Promise<SolicitudRequisitoEstado[]> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/checklist`)
    return unwrapList<SolicitudRequisitoEstado>(data)
  },

  async documentos(idSolicitud: number): Promise<SolicitudDocumento[]> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/documentos`)
    return unwrapList<SolicitudDocumento>(data)
  },

  /** Sube un PDF para un requisito. Solo en etapa BORRADOR. */
  async subirDocumento(idSolicitud: number, payload: SubirRequisitoPayload): Promise<void> {
    const fd = new FormData()
    fd.append('file', payload.file)
    Object.entries(toSnakeCase(payload)).forEach(([key, value]) => {
      if (key === 'file' || value === undefined || value === null) return
      fd.append(key, String(value))
    })
    await apiV2.post(`${BASE}/${idSolicitud}/documentos`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
  },

  async eliminarDocumento(idSolicitud: number, idSolicitudDocumento: number): Promise<void> {
    await apiV2.delete(`${BASE}/${idSolicitud}/documentos/${idSolicitudDocumento}`)
  },

  /* ═══════ Fuentes EDAN de la solicitud ═══════
   * La solicitud no guarda copias propias de los documentos: se leen del
   * formulario EDAN/RIDA del que nació.
   */
  /** Documentos ya cargados durante el llenado del formulario EDAN/RIDA. */
  async documentosFormulario(idFormulario: number): Promise<RepositorioDoc[]> {
    const { data } = await apiV2.get(
      `/repositorio/rida/formularios/${idFormulario}/documentos`,
      { params: { include_inactive: false } }
    )
    return unwrapList<RepositorioDoc>(data)
  },

  /** Filtra documentos del repositorio por formulario EDAN u origen. */
  async filtrarDocumentosEdan(params: {
    idFormularioRida?: number | null
    idEdan?: number | null
    origen?: string | null
    idTipoDocumento?: number | null
  }): Promise<RepositorioDoc[]> {
    const query: Record<string, string> = {}
    if (params.idFormularioRida != null) query.id_formulario_rida = String(params.idFormularioRida)
    if (params.idEdan != null) query.id_edan = String(params.idEdan)
    if (params.origen) query.origen = params.origen
    if (params.idTipoDocumento != null) query.id_tipo_documento = String(params.idTipoDocumento)
    query.limit = '200'
    const { data } = await apiV2.get('/repositorio/documentos/filtrar', { params: query })
    return unwrapList<RepositorioDoc>(data)
  },

  /* ═══════ Bitácora ═══════ */
  async bitacora(idSolicitud: number): Promise<SolicitudBitacora[]> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/bitacora`)
    return unwrapList<SolicitudBitacora>(data)
  },

  /* ═══════ Transiciones ═══════ */
  async transicion(
    idSolicitud: number,
    accion: AccionSolicitud,
    payload: TransicionRequest = {},
    archivo?: File | null
  ): Promise<void> {
    if (archivo) {
      const fd = new FormData()
      const plano = toSnakeCase(payload) as Record<string, unknown>
      for (const [k, v] of Object.entries(plano)) {
        if (v != null && v !== '') fd.append(k, String(v))
      }
      fd.append('archivo', archivo)
      await apiV2.post(`${BASE}/${idSolicitud}/${accion}`, fd)
      return
    }
    await apiV2.post(`${BASE}/${idSolicitud}/${accion}`, toSnakeCase(payload))
  },

  /** `GET /{id}/aprobacion` — máquina completa de aprobaciones (§6). */
  async obtenerAprobacion(idSolicitud: number): Promise<AprobacionSolicitud> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/aprobacion`)
    return unwrap<AprobacionSolicitud>(data)
  },

  /**
   * `PUT /{id}/aprobacion/{nivel}` — aprueba o devuelve un nivel. El backend
   * de RIDA exige **multipart/form-data** (`aprobado`, `observacion` y, en el
   * nivel `validacion`, el `archivo` del informe). Devuelve la máquina completa
   * posterior a las reglas, igual que el GET.
   */
  async aprobarNivel(
    idSolicitud: number,
    nivel: NivelAprobacionSolicitud,
    payload: AprobacionRequest
  ): Promise<AprobacionSolicitud> {
    const fd = new FormData()
    fd.append('aprobado', String(payload.aprobado))
    if (payload.observacion) fd.append('observacion', payload.observacion)
    if (payload.archivo) fd.append('archivo', payload.archivo)
    if (payload.nombreDocumento) fd.append('nombre_documento', payload.nombreDocumento)
    if (payload.fechaDocumento) fd.append('fecha_documento', payload.fechaDocumento)
    const { data } = await apiV2.put(`${BASE}/${idSolicitud}/aprobacion/${nivel}`, fd)
    return unwrap<AprobacionSolicitud>(data)
  }
}