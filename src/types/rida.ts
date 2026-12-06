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
  /**
   * Clave de idempotencia/sync (v2.68). Tipo UUID, inmutable; la genera el
   * cliente una sola vez al crear el registro y nunca se regenera.
   */
  uuidIntegrante: string | null
  /** UUID de la familia dueña (vínculo preferido para resolver `id_familia`). */
  uuidFamilia: string | null
  /** Código visible/compat: se conserva en la UI, ya no garantiza unicidad. */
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
  /** Clave de idempotencia/sync (v2.68); UUID inmutable generado por el cliente. */
  uuidUbicacion: string | null
  /** Código visible/compat (se conserva en la UI). */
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
  /** Clave de idempotencia/sync (v2.68); UUID inmutable generado por el cliente. */
  uuidFamilia: string | null
  /** Código visible/compat: se conserva en la UI, ya no garantiza unicidad. */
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
  /** UUID sync (v2.68): identidad idempotente del alta; se genera una sola vez. */
  uuidFamilia?: string | null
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
  /** UUID sync (v2.68): identidad idempotente del alta; se genera una sola vez. */
  uuidIntegrante?: string | null
  idIntegranteOff?: string | null
  idFamilia?: number | null
  /** Vínculo con la familia en un payload de sync (preferido `uuidFamilia`). */
  uuidFamilia?: string | null
  idFamiliaOff?: string | null
}

export interface UbicacionFamiliaCreate {
  coordenadaLat?: number | null
  coordenadaLon?: number | null
  idCatTipoAlbergue?: number | null
  idFamilia?: number | null
  /** UUID sync (v2.68): identidad idempotente del alta; se genera una sola vez. */
  uuidUbicacion?: string | null
  idUbicacionOff?: string | null
  /** Vínculo con la familia en un payload de sync (preferido `uuidFamilia`). */
  uuidFamilia?: string | null
  idFamiliaOff?: string | null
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
  volumenUnitarioM3?: string | null
  activo: boolean
}

