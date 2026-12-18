/* ═══════════════════════════════════════════════════════════════════
   Agregaciones geográficas para los mapas coropléticos del OND.
   Las filas de la API OND traen el municipio como objeto anidado
   ({ municipio: { id, nombre } }) o como campos planos
   (id_municipio / municipio_nombre) — esto unifica ambas formas.
   ═══════════════════════════════════════════════════════════════════ */

import { numberOrNull } from './columnas'

const num = (v: any): number | null => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

export interface ValorGeo {
  id: number
  nombre: string
  valor: number
  extra?: Record<string, any>
}

/** Suma sólo valores reportados de UNA fila. Si ninguno lo está, devuelve
 *  null; `0` sí se conserva porque significa cero reportado (MD §7). */
function sumaFilaConocida(fila: any, campos: string[]): number | null {
  let total: number | null = null
  for (const campo of campos) {
    const v = numberOrNull((fila as any)?.[campo])
    if (v === null) continue
    total = (total ?? 0) + v
  }
  return total
}

/** Suma los campos dados de cada fila agrupando por municipio. */export function sumarPorMunicipio(
  rows: any[],
  campos: string[],
  opt: { idKey?: string; nombreKey?: string } = {}
): Map<number, ValorGeo> {
  const mapa = new Map<number, ValorGeo>()
  for (const r of rows || []) {
    const id = num(r[opt.idKey || 'id_municipio'] ?? r.municipio?.id)
    if (!id) continue
    const v = sumaFilaConocida(r, campos)
    if (v === null) continue
    const nombre = String(r[opt.nombreKey || 'municipio_nombre'] ?? r.municipio?.nombre ?? `Municipio ${id}`)
    const cur = mapa.get(id) || { id, nombre, valor: 0 }
    cur.valor += v
    mapa.set(id, cur)
  }
  return mapa
}

/** Cuántas filas (registros/localidades) caen en cada municipio. */
export function conteoPorMunicipio(rows: any[]): Map<number, ValorGeo> {
  const mapa = new Map<number, ValorGeo>()
  for (const r of rows || []) {
    const id = num(r.id_municipio ?? r.municipio?.id)
    if (!id) continue
    const nombre = String(r.municipio_nombre ?? r.municipio?.nombre ?? `Municipio ${id}`)
    const cur = mapa.get(id) || { id, nombre, valor: 0 }
    cur.valor += 1
    mapa.set(id, cur)
  }
  return mapa
}

/** Igual pero agrupando por departamento (filas que solo traen objeto departamento). */
export function sumarPorDepartamento(rows: any[], campos: string[]): Map<number, ValorGeo> {
  const mapa = new Map<number, ValorGeo>()
  for (const r of rows || []) {
    const id = num(r.id_departamento ?? r.departamento?.id)
    if (!id) continue
    const v = sumaFilaConocida(r, campos)
    if (v === null) continue
    const nombre = String(r.departamento?.nombre ?? r.departamento_nombre ?? `Departamento ${id}`)
    const cur = mapa.get(id) || { id, nombre, valor: 0 }
    cur.valor += v
    mapa.set(id, cur)
  }
  return mapa
}

/** Primera fila por municipio → categoría (ej. nivel_riesgo). */
export function categoriaPorMunicipio(rows: any[], campo: string): Map<number, string> {
  const mapa = new Map<number, string>()
  for (const r of rows || []) {
    const id = num(r.id_municipio ?? r.municipio?.id)
    if (!id) continue
    if (!mapa.has(id)) mapa.set(id, String(r[campo] || '').toLowerCase())
  }
  return mapa
}

/** Líneas de detalle para el popup del mapa, agrupadas por municipio. */
export function detallesPorMunicipio(
  rows: any[],
  render: (r: any) => string | null,
  max = 6
): Map<number, string[]> {
  const mapa = new Map<number, string[]>()
  for (const r of rows || []) {
    const id = num(r.id_municipio ?? r.municipio?.id ?? r.departamento?.id)
    if (!id) continue
    const linea = render(r)
    if (!linea) continue
    const arr = mapa.get(id) || []
    if (arr.length < max) arr.push(linea)
    mapa.set(id, arr)
  }
  return mapa
}

