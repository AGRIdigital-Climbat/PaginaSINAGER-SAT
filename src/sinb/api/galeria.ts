import client from './client'
import { extraerData, extraerLista, extraerTotal } from './env'
import type { ParamsConsulta } from './crud'

/* ═══ Galería de fotos de indicadores naturales — OpenAPI v2 (nuevo contrato) ═══
   Las rutas antiguas `/sinb/galeria/*` (evidencias, destacados, indicator,
   municipio) fueron RETIRADAS del backend. El contrato vigente es:

     GET    /sinb/indicador-natural/{id}/fotos         lista completa (sin
            paginación, más recientes primero)
     POST   /sinb/indicador-natural/{id}/fotos         multipart: file
            (JPG/PNG/WEBP/GIF/BMP/TIFF/HEIC, máx. 10 MB) + descripcion (≤500)
            — ambas requeridas → 201 · "Cualquier usuario autenticado"
     PUT    /sinb/indicador-natural/{id}/fotos/{foto}  { descripcion }
            — "Solo el autor de la foto puede editarla"
     DELETE /sinb/indicador-natural/{id}/fotos/{foto}  borra fila + archivo
            — "Solo el autor de la foto puede eliminarla"

   IMPORTANTE: el cliente axios trae Content-Type JSON por defecto; para que
   FastAPI parsee el multipart HAY que forzar 'multipart/form-data'.

   La galería global arma su listado consultando foto por indicador
   (fan-out con concurrencia limitada + caché por sesión). */

export interface UsuarioFoto {
  id?: number
  id_rol?: number
  nombre?: string
  usuario?: string
}

export interface FotoIndicador {
  id?: string
  id_indicador_natural?: string
  path_foto?: string
  url_descarga?: string
  descripcion?: string | null
  id_usuario_subio?: number
  usuario?: UsuarioFoto | null
  creado_en?: string
  actualizado_en?: string
}

/** Formatos admitidos por el POST (según spec) y su límite de peso. */
export const FOTO_MAX_BYTES = 10 * 1024 * 1024
export const FOTO_ACCEPT = '.jpg,.jpeg,.png,.webp,.gif,.bmp,.tiff,.tif,.heic,.heif'
const FOTO_EXTENSIONES = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tif', 'heic', 'heif']
export const FOTO_DESC_MAX = 500

/** Valida archivo antes de subirlo (extensión + peso). Devuelve '' si es válido. */
export function validarFoto(file: File | null): string {
  if (!file) return 'Seleccione una imagen.'
  const ext = (file.name.split('.').pop() || '').toLowerCase()
  if (!FOTO_EXTENSIONES.includes(ext)) return `Formato no admitido (.${ext}). Use JPG, PNG, WEBP, GIF, BMP, TIFF o HEIC.`
  if (file.size > FOTO_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1)
    return `La imagen pesa ${mb} MB; el máximo permitido es 10 MB.`
  }
  return ''
}

/** Extensión del archivo (JPG/PNG/WEBP/GIF…) a partir del path de la foto. */
export function formatoFoto(f: any): string {
  const r = f?.path_foto ?? f?.url_descarga ?? ''
  const m = /\.([a-z0-9]+)(?:\?|$)/i.exec(String(r))
  return m ? m[1].toUpperCase() : '—'
}

/** Fecha ISO de la foto (creado_en). */
export function fechaFoto(f: any): string | null {
  const v = f?.creado_en ?? f?.fecha ?? f?.fecha_subida ?? null
  if (!v) return null
  const n = new Date(String(v)).getTime()
  return Number.isFinite(n) ? String(v) : null
}

function limpiar(params: ParamsConsulta): ParamsConsulta {
  const out: ParamsConsulta = {}
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') out[k] = v
  }
  return out
}

/** GET /sinb/indicador-natural/{id}/fotos → { items, total }. */
export async function fotosIndicador(idIndicador: string, params: ParamsConsulta = {}) {
  const res = await client.get(
    `/sinb/indicador-natural/${encodeURIComponent(idIndicador)}/fotos`,
    { params: limpiar(params) }
  )
  const items = extraerLista<FotoIndicador>(res.data)
  const total = extraerTotal(res.data)
  return { items, total: total ?? items.length }
}

/** POST /sinb/indicador-natural/{id}/fotos — sube imagen + descripción. */
export async function subirFotoIndicador(
  idIndicador: string,
  file: File,
  descripcion: string
): Promise<FotoIndicador> {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('descripcion', descripcion)
  const res = await client.post(
    `/sinb/indicador-natural/${encodeURIComponent(idIndicador)}/fotos`,
    fd,
    { timeout: 60000, headers: { 'Content-Type': 'multipart/form-data' } }
  )
  return extraerData<FotoIndicador>(res.data)
}

/** PUT /sinb/indicador-natural/{id}/fotos/{id_foto} — actualiza la descripción. */
export async function editarFotoIndicador(
  idIndicador: string,
  idFoto: string,
  descripcion: string
): Promise<FotoIndicador> {
  const res = await client.put(
    `/sinb/indicador-natural/${encodeURIComponent(idIndicador)}/fotos/${encodeURIComponent(idFoto)}`,
    { descripcion }
  )
  return extraerData<FotoIndicador>(res.data)
}

/** DELETE /sinb/indicador-natural/{id}/fotos/{id_foto} — elimina (solo el dueño). */
export async function eliminarFotoIndicador(idIndicador: string, idFoto: string): Promise<void> {
  await client.delete(
    `/sinb/indicador-natural/${encodeURIComponent(idIndicador)}/fotos/${encodeURIComponent(idFoto)}`
  )
}

/* ─── Caché de fotos por indicador (compartida por sesión: la lista de
       fichas, la galería global y la ficha reutilizan lo mismo) ─── */

const cacheFotos = new Map<string, FotoIndicador[]>()
const enCurso = new Map<string, Promise<FotoIndicador[]>>()

export function limpiarCacheFotos(idIndicador?: string) {
  if (idIndicador) cacheFotos.delete(idIndicador)
  else cacheFotos.clear()
}

/** Fotos de un indicador con caché (una sola petición por indicador). */
export function fotosIndicadorCacheado(idIndicador: string): Promise<FotoIndicador[]> {
  const hit = cacheFotos.get(idIndicador)
  if (hit) return Promise.resolve(hit)
  const pend = enCurso.get(idIndicador)
  if (pend) return pend
  const p = fotosIndicador(idIndicador)
    .then((r) => {
      cacheFotos.set(idIndicador, r.items)
      return r.items
    })
    .finally(() => enCurso.delete(idIndicador))
  enCurso.set(idIndicador, p)
  return p
}

/**
 * Fan-out: fotos de TODOS los indicadores con concurrencia limitada
 * (la API no expone listado global de fotos). `onAvance(cargados)` avanza
 * durante la carga; los fallos individuales no rompen el conjunto.
 */
export async function todasLasFotos(
  idsIndicadores: string[],
  concurrencia = 8,
  onAvance?: (cargados: number, total: number) => void
): Promise<FotoIndicador[]> {
  const ids = [...new Set(idsIndicadores.filter(Boolean))]
  const out: FotoIndicador[] = []
  let cursor = 0
  let cargados = 0

  async function obrero() {
    while (cursor < ids.length) {
      const id = ids[cursor++]
      try {
        const lista = await fotosIndicadorCacheado(id)
        for (const f of lista) out.push(f)
      } catch {
        /* indicador sin fotos o error puntual: no detiene el barrido */
      }
      cargados++
      onAvance?.(cargados, ids.length)
    }
  }

  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(concurrencia, ids.length || 1)) }, obrero)
  )
  return out
}
