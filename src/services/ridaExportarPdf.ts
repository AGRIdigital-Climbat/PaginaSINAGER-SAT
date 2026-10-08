import pdfMake from 'pdfmake/build/pdfmake'
import { activosGarantizados, fechaCorta, type ResultadoPdfRida } from './ridaPdfMake'
import type {
  EventoReporte,
  ReporteSeccion,
  ReporteGrupoEtario,
  ReporteCapacidadesGrupo,
  ReporteNecesidadFamilia,
  ReporteFormulario
} from '../types/rida'

/**
 * PDF «Exportar RIDA» — reporte consolidado del evento desde
 * `GET /rida/evento/reporte`.
 *
 * Estructura (diseño en evolución, paso a paso):
 *   Portada: título + código RIDA, y tarjeta redondeada
 *            «Información general del RIDA» (ubicación, tipo de evento,
 *            fecha y hora, UGR, alcalde, fecha de habilitación).
 *   I.  Resumen del evento (cuadro de localidades, KPIs, avance y tablas).
 *   II. Detalle por localidad — cada localidad en página propia con barra
 *       de capítulo numerada (II.1, II.2, …).
 */

/* ═══════ Paleta y métricas ═══════ */

const BLUE = '#2980B9'
const BLUE_DARK = '#0C4A6E'
const BLUE_SOFT = '#EAF3FB'
const TEAL = '#0F766E' // acento secundario (4º KPI)
const TEAL_SOFT = '#E6F4F1'
const INK = '#0F172A'
const MUTED = '#64748B'
const FAINT = '#94A3B8'
const LINE = '#E2E8F0'
const BG = '#F8FAFC'
const WHITE = '#FFFFFF'
const ROW_ALT = '#F9FBFD' // fila alterna en tablas
const GREEN = '#15803D'
const AMBER = '#B45309'

const PAGE_W = 612
const PAGE_H = 792
const M_LEFT = 44
const M_RIGHT = 44
const M_TOP = 76 // logos (38 pt) + regla, sin espacio muerto arriba
const M_BOTTOM = 46
const CONTENT_W = PAGE_W - M_LEFT - M_RIGHT // 524

/* Portada: la tarjeta de información general es una tabla-panel nativa
   (encabezado azul + campos), sin SVG. */

/* ═══════ Layouts ═══════ */

/* Tabla de datos: cabecera azul sólida (texto blanco), filas alternadas
   (rayada) y fila Total respetada en azul suave. `dontBreakRows` evita
   partir filas entre páginas. */
const layoutTablaDatos: any = {
  hLineWidth: (i: number, node: any) => (i === 0 || i === node.table.body.length ? 0.8 : 0.35),
  vLineWidth: () => 0,
  hLineColor: () => LINE,
  vLineColor: () => 'transparent',
  paddingLeft: () => 5,
  paddingRight: () => 5,
  paddingTop: () => 4,
  paddingBottom: () => 4,
  fillColor: (rowIndex: number, node: any) => {
    if (rowIndex === 0) return BLUE
    const row = node?.table?.body?.[rowIndex]
    if (row?.some((c: any) => c?.fillColor === BLUE_SOFT)) return BLUE_SOFT
    return rowIndex % 2 === 0 ? ROW_ALT : WHITE
  }
}

const layoutSinBordes: any = {
  hLineWidth: () => 0,
  vLineWidth: () => 0,
  hLineColor: () => 'transparent',
  vLineColor: () => 'transparent',
  paddingLeft: () => 4,
  paddingRight: () => 4,
  paddingTop: () => 3,
  paddingBottom: () => 3
}

/* ═══════ Bloques base ═══════ */

function regla(color = LINE, grosor = 0.5, ancho = CONTENT_W, margen: [number, number, number, number] = [0, 2, 0, 4]): any {
  return { canvas: [{ type: 'line', x1: 0, y1: 0, x2: ancho, y2: 0, lineWidth: grosor, lineColor: color }], margin: margen }
}

function tituloSeccion(numeral: string, texto: string, extra: any = {}): any {
  return {
    columns: [
      {
        text: numeral,
        fontSize: 9.5,
        bold: true,
        color: '#FFFFFF',
        fillColor: BLUE,
        alignment: 'center',
        margin: [0, 2.5, 0, 2.5],
        width: numeral.length > 2 ? 30 : 22
      },
      { text: texto, fontSize: 11.5, bold: true, color: INK, margin: [9, 3, 0, 0] }
    ],
    columnGap: 0,
    margin: [0, 8, 0, 2],
    ...extra
  }
}

