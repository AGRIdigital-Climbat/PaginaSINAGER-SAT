import { apiV2 } from './config'

export interface ResultadoFirma {
  finalizado?: boolean
  tipoRespuesta?: string
  mensaje?: string
  codigoHash?: string
  cantidad_firmas?: number
  firmas?: any[]
}

export function parseResultadoFirma(raw: any): ResultadoFirma | null {
  if (!raw) return null
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw)
    } catch {
      return null
    }
  }
  return raw
}

export interface RepositorioDoc {
  id_documento?: number
  idDocumento?: number
  nombre_documento?: string
  nombreDocumento?: string
  tipo_documento?: any
  tipoDocumento?: any
  fecha_documento?: string
  fechaDocumento?: string
  observaciones?: string
  tiene_firma_digital?: boolean
  tieneFirmaDigital?: boolean
  cantidad_firmas?: number
  cantidadFirmas?: number
  firma_validada?: boolean
  firmaValida?: boolean
  fecha_validacion_firma?: string
  fechaValidacionFirma?: string
  resultado_firma?: any
  resultadoFirma?: any
  [k: string]: any
}

function unwrapList(raw: any): any[] {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  return items
}

export type OrigenRepositorio = 'edan' | 'rida' | 'doc_precedente'

/** Origen de un documento: `origen` del backend o, en su defecto, id_formulario_rida. */
export function origenDocumento(d: RepositorioDoc): OrigenRepositorio {
  const o = String(d.origen ?? '').toUpperCase()
  if (o === 'RIDA') return 'rida'
  if (o === 'DOC_PRECEDENTE') return 'doc_precedente'
  if (o === 'EDAN') return 'edan'
  return d.id_formulario_rida != null ? 'rida' : 'edan'
}

export function origenLabel(d: RepositorioDoc): string {
  const o = origenDocumento(d)
  if (o === 'rida') return 'RIDA'
  if (o === 'doc_precedente') return 'EDAN PRECEDENTE'
  return 'EDAN'
}

export function origenClase(d: RepositorioDoc): string {
  const o = origenDocumento(d)
  if (o === 'rida') return 'es-rida'
  if (o === 'doc_precedente') return 'es-doc'
  return 'es-edan'
}

/** Filtra los PDFs que pertenecen solo al EDAN (excluye RIDA y DOC_PRECEDENTE). */
export function soloEdan(d: RepositorioDoc): boolean {
  return origenDocumento(d) === 'edan'
}

