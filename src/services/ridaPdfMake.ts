import pdfMake from 'pdfmake/build/pdfmake'
import type {
  EventoReporte,
  EventoRida,
  Familia,
  FormularioRida,
  Integrante,
  Necesidad
} from '../types/rida'
import type { CalculoPreview } from '../types/ayudaHumanitaria'

/**
 * Reporte PDF vectorial (pdfmake) de **necesidades e integrantes por familias**
 * del empadronamiento RIDA. Mismo motor y convenciones que `edanPdfMake.ts`
 * (DOCUMENTACION_PDF_EDAN_VECTORIAL.md), con tema propio del módulo RIDA
 * «Azul Humanitario» (Paleta.md / `--rida*` en `src/styles/global.css`).
 *
 * - Página LETTER portrait, bandas de encabezado (logos + título) y pie
 *   (código + contador + sello) limitadas por `pageMargins` top/bottom.
 * - Fuentes Roboto embebidas en runtime con `addFontContainer` (no `vfs`).
 * - Secciones: datos del empadronamiento → resumen (KPIs) → necesidades por
 *   categoría → detalle por familia (integrantes + categorías de necesidad).
 * - Dos variantes: reporte del formulario completo o de una sola familia.
 */

/* ========================================================================== */
/* Tema RIDA (espejo hex de las CSS vars: pdfmake no interpreta CSS)          */
/* ========================================================================== */

export const RIDA = '#2980B9' // --rida (banda de título de sección)
export const RIDA_DARK = '#0C4A6E' // --rida-dark (títulos, totales)
export const RIDA_LIGHT = '#F0F9FF' // --rida-light (fondos suaves, th)
export const ENUNCIADO_COLOR = '#475569'
export const RESPUESTA_COLOR = '#1E293B'
export const BORDER_COLOR = '#94A3b8'
export const SLATE_100_BG = '#F1F5F9' // fila TOTAL
export const SLATE_400 = '#94a3b8' // sello
export const SLATE_500 = '#64748b' // footer
export const SLATE_300 = '#cbd5e1' // border footer

export const PAGE_W = 612 // LETTER ancho (pt)
export const PAGE_H = 792 // LETTER alto (pt)
export const M_LEFT = 10 * 2.8346 // 28.35
export const M_RIGHT = 10 * 2.8346 // 28.35
export const M_TOP = 80 // banda del encabezado (logos + título), como en edanPdfMake
export const M_BOTTOM = 42 // banda del pie (código, contador y sello)
const LINE_W = 0.25
const CELL_Y = 1.8
const CELL_X = 3

/** Conversor de proporciones a anchos pdfmake (`"30%"`). */
function wPerc(...percs: number[]): string[] {
  return percs.map((p) => `${p}%`)
}

/* ========================================================================== */
/* Utilidades de texto/celda (mismas convenciones que edanPdfMake)           */
/* ========================================================================== */

export interface CeldaOpts {
  fill?: string
  color?: string
  size?: number
  bold?: boolean
  align?: 'left' | 'center' | 'right'
  noWrap?: boolean
  colSpan?: number
}

/** Celda de tabla estilo `td`. */
export function cell(text: string | number, opts: CeldaOpts = {}): any {
  const c: any = { text: String(text ?? '') }
  if (opts.fill) c.fillColor = opts.fill
  if (opts.color) c.color = opts.color
  if (opts.size) c.fontSize = opts.size
  if (opts.bold) c.bold = true
  if (opts.align) c.alignment = opts.align
  if (opts.noWrap) c.noWrap = true
  if (opts.colSpan) c.colSpan = opts.colSpan
  return c
}

/** Celda rótulo: fondo suave, negrita, alineada a la derecha. */
export function label(text: string): any {
  return cell(text, {
    fill: RIDA_LIGHT,
    color: RIDA_DARK,
    size: 8.5,
    bold: true,
    align: 'right',
    noWrap: true
  })
}

/** Celda de encabezado de tabla (th): fondo --rida-light, texto --rida-dark. */
export function th(text: string, opts: { colSpan?: number } = {}): any {
  return {
    text,
    fillColor: RIDA_LIGHT,
    color: RIDA_DARK,
    fontSize: 8.5,
    bold: true,
    alignment: 'center',
    ...(opts.colSpan ? { colSpan: opts.colSpan } : {})
  }
}

export type TLayout = {
  hLineWidth: (i: number) => number
  vLineWidth: () => number
  hLineColor: (i: number) => string
  vLineColor: () => string
  paddingLeft: () => number
  paddingRight: () => number
  paddingTop: () => number
  paddingBottom: () => number
}

export function layoutBase(opts: { px?: number; py?: number } = {}): TLayout {
  const px = opts.px ?? CELL_X
  const py = opts.py ?? CELL_Y
  return {
    hLineWidth: () => LINE_W,
    vLineWidth: () => LINE_W,
    hLineColor: () => BORDER_COLOR,
    vLineColor: () => BORDER_COLOR,
    paddingLeft: () => px,
    paddingRight: () => px,
    paddingTop: () => py,
    paddingBottom: () => py
  }
}

/** Celda contenedora de bloque (sección). */
const PARENT_LAYOUT: TLayout = {
  hLineWidth: () => LINE_W,
  vLineWidth: () => LINE_W,
  hLineColor: () => BORDER_COLOR,
  vLineColor: () => BORDER_COLOR,
  paddingLeft: () => 7.5,
  paddingRight: () => 7.5,
  paddingTop: () => 5,
  paddingBottom: () => 6
}

/** Banda de título de sección: texto blanco sobre --rida. */
export function seccionTitulo(txt: string): any {
  return {
    table: {
      widths: ['*'],
      body: [
        [
          {
            text: txt.toUpperCase(),
            fontSize: 8.5,
            bold: true,
            color: '#FFFFFF',
            fillColor: RIDA,
            characterSpacing: 0.3
          }
        ]
      ]
    },
    layout: {
      hLineWidth: () => 0,
      vLineWidth: () => 0,
      hLineColor: () => 'transparent',
      vLineColor: () => 'transparent',
      paddingLeft: () => 6,
      paddingRight: () => 6,
      paddingTop: () => 3.5,
      paddingBottom: () => 3.5
    },
    margin: [0, 0, 0, 4]
  }
}

function subTitulo(txt: string): any {
  return { text: txt, fontSize: 8.5, bold: true, color: ENUNCIADO_COLOR, margin: [0, 5, 0, 2] }
}

/** Sección completa: banda de título + contenido dentro de un bloque. */
export function bloqueSection(titulo: string, contenido: any[]): any {
  return {
    table: {
      widths: ['*'],
      body: [[{ stack: [seccionTitulo(titulo), ...contenido] }]]
    },
    layout: PARENT_LAYOUT,
    margin: [0, 0, 0, 4]
  }
}

/* ========================================================================== */
/* Carga de activos (fuentes TTF + logos) en runtime                          */
/* ========================================================================== */

const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')

export interface LogoInfo {
  dataUrl: string
  natW: number
  natH: number
}

let assetsPromise: Promise<{ logos: { l1: LogoInfo; l2: LogoInfo; l3: LogoInfo } }> | null = null

function base64FromBytes(bytes: Uint8Array): string {
  let bin = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)) as any)
  }
  return btoa(bin)
}

async function fetchBase64(rel: string): Promise<string> {
  const res = await fetch(`${BASE_URL}${rel}`)
  if (!res.ok) throw new Error(`No se pudo cargar el recurso PDF: ${rel} (${res.status})`)
  const buf = await res.arrayBuffer()
  return base64FromBytes(new Uint8Array(buf))
}

async function fetchDataUrl(rel: string): Promise<string> {
  const res = await fetch(`${BASE_URL}${rel}`)
  if (!res.ok) throw new Error(`No se pudo cargar la imagen PDF: ${rel} (${res.status})`)
  const blob = await res.blob()
  return new Promise<string>((resolve) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.readAsDataURL(blob)
  })
}

function dims(dataUrl: string): Promise<{ natW: number; natH: number }> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ natW: img.naturalWidth || 40, natH: img.naturalHeight || 40 })
    img.onerror = () => resolve({ natW: 40, natH: 40 })
    img.src = dataUrl
  })
}

