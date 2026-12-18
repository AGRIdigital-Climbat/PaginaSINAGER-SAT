import client from './client'
import { extraerLista, extraerData } from './env'

export interface RepoDocumento {
  id_documento?: number
  idDocumento?: number
  origen?: string
  id_edan?: number | null
  id_evento_rida?: number | null
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
  id_tipo_documento?: number | null
  id_usuario_subio?: number | null
  nombre_documento?: string
  nombre_original?: string
  fecha_documento?: string
  fecha_publicacion?: string | null
  fecha_subida?: string
  observaciones?: string | null
  tiene_firma_digital?: boolean
  cantidad_firmas?: number
  firma_validada?: boolean
  resultado_firma?: any
  tipo_documento?: any
  [k: string]: any
}

export async function listarTipos(): Promise<any[]> {
  const { data } = await client.get('/repositorio/tipos')
  return extraerLista(data)
}

/* ── Agrupación por expediente (GET /repositorio/documentos?modo=agrupado) ──
   Desde la versión actual de la API el listado nacional devuelve GRUPOS por
   defecto (modo=agrupado): un expediente agrupa documentos por
   id_edan (ED-{id}), id_evento_rida (EV-{id}) o codigo_documento (DOC_PRECEDENTE).
   `documentos_compartidos` / `comparte_con` identifican PDFs idénticos
   (hash SHA-256 exacto) que aparecen en OTROS expedientes. */
export interface GrupoCoincidenciaDoc {
  id_documento: number
  nombre_documento?: string | null
  hash_sha256?: string | null
}
export interface GrupoCoincidencia {
  tipo: string
  clave: string
  etiqueta?: string | null
  documentos_comunes: number
  documentos: GrupoCoincidenciaDoc[]
}
export interface RepoGrupo {
  tipo: 'EDAN' | 'RIDA' | 'DOC_PRECEDENTE' | 'OTROS' | string
  clave: string
  id_edan?: number | null
  id_evento_rida?: number | null
  codigo_documento?: string | null
  etiqueta?: string | null
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
  total_documentos: number
  fecha_documento_max?: string | null
  fecha_subida_max?: string | null
  documentos_compartidos: number
  comparte_con: GrupoCoincidencia[]
  [k: string]: any
}

interface ListarParams {
  origen?: 'EDAN' | 'RIDA' | 'DOC_PRECEDENTE' | 'OTROS' | null
  id_tipo_documento?: number | string | null
  q?: string
  codigo_documento?: string | null
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
  id_usuario_subio?: number | null
  fecha_desde?: string
  fecha_hasta?: string
  tiene_firma_digital?: boolean | null
  limit?: number
  skip?: number
  todos?: boolean
}

/** modo=plano: documentos individuales (incluye codigo_documento y hash_sha256). */
export async function listarNacional(
  params: ListarParams & { modo: 'plano' }
): Promise<{ items: RepoDocumento[]; total: number }>
/** modo=agrupado (default de la API): un grupo por expediente/padre. */
export async function listarNacional(
  params?: ListarParams & { modo?: 'agrupado' }
): Promise<{ items: RepoGrupo[]; total: number }>
export async function listarNacional(
  params?: ListarParams & { modo?: 'agrupado' | 'plano' }
): Promise<{ items: any[]; total: number }> {
  const query: Record<string, any> = {}
  query.modo = params?.modo ?? 'agrupado'
  if (params?.origen) query.origen = params.origen
  if (params?.id_tipo_documento) query.id_tipo_documento = params.id_tipo_documento
  if (params?.q) query.q = params.q
  if (params?.codigo_documento) query.codigo_documento = params.codigo_documento
  if (params?.id_departamento != null) query.id_departamento = params.id_departamento
  if (params?.id_provincia != null) query.id_provincia = params.id_provincia
  if (params?.id_municipio != null) query.id_municipio = params.id_municipio
  if (params?.id_usuario_subio != null) query.id_usuario_subio = params.id_usuario_subio
  if (params?.fecha_desde) query.fecha_desde = params.fecha_desde
  if (params?.fecha_hasta) query.fecha_hasta = params.fecha_hasta
  if (params?.tiene_firma_digital != null) query.tiene_firma_digital = params.tiene_firma_digital
  if (params?.todos) {
    query.todos = true
  } else {
    query.limit = params?.limit ?? 50
    query.skip = params?.skip ?? 0
  }
  const { data } = await client.get('/repositorio/documentos', { params: query })
  const items = extraerLista<any>(data)
  const total = typeof data?.total === 'number' ? data.total : items.length
  return { items, total }
}

/* ── Repositorio completo en UNA llamada: GET /repositorio/documentos/todo ──
   Devuelve exactamente 3 secciones (EDAN / RIDA / DOC_PRECEDENTE), cada una con
   sus grupos del modo=agrupado pero con los documentos ANIDADOS en `documentos`:
     - EDAN:           solo documentos EDAN (agrupados por su codigo_edan).
     - RIDA:           solo documentos RIDA; los heredados del EDAN quedan fuera
                       (clave con sufijo -R, ej. 070101/2026/003-R).
     - DOC_PRECEDENTE: un grupo por codigo_documento con todos sus documentos.
   Obedece los mismos filtros (geografía, fechas, origen, tipo, q, firma).
   `limite_documentos` (def. 500, máx. 2000) acota SOLO los documentos anidados
   y marca `truncateda` sin alterar los totales; `limit`/`skip` NO pagina grupos.
   Requiere JWT (401 sin token). */
