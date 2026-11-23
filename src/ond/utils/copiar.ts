import { matriz } from './columnas'
import type { ColDef } from './columnas'

/* ═══════════════════════════════════════════════════════════════════
   Copia al portapapeles para pegado directo en cualquier programa de
   procesamiento de datos (Excel, LibreOffice, SPSS, Stata, R, Python).
   · TSV  → pegar tal cual en una hoja: cada columna cae en su celda.
   · URL  → la ruta pública de la API con los filtros actuales, para
            "Obtener datos > Desde texto/WEB" de Excel, Power BI, etc.
   ═══════════════════════════════════════════════════════════════════ */

async function escribirPortapapeles(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto)
      return true
    }
  } catch { /* fallback abajo */ }
  /* Fallback sin permisos (http://localhost a veces, o navegadores viejos). */
  try {
    const ta = document.createElement('textarea')
    ta.value = texto
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

export async function copiarTsv(cols: ColDef[], rows: any[]): Promise<boolean> {
  const { headers, filas } = matriz(cols, rows)
  const lineas = [headers.join('\t'), ...filas.map(f => f.map(v => String(v).replace(/\t/g, ' ')).join('\t'))]
  return escribirPortapapeles(lineas.join('\r\n'))
}

export async function copiarTexto(texto: string): Promise<boolean> {
  return escribirPortapapeles(texto)
}
