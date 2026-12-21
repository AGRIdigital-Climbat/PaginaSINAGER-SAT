/* ═══════════════════════════════════════════════════════════════════
   Tipos del módulo OND (Observatorio Nacional de Desastres).
   Grupo `OND > Reportes` de la API v2 — endpoints 100 % públicos.
   Las filas KPI comparten un mismo bloque de indicadores (afectadas y
   damnificadas SIEMPRE por separado, afectadas y perdidas en columnas
   distintas — reglas del Requerimiento_Reportes FORTALECIMIENTO SINAGER).
   ═══════════════════════════════════════════════════════════════════ */

export interface OndGeo {
  id?: number | null
  codigo_ine?: string | null
  nombre?: string | null
}

export interface OndObservacionImpacto {
  id_edan?: number | null
  observaciones?: string[]
}

/** Bloque de indicadores que devuelven indicadores / por-departamento / por-evento / por-municipio. */
export interface OndIndicadores {
  departamentos_con_afectacion?: number | null
  /** MD §8.1: indicador nuevo en KPIs nacionales y filas agrupadas. */
  provincias_afectadas?: number | null
  desastre_departamental?: number | null
  emergencia_departamental?: number | null
  desastre_municipal?: number | null
  emergencia_municipal?: number | null
  evento_municipios?: number | null
  municipios?: number | null
  comunidades?: number | null
  familias_afectadas?: number | null
  familias_damnificadas?: number | null
  total_familias?: number | null
  total_poblacion_afectada?: number | null
  has_afectadas?: number | null
  has_perdidas?: number | null
  ganado_afectadas?: number | null
  ganado_perdido?: number | null
  viviendas_afectadas?: number | null
  viviendas_destruidas?: number | null
  fallecidos?: number | null
  desaparecidos?: number | null
  evacuados?: number | null
  umee_efectivos?: number | null
  focos_calor_referencia?: number | null
  porcentaje_declaratorias?: number | null
  superficie_incendios?: number | null
  observaciones_impacto?: OndObservacionImpacto[]
  /** Disponibilidad por campo (viene de reportes/afectacion resumen_nacional). */
  disponibilidad?: Record<string, OndDisponibilidadCampo>
  fecha_corte?: string | null
  fuente?: string | null
}

export interface OndFilaDepto extends OndIndicadores {
  id_departamento?: number | null
  departamento?: OndGeo | null
}

export interface OndFilaEvento extends OndIndicadores {
  id_tipo_evento?: number | null
  evento?: OndGeo | null
  /** Con `agrupar_por` distinto de tipo_evento, la fila trae `grupo`. */
  grupo?: string | null
  id?: number | null
  nombre?: string | null
  categoria?: string | null
  provincia?: OndGeo | null
  departamento?: OndGeo | null
  disponibilidad?: Record<string, OndDisponibilidadCampo>
}

export interface OndFilaMunicipio extends OndIndicadores {
  id_edan_localidad?: number | null
  codigo_ine?: string | null
  municipio?: OndGeo | null
  departamento?: OndGeo | null
  /** MD §8.4: /por-municipio incorpora la provincia en cada fila. */
  provincia?: OndGeo | null
  id_tipo_evento?: number | null
  tipo_evento?: OndGeo | null
  fecha_evento?: string | null
  fecha_registro?: string | null
  localidad?: string | null
  procedencia?: string | null
}

export interface OndSolicitudPendiente {
  id_solicitud?: number | null
  id_departamento?: number | null
  departamento_codigo_ine?: string | null
  departamento_nombre?: string | null
  id_municipio?: number | null
  municipio_codigo_ine?: string | null
  municipio_nombre?: string | null
  etapa?: string | null
  familias_damnificadas?: number | null
  comunidades?: number | null
}

export interface OndTrazabilidad {
  id_municipio?: number | null
  municipio_codigo_ine?: string | null
  municipio_nombre?: string | null
  id_departamento?: number | null
  departamento_codigo_ine?: string | null
  departamento_nombre?: string | null
  amenaza_id?: number | null
  amenaza_nombre?: string | null
  familias_registradas?: number | null
  familias_atendidas?: number | null
  porcentaje_cobertura?: number | null
}

