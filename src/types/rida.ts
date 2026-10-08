export interface RidaCatalogoItem {
  id: number
  codigo?: string | null
  nombre: string
  activo?: boolean | null
  requiereMovilidad?: boolean | null
  descripcion?: string | null
}

export type TipoDocumento = 'CARNET' | 'CERTIFICADO'

export interface Integrante {
  idIntegrante: number
  idFamilia: number
  idIntegranteOff: string | null
  sexo: string | null
  fechaNacimiento: string | null
  numeroDocumento: string | null
  tipoDocumento: TipoDocumento | null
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
  idEventoRida: number | null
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
  nFamilias: number | null
  nIntegrantes: number | null
  nNecesidades: number | null
  fechaCreacion: string | null
  fechaModificacion: string | null
  familias: Familia[]
}

/* ═══════ EVENTO RIDA (padre) ═══════ */

export interface CatEstadoEvento {
  idEstadoEvento: number
  codigo: string
  nombre: string
}

export interface LocalidadEvento {
  idFormulario: number | null
  idEdanLocalidad: number | null
  idEdan: number | null
  idUsuario: number | null
  idEstado: number | null
  idEventoRida: number | null
  localidad: string | null
  idDepartamento: number | null
  idMunicipio: number | null
  departamentoNombre: string | null
  municipioNombre: string | null
  estadoCodigo: string | null
  estadoNombre: string | null
  nFamilias: number | null
  nIntegrantes: number | null
  nNecesidades: number | null
}

export interface EventoRida {
  idEventoRida: number
  idEdan: number | null
  idEstado: number | null
  estado: CatEstadoEvento | null
  idUsuarioHabilito: number | null
  fechaHabilitacion: string | null
  idUsuarioCerro: number | null
  fechaCierre: string | null
  anulado: boolean
  idUsuarioAnulo: number | null
  fechaAnulacion: string | null
  motivoAnulacion: string | null
  fechaCreacion: string | null
  fechaModificacion: string | null
  /** Código del RIDA padre: `<codigo_edan>-R` (v2.46.0). */
  codigo?: string | null
  codigoEdan: string | null
  fechaEvento: string | null
  horaEvento: string | null
  tipoEvento: Record<string, any> | null
  departamento: Record<string, any> | null
  provincia: Record<string, any> | null
  municipio: Record<string, any> | null
  usuarioAlcalde: Record<string, any> | null
  usuarioUgr: Record<string, any> | null
  nFamilias: number
  nIntegrantes: number
  nNecesidades: number
  localidades: LocalidadEvento[]
  numLocalidades: number
}

/**
 * Motivo por el que un evento RIDA no puede deshabilitarse.
 * `POST /api/v2/rida/evento/{id_evento_rida}/deshabilitar` documenta:
 * error 400 si el evento está CERRADO o si algún formulario ya tiene datos.
 */
export interface BloqueoDeshabilitar {
  codigo: 'anulado' | 'estado'
  texto: string
  detalle: string | null
}

/** Filtros de `GET /rida/eventos` según OpenAPI v2. */
export interface RidaEventosFiltro {
  idEstado?: number | null
  idEdan?: number | null
  idDepartamento?: number | null
  idProvincia?: number | null
  idMunicipio?: number | null
  skip?: number
  limit?: number
  /** Devuelve todos los eventos sin paginar. */
  todos?: boolean
}

/** Filtros de `GET /rida/edan-aprobados` según OpenAPI v2. */
export interface RidaEdanAprobadosFiltro {
  idEdan?: number | null
  idDepartamento?: number | null
  idProvincia?: number | null
  idMunicipio?: number | null
  skip?: number
  limit?: number
  /** Devuelve todos los EDAN sin paginar. */
  todos?: boolean
}

/**
 * Item de `GET /rida/edan-aprobados` (EDAN con estado APROBADO 3–5).
 * El OpenAPI lo declara como `dict`, pero la descripción del endpoint
 * documenta estas marcas: `rida_habilitado`, `puede_habilitar`,
 * `evento_estado_codigo`/`evento_estado_nombre`, `id_evento_rida`,
 * `fecha_habilitacion` y `fecha_cierre`.
 * Los EDAN con RIDA habilitado llegan ordenados primero.
 */
export interface RidaEdanAprobado {
  idEdan: number
  codigoEdan: string | null
  municipioNombre: string | null
  departamentoNombre: string | null
  provinciaNombre: string | null
  tipoEventoNombre: string | null
  fechaEvento: string | null
  /** Ya tiene un evento RIDA activo. */
  ridaHabilitado: boolean
  /** Aún no tiene RIDA, o su evento fue anulado. */
  puedeHabilitar: boolean
  eventoEstadoCodigo: string | null
  eventoEstadoNombre: string | null
  idEventoRida: number | null
  fechaHabilitacion: string | null
  fechaCierre: string | null
  nLocalidades: number | null
  [k: string]: any
}

export interface PersonaBusqueda {
  idIntegrante?: number | null
  idIntegranteOff?: string | null
  idFamilia?: number | null
  idEdanLocalidad?: number | null
  nombre?: string | null
  apellido?: string | null
  fechaNacimiento?: string | null
  tipoDocumento?: string | null
  numeroDocumento?: string | null
  sexo?: string | null
  esJefe?: boolean | null
  parentescoNombre?: string | null
  localidadNombre?: string | null
  municipioNombre?: string | null
  departamentoNombre?: string | null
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
  numeroDocumento?: string | null
  tipoDocumento?: TipoDocumento | null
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
  idEventoRida?: number | null
  idEstado?: number | null
  idUsuario?: number | null
  idDepartamento?: number | null
  idProvincia?: number | null
  idMunicipio?: number | null
  q?: string | null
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

/**
 * Alta de una necesidad: basta la **categoría de ayuda**. Artículo, cantidad,
 * prioridad y estado ya no se piden en el alta (se dejan de enviar); los campos
 * quedan opcionales por compatibilidad con datos y endpoints previos.
 */
export interface NecesidadCreate {
  idCategoriaAyuda: number
  idArticulo?: number | null
  cantidad?: number | string | null
  prioridad?: number | null
  estado?: boolean | null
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
