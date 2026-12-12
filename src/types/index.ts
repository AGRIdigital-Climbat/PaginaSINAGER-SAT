export interface Departamento {
  id: number
  codigo_ine: string
  nombre: string
}

export interface Provincia {
  id: number
  codigo_ine: string
  id_departamento: number
  nombre: string
  departamento?: Departamento
}

export interface Municipio {
  id: number
  codigo_ine: string
  id_departamento: number
  id_provincia: number
  nombre: string
  departamento?: Departamento
  provincia?: Provincia
}

export interface Rol {
  id_rol: number
  nombre: string
  descripcion?: string
  jerarquia?: number
}

export interface Usuario {
  id_usuario: number
  usuario: string
  nombre: string
  celular?: string
  carnet?: string
  comunidad?: string
  correo?: string
  cargo?: string
  id_departamento?: number
  id_provincia?: number
  id_municipio?: number
  id_rol: number
  activo?: boolean
  /** Alta del usuario (campo real del backend; la tabla de administración lo ordena/muestra). */
  creado_en?: string
  departamento?: Departamento
  provincia?: Provincia
  municipio?: Municipio
  rol?: Rol
}

export interface ResumenPoblacion {
  nivel: string
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
  codigo_ine?: string | null
  nombre: string
  manzanos: number
  comunidades: number
  unidades_censales: number
  poblacion: number
  viviendas: number
  hogares?: number | null
  personas_por_hogar?: number | null
  unidades_con_hogares?: number | null
  hogares_ine?: number | null
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user_id: number
  usuario: string
  nombre: string
  id_rol?: number
  rol?: string
  celular?: string
  carnet?: string
  comunidad?: string
  cargo?: string
  correo?: string
  departamento?: { id: number; nombre: string }
  provincia?: { id: number; nombre: string }
  municipio?: { id: number; nombre: string }
  expires_at?: string | null
  expires_in?: number | null
}

export interface TipoEvento {
  id_tipo_evento: number
  nombre: string
  descripcion?: string
}

export interface TipoLocalidad {
  id_tipo_localidad: number
  nombre: string
  descripcion?: string
  orden?: number
}

export interface CultivoCatalogo {
  id?: number
  id_cultivo?: number
  nombre: string
  grupo?: string
}

export interface PecuarioCatalogo {
  id?: number
  id_pecuario_grupo?: number
  nombre: string
  grupo?: string
}

export interface GrupoEtarioCatalogo {
  id_grupo_etario: number
  codigo?: string
  nombre: string
  descripcion?: string
  orden?: number
  activo?: boolean
}

export interface GrupoVulnerableCatalogo {
  id_grupo_vulnerable: number
  codigo?: string
  nombre: string
  descripcion?: string
  orden?: number
  activo?: boolean
}

export interface Estado {
  id_estado: number
  nombre: string
  descripcion?: string
  orden?: number
}

export interface EdanLocalidadEstado {
  id_edan_localidad_estado: number
  nombre: string
  descripcion?: string
  orden?: number
}

export interface Aplicacion {
  id_aplicacion: number
  codigo: string
  nombre: string
  descripcion?: string
  activo?: boolean
}

export interface Accion {
  id_accion: number
  codigo: string
  nombre: string
}

export interface TipoDocumentoCatalogo {
  id_tipo_documento: number
  codigo: string
  nombre: string
  descripcion?: string
  orden?: number
  activo?: boolean
  requiere_versionado?: boolean
  extensiones_permitidas?: string
  tamano_maximo_bytes?: number
}

export interface Categoria {
  id_categoria: number
  nombre: string
  descripcion?: string
  orden?: number
}

export interface Reporte {
  id_reporte?: number
  id_usuario: number
  id_departamento: number
  id_provincia: number
  id_municipio: number
  comunidad: string
  fecha_evento: string
  hora_evento?: string
  fecha_reporte?: string
  id_tipo_evento: number
  coordenada_lat?: number
  coordenada_lon?: number
  fotografia?: string
  descripcion?: string
  id_estado: number
  departamento?: Departamento
  provincia?: Provincia
  municipio?: Municipio
  tipoEvento?: TipoEvento
  estado?: Estado
  categorias?: Categoria[]
  usuario?: Usuario
}

