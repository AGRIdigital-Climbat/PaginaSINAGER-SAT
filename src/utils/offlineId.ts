/**
 * Identidad offline (offline-first) para RIDA.
 *
 * RIDA usa **identidad dual** por entidad sincronizable (patrón EDAN):
 *
 * | Entidad      | Clave de sync (NUEVA)   | Código visible (se conserva) |
 * |--------------|-------------------------|------------------------------|
 * | Familia      | `uuid_familia`          | `id_familia_off`             |
 * | Integrante   | `uuid_integrante`       | `id_integrante_off`          |
 * | Ubicación    | `uuid_ubicacion`        | `id_ubicacion_off`           |
 * | Necesidad    | `uuid_necesidad`        | `id_necesidad_off`           |
 *
 * Reglas (ver `rida_empadronamiento_offline_uuid_web.md` y RIDA_API.md):
 * - El `uuid_*` es **tipo UUID, único, NOT NULL e inmutable** en BD: es la clave
 *   de idempotencia/sync. Se genera una sola vez al crear el registro y **nunca
 *   se regenera**, ni en reintentos. Reintentar el mismo UUID no duplica.
 * - `*_off` sigue siendo el "código bonito" para la UI y compatibilidad con
 *   clientes legados; ya **no** garantiza la unicidad de sync.
 * - El formulario no recibe UUID: su ancla offline es `id_edan_localidad`
 *   (único, resuelto en la habilitación online).
 * - En la web (siempre online) el UUID también lo genera el cliente antes del
 *   POST, de modo que el alta sea idéntica a la de la app Flutter.
 * - Formato idéntico al de EDAN: UUID v4 plano de 36 caracteres (cabe en VARCHAR(64)).
 */

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** Bytes aleatorios criptográficos; funciona también en contextos no seguros. */
function bytesAleatorios(n: number): Uint8Array {
  const out = new Uint8Array(n)
  const webCrypto = typeof globalThis !== 'undefined' ? (globalThis.crypto as Crypto | undefined) : undefined
  if (webCrypto?.getRandomValues) {
    webCrypto.getRandomValues(out)
    return out
  }
  for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256)
  return out
}

function hex(b: Uint8Array): string {
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

/**
 * Genera un UUID v4 plano.
 * Usa `crypto.randomUUID()` cuando existe; si no (http en una IP de LAN, por ejemplo),
 * cae a un generador RFC 4122 v4 con `crypto.getRandomValues`.
 */
export function generarIdOffline(): string {
  const webCrypto = typeof globalThis !== 'undefined' ? (globalThis.crypto as Crypto | undefined) : undefined
  if (typeof webCrypto?.randomUUID === 'function') return webCrypto.randomUUID()

  const b = bytesAleatorios(16)
  b[6] = (b[6] & 0x0f) | 0x40 // version 4
  b[8] = (b[8] & 0x3f) | 0x80 // variante 10x
  const h = hex(b)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Valida que un valor sea un UUID v4 generado por este formato. */
export function esIdOfflineValido(valor: unknown): boolean {
  return typeof valor === 'string' && UUID_V4.test(valor)
}

/**
 * Devuelve el identificador a enviar (`uuid_*` preferido, `*_off` de respaldo):
 * el del payload si ya viene (reintento o cola offline) y, si no, uno nuevo.
 * **Nunca regenera** un valor que ya existía: esa es la garantía de idempotencia.
 */
export function resolverIdOffline(existente?: string | null): string {
  return existente && existente.trim() !== '' ? existente : generarIdOffline()
}
