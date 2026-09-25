import pdfMake from 'pdfmake/build/pdfmake'
import { construirContenidoFormulario } from './edanFormularioHtml'
import { matrizGruposPorLocalidad } from '../utils/edanGrupos'

/**
 * Réplica vectorial programática (pdfmake) del formulario EDAN oficial.
 *
 * La fuente única de verdad del diseño es `src/services/edanFormulario.html`
 * (plantilla que renderiza la vista previa y que hoy se rasteriza con html2canvas).
 * Este módulo reproduce su estructura, colores, tamaños, bordes y paginación en
 * un PDF real de texto vectorial (seleccionable/buscable, zoom infinito).
 *
 * Página: LETTER portrait (215.9 x 279.4 mm), márgenes laterales 10 mm. Las bandas
 * verticales superior e inferior alojan el encabezado (logos + título en hoja 1) y
 * el pie (código EDAN + contador + sello), igual que las hojas `page-sheet`.
 * Nota: los bloques `header`/`footer` de pdfmake quedan limitados a pageMargins.top/​bottom,
 * así que esas bandas deben ser al menos tan altas como su contenido.
 */

/* ========================================================================== */
/* Constantes de diseño (espejo del CSS de edanFormulario.html)              */
/* ========================================================================== */

const ENUNCIADO_COLOR = '#475569' // --edan-enunciado-color
const ENUNCIADO_SIZE = 8.5 // pt
const RESPUESTA_COLOR = '#000000' // --edan-respuesta-color
const RESPUESTA_SIZE = 9 // pt
const BORDER_COLOR = '#94a3b8' // --edan-table-border-color
const ENCABEZADO_BG = '#FBEAD9' // --edan-encabezado-bg
const SLATE_50_BG = '#FAFBFC' // td.bg-slate-50
const SLATE_50_TX = '#334155' // color de las celdas bg-slate-50
const SLATE_100_BG = '#F1F5F9' // td.bg-slate-100 (filas TOTAL)
const TOTAL_BORDER = '#64748b' // border 2px de la fila TOTAL
const SLATE_400 = '#94a3b8' // texto NO en tabla 10.1 / sello
const SLATE_500 = '#64748b' // footer / sello
const SLATE_300 = '#cbd5e1' // border footer

const PAGE_W = 612 // LETTER ancho (pt)
const PAGE_H = 792 // LETTER alto (pt)
const M_LEFT = 10 * 2.8346 // 28.35
const M_RIGHT = 10 * 2.8346 // 28.35
const M_TOP = 80 // banda del encabezado (logos 42pt + título) — el bloque header de pdfmake queda limitado a pageMargins.top
const M_BOTTOM = 42 // banda del pie (código, contador y sello) — el bloque footer de pdfmake queda limitado a pageMargins.bottom
const LINE_W = 0.25 // 0.3px ≈ 0.225pt ; se redondea a 0.25 para nitidez
const CELL_Y = 1.8 // padding vertical 2.5px
const CELL_X = 3 // padding horizontal 4px

/** [[ancho, top, derecha, bottom]] helper: conversor de % de la plantilla a ancho pdfmake. */
function wPerc(...percs: number[]): string[] {
  return percs.map((p) => `${p}%`)
}

/* ========================================================================== */
/* Catálogos fijos (espejo de la plantilla y edanFormularioHtml.ts)          */
/* ========================================================================== */

const PROTECCION_CATALOGO = [
  { id: 1, nombre: 'Niñas y Niños' },
  { id: 2, nombre: 'Adolescentes' },
  { id: 3, nombre: 'Mujeres Lactantes' },
  { id: 4, nombre: 'Mujeres Embarazadas' },
  { id: 5, nombre: 'Adultos Mayores' },
  { id: 6, nombre: 'Per. con Discapacidad' },
  { id: 7, nombre: 'Per. con Enfermedad Inhabilitante' }
]

const TIPOS_EVENTO_FALLBACK = [
  { id_tipo_evento: 1, nombre: 'Inundación' },
  { id_tipo_evento: 2, nombre: 'Riada' },
  { id_tipo_evento: 3, nombre: 'Deslizamiento' },
  { id_tipo_evento: 4, nombre: 'Helada' },
  { id_tipo_evento: 5, nombre: 'Granizada' },
  { id_tipo_evento: 6, nombre: 'Sequía' },
  { id_tipo_evento: 7, nombre: 'Incendios' },
  { id_tipo_evento: 8, nombre: 'Tormenta' },
  { id_tipo_evento: 10, nombre: 'Temperaturas extremas' },
  { id_tipo_evento: 11, nombre: 'Temporales de viento' },
  { id_tipo_evento: 12, nombre: 'Nevada' },
  { id_tipo_evento: 13, nombre: 'Derretimiento de glaciares' },
  { id_tipo_evento: 14, nombre: 'Terremotos' },
  { id_tipo_evento: 15, nombre: 'Erupcion volcanica' },
  { id_tipo_evento: 16, nombre: 'Plagas' },
  { id_tipo_evento: 17, nombre: 'Contaminación' },
  { id_tipo_evento: 18, nombre: 'Degradación' },
  { id_tipo_evento: 19, nombre: 'Explosion' },
  { id_tipo_evento: 20, nombre: 'Disturbios sociales' },
  { id_tipo_evento: 21, nombre: 'Accidentes' },
  { id_tipo_evento: 22, nombre: 'Fallas estructurales' },
  { id_tipo_evento: 23, nombre: 'Radiacion' }
]

/* ========================================================================== */
/* Utilidades de texto/celda                                                 */
/* ========================================================================== */

interface CeldaOpts {
  fill?: string
  color?: string
  size?: number
  bold?: boolean
  align?: 'left' | 'center' | 'right'
  noWrap?: boolean
  extraRight?: number
  height?: number
  colSpan?: number
}

/** Celda de tabla estilo `td` de `.edan-table`. */
function cell(text: string | number, opts: CeldaOpts = {}): any {
  const c: any = { text: String(text ?? '') }
  if (opts.fill) c.fillColor = opts.fill
  if (opts.color) c.color = opts.color
  if (opts.size) c.fontSize = opts.size
  if (opts.bold) c.bold = true
  if (opts.align) c.alignment = opts.align
  if (opts.noWrap) c.noWrap = true
  if (opts.colSpan) c.colSpan = opts.colSpan
  if (opts.height) c.margin = [0, opts.height / 2, opts.extraRight || 0, opts.height / 2]
  else if (opts.extraRight) c.margin = [0, 0, opts.extraRight, 0]
  return c
}

