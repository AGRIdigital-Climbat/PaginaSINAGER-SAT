/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  edanPayloadV2 — builder/parser del contrato `POST|PUT /edan/formularios/completo`
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Réplica fiel de `EdanSyncEngineV2.prepararPayloadCompleto()` de la app
 * Flutter de referencia (`temp-apprea`), verificado contra el servidor real
 * con documentos creados por la app.
 *
 * Reglas que NO son opcionalidad de estilo — incumplirlas produce 400/422 o
 * duplicación de filas en el servidor:
 *
 *  R1  Las 14 `imp_*` viajan SIEMPRE y explícitas (false incluido), y se
 *      derivan del MISMO conjunto de filas emitidas: es imposible `imp=true`
 *      con sección vacía (el server lo castiga con 400 atómico).
 *  R2  Los 9 `grup_*` NO se envían: el servidor los deriva.
 *  R3  Con `imp_impacto_poblacion=true` el server exige las 4 filas de
 *      catálogo (ids 1-4); con `imp_proteccion=true`, las 8 (ids 1-8).
 *  R4  El `uuid_registro` de las filas de catálogo es DETERMINISTA
 *      (sha256 de `uuid|ruta|cat|id`), no aleatorio: re-enviar el mismo
 *      documento no debe crear filas duplicadas, porque `POST /completo`
 *      no borra las filas ausentes.
 *  R5  `danos_vivienda` es 1:1 (objeto) con `viviendas[]` anidadas; si hay
 *      hijas, las coordenadas del padre se anulan y sus contadores se
 *      derivan de las hijas.
 *  R6  Nunca viajan: `fotografia` (espejo del server), `afectado`, `impactado`,
 *      `marcado`, `version`, `id_seccion`, `fecha_modificacion` residuales,
 *      `responsable`, `nombre_alcalde`, `fono_alcalde`, `observacion_estado`,
 *      ni los meta-campos del documento (`tipo_seccion`, `id_edan_localidad`,
 *      `uuid_edan_localidad` por fila).
 *  R7  Con `id_grupo_etario` presente se quita `rango` (el server lo rechaza).
 */

import { TIPO_ENTIDAD } from '../api/edanFormularios'

/* ─────────────────────────── tipado ─────────────────────────── */

export interface CtxPayload {
  idUsuario: number | null
  idDepartamento: number | null
  idProvincia: number | null
  idMunicipio: number | null
  horaEvento: string
}

export interface FilaConocida {
  /** `tipo_entidad` canónico (nombre de tabla) para DELETE y para fotos. */
  tipoEntidad: string
  rutaV2: string
  uuidRegistro: string
  /** Campo del `form` del que salió (para enlazar fotos sin tocar la UI). */
  campo: string
  /**
   * Referencia a la fila de origen. `danos_vivienda` emite el padre y cada
   * hija, porque la foto de una vivienda cuelga de la HIJA
   * (`tipo_entidad = 'vivienda'`).
   */
  row?: any
  /** Para las hijas: uuid del padre (lo pide el DELETE anidado). */
  padreUuid?: string
}

export interface ResultadoPayload {
  payload: Record<string, any>
  /** Identidad real de cada fila emitida (para fotos y borrados). */
  filas: FilaConocida[]
}

/* ─────────────────────────── utilidades ─────────────────────────── */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function esUuidValido(v: any): boolean {
  return typeof v === 'string' && UUID_RE.test(v.trim())
}

