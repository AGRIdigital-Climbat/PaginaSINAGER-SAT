// @ts-nocheck
import forge from 'node-forge'

export function parsePkcs12ArrayBuffer(pkcs12Data, password) {
  const bytes = new Uint8Array(pkcs12Data)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  const base64 = btoa(binary)
  const p12Asn1 = forge.asn1.fromDer(forge.util.decode64(base64))
  const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password)

  const certBags = p12.getBags({ bagType: forge.oids.certBag })
  const keyBags = p12.getBags({ bagType: forge.oids.pkcs8ShroudedKeyBag })

  const cert = certBags[forge.oids.certBag]?.[0]?.cert
  const key = keyBags[forge.oids.pkcs8ShroudedKeyBag]?.[0]?.key

  if (!cert || !key) {
    throw new Error('No se pudo extraer el certificado o la clave privada. Verifique la contraseña.')
  }

  const cnField = cert.subject.getField('CN')
  const issuerCn = cert.issuer.getField('CN')

  return {
    certificate: cert,
    privateKey: key,
    certPem: forge.pki.certificateToPem(cert),
    keyPem: forge.pki.privateKeyToPem(key),
    subject: cnField ? cnField.value : cert.subject.toString(),
    issuer: issuerCn ? issuerCn.value : cert.issuer.toString(),
    serialNumber: cert.serialNumber,
    notBefore: cert.validity.notBefore,
    notAfter: cert.validity.notAfter,
  }
}

export function pemToDer(pem) {
  const base64 = pem
    .replace(/-----BEGIN [^-]+-----/, '')
    .replace(/-----END [^-]+-----/, '')
    .replace(/\s/g, '')
  return forge.util.decode64(base64)
}

export function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

export function base64ToArrayBuffer(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

export async function signPdfWithCertificate(pdfBytes, certPem, keyPem, options = {}) {
  try {
    const { PDFDocument, PDFName, PDFString, PDFHexString, PDFArray } = await import('pdf-lib')

    const pdfDoc = await PDFDocument.load(pdfBytes)

    const signatureDict = pdfDoc.context.obj({
      Type: PDFName.of('Sig'),
      Filter: PDFName.of('Adobe.PPKLite'),
      SubFilter: PDFName.of('adbe.pkcs7.detached'),
      ByteRange: PDFArray.withContext(pdfDoc.context),
      Contents: PDFHexString.of(''),
      M: PDFString.of(new Date().toISOString()),
      Name: PDFString.of(options.signerName || 'Firmante'),
      Reason: PDFString.of(options.reason || 'Firma Digital'),
      Location: PDFString.of(options.location || 'Bolivia'),
    })

    const signatureDictRef = pdfDoc.context.register(signatureDict)

    let acroForm = pdfDoc.catalog.get(PDFName.of('AcroForm'))
    if (!acroForm) {
      acroForm = pdfDoc.context.obj({
        SigFlags: pdfDoc.context.obj(3),
        Fields: pdfDoc.context.obj([]),
      })
      pdfDoc.catalog.set(PDFName.of('AcroForm'), acroForm)
    }

    const sigFieldDict = pdfDoc.context.obj({
      Type: PDFName.of('Annot'),
      Subtype: PDFName.of('Widget'),
      FT: PDFName.of('Sig'),
      T: PDFString.of('Signature1'),
      V: signatureDictRef,
      F: pdfDoc.context.obj(4),
      Rect: pdfDoc.context.obj([0, 0, 0, 0]),
    })

    const sigFieldDictRef = pdfDoc.context.register(sigFieldDict)

    const fields = acroForm.get(PDFName.of('Fields'))
    if (fields) {
      fields.push(sigFieldDictRef)
    } else {
      acroForm.set(PDFName.of('Fields'), pdfDoc.context.obj([sigFieldDictRef]))
    }

    const pdfBytesSigned = await pdfDoc.save({ useObjectStreams: false })

    const signatureDer = createPkcs7Signature(pdfBytesSigned, certPem, keyPem)
    const sigHex = derToHex(signatureDer)

    const byteRange = findByteRange(pdfBytesSigned)
    if (byteRange) {
      const paddedHex = sigHex.padEnd(
        Math.ceil(sigHex.length / 2) * 2,
        '0'
      )
      return insertSignature(pdfBytesSigned, byteRange, paddedHex)
    }

    return pdfBytesSigned
  } catch (error) {
    console.error('Error signing PDF:', error)
    throw error
  }
}

function createPkcs7Signature(data, certPem, keyPem) {
  const certAsn1 = forge.asn1.fromDer(pemToDer(certPem))
  const cert = forge.pki.certificateFromAsn1(certAsn1)

  const md = forge.md.sha256.create()
  md.update(forge.util.binary.raw.encode(new Uint8Array(data)))

  const p7 = forge.pkcs7.createSignedData()
  p7.content = forge.util.createBuffer(forge.util.binary.raw.encode(new Uint8Array(data)))

  p7.addCertificate(cert)

  const privateKeyObj = forge.pki.privateKeyFromPem(keyPem)

  p7.addSigner({
    key: privateKeyObj,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      {
        type: forge.pki.oids.contentType,
        value: forge.pki.oids.data,
      },
      {
        type: forge.pki.oids.signingTime,
        value: new Date(),
      },
      {
        type: forge.pki.oids.messageDigest,
      },
    ],
  })

  p7.sign({ detached: true })

  const pkcs7Asn1 = forge.asn1.toDer(p7.toAsn1()).getBytes()
  return pkcs7Asn1
}

