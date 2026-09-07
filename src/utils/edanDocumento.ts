import { toSnakeCase } from './camelCase'

/** Claves de solo UI de las filas 1:N; nunca se envían al servidor. */
const UI_KEYS = new Set(['marcado', 'expandido', 'personal', 'tipoOtros'])

/* ---------- Registro de secciones (espejo de edan_secciones_registry.dart) ---------- */

/** Checkbox de page01 → secciones que activa. */
export const CHECKBOX_SECCIONES: Record<string, string[]> = {
  poblacion: ['impacto_poblacion', 'primera_respuesta'],
  salud: ['salud_establecimientos', 'necesidad_salud'],
  infraestructura: ['danos_viales', 'danos_infra_publica'],
  servicios: ['servicios_basicos'],
  educacion: ['unidades_educativas'],
  vivienda: ['danos_vivienda'],
  agropecuario: ['danos_agricultura', 'danos_pecuarios', 'infra_productiva'],
  proteccion: ['proteccion'],
  necesidades: ['necesidad_humanitaria']
}

/** Sección → flags imp_* que setea (alineado a IMP_FLAG_POR_TABLA del backend). */
export const SECCION_FLAGS: Record<string, string[]> = {
  impacto_poblacion: ['imp_impacto_poblacion', 'imp_poblacion'],
  primera_respuesta: ['imp_primera_respuesta', 'imp_poblacion'],
  salud_establecimientos: ['imp_salud_establecimientos', 'imp_salud'],
  necesidad_salud: ['imp_necesidad_salud', 'imp_salud', 'imp_necesidades'],
  danos_viales: ['imp_danos_viales', 'imp_infraestructura'],
  danos_infra_publica: ['imp_danos_infra_publica', 'imp_infraestructura'],
  servicios_basicos: ['imp_servicios_basicos', 'imp_servicios'],
  unidades_educativas: ['imp_unidades_educativas', 'imp_educacion'],
  danos_vivienda: ['imp_danos_vivienda', 'imp_vivienda'],
  danos_agricultura: ['imp_danos_agricultura', 'imp_agropecuario'],
  danos_pecuarios: ['imp_danos_pecuarios', 'imp_agropecuario'],
  infra_productiva: ['imp_infra_productiva', 'imp_agropecuario'],
  proteccion: ['imp_proteccion'],
  necesidad_humanitaria: ['imp_necesidad_humanitaria', 'imp_necesidades']
}

/** Flag fino que gobierna la inclusión/omisión de cada sección en el documento. */
const SECCION_FINE_FLAG: Record<string, string> = {
  impacto_poblacion: 'imp_impacto_poblacion',
  primera_respuesta: 'imp_primera_respuesta',
  salud_establecimientos: 'imp_salud_establecimientos',
  necesidad_salud: 'imp_necesidad_salud',
  danos_viales: 'imp_danos_viales',
  danos_infra_publica: 'imp_danos_infra_publica',
  servicios_basicos: 'imp_servicios_basicos',
  unidades_educativas: 'imp_unidades_educativas',
  danos_vivienda: 'imp_danos_vivienda',
  danos_agricultura: 'imp_danos_agricultura',
  danos_pecuarios: 'imp_danos_pecuarios',
  infra_productiva: 'imp_infra_productiva',
  proteccion: 'imp_proteccion',
  necesidad_humanitaria: 'imp_necesidad_humanitaria'
}

const TODAS_LAS_SECCIONES = Object.keys(SECCION_FLAGS)

/** Pares checkbox/obs de necesidades humanitarias (página 11). */
const NECESIDADES_HU = [
  { key: 'alimentos', obs: 'obsAlimentos', k: 'alimentos', o: 'obs_alimentos' },
  { key: 'refugioVivienda', obs: 'obsRefugioVivienda', k: 'refugio_vivienda', o: 'obs_refugio_vivienda' },
  { key: 'ropaCama', obs: 'obsRopaCama', k: 'ropa_cama', o: 'obs_ropa_cama' },
  { key: 'articulosHigiene', obs: 'obsArticulosHigiene', k: 'articulos_higiene', o: 'obs_articulos_higiene' },
  { key: 'articulosCocina', obs: 'obsArticulosCocina', k: 'articulos_cocina', o: 'obs_articulos_cocina' },
  { key: 'prendasVestir', obs: 'obsPrendasVestir', k: 'prendas_vestir', o: 'obs_prendas_vestir' },
  { key: 'herramientas', obs: 'obsHerramientas', k: 'herramientas', o: 'obs_herramientas' },
  { key: 'almacenamientoAgua', obs: 'obsAlmacenamientoAgua', k: 'almacenamiento_agua', o: 'obs_almacenamiento_agua' },
  { key: 'banos', obs: 'obsBanos', k: 'banos', o: 'obs_banos' }
]

