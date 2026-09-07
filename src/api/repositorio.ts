import { apiV2 } from './config'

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
  [k: string]: any
}

function unwrapList(raw: any): any[] {
  const body = raw?.data ?? raw
  const items = Array.isArray(body) ? body : body ? [body] : []
  return items
}

export const repositorioService = {
  async listarTipos(): Promise<any[]> {
    const { data } = await apiV2.get('/repositorio/tipos')
    return unwrapList(data)
  },

  async listarDocumentosEdan(idEdan: number): Promise<RepositorioDoc[]> {
    const { data } = await apiV2.get(`/repositorio/edan/${idEdan}/documentos`)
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
  }
}