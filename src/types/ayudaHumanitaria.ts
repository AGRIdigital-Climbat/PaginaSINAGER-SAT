/**
 * Contrato de `/api/v2/ayuda-humanitaria/expedientes`.
 * El backend responde en snake_case y el servicio aplica `toCamelCase`.
 * Ver especificación completa en `AYUDA_HUMANITARIA_BACKEND.md`.
 */

/** Badge de color de un estado (tono mapeado a clases CSS en la vista). */
export interface ExpedienteEstado {
  idEstadoRida: number
  codigo: string
  nombre: string
  tono: 'warning' | 'success' | 'info' | 'danger' | 'neutral'
}

/** Fila del listado de la Work Queue (GET /api/v2/ayuda-humanitaria/expedientes). */
export interface Expediente {
  idSolicitud: number
  idEventoRida: number
  codigoRida: string | null
  formulario: number | null
  idModalidad: number | null
  nombreModalidad: string | null
  idMunicipio: number | null
  nombreMunicipio: string | null
  idDepartamento: number | null
  nombreDepartamento: string | null
  tipoEvento: string | null
  fechaSolicitud: string | null
  estado: ExpedienteEstado | null
  diasEnEstado: number | null
  idUsuarioAsignado: number | null
  nombreTecnico: string | null
  tieneMotor: boolean | null
}

/** Filtros del listado. */
export interface ExpedientesFiltro {
  estado?: string | null
  idMunicipio?: number | null
  idDepartamento?: number | null
  idModalidad?: number | null
  tipoEvento?: string | null
  fechaDesde?: string | null
  fechaHasta?: string | null
  q?: string | null
  skip?: number
  limit?: number
  todos?: boolean
}

/** Artículo del impacto (paso 5 - Determinación de artículos). */
export interface ExpedienteArticulo {
  idArticulo: number
  articulo: string
  cantidad: number
  unidad: string | null
  aprobado: boolean
  fuente: 'motor' | 'manual'
  observaciones: string | null
}

/** Evaluación nacional (paso 4). */
export interface ExpedienteEvaluacion {
  idUsuarioTecnico: number | null
  observaciones: string | null
  fecha: string | null
}

/** Orden de despacho (paso 7). */
export interface ExpedienteOrdenDespacho {
  idOrdenDespacho: number
  nroOrden: string
  estado: string
  idAlmacen: number | null
  fechaGeneracion: string | null
}

/** Acta de recepción (paso 8). */
export interface ExpedienteActaRecepcion {
  idActaRecepcion: number
  idDocumento: number | null
  firmas: unknown[]
  observaciones: string | null
  fecha: string | null
}

/** Detalle completo del expediente (GET /api/v2/ayuda-humanitaria/expedientes/{id}). */
export interface ExpedienteDetalle extends Expediente {
  evaluacion: ExpedienteEvaluacion | null
  articulos: ExpedienteArticulo[]
  ordenDespacho: ExpedienteOrdenDespacho | null
  actaRecepcion: ExpedienteActaRecepcion | null
  bitacora: unknown[]
}

/* ═══════ Motor de aprobación (7 niveles secuenciales) ═══════ */

/** Niveles del motor de ayuda humanitaria, en orden (AYUDA_HUMANITARIA_BACKEND.md §1). */
export type NivelAprobacionAyuda =
  | 'evaluacion'
  | 'determinacion'
  | 'autorizacion'
  | 'almacen'
  | 'despacho'
  | 'entrega'
  | 'cierre'

/** Estado de un nivel del motor (§3). */
export type EstadoNivelAyuda = 'pendiente' | 'aprobado' | 'observado' | 'espera_correccion'

/** Estado de un nivel en la máquina (`GET …/{id}/aprobacion`). */
export interface AprobacionNivelAyuda {
  nivel: NivelAprobacionAyuda
  estado: EstadoNivelAyuda
  observacion: string | null
  por: number | null
  fecha: string | null
}

/**
 * Máquina de aprobaciones de un expediente de ayuda humanitaria (§5.3):
 * cadena resuelta + `estadoGlobal` + estado real de cada nivel.
 */
export interface AprobacionAyuda {
  idSolicitud: number | null
  idModalidad: number | null
  cadena: NivelAprobacionAyuda[]
  estadoGlobal: string | null
  niveles: Record<NivelAprobacionAyuda, AprobacionNivelAyuda>
}

/** Cuerpo canónico del `PUT …/aprobacion/{nivel}` (§5.3). */
export interface AprobacionRequestAyuda {
  aprobado: boolean
  observacion?: string | null
}