function barraCapitulo(numeral: string, nombre: string, derecha: string, extra: any = {}): any {
  return {
    table: {
      widths: [34, '*', 'auto'],
      body: [[
        // Bitono: numeral en azul más oscuro, cuerpo en azul RIDA.
        { text: numeral, fontSize: 9, bold: true, color: WHITE, alignment: 'center', margin: [0, 5, 0, 5], fillColor: BLUE_DARK },
        { text: nombre, fontSize: 11, bold: true, color: WHITE, margin: [6, 5, 0, 5], fillColor: BLUE },
        { text: derecha, fontSize: 8, color: '#DCEBF7', alignment: 'right', margin: [0, 5.5, 2, 5], fillColor: BLUE }
      ]]
    },
    layout: layoutSinBordes,
    margin: [0, 10, 0, 3],
    ...extra
  }
}

/** Subtítulo en mayúscula, pegado a su tabla (keepWithNext). */
function subtitulo(texto: string): any {
  return {
    text: texto.toUpperCase(),
    fontSize: 8,
    bold: true,
    color: BLUE_DARK,
    characterSpacing: 0.35,
    margin: [1, 8, 0, 3],
    keepWithNext: true
  }
}

/** Fecha + hora del evento (`horaEvento` puede venir como "HH:MM:SS"). */
function fechaHora(fecha: string | null | undefined, hora: string | null | undefined): string {
  const f = fechaCorta(fecha)
  if (!hora) return f
  const hm = String(hora).slice(0, 5)
  return hm ? `${f}  ${hm}` : f
}

/* ═══════ Portada: título + código y tarjeta redondeada ═══════ */

function tituloYCodigo(r: EventoReporte): any {
  return {
    columns: [
      {
        stack: [
          { text: 'Formulario RIDA', fontSize: 20, bold: true, color: INK },
          { text: 'Empadronamiento de familias y necesidades', fontSize: 9, color: MUTED, margin: [0, 3, 0, 0] }
        ]
      },
      {
        stack: [
          {
            text: r.evento?.codigo || '—',
            fontSize: 10,
            bold: true,
            color: BLUE_DARK,
            fillColor: BLUE_SOFT,
            alignment: 'center',
            margin: [0, 6, 0, 5]
          }
        ],
        width: 170
      }
    ],
    columnGap: 12,
    margin: [0, 0, 0, 0]
  }
}

/** Celda de rótulo dentro de la tarjeta (gris chiquito en mayúscula). */
function cellRotulo(texto: string): any {
  return { text: texto, fontSize: 7, bold: true, color: MUTED, characterSpacing: 0.3, margin: [2, 0, 2, 0] }
}

/** Celda de valor dentro de la tarjeta. */
function cellValor(valor: any): any {
  return { text: String(valor ?? '—'), fontSize: 8.5, color: INK, margin: [2, 0, 2, 0] }
}

/**
 * Tarjeta «Información general del RIDA» como tabla-panel nativa de pdfmake:
 * encabezado azul + campos en pares etiqueta/valor con bordes finos.
 * (pdfmake no tiene border-radius: las esquinas son rectas, pero el panel
 * es una tabla real, así que admite celdas anidadas y más tablas dentro.)
 */
function tarjetaInfoGeneral(r: EventoReporte): any {
  const e = r.evento
  const ed = r.edan
  const nombre = (o: any) => o?.nombre || o?.usuario || '—'
  const ubicacion = [ed.municipio?.nombre, ed.provincia?.nombre, ed.departamento?.nombre]
    .filter(Boolean)
    .join(' · ') || '—'

  const encabezado = [{
    text: 'INFORMACIÓN GENERAL DEL RIDA',
    colSpan: 4,
    fillColor: BLUE_DARK,
    color: '#FFFFFF',
    bold: true,
    fontSize: 9,
    characterSpacing: 0.6,
    margin: [8, 6, 8, 6]
  }, '', '', '']

  const filas: any[][] = [
    [cellRotulo('UBICACIÓN'), { ...cellValor(ubicacion), colSpan: 3 }, '', ''],
    [cellRotulo('TIPO DE EVENTO'), cellValor(nombre(ed.tipoEvento)), cellRotulo('FECHA Y HORA'), cellValor(fechaHora(ed.fechaEvento, ed.horaEvento))],
    [cellRotulo('UGR'), cellValor(nombre(ed.ugr)), cellRotulo('ALCALDE'), cellValor(nombre(ed.alcalde))],
    [cellRotulo('HABILITADO'), { ...cellValor(fechaCorta(e.fechaHabilitacion)), colSpan: 3 }, '', '']
  ]

  return {
    table: {
      widths: [96, '*', 96, '*'],
      body: [encabezado, ...filas]
    },
    layout: {
      // Borde exterior más marcado, líneas interiores muy tenues.
      hLineWidth: (i: number, n: number) => (i === 0 || i === n ? 0.8 : 0.3),
      vLineWidth: (i: number, n: number) => (i === 0 || i === n ? 0.8 : 0.3),
      hLineColor: () => LINE,
      vLineColor: () => LINE,
      paddingLeft: () => 6,
      paddingRight: () => 6,
      paddingTop: () => 4.5,
      paddingBottom: () => 4.5,
      fillColor: () => BG
    },
    margin: [0, 6, 0, 4],
    unbreakable: true // la tarjeta no se parte entre páginas
  }
}

