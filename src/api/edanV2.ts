import axios from 'axios'
import { API_V2_BASE_URL, downloadUrl } from './config'
import { toCamelCase, deepFixMojibake } from '../utils/camelCase'

export { API_V2_BASE_URL }

export const apiV2 = axios.create({
  baseURL: API_V2_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
})

apiV2.interceptors.request.use((config) => {
  const token = localStorage.getItem('rea_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiV2.interceptors.response.use(
  (response) => {
    response.data = deepFixMojibake(response.data)
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname
      if (currentPath !== '/login' && currentPath !== '/registro' && currentPath !== '/registro-ugr' && !currentPath.startsWith('/sinb')) {
        localStorage.removeItem('rea_token')
        localStorage.removeItem('rea_user')
        window.location.href = '/login'
      }
    }
    if (error.response?.data) error.response.data = deepFixMojibake(error.response.data)
    return Promise.reject(error)
  }
)

function unwrap<T>(raw: any): T {
  return (raw?.data ?? raw) as T
}

function unwrapList(raw: any): any[] {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  return items.map(toCamelCase)
}

/** URL de descarga de una foto en v2 (mantiene http/data: tal cual). */
export function fotoUrlV2(ruta: string): string {
  return downloadUrl(ruta, 2)
}

export const edanV2Service = {
  /** Lista mis localidades del usuario (completo o comprimido). */
  async listarMisReportes(opts: { idUsuario?: number | null; idMunicipio?: number | null; modo?: 'completo' | 'comprimido' } = {}) {
    const { data } = await apiV2.get('/edan/localidades/mis-reportes', {
      params: {
        modo: opts.modo || 'comprimido',
        id_usuario: opts.idUsuario ?? undefined,
        id_municipio: opts.idMunicipio ?? undefined,
        skip: 0,
        limit: 500
      }
    })
    return unwrapList(data)
  },

  /** Lista localidades de un municipio (rol 6). */
  async getByMunicipio(idMunicipio: number, skip = 0, limit = 500) {
    const { data } = await apiV2.get(`/edan/localidades/municipio/${idMunicipio}`, {
      params: { skip, limit }
    })
    return unwrapList(data)
  },

  /** GeoJSON del municipio para el contorno en el mapa. */
  async getMunicipioGeoJson(idMunicipio: number): Promise<any> {
    const { data } = await apiV2.get(`/shared/municipios/${idMunicipio}/geojson`)
    return data?.data ?? data ?? null
  },

  /** UPSERT de la localidad completa por id_local (UUID). */
  async crearDocumento(documento: Record<string, unknown>) {
    const { data } = await apiV2.post('/edan/localidades/documento', documento, {
      timeout: 90000
    })
    return unwrap<Record<string, any>>(data)
  },

  /** Actualiza la localidad existente (PUT /documento por id_local). */
  async actualizarDocumento(idLocal: string, documento: Record<string, unknown>) {
    const { data } = await apiV2.put(`/edan/localidades/${idLocal}/documento`, documento, {
      timeout: 90000
    })
    return unwrap<Record<string, any>>(data)
  },

  /** Obtiene la localidad completa como documento (acepta id_local o id_edan_localidad). */
  async obtenerDocumento(idLocalidad: string | number) {
    const { data } = await apiV2.get(`/edan/localidades/${idLocalidad}/documento`, {
      timeout: 60000
    })
    return unwrap<Record<string, any>>(data)
  },

  /** Sube una foto: POST /upload → { path: "/uploads/..." } */
  async subirFoto(file: File, idEdanLocalidad?: number | null) {
    const fd = new FormData()
    fd.append('file', file)
    const userId = localStorage.getItem('rea_user')
    if (userId) {
      try {
        const parsed = JSON.parse(userId)
        if (parsed.userId) fd.append('id_usuario', String(parsed.userId))
      } catch { /* ignore */ }
    }
    if (idEdanLocalidad) fd.append('id_edan_localidad', String(idEdanLocalidad))
    const { data } = await apiV2.post('/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
    const body = unwrap<Record<string, any>>(data)
    return body?.path ? String(body.path) : null
  },

  /* ═══════ EDAN CONSOLIDADOS (V2) ═══════ */

  /** Resumen de mis EDANs: totales + por_estado. */
  async misResumen() {
    const { data } = await apiV2.get('/edan/mis-resumen')
    return unwrap<any>(data)
  },

  /** Mis EDANs consolidados con localidades. */
  async misReportes(opts: { idUsuario?: number | null; limit?: number } = {}) {
    const { data } = await apiV2.get('/edan/mis-reportes', {
      params: {
        id_usuario: opts.idUsuario ?? undefined,
        limit: opts.limit ?? undefined
      }
    })
    return unwrapList(data)
  },

  /**
   * GET /edan/ (v2): lista EDANs con filtros server-side.
   * La API pagina en chunks de 500; se recorre hasta maxItems.
   * Envelope: `{data:[...]}` o `{data:{items:[...]}}` (también
   * localidades/results/records según endpoint).
   */
  async listarEdanes(params: Record<string, any> = {}, maxItems = 10000) {
    const out: any[] = []
    const chunk = 500
    const q: Record<string, any> = {}
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') q[k] = v
    })
    let skip = 0
    while (skip < maxItems) {
      const { data } = await apiV2.get('/edan/', {
        params: { skip, limit: chunk, ...q }
      })
      const body = data?.data ?? data
      const rawItems = Array.isArray(body)
        ? body
        : body?.items ?? body?.localidades ?? body?.results ?? body?.records ?? body?.data
      const items = Array.isArray(rawItems) ? rawItems : []
      out.push(...items.map(toCamelCase))
      if (!items.length || items.length < chunk) break
      skip += items.length
    }
    return out
  },

  /**
   * GET /edan/detallado (v2): lista EDANs completos con filtros server-side
   * (scope geográfico forzado; roles 6/7 ven solo sus EDAN). Devuelve cabecera
   * + localidades (modo detallado = 14 secciones; compacto = solo con datos).
   * Convención de listados: limit+skip+todos, orden id_edan DESC.
   */
  async listarEdanesDetallado(params: Record<string, any> = {}) {
    const q: Record<string, any> = {}
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') q[k] = v
    })
    // todos=true → una sola llamada sin paginación
    if (q.todos) {
      const { data } = await apiV2.get('/edan/detallado', { params: q })
      const body = data?.data ?? data
      const rawItems = Array.isArray(body)
        ? body
        : body?.items ?? body?.localidades ?? body?.results ?? body?.records ?? body?.data
      const items = Array.isArray(rawItems) ? rawItems : []
      return items.map(toCamelCase)
    }
    const out: any[] = []
    const chunk = 500
    const maxItems = 10000
    let skip = 0
    while (skip < maxItems) {
      const { data } = await apiV2.get('/edan/detallado', {
        params: { skip, limit: chunk, ...q }
      })
      const body = data?.data ?? data
      const rawItems = Array.isArray(body)
        ? body
        : body?.items ?? body?.localidades ?? body?.results ?? body?.records ?? body?.data
      const items = Array.isArray(rawItems) ? rawItems : []
      out.push(...items.map(toCamelCase))
      if (!items.length || items.length < chunk) break
      skip += items.length
    }
    return out
  },

  /** Lista ligera de estados de mis EDANs (para badges). */
  async misEstados() {
    const { data } = await apiV2.get('/edan/mis-estados')
    return unwrapList(data)
  },

  /** Catálogo de estados de EDAN (para badges dinámicos). */
  async getEstadosEdan() {
    const { data } = await apiV2.get('/edan/estados')
    return unwrapList(data)
  },

  /** Catálogo de estados de localidad (resp UGR): {id_edan_localidad_estado, nombre, ...}. */
  async getLocalidadesEstados() {
    const { data } = await apiV2.get('/edan/localidades-estado')
    return data?.data ?? []
  },

  /**
   * Lista formularios de localidades (§20.12). Cada fila:
   * `{ cabecera, ...secciones_snake, fotos }` donde `cabecera` trae
   * `id_edan_localidad`, `uuid_edan_localidad`, 9 `grup_*` y 14 `imp_*`.
   * Rol 6: filtrado por municipio.
   */
  async listarFormularios(opts: { idMunicipio?: number; idUsuario?: number; skip?: number; limit?: number } = {}) {
    const params: Record<string, unknown> = { skip: opts.skip ?? 0, limit: opts.limit ?? 500 }
    if (opts.idMunicipio) params.id_municipio = opts.idMunicipio
    if (opts.idUsuario) params.id_usuario = opts.idUsuario
    const { data } = await apiV2.get('/edan/formularios', { params })
    return (data?.data ?? []) as any[]
  },

  /**
   * Documento completo de una localidad (§20.13). `ref` = id numérico o uuid.
   * Respuesta: `{ cabecera (uuid_edan_localidad + 9 grup_* + 14 imp_*),
   * 14 secciones snake_case, fotos }`.
   */
  async getFormularioCompleto(ref: number | string) {
    const { data } = await apiV2.get(`/edan/formularios/${ref}/completo`)
    return data?.data ?? data
  },

  /** EDAN completo o compacto. `ref` = id numérico o uuid (§20.17 B.2). */
  async getEdan(ref: number | string, modo: 'detallado' | 'compacto' = 'detallado') {
    const { data } = await apiV2.get(`/edan/${ref}`, { params: { modo } })
    return unwrap<any>(data)
  },

  /** Actualiza responsable/alcalde del EDAN. */
  async updateEdan(idEdan: number, payload: Record<string, unknown>) {
    const { data } = await apiV2.put(`/edan/${idEdan}`, payload)
    return unwrap<any>(data)
  },

  /** Cambia estado del EDAN (PUT /edan/{id}/estado espera `{id_estado: N}`). */
  async cambiarEstadoEdan(idEdan: number, idEstado: number) {
    const { data } = await apiV2.put(`/edan/${idEdan}/estado`, { id_estado: idEstado })
    return unwrap<any>(data)
  },

  /** Elimina EDAN (soft delete para sync). */
  async eliminarEdan(idEdan: number) {
    await apiV2.delete(`/edan/${idEdan}`, { params: { permanente: false } })
  },

  /**
   * Localidades pendientes de consolidar por municipio (§20.17 B.4).
   * Cada grupo trae `localidad_ids[]` (legacy) y `localidades[]` con
   * `uuid_edan_localidad`.
   */
  async pendientesConsolidar(opts: { idMunicipio?: number; skip?: number; limit?: number } = {}) {
    const params: Record<string, any> = { skip: opts.skip ?? 0, limit: opts.limit ?? 500 }
    if (opts.idMunicipio) params.id_municipio = opts.idMunicipio
    const { data } = await apiV2.get('/edan/consolidar/pendientes', { params })
    return unwrapList(data)
  },

  /**
   * Consolida N localidades en un EDAN (§20.17 B.3).
   *
   * Forma canónica (preferida): todos los items traen `uuid` →
   * `{ localidades: [uuid_edan_localidad, ...] }` (+ `uuid_edan` opcional).
   *
   * Fallback legacy (deprecated en server): si algún item no trae uuid,
   * se envía `{ id_municipio, id_tipo_evento, localidad_ids }` — requiere
   * `opts.idMunicipio` y `opts.idTipoEvento`. Necesario porque
   * `GET /edan/localidades/filtrar` y `GET /edan/localidades/{id}` aún no
   * exponen `uuid_edan_localidad` (solo `id_local` legacy).
   */
  async consolidar(
    localidades: Array<{ id?: number; uuid?: string }>,
    opts: { uuidEdan?: string; idMunicipio?: number; idTipoEvento?: number } = {},
  ) {
    const uuids = localidades.map((l) => l.uuid).filter((u): u is string => !!u)
    const body: Record<string, unknown> = {}
    if (localidades.length > 0 && uuids.length === localidades.length) {
      body.localidades = uuids
    } else {
      const ids = localidades.map((l) => Number(l.id)).filter((n) => n > 0)
      if (!ids.length || !opts.idMunicipio || !opts.idTipoEvento) {
        throw {
          response: { data: { detail: 'Las localidades no traen uuid_edan_localidad y faltan id_municipio/id_tipo_evento para el modo legacy.' } },
        }
      }
      body.id_municipio = opts.idMunicipio
      body.id_tipo_evento = opts.idTipoEvento
      body.localidad_ids = ids
    }
    if (opts.uuidEdan) body.uuid_edan = opts.uuidEdan
    const { data } = await apiV2.post('/edan/consolidar', body)
    return data?.data ?? data
  },

  /** Auto-consolida todas las localidades pendientes (query params, NO body). */
  async consolidarAuto(idMunicipio: number) {
    const { data } = await apiV2.post('/edan/consolidar/auto', null, {
      params: { id_municipio: idMunicipio }
    })
    return unwrap<any>(data)
  },

  /**
   * Deshace consolidación completa de un EDAN (solo borrador). Respuesta nueva:
   * `{ edan, localidades_liberadas, localidades[] }` (§20.17 B.5).
   */
  async deshacerConsolidacion(idEdan: number) {
    const { data } = await apiV2.put(`/edan/${idEdan}/deshacer`)
    return unwrap<any>(data)
  },

  /** Desconsolida una localidad individual de un EDAN. */
  async desconsolidarLocalidad(idLocalidad: number) {
    const { data } = await apiV2.put(`/edan/localidades/${idLocalidad}/desconsolidar`)
    return unwrap<any>(data)
  },

  /** Cambia estado de una localidad individual (UGR). `observacionEstado` es
   *  obligatoria para 'Rechazado UGR' (422 si falta); omitida en otros estados,
   *  el backend conserva la anterior. */
  async cambiarEstadoLocalidad(idLocalidad: number, idEstado: number, observacionEstado?: string) {
    const body: Record<string, unknown> = { id_edan_localidad_estado: idEstado }
    if (observacionEstado !== undefined) body.observacion_estado = observacionEstado
    const { data } = await apiV2.put(`/edan/localidades/${idLocalidad}/estado`, body)
    return unwrap<any>(data)
  },

  /**
   * Actualiza una localidad EDAN (v2.92). Para rol 1 permite edición por fuerza mayor
   * (el backend registra auditoría y recalcula totales del EDAN si está consolidada).
   */
  async actualizarLocalidad(idLocalidad: number, payload: Record<string, any>) {
    const { data } = await apiV2.put(`/edan/localidades/${idLocalidad}`, payload)
    return unwrap<any>(data)
  },

  /* ═══════ REPORTES AGREGADOS ═══════ */

  /** Totales agregados de reportes locales. */
  async reportesResumen() {
    const { data } = await apiV2.get('/edan/reportes/resumen')
    return unwrap<any>(data)
  },

  /** Reportes agrupados geográficamente. */
  async reportesGeografico(filtros?: Record<string, any>) {
    const { data } = await apiV2.get('/edan/reportes/geografico', { params: filtros })
    return unwrapList(data)
  },

  /** Daños por cultivo. */
  async reportesAgricultura(filtros?: Record<string, any>) {
    const { data } = await apiV2.get('/edan/reportes/agricultura', { params: filtros })
    return unwrapList(data)
  },

  /** Daños por especie pecuaria. */
  async reportesPecuario(filtros?: Record<string, any>) {
    const { data } = await apiV2.get('/edan/reportes/pecuario', { params: filtros })
    return unwrapList(data)
  },

  /* ═══════ APROBACIONES (UGR → VIDECI → Alcalde → DGR) ═══════ */

  /** Solo la máquina de aprobaciones del EDAN (estados + estado_global). */
  async getAprobaciones(idEdan: number): Promise<AprobacionesEdan> {
    const { data } = await apiV2.get(`/edan/${idEdan}/aprobacion`)
    return parseAprobaciones(unwrap<any>(data))
  },

  /**
   * Aprueba (`aprobado:true`) o devuelve (`aprobado:false` + `observacion`)
   * un nivel. El servidor valida la cadena y devuelve la máquina completa.
   */
  async setAprobacion(
    idEdan: number,
    paso: PasoAprobacion,
    aprobado: boolean,
    observacion?: string | null
  ): Promise<AprobacionesEdan> {
    const { data } = await apiV2.put(`/edan/${idEdan}/aprobacion/${paso}`, {
      aprobado,
      observacion: aprobado ? null : (observacion ?? null)
    })
    return parseAprobaciones(unwrap<any>(data))
  }
}