export interface RepoSeccionTodo {
  total_grupos: number
  total_documentos: number
  documentos_listados: number
  truncateda: boolean
  grupos: (RepoGrupo & { documentos: RepoDocumento[] })[]
}
export interface RepoTodo {
  total: number
  edan: RepoSeccionTodo
  rida: RepoSeccionTodo
  doc_precedente: RepoSeccionTodo
  otros: RepoSeccionTodo
}

type ListarTodoParams = Omit<ListarParams, 'limit' | 'skip' | 'todos' | 'codigo_documento'> & {
  limite_documentos?: number
}

export async function listarTodo(params?: ListarTodoParams): Promise<RepoTodo> {
  const query: Record<string, any> = { limite_documentos: params?.limite_documentos ?? 2000 }
  if (params?.origen) query.origen = params.origen
  if (params?.id_tipo_documento) query.id_tipo_documento = params.id_tipo_documento
  if (params?.q) query.q = params.q
  if (params?.id_departamento != null) query.id_departamento = params.id_departamento
  if (params?.id_provincia != null) query.id_provincia = params.id_provincia
  if (params?.id_municipio != null) query.id_municipio = params.id_municipio
  if (params?.id_usuario_subio != null) query.id_usuario_subio = params.id_usuario_subio
  if (params?.fecha_desde) query.fecha_desde = params.fecha_desde
  if (params?.fecha_hasta) query.fecha_hasta = params.fecha_hasta
  if (params?.tiene_firma_digital != null) query.tiene_firma_digital = params.tiene_firma_digital

  const { data } = await client.get('/repositorio/documentos/todo', { params: query })
  const seccion = (s: any): RepoSeccionTodo => {
    const grupos = Array.isArray(s?.grupos) ? s.grupos : []
    return {
      total_grupos: Number(s?.total_grupos ?? grupos.length),
      total_documentos: Number(s?.total_documentos ?? 0),
      documentos_listados: Number(s?.documentos_listados ?? 0),
      truncateda: !!s?.truncateda,
      grupos: grupos.map((g: any) => ({ ...g, documentos: Array.isArray(g?.documentos) ? g.documentos : [] }))
    }
  }
  const d = data?.data ?? {}
  const edan = seccion(d.EDAN)
  const rida = seccion(d.RIDA)
  const docPrecedente = seccion(d.DOC_PRECEDENTE)
  const otros = seccion(d.OTROS ?? d.otros)
  const total = typeof data?.total === 'number'
    ? data.total
    : edan.total_documentos + rida.total_documentos + docPrecedente.total_documentos + otros.total_documentos
  return { total, edan, rida, doc_precedente: docPrecedente, otros }
}

/**
 * Documentos de un expediente, enrutando por el tipo del grupo:
 *  - DOC_PRECEDENTE → GET /repositorio/documentos/codigo/{codigo_documento}
 *  - RIDA           → GET /repositorio/rida/eventos/{id_evento_rida}/documentos
 *  - EDAN           → GET /repositorio/edan/{id_edan}/documentos
 */
export async function documentosDeGrupo(
  g: RepoGrupo,
  opts?: { limit?: number; skip?: number }
): Promise<RepoDocumento[]> {
  const params: Record<string, any> = { limit: opts?.limit ?? 100, skip: opts?.skip ?? 0 }
  if (g.tipo === 'DOC_PRECEDENTE') {
    if (!g.codigo_documento) return []
    const { data } = await client.get(
      `/repositorio/documentos/codigo/${encodeURIComponent(g.codigo_documento)}`,
      { params }
    )
    return extraerLista<RepoDocumento>(data)
  }
  if (g.tipo === 'RIDA') {
    if (g.id_evento_rida == null) return []
    const { data } = await client.get(`/repositorio/rida/eventos/${g.id_evento_rida}/documentos`, { params })
    return extraerLista<RepoDocumento>(data)
  }
  if (g.id_edan != null) {
    const { data } = await client.get(`/repositorio/edan/${g.id_edan}/documentos`, { params })
    return extraerLista<RepoDocumento>(data)
  }
  return []
}

export async function descargarDocumento(idDocumento: number): Promise<Blob> {
  const resp = await client.get(`/repositorio/documentos/${idDocumento}/descargar`, { responseType: 'blob' })
  return resp.data
}

/** Metadata de un documento (GET /repositorio/documentos/{id}). */
export async function obtenerDocumento(idDocumento: number): Promise<RepoDocumento> {
  const { data } = await client.get(`/repositorio/documentos/${idDocumento}`)
  return extraerData<RepoDocumento>(data)
}

export interface RepoUsuario {
  id_usuario?: number
  usuario?: string
  nombre?: string
  cargo?: string | null
  [k: string]: any
}

