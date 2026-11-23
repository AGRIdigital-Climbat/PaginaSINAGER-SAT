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

/* ─────────────── cola de fotos pendientes (online-only) ─────────────── */

/**
 * Una fila dueña puede tener fotos pendientes que aún no se suben: la app solo
 * sube fotos cuando la fila está `confirmado` en el servidor, así que la web
 * encola aquí y vacía la cola después del `/completo` exitoso.
 */
export interface FotoPendiente {
  uuidFotografia: string
  /** `tipo_entidad` canónico (nombre de tabla; `vivienda` para las hijas). */
  tipoEntidad: string
  uuidRegistro: string
  blob: Blob
  mime: string
  lat: number | null
  lon: number | null
}

export interface FotoParaBorrar {
  uuidFotografia: string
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

const pendientes = new Map<string, { file: File; uuidFotografia: string }>()

/** Devuelve el token que debe quedar en `item.fotografia`. */
export function registrarFotoPendiente(file: File): string {
  const uuidFotografia = nuevaUuidFoto()
  const token = `${PENDIENTE_PREFIX}${uuidFotografia}`
  pendientes.set(token, { file, uuidFotografia })
  return token
}

export function obtenerFotoPendiente(token: string): { file: File; uuidFotografia: string } | undefined {
  return pendientes.get(token)
}

export function descartarFotoPendiente(token: string): void {
  pendientes.delete(token)
}

/** true si el valor de `fotografia` es un token pendiente (no una URL del server). */
export function esFotoPendiente(valor: unknown): boolean {
  return String(valor ?? '').startsWith(PENDIENTE_PREFIX)
}
