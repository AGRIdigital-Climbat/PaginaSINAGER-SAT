export interface RidaCatalogoItem {
  id: number
  codigo?: string | null
  nombre: string
  activo?: boolean | null
}

export interface Integrante {
  idIntegrante: number
  idFamilia: number
  idIntegranteOff: string | null
  sexo: string | null
  fechaNacimiento: string | null
  numeroCi: string | null
  idParentesco: number | null
  parentescoNombre: string | null
  esJefe: boolean | null
  gestanteSemanas: number | null
  lactanteMeses: number | null
  idDiscapacidad: number | null
  discapacidadNombre: string | null
  idEnfermedad: number | null
  enfermedadNombre: string | null
  telefono: string | null
  nombre: string | null
  apellido: string | null
  fechaCreacion: string | null
  fechaModificacion: string | null
}

export interface UbicacionFamilia {
  idUbicacionFamilia: number
  idUbicacionOff: string | null
  coordenadaLat: number | null
  coordenadaLon: number | null
  idFamilia: number
  idCatTipoAlbergue: number | null
  tipoAlbergueNombre: string | null
  fechaCreacion: string | null
  fechaModificacion: string | null
}

export interface Familia {
  idFamilia: number
  idFamiliaOff: string | null
  idFormulario: number
  idEdanLocalidad: number | null
  idUbicacionFamilia: number | null
  idNecesidad: number | null
  observacion: string | null
  localidadNombre: string | null
  idMunicipio: number | null
  idDepartamento: number | null
  fechaCreacion: string | null
  fechaModificacion: string | null
  integrantes: Integrante[]
  ubicaciones: UbicacionFamilia[]
}

export interface FormularioRida {
  idFormulario: number
  idEdanLocalidad: number | null
  idEdan: number | null
  idUsuario: number | null
  idEstado: number | null
  localidadNombre: string | null
  idMunicipio: number | null
  idDepartamento: number | null
  municipioNombre: string | null
  departamentoNombre: string | null
  codigoEdan: string | null
  edanIdEstado: number | null
  estadoCodigo: string | null
  estadoNombre: string | null
  fechaCreacion: string | null
  fechaModificacion: string | null
  familias: Familia[]
}

/* ═══════ Payloads (camelCase; el servicio convierte a snake_case) ═══════ */

export interface FormularioRidaCreate {
  idEdanLocalidad: number
  idEdan?: number | null
  idEstado?: number | null
}

export interface FormularioRidaUpdate {
  idEdan?: number | null
  idEstado?: number | null
}

export interface FamiliaCreate {
  idFamiliaOff?: string | null
  idEdanLocalidad?: number | null
  idNecesidad?: number | null
  observacion?: string | null
  idFormulario?: number | null
}

export interface IntegranteCreate {
  nombre: string
  apellido: string
  numeroCi?: string | null
  sexo?: string | null
  fechaNacimiento?: string | null
  telefono?: string | null
  idParentesco?: number | null
  esJefe?: boolean | null
  gestanteSemanas?: number | null
  lactanteMeses?: number | null
  idDiscapacidad?: number | null
  idEnfermedad?: number | null
  idIntegranteOff?: string | null
  idFamilia?: number | null
}

export interface UbicacionFamiliaCreate {
  coordenadaLat?: number | null
  coordenadaLon?: number | null
  idCatTipoAlbergue?: number | null
  idFamilia?: number | null
  idUbicacionOff?: string | null
}

export interface RidaFormulariosFiltro {
  idEdan?: number | null
  idEdanLocalidad?: number | null
  idEstado?: number | null
  idUsuario?: number | null
  idDepartamento?: number | null
  idMunicipio?: number | null
  skip?: number
  limit?: number
}

/* ═══════ NECESIDADES ═══════ */

export interface RidaCategoriaAyuda {
  idCategoriaAyuda: number
  codigo: string
  nombre: string
  descripcion: string | null
  activo: boolean
  nArticulos?: number
}

export interface RidaArticulo {
  idArticulo: number
  idCategoriaAyuda: number
  categoriaNombre: string | null
  codigo: string
  nombre: string
  unidadDeMedida: string | null
  pesoUnitarioKg: string | null
  costoReferenciaBs: string | null
  activo: boolean
}

export interface Necesidad {
  idNecesidad: number
  idFamilia: number | null
  idFormulario: number
  idNecesidadOff: string | null
  idArticulo: number
  articuloNombre: string | null
  articuloCodigo: string | null
  idCategoriaAyuda: number
  categoriaNombre: string | null
  unidadDeMedida: string | null
  cantidad: string
  prioridad: number
  estado: boolean
  fechaCreacion: string | null
  fechaModificacion: string | null
}

export interface NecesidadCreate {
  idArticulo: number
  idCategoriaAyuda: number
  cantidad: number | string
  prioridad?: number
  estado?: boolean
  idFamilia?: number | null
  idFormulario?: number | null
  idNecesidadOff?: string | null
}

export interface NecesidadUpdate {
  idArticulo?: number | null
  idCategoriaAyuda?: number | null
  cantidad?: number | string | null
  prioridad?: number | null
  estado?: boolean | null
  idFamilia?: number | null
}