export type PasoAprobacion = 'ugr' | 'videci' | 'alcalde' | 'dgr'

export type EstadoNivel = 'pendiente' | 'aprobado' | 'observado' | 'espera_correccion'

export interface UsuarioAprobacion {
  idUsuario: number
  usuario: string
  nombre: string
  carnet?: string | null
  celular?: string | null
  correo?: string | null
  cargo?: string | null
  idRol?: number | null
  activo?: boolean | null
}

export interface RolAprobador {
  idRol: number
  nombre: string
  descripcion?: string | null
}

export interface NivelAprob {
  estado: EstadoNivel
  observacion: string | null
  /** V2: quién y cuándo aprobó este nivel (embebido). */
  por: number | null
  fecha: string | null
  idUsuarioAprobacion: number | null
  usuarioAprobacion: UsuarioAprobacion | null
  fechaAprobacion: string | null
  idUsuarioDevolucion: number | null
  usuarioDevolucion: UsuarioAprobacion | null
  fechaDevolucion: string | null
  /**
   * v2 actual: la API embebe `rol_aprobador` como ARREGLO de roles por nivel.
   * Es solo INFORMATIVO: el servidor ya no restringe aprobar/devolver por rol
   * (el actor se toma del token JWT; solo valida territorio para roles 5/8).
   */
  rolAprobador: RolAprobador[]
}