/** Celda rótulo (label) = td.bg-slate-50: derecha, 8.5pt, bold, #334155. */
function label(text: string, opts: Partial<CeldaOpts> = {}): any {
  return cell(text, {
    fill: SLATE_50_BG,
    color: SLATE_50_TX,
    size: ENUNCIADO_SIZE,
    bold: true,
    align: opts.align ?? 'right',
    noWrap: true,
    extraRight: 6
  })
}

/** Celda de encabezado = th: #FBEAD9, #475569, bold, centrada. */
function th(text: string, opts: { colSpan?: number; rowSpan?: number } = {}): any {
  return {
    text,
    fillColor: ENCABEZADO_BG,
    color: ENUNCIADO_COLOR,
    fontSize: ENUNCIADO_SIZE,
    bold: true,
    alignment: 'center',
    ...(opts.colSpan ? { colSpan: opts.colSpan } : {}),
    ...(opts.rowSpan ? { rowSpan: opts.rowSpan } : {})
  }
}

/* ========================================================================== */
/* Layouts de tablas (bordes #94a3b8 + padding como el CSS)                  */
/* ========================================================================== */

type TLayout = {
  hLineWidth: (i: number) => number
  vLineWidth: (i: number) => number
  hLineColor: (i: number) => string
  vLineColor: (i: number) => string
  paddingLeft: () => number
  paddingRight: () => number
  paddingTop: () => number
  paddingBottom: () => number
}

function layoutBase(opts: {
  px?: number
  py?: number
  hLine?: (i: number, rowCount: number) => { w: number; color: string }
} = {}): TLayout {
  const px = opts.px ?? CELL_X
  const py = opts.py ?? CELL_Y
  return {
    hLineWidth: (i) => opts.hLine?.(i, 0)?.w ?? LINE_W,
    vLineWidth: () => LINE_W,
    hLineColor: (i) => opts.hLine?.(i, 0)?.color ?? BORDER_COLOR,
    vLineColor: () => BORDER_COLOR,
    paddingLeft: () => px,
    paddingRight: () => px,
    paddingTop: () => py,
    paddingBottom: () => py
  }
}

/** Celda padre `.edan-parent-td` (padding 8px 10px). */
const PARENT_LAYOUT: TLayout = {
  hLineWidth: () => LINE_W,
  vLineWidth: () => LINE_W,
  hLineColor: () => BORDER_COLOR,
  vLineColor: () => BORDER_COLOR,
  paddingLeft: () => 10 * 0.75, // 7.5pt
  paddingRight: () => 10 * 0.75,
  paddingTop: () => 8 * 0.75, // 6pt
  paddingBottom: () => 8 * 0.75
}

/* ========================================================================== */
/* Carga de activos (fuentes TTF + logos) en runtime                         */
/* ========================================================================== */

const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')

interface LogoInfo {
  dataUrl: string
  natW: number
  natH: number
}

let assetsPromise: Promise<{ fonts: any; logos: { l1: LogoInfo; l2: LogoInfo; l3: LogoInfo } }> | null = null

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
    Roboto: { normal: 'Roboto-Regular.ttf', bold: 'Roboto-Bold.ttf' },
    RobotoCondensed: { normal: 'RobotoCondensed-Regular.ttf', bold: 'RobotoCondensed-Bold.ttf' }
  }
  const vfs = {
    'Roboto-Regular.ttf': robotoR,
    'Roboto-Bold.ttf': robotoB,
    'RobotoCondensed-Regular.ttf': rcR,
    'RobotoCondensed-Bold.ttf': rcB
  }
  ;(pdfMake as any).addFontContainer({ vfs, fonts })

  const [l1, l2, l3] = await Promise.all([dims(l1d), dims(l2d), dims(l3d)])
  return {
    fonts,
    logos: {
      l1: { dataUrl: l1d, ...l1 },
      l2: { dataUrl: l2d, ...l2 },
      l3: { dataUrl: l3d, ...l3 }
    }
  }
}

function activosGarantizados() {
  if (!assetsPromise) assetsPromise = cargarActivos()
  return assetsPromise
}

/* ========================================================================== */
/* Preparación de datos (mismo shape que la plantilla)                       */
/* ========================================================================== */

export interface ResultadoPdfEdan {
  pdf: any
  nombreArchivo: string
  totalPaginas?: number
}

function formatDate(str?: string | null): string {
  if (!str) return '----/--/--'
  const parts = String(str).split('T')[0].split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
  return str
}

/** Normaliza `datos` igual que `generarHtmlFormularioEdan` (contenido + matriz). */
function prepararDatos(datos: any, catalogoEventos?: any[]) {
  const data = { ...(datos || {}) }
  data.contenido = construirContenidoFormulario(data)
  data.matriz = matrizGruposPorLocalidad(Array.isArray(data?.localidades) ? data.localidades : [])
  data.catalogo_eventos = catalogoEventos && catalogoEventos.length ? catalogoEventos : TIPOS_EVENTO_FALLBACK
  return data
}

/* ========================================================================== */
/* Encabezado / Pie (por página)                                             */
/* ========================================================================== */

function seccionTitulo(txt: string): any {
  return {
    text: txt.toUpperCase(),
    fontSize: ENUNCIADO_SIZE,
    bold: true,
    color: '#000000',
    characterSpacing: 0,
    margin: [0, 0, 0, 3]
  }
}

function subTitulo(txt: string): any {
  return { text: txt, fontSize: ENUNCIADO_SIZE, bold: true, color: ENUNCIADO_COLOR, margin: [0, 0, 0, 2] }
}

/** Celda contenedora de bloque (sección): celda `.edan-parent-td` + interior. */
function bloqueSection(titulo: string, contenido: any[]): any {
  return {
    table: {
      widths: ['*'],
      body: [[{ stack: [seccionTitulo(titulo), ...contenido] }]]
    },
    layout: PARENT_LAYOUT,
    margin: [0, 0, 0, 2]
  }
}

