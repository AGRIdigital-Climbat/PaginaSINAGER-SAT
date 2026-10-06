import client from './client'
import { extraerData } from './env'

/* ═══ Reportes SIN-B — spec v2 (1.4.0): en esta versión queda ÚNICAMENTE
   GET /sinb/reporte/pronosticos → reporte de pronósticos con verificación.
   (Se eliminaron /sinb/reporte/observaciones y /sinb/reporte/calendario-siembra.) */

/**
 * GET /sinb/reporte/pronosticos — pronosticos con estado de verificación:
 * totales por tipo, por estado y verificaciones (coinciden / no coinciden / pendientes).
 */
export async function reportePronosticos() {
  const res = await client.get('/sinb/reporte/pronosticos')
  return extraerData(res.data)
}