export interface AprobacionesEdan {
  idEdan: number | null
  estadoGlobal: string
  aprobaciones: Record<PasoAprobacion, NivelAprob>
}

/** Orden canónico de la cadena (misma que define el servidor). */
export const NIVELES_APROBACION: PasoAprobacion[] = ['ugr', 'videci', 'alcalde', 'dgr']

/** Nivel en blanco (para inicializar vistas antes del primer GET). */
export function nivelAprobVacio(): NivelAprob {
  return {
    estado: 'pendiente',
    observacion: null,
    por: null,
    fecha: null,
    idUsuarioAprobacion: null,
    usuarioAprobacion: null,
    fechaAprobacion: null,
    idUsuarioDevolucion: null,
    usuarioDevolucion: null,
    fechaDevolucion: null,
    rolAprobador: []
  }
}

function parseUsuario(raw: any): UsuarioAprobacion | null {
  if (raw == null || typeof raw !== 'object') return null
  return {
    idUsuario: Number(raw.id_usuario ?? raw.idUsuario ?? 0),
    usuario: String(raw.usuario ?? ''),
    nombre: String(raw.nombre ?? ''),
    carnet: raw.carnet ?? null,
    celular: raw.celular ?? null,
    correo: raw.correo ?? null,
    cargo: raw.cargo ?? null,
    idRol: raw.id_rol ?? raw.idRol ?? null,
    activo: raw.activo ?? null
  }
}

