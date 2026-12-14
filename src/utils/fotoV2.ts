/**
 * Fotos V2 — réplica del canal de la app Flutter (`image_service.dart:30-73`,
 * `edan_boton_sacar_foto.dart:203-311`, `edan_uuid_helper.dart:41-52`).
 *
 * Reglas que importan porque el servidor las verifica:
 *  - El `sha256` se calcula sobre el **binario final que se sube**, no sobre el
 *    archivo original. El motor de la app rechaza descargas cuyo digest no
 *    coincide (`sha256 no coincide`), así que un hash del pre-canvas rompe la
 *    verificación.
 *  - Sin EXIF: la app pasa `keepExif: false`; el GPS NO vive en el JPEG, vive
 *    en las columnas `coordenada_lat/lon` de la fila dueña.
 *  - Tope blando ~300 KB: primera pasada 1280 px @ q0.75; si sigue arriba del
 *    tope, segunda pasada sobre la SALIDA de la primera con 1024 px @ q0.65;
 *    si el resultado es más grande que el original, se queda con el original
 *    ("perder evidencia es peor que una foto pesada").
 */

export interface ResultadoOptimizar {
  blob: Blob
  mime: string
  extension: string
  bytes: number
  comprimido: boolean
}

const LIMITE_BYTES = 300 * 1024

/** Niveles idénticos a la app: [[1280, 75], [1024, 65]]. */
const NIVELES: Array<[number, number]> = [[1280, 75], [1024, 65]]

function extensionDesdeMime(mime: string): string {
  const sub = (mime.split('/')[1] || 'jpeg').toLowerCase()
  if (sub === 'jpeg' || sub === 'jpg') return 'jpg'
  if (sub === 'png') return 'png'
  if (sub === 'webp') return 'webp'
  if (sub === 'gif') return 'gif'
  return 'jpg'
}

/**
 * Dibuja la imagen en un canvas con el lado mayor limitado a `maxLado` y
 * reencodea a JPEG en `calidad`. La orientación se respeta delegando en
 * `createImageBitmap({ imageOrientation: 'from-image' })` — un `drawImage`
 * sobre un `<img>` con EXIF de rotación pintaría la foto torcida.
 */
async function redibujar(
  fuente: Blob,
  maxLado: number,
  calidad: number
): Promise<Blob> {
  const bitmap = await createImageBitmap(fuente as any, {
    imageOrientation: 'from-image'
  } as ImageBitmapOptions)

  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * escala))
  const h = Math.max(1, Math.round(bitmap.height * escala))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close?.()
    throw new Error('canvas no disponible')
  }
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('toBlob devolvió null'))),
      'image/jpeg',
      calidad
    )
  })
}

/**
 * Comprime según la política de la app. Cualquier falla devuelve el original
 * sin tocar: la captura nunca se pierde por un problema de compresión.
 */
export async function optimizarFoto(file: Blob): Promise<ResultadoOptimizar> {
  const mimeOriginal = file.type || 'image/jpeg'
  const extOriginal = extensionDesdeMime(mimeOriginal)
  const original: ResultadoOptimizar = {
    blob: file,
    mime: mimeOriginal,
    extension: extOriginal,
    bytes: file.size,
    comprimido: false
  }

  // Los GIF animados no se reencodean (se perdería la animación).
  if (mimeOriginal === 'image/gif') return original

  try {
    let actual = file
    let mime = 'image/jpeg'
    for (const [lado, q] of NIVELES) {
      const salida = await redibujar(actual, lado, q / 100)
      mime = salida.type || 'image/jpeg'
      // Si "optimizar" salió más grande, quedarse con lo previo.
      if (salida.size >= actual.size) break
      actual = salida
      if (actual.size <= LIMITE_BYTES) break
    }
    if (actual === file) return original
    return {
      blob: actual,
      mime,
      extension: extensionDesdeMime(mime),
      bytes: actual.size,
      comprimido: true
    }
  } catch {
    return original
  }
}