function hex(v: ArrayBuffer): string {
  return Array.from(new Uint8Array(v))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * UUID v4 determinista derivado de sha256(semilla) — réplica exacta de
 * `EdanSeccionesFuente._uuidDeterminista` (Dart): los 16 primeros bytes del
 * digest, con el nibble de versión 4 y el de variante RFC 4122.
 */
export async function uuidDeterminista(semilla: string): Promise<string> {
  const buf = new TextEncoder().encode(semilla)
  const digest = await crypto.subtle.digest('SHA-256', buf)
  const h = hex(digest)
  const b: string[] = []
  for (let i = 0; i < 16; i++) b.push(h.substring(i * 2, i * 2 + 2))
  b[6] = '4' + b[6]![1]                                   // versión 4
  const variante = 0x80 | (parseInt(b[8]!, 16) & 0x3f)    // RFC 4122
  b[8] = variante.toString(16).padStart(2, '0')
  const s = b.join('')
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`
}

/** Clave canónica de catálogo de una fila (espejo de `_identificadorCatalogo`). */
function identificadorCatalogo(fila: Record<string, any>, rutaV2: string): string | null {
  switch (rutaV2) {
    case 'impacto-poblacion': {
      const id = fila.id_grupo_etario ?? fila.idGrupoEtario
      return id == null ? null : String(id)
    }
    case 'proteccion': {
      const id = fila.id_grupo_vulnerable_catalogo ?? fila.idGrupoVulnerableCatalogo
      return id == null ? null : String(id)
    }
    case 'servicios-basicos': {
      const t = String(fila.tipo ?? '')
      return t === '' ? null : t
    }
    default:
      return null
  }
}

/**
 * Identidad de una fila (espejo de `_idDeFila`):
 *  1) `uuid_registro` si es uuid canónico;
 *  2) `id_seccion` legacy solo si también es uuid canónico;
 *  3) uuid determinista por catálogo;
 *  4) uuid determinista por índice.
 */
export async function idDeFila(
  fila: Record<string, any>,
  uuidLocalidad: string,
  rutaV2: string,
  indice: number
): Promise<string> {
  const directo = String(fila.uuid_registro ?? '')
  if (esUuidValido(directo)) return directo.trim().toLowerCase()
  const legacy = String(fila.id_seccion ?? '')
  if (esUuidValido(legacy)) return legacy.trim().toLowerCase()
  const cat = identificadorCatalogo(fila, rutaV2)
  if (cat != null) return uuidDeterminista(`${uuidLocalidad}|${rutaV2}|cat|${cat}`)
  return uuidDeterminista(`${uuidLocalidad}|${rutaV2}|${indice}`)
}

/* ─────────────── coerción tolerante (leída del server) ─────────────── */

/** num | string ("−16.50", con coma) → number; null si no es parseable. */
export function aNum(v: any): number | null {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v === 'string') {
    const n = Number(v.trim().replace(',', '.'))
    return Number.isFinite(n) ? n : null
  }
  return null
}

export function aEntero(v: any, porDefecto = 0): number {
  const n = aNum(v)
  return n == null ? porDefecto : Math.trunc(n)
}

/** bool | num | 'true' — como `_toBool` de la app. */
export function aBool(v: any): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v !== 0
  if (typeof v === 'string') return v.trim().toLowerCase() === 'true' || v.trim() === '1'
  return false
}

/** Tri-estado real: null se conserva (apoyo/reposición y flags de educación). */
export function aBoolNull(v: any): boolean | null {
  if (v === null || v === undefined || v === '') return null
  return aBool(v)
}

/** `hora_evento` del server es `HH:MM:SS`; la UI maneja `HH:MM`. */
export function normalizarHora(v: any): string {
  const s = String(v ?? '').trim()
  if (!s) return ''
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(s)
  if (!m) return s
  return `${m[1]!.padStart(2, '0')}:${m[2]}`
}

/** `HH:MM` → `HH:MM:00` (el server espeja así; la app normaliza igual). */
function horaParaWire(v: any): string | null {
  const s = normalizarHora(v)
  if (!s) return null
  return /^\d{2}:\d{2}$/.test(s) ? `${s}:00` : s
}

/* ─────────────────────────── registro V2 ─────────────────────────── */

type Tipo = '1:1' | '1:N'

interface SeccionV2 {
  /** ruta v2 (con guiones): la que usa `/secciones/{tipo}` y la semilla del uuid. */
  rutaV2: string
  /** clave JSON del payload. */
  llave: string
  tipo: Tipo
  /** campo dentro de `form` que la alimenta. */
  campo: string
  /** checkbox de page01 (`form.localidad.impactos`) que la habilita. */
  grupo: string
  /** flag `imp_*` correspondiente. */
  imp: string
}

/** Espejo de `EdanSeccionesRegistry.secciones` (14 entradas). */
export const SECCIONES_V2: SeccionV2[] = [
  { rutaV2: 'impacto-poblacion', llave: 'impacto_poblacion', tipo: '1:N', campo: 'impactoPoblacion', grupo: 'poblacion', imp: 'imp_impacto_poblacion' },
  { rutaV2: 'salud-establecimientos', llave: 'establecimientos_salud', tipo: '1:N', campo: 'establecimientosSalud', grupo: 'salud', imp: 'imp_salud_establecimientos' },
  { rutaV2: 'danos-viales', llave: 'danos_viales', tipo: '1:N', campo: 'danosViales', grupo: 'infraestructura', imp: 'imp_danos_viales' },
  { rutaV2: 'danos-infra-publica', llave: 'danos_infra_publica', tipo: '1:N', campo: 'danosInfraPublica', grupo: 'infraestructura', imp: 'imp_danos_infra_publica' },
  { rutaV2: 'servicios-basicos', llave: 'servicios_basicos', tipo: '1:N', campo: 'serviciosBasicos', grupo: 'servicios', imp: 'imp_servicios_basicos' },
  { rutaV2: 'unidades-educativas', llave: 'unidades_educativas', tipo: '1:N', campo: 'unidadesEducativas', grupo: 'educacion', imp: 'imp_unidades_educativas' },
  { rutaV2: 'danos-vivienda', llave: 'danos_vivienda', tipo: '1:1', campo: 'danosVivienda', grupo: 'vivienda', imp: 'imp_danos_vivienda' },
  { rutaV2: 'danos-agricultura', llave: 'danos_agricultura', tipo: '1:N', campo: 'danosAgricultura', grupo: 'agropecuario', imp: 'imp_danos_agricultura' },
  { rutaV2: 'danos-pecuarios', llave: 'danos_pecuarios', tipo: '1:N', campo: 'danosPecuarios', grupo: 'agropecuario', imp: 'imp_danos_pecuarios' },
  { rutaV2: 'infra-productiva', llave: 'infra_productiva', tipo: '1:N', campo: 'infraProductiva', grupo: 'agropecuario', imp: 'imp_infra_productiva' },
  { rutaV2: 'proteccion', llave: 'proteccion', tipo: '1:N', campo: 'proteccionVulnerables', grupo: 'proteccion', imp: 'imp_proteccion' },
  { rutaV2: 'primera-respuesta', llave: 'necesidad_primera_respuesta', tipo: '1:1', campo: 'necesidadPrimeraRespuesta', grupo: 'poblacion', imp: 'imp_primera_respuesta' },
  { rutaV2: 'necesidad-salud', llave: 'necesidad_salud', tipo: '1:1', campo: 'necesidadSalud', grupo: 'salud', imp: 'imp_necesidad_salud' },
  { rutaV2: 'necesidad-humanitaria', llave: 'necesidad_humanitaria', tipo: '1:1', campo: 'necesidadHumanitaria', grupo: 'necesidades', imp: 'imp_necesidad_humanitaria' }
]

/** Las 14 banderas, siempre presentes en el payload (R1). */
export const IMP_FLAGS: string[] = SECCIONES_V2.map((s) => s.imp)

/** `llave` → sección (para el self-heal del 400 flag-sin-filas). */
const POR_LLAVE: Record<string, SeccionV2> = Object.fromEntries(
  SECCIONES_V2.map((s) => [s.llave, s])
)

/** Checkbox de page01 → grupos que activa (acople población ⇄ protección). */
const GRUPOS_ACOPLADOS: Record<string, string> = {
  poblacion: 'proteccion',
  proteccion: 'poblacion'
}

/* ─────────────── serializadores por sección (R6/R7) ─────────────── */

/** Quita los meta-campos del documento que el server no acepta por fila. */
function sinMetaServidor(f: Record<string, any>): void {
  delete f.tipo_seccion
  delete f.id_edan_localidad
  delete f.uuid_edan_localidad
  delete f.id_seccion
  delete f.fecha_modificacion
}

/** Quita `fotografia` salvo path de servidor (`/uploads/...`). */
function normalizarFotografia(f: Record<string, any>): void {
  const ruta = String(f.fotografia ?? '')
  if (!ruta) return
  if (ruta.startsWith('/uploads/')) return
  delete f.fotografia
}

function coords(f: Record<string, any>): void {
  const lat = aNum(f.coordenada_lat ?? f.coordenadaLat)
  const lon = aNum(f.coordenada_lon ?? f.coordenadaLon)
  if (lat != null) f.coordenada_lat = lat
  if (lon != null) f.coordenada_lon = lon
}

/** `via_puente` (string legacy) o `via`/`puente` (bools V2) → 'vía' | 'puente'. */
function viaOPuente(f: Record<string, any>): string | null {
  if (aBool(f.via)) return 'vía'
  if (aBool(f.puente)) return 'puente'
  const s = String(f.via_puente ?? f.viaPuente ?? '').trim().toLowerCase()
  if (!s) return null
  if (s === 'puente') return 'puente'
  if (s === 'vía' || s === 'via' || s === 'vial' || s === 'carretera') return 'vía'
  return s
}

function serializar(
  campo: string,
  fila: Record<string, any>
): Record<string, any> | null {
  const out: Record<string, any> = {}
  switch (campo) {
    case 'impactoPoblacion': {
      const id = fila.id_grupo_etario ?? fila.idGrupoEtario ?? null
      if (id != null) out.id_grupo_etario = aEntero(id)
      // R7: con id presente el server RECHAZA `rango`.
      if (id == null) out.rango = String(fila.grupoEtario ?? fila.rango ?? '')
      out.fallecidos = aEntero(fila.fallecidos)
      out.heridos = aEntero(fila.heridos)
      out.desaparecidos = aEntero(fila.desaparecidos)
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'establecimientosSalud': {
      out.nombre_establecimiento = String(fila.nombreEstablecimiento ?? '')
      out.comunidad = String(fila.comunidad ?? '')
      out.nivel_atencion = String(fila.nivelAtencion ?? '')
      out.dano_parcial = aBool(fila.danoParcial)
      out.dano_total = aBool(fila.danoTotal)
      out.medicos_afectados = aEntero(fila.medicosAfectados)
      // El server usa `enfermeras_afectadas` (plural), no `..._afectados`.
      out.enfermeras_afectadas = aEntero(fila.enfermerasAfectados ?? fila.enfermeras_afectadas)
      out.otros_afectados = aEntero(fila.otrosAfectados)
      out.necesidades_inmediatas = String(fila.necesidadesInmediatas ?? '')
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'danosViales': {
      const vp = viaOPuente(fila)
      out.via = vp === 'vía'
      out.puente = vp === 'puente'
      out.tramo = String(fila.tramo ?? '')
      out.dano_parcial = aBool(fila.danoParcial)
      out.dano_total = aBool(fila.danoTotal)
      out.km_danio = aNum(fila.kmDanio) ?? 0
      out.necesidades_inmediatas = String(fila.necesidadesInmediatas ?? '')
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'danosInfraPublica': {
      out.comunidad = String(fila.comunidad ?? '')
      out.tipo_estructura = String(fila.tipoEstructura ?? '')
      out.dano_parcial = aBool(fila.danoParcial)
      out.dano_total = aBool(fila.danoTotal)
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'serviciosBasicos': {
      out.tipo = String(fila.tipo ?? '')
      out.dano_parcial = aBool(fila.danoParcial)
      out.dano_total = aBool(fila.danoTotal)
      out.necesidades_inmediatas = String(fila.necesidadesInmediatas ?? '')
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'unidadesEducativas': {
      out.nombre_establecimiento = String(fila.nombreEstablecimiento ?? '')
      out.comunidad = String(fila.comunidad ?? '')
      out.dano_parcial = aBool(fila.danoParcial)
      out.dano_total = aBool(fila.danoTotal)
      out.suspension_clases = aBoolNull(fila.suspensionClases)
      out.perdida_material = aBoolNull(fila.perdidaMaterial)
      out.funciona_albergue = aBoolNull(fila.funcionaAlbergue)
      out.estudiantes = aEntero(fila.estudiantes)
      out.profesores = aEntero(fila.profesores)
      out.administrativos = aEntero(fila.administrativos)
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'danosAgricultura': {
      out.id_cultivo = fila.idCultivo == null ? null : aEntero(fila.idCultivo)
      out.tipo_cultivo = String(fila.tipoCultivo ?? '')
      out.hectareas_afectadas = aNum(fila.hectareasAfectadas) ?? 0
      out.hectareas_perdidas = aNum(fila.hectareasPerdidas) ?? 0
      out.necesidades_inmediatas = String(fila.necesidadesInmediatas ?? '')
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'danosPecuarios': {
      out.id_especie = fila.idEspecie == null ? null : aEntero(fila.idEspecie)
      out.especie = String(fila.especie ?? '')
      out.raza = String(fila.raza ?? '')
      out.animales_afectados = aEntero(fila.animalesAfectados)
      out.animales_muertos = aEntero(fila.animalesMuertos)
      out.necesidades_inmediatas = String(fila.necesidadesInmediatas ?? '')
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'infraProductiva': {
      out.tipo = String(fila.tipo ?? '')
      // Acá son ENTEROS (conteo), no booleanos.
      out.dano_parcial = aEntero(fila.danoParcial)
      out.dano_total = aEntero(fila.danoTotal)
      break
    }
    case 'proteccionVulnerables': {
      const id = fila.idGrupoVulnerableCatalogo ?? fila.id_grupo_vulnerable_catalogo
        ?? fila.idGrupoVulnerable ?? null
      if (id != null) {
        out.id_grupo_vulnerable = aEntero(id)
        out.id_grupo_vulnerable_catalogo = aEntero(id)
      }
      out.mujeres = aEntero(fila.mujeres)
      out.hombres = aEntero(fila.hombres)
      out.total = out.mujeres + out.hombres
      out.apoyo_psicologico = aBoolNull(fila.apoyoPsicologico)
      out.reposicion_documentos = aBoolNull(fila.reposicionDocumentos)
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'necesidadPrimeraRespuesta': {
      out.busqueda = aBool(fila.busqueda)
      out.salvamento = aBool(fila.salvamento)
      out.evacuacion = aBool(fila.evacuacion)
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'necesidadSalud': {
      // `botiquines` NO viaja (es derivado en la UI; no es columna escribible).
      out.numero_personas = aEntero(fila.numeroPersonas)
      out.otras_necesidades = String(fila.otrasNecesidades ?? '')
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    case 'necesidadHumanitaria': {
      // Se envían LOS 9 bool + sus 9 obs (incluidos los false): si solo se
      // mandan los true, desmarcar un item no lo apaga en el servidor.
      const PARES: Array<[string, string, string, string]> = [
        ['alimentos', 'alimentos', 'obsAlimentos', 'obs_alimentos'],
        ['refugioVivienda', 'refugio_vivienda', 'obsRefugioVivienda', 'obs_refugio_vivienda'],
        ['ropaCama', 'ropa_cama', 'obsRopaCama', 'obs_ropa_cama'],
        ['articulosHigiene', 'articulos_higiene', 'obsArticulosHigiene', 'obs_articulos_higiene'],
        ['articulosCocina', 'articulos_cocina', 'obsArticulosCocina', 'obs_articulos_cocina'],
        ['prendasVestir', 'prendas_vestir', 'obsPrendasVestir', 'obs_prendas_vestir'],
        ['herramientas', 'herramientas', 'obsHerramientas', 'obs_herramientas'],
        ['almacenamientoAgua', 'almacenamiento_agua', 'obsAlmacenamientoAgua', 'obs_almacenamiento_agua'],
        ['banos', 'banos', 'obsBanos', 'obs_banos']
      ]
      for (const [cam, key, camObs, keyObs] of PARES) {
        out[key] = aBool(fila[cam])
        out[keyObs] = String(fila[camObs] ?? '')
      }
      break
    }
    case 'danosVivienda': {
      out.comunidad = String(fila.comunidad ?? '')
      out.dano_parcial = aEntero(fila.danoParcial)
      out.dano_total = aEntero(fila.danoTotal)
      out.necesidades_inmediatas = String(fila.necesidadesInmediatas ?? '')
      out.observaciones = String(fila.observaciones ?? '')
      break
    }
    default:
      return null
  }

  // R6: fuera checks locales, fotografia espejada y meta-campos.
  delete out.afectado
  delete out.impactado
  delete out.marcado
  if (fila.fotografia !== undefined) out.fotografia = fila.fotografia
  normalizarFotografia(out)
  coords(out)
  sinMetaServidor(out)
  return out
}

/* ─────────────── predicado "fila con datos reales" ─────────────── */

function tieneFotoReferencia(row: any): boolean {
  if (!row || typeof row !== 'object') return false
  const foto = String(row.fotografia ?? row.foto ?? '').trim()
  if (foto && foto !== 'null' && foto !== 'undefined') return true
  const uidFoto = String(row.uuidFotografia ?? row.uuid_fotografia ?? '').trim()
  return !!uidFoto && uidFoto !== 'null' && uidFoto !== 'undefined'
}

/**
 * Espejo de `filaSeccionConDatos` (edan.dart): una fila sembrada vacía no se
 * persiste ni viaja. Se evalúa sobre el objeto YA serializado (snake_case),
 * ignorando claves estructurales.
 * `origen` (fila UI/original) se usa para no perder filas que solo tienen foto
 * pendiente (`pend:`) o referencia de foto, que se excluye del payload pero sí
 * debe subir.
 */
function filaConDatos(campo: string, f: Record<string, any>, origen?: any): boolean {
  // Foto capturada (pendiente o ya en servidor) cuenta como dato real: la fila
  // debe existir en el servidor para poder asociar/subir la foto.
  if (tieneFotoReferencia(origen) || tieneFotoReferencia(f)) return true
  switch (campo) {
    case 'impactoPoblacion':
      return (
        f.fallecidos > 0 || f.heridos > 0 || f.desaparecidos > 0 ||
        !!String(f.observaciones ?? '').trim()
      )
    case 'establecimientosSalud':
      return !!String(f.nombre_establecimiento ?? '').trim() ||
        !!String(f.comunidad ?? '').trim() ||
        f.dano_parcial === true || f.dano_total === true ||
        [f.medicos_afectados, f.enfermeras_afectadas, f.otros_afectados].some((n) => aEntero(n) > 0) ||
        !!String(f.necesidades_inmediatas ?? '').trim()
    case 'danosViales':
      return f.via === true || f.puente === true ||
        !!String(f.tramo ?? '').trim() || aNum(f.km_danio)! > 0 ||
        f.dano_parcial === true || f.dano_total === true ||
        !!String(f.necesidades_inmediatas ?? '').trim() || !!String(f.observaciones ?? '').trim()
    case 'danosInfraPublica':
      return !!String(f.tipo_estructura ?? '').trim() || !!String(f.comunidad ?? '').trim() ||
        f.dano_parcial === true || f.dano_total === true || !!String(f.observaciones ?? '').trim()
    case 'serviciosBasicos':
      return !!String(f.tipo ?? '').trim() && (
        f.dano_parcial === true || f.dano_total === true ||
        !!String(f.necesidades_inmediatas ?? '').trim() || !!String(f.observaciones ?? '').trim())
    case 'unidadesEducativas':
      return !!String(f.nombre_establecimiento ?? '').trim() ||
        [f.estudiantes, f.profesores, f.administrativos].some((n) => aEntero(n) > 0) ||
        f.dano_parcial === true || f.dano_total === true || f.suspension_clases === true
    case 'danosAgricultura':
      return f.id_cultivo != null || !!String(f.tipo_cultivo ?? '').trim() ||
        aNum(f.hectareas_afectadas)! > 0 || aNum(f.hectareas_perdidas)! > 0 ||
        !!String(f.necesidades_inmediatas ?? '').trim() || !!String(f.observaciones ?? '').trim()
    case 'danosPecuarios':
      return f.id_especie != null || !!String(f.especie ?? '').trim() || !!String(f.raza ?? '').trim() ||
        aEntero(f.animales_afectados) > 0 || aEntero(f.animales_muertos) > 0 ||
        !!String(f.necesidades_inmediatas ?? '').trim()
    case 'infraProductiva':
      return !!String(f.tipo ?? '').trim() || aEntero(f.dano_parcial) > 0 || aEntero(f.dano_total) > 0
    case 'proteccionVulnerables':
      return aEntero(f.mujeres) > 0 || aEntero(f.hombres) > 0 ||
        f.apoyo_psicologico === true || f.reposicion_documentos === true ||
        !!String(f.observaciones ?? '').trim()
    case 'necesidadPrimeraRespuesta':
      return f.busqueda === true || f.salvamento === true || f.evacuacion === true ||
        !!String(f.observaciones ?? '').trim()
    case 'necesidadSalud':
      return aEntero(f.numero_personas) > 0 || !!String(f.otras_necesidades ?? '').trim() ||
        !!String(f.observaciones ?? '').trim()
    case 'necesidadHumanitaria': {
      const bools = ['alimentos', 'refugio_vivienda', 'ropa_cama', 'articulos_higiene',
        'articulos_cocina', 'prendas_vestir', 'herramientas', 'almacenamiento_agua', 'banos']
      const obs = bools.map((b) => `obs_${b}`)
      return bools.some((b) => f[b] === true) ||
        obs.some((o) => !!String(f[o] ?? '').trim())
    }
    case 'danosVivienda': {
      const vivos = Array.isArray(f.viviendas)
        ? f.viviendas.filter((v: any) => v && (String(v.tipo_dano ?? '') !== ''))
        : []
      const hayFotoVivienda = (Array.isArray(f.viviendas) ? f.viviendas : []).some((v: any) => tieneFotoReferencia(v))
      return !!String(f.comunidad ?? '').trim() || vivos.length > 0 || hayFotoVivienda ||
        aEntero(f.dano_parcial) > 0 || aEntero(f.dano_total) > 0 ||
        !!String(f.necesidades_inmediatas ?? '').trim() || !!String(f.observaciones ?? '').trim()
    }
    default:
      return false
  }
}

/* ─────────────────────────── builder ─────────────────────────── */

/**
 * Construye el documento para `POST|PUT /edan/formularios/completo`.
 *
 * @param estadoDestino 2 = Enviado UGR (enviar). Si no se pasa, se usa
 *                      `form.id_edan_localidad_estado`.
 */
export async function construirPayloadV2(
  form: any,
  ctx: CtxPayload,
  opts: { uuidLocalidad: string; estadoDestino?: number }
): Promise<ResultadoPayload> {
  const uuid = String(opts.uuidLocalidad || '').trim()
  const impactos = form.localidad?.impactos || {}
  /** R2 + gate por grupo: si NINGÚN grupo está marcado (doc importado o
   *  borrador viejo), no se gasta el gate y mandan los datos (espejo de la
   *  excepción `tieneInfoGrupos` de la app: no perder lo capturado). */
  const hayGrupos = SECCIONES_V2.some((s) => aBool(impactos[s.grupo]))
  const grupoActivo = (s: SeccionV2): boolean => {
    if (!hayGrupos) return true
    let on = aBool(impactos[s.grupo])
    // Acople demográfico poblacion ⇄ proteccion (page01).
    if (!on && GRUPOS_ACOPLADOS[s.grupo]) on = aBool(impactos[GRUPOS_ACOPLADOS[s.grupo]!])
    return on
  }

  const filas: FilaConocida[] = []
  const payload: Record<string, any> = {
    uuid_edan_localidad: uuid,
    localidad: String(form.localidad?.nombre ?? '').trim(),
    id_municipio: ctx.idMunicipio,
    id_departamento: ctx.idDepartamento,
    id_provincia: ctx.idProvincia,
    id_tipo_evento: aEntero(form.id_tipo_evento) || null,
    id_tipo_localidad: aEntero(form.idTipoLocalidad) || null,
    id_edan_localidad_estado: opts.estadoDestino ?? aEntero(form.id_edan_localidad_estado, 1),
    fecha_llenado: form.fecha_llenado || null,
    fecha_evento: form.fecha_evento || null,
    hora_evento: horaParaWire(ctx.horaEvento || form.hora_evento),
    total_poblacion_afectada: aEntero(form.totalPoblacionAfectada),
    total_familias_afectadas: aEntero(form.totalFamiliasAfectadas),
    total_familias_damnificadas: aEntero(form.totalFamiliasDamnificadas)
  }

  // R1: las 14 banderas, todas presentes y explícitas.
  for (const s of SECCIONES_V2) payload[s.imp] = false

  for (const sec of SECCIONES_V2) {
    const origen = form[sec.campo]
    if (!grupoActivo(sec)) continue

    if (sec.tipo === '1:1' && sec.campo !== 'danosVivienda') {
      if (!origen) continue
      const fila = serializar(sec.campo, origen)
      if (!fila || !filaConDatos(sec.campo, fila, origen)) continue
      fila.uuid_registro = await idDeFila({ ...origen, ...fila }, uuid, sec.rutaV2, 0)
      delete fila.fotografia
      payload[sec.llave] = fila
      payload[sec.imp] = true
      filas.push({
        tipoEntidad: TIPO_ENTIDAD[sec.campo]!, rutaV2: sec.rutaV2,
        uuidRegistro: fila.uuid_registro, campo: sec.campo, row: origen
      })
      continue
    }

    const fuente: any[] = sec.campo === 'proteccionVulnerables'
      ? (form.proteccion?.vulnerables || [])
      : Array.isArray(origen) ? origen : []

    const emitidas: Record<string, any>[] = []
    for (let i = 0; i < fuente.length; i++) {
      const fila = serializar(sec.campo, fuente[i]!)
      if (!fila || !filaConDatos(sec.campo, fila, fuente[i])) continue
      fila.uuid_registro = await idDeFila({ ...fuente[i], ...fila }, uuid, sec.rutaV2, i)
      delete fila.fotografia
      emitidas.push(fila)
      filas.push({
        tipoEntidad: TIPO_ENTIDAD[sec.campo]!, rutaV2: sec.rutaV2,
        uuidRegistro: fila.uuid_registro, campo: sec.campo, row: fuente[i]
      })
    }

    if (sec.campo === 'danosVivienda') {
      // R5: el servidor la trata 1:1. Se consolida en UN padre y las hijas
      // viajan anidadas; los contadores se derivan de las hijas si las hay.
      const padres = fuente.length ? emitidas : []
      if (!padres.length) continue
      const consolidation: Record<string, any> = { ...padres[0]! }
      const vivs: any[] = []
      for (const r of fuente) {
        for (const h of (Array.isArray(r.viviendas) ? r.viviendas : [])) {
          const tipo = String(h.tipoDano ?? h.tipo_dano ?? '').trim().toUpperCase()
          if (tipo !== 'TOTAL' && tipo !== 'PARCIAL') continue
          vivs.push({
            uuid_registro: await idDeFila(h, uuid, 'vivienda', vivs.length),
            tipo_dano: tipo,
            coordenada_lat: aNum(h.coordenadaLat ?? h.coordenada_lat),
            coordenada_lon: aNum(h.coordenadaLon ?? h.coordenada_lon)
          })
        }
      }
      if (vivs.length) {
        consolidation.viviendas = vivs
        consolidation.dano_parcial = vivs.filter((v) => v.tipo_dano === 'PARCIAL').length
        consolidation.dano_total = vivs.filter((v) => v.tipo_dano === 'TOTAL').length
        // Con hijas, las coords del padre se anulan (§20.4).
        consolidation.coordenada_lat = null
        consolidation.coordenada_lon = null
      } else if (padres.length > 1) {
        // Sin hijas: se suman los conteos de los padres legacy para no perder
        // lo capturado por la web en su antiguo modelo 1:N.
        consolidation.dano_parcial = padres.reduce((a, p) => a + aEntero(p.dano_parcial), 0)
        consolidation.dano_total = padres.reduce((a, p) => a + aEntero(p.dano_total), 0)
      }
      if (!filaConDatos(sec.campo, consolidation)) continue
      payload[sec.llave] = consolidation
      payload[sec.imp] = true
      // La foto de una vivienda cuelga de la HIJA (`tipo_entidad='vivienda'`),
      // así que cada hija necesita su entrada de identidad.
      const padreUuid = String(consolidation.uuid_registro || '')
      const todasHijas = (fuente as any[]).flatMap((r: any) =>
        Array.isArray(r.viviendas) ? r.viviendas : []
      )
      for (const h of todasHijas) {
        const u = String(h?.uuid_registro || h?.id_seccion || '')
        if (!u) continue
        filas.push({
          tipoEntidad: TIPO_ENTIDAD.vivienda, rutaV2: 'vivienda',
          uuidRegistro: u, campo: 'viviendas', row: h, padreUuid
        })
      }
      continue
    }

    if (!emitidas.length) continue
    payload[sec.llave] = emitidas
    payload[sec.imp] = true
  }

  // R3 + R4: padding de catálogo con uuid determinista.
  await completarCatalogo(payload, uuid, {
    imp: 'imp_impacto_poblacion', llave: 'impacto_poblacion', rutaV2: 'impacto-poblacion',
    idCampo: 'id_grupo_etario', ids: [1, 2, 3, 4],
    defaults: { fallecidos: 0, heridos: 0, desaparecidos: 0 }
  })
  await completarCatalogo(payload, uuid, {
    imp: 'imp_proteccion', llave: 'proteccion', rutaV2: 'proteccion',
    idCampo: 'id_grupo_vulnerable_catalogo', ids: [1, 2, 3, 4, 5, 6, 7, 8],
    defaults: { mujeres: 0, hombres: 0, total: 0 }
  })

  return { payload, filas }
}

/** R3/R4: set EXACTO de filas de catálogo cuando su `imp_*` es true. */
async function completarCatalogo(
  payload: Record<string, any>,
  uuid: string,
  cfg: {
    imp: string
    llave: string
    rutaV2: string
    idCampo: string
    ids: number[]
    defaults: Record<string, any>
  }
): Promise<void> {
  if (payload[cfg.imp] !== true) {
    delete payload[cfg.llave]
    return
  }
  const existentes = Array.isArray(payload[cfg.llave]) ? payload[cfg.llave] : []
  const porId = new Map<number, Record<string, any>>()
  for (const f of existentes) {
    if (!f || typeof f !== 'object') continue
    const id = aNum(f[cfg.idCampo])
    if (id == null || !cfg.ids.includes(id) || porId.has(id)) continue
    porId.set(id, f)
  }
  const filasOut: Record<string, any>[] = []
  for (const id of cfg.ids) {
    const fila = porId.get(id) ?? { ...cfg.defaults }
    fila[cfg.idCampo] = id
    if (!esUuidValido(fila.uuid_registro)) {
      // Semilla idéntica a `uuidFilaSintetica` de la app: no duplica al re-enviar.
      fila.uuid_registro = await uuidDeterminista(`${uuid}|${cfg.rutaV2}|cat|${id}`)
    }
    filasOut.push(fila)
  }
  payload[cfg.llave] = filasOut
}

/* ─────────────── autocompresión del 400 flag↔fila ─────────────── */

/**
 * El servidor responde 400 "flag true sin filas" (o el simétrico) nombrando el
 * `imp_*` en `detail`. Réplica del self-heal del motor: apagar esa bandera,
 * quitar su clave y devolver el payload corregido para un único reintento.
 */
export function sanearPor400(
  payload: Record<string, any>,
  detail: string
): { payload: Record<string, any>; corregido: boolean } {
  const texto = String(detail ?? '')
  let corregido = false
  const salida = { ...payload }
  const encontrados = texto.match(/imp_[a-z_]+/gi) || []
  for (const flag of encontrados) {
    const clave = flag.toLowerCase()
    if (!(clave in salida)) continue
    delete salida[clave]
    const sec = POR_LLAVE[clave.replace(/^imp_/, '').replace(/_/g, '_')]
    if (sec) delete salida[sec.llave]
    for (const s of SECCIONES_V2) if (s.imp === clave) delete salida[s.llave]
    corregido = true
  }
  // Variante: el detail menciona la clave de sección (`proteccion`, `danos_viales`…).
  for (const s of SECCIONES_V2) {
    if ( salida[s.imp] === true && !(s.llave in salida) && new RegExp(`\\b${s.llave}\\b`).test(texto)) {
      delete salida[s.imp]
      corregido = true
    }
  }
  return { payload: salida, corregido }
}

/* ─────────────────────────── parser ─────────────────────────── */

export interface DocumentoParseado {
  form: any
  uuidEdanLocalidad: string
  idEdanLocalidad: number | null
  observacionEstado: string
  /** `uuid_registro` → foto (para hidratar `fotografia`/`uuidFotografia`). */
  fotosPorRegistro: Map<string, any>
  /** Filas que existen en el servidor (base para encolar DELETE). */
  filasServidor: FilaConocida[]
}

/** Aplana `{cabecera, ...secciones, fotos}` (la app hace lo mismo). */
function desembrizar(data: any): { cab: Record<string, any>; cuerpo: Record<string, any> } {
  if (!data || typeof data !== 'object') return { cab: {}, cuerpo: {} }
  const cab = data.cabecera && typeof data.cabecera === 'object' ? data.cabecera : data
  const cuerpo: Record<string, any> = { ...data }
  delete cuerpo.cabecera
  return { cab, cuerpo }
}

/** Wire → estado local de una fila (inverso de `serializar`). */
function hidratar(campo: string, f: Record<string, any>): Record<string, any> {
  const base: Record<string, any> = {
    id_seccion: f.uuid_registro ?? null,
    uuid_registro: f.uuid_registro ?? null,
    fotografia: f.fotografia ?? null,
    uuidFotografia: null,
    coordenadaLat: aNum(f.coordenada_lat),
    coordenadaLon: aNum(f.coordenada_lon)
  }
  switch (campo) {
    case 'impactoPoblacion':
      return {
        ...base,
        id_grupo_etario: aNum(f.id_grupo_etario),
        grupoEtario: String(f.rango ?? ''),
        marcado: aBool(f.marcado) || aEntero(f.fallecidos) > 0 || aEntero(f.heridos) > 0 ||
          aEntero(f.desaparecidos) > 0 || !!String(f.observaciones ?? '').trim(),
        fallecidos: aEntero(f.fallecidos),
        heridos: aEntero(f.heridos),
        desaparecidos: aEntero(f.desaparecidos),
        observaciones: String(f.observaciones ?? '')
      }
    case 'establecimientosSalud':
      return {
        ...base,
        nombreEstablecimiento: String(f.nombre_establecimiento ?? ''),
        comunidad: String(f.comunidad ?? ''),
        nivelAtencion: String(f.nivel_atencion ?? '') || null,
        danoParcial: aBool(f.dano_parcial),
        danoTotal: aBool(f.dano_total),
        medicosAfectados: aEntero(f.medicos_afectados),
        enfermerasAfectados: aEntero(f.enfermeras_afectadas ?? f.enfermeras_afectados),
        otrosAfectados: aEntero(f.otros_afectados),
        necesidadesInmediatas: String(f.necesidades_inmediatas ?? ''),
        observaciones: String(f.observaciones ?? '')
      }
    case 'danosViales':
      return {
        ...base,
        viaPuente: viaOPuente(f),
        tramo: String(f.tramo ?? ''),
        danoParcial: aBool(f.dano_parcial),
        danoTotal: aBool(f.dano_total),
        kmDanio: aNum(f.km_danio) ?? 0,
        necesidadesInmediatas: String(f.necesidades_inmediatas ?? ''),
        observaciones: String(f.observaciones ?? '')
      }
    case 'danosInfraPublica':
      return {
        ...base,
        comunidad: String(f.comunidad ?? ''),
        tipoEstructura: String(f.tipo_estructura ?? '') || null,
        danoParcial: aBool(f.dano_parcial),
        danoTotal: aBool(f.dano_total),
        observaciones: String(f.observaciones ?? '')
      }
    case 'serviciosBasicos':
      return {
        ...base,
        tipo: String(f.tipo ?? ''),
        afectado: aBool(f.afectado) || aBool(f.dano_parcial) || aBool(f.dano_total) ||
          !!String(f.necesidades_inmediatas ?? '').trim() || !!String(f.observaciones ?? '').trim(),
        danoParcial: aBool(f.dano_parcial),
        danoTotal: aBool(f.dano_total),
        necesidadesInmediatas: String(f.necesidades_inmediatas ?? ''),
        observaciones: String(f.observaciones ?? '')
      }
    case 'unidadesEducativas':
      return {
        ...base,
        nombreEstablecimiento: String(f.nombre_establecimiento ?? ''),
        comunidad: String(f.comunidad ?? ''),
        danoParcial: aBool(f.dano_parcial),
        danoTotal: aBool(f.dano_total),
        suspensionClases: aBoolNull(f.suspension_clases),
        perdidaMaterial: aBoolNull(f.perdida_material),
        funcionaAlbergue: aBoolNull(f.funciona_albergue),
        estudiantes: aEntero(f.estudiantes),
        profesores: aEntero(f.profesores),
        administrativos: aEntero(f.administrativos),
        observaciones: String(f.observaciones ?? '')
      }
    case 'danosAgricultura':
      return {
        ...base,
        idCultivo: aNum(f.id_cultivo),
        tipoCultivo: String(f.tipo_cultivo ?? ''),
        hectareasAfectadas: aNum(f.hectareas_afectadas) ?? 0,
        hectareasPerdidas: aNum(f.hectareas_perdidas) ?? 0,
        necesidadesInmediatas: String(f.necesidades_inmediatas ?? ''),
        observaciones: String(f.observaciones ?? '')
      }
    case 'danosPecuarios':
      return {
        ...base,
        idEspecie: aNum(f.id_especie),
        especie: String(f.especie ?? ''),
        raza: String(f.raza ?? ''),
        animalesAfectados: aEntero(f.animales_afectados),
        animalesMuertos: aEntero(f.animales_muertos),
        necesidadesInmediatas: String(f.necesidades_inmediatas ?? ''),
        observaciones: String(f.observaciones ?? '')
      }
    case 'infraProductiva':
      return {
        ...base,
        tipo: String(f.tipo ?? ''),
        danoParcial: aEntero(f.dano_parcial),
        danoTotal: aEntero(f.dano_total)
      }
    case 'proteccionVulnerables':
      return {
        ...base,
        idGrupoVulnerableCatalogo: aNum(f.id_grupo_vulnerable_catalogo ?? f.id_grupo_vulnerable),
        nombre: String(f.nombre_grupo ?? f?.grupo?.nombre ?? ''),
        mujeres: aEntero(f.mujeres),
        hombres: aEntero(f.hombres),
        apoyoPsicologico: aBoolNull(f.apoyo_psicologico),
        reposicionDocumentos: aBoolNull(f.reposicion_documentos),
        observaciones: String(f.observaciones ?? '')
      }
    case 'necesidadPrimeraRespuesta':
      return {
        ...base,
        busqueda: aBool(f.busqueda),
        salvamento: aBool(f.salvamento),
        evacuacion: aBool(f.evacuacion),
        observaciones: String(f.observaciones ?? '')
      }
    case 'necesidadSalud':
      return {
        ...base,
        numeroPersonas: aEntero(f.numero_personas),
        botiquines: aEntero(f.numero_personas) > 0 ? 1 : 0,
        otrasNecesidades: String(f.otras_necesidades ?? ''),
        observaciones: String(f.observaciones ?? '')
      }
    case 'necesidadHumanitaria':
      return {
        ...base,
        alimentos: aBool(f.alimentos),
        refugioVivienda: aBool(f.refugio_vivienda),
        ropaCama: aBool(f.ropa_cama),
        articulosHigiene: aBool(f.articulos_higiene),
        articulosCocina: aBool(f.articulos_cocina),
        prendasVestir: aBool(f.prendas_vestir),
        herramientas: aBool(f.herramientas),
        almacenamientoAgua: aBool(f.almacenamiento_agua),
        banos: aBool(f.banos),
        obsAlimentos: String(f.obs_alimentos ?? ''),
        obsRefugioVivienda: String(f.obs_refugio_vivienda ?? ''),
        obsRopaCama: String(f.obs_ropa_cama ?? ''),
        obsArticulosHigiene: String(f.obs_articulos_higiene ?? ''),
        obsArticulosCocina: String(f.obs_articulos_cocina ?? ''),
        obsPrendasVestir: String(f.obs_prendas_vestir ?? ''),
        obsHerramientas: String(f.obs_herramientas ?? ''),
        obsAlmacenamientoAgua: String(f.obs_almacenamiento_agua ?? ''),
        obsBanos: String(f.obs_banos ?? '')
      }
    case 'danosVivienda': {
      const hijos = Array.isArray(f.viviendas) ? f.viviendas : []
      return {
        ...base,
        comunidad: String(f.comunidad ?? ''),
        danoParcial: aEntero(f.dano_parcial),
        danoTotal: aEntero(f.dano_total),
        necesidadesInmediatas: String(f.necesidades_inmediatas ?? ''),
        observaciones: String(f.observaciones ?? ''),
        viviendas: hijos.map((h: any) => ({
          id_seccion: h.uuid_registro ?? null,
          uuid_registro: h.uuid_registro ?? null,
          tipoDano: String(h.tipo_dano ?? 'PARCIAL').trim().toLowerCase() === 'total' ? 'total' : 'parcial',
          coordenadaLat: aNum(h.coordenada_lat),
          coordenadaLon: aNum(h.coordenada_lon),
          fotografia: h.fotografia ?? null,
          uuidFotografia: null
        }))
      }
    }
    default:
      return { ...base, ...f }
  }
}

/** Lista (o objeto, o null) del server → array. */
function comoArray(v: any): any[] {
  if (v == null) return []
  if (Array.isArray(v)) return v.filter(Boolean)
  if (typeof v === 'object') {
    const claves = Object.keys(v)
    // Un 1:1 vacío (todas sus columnas en blanco) no es una fila.
    if (!claves.length) return []
    return [v]
  }
  return []
}

/**
 * Convierte la respuesta de `GET /edan/formularios/{ref}/completo` en el
 * objeto `form` del wizard. Tolerante: coordenadas/numéricos que el server
 * manda como STRING, 1:1 que llega como lista de 1, `danos_vivienda` como
 * objeto o como lista.
 */
export function parsearCompleto(data: any): DocumentoParseado {
  const { cab, cuerpo } = desembrizar(data)

  const fotos = comoArray(cuerpo.fotos ?? data?.fotos)
  const fotosPorRegistro = new Map<string, any>()
  for (const f of fotos) {
    const key = String(f.uuid_registro ?? '').trim().toLowerCase()
    if (!key || f.borrado_logico === true) continue
    const previa = fotosPorRegistro.get(key)
    if (!previa || String(f.fecha_modificacion ?? '') > String(previa.fecha_modificacion ?? '')) {
      fotosPorRegistro.set(key, f)
    }
  }

  const filasServidor: FilaConocida[] = []
  const form: any = {}

  const leer = (sec: SeccionV2): Record<string, any>[] => {
    const src = comoArray(cuerpo[sec.llave])
    const fuera: Record<string, any>[] = []
    src.forEach((raw, i) => {
      const h = hidratar(sec.campo, raw)
      const uid = String(h.uuid_registro ?? h.id_seccion ?? '').trim().toLowerCase()
      if (uid) {
        const foto = fotosPorRegistro.get(uid)
        if (foto) {
          h.uuidFotografia = foto.uuid_fotografia ?? null
          if (!h.fotografia) h.fotografia = foto.ruta_archivo ?? null
        }
        filasServidor.push({
          tipoEntidad: TIPO_ENTIDAD[sec.campo] || sec.llave,
          rutaV2: sec.rutaV2,
          uuidRegistro: uid,
          campo: sec.campo,
          row: raw
        })
      }
      fuera.push(h)
      void i
    })
    return fuera
  }

  // 1:N
  form.impactoPoblacion = leer(SECCIONES_V2.find((s) => s.campo === 'impactoPoblacion')!)
  form.establecimientosSalud = leer(SECCIONES_V2.find((s) => s.campo === 'establecimientosSalud')!)
  form.danosViales = leer(SECCIONES_V2.find((s) => s.campo === 'danosViales')!)
  form.danosInfraPublica = leer(SECCIONES_V2.find((s) => s.campo === 'danosInfraPublica')!)
  form.serviciosBasicos = leer(SECCIONES_V2.find((s) => s.campo === 'serviciosBasicos')!)
  form.unidadesEducativas = leer(SECCIONES_V2.find((s) => s.campo === 'unidadesEducativas')!)
  form.danosAgricultura = leer(SECCIONES_V2.find((s) => s.campo === 'danosAgricultura')!)
  form.danosPecuarios = leer(SECCIONES_V2.find((s) => s.campo === 'danosPecuarios')!)
  form.infraProductiva = leer(SECCIONES_V2.find((s) => s.campo === 'infraProductiva')!)
  form.proteccionVulnerables = leer(SECCIONES_V2.find((s) => s.campo === 'proteccionVulnerables')!)
  form.proteccion = { vulnerables: form.proteccionVulnerables }

  // 1:1 (incluida vivienda, que llega como objeto o lista de 1)
  const unoAUno = (campo: string): Record<string, any> => {
    const sec = SECCIONES_V2.find((s) => s.campo === campo)!
    const arr = leer(sec)
    return arr[0] ?? hidratar(campo, {})
  }
  form.necesidadPrimeraRespuesta = unoAUno('necesidadPrimeraRespuesta')
  form.necesidadSalud = unoAUno('necesidadSalud')
  form.necesidadHumanitaria = unoAUno('necesidadHumanitaria')
  const padreVivienda = unoAUno('danosVivienda')
  form.danosVivienda = padreVivienda.comunidad || (padreVivienda.viviendas || []).length
    ? [padreVivienda]
    : []

  // Cabecera
  const idEstado = aEntero(cab.id_edan_localidad_estado, 1)
  const bruto = cab.estado_localidad
  const idEstadoAnidado = bruto && typeof bruto === 'object'
    ? aNum(bruto.id_edan_localidad_estado ?? bruto.id)
    : null

  const impactos: Record<string, boolean> = {}
  const gruposServer = [
    ['poblacion', 'grup_poblacion'], ['salud', 'grup_salud'], ['infraestructura', 'grup_infraestructura'],
    ['servicios', 'grup_servicios'], ['educacion', 'grup_educacion'], ['vivienda', 'grup_vivienda'],
    ['agropecuario', 'grup_agropecuario'], ['proteccion', 'grup_proteccion'], ['necesidades', 'grup_necesidades']
  ] as const
  // Fuente de flags: cabecera (server) y también la raíz/cuerpo por si la
  // envoltura varía. `cab` gana sobre `cuerpo`.
  const srcFlags: Record<string, any> = { ...cuerpo, ...cab }
  const hayGrup = gruposServer.some(([, k]) => srcFlags[k] !== undefined && srcFlags[k] !== null)
  for (const [key, k] of gruposServer) {
    const porGrupo = hayGrup ? aBool(srcFlags[k]) : false
    const porImpFino = SECCIONES_V2.filter((s) => s.grupo === key).some((s) => aBool(srcFlags[s.imp]))
    const porImpGruesa = aBool(srcFlags[`imp_${key}`])
    // Prioridad: grup_* (server) cuando existen; pero se hace OR con imp_*
    // para no perder marcas si la respuesta viene mixta/inconsistente.
    impactos[key] = hayGrup ? (porGrupo || porImpFino || porImpGruesa) : (porImpGruesa || porImpFino)
  }

  // Fallback robusto (ref Flutter: gruposDesdeActivas / derivación por datos):
  // si una sección trae datos reales, su grupo debe quedar marcado aunque los
  // flags grup_*/imp_* no vengan. Esto reconstruye el wizard correctamente al
  // editar (GET /formularios/{ref}/completo).
  for (const sec of SECCIONES_V2) {
    if (impactos[sec.grupo]) continue
    const v = (form as any)[sec.campo]
    const tiene = sec.tipo === '1:1'
      ? (v && typeof v === 'object' && !Array.isArray(v) && filaConDatos(sec.campo, v))
      : Array.isArray(v) && v.some((r: any) => filaConDatos(sec.campo, r))
    // danosVivienda se guarda en form como array de 1 padre (1:1 en contrato).
    const tieneViv = sec.campo === 'danosVivienda' && Array.isArray(v) && v.some((r: any) => filaConDatos('danosVivienda', r))
    if (tiene || tieneViv) impactos[sec.grupo] = true
  }

  Object.assign(form, {
    uuid_edan_localidad: String(cab.uuid_edan_localidad ?? cuerpo.uuid_edan_localidad ?? '').trim(),
    id_edan_localidad: aNum(cab.id_edan_localidad ?? cuerpo.id_edan_localidad),
    id_edan_localidad_estado: idEstadoAnidado ?? idEstado,
    id_usuario: aNum(cab.id_usuario ?? cuerpo.id_usuario),
    /*
     * Geografía del documento. El servidor la devuelve desagregada
     * (`id_departamento` + `departamento: { nombre }`). Se conserva aquí para
     * que el superadmin (rol 1) pueda ver/editar la ubicación real del EDAN en
     * lugar de heredarla de su propio perfil. Los roles 6/7 no la usan: el
     * formulario sigue tomando la suya del token.
     */
    id_departamento: aNum(cab.id_departamento ?? cuerpo.id_departamento),
    id_provincia: aNum(cab.id_provincia ?? cuerpo.id_provincia),
    id_municipio: aNum(cab.id_municipio ?? cuerpo.id_municipio),
    departamento_nombre:
      cab.departamento && typeof cab.departamento === 'object'
        ? String(cab.departamento.nombre ?? '')
        : '',
    provincia_nombre:
      cab.provincia && typeof cab.provincia === 'object'
        ? String(cab.provincia.nombre ?? '')
        : '',
    municipio_nombre:
      cab.municipio && typeof cab.municipio === 'object'
        ? String(cab.municipio.nombre ?? '')
        : '',
    id_tipo_evento: aNum(cab.id_tipo_evento ?? cuerpo.id_tipo_evento) ?? 0,
    /*
     * Nombre legible del evento (campo LOCAL del wizard, no viaja al payload).
     * Solo se toma si el server lo devolvió anidado; si no, queda vacío y el
     * select usará el catálogo. Nada se inventa.
     */
    tipo_evento_nombre:
      cab.tipo_evento && typeof cab.tipo_evento === 'object'
        ? String(cab.tipo_evento.nombre ?? '')
        : '',
    idTipoLocalidad: aNum(cab.id_tipo_localidad ?? cuerpo.id_tipo_localidad) ?? 0,
    tipo_localidad: cab.tipo_localidad?.nombre ?? '',
    fecha_evento: String(cab.fecha_evento ?? '').slice(0, 10),
    fecha_llenado: String(cab.fecha_llenado ?? '').slice(0, 10),
    hora_evento: normalizarHora(cab.hora_evento),
    totalPoblacionAfectada: aEntero(cab.total_poblacion_afectada),
    totalFamiliasAfectadas: aEntero(cab.total_familias_afectadas),
    totalFamiliasDamnificadas: aEntero(cab.total_familias_damnificadas),
    localidad: {
      nombre: String(cab.localidad ?? cuerpo.localidad ?? '').trim(),
      impactos
    },
    responsable: {
      nombre: cab.usuario?.nombre ?? '',
      cargo: cab.usuario?.cargo ?? '',
      fono: cab.usuario?.celular ?? '',
      correo: cab.usuario?.correo ?? ''
    }
  })

  // Las viviendas viajan con foto en la HIJA: se enlazan por su uuid.
  for (const fila of form.danosVivienda as any[]) {
    for (const h of (fila.viviendas || [])) {
      const uid = String(h.uuid_registro ?? '').trim().toLowerCase()
      const foto = uid ? fotosPorRegistro.get(uid) : null
      if (foto) {
        h.uuidFotografia = foto.uuid_fotografia ?? null
        h.fotografia = h.fotografia ?? foto.ruta_archivo ?? null
      }
      filasServidor.push({
        tipoEntidad: 'vivienda', rutaV2: 'vivienda', uuidRegistro: uid,
        campo: 'viviendas', row: h, padreUuid: String(fila.uuid_registro || '')
      })
    }
  }

  return {
    form,
    uuidEdanLocalidad: form.uuid_edan_localidad,
    idEdanLocalidad: form.id_edan_localidad,
    observacionEstado: String(cab.observacion_estado ?? cuerpo.observacion_estado ?? ''),
    fotosPorRegistro,
    filasServidor
  }
}

/** Tipo de daño de una vivienda hija para el wire (el CHECK exige MAYÚSCULAS). */
export function tipoDanoParaWire(v: any): string {
  const t = String(v?.tipoDano ?? v?.tipo_dano ?? '').trim().toUpperCase()
  return t === 'TOTAL' ? 'TOTAL' : 'PARCIAL'
}
