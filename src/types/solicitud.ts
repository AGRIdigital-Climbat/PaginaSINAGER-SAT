/**
 * Contrato de `/api/v2/rida/solicitudes/*`.
 * Los nombres siguen la convención del proyecto: el backend responde en
 * snake_case y el servicio aplica `toCamelCase`, por eso aquí van en camelCase.
 */

/** Catálogo de modalidades (4 activas): Ayuda Humanitaria, Respuesta Rápida
 *  UMEE, Rehabilitación-Insumos y Rehabilitación-Reconstrucción. */
export interface SolicitudModalidad {
  idModalidad: number
  nombre: string
  descripcion: string | null
  activo: boolean | null
}

/** Catálogo de etapas del flujo (17 registros). */
export interface SolicitudEtapa {
  idEtapa: number
  codigo: string
  nombre: string
  orden: number
  activo: boolean | null
}

/** Requisito (paso) del checklist de una modalidad. */
export interface SolicitudRequisito {
  idRequisito: number
  idModalidad: number
  orden: number
  nombrePaso: string
  idTipoDocumento: number | null
  instancia: number
  esDocumento: boolean | null
  esHitoAprobacion: boolean | null
  activo: boolean | null
}

/** Requisito + estado de cumplimiento en una solicitud concreta. */
export interface SolicitudRequisitoEstado extends SolicitudRequisito {
  completado: boolean
  idSolicitudDocumento: number | null
  idDocumento: number | null
  fechaSubida: string | null
  valido: boolean | null
  observacionesDoc: string | null
}

export interface Solicitud {
  idSolicitud: number
  /** El backend v2.4x+ liga la solicitud al evento RIDA (una por municipio),
   *  no al formulario. */
  idEventoRida: number
  idModalidad: number
  nombreModalidad: string | null
  /** Etapa actual del flujo (v2.60.0): ENVIADA, EN_APROBACION, APROBADA… */
  etapa: string
  codigoEdan: string | null
  eventoCodigo: string | null
  idMunicipio: number | null
  nombreMunicipio: string | null
  idDepartamento: number | null
  nombreDepartamento: string | null
  fechaInicio: string | null
  /** Cadena de aprobación derivada que devuelve el listado (fase 2, v2.45+). */
  aprobaciones?: AprobacionNivelDerivada[] | null
  estadoGlobal?: string | null
  observaciones: string | null
  fechaCierre: string | null
  idUsuarioCrea: number | null
  /** @deprecated El backend ya no expone `id_formulario`; se conserva opcional
   *  para no romper vistas heredadas. Resolver vía el evento si se necesita. */
  idFormulario?: number | null
}

/** Fila de `solicitud_documento` con el requisito y el archivo físico. */
export interface SolicitudDocumento {
  idSolicitudDocumento: number | null
  idDocumento: number | null
  idRequisito: number | null
  nombreDocumento: string | null
  fechaDocumento: string | null
  observaciones: string | null
  fechaSubida: string | null
  valido: boolean | null
  nombreArchivo: string | null
  rutaArchivo: string | null
  requisito?: { idRequisito: number; nombrePaso: string; orden: number } | null
  documento?: { idDocumento: number; nombre: string; ruta: string | null } | null
}

export interface SolicitudBitacora {
  idBitacora: number
  idSolicitud: number
  pasoOrden: number
  pasoNombre: string | null
  accion: string | null
  estadoResultante: string | null
  observaciones: string | null
  idUsuario: number | null
  fecha: string | null
}

/**
 * Niveles canónicos de la cadena de visaciones (v2.60.0), en orden estricto:
 * `validacion → viceministro → dgea → revision_articulos → suministro →
 * despacho → entrega`. El backend publica en `cat-cadena-aprobacion` quién
 * visa cada nivel.
 */
export type NivelAprobacionSolicitud =
  | 'validacion'
  | 'viceministro'
  | 'dgea'
  | 'revision_articulos'
  | 'suministro'
  | 'despacho'
  | 'entrega'

/** Fila del catálogo de niveles de `GET /rida/solicitudes/cat-cadena-aprobacion`. */
export interface NivelCatalogoAprobacion {
  codigo: NivelAprobacionSolicitud
  label: string
  /** Roles que pueden visar el nivel. */
  roles: number[]
  /** Nombres legibles de esos roles (el backend los publica). */
  nomRoles?: string[]
  alcance: string
  /** Posición en la cadena canónica. */
  orden: number
}

/**
 * Configuración de las cadenas de aprobación (`APROBACIONES_RIDA.md` §2.1):
 * catálogo + cadena por defecto + cadenas por `idModalidad`. Aporta el
 * backend; sin ella el cliente usa la semilla de 5 niveles.
 */
export interface CadenasAprobacion {
  niveles: NivelCatalogoAprobacion[]
  /** Cadena aplicable cuando la modalidad no tiene cadena propia. */
  defecto: NivelAprobacionSolicitud[]
  /** Claves del objeto convertido a camelCase: `por_modalidad` → `porModalidad`. */
  porModalidad: Record<string, NivelAprobacionSolicitud[]>
}

export interface SolicitudCreate {
  idEventoRida: number
  idModalidad: number
  observaciones?: string | null
}

export interface SolicitudUpdate {
  idModalidad?: number | null
  observaciones?: string | null
}

/** Estado real de un nivel según la máquina del backend (§3). */
export type EstadoNivelAprobacion = 'aprobado' | 'pendiente' | 'observado' | 'espera_correccion'

