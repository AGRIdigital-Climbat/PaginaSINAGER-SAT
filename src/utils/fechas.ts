/**
 * Helpers de fechas para los filtros de la web EDAN.
 *
 * Regla de negocio acordada: al abrir cualquier vista con filtro de fechas,
 * el rango por defecto (visible y pre-marcado) es:
 *   - desde = 1 de enero del año actual
 *   - hasta = fecha actual (hoy)
 * Ejemplo (hoy 2026-10-20): desde 2026-01-01 hasta 2026-10-20.
 *
 * IMPORTANTE (contrato API v2): `GET /edan/localidades/filtrar` declara
 * `fecha_evento_desde/hasta` como `format: date` (YYYY-MM-DD, inclusive).
 * Enviar hora (T00:00:00 / T23:59:59) provoca un 422 de FastAPI y la
 * lista queda vacía. Siempre YYYY-MM-DD puro.
 */

/** `YYYY-MM-DD` de una fecha (local, sin desfase de zona horaria). */
export function aFechaISO(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Parsea una fecha venida del API sin desfase de zona horaria.
 * `YYYY-MM-DD` (date-only) → medianoche en HORA LOCAL: en JS,
 * `new Date('2026-09-15')` se interpreta en UTC y en Bolivia (UTC-4)
 * renderiza "14 sept 2026" (un día antes). Strings con hora o zona se
 * parsean normalmente (el API los entrega en hora local sin offset).
 */
export function parseFechaLocal(f: string | null | undefined): Date {
  const s = String(f ?? '')
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (m) {
    const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3])
    const hora = /T(\d{2}):(\d{2})/.exec(s)
    if (hora) return new Date(y, mo - 1, d, Number(hora[1]), Number(hora[2]))
    return new Date(y, mo - 1, d)
  }
  return new Date(s)
}

/**
 * Rango por defecto "última gestión": 1 de enero del año actual → hoy.
 * Ej.: hoy 2026-10-20 → { desde: '2026-01-01', hasta: '2026-10-20' }.
 */
export function rangoUltimoAnio(): { desde: string; hasta: string } {
  const hoy = new Date()
  return { desde: `${hoy.getFullYear()}-01-01`, hasta: aFechaISO(hoy) }
}

/* ── Fecha de negocio de un EDAN / localidad ───────────────────────────
 * Criterio único para agrupar, ordenar, filtrar y mostrar:
 *   fecha del evento > fecha de llenado > fecha de modificación.
 * `fecha_modificacion` (updated_at del servidor) solo es último recurso:
 * al cargar/importar datos históricos (p. ej. EDANs del 2002) se estampa
 * con la marca de tiempo de la carga, y priorizarla hacía que cayeran
 * en el grupo "Hoy" del timeline de consolidación.
 */

/** Cadena cruda de la fecha de negocio (camelCase o snake_case). '' si no hay. */
export function fechaEdanBruta(l: any): string {
  return String(
    l?.fechaEvento || l?.fecha_evento ||
    l?.fechaLlenado || l?.fecha_llenado ||
    l?.fechaModificacion || l?.fecha_modificacion ||
    ''
  )
}

/** Fecha de negocio como Date local (null si no hay o es inválida). */
export function fechaEdan(l: any): Date | null {
  const raw = fechaEdanBruta(l)
  if (!raw) return null
  const d = parseFechaLocal(raw)
  return isNaN(d.getTime()) ? null : d
}

/** Timestamp (ms) de la fecha de negocio; 0 si no hay (orden descendente y filtros de rango). */
export function fechaEdanTS(l: any): number {
  return fechaEdan(l)?.getTime() ?? 0
}

