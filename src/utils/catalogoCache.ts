/* ═══════════════════════════════════════════════════════════════════════════
   CACHÉ DE CATÁLOGOS EN localStorage
   ───────────────────────────────────────────────────────────────────────────
   Espejo web de la cascada que usa la app Flutter:

     1) API          `ApiService.getTipoLocalidad()`  (api_service.dart:1246)
     2) SQLite       `saveTiposLocalidad(...)` / `getTiposLocalidadLocal()`
                     (reporte_provider.dart:376-385 y 265-272)
     3) Respaldo     `kTiposLocalidadId`              (models/edan.dart:3802)

   En la web el escalón 2 no existe (no hay SQLite), así que la caché vive en
   localStorage. Con esto, un 502 del gateway deja de significar "select
   vacío": el catálogo sigue lleno con la última respuesta válida.
   ═══════════════════════════════════════════════════════════════════════════ */

const PREFIJO = 'edan:catalogo:'

interface SobreCache<T> {
  ts: number
  items: T[]
}

function claveDe(nombre: string): string {
  return `${PREFIJO}${nombre}`
}

/** Guarda la respuesta válida de un catálogo. Silencioso si el storage falla. */
export function guardarCatalogo<T>(nombre: string, items: T[]): void {
  if (!Array.isArray(items)) return
  try {
    const sobre: SobreCache<T> = { ts: Date.now(), items }
    localStorage.setItem(claveDe(nombre), JSON.stringify(sobre))
  } catch {
    /* Cuota llena o modo privado: la app sigue funcionando sin caché. */
  }
}

/**
 * Última respuesta válida del catálogo, o `null` si nunca se guardó.
 * Devuelve solo arrays con elementos: una caché vacía no sirve como respaldo.
 */
export function leerCatalogo<T>(nombre: string): T[] | null {
  try {
    const raw = localStorage.getItem(claveDe(nombre))
    if (!raw) return null
    const sobre = JSON.parse(raw) as SobreCache<T>
    if (!sobre || !Array.isArray(sobre.items) || !sobre.items.length) return null
    return sobre.items
  } catch {
    return null
  }
}

/** Cuánto hace que se cacheó (ms). `null` si no hay entrada. */
export function edadCatalogo(nombre: string): number | null {
  try {
    const raw = localStorage.getItem(claveDe(nombre))
    if (!raw) return null
    const sobre = JSON.parse(raw) as SobreCache<unknown>
    return typeof sobre?.ts === 'number' ? Date.now() - sobre.ts : null
  } catch {
    return null
  }
}

/** Texto compacto para la UI: "hace 2 h", "hace 5 min", "hace 3 d". */
export function edadLegible(nombre: string): string {
  const ms = edadCatalogo(nombre)
  if (ms == null) return ''
  const min = Math.floor(ms / 60000)
  if (min < 1) return 'recién guardado'
  if (min < 60) return `hace ${min} min`
  const horas = Math.floor(min / 60)
  if (horas < 24) return `hace ${horas} h`
  return `hace ${Math.floor(horas / 24)} d`
}

export function borrarCatalogo(nombre: string): void {
  try {
    localStorage.removeItem(claveDe(nombre))
  } catch {
    /* nada que hacer */
  }
}

/** Solo las claves de esta capa: nunca toca `rea_token` ni otros stores. */
export function limpiarCacheCatalogos(): void {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i)
      if (k && k.startsWith(PREFIJO)) localStorage.removeItem(k)
    }
  } catch {
    /* modo privado */
  }
}