/**
 * Entrada de `aprobaciones` en `GET /rida/solicitudes/{id}/aprobacion` (§6).
 *
 * `NivelAprobacionSolicitudResponse`: además del estado, el backend publica
 * `orden`/`roles`/`alcance` y los permisos ya calculados con el token
 * (`puedeAprobar`, `puedeDevolver`, `esMio`). El frontend **no** debe deducir
 * el turno de `estadoGlobal`. Los campos de permiso son opcionales porque la
 * cadena derivada del listado (`AprobacionNivelDerivada`) no los trae.
 */
export interface AprobacionNivel {
  nivel?: NivelAprobacionSolicitud
  /** Posición en la cadena canónica. */
  orden?: number
  estado: EstadoNivelAprobacion
  /** Motivo de la devolución (sólo en `observado`). */
  observacion: string | null
  /** Usuario que visó el nivel. */
  por: number | null
  fecha: string | null
  /** Roles que pueden visar el nivel (v2.59.0). */
  roles?: number[]
  /** Nombres legibles de esos roles (v2.59.0). */
  nomRoles?: string[]
  alcance?: string
  /** El rol/alcance del token puede aprobar este nivel ahora. */
  puedeAprobar?: boolean
  /** El rol/alcance del token puede devolver este nivel ahora. */
  puedeDevolver?: boolean
  /** El nivel corresponde al rol del token. */
  esMio?: boolean
}

/**
 * Eslabón resumido que el listado incluye por solicitud (`Solicitud.aprobaciones`,
 * fase 2, v2.45+). Trae el estado real de cada nivel de la cadena sin pedir la
 * máquina por fila; para `puede_aprobar`/`puede_devolver` usar
 * `GET /rida/solicitudes/{id}/aprobacion`.
 */
export interface AprobacionNivelDerivada {
  nivel: NivelAprobacionSolicitud
  estado: EstadoNivelAprobacion
  observacion: string | null
  por: number | null
  fecha: string | null
}

/**
 * Máquina de aprobaciones de una solicitud (`APROBACIONES_RIDA.md` §6):
 * cadena resuelta + `estado_global` + estado real de cada nivel. `null` en
 * `aprobaciones` para niveles de la cadena sin fila.
 *
 * `AprobacionesSolicitudResponse` (v2.59.0) incluye además `etapa` y
 * `miNivel` (nivel que le toca al token, o `null`), y cada nivel trae sus
 * permisos. Es auto-suficiente: la vista no necesita el catálogo.
 */
export interface AprobacionSolicitud {
  idSolicitud: number | null
  idModalidad: number | null
  /** Etapa de la solicitud en el momento de la consulta. */
  etapa?: string
  cadena: NivelAprobacionSolicitud[]
  estadoGlobal: string | null
  /** Nivel que le corresponde al rol/alcance del token, o `null`. */
  miNivel?: NivelAprobacionSolicitud | null
  aprobaciones: Partial<Record<NivelAprobacionSolicitud, AprobacionNivel>>
}

/** Cuerpo canónico del `PUT …/aprobacion/{nivel}` (§6). */
export interface AprobacionRequest {
  aprobado: boolean
  observacion?: string | null
  /** Informe de validación (obligatorio en el nivel `validacion`). */
  archivo?: File | null
  nombreDocumento?: string | null
  fechaDocumento?: string | null
}

export interface TransicionRequest {
  observaciones?: string | null
  /** Motivo de la devolución (shim `observar`). */
  motivo?: string | null
}

/** Filtros de `GET /rida/solicitudes`. El alcance por rol lo añade el store. */
export interface SolicitudesFiltro {
  idModalidad?: number | null
  etapa?: string | null
  idDepartamento?: number | null
  idMunicipio?: number | null
  /** El backend v2.4x+ filtra por evento, no por formulario. */
  idEventoRida?: number | null
  /** @deprecated Reemplazado por `idEventoRida`. */
  idFormulario?: number | null
  q?: string | null
  skip?: number
  limit?: number
  todos?: boolean
}
/* ═══════════════ Necesidades y consolidación ═══════════════
 * Las necesidades vienen de RIDA (`/rida/necesidades/*`); el backend todavía no
 * expone la validación por necesidad ni el consolidado, así que la vista
 * nacional se agrega en el cliente.
 */

/** Fila consolidada por artículo (vista nacional). */
export interface ConsolidadoArticulo {
  idArticulo: number
  codigo: string | null
  articulo: string
  unidadDeMedida: string | null
  categoria: string | null
  /** Familias con al menos una necesidad de este artículo. */
  familias: number
  /** Suma de cantidades de todas las necesidades del artículo. */
  cantidadTotal: number
  /** solicitudes del alcance que aportan este artículo. */
  solicitudes: number
  /** Suma por unidad, para mostrar varias unidades sin sumar distintas. */
  porUnidad: { unidad: string; cantidad: number }[]
}

export interface ConsolidadoResumen {
  articulos: number
  familias: number
  solicitudes: number
  municipios: number
  /** Unidades detectadas en las necesidades consolidadas. */
  unidades: string[]
}

/** Filtros del consolidado. El alcance por rol lo añade el store. */
export interface ConsolidadoFiltro {
  idDepartamento?: number | null
  idProvincia?: number | null
  idMunicipio?: number | null
  idModalidad?: number | null
  etapa?: string | null
  /** Tope de solicitudes a consolidar para no saturar la API. */
  maxSolicitudes?: number
}