async function cargarActivos() {
  const [robotoR, robotoB, rcR, rcB, l1d, l2d, l3d] = await Promise.all([
    fetchBase64('vendor-edan/fonts/Roboto-Regular.ttf'),
    fetchBase64('vendor-edan/fonts/Roboto-Bold.ttf'),
    fetchBase64('vendor-edan/fonts/RobotoCondensed-Regular.ttf'),
    fetchBase64('vendor-edan/fonts/RobotoCondensed-Bold.ttf'),
    fetchDataUrl('images/logo1.png'),
    fetchDataUrl('images/logo2.png'),
    fetchDataUrl('images/logo3.png')
  ])

  const fonts = {
    // No hay archivo itálico real: se mapea a Regular/Bold para que un
    // `italics: true` en un doc nunca rompa con "font ... not defined".
    Roboto: {
      normal: 'Roboto-Regular.ttf',
      bold: 'Roboto-Bold.ttf',
      italics: 'Roboto-Regular.ttf',
      bolditalics: 'Roboto-Bold.ttf'
    },
    RobotoCondensed: {
      normal: 'RobotoCondensed-Regular.ttf',
      bold: 'RobotoCondensed-Bold.ttf',
      italics: 'RobotoCondensed-Regular.ttf',
      bolditalics: 'RobotoCondensed-Bold.ttf'
    }
  }
  const vfs = {
    'Roboto-Regular.ttf': robotoR,
    'Roboto-Bold.ttf': robotoB,
    'RobotoCondensed-Regular.ttf': rcR,
    'RobotoCondensed-Bold.ttf': rcB
  }
  // pdfmake 0.3.11: la asignación directa de `pdfMake.vfs` se ignora.
  ;(pdfMake as any).addFontContainer({ vfs, fonts })

  const [l1, l2, l3] = await Promise.all([dims(l1d), dims(l2d), dims(l3d)])
  return {
    logos: {
      l1: { dataUrl: l1d, ...l1 },
      l2: { dataUrl: l2d, ...l2 },
      l3: { dataUrl: l3d, ...l3 }
    }
  }
}

export function activosGarantizados() {
  if (!assetsPromise) assetsPromise = cargarActivos()
  return assetsPromise
}

/* ========================================================================== */
/* Derivaciones sobre los datos RIDA                                          */
/* ========================================================================== */

export interface DatosReporteRida {
  formulario: FormularioRida
  familias: Familia[]
  necesidades: Necesidad[]
}

export interface ResultadoPdfRida {
  pdf: any
  nombreArchivo: string
}

/** Fecha `dd/mm/aaaa` (o `----/--/--`), igual criterio que edanPdfMake. */
export function fechaCorta(str?: string | null): string {
  if (!str) return '—'
  const parts = String(str).split('T')[0].split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
  return str
}

/** Edad en años cumplidos a partir de la fecha de nacimiento. */
export function edadAnos(fechaNacimiento: string | null | undefined): string {
  if (!fechaNacimiento) return '—'
  const d = new Date(fechaNacimiento)
  if (Number.isNaN(d.getTime())) return '—'
  const hoy = new Date()
  let anos = hoy.getFullYear() - d.getFullYear()
  const m = hoy.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && hoy.getDate() < d.getDate())) anos--
  return anos >= 0 && anos < 120 ? String(anos) : '—'
}

/** Nombre completo del integrante (o guión). */
export function nombreCompleto(i: Integrante): string {
  return `${i.nombre || ''} ${i.apellido || ''}`.trim() || '—'
}

/** Condiciones del integrante: jefatura, gestante, lactante, discapacidad, enfermedad. */
export function condicionIntegrante(i: Integrante): string {
  const partes: string[] = []
  if (i.esJefe) partes.push('Jefe/a de hogar')
  if (i.gestanteSemanas != null) partes.push(`Gestante (${i.gestanteSemanas} sem.)`)
  if (i.lactanteMeses != null) partes.push(`Lactante (${i.lactanteMeses} m.)`)
  if (i.discapacidadNombre) partes.push(`Discapacidad: ${i.discapacidadNombre}`)
  if (i.enfermedadNombre) partes.push(`Enfermedad: ${i.enfermedadNombre}`)
  return partes.length ? partes.join(' · ') : '—'
}

function sexoTexto(i: Integrante): string {
  const s = String(i.sexo || '').trim().toUpperCase()
  if (s === 'M' || s === 'MASCULINO') return 'Masculino'
  if (s === 'F' || s === 'FEMENINO') return 'Femenino'
  return '—'
}

function jefeDe(f: Familia): string {
  const j = (f.integrantes || []).find((i) => i.esJefe)
  return j ? nombreCompleto(j) : 'Sin jefe asignado'
}

/** Nombre de la categoría de la necesidad (las necesidades son sólo categoría). */
function categoriaDe(n: Necesidad): string {
  return n.categoriaNombre || `Categoría #${n.idCategoriaAyuda}`
}

/** Categorías (únicas, en orden de registro) por familia. */
export function categoriasPorFamilia(necesidades: Necesidad[]): Map<number, string[]> {
  const mapa = new Map<number, string[]>()
  for (const n of necesidades) {
    const idFam = Number(n.idFamilia)
    if (!Number.isFinite(idFam)) continue
    const lista = mapa.get(idFam) ?? []
    const cat = categoriaDe(n)
    if (!lista.includes(cat)) lista.push(cat)
    mapa.set(idFam, lista)
  }
  return mapa
}

/** Resumen agregado: categoría → nº de familias que la solicitan (desc). */
export function resumenPorCategoria(necesidades: Necesidad[], familias: number): { categoria: string; familias: number }[] {
  const conteo = new Map<string, Set<number>>()
  for (const n of necesidades) {
    const idFam = Number(n.idFamilia)
    if (!Number.isFinite(idFam)) continue
    const cat = categoriaDe(n)
    const set = conteo.get(cat) ?? new Set<number>()
    set.add(idFam)
    conteo.set(cat, set)
  }
  return Array.from(conteo.entries())
    .map(([categoria, set]) => ({ categoria, familias: set.size }))
    .sort((a, b) => b.familias - a.familias || a.categoria.localeCompare(b.categoria))
    .slice(0, familias > 0 ? undefined : 0)
}

/* ========================================================================== */
/* Encabezado / pie (por página)                                              */
/* ========================================================================== */

export interface IdentidadReporte {
  titulo: string
  etiqueta: string
  codigo: string
  subtitulo?: string | null
}

export function headerTop(
  logos: { l1: LogoInfo; l2: LogoInfo; l3: LogoInfo },
  currentPage: number,
  identidad: IdentidadReporte
): any {
  const logoNode = (logo: LogoInfo, altoPt: number, align: 'left' | 'center' | 'right'): any => {
    const ancho = (altoPt * logo.natW) / logo.natH
    return { image: logo.dataUrl, width: ancho, height: altoPt, alignment: align }
  }
  const hs = currentPage === 1 ? [12, 14, 12] : [10, 12, 10]
  const altos = hs.map((v) => v * 3) // 1 paso Tailwind ≈ 3pt
  const logosRow = {
    columns: [
      { ...logoNode(logos.l1, altos[0], 'left'), width: (altos[0] * logos.l1.natW) / logos.l1.natH },
      { ...logoNode(logos.l2, altos[1], 'center'), width: (altos[1] * logos.l2.natW) / logos.l2.natH },
      { ...logoNode(logos.l3, altos[2], 'right'), width: (altos[2] * logos.l3.natW) / logos.l3.natH }
    ],
    columnGap: 0,
    margin: [0, 0, 0, 4]
  }
  if (currentPage === 1) {
    const tituloTable = {
      table: {
        widths: ['62%', '38%'],
        body: [
          [
            {
              text: identidad.titulo,
              fontSize: 9.5,
              bold: true,
              color: '#000000',
              characterSpacing: -0.0095,
              lineHeight: 1.2
            },
            {
              stack: [
                {
                  columns: [
                    { text: `${identidad.etiqueta}: `, fontSize: 8.5, bold: true, color: ENUNCIADO_COLOR, alignment: 'right' },
                    { text: identidad.codigo, fontSize: 11, bold: true, color: RIDA_DARK, alignment: 'left', margin: [2, 0, 0, 0] }
                  ]
                },
                ...(identidad.subtitulo
                  ? [
                      {
                        columns: [
                          { text: 'Alcance: ', fontSize: 8.5, bold: true, color: ENUNCIADO_COLOR, alignment: 'right' },
                          { text: identidad.subtitulo, fontSize: 8.5, color: RIDA_DARK, alignment: 'left', margin: [2, 0, 0, 0] }
                        ]
                      }
                    ]
                  : [])
              ],
              alignment: 'center',
              margin: [4, 6, 0, 0]
            }
          ]
        ]
      },
      layout: layoutBase({ px: 6, py: 3 }),
      margin: [0, 6, 0, 0]
    }
    return { stack: [logosRow, tituloTable] }
  }
  return { stack: [logosRow] }
}

