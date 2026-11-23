import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'
import type {
  Necesidad,
  NecesidadCreate,
  NecesidadSyncIn,
  NecesidadSyncResultado,
  NecesidadUpdate,
  RidaArticulo,
  RidaCategoriaAyuda
} from '../types/rida'

const BASE = '/rida/necesidades'

function unwrap<T>(raw: any): T {
  return (raw?.data ?? raw) as T
}

/**
 * Identidad dual (v2.68): en un PUT la identidad ya está en la ruta, así que
 * nunca se envían `uuid_necesidad` ni `id_necesidad_off` (inmutables).
 */
function sinIdentidad(payload: Record<string, any>): Record<string, any> {
  const { uuidNecesidad: _un, idNecesidadOff: _no, ...resto } = payload
  return resto
}

function unwrapList<T>(raw: any): T[] {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  return items.map((i) => toCamelCase(i)) as T[]
}

function limpiar(params: Record<string, any>): Record<string, any> {
  const q: Record<string, any> = {}
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') q[k] = v
  })
  return q
}

export const ridaNecesidadesService = {
  /* ═══════ Catálogos ═══════ */
  async categorias(soloActivos = true): Promise<RidaCategoriaAyuda[]> {
    const { data } = await apiV2.get(`${BASE}/cat-categorias`, {
      params: { solo_activos: soloActivos }
    })
    return unwrapList<RidaCategoriaAyuda>(data)
  },

  async articulos(opts: { idCategoriaAyuda?: number | null; q?: string; activo?: boolean } = {}): Promise<RidaArticulo[]> {
    const { data } = await apiV2.get(`${BASE}/cat-articulos`, {
      params: limpiar({
        id_categoria_ayuda: opts.idCategoriaAyuda ?? undefined,
        q: opts.q ?? undefined,
        activo: opts.activo ?? undefined
      })
    })
    return unwrapList<RidaArticulo>(data)
  },

  /* ═══════ Necesidades ═══════ */
  async listarPorFamilia(idFamilia: number): Promise<Necesidad[]> {
    const { data } = await apiV2.get(`${BASE}/familias/${idFamilia}/necesidades`)
    return unwrapList<Necesidad>(data)
  },

  async listarPorFormulario(idFormulario: number): Promise<Necesidad[]> {
    const { data } = await apiV2.get(`${BASE}/formularios/${idFormulario}/necesidades`)
    return unwrapList<Necesidad>(data)
  },

  /**
   * Necesidades de un formulario con paginación. El endpoint declara `skip`,
   * `limit` y `todos`; `todos=true` evita perder registros en localidades grandes.
   */
  async listarPorFormularioPaginado(
    idFormulario: number,
    opts: { skip?: number; limit?: number; todos?: boolean } = {}
  ): Promise<{ rows: Necesidad[]; total: number }> {
    const params = limpiar({
      skip: opts.skip ?? 0,
      limit: opts.limit ?? 200,
      todos: opts.todos ?? false
    })
    const { data } = await apiV2.get(`${BASE}/formularios/${idFormulario}/necesidades`, { params })
    const body = data?.data ?? data
    const rows = (Array.isArray(body) ? body : body ? [body] : []).map((i: any) => toCamelCase(i))
    const total = typeof data?.total === 'number' ? data.total : rows.length
    return { rows: rows as Necesidad[], total }
  },

  /**
   * Alta idempotente por `uuid_necesidad` (preferido) o `id_necesidad_off`.
   * El uuid lo genera el cliente antes del alta y no se regenera al reintentar.
   */
  async crearParaFamilia(idFamilia: number, payload: NecesidadCreate): Promise<Necesidad> {
    const { data } = await apiV2.post(
      `${BASE}/familias/${idFamilia}/necesidades`,
      toSnakeCase({ ...payload, idFamilia })
    )
    return toCamelCase(unwrap<any>(data)) as Necesidad
  },

  async crearParaFormulario(idFormulario: number, payload: NecesidadCreate): Promise<Necesidad> {
    const { data } = await apiV2.post(
      `${BASE}/formularios/${idFormulario}/necesidades`,
      toSnakeCase({ ...payload, idFormulario })
    )
    return toCamelCase(unwrap<any>(data)) as Necesidad
  },

  async obtener(idNecesidad: number): Promise<Necesidad> {
    const { data } = await apiV2.get(`${BASE}/necesidades/${idNecesidad}`)
    return toCamelCase(unwrap<any>(data)) as Necesidad
  },

  async actualizar(idNecesidad: number, payload: NecesidadUpdate): Promise<Necesidad> {
    const { data } = await apiV2.put(`${BASE}/necesidades/${idNecesidad}`, toSnakeCase(sinIdentidad(payload)))
    return toCamelCase(unwrap<any>(data)) as Necesidad
  },

  /**
   * Batch idempotente (§3.2): nunca falla completo. Cada ítem responde
   * `{uuidNecesidad, idNecesidadOff, idNecesidad, aplicado, operacion}` y los
   * rechazos van en `errores[]`. La familia se resuelve por `uuidFamilia`
   * (preferido) → `idFamiliaOff` → `idFamilia`.
   */
  async syncNecesidades(payload: NecesidadSyncIn): Promise<NecesidadSyncResultado> {
    const { data } = await apiV2.post(`${BASE}/sync`, toSnakeCase(payload))
    const body = toCamelCase(unwrap<any>(data)) ?? {}
    return {
      necesidades: body.necesidades ?? [],
      errores: body.errores ?? []
    } as NecesidadSyncResultado
  },

  async eliminar(idNecesidad: number): Promise<void> {
    await apiV2.delete(`${BASE}/necesidades/${idNecesidad}`)
  }
}
