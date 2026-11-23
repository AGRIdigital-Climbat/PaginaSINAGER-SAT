import { apiV2 } from './config'
import { toCamelCase } from '../utils/camelCase'
import { catalogosService } from './catalogos'
import type {
  DashboardFilters,
  LocalidadDocumento
} from '../types/dashboardEdan'

function toParams(filters: DashboardFilters): Record<string, any> {
  const p: Record<string, any> = {}
  if (filters.id_departamento) p.id_departamento = filters.id_departamento
  if (filters.id_provincia) p.id_provincia = filters.id_provincia
  if (filters.id_municipio) p.id_municipio = filters.id_municipio
  if (filters.id_tipo_evento) p.id_tipo_evento = filters.id_tipo_evento
  if (filters.id_estado) p.id_estado = filters.id_estado
  if (filters.fecha_evento_desde) p.fecha_evento_desde = filters.fecha_evento_desde
  if (filters.fecha_evento_hasta) p.fecha_evento_hasta = filters.fecha_evento_hasta
  return p
}

/** Catálogos (etarios/vulnerables) cacheados: la familia nueva no trae `rango`/`grupo`. */
let catsCache: Promise<{ etarios: Record<string, string>; vulnerables: Record<string, string> }> | null = null
function cargarCatalogosNombres() {
  if (!catsCache) {
    catsCache = (async () => {
      const [et, vul] = await Promise.all([
        catalogosService.getGruposEtarios().catch(() => [] as any[]),
        catalogosService.getGruposVulnerables().catch(() => [] as any[])
      ])
      const etarios: Record<string, string> = {}
      for (const c of et as any[]) etarios[String(c.id_grupo_etario)] = c?.nombre ?? ''
      const vulnerables: Record<string, string> = {}
      for (const c of vul as any[]) vulnerables[String(c.id_grupo_vulnerable)] = c?.nombre ?? ''
      return { etarios, vulnerables }
    })()
    catsCache.catch(() => { catsCache = null })
  }
  return catsCache
}

export const dashboardEdanService = {
  /**
   * Única fuente del dashboard EDAN: `GET /api/v2/edan/formularios`
   * (familia nueva §20: "listar formularios COMPLETOS"). Cada fila trae
   * `cabecera` (con `uuid_edan_localidad`, las 9 columnas crudas `grup_*` y
   * las 14 `imp_*` de sección) + las 14 secciones (null si ausentes) + `fotos`.
   * Se aplana a un solo documento: cabecera y secciones al mismo nivel, con el
   * nodo `grupos` derivado de las `grup_*` crudas (lo mismo que el GET de una
   * localidad). La ruta legacy `filtrar` ya no se usa: no expone el uuid.
   */
  async filtrarLocalidades(extraParams: Record<string, any> = {}, signal?: AbortSignal): Promise<LocalidadDocumento[]> {
    const { data } = await apiV2.get('/edan/formularios', {
      params: { skip: 0, limit: 1000, ...toParams(extraParams as DashboardFilters), ...extraParams },
      signal
    })
    let cats = { etarios: {} as Record<string, string>, vulnerables: {} as Record<string, string> }
    try { cats = await cargarCatalogosNombres() } catch { /* sin catálogos: detalle queda vacío */ }
    const rows = data?.data ?? data
    return (Array.isArray(rows) ? rows : []).map((raw: any) => {
      const row = toCamelCase(raw) ?? {}
      const cab = row.cabecera ?? {}
      const doc: Record<string, any> = { ...cab }
      for (const k of Object.keys(row)) {
        if (k !== 'cabecera') doc[k] = row[k]
      }
      doc.grupos = {
        grupPoblacion: !!cab.grupPoblacion,
        grupSalud: !!cab.grupSalud,
        grupInfraestructura: !!cab.grupInfraestructura,
        grupServicios: !!cab.grupServicios,
        grupEducacion: !!cab.grupEducacion,
        grupVivienda: !!cab.grupVivienda,
        grupAgropecuario: !!cab.grupAgropecuario,
        grupProteccion: !!cab.grupProteccion,
        grupNecesidades: !!cab.grupNecesidades
      }
      doc.uuidEdanLocalidad = cab.uuidEdanLocalidad ?? cab.idLocal ?? ''
      // La familia nueva no trae `rango` (etario) ni `grupo` (vulnerable): se
      // completan desde los catálogos para que el detalle de ítems no quede vacío.
      if (Array.isArray(doc.impactoPoblacion)) {
        doc.impactoPoblacion = doc.impactoPoblacion.map((it: any) =>
          ({ ...it, rango: it?.rango ?? cats.etarios[String(it?.idGrupoEtario)] ?? '' }))
      }
      if (Array.isArray(doc.proteccion)) {
        doc.proteccion = doc.proteccion.map((it: any) =>
          ({ ...it, grupo: it?.grupo || cats.vulnerables[String(it?.idGrupoVulnerableCatalogo)] || '' }))
      }
      return doc as LocalidadDocumento
    })
  }
}