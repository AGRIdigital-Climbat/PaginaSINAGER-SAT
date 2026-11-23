import { apiV2 as api } from './config'
import { toSnakeCase, toCamelCase } from '../utils/camelCase'

export type EdanLocalidadPayload = Record<string, unknown>

export const edanLocalidadesService = {
  async getMine(skip = 0, limit = 50) {
    const { data } = await api.get('/edan/localidades/mis-reportes', {
      params: { skip, limit }
    })
    const rawItems = data.data ?? data
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
    return items.map(toCamelCase)
  },

  async getByMunicipio(idMunicipio: number, skip = 0, limit = 50) {
    const { data } = await api.get(`/edan/localidades/municipio/${idMunicipio}`, {
      params: { skip, limit }
    })
    const rawItems = data.data ?? data
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
    return items.map(toCamelCase)
  },

  async getByIds(ids: number[]) {
    const results = await Promise.all(
      ids.map(async (id) => {
        const { data } = await api.get(`/edan/localidades/${id}`)
        return toCamelCase(data.data || data)
      })
    )
    return results.filter(Boolean)
  },

  async syncPush(localidades: EdanLocalidadPayload[]) {
    const { data } = await api.post('/edan/localidades/sync', {
      localidades: toSnakeCase(localidades)
    })
    const rawItems = data.data ?? data
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
    return items.map(toCamelCase)
  },

  async syncPull(idUsuario: number, fechaDesde?: string, skip = 0, limit = 100000) {
    const { data } = await api.get('/edan/localidades/sync/pull', {
      params: {
        id_usuario: idUsuario,
        fecha_desde: fechaDesde || undefined,
        skip,
        limit
      }
    })
    const rawItems = data.data ?? data
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
    return items.map(toCamelCase)
  },

  async create(payload: EdanLocalidadPayload) {
    const { data } = await api.post('/edan/0/localidades', toSnakeCase(payload))
    return toCamelCase(data.data || data)
  },

  async addSection(idLocalidad: number, section: string, items: EdanLocalidadPayload[]) {
    const { data } = await api.post(
      `/edan/localidades/${idLocalidad}/${section}`,
      toSnakeCase(items)
    )
    return toCamelCase(data.data || data)
  },

  async updateState(idLocalidad: number, idEstado: number) {
    const { data } = await api.put(`/edan/localidades/${idLocalidad}/estado`, {
      id_edan_localidad_estado: idEstado
    })
    return toCamelCase(data.data || data)
  },

  async update(idLocalidad: number, payload: EdanLocalidadPayload) {
    const { data } = await api.put(
      `/edan/localidades/${idLocalidad}`,
      toSnakeCase(payload)
    )
    return toCamelCase(data.data || data)
  },

  async deleteLocalidad(idLocalidad: number) {
    const { data } = await api.delete(`/edan/localidades/${idLocalidad}`)
    return data
  },

  /**
   * GET /edan/localidades/filtrar (v2) — UNA sola página server-side.
   * Devuelve `{ items, total }`: los items de la página pedida y el total
   * real del filtro (del envelope `total`; si el server no lo trae, se
   * derive `null` y la UI oculta el total).
   */
  async getFiltradasServer(
    params: Record<string, any> = {},
    skip = 0,
    limit = 25
  ): Promise<{ items: any[]; total: number | null }> {
    const q: Record<string, any> = {}
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') q[k] = v
    })
    const { data } = await api.get('/edan/localidades/filtrar', {
      params: { skip, limit, ...q }
    })
    const body = data?.data ?? data
    const rawItems = Array.isArray(body)
      ? body
      : body?.items ?? body?.localidades ?? body?.results ?? body?.records ?? []
    const items = Array.isArray(rawItems) ? rawItems : []
    const totalRaw = data?.total ?? body?.total
    const totalNum = Number(totalRaw)
    const total = Number.isFinite(totalRaw) && totalNum >= 0 ? totalNum : null
    return { items: items.map(toCamelCase), total }
  },

  /**
   * GET /edan/localidades/filtrar (v2). Devuelve TODAS las localidades dentro
   * del alcance del rol (la API escopea por autenticación). Pagina hasta
   * maxItems para no recortar por el limit de la API.
   */
  async getFiltradasPaginado(params: Record<string, any> = {}, maxItems = 2000) {
    const out: any[] = []
    const chunk = 500
    const q: Record<string, any> = {}
    Object.entries(params).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') q[k] = v
    })
    let skip = 0
    while (skip < maxItems) {
      const { data } = await api.get('/edan/localidades/filtrar', {
        params: { skip, limit: chunk, ...q }
      })
      const rawItems = data.data ?? data
      const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
      out.push(...items.map(toCamelCase))
      if (!items.length || items.length < chunk) break
      skip += items.length
    }
    return out
  },

  async getResumen(idUsuario: number) {
    const { data } = await api.get('/edan/localidades/mis-resumen', {
      params: { id_usuario: idUsuario }
    })
    return data.data || data
  },

  async getSection(idLocalidad: number, section: string) {
    const out: any[] = []
    let skip = 0
    for (let i = 0; i < 400; i++) {
      const { data } = await api.get(`/edan/localidades/${idLocalidad}/${section}`, {
        params: { con_foto: true, skip, limit: 500 }
      })
      const rawItems = data.data ?? data
      const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : []
      out.push(...items.map(toCamelCase))
      if (items.length < 500) break
      skip += items.length
    }
    return out
  },

  async addSectionWithPhoto(idLocalidad: number, section: string, item: Record<string, unknown>, file: File) {
    const fd = new FormData()
    fd.append('file', file)
    Object.entries(toSnakeCase(item)).forEach(([key, value]) => {
      if (value !== undefined && value !== null) fd.append(key, String(value))
    })
    const { data } = await api.post(
      `/edan/localidades/${idLocalidad}/${section}/con-foto`,
      fd,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }
    )
    return toCamelCase(data.data || data)
  }
}
