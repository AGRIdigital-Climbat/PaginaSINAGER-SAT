import axios from 'axios'
import { API_V2_BASE_URL } from './config'

/* ═══════════════════════════════════════════════════════════════════
   MÉTRICAS PÚBLICAS — GET /api/v2/publico/* (tag "Público > Métricas")
   No requieren token. Se usa un cliente axios PROPIO (sin interceptor
   de Authorization ni redirect 401): un rea_token vencido en el landing
   nunca debe expulsar al visitante hacia /login.
   ─────────────────────────────────────────────────────────────────────
   Presupuesto de datos: resumen 0.6 KB + 4 series ≈ 5.9 KB en total.
   Cada clave se cachea en sessionStorage (TTL 10 min) para no repetir
   las 6 peticiones en cada navegación dentro de la misma sesión.
   ═══════════════════════════════════════════════════════════════════ */

const http = axios.create({
  baseURL: API_V2_BASE_URL,
  timeout: 20000,
  headers: { Accept: 'application/json' }
})

const TTL_MS = 10 * 60 * 1000
const PREFIJO = 'sinager_publico'

function leerCache<T>(clave: string): T | null {
  try {
    const raw = sessionStorage.getItem(`${PREFIJO}:${clave}`)
    if (!raw) return null
    const env = JSON.parse(raw)
    if (typeof env?.t !== 'number' || Date.now() - env.t > TTL_MS) return null
    return (env.v ?? null) as T | null
  } catch {
    return null
  }
}

function escribirCache(clave: string, valor: unknown): void {
  try {
    if (valor == null) return
    sessionStorage.setItem(`${PREFIJO}:${clave}`, JSON.stringify({ t: Date.now(), v: valor }))
  } catch {
    /* sessionStorage lleno o bloqueado: se sigue pidiendo a la red. */
  }
}

async function get<T>(clave: string, ruta: string): Promise<T> {
  const cache = leerCache<T>(clave)
  if (cache !== null) return cache
  const { data } = await http.get(ruta)
  if (data && data.success === false) throw new Error(data.message || `Error en ${ruta}`)
  const val = data && 'data' in data ? data.data : data
  escribirCache(clave, val)
  return val as T
}

/* ── Tipos (respuestas verificadas en vivo, nov 2026) ── */

export interface PublicoKpis {
  edan_consolidado_total?: number | null
  edan_local_total?: number | null
  edan_poblacion_afectada?: number | null
  edan_local_aprobados?: number | null
  edan_departamentos_afectados?: number | null
  edan_primera_fecha?: string | null
  edan_ultima_fecha?: string | null
  repo_documentos?: number | null
  repo_doc_precedentes?: number | null
  usuarios_activos?: number | null
  geo_departamentos?: number | null
  geo_provincias?: number | null
  geo_municipios?: number | null
  geo_manzanos?: number | null
  geo_comunidades?: number | null
  censo_poblacion?: number | null
  censo_hogares_ine?: number | null
  motoria_documentos?: number | null
  motoria_chunks?: number | null
  [k: string]: any
}

export interface SerieAnio {
  ambito: string
  anio: number
  total: number
}

export interface EdanDepto {
  ambito: string
  id_departamento: number
  departamento: string
  eventos: number
  poblacion_afectada: number
}

export interface EdanTipoEvento {
  ambito: string
  tipo: string
  total: number
}

export interface EdanMes {
  ambito: string
  mes: string // "2026-08"
  total: number
}

export interface EdanEstado {
  ambito: string
  orden: number
  estado: string
  total: number
}

/* ── Endpoints ── */

/** KPIs globales (una sola llamada alimenta toda la banda de cifras). */
export const obtenerKpis = () => get<PublicoKpis>('kpis', '/publico/resumen')

/** Evolución anual EDAN, por ámbito (consolidado + local). */
export const obtenerSerieAnios = () => get<SerieAnio[]>('edan_anios', '/publico/edan/serie-anios')

/** Eventos y población afectada por departamento. */
export const obtenerEdanDepartamentos = () => get<EdanDepto[]>('edan_deptos', '/publico/edan/departamentos')

/** Formularios EDAN por tipo de evento. */
export const obtenerEdanTipos = () => get<EdanTipoEvento[]>('edan_tipos', '/publico/edan/tipos-evento')

/** Actividad mensual (serie corta del año en curso). */
export const obtenerEdanMeses = () => get<EdanMes[]>('edan_meses', '/publico/edan/serie-meses')

/** Distribución de los EDAN locales por estado del flujo UGR. */
export const obtenerEdanEstados = () => get<EdanEstado[]>('edan_estados', '/publico/edan/estados')

/* ── Censo / geografía ── */

export interface GeoItem { llave: string; cantidad: number }

export interface CensoFila {
  nivel: string
  id_departamento: number | null
  id_provincia: number | null
  id_municipio: number | null
  codigo_ine: string | null
  nombre: string
  poblacion: number
  viviendas: number
  hogares: number
  unidades_con_hogares: number
  hogares_ine: number
  personas_por_hogar: number
}

/** Departamentos / provincias / municipios / manzanos / comunidades. */
export const obtenerGeoResumen = () => get<GeoItem[]>('geo_resumen', '/publico/geo/resumen')

/** Fila única nacional: población, viviendas, hogares. */
export const obtenerCensoNacional = () => get<CensoFila[]>('censo_nacional', '/publico/censo/nacional')

/** Censo por departamento (9 filas). */
export const obtenerCensoDepartamentos = () => get<CensoFila[]>('censo_deptos', '/publico/censo/departamentos')

/* ── Repositorio de documentos ── */

export interface RepoResumenItem { dimension: string; llave: string; total: number }

/** Dimensions: total | origen | tipo | firma (0.7 KB). */
export const obtenerRepoResumen = () => get<RepoResumenItem[]>('repo_resumen', '/publico/repositorio/resumen')

/* ── MotorIA ── */

/** Documentos, chunks, proveedores y usos LLM/embeddings (0.4 KB). */
export const obtenerMotoriaResumen = () => get<GeoItem[]>('motoria_resumen', '/publico/motor-ia/resumen')
