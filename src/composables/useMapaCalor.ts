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

/** Escala de hasta 8 clases (tipo semáforo de calor). El índice 0 siempre es gris. */
export const COLORES_CALOR = ['#e5e7eb', '#fef3c7', '#fde68a', '#fdba74', '#fb923c', '#f87171', '#ef4444', '#b91c1c', '#7f1d1d']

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
        // Filtro geográfico
        if (f.idDepartamento != null) {
          const idDepto = d.id_departamento ?? d.departamento?.id ?? d.municipio?.id_departamento ?? d.municipio?.idDepartamento
          if (Number(idDepto) !== Number(f.idDepartamento)) continue
        }
        if (f.idProvincia != null) {
          const idProv = d.id_provincia ?? d.provincia?.id ?? d.municipio?.id_provincia ?? d.municipio?.idProvincia
          if (Number(idProv) !== Number(f.idProvincia)) continue
        }
        if (f.idMunicipio != null) {
          const idMun = d.id_municipio ?? d.municipio?.id ?? d.municipio?.idMunicipio
          if (Number(idMun) !== Number(f.idMunicipio)) continue
        }
        const id = numId(d.municipio?.id ?? d.municipio?.id_municipio)
        if (!id) continue
        const cur = map.get(id) || { id, nombre: d.municipio?.nombre || `Municipio ${id}`, count: 0 }
        cur.count += 1
        map.set(id, cur)
      }
    } else {
      for (const e of edan.evaluaciones as any[]) {
        if (!matchConsolidado(e, ano, f)) continue
        // Filtro geográfico
        if (f.idDepartamento != null && Number(e.idDepartamento) !== Number(f.idDepartamento)) continue
        if (f.idProvincia != null && Number(e.idProvincia) !== Number(f.idProvincia)) continue
        if (f.idMunicipio != null && Number(e.idMunicipio) !== Number(f.idMunicipio)) continue
        const id = numId(e.idMunicipio)
        if (!id) continue
        const cur = map.get(id) || { id, nombre: e.municipioNombre || `Municipio ${id}`, count: 0 }
        cur.count += 1
        map.set(id, cur)
      }
    }
    return map
  }

  /** Redondea un valor de corte al número "bonito" más cercano de la escalera 1…10×10ᵏ. */
  function corteRedondo(v: number): number {
    const mag = Math.pow(10, Math.floor(Math.log10(v)))
    const n = v / mag
    const escala = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10]
    const elegido = escala.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a))
    return Math.round(elegido * mag)
  }

  /**
   * Cortes de clase por cuantiles sobre los conteos > 0, redondeados a números redondos.
   * Devuelve hasta 7 umbrales (octavos) → hasta 8 clases de color + gris para 0.
   */
  function calcularCortes(counts: number[]): number[] {
    const vals = counts.filter(c => c > 0).sort((a, b) => a - b)
    if (!vals.length) return []
    const max = vals[vals.length - 1]
    const q = (p: number) => {
      const pos = (vals.length - 1) * p
      const lo = Math.floor(pos)
      const hi = Math.ceil(pos)
      return vals[lo] + (vals[hi] - vals[lo]) * (pos - lo)
    }
    const cortes = [1, 2, 3, 4, 5, 6, 7].map(k => q(k / 8))
      .map(v => Math.max(1, Math.round(v)))
      .map(corteRedondo)
      .filter(c => c > 1 && c < max)
    return [...new Set(cortes)].sort((a, b) => a - b)
  }

  function colorPara(count: number, cortes: number[]): string {
    if (count <= 0) return COLORES_CALOR[0]
    if (!cortes.length) return COLORES_CALOR[3]
    let clase = 0
    for (const c of cortes) {
      if (count > c) clase++
      else break
    }
    return COLORES_CALOR[Math.min(1 + clase, COLORES_CALOR.length - 1)]
  }

  function construirLeyenda(cortes: number[], max: number): ClaseLeyenda[] {
    const fmt = (n: number) => n.toLocaleString('es-BO')
    const leyenda: ClaseLeyenda[] = [
      { desde: 0, hasta: 0, color: COLORES_CALOR[0], etiqueta: '0 (sin registros)' }
    ]
    if (!cortes.length) {
      if (max > 0) leyenda.push({ desde: 1, hasta: max, color: COLORES_CALOR[3], etiqueta: max === 1 ? '1' : `1 – ${fmt(max)}` })
      return leyenda
    }
    /* Cortes como tope superior de cada clase: [1..c1], [c1+1..c2], ..., [ck+1..max]. */
    const limites = [0, ...cortes, max]
    for (let i = 0; i < limites.length - 1; i++) {
      const desde = i === 0 ? 1 : limites[i] + 1
      const hasta = limites[i + 1]
      if (desde > hasta) continue
      leyenda.push({
        desde,
        hasta,
        color: COLORES_CALOR[Math.min(1 + i, COLORES_CALOR.length - 1)],
        etiqueta: desde === hasta ? fmt(desde) : `${fmt(desde)} – ${fmt(hasta)}`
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
