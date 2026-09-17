import { useDashboardEdanStore } from '../stores/dashboardEdan'
import { useEdanStore } from '../stores/edan'

export type MetricaCalor = 'eventos' | 'consolidados'

export interface FiltrosCalor {
  idDepartamento: number | null
  idProvincia: number | null
  idMunicipio: number | null
  idTipoEvento: number | null
}

export interface ConteoMunicipio {
  id: number
  nombre: string
  count: number
}

export interface RegistroCalor {
  id: number
  codigo: string
  fecha: string
  tipo: string
}

export interface DetalleMunicipio {
  id: number
  nombre: string
  items: RegistroCalor[]
}

/** Ruta SPA del detalle según métrica. */
export function rutaDetalle(metrica: MetricaCalor, id: number): string {
  return metrica === 'eventos'
    ? `/sinagersat/edanlocal/${id}`
    : `/sinagersat/edanmunicipal/consolidado/${id}`
}

export interface ClaseLeyenda {
  desde: number
  hasta: number
  color: string
  etiqueta: string
}

/** Escala de 5 clases (tipo semáforo de calor). El 0 siempre es gris. */
export const COLORES_CALOR = ['#e5e7eb', '#fef3c7', '#fdba74', '#fb7185', '#dc2626', '#7f1d1d']

function yearOf(fecha: any): number | null {
  if (!fecha) return null
  const t = new Date(fecha).getTime()
  if (!t) return null
  return new Date(fecha).getFullYear()
}

const numId = (v: any): number | null => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

