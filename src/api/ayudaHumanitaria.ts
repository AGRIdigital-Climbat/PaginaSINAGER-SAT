import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'
import type {
  AprobacionAyuda,
  AprobacionNivelAyuda,
  AprobacionRequestAyuda,
  CalculoPreview,
  NecesidadesPreview,
  EstadoNivelAyuda,
  Expediente,
  ExpedienteArticulo,
  ExpedienteDetalle,
  ExpedienteEstado,
  ExpedientesFiltro,
  NivelAprobacionAyuda
} from '../types/ayudaHumanitaria'

const BASE = '/ayuda-humanitaria/expedientes'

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

/* ═══════ Motor de aprobación ═══════ */

/** Los 7 niveles en orden secuencial (AYUDA_HUMANITARIA_BACKEND.md §1). */
export const NIVELES_AYUDA: NivelAprobacionAyuda[] = [
  'evaluacion',
  'determinacion',
  'autorizacion',
  'almacen',
  'despacho',
  'entrega',
  'cierre'
]

const ESTADOS_NIVEL: EstadoNivelAyuda[] = ['pendiente', 'aprobado', 'observado', 'espera_correccion']

function nivelAyudaVacio(nivel: NivelAprobacionAyuda): AprobacionNivelAyuda {
  return { nivel, estado: 'pendiente', observacion: null, por: null, fecha: null }
}

function parseNivelAyuda(nivel: NivelAprobacionAyuda, raw: any): AprobacionNivelAyuda {
  if (raw == null || typeof raw !== 'object') {
    if (typeof raw === 'boolean') {
      return { ...nivelAyudaVacio(nivel), estado: raw ? 'aprobado' : 'pendiente' }
    }
    return nivelAyudaVacio(nivel)
  }
  const estado = String(raw.estado ?? 'pendiente') as EstadoNivelAyuda
  return {
    nivel,
    estado: ESTADOS_NIVEL.includes(estado) ? estado : 'pendiente',
    observacion: raw.observacion ?? null,
    por: raw.por ?? raw.id_usuario ?? raw.idUsuario ?? null,
    fecha: raw.fecha ?? null
  }
}

/**
 * Normaliza la máquina del motor (snake_case). Acepta la respuesta envuelta en
 * `{ success, data }`, con la máquina en `data` o en `data.aprobacion`, y los
 * niveles como objeto (`niveles`/`aprobaciones`) o como lista de filas.
 */
export function parseAprobacionAyuda(raw: any): AprobacionAyuda {
  const body = raw?.data ?? raw ?? {}
  const fuente = body.aprobacion ?? body
  const cruda = fuente.niveles ?? fuente.aprobaciones ?? fuente

  const mapa: Record<string, any> = {}
  if (Array.isArray(cruda)) {
    for (const fila of cruda) {
      const k = fila?.nivel
      if (k) mapa[k] = fila
    }
  } else if (cruda && typeof cruda === 'object') {
    for (const n of NIVELES_AYUDA) {
      if (cruda[n] !== undefined) mapa[n] = cruda[n]
      else if (cruda[`aprob_${n}`] !== undefined) mapa[n] = cruda[`aprob_${n}`]
    }
  }

  const niveles = {} as Record<NivelAprobacionAyuda, AprobacionNivelAyuda>
  for (const n of NIVELES_AYUDA) niveles[n] = parseNivelAyuda(n, mapa[n])

  const cadenaRaw = fuente.cadena
  const cadena: NivelAprobacionAyuda[] = Array.isArray(cadenaRaw) && cadenaRaw.length
    ? (cadenaRaw.filter((c: any) => NIVELES_AYUDA.includes(c)) as NivelAprobacionAyuda[])
    : NIVELES_AYUDA.slice()

  return {
    idSolicitud: body.id_solicitud ?? body.idSolicitud ?? null,
    idModalidad: body.id_modalidad ?? body.idModalidad ?? null,
    etapa: (fuente.etapa ?? body.etapa ?? null) as string | null,
    cadena: cadena.length ? cadena : NIVELES_AYUDA.slice(),
    estadoGlobal: fuente.estado_global ?? fuente.estadoGlobal ?? null,
    niveles
  }
}

/**
 * Normaliza la respuesta del motor de cálculo
 * (`POST /{id}/motor-calculo[/preview]`). El OpenAPI no declara su schema, así
 * que se lee de forma tolerante: acepta la respuesta envuelta en
 * `{ success, data }`, fuerza los arrays y conserva los campos opcionales
 * (peso, volumen y días de asistencia) cuando el backend los envía.
 */
export function parseNecesidades(raw: any): NecesidadesPreview {
  const body = toCamelCase(raw?.data ?? raw ?? {}) as any
  return {
    idSolicitud: body.idSolicitud ?? body.id_solicitud ?? null,
    persistido: !!body.persistido,
    necesidades: Array.isArray(body.necesidades) ? body.necesidades : [],
    resumen: body.resumen ?? null
  }
}