/* Cache de usuarios que subieron documentos (evita repetir consultas al paginar). */
const usuariosCache = new Map<number, RepoUsuario>()
let usuariosSinPermiso = false

export async function obtenerUsuario(idUsuario: number): Promise<RepoUsuario | null> {
  if (usuariosCache.has(idUsuario)) return usuariosCache.get(idUsuario)!
  if (usuariosSinPermiso) return null
  try {
    const { data } = await client.get(`/usuarios/${idUsuario}`)
    const u = extraerData<RepoUsuario>(data)
    if (u) usuariosCache.set(idUsuario, u)
    return u ?? null
  } catch (e: any) {
    /* Sin permiso de SISTEMA (roles municipales): no se reintenta en la sesión. */
    if (e?.response?.status === 403) usuariosSinPermiso = true
    return null
  }
}

/** Resuelve nombre y cargo de los usuarios que subieron los documentos listados. */
export async function resolverUsuariosSubida(documentos: RepoDocumento[]): Promise<Record<number, RepoUsuario>> {
  const ids = [...new Set(
    documentos
      .map((d) => Number(d.id_usuario_subio ?? d.idUsuarioSubio ?? 0))
      .filter((id) => Number.isFinite(id) && id > 0)
  )]
  if (!usuariosSinPermiso) {
    await Promise.allSettled(ids.filter((id) => !usuariosCache.has(id)).map((id) => obtenerUsuario(id)))
  }
  const resuelto: Record<number, RepoUsuario> = {}
  for (const id of ids) {
    const u = usuariosCache.get(id)
    if (u) resuelto[id] = u
  }
  return resuelto
}

/* ── Catálogo geográfico (nombres de departamento / provincia / municipio) ── */
export interface GeoItem { id: number; nombre: string; [k: string]: any }

let departamentosCache: GeoItem[] | null = null
const provinciasCache = new Map<number, GeoItem[]>()
const municipiosCache = new Map<string, GeoItem[]>()

export async function obtenerDepartamentos(): Promise<GeoItem[]> {
  if (departamentosCache) return departamentosCache
  const { data } = await client.get('/shared/departamentos')
  departamentosCache = extraerLista<GeoItem>(data)
  return departamentosCache
}

export async function obtenerProvincias(idDepartamento: number): Promise<GeoItem[]> {
  if (provinciasCache.has(idDepartamento)) return provinciasCache.get(idDepartamento)!
  const { data } = await client.get('/shared/provincias', { params: { id_departamento: idDepartamento } })
  const items = extraerLista<GeoItem>(data)
  provinciasCache.set(idDepartamento, items)
  return items
}

export async function obtenerMunicipios(idProvincia: number, idDepartamento: number): Promise<GeoItem[]> {
  const clave = `${idDepartamento}-${idProvincia}`
  if (municipiosCache.has(clave)) return municipiosCache.get(clave)!
  const { data } = await client.get('/shared/municipios', {
    params: { id_provincia: idProvincia, id_departamento: idDepartamento }
  })
  const items = extraerLista<GeoItem>(data)
  municipiosCache.set(clave, items)
  return items
}

export async function subirDocPrecedente(params: {
  file: File
  idTipoDocumento: number
  nombreDocumento: string
  fechaDocumento: string
  idDepartamento: number
  idProvincia: number
  idMunicipio: number
  codigoDocumento?: string
  observaciones?: string
  origen?: 'DOC_PRECEDENTE' | 'OTROS'
}): Promise<any> {
  const fd = new FormData()
  fd.append('file', params.file)
  fd.append('id_tipo_documento', String(params.idTipoDocumento))
  fd.append('nombre_documento', params.nombreDocumento)
  // Contrato actual: fecha_publicacion (preferido) + fecha_documento (legacy)
  fd.append('fecha_publicacion', params.fechaDocumento)
  fd.append('fecha_documento', params.fechaDocumento)
  fd.append('id_departamento', String(params.idDepartamento))
  fd.append('id_provincia', String(params.idProvincia))
  fd.append('id_municipio', String(params.idMunicipio))
  const codigo = (params.codigoDocumento || '').trim()
  if (codigo) fd.append('codigo_documento', codigo)
  if (params.origen) fd.append('origen', params.origen)
  if (params.observaciones && params.observaciones.trim()) fd.append('observaciones', params.observaciones.trim())
  const { data } = await client.post('/repositorio/documentos', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000
  })
  return data?.data ?? data
}

export async function actualizarDocumento(idDocumento: number, payload: { observaciones?: string; activo?: boolean }): Promise<any> {
  const { data } = await client.put(`/repositorio/documentos/${idDocumento}`, payload)
  return data?.data ?? data
}

export async function eliminarDocumento(idDocumento: number): Promise<any> {
  const { data } = await client.delete(`/repositorio/documentos/${idDocumento}`)
  return data
}

export async function eliminarDocumentoHard(idDocumento: number): Promise<any> {
  const { data } = await client.delete(`/repositorio/documentos/${idDocumento}/hard`)
  return data
}
