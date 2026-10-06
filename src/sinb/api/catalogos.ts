import { crearCrudSinb, type CrudSinb } from './crud'

/* ═══ Catálogos SIN-B (decisión 27: entrada única en Configuración) ═══
   Los recursos CRUD siguen /sinb/{recurso}[/{id}] GET/POST/PUT/DELETE.
   Los GET de catálogo son "completo" (sin paginación) salvo indicación.
   En la versión 1.4.0 el spec eliminó `/sinb/dimension-recomendacion` y
   `/sinb/categoria-comportamiento`, y añadió `/sinb/categoria-recomendacion`. */

export const grupos: CrudSinb = crearCrudSinb('/sinb/grupo')
export const indicadoresNaturales: CrudSinb = crearCrudSinb('/sinb/indicador-natural')
export const caracteristicas: CrudSinb = crearCrudSinb('/sinb/caracteristica')
export const comportamientos: CrudSinb = crearCrudSinb('/sinb/comportamiento')
export const significados: CrudSinb = crearCrudSinb('/sinb/significado')
export const zonasGeograficas: CrudSinb = crearCrudSinb('/sinb/zona-geografica')
/* El spec v2 (1.4.0) SUSTITUYÓ `/sinb/campo-pronostico` por
   `/sinb/categoria-pronostico` (nombre + descripcion; ya no hay `unidad`
   ni `tipo`). Todos los pronósticos (aviso, corto, largo) y el escenario
   usan ahora `id_categoria`. */
export const categoriasPronostico: CrudSinb = crearCrudSinb('/sinb/categoria-pronostico')
export const escenariosCat: CrudSinb = crearCrudSinb('/sinb/escenario')
/* El spec v2 (1.4.0) eliminó `/sinb/dimension-recomendacion` y
   `/sinb/categoria-comportamiento`; en su lugar existe `/sinb/categoria-recomendacion`. */
export const CategoriasRecomendacion: CrudSinb = crearCrudSinb('/sinb/categoria-recomendacion')

/** Fila del catálogo de categorías de pronóstico (GET /sinb/categoria-pronostico). */
export interface CategoriaPronostico {
  id?: string
  nombre?: string
  descripcion?: string | null
  estado?: string | null
}

/** Lista completa del catálogo de categorías de pronóstico. */
export async function listarCategoriasPronostico(): Promise<CategoriaPronostico[]> {
  return listarTodoCatalogo('/sinb/categoria-pronostico')
}

/** Fila del catálogo de categorías de recomendación (GET /sinb/categoria-recomendacion). */
export interface CategoriaRecomendacion {
  id?: string
  nombre?: string
  descripcion?: string | null
  estado?: string | null
}

/** Lista completa de un catálogo (los GET "completo" no traen paginación). */
export async function listarCatalogo(base: string, params: Record<string, any> = {}): Promise<any[]> {
  const { items } = await crearCrudSinb(base).listar(params)
  return items
}

function huella(item: any): string {
  if (item && typeof item === 'object') {
    if (item.id != null) return `id:${item.id}`
    try { return JSON.stringify(item).slice(0, 160) } catch { return '' }
  }
  return String(item ?? '')
}

/**
 * Catálogo COMPLETO página por página: la API v2 pagina con skip/limit
 * (def. 15, máx. 100) aunque el spec no lo declare para todos los GET.
 * Si el endpoint no pagina (devuelve todo de una), sale en la primera vuelta.
 * Si el endpoint ignora `skip`, se corta al detectar una página repetida.
 */
export async function listarTodoCatalogo(base: string): Promise<any[]> {
  const crud = crearCrudSinb(base)
  const out: any[] = []
  const LIMITE = 100
  const MAX_PAGINAS = 50
  let skip = 0
  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
    const { items, total } = await crud.listar({ skip, limit: LIMITE })
    if (!items.length) break
    const primera = huella(items[0])
    if (primera && out.some((x) => huella(x) === primera)) break
    out.push(...items)
    if (typeof total === 'number' && out.length >= total) break
    if (items.length < LIMITE && typeof total !== 'number') break
    skip += items.length
  }
  return out
}

/**
 * Catálogo COMPLETO de categorías de recomendación (GET /sinb/categoria-recomendacion).
 * Es un catálogo chico (sin filtros en el spec) y alimenta los `select` de las
 * vistas de recomendaciones.
 */
export async function listarCategoriasRecomendacion(): Promise<CategoriaRecomendacion[]> {
  return listarTodoCatalogo('/sinb/categoria-recomendacion')
}