function derToHex(derString) {
  let hex = ''
  for (let i = 0; i < derString.length; i++) {
    hex += derString.charCodeAt(i).toString(16).padStart(2, '0')
  }
  return hex
}

function hexToUint8Array(hex) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16)
  }
  return bytes
}

function findByteRange(pdfBytes) {
  const text = new TextDecoder('latin1').decode(pdfBytes)
  const match = text.match(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/)
  if (match) {
    return {
      offset1: parseInt(match[1]),
      length1: parseInt(match[2]),
      offset2: parseInt(match[3]),
      length2: parseInt(match[4]),
    }
  }
  return null
}

function insertSignature(pdfBytes, byteRange, sigHex) {
  const sigBytes = hexToUint8Array(sigHex)
  const totalNeeded = byteRange.offset1 + byteRange.length1 + sigBytes.length + byteRange.length2
  const result = new Uint8Array(totalNeeded)

  let pos = 0
  result.set(pdfBytes.slice(0, byteRange.offset1), pos)
  pos += byteRange.offset1

  pos += byteRange.length1

  result.set(sigBytes, pos)
  pos += sigBytes.length

  result.set(pdfBytes.slice(byteRange.offset2), pos)

  return result
}

export function createPkcs7File(fileData, certPem, keyPem) {
  const certAsn1 = forge.asn1.fromDer(pemToDer(certPem))
  const cert = forge.pki.certificateFromAsn1(certAsn1)

  const p7 = forge.pkcs7.createSignedData()
  p7.content = forge.util.createBuffer(
    typeof fileData === 'string' ? fileData : forge.util.binary.raw.encode(new Uint8Array(fileData))
  )

  p7.addCertificate(cert)

  const privateKeyObj = forge.pki.privateKeyFromPem(keyPem)

  p7.addSigner({
    key: privateKeyObj,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      {
        type: forge.pki.oids.contentType,
        value: forge.pki.oids.data,
      },
      {
        type: forge.pki.oids.signingTime,
        value: new Date(),
      },
      {
        type: forge.pki.oids.messageDigest,
      },
    ],
  })

  p7.sign({ detached: true })

  const pkcs7Der = forge.asn1.toDer(p7.toAsn1()).getBytes()
  return derToHex(pkcs7Der)
}

export function calculateHash(fileData) {
  const md = forge.md.sha256.create()
  if (typeof fileData === 'string') {
    md.update(fileData)
  } else {
    md.update(forge.util.binary.raw.encode(new Uint8Array(fileData)))
  }
  return md.digest().toHex()
}