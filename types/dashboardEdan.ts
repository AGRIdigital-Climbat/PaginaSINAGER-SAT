export interface DashboardResumenTotales {
  total_edans: number
  total_localidades: number
  total_poblacion_afectada: number
  total_familias_afectadas: number
  total_familias_damnificadas: number
}

export interface PorEstado {
  estado: string
  id_estado: number
  cantidad: number
}

export interface PorTipoEvento {
  id_tipo_evento: number
  tipo_evento: string
  cantidad: number
}

export interface DashboardResumen {
  totales: DashboardResumenTotales
  por_estado: PorEstado[]
  por_tipo_evento: PorTipoEvento[]
}

export interface GeograficoRow {
  id_departamento: number
  departamento: string
  id_provincia: number
  provincia: string
  id_municipio: number
  municipio: string
  total_edans: number
  total_localidades: number
  total_poblacion_afectada: number
  total_familias_afectadas: number
  total_familias_damnificadas: number
}

export interface AgriculturaRow {
  cultivo: string
  grupo: string
  hectareas_afectadas: number
  hectareas_perdidas: number
}

export interface PecuarioRow {
  especie: string
  grupo: string
  animales_afectados: number
  animales_muertos: number
}

export interface FotoItem {
  id: number
  id_localidad: number
  localidad: string
  comunidad: string
  tipo: string
  foto: string
  latitud: number | null
  longitud: number | null
  fecha: string
}

export interface LocalidadRow {
  id_localidad: number
  id_edan: number
  nombre: string
  comunidad: string
  municipio: string
  departamento: string
  provincia: string
  tipo_localidad: string
  poblacion_afectada: number
  fecha_evento: string
}

export interface DashboardFilters {
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
  id_tipo_evento?: number | null
  id_estado?: number | null
  fecha_evento_desde?: string | null
  fecha_evento_hasta?: string | null
}