export interface ReporteResumen {
  id_reporte: number
  id_usuario: number
  id_departamento?: number
  id_provincia?: number
  id_municipio?: number
  comunidad?: string
  fecha_evento?: string
  fecha_reporte: string
  hora_evento?: string
  id_tipo_evento?: number
  coordenada_lat?: string | number | null
  coordenada_lon?: string | number | null
  fotografia?: string | null
  descripcion?: string
  id_estado?: number
  estado?: Estado
  departamento?: Departamento
  provincia?: Provincia
  municipio?: Municipio
  tipo_evento?: TipoEvento
  usuario?: Usuario
  categorias?: Categoria[]
  created_at?: string
  updated_at?: string
}

export interface ReporteFormData {
  id_departamento: number
  id_provincia: number
  id_municipio: number
  comunidad: string
  fecha_evento: string
  hora_evento: string
  id_tipo_evento: number
  coordenada_lat?: number
  coordenada_lon?: number
  descripcion?: string
  id_estado: number
  categoria_ids: number[]
  imagen?: File | null
}

export interface EdanFechaEvento {
  valor: string
}

export interface EdanItemFoto {
  idSeccion?: string
  coordenadaLat: number | null
  coordenadaLon: number | null
  fotoFile: File | null
  fotoPreview: string | null
  fotografiaServer?: string | null
}

export interface EdanGrupoEtario {
  idSeccion?: string
  rango: string
  fallecidos: number
  heridos: number
  desaparecidos: number
  observaciones: string
}

export interface EdanImpactoPoblacion extends EdanItemFoto {
  grupoEtario: string
  fallecidos: number
  heridos: number
  desaparecidos: number
  observaciones: string
}

export interface EdanNecesidadPrimeraRespuesta {
  idSeccion?: string
  busqueda: boolean
  salvamento: boolean
  evacuacion: boolean
  observaciones: string
}

export interface EdanEstablecimientoSalud extends EdanItemFoto {
  nombreEstablecimiento: string
  comunidad: string
  nivelAtencion: string
  danoParcial: boolean
  danoTotal: boolean
  medicosAfectados: number
  enfermerasAfectados: number
  otrosAfectados: number
}

export interface EdanNecesidadSalud {
  idSeccion?: string
  numeroPersonas: number
  otrasNecesidades: string
  observaciones: string
}

