import { catalogosService } from '../api/catalogos'
import { censoService } from '../api/censo'
import type { ProgresoDescarga } from '../api/censo'

const IDB_NAME = 'sinagersat_geo'
const IDB_STORE = 'cache'
const IDB_KEY = 'municipios_geojson_v1'

let memCache: Promise<any> | null = null

function idbOpen(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'))
      return
    }
    const req = indexedDB.open(IDB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbGet(): Promise<any | null> {
  try {
    const db = await idbOpen()
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY)
      req.onsuccess = () => resolve(req.result ?? null)
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

async function idbSet(value: any) {
  try {
    const db = await idbOpen()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(value, IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    /* persistencia opcional */
  }
}

export async function clearGeoJsonCache() {
  memCache = null
  try {
    const db = await idbOpen()
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).delete(IDB_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
  } catch {
    /* noop */
  }
}

export interface GeoScope {
  idDepartamento?: number | null
  idProvincia?: number | null
  idMunicipio?: number | null
}

/** GeoJSON de todos los municipios (343 features), cacheado en memoria + IndexedDB. */
export async function getMunicipiosGeoJson(): Promise<any> {
  if (!memCache) {
    memCache = (async () => {
      const fromDb = await idbGet()
      if (fromDb && fromDb?.type === 'FeatureCollection' && Array.isArray(fromDb?.features)) return fromDb
      const geo = await catalogosService.getGeoJson()
      if (geo && geo?.type === 'FeatureCollection') void idbSet(geo)
      return geo
    })().catch((e) => {
      memCache = null
      throw e
    })
  }
  return memCache
}

export async function getMunicipioGeoJson(idMunicipio: number): Promise<any> {
  const { data } = await catalogosService.getMunicipioGeoJson(idMunicipio)
  return data
}

const comMem = new Map<string, Promise<any> | null>()
const manMem = new Map<string, Promise<any> | null>()

/** GeoJSON de comunidades del censo 2024, cached en memoria por municipio. */
export async function getComunidadesGeoJson(idMunicipio?: number, onProgress?: ProgresoDescarga): Promise<any> {
  const key = String(idMunicipio ?? '')
  if (!comMem.has(key)) {
    comMem.set(key, censoService.comunidadesGeoJson(idMunicipio, onProgress).catch((e) => {
      comMem.delete(key)
      throw e
    }))
  }
  return comMem.get(key)!
}

/** GeoJSON de manzanos del censo 2024, cached en memoria por municipio. */
export async function getManzanosGeoJson(idMunicipio?: number, onProgress?: ProgresoDescarga): Promise<any> {
  const key = String(idMunicipio ?? '')
  if (!manMem.has(key)) {
    manMem.set(key, censoService.manzanosGeoJson(idMunicipio, onProgress).catch((e) => {
      manMem.delete(key)
      throw e
    }))
  }
  return manMem.get(key)!
}

const num = (v: any): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Recorta el FeatureCollection de municipios al alcance pedido. La unidad mínima es el municipio. */
export function filtrarGeoJson(geo: any, scope: GeoScope): any {
  if (!geo || !Array.isArray(geo.features)) return { type: 'FeatureCollection', features: [] }
  const d = num(scope.idDepartamento)
  const p = num(scope.idProvincia)
  const m = num(scope.idMunicipio)
  const features = geo.features.filter((f: any) => {
    const pr = f?.properties || {}
    if (m != null && num(pr.id) !== m) return false
    if (d != null && num(pr.departamento?.id) !== d) return false
    if (p != null && num(pr.provincia?.id) !== p) return false
    return true
  })
  return { type: 'FeatureCollection', features }
}

/**
 * Disuelve el GeoJSON de municipios agrupando por departamento o provincia.
 * Devuelve un FeatureCollection de MultiPolygon con properties { id, nombre, codigo_ine,
 * departamento }. No realiza un dissolve topológico: une las geometrías de sus municipios,
 * suficiente para renderizar el contorno y colorear por nivel.
 */
export function disolverPor(geo: any, campo: 'departamento' | 'provincia'): any {
  const grupos = new Map<number, { props: any; coords: any[] }>()
  for (const f of (geo?.features || [])) {
    const tipo = f?.geometry?.type
    if (tipo !== 'MultiPolygon' && tipo !== 'Polygon') continue
    const pr = f.properties || {}
    const g = pr[campo] || {}
    const id = num(g.id)
    if (id == null) continue
    let grupo = grupos.get(id)
    if (!grupo) {
      grupo = { props: { ...g }, coords: [] }
      grupos.set(id, grupo)
    }
    if (campo === 'provincia') {
      const dep = f?.properties?.departamento
      if (dep && !grupo.props.departamento) grupo.props.departamento = dep
    }
    const coords = tipo === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
    grupo.coords.push(...coords)
  }
  const features = [...grupos.values()]
    .map(g => ({
      type: 'Feature',
      properties: {
        id: num(g.props.id),
        nombre: g.props.nombre || '',
        codigo_ine: g.props.codigo_ine || '',
        departamento: campo === 'departamento' ? null : (g.props.departamento || null)
      },
      geometry: { type: 'MultiPolygon', coordinates: g.coords }
    }))
    .sort((a, b) => String(a.properties.nombre).localeCompare(String(b.properties.nombre), 'es', { sensitivity: 'base' }))
  return { type: 'FeatureCollection', name: `${campo}s`, features }
}