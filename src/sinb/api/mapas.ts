import client from './client'
import { extraerData } from './env'
import type { ParamsConsulta } from './crud'

/* ═══ Capas GeoJSON del mapa SIN-B — GET /sinb/mapa/{recurso}/geojson ═══
   Todas devuelven un FeatureCollection (se pasa tal cual a Leaflet). */

function limpiar(params: ParamsConsulta): ParamsConsulta {
  const out: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v
  }
  return out
}

async function geojson(ruta: string, params: ParamsConsulta = {}): Promise<any> {
  const res = await client.get(ruta, { params: limpiar(params) })
  return extraerData(res.data)
}

/** Comunidades (params: id_departamento, id_municipio). */
export function comunidadesGeoJson(params: ParamsConsulta = {}) {
  return geojson('/sinb/mapa/comunidades/geojson', params)
}

/** Comunidades SIN parámetros, con caché de sesión: para resolver
    nombre/municipio por código INE sin repetir la descarga (21k features). */
let comCache: Promise<any> | null = null
export function comunidadesGeoJsonCacheado(): Promise<any> {
  if (!comCache) {
    comCache = comunidadesGeoJson().catch((e: any) => {
      comCache = null
      throw e
    })
  }
  return comCache
}

/** Municipios (param: id_departamento). */
export function municipiosGeoJson(params: ParamsConsulta = {}) {
  return geojson('/sinb/mapa/municipios/geojson', params)
}

/** Municipios con `departamento`/`provincia` ANIDADOS ({id,codigo_ine,nombre}).
    Único endpoint con el que se puede disolver por departamento
    (en /sinb/mapa/municipios/geojson `departamento` viene como texto).
    Devuelve el FeatureCollection crudo, sin envolvente. */
export async function municipiosSharedGeoJson(): Promise<any> {
  const res = await client.get('/shared/municipios/geojson', { timeout: 60000 })
  const body = extraerData(res.data)
  if (body?.type !== 'FeatureCollection' || !Array.isArray(body?.features)) {
    throw new Error('El GeoJSON de municipios vino en un formato inesperado')
  }
  return body
}

/** Manzanos (param: id_municipio). */
export function manzanosGeoJson(params: ParamsConsulta = {}) {
  return geojson('/sinb/mapa/manzanos/geojson', params)
}

/** Pronósticos (param: id_departamento). */
export function pronosticosGeoJson(params: ParamsConsulta = {}) {
  return geojson('/sinb/mapa/pronosticos/geojson', params)
}
