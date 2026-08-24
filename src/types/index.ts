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
  jerarquia: number
}

export interface Usuario {
  id_usuario: number
  usuario: string
  nombre: string
  celular?: string
  carnet?: string
  comunidad?: string
  id_departamento?: number
  id_provincia?: number
  id_municipio?: number
  id_rol: number
  activo?: boolean
  departamento?: Departamento
  provincia?: Provincia
  municipio?: Municipio
  rol?: Rol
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
  departamento?: { id: number; nombre: string }
  provincia?: { id: number; nombre: string }
  municipio?: { id: number; nombre: string }
}

export interface TipoEvento {
  id_tipo_evento: number
  nombre: string
  descripcion?: string
}

export interface Estado {
  id_estado: number
  nombre: string
  descripcion?: string
  orden?: number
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

export interface EdanImpactoPoblacion {
  grupoEtario: string
  fallecidos: number
  heridos: number
  desaparecidos: number
  observaciones: string
}

export interface EdanNecesidadPrimeraRespuesta {
  busqueda: boolean
  salvamento: boolean
  evacuacion: boolean
  observaciones: string
}

export interface EdanEstablecimientoSalud {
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
  botiquines: boolean
  atencionInmediata: number
  otrasNecesidades: string
  observaciones: string
}

export interface EdanDanoVial {
  viaPuente: string
  tramo: string
  danoParcial: boolean
  danoTotal: boolean
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoInfraPublica {
  comunidad: string
  tipoEstructura: string
  danoParcial: boolean
  danoTotal: boolean
  observaciones: string
}

export interface EdanDanoServicioBasico {
  luzElectrica: boolean
  aguaPotable: boolean
  alcantarillado: boolean
  gasDomiciliario: boolean
  telecomunicaciones: boolean
  danoParcial: boolean
  danoTotal: boolean
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoUnidadEducativa {
  nombreEstablecimiento: string
  comunidad: string
  danoParcial: boolean
  danoTotal: boolean
  suspensionClases: boolean
  perdidaMaterial: boolean
  funcionaAlbergue: boolean
}

export interface EdanAfectacionEducativa {
  estudiantes: number
  profesores: number
  administrativos: number
  totalAfectados: number
  observaciones: string
}

export interface EdanDanoVivienda {
  comunidad: string
  danoParcial: number
  danoTotal: number
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoAgricultura {
  tipoCultivo: string
  hectareasAfectadas: number
  hectareasPerdidas: number
  necesidadesInmediatas: string
  observaciones: string
}

export interface EdanDanoPecuario {
  especie: string
  raza: string
  animalesAfectados: number
  animalesMuertos: number
  necesidadesInmediatas: string
}

export interface EdanInfraProductiva {
  tipo: string
  danoParcial: boolean
  danoTotal: boolean
}

export interface EdanVulnerables {
  ninos: number
  adolescentes: number
  mujeresLactantes: number
  mujeresEmbarazadas: number
  adultosMayores: number
  personasDiscapacidad: number
  personasEnfermedad: number
}

export interface EdanProteccion {
  vulnerables: EdanVulnerables
  mujeres: number
  hombres: number
  total: number
  necesidades: string
  apoyoPsicosocial: string
  reposicionDocumentos: boolean
  observaciones: string
}

export interface EdanNecesidadHumanitaria {
  alimentos: boolean
  refugioVivienda: boolean
  ropaCama: boolean
  articulosHigiene: boolean
  articulosCocina: boolean
  prendasVestir: boolean
  herramientas: boolean
  almacenamientoAgua: boolean
  banos: boolean
  observaciones: string
}

export interface EdanComunidadImpactos {
  poblacion: boolean
  salud: boolean
  infraestructura: boolean
  servicios: boolean
  educacion: boolean
  vivienda: boolean
  agropecuario: boolean
  proteccion: boolean
  necesidades: boolean
}

export interface EdanComunidadAfectada {
  nombreComunidad: string
  impactos: EdanComunidadImpactos
}

export interface EdanResponsable {
  nombre: string
  cargo: string
  fono: string
  correo: string
}

export interface Edan {
  id_edan?: number
  id_usuario: number
  id_departamento: number
  id_provincia: number
  id_municipio: number
  nombreAlcalde: string
  fonoAlcalde: string
  fechaLlenado: string
  fechaEvento: string
  horaEvento: string
  localidadesAfectadas: number
  totalPoblacionAfectada: number
  totalFamiliasAfectadas: number
  totalFamiliasDamnificadas: number
  idTipoEvento: number
  impactoPoblacion: EdanImpactoPoblacion
  necesidadPrimeraRespuesta: EdanNecesidadPrimeraRespuesta
  establecimientosSalud: EdanEstablecimientoSalud[]
  necesidadSalud: EdanNecesidadSalud
  danosViales: EdanDanoVial[]
  danosInfraPublica: EdanDanoInfraPublica[]
  serviciosBasicos: EdanDanoServicioBasico
  unidadesEducativas: EdanDanoUnidadEducativa[]
  afectacionEducativa: EdanAfectacionEducativa
  danosVivienda: EdanDanoVivienda[]
  danosAgricultura: EdanDanoAgricultura[]
  danosPecuarios: EdanDanoPecuario[]
  infraProductiva: EdanInfraProductiva[]
  proteccion: EdanProteccion
  necesidadHumanitaria: EdanNecesidadHumanitaria
  comunidadesAfectadas: EdanComunidadAfectada[]
  responsable: EdanResponsable
  id_estado: number
  departamento?: Departamento
  provincia?: Provincia
  municipio?: Municipio
  tipoEvento?: TipoEvento
  estado?: Estado
  usuario?: Usuario
}

export interface EdanFormData {
  id_departamento: number
  id_provincia: number
  id_municipio: number
  nombreAlcalde: string
  fonoAlcalde: string
  fechaLlenado: string
  fechaEvento: string
  horaEvento: string
  localidadesAfectadas: number
  totalPoblacionAfectada: number
  totalFamiliasAfectadas: number
  totalFamiliasDamnificadas: number
  idTipoEvento: number
  impactoPoblacion: EdanImpactoPoblacion
  necesidadPrimeraRespuesta: EdanNecesidadPrimeraRespuesta
  establecimientosSalud: EdanEstablecimientoSalud[]
  necesidadSalud: EdanNecesidadSalud
  danosViales: EdanDanoVial[]
  danosInfraPublica: EdanDanoInfraPublica[]
  serviciosBasicos: EdanDanoServicioBasico
  unidadesEducativas: EdanDanoUnidadEducativa[]
  afectacionEducativa: EdanAfectacionEducativa
  danosVivienda: EdanDanoVivienda[]
  danosAgricultura: EdanDanoAgricultura[]
  danosPecuarios: EdanDanoPecuario[]
  infraProductiva: EdanInfraProductiva[]
  proteccion: EdanProteccion
  necesidadHumanitaria: EdanNecesidadHumanitaria
  comunidadesAfectadas: EdanComunidadAfectada[]
  responsable: EdanResponsable
  id_estado: number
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
