import client from './client'
import { extraerData, extraerLista, extraerTotal } from './env'
import { crearCrudSinb, type CrudSinb, type ParamsConsulta } from './crud'

/* ═══ Pronósticos SIN-B ═══
   Estacional  GET/POST/PUT/DELETE /sinb/pronostico-largo[/{id}]
   + escenarios ANIDADOS POR BLOQUE (spec 1.4.0):
        POST   /{id}/item/{id_item}/escenario?id_escenario=&confianza=
       DELETE /{id}/item/{id_item}/escenario/{id_escenario}
   + observadores POST /sinb/pronostico/{id}/observadores, DELETE /{id}/observador/{id_usuario}
   Temporal    GET/POST/PUT/DELETE /sinb/pronostico-corto[/{id}]
   Digitales   GET /sinb/pronostico-digital/{diario,consultar,hourly} (solo lectura) */

export const estacionales: CrudSinb = crearCrudSinb('/sinb/pronostico-largo')
export const temporales: CrudSinb = crearCrudSinb('/sinb/pronostico-corto')
export const escenarios: CrudSinb = crearCrudSinb('/sinb/escenario')

/* Los filtros del spec 1.4.0 ya NO incluyen `id_campo_pronostico`
   (ese catálogo fue sustituido por /sinb/categoria-pronostico): ahora es
   `id_categoria` en ambos pronósticos y en el escenario. */

export interface FiltrosEstacional extends ParamsConsulta {
  skip?: number
  limit?: number
  id_categoria?: string
  fecha_emision_desde?: string
  fecha_emision_hasta?: string
  estado?: string
  id_usuario_subio?: number
  id_municipio?: number
}

export interface FiltrosTemporal extends ParamsConsulta {
  skip?: number
  limit?: number
  id_categoria?: string
  fecha_emision_desde?: string
  confianza?: string
  estado?: string
  codigo_comunidad?: string
}

function limpiar(params: ParamsConsulta): ParamsConsulta {
  const out: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v
  }
  return out
}

