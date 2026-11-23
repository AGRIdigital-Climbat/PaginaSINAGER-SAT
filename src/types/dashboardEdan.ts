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

/** Fila aplanada de una localidad (toda la base de datos en una sola tabla). */
export interface LocalidadPlana {
  id: number | string
  idEdan: number | string
  uuid: string
  localidad: string
  tipoLocalidad: string
  departamento: string
  codigoIneDepartamento: string
  provincia: string
  codigoIneProvincia: string
  municipio: string
  codigoIneMunicipio: string
  tipoEvento: string
  fechaEvento: string
  fechaLlenado: string
  estado: string
  usuario: string
  poblacion: number
  familiasAfectadas: number
  familiasDamnificadas: number
  items: number
  fotos: number
  saludEstablecimientos: number
  viasKm: number
  infraPublica: number
  educacion: number
  serviciosBasicos: number
  viviendasParcial: number
  viviendasTotal: number
  hectareasAfectadas: number
  hectareasPerdidas: number
  animalesAfectados: number
  animalesMuertos: number
  infraProductiva: number
  gruposVulnerables: number
  grupPoblacion: boolean
  grupSalud: boolean
  grupInfraestructura: boolean
  grupServicios: boolean
  grupEducacion: boolean
  grupVivienda: boolean
  grupAgropecuario: boolean
  grupProteccion: boolean
  grupNecesidades: boolean
  impPoblacion: boolean
  impSalud: boolean
  impVias: boolean
  impInfraPublica: boolean
  impServicios: boolean
  impEducacion: boolean
  impVivienda: boolean
  impAgricultura: boolean
  impPecuario: boolean
  impInfraProductiva: boolean
  impProteccion: boolean
  impPrimeraRespuesta: boolean
  impNecesidadSalud: boolean
  impNecesidadHumanitaria: boolean
  primeraRespuesta: string
  necesidadSalud: string
  necesidadHumanitaria: string
}

export interface SeccionRow {
  key: string
  label: string
  color: string
  localidades: number
  items: number
  fotos: number
}

/** Documento comprimido v2 de una localidad (secciones, ubicación y estado). */
export interface LocalidadDocumento {
  idEdanLocalidad?: number | null
  idEdan?: number | null
  idLocal?: string | null
  /** `uuid_edan_localidad` (clave estable v2); en `filtrar` solo llega `id_local`, se completa desde `/formularios/estados`. */
  uuidEdanLocalidad?: string | null
  /** Nodo `grupos` (9 `grup_*` derivados) — fuente fresca de los flags de grupo. */
  grupos?: Record<string, boolean> | null
  idUsuario?: number | null
  esHuerfana?: boolean
  localidad?: string | null
  fechaEvento?: string | null
  fechaLlenado?: string | null
  idTipoEvento?: number | null
  tipoEvento?: { id?: number; nombre?: string } | null
  estadoLocalidad?: string | { nombre?: string } | null
  estado?: string | { nombre?: string } | null
  departamento?: { id?: number; id_departamento?: number; nombre?: string; codigoIne?: string; codigo_ine?: string } | null
  provincia?: { id?: number; id_provincia?: number; nombre?: string; codigoIne?: string; codigo_ine?: string } | null
  municipio?: { id?: number; id_municipio?: number; id_departamento?: number; nombre?: string; codigoIne?: string; codigo_ine?: string } | null
  tipoLocalidad?: { id?: number; nombre?: string; descripcion?: string } | null
  usuario?: { idUsuario?: number; usuario?: string; nombre?: string; cargo?: string } | null
  totalPoblacionAfectada?: number
  totalFamiliasAfectadas?: number
  totalFamiliasDamnificadas?: number
  pendienteActualizacion?: boolean
  pendienteEliminacion?: boolean
  impImpactoPoblacion?: boolean
  impSaludEstablecimientos?: boolean
  impDanosViales?: boolean
  impDanosInfraPublica?: boolean
  impServiciosBasicos?: boolean
  impUnidadesEducativas?: boolean
  impDanosVivienda?: boolean
  impDanosAgricultura?: boolean
  impDanosPecuarios?: boolean
  impInfraProductiva?: boolean
  impPrimeraRespuesta?: boolean
  impNecesidadSalud?: boolean
  impNecesidadHumanitaria?: boolean
  impactoPoblacion?: any[]
  establecimientosSalud?: any[]
  danosViales?: any[]
  danosInfraPublica?: any[]
  serviciosBasicos?: any[]
  unidadesEducativas?: any[]
  danosVivienda?: any[]
  danosAgricultura?: any[]
  danosPecuarios?: any[]
  infraProductiva?: any[]
  proteccion?: any[]
  necesidadPrimeraRespuesta?: any
  necesidadSalud?: any
  necesidadHumanitaria?: any
  [key: string]: any
}
