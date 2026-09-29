import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'
import type {
  Familia,
  FamiliaCreate,
  FormularioRida,
  FormularioRidaCreate,
  FormularioRidaUpdate,
  Integrante,
  IntegranteCreate,
  RidaCatalogoItem,
  RidaFormulariosFiltro,
  UbicacionFamilia,
  UbicacionFamiliaCreate
} from '../types/rida'

const BASE = '/rida/empadronamiento'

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

export const ridaService = {
  /* ═══════ Formularios ═══════ */
  async listarFormularios(filtros: RidaFormulariosFiltro = {}): Promise<FormularioRida[]> {
    const { data } = await apiV2.get(`${BASE}/formularios`, { params: limpiar(toSnakeCase(filtros)) })
    return unwrapList<FormularioRida>(data)
  },

  async misFormularios(filtros: RidaFormulariosFiltro = {}): Promise<FormularioRida[]> {
    const { data } = await apiV2.get(`${BASE}/formularios/mis`, { params: limpiar(toSnakeCase(filtros)) })
    return unwrapList<FormularioRida>(data)
  },

  async crearFormulario(payload: FormularioRidaCreate): Promise<FormularioRida> {
    const { data } = await apiV2.post(`${BASE}/formularios`, toSnakeCase(payload))
    return toCamelCase(unwrap<any>(data)) as FormularioRida
  },

  async obtenerFormulario(idFormulario: number): Promise<FormularioRida> {
    const { data } = await apiV2.get(`${BASE}/formularios/${idFormulario}`)
    return toCamelCase(unwrap<any>(data)) as FormularioRida
  },

  async actualizarFormulario(idFormulario: number, payload: FormularioRidaUpdate): Promise<FormularioRida> {
    const { data } = await apiV2.put(`${BASE}/formularios/${idFormulario}`, toSnakeCase(payload))
    return toCamelCase(unwrap<any>(data)) as FormularioRida
  },

  async eliminarFormulario(idFormulario: number): Promise<void> {
    await apiV2.delete(`${BASE}/formularios/${idFormulario}`)
  },

  /* ═══════ Familias ═══════ */
  async listarFamilias(idFormulario: number): Promise<Familia[]> {
    const { data } = await apiV2.get(`${BASE}/formularios/${idFormulario}/familias`)
    return unwrapList<Familia>(data)
  },

  async crearFamilia(idFormulario: number, payload: FamiliaCreate): Promise<Familia> {
    const { data } = await apiV2.post(
      `${BASE}/formularios/${idFormulario}/familias`,
      toSnakeCase({ ...payload, idFormulario })
    )
    return toCamelCase(unwrap<any>(data)) as Familia
  },

  async obtenerFamilia(idFamilia: number): Promise<Familia> {
    const { data } = await apiV2.get(`${BASE}/familias/${idFamilia}`)
    return toCamelCase(unwrap<any>(data)) as Familia
  },

  async actualizarFamilia(idFamilia: number, payload: Partial<FamiliaCreate>): Promise<Familia> {
    const { data } = await apiV2.put(`${BASE}/familias/${idFamilia}`, toSnakeCase(payload))
    return toCamelCase(unwrap<any>(data)) as Familia
  },

  async eliminarFamilia(idFamilia: number): Promise<void> {
    await apiV2.delete(`${BASE}/familias/${idFamilia}`)
  },

  /* ═══════ Integrantes ═══════ */
  async listarIntegrantes(idFamilia: number): Promise<Integrante[]> {
    const { data } = await apiV2.get(`${BASE}/familias/${idFamilia}/integrantes`)
    return unwrapList<Integrante>(data)
  },

  async crearIntegrante(idFamilia: number, payload: IntegranteCreate): Promise<Integrante> {
    const { data } = await apiV2.post(
      `${BASE}/familias/${idFamilia}/integrantes`,
      toSnakeCase({ ...payload, idFamilia })
    )
    return toCamelCase(unwrap<any>(data)) as Integrante
  },

  async obtenerIntegrante(idIntegrante: number): Promise<Integrante> {
    const { data } = await apiV2.get(`${BASE}/integrantes/${idIntegrante}`)
    return toCamelCase(unwrap<any>(data)) as Integrante
  },

  async actualizarIntegrante(idIntegrante: number, payload: Partial<IntegranteCreate>): Promise<Integrante> {
    const { data } = await apiV2.put(`${BASE}/integrantes/${idIntegrante}`, toSnakeCase(payload))
    return toCamelCase(unwrap<any>(data)) as Integrante
  },

  async eliminarIntegrante(idIntegrante: number): Promise<void> {
    await apiV2.delete(`${BASE}/integrantes/${idIntegrante}`)
  },

  /* ═══════ Ubicaciones ═══════ */
  async listarUbicaciones(idFamilia: number): Promise<UbicacionFamilia[]> {
    const { data } = await apiV2.get(`${BASE}/familias/${idFamilia}/ubicaciones`)
    return unwrapList<UbicacionFamilia>(data)
  },

  async crearUbicacion(idFamilia: number, payload: UbicacionFamiliaCreate): Promise<UbicacionFamilia> {
    const { data } = await apiV2.post(
      `${BASE}/familias/${idFamilia}/ubicaciones`,
      toSnakeCase({ ...payload, idFamilia })
    )
    return toCamelCase(unwrap<any>(data)) as UbicacionFamilia
  },

  async actualizarUbicacion(idUbicacion: number, payload: Partial<UbicacionFamiliaCreate>): Promise<UbicacionFamilia> {
    const { data } = await apiV2.put(`${BASE}/ubicaciones/${idUbicacion}`, toSnakeCase(payload))
    return toCamelCase(unwrap<any>(data)) as UbicacionFamilia
  },

  async eliminarUbicacion(idUbicacion: number): Promise<void> {
    await apiV2.delete(`${BASE}/ubicaciones/${idUbicacion}`)
  },

  /* ═══════ Catálogos (disponibles para activar luego) ═══════ */
  async catalogoParentesco(): Promise<RidaCatalogoItem[]> {
    const { data } = await apiV2.get(`${BASE}/cat-parentesco`)
    return unwrapList<any>(data).map((c: any) => ({
      id: c.idParentesco,
      codigo: c.codigo ?? null,
      nombre: c.nombre,
      activo: c.activo ?? null
    }))
  },

  async catalogoTipoDiscapacidad(): Promise<RidaCatalogoItem[]> {
    const { data } = await apiV2.get(`${BASE}/cat-tipo-discapacidad`)
    return unwrapList<any>(data).map((c: any) => ({
      id: c.idDiscapacidad,
      codigo: c.codigo ?? null,
      nombre: c.nombre,
      activo: c.activo ?? null
    }))
  },

  async catalogoTipoAlbergue(): Promise<RidaCatalogoItem[]> {
    const { data } = await apiV2.get(`${BASE}/cat-tipo-albergue`)
    return unwrapList<any>(data).map((c: any) => ({
      id: c.idCatTipoAlbergue,
      codigo: null,
      nombre: c.nombre,
      activo: null
    }))
  },

  async catalogoEstadoFormulario(): Promise<RidaCatalogoItem[]> {
    const { data } = await apiV2.get(`${BASE}/cat-estado-formulario`)
    return unwrapList<any>(data).map((c: any) => ({
      id: c.idEstadoFormulario,
      codigo: c.codigo ?? null,
      nombre: c.nombre,
      activo: c.activo ?? null
    }))
  }
}