/**
 * Eventos por municipio a partir de las filas de por-municipio. Afectadas y
 * damnificadas se muestran SIEMPRE por separado (regla del requerimiento —
 * nunca "familias" sin calificar). Filas del popup:
 * "Granizadas · 4 780 afectadas · 830 damnificadas".
 */
export function topEventosPorMunicipio(rows: any[], max = 4): Map<number, string[]> {
  const fmt = (n: number) => n.toLocaleString('es-BO')
  const grupo = new Map<number, Map<string, { af: number | null; da: number | null }>>()
  for (const r of rows || []) {
    const id = num(r.id_municipio ?? r.municipio?.id)
    if (!id) continue
    const ev = String(r.tipo_evento?.nombre ?? r.evento?.nombre ?? 'Sin clasificar')
    const af = numberOrNull(r.familias_afectadas)
    const da = numberOrNull(r.familias_damnificadas)
    if (af === null && da === null) continue
    const sub = grupo.get(id) || new Map<string, { af: number | null; da: number | null }>()
    const cur = sub.get(ev) || { af: null, da: null }
    if (af !== null) cur.af = (cur.af ?? 0) + af
    if (da !== null) cur.da = (cur.da ?? 0) + da
    sub.set(ev, cur)
    grupo.set(id, sub)
  }
  const out = new Map<number, string[]>()
  for (const [id, sub] of grupo) {
    const lineas = [...sub]
      .sort((a, b) => (b[1].af ?? -1) - (a[1].af ?? -1) || (b[1].da ?? -1) - (a[1].da ?? -1))
      .slice(0, max)
      .map(([ev, v]) => {
        const partes: string[] = []
        if (v.af !== null) partes.push(`${fmt(v.af)} afectadas`)
        if (v.da !== null) partes.push(`${fmt(v.da)} damnificadas`)
        if (!partes.length) return null
        return `${ev} · ${partes.join(' · ')}`
      })
      .filter((x): x is string => !!x)
    out.set(id, lineas)
  }
  return out
}

/**
 * Matriz para mapas de calor tipo tabla: agrupa filas (registros OND) por
 * dos dimensiones (p. ej. evento x departamento, evento x anio) sumando los
 * campos dados. null = celda sin datos (no confundir con 0).
 */
export function matrizCalor(
  rows: any[],
  filaFn: (r: any) => string | null,
  colFn: (r: any) => string | null,
  campos: string[],
  opts: { filas?: 'total' | 'alpha'; cols?: 'alpha' | 'natural' } = {}
): { filas: string[]; columnas: string[]; matriz: (number | null)[][] } {
  const celdas = new Map<string, Map<string, number | null>>()
  const totFila = new Map<string, number>()
  const cols = new Set<string>()
  for (const r of rows || []) {
    const f = filaFn(r)
    const c = colFn(r)
    if (!f || !c) continue
    const v = sumaFilaConocida(r, campos)
    if (v === null) continue
    const sub = celdas.get(f) || new Map<string, number | null>()
    const previo = sub.get(c)
    sub.set(c, previo === null || previo === undefined ? v : previo + v)
    celdas.set(f, sub)
    totFila.set(f, (totFila.get(f) || 0) + v)
    cols.add(c)
  }
  let filas = [...celdas.keys()]
  filas = opts.filas === 'alpha'
    ? filas.sort((a, b) => a.localeCompare(b, 'es'))
    : filas.sort((a, b) => (totFila.get(b) || 0) - (totFila.get(a) || 0) || a.localeCompare(b, 'es'))
  let columnas = [...cols]
  columnas = opts.cols === 'natural'
    ? columnas.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    : columnas.sort((a, b) => a.localeCompare(b, 'es'))
  const matriz = filas.map(f => columnas.map(c => celdas.get(f)?.get(c) ?? null))
  return { filas, columnas, matriz }
}
