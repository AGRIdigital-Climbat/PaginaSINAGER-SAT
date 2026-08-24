const MOTORIA_BASE = 'https://discrimination-skills-hamburg-warriors.trycloudflare.com'

async function request(path: string, options: RequestInit = {}): Promise<Response> {
  return fetch(MOTORIA_BASE + path, options)
}

function jsonHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return { 'Content-Type': 'application/json', Accept: 'application/json', ...extra }
}

export const motoriaApi = {
  health: () => request('/health'),

  tipos: (todos = false) => request(`/tipos-documento${todos ? '?todos=true' : ''}`),
  crearTipo: (data: any) => request('/tipos-documento', { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(data) }),
  editarTipo: (id: number, data: any) => request(`/tipos-documento/${id}`, { method: 'PUT', headers: jsonHeaders(), body: JSON.stringify(data) }),
  borrarTipo: (id: number) => request(`/tipos-documento/${id}`, { method: 'DELETE' }),

  documentos: () => request('/documentos'),
  documento: (id: number) => request(`/documentos/${id}`),
  chunks: (id: number) => request(`/documentos/${id}/chunks`),
  subir: (formData: FormData) => request('/documentos', { method: 'POST', body: formData }),
  editarDocumento: (id: number, data: any) => request(`/documentos/${id}`, { method: 'PUT', headers: jsonHeaders(), body: JSON.stringify(data) }),
  borrarDocumento: (id: number) => request(`/documentos/${id}`, { method: 'DELETE' }),
  descargarDoc: (id: number) => `${MOTORIA_BASE}/documentos/${id}/descargar`,
  verificar: (id: number) => request(`/documentos/${id}/verificar`, { method: 'POST' }),
  verificarSistema: (data: any) => request('/verificacion/general', { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(data) }),

  chat: (data: any) => request('/chat', { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(data) }),
  busqueda: (data: any) => request('/busqueda', { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(data) }),
  voz: (formData: FormData) => request('/voz', { method: 'POST', body: formData })
}

export async function chatStream(
  data: any,
  onToken: (token: string) => void,
  onDone: (evt: any) => void,
  onError: (err: string) => void
): Promise<void> {
  try {
    const r = await request('/chat', {
      method: 'POST',
      headers: jsonHeaders(),
      body: JSON.stringify(data)
    })
    const ct = r.headers.get('content-type') || ''
    if (!ct.includes('text/event-stream')) {
      const text = await r.text()
      if (text.startsWith('{')) {
        const j = JSON.parse(text)
        if (j.error) { onError(j.error); return }
      }
      onError('El servidor devolvio una respuesta inesperada. Intente nuevamente.')
      return
    }

    const reader = r.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        try {
          const evt = JSON.parse(line.slice(6))
          if (evt.type === 'token') onToken(evt.content)
          else if (evt.type === 'done') onDone(evt)
          else if (evt.type === 'error') onError(evt.content)
        } catch { /* ignore parse errors */ }
      }
    }
  } catch (err: any) {
    onError('Error al conectar con el servidor: ' + err.message)
  }
}