export function footerBottom(currentPage: number, pageCount: number, codigo: string, etiqueta = 'Formulario RIDA'): any {
  const sello = {
    table: {
      widths: ['*'],
      body: [[{ text: 'Sello del Gobierno Autónomo Municipal', fontSize: 6, bold: true, color: SLATE_400, alignment: 'center', uppercase: true }]]
    },
    layout: {
      hLineWidth: () => 0.7,
      vLineWidth: () => 0.7,
      hLineColor: () => SLATE_300,
      vLineColor: () => SLATE_300,
      paddingLeft: () => 4,
      paddingRight: () => 4,
      paddingTop: () => 10,
      paddingBottom: () => 10,
      fillColor: () => 'transparent'
    },
    width: 120
  }
  return {
    table: {
      widths: ['auto', '*', 'auto'],
      body: [
        [
          { text: `${etiqueta}: ${codigo}`, fontSize: 7, color: SLATE_500, margin: [0, 6, 0, 0] },
          { text: `${currentPage} de ${pageCount}`, fontSize: 7, color: SLATE_500, margin: [0, 6, 0, 0], alignment: 'center' },
          sello
        ]
      ]
    },
    layout: {
      hLineWidth: (i: number) => (i === 1 ? 0.7 : 0),
      vLineWidth: () => 0,
      hLineColor: () => SLATE_300,
      vLineColor: () => 'transparent',
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 2,
      paddingBottom: () => 0
    },
    margin: [0, 8, 0, 0]
  }
}

/* ========================================================================== */
/* Secciones del cuerpo                                                       */
/* ========================================================================== */

function seccionDatos(form: FormularioRida, familiasIncluidas: number, integrantesIncluidas: number): any {
  const filas: any[][] = [
    [label('Localidad:'), cell(form.localidadNombre || '—'), label('Municipio:'), cell(form.municipioNombre || '—')],
    [label('Departamento:'), cell(form.departamentoNombre || '—'), label('EDAN de origen:'), cell(form.codigoEdan || '—')],
    [label('Estado:'), cell(form.estadoNombre || '—'), label('Creado:'), cell(fechaCorta(form.fechaCreacion))],
    [label('Familias del reporte:'), cell(familiasIncluidas), label('Integrantes del reporte:'), cell(integrantesIncluidas)]
  ]
  return bloqueSection(
    '1. Datos del empadronamiento',
    [
      {
        table: { widths: ['auto', '*', 'auto', '*'], body: filas },
        layout: layoutBase()
      },
      {
        text: `Reporte generado el ${fechaCorta(new Date().toISOString())}`,
        fontSize: 7.5,
        color: SLATE_500,
        alignment: 'right',
        margin: [0, 3, 0, 0]
      }
    ]
  )
}

/** Tarjeta KPI para la grilla de resumen. */
function kpi(valor: string | number, texto: string): any {
  return {
    stack: [
      { text: String(valor), fontSize: 13, bold: true, color: RIDA_DARK, alignment: 'center' },
      { text: texto.toUpperCase(), fontSize: 6.5, color: ENUNCIADO_COLOR, alignment: 'center', characterSpacing: 0.4, margin: [0, 1, 0, 0] }
    ],
    fillColor: RIDA_LIGHT,
    margin: [0, 5, 0, 5]
  }
}

export function seccionResumen(titulo: string, kpis: { valor: string | number; texto: string }[]): any {
  const filas: any[][] = []
  for (let i = 0; i < kpis.length; i += 3) {
    const fila = kpis.slice(i, i + 3).map((k) => kpi(k.valor, k.texto))
    while (fila.length < 3) fila.push({ text: '' })
    filas.push(fila)
  }
  return bloqueSection(titulo, [
    {
      table: { widths: wPerc(33.33, 33.33, 33.34), body: filas },
      layout: {
        hLineWidth: () => LINE_W,
        vLineWidth: () => LINE_W,
        hLineColor: () => BORDER_COLOR,
        vLineColor: () => BORDER_COLOR,
        paddingLeft: () => 4,
        paddingRight: () => 4,
        paddingTop: () => 3,
        paddingBottom: () => 3
      }
    }
  ])
}

/** Tabla de categorías (reutilizable dentro de cualquier sección). */
function tablaCategorias(resumen: { categoria: string; familias: number }[]): any {
  if (!resumen.length) {
    return {
      table: {
        widths: ['*'],
        body: [[cell('Sin necesidades registradas.', { align: 'center', color: SLATE_500 })]]
      },
      layout: layoutBase()
    }
  }
  const body: any[][] = [
    [th('Categoría de ayuda'), th('Familias que la solicitan')],
    ...resumen.map((r) => [cell(r.categoria), cell(r.familias, { align: 'center' })]),
    [
      { text: 'TOTAL (familias con necesidades)', colSpan: 1, fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK },
      { text: String(resumen.reduce((a, r) => a + r.familias, 0)), fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'center' }
    ]
  ]
  return {
    table: { widths: wPerc(70, 30), body },
    layout: layoutBase({ py: 2.5, px: 5 })
  }
}

function seccionCategorias(titulo: string, resumen: { categoria: string; familias: number }[]): any {
  return bloqueSection(titulo, [tablaCategorias(resumen)])
}

/** Tabla de integrantes de una familia. */
function tablaIntegrantes(f: Familia): any {
  const integrantes = f.integrantes || []
  const anchos = wPerc(6, 26, 14, 13, 10, 6, 25)
  if (!integrantes.length) {
    return {
      table: {
        widths: ['*'],
        body: [[cell('Sin integrantes registrados.', { align: 'center', color: SLATE_500 })]]
      },
      layout: layoutBase()
    }
  }
  const body: any[][] = [
    [th('Nº'), th('Nombre completo'), th('Documento'), th('Parentesco'), th('Sexo'), th('Edad'), th('Condición')],
    ...integrantes.map((i, idx) => [
      cell(idx + 1, { align: 'center', noWrap: true, color: SLATE_500 }),
      cell(nombreCompleto(i), { bold: !!i.esJefe }),
      cell(i.numeroDocumento || '—'),
      cell(i.parentescoNombre || '—'),
      cell(sexoTexto(i)),
      cell(edadAnos(i.fechaNacimiento), { align: 'center', noWrap: true }),
      cell(condicionIntegrante(i), { size: 8 })
    ])
  ]
  return { table: { widths: anchos, body }, layout: layoutBase({ py: 2 }) }
}

/** Bloque completo de una familia: datos + integrantes + categorías. */
function bloqueFamilia(f: Familia, categorias: string[]): any {
  const contenido: any[] = []
  contenido.push({
    table: {
      widths: ['auto', '*', 'auto', '*'],
      body: [
        [label('Jefe/a de hogar:'), cell(jefeDe(f)), label('Registrada:'), cell(fechaCorta(f.fechaCreacion))],
        [label('Integrantes:'), cell((f.integrantes || []).length), label('Necesidades:'), cell(categorias.length ? `${categorias.length} categoría(s)` : 'Ninguna')]
      ]
    },
    layout: layoutBase()
  })
  if (f.observacion) {
    contenido.push({
      text: `Observación: ${f.observacion}`,
      fontSize: 8,
      color: ENUNCIADO_COLOR,
      margin: [0, 3, 0, 3]
    })
  }
  contenido.push(subTitulo('Integrantes'))
  contenido.push(tablaIntegrantes(f))
  contenido.push(subTitulo('Necesidades (categorías de ayuda)'))
  contenido.push(
    categorias.length
      ? {
          table: {
            widths: ['auto', '*'],
            body: [[label('Categorías:'), cell(categorias.join('   ·   '))]]
          },
          layout: layoutBase()
        }
      : {
          table: {
            widths: ['*'],
            body: [[cell('Sin necesidades registradas para esta familia.', { align: 'center', color: SLATE_500 })]]
          },
          layout: layoutBase()
        }
  )
  return bloqueSection(`Familia #${f.idFamilia} — ${jefeDe(f)}`, contenido)
}