export interface Necesidad {
  idNecesidad: number
  idFamilia: number | null
  /** UUID sync (v2.68): identidad idempotente del registro. */
  uuidNecesidad: string | null
  /** UUID de la familia dueña (vínculo preferido del sync). */
  uuidFamilia: string | null
  idFormulario: number
  /** Código visible/compat (se conserva en la UI). */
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
  /** Origen del registro: `manual` (alta en UI) o `motor` (motor de cálculo). */
  fuente?: string | null
  idRegla?: number | null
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
  /** UUID sync (v2.68): identidad idempotente del alta; se genera una sola vez. */
  uuidNecesidad?: string | null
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

/* ═══════════════════════════════════════════════════════════════════
   SYNC BATCH — §3.1 `POST /rida/empadronamiento/sync` y
   §3.2 `POST /rida/necesidades/sync`
   (rida_empadronamiento_offline_uuid_web.md).
   Lote que **nunca falla completo**: cada ítem se resuelve por
   `uuid_*` (preferido) o `*_off` (compat) y se reporta por separado.
   ═══════════════════════════════════════════════════════════════════ */

/**
 * Cuerpo del batch de empadronamiento. El servidor procesa en orden
 * **formularios → familias → integrantes → ubicaciones**.
 * El formulario se resuelve por `id_edan_localidad` (único, online).
 */
export interface EmpadronamientoSyncIn {
  formularios?: Array<Pick<FormularioRidaCreate, 'idEdanLocalidad' | 'idEdan' | 'idEstado'>>
  familias?: FamiliaCreate[]
  integrantes?: IntegranteCreate[]
  ubicaciones?: UbicacionFamiliaCreate[]
}

/** Ítem aplicado del batch: incluye `data` y el mapeo uuid/off → id del servidor. */
export interface SyncItemAplicado {
  aplicado: boolean
  data?: Record<string, any> | null
  uuidFamilia?: string | null
  idFamilia?: number | null
  uuidIntegrante?: string | null
  idIntegrante?: number | null
  uuidUbicacion?: string | null
  idUbicacionFamilia?: number | null
  [k: string]: any
}

/** Ítem rechazado: `aplicado` siempre false; el resto del lote sigue. */
export interface SyncError {
  tipo: string
  id?: string | number | null
  aplicado: false
  detalle?: string | null
  [k: string]: any
}

/** `data` de `POST /rida/empadronamiento/sync`. */
export interface EmpadronamientoSyncResultado {
  formularios: SyncItemAplicado[]
  familias: SyncItemAplicado[]
  integrantes: SyncItemAplicado[]
  ubicaciones: SyncItemAplicado[]
  errores: SyncError[]
}

/** Fila del lote de necesidades (§3.2). Familia por uuid → off → id. */
export interface NecesidadSyncItem {
  uuidNecesidad?: string | null
  idNecesidadOff?: string | null
  idFamilia?: number | null
  uuidFamilia?: string | null
  idFamiliaOff?: string | null
  idArticulo?: number | null
  idCategoriaAyuda?: number | null
  cantidad?: number | string | null
  prioridad?: number | null
  estado?: boolean | null
}

export interface NecesidadSyncIn {
  necesidades: NecesidadSyncItem[]
}

export interface NecesidadSyncItemResultado {
  uuidNecesidad?: string | null
  idNecesidadOff?: string | null
  idNecesidad?: number | null
  aplicado: boolean
  operacion?: 'CREATE' | 'UPDATE'
}

export interface NecesidadSyncError {
  uuidNecesidad?: string | null
  idNecesidadOff?: string | null
  error?: string | null
  aplicado: false
}

/** `data` de `POST /rida/necesidades/sync`. */
export interface NecesidadSyncResultado {
  necesidades: NecesidadSyncItemResultado[]
  errores: NecesidadSyncError[]
}

/* ═══════════════════════════════════════════════════════════════════
   Reporte consolidado del evento RIDA — `GET /rida/evento/reporte`
   (también `GET /rida/evento/{identificador}/reporte`).
   Espejo camelCase de los schemas `EventoReporteResponse` y amigos del
   OpenAPI v2. ═══════════════════════════════════════════════════════ */

export interface ReporteUsuario {
  idUsuario: number
  nombre: string | null
  usuario: string | null
}

export interface ReportePoblacionDeclarada {
  poblacionAfectada: number | null
  familiasAfectadas: number | null
  familiasDamnificadas: number | null
}

export interface ReportePromMinMax {
  promedio: number
  minimo: number
  maximo: number
}

export interface ReporteGrupoEtario {
  grupo: string
  nombre: string
  orden: number
  total: number
  m: number
  f: number
}

export interface ReporteCapacidadDetalle {
  total: number
  porTipo: { nombre?: string | null; total?: number }[]
}

export interface ReporteCapacidadesGrupo {
  grupo: string
  nombre: string
  orden: number
  gestantes: number
  lactantes: number
  discapacidad: ReporteCapacidadDetalle
  enfermedad: ReporteCapacidadDetalle
}

export interface ReporteNecesidadCategoria {
  categoria?: string | null
  categoriaNombre?: string | null
  familias?: number
  total?: number
  [k: string]: any
}

export interface ReporteNecesidadFamilia {
  idFamilia: number
  idFormulario: number | null
  integrantes: number
  nNecesidades: number
  porCategoria: ReporteNecesidadCategoria[]
}

export interface ReporteNecesidadesTotales {
  total: number
  completadas: number
  pendientes: number
}

/** Las 3 secciones del reporte: idénticas para `resumen` y cada `formulario`. */
export interface ReporteSeccion {
  familias: number
  integrantes: number
  integrantesPorFamilia: ReportePromMinMax
  poblacionPorGrupoEtario: ReporteGrupoEtario[]
  capacidadesEspecialesPorGrupoEtario: ReporteCapacidadesGrupo[]
  necesidadesPorFamilia: ReporteNecesidadFamilia[]
  necesidades: ReporteNecesidadesTotales
}

export interface ReporteLocalidad {
  idEdanLocalidad: number | null
  idTipoLocalidad: number | null
  localidad: string | null
  tipoLocalidad: string | null
  estadoLocalidad: string | null
}

export interface ReporteEvento {
  idEventoRida: number
  codigo: string | null
  estado: { idEstadoEvento?: number; codigo?: string; nombre?: string } | null
  fechaHabilitacion: string | null
  fechaCierre: string | null
  fechaCreacion: string | null
}

export interface ReporteEdan {
  idEdan: number
  codigoEdan: string | null
  procedencia: string | null
  fechaEvento: string | null
  horaEvento: string | null
  fechaLlenado: string | null
  tipoEvento: { id?: number; nombre?: string } | null
  departamento: { id?: number; nombre?: string } | null
  provincia: { id?: number; nombre?: string } | null
  municipio: { id?: number; nombre?: string } | null
  levantaron: ReporteUsuario[]
  ugr: ReporteUsuario | null
  alcalde: ReporteUsuario | null
  poblacionDeclarada: ReportePoblacionDeclarada
  nLocalidades: number
}

export interface ReporteFormulario extends ReporteSeccion {
  idEdanLocalidad: number | null
  idTipoLocalidad: number | null
  localidad: ReporteLocalidad | null
  idFormulario: number | null
  estadoFormulario: { idEstado?: number; codigo?: string; nombre?: string } | null
  fechaCreacion: string | null
  levantadoPor: ReporteUsuario | null
}

/** `data` de GET /rida/evento/reporte. */
export interface EventoReporte {
  evento: ReporteEvento
  edan: ReporteEdan
  resumen: ReporteSeccion
  formularios: ReporteFormulario[]
}

/** Una persona del padrón: `data.localidades[].personas[]` de GET /rida/evento/{id}/integrantes. */
export interface IntegrantePersona {
  numeroDocumento: string | null
  tipoDocumento: string | null
  nombre: string | null
  apellido: string | null
  nombreCompleto: string | null
  sexo: string | null
  sexoNombre: string | null
  fechaNacimiento: string | null
  edad: number | null
  grupoEtario: string | null
  grupoEtarioNombre: string | null
  idParentesco: number | null
  parentescoNombre: string | null
  esJefe: boolean
  idDiscapacidad: number | null
  discapacidadNombre: string | null
  idEnfermedad: number | null
  enfermedadNombre: string | null
  gestanteSemanas: number | null
  lactanteMeses: number | null
}

export interface IntegrantesLocalidad {
  idEdanLocalidad: number | null
  idTipoLocalidad: number | null
  tipoLocalidad: string | null
  localidad: string | null
  estadoLocalidad: string | null
  idFormulario: number | null
  familias: number
  integrantes: number
  personas: IntegrantePersona[]
}

export interface IntegrantesResumen {
  nLocalidades: number
  familias: number
  integrantes: number
  masculino: number
  femenino: number
  sinSexo: number
  porGrupoEtario: ReporteGrupoEtario[]
  conDiscapacidad: number
  conEnfermedad: number
  gestantes: number
  lactantes: number
}

/** `data` de GET /rida/evento/{identificador}/integrantes (id o código). */
export interface EventoIntegrantes {
  evento: ReporteEvento
  edan: ReporteEdan
  resumen: IntegrantesResumen
  localidades: IntegrantesLocalidad[]
}