export function useMapaCalor() {
  const dash = useDashboardEdanStore()
  const edan = useEdanStore()

  /** Años con datos en la métrica indicada (orden desc). */
  function anosDisponibles(metrica: MetricaCalor): number[] {
    const years = new Set<number>()
    if (metrica === 'eventos') {
      for (const d of dash.localidadDocs as any[]) {
        const y = yearOf(d.fechaEvento)
        if (y) years.add(y)
      }
    } else {
      for (const e of edan.evaluaciones as any[]) {
        const y = yearOf(e.fechaEvento || e.fechaLlenado)
        if (y) years.add(y)
      }
    }
    const arr = [...years].sort((a, b) => b - a)
    const actual = new Date().getFullYear()
    if (!arr.includes(actual)) arr.unshift(actual)
    return arr
  }

  function matchEvento(d: any, ano: number, f: FiltrosCalor): boolean {
    if (yearOf(d.fechaEvento) !== ano) return false
    if (f.idTipoEvento != null && f.idTipoEvento > 0) {
      const t = numId(d.tipoEvento?.id ?? d.idTipoEvento)
      if (t !== f.idTipoEvento) return false
    }
    if (f.idMunicipio != null && f.idMunicipio > 0) {
      const m = numId(d.municipio?.id ?? d.municipio?.id_municipio)
      if (m !== f.idMunicipio) return false
    } else if (f.idProvincia != null && f.idProvincia > 0) {
      const p = numId(d.provincia?.id ?? d.provincia?.id_provincia)
      if (p !== f.idProvincia) return false
    } else if (f.idDepartamento != null && f.idDepartamento > 0) {
      const x = numId(d.departamento?.id ?? d.departamento?.id_departamento ?? d.municipio?.id_departamento)
      if (x !== f.idDepartamento) return false
    }
    return true
  }

  function matchConsolidado(e: any, ano: number, f: FiltrosCalor): boolean {
    if (yearOf(e.fechaEvento || e.fechaLlenado) !== ano) return false
    if (f.idTipoEvento != null && f.idTipoEvento > 0) {
      if (numId(e.idTipoEvento) !== f.idTipoEvento) return false
    }
    if (f.idMunicipio != null && f.idMunicipio > 0) {
      if (numId(e.idMunicipio) !== f.idMunicipio) return false
    } else if (f.idProvincia != null && f.idProvincia > 0) {
      if (numId(e.idProvincia) !== f.idProvincia) return false
    } else if (f.idDepartamento != null && f.idDepartamento > 0) {
      if (numId(e.idDepartamento) !== f.idDepartamento) return false
    }
    return true
  }

  /** Conteos por municipio para la métrica + año + filtros dados. */
  function conteosPorMunicipio(metrica: MetricaCalor, ano: number, f: FiltrosCalor): Map<number, ConteoMunicipio> {
    const map = new Map<number, ConteoMunicipio>()
    if (metrica === 'eventos') {
      for (const d of dash.localidadDocs as any[]) {
        if (!matchEvento(d, ano, f)) continue
        const id = numId(d.municipio?.id ?? d.municipio?.id_municipio)
        if (!id) continue
        const cur = map.get(id) || { id, nombre: d.municipio?.nombre || `Municipio ${id}`, count: 0 }
        cur.count += 1
        map.set(id, cur)
      }
    } else {
      for (const e of edan.evaluaciones as any[]) {
        if (!matchConsolidado(e, ano, f)) continue
        const id = numId(e.idMunicipio)
        if (!id) continue
        const cur = map.get(id) || { id, nombre: e.municipioNombre || `Municipio ${id}`, count: 0 }
        cur.count += 1
        map.set(id, cur)
      }
    }
    return map
  }

  /**
   * Cortes de clase por cuantiles sobre los conteos > 0.
   * Devuelve 4 umbrales [q20, q40, q60, q80] → 5 clases de color + gris para 0.
   */
  function calcularCortes(counts: number[]): number[] {
    const vals = counts.filter(c => c > 0).sort((a, b) => a - b)
    if (!vals.length) return []
    const q = (p: number) => {
      const pos = (vals.length - 1) * p
      const lo = Math.floor(pos)
      const hi = Math.ceil(pos)
      return vals[lo] + (vals[hi] - vals[lo]) * (pos - lo)
    }
    const cortes = [q(0.2), q(0.4), q(0.6), q(0.8)].map(v => Math.max(1, Math.round(v)))
    return [...new Set(cortes)].sort((a, b) => a - b)
  }

  function colorPara(count: number, cortes: number[]): string {
    if (count <= 0) return COLORES_CALOR[0]
    if (!cortes.length) return COLORES_CALOR[3]
    let clase = 0
    for (const c of cortes) {
      if (count >= c) clase++
      else break
    }
    return COLORES_CALOR[Math.min(1 + clase, COLORES_CALOR.length - 1)]
  }

  function construirLeyenda(cortes: number[], max: number): ClaseLeyenda[] {
    const leyenda: ClaseLeyenda[] = [
      { desde: 0, hasta: 0, color: COLORES_CALOR[0], etiqueta: '0 (sin registros)' }
    ]
    if (!cortes.length) {
      if (max > 0) leyenda.push({ desde: 1, hasta: max, color: COLORES_CALOR[3], etiqueta: max === 1 ? '1' : `1 – ${max}` })
      return leyenda
    }
    const limites = [1, ...cortes.map(c => c), max + 1]
    for (let i = 0; i < limites.length - 1; i++) {
      const desde = i === 0 ? 1 : limites[i]
      const hasta = limites[i + 1] - (i === limites.length - 2 ? 0 : 1)
      if (desde > hasta) continue
      leyenda.push({
        desde,
        hasta,
        color: COLORES_CALOR[Math.min(1 + i, COLORES_CALOR.length - 1)],
        etiqueta: desde === hasta ? `${desde}` : `${desde} – ${hasta}`
      })
    }
    return leyenda
  }

  /** Registros (para el listado del popup) por municipio. */
  function registrosPorMunicipio(metrica: MetricaCalor, ano: number, f: FiltrosCalor): Map<number, DetalleMunicipio> {
    const map = new Map<number, DetalleMunicipio>()
    if (metrica === 'eventos') {
      for (const d of dash.localidadDocs as any[]) {
        if (!matchEvento(d, ano, f)) continue
        const id = numId(d.municipio?.id ?? d.municipio?.id_municipio)
        if (!id) continue
        const cur: DetalleMunicipio = map.get(id) || { id, nombre: d.municipio?.nombre || `Municipio ${id}`, items: [] }
        const rid = numId(d.idEdanLocalidad ?? d.id_edan_localidad ?? d.id_reporte)
        if (rid) {
          cur.items.push({
            id: rid,
            codigo: d.localidad || d.comunidad || `Reporte #${rid}`,
            fecha: d.fechaEvento || d.fecha_reporte || '',
            tipo: d.tipoEvento?.nombre || ''
          })
        }
        map.set(id, cur)
      }
    } else {
      for (const e of edan.evaluaciones as any[]) {
        if (!matchConsolidado(e, ano, f)) continue
        const id = numId(e.idMunicipio)
        if (!id) continue
        const cur: DetalleMunicipio = map.get(id) || { id, nombre: e.municipioNombre || `Municipio ${id}`, items: [] }
        const rid = numId(e.idEdan ?? e.id_edan)
        if (rid) {
          cur.items.push({
            id: rid,
            codigo: e.codigoEdan || `EDAN #${rid}`,
            fecha: e.fechaEvento || e.fechaLlenado || '',
            tipo: e.tipoEventoNombre || ''
          })
        }
        map.set(id, cur)
      }
    }
    map.forEach(det => det.items.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))))
    return map
  }

  return { anosDisponibles, conteosPorMunicipio, registrosPorMunicipio, calcularCortes, colorPara, construirLeyenda }
}
