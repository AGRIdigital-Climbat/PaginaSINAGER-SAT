/* ═══════════════════════════════════════════════════════════════════
   DTOs del módulo SIN-B — derivados de https://api.climbat.net/openapi.v2.json
   (grupo /api/v2/sinb/*, /api/v2/ndvi/*, /api/v2/shared/*, /api/v2/auth).
   Muchos GET vienen sin schema en el spec → tipos flexibles (index signature).
   ═══════════════════════════════════════════════════════════════════ */

/* ── Territorio / shared ── */
export interface Departamento { id: number; nombre: string; codigo?: string }
export interface Provincia { id: number; nombre: string; id_departamento?: number }
export interface Municipio { id: number; nombre: string; id_provincia?: number; id_departamento?: number }
export interface Comunidad {
  id: number
  nombre: string
  codigo_ine?: string
  id_municipio?: number
  lat?: number | null
  lon?: number | null
  [k: string]: any
}

/* ── Catálogo biocultural (cadena de 5 niveles) ── */
export interface BaseCat {
  id: string
  codigo?: string
  nombre: string
  descripcion?: string | null
  estado?: 'ACTIVO' | 'INACTIVO' | 'ELIMINADO'
  creado_en?: string
  actualizado_en?: string
  [k: string]: any
}
export interface Grupo extends BaseCat {}
export interface IndicadorNatural extends BaseCat {
  nombre_cientifico?: string | null
  taxon?: string | null
  fotografia_url?: string | null
  version_catalogo?: string | null
}
export interface Caracteristica extends BaseCat {
  fk_id_indicador_natural?: string
  unidad_medida?: string | null
}
export interface Comportamiento extends BaseCat {
  fk_id_caracteristica?: string
  fk_id_indicador_natural?: string
}
export interface Significado extends BaseCat {
  fk_id_comportamiento?: string
  severidad?: number | null
}
export interface ZonaGeografica extends BaseCat {}
export interface CampoPronostico extends BaseCat {}
export interface Escenario extends BaseCat {
  probabilidad?: number | null
  es_seleccionado?: boolean
}
export interface DimensionRecomendacion extends BaseCat {}
export interface CategoriaComportamiento extends BaseCat {}

/* ── Evidencias de campo (galería de bioindicadores) ── */
export type Presencia = 'PRESENTE' | 'AUSENTE' | 'NO_OBSERVADO'

/* ── Pronóstico ── */
export interface PronosticoEstacional {
  id?: string | number
  codigo?: string
  pronostico_libre?: string
  tipo_registro?: 'INDIVIDUAL' | 'COLECTIVO'
  confianza_largo?: string | number | null
  confianza_puntaje?: number | null
  periodo_inicio?: string
  periodo_fin?: string
  emitido_por?: number | null
  fecha_emision?: string
  fk_id_municipio?: number | null
  codigo_comunidad?: string | null
  escenarios?: Escenario[]
  observadores?: PronosticoObservador[]
  [k: string]: any
}

export interface PronosticoTemporal {
  id?: string | number
  codigo?: string
  pronostico_libre?: string
  periodo_inicio?: string
  periodo_fin?: string
  confianza_corto?: string | number | null
  emitido_por?: number | null
  fecha_emision?: string
  fk_id_municipio?: number | null
  codigo_comunidad?: string | null
  observadores?: PronosticoObservador[]
  [k: string]: any
}

export interface PronosticoObservador {
  fk_id_usuario?: number
  id_usuario?: number
  nombre?: string
  confianza_inicial?: 'ALTA' | 'MEDIA' | 'BAJA'
  peso?: number
  [k: string]: any
}

export interface Aviso {
  id?: string | number
  codigo?: string
  texto_libre?: string
  confianza_corto?: string | number | null
  vigencia_inicio?: string
  vigencia_fin?: string
  estado?: 'ACTIVO' | 'VENCIDO' | 'VERIFICADO' | 'RECHAZADO'
  resultado_verificacion?: 'CUMPLIO' | 'NO_CUMPLIO' | 'SIN_DATOS' | null
  geom?: any
  fk_id_municipio?: number | null
  codigo_comunidad?: string | null
  fecha_emision?: string
  [k: string]: any
}

export interface PronosticoDigital {
  id?: string | number
  id_municipio?: number
  municipio?: string
  fecha?: string
  fuente?: string
  variable?: string
  horizonte_min?: number | null
  valor?: number | null
  raw?: any
  [k: string]: any
}

/* ── Validación / índice ── */
export type EstadoCalificacion = 'EN_VERIFICACION' | 'USABLE' | 'REVISAR'

export interface VerificacionPendiente {
  id_pronostico?: string | number
  tipo?: 'ESTACIONAL' | 'TEMPORAL' | 'AVISO'
  codigo?: string
  indicador?: string
  periodo_inicio?: string
  periodo_fin?: string
  se_verifica_el?: string
  estado?: string
  confianza?: string | number | null
  observadores?: number | string[]
  [k: string]: any
}

export interface VerificacionResultado {
  id_pronostico?: string | number
  valor_pronosticado?: any
  valor_observado?: any
  acerto?: boolean
  resultado?: 'CUMPLIO' | 'NO_CUMPLIO' | 'SIN_DATOS'
  calificacion?: EstadoCalificacion
  es_autoevaluada?: boolean
  [k: string]: any
}

export interface ObservadorIndice {
  id?: string | number
  fk_id_usuario?: number
  nombre?: string
  tipo?: 'LARGO' | 'CORTO'
  n_emitidos?: number
  n_cumplidos?: number
  acertividad?: number | null
  indice?: number | null
  [k: string]: any
}

/* ── Recomendaciones ── */
export interface RecomendacionLocal {
  id?: string | number
  texto?: string
  recomendacion?: string
  fk_id_dimension?: string | number | null
  dimension?: string
  fk_id_municipio?: number | null
  codigo_comunidad?: string | null
  fecha?: string
  [k: string]: any
}

/* ── Galería / bioindicadores ── */
export interface Evidencia {
  id?: string | number
  tipo?: 'FOTO' | 'AUDIO' | 'VIDEO'
  descripcion?: string | null
  clave_almacenamiento?: string
  fecha_foto?: string | null
  fk_id_indicador_natural?: string | null
  [k: string]: any
}

/* ── NDVI ── */
export interface NdviAlerta {
  codigo_comunidad?: string
  comunidad?: string
  fecha?: string
  valor?: number | null
  estado?: string
  [k: string]: any
}
export interface NdviEstadisticas {
  promedio?: number | null
  minimo?: number | null
  maximo?: number | null
  comunidades?: number
  alertas?: number
  [k: string]: any
}

/* ── Respuestas genéricas ── */
export interface Envolvente<T> {
  success: boolean
  message?: string
  data: T
  total?: number | null
}

/* ── Panel ── */
export interface PanelKpis {
  evidencias: number
  recomendaciones: number
  pronosticosEstacionales: number
  pronosticosTemporales: number
  avisosActivos: number
  comunidades: number
  ndviPromedio: number | null
}
