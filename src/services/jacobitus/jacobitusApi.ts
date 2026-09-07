const BASE_URL = ''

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

async function request(path: string, options: ReqOptions = {}) {
  const url = `${BASE_URL}${path}`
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
      `No se pudo conectar con la estación de firma: ${e?.message || e}`,
      'network',
    )
  }

  const text = await response.text()
  let data: any
  try {
    data = JSON.parse(text)
  } catch {
    // Respuesta NO es JSON: suele pasar cuando el sitio se sirve desde un
    // servidor remoto/estático que responde index.html (fallback SPA) en
    // vez del servicio local de Jacobitus.
    throw new JacobitusError(
      `El servidor respondió HTTP ${response.status} pero la respuesta no fue JSON. ` +
        'Probablemente estás accediendo desde un enlace remoto y el endpoint /api no existe ahí. ' +
        'Abra la estación de firma local para usar Jacobitus.',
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
        'Estás en un enlace remoto; abra la estación de firma local para auto-lanzar Jacobitus.',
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