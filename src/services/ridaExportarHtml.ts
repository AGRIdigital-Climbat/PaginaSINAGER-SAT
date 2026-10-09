import plantillaHtml from './ridaExportar.html?raw'
import type { EventoIntegrantes, EventoReporte } from '../types/rida'

const MARCA_DATOS = '__RIDA_DATA_JSON__'
const MARCA_INTEGRANTES = '__RIDA_INTEGRANTES_JSON__'

const plantilla = plantillaHtml.trimEnd()

function validarPlantilla(): void {
  if (!plantilla.startsWith('<!DOCTYPE html>')) {
    throw new Error('Plantilla RIDA corrupta: falta <!DOCTYPE html> al inicio')
  }
  if (!plantilla.includes('<html lang="es">')) {
    throw new Error('Plantilla RIDA corrupta: falta <html lang="es">')
  }
  if (!plantilla.includes('<head>')) {
    throw new Error('Plantilla RIDA corrupta: falta <head>')
  }
  if (!plantilla.includes(MARCA_DATOS)) {
    throw new Error('Plantilla RIDA corrupta: falta la marca de datos')
  }
  if (!plantilla.includes(MARCA_INTEGRANTES)) {
    throw new Error('Plantilla RIDA corrupta: falta la marca de integrantes')
  }
  if (!plantilla.endsWith('</html>')) {
    throw new Error('Plantilla RIDA corrupta: falta cierre </html>')
  }
}
validarPlantilla()

/** Base absoluta de la app (origen + base de Vite). Necesaria dentro del iframe srcdoc. */
function baseUrl(): string {
  const base = import.meta.env.BASE_URL || '/'
  try {
    return new URL(base, window.location.origin).href
  } catch {
    return window.location.origin + (base.startsWith('/') ? base : '/' + base)
  }
}

export interface ResultadoExportarRida {
  html: string
  nombreArchivo: string
}

/** Nombre de archivo seguro a partir del código RIDA (contiene `/`). */
export function nombreArchivoRida(codigo: string | null | undefined, idEvento: number): string {
  const base = (codigo || `evento_${idEvento}`)
    .replace(/[^A-Za-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return `RIDA_${base}`
}

/**
 * Genera el HTML completo del «Exportar RIDA» (consolidado oficial del evento
 * desde `GET /rida/evento/reporte` + padrón nominal de
 * `GET /rida/evento/{id}/integrantes`). La plantilla renderiza ambos datos
 * inyectados por `srcdoc` y produce el PDF con html2pdf.js dentro del iframe,
 * igual que el formulario EDAN. Si `integrantes` es `null`, la sección del
 * padrón se muestra como no disponible.
 */
export function generarHtmlFormularioRida(
  reporte: EventoReporte,
  integrantes?: EventoIntegrantes | null
): ResultadoExportarRida {
  const envuelto = {
    success: true,
    message: 'Reporte RIDA obtenido correctamente',
    data: reporte,
    total: null
  }
  const envueltoIntegrantes = integrantes
    ? { success: true, message: 'Integrantes obtenidos correctamente', data: integrantes }
    : null

  const jsonSeguro = (v: unknown) => JSON.stringify(v, null, 2).replace(/<\//g, '<\\/')

  const html = plantilla
    .replace(/__BASE_URL__/g, () => baseUrl())
    .replace(MARCA_DATOS, () => jsonSeguro(envuelto))
    .replace(MARCA_INTEGRANTES, () => (envueltoIntegrantes ? jsonSeguro(envueltoIntegrantes) : 'null'))

  return {
    html,
    nombreArchivo: nombreArchivoRida(reporte?.evento?.codigo, reporte?.evento?.idEventoRida ?? 0) + '.pdf'
  }
}