/* ========================================================================== */
/* Construcción del documento                                                 */
/* ========================================================================== */

async function construirDoc(
  datos: DatosReporteRida,
  familia: Familia | null
): Promise<{ doc: any; nombreArchivo: string }> {
  const { logos } = await activosGarantizados()
  const form = datos.formulario
  const familias = familia ? [familia] : (datos.familias || [])
  const porFam = categoriasPorFamilia(datos.necesidades || [])

  const integrantes = familias.flatMap((f) => f.integrantes || [])
  const totalJefes = integrantes.filter((i) => i.esJefe).length
  const totalDiscapacidad = integrantes.filter((i) => i.idDiscapacidad != null).length
  const totalGestantesLactantes = integrantes.filter(
    (i) => i.gestanteSemanas != null || i.lactanteMeses != null
  ).length
  const categoriasDistintas = new Set<string>()
  for (const f of familias) for (const c of porFam.get(f.idFamilia) ?? []) categoriasDistintas.add(c)

  const identidad: IdentidadReporte = {
    titulo: 'REPORTE DE NECESIDADES E INTEGRANTES POR FAMILIA',
    etiqueta: 'Formulario RIDA',
    codigo: `#${form.idFormulario}`,
    subtitulo: familia ? `Familia #${familia.idFamilia}` : `${familias.length} familia(s)`
  }

  const body: any[] = []
  body.push(seccionDatos(form, familias.length, integrantes.length))
  body.push(
    seccionResumen('2. Resumen', [
      { valor: familias.length, texto: 'Familias' },
      { valor: integrantes.length, texto: 'Integrantes' },
      { valor: totalJefes, texto: 'Jefes/as de hogar' },
      { valor: totalDiscapacidad, texto: 'Con discapacidad' },
      { valor: totalGestantesLactantes, texto: 'Gestantes / lactantes' },
      { valor: categoriasDistintas.size, texto: 'Categorías de necesidad' }
    ])
  )
  if (!familia) {
    body.push(seccionCategorias('3. Necesidades por categoría de ayuda', resumenPorCategoria(datos.necesidades || [], familias.length)))
  }
  familias.forEach((f) => {
    body.push(bloqueFamilia(f, porFam.get(f.idFamilia) ?? []))
  })

  const nombreArchivo = familia
    ? `RIDA_Familia_${familia.idFamilia}_Formulario_${form.idFormulario}.pdf`
    : `RIDA_Formulario_${form.idFormulario}_necesidades_familias.pdf`

  const doc: any = {
    pageSize: { width: PAGE_W, height: PAGE_H },
    pageMargins: [M_LEFT, M_TOP, M_RIGHT, M_BOTTOM],
    defaultStyle: { font: 'Roboto', fontSize: 9, color: RESPUESTA_COLOR },
    header: (currentPage: number) => headerTop(logos, currentPage, identidad),
    footer: (currentPage: number, pageCount: number) => footerBottom(currentPage, pageCount, identidad.codigo, identidad.etiqueta),
    content: body
  }

  return { doc, nombreArchivo }
}

/* ========================================================================== */
/* API pública                                                                */
/* ========================================================================== */

/** Doc pdfmake del reporte del formulario completo (todas las familias). */
export async function construirDocReporteFormulario(
  datos: DatosReporteRida
): Promise<{ doc: any; nombreArchivo: string }> {
  return construirDoc(datos, null)
}

/** Doc pdfmake del reporte de una sola familia. */
export async function construirDocReporteFamilia(
  datos: DatosReporteRida,
  idFamilia: number
): Promise<{ doc: any; nombreArchivo: string }> {
  const familia = datos.familias.find((f) => f.idFamilia === idFamilia)
  if (!familia) throw new Error(`La familia #${idFamilia} no está en este formulario.`)
  return construirDoc(datos, familia)
}

/** Genera el PDF del formulario y lo devuelve listo para `.download()` / `.getBuffer()`. */
export async function generarPdfReporteFormulario(datos: DatosReporteRida): Promise<ResultadoPdfRida> {
  const { doc, nombreArchivo } = await construirDoc(datos, null)
  return { pdf: pdfMake.createPdf(doc), nombreArchivo }
}

/** Genera el PDF de una familia y lo devuelve listo para `.download()` / `.getBuffer()`. */
export async function generarPdfReporteFamilia(
  datos: DatosReporteRida,
  idFamilia: number
): Promise<ResultadoPdfRida> {
  const { doc, nombreArchivo } = await construirDocReporteFamilia(datos, idFamilia)
  return { pdf: pdfMake.createPdf(doc), nombreArchivo }
}

/** Genera y descarga el PDF del formulario completo. */
export async function descargarPdfReporteFormulario(datos: DatosReporteRida): Promise<{ nombreArchivo: string }> {
  const { pdf, nombreArchivo } = await generarPdfReporteFormulario(datos)
  pdf.download(nombreArchivo)
  return { nombreArchivo }
}

/** Genera y descarga el PDF de una familia. */
export async function descargarPdfReporteFamilia(
  datos: DatosReporteRida,
  idFamilia: number
): Promise<{ nombreArchivo: string }> {
  const { pdf, nombreArchivo } = await generarPdfReporteFamilia(datos, idFamilia)
  pdf.download(nombreArchivo)
  return { nombreArchivo }
}

/* ========================================================================== */
/* Reporte a nivel comunidad (evento RIDA completo)                            */
/* ========================================================================== */

/** Una comunidad del evento: su formulario con familias y necesidades. */
export interface DatosComunidad {
  formulario: FormularioRida
  familias: Familia[]
  necesidades: Necesidad[]
}

export interface DatosReporteEvento {
  evento: EventoRida
  comunidades: DatosComunidad[]
}

function nombreDeAny(v: any): string {
  if (v == null) return ''
  return String(v.nombre ?? v.name ?? '').trim()
}

function integrantesDe(c: DatosComunidad): number {
  return c.formulario.nIntegrantes ?? c.familias.reduce((a, f) => a + (f.integrantes || []).length, 0)
}

function categoriasDeComunidad(c: DatosComunidad): string[] {
  const set = new Set<string>()
  for (const n of c.necesidades) set.add(categoriaDe(n))
  return Array.from(set)
}

function seccionDatosEvento(evento: EventoRida, comunidades: number): any {
  return bloqueSection(
    '1. Datos del RIDA',
    [
      {
        table: {
          widths: ['auto', '*', 'auto', '*'],
          body: [
            [label('RIDA:'), cell(`#${evento.idEventoRida}`), label('Tipo de evento:'), cell(nombreDeAny(evento.tipoEvento) || '—')],
            [label('EDAN de origen:'), cell(evento.codigoEdan || '—'), label('Estado:'), cell(evento.estado?.nombre || '—')],
            [label('Municipio:'), cell(nombreDeAny(evento.municipio) || '—'), label('Departamento:'), cell(nombreDeAny(evento.departamento) || '—')],
            [label('Habilitado:'), cell(fechaCorta(evento.fechaHabilitacion)), label('Comunidades:'), cell(comunidades)]
          ]
        },
        layout: layoutBase()
      },
      {
        text: `Reporte generado el ${fechaCorta(new Date().toISOString())}`,
        fontSize: 7.5,
        color: SLATE_500,
        alignment: 'right',
        margin: [0, 3, 0, 0]
      }
    ]
  )
}

