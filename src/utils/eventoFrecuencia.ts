/* ═══════════════════════════════════════════════════════════════════════════
   RECURRENCIA DEL "EVENTO EXTREMO" (page01)
   ───────────────────────────────────────────────────────────────────────────
   Espejo exacto de la app:

   • Clave por usuario ... `evento_frecuencia_$uid`
                           (edan_page01.dart:882-885, `_claveFrecuencia`)
   • Lectura ............. `_cargarFrecuenciaEventos()`  (líneas 887-903)
   • Escritura ........... `_guardarFrecuenciaEventos()` (líneas 905-915), se
                           llama en cada selección (línea 1040)
   • Uso ................. grupo "MÁS FRECUENTES" = top 5 por cantidad,
                           empates resueltos por nombre (líneas 993-1001)

   En la app vive en SharedPreferences; en la web, en localStorage. El mapa es
   `id_tipo_evento -> veces elegido`. Nunca viaja al servidor.
   ═══════════════════════════════════════════════════════════════════════════ */

const PREFIJO = 'edan:evento_frecuencia:'

export type FrecuenciaEventos = Record<number, number>

/** `evento_frecuencia_$uid` de la app. `null` sin usuario → sin persistencia. */
function clavePara(userId: number | string | null | undefined): string | null {
  if (userId === null || userId === undefined || userId === '') return null
  return `${PREFIJO}${userId}`
}

/** Carga el mapa del usuario. Vacío si nunca eligió un evento. */
export function cargarFrecuenciaEventos(
  userId: number | string | null | undefined
): FrecuenciaEventos {
  const clave = clavePara(userId)
  if (!clave) return {}
  try {
    const raw = localStorage.getItem(clave)
    if (!raw) return {}
    const dec = JSON.parse(raw) as Record<string, unknown>
    const mapa: FrecuenciaEventos = {}
    for (const [k, v] of Object.entries(dec || {})) {
      const id = Number(k)
      const n = Number(v)
      if (Number.isFinite(id) && Number.isFinite(n) && n > 0) mapa[id] = n
    }
    return mapa
  } catch {
    return {}
  }
}

/** Guarda el mapa completo. Silencioso si el storage no está disponible. */
export function guardarFrecuenciaEventos(
  userId: number | string | null | undefined,
  mapa: FrecuenciaEventos
): void {
  const clave = clavePara(userId)
  if (!clave) return
  try {
    localStorage.setItem(clave, JSON.stringify(mapa))
  } catch {
    /* cuota / modo privado: la recurrencia es solo comodidad, no datos */
  }
}

/**
 * Top 5 por cantidad, desempate alfabético — mismo orden que los items
 * "MÁS FRECUENTES" del dropdown de la app.
 */
export function eventosFrecuentes<T extends { id_tipo_evento: number; nombre: string }>(
  catalogo: T[],
  mapa: FrecuenciaEventos,
  tope = 5
): T[] {
  const conHistorial = catalogo.filter((e) => (mapa[e.id_tipo_evento] || 0) > 0)
  conHistorial.sort((a, b) => {
    const porCount = (mapa[b.id_tipo_evento] || 0) - (mapa[a.id_tipo_evento] || 0)
    return porCount !== 0 ? porCount : String(a.nombre).localeCompare(String(b.nombre), 'es')
  })
  return conHistorial.slice(0, tope)
}