/* ---------- Utilidades ---------- */

export function generarUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/** Fecha local en formato ISO con offset Bolivia (-04:00), igual que la app. */
export function toBoliviaISO(d: Date = new Date()): string {
  const pad = (n: number, l = 2) => String(n).padStart(l, '0')
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.` +
    `${pad(d.getMilliseconds(), 3)}-04:00`
  )
}

export function hoyLocalISO(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Genera una fila 1:N con su id_seccion (clave de UPSERT) y fotografia. */
export function nuevaSeccion(): Record<string, any> {
  return { id_seccion: generarUUID(), fotografia: null, fecha_modificacion: toBoliviaISO() }
}

/** Asegura id_seccion / fecha_modificacion de un item antes de serializar. */
export function itemConSeccion(base: Record<string, any>): Record<string, any> {
  const item = { ...base }
  if (!item.id_seccion) item.id_seccion = generarUUID()
  if (!item.fecha_modificacion) item.fecha_modificacion = toBoliviaISO()
  if (item.fotografia === undefined) item.fotografia = null
  return item
}

function toCamelKey(k: string): string {
  return k.replace(/_([a-z])/g, (_, l) => l.toUpperCase())
}

export interface ContextoDocumento {
  idUsuario: number | null
  idDepartamento: number | null
  idProvincia: number | null
  idMunicipio: number | null
  horaEvento: string
  tipoLocalidadNombre: string | null
}

/* ---------- Banderas finas (derivadas de los datos) ---------- */

/**
 * Indica si una sección porta datos reales. Espejo del criterio
 * `recalcularFlagsImpacto()` de edan.dart: cualquier campo sustantivo
 * (texto, checkbox, numérico, foto) activa la sección.
 */
export function seccionTieneDatos(form: any, key: string): boolean {
  switch (key) {
    case 'impacto_poblacion':
      return (form.impactoPoblacion || []).some((g: any) =>
        g.marcado === true ||
        (g.fallecidos || 0) > 0 ||
        (g.heridos || 0) > 0 ||
        (g.desaparecidos || 0) > 0 ||
        !!(g.observaciones?.trim()))
    case 'primera_respuesta':
      return !!(
        form.necesidadPrimeraRespuesta?.busqueda ||
        form.necesidadPrimeraRespuesta?.salvamento ||
        form.necesidadPrimeraRespuesta?.evacuacion ||
        form.necesidadPrimeraRespuesta?.observaciones?.trim())
    case 'salud_establecimientos':
      return (form.establecimientosSalud || []).some((s: any) =>
        !!(s.nombreEstablecimiento?.trim()) ||
        !!(s.comunidad?.trim()) ||
        !!s.danoParcial ||
        !!s.danoTotal ||
        (s.medicosAfectados || 0) > 0 ||
        (s.enfermerasAfectados || 0) > 0 ||
        (s.otrosAfectados || 0) > 0 ||
        !!(s.necesidadesInmediatas?.trim()) ||
        !!s.fotografia)
    case 'necesidad_salud':
      return !!form.necesidadSalud && (
        !!form.necesidadSalud.botiquines ||
        (form.necesidadSalud.numeroPersonas || 0) > 0 ||
        !!(form.necesidadSalud.otrasNecesidades?.trim()) ||
        !!(form.necesidadSalud.observaciones?.trim()))
    case 'danos_viales':
      return (form.danosViales || []).some((d: any) =>
        !!(d.viaPuente?.trim()) ||
        !!(d.tramo?.trim()) ||
        !!d.danoParcial ||
        !!d.danoTotal ||
        (d.kmDanio || 0) > 0 ||
        !!(d.necesidadesInmediatas?.trim()) ||
        !!(d.observaciones?.trim()) ||
        !!d.fotografia)
    case 'danos_infra_publica':
      return (form.danosInfraPublica || []).some((d: any) =>
        !!(d.tipoEstructura?.trim()) ||
        !!(d.comunidad?.trim()) ||
        !!d.danoParcial ||
        !!d.danoTotal ||
        !!(d.observaciones?.trim()) ||
        !!d.fotografia)
    case 'servicios_basicos':
      return (form.serviciosBasicos || []).some((s: any) =>
        s?.afectado ||
        s?.danoParcial ||
        s?.danoTotal ||
        !!(s?.necesidadesInmediatas?.trim()) ||
        !!(s?.observaciones?.trim()))
    case 'unidades_educativas':
      return (form.unidadesEducativas || []).some((u: any) =>
        !!(u.nombreEstablecimiento?.trim()) ||
        !!(u.comunidad?.trim()) ||
        !!u.danoParcial ||
        !!u.danoTotal ||
        u.suspensionClases === true ||
        u.perdidaMaterial === true ||
        u.funcionaAlbergue === true ||
        (u.estudiantes || 0) > 0 ||
        (u.profesores || 0) > 0 ||
        (u.administrativos || 0) > 0 ||
        !!(u.observaciones?.trim()) ||
        !!u.fotografia)
    case 'danos_vivienda':
      return (form.danosVivienda || []).some((v: any) =>
        !!(v.comunidad?.trim()) ||
        (v.danoParcial || 0) > 0 ||
        (v.danoTotal || 0) > 0 ||
        !!(v.necesidadesInmediatas?.trim()) ||
        !!(v.observaciones?.trim()) ||
        !!v.fotografia)
    case 'danos_agricultura':
      return (form.danosAgricultura || []).some((a: any) =>
        !!(a.tipoCultivo?.trim()) ||
        (a.hectareasAfectadas || 0) > 0 ||
        (a.hectareasPerdidas || 0) > 0 ||
        !!(a.necesidadesInmediatas?.trim()) ||
        !!(a.observaciones?.trim()) ||
        !!a.fotografia)
    case 'danos_pecuarios':
      return (form.danosPecuarios || []).some((p: any) =>
        !!(p.especie?.trim()) ||
        !!(p.raza?.trim()) ||
        (p.animalesAfectados || 0) > 0 ||
        (p.animalesMuertos || 0) > 0 ||
        !!(p.necesidadesInmediatas?.trim()) ||
        !!(p.observaciones?.trim()) ||
        !!p.fotografia)
    case 'infra_productiva':
      return (form.infraProductiva || []).some((i: any) =>
        !!(i.tipo?.trim()) ||
        (i.danoParcial || 0) > 0 ||
        (i.danoTotal || 0) > 0 ||
        !!(i.observaciones?.trim()) ||
        !!i.fotografia)
    case 'proteccion':
      return (form.proteccion?.vulnerables || []).some((g: any) =>
        (g.mujeres || 0) > 0 ||
        (g.hombres || 0) > 0 ||
        g.apoyoPsicologico === true ||
        g.reposicionDocumentos === true ||
        !!(g.observaciones?.trim()))
    case 'necesidad_humanitaria':
      return !!form.necesidadHumanitaria && (
        NECESIDADES_HU.some((n) => !!form.necesidadHumanitaria[n.key]) ||
        NECESIDADES_HU.some((n) => !!(form.necesidadHumanitaria[n.obs]?.trim())))
    default:
      return false
  }
}

/**
 * Secciones activas = marcas de page01 ∪ secciones con datos reales.
 * Es el "corazón": solo viajan las secciones cuyo flag fino esté activo.
 */
function seccionesActivas(form: any): Set<string> {
  const activas = new Set<string>()
  const imp = form.localidad?.impactos || {}
  for (const box of Object.keys(CHECKBOX_SECCIONES)) {
    if (imp[box]) {
      for (const sec of CHECKBOX_SECCIONES[box]) activas.add(sec)
    }
  }
  for (const sec of TODAS_LAS_SECCIONES) {
    if (seccionTieneDatos(form, sec)) activas.add(sec)
  }
  return activas
}

/** Construye los 22 flags imp_* a partir de las secciones activas. */
function construirFlags(activas: Set<string>): Record<string, boolean> {
  const flags: Record<string, boolean> = {}
  for (const sec of activas) {
    for (const f of SECCION_FLAGS[sec] || []) flags[f] = true
  }
  return flags
}

function itemTieneDatos(item: Record<string, any>): boolean {
  const foto = item?.fotografia
  if (foto && typeof foto === 'string' && foto.trim()) return true
  return Object.keys(item).some((k) => {
    if (k === 'id_seccion' || k === 'fecha_modificacion') return false
    const v = item[k]
    return v !== null && v !== undefined && v !== '' && v !== 0 && v !== false
  })
}

/** Deduplica/acota una lista 1:N por su id de catálogo (igual que el servicio Flutter). */
function dedupePorClave(
  items: Record<string, any>[],
  claves: string[],
  maxItems: number
): Record<string, any>[] {
  const vistos = new Set<string>()
  const resultado: Record<string, any>[] = []
  for (const item of items || []) {
    if (!item || typeof item !== 'object') {
      resultado.push(item)
      continue
    }
    let id: any
    for (const k of claves) {
      const v = item[k]
      if (v !== null && v !== undefined && v !== '') {
        id = v
        break
      }
    }
    if (id !== undefined) {
      const strId = String(id)
      if (vistos.has(strId)) continue
      vistos.add(strId)
    }
    if (resultado.length >= maxItems) continue
    resultado.push(item)
  }
  return resultado
}

/* ---------- Construcción del documento v2 ---------- */

export function construirDocumento(form: any, ctx: ContextoDocumento): Record<string, any> {
  const activas = seccionesActivas(form)
  const flags = construirFlags(activas)

  const gruposImpacto = (form.impactoPoblacion || [])
    .filter((g: any) =>
      g.marcado === true ||
      (g.fallecidos || 0) > 0 ||
      (g.heridos || 0) > 0 ||
      (g.desaparecidos || 0) > 0 ||
      !!(g.observaciones?.trim()))
    .map((g: any) => {
      const base: Record<string, any> = {
        id_seccion: g.id_seccion,
        fecha_modificacion: g.fecha_modificacion,
        rango: g.grupoEtario,
        fallecidos: g.fallecidos || 0,
        heridos: g.heridos || 0,
        desaparecidos: g.desaparecidos || 0,
        observaciones: g.observaciones || ''
      }
      if (g.id_grupo_etario) base.id_grupo_etario = g.id_grupo_etario
      return itemConSeccion(base)
    })

  const gruposProteccion = (form.proteccion?.vulnerables || [])
    .filter((g: any) =>
      (g.mujeres || 0) > 0 ||
      (g.hombres || 0) > 0 ||
      g.apoyoPsicologico === true ||
      g.reposicionDocumentos === true ||
      !!(g.observaciones?.trim()))
    .map((g: any) => {
      const catalogoId = g.idGrupoVulnerableCatalogo ?? g.id_grupo_vulnerable ?? null
      return itemConSeccion({
        id_seccion: g.id_seccion,
        fecha_modificacion: g.fecha_modificacion,
        id_grupo_vulnerable: catalogoId,
        id_grupo_vulnerable_catalogo: catalogoId,
        nombre_grupo: g.nombre || g.nombreGrupo || '',
        mujeres: g.mujeres || 0,
        hombres: g.hombres || 0,
        total: (g.mujeres || 0) + (g.hombres || 0),
        apoyo_psicologico: g.apoyoPsicologico ?? false,
        reposicion_documentos: g.reposicionDocumentos ?? false,
        observaciones: g.observaciones || ''
      })
    })

  const pr = form.necesidadPrimeraRespuesta || {}
  const finalPrimeraRespuesta = {
    id_seccion: pr.id_seccion || generarUUID(),
    fecha_modificacion: pr.fecha_modificacion || toBoliviaISO(),
    busqueda: !!pr.busqueda,
    salvamento: !!pr.salvamento,
    evacuacion: !!pr.evacuacion,
    observaciones: pr.observaciones || ''
  }

  const ns = form.necesidadSalud || {}
  const finalNecesidadSalud = {
    id_seccion: ns.id_seccion || generarUUID(),
    fecha_modificacion: ns.fecha_modificacion || toBoliviaISO(),
    numero_personas: ns.numeroPersonas || 0,
    otras_necesidades: ns.otrasNecesidades || '',
    observaciones: ns.observaciones || ''
  }

  const hu = form.necesidadHumanitaria || {}
  const finalHumanitaria: Record<string, any> = {
    id_seccion: hu.id_seccion || generarUUID(),
    fecha_modificacion: hu.fecha_modificacion || toBoliviaISO()
  }
  for (const n of NECESIDADES_HU) {
    if (hu[n.key]) {
      finalHumanitaria[n.k] = true
      if (hu[n.obs] && hu[n.obs].trim()) finalHumanitaria[n.o] = hu[n.obs].trim()
    }
  }

  const finalServiciosBasicos = (form.serviciosBasicos || [])
    .filter((s: any) => s?.afectado || s?.danoParcial || s?.danoTotal || !!(s?.necesidadesInmediatas?.trim()) || !!(s?.observaciones?.trim()))
    .map((s: any) => itemConSeccion({
      id_seccion: s.id_seccion,
      fecha_modificacion: s.fecha_modificacion,
      tipo: s.tipo || '',
      dano_parcial: !!s.danoParcial,
      dano_total: !!s.danoTotal,
      necesidades_inmediatas: s.necesidadesInmediatas || '',
      observaciones: s.observaciones || '',
      fotografia: s.fotografia || null
    }))

  const mapaSeccion = (items: any[]) => (items || [])
    .filter((i: any) => i && typeof i === 'object')
    .map((i: any) => toSnakeCase(itemConSeccion(i)))
    .map((i: any) => {
      const sinUi = { ...i }
      for (const k of Object.keys(sinUi)) {
        if (UI_KEYS.has(k) || UI_KEYS.has(toCamelKey(k))) delete sinUi[k]
      }
      return sinUi
    })
    .filter(itemTieneDatos)

  const doc: Record<string, any> = {
    id_local: form.id_local,
    id_usuario: ctx.idUsuario,
    id_tipo_localidad: form.idTipoLocalidad || null,
    id_edan_localidad_estado: form.id_edan_localidad_estado ?? 1,
    tipo_localidad: ctx.tipoLocalidadNombre || null,
    id_tipo_evento: form.id_tipo_evento || null,
    id_departamento: ctx.idDepartamento,
    id_provincia: ctx.idProvincia,
    id_municipio: ctx.idMunicipio,
    fecha_llenado: form.fecha_llenado || hoyLocalISO(),
    fecha_evento: form.fecha_evento || null,
    hora_evento: ctx.horaEvento || null,
    total_poblacion_afectada: form.totalPoblacionAfectada || 0,
    total_familias_afectadas: form.totalFamiliasAfectadas || 0,
    total_familias_damnificadas: form.totalFamiliasDamnificadas || 0,
    localidad: (form.localidad?.nombre || '').trim(),
    ...flags,
    impacto_poblacion: dedupePorClave(gruposImpacto, ['id_grupo_etario'], 4),
    establecimientos_salud: mapaSeccion(form.establecimientosSalud),
    danos_viales: mapaSeccion(form.danosViales),
    danos_infra_publica: mapaSeccion(form.danosInfraPublica),
    servicios_basicos: finalServiciosBasicos,
    unidades_educativas: mapaSeccion(form.unidadesEducativas),
    danos_vivienda: mapaSeccion(form.danosVivienda),
    danos_agricultura: mapaSeccion(form.danosAgricultura),
    danos_pecuarios: mapaSeccion(form.danosPecuarios),
    infra_productiva: mapaSeccion(form.infraProductiva),
    proteccion: dedupePorClave(gruposProteccion, ['id_grupo_vulnerable_catalogo', 'id_grupo_vulnerable'], 8),
    fecha_modificacion: toBoliviaISO()
  }

  if (flags.imp_primera_respuesta) doc.necesidad_primera_respuesta = finalPrimeraRespuesta
  if (flags.imp_necesidad_salud) doc.necesidad_salud = finalNecesidadSalud
  if (flags.imp_necesidad_humanitaria) doc.necesidad_humanitaria = finalHumanitaria

  for (const sec of TODAS_LAS_SECCIONES) {
    const fineFlag = SECCION_FINE_FLAG[sec]
    if (!flags[fineFlag]) delete doc[sec]
  }

  return doc
}

/* ---------- Parseo de un documento v2 para edición ---------- */

function toCamelItem(x: Record<string, any>): Record<string, any> {
  const camel: Record<string, any> = {}
  for (const k of Object.keys(x || {})) {
    if (UI_KEYS.has(k)) continue
    const target = k.replace(/_([a-z])/g, (_, l) => l.toUpperCase())
    camel[target] = x[k]
    if (target === 'idGrupoVulnerableCatalogo' && camel.idGrupoVulnerable === undefined) {
      camel.idGrupoVulnerable = x[k]
    }
  }
  if (typeof camel.danoParcial === 'number') camel.danoParcial = camel.danoParcial > 0
  if (typeof camel.danoTotal === 'number') camel.danoTotal = camel.danoTotal > 0
  return camel
}

export function parseDocumento(raw: Record<string, any>): {
  form: any
  idEdanLocalidad: number | null
} {
  const d = toSnakeCase(raw)

  const gruposEtarios = (d.impacto_poblacion || []).map((hit: any) => ({
    id_seccion: hit?.id_seccion,
    fecha_modificacion: hit?.fecha_modificacion,
    id_grupo_etario: hit?.id_grupo_etario || null,
    grupoEtario: hit?.rango || '',
    fallecidos: hit?.fallecidos || 0,
    heridos: hit?.heridos || 0,
    desaparecidos: hit?.desaparecidos || 0,
    observaciones: hit?.observaciones || ''
  }))

  const vulnerables = (d.proteccion || []).map((p: any) => ({
    id_seccion: p?.id_seccion,
    fecha_modificacion: p?.fecha_modificacion,
    idGrupoVulnerableCatalogo: p?.id_grupo_vulnerable_catalogo ?? p?.id_grupo_vulnerable ?? null,
    nombre: p?.nombre_grupo || '',
    mujeres: p?.mujeres || 0,
    hombres: p?.hombres || 0,
    apoyoPsicologico: p?.apoyo_psicologico === true,
    reposicionDocumentos: p?.reposicion_documentos === true,
    observaciones: p?.observaciones || ''
  }))

  const primera = d.necesidad_primera_respuesta || {}
  const salud = d.necesidad_salud || {}
  const humanitaria = d.necesidad_humanitaria || {}

  const serviciosBasicos =
    (Array.isArray(d.servicios_basicos) ? d.servicios_basicos : [d.servicios_basicos])
      .filter(Boolean)
      .map((s: any) => {
        const afectado = !!(s.dano_parcial || s.dano_total || (s.necesidades_inmediatas || '').trim() || (s.observaciones || '').trim())
        return {
          id_seccion: s.id_seccion,
          fecha_modificacion: s.fecha_modificacion,
          tipo: s.tipo || '',
          afectado,
          danoParcial: !!s.dano_parcial,
          danoTotal: !!s.dano_total,
          necesidadesInmediatas: s.necesidades_inmediatas || '',
          observaciones: s.observaciones || '',
          fotografia: s.fotografia || null
        }
      })

  const form = {
    id_local: d.id_local || '',
    id_edan_localidad: d.id_edan_localidad || null,
    id_edan_localidad_estado: d.id_edan_localidad_estado ?? 1,
    id_usuario: d.id_usuario || null,
    id_tipo_evento: d.id_tipo_evento || 0,
    idTipoLocalidad: d.id_tipo_localidad || 0,
    id_departamento: d.id_departamento || null,
    id_provincia: d.id_provincia || null,
    id_municipio: d.id_municipio || null,
    hora_evento: d.hora_evento || '',
    fecha_evento: d.fecha_evento || '',
    fecha_llenado: d.fecha_llenado || '',
    localidad: {
      nombre: d.localidad || '',
      impactos: {
        poblacion: !!d.imp_poblacion,
        salud: !!d.imp_salud,
        infraestructura: !!d.imp_infraestructura,
        servicios: !!d.imp_servicios,
        educacion: !!d.imp_educacion,
        vivienda: !!d.imp_vivienda,
        agropecuario: !!d.imp_agropecuario,
        proteccion: !!d.imp_proteccion,
        necesidades: !!d.imp_necesidades
      }
    },
    totalPoblacionAfectada: d.total_poblacion_afectada || 0,
    totalFamiliasAfectadas: d.total_familias_afectadas || 0,
    totalFamiliasDamnificadas: d.total_familias_damnificadas || 0,
    impactoPoblacion: gruposEtarios,
    necesidadPrimeraRespuesta: {
      id_seccion: primera.id_seccion,
      fecha_modificacion: primera.fecha_modificacion,
      busqueda: !!primera.busqueda,
      salvamento: !!primera.salvamento,
      evacuacion: !!primera.evacuacion,
      observaciones: primera.observaciones || ''
    },
    establecimientosSalud: (d.establecimientos_salud || []).map((x: any) => toCamelItem(x)),
    danosViales: (d.danos_viales || []).map((x: any) => toCamelItem(x)),
    danosInfraPublica: (d.danos_infra_publica || []).map((x: any) => toCamelItem(x)),
    serviciosBasicos,
    unidadesEducativas: (d.unidades_educativas || []).map((x: any) => toCamelItem(x)),
    danosVivienda: (d.danos_vivienda || []).map((x: any) => ({
      ...toCamelItem(x),
      danoParcial: x.dano_parcial || 0,
      danoTotal: x.dano_total || 0
    })),
    danosAgricultura: (d.danos_agricultura || []).map((x: any) => toCamelItem(x)),
    danosPecuarios: (d.danos_pecuarios || []).map((x: any) => toCamelItem(x)),
    infraProductiva: (d.infra_productiva || []).map((x: any) => ({
      ...toCamelItem(x),
      danoParcial: x.dano_parcial || 0,
      danoTotal: x.dano_total || 0
    })),
    proteccion: {
      vulnerables
    },
    necesidadHumanitaria: {
      id_seccion: humanitaria.id_seccion,
      fecha_modificacion: humanitaria.fecha_modificacion,
      alimentos: !!humanitaria.alimentos,
      refugioVivienda: !!humanitaria.refugio_vivienda,
      ropaCama: !!humanitaria.ropa_cama,
      articulosHigiene: !!humanitaria.articulos_higiene,
      articulosCocina: !!humanitaria.articulos_cocina,
      prendasVestir: !!humanitaria.prendas_vestir,
      herramientas: !!humanitaria.herramientas,
      almacenamientoAgua: !!humanitaria.almacenamiento_agua,
      banos: !!humanitaria.banos,
      obsAlimentos: humanitaria.obs_alimentos || '',
      obsRefugioVivienda: humanitaria.obs_refugio_vivienda || '',
      obsRopaCama: humanitaria.obs_ropa_cama || '',
      obsArticulosHigiene: humanitaria.obs_articulos_higiene || '',
      obsArticulosCocina: humanitaria.obs_articulos_cocina || '',
      obsPrendasVestir: humanitaria.obs_prendas_vestir || '',
      obsHerramientas: humanitaria.obs_herramientas || '',
      obsAlmacenamientoAgua: humanitaria.obs_almacenamiento_agua || '',
      obsBanos: humanitaria.obs_banos || ''
    },
    necesidadSalud: {
      id_seccion: salud.id_seccion,
      fecha_modificacion: salud.fecha_modificacion,
      numeroPersonas: salud.numero_personas || 0,
      botiquines: salud.botiquines || 0,
      otrasNecesidades: salud.otras_necesidades || '',
      observaciones: salud.observaciones || ''
    },
    responsable: { nombre: '', cargo: '', fono: '', correo: '' }
  }
  return { form, idEdanLocalidad: d.id_edan_localidad || null }
}