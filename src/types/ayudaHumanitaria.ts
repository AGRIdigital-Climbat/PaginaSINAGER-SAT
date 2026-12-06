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
  /** Kit que fijó la cantidad (mayor prioridad si está en varios). */
  idRegla?: number | null
  /** Cuántos detalles de kits aportan al total de este artículo. */
  detalles?: number | null
  /** Peso/volumen (opcionales; derivables de cantidad × unitario). */
  pesoUnitarioKg?: Decimal | null
  pesoTotalKg?: Decimal | null
  volumenUnitarioM3?: Decimal | null
  volumenTotalM3?: Decimal | null
}

/* ═══════ Motor de cálculo (kits) — v2.57.0 ═══════ */

/** Criterio de aplicación de un kit. */
export type CriterioAplicacionKit = 'POR_FAMILIA' | 'POR_INTEGRANTE' | 'POR_CONDICION_ESPECIAL'

/**
 * Los decimales del backend llegan como string (p. ej. `"0.25"`), por eso los
 * campos numéricos aceptan ambos tipos y se coaccionan en `normalizar()`.
 */
export type Decimal = number | string

/** Fila de `calculados`: un detalle de kit aplicado (transparencia del motor). */
export interface CalculoDetalle {
  idRegla: number
  nombreRegla: string
  criterioAplicacion: string
  idDetalleRegla: number
  idArticulo: number
  articulo: string
  unidad: string | null
  /** Cantidad base por día del detalle (ración por persona/día). */
  cantidadBaseDiaria: Decimal
  /** Días de duración (null = 1 día). */
  diasDuracion: number | null
  /** Población objetivo del cálculo. */
  poblacion: number
  /** Total calculado del detalle (base × días × población, acotado). */
  cantidad: Decimal
  /** Peso por unidad del artículo (kg). */
  pesoUnitarioKg?: Decimal | null
  /** Peso total del detalle (cantidad × peso unitario, kg). */
  pesoTotalKg?: Decimal | null
  /** Volumen por unidad del artículo (m³). */
  volumenUnitarioM3?: Decimal | null
  /** Volumen total del detalle (cantidad × volumen unitario, m³). */
  volumenTotalM3?: Decimal | null
}

/** Artículo a entregar; al persistir añade `fuente`, `aprobado` y `observaciones`. */
export interface CalculoArticulo {
  idArticulo: number
  articulo: string
  unidad: string | null
  cantidad: Decimal
  idRegla: number | null
  detalles: number | null
  fuente?: 'motor' | 'manual'
  aprobado?: boolean
  observaciones?: string | null
  /** Peso por unidad del artículo (kg). */
  pesoUnitarioKg?: Decimal | null
  /** Peso total del artículo (cantidad × peso unitario, kg). */
  pesoTotalKg?: Decimal | null
  /** Volumen por unidad del artículo (m³). */
  volumenUnitarioM3?: Decimal | null
  /** Volumen total del artículo (cantidad × volumen unitario, m³). */
  volumenTotalM3?: Decimal | null
}

/**
 * Fila de la tabla «necesidad por localidad y artículo» del modelo real
 * (`MotorDeCalculo_Ejemplo.xlsx`). Puede no venir en la respuesta; es opcional.
 */
export interface CalculoLocalidad {
  idLocalidad: number | null
  localidad: string
  idArticulo: number
  articulo: string
  unidad: string | null
  cantidad: Decimal
  pesoTotalKg?: Decimal | null
  volumenTotalM3?: Decimal | null
}

/** Necesidad generada por el motor (propuesta). */
export interface NecesidadCalculada {
  idFamilia: number | null
  idLocalidad: number | null
  localidad: string | null
  idArticulo: number
  articulo: string
  categoria: string | null
  cantidad: number | string
  unidad: string | null
  fuente: 'motor' | 'manual'
  idRegla: number | null
}

/** Resumen de necesidades calculadas. */
export interface NecesidadesResumen {
  familias: number
  articulosDistintos: number
  unidades: number
}

/** Respuesta de `POST /{id}/motor-necesidades[/preview]` (propuesta). */
export interface NecesidadesPreview {
  idSolicitud: number | null
  persistido: boolean
  necesidades: NecesidadCalculada[]
  resumen: NecesidadesResumen | null
}

/** Respuesta de `POST /{id}/motor-calculo[/preview]`. */
export interface CalculoPreview {
  idSolicitud: number | null
  /** `true` cuando el cálculo se persistió (POST sin `/preview`). */
  persistido: boolean
  /** Días de asistencia del cálculo (parámetro global), si el backend lo envía. */
  diasAsistencia?: number | null
  /** Una fila por detalle de kit (transparencia). */
  calculados: CalculoDetalle[]
  /** Total por artículo (lo que se persiste; kits repetidos suman). */
  articulos: CalculoArticulo[]
  /** Necesidad por localidad y artículo (opcional, según backend). */
  localidades?: CalculoLocalidad[]
}

