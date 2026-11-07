import type {
  AprobacionNivel,
  AprobacionNivelDerivada,
  AprobacionSolicitud,
  NivelAprobacionSolicitud,
  NivelCatalogoAprobacion,
  Solicitud,
  SolicitudRequisito
} from '../types/solicitud'

/* ═══════════════ Origen de los requisitos ═══════════════
 * Regla de negocio: todos los documentos de la solicitud se generan desde el
 * llenado del formulario EDAN (fotogramas/fotografías incluidos). El único
 * documento que se carga aquí es la nota de solicitud.
 * ═════════════════════════════════════════════════════════ */

/** Único requisito que se carga desde SINAGER-SAT: la nota de solicitud. */
export function esRequisitoNotaSolicitud(
  req: Pick<SolicitudRequisito, 'nombrePaso' | 'esDocumento'> | null | undefined
): boolean {
  if (!req || req.esDocumento === false) return false
  const nombre = (req.nombrePaso || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return /nota\s+(de\s+)?solicitud/.test(nombre) || /^nota\b/.test(nombre)
}

/** Los demás requisitos documentales se resuelven con lo capturado en EDAN. */
export function requisitoVieneDeEdan(
  req: Pick<SolicitudRequisito, 'nombrePaso' | 'esDocumento'> | null | undefined
): boolean {
  if (!req || req.esDocumento === false) return false
  return !esRequisitoNotaSolicitud(req)
}

/* ═══════════════ Roles ═══════════════ */

export const ROL_ADMIN = 1
export const ROL_ADMIN_SUPERVISOR = 2
export const ROL_VIDECI_REGIONAL = 3
export const ROL_UGR_SECTORES = 4
export const ROL_DGR = 5
export const ROL_UGR_MUNICIPIO = 6
export const ROL_RESPONSABLE_LOCAL = 7
export const ROL_ALCALDE = 8
export const ROL_VIDECI_DEPARTAMENTAL = 9

/** Consultation: rol 2 entra como supervisor de solo lectura. */
export const ROLES_CONSULTA_SOLICITUDES = [1, 2, 3, 5, 6, 7, 8, 9]
/** Crear solicitudes, editarlas en BORRADOR y cargar requisitos. */
export const ROLES_GESTION_SOLICITUDES = [6, 7, 8]
/** Revisión institucional previa a las aprobaciones. */
export const ROLES_REVISION_SOLICITUDES = [3, 9]

export function puedeVerSolicitudes(idRol: number | null | undefined): boolean {
  return idRol != null && ROLES_CONSULTA_SOLICITUDES.includes(idRol)
}

export function puedeGestionarSolicitudes(idRol: number | null | undefined): boolean {
  return idRol != null && ROLES_GESTION_SOLICITUDES.includes(idRol)
}

export function puedeRevisarSolicitud(idRol: number | null | undefined): boolean {
  return idRol != null && ROLES_REVISION_SOLICITUDES.includes(idRol)
}

/* ═══════════════ Niveles de aprobación ═══════════════ */

export type AlcanceNivel = 'municipio' | 'departamento' | 'nacional'

export interface NivelDef {
  key: NivelAprobacionSolicitud
  label: string
  /** Roles que pueden visar el nivel. El backend los publica (v2.59.0). */
  roles: number[]
  alcance: AlcanceNivel
  /** Nombres legibles de los roles, si el backend los trae. */
  nomRoles: string[]
}

/** Orden estricto de la cadena de visaciones (v2.59.0). */
export const ORDEN_NIVELES: NivelAprobacionSolicitud[] = [
  'enviado',
  'validacion',
  'aprobado',
  'despacho',
  'entregado'
]

const NIVELES_SET = new Set<string>(ORDEN_NIVELES)

function esNivelConocido(v: string): v is NivelAprobacionSolicitud {
  return NIVELES_SET.has(v)
}

/**
 * Catálogo semilla: fallback mientras el backend no responda. Los `roles` son
 * una aproximación posicional; el catálogo real (`cat-cadena-aprobacion`) los
 * sobreescribe vía `setCatalogoNiveles` y es la fuente de verdad.
 *
 * **No es la cadena de cada solicitud.** La cadena se resuelve en el backend
 * por modalidad de ayuda y puede ser más corta (`APROBACIONES_RIDA.md` §2.1).
 */
export const CATALOGO_NIVELES: NivelDef[] = [
  { key: 'enviado', label: 'Enviado', roles: [ROL_UGR_SECTORES, ROL_UGR_MUNICIPIO], alcance: 'municipio', nomRoles: [] },
  { key: 'validacion', label: 'Validación', roles: [ROL_ALCALDE], alcance: 'municipio', nomRoles: [] },
  { key: 'aprobado', label: 'Aprobado', roles: [ROL_DGR], alcance: 'departamento', nomRoles: [] },
  { key: 'despacho', label: 'Despacho', roles: [ROL_VIDECI_DEPARTAMENTAL], alcance: 'departamento', nomRoles: [] },
  { key: 'entregado', label: 'Entregado', roles: [ROL_VIDECI_REGIONAL], alcance: 'nacional', nomRoles: [] }
]

/** Cadena con la que arranca toda solicitud mientras no haya configuración. */
export const CADENA_POR_DEFECTO: NivelAprobacionSolicitud[] = CATALOGO_NIVELES.map((n) => n.key)

/** @deprecated Nombre histórico: es el catálogo semilla, no la cadena activa. */
export const NIVELES_APROBACION: NivelDef[] = CATALOGO_NIVELES

function indexarCatalogo(lista: NivelDef[]): Record<NivelAprobacionSolicitud, NivelDef> {
  const base = CATALOGO_NIVELES.reduce(
    (acc, n) => ({ ...acc, [n.key]: n }),
    {} as Record<NivelAprobacionSolicitud, NivelDef>
  )
  for (const n of lista) {
    if (esNivelConocido(n.key)) base[n.key] = n
  }
  return base
}

/** Catálogo vivo: la semilla, reemplazada por el del backend al cargarlo. */
let catalogoVivo: Record<NivelAprobacionSolicitud, NivelDef> = indexarCatalogo(CATALOGO_NIVELES)

function nivelDef(key: NivelAprobacionSolicitud): NivelDef {
  return catalogoVivo[key] ?? CATALOGO_NIVELES.find((n) => n.key === key)!
}

function normalizarAlcance(valor: unknown, porDefecto: AlcanceNivel): AlcanceNivel {
  const v = String(valor ?? '').toLowerCase()
  if (v.includes('municip')) return 'municipio'
  if (v.includes('depart') || v.includes('gobern')) return 'departamento'
  if (v.includes('nacion') || v.includes('pais') || v.includes('país')) return 'nacional'
  return porDefecto
}

/**
 * Fija el catálogo de niveles que publica el backend
 * (`GET /rida/solicitudes/cat-cadena-aprobacion` → `niveles`). Es la fuente de
 * verdad de roles/alcance/label: el frontend no los replica. Con `null`/vacío
 * vuelve a la semilla.
 */
export function setCatalogoNiveles(niveles?: NivelCatalogoAprobacion[] | null): void {
  if (!Array.isArray(niveles) || !niveles.length) {
    catalogoVivo = indexarCatalogo(CATALOGO_NIVELES)
    return
  }
  const lista = niveles.map((n): NivelDef => {
    const key = String(n.codigo ?? '').toLowerCase() as NivelAprobacionSolicitud
    const semilla = CATALOGO_NIVELES.find((s) => s.key === key) ?? CATALOGO_NIVELES[0]
    return {
      key: esNivelConocido(key) ? key : semilla.key,
      label: n.label || semilla.label,
      roles: Array.isArray(n.roles) && n.roles.length ? n.roles : semilla.roles,
      alcance: normalizarAlcance(n.alcance, semilla.alcance),
      nomRoles: Array.isArray(n.nomRoles) ? n.nomRoles : []
    }
  })
  catalogoVivo = indexarCatalogo(lista)
}

/** Roles (numéricos) que visan un nivel, según el catálogo vigente. */
export function rolesDeNivel(key: NivelAprobacionSolicitud): number[] {
  return nivelDef(key).roles
}

/** Nombres legibles de los roles que visan un nivel, si el backend los trae. */
export function nomRolesDeNivel(key: NivelAprobacionSolicitud): string[] {
  return nivelDef(key).nomRoles
}

export function etiquetaNivel(key: string): string {
  return esNivelConocido(key) ? nivelDef(key).label : key
}

/**
 * Una cadena de aprobación resuelta: subconjunto ordenado de los 5 niveles
 * canónicos. El orden es el que trae el backend (es el mismo que usa para
 * calcular `estado_global`), no se reordena aquí.
 */
export type CadenaAprobacion = NivelAprobacionSolicitud[]

/**
 * Normaliza la cadena que venga del backend: descarta códigos desconocidos,
 * elimina duplicados preservando el orden y, si no queda ninguno válido,
 * devuelve la semilla. Acepta `undefined`/`null` (→ semilla).
 */
export function normalizarCadena(cadena: unknown): CadenaAprobacion {
  const fuente = Array.isArray(cadena) ? cadena : []
  const vista = new Set<NivelAprobacionSolicitud>()
  const salida: CadenaAprobacion = []
  for (const crudo of fuente) {
    const k = String(crudo ?? '').trim().toLowerCase()
    if (!esNivelConocido(k) || vista.has(k)) continue
    vista.add(k)
    salida.push(k)
  }
  return salida.length ? salida : [...CADENA_POR_DEFECTO]
}

/**
 * Estado de un nivel: con la máquina real del backend (`observado` /
 * `espera_correccion`, §3) o derivado de la cadena del listado (`aprobado` /
 * `pendiente`). La secuencia es estricta (v2.59.0): sólo el primer nivel no
 * aprobado es accionable.
 */
export type EstadoNivelClave = 'aprobado' | 'pendiente' | 'observado' | 'espera_correccion'

export interface EstadoNivel {
  key: NivelAprobacionSolicitud
  label: string
  alcance: AlcanceNivel
  /** Posición dentro de la cadena activa (0 = primer nivel). */
  indice: number
  aprobado: boolean
  estado: EstadoNivelClave
  fecha: string | null
  /** Motivo de la devolución (sólo con la máquina real, en `observado`). */
  observacion: string | null
  /** El rol del usuario corresponde a este nivel. */
  esSuNivel: boolean
  /** El nivel puede aprobarse ahora (flag del servidor o derivado estricto). */
  puedeActuar: boolean
  /** El nivel puede devolverse ahora (lleva al anterior a observado). */
  puedeDevolver: boolean
}

/**
 * Índice `nivel → estado` desde la cadena derivada del listado
 * (`Solicitud.aprobaciones`, array, fase 2 v2.45+). Aporta `observado` /
 * `espera_correccion` en los listados sin pedir la máquina por fila.
 */
function indexarDerivadas(
  filas: AprobacionNivelDerivada[] | null | undefined
): Partial<Record<NivelAprobacionSolicitud, AprobacionNivel>> {
  const salida: Partial<Record<NivelAprobacionSolicitud, AprobacionNivel>> = {}
  for (const fila of filas ?? []) {
    const nivel = String(fila?.nivel ?? '').toLowerCase()
    if (!esNivelConocido(nivel)) continue
    salida[nivel] = {
      estado: fila.estado,
      observacion: fila.observacion ?? null,
      por: fila.por ?? null,
      fecha: fila.fecha ?? null
    }
  }
  return salida
}

/**
 * Etapa que exige cada nivel para poder aprobarse (v2.59.0): `enviado`/
 * `validacion`/`aprobado` en `EN_APROBACION`, `despacho` en `AUTORIZADA` y
 * `entregado` en `DESPACHADA`. Aprobar acopla el motor con la etapa.
 */
export const ETAPA_POR_NIVEL: Record<NivelAprobacionSolicitud, string> = {
  enviado: 'EN_APROBACION',
  validacion: 'EN_APROBACION',
  aprobado: 'EN_APROBACION',
  despacho: 'AUTORIZADA',
  entregado: 'DESPACHADA'
}

/**
 * Estado de cada nivel de la **cadena activa** de la solicitud.
 *
 * `cadena` la resuelve el backend por modalidad de ayuda
 * (`GET /rida/solicitudes/cat-cadena-aprobacion`, o `data.cadena` de `reales`).
 * Si no llega, se usa la semilla de 5 niveles.
 *
 * `reales` es la máquina del backend (`GET /rida/solicitudes/{id}/aprobacion`
 * o la respuesta del PUT): es auto-suficiente y trae, por nivel, `estado`,
 * `observacion`, `roles`, `alcance` y los permisos ya calculados
 * (`puedeAprobar`/`puedeDevolver`/`esMio`). En los listados no hay `reales`,
 * pero el backend manda la cadena derivada en `Solicitud.aprobaciones`, que se
 * usa como estado. Sin ninguna de las dos, se deriva con la **secuencia
 * estricta** (v2.59.0): sólo el primer nivel no aprobado es accionable.
 */
export function estadoNiveles(
  s: Solicitud | null | undefined,
  idRol: number | null | undefined,
  etapa?: string | null,
  cadena?: unknown,
  reales?: AprobacionSolicitud | null
): EstadoNivel[] {
  const etapaAct = String(etapa ?? s?.etapa ?? '').toUpperCase()
  const pasos = normalizarCadena(reales?.cadena?.length ? reales.cadena : cadena)
  const derivadas = indexarDerivadas((s as any)?.aprobaciones)
  const filas = pasos.map((key, indice): EstadoNivel => {
    const def = nivelDef(key)
    const real = reales?.aprobaciones?.[key] ?? derivadas[key] ?? null
    const estado: EstadoNivelClave = real?.estado ?? 'pendiente'
    const roles = reales?.aprobaciones?.[key]?.roles?.length ? reales.aprobaciones[key]!.roles! : def.roles
    const esSuNivel = reales?.aprobaciones?.[key]?.esMio ?? (idRol != null && roles.includes(idRol))
    return {
      key,
      label: def.label,
      alcance: def.alcance,
      indice,
      aprobado: estado === 'aprobado',
      estado,
      fecha: real?.fecha ?? null,
      observacion: real?.observacion ?? null,
      esSuNivel,
      puedeActuar: false,
      puedeDevolver: false
    }
  })

  // Secuencia estricta: con la máquina del backend se usan sus permisos; sin
  // ella sólo el primer nivel no aprobado, en la etapa que ese nivel exige, es
  // accionable por su rol. Devolver exige que el nivel anterior esté aprobado.
  const primerPendiente = filas.findIndex((n) => !n.aprobado)
  filas.forEach((n, i) => {
    const real = reales?.aprobaciones?.[n.key] ?? null
    if (reales && real && (real.puedeAprobar != null || real.puedeDevolver != null)) {
      n.puedeActuar = real.puedeAprobar === true
      n.puedeDevolver = real.puedeDevolver === true
      return
    }
    const etapaOk = etapaAct === ETAPA_POR_NIVEL[n.key]
    const turno = etapaOk && n.esSuNivel && i === primerPendiente
    n.puedeActuar = turno && (n.estado === 'pendiente' || n.estado === 'observado')
    n.puedeDevolver = turno && i > 0 && filas[i - 1].aprobado === true
  })
  return filas
}

/**
 * Nivel de la cadena que le corresponde al rol, o `null` cuando el rol no
 * participa en ninguna visación o su nivel no está en la cadena activa. Los
 * roles salen del catálogo del backend (o de la semilla como fallback).
 */
export function nivelDeRol(
  idRol: number | null | undefined,
  cadena?: unknown
): NivelAprobacionSolicitud | null {
  if (idRol == null) return null
  return normalizarCadena(cadena).find((k) => nivelDef(k).roles.includes(idRol)) ?? null
}

/**
 * ¿La solicitud espera la decisión del rol? Con la máquina del backend basta
 * con que algún nivel marque `esMio` + `puedeAprobar`. Sin ella se deriva por
 * la secuencia estricta (primer nivel no aprobado, en su etapa, del rol), apto
 * para recorrer listados sin llamadas de red.
 */
export function esMiTurno(
  s: Solicitud | null | undefined,
  idRol: number | null | undefined,
  cadena?: unknown,
  reales?: AprobacionSolicitud | null
): boolean {
  if (!s) return false
  if (reales) {
    return Object.values(reales.aprobaciones).some((a) => a?.esMio === true && a?.puedeAprobar === true)
  }
  return estadoNiveles(s, idRol, undefined, cadena, null).some((n) => n.esSuNivel && n.puedeActuar)
}

/**
 * `estado_global` derivado en el cliente (APROBACIONES_RIDA.md §4, regla 3)
 * sobre los resultados de `estadoNiveles`.
 *
 * Es **sólo un resumen de texto** (el primer nivel no aprobado), no indica
 * "quién puede actuar": con cadena no estricta hay varios a la vez.
 * Como los flags no guardan `observado`, sólo puede producir
 * `pendiente_{nivel}` y `aprobado`. Con la máquina real del backend este
 * cálculo se sustituye por `estado_global` de `GET …/aprobacion`.
 */
export function estadoGlobalAprobacion(niveles: EstadoNivel[]): string {
  if (!niveles.length) return `pendiente_${CADENA_POR_DEFECTO[0]}`
  if (niveles.every((n) => n.aprobado)) return 'aprobado'
  return `pendiente_${niveles.find((n) => !n.aprobado)?.key ?? CADENA_POR_DEFECTO[0]}`
}

/* ═══════════════ Etapas ═══════════════ */

export type TonoEtapa = 'neutral' | 'info' | 'warning' | 'success' | 'danger'

export const ETIQUETA_ETAPA: Record<string, string> = {
  BORRADOR: 'Borrador',
  ENVIADA: 'Enviada',
  EN_REVISION: 'En revisión',
  OBSERVADA: 'Observada',
  CORREGIDA: 'Corregida',
  VALIDADA: 'Validada',
  EN_APROBACION: 'En aprobación',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  AUTORIZADA: 'Autorizada',
  EN_PREPARACION: 'En preparación',
  PREPARADA: 'Preparada',
  DESPACHADA: 'Despachada',
  EN_TRANSITO: 'En tránsito',
  RECIBIDA: 'Recibida',
  EN_DISTRIBUCION: 'En distribución',
  ENTREGADA: 'Entregada',
  CERRADA: 'Cerrada'
}

export const TONO_ETAPA: Record<string, TonoEtapa> = {
  BORRADOR: 'neutral',
  ENVIADA: 'info',
  EN_REVISION: 'warning',
  OBSERVADA: 'warning',
  CORREGIDA: 'warning',
  VALIDADA: 'info',
  EN_APROBACION: 'warning',
  APROBADA: 'success',
  RECHAZADA: 'danger',
  AUTORIZADA: 'success',
  EN_PREPARACION: 'warning',
  PREPARADA: 'info',
  DESPACHADA: 'info',
  EN_TRANSITO: 'warning',
  RECIBIDA: 'info',
  EN_DISTRIBUCION: 'warning',
  ENTREGADA: 'success',
  CERRADA: 'neutral'
}

/** Etapas finales: ya no admiten ninguna acción. */
export const ETAPAS_FINALES = ['RECHAZADA', 'CERRADA']

export function etiquetaEtapa(codigo: string | null | undefined): string {
  const c = String(codigo ?? '').toUpperCase()
  if (!c) return '—'
  return ETIQUETA_ETAPA[c] ?? c.replace(/_/g, ' ')
}

export function tonoEtapa(codigo: string | null | undefined): TonoEtapa {
  return TONO_ETAPA[String(codigo ?? '').toUpperCase()] ?? 'neutral'
}

/* ═══════════════ Proceso de 8 estados ═══════════════
 * Las 17 etapas de `cat-etapas` se muestran agrupadas en 8 estados, que son los
 * que ve el usuario. Los grupos 5 a 7 (almacén, despacho y recepción) todavía
 * no tienen endpoints: el backend solo llega a AUTORIZADA y CERRADA.
 *
 * VERIFICAR contra `GET /rida/solicitudes/cat-etapas` cuando haya token: si un
 * código no está en la lista, `indiceGrupo` devuelve -1 y la vista avisa.
 */

export type GrupoProcesoClave =
  | 'NECESIDADES'
  | 'VALIDACION_DEP'
  | 'REVISION_NAC'
  | 'ORDEN_ATENCION'
  | 'ALMACEN'
  | 'DESPACHO'
  | 'RECEPCION'
  | 'CIERRE'

export interface GrupoProceso {
  key: GrupoProcesoClave
  etiqueta: string
  /** Qué ocurre en este estado. */
  resumen: string
  /** Etapas internas que pertenecen al grupo. */
  etapas: string[]
  /** Etapas logísticas aún no implementadas en el backend. */
  pendienteBackend: boolean
}

export const GRUPOS_PROCESO: GrupoProceso[] = [
  {
    key: 'NECESIDADES',
    etiqueta: 'Necesidades identificadas',
    resumen: 'La solicitud se crea con las necesidades registradas en el RIDA.',
    etapas: ['BORRADOR', 'ENVIADA'],
    pendienteBackend: false
  },
  {
    key: 'VALIDACION_DEP',
    etiqueta: 'Validación departamental',
    resumen: 'La Departamental revisa, observa o valida el expediente.',
    etapas: ['EN_REVISION', 'OBSERVADA', 'CORREGIDA', 'VALIDADA'],
    pendienteBackend: false
  },
  {
    key: 'REVISION_NAC',
    etiqueta: 'Revisión nacional',
    resumen: 'La Nacional consolida y aprueba el expediente.',
    etapas: ['EN_APROBACION'],
    pendienteBackend: false
  },
  {
    key: 'ORDEN_ATENCION',
    etiqueta: 'Orden de atención',
    resumen: 'La aprobación genera la orden de atención con los artículos autorizados.',
    etapas: ['APROBADA'],
    pendienteBackend: true
  },
  {
    key: 'ALMACEN',
    etiqueta: 'Preparación / almacén',
    resumen: 'Verificación de stock y preparación de la ayuda.',
    etapas: ['AUTORIZADA', 'EN_PREPARACION', 'PREPARADA'],
    pendienteBackend: true
  },
  {
    key: 'DESPACHO',
    etiqueta: 'Despacho y transporte',
    resumen: 'Nota de salida, vehículo y seguimiento del traslado.',
    etapas: ['DESPACHADA', 'EN_TRANSITO'],
    pendienteBackend: true
  },
  {
    key: 'RECEPCION',
    etiqueta: 'Recepción y distribución',
    resumen: 'Control de lo recibido frente a lo enviado y entrega por familia.',
    etapas: ['RECIBIDA', 'EN_DISTRIBUCION'],
    pendienteBackend: true
  },
  {
    key: 'CIERRE',
    etiqueta: 'Cierre y trazabilidad',
    resumen: 'Expediente completo y cierre de la ayuda.',
    etapas: ['ENTREGADA', 'CERRADA'],
    pendienteBackend: true
  }
]

const GRUPO_POR_ETAPA: Record<string, number> = GRUPOS_PROCESO.reduce((acc, g, i) => {
  g.etapas.forEach((e) => {
    acc[e] = i
  })
  return acc
}, {} as Record<string, number>)

/** Palabras clave para reconocer etapas que no estén en la lista anterior. */
const PATRON_GRUPO: [RegExp, GrupoProcesoClave][] = [
  [/BORRAD|DRAFT|NUEVA/, 'NECESIDADES'],
  [/ENVI|SOLICIT/, 'NECESIDADES'],
  [/REVIS|VALID|OBSERV|CORREG/, 'VALIDACION_DEP'],
  [/APROBAC/, 'REVISION_NAC'],
  [/APROBAD/, 'ORDEN_ATENCION'],
  [/AUTORIZ/, 'ALMACEN'],
  [/PREPARAC|EMPAQUET/, 'ALMACEN'],
  [/DESPACH|SALIDA|TRANSIT|ENVIAD_/, 'DESPACHO'],
  [/RECIBID|DISTRIBUC|DESPACHO_/, 'RECEPCION'],
  [/ENTREG|CERRAD|FINALIZ/, 'CIERRE']
]

/** Etapas que cortan el proceso y no avanzan en la línea de progreso. */
export const ETAPAS_SIN_GRUPO = ['RECHAZADA']

export function etapaAGrupo(codigo: string | null | undefined): GrupoProceso | null {
  const c = String(codigo ?? '').toUpperCase()
  if (!c || ETAPAS_SIN_GRUPO.includes(c)) return null
  const idx = GRUPO_POR_ETAPA[c]
  if (idx != null) return GRUPOS_PROCESO[idx]
  const hit = PATRON_GRUPO.find(([re]) => re.test(c))
  if (!hit) return null
  const porCodigo = GRUPOS_PROCESO.findIndex((g) => g.key === hit[1])
  return porCodigo >= 0 ? GRUPOS_PROCESO[porCodigo] : null
}

/**
 * Posición en la línea de progreso (0..7). Devuelve -1 si la etapa no se
 * reconoce, para que la vista lo indique en vez de mostrar un progreso falso.
 */
export function indiceGrupo(etapa: string | null | undefined): number {
  const g = etapaAGrupo(etapa)
  if (!g) return -1
  return GRUPOS_PROCESO.findIndex((x) => x.key === g.key)
}

/** Progreso 0..100 a partir de la etapa. `-1` cuando la etapa es desconocida. */
export function progresoProceso(etapa: string | null | undefined): number {
  const i = indiceGrupo(etapa)
  if (i < 0) return -1
  return Math.round(((i + 1) / GRUPOS_PROCESO.length) * 100)
}

export function esRechazada(etapa: string | null | undefined): boolean {
  return ETAPAS_SIN_GRUPO.includes(String(etapa ?? '').toUpperCase())
}

/**
 * Código legible del expediente. El backend no expone `codigo_solicitud`, así
 * que se deriva del id y del año de inicio. Si más adelante existe el campo,
 * este helper es el único punto a cambiar.
 */
export function codigoSolicitud(id: number | null | undefined, fechaInicio?: string | null): string {
  if (id == null || !Number.isFinite(id)) return '—'
  const anio = fechaInicio ? String(fechaInicio).slice(0, 4) : String(new Date().getFullYear())
  return `SOL-${anio || new Date().getFullYear()}-${String(id).padStart(6, '0')}`
}

/* ═══════════════ Acciones por etapa ═══════════════ */

export type AccionClave =
  | 'enviar'
  | 'revisar'
  | 'observar'
  | 'corregir'
  | 'validar'
  | 'iniciar-aprobacion'
  | 'rechazar'
  | 'autorizar'
  | 'cerrar'

export interface AccionDef {
  key: AccionClave
  label: string
  endpoint: string
  /** `gestion`: municipal (crear/editar/subir). `revision`: institucional. */
 ambito: 'gestion' | 'revision'
  requiereObservaciones: boolean
  variante: 'primary' | 'secondary' | 'danger' | 'success'
  /** Texto de ayuda para el modal de confirmación. */
  ayuda: string
}

/**
 * Cada transición declara en qué etapa aplica y quién puede ejecutarla.
 * El backend sigue siendo la autoridad: si rechaza, se muestra su mensaje.
 */
export const ACCIONES: Record<string, AccionDef[]> = {
  BORRADOR: [
    {
      key: 'enviar',
      label: 'Enviar a revisión',
      endpoint: 'enviar',
      ambito: 'gestion',
      requiereObservaciones: false,
      variante: 'primary',
      ayuda: 'La solicitud deja de editable y entra a revisión institucional.'
    }
  ],
  ENVIADA: [
    {
      key: 'revisar',
      label: 'Iniciar revisión',
      endpoint: 'revisar',
      ambito: 'revision',
      requiereObservaciones: false,
      variante: 'primary',
      ayuda: 'Toma la solicitud para revisarla.'
    },
    {
      key: 'observar',
      label: 'Observar',
      endpoint: 'observar',
      ambito: 'revision',
      requiereObservaciones: true,
      variante: 'secondary',
      ayuda: 'Devuelve la solicitud al municipio indicando qué debe corregir.'
    }
  ],
  EN_REVISION: [
    {
      key: 'validar',
      label: 'Validar',
      endpoint: 'validar',
      ambito: 'revision',
      requiereObservaciones: false,
      variante: 'primary',
      ayuda: 'Valida el expediente y habilita las aprobaciones.'
    },
    {
      key: 'observar',
      label: 'Observar',
      endpoint: 'observar',
      ambito: 'revision',
      requiereObservaciones: true,
      variante: 'secondary',
      ayuda: 'Devuelve la solicitud al municipio indicando qué debe corregir.'
    }
  ],
  OBSERVADA: [
    {
      key: 'corregir',
      label: 'Corregir y reenviar',
      endpoint: 'corregir',
      ambito: 'gestion',
      requiereObservaciones: false,
      variante: 'primary',
      ayuda: 'Confirma que se corrigió lo observado.'
    }
  ],
  VALIDADA: [
    {
      key: 'iniciar-aprobacion',
      label: 'Iniciar aprobaciones',
      endpoint: 'iniciar-aprobacion',
      ambito: 'revision',
      requiereObservaciones: false,
      variante: 'primary',
      ayuda: 'Abre las 5 visaciones institucionales.'
    },
    {
      key: 'rechazar',
      label: 'Rechazar',
      endpoint: 'rechazar',
      ambito: 'revision',
      requiereObservaciones: true,
      variante: 'danger',
      ayuda: 'Rechaza la solicitud de forma terminal.'
    }
  ],
  EN_APROBACION: [
    {
      key: 'rechazar',
      label: 'Rechazar',
      endpoint: 'rechazar',
      ambito: 'revision',
      requiereObservaciones: true,
      variante: 'danger',
      ayuda: 'Rechaza la solicitud de forma terminal.'
    }
  ],
  APROBADA: [
    {
      key: 'autorizar',
      label: 'Autorizar ayuda',
      endpoint: 'autorizar',
      ambito: 'revision',
      requiereObservaciones: false,
      variante: 'success',
      ayuda: 'Autoriza la ayuda y genera la orden de atención.'
    }
  ],
  AUTORIZADA: [
    {
      key: 'cerrar',
      label: 'Cerrar solicitud',
      endpoint: 'cerrar',
      ambito: 'revision',
      requiereObservaciones: false,
      variante: 'secondary',
      ayuda: 'Cierra el expediente una vez completada la distribución.'
    }
  ],
  ENTREGADA: [
    {
      key: 'cerrar',
      label: 'Cerrar solicitud',
      endpoint: 'cerrar',
      ambito: 'revision',
      requiereObservaciones: false,
      variante: 'secondary',
      ayuda: 'Cierra el expediente una vez completada la distribución.'
    }
  ]
}

/** Acciones que el rol del usuario puede ejecutar en la etapa actual. */
export function accionesDisponibles(etapa: string | null | undefined, idRol: number | null | undefined): AccionDef[] {
  const lista = ACCIONES[String(etapa ?? '').toUpperCase()] ?? []
  const gestion = puedeGestionarSolicitudes(idRol)
  const revision = puedeRevisarSolicitud(idRol)
  return lista.filter((a) => (a.ambito === 'gestion' ? gestion : revision))
}

/* ═══════════════ Checklist ═══════════════ */

export interface ProgresoChecklist {
  total: number
  completados: number
  documentos: number
  hitos: number
  porcentaje: number
  completo: boolean
}

export function progresoChecklist(
  items: Array<{ esDocumento?: boolean | null; esHitoAprobacion?: boolean | null; completado?: boolean }>
): ProgresoChecklist {
  let documentos = 0
  let hitos = 0
  let completados = 0
  for (const i of items) {
    const esDoc = i.esDocumento !== false
    const esHito = i.esHitoAprobacion === true
    if (esDoc) documentos++
    else if (esHito) hitos++
    if (i.completado) completados++
  }
  const total = documentos + hitos
  const obligatory = items.filter((i) => i.esDocumento !== false).length
  return {
    total,
    completados,
    documentos,
    hitos,
    porcentaje: total ? Math.round((completados / total) * 100) : 0,
    completo: documentos > 0 && obligatory > 0 && items.filter((i) => i.esDocumento !== false).every((i) => i.completado)
  }
}

/* ═══════════════ Formato ═══════════════ */

export function fecha(valor: string | null | undefined): string {
  if (!valor) return '—'
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return String(valor)
  return d.toLocaleDateString('es-BO')
}

export function fechaHora(valor: string | null | undefined): string {
  if (!valor) return '—'
  const d = new Date(valor)
  if (Number.isNaN(d.getTime())) return String(valor)
  return d.toLocaleString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/** Extrae el mensaje de error del backend (422 con `detail`, o `message`). */
export function mensajeError(e: any): string {
  const status = e?.response?.status
  // Errores del proxy (openresty) delante de la app: no traen CORS y el
  // navegador los reporta como error de red.
  if (status === 504 || status === 502) return `El servidor tardó demasiado en responder (${status}).`
  if (status === 413) return 'El archivo o la respuesta es demasiado grande (413).'
  const detail = e?.response?.data?.detail
  if (Array.isArray(detail)) {
    const msg = detail
      .map((d: any) => `${(d.loc || []).slice(1).join('.')}: ${d.msg}`)
      .filter(Boolean)
      .join(' · ')
    if (msg) return msg
  }
  return (
    (typeof detail === 'string' ? detail : null) ||
    e?.response?.data?.message ||
    (e?.code === 'ERR_NETWORK' || e?.message?.includes('Network Error')
      ? `Sin conexión al servidor${e?.config?.url ? ` (${e.config.url})` : ''}.`
      : e?.message) ||
    'Ocurrió un error'
  )
}