/* ═══════ Tablas y datos ═══════ */

/** Cabecera de tabla: texto blanco (el layout la pinta de azul sólido). */
function th(texto: string, align: 'left' | 'center' | 'right' = 'left'): any {
  return { text: texto, fontSize: 7.5, bold: true, color: WHITE, alignment: align, margin: [0, 1, 0, 1] }
}

function td(valor: any, opts: { align?: 'left' | 'center' | 'right'; bold?: boolean; color?: string } = {}): any {
  return {
    text: String(valor ?? '—'),
    fontSize: 8,
    color: opts.color ?? INK,
    bold: opts.bold ?? false,
    alignment: opts.align ?? 'left',
    margin: [0, 0.5, 0, 0.5]
  }
}

function filaTotal(etiqueta: string, valores: (string | number)[]): any[] {
  const fila = [td(etiqueta, { bold: true, color: BLUE_DARK })]
  for (const v of valores) fila.push(td(v, { align: 'center', bold: true, color: BLUE_DARK }))
  for (const c of fila) c.fillColor = BLUE_SOFT
  return fila
}

/** KPIs: valor grande a la izquierda + rótulo en mayúscula; el 4º (necesidades) en teal. */
function filaKpis(items: { valor: any; rotulo: string; color?: string }[]): any {
  const cells = items.slice(0, 4).map((i, index) => ({
    stack: [
      {
        text: String(i.valor ?? 0),
        fontSize: 19,
        bold: true,
        color: i.color ?? (index === 3 ? TEAL : BLUE_DARK),
        alignment: 'left',
        margin: [0, 5, 0, 1]
      },
      {
        text: i.rotulo.toUpperCase(),
        fontSize: 6.5,
        bold: true,
        color: MUTED,
        alignment: 'left',
        characterSpacing: 0.25,
        margin: [0, 0, 0, 5]
      }
    ],
    fillColor: index === 3 ? TEAL_SOFT : BG,
    margin: [3, 2, 3, 2]
  }))
  while (cells.length < 4) cells.push({ text: '' } as any)
  return {
    table: { widths: ['*', '*', '*', '*'], body: [cells] },
    layout: {
      hLineWidth: () => 0,
      vLineWidth: (i: number) => (i > 0 && i < 4 ? 0.6 : 0),
      hLineColor: () => WHITE,
      vLineColor: () => WHITE,
      paddingLeft: () => 9,
      paddingRight: () => 7,
      paddingTop: () => 5,
      paddingBottom: () => 5
    },
    margin: [0, 3, 0, 6]
  }
}

function barraAvance(completadas: number, pendientes: number): any {
  const total = completadas + pendientes
  const pct = total > 0 ? Math.round((completadas / total) * 100) : 0
  const anchoBarra = CONTENT_W - 150
  const anchoOK = total > 0 ? Math.max(pct > 0 ? 3 : 0, Math.round((anchoBarra * pct) / 100)) : 0
  const anchoPend = Math.max(0, anchoBarra - anchoOK)
  const tramo: any = anchoPend > 0
    ? [{ text: '', fillColor: GREEN, margin: [0, 0, 0, 0] }, { text: '', fillColor: LINE, margin: [0, 0, 0, 0] }]
    : [{ text: '', fillColor: total > 0 ? GREEN : LINE, margin: [0, 0, 0, 0] }]
  return {
    table: { widths: anchoPend > 0 ? [anchoOK, anchoPend] : [anchoBarra], body: [tramo] },
    layout: {
      hLineWidth: () => 0, vLineWidth: () => 0,
      hLineColor: () => 'transparent', vLineColor: () => 'transparent',
      paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 3.5, paddingBottom: () => 3.5
    },
    margin: [0, 3, 0, 1]
  }
}