/** Detalle (artículo) de un kit de cálculo. */
export interface ReglaCalculoDetalle {
  idDetalleRegla?: number
  idRegla?: number
  idArticulo: number
  cantidadBaseDiaria: number
  cantidadMin: number | null
  cantidadMax: number | null
}

/** Kit del motor de cálculo (`AYUDA_HUMANITARIA_BACKEND.md` §5.4). */
export interface ReglaCalculo {
  idRegla: number
  nombreRegla: string
  criterioAplicacion: CriterioAplicacionKit
  rangoEdadMinDias: number | null
  rangoEdadMaxDias: number | null
  requiereGestante: boolean
  requiereDiscapacidad: boolean
  sexo: string | null
  /** Días de duración (null = cálculo por día). */
  diasDuracion: number | null
  redondeo: 'techo' | null
  prioridad: number
  orden: number
  activo: boolean
  detalles: ReglaCalculoDetalle[]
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
  /** Etapa de la solicitud en el motor (`null` mientras no se haya iniciado). */
  etapa: string | null
  cadena: NivelAprobacionAyuda[]
  estadoGlobal: string | null
  niveles: Record<NivelAprobacionAyuda, AprobacionNivelAyuda>
}

/** Cuerpo canónico del `PUT …/aprobacion/{nivel}` (§5.3). */
export interface AprobacionRequestAyuda {
  aprobado: boolean
  observacion?: string | null
}

/* ═══════ Motor ÚNICO de asignación por necesidades (v2.85) ═══════ */

export type AlcanceKit = 'MUNICIPAL' | 'DEPARTAMENTAL' | 'ZONA' | 'NACIONAL'
export type UnidadBaseKit = 'POR_PERSONA' | 'POR_FAMILIA'
export type CondicionKit = 'TODOS' | 'GESTANTE' | 'LACTANTE' | 'NNA_0_5' | 'NNA_6_12' | 'ADULTO_MAYOR' | 'DISCAPACIDAD' | 'SEXO_F' | 'SEXO_M'

export interface KitDetalle {
  idDetalle?: number
  idKit?: number
  idArticulo: number
  articulo?: string | null
  cantidadBase: number | string
  unidadBase: UnidadBaseKit
  condicion: CondicionKit
  unidad?: string | null
}

export interface KitGeografico {
  idKit: number
  codigo: string
  nombre: string
  alcance: AlcanceKit
  idMunicipio?: number | null
  idDepartamento?: number | null
  idZona?: number | null
  objetivo?: string | null
  activo?: boolean
  baseNormativa?: string | null
  prioridadResolucion?: number | null
  detalles: KitDetalle[]
}

export interface ParametroPrioridad {
  idParametro?: number
  clave: string
  peso: number
  descripcion?: string | null
  activo?: boolean
}

export interface AsignacionTotales {
  familias?: number
  personas?: number
  personasBase?: number
  requerido?: number | string
  asignado?: number | string
  faltante?: number | string
  coberturaPct?: number | string
  asignadoMunicipal?: number | string
  asignadoDepartamental?: number | string
  asignadoNacional?: number | string
  coberturaPctMunicipal?: number | string
  pesoKg?: number | string
  volumenM3?: number | string
  pesoTotalKg?: number | string
  volumenTotalM3?: number | string
  perfilesVulnerablesFamilias?: Record<string, number>
  perfilesVulnerablesPersonas?: Record<string, number>
  [k: string]: any
}

export interface AsignacionLinea {
  idNecesidad?: number | null
  idFamilia?: number | null
  idArticulo?: number | null
  articulo?: string | null
  localidad?: string | null
  idEdanLocalidad?: number | null
  prioridad?: number | null
  prioridadNecesidad?: number | null
  scoreVulnerabilidad?: number | null
  personasBase?: number | null
  requerido?: number | string | null
  atendidoPrevio?: number | string | null
  brecha?: number | string | null
  asignado?: number | string | null
  faltante?: number | string | null
  asignadoMunicipal?: number | string | null
  asignadoDepartamental?: number | string | null
  asignadoNacional?: number | string | null
  idAlmacen?: number | null
  almacen?: string | null
  nivelOrigen?: string | null
  estadoLinea?: string | null
  motivoFaltante?: string | null
  vulnerabilidades?: string[]
  resaltar?: boolean
  [k: string]: any
}

export interface AsignacionResultado {
  idSolicitud?: number | null
  idEventoRida?: number | null
  idPlan?: string | null
  modo?: string | null
  rida?: any
  municipio?: any
  evento?: any
  parametros?: any
  totales?: AsignacionTotales
  consolidado?: any[]
  porLocalidad?: any[]
  solicitudesApoyo?: any[]
  detalle?: AsignacionLinea[]
  familias?: any[]
  alertas?: any[]
  brechaPorNivel?: any
  estimacionLogistica?: any
  pasosOperativos?: any[]
  planVigente?: any
  persistidas?: number | null
  [k: string]: any
}

export interface PlanAsignacionResumen {
  idPlan: string
  idSolicitud?: number | null
  idEventoRida?: number | null
  modo?: string | null
  estado?: string | null
  fechaCreacion?: string | null
  totales?: AsignacionTotales
  [k: string]: any
}