/** sha256 en hex minúsculo del blob que se va a subir (espejo de la app). */
export async function sha256Blob(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer()
  const digest = await crypto.subtle.digest('SHA-256', buf)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

/* ─────────────── cola de fotos pendientes (paridad `cola_fotos`) ───────────────
 *
 * La app guarda cada foto en SQLite (`fotografias` + `cola_fotos`) con su
 * `uuid_fotografia`, la fila dueña, `estado`, `intentos`, `ultimo_error` y
 * `fecha_proximo_intento`. La cola sobrevive a reinicios y el motor la vacía
 * DESPUÉS de confirmar la fila dueña (`POST /formularios/completo`).
 *
 * La web replica ese contrato con IndexedDB: el binario ya no vive solo en
 * memoria, así que una foto capturada no se pierde si la pestaña se recarga
 * o si la subida falla y se reintenta más tarde.
 *
 * Estados (los mismos de la app):
 *   pendiente  → en cola, se reintenta (con backoff exponencial)
 *   subiendo   → intento en curso
 *   rechazado  → 400/403/404/422: reintentar solo no sirve (dato/permiso/orden)
 *   error      → archivo local perdido o 401 (sesión)
 */

export type EstadoFoto = 'pendiente' | 'subiendo' | 'rechazado' | 'error'

/**
 * Una fila dueña puede tener fotos pendientes que aún no se suben: la app solo
 * sube fotos cuando la fila está `confirmado` en el servidor, así que la web
 * encola aquí y vacía la cola después del `/completo` exitoso.
 */
export interface FotoPendiente {
  /** Token que queda en `item.fotografia` (`pend:<uuid>`). */
  token: string
  uuidFotografia: string
  /** Binario final que se sube (ya optimizado si se capturó desde la web). */
  file: File
  mime: string
  nombre: string
  /** true si `file` ya pasó por `optimizarFoto` (evita recomprimir). */
  optimizada: boolean
  /** `tipo_entidad` canónico (nombre de tabla; `vivienda` para las hijas). */
  tipoEntidad: string | null
  uuidRegistro: string | null
  /** Localidad dueña: permite retomar la cola al reabrir el EDAN. */
  uuidLocalidad: string | null
  estado: EstadoFoto
  intentos: number
  ultimoError: string | null
  /** epoch ms; `null` = se puede intentar ya. */
  fechaProximoIntento: number | null
  creada: number
}

export function nuevaUuidFoto(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (crypto.getRandomValues(new Uint8Array(1))[0]! & 15) >> 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/* ─────────────── registro de fotos pendientes (token en `fotografia`) ───────────────
 *
 * El componente de foto NO sube al instante: guarda el binario aquí y deja en la
 * fila el token `pend:<uuid_fotografia>`. La vista materializa ese token contra
 * `POST /edan/fotografias` DESPUÉS de confirmar el documento, que es el mismo
 * orden que respeta la app (una foto solo sube cuando su fila dueña está
 * confirmada en el servidor).
 */

export const PENDIENTE_PREFIX = 'pend:'

const IDB_NOMBRE = 'rea_edan_fotos'
const IDB_STORE = 'cola_fotos'

let idbPromise: Promise<IDBDatabase | null> | null = null

/** Abre (o crea) la base de la cola. `null` si IndexedDB no está disponible. */
function abrirBd(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  if (idbPromise) return idbPromise
  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NOMBRE, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: 'token' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
      req.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return idbPromise
}

async function idbPut(rec: FotoPendiente): Promise<void> {
  const db = await abrirBd()
  if (!db) return
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(rec)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  } catch { /* la cola sigue en memoria */ }
}

async function idbDelete(token: string): Promise<void> {
  const db = await abrirBd()
  if (!db) return
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).delete(token)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
      tx.onabort = () => resolve()
    })
  } catch { /* se limpia al hidratar */ }
}

