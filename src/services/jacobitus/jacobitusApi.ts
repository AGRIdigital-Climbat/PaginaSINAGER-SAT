const BASE_URL = ''

interface ReqOptions {
  method?: string
  body?: unknown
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
  const response = await fetch(url, config)
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }
  return response.json()
}

export function getStatus() {
  return request('/api/status')
}

export async function launchJacobitus() {
  // Requiere el middleware de Vite (dev/preview). Si no existe, la promesa falla.
  const response = await fetch('/__jacobitus-launch')
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`)
  }
  return response.json()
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