export function parseMotor(raw: any): CalculoPreview {
  const body = toCamelCase(raw?.data ?? raw ?? {}) as any
  return {
    idSolicitud: body.idSolicitud ?? body.id_solicitud ?? null,
    persistido: !!body.persistido,
    diasAsistencia: body.diasAsistencia ?? body.dias_asistencia ?? null,
    calculados: Array.isArray(body.calculados) ? body.calculados : [],
    articulos: Array.isArray(body.articulos) ? body.articulos : [],
    localidades: Array.isArray(body.localidades) ? body.localidades : undefined
  }
}

export const ayudaHumanitariaService = {
  /* ═══════ Catálogos ═══════ */
  async estados(): Promise<ExpedienteEstado[]> {
    const { data } = await apiV2.get(`${BASE.replace('/expedientes', '')}/estados`)
    return unwrapList<ExpedienteEstado>(data)
  },

  /**
   * `GET /ayuda-humanitaria/aprobacion/cadena` — catálogo de la cadena AH
   * real (niveles con roles/nom_roles/alcance/gate_code + default + accesible
   * por rol). Nuevo en v2.80.0.
   */
  async cadena(): Promise<{
    motor: string
    niveles: Array<{
      codigo: string
      label: string
      roles: number[]
      nomRoles: string[]
      alcance: string
      orden: number
      etapaExigida: string
      etapaResultante: string
      gateCode: string | null
    }>
    defecto: string[]
    accesible: Record<string, string[]>
  }> {
    const { data } = await apiV2.get('/ayuda-humanitaria/aprobacion/cadena')
    const crudo: any = data?.data ?? data ?? {}
    const camel: any = toCamelCase(crudo) ?? {}
    const niveles = Array.isArray(camel.niveles)
      ? camel.niveles.map((n: any) => ({
          codigo: n.codigo,
          label: n.label,
          roles: Array.isArray(n.roles) ? n.roles : [],
          nomRoles: Array.isArray(n.nomRoles) ? n.nomRoles : (Array.isArray(n.nom_roles) ? n.nom_roles : []),
          alcance: n.alcance,
          orden: n.orden,
          etapaExigida: n.etapaExigida ?? n.etapa_exigida,
          etapaResultante: n.etapaResultante ?? n.etapa_resultante,
          gateCode: n.gateCode ?? n.gate_code ?? null
        }))
      : []
    return {
      motor: camel.motor ?? 'AYUDA_HUMANITARIA',
      niveles,
      defecto: Array.isArray(camel.defecto) ? camel.defecto : (Array.isArray(camel.default) ? camel.default : []),
      accesible: camel.accesible && typeof camel.accesible === 'object' ? camel.accesible : {}
    }
  },

  /* ═══════ Work Queue ═══════ */
  async listar(filtro: ExpedientesFiltro = {}): Promise<Paginado<Expediente>> {
    const { data } = await apiV2.get(BASE, {
      params: limpiar({
        estado: filtro.estado ?? undefined,
        id_municipio: filtro.idMunicipio ?? undefined,
        id_departamento: filtro.idDepartamento ?? undefined,
        id_modalidad: filtro.idModalidad ?? undefined,
        tipo_evento: filtro.tipoEvento ?? undefined,
        fecha_desde: filtro.fechaDesde ?? undefined,
        fecha_hasta: filtro.fechaHasta ?? undefined,
        q: filtro.q ?? undefined,
        skip: filtro.skip,
        limit: filtro.limit,
        todos: filtro.todos ?? undefined
      })
    })
    return unwrapPaginado<Expediente>(data)
  },

  async obtener(idSolicitud: number): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}`)
    return unwrap<ExpedienteDetalle>(data)
  },

  /* ═══════ Motor de aprobación (7 niveles) ═══════ */
  /** `GET /{id}/aprobacion` — máquina completa del motor (§5.3). */
  async obtenerAprobacion(idSolicitud: number): Promise<AprobacionAyuda> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/aprobacion`)
    return parseAprobacionAyuda(data)
  },

  /**
   * `POST /{id}/iniciar` — **Regla 0**: crea una fila `pendiente` por nivel de la
   * cadena activa y avanza la solicitud a `EN_APROBACION`. Requiere etapa
   * `ENVIADA` (409 si no). El flujo normal usa `POST /solicitudes/{id}/enviar`,
   * que envía e inicia en una sola llamada; este método queda como respaldo.
   */
  async iniciar(idSolicitud: number, observaciones?: string | null): Promise<AprobacionAyuda> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/iniciar`, toSnakeCase({ observaciones }))
    return parseAprobacionAyuda(data)
  },

  /**
   * `PUT /{id}/aprobacion/{nivel}` — aprueba (`aprobado:true`) o devuelve
   * (`aprobado:false` + `observacion`) un nivel (§5.3). Devuelve la máquina
   * posterior a las reglas del servidor.
   */
  async aprobarNivel(
    idSolicitud: number,
    nivel: NivelAprobacionAyuda,
    payload: AprobacionRequestAyuda
  ): Promise<AprobacionAyuda> {
    const { data } = await apiV2.put(
      `${BASE}/${idSolicitud}/aprobacion/${nivel}`,
      toSnakeCase(payload)
    )
    return parseAprobacionAyuda(data)
  },

  /* ═══════ Paso 4: Evaluación Nacional ═══════ */
  async evaluar(
    idSolicitud: number,
    payload: { idUsuarioTecnico: number; observaciones?: string | null }
  ): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/evaluacion`, toSnakeCase(payload))
    return unwrap<ExpedienteDetalle>(data)
  },

  /* ═══════ Paso 5: Determinación de artículos (motor de cálculo) ═══════ */

  /**
   * `POST /{id}/motor-calculo/preview` — calcula SIN persistir. Devuelve las
   * filas de `calculados` (por detalle de kit) y el total por `articulos`.
   */
  async previewMotor(idSolicitud: number): Promise<CalculoPreview> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/motor-calculo/preview`)
    return parseMotor(data)
  },

  /**
   * `POST /{id}/motor-calculo` — calcula, suma por artículo y persiste
   * (`fuente='motor'`). `forzar: true` sobrescribe los ajustes manuales.
   */
  async ejecutarMotor(idSolicitud: number, forzar = false): Promise<CalculoPreview> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/motor-calculo`, toSnakeCase({ forzar }))
    return parseMotor(data)
  },

  /**
   * `POST /{id}/motor-necesidades/preview` — calcula necesidades SIN persistir (propuesta).
   */
  async previewNecesidades(idSolicitud: number): Promise<NecesidadesPreview> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/motor-necesidades/preview`)
    return parseNecesidades(data)
  },

  /**
   * `POST /{id}/motor-necesidades` — calcula y persiste necesidades (`fuente='motor'`).
   */
  async ejecutarNecesidades(idSolicitud: number, forzar = false): Promise<NecesidadesPreview> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/motor-necesidades`, toSnakeCase({ forzar }))
    return parseNecesidades(data)
  },

  /**
   * `PUT /{id}/articulos/{id_articulo}` — ajuste manual de un artículo
   * (`fuente='manual'`). La cantidad o las observaciones omitidas no se tocan.
   */
  async actualizarArticulo(
    idSolicitud: number,
    idArticulo: number,
    payload: { cantidad?: number; aprobado?: boolean; observaciones?: string | null }
  ): Promise<ExpedienteArticulo> {
    const { data } = await apiV2.put(
      `${BASE}/${idSolicitud}/articulos/${idArticulo}`,
      toSnakeCase(payload)
    )
    return unwrap<ExpedienteArticulo>(data)
  },

  /* ═══════ Paso 6: Autorización ═══════ */
  async autorizar(idSolicitud: number, observaciones?: string | null): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/autorizar`, toSnakeCase({ observaciones }))
    return unwrap<ExpedienteDetalle>(data)
  },

  async rechazar(idSolicitud: number, observaciones?: string | null): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/rechazar`, toSnakeCase({ observaciones }))
    return unwrap<ExpedienteDetalle>(data)
  },

  /* ═══════ Paso 7: Almacén / orden de despacho ═══════ */
  async generarOrdenDespacho(idSolicitud: number): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/orden-despacho`)
    return unwrap<ExpedienteDetalle>(data)
  },

  async ordenDespacho(idSolicitud: number): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/orden-despacho`)
    return unwrap<ExpedienteDetalle>(data)
  },

  async preparar(idSolicitud: number, observaciones?: string | null): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/preparar`, toSnakeCase({ observaciones }))
    return unwrap<ExpedienteDetalle>(data)
  },

  async despachar(idSolicitud: number, observaciones?: string | null): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/despachar`, toSnakeCase({ observaciones }))
    return unwrap<ExpedienteDetalle>(data)
  },

  /* ═══════ Paso 8: Acta de recepción ═══════ */
  async actaRecepcion(
    idSolicitud: number,
    payload: { idDocumento?: number | null; firmas?: unknown[]; observaciones?: string | null } = {}
  ): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/acta-recepcion`, toSnakeCase(payload))
    return unwrap<ExpedienteDetalle>(data)
  },

  /* ═══════ Paso 9: Cierre ═══════ */
  async cerrar(
    idSolicitud: number,
    payload: { observaciones?: string | null; fechaCierre?: string | null }
  ): Promise<ExpedienteDetalle> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/cerrar`, toSnakeCase(payload))
    return unwrap<ExpedienteDetalle>(data)
  },

  /* ═══════ Motor ÚNICO de asignación por necesidades (v2.85) ═══════ */

  /** E1: calcula necesidades desde kit × empadronamiento (dry_run por defecto). */
  async calcularNecesidadesKit(payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post('/ayuda-humanitaria/kits/calcular-necesidades', toSnakeCase(payload))
    return toCamelCase(data?.data ?? data)
  },

  /** E2: preview de asignación (no persiste). */
  async previewAsignacion(idSolicitud: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/asignacion/preview`, toSnakeCase(payload))
    return toCamelCase(data?.data ?? data)
  },

  /** E2: confirmar asignación (persiste plan vigente + solicitudes de apoyo). */
  async confirmarAsignacion(idSolicitud: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/asignacion/confirmar`, toSnakeCase(payload))
    return toCamelCase(data?.data ?? data)
  },

  /** Reporte E1: qué se necesita (sin stock). */
  async reporteQueSeNecesita(idEventoRida: number, params: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.get(`/ayuda-humanitaria/reportes/que-se-necesita/${idEventoRida}`, { params: limpiar(toSnakeCase(params)) })
    return toCamelCase(data?.data ?? data)
  },

  /** Reporte E2: qué puedo entregar ya (con stock/brecha por nivel). */
  async reporteQuePuedoEntregar(idEventoRida: number, params: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.get(`/ayuda-humanitaria/reportes/que-puedo-entregar/${idEventoRida}`, { params: limpiar(toSnakeCase(params)) })
    return toCamelCase(data?.data ?? data)
  },

  /** Plan de abastecimiento (logística + pasos). */
  async planAbastecimiento(idSolicitud: number, payload: Record<string, any> = {}): Promise<any> {
    const { data } = await apiV2.post(`${BASE}/${idSolicitud}/plan-abastecimiento`, toSnakeCase(payload))
    return toCamelCase(data?.data ?? data)
  },

  async listarPlanesAsignacion(idSolicitud: number, params: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get(`${BASE}/${idSolicitud}/asignacion/planes`, { params: limpiar(toSnakeCase(params)) })
    return unwrapList<any>(data)
  },

  async obtenerPlanAsignacion(idPlan: string): Promise<any> {
    const { data } = await apiV2.get(`/ayuda-humanitaria/asignacion/planes/${idPlan}`)
    return toCamelCase(data?.data ?? data)
  },

  async consolidadoPlan(idPlan: string): Promise<any[]> {
    const { data } = await apiV2.get(`/ayuda-humanitaria/asignacion/planes/${idPlan}/consolidado`)
    return unwrapList<any>(data)
  },

  async localidadesPlan(idPlan: string): Promise<any[]> {
    const { data } = await apiV2.get(`/ayuda-humanitaria/asignacion/planes/${idPlan}/localidades`)
    return unwrapList<any>(data)
  },

  async faltantesPlan(idPlan: string): Promise<any[]> {
    const { data } = await apiV2.get(`/ayuda-humanitaria/asignacion/planes/${idPlan}/faltantes`)
    return unwrapList<any>(data)
  },

  async listarSolicitudesApoyo(params: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get('/ayuda-humanitaria/asignacion/solicitudes-apoyo', { params: limpiar(toSnakeCase(params)) })
    return unwrapList<any>(data)
  },

  async actualizarSolicitudApoyo(id: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.put(`/ayuda-humanitaria/asignacion/solicitudes-apoyo/${id}`, toSnakeCase(payload))
    return toCamelCase(data?.data ?? data)
  },

  async listarKits(params: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get('/ayuda-humanitaria/kits', { params: limpiar(toSnakeCase(params)) })
    return unwrapList<any>(data)
  },

  async obtenerKit(idKit: number): Promise<any> {
    const { data } = await apiV2.get(`/ayuda-humanitaria/kits/${idKit}`)
    return unwrap<any>(data)
  },

  async crearKit(payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.post('/ayuda-humanitaria/kits', toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async actualizarKit(idKit: number, payload: Record<string, any>): Promise<any> {
    const { data } = await apiV2.put(`/ayuda-humanitaria/kits/${idKit}`, toSnakeCase(payload))
    return unwrap<any>(data)
  },

  async eliminarKit(idKit: number): Promise<void> {
    await apiV2.delete(`/ayuda-humanitaria/kits/${idKit}`)
  },

  async listarZonas(params: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get('/ayuda-humanitaria/zonas-geograficas', { params: limpiar(toSnakeCase(params)) })
    return unwrapList<any>(data)
  },

  async listarParametrosPrioridad(params: Record<string, any> = {}): Promise<any[]> {
    const { data } = await apiV2.get('/ayuda-humanitaria/parametros-prioridad', { params: limpiar(toSnakeCase(params)) })
    return unwrapList<any>(data)
  }
}