/** Celdas de relleno en modo prueba (3 filas en blanco). */
function filasPrueba(cols: number, filas = 3): any[][] {
  return Array.from({ length: filas }, () =>
    Array.from({ length: cols }, () => ({ text: '' }))
  )
}

/* ========================================================================== */
/* Construcción del documento                                                */
/* ========================================================================== */

export async function construirDocEdan(datos: any, catalogoEventos?: any[]): Promise<{ doc: any; nombreArchivo: string; codigo: string }> {
  const { logos } = await activosGarantizados()
  const data = prepararDatos(datos, catalogoEventos)
  const c = data.contenido || {}

  const modoPrueba = Boolean(data.modoPrueba)
  const matriz = data.matriz || { grupos: [] }
  const grupoActivo = (idx: number) => modoPrueba || Boolean(matriz.grupos?.[idx]?.activo)
  const seccionActiva = (g: number, s: number) => modoPrueba || Boolean(matriz.grupos?.[g]?.secciones?.[s]?.activo)

  const codigo = String(data.codigo_edan || 'S/C')
  const tipoEventoNombre = String(data.tipo_evento?.nombre || '')

  const activeEvent =
    (data.catalogo_eventos || []).find((e: any) => String(e?.nombre || '').toUpperCase() === tipoEventoNombre.toUpperCase()) ||
    (tipoEventoNombre ? { id_tipo_evento: 0, nombre: tipoEventoNombre } : null)

  const isSaludRelevant = modoPrueba || /INCENDIO|INUNDACION|SEQUIA/i.test(tipoEventoNombre)

  const populationImpactData = Array.isArray(c.impacto_poblacion) ? c.impacto_poblacion : []
  const sum = (k: string) => populationImpactData.reduce((acc: number, g: any) => acc + (Number(g[k]) || 0), 0)
  const totalsPob = { fallecidos: sum('fallecidos'), heridos: sum('heridos'), desaparecidos: sum('desaparecidos') }

  const lista = (v: any): any[] => (Array.isArray(v) ? v : [])
  const firstResponseReqs = Array.isArray(c.primera_respuesta) ? c.primera_respuesta : []
  const healthServices = lista(c.danos_salud)
  const healthNeeds = lista(c.necesidad_salud)
  const vialDamage = lista(c.danos_viales)
  const publicInfra = lista(c.danos_infra_publica)
  const basicServices = Array.isArray(c.servicios_basicos) ? c.servicios_basicos : []
  const eduDamage = lista(c.unidades_educativas)
  const eduPeople = lista(c.afectacion_educacion)
  const housing = lista(c.danos_vivienda)
  const agri = lista(c.danos_agricultura)
  const liveStock = lista(c.danos_pecuarios)
  const prodInfra = lista(c.infra_productiva)
  const proteccion = lista(c.proteccion)
  const humIzq = Array.isArray(c.humanitarias_izq) ? c.humanitarias_izq : []
  const humDer = Array.isArray(c.humanitarias_der) ? c.humanitarias_der : []
  const localidades = Array.isArray(c.localidades) ? c.localidades : []

  const getProtection = (id: number) => proteccion.find((p: any) => p.id === id) || {}

  const responsable = {
    nombre: data.usuario_ugr?.nombre || '---------------------------------',
    cargo: data.usuario_ugr?.cargo || 'UGR Municipal',
    celular: data.usuario_ugr?.celular || '----------',
    correo: data.usuario_ugr?.correo || 'Sin correo registrado'
  }

  const totalesAgri = c.totales_agricultura || {}

  /* ----- Logos (escala por alto, preservando aspecto) ----- */
  const logoNode = (logo: LogoInfo, altoPt: number): any => {
    const ancho = (altoPt * logo.natW) / logo.natH
    return { image: logo.dataUrl, width: ancho, height: altoPt, alignment: 'center' as const }
  }

  const filaLogos = (grande: boolean): any => {
    const hs = grande ? [12, 14, 12] : [10, 12, 10]
    const altos = hs.map((v) => v * 3) // 1 Tailwind step = 0.25rem = 3pt
    return {
      columns: [
        { ...logoNode(logos.l1, altos[0]), alignment: 'left' as const, width: (altos[0] * logos.l1.natW) / logos.l1.natH },
        { ...logoNode(logos.l2, altos[1]), width: (altos[1] * logos.l2.natW) / logos.l2.natH },
        { ...logoNode(logos.l3, altos[2]), alignment: 'right' as const, width: (altos[2] * logos.l3.natW) / logos.l3.natH }
      ],
      columnGap: 0,
      margin: [0, 0, 0, 4]
    }
  }

  const headerTop = (currentPage: number): any => {
    const logosRow = filaLogos(currentPage === 1)
    if (currentPage === 1) {
      const tituloTable = {
        table: {
          widths: ['62%', '38%'],
          body: [
            [
              {
                text: 'EVALUACIÓN DE DAÑOS Y ANÁLISIS DE NECESIDADES (EDAN)',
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
                      { text: 'Código EDAN: ', fontSize: 8.5, bold: true, color: SLATE_50_TX, alignment: 'right' },
                      { text: codigo, fontSize: 11, bold: true, color: '#0f172a', alignment: 'left', margin: [2, 0, 0, 0] }
                    ]
                  }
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

  const footerBottom = (currentPage: number, pageCount: number): any => {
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
            { text: `Código EDAN: ${codigo}`, fontSize: 7, color: SLATE_500, margin: [0, 6, 0, 0] },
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

  /* ------------------------------------------------------------------ */
  /* Contenido por sección (mismo orden y visibilidad que la plantilla) */
  /* ------------------------------------------------------------------ */

  /* --- 1. DATOS GENERALES --- */
  const tablaDep = {
    table: {
      widths: ['auto', '*'],
      body: [
        [label('Departamento:'), cell(data.departamento?.nombre || '----------------')],
        [label('Provincia:'), cell(data.provincia?.nombre || '----------------')],
        [label('Municipio:'), cell(data.municipio?.nombre || '----------------')],
        [
          label('N° Localidades afectadas:'),
          cell(data.num_localidades || 0, { align: 'center', color: RESPUESTA_COLOR })
        ]
      ]
    },
    layout: layoutBase()
  }

  const alcaldeNombre = data.usuario_alcalde?.nombre || data.alc_nombre || 'Sin registrar'
  const alcaldeCel = data.usuario_alcalde?.celular || data.alc_celular || '---'
  const tablaAlcalde = {
    table: {
      widths: wPerc(35, 35, 30),
      body: [
        [
          { text: 'Nombre del alcalde municipal', colSpan: 2, fillColor: SLATE_50_BG, alignment: 'center', fontSize: ENUNCIADO_SIZE, bold: true, color: SLATE_50_TX },
          {},
          { text: 'Celular', fillColor: SLATE_50_BG, alignment: 'center', fontSize: ENUNCIADO_SIZE, bold: true, color: SLATE_50_TX }
        ],
        [
          { text: alcaldeNombre, colSpan: 2, alignment: 'center', fontSize: RESPUESTA_SIZE },
          {},
          { text: alcaldeCel, alignment: 'center', fontSize: RESPUESTA_SIZE }
        ],
        [
          { text: 'Fecha llenado formulario', fillColor: SLATE_50_BG, alignment: 'center', fontSize: ENUNCIADO_SIZE, bold: true, color: SLATE_50_TX },
          { text: 'Fecha evento adverso', fillColor: SLATE_50_BG, alignment: 'center', fontSize: ENUNCIADO_SIZE, bold: true, color: SLATE_50_TX },
          { text: 'Hora evento adverso', fillColor: SLATE_50_BG, alignment: 'center', fontSize: ENUNCIADO_SIZE, bold: true, color: SLATE_50_TX }
        ],
        [
          { text: formatDate(data.fecha_llenado), alignment: 'center', fontSize: RESPUESTA_SIZE },
          { text: formatDate(data.fecha_evento), alignment: 'center', fontSize: RESPUESTA_SIZE },
          { text: data.hora_evento || '--:--', alignment: 'center', fontSize: RESPUESTA_SIZE }
        ]
      ]
    },
    layout: layoutBase(),
    alignment: 'center'
  }

  const sec1 = bloqueSection('1. DATOS GENERALES', [
    {
      columns: [
        { table: tablaDep.table, layout: layoutBase(), width: '50%' },
        { table: tablaAlcalde.table, layout: layoutBase(), width: '50%', margin: [4, 0, 0, 0] }
      ],
      columnGap: 4,
      margin: [0, 2, 0, 0]
    }
  ])

  /** Tabla de pares label/valor (estilo fila única). */
  const tabla2 = {
    table: {
      widths: wPerc(17, 16, 17, 16, 17, 16),
      body: [
        [
          label('2.1. Total Población Afectada:'),
          cell(data.total_poblacion_afectada || 0, { align: 'center' }),
          label('2.2. Total de Familias Afectadas:'),
          cell(data.total_familias_afectadas || 0, { align: 'center' }),
          label('2.3. Total de Familias damnificadas:'),
          cell(data.total_familias_damnificadas || 0, { align: 'center' })
        ]
      ]
    },
    layout: layoutBase()
  }

  const sec2 = bloqueSection('2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA', [tabla2])

  /* --- 3. INFORMACIÓN DEL MUNICIPIO AFECTADO --- */
  const sec3Contenido: any[] = []
  sec3Contenido.push(
    subTitulo('3.1. Tipo de Evento Adverso.'),
    {
      table: {
        widths: ['auto', '*'],
        body: [[label('Evento:'), cell(activeEvent?.nombre || '----------------')]]
      },
      layout: layoutBase(),
      margin: [0, 0, 0, 4]
    }
  )

  if (seccionActiva(0, 0)) {
    const cuerpo3d2: any[][] = populationImpactData.map((g: any) => [
      cell(g.nombre || '', { fill: SLATE_50_BG, color: SLATE_50_TX, align: 'right', extraRight: 6 }),
      cell(Number(g.fallecidos) || 0, { align: 'center' }),
      cell(Number(g.heridos) || 0, { align: 'center' }),
      cell(Number(g.desaparecidos) || 0, { align: 'center' }),
      cell(g.observaciones || '', { size: 7.5 })
    ])
    const filaTotalIdx = cuerpo3d2.length + 1 // línea sobre la fila TOTAL (después de header + datos)
    cuerpo3d2.push([
      cell('TOTAL', { fill: SLATE_100_BG, bold: true, align: 'center' }),
      cell(totalsPob.fallecidos, { fill: SLATE_100_BG, align: 'center', bold: true }),
      cell(totalsPob.heridos, { fill: SLATE_100_BG, align: 'center', bold: true }),
      cell(totalsPob.desaparecidos, { fill: SLATE_100_BG, align: 'center', bold: true }),
      cell('', { fill: SLATE_100_BG })
    ])
    sec3Contenido.push(
      subTitulo('3.2. Impacto en la Población por el Desastre o Emergencia.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(30, 15, 15, 15, 25),
          body: [
            [
              th('Grupo Etario'),
              th('Nro. Fallecidos'),
              th('Nro. Heridos'),
              th('Nro. Desaparecidos'),
              th('Observaciones:')
            ],
            ...cuerpo3d2
          ]
        },
        layout: layoutBase({
          hLine: (i) =>
            i === 0 || i === filaTotalIdx ? { w: 1.5, color: TOTAL_BORDER } : { w: LINE_W, color: BORDER_COLOR }
        }),
        margin: [0, 0, 0, 4]
      }
    )
  }

  if (seccionActiva(0, 1)) {
    const cuerpo3d3: any[][] = firstResponseReqs.map((r: any) => [
      cell(r.name || '', { fill: SLATE_50_BG, color: SLATE_50_TX, align: 'right', extraRight: 6 }),
      cell(r.value ? 'SI' : 'NO', { align: 'center', bold: true, color: r.value ? '#000000' : SLATE_400 }),
      cell(r.obs || '', { size: 7.5 })
    ])
    sec3Contenido.push(
      subTitulo('3.3. Necesidades en Primera Respuesta'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(35, 25, 40),
          body: [
            [th('Equipo'), th('Requerimiento (Si/No)'), th('Observaciones')],
            ...cuerpo3d3
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  const sec3 = bloqueSection('3. INFORMACIÓN DEL MUNICIPIO AFECTADO', sec3Contenido)

  /* --- 4. SALUD --- */
  const sec4Contenido: any[] = []
  if (seccionActiva(1, 0)) {
    const cuerpo4d1: any[][] =
      healthServices.length > 0
        ? healthServices.map((it: any, idx: number) => [
            cell(idx + 1, { align: 'center' }),
            cell(it.nombre || '', {}),
            cell(it.localidad || '', {}),
            cell(it.nivel1 ? 'X' : '', { align: 'center' }),
            cell(it.nivel2 ? 'X' : '', { align: 'center' }),
            cell(it.nivel3 ? 'X' : '', { align: 'center' }),
            cell(it.dano_parcial ? 'X' : '', { align: 'center' }),
            cell(it.dano_total ? 'X' : '', { align: 'center' }),
            cell(Number(it.medicos) || 0, { align: 'center' }),
            cell(Number(it.enfermeras) || 0, { align: 'center' }),
            cell(Number(it.otros) || 0, { align: 'center' })
          ])
        : modoPrueba
          ? filasPrueba(11)
          : [[cell('', { colSpan: 11, height: 14 })]]
    sec4Contenido.push(
      subTitulo('4.1. Daños en Servicios de Salud.'),
      {
        table: {
          headerRows: 2,
          widths: wPerc(4, 22, 18, 6, 6, 6, 8, 8, 7, 7, 8),
          body: [
            [
              th('N°', { rowSpan: 2 }),
              th('Nombre del Establecimiento de Salud', { rowSpan: 2 }),
              th('Localidad/Comunidad', { rowSpan: 2 }),
              th('Nivel de Atención', { colSpan: 3 }),
              {},
              {},
              th('Daño Parcial', { rowSpan: 2 }),
              th('Daño Total', { rowSpan: 2 }),
              th('Personal de Salud Afectado', { colSpan: 3 }),
              {},
              {}
            ],
            [
              {},
              {},
              {},
              th('1er'),
              th('2do'),
              th('3er'),
              {},
              {},
              th('N° Med.'),
              th('N° Enf.'),
              th('N° Otros')
            ],
            ...cuerpo4d1
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }

  if (seccionActiva(1, 1) && isSaludRelevant) {
    const bucketOf = (it: any) => String(it?.bucket || '')
    const numeroSi = (it: any, b: string) => (bucketOf(it) === b ? Number(it.personas) || 0 : 0)
    const cuerpo4d2: any[][] =
      healthNeeds.length > 0
        ? healthNeeds.map((it: any) => [
            cell(it.localidad || '', { fill: SLATE_50_BG, color: SLATE_50_TX, align: 'right', extraRight: 6, bold: true }),
            cell(numeroSi(it, 'incendio'), { align: 'center', bold: true }),
            cell(numeroSi(it, 'inundacion'), { align: 'center', bold: true }),
            cell(numeroSi(it, 'sequia'), { align: 'center', bold: true }),
            cell(numeroSi(it, 'otras'), { align: 'center', bold: true }),
            cell(it.otras_necesidades || 'Ninguna', { size: 7.5 }),
            cell(it.observaciones || '', { size: 7.5 })
          ])
        : modoPrueba
          ? filasPrueba(7)
          : [[cell('', { colSpan: 7, height: 14 })]]
    sec4Contenido.push(
      subTitulo('4.2 Necesidades en Salud.'),
      {
        table: {
          headerRows: 2,
          widths: wPerc(22, 7, 7, 7, 7, 25, 25),
          body: [
            [
              th('Localidad / Comunidad', { rowSpan: 2 }),
              th('Botiquín (Nro. Personas que requieren atención inmediata)', { colSpan: 4 }),
              {},
              {},
              {},
              th('Otras Necesidades', { rowSpan: 2 }),
              th('Observaciones', { rowSpan: 2 })
            ],
            [{}, th('Incendio'), th('Inundación'), th('Sequia'), th('Otras'), {}, {}],
            ...cuerpo4d2
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  const sec4 = grupoActivo(1) ? bloqueSection('4. SALUD', sec4Contenido) : null

  /* --- 5. IMPACTO EN INFRAESTRUCTURAS --- */
  const sec5Contenido: any[] = []
  if (seccionActiva(2, 0)) {
    const cuerpo5d1: any[][] =
      vialDamage.length > 0
        ? vialDamage.map((it: any) => [
            cell(it.via ? 'Vía de Acceso' : it.puente ? 'Puente' : 'Camino Principal', {
              fill: SLATE_50_BG,
              color: SLATE_50_TX,
              align: 'right',
              extraRight: 6
            }),
            cell(it.tramo || '', {}),
            cell(it.dano_parcial ? it.km_danio : '-', { align: 'center' }),
            cell(it.dano_total ? it.km_danio : '-', { align: 'center' }),
            cell(it.necesidades_inmediatas || '', { size: 7.5 }),
            cell(it.observaciones || '', { size: 7.5 })
          ])
        : modoPrueba
          ? filasPrueba(6)
          : [[cell('', { colSpan: 6, height: 14 })]]
    sec5Contenido.push(
      subTitulo('5.1 Daños en Infraestructura Vial.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(22, 20, 12, 12, 17, 17),
          body: [
            [
              th('Vias de Acceso/Puentes'),
              th('Tramo Loc./Loc.'),
              th('Daño Parcial (Km.)'),
              th('Daño Total (Km.)'),
              th('Necesidades Inmediatas'),
              th('Observaciones')
            ],
            ...cuerpo5d1
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  if (seccionActiva(2, 1)) {
    const cuerpo5d2: any[][] =
      publicInfra.length > 0
        ? publicInfra.map((it: any, idx: number) => [
            cell(idx + 1, { align: 'center' }),
            cell(it.comunidad || '', {}),
            cell(it.tipo_estructura || '', { bold: true }),
            cell(it.dano_parcial ? 'X' : '', { align: 'center' }),
            cell(it.dano_total ? 'X' : '', { align: 'center' }),
            cell(it.observaciones || '', { size: 7.5 })
          ])
        : modoPrueba
          ? filasPrueba(6)
          : [[cell('', { colSpan: 6, height: 14 })]]
    sec5Contenido.push(
      subTitulo('5.2 Daños en Infraestructura Pública.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(5, 25, 25, 12, 12, 21),
          body: [
            [th('N°'), th('Localidad / Comunidad'), th('Tipo de Estructura'), th('Daño Parcial'), th('Daño Total'), th('Observaciones')],
            ...cuerpo5d2
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  const sec5 = grupoActivo(2) ? bloqueSection('5. IMPACTO EN INFRAESTRUCTURAS', sec5Contenido) : null

  /* --- 6. IMPACTO EN SERVICIOS BÁSICOS --- */
  const cuerpo6: any[][] = basicServices.map((s: any) => [
    cell(s.name || '', { fill: SLATE_50_BG, color: SLATE_50_TX, align: 'right', extraRight: 6 }),
    cell(s.dano_parcial ? 'X' : '', { align: 'center' }),
    cell(s.dano_total ? 'X' : '', { align: 'center' }),
    cell(s.necesidades || '', { size: 7.5 }),
    cell(s.observaciones || '', { size: 7.5 })
  ])
  const sec6 = grupoActivo(3)
    ? bloqueSection('6. IMPACTO EN SERVICIOS BÁSICOS', [
        subTitulo('6.1. Daño en Servicios Básicos.'),
        {
          table: {
            headerRows: 1,
            widths: wPerc(25, 12, 12, 26, 25),
            body: [
              [th('Descripción'), th('Daño Parcial'), th('Daño Total'), th('Necesidades Inmediatas'), th('Observaciones')],
              ...cuerpo6
            ]
          },
          layout: layoutBase(),
          margin: [0, 0, 0, 4]
        }
      ])
    : null

  /* --- 7. IMPACTO EN EDUCACIÓN --- */
  const sec7Contenido: any[] = []
  if (seccionActiva(4, 0)) {
    const cuerpo7d1: any[][] =
      eduDamage.length > 0
        ? eduDamage.map((it: any, idx: number) => [
            cell(idx + 1, { align: 'center' }),
            cell(it.nombre || '', {}),
            cell(it.comunidad || '', {}),
            cell(it.dano_parcial ? 'X' : '', { align: 'center' }),
            cell(it.dano_total ? 'X' : '', { align: 'center' }),
            cell(it.suspension_clases ? 'X' : '', { align: 'center' }),
            cell(!it.suspension_clases ? 'X' : '', { align: 'center' }),
            cell(it.perdida_material ? 'X' : '', { align: 'center' }),
            cell(!it.perdida_material ? 'X' : '', { align: 'center' }),
            cell(it.funciona_albergue ? 'X' : '', { align: 'center' }),
            cell(!it.funciona_albergue ? 'X' : '', { align: 'center' })
          ])
        : modoPrueba
          ? filasPrueba(11)
          : [[cell('', { colSpan: 11, height: 14 })]]
    sec7Contenido.push(
      subTitulo('7.1. Daños en Unidades Educativas.'),
      {
        table: {
          headerRows: 2,
          widths: wPerc(4, 25, 20, 9, 8, 6, 6, 6, 6, 5, 5),
          body: [
            [
              th('N°', { rowSpan: 2 }),
              th('Nombre del Establecimiento Educativo', { rowSpan: 2 }),
              th('Comunidad', { rowSpan: 2 }),
              th('Daño Parcial', { rowSpan: 2 }),
              th('Daño Total', { rowSpan: 2 }),
              th('Suspensión de clases', { colSpan: 2 }),
              {},
              th('Se perdió material ed.', { colSpan: 2 }),
              {},
              th('Funciona albergue', { colSpan: 2 }),
              {}
            ],
            [{}, {}, {}, {}, {}, th('SI'), th('NO'), th('SI'), th('NO'), th('SI'), th('NO')],
            ...cuerpo7d1
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )

    const cuerpo7d2: any[][] =
      eduPeople.length > 0
        ? eduPeople.map((it: any) => {
            const est = Number(it.estudiantes) || 0
            const pro = Number(it.profesores) || 0
            const adm = Number(it.administrativos) || 0
            return [
              cell(it.nombre || '', {}),
              cell(est, { align: 'center' }),
              cell(pro, { align: 'center' }),
              cell(adm, { align: 'center' }),
              cell(est + pro + adm, { align: 'center', bold: true }),
              cell(it.observaciones || '', { size: 7.5 })
            ]
          })
        : modoPrueba
          ? filasPrueba(6)
          : [[cell('', { colSpan: 6, height: 14 })]]
    sec7Contenido.push(
      subTitulo('7.2. Afectación a Alumnos, Profesores y Administrativos.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(30, 15, 15, 15, 10, 15),
          body: [
            [
              th('Establecimiento Educativo'),
              th('N° Estudiantes'),
              th('N° Profesores'),
              th('N° Adminis.'),
              th('Total afectados'),
              th('Observaciones')
            ],
            ...cuerpo7d2
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  const sec7 = grupoActivo(4) ? bloqueSection('7. IMPACTO EN EDUCACIÓN', sec7Contenido) : null

  /* --- 8. IMPACTO EN VIVIENDA --- */
  const cuerpo8: any[][] =
    housing.length > 0
      ? housing.map((it: any) => [
          cell(it.comunidad || '', { fill: SLATE_50_BG, color: SLATE_50_TX, align: 'right', extraRight: 6 }),
          cell(Number(it.dano_parcial) || 0, { align: 'center' }),
          cell(Number(it.dano_total) || 0, { align: 'center' }),
          cell(it.necesidades_inmediatas || '', { size: 7.5 }),
          cell(it.observaciones || '', { size: 7.5 })
        ])
      : modoPrueba
        ? filasPrueba(5)
        : [[cell('', { colSpan: 5, height: 14 })]]
  const sec8 = grupoActivo(5)
    ? bloqueSection('8. IMPACTO EN VIVIENDA', [
        subTitulo('8.1. Daños en Vivienda.'),
        {
          table: {
            headerRows: 1,
            widths: wPerc(30, 18, 18, 17, 17),
            body: [
              [
                th('Comunidad'),
                th('N° Viviendas Daño Parcial'),
                th('N° Viviendas Daño Total'),
                th('Necesidades Inmediatas'),
                th('Observaciones')
              ],
              ...cuerpo8
            ]
          },
          layout: layoutBase(),
          margin: [0, 0, 0, 4]
        }
      ])
    : null

  /* --- 9. IMPACTO AGROPECUARIO --- */
  const sec9Contenido: any[] = []
  if (seccionActiva(6, 0)) {
    const cuerpo9d1: any[][] =
      agri.length > 0
        ? agri.map((it: any, idx: number) => [
            cell(idx + 1, { align: 'center' }),
            cell(it.tipo_cultivo || '', { bold: true }),
            cell(Number(it.hectareas_afectadas) || 0, { align: 'center' }),
            cell(Number(it.hectareas_perdidas) || 0, { align: 'center' }),
            cell(it.necesidades_inmediatas || '', { size: 7.5 }),
            cell(it.observaciones || '', { size: 7.5 })
          ])
        : modoPrueba
          ? filasPrueba(6)
          : [[cell('', { colSpan: 6, height: 14 })]]
    if (agri.length > 0) {
      cuerpo9d1.push([
        cell('TOTAL Has.', { colSpan: 2, align: 'right', fill: SLATE_100_BG }),
        {},
        cell(Number(totalesAgri.hectareas_afectadas) || 0, { align: 'center', fill: SLATE_100_BG }),
        cell(Number(totalesAgri.hectareas_perdidas) || 0, { align: 'center', fill: SLATE_100_BG }),
        cell('', { colSpan: 2, fill: SLATE_100_BG }),
        {}
      ])
    }
    sec9Contenido.push(
      subTitulo('9.1. Daños y Necesidades en Agricultura.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(5, 25, 15, 15, 20, 20),
          body: [
            [
              th('N°'),
              th('Tipo Cultivo'),
              th('Has. Afectadas'),
              th('Has. Perdidas'),
              th('Necesidades Inmediatas'),
              th('Observaciones')
            ],
            ...cuerpo9d1
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  if (seccionActiva(6, 1)) {
    const cuerpo9d2: any[][] =
      liveStock.length > 0
        ? liveStock.map((it: any) => [
            cell(it.especie?.nombre || it.tipo || 'Especie', {
              fill: SLATE_50_BG,
              color: SLATE_50_TX,
              align: 'right',
              extraRight: 6
            }),
            cell(it.raza || 'Criolla', {}),
            cell(Number(it.animales_afectados) || 0, { align: 'center' }),
            cell(Number(it.animales_muertos) || 0, { align: 'center' }),
            cell(it.necesidades_inmediatas || '', { size: 7.5 })
          ])
        : modoPrueba
          ? filasPrueba(5)
          : [[cell('', { colSpan: 5, height: 14 })]]
    sec9Contenido.push(
      subTitulo('9.2. Daños y Necesidades Pecuarias.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(25, 18, 18, 18, 21),
          body: [
            [th('Tipo (Especie)'), th('Raza'), th('N° Animales Afectados'), th('N° Animales Muertos'), th('Necesidades Inmediatas')],
            ...cuerpo9d2
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  if (seccionActiva(6, 2)) {
    const cuerpo9d3: any[][] =
      prodInfra.length > 0
        ? prodInfra.map((it: any) => [
            cell(it.tipo || '', { fill: SLATE_50_BG, color: SLATE_50_TX, align: 'right', extraRight: 6 }),
            cell(Number(it.dano_parcial) || 0, { align: 'center' }),
            cell(Number(it.dano_total) || 0, { align: 'center' })
          ])
        : modoPrueba
          ? filasPrueba(3)
          : [[cell('', { colSpan: 3, height: 14 })]]
    sec9Contenido.push(
      subTitulo('9.3. Daño Infra. Productiva.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(40, 30, 30),
          body: [[th('Tipo'), th('N° Daño Parcial'), th('N° Daño Total')], ...cuerpo9d3]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  const sec9 = grupoActivo(6) ? bloqueSection('9. IMPACTO AGROPECUARIO', sec9Contenido) : null

  /* --- 10. IMPACTO EN PROTECCIÓN --- */
  const sec10Contenido: any[] = []
  if (seccionActiva(7, 0)) {
    const cuerpo10: any[][] = PROTECCION_CATALOGO.map((vun, idx) => {
      const d = getProtection(vun.id)
      return [
        cell(idx + 1, { align: 'center', fill: SLATE_50_BG }),
        label(vun.nombre),
        cell(Number(d.mujeres) || 0, { align: 'center' }),
        cell(Number(d.hombres) || 0, { align: 'center' }),
        cell(Number(d.total) || 0, { align: 'center', fill: SLATE_100_BG }),
        cell(d.apoyo ? 'SI' : 'NO', { align: 'center', bold: true, color: d.apoyo ? '#000000' : SLATE_400 }),
        cell(d.reposicion ? 'SI' : 'NO', { align: 'center', bold: true, color: d.reposicion ? '#000000' : SLATE_400 }),
        cell(d.observaciones || '', { size: 7.5 })
      ]
    })
    sec10Contenido.push(
      subTitulo('10.1. Necesidades de Protección.'),
      {
        table: {
          headerRows: 1,
          widths: wPerc(4, 28, 10, 10, 8, 12, 14, 14),
          body: [
            [
              th('N°'),
              th('Población en situación de mayor vulnerabilidad'),
              th('N° Mujeres'),
              th('N° Hombres'),
              th('Total'),
              th('Apoyo Psicosocial'),
              th('Necesidad Reposición Doc.'),
              th('Observaciones')
            ],
            ...cuerpo10
          ]
        },
        layout: layoutBase(),
        margin: [0, 0, 0, 4]
      }
    )
  }
  const sec10 = grupoActivo(7) ? bloqueSection('10. IMPACTO EN PROTECCIÓN', sec10Contenido) : null

  /* --- 11. NECESIDADES HUMANITARIAS --- */
  const humItems: any[] = [...humIzq, ...humDer].filter((it) => it && it.name)
  const cuerpo11: any[][] =
    humItems.length > 0
      ? humItems.map((it: any) => [
          cell(it.name, { fill: SLATE_50_BG, color: SLATE_50_TX, align: 'right', extraRight: 6, noWrap: true }),
          cell(it.active ? 'X' : '', { align: 'center', bold: true, noWrap: true }),
          cell(it.obs || '', { size: 7.5 })
        ])
      : modoPrueba
        ? filasPrueba(9)
        : []
  const sec11 = grupoActivo(8)
    ? {
        table: {
          widths: ['*'],
          body: [
            [
              {
                stack: [
                  seccionTitulo('11. NECESIDADES HUMANITARIAS'),
                  cuerpo11.length
                    ? {
                        table: {
                          headerRows: 1,
                          widths: ['auto', 'auto', '*'],
                          body: [[th('Ayuda Humanitaria'), th('SI'), th('Observaciones')], ...cuerpo11]
                        },
                        layout: layoutBase(),
                        margin: [0, 0, 0, 2]
                      }
                    : { text: '' }
                ]
              }
            ]
          ]
        },
        layout: PARENT_LAYOUT,
        margin: [0, 0, 0, 2]
      }
    : null

  /* --- 12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS --- */
  const cuerpo12: any[][] =
    localidades.length > 0
      ? localidades.map((l: any, i: number) => [
          cell(i + 1, { align: 'center', fill: SLATE_50_BG }),
          cell(l?.nombre || l?.etiqueta_lugar || l?.etiqueta || '', {})
        ])
      : modoPrueba
        ? filasPrueba(2, 1)
        : [[cell('', { colSpan: 2, height: 14 })]]
  const sec12 = bloqueSection('12. NOMBRE DE LAS COMUNIDADES/LOCALIDADES/BARRIOS AFECTADOS', [
    {
      table: {
        headerRows: 1,
        widths: wPerc(5, 95),
        body: [[th('N°'), th('Com./Loc./Barrio')], ...cuerpo12]
      },
      layout: layoutBase(),
      margin: [0, 0, 0, 4]
    }
  ])

  /* --- Responsable de llenado (tabla sin fondo naranja ni bordes en th) --- */
  const secResponsable = {
    table: {
      widths: wPerc(34, 22, 22, 22),
      body: [
        [
          { text: 'Nombre y apellido del responsable de llenar el formulario:', fontSize: 8, bold: true, color: SLATE_50_TX, alignment: 'center' },
          { text: 'Cargo:', fontSize: 8, bold: true, color: SLATE_50_TX, alignment: 'center' },
          { text: 'Fono / Celular:', fontSize: 8, bold: true, color: SLATE_50_TX, alignment: 'center' },
          { text: 'Correo electrónico:', fontSize: 8, bold: true, color: SLATE_50_TX, alignment: 'center' }
        ],
        [
          { text: responsable.nombre, alignment: 'center', fontSize: RESPUESTA_SIZE },
          { text: responsable.cargo, alignment: 'center', fontSize: RESPUESTA_SIZE },
          { text: responsable.celular, alignment: 'center', fontSize: RESPUESTA_SIZE },
          { text: responsable.correo, alignment: 'center', fontSize: RESPUESTA_SIZE }
        ]
      ]
    },
    layout: {
      hLineWidth: (i: number) => (i === 1 ? LINE_W : 0),
      vLineWidth: (i: number) => (i === 1 ? LINE_W : 0),
      hLineColor: () => BORDER_COLOR,
      vLineColor: () => BORDER_COLOR,
      paddingLeft: () => 4,
      paddingRight: () => 4,
      paddingTop: () => 4,
      paddingBottom: () => 4
    },
    margin: [0, 0, 0, 6]
  }

  /* --- Declaración jurada (banner) --- */
  const diamante = {
    text: 'EL PRESENTE DOCUMENTO TIENE CARÁCTER DE DECLARACIÓN JURADA, SIENDO DE EXCLUSIVA RESPONSABILIDAD DEL RESPONSABLE DEL LLENADO, LA AUTENTICIDAD Y VERACIDAD DE LA INFORMACIÓN INCLUIDA EN EL MISMO',
    fontSize: 7.5,
    uppercase: true,
    alignment: 'center',
    color: '#0f172a',
    margin: [6, 6, 6, 6]
  }
  const secDeclaracion = {
    table: {
      widths: ['*'],
      body: [[diamante]]
    },
    layout: layoutBase(),
    margin: [0, 0, 0, 2]
  }

  /* ------------------------- Ensamblado final ------------------------- */
  const body: any[] = []
  body.push(sec1)
  body.push(sec2)
  body.push(sec3)
  if (sec4) body.push(sec4)
  if (sec5) body.push(sec5)
  if (sec6) body.push(sec6)
  if (sec7) body.push(sec7)
  if (sec8) body.push(sec8)
  if (sec9) body.push(sec9)
  if (sec10) body.push(sec10)
  if (sec11) body.push(sec11)
  body.push(sec12)
  body.push(secResponsable)
  body.push(secDeclaracion)

  const nombreArchivo = `EDAN_${String(data.codigo_edan || 'Bolivia').replace(/\//g, '-')}.pdf`

  const doc: any = {
    pageSize: { width: PAGE_W, height: PAGE_H },
    pageMargins: [M_LEFT, M_TOP, M_RIGHT, M_BOTTOM],
    defaultStyle: { font: 'Roboto', fontSize: RESPUESTA_SIZE, color: RESPUESTA_COLOR },
    header: headerTop,
    footer: footerBottom,
    content: body
  }

  return { doc, nombreArchivo, codigo }
}

/* ========================================================================== */
/* API pública                                                               */
/* ========================================================================== */

/** Genera el PDF vectorial y lo devuelve listo para `.download()` / `.getBlob()`. */
export async function generarPdfEdan(datos: any, catalogoEventos?: any[]): Promise<ResultadoPdfEdan> {
  const { doc, nombreArchivo } = await construirDocEdan(datos, catalogoEventos)
  const pdf = pdfMake.createPdf(doc)
  return { pdf, nombreArchivo }
}

/** Genera y descarga directamente el PDF vectorial. */
export async function descargarEdanPdf(datos: any, catalogoEventos?: any[]): Promise<{ nombreArchivo: string }> {
  const { pdf, nombreArchivo } = await generarPdfEdan(datos, catalogoEventos)
  pdf.download(nombreArchivo)
  return { nombreArchivo }
}