function avanceYEtiquetas(ne: { completadas?: number; pendientes?: number } | undefined): any[] {
  const c = ne?.completadas || 0
  const p = ne?.pendientes || 0
  return [
    barraAvance(c, p),
    {
      columns: [
        { text: `${c} completadas`, fontSize: 7.5, color: GREEN, bold: true },
        { text: `${p} pendientes`, fontSize: 7.5, color: AMBER, bold: true, alignment: 'right' }
      ],
      columnGap: 10,
      margin: [2, 0, 2, 2]
    }
  ]
}

function tablaGrupos(g: ReporteGrupoEtario[]): any {
  if (!g?.length) return { text: 'Sin datos de población por grupo etario.', fontSize: 8, color: FAINT, margin: [2, 2, 0, 2] }
  const body: any[][] = [[th('Grupo etario'), th('M', 'center'), th('F', 'center'), th('Total', 'center')]]
  let tm = 0
  let tf = 0
  let tt = 0
  for (const x of g) {
    tm += x.m || 0
    tf += x.f || 0
    tt += x.total || 0
    body.push([td(x.nombre || x.grupo), td(x.m, { align: 'center' }), td(x.f, { align: 'center' }), td(x.total, { align: 'center', bold: true })])
  }
  body.push(filaTotal('Total general', [tm, tf, tt]))
  return {
    table: { headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, widths: ['*', 54, 54, 64], body },
    layout: layoutTablaDatos,
    margin: [0, 0, 0, 3]
  }
}

function tablaCapacidades(g: ReporteCapacidadesGrupo[]): any {
  if (!g?.length) return { text: 'Sin capacidades especiales registradas.', fontSize: 8, color: FAINT, margin: [2, 2, 0, 2] }
  const body: any[][] = [[th('Grupo etario'), th('Gest.', 'center'), th('Lact.', 'center'), th('Discap.', 'center'), th('Enf.', 'center')]]
  let tg = 0
  let tl = 0
  let tdi = 0
  let te = 0
  for (const x of g) {
    const d = x.discapacidad?.total ?? 0
    const e = x.enfermedad?.total ?? 0
    tg += x.gestantes || 0
    tl += x.lactantes || 0
    tdi += d
    te += e
    body.push([td(x.nombre || x.grupo), td(x.gestantes, { align: 'center' }), td(x.lactantes, { align: 'center' }), td(d, { align: 'center' }), td(e, { align: 'center' })])
  }
  body.push(filaTotal('Total general', [tg, tl, tdi, te]))
  return {
    table: { headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, widths: ['*', 52, 52, 58, 52], body },
    layout: layoutTablaDatos,
    margin: [0, 0, 0, 3]
  }
}

function catsAgregadas(familias: ReporteNecesidadFamilia[]): { cat: string; familias: number }[] {
  const mapa = new Map<string, { cat: string; familias: number }>()
  for (const f of familias || []) {
    for (const c of f.porCategoria || []) {
      const nombre = String(c.categoria || c.categoriaNombre || 'Sin categoría')
      const reg = mapa.get(nombre) || { cat: nombre, familias: 0 }
      reg.familias += 1
      mapa.set(nombre, reg)
    }
  }
  return Array.from(mapa.values()).sort((a, b) => b.familias - a.familias || a.cat.localeCompare(b.cat))
}

function tablaNecesidades(s: ReporteSeccion): any {
  const cats = catsAgregadas(s.necesidadesPorFamilia || [])
  if (!cats.length) return { text: 'Sin necesidades registradas por las familias.', fontSize: 8, color: FAINT, margin: [2, 2, 0, 2] }
  const body: any[][] = [[th('Categoría de ayuda'), th('Familias', 'center')]]
  for (const c of cats) body.push([td(c.cat), td(c.familias, { align: 'center' })])
  body.push(filaTotal('Total de categorías', [cats.length]))
  return {
    table: { headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, widths: ['*', 80], body },
    layout: layoutTablaDatos,
    margin: [0, 0, 0, 3]
  }
}

