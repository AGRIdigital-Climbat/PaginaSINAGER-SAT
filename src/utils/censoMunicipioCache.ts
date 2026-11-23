import { censoService } from '../api/censo'

/* ═══════════════════════════════════════════════════════════════════════════
   RESUMEN CENSAL DEL MUNICIPIO — cascada RAM → localStorage → API
   ───────────────────────────────────────────────────────────────────────────
   Espejo web de `ReporteProvider.getCensoMunicipio`
   (`providers/reporte_provider.dart:719-760`), que en la app es:

       RAM (_censoMunicipioCache) → SharedPreferences ('censo_pph_municipio_$id')
                                  → API (/shared/censo/poblacion/municipio/{id})

   y guarda SOLO estos cinco campos:
       personas_por_hogar, nombre, poblacion, hogares, viviendas

   Por qué importa en page02: es el divisor de respaldo cuando el sector elegido
   en page01 no trae `personas_por_hogar`. Sin caché, al recargar la página se
   pierde el promedio real del municipio y el cálculo cae al nacional (5),
   cambiando el número de familias afectadas que ve el usuario.
   ═══════════════════════════════════════════════════════════════════════════ */

export interface ResumenMunicipioCache {
  personas_por_hogar: number | null
  nombre: string | null
  poblacion: number | null
  hogares: number | null
  viviendas: number | null
}

/** Equivalente al `static const _kCensoPphPrefijo` de la app. */
const PREFIJO = 'edan:censo_pph_municipio:'

/** Escalón 1 de la app: `_censoMunicipioCache` (mapa en memoria). */
const ram = new Map<number, ResumenMunicipioCache>()

function clave(idMunicipio: number): string {
  return `${PREFIJO}${idMunicipio}`
}

/** Normaliza a los 5 campos que persiste la app; ignora el resto. */
function resumenDe(m: any): ResumenMunicipioCache {
  const num = (v: any): number | null => {
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }
  return {
    // El server ha respondido ambas formas en distintos endpoints.
    personas_por_hogar: num(m?.personas_por_hogar ?? m?.promedio_personas_por_hogar),
    nombre: m?.nombre != null ? String(m.nombre) : (m?.municipio != null ? String(m.municipio) : null),
    poblacion: num(m?.poblacion),
    hogares: num(m?.hogares),
    viviendas: num(m?.viviendas)
  }
}

function leerLocal(idMunicipio: number): ResumenMunicipioCache | null {
  try {
    const raw = localStorage.getItem(clave(idMunicipio))
    if (!raw) return null
    const dec = JSON.parse(raw)
    return dec && typeof dec === 'object' ? (dec as ResumenMunicipioCache) : null
  } catch {
    return null
  }
}

function escribirLocal(idMunicipio: number, resumen: ResumenMunicipioCache): void {
  try {
    localStorage.setItem(clave(idMunicipio), JSON.stringify(resumen))
  } catch {
    /* cuota / modo privado: la RAM de esta pestaña ya lo tiene */
  }
}

/**
 * Igual que la app: un resumen solo es útil si trae promedio de personas por
 * hogar; si el server respondió otra cosa, NO se cachea para no fijar un cero.
 */
function esUtil(r: ResumenMunicipioCache | null): r is ResumenMunicipioCache {
  return !!r && (r.personas_por_hogar ?? 0) > 0
}

/**
 * Promedio censal del municipio, con la misma cascada que la app.
 * Devuelve `null` si nunca hubo red para ese municipio (page02 usará 5).
 */
export async function getCensoMunicipio(
  idMunicipio: number
): Promise<ResumenMunicipioCache | null> {
  const enMemoria = ram.get(idMunicipio)
  if (enMemoria) return enMemoria

  const enDisco = leerLocal(idMunicipio)
  if (esUtil(enDisco)) {
    ram.set(idMunicipio, enDisco)
    return enDisco
  }

  try {
    const crudo = await censoService.municipio(idMunicipio)
    const resumen = resumenDe(crudo)
    if (!esUtil(resumen)) return null
    ram.set(idMunicipio, resumen)
    escribirLocal(idMunicipio, resumen)
    return resumen
  } catch {
    // Sin red y sin caché: la app devuelve null y page02 usa el nacional.
    return null
  }
}

/** Lectura sincrónica de lo ya conocido (RAM o caché), sin tocar la red. */
export function censoMunicipioConocido(idMunicipio: number): ResumenMunicipioCache | null {
  return ram.get(idMunicipio) ?? leerLocal(idMunicipio)
}

/** Solo para pruebas: vacía la memoria (la caché persiste). */
export function limpiarMemoriaCensoMunicipio(): void {
  ram.clear()
}
