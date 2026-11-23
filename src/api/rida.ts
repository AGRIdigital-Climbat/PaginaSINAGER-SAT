import { apiV2 } from './config'
import { toCamelCase, toSnakeCase } from '../utils/camelCase'
import type {
  EmpadronamientoSyncIn,
  EmpadronamientoSyncResultado,
  Familia,
  FamiliaCreate,
  FormularioRida,
  FormularioRidaCreate,
  FormularioRidaUpdate,
  Integrante,
  IntegranteCreate,
  PersonaBusqueda,
  RidaCatalogoItem,
  RidaFormulariosFiltro,
  UbicacionFamilia,
  UbicacionFamiliaCreate
} from '../types/rida'

const BASE = '/rida/empadronamiento'

/**
 * Identidad dual (v2.68): `uuid_*` (clave de sync, inmutable) + `*_off`
 * (código visible). En un **PUT** la identidad ya está en la ruta, así que
 * nunca se envían: el servidor no los actualiza y enviarlos sólo puede
 * confundir el upsert. En un **POST** sí se envían (el uuid lo genera el
 * cliente una sola vez, antes del alta).
 */
function sinIdentidad(payload: Record<string, any>): Record<string, any> {
  const {
    uuidFamilia: _uf,
    uuidIntegrante: _ui,
    uuidUbicacion: _uu,
    uuidNecesidad: _un,
    idFamiliaOff: _fo,
    idIntegranteOff: _io,
    idUbicacionOff: _uo,
    idNecesidadOff: _no,
    ...resto
  } = payload
  return resto
}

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

/**
 * El backend puede devolver `familia` como id numérico u objeto; lo
 * normalizamos a `idFamilia` para poder abrir la familia desde la búsqueda.
 */
function normalizarPersona(p: any): PersonaBusqueda {
  const familia = p?.familia ?? p?.Familia ?? null
  const idFamilia =
    p?.idFamilia ??
    p?.id_familia ??
    (typeof familia === 'number' ? familia : null) ??
    (familia && typeof familia === 'object' ? (familia.idFamilia ?? familia.id ?? familia.id_familia ?? null) : null)
  return toCamelCase({ ...p, id_familia: idFamilia ?? null }) as PersonaBusqueda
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

  /**
   * Batch idempotente (§3.1): formularios → familias → integrantes →
   * ubicaciones. Nunca falla completo; cada ítem trae `aplicado` + mapeo
   * `uuid/off → id` y los rechazos van en `errores[]`. Reintentar un UUID
   * ya aplicado **no duplica**.
   */
  async syncEmpadronamiento(payload: EmpadronamientoSyncIn): Promise<EmpadronamientoSyncResultado> {
    const { data } = await apiV2.post(`${BASE}/sync`, toSnakeCase(payload))
    const body = toCamelCase(unwrap<any>(data)) ?? {}
    return {
      formularios: body.formularios ?? [],
      familias: body.familias ?? [],
      integrantes: body.integrantes ?? [],
      ubicaciones: body.ubicaciones ?? [],
      errores: body.errores ?? []
    } as EmpadronamientoSyncResultado
  },

  /* ═══════ Familias ═══════ */
  async listarFamilias(idFormulario: number): Promise<Familia[]> {
    const { data } = await apiV2.get(`${BASE}/formularios/${idFormulario}/familias`)
    return unwrapList<Familia>(data)
  },

  /**
   * Alta idempotente por `uuid_familia` (preferido) o `id_familia_off` (compat).
   * El uuid lo genera el cliente antes de llamar y no se regenera en reintentos.
   */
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
    const { data } = await apiV2.put(`${BASE}/familias/${idFamilia}`, toSnakeCase(sinIdentidad(payload)))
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

  /**
   * Alta idempotente por `uuid_integrante` (preferido) o `id_integrante_off`.
   * Ojo: el backend puede rechazar con 400 por `idx_integrante_unico_persona`
   * si es la **misma persona** con otro UUID (regla distinta de la de sync).
   */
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
    const { data } = await apiV2.put(`${BASE}/integrantes/${idIntegrante}`, toSnakeCase(sinIdentidad(payload)))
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

  /** Alta idempotente por `uuid_ubicacion` (preferido) o `id_ubicacion_off`. */
  async crearUbicacion(idFamilia: number, payload: UbicacionFamiliaCreate): Promise<UbicacionFamilia> {
    const { data } = await apiV2.post(
      `${BASE}/familias/${idFamilia}/ubicaciones`,
      toSnakeCase({ ...payload, idFamilia })
    )
    return toCamelCase(unwrap<any>(data)) as UbicacionFamilia
  },

  async actualizarUbicacion(idUbicacion: number, payload: Partial<UbicacionFamiliaCreate>): Promise<UbicacionFamilia> {
    const { data } = await apiV2.put(`${BASE}/ubicaciones/${idUbicacion}`, toSnakeCase(sinIdentidad(payload)))
    return toCamelCase(unwrap<any>(data)) as UbicacionFamilia
  },

  async eliminarUbicacion(idUbicacion: number): Promise<void> {
    await apiV2.delete(`${BASE}/ubicaciones/${idUbicacion}`)
  },

  /* ═══════ Búsqueda de personas ═══════ */
  async buscarPersonas(filtros: {
    busqueda?: string | null
    nombre?: string | null
    apellido?: string | null
    numeroDocumento?: string | null
    fechaNacimiento?: string | null
    tipoDocumento?: string | null
    sexo?: string | null
    idDepartamento?: number | null
    idProvincia?: number | null
    idMunicipio?: number | null
    idParentesco?: number | null
    esJefe?: boolean | null
    skip?: number
    limit?: number
    todos?: boolean
  } = {}): Promise<PersonaBusqueda[]> {
    const { data } = await apiV2.get(`${BASE}/personas/buscar`, { params: limpiar(toSnakeCase(filtros)) })
    return unwrapList<any>(data).map((p) => normalizarPersona(p)) as PersonaBusqueda[]
  },

  /* ═══════ Catálogos ═══════ */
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
      activo: c.activo ?? null,
      requiereMovilidad: c.requiereMovilidad ?? c.requiere_movilidad ?? null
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
      activo: c.activo ?? null,
      descripcion: c.descripcion ?? null
    }))
  }
}