function tablaLocalidades(formularios: ReporteFormulario[]): any {
  const body: any[][] = [[
    th('Localidad'), th('Tipo', 'center'), th('Estado', 'center'),
    th('Fam.', 'center'), th('Int.', 'center'), th('Nec.', 'center')
  ]]
  let tf = 0
  let ti = 0
  let tn = 0
  for (const f of formularios) {
    const fam = f.familias ?? 0
    const inte = f.integrantes ?? 0
    const nec = f.necesidades?.total ?? 0
    tf += fam
    ti += inte
    tn += nec
    body.push([
      td(f.localidad?.localidad || `Localidad #${f.idEdanLocalidad ?? '—'}`),
      td(f.localidad?.tipoLocalidad || '—', { align: 'center' }),
      td(f.estadoFormulario?.nombre || '—', { align: 'center' }),
      td(fam, { align: 'center' }),
      td(inte, { align: 'center' }),
      td(nec, { align: 'center', bold: true })
    ])
  }
  body.push(filaTotal('Total del evento', ['', '', tf, ti, tn]))
  return {
    table: { headerRows: 1, keepWithHeaderRows: 1, dontBreakRows: true, widths: ['*', 64, 84, 40, 40, 40], body },
    layout: layoutTablaDatos,
    margin: [0, 0, 0, 3]
  }
}

/* ═══════ Secciones I y II ═══════ */

/** I. Resumen del evento (la ficha general vive en la tarjeta de portada). */
function seccionI(r: EventoReporte): any[] {
  const s = r.resumen
  const ne = s.necesidades || { total: 0, completadas: 0, pendientes: 0 }
  return [
    tituloSeccion('I', 'Resumen del evento'),
    subtitulo('Cuadro de localidades del evento'),
    tablaLocalidades(r.formularios || []),
    subtitulo('Indicadores consolidados'),
    filaKpis([
      { valor: s.familias, rotulo: 'Familias' },
      { valor: s.integrantes, rotulo: 'Integrantes' },
      { valor: s.integrantesPorFamilia?.promedio ?? 0, rotulo: 'Integrantes / familia' },
      { valor: ne.total ?? 0, rotulo: 'Necesidades' }
    ]),
    subtitulo('Avance de necesidades'),
    ...avanceYEtiquetas(ne),
    subtitulo('Población por grupo etario'),
    tablaGrupos(s.poblacionPorGrupoEtario || []),
    subtitulo('Capacidades especiales por grupo etario'),
    tablaCapacidades(s.capacidadesEspecialesPorGrupoEtario || []),
    subtitulo('Necesidades por categoría de ayuda'),
    tablaNecesidades(s)
  ]
}

/** II. Detalle por localidad: capítulo en página propia por cada lugar. */
function seccionII(formularios: ReporteFormulario[]): any[] {
  if (!formularios?.length) {
    return [
      { ...tituloSeccion('II', 'Detalle por localidad'), pageBreak: 'before' },
      { text: 'Este evento RIDA todavía no tiene localidades registradas.', fontSize: 8.5, color: FAINT, margin: [2, 2, 0, 2] }
    ]
  }
  const out: any[] = [{ ...tituloSeccion('II', `Detalle por localidad (${formularios.length})`), pageBreak: 'before' }]
  formularios.forEach((f, i) => {
    const loc = f.localidad
    const nombre = loc?.localidad || `Localidad #${f.idEdanLocalidad ?? i + 1}`
    const salto = i === 0 ? {} : { pageBreak: 'before' }
    out.push({
      ...barraCapitulo(
        `II.${i + 1}`,
        nombre,
        `${f.familias ?? 0} familias · ${f.integrantes ?? 0} integrantes`,
        salto
      ),
      unbreakable: true,
      ...salto
    })
    out.push(
      {
        table: {
          widths: [80, '*', 80, '*'],
          body: [[
            { text: 'TIPO', fontSize: 7, bold: true, color: MUTED },
            { text: loc?.tipoLocalidad || '—', fontSize: 8.5, color: INK },
            { text: 'ESTADO LOCALIDAD', fontSize: 7, bold: true, color: MUTED },
            { text: loc?.estadoLocalidad || '—', fontSize: 8.5, color: INK }
          ], [
            { text: 'ESTADO FORMULARIO', fontSize: 7, bold: true, color: MUTED },
            { text: f.estadoFormulario?.nombre || '—', fontSize: 8.5, color: INK },
            { text: 'LEVANTADO POR', fontSize: 7, bold: true, color: MUTED },
            { text: f.levantadoPor?.nombre || f.levantadoPor?.usuario || '—', fontSize: 8.5, color: INK }
          ]]
        },
        layout: layoutSinBordes,
        margin: [0, 0, 0, 2]
      }
    )
    out.push(subtitulo('Población por grupo etario'))
    out.push(tablaGrupos(f.poblacionPorGrupoEtario || []))
    out.push(subtitulo('Capacidades especiales'))
    out.push(tablaCapacidades(f.capacidadesEspecialesPorGrupoEtario || []))
    out.push(subtitulo('Necesidades por categoría'))
    out.push(tablaNecesidades(f))
  })
  return out
}