/** GET /sinb/pronostico-largo → { items, total }. */
export async function listarEstacionales(params: FiltrosEstacional = {}) {
  const res = await client.get('/sinb/pronostico-largo', { params: limpiar(params) })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/**
 * Trae TODOS los registros de un listado SIN-B en UNA llamada con
 * `todos=true` (la API nueva lo acepta y omite LIMIT/OFFSET). Si la
 * respuesta viene cortada en 100 (API vieja que ignora el parámetro),
 * cae al paginado skip/limit hasta agotar. Base de mapa y gráficos.
 */
async function traerTodos(
  endpoint: string,
  limpio: Record<string, any>,
  maxPaginas: number
): Promise<any[]> {
  const TAM = 100
  const primera = await client.get(endpoint, { params: { ...limpio, todos: true }, timeout: 60000 })
  const items = extraerLista(primera.data)
  if (items.length !== TAM) return items
  for (let p = 1; p < maxPaginas; p++) {
    const res = await client.get(endpoint, {
      params: { ...limpio, skip: p * TAM, limit: TAM },
      timeout: 60000
    })
    const lote = extraerLista(res.data)
    items.push(...lote)
    if (lote.length < TAM) break /* última página */
  }
  return items
}

/**
 * GET /sinb/pronostico-largo → TODOS los estacionales en 1 llamada
 * (`todos=true`, con fallback paginado). Mapa, gráficos y fichas.
 */
export async function listarTodosEstacionales(
  params: FiltrosEstacional = {},
  maxPaginas = 100
): Promise<{ items: any[]; total: number }> {
  const items = await traerTodos('/sinb/pronostico-largo', limpiar(params), maxPaginas)
  return { items, total: items.length }
}

/* ─── Barrido completo CON CACHÉ EN SESIÓN ───
   Las fichas de indicadores y el listado de fichas necesitan saber cuántos
   reportes mencionan cada indicador (cadena_biocultural.id_indicador_natural).
   Se consulta una vez y se reutiliza 5 min para no repetir las 3 páginas. */

const TTL_ESTACIONALES_MS = 5 * 60_000
let cacheEstacionales: { items: any[]; ts: number } | null = null
let pendienteEstacionales: Promise<any[]> | null = null

export function listarTodosEstacionalesCacheado(): Promise<any[]> {
  if (cacheEstacionales && Date.now() - cacheEstacionales.ts < TTL_ESTACIONALES_MS) {
    return Promise.resolve(cacheEstacionales.items)
  }
  if (pendienteEstacionales) return pendienteEstacionales
  pendienteEstacionales = listarTodosEstacionales()
    .then((r) => {
      cacheEstacionales = { items: r.items, ts: Date.now() }
      return r.items
    })
    .finally(() => { pendienteEstacionales = null })
  return pendienteEstacionales
}

/** Invalida la caché (p. ej. tras crear/editar un reporte). */
export function limpiarCacheEstacionales() {
  cacheEstacionales = null
}
export async function listarTemporales(params: FiltrosTemporal = {}) {
  const res = await client.get('/sinb/pronostico-corto', { params: limpiar(params) })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/**
 * GET /sinb/pronostico-corto → TODOS los temporales en 1 llamada
 * (`todos=true`, con fallback paginado). Mapa y gráficos.
 */
export async function listarTodosTemporales(
  params: FiltrosTemporal = {},
  maxPaginas = 100
): Promise<{ items: any[]; total: number }> {
  const items = await traerTodos('/sinb/pronostico-corto', limpiar(params), maxPaginas)
  return { items, total: items.length }
}

/**
 * POST /sinb/pronostico-largo/{id}/item/{id_item}/escenario — agrega un
 * escenario a UN BLOQUE (`pronosticos[]`) del pronóstico. El spec 1.4.0 declara
 * `id_escenario` (requerido) y `confianza` (ALTA|MEDIA|BAJA, opcional) como
 * **query params** (sin body); `probabilidad` quedó obsoleto.
 */
export async function crearEscenario(
  idPronostico: number | string,
  idItem: number | string,
  idEscenario: string,
  confianza?: string | null
) {
  const params: ParamsConsulta = { id_escenario: idEscenario }
  if (confianza) params.confianza = confianza
  const res = await client.post(
    `/sinb/pronostico-largo/${idPronostico}/item/${idItem}/escenario`,
    null,
    { params: limpiar(params) }
  )
  return extraerData(res.data)
}

/** DELETE /sinb/pronostico-largo/{id}/item/{id_item}/escenario/{id_escenario}. */
export async function eliminarEscenario(
  idPronostico: number | string,
  idItem: number | string,
  idEscenario: number | string
) {
  await client.delete(
    `/sinb/pronostico-largo/${idPronostico}/item/${idItem}/escenario/${idEscenario}`
  )
}

/**
 * POST /sinb/pronostico/{id}/observadores — body PronosticoObservadorCreate:
 * { tipo_pronostico, id_observadores[], confianza? } (NO lleva id_pronostico:
 * el id va en la ruta).
 */
export async function agregarObservadores(
  idPronostico: number | string,
  tipoPronostico: 'estacional' | 'temporal',
  idObservadores: number[],
  confianza?: string | null
) {
  const body: any = {
    tipo_pronostico: tipoPronostico,
    id_observadores: idObservadores
  }
  if (confianza) body.confianza = confianza
  const res = await client.post(`/sinb/pronostico/${idPronostico}/observadores`, body)
  return extraerData(res.data)
}

/** DELETE /sinb/pronostico/{id}/observador/{id_usuario}?tipo_pronostico=… (query OBLIGATORIO). */
export async function quitarObservador(
  idPronostico: number | string,
  idUsuario: number | string,
  tipoPronostico: 'estacional' | 'temporal'
) {
  await client.delete(`/sinb/pronostico/${idPronostico}/observador/${idUsuario}`, {
    params: { tipo_pronostico: tipoPronostico }
  })
}

/* ═══ Digitales (Open-Meteo, solo lectura) ═══ */

export interface FiltrosDigitales extends ParamsConsulta {
  id_departamento?: number
  id_provincia?: number
  id_municipio?: number
  fecha_desde?: string
  fecha_hasta?: string
  skip?: number
  limit?: number
}

/** GET /sinb/pronostico-digital/diario → { items, total } (filtra por territorio).
    `cfg.timeout` sube el tiempo límite para las cargas de 5+ páginas (mapa). */
export async function listarDigitales(
  params: FiltrosDigitales = {},
  cfg: { timeout?: number } = {}
) {
  const res = await client.get('/sinb/pronostico-digital/diario', {
    params: limpiar(params),
    ...(cfg.timeout ? { timeout: cfg.timeout } : {})
  })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** GET /sinb/pronostico-digital/consultar — 1 municipio → 16 días (solo lectura). */
export async function consultarDigital(idMunicipio: number | string, opciones: { tipo?: 'daily' | 'hourly' } = {}) {
  const res = await client.get('/sinb/pronostico-digital/consultar', {
    params: limpiar({ id_municipio: idMunicipio, ...opciones })
  })
  return extraerData(res.data)
}

/** GET /sinb/pronostico-digital/mapa — TODOS los municipios para el mapa.
    `todos_los_dias: true` (default) → 343 × 16 = 5.488 registros en 1 llamada;
    `false` + `fecha` → sólo ese día (343 registros). Devuelve además
    id_departamento, id_provincia, latitud y longitud (no trae sunrise/sunset). */
export async function consultarMapaDigital(
  opciones: { todosLosDias?: boolean; fecha?: string; timeout?: number } = {}
) {
  const { todosLosDias, fecha, timeout, ...resto } = opciones
  const params: ParamsConsulta = { ...resto }
  if (todosLosDias !== undefined) params.todos_los_dias = todosLosDias
  if (fecha) params.fecha = fecha
  const res = await client.get('/sinb/pronostico-digital/mapa', {
    params: limpiar(params),
    ...(timeout ? { timeout } : {})
  })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** GET /sinb/pronostico-digital/hourly/{lat}/{lon} — hourly por coordenadas. */
export async function consultarHourly(latitud: number, longitud: number, horas = 48) {
  const res = await client.get(
    `/sinb/pronostico-digital/hourly/${latitud}/${longitud}`,
    { params: limpiar({ horas }), timeout: 60000 }
  )
  return extraerData(res.data)
}

/** GET /sinb/pronostico-digital/diario/{id_municipio} — diario de un municipio. */
export async function digitalPorMunicipio(idMunicipio: number | string) {
  const res = await client.get(`/sinb/pronostico-digital/diario/${idMunicipio}`)
  return extraerData(res.data)
}

/* ═══ Pronóstico por COMUNIDAD (spec 1.4.0) ═══
   GET /sinb/pronostico-comunidad/{codigo_ine} → 16 días, mismo formato
   que el endpoint de municipio, incluye coordenadas y nombre.
   GET /sinb/pronostico-comunidad?latitud=&longitud= → 16 días por coords. */

/** GET /sinb/pronostico-comunidad/{codigo_ine} — 16 días de una comunidad. */
export async function consultarPronosticoComunidad(codigoIne: string) {
  const res = await client.get(`/sinb/pronostico-comunidad/${encodeURIComponent(codigoIne)}`, {
    timeout: 60000
  })
  return extraerData(res.data)
}

/** GET /sinb/pronostico-comunidad?latitud=&longitud= — 16 días por coordenadas. */
export async function consultarPronosticoCoords(latitud: number, longitud: number) {
  const res = await client.get('/sinb/pronostico-comunidad', {
    params: { latitud, longitud },
    timeout: 60000
  })
  return extraerData(res.data)
}
