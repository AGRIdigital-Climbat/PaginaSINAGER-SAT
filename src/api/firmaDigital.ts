import { apiV2 } from './config'

export interface CertificadoInfo {
  numeroSerie?: string
  ci?: string
  ciSignatario?: string
  nombreSignatario?: string
  unidadSignatario?: string
  cargoSignatario?: string
  organizacionSignatario?: string
  correoElectronicoSignatario?: string
  emailSignatario?: string
  nitSignatario?: string
  paisECA?: string
  nombreECA?: string
  organizacionECA?: string
  descripcionECA?: string
  inicioValidez?: string
  finValidez?: string
  revocado?: string
  tipoCertificado?: string
  nivelSeguridad?: string
  tipoUso?: string
}

export interface DetalleValidacion {
  certificadoValidacion?: string
  certificadoTitular?: string
  documentoValidacion?: string
  documentoEstado?: string
  documentoDescripcion?: string
  cadenaConfianzaValidacion?: string
  cadenaConfianzaEstado?: string
  cadenaConfianzaDescripcion?: string
  periodoValidezValidacion?: string
  periodoValidezEstado?: string
  revocacionValidacion?: string
  revocacionEstado?: string
}

export interface FirmaInfo {
  noModificado?: boolean
  cadenaConfianza?: boolean
  firmadoDuranteVigencia?: boolean
  firmadoAntesRevocacion?: boolean
  versionado?: boolean
  timeStamp?: boolean
  fechaFirma?: string
  certificado?: CertificadoInfo
  detalleValidacion?: DetalleValidacion
}

export interface FirmaDigitalResultado {
  finalizado: boolean
  tipoRespuesta: 'Exito' | 'Error' | string
  mensaje: string
  codigoHash?: string
  firmas: FirmaInfo[]
  cantidad_firmas: number
}

export class FirmaDigitalError extends Error {
  status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'FirmaDigitalError'
    this.status = status
  }
}

function formatearFecha(iso?: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('es-BO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function normalizarResultado(raw: any): FirmaDigitalResultado {
  const data = raw?.data ?? raw
  const finalizado = Boolean(data?.finalizado)
  const firmas: FirmaInfo[] = Array.isArray(data?.firmas) ? data.firmas : []
  return {
    finalizado,
    tipoRespuesta: data?.tipoRespuesta || (finalizado ? 'Exito' : 'Error'),
    mensaje: data?.mensaje || raw?.message || (finalizado ? 'Firma válida' : 'No se pudo validar la firma'),
    codigoHash: data?.codigoHash,
    firmas,
    cantidad_firmas: Number(data?.cantidad_firmas ?? firmas.length ?? 0),
  }
}

export const firmaDigitalService = {
  async validarPdf(pdfFirmadoBase64: string, contrasenia?: string): Promise<FirmaDigitalResultado> {
    let resp
    try {
      resp = await apiV2.post('/firma-digital/validar-pdf', {
        pdfFirmadoBase64,
        contrasenia: contrasenia || undefined,
      }, { timeout: 60000 })
    } catch (e: any) {
      const status = e?.response?.status
      if (status === 502) {
        throw new FirmaDigitalError('El servicio de validación (AGETIC) no está disponible. Intente más tarde.', status)
      }
      if (status === 400) {
        throw new FirmaDigitalError('El documento excede el límite de 20 MB permitido.', status)
      }
      if (status === 401) {
        throw new FirmaDigitalError('Sesión expirada. Inicie sesión nuevamente.', status)
      }
      if (status === 403) {
        throw new FirmaDigitalError('Su usuario no tiene permisos para validar firmas digitales.', status)
      }
      const mensaje = e?.response?.data?.message || e?.response?.data?.detail
      throw new FirmaDigitalError(mensaje || e?.message || 'Error al validar la firma.', status)
    }
    return normalizarResultado(resp?.data)
  },
}

export function formatearFechaFirma(iso?: string): string {
  return formatearFecha(iso)
}

export function formatearFechaValidez(iso?: string): string {
  return formatearFecha(iso)
}