export interface EdanDanoVial extends EdanItemFoto {
  via: boolean
  puente: boolean
  tramo: string
  kmDano: number
  danoParcial: boolean
  danoTotal: boolean
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoInfraPublica extends EdanItemFoto {
  comunidad: string
  tipoEstructura: string
  danoParcial: boolean
  danoTotal: boolean
  observaciones: string
}

export interface EdanServicioBasicoDetalle extends EdanItemFoto {
  tipo: string
  danoParcial: boolean
  danoTotal: boolean
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoUnidadEducativa extends EdanItemFoto {
  nombreEstablecimiento: string
  comunidad: string
  danoParcial: boolean
  danoTotal: boolean
  suspensionClases: boolean
  perdidaMaterial: boolean
  funcionaAlbergue: boolean
  estudiantes: number
  profesores: number
  administrativos: number
  observaciones: string
}

export interface EdanDanoVivienda extends EdanItemFoto {
  comunidad: string
  danoParcial: number
  danoTotal: number
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoAgricultura extends EdanItemFoto {
  tipoCultivo: string
  idCultivo?: number
  hectareasAfectadas: number
  hectareasPerdidas: number
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoPecuario extends EdanItemFoto {
  especie: string
  idEspecie?: number
  raza: string
  animalesAfectados: number
  animalesMuertos: number
  necesidadesInmediatas: string
}

export interface EdanInfraProductiva extends EdanItemFoto {
  tipo: string
  danoParcial: number
  danoTotal: number
}

export interface EdanGrupoVulnerable {
  idSeccion?: string
  idGrupoVulnerableCatalogo: number | null
  nombreGrupo?: string
  mujeres: number
  hombres: number
  total: number
  apoyoPsicologico: boolean | null
  reposicionDocumentos: boolean | null
  observaciones: string
}

export interface EdanNecesidadHumanitaria {
  idSeccion?: string
  alimentos: boolean
  refugioVivienda: boolean
  ropaCama: boolean
  articulosHigiene: boolean
  articulosCocina: boolean
  prendasVestir: boolean
  herramientas: boolean
  almacenamientoAgua: boolean
  banos: boolean
  obsAlimentos: string
  obsRefugioVivienda: string
  obsRopaCama: string
  obsArticulosHigiene: string
  obsArticulosCocina: string
  obsPrendasVestir: string
  obsHerramientas: string
  obsAlmacenamientoAgua: string
  obsBanos: string
}

export interface EdanResponsable {
  nombre: string
  cargo: string
  fono: string
  correo: string
}

export interface EdanLocalidad {
  idLocal?: string
  idLocalidad?: number
  idEdan?: number | null
  idUsuario?: number | null
  idEdanLocalidadEstado: number | null
  sincronizado?: boolean
  pendienteEliminacion?: boolean
  pendienteActualizacion?: boolean
  fechaModificacion?: string | null
  // v2.92 fuerza mayor (edición admin sobre localidad)
  edicionFuerzaMayor?: boolean
  edicion_fuerza_mayor?: boolean
  idUsuarioEditorFuerzaMayor?: number | null
  id_usuario_editor_fuerza_mayor?: number | null
  fechaEdicionFuerzaMayor?: string | null
  fecha_edicion_fuerza_mayor?: string | null
  camposEditadosFuerzaMayor?: string | null
  campos_editados_fuerza_mayor?: string | null
  tipoLocalidad: string
  nombre: string
  idTipoLocalidad: number | null
  idTipoEvento: number | null
  idDepartamento: number | null
  idProvincia: number | null
  idMunicipio: number | null
  departamentoNombre?: string
  provinciaNombre?: string
  municipioNombre?: string
  fechaLlenado: string
  fechaEvento: string
  horaEvento: string
  totalPoblacionAfectada: number
  totalFamiliasAfectadas: number
  totalFamiliasDamnificadas: number
  nombreAlcalde?: string
  fonoAlcalde?: string
  tipoEventoNombre?: string
  responsable?: EdanResponsable
  impPoblacion: boolean
  impSalud: boolean
  impInfraestructura: boolean
  impServicios: boolean
  impEducacion: boolean
  impVivienda: boolean
  impAgropecuario: boolean
  impProteccion: boolean
  impNecesidades: boolean
  impactoPoblacion: EdanImpactoPoblacion[]
  necesidadPrimeraRespuesta?: EdanNecesidadPrimeraRespuesta
  establecimientosSalud: EdanEstablecimientoSalud[]
  necesidadSalud?: EdanNecesidadSalud
  danosViales: EdanDanoVial[]
  danosInfraPublica: EdanDanoInfraPublica[]
  serviciosBasicos: EdanServicioBasicoDetalle[]
  unidadesEducativas: EdanDanoUnidadEducativa[]
  danosVivienda: EdanDanoVivienda[]
  danosAgricultura: EdanDanoAgricultura[]
  danosPecuarios: EdanDanoPecuario[]
  infraProductiva: EdanInfraProductiva[]
  proteccion: EdanGrupoVulnerable[]
  necesidadHumanitaria?: EdanNecesidadHumanitaria
}

export interface Edan {
  idEdan?: number
  id_edan?: number
  idLocal: string | null
  fechaModificacion: string | null
  codigoEdan: string | null
  idUsuarioUgr: number | null
  idUsuarioAlcalde: number | null
  id_usuario?: number
  idDepartamento: number | null
  idProvincia: number | null
  idMunicipio: number | null
  departamentoNombre: string | null
  provinciaNombre: string | null
  municipioNombre: string | null
  nombreAlcalde?: string
  fonoAlcalde?: string
  fechaLlenado: string | null
  fechaEvento: string | null
  horaEvento: string | null
  localidadesAfectadas?: number
  totalPoblacionAfectada: number
  totalFamiliasAfectadas: number
  totalFamiliasDamnificadas: number
  idTipoEvento: number | null
  tipoEventoNombre: string | null
  localidades: EdanLocalidad[]
  impactoPoblacion?: EdanImpactoPoblacion
  necesidadPrimeraRespuesta?: EdanNecesidadPrimeraRespuesta
  establecimientosSalud?: EdanEstablecimientoSalud[]
  necesidadSalud?: EdanNecesidadSalud
  danosViales?: EdanDanoVial[]
  danosInfraPublica?: EdanDanoInfraPublica[]
  serviciosBasicos?: any
  unidadesEducativas?: EdanDanoUnidadEducativa[]
  afectacionEducativa?: { estudiantes?: number; profesores?: number; administrativos?: number; totalAfectados?: number }
  danosVivienda?: EdanDanoVivienda[]
  danosAgricultura?: EdanDanoAgricultura[]
  danosPecuarios?: EdanDanoPecuario[]
  proteccion?: { vulnerables?: Record<string, number>; mujeres?: number; hombres?: number; total?: number }
  necesidadHumanitaria?: EdanNecesidadHumanitaria
  comunidadesAfectadas?: Array<{ nombreComunidad?: string }>
  responsable: EdanResponsable
  idEstado: number
  estado: string | Estado
  pendienteEliminacion: boolean
  pendienteActualizacion: boolean
  departamento?: Departamento
  provincia?: Provincia
  municipio?: Municipio
  tipoEvento?: TipoEvento
  estadoObj?: Estado
  usuario?: Usuario
}

export interface EdanFormData {
  id_departamento: number
  id_provincia: number
  id_municipio: number
  id_tipo_localidad: number
  localidad: string
  fecha_llenado: string
  fecha_evento: string
  hora_evento: string
  total_poblacion_afectada: number
  total_familias_afectadas: number
  total_familias_damnificadas: number
  id_tipo_evento: number
  tipo_evento_nombre: string
  nombreAlcalde?: string
  fonoAlcalde?: string
  fechaLlenado?: string
  fechaEvento?: string
  horaEvento?: string
  localidadesAfectadas?: number
  totalPoblacionAfectada?: number
  totalFamiliasAfectadas?: number
  totalFamiliasDamnificadas?: number
  idTipoEvento?: number
  impactoPoblacion?: any
  necesidadPrimeraRespuesta?: any
  establecimientosSalud?: any[]
  necesidadSalud?: any
  danosViales?: any[]
  danosInfraPublica?: any[]
  serviciosBasicos?: any
  unidadesEducativas?: any[]
  afectacionEducativa?: any
  danosVivienda?: any[]
  danosAgricultura?: any[]
  danosPecuarios?: any[]
  infraProductiva?: any[]
  proteccion?: any
  necesidadHumanitaria?: any
  comunidadesAfectadas?: any[]
  impacto_poblacion: EdanImpactoPoblacion[]
  necesidad_primera_respuesta: EdanNecesidadPrimeraRespuesta
  establecimientos_salud: EdanEstablecimientoSalud[]
  necesidad_salud: EdanNecesidadSalud
  danos_viales: EdanDanoVial[]
  danos_infra_publica: EdanDanoInfraPublica[]
  servicios_basicos: EdanServicioBasicoDetalle[]
  unidades_educativas: EdanDanoUnidadEducativa[]
  danos_vivienda: EdanDanoVivienda[]
  danos_agricultura: EdanDanoAgricultura[]
  danos_pecuarios: EdanDanoPecuario[]
  infra_productiva: EdanInfraProductiva[]
  grupos_vulnerables: EdanGrupoVulnerable[]
  necesidad_humanitaria: EdanNecesidadHumanitaria
  responsable: EdanResponsable
  id_estado: number
  imp_poblacion: boolean
  imp_salud: boolean
  imp_infraestructura: boolean
  imp_servicios: boolean
  imp_educacion: boolean
  imp_vivienda: boolean
  imp_agropecuario: boolean
  imp_proteccion: boolean
  imp_necesidades: boolean
}

export type ReporteEstadoFiltro = 'todos' | 'pendiente' | 'revision' | 'aprobado' | 'cerrado' | 'rechazado'

export interface AuthState {
  token: string | null
  userId: number | null
  usuario: string | null
  nombre: string | null
  idRol: number | null
  rol: string | null
  celular: string | null
  carnet: string | null
  comunidad: string | null
  idDepartamento: number | null
  departamentoNombre: string | null
  idProvincia: number | null
  provinciaNombre: string | null
  idMunicipio: number | null
  municipioNombre: string | null
  isAuthenticated: boolean
}
