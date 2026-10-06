import client from './client'
import { extraerData, extraerLista, extraerTotal } from './env'
import type { ParamsConsulta } from './crud'

/* ═══ NDVI (satélite) — grupo /ndvi ═══
   estadisticas/resumen · alertas · comunidad(+serie/evolucion) · escenas ·
   procesamiento/log · geojson/{bbox,mapa-calor} · ingestar (solo admin) */

function limpiar(params: ParamsConsulta): ParamsConsulta {
  const out: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v
  }
  return out
}

/** GET /ndvi/estadisticas/resumen — resumen global NDVI. */
export async function resumenNdvi() {
  const res = await client.get('/ndvi/estadisticas/resumen')
  return extraerData(res.data)
}

/** GET /ndvi/alertas — alertas por territorio (departamento/provincia/municipio). */
export async function alertasNdvi(params: { departamento?: number | string; provincia?: number | string; municipio?: number | string } = {}) {
  const res = await client.get('/ndvi/alertas', { params: limpiar(params) })
  return extraerData(res.data)
}

/** GET /ndvi/comunidad — comunidades con dato NDVI. */
export async function comunidadesNdvi(codigoComunidad?: string) {
  const res = await client.get('/ndvi/comunidad', { params: limpiar({ codigo_comunidad: codigoComunidad }) })
  return extraerLista(res.data)
}

/** GET /ndvi/comunidad/{codigo}/serie — serie temporal NDVI. */
export async function serieNdvi(codigoComunidad: string, params: { fecha_desde?: string; fecha_hasta?: string; limit?: number } = {}) {
  const res = await client.get(`/ndvi/comunidad/${encodeURIComponent(codigoComunidad)}/serie`, { params: limpiar(params) })
  return extraerData(res.data)
}

/** GET /ndvi/comunidad/{codigo}/evolucion — evolución por meses. */
export async function evolucionNdvi(codigoComunidad: string, meses?: number) {
  const res = await client.get(`/ndvi/comunidad/${encodeURIComponent(codigoComunidad)}/evolucion`, { params: limpiar({ meses }) })
  return extraerData(res.data)
}

/** GET /ndvi/escenas — escenas satelitales (skip/limit, nubes, fechas). */
export async function escenasNdvi(params: ParamsConsulta = {}) {
  const res = await client.get('/ndvi/escenas', { params: limpiar(params) })
  const items = extraerLista(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** GET /ndvi/procesamiento/log — log de ingesta. */
export async function logNdvi(params: { fecha_desde?: string; limit?: number } = {}) {
  const res = await client.get('/ndvi/procesamiento/log', { params: limpiar(params) })
  return extraerData(res.data)
}

/** GET /ndvi/geojson/mapa-calor — GeoJSON heat NDVI por territorio. */
export async function mapaCalorNdvi(params: { departamento?: number | string; provincia?: number | string; municipio?: number | string; nivel?: string } = {}) {
  const res = await client.get('/ndvi/geojson/mapa-calor', { params: limpiar(params) })
  return extraerData(res.data)
}

/** GET /ndvi/geojson/bbox — recorte por bounding box. */
export async function geojsonBbox(minLon: number, minLat: number, maxLon: number, maxLat: number) {
  const res = await client.get('/ndvi/geojson/bbox', { params: { min_lon: minLon, min_lat: minLat, max_lon: maxLon, max_lat: maxLat } })
  return extraerData(res.data)
}