/* ═══════ Encabezado / pie ═══════ */

function encabezado(logos: any, pagina: number, r: EventoReporte): any {
  // Los 3 logos van SIEMPRE al mismo tamaño y en 3 columnas iguales
  // (izquierda / centro / derecha), en portada e interiores.
  const h = pagina === 1 ? 38 : 22
  const anchoCol = CONTENT_W / 3
  const nodoLogo = (logo: any, align: 'left' | 'center' | 'right'): any => {
    // Logos cuadrados (800×800): ancho = alto; se limita al ancho de columna.
    const w = Math.min(h, anchoCol - 12)
    return {
      width: anchoCol,
      columns: [{ image: logo.dataUrl, width: w, height: w, alignment: align }]
    }
  }
  const filaLogos = {
    columns: [
      nodoLogo(logos.l1, 'left'),
      nodoLogo(logos.l2, 'center'),
      nodoLogo(logos.l3, 'right')
    ],
    columnGap: 0
  }
  if (pagina > 1) {
    return {
      stack: [
        filaLogos,
        {
          columns: [
            { text: `Reporte consolidado RIDA · ${r.evento?.codigo || ''}`, fontSize: 7, color: FAINT },
            { text: `Pág. ${pagina}`, fontSize: 7, color: FAINT, alignment: 'right' }
          ],
          columnGap: 10,
          margin: [0, 2, 0, 0]
        }
      ],
      margin: [M_LEFT, 16, M_RIGHT, 0]
    }
  }
  // Portada: solo logos + regla azul (el título y el código viven en el cuerpo).
  return {
    stack: [filaLogos, regla(BLUE, 1.6, CONTENT_W, [0, 6, 0, 0])],
    margin: [M_LEFT, 22, M_RIGHT, 0]
  }
}

function pie(pagina: number, paginas: number, codigo: string): any {
  return {
    table: {
      widths: ['*', 'auto'],
      body: [[
        { text: `RIDA ${codigo}`, fontSize: 6.5, color: FAINT, margin: [0, 4, 0, 0] },
        { text: `${pagina} / ${paginas}`, fontSize: 6.5, color: FAINT, alignment: 'right', margin: [0, 4, 0, 0] }
      ]]
    },
    layout: {
      hLineWidth: (i: number) => (i === 0 ? 0.4 : 0),
      vLineWidth: () => 0,
      hLineColor: () => LINE,
      vLineColor: () => 'transparent',
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 0,
      paddingBottom: () => 0
    },
    margin: [M_LEFT, 0, M_RIGHT, 18]
  }
}

/* ═══════ Generación ═══════ */

export interface ResultadoExportarRida extends ResultadoPdfRida {}

/** Nombre de archivo seguro a partir del código RIDA (contiene `/`). */
export function nombreArchivoRida(codigo: string | null | undefined, idEvento: number): string {
  const base = (codigo || `evento_${idEvento}`)
    .replace(/[^A-Za-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return `RIDA_${base}.pdf`
}

export async function generarPdfExportarRida(r: EventoReporte): Promise<ResultadoExportarRida> {
  const { logos } = await activosGarantizados()
  const codigo = r.evento?.codigo || `#${r.evento?.idEventoRida ?? ''}`

  const content: any[] = [
    tituloYCodigo(r),
    tarjetaInfoGeneral(r),
    ...seccionI(r),
    ...seccionII(r.formularios || [])
  ]

  const doc: any = {
    pageSize: { width: PAGE_W, height: PAGE_H },
    pageMargins: [M_LEFT, M_TOP, M_RIGHT, M_BOTTOM],
    defaultStyle: { font: 'Roboto', fontSize: 8.5, color: INK, lineHeight: 1.25 },
    header: (pagina: number) => encabezado(logos, pagina, r),
    footer: (pagina: number, paginas: number) => pie(pagina, paginas, codigo),
    content
  }

  return { pdf: pdfMake.createPdf(doc), nombreArchivo: nombreArchivoRida(r.evento?.codigo, r.evento?.idEventoRida ?? 0) }
}
