import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'
import type {
  Necesidad,
  NecesidadCreate,
  NecesidadUpdate,
  RidaArticulo,
  RidaCategoriaAyuda
} from '../types/rida'

const BASE = '/rida/necesidades'

function unwrap<T>(raw: any): T {
  return (raw?.data ?? raw) as T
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
    const { data } = await apiV2.put(`${BASE}/necesidades/${idNecesidad}`, toSnakeCase(payload))
    return toCamelCase(unwrap<any>(data)) as Necesidad
  },

  async eliminar(idNecesidad: number): Promise<void> {
    await apiV2.delete(`${BASE}/necesidades/${idNecesidad}`)
  }
}