function parseRol(raw: any): RolAprobador | null {
  if (raw == null || typeof raw !== 'object') return null
  return {
    idRol: Number(raw.id_rol ?? raw.idRol ?? 0),
    nombre: String(raw.nombre ?? ''),
    descripcion: raw.descripcion ?? null
  }
}

/** `rol_aprobador` de la API v2 actual: arreglo de roles (acepta objeto suelto por compatibilidad). */
function parseRoles(raw: any): RolAprobador[] {
  if (raw == null) return []
  const arr = Array.isArray(raw) ? raw : [raw]
  return arr.map(parseRol).filter((r): r is RolAprobador => r !== null)
}

function parseNivel(raw: any): NivelAprob {
  const vacio = nivelAprobVacio()
  if (raw == null || typeof raw !== 'object') return vacio
  if (typeof raw === 'boolean') {
    return { ...vacio, estado: raw ? 'aprobado' : 'pendiente' }
  }
  const estado = String(raw.estado ?? 'pendiente') as EstadoNivel
  const validos: EstadoNivel[] = ['pendiente', 'aprobado', 'observado', 'espera_correccion']
  return {
    estado: validos.includes(estado) ? estado : 'pendiente',
    observacion: raw.observacion ?? null,
    por: raw.por ?? raw.id_usuario_aprobacion ?? raw.idUsuarioAprobacion ?? null,
    fecha: raw.fecha ?? raw.fecha_aprobacion ?? raw.fechaAprobacion ?? null,
    idUsuarioAprobacion: raw.id_usuario_aprobacion ?? raw.idUsuarioAprobacion ?? null,
    usuarioAprobacion: parseUsuario(raw.usuario_aprobacion ?? raw.usuarioAprobacion ?? null),
    fechaAprobacion: raw.fecha_aprobacion ?? raw.fechaAprobacion ?? null,
    idUsuarioDevolucion: raw.id_usuario_devolucion ?? raw.idUsuarioDevolucion ?? null,
    usuarioDevolucion: parseUsuario(raw.usuario_devolucion ?? raw.usuarioDevolucion ?? null),
    fechaDevolucion: raw.fecha_devolucion ?? raw.fechaDevolucion ?? null,
    rolAprobador: parseRoles(raw.rol_aprobador ?? raw.rolAprobador ?? null)
  }
}

function parseAprobaciones(body: any): AprobacionesEdan {
  const ap = body?.aprobaciones ?? body ?? {}
  const aprobaciones = {} as Record<PasoAprobacion, NivelAprob>
  for (const nivel of NIVELES_APROBACION) {
    aprobaciones[nivel] = parseNivel(ap[nivel] ?? ap[`aprob_${nivel}`])
  }
  return {
    idEdan: body?.id_edan ?? body?.idEdan ?? null,
    estadoGlobal: String(body?.estado_global ?? body?.estadoGlobal ?? ''),
    aprobaciones
  }
}