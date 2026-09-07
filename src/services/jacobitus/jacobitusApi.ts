const DEFAULT_JACOBITUS_URL = 'https://localhost:9000'
const STORAGE_KEY = 'jacobitus_url'

export type JacobitusMode = 'local' | 'station' | 'none'

let activeBaseUrl = resolveJacobitusUrl()

interface ReqOptions {
  method?: string
  body?: unknown
}

/** Error tipado de Jacobitus para distinguir causas (red, HTTP, respuesta no JSON). */
export class JacobitusError extends Error {
  kind: 'network' | 'http' | 'not_json'
  status?: number

  constructor(
    message: string,
    kind: 'network' | 'http' | 'not_json' = 'network',
    status?: number,
  ) {
    super(message)
    this.name = 'JacobitusError'
    this.kind = kind
    this.status = status
  }
}

function resolveJacobitusUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search)
    const query = params.get('jacobitus')
    if (query && query.trim()) return normalizeBase(query)
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && stored.trim()) return normalizeBase(stored)
  } catch {
    // entorno sin window/localStorage: ignorar
  }
  return DEFAULT_JACOBITUS_URL
}

function normalizeBase(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

export function getJacobitusUrl(): string {
  return activeBaseUrl
}

export function getJacobitusServiceUrl(): string {
  return activeBaseUrl || DEFAULT_JACOBITUS_URL
}

export function setJacobitusUrl(url: string): void {
  const normalized = url.trim()
  try {
    if (normalized) {
      localStorage.setItem(STORAGE_KEY, normalizeBase(normalized))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    // localStorage no disponible: solo cambiar en memoria
  }
  activeBaseUrl = resolveJacobitusUrl()
}

async function ping(baseUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/api/status`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    })
    const text = await response.text()
    const data = JSON.parse(text)
    return Boolean(data?.finalizado)
  } catch {
    return false
  }
}

export async function detectJacobitusMode(): Promise<{ mode: JacobitusMode; url: string }> {
  const directUrl = resolveJacobitusUrl()
  if (await ping(directUrl)) {
    activeBaseUrl = directUrl
    return { mode: 'local', url: directUrl }
  }
  if (await ping('')) {
    activeBaseUrl = ''
    return { mode: 'station', url: '' }
  }
  return { mode: 'none', url: directUrl }
}

async function request(path: string, options: ReqOptions = {}) {
  const url = `${activeBaseUrl}${path}`
  const config: RequestInit = {
    headers: { 'Content-Type': 'application/json' },
    method: options.method || 'GET',
  }
  if (options.body !== undefined) {
    if (options.body instanceof FormData) {
      config.body = options.body
    } else {
      config.body = JSON.stringify(options.body)
    }
  }

  let response: Response
  try {
    response = await fetch(url, config)
  } catch (e: any) {
    throw new JacobitusError(
      `No se pudo conectar con el servicio de Jacobitus: ${e?.message || e}`,
      'network',
    )
  }

  const text = await response.text()
  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    throw new JacobitusError(
      `El servidor respondió HTTP ${response.status} pero la respuesta no fue JSON. ` +
        'Verifique que Jacobitus Escritorio esté ejecutándose y que el navegador haya aceptado su certificado local.',
      'not_json',
      response.status,
    )
  }

  if (!response.ok) {
    throw new JacobitusError(
      `HTTP ${response.status}: ${response.statusText}`,
      'http',
      response.status,
    )
  }
  return data
}

export function getStatus() {
  return request('/api/status')
}

export async function launchJacobitus() {
  let response: Response
  try {
    response = await fetch('/__jacobitus-launch')
  } catch (e: any) {
    throw new JacobitusError(
      `No se pudo conectar con la estación de firma: ${e?.message || e}`,
      'network',
    )
  }

  const text = await response.text()
  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    throw new JacobitusError(
      'El endpoint /__jacobitus-launch no existe en este servidor. ' +
        'El auto-lanzamiento solo está disponible en la estación de firma local.',
      'not_json',
      response.status,
    )
  }

  if (!response.ok) {
    throw new JacobitusError(
      `HTTP ${response.status}: ${data?.error || response.statusText}`,
      'http',
      response.status,
    )
  }
  return data
}

export function getTokenConnected() {
  return request('/api/token/connected')
}

export function getTokenStatus() {
  return request('/api/token/status')
}

export function getTokenData(slot: number | string) {
  return request('/api/token/data', {
    method: 'POST',
    body: { slot },
  })
}

export function firmarPdf({ slot, pin, alias, pdf, bloquear = false, point, image }: any) {
  const body: Record<string, unknown> = { slot, pin, alias, pdf, bloquear }
  if (point) body.point = point
  if (image) body.image = image
  return request('/api/token/firmar_pdf', { method: 'POST', body })
}

export function firmarPdfsLote({ slot, pin, alias, pdfs }: any) {
  return request('/api/token/firmar_lote_pdfs', {
    method: 'POST',
    body: { slot, pin, alias, pdfs },
  })
}

export function firmarXml({ slot, pin, alias, file, node, digest, signatureAlgorithm, enveloped, prefix }: any) {
  const body: Record<string, unknown> = { slot, pin, alias, file }
  if (node) body.node = node
  if (digest) body.digest = digest
  if (signatureAlgorithm) body.signatureAlgorithm = signatureAlgorithm
  if (enveloped !== undefined) body.enveloped = enveloped
  if (prefix !== undefined) body.prefix = prefix
  return request('/api/token/firmar_xml', { method: 'POST', body })
}

export function firmarPkcs7({ slot, pin, alias, file }: any) {
  return request('/api/token/firmar_pkcs7', {
    method: 'POST',
    body: { slot, pin, alias, file },
  })
}

export function firmarHash({ slot, pin, alias, hash }: any) {
  return request('/api/token/firmar_hash', {
    method: 'POST',
    body: { slot, pin, alias, hash },
  })
}

export function firmarModoSeguro({ pdfs, jsons, ci }: any) {
  return request('/api/token/firmar_modo_seguro', {
    method: 'POST',
    body: { pdfs, jsons, ci },
  })
}

export function validarPkcs7(file: string) {
  return request('/api/validar-pkcs7', {
    method: 'POST',
    body: { file },
  })
}

export function validarPdf(pdf: string) {
  return request('/api/validar_pdf', {
    method: 'POST',
    body: { pdf },
  })
}

export function validarXml(file: string, date: string | null = null) {
  return request('/api/validar_xml', {
    method: 'POST',
    body: { file, date },
  })
}

export function validarJws(file: string, date: string | null = null) {
  return request('/api/validar-jws', {
    method: 'POST',
    body: { file, date },
  })
}

export function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (!result || typeof result !== 'string') {
        reject(new Error('No se pudo leer el archivo'))
        return
      }
      const parts = result.split(',')
      if (parts.length < 2) {
        reject(new Error('Formato de archivo inválido'))
        return
      }
      resolve(parts[1])
    }
    reader.onerror = (error) => reject(error)
    reader.readAsDataURL(file)
  })
}