async function idbAll(): Promise<FotoPendiente[]> {
  const db = await abrirBd()
  if (!db) return []
  try {
    return await new Promise<FotoPendiente[]>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).getAll()
      req.onsuccess = () => resolve((req.result || []) as FotoPendiente[])
      req.onerror = () => resolve([])
      tx.onabort = () => resolve([])
    })
  } catch {
    return []
  }
}

/** Backoff de la app: `2 << intentos` segundos, tope 1 h. */
export function backoffFoto(intentos: number): number {
  const segundos = 2 << (intentos > 10 ? 10 : intentos)
  return Math.min(segundos * 1000, 60 * 60 * 1000)
}

const pendientes = new Map<string, FotoPendiente>()

/** Devuelve el token que debe quedar en `item.fotografia`. */
export function registrarFotoPendiente(
  file: File,
  opts: { optimizada?: boolean } = {}
): string {
  const uuidFotografia = nuevaUuidFoto()
  const token = `${PENDIENTE_PREFIX}${uuidFotografia}`
  const rec: FotoPendiente = {
    token,
    uuidFotografia,
    file,
    mime: file.type || 'image/jpeg',
    nombre: file.name || `${uuidFotografia}.jpg`,
    optimizada: opts.optimizada === true,
    // El vínculo con la fila dueña se completa al guardar (`vincular…`): en ese
    // momento existe el `uuid_registro` que el payload envió al servidor.
    tipoEntidad: null,
    uuidRegistro: null,
    uuidLocalidad: null,
    estado: 'pendiente',
    intentos: 0,
    ultimoError: null,
    fechaProximoIntento: null,
    creada: Date.now()
  }
  pendientes.set(token, rec)
  void idbPut(rec)
  return token
}

export function obtenerFotoPendiente(token: string): FotoPendiente | undefined {
  return pendientes.get(token)
}

/** Completa (y persiste) el vínculo con la fila dueña y la localidad. */
export function vincularFotoPendiente(
  token: string,
  datos: { tipoEntidad: string; uuidRegistro: string; uuidLocalidad?: string | null }
): FotoPendiente | undefined {
  const rec = pendientes.get(token)
  if (!rec) return undefined
  rec.tipoEntidad = datos.tipoEntidad
  rec.uuidRegistro = datos.uuidRegistro
  if (datos.uuidLocalidad !== undefined) rec.uuidLocalidad = datos.uuidLocalidad
  void idbPut(rec)
  return rec
}

/** Actualiza el estado del intento (paridad con las columnas de `cola_fotos`). */
export function marcarFotoPendiente(
  token: string,
  patch: Partial<Pick<FotoPendiente, 'estado' | 'intentos' | 'ultimoError' | 'fechaProximoIntento'>>
): FotoPendiente | undefined {
  const rec = pendientes.get(token)
  if (!rec) return undefined
  Object.assign(rec, patch)
  void idbPut(rec)
  return rec
}

export function descartarFotoPendiente(token: string): void {
  pendientes.delete(token)
  void idbDelete(token)
}

/**
 * Carga la cola persistida (IndexedDB) en memoria. Se llama al montar la vista:
 * permite pintar miniaturas y reintentar fotos que fallaron antes de recargar.
 */
export async function hidratarFotosPendientes(): Promise<FotoPendiente[]> {
  const guardadas = await idbAll()
  for (const rec of guardadas) {
    if (!rec?.token) continue
    const viva = pendientes.get(rec.token)
    // La memoria manda (puede tener el último estado aún sin escribir).
    if (!viva) pendientes.set(rec.token, rec)
  }
  return listarFotosPendientes()
}

/** Cola en memoria, ordenada por antigüedad (como `ORDER BY intentos`). */
export function listarFotosPendientes(): FotoPendiente[] {
  return [...pendientes.values()].sort((a, b) => a.creada - b.creada)
}

/** true si el valor de `fotografia` es un token pendiente (no una URL del server). */
export function esFotoPendiente(valor: unknown): boolean {
  return String(valor ?? '').startsWith(PENDIENTE_PREFIX)
}
