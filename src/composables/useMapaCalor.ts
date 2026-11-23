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

/**
 * Escala FIJA de calor con rangos redondos de a 5 (1–5, 6–10, …, 26–30)
 * y clase final "31 o más" si desborda.
 */
export const ESCALA_FIJA = [5, 10, 15, 20, 25, 30]

/** 1 gris + 7 niveles con colores ÚNICOS en toda la escala (ninguno se repite
 *  ni es degradé del anterior): verde, naranja, rojo, púrpura, rosa, azul, cian. */
export const COLORES_CALOR = [
  '#e5e7eb', // 0    sin registros (gris)
  '#16a34a', // 1–5    verde
  '#f97316', // 6–10   naranja
  '#dc2626', // 11–15  rojo
  '#9333ea', // 16–20  púrpura
  '#ec4899', // 21–25  rosa
  '#2563eb', // 26–30  azul
  '#0e7490'  // 31+    cian oscuro
]

/**
 * Año de la fecha del evento TAL CUAL la manda la BD (YYYY-MM-DD...):
 * se corta el prefijo del string — sin `new Date`, sin hora, sin zona horaria.
 */
function anioDe(fecha: any): number | null {
  if (!fecha) return null
  const m = /^(\d{4})-\d{2}-\d{2}/.exec(String(fecha))
  return m ? Number(m[1]) : null
}

const numId = (v: any): number | null => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * ids geográficos de un EDAN consolidado (items de GET /edan/): planos
 * (`id_departamento/...`) o anidados en el JSON recursivo `municipio`.
 */
function idsGeoDe(e: any) {
  const mun = e?.municipio ?? {}
  return {
    municipio: numId(e?.idMunicipio ?? mun.id),
    provincia: numId(e?.idProvincia ?? mun.idProvincia ?? mun.provincia?.id),
    departamento: numId(e?.idDepartamento ?? mun.idDepartamento ?? mun.departamento?.id)
  }
}

export function useMapaCalor() {
  const dash = useDashboardEdanStore()
  const edan = useEdanStore()

  /** Años con datos en la métrica indicada (orden desc). Criterio: fecha del
   *  evento adverso tal cual viene de la API (sin conversión de fechas). */
  function anosDisponibles(metrica: MetricaCalor): number[] {
    const years = new Set<number>()
    if (metrica === 'eventos') {
      for (const d of dash.localidadDocs as any[]) {
        const y = anioDe(d.fechaEvento)
        if (y) years.add(y)
      }
    } else {
      for (const e of edan.consolidadosTodos as any[]) {
        const y = anioDe(e.fechaEvento)
        if (y) years.add(y)
      }
    }
    const arr = [...years].sort((a, b) => b - a)
    const actual = new Date().getFullYear()
    if (!arr.includes(actual)) arr.unshift(actual)
    return arr
  }

  function matchEvento(d: any, ano: number, f: FiltrosCalor): boolean {
    if (anioDe(d.fechaEvento) !== ano) return false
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
    // Criterio EXCLUSIVO: fecha del evento adverso (nunca la de llenado).
    if (anioDe(e.fechaEvento) !== ano) return false
    if (f.idTipoEvento != null && f.idTipoEvento > 0) {
      if (numId(e.idTipoEvento) !== f.idTipoEvento) return false
    }
    const geo = idsGeoDe(e)
    if (f.idMunicipio != null && f.idMunicipio > 0) {
      if (geo.municipio !== f.idMunicipio) return false
    } else if (f.idProvincia != null && f.idProvincia > 0) {
      if (geo.provincia !== f.idProvincia) return false
    } else if (f.idDepartamento != null && f.idDepartamento > 0) {
      if (geo.departamento !== f.idDepartamento) return false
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
      for (const e of edan.consolidadosTodos as any[]) {
        if (!matchConsolidado(e, ano, f)) continue
        const geo = idsGeoDe(e)
        const id = geo.municipio
        if (!id) continue
        const cur = map.get(id) || { id, nombre: e.municipioNombre || e.municipio?.nombre || `Municipio ${id}`, count: 0 }
        cur.count += 1
        map.set(id, cur)
      }
    }
    return map
  }

  /**
   * Cortes FIJOS (1–2, 3–4, 5–7, 8–11, 12–16, 17–22, 23–30, 31+).
   * Siempre completos: la leyenda y los colores no dependen del máximo actual.
   */
  function calcularCortes(_counts: number[]): number[] {
    return [...ESCALA_FIJA]
  }

  function colorPara(count: number, cortes: number[]): string {
    if (count <= 0) return COLORES_CALOR[0]
    const escala = cortes.length ? cortes : ESCALA_FIJA
    let clase = 0
    for (const c of escala) {
      if (count > c) clase++
      else break
    }
    return COLORES_CALOR[Math.min(1 + clase, COLORES_CALOR.length - 1)]
  }

  /** Leyenda SIEMPRE con la escala completa fija (1–5, 6–10, …, 26–30) y "31 o más". */
  function construirLeyenda(_cortes: number[], max: number): ClaseLeyenda[] {
    const fmt = (n: number) => n.toLocaleString('es-BO')
    const leyenda: ClaseLeyenda[] = [
      { desde: 0, hasta: 0, color: COLORES_CALOR[0], etiqueta: '0 (sin registros)' }
    ]
    /* Rangos fijos de a 5: [1..5], [6..10], [11..15], [16..20], [21..25], [26..30]. */
    let desde = 1
    for (let i = 0; i < ESCALA_FIJA.length; i++) {
      const hasta = ESCALA_FIJA[i]
      leyenda.push({
        desde,
        hasta,
        color: COLORES_CALOR[Math.min(1 + i, COLORES_CALOR.length - 1)],
        etiqueta: `${fmt(desde)} – ${fmt(hasta)}`
      })
      desde = hasta + 1
    }
    /* Último tramo: 31 en adelante. */
    leyenda.push({
      desde,
      hasta: Math.max(max, desde),
      color: COLORES_CALOR[COLORES_CALOR.length - 1],
      etiqueta: max > 30 ? `31 – ${fmt(max)}` : '31 o más'
    })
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
      for (const e of edan.consolidadosTodos as any[]) {
        if (!matchConsolidado(e, ano, f)) continue
        const id = idsGeoDe(e).municipio
        if (!id) continue
        const cur: DetalleMunicipio = map.get(id) || { id, nombre: e.municipioNombre || e.municipio?.nombre || `Municipio ${id}`, items: [] }
        const rid = numId(e.idEdan ?? e.id_edan)
        if (rid) {
          cur.items.push({
            id: rid,
            codigo: e.codigoEdan || `EDAN #${rid}`,
            // Fecha del evento adverso tal cual la API; sin fallback a llenado.
            fecha: e.fechaEvento || '',
            tipo: e.tipoEventoNombre || e.tipoEvento?.nombre || ''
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