export interface OndProyeccion {
  id_municipio?: number | null
  municipio_codigo_ine?: string | null
  municipio_nombre?: string | null
  id_departamento?: number | null
  departamento_codigo_ine?: string | null
  departamento_nombre?: string | null
  recurrencia_eventos?: number | null
  nivel_riesgo?: string | null
  trimestre?: string | null
}

export interface OndInconsistente {
  id_edan_localidad?: number | null
  motivo?: string | null
  fuente?: string | null
}

export interface OndSituacion {
  fecha_corte?: string | null
  afectacion_por_evento?: Array<{
    evento_id?: number | null
    evento_nombre?: string | null
    municipios?: number | null
    familias_afectadas?: number | null
    familias_damnificadas?: number | null
    evento?: OndGeo | null
  }>
  declaratorias?: Record<string, any>[] | null
  atenciones?: Record<string, any>[] | null
  umee_efectivos?: number | null
  focos_calor_referencia?: number | null
  fuente?: string | null
}

/**
 * Filas sin esquema publicado (declaratorias, entregas, resumen, cortes):
 * el backend responde dicts libres. Se renderizan con columnas dinámicas.
 */
export type OndFilaDinamica = Record<string, any>

export interface OndDeclaratoriaTipoCatalogo {
  id_tipo_documento?: number | null
  codigo?: string | null
  nombre?: string | null
  descripcion?: string | null
  orden?: number | null
  activo?: boolean | null
  cantidad?: number | null
}

export interface OndRespuesta<T> {
  success?: boolean
  message?: string
  data: T
  total?: number | null
  catalogo_tipos?: OndDeclaratoriaTipoCatalogo[] | null
}

/* -- Reportes de afectacion (MD ACTUALIZACION_WEB_REPORTES_AFECTACION_OND) -- */

export interface OndDisponibilidadCampo {
  estado?: 'reportado' | 'cero_reportado' | 'sin_registros' | 'no_disponible' | 'parcial' | string
  razon?: string | null
}

export interface OndModuloReporte {
  codigo: string
  nombre: string
  orden: number
  tipo: 'metadatos' | 'datos' | 'presentacion' | string
  eventos?: number[]
  descripcion?: string | null
}

export interface OndFilaAgrupada extends OndIndicadores {
  grupo?: string | null
  id?: number | null
  nombre?: string | null
  categoria?: string | null
  disponibilidad?: Record<string, OndDisponibilidadCampo>
}

export interface OndAlertaCalidad {
  codigo?: string
  modulo?: string
  campo?: string
  mensaje?: string
  detalle?: any
}

export interface OndModuloEstado {
  codigo: string
  nombre?: string
  orden?: number
  seleccionado?: boolean
  tiene_datos?: boolean
  periodo?: { desde?: string | null; hasta?: string | null } | null
}

export interface OndReporteMeta {
  titulo?: string | null
  fecha_corte?: string | null
  fuente?: string | null
  filtros_aplicados?: Record<string, any>
  periodos?: Record<string, { desde?: string | null; hasta?: string | null }>
  modulos?: OndModuloEstado[]
  /** MD §9: el orquestador devuelve el criterio de agrupación aplicado. */
  agrupar_por?: string | null
  agrupacion_principal?: string | null
}

export interface OndModuloReporteDatos {
  codigo: string
  nombre?: string
  descripcion?: string | null
  eventos?: number[]
  periodo?: { desde?: string | null; hasta?: string | null } | null
  resumen?: Record<string, any>
  por_departamento?: OndFilaDinamica[]
  por_provincia?: OndFilaDinamica[]
  por_municipio?: OndFilaDinamica[]
  por_evento?: OndFilaDinamica[]
  declaratorias?: OndFilaDinamica[]
  alertas_calidad?: OndAlertaCalidad[]
}

export interface OndReporteAfectacionData {
  meta?: OndReporteMeta
  catalogos?: Record<string, any>
  general?: Record<string, any>
  resumen_nacional?: (OndIndicadores & { disponibilidad?: Record<string, OndDisponibilidadCampo> }) | null
  por_evento?: OndFilaAgrupada[]
  por_categoria?: OndFilaAgrupada[]
  por_provincia?: OndFilaAgrupada[]
  /** MD §9/§11: agrupación elegida por `meta.agrupar_por`. */
  agrupacion_principal?: OndFilaAgrupada[]
  modulos?: Record<string, OndModuloReporteDatos>
  alertas_calidad?: OndAlertaCalidad[]
}