/** Tabla Comunidad · Familias · Integrantes · Categorías, con fila TOTAL. */
function tablaResumenComunidades(comunidades: DatosComunidad[]): any {
  if (!comunidades.length) {
    return {
      table: {
        widths: ['*'],
        body: [[cell('Este RIDA todavía no tiene comunidades con formulario.', { align: 'center', color: SLATE_500 })]]
      },
      layout: layoutBase()
    }
  }
  const body: any[][] = [
    [th('Comunidad'), th('Formulario'), th('Familias'), th('Integrantes'), th('Categorías de necesidad')],
    ...comunidades.map((c) => [
      cell(c.formulario.localidadNombre || `#${c.formulario.idFormulario}`),
      cell(`#${c.formulario.idFormulario}`, { align: 'center', noWrap: true, color: SLATE_500 }),
      cell(c.familias.length, { align: 'center', noWrap: true }),
      cell(integrantesDe(c), { align: 'center', noWrap: true }),
      cell(categoriasDeComunidad(c).length, { align: 'center', noWrap: true })
    ]),
    [
      { text: 'TOTAL', fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK },
      { text: '', fillColor: SLATE_100_BG },
      {
        text: String(comunidades.reduce((a, c) => a + c.familias.length, 0)),
        fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'center'
      },
      {
        text: String(comunidades.reduce((a, c) => a + integrantesDe(c), 0)),
        fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'center'
      },
      {
        text: String(new Set(comunidades.flatMap(categoriasDeComunidad)).size),
        fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'center'
      }
    ]
  ]
  return { table: { widths: wPerc(46, 16, 12, 13, 13), body }, layout: layoutBase({ py: 2.5, px: 5 }) }
}

