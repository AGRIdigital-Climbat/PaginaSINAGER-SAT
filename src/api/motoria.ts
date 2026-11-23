import { API_MOTORIA_BASE_URL } from './config'
import { deepFixMojibake, fixMojibake } from '../utils/camelCase'

/** Token de autenticación de la API MotorIA (variable de entorno Vite). */
const MOTORIA_API_TOKEN = (import.meta.env.VITE_MOTORIA_API_TOKEN as string | undefined) || ''

async function request(path: string, options: RequestInit = {}): Promise<Response> {
  const res = await fetch(API_MOTORIA_BASE_URL + path, options)
  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) return res
  const text = await res.text()
  let body = text
  try {
    body = JSON.stringify(deepFixMojibake(JSON.parse(text)))
  } catch { /* keep original if not JSON */ }
  return new Response(body, {
    status: res.status,
    statusText: res.statusText,
    headers: res.headers
  })
}

export function motoriaApiUrl(path: string): string {
  return API_MOTORIA_BASE_URL + path
}

function jsonHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return { 'Content-Type': 'application/json', Accept: 'application/json', ...extra }
}

/** Cabeceras para endpoints de escritura/configuración que exigen X-API-Key. */
function authJsonHeaders(): Record<string, string> {
  return jsonHeaders(MOTORIA_API_TOKEN ? { 'X-API-Key': MOTORIA_API_TOKEN } : {})
}

/** Solo el header X-API-Key (sin Content-Type) para multipart/form-data. */
function authOnlyHeaders(): Record<string, string> {
  return MOTORIA_API_TOKEN ? { 'X-API-Key': MOTORIA_API_TOKEN } : {}
}

export function motoriaTokenConfigurado(): boolean {
  return !!MOTORIA_API_TOKEN
}

export const motoriaApi = {
  health: () => request('/health'),

  tipos: (todos = false) => request(`/tipos-documento${todos ? '?todos=true' : ''}`),
  crearTipo: (data: any) => request('/tipos-documento', { method: 'POST', headers: authJsonHeaders(), body: JSON.stringify(data) }),
  editarTipo: (id: number, data: any) => request(`/tipos-documento/${id}`, { method: 'PUT', headers: authJsonHeaders(), body: JSON.stringify(data) }),
  borrarTipo: (id: number) => request(`/tipos-documento/${id}`, { method: 'DELETE', headers: authJsonHeaders() }),

  documentos: () => request('/documentos'),
  documento: (id: number) => request(`/documentos/${id}`),
  chunks: (id: number) => request(`/documentos/${id}/chunks`),
  subir: (formData: FormData) => request('/documentos', { method: 'POST', body: formData, headers: authOnlyHeaders() }),
  editarDocumento: (id: number, data: any) => request(`/documentos/${id}`, { method: 'PUT', headers: authJsonHeaders(), body: JSON.stringify(data) }),
  borrarDocumento: (id: number) => request(`/documentos/${id}`, { method: 'DELETE', headers: authJsonHeaders() }),
  descargarDoc: (id: number) => `${API_MOTORIA_BASE_URL}/documentos/${id}/descargar`,
  verificar: (id: number) => request(`/documentos/${id}/verificar`, { method: 'POST', headers: authJsonHeaders() }),
  verificarSistema: (data: any) => request('/verificacion/general', { method: 'POST', headers: authJsonHeaders(), body: JSON.stringify(data) }),

  chat: (data: any) => request('/chat', { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(data) }),
  busqueda: (data: any) => request('/busqueda', { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(data) }),
  voz: (formData: FormData) => request('/voz', { method: 'POST', body: formData }),

  /* ── LLM: modo global ── */
  llmModo: () => request('/llm/modo', { headers: authJsonHeaders() }),
  cambiarModo: (data: any) => request('/llm/modo', { method: 'POST', headers: authJsonHeaders(), body: JSON.stringify(data) }),

  /* ── LLM: proveedores externos ── */
  proveedores: () => request('/llm/proveedores'),
  proveedor: (id: number) => request(`/llm/proveedores/${id}`),
  crearProveedor: (data: any) => request('/llm/proveedores', { method: 'POST', headers: authJsonHeaders(), body: JSON.stringify(data) }),
  editarProveedor: (id: number, data: any) => request(`/llm/proveedores/${id}`, { method: 'PUT', headers: authJsonHeaders(), body: JSON.stringify(data) }),
  borrarProveedor: (id: number) => request(`/llm/proveedores/${id}`, { method: 'DELETE', headers: authJsonHeaders() }),
  probarProveedor: (id: number) => request(`/llm/proveedores/${id}/probar`, { method: 'POST', headers: authJsonHeaders() }),

  /* ── LLM: métricas de uso (resumen general / por modelo / por proveedor) ── */
  usoResumen: (desde?: string, hasta?: string) => {
    const p = new URLSearchParams()
    if (desde) p.set('desde', desde)
    if (hasta) p.set('hasta', hasta)
    const q = p.toString()
    return request(`/llm/uso/resumen${q ? `?${q}` : ''}`, { headers: authJsonHeaders() })
  }
}

export async function chatStream(
  data: any,
  onToken: (token: string) => void,
  onDone: (evt: any) => void,
  onError: (err: string) => void,
  signal?: AbortSignal
): Promise<void> {
  let settled = false
  const done = (evt: any) => { settled = true; onDone(evt) }
  const fail = (err: string) => { settled = true; onError(err) }
  try {
    const r = await request('/chat', {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify(data),
      signal
    })
    const ct = r.headers.get('content-type') || ''
    if (!ct.includes('text/event-stream')) {
      const text = await r.text()
      if (text.startsWith('{')) {
        const j = deepFixMojibake(JSON.parse(text))
        if (j.error) { fail(j.error); return }
      }
      fail('El servidor devolvio una respuesta inesperada. Intente nuevamente.')
      return
    }

    const reader = r.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let skipThinking = false
    let thinkingDepth = 0

    while (true) {
      const { done: eof, value } = await reader.read()
      if (eof) break
      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        try {
          const evt = JSON.parse(line.slice(6))
          if (evt.type === 'token') {
            const c = evt.content || ''
            if (!skipThinking && /Here's (a )?think/i.test(c)) {
              skipThinking = true
              thinkingDepth = 0
              continue
            }
            if (skipThinking) {
              thinkingDepth++
              if (/\n\n/.test(c) && thinkingDepth > 20) {
                skipThinking = false
              }
              continue
            }
            onToken(fixMojibake(c))
          }
          else if (evt.type === 'done') done(evt)
          else if (evt.type === 'error') fail(fixMojibake(evt.content))
        } catch { /* ignore parse errors */ }
      }
    }
    if (!settled && !signal?.aborted) {
      fail('La conexion se cerro antes de completar la respuesta. Lo recibido hasta ahora se conserva.')
    }
  } catch (err: any) {
    if (err?.name === 'AbortError' || signal?.aborted) return
    fail('Error al conectar con el servidor: ' + err.message)
  }
}
