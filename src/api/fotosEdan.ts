import { API_V2_BASE_URL } from './config'
import { apiV2 } from './edanV2'
import { toCamelCase } from '../utils/camelCase'

/* ═══════════════════════════════════════════════════════════════════
   FOTOS EDAN v2 — listado + descarga por uuid/url_descarga.
   Sin fallback v1 (`/upload/descargar`): una foto que no resuelve por
   v2 queda sin miniatura (decisión de producto, Ruta 2/4 del plan).
   ═══════════════════════════════════════════════════════════════════ */

/**
 * GET /edan/fotografias (v2) — listado de metadata (uuid, tipo_entidad,
 * uuid_registro, ruta_archivo, url_descarga) con `skip/limit(≤1000)` y
 * `total` real. Filtros AND: `id_edan_localidad` (id|uuid), `id_municipio`,
 * `id_usuario`, `tipo_entidad`, `fecha_creacion_*`, `fecha_modificacion_*`.
 * El backend NO escopea por rol (solo token): el cliente envía el alcance.
 */
export async function listarFotos(
  params: Record<string, any> = {},
  skip = 0,
  limit = 1000
): Promise<{ items: any[]; total: number | null }> {
  const q: Record<string, any> = {}
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') q[k] = v
  })
  const { data } = await apiV2.get('/edan/fotografias', { params: { skip, limit, ...q } })
  const body = data?.data ?? data
  const raw = Array.isArray(body)
    ? body
    : body?.items ?? body?.fotografias ?? body?.results ?? body?.records ?? []
  const items = Array.isArray(raw) ? raw.map(toCamelCase) : []
  const totalRaw = data?.total ?? body?.total
  const totalNum = Number(totalRaw)
  const total = Number.isFinite(totalRaw) && totalNum >= 0 ? totalNum : null
  return { items, total }
}

/**
 * Normaliza `url_descarga` al origen actual (en dev el proxy Vite vive bajo
 * `/api-climbat`; una URL relativa `/api/v2/...` se reescribe al prefijo).
 */
function resolverUrlDescarga(url: string): string {
  if (!url) return ''
  if (url.startsWith('http') || url.startsWith('blob:') || url.startsWith('data:')) return url
  if (url.startsWith('/api/v2/')) return `${API_V2_BASE_URL}${url.slice('/api/v2'.length)}`
  return url
}

/** URL de descarga de una fila de `GET /edan/fotografias` (v2, por uuid). */
export function urlDescargaFoto(item: any): string {
  if (!item) return ''
  const directa = resolverUrlDescarga(String(item.urlDescarga ?? item.url_descarga ?? ''))
  if (directa) return directa
  const uuid = String(item.uuidFotografia ?? item.uuid_fotografia ?? '')
  return uuid ? `${API_V2_BASE_URL}/edan/fotografias/${uuid}/descargar` : ''
}

/* ── Descarga de blobs con caché + cola de 6 peticiones concurrentes ── */

const blobCache = new Map<string, Promise<string | null>>()
let activas = 0
const espera: Array<() => void> = []
const MAX_CONCURRENTES = 6

function tomarSlot(): Promise<void> {
  if (activas < MAX_CONCURRENTES) {
    activas++
    return Promise.resolve()
  }
  return new Promise<void>((res) => espera.push(() => { activas++; res() }))
}

function liberarSlot() {
  activas--
  const next = espera.shift()
  if (next) next()
}

/**
 * Descarga una foto (url absolute o relativa v2) como objectURL, con Bearer
 * token, caché por url (la promesa se cachea: éxito o fallo) y cola de 6.
 */
export function descargarFotoBlob(url: string): Promise<string | null> {
  const u = resolverUrlDescarga(url)
  if (!u) return Promise.resolve(null)
  const previa = blobCache.get(u)
  if (previa) return previa
  const p = (async () => {
    await tomarSlot()
    try {
      const token = localStorage.getItem('rea_token')
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}
      const resp = await fetch(u, { headers })
      if (!resp.ok) return null
      return URL.createObjectURL(await resp.blob())
    } catch {
      return null
    } finally {
      liberarSlot()
    }
  })()
  blobCache.set(u, p)
  return p
}

/** Revoca todos los objectURLs descargados (llamar al desmontar la vista). */
export function limpiarFotoCache() {
  blobCache.forEach((p) => {
    p.then((url) => {
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url)
    }).catch(() => { /* noop */ })
  })
  blobCache.clear()
}