export const repositorioService = {
  async listarTipos(): Promise<any[]> {
    const { data } = await apiV2.get('/repositorio/tipos')
    return unwrapList(data)
  },

  async filtrarDocumentos(params?: {
    idTipoDocumento?: number | string | null
    q?: string
    idDepartamento?: number | null
    idProvincia?: number | null
    idMunicipio?: number | null
    fechaDesde?: string
    fechaHasta?: string
    maxItems?: number
  }): Promise<RepositorioDoc[]> {
    const out: RepositorioDoc[] = []
    const maxItems = params?.maxItems ?? 10000
    const limit = 200
    let skip = 0
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const query: Record<string, string> = {}
      if (params?.idTipoDocumento) query.id_tipo_documento = String(params.idTipoDocumento)
      if (params?.q) query.q = params.q
      if (params?.idDepartamento != null) query.id_departamento = String(params.idDepartamento)
      if (params?.idProvincia != null) query.id_provincia = String(params.idProvincia)
      if (params?.idMunicipio != null) query.id_municipio = String(params.idMunicipio)
      if (params?.fechaDesde) query.fecha_desde = params.fechaDesde
      if (params?.fechaHasta) query.fecha_hasta = params.fechaHasta
      query.skip = String(skip)
      query.limit = String(limit)
      const { data } = await apiV2.get('/repositorio/documentos/filtrar', { params: query })
      const items = unwrapList(data)
      out.push(...items)
      if (items.length < limit || out.length >= maxItems) break
      skip += limit
    }
    return out
  },

  /**
   * Consulta general (vista nacional): EDAN + RIDA + DOC_PRECEDENTE.
   * GET /repositorio/documentos — devuelve { items, total } (total sin paginar).
   */
  async listarNacional(params?: {
    origen?: 'EDAN' | 'RIDA' | 'DOC_PRECEDENTE' | null
    idTipoDocumento?: number | string | null
    q?: string
    idDepartamento?: number | null
    idProvincia?: number | null
    idMunicipio?: number | null
    idUsuarioSubio?: number | null
    fechaDesde?: string
    fechaHasta?: string
    tieneFirmaDigital?: boolean | null
    limit?: number
    skip?: number
    todos?: boolean
  }): Promise<{ items: RepositorioDoc[]; total: number }> {
    const query: Record<string, string> = {}
    if (params?.origen) query.origen = params.origen
    if (params?.idTipoDocumento) query.id_tipo_documento = String(params.idTipoDocumento)
    if (params?.q) query.q = params.q
    if (params?.idDepartamento != null) query.id_departamento = String(params.idDepartamento)
    if (params?.idProvincia != null) query.id_provincia = String(params.idProvincia)
    if (params?.idMunicipio != null) query.id_municipio = String(params.idMunicipio)
    if (params?.idUsuarioSubio != null) query.id_usuario_subio = String(params.idUsuarioSubio)
    if (params?.fechaDesde) query.fecha_desde = params.fechaDesde
    if (params?.fechaHasta) query.fecha_hasta = params.fechaHasta
    if (params?.tieneFirmaDigital != null) query.tiene_firma_digital = String(params.tieneFirmaDigital)
    if (params?.todos) {
      query.todos = 'true'
    } else {
      query.limit = String(params?.limit ?? 50)
      query.skip = String(params?.skip ?? 0)
    }
    const { data } = await apiV2.get('/repositorio/documentos', { params: query })
    const items = unwrapList(data)
    const total = typeof data?.total === 'number' ? data.total : items.length
    return { items, total }
  },

  async listarDocumentosEdan(idEdan: number): Promise<RepositorioDoc[]> {
    const { data } = await apiV2.get(`/repositorio/edan/${idEdan}/documentos`)
    return unwrapList(data)
  },

  /** Lista los PDFs ya subidos a un evento RIDA (GET /repositorio/rida/eventos/{id}/documentos). */
  async listarDocumentosEventoRida(idEventoRida: number): Promise<RepositorioDoc[]> {
    const { data } = await apiV2.get(`/repositorio/rida/eventos/${idEventoRida}/documentos`)
    return unwrapList(data)
  },

  async descargarDocumento(idDocumento: number): Promise<Blob> {
    const resp = await apiV2.get(`/repositorio/documentos/${idDocumento}/descargar`, {
      responseType: 'blob'
    })
    return resp.data
  },

  async eliminarDocumentoHard(idDocumento: number): Promise<void> {
    await apiV2.delete(`/repositorio/documentos/${idDocumento}/hard`)
  },

  async subirDocumento(params: {
    idEdan: number
    file: File
    idTipoDocumento: number
    nombreDocumento: string
    fechaDocumento: string
    idDepartamento?: number | null
    idProvincia?: number | null
    idMunicipio?: number | null
    observaciones?: string
  }): Promise<any> {
    const fd = new FormData()
    fd.append('file', params.file)
    fd.append('id_tipo_documento', String(params.idTipoDocumento))
    fd.append('nombre_documento', params.nombreDocumento)
    fd.append('fecha_documento', params.fechaDocumento)
    if (params.idDepartamento) fd.append('id_departamento', String(params.idDepartamento))
    if (params.idProvincia) fd.append('id_provincia', String(params.idProvincia))
    if (params.idMunicipio) fd.append('id_municipio', String(params.idMunicipio))
    if (params.observaciones && params.observaciones.trim()) {
      fd.append('observaciones', params.observaciones.trim())
    }
    const { data } = await apiV2.post(
      `/repositorio/edan/${params.idEdan}/documentos`,
      fd,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }
    )
    return unwrapList(data)[0] ?? data?.data ?? data
  },

  /** Sube un PDF al repositorio de un evento RIDA (POST /repositorio/rida/eventos/{id}/documentos). */
  async subirDocumentoEventoRida(params: {
    idEventoRida: number
    file: File
    idTipoDocumento: number
    nombreDocumento: string
    fechaDocumento: string
    idDepartamento?: number | null
    idProvincia?: number | null
    idMunicipio?: number | null
    observaciones?: string
  }): Promise<any> {
    const fd = new FormData()
    fd.append('file', params.file)
    fd.append('id_tipo_documento', String(params.idTipoDocumento))
    fd.append('nombre_documento', params.nombreDocumento)
    fd.append('fecha_documento', params.fechaDocumento)
    if (params.idDepartamento) fd.append('id_departamento', String(params.idDepartamento))
    if (params.idProvincia) fd.append('id_provincia', String(params.idProvincia))
    if (params.idMunicipio) fd.append('id_municipio', String(params.idMunicipio))
    if (params.observaciones && params.observaciones.trim()) {
      fd.append('observaciones', params.observaciones.trim())
    }
    const { data } = await apiV2.post(
      `/repositorio/rida/eventos/${params.idEventoRida}/documentos`,
      fd,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }
    )
    return unwrapList(data)[0] ?? data?.data ?? data
  },

  /** Sube un PDF como DOC_PRECEDENTE (POST /repositorio/documentos). */
  async subirDocPrecedente(params: {
    file: File
    idTipoDocumento: number
    nombreDocumento: string
    fechaDocumento: string
    idDepartamento: number
    idProvincia: number
    idMunicipio: number
    observaciones?: string
  }): Promise<any> {
    const fd = new FormData()
    fd.append('file', params.file)
    fd.append('id_tipo_documento', String(params.idTipoDocumento))
    fd.append('nombre_documento', params.nombreDocumento)
    fd.append('fecha_documento', params.fechaDocumento)
    fd.append('id_departamento', String(params.idDepartamento))
    fd.append('id_provincia', String(params.idProvincia))
    fd.append('id_municipio', String(params.idMunicipio))
    if (params.observaciones && params.observaciones.trim()) {
      fd.append('observaciones', params.observaciones.trim())
    }
    const { data } = await apiV2.post('/repositorio/documentos', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000
    })
    return unwrapList(data)[0] ?? data?.data ?? data
  }
}
