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

/** Bloque de indicadores que devuelven indicadores / por-departamento / por-evento / por-municipio. */
export interface OndIndicadores {
  departamentos_con_afectacion?: number | null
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
  has_afectadas?: number | null
  has_perdidas?: number | null
  ganado_afectadas?: number | null
  ganado_perdido?: number | null
  viviendas_afectadas?: number | null
  viviendas_destruidas?: number | null
  fallecidos?: number | null
  desaparecidos?: number | null
  evacuados?: number | null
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
}

export interface OndFilaMunicipio extends OndIndicadores {
  id_edan_localidad?: number | null
  codigo_ine?: string | null
  municipio?: OndGeo | null
  departamento?: OndGeo | null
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

