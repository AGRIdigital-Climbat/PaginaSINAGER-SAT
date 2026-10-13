import { apiV2 } from './edanV2'

function unwrapList<T>(raw: any): T[] {
  const body = raw?.data ?? raw
  return Array.isArray(body) ? body : []
}

function unwrapOne<T>(raw: any): T {
  return raw?.data ?? (raw as T)
}

interface CrudApi<T> {
  listar(): Promise<T[]>
  crear(payload: Record<string, unknown>): Promise<T>
  actualizar(id: number | string, payload: Record<string, unknown>): Promise<T>
  eliminar(id: number | string): Promise<void>
}

function makeCrud<T>(base: string): CrudApi<T> {
  return {
    async listar(): Promise<T[]> {
      const { data } = await apiV2.get(base)
      return unwrapList<T>(data)
    },
    async crear(payload: Record<string, unknown>): Promise<T> {
      const { data } = await apiV2.post(base, payload)
      return unwrapOne<T>(data)
    },
    async actualizar(id: number | string, payload: Record<string, unknown>): Promise<T> {
      const { data } = await apiV2.put(`${base}/${id}`, payload)
      return unwrapOne<T>(data)
    },
    async eliminar(id: number | string): Promise<void> {
      await apiV2.delete(`${base}/${id}`)
    }
  }
}

export const catalogosAdminService: Record<string, CrudApi<any>> = {
  departamentos: makeCrud<any>('/shared/departamentos'),
  provincias: makeCrud<any>('/shared/provincias'),
  municipios: makeCrud<any>('/shared/municipios'),
  tiposEvento: makeCrud<any>('/edan/tipo-evento'),
  estados: makeCrud<any>('/edan/estados'),
  tiposLocalidad: makeCrud<any>('/edan/tipo-localidad'),
  localidadesEstado: makeCrud<any>('/edan/localidades-estado'),
  gruposVulnerables: makeCrud<any>('/edan/grupo-vulnerable'),
  gruposEtarios: makeCrud<any>('/edan/grupo-etario'),
  roles: makeCrud<any>('/usuarios/roles'),
  aplicaciones: makeCrud<any>('/usuarios/aplicaciones'),
  acciones: makeCrud<any>('/usuarios/acciones'),
  tiposDocumento: makeCrud<any>('/repositorio/tipos'),
  cultivos: makeCrud<any>('/shared/cultivos'),
  pecuario: makeCrud<any>('/shared/pecuario'),
  categoriasAyuda: makeCrud<any>('/rida/necesidades/cat-categorias'),
  articulosAyuda: makeCrud<any>('/rida/necesidades/cat-articulos'),
  tiposSolicitud: makeCrud<any>('/rida/solicitudes/cat-modalidades'),
  reglasCalculo: makeCrud<any>('/ayuda-humanitaria/reglas-calculo')
}