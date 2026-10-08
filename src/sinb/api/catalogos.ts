import { crearCrudSinb, type CrudSinb } from './crud'

/* ═══ Catálogos SIN-B (decisión 27: entrada única en Configuración) ═══
   Los recursos CRUD siguen /sinb/{recurso}[/{id}] GET/POST/PUT/DELETE.
   Los GET de catálogo son "completo" (sin paginación) salvo indicación. */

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
 * Catálogo COMPLETO sin paginar: 1ª llamada con `todos=true` (la API nueva
 * devuelve TODO en una). Si la respuesta viene cortada en 100 (API vieja que
 * ignora el parámetro), sigue paginando con skip/limit; si el endpoint no
 * pagina (devuelve todo de una), sale en la primera vuelta; y si ignora
 * `skip`, se corta al detectar una página repetida.
 */
export async function listarTodoCatalogo(base: string): Promise<any[]> {
  const crud = crearCrudSinb(base)
  const LIMITE = 100
  const MAX_PAGINAS = 50
  const { items: out } = await crud.listar({ todos: true })
  if (out.length !== LIMITE) return out
  /* Llegaron exactamente 100: o es el total o vino cortado → sigue paginando
     (los guardas de página repetida/short-page cortan si era el total). */
  let skip = out.length
  for (let pagina = 1; pagina < MAX_PAGINAS; pagina++) {
    const p = await crud.listar({ skip, limit: LIMITE })
    if (!p.items.length) break
    const primera = huella(p.items[0])
    if (primera && out.some((x) => huella(x) === primera)) break
    out.push(...p.items)
    if (p.items.length < LIMITE) break
    skip += p.items.length
  }
  return out
}
