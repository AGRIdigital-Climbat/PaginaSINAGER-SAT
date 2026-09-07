import * as pdfjsLib from 'pdfjs-dist'

const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64)
  const uint8Array = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    uint8Array[i] = binary.charCodeAt(i)
  }
  return uint8Array
}

export interface SignatureInfo {
  hasSignatures: boolean
  count: number
  allValid: boolean
  numPages: number
}

export async function getPdfSignatureInfo(pdfBase64: string): Promise<SignatureInfo> {
  try {
    const uint8Array = base64ToUint8Array(pdfBase64)
    const loadingTask = pdfjsLib.getDocument({ data: uint8Array })
    const pdf = await loadingTask.promise

    let signatureCount = 0
    let allValid = true

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const annotations = await page.getAnnotations()

      for (const annot of annotations) {
        if (annot.subtype === 'Widget' && annot.fieldType === 'Sig') {
          signatureCount++
        }
        if (annot.subtype === 'Signature') {
          signatureCount++
        }
      }
    }

    return {
      hasSignatures: signatureCount > 0,
      count: signatureCount,
      allValid: allValid,
      numPages: pdf.numPages
    }
  } catch (e) {
    console.error('Error detectando firmas:', e)
    return {
      hasSignatures: false,
      count: 0,
      allValid: false,
      numPages: 0
    }
  }
}

export async function getPdfInfo(pdfData: Uint8Array | string) {
  let uint8Array: Uint8Array

  if (pdfData instanceof Uint8Array) {
    uint8Array = pdfData
  } else if (typeof pdfData === 'string') {
    uint8Array = base64ToUint8Array(pdfData)
  } else {
    return null
  }

  const loadingTask = pdfjsLib.getDocument({ data: uint8Array })
  const pdf = await loadingTask.promise
  const meta = await pdf.getMetadata()
  const info = (meta.info || {}) as Record<string, unknown>

  return {
    numPages: pdf.numPages,
    title: typeof info.Title === 'string' ? info.Title : '',
    author: typeof info.Author === 'string' ? info.Author : ''
  }
}