/** Bloque de una comunidad: sus datos + el detalle de todas sus familias. */
function bloqueComunidad(c: DatosComunidad, porFam: Map<number, string[]>): any {
  const categorias = categoriasDeComunidad(c)
  const contenido: any[] = [
    {
      table: {
        widths: ['auto', '*', 'auto', '*'],
        body: [
          [label('Formulario:'), cell(`#${c.formulario.idFormulario}`), label('Estado:'), cell(c.formulario.estadoNombre || '—')],
          [label('Familias:'), cell(c.familias.length), label('Necesidades:'), cell(categorias.length ? `${categorias.length} categoría(s)` : 'Ninguna')]
        ]
      },
      layout: layoutBase()
    }
  ]
  if (c.familias.length) {
    for (const f of c.familias) contenido.push(bloqueFamilia(f, porFam.get(f.idFamilia) ?? []))
  } else {
    contenido.push({
      text: 'Sin familias registradas en esta comunidad.',
      fontSize: 8.5,
      color: SLATE_500,
      margin: [0, 4, 0, 2]
    })
  }
  return bloqueSection(`Comunidad: ${c.formulario.localidadNombre || `#${c.formulario.idFormulario}`}`, contenido)
}

export async function construirDocReporteEvento(
  datos: DatosReporteEvento
): Promise<{ doc: any; nombreArchivo: string }> {
  const { logos } = await activosGarantizados()
  const e = datos.evento
  const comunidades = datos.comunidades || []
  const todasNecesidades = comunidades.flatMap((c) => c.necesidades)
  const porFam = categoriasPorFamilia(todasNecesidades)
  const familias = comunidades.flatMap((c) => c.familias)
  const integrantes = comunidades.flatMap((c) => c.familias.flatMap((f) => f.integrantes || []))
  const totalJefes = integrantes.filter((i) => i.esJefe).length
  const totalDiscapacidad = integrantes.filter((i) => i.idDiscapacidad != null).length
  const totalGestantesLactantes = integrantes.filter(
    (i) => i.gestanteSemanas != null || i.lactanteMeses != null
  ).length
  const categoriasDistintas = new Set(comunidades.flatMap(categoriasDeComunidad))

  const identidad: IdentidadReporte = {
    titulo: 'REPORTE DE NECESIDADES E INTEGRANTES POR FAMILIA — NIVEL COMUNIDAD',
    etiqueta: 'RIDA',
    codigo: `#${e.idEventoRida}`,
    subtitulo: `${comunidades.length} comunidad(es)`
  }

  const body: any[] = []
  body.push(seccionDatosEvento(e, comunidades.length))
  body.push(
    seccionResumen('2. Resumen', [
      { valor: comunidades.length, texto: 'Comunidades' },
      { valor: familias.length, texto: 'Familias' },
      { valor: integrantes.length, texto: 'Integrantes' },
      { valor: totalJefes, texto: 'Jefes/as de hogar' },
      { valor: totalDiscapacidad, texto: 'Con discapacidad' },
      { valor: totalGestantesLactantes, texto: 'Gestantes / lactantes' },
      { valor: categoriasDistintas.size, texto: 'Categorías de necesidad' }
    ])
  )
  body.push(bloqueSection('3. Resumen por comunidad', [tablaResumenComunidades(comunidades)]))
  body.push(
    seccionCategorias(
      '4. Necesidades por categoría de ayuda (todo el RIDA)',
      resumenPorCategoria(todasNecesidades, familias.length)
    )
  )
  comunidades.forEach((c) => body.push(bloqueComunidad(c, porFam)))

  const nombreArchivo = `RIDA_Evento_${e.idEventoRida}_comunidades.pdf`
  const doc: any = {
    pageSize: { width: PAGE_W, height: PAGE_H },
    pageMargins: [M_LEFT, M_TOP, M_RIGHT, M_BOTTOM],
    defaultStyle: { font: 'Roboto', fontSize: 9, color: RESPUESTA_COLOR },
    header: (currentPage: number) => headerTop(logos, currentPage, identidad),
    footer: (currentPage: number, pageCount: number) =>
      footerBottom(currentPage, pageCount, identidad.codigo, identidad.etiqueta),
    content: body
  }
  return { doc, nombreArchivo }
}

/** Genera el PDF a nivel comunidad del RIDA, listo para `.download()` / `.getBuffer()`. */
export async function generarPdfReporteEvento(datos: DatosReporteEvento): Promise<ResultadoPdfRida> {
  const { doc, nombreArchivo } = await construirDocReporteEvento(datos)
  return { pdf: pdfMake.createPdf(doc), nombreArchivo }
}

/** Genera y descarga el PDF a nivel comunidad del RIDA. */
export async function descargarPdfReporteEvento(datos: DatosReporteEvento): Promise<{ nombreArchivo: string }> {
  const { pdf, nombreArchivo } = await generarPdfReporteEvento(datos)
  pdf.download(nombreArchivo)
  return { nombreArchivo }
}

/* ========================================================================== */
/* Reporte municipal por tipo de evento                                       */
/* ========================================================================== */

export interface DatosEventoMunicipio {
  evento: EventoRida
  comunidades: DatosComunidad[]
}

export interface DatosReporteMunicipio {
  idMunicipio: number | null
  municipioNombre: string
  departamentoNombre: string | null
  /** Agrupados por tipo de evento, en el orden que traiga el backend. */
  grupos: { tipo: string; eventos: DatosEventoMunicipio[] }[]
}

/** Tabla Tipo · RIDAs · Comunidades · Familias · Integrantes · Necesidades + TOTAL. */
function tablaResumenTipos(grupos: { tipo: string; eventos: DatosEventoMunicipio[] }[]): any {
  const celdaTotal = (texto: string | number): any => ({
    text: String(texto),
    fillColor: SLATE_100_BG,
    bold: true,
    fontSize: 8.5,
    color: RIDA_DARK,
    ...(typeof texto === 'number' ? { alignment: 'center' } : {})
  })
  const comunidades = grupos.flatMap((g) => g.eventos.flatMap((x) => x.comunidades))
  const body: any[][] = [
    [th('Tipo de evento'), th('RIDAs'), th('Comunidades'), th('Familias'), th('Integrantes'), th('Necesidades')],
    ...grupos.map((g) => {
      const cs = g.eventos.flatMap((x) => x.comunidades)
      return [
        cell(g.tipo, { bold: true }),
        cell(g.eventos.length, { align: 'center', noWrap: true }),
        cell(cs.length, { align: 'center', noWrap: true }),
        cell(cs.reduce((a, c) => a + c.familias.length, 0), { align: 'center', noWrap: true }),
        cell(cs.reduce((a, c) => a + integrantesDe(c), 0), { align: 'center', noWrap: true }),
        cell(cs.reduce((a, c) => a + c.necesidades.length, 0), { align: 'center', noWrap: true })
      ]
    }),
    [
      celdaTotal('TOTAL'),
      celdaTotal(grupos.reduce((a, g) => a + g.eventos.length, 0)),
      celdaTotal(comunidades.length),
      celdaTotal(comunidades.reduce((a, c) => a + c.familias.length, 0)),
      celdaTotal(comunidades.reduce((a, c) => a + integrantesDe(c), 0)),
      celdaTotal(comunidades.reduce((a, c) => a + c.necesidades.length, 0))
    ]
  ]
  return { table: { widths: wPerc(34, 12, 15, 13, 13, 13), body }, layout: layoutBase({ py: 2.5, px: 5 }) }
}

/** Tabla de los RIDA de un tipo: RIDA · EDAN · Estado · Comunidades · Familias · Integrantes · Necesidades. */
function tablaEventosGrupo(eventos: DatosEventoMunicipio[]): any {
  const body: any[][] = [
    [th('RIDA'), th('EDAN'), th('Estado'), th('Comunidades'), th('Familias'), th('Integrantes'), th('Necesidades')],
    ...eventos.map((x) => [
      cell(`#${x.evento.idEventoRida}`, { align: 'center', noWrap: true, bold: true }),
      cell(x.evento.codigoEdan || '—'),
      cell(x.evento.estado?.nombre || '—'),
      cell(x.comunidades.length, { align: 'center', noWrap: true }),
      cell(x.comunidades.reduce((a, c) => a + c.familias.length, 0), { align: 'center', noWrap: true }),
      cell(x.comunidades.reduce((a, c) => a + integrantesDe(c), 0), { align: 'center', noWrap: true }),
      cell(x.comunidades.reduce((a, c) => a + c.necesidades.length, 0), { align: 'center', noWrap: true })
    ])
  ]
  return { table: { widths: wPerc(11, 18, 16, 13, 13, 14, 15), body }, layout: layoutBase({ py: 2.5, px: 5 }) }
}

export async function construirDocReporteMunicipio(
  datos: DatosReporteMunicipio
): Promise<{ doc: any; nombreArchivo: string }> {
  const { logos } = await activosGarantizados()
  const todos = datos.grupos.flatMap((g) => g.eventos)
  const comunidades = todos.flatMap((x) => x.comunidades)
  const familias = comunidades.reduce((a, c) => a + c.familias.length, 0)
  const integrantes = comunidades.reduce((a, c) => a + integrantesDe(c), 0)
  const todasNecesidades = comunidades.flatMap((c) => c.necesidades)
  const categoriasDistintas = new Set(comunidades.flatMap(categoriasDeComunidad))

  const identidad: IdentidadReporte = {
    titulo: 'REPORTE MUNICIPAL DE NECESIDADES E INTEGRANTES POR TIPO DE EVENTO',
    etiqueta: 'Municipio',
    codigo: datos.municipioNombre,
    subtitulo: `${todos.length} RIDA(s) · ${datos.grupos.length} tipo(s) de evento`
  }

  const body: any[] = []
  body.push(
    bloqueSection('1. Datos del municipio', [
      {
        table: {
          widths: ['auto', '*', 'auto', '*'],
          body: [
            [label('Municipio:'), cell(datos.municipioNombre || '—'), label('Departamento:'), cell(datos.departamentoNombre || '—')],
            [label('RIDAs del municipio:'), cell(todos.length), label('Comunidades:'), cell(comunidades.length)]
          ]
        },
        layout: layoutBase()
      },
      {
        text: `Reporte generado el ${fechaCorta(new Date().toISOString())}`,
        fontSize: 7.5,
        color: SLATE_500,
        alignment: 'right',
        margin: [0, 3, 0, 0]
      }
    ])
  )
  body.push(
    seccionResumen('2. Resumen municipal', [
      { valor: todos.length, texto: 'RIDAs' },
      { valor: comunidades.length, texto: 'Comunidades' },
      { valor: familias, texto: 'Familias' },
      { valor: integrantes, texto: 'Integrantes' },
      { valor: todasNecesidades.length, texto: 'Necesidades' },
      { valor: categoriasDistintas.size, texto: 'Categorías de necesidad' }
    ])
  )
  body.push(bloqueSection('3. Resumen por tipo de evento', [tablaResumenTipos(datos.grupos)]))
  datos.grupos.forEach((g, idx) => {
    body.push(
      bloqueSection(`${4 + idx}. Tipo de evento: ${g.tipo}`, [
        tablaEventosGrupo(g.eventos),
        subTitulo('Necesidades por categoría de ayuda'),
        tablaCategorias(
          resumenPorCategoria(
            g.eventos.flatMap((x) => x.comunidades.flatMap((c) => c.necesidades)),
            g.eventos.reduce((a, x) => a + x.comunidades.reduce((s, c) => s + c.familias.length, 0), 0)
          )
        )
      ])
    )
  })

  const nombreArchivo = `RIDA_Municipio_${(datos.municipioNombre || String(datos.idMunicipio ?? 'X')).replace(/\s+/g, '_')}.pdf`
  const doc: any = {
    pageSize: { width: PAGE_W, height: PAGE_H },
    pageMargins: [M_LEFT, M_TOP, M_RIGHT, M_BOTTOM],
    defaultStyle: { font: 'Roboto', fontSize: 9, color: RESPUESTA_COLOR },
    header: (currentPage: number) => headerTop(logos, currentPage, identidad),
    footer: (currentPage: number, pageCount: number) =>
      footerBottom(currentPage, pageCount, identidad.codigo, identidad.etiqueta),
    content: body
  }
  return { doc, nombreArchivo }
}

/** Genera el PDF municipal por tipo de evento, listo para `.download()` / `.getBuffer()`. */
export async function generarPdfReporteMunicipio(datos: DatosReporteMunicipio): Promise<ResultadoPdfRida> {
  const { doc, nombreArchivo } = await construirDocReporteMunicipio(datos)
  return { pdf: pdfMake.createPdf(doc), nombreArchivo }
}

/** Genera y descarga el PDF municipal por tipo de evento. */
export async function descargarPdfReporteMunicipio(datos: DatosReporteMunicipio): Promise<{ nombreArchivo: string }> {
  const { pdf, nombreArchivo } = await generarPdfReporteMunicipio(datos)
  pdf.download(nombreArchivo)
  return { nombreArchivo }
}

/* ========================================================================== */
/* Motor de cálculo (Ayuda Humanitaria) · estimado de entrega                 */
/* ========================================================================== */

const CRITERIO_LABEL: Record<string, string> = {
  POR_FAMILIA: 'Por familia',
  POR_INTEGRANTE: 'Por integrante',
  POR_CONDICION_ESPECIAL: 'Condición especial'
}

/** Artículo estimado por el motor con su cantidad unitaria (familia/integrante). */
export interface ArticuloEstimado {
  idArticulo: number
  articulo: string
  unidad: string | null
  regla: string
  criterio: string
  criterioLabel: string
  /** FAMILIAS o INTEGRANTES que alcanza el motor. */
  alcanza: number
  /** Cantidad que corresponde a UNA familia o a UN integrante. */
  porUnidad: number
  /** Total calculado por el motor para todo el expediente. */
  total: number
}

/** Artículo con la cantidad que sale hacia una localidad. */
export interface ArticuloLocalidad {
  articulo: string
  unidad: string | null
  cantidad: number
}

/** Consolidado por localidad: censo + artículos a despachar. */
export interface LocalidadMotor {
  localidad: string
  familias: number
  integrantes: number
  necesidades: number
  articulos: ArticuloLocalidad[]
}

/** Estimado de una familia concreta del empadronamiento. */
export interface FamiliaEstimada {
  localidad: string
  idFamilia: number
  integrantes: number
  categorias: string[]
  /** Unidades totales estimadas para esta familia. */
  unidades: number
  detalle: ArticuloLocalidad[]
}

export interface DatosMotorCalculo {
  idEventoRida: number
  codigoRida: string | null
  solicitud: string | null
  municipio: string | null
  departamento: string | null
  diasAsistencia: number | null
  localidades: LocalidadMotor[]
  estimados: ArticuloEstimado[]
  familias: FamiliaEstimada[]
  categorias: { categoria: string; familias: number }[]
}

function num0(v: unknown): number {
  if (v === null || v === undefined || v === '') return 0
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return '—'
  return v.toLocaleString('es-BO', { maximumFractionDigits: 3 })
}

function red3(v: number): number {
  return Math.round(v * 1000) / 1000
}

/** Normaliza nombres de localidad para compararlos sin acentos ni mayúsculas. */
function normLoc(v: unknown): string {
  return String(v ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/**
 * Consolida la respuesta del motor (`POST /{id}/motor-calculo`) con el
 * reporte del RIDA (`GET /rida/evento/reporte`) para armar el estimado:
 * cuánto entregar **por localidad**, **por familia** y **por integrante**.
 */
export function construirDatosMotorCalculo(
  reporte: EventoReporte | null,
  calc: CalculoPreview | null,
  opts: {
    idEventoRida: number
    codigoRida?: string | null
    solicitud?: string | null
    municipio?: string | null
    departamento?: string | null
  }
): DatosMotorCalculo {
  /* ── 1. Estimado por artículo (del motor) ── */
  const estimados: ArticuloEstimado[] = (calc?.calculados ?? []).map((d) => {
    const alcanza = Math.max(0, Math.floor(num0(d.poblacion)))
    const total = num0(d.cantidad)
    const porUnidad = alcanza > 0 ? red3(total / alcanza) : red3(total)
    return {
      idArticulo: num0(d.idArticulo),
      articulo: d.articulo || `Artículo #${num0(d.idArticulo)}`,
      unidad: d.unidad ?? null,
      regla: d.nombreRegla || `Regla #${num0(d.idRegla)}`,
      criterio: String(d.criterioAplicacion || ''),
      criterioLabel: CRITERIO_LABEL[String(d.criterioAplicacion || '')] || String(d.criterioAplicacion || '—'),
      alcanza,
      porUnidad,
      total
    }
  })

  /* ── 2. Consolidado por localidad: censo (reporte) + artículos (motor) ── */
  const articulosPorLoc = new Map<string, { nombre: string; articulos: ArticuloLocalidad[] }>()
  for (const f of calc?.localidades ?? []) {
    const k = normLoc(f.localidad)
    const existente = articulosPorLoc.get(k)
    const fila: ArticuloLocalidad = {
      articulo: f.articulo || `Artículo #${num0(f.idArticulo)}`,
      unidad: f.unidad ?? null,
      cantidad: num0(f.cantidad)
    }
    if (existente) existente.articulos.push(fila)
    else articulosPorLoc.set(k, { nombre: f.localidad || 'Sin localidad', articulos: [fila] })
  }

  const localidades: LocalidadMotor[] = []
  const idxLoc = new Map<string, LocalidadMotor>()
  const familias: FamiliaEstimada[] = []

  const empujar = (nombre: string): LocalidadMotor => {
    const k = normLoc(nombre)
    const existente = idxLoc.get(k)
    if (existente) return existente
    const nueva: LocalidadMotor = {
      localidad: nombre || 'Sin localidad',
      familias: 0,
      integrantes: 0,
      necesidades: 0,
      articulos: articulosPorLoc.get(k)?.articulos ?? []
    }
    localidades.push(nueva)
    idxLoc.set(k, nueva)
    return nueva
  }

  for (const fo of reporte?.formularios ?? []) {
    const nombre = fo.localidad?.localidad || `Formulario #${num0(fo.idFormulario)}`
    const loc = empujar(nombre)
    loc.familias = num0(fo.familias)
    loc.integrantes = num0(fo.integrantes)
    loc.necesidades = num0(fo.necesidades?.total)

    for (const nf of fo.necesidadesPorFamilia ?? []) {
      const nInt = Math.max(0, Math.floor(num0(nf.integrantes)))
      const detalle: ArticuloLocalidad[] = []
      for (const e of estimados) {
        const porFamilia = e.criterio === 'POR_FAMILIA'
        const porIntegrante = e.criterio === 'POR_INTEGRANTE'
        if (!porFamilia && !porIntegrante) continue
        const cantidad = red3(porFamilia ? e.porUnidad : e.porUnidad * nInt)
        if (cantidad <= 0) continue
        detalle.push({ articulo: e.articulo, unidad: e.unidad, cantidad })
      }
      familias.push({
        localidad: loc.localidad,
        idFamilia: num0(nf.idFamilia),
        integrantes: nInt,
        categorias: (nf.porCategoria ?? [])
          .map((c) => c.categoriaNombre || c.categoria || '')
          .filter(Boolean),
        unidades: red3(detalle.reduce((a, d) => a + d.cantidad, 0)),
        detalle
      })
    }
  }

  /* Localidades que solo aparecen en el motor (sin censo en el reporte). */
  for (const [k, grupo] of articulosPorLoc) {
    if (idxLoc.has(k)) continue
    localidades.push({
      localidad: grupo.nombre,
      familias: 0,
      integrantes: 0,
      necesidades: 0,
      articulos: grupo.articulos
    })
  }

  /* ── 3. Resumen de necesidades por categoría (desde el censo) ── */
  const conteoCat = new Map<string, Set<number>>()
  for (const f of familias) {
    for (const c of f.categorias) {
      const set = conteoCat.get(c) ?? new Set<number>()
      set.add(f.idFamilia)
      conteoCat.set(c, set)
    }
  }
  const categorias = Array.from(conteoCat.entries())
    .map(([categoria, set]) => ({ categoria, familias: set.size }))
    .sort((a, b) => b.familias - a.familias || a.categoria.localeCompare(b.categoria))

  return {
    idEventoRida: num0(opts.idEventoRida),
    codigoRida: opts.codigoRida ?? null,
    solicitud: opts.solicitud ?? null,
    municipio: opts.municipio ?? null,
    departamento: opts.departamento ?? null,
    diasAsistencia: calc?.diasAsistencia ?? null,
    localidades,
    estimados,
    familias,
    categorias
  }
}

function seccionDatosMotor(d: DatosMotorCalculo): any {
  return bloqueSection('1. Datos del expediente', [
    {
      table: {
        widths: ['auto', '*', 'auto', '*'],
        body: [
          [label('RIDA:'), cell(d.codigoRida || `#${d.idEventoRida}`), label('Solicitud:'), cell(d.solicitud || '—')],
          [label('Municipio:'), cell(d.municipio || '—'), label('Departamento:'), cell(d.departamento || '—')],
          [
            label('Días de asistencia:'),
            cell(d.diasAsistencia != null ? `${d.diasAsistencia} día(s)` : '—'),
            label('Reporte generado:'),
            cell(fechaCorta(new Date().toISOString()))
          ]
        ]
      },
      layout: layoutBase()
    }
  ])
}

/** Tabla 3 · consolidado por localidad (familias, integrantes y artículos). */
function tablaConsolidadoLocalidad(d: DatosMotorCalculo): any {
  if (!d.localidades.length) {
    return {
      table: { widths: ['*'], body: [[cell('Sin localidades para consolidar.', { align: 'center', color: SLATE_500 })]] },
      layout: layoutBase()
    }
  }
  const filas = d.localidades.map((l) => {
    const unidades = l.articulos.reduce((a, x) => a + num0(x.cantidad), 0)
    return [
      cell(l.localidad),
      cell(fmtNum(l.familias), { align: 'center', noWrap: true }),
      cell(fmtNum(l.integrantes), { align: 'center', noWrap: true }),
      cell(fmtNum(l.articulos.length), { align: 'center', noWrap: true }),
      cell(fmtNum(unidades), { align: 'right', noWrap: true })
    ]
  })
  const totalU = d.localidades.reduce((a, l) => a + l.articulos.reduce((s, x) => s + num0(x.cantidad), 0), 0)
  const totales = [
    { text: 'TOTAL', fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK },
    {
      text: fmtNum(d.localidades.reduce((a, l) => a + l.familias, 0)),
      fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'center'
    },
    {
      text: fmtNum(d.localidades.reduce((a, l) => a + l.integrantes, 0)),
      fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'center'
    },
    {
      text: fmtNum(d.localidades.reduce((a, l) => a + l.articulos.length, 0)),
      fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'center'
    },
    { text: fmtNum(totalU), fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'right' }
  ]
  return {
    table: {
      widths: wPerc(38, 14, 16, 14, 18),
      body: [[th('Localidad'), th('Familias'), th('Integrantes'), th('Artículos'), th('Unidades')], ...filas, totales]
    },
    layout: layoutBase({ py: 2.5, px: 5 })
  }
}

/** Tabla 4 · cuánto entregar por familia o por integrante, según el criterio. */
function tablaEstimadoUnidad(d: DatosMotorCalculo): any {
  if (!d.estimados.length) {
    return {
      table: { widths: ['*'], body: [[cell('El motor no devolvió artículos calculados.', { align: 'center', color: SLATE_500 })]] },
      layout: layoutBase()
    }
  }
  const filas = d.estimados.map((e) => [
    cell(e.articulo),
    cell(e.unidad || '—', { align: 'center', noWrap: true }),
    cell(e.regla, { color: SLATE_500, size: 8 }),
    cell(e.criterioLabel, { align: 'center', noWrap: true }),
    cell(fmtNum(e.porUnidad), { align: 'right', noWrap: true, bold: true }),
    cell(fmtNum(e.total), { align: 'right', noWrap: true })
  ])
  const totales = [
    { text: 'TOTAL', fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK },
    { text: '', fillColor: SLATE_100_BG },
    { text: '', fillColor: SLATE_100_BG },
    { text: '', fillColor: SLATE_100_BG },
    { text: '', fillColor: SLATE_100_BG },
    {
      text: fmtNum(d.estimados.reduce((a, e) => a + e.total, 0)),
      fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'right'
    }
  ]
  return {
    table: {
      widths: wPerc(30, 10, 22, 14, 12, 12),
      body: [
        [th('Artículo'), th('Unidad'), th('Regla de cálculo'), th('Criterio'), th('Por familia / integrante'), th('Total')],
        ...filas,
        totales
      ]
    },
    layout: layoutBase({ py: 2.5, px: 5 })
  }
}

/** Tabla 5 · familias de una localidad con su estimado individual. */
function tablaFamiliasLocalidad(localidad: string, d: DatosMotorCalculo): any {
  const lista = d.familias.filter((f) => normLoc(f.localidad) === normLoc(localidad))
  if (!lista.length) {
    return {
      table: { widths: ['*'], body: [[cell('Sin familias con necesidades registradas en esta localidad.', { align: 'center', color: SLATE_500 })]] },
      layout: layoutBase()
    }
  }
  const filas = lista.map((f) => [
    cell(`#${f.idFamilia}`, { align: 'center', noWrap: true, color: SLATE_500 }),
    cell(fmtNum(f.integrantes), { align: 'center', noWrap: true }),
    cell(f.categorias.length ? f.categorias.join(' · ') : '—', { size: 8 }),
    cell(fmtNum(f.unidades), { align: 'right', noWrap: true, bold: true }),
    cell(
      f.detalle.length
        ? f.detalle.map((x) => `${x.articulo}: ${fmtNum(x.cantidad)}${x.unidad ? ` ${x.unidad}` : ''}`).join('  ·  ')
        : '—',
      { size: 7.5, color: SLATE_500 }
    )
  ])
  const totales = [
    { text: 'TOTAL', fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK },
    { text: '', fillColor: SLATE_100_BG },
    { text: '', fillColor: SLATE_100_BG },
    {
      text: fmtNum(lista.reduce((a, f) => a + f.unidades, 0)),
      fillColor: SLATE_100_BG, bold: true, fontSize: 8.5, color: RIDA_DARK, alignment: 'right'
    },
    { text: '', fillColor: SLATE_100_BG }
  ]
  return {
    table: {
      widths: wPerc(8, 11, 26, 13, 42),
      body: [
        [th('Familia'), th('Integrantes'), th('Necesidades registradas'), th('Unidades'), th('Detalle estimado a entregar')],
        ...filas,
        totales
      ]
    },
    layout: layoutBase({ py: 2.5, px: 5 })
  }
}

/** Construye el documento pdfmake del estimado, con el mismo formato que el RIDA. */
export async function construirDocMotorCalculo(
  datos: DatosMotorCalculo
): Promise<{ doc: any; nombreArchivo: string }> {
  const { logos } = await activosGarantizados()

  const totalFamilias = datos.localidades.reduce((a, l) => a + l.familias, 0)
  const totalIntegrantes = datos.localidades.reduce((a, l) => a + l.integrantes, 0)
  const totalUnidades = datos.localidades.reduce(
    (a, l) => a + l.articulos.reduce((s, x) => s + num0(x.cantidad), 0),
    0
  )

  const identidad: IdentidadReporte = {
    titulo: 'ESTIMADO DE ENTREGA POR LOCALIDAD, FAMILIA E INTEGRANTE - MOTOR DE CALCULO',
    etiqueta: 'RIDA',
    codigo: datos.codigoRida || `#${datos.idEventoRida}`,
    subtitulo: `${datos.localidades.length} localidad(es)`
  }

  const body: any[] = []
  body.push(seccionDatosMotor(datos))
  body.push(
    seccionResumen('2. Resumen', [
      { valor: datos.localidades.length, texto: 'Localidades' },
      { valor: totalFamilias, texto: 'Familias' },
      { valor: totalIntegrantes, texto: 'Integrantes' },
      { valor: datos.estimados.length, texto: 'Artículos' },
      { valor: fmtNum(totalUnidades), texto: 'Unidades' },
      { valor: datos.diasAsistencia != null ? datos.diasAsistencia : '—', texto: 'Días de asistencia' }
    ])
  )
  body.push(bloqueSection('3. Consolidado por localidad', [tablaConsolidadoLocalidad(datos)]))
  body.push(
    bloqueSection('4. Estimado de entrega por familia / por integrante', [
      tablaEstimadoUnidad(datos),
      {
        text: 'La columna «Por familia / integrante» indica cuántas unidades corresponden a UNA familia o a UN integrante, según el criterio de la regla aplicada por el motor.',
        fontSize: 7.5,
        color: SLATE_500,
        margin: [0, 4, 0, 0]
      }
    ])
  )
  if (datos.categorias.length) body.push(seccionCategorias('5. Necesidades por categoría de ayuda', datos.categorias))

  let n = datos.categorias.length ? 6 : 5
  for (const l of datos.localidades) {
    if (!l.familias && !l.articulos.length) continue
    body.push(bloqueSection(`${n}. Localidad: ${l.localidad}`, [tablaFamiliasLocalidad(l.localidad, datos)]))
    n++
  }

  const base = (datos.codigoRida || `RIDA_${datos.idEventoRida}`).replace(/[^A-Za-z0-9-]+/g, '-').replace(/-+/g, '-')
  const nombreArchivo = `AH_Estimado_${base}.pdf`

  const doc: any = {
    pageSize: { width: PAGE_W, height: PAGE_H },
    pageMargins: [M_LEFT, M_TOP, M_RIGHT, M_BOTTOM],
    defaultStyle: { font: 'Roboto', fontSize: 9, color: RESPUESTA_COLOR },
    header: (currentPage: number) => headerTop(logos, currentPage, identidad),
    footer: (currentPage: number, pageCount: number) =>
      footerBottom(currentPage, pageCount, identidad.codigo, 'Estimado'),
    content: body
  }
  return { doc, nombreArchivo }
}

/** Genera el PDF del estimado del motor de cálculo. */
export async function generarPdfMotorCalculo(datos: DatosMotorCalculo): Promise<ResultadoPdfRida> {
  const { doc, nombreArchivo } = await construirDocMotorCalculo(datos)
  return { pdf: pdfMake.createPdf(doc), nombreArchivo }
}

/** Genera y descarga el PDF del estimado del motor de cálculo. */
export async function descargarPdfMotorCalculo(datos: DatosMotorCalculo): Promise<{ nombreArchivo: string }> {
  const { pdf, nombreArchivo } = await generarPdfMotorCalculo(datos)
  pdf.download(nombreArchivo)
  return { nombreArchivo }
}

