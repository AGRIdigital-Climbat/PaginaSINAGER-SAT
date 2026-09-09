import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib'

/* ── Paleta naranja institucional (EDAN) ── */
const ORANGE = 'F0552D' /* naranja principal */
const ORANGE_DARK = '23313F' /* azul petróleo para encabezados de sección */
const ORANGE_RED = 'C24A22' /* naranja oscuro (franja/acentos) */
const ORANGE_SOFT = 'FBEAD9' /* celda suave naranja */
const WHITE = 'FFFFFF'
const INK = '1A1A1A'
const HEAD_CELL = 'FCE8DC'
const SUB_CELL = 'FBF0E8'
const MUTED = '8A7A68'
const LINE = 'B0622B'

function hex(c: string) { return rgb(parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4, 6), 16) / 255) }

/* Formato del PDF oficial: Carta (Letter) 612x792, igual que edan.pdf de referencia */
const A4_W = 612
const A4_H = 792
const M_L = 34
const M_R = 34
const M_B = 26

/* ── Catálogos fijos (espejo del frontend) ── */
const TIPOS_EVENTO = ['INUNDACIÓN', 'RIADA', 'DESLIZAMIENTO', 'HELADA', 'GRANIZADA', 'SEQUÍA', 'INCENDIOS', 'OTROS']
const GRUPOS_ETARIO = [
  { id: 1, nombre: 'Niño (a) 0-5 años' },
  { id: 2, nombre: 'Escolar de 6-18 años' },
  { id: 3, nombre: 'Adulto de 19-60 años' },
  { id: 4, nombre: 'Adulto mayor de 60 años adelante' }
]
const PROTECCION_CATALOGO = [
  { id: 1, nombre: 'Niñas y Niños' },
  { id: 2, nombre: 'Adolescentes' },
  { id: 3, nombre: 'Mujeres Lactantes' },
  { id: 4, nombre: 'Mujeres Embarazadas' },
  { id: 5, nombre: 'Adultos Mayores' },
  { id: 6, nombre: 'Per. con Discapacidad' },
  { id: 7, nombre: 'Per. con Enfermedad Inhabilitante' }
]
const SERVICIOS_KEYS: Array<[string, string]> = [
  ['energia_electrica', 'Luz eléctrica'],
  ['agua_potable', 'Agua Potable'],
  ['alcantarillado', 'Alcantarillado'],
  ['gas_domiciliario', 'Gas domiciliario'],
  ['telecomunicaciones', 'Telecomunicaciones']
]
const HU_RIGHT: Array<[string, string]> = [
  ['prendas_vestir', 'obs_prendas_vestir'],
  ['herramientas', 'obs_herramientas'],
  ['almacenamiento_agua', 'obs_almacenamiento_agua'],
  ['banos', 'obs_banos']
]
const HU_NOMBRE: Record<string, string> = {
  alimentos: 'Alimentos', refugio_vivienda: 'Refugio y Vivienda', ropa_cama: 'Ropa de Cama',
  articulos_higiene: 'Artículos de Higiene', articulos_cocina: 'Artículos de Cocina',
  prendas_vestir: 'Prendas de Vestir', herramientas: 'Herramientas y Accesorios',
  almacenamiento_agua: 'Almacenamiento de Agua', banos: 'Baños'
}

function wrap(text: string, font: PDFFont, maxWidth: number, size: number): string[] {
  const s = String(text ?? '')
  if (!s) return []
  const words = s.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (font.widthOfTextAtSize(test, size) <= maxWidth || !line) line = test
    else { lines.push(line); line = w }
  }
  if (line) lines.push(line)
  return lines
}

interface Cell {
  text: string
  w: number
  align: 'left' | 'center' | 'right'
  font: 'n' | 'b'
  bg?: string
}

interface ColDef { t: string; w: number; al: 'left' | 'center' | 'right' }

export interface EdanPdfResult {
  bytes: Uint8Array
  nombreArchivo: string
  numPaginas: number
}

export async function generarPdfEdan(raw: any): Promise<EdanPdfResult> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)

  const data = raw?.data ?? raw ?? {}
  const locals: any[] = Array.isArray(data.localidades) ? data.localidades : []

  /* ── Datos agregados ── */
  const impactoEtario = GRUPOS_ETARIO.map((g) => ({ id: g.id, nombre: g.nombre, fallecidos: 0, heridos: 0, desaparecidos: 0, obs: [] as string[] }))
  locals.forEach((loc) => {
    ;(Array.isArray(loc.impacto_poblacion) ? loc.impacto_poblacion : []).forEach((it: any) => {
      const g = impactoEtario.find((x) => x.id === Number(it.id_grupo_etario))
      if (!g) return
      g.fallecidos += Number(it.fallecidos) || 0
      g.heridos += Number(it.heridos) || 0
      g.desaparecidos += Number(it.desaparecidos) || 0
      if (it.observaciones?.trim()) g.obs.push(String(it.observaciones).trim())
    })
  })

  const primeraRespuesta = { busqueda: false, salvamento: false, evacuacion: false, obs: [] as string[] }
  locals.forEach((loc) => {
    const pr = loc.necesidad_primera_respuesta
    if (!pr) return
    if (pr.busqueda) primeraRespuesta.busqueda = true
    if (pr.salvamento) primeraRespuesta.salvamento = true
    if (pr.evacuacion) primeraRespuesta.evacuacion = true
    if (pr.observaciones?.trim()) primeraRespuesta.obs.push(String(pr.observaciones).trim())
  })

  const saludEq: any[] = []
  locals.forEach((loc) => {
    ;(Array.isArray(loc.establecimientos_salud) ? loc.establecimientos_salud : []).forEach((s: any) => {
      saludEq.push({
        nombre: s.nombre || s.nombre_establecimiento || '',
        localidad: loc.localidad || '',
        nivel: s.nivel, danoParcial: !!s.dano_parcial, danoTotal: !!s.dano_total,
        medicos: s.medicos_afectados || 0, enfermeras: s.enfermeras_afectadas || s.enfermeras_afectados || 0, otros: s.otros_afectados || 0
      })
    })
  })
  const necesidadSalud: any = data.necesidad_salud || {}

  const infraVial: any[] = []
  const infraPublica: any[] = []
  locals.forEach((loc) => {
    ;(Array.isArray(loc.danos_viales) ? loc.danos_viales : []).forEach((d: any) => infraVial.push({ ...d, localidad: loc.localidad }))
    ;(Array.isArray(loc.danos_infra_publica) ? loc.danos_infra_publica : []).forEach((d: any) => infraPublica.push({ ...d, localidad: loc.localidad }))
  })

  const serviciosMap: Record<string, { parcial: boolean; total: boolean; nec: string[]; obs: string[] }> = {}
  SERVICIOS_KEYS.forEach(([k]) => { serviciosMap[k] = { parcial: false, total: false, nec: [], obs: [] } })
  locals.forEach((loc) => {
    ;(Array.isArray(loc.servicios_basicos) ? loc.servicios_basicos : []).forEach((s: any) => {
      const e = serviciosMap[s.tipo]
      if (!e) return
      if (s.dano_parcial) e.parcial = true
      if (s.dano_total) e.total = true
      if (s.necesidades_inmediatas) e.nec.push(String(s.necesidades_inmediatas))
      if (s.observaciones) e.obs.push(String(s.observaciones))
    })
  })
  const serviciosRows = SERVICIOS_KEYS.map(([k, label]) => ({
    label, parcial: serviciosMap[k].parcial, total: serviciosMap[k].total,
    nec: [...new Set(serviciosMap[k].nec)].join('; '), obs: [...new Set(serviciosMap[k].obs)].join('; ')
  }))

  const edu: any[] = []
  locals.forEach((loc) => {
    ;(Array.isArray(loc.unidades_educativas) ? loc.unidades_educativas : []).forEach((u: any) => {
      edu.push({
        nombre: u.nombre || u.nombre_establecimiento || '', comunidad: loc.localidad || u.comunidad || '',
        danoParcial: !!u.dano_parcial, danoTotal: !!u.dano_total,
        suspension: !!u.suspension_clases, perdidaMaterial: !!u.perdida_material, albergue: !!u.funciona_albergue || !!u.albergue,
        estudiantes: u.estudiantes || 0, profesores: u.profesores || 0, adminis: u.administrativos || u.administrativos_afectados || 0,
        observaciones: u.observaciones || ''
      })
    })
  })

  const vivienda: any[] = []
  locals.forEach((loc) => { ;(Array.isArray(loc.danos_vivienda) ? loc.danos_vivienda : []).forEach((v: any) => vivienda.push({ ...v, localidad: loc.localidad })) })

  const agricultura: any[] = []
  locals.forEach((loc) => { ;(Array.isArray(loc.danos_agricultura) ? loc.danos_agricultura : []).forEach((a: any) => agricultura.push(a)) })

  const pecuaria: any[] = []
  locals.forEach((loc) => { ;(Array.isArray(loc.danos_pecuarios) ? loc.danos_pecuarios : []).forEach((p: any) => pecuaria.push({ ...p, localidad: loc.localidad })) })

  const infraProductiva: any[] = []
  locals.forEach((loc) => { ;(Array.isArray(loc.infra_productiva) ? loc.infra_productiva : []).forEach((p: any) => infraProductiva.push(p)) })

  const proteccion = PROTECCION_CATALOGO.map((g) => ({ id: g.id, nombre: g.nombre, mujeres: 0, hombres: 0, total: 0, apoyo: false, reposicion: false, obs: [] as string[] }))
  locals.forEach((loc) => {
    ;(Array.isArray(loc.proteccion) ? loc.proteccion : []).forEach((p: any) => {
      const g = proteccion.find((x) => x.id === Number(p.id_grupo_vulnerable_catalogo ?? p.id_grupo_vulnerable))
      if (!g) return
      g.mujeres += Number(p.mujeres) || 0
      g.hombres += Number(p.hombres) || 0
      g.total += Number(p.total) || 0
      if (p.apoyo_psicologico) g.apoyo = true
      if (p.reposicion_documentos) g.reposicion = true
      if (p.observaciones?.trim()) g.obs.push(String(p.observaciones).trim())
    })
  })

  const hum: Record<string, any> = {
    alimentos: false, refugio_vivienda: false, ropa_cama: false, articulos_higiene: false, articulos_cocina: false,
    prendas_vestir: false, herramientas: false, almacenamiento_agua: false, banos: false,
    obs_alimentos: '', obs_refugio_vivienda: '', obs_ropa_cama: '', obs_articulos_higiene: '',
    obs_articulos_cocina: '', obs_prendas_vestir: '', obs_herramientas: '', obs_almacenamiento_agua: '', obs_banos: ''
  }
  locals.forEach((loc) => {
    const nh = loc.necesidad_humanitaria
    if (!nh) return
    Object.keys(hum).forEach((k) => {
      if (typeof nh[k] === 'boolean' && nh[k]) hum[k] = true
      else if (k.startsWith('obs_') && nh[k]) hum[k] = hum[k] ? hum[k] + '; ' + String(nh[k]) : String(nh[k])
    })
  })

  const comunidades = locals.map((l: any) => l.localidad).filter(Boolean)
  const ugr = data.usuario_ugr || data.usuarioUgr || {}
  const alcalde = data.usuario_alcalde || data.usuarioAlcalde || {}
  const nombreAlcalde = alcalde.nombre || data.alc_nombre || ''
  const alcaldeCarnet = alcalde.carnet || data.alc_carnet || ''
  const alcaldeFono = alcalde.celular || data.alc_celular || ''

  /* ── Drawer ── */
  let page!: PDFPage
  let L = new Layouter()

  function newPage() {
    page = doc.addPage([A4_W, A4_H])
    L = new Layouter()
    dibujarHeader()
  }
  function seccion(titulo: string) {
    if (L.y - 16 < M_B) newPage()
    L.y -= 5
    page.drawRectangle({ x: L.x, y: L.y - 7, width: L.width(), height: 11, color: hex(ORANGE_DARK) })
    page.drawText(titulo, { x: L.x + 4, y: L.y - 4, size: 7.5, font: bold, color: hex(WHITE) })
    L.y -= 14
  }
  function texto(t: string, opts: Partial<{ b: boolean; c: string }> = {}) {
    if (!t) return
    L.y -= 8
    page.drawText(t, { x: L.x, y: L.y, size: 8, font: opts.b ? bold : font, color: opts.c ? hex(opts.c) : hex(INK) })
  }
  function sub(t: string) {
    texto(t, { b: true })
    L.y -= 2
  }
  function dibujarHeader() {
    const y = A4_H - 6
    const w = L.width()
    const x0 = L.x
    page.drawRectangle({ x: x0, y: y - 2, width: w, height: 8, color: hex(ORANGE_RED) })
    page.drawRectangle({ x: x0, y: y - 12, width: w, height: 8, color: hex(ORANGE) })
    page.drawText('MINISTERIO DE DEFENSA', { x: x0 + 2, y: y - 20, size: 6.5, font: bold, color: hex(INK) })
    page.drawText('ESTADO PLURINACIONAL DE BOLIVIA', { x: x0 + 2, y: y - 27, size: 5.5, font: font, color: hex(INK) })
    page.drawText('ESTADO PLURINACIONAL DE BOLIVIA', { x: x0 + w / 2 - 58, y: y - 20, size: 7.5, font: bold, color: hex(INK) })
    page.drawText('DEFENSA CIVIL', { x: x0 + w - 58, y: y - 20, size: 6.5, font: bold, color: hex('1B3A6B') })
    page.drawText('BOLIVIA', { x: x0 + w - 44, y: y - 27, size: 5.5, font: bold, color: hex(ORANGE_RED) })
    page.drawRectangle({ x: x0 + w - 18, y: y - 30, width: 16, height: 14, color: hex(ORANGE_RED) })
    page.drawText('DC', { x: x0 + w - 13.5, y: y - 25, size: 6, font: bold, color: hex(WHITE) })
    page.drawLine({ start: { x: x0, y: y - 34 }, end: { x: x0 + w, y: y - 34 }, thickness: 0.6, color: hex(LINE) })
    L.y = y - 38
  }
  function dibujarSello() {
    const sw = 150, sh = 40
    if (L.y - sh - 6 < M_B) return
    L.y -= sh + 8
    const sx = A4_W - M_R - sw
    page.drawRectangle({ x: sx, y: L.y, width: sw, height: sh, color: rgb(1, 1, 1), borderColor: hex(MUTED), borderWidth: 1 })
    page.drawText('Sello del Gobierno', { x: sx + 26, y: L.y + sh - 14, size: 7, font: font, color: hex(MUTED) })
    page.drawText('Autónomo Municipal', { x: sx + 30, y: L.y + sh - 26, size: 7, font: font, color: hex(MUTED) })
  }
  function cabecera(cols: ColDef[]) {
    dibujarFila(cols.map((c) => ({ text: c.t, w: c.w, align: c.al, font: 'b' as const, bg: HEAD_CELL })), 11)
  }
  function dibujarFila(cells: Cell[], height: number) {
    if (L.remain() < height + 4) newPage()
    L.box(height)
    const y = L.y
    let x = L.x
    cells.forEach((c) => {
      if (c.w <= 0) return
      page.drawRectangle({ x, y, width: c.w, height, color: c.bg ? hex(c.bg) : undefined, borderColor: hex(LINE), borderWidth: 0.35 })
      const f = c.font === 'b' ? bold : font
      const maxLines = Math.max(1, Math.floor((height - 1.5) / 7))
      const lines = wrap(c.text, f, Math.max(2, c.w - 3), 6.2).slice(0, maxLines)
      lines.forEach((lin, i) => {
        let tx = x + 1.5
        if (c.align === 'center') tx = x + c.w / 2 - f.widthOfTextAtSize(lin, 6.2) / 2
        else if (c.align === 'right') tx = x + c.w - 2.5 - f.widthOfTextAtSize(lin, 6.2)
        page.drawText(lin, { x: tx, y: y + height - 4.2 - i * 7, size: 6.2, font: f, color: hex(INK) })
      })
      x += c.w
    })
    L.y -= 1
  }
  function fmtDate(v: any): string {
    if (!v) return ''
    return String(v).split('T')[0]
  }

  /* ═══════════ PÁGINA 1 ═══════════ */
  newPage()

  seccion('1. DATOS GENERALES')
  const gG = [
    ['Departamento', data.departamento?.nombre || '', 'Municipio', data.municipio?.nombre || ''],
    ['N° Localidades afectadas', String(comunidades.length), 'Nombre Alcalde', nombreAlcalde || '__________________________'],
    ['Carnet / Celular', [(alcaldeCarnet ? alcaldeCarnet + ' / ' : '') + (alcaldeFono || '')], 'Código EDAN', data.codigo_edan || String(data.id_edan ?? '')],
    ['Fecha Llenado', fmtDate(data.fecha_llenado), 'Fecha Evento', fmtDate(data.fecha_evento)],
    ['Hora Evento', String(data.hora_evento || '').slice(0, 5), 'Provincia', data.provincia?.nombre || '']
  ] as Array<[string, any, string, any]>
  gG.forEach(([l1, v1, l2, v2]) => {
    const lblW = L.width() * 0.26
    const valW1 = L.width() * 0.24
    const lblW2 = L.width() * 0.24
    const valW2 = L.width() * 0.26
    dibujarFila([
      { text: l1, w: lblW, align: 'left', font: 'b', bg: SUB_CELL },
      { text: String(v1 ?? ''), w: valW1, align: 'left', font: 'n' },
      { text: l2, w: lblW2, align: 'left', font: 'b', bg: SUB_CELL },
      { text: String(v2 ?? ''), w: valW2, align: 'left', font: 'n' }
    ], 12)
  })

  seccion('2. INFORMACIÓN DE POBLACIÓN AFECTADA Y DAMNIFICADA')
  dibujarFila([
    { text: '2.1 Población Afectada', w: L.width() * 0.18, align: 'left', font: 'b', bg: SUB_CELL },
    { text: String(data.total_poblacion_afectada || 0), w: L.width() * 0.15, align: 'center', font: 'b' },
    { text: '2.2 Familias Afectadas', w: L.width() * 0.18, align: 'left', font: 'b', bg: SUB_CELL },
    { text: String(data.total_familias_afectadas || 0), w: L.width() * 0.15, align: 'center', font: 'b' },
    { text: '2.3 Familias Damnificadas', w: L.width() * 0.19, align: 'left', font: 'b', bg: SUB_CELL },
    { text: String(data.total_familias_damnificadas || 0), w: L.width() * 0.15, align: 'center', font: 'b' }
  ], 12)

  seccion('3. INFORMACIÓN DEL MUNICIPIO AFECTADO')
  sub('3.1. Tipo de Evento Adverso')
  {
    const cw = L.width() / TIPOS_EVENTO.length
    L.y -= 2
    L.box(14)
    const y = L.y
    let x = L.x
    const actual = String(data.tipo_evento?.nombre || '').trim().toLowerCase()
    TIPOS_EVENTO.forEach((t) => {
      const on = actual === t.trim().toLowerCase()
      page.drawRectangle({ x, y, width: cw - 1, height: 13, color: on ? hex(ORANGE_SOFT) : hex(HEAD_CELL), borderColor: hex(LINE), borderWidth: 0.4 })
      page.drawText((on ? '[ X ]  ' : '[     ]  ') + t, { x: x + 1, y: y + 3, size: 6.5, font: on ? bold : font, color: on ? hex(ORANGE_RED) : hex(INK), maxWidth: cw - 2 })
      x += cw
    })
    L.y -= 1
  }

  sub('3.2. Impacto en la Población por el Desastre')
  {
    const cols = [
      { t: 'Grupo Etario', w: L.width() * 0.30 }, { t: 'Fallecidos', w: L.width() * 0.12 }, { t: 'Heridos', w: L.width() * 0.12 },
      { t: 'Desaparecidos', w: L.width() * 0.14 }, { t: 'Observaciones', w: L.width() * 0.32 }
    ].map((c) => ({ ...c, al: (c.t === 'Grupo Etario' || c.t === 'Observaciones' ? 'left' : 'center') as 'left' | 'center' | 'right' }))
    cabecera(cols)
    impactoEtario.forEach((r) => {
      if (L.remain() < 14) newPage()
      dibujarFila([
        { text: r.nombre, w: cols[0].w, align: 'left', font: 'b', bg: SUB_CELL },
        { text: String(r.fallecidos), w: cols[1].w, align: 'center', font: 'b' },
        { text: String(r.heridos), w: cols[2].w, align: 'center', font: 'b' },
        { text: String(r.desaparecidos), w: cols[3].w, align: 'center', font: 'b' },
        { text: [...new Set(r.obs)].join('; '), w: cols[4].w, align: 'left', font: 'n' }
      ], 12)
    })
    const totF = impactoEtario.reduce((a, r) => a + r.fallecidos, 0)
    const totH = impactoEtario.reduce((a, r) => a + r.heridos, 0)
    const totD = impactoEtario.reduce((a, r) => a + r.desaparecidos, 0)
    dibujarFila([
      { text: 'TOTAL', w: cols[0].w, align: 'left', font: 'b', bg: HEAD_CELL },
      { text: String(totF), w: cols[1].w, align: 'center', font: 'b', bg: HEAD_CELL },
      { text: String(totH), w: cols[2].w, align: 'center', font: 'b', bg: HEAD_CELL },
      { text: String(totD), w: cols[3].w, align: 'center', font: 'b', bg: HEAD_CELL },
      { text: '--', w: cols[4].w, align: 'left', font: 'n', bg: HEAD_CELL }
    ], 11)
  }

  sub('3.3. Necesidades en Primera Respuesta')
  {
    const cols: ColDef[] = [
      { t: 'Equipo', w: L.width() * 0.32, al: 'left' }, { t: 'Requerimiento', w: L.width() * 0.24, al: 'center' }, { t: 'Observaciones', w: L.width() * 0.44, al: 'left' }
    ]
    cabecera(cols)
    const obsTxt = [...new Set(primeraRespuesta.obs)].join('; ')
    const filas: Array<[string, boolean]> = [['Búsqueda', primeraRespuesta.busqueda], ['Salvamento / Rescate', primeraRespuesta.salvamento], ['Evacuación', primeraRespuesta.evacuacion]]
    filas.forEach(([n, v], i) => {
      if (L.remain() < 12) newPage()
      dibujarFila([
        { text: n, w: cols[0].w, align: 'left', font: 'b', bg: SUB_CELL },
        { text: v ? 'SI' : 'NO', w: cols[1].w, align: 'center', font: 'b' },
        { text: i === 0 ? obsTxt : '', w: cols[2].w, align: 'left', font: 'n' }
      ], 12)
    })
  }

  seccion('4. SALUD')
  sub('4.1 Daños en Servicios de Salud')
  if (saludEq.length === 0) {
    texto('Sin registros de daños en servicios de salud', { c: MUTED })
  } else {
    const cols: ColDef[] = [
      { t: 'N°', w: L.width() * 0.05, al: 'center' }, { t: 'Establecimiento', w: L.width() * 0.24, al: 'left' },
      { t: 'Localidad', w: L.width() * 0.18, al: 'left' }, { t: '1er', w: L.width() * 0.07, al: 'center' },
      { t: '2do/3er', w: L.width() * 0.09, al: 'center' }, { t: 'Parcial', w: L.width() * 0.10, al: 'center' },
      { t: 'Total', w: L.width() * 0.10, al: 'center' }, { t: 'Med.', w: L.width() * 0.06, al: 'center' },
      { t: 'Enf.', w: L.width() * 0.06, al: 'center' }, { t: 'Otros', w: L.width() * 0.05, al: 'center' }
    ]
    cabecera(cols)
    saludEq.forEach((s, i) => {
      if (L.remain() < 13) newPage()
      dibujarFila([
        { text: String(i + 1), w: cols[0].w, align: 'center', font: 'n' }, { text: s.nombre, w: cols[1].w, align: 'left', font: 'n' },
        { text: s.localidad, w: cols[2].w, align: 'left', font: 'n' }, { text: s.nivel === 1 ? 'X' : '', w: cols[3].w, align: 'center', font: 'b' },
        { text: s.nivel > 1 ? 'Sí' : '', w: cols[4].w, align: 'center', font: 'n' }, { text: s.danoParcial ? 'SI' : '', w: cols[5].w, align: 'center', font: 'b' },
        { text: s.danoTotal ? 'SI' : '', w: cols[6].w, align: 'center', font: 'b' }, { text: String(s.medicos), w: cols[7].w, align: 'center', font: 'n' },
        { text: String(s.enfermeras), w: cols[8].w, align: 'center', font: 'n' }, { text: String(s.otros), w: cols[9].w, align: 'center', font: 'n' }
      ], 12)
    })
  }
  sub('4.2 Necesidades en Salud')
  dibujarFila([
    { text: 'Botiquín', w: L.width() * 0.22, align: 'left', font: 'b', bg: SUB_CELL },
    { text: String(necesidadSalud.botiquines || 0), w: L.width() * 0.13, align: 'center', font: 'b' },
    { text: 'Personas atención inmediata', w: L.width() * 0.28, align: 'left', font: 'n', bg: SUB_CELL },
    { text: String(necesidadSalud.numero_personas || 0), w: L.width() * 0.15, align: 'center', font: 'b' },
    { text: 'Otras necesidades', w: L.width() * 0.22, align: 'left', font: 'n', bg: SUB_CELL }
  ], 10)
  if ((necesidadSalud.otras_necesidades || necesidadSalud.observaciones || '').trim()) {
    dibujarFila([
      { text: 'Obs: ' + (necesidadSalud.otras_necesidades || '') + (necesidadSalud.observaciones ? ' · ' + necesidadSalud.observaciones : ''), w: L.width(), align: 'left', font: 'n' }
    ], 11)
  }

  L.y -= 10
  dibujarSello()

  /* ═══════════ PÁGINA 2 ═══════════ */
  newPage()

  seccion('5. IMPACTO EN INFRAESTRUCTURAS')
  sub('5.1 Daños en Infraestructura Vial')
  if (infraVial.length === 0) texto('Sin registros de daños viales', { c: MUTED })
  else {
    const cols: ColDef[] = [
      { t: 'Tipo', w: L.width() * 0.14, al: 'left' }, { t: 'Tramo', w: L.width() * 0.20, al: 'left' },
      { t: 'Parcial (Km)', w: L.width() * 0.13, al: 'center' }, { t: 'Total (Km)', w: L.width() * 0.13, al: 'center' },
      { t: 'Necesidades', w: L.width() * 0.20, al: 'left' }, { t: 'Observaciones', w: L.width() * 0.20, al: 'left' }
    ]
    cabecera(cols)
    infraVial.forEach((v) => {
      if (L.remain() < 13) newPage()
      const tipo = v.via ? 'Vía' : v.puente ? 'Puente' : 'Vía de Acceso'
      dibujarFila([
        { text: tipo, w: cols[0].w, align: 'left', font: 'n' }, { text: v.tramo || '', w: cols[1].w, align: 'left', font: 'n' },
        { text: v.dano_parcial ? String(v.km_danio ?? '') : '', w: cols[2].w, align: 'center', font: 'b' },
        { text: v.dano_total ? String(v.km_danio ?? '') : '', w: cols[3].w, align: 'center', font: 'b' },
        { text: v.necesidades_inmediatas || '', w: cols[4].w, align: 'left', font: 'n' }, { text: v.observaciones || '', w: cols[5].w, align: 'left', font: 'n' }
      ], 12)
    })
  }

  sub('5.2 Daños en Infraestructura Pública')
  if (infraPublica.length === 0) texto('Sin registros de daños en infraestructura pública', { c: MUTED })
  else {
    const cols: ColDef[] = [
      { t: 'N°', w: L.width() * 0.06, al: 'center' }, { t: 'Localidad', w: L.width() * 0.24, al: 'left' },
      { t: 'Tipo de Estructura', w: L.width() * 0.32, al: 'left' }, { t: 'Parcial', w: L.width() * 0.12, al: 'center' },
      { t: 'Total', w: L.width() * 0.12, al: 'center' }, { t: 'Observaciones', w: L.width() * 0.14, al: 'left' }
    ]
    cabecera(cols)
    infraPublica.forEach((p, i) => {
      if (L.remain() < 13) newPage()
      dibujarFila([
        { text: String(i + 1), w: cols[0].w, align: 'center', font: 'n' }, { text: p.comunidad || p.localidad || '', w: cols[1].w, align: 'left', font: 'n' },
        { text: p.tipo_estructura || '', w: cols[2].w, align: 'left', font: 'n' }, { text: p.dano_parcial ? 'SI' : 'NO', w: cols[3].w, align: 'center', font: 'b' },
        { text: p.dano_total ? 'SI' : 'NO', w: cols[4].w, align: 'center', font: 'b' }, { text: p.observaciones || '', w: cols[5].w, align: 'left', font: 'n' }
      ], 12)
    })
  }

  seccion('6. IMPACTO EN SERVICIOS BÁSICOS')
  {
    const cols: ColDef[] = [
      { t: 'Descripción', w: L.width() * 0.22, al: 'left' }, { t: 'Parcial', w: L.width() * 0.10, al: 'center' },
      { t: 'Total', w: L.width() * 0.10, al: 'center' }, { t: 'Necesidades inmediatas', w: L.width() * 0.29, al: 'left' },
      { t: 'Observaciones', w: L.width() * 0.29, al: 'left' }
    ]
    cabecera(cols)
    serviciosRows.forEach((s) => {
      if (L.remain() < 12) newPage()
      dibujarFila([
        { text: s.label, w: cols[0].w, align: 'left', font: 'b', bg: SUB_CELL }, { text: s.parcial ? 'SI' : '', w: cols[1].w, align: 'center', font: 'b' },
        { text: s.total ? 'SI' : '', w: cols[2].w, align: 'center', font: 'b' }, { text: s.nec, w: cols[3].w, align: 'left', font: 'n' },
        { text: s.obs, w: cols[4].w, align: 'left', font: 'n' }
      ], 12)
    })
  }

  seccion('7. IMPACTO EN EDUCACIÓN')
  sub('7.1 Daños en Unidades Educativas')
  if (edu.length === 0) texto('Sin registros de daños en unidades educativas', { c: MUTED })
  else {
    const cols: ColDef[] = [
      { t: 'N°', w: L.width() * 0.05, al: 'center' }, { t: 'Establecimiento', w: L.width() * 0.24, al: 'left' },
      { t: 'Comunidad', w: L.width() * 0.18, al: 'left' }, { t: 'Parcial', w: L.width() * 0.09, al: 'center' },
      { t: 'Total', w: L.width() * 0.09, al: 'center' }, { t: 'Susp.', w: L.width() * 0.08, al: 'center' },
      { t: 'Mat. perdido', w: L.width() * 0.11, al: 'center' }, { t: 'Albergue', w: L.width() * 0.10, al: 'center' },
      { t: 'Estud.', w: L.width() * 0.06, al: 'center' }
    ]
    cabecera(cols)
    edu.forEach((u, i) => {
      if (L.remain() < 13) newPage()
      dibujarFila([
        { text: String(i + 1), w: cols[0].w, align: 'center', font: 'n' }, { text: u.nombre, w: cols[1].w, align: 'left', font: 'n' },
        { text: u.comunidad, w: cols[2].w, align: 'left', font: 'n' }, { text: u.danoParcial ? 'SI' : '', w: cols[3].w, align: 'center', font: 'b' },
        { text: u.danoTotal ? 'SI' : '', w: cols[4].w, align: 'center', font: 'b' }, { text: u.suspension ? 'SI' : 'NO', w: cols[5].w, align: 'center', font: 'n' },
        { text: u.perdidaMaterial ? 'SI' : 'NO', w: cols[6].w, align: 'center', font: 'n' }, { text: u.albergue ? 'SI' : 'NO', w: cols[7].w, align: 'center', font: 'n' },
        { text: String(u.estudiantes), w: cols[8].w, align: 'center', font: 'n' }
      ], 12)
    })
    dibujarFila([
      { text: 'TOTAL AFECTADOS: ' + edu.reduce((a, u) => a + (u.estudiantes || 0), 0) + ' estudiantes', w: L.width(), align: 'left', font: 'b', bg: HEAD_CELL }
    ], 9)
  }

  L.y -= 8
  dibujarSello()

  /* ═══════════ PÁGINA 3 ═══════════ */
  newPage()

  seccion('8. IMPACTO EN VIVIENDA')
  sub('8.1 Daños en Vivienda')
  if (vivienda.length === 0) texto('Sin registros de daños en vivienda', { c: MUTED })
  else {
    const cols: ColDef[] = [
      { t: 'Comunidad', w: L.width() * 0.22, al: 'left' }, { t: 'Viviendas Parcial', w: L.width() * 0.20, al: 'center' },
      { t: 'Viviendas Total', w: L.width() * 0.20, al: 'center' }, { t: 'Necesidades', w: L.width() * 0.20, al: 'left' },
      { t: 'Observaciones', w: L.width() * 0.18, al: 'left' }
    ]
    cabecera(cols)
    vivienda.forEach((v) => {
      if (L.remain() < 12) newPage()
      dibujarFila([
        { text: v.comunidad || v.localidad || '', w: cols[0].w, align: 'left', font: 'b', bg: SUB_CELL },
        { text: String(v.dano_parcial || 0), w: cols[1].w, align: 'center', font: 'b' },
        { text: String(v.dano_total || 0), w: cols[2].w, align: 'center', font: 'b' },
        { text: v.necesidades_inmediatas || '', w: cols[3].w, align: 'left', font: 'n' },
        { text: v.observaciones || '', w: cols[4].w, align: 'left', font: 'n' }
      ], 12)
    })
  }

  seccion('9. IMPACTO AGROPECUARIO')
  sub('9.1 Daños y Necesidades en Agricultura')
  if (agricultura.length === 0) texto('Sin registros agrícolas', { c: MUTED })
  else {
    const cols: ColDef[] = [
      { t: 'N°', w: L.width() * 0.06, al: 'center' }, { t: 'Tipo Cultivo', w: L.width() * 0.22, al: 'left' },
      { t: 'Has. Afectadas', w: L.width() * 0.16, al: 'center' }, { t: 'Has. Perdidas', w: L.width() * 0.16, al: 'center' },
      { t: 'Necesidades', w: L.width() * 0.20, al: 'left' }, { t: 'Observaciones', w: L.width() * 0.20, al: 'left' }
    ]
    cabecera(cols)
    let tpA = 0, tpD = 0
    agricultura.forEach((ag, i) => {
      if (L.remain() < 12) newPage()
      tpA += Number(ag.hectareas_afectadas) || 0
      tpD += Number(ag.hectareas_perdidas) || 0
      dibujarFila([
        { text: String(i + 1), w: cols[0].w, align: 'center', font: 'n' }, { text: ag.tipo_cultivo || ag.cultivo || '', w: cols[1].w, align: 'left', font: 'n' },
        { text: String(ag.hectareas_afectadas || 0), w: cols[2].w, align: 'center', font: 'b' },
        { text: String(ag.hectareas_perdidas || 0), w: cols[3].w, align: 'center', font: 'b' },
        { text: ag.necesidades_inmediatas || '', w: cols[4].w, align: 'left', font: 'n' }, { text: ag.observaciones || '', w: cols[5].w, align: 'left', font: 'n' }
      ], 12)
    })
    dibujarFila([
      { text: 'TOTAL Has.', w: cols[0].w + cols[1].w, align: 'right', font: 'b', bg: HEAD_CELL },
      { text: String(tpA), w: cols[2].w, align: 'center', font: 'b', bg: HEAD_CELL },
      { text: String(tpD), w: cols[3].w, align: 'center', font: 'b', bg: HEAD_CELL },
      { text: '--', w: cols[4].w + cols[5].w, align: 'left', font: 'n', bg: HEAD_CELL }
    ], 10)
  }

  sub('9.2 Daños y Necesidades Pecuarias')
  if (pecuaria.length === 0) texto('Sin registros pecuarios', { c: MUTED })
  else {
    const cols: ColDef[] = [
      { t: 'Especie', w: L.width() * 0.22, al: 'left' }, { t: 'Raza', w: L.width() * 0.16, al: 'left' },
      { t: 'Afectados', w: L.width() * 0.18, al: 'center' }, { t: 'Muertos', w: L.width() * 0.18, al: 'center' },
      { t: 'Necesidades', w: L.width() * 0.26, al: 'left' }
    ]
    cabecera(cols)
    let tA = 0, tM = 0
    pecuaria.forEach((p) => {
      if (L.remain() < 12) newPage()
      tA += Number(p.animales_afectados) || 0
      tM += Number(p.animales_muertos) || 0
      const esp = p.especie && typeof p.especie === 'object' ? (p.especie.nombre || '') : (p.especie || '')
      dibujarFila([
        { text: esp, w: cols[0].w, align: 'left', font: 'n' }, { text: p.raza || '-', w: cols[1].w, align: 'left', font: 'n' },
        { text: String(p.animales_afectados || 0), w: cols[2].w, align: 'center', font: 'b' },
        { text: String(p.animales_muertos || 0), w: cols[3].w, align: 'center', font: 'b' },
        { text: p.necesidades_inmediatas || '', w: cols[4].w, align: 'left', font: 'n' }
      ], 12)
    })
    dibujarFila([
      { text: 'TOTAL', w: cols[0].w + cols[1].w, align: 'right', font: 'b', bg: HEAD_CELL },
      { text: String(tA), w: cols[2].w, align: 'center', font: 'b', bg: HEAD_CELL },
      { text: String(tM), w: cols[3].w, align: 'center', font: 'b', bg: HEAD_CELL },
      { text: '--', w: cols[4].w, align: 'left', font: 'n', bg: HEAD_CELL }
    ], 10)
  }

  sub('9.3 Daño en la Infraestructura Productiva')
  if (infraProductiva.length === 0) texto('Sin registros de daño en infraestructura productiva', { c: MUTED })
  else {
    const cols: ColDef[] = [
      { t: 'Tipo', w: L.width() * 0.26, al: 'left' }, { t: 'Parcial', w: L.width() * 0.20, al: 'center' },
      { t: 'Total', w: L.width() * 0.20, al: 'center' }, { t: 'Observaciones', w: L.width() * 0.34, al: 'left' }
    ]
    cabecera(cols)
    infraProductiva.forEach((p) => {
      if (L.remain() < 12) newPage()
      dibujarFila([
        { text: p.tipo || '', w: cols[0].w, align: 'left', font: 'n' }, { text: String(p.dano_parcial || 0), w: cols[1].w, align: 'center', font: 'b' },
        { text: String(p.dano_total || 0), w: cols[2].w, align: 'center', font: 'b' }, { text: p.observaciones || '', w: cols[3].w, align: 'left', font: 'n' }
      ], 12)
    })
  }

  seccion('10. IMPACTO EN PROTECCIÓN')
  sub('10.1 Necesidades de Protección')
  {
    const cols: ColDef[] = [
      { t: 'N°', w: L.width() * 0.05, al: 'center' }, { t: 'Población vulnerable', w: L.width() * 0.28, al: 'left' },
      { t: 'Mujeres', w: L.width() * 0.09, al: 'center' }, { t: 'Hombres', w: L.width() * 0.09, al: 'center' },
      { t: 'Total', w: L.width() * 0.09, al: 'center' }, { t: 'Psicosocial', w: L.width() * 0.12, al: 'center' },
      { t: 'Repos. Doc.', w: L.width() * 0.13, al: 'center' }, { t: 'Obs.', w: L.width() * 0.15, al: 'left' }
    ]
    cabecera(cols)
    proteccion.forEach((r, i) => {
      if (L.remain() < 12) newPage()
      dibujarFila([
        { text: String(i + 1), w: cols[0].w, align: 'center', font: 'b' }, { text: r.nombre, w: cols[1].w, align: 'left', font: 'b', bg: SUB_CELL },
        { text: String(r.mujeres || ''), w: cols[2].w, align: 'center', font: 'n' }, { text: String(r.hombres || ''), w: cols[3].w, align: 'center', font: 'n' },
        { text: String(r.total || ''), w: cols[4].w, align: 'center', font: 'b' }, { text: r.apoyo ? 'SI' : '', w: cols[5].w, align: 'center', font: 'b' },
        { text: r.reposicion ? 'SI' : '', w: cols[6].w, align: 'center', font: 'b' }, { text: [...new Set(r.obs)].join('; '), w: cols[7].w, align: 'left', font: 'n' }
      ], 12)
    })
  }

  L.y -= 6
  dibujarSello()

  /* ═══════════ PÁGINA 4 ═══════════ */
  newPage()

  seccion('11. NECESIDADES HUMANITARIAS')
  {
    const c1 = L.width() * 0.20, c2 = L.width() * 0.06, c3 = L.width() * 0.24, c4 = L.width() * 0.20, c5 = L.width() * 0.06, c6 = L.width() * 0.24
    cabecera([
      { t: 'Ayuda Humanitaria', w: c1, al: 'left' }, { t: 'SI', w: c2, al: 'center' }, { t: 'Observaciones', w: c3, al: 'left' },
      { t: 'Ayuda Humanitaria', w: c4, al: 'left' }, { t: 'SI', w: c5, al: 'center' }, { t: 'Observaciones', w: c6, al: 'left' }
    ])
    const izq: Array<[string, string]> = [
      ['alimentos', 'obs_alimentos'], ['refugio_vivienda', 'obs_refugio_vivienda'],
      ['ropa_cama', 'obs_ropa_cama'], ['articulos_higiene', 'obs_articulos_higiene'], ['articulos_cocina', 'obs_articulos_cocina']
    ]
    izq.forEach(([k, o], i) => {
      if (L.remain() < 14) newPage()
      let cells: Cell[] = [
        { text: HU_NOMBRE[k], w: c1, align: 'left', font: 'n', bg: SUB_CELL },
        { text: hum[k] ? 'X' : '', w: c2, align: 'center', font: 'b' },
        { text: hum[o] || '', w: c3, align: 'left', font: 'n' }
      ]
      if (i < HU_RIGHT.length) {
        const [rk, ro] = HU_RIGHT[i]
        cells = cells.concat([
          { text: HU_NOMBRE[rk], w: c4, align: 'left', font: 'n', bg: SUB_CELL },
          { text: hum[rk] ? 'X' : '', w: c5, align: 'center', font: 'b' },
          { text: hum[ro] || '', w: c6, align: 'left', font: 'n' }
        ])
      } else {
        cells = cells.concat([{ text: '', w: c4 + c5, align: 'left', font: 'n' }, { text: '', w: c6, align: 'left', font: 'n' }])
      }
      dibujarFila(cells, 13)
    })
  }

  seccion('12. NOMBRE DE LAS COMUNIDADES / LOCALIDADES / BARRIOS AFECTADOS')
  sub('Comunidades incluidas en el EDAN')
  texto(comunidades.length ? comunidades.join(' · ') : 'No se registraron comunidades', { c: comunidades.length ? INK : MUTED })

  L.y -= 12
  dibujarResponsable(ugr)
  dibujarFirma()

  const codigo = (data.codigo_edan || String(data.id_edan || 'edan')).replace(/[/\\]/g, '-')
  doc.setTitle(String(data.codigo_edan || `EDAN ${data.id_edan || ''}`))
  doc.setAuthor(String(ugr.nombre || 'SINAGER-SAT'))
  doc.setSubject('Evaluación de Daños y Análisis de Necesidades - EDAN')

  const bytes = await doc.save()
  return { bytes, nombreArchivo: `EDAN_${codigo}.pdf`, numPaginas: doc.getPageCount() }

  /* ── ayudantes de página ── */
  function dibujarResponsable(u: any) {
    if (L.remain() < 40) newPage()
    L.y -= 6
    dibujarFila([
      { text: 'Responsable del llenado: ' + (u.nombre || '__________________________'), w: L.width() * 0.5, align: 'left', font: 'b' },
      { text: 'Cargo: ' + (u.cargo || 'UGR'), w: L.width() * 0.24, align: 'left', font: 'n' },
      { text: 'Fono: ' + (u.celular || ''), w: L.width() * 0.26, align: 'left', font: 'n' }
    ], 11)
    dibujarFila([
      { text: 'E-mail: ' + (u.correo || 'No registrado'), w: L.width() * 0.5, align: 'left', font: 'n' },
      { text: 'Carnet: ' + (u.carnet || ''), w: L.width() * 0.24, align: 'left', font: 'n' },
      { text: 'Usuario: ' + (u.usuario || ''), w: L.width() * 0.26, align: 'left', font: 'n' }
    ], 11)
  }
  function dibujarFirma() {
    const nota = 'EL PRESENTE DOCUMENTO TIENE CARÁCTER DE DECLARACIÓN JURADA, SIENDO DE EXCLUSIVA RESPONSABILIDAD DEL RESPONSABLE DEL LLENADO, LA AUTENTICIDAD Y VERACIDAD DE LA INFORMACIÓN INCLUIDA EN EL MISMO'
    const lineas = wrap(nota, bold, L.width() - 8, 7)
    if (L.remain() < lineas.length * 7 + 10) newPage()
    L.y -= 6
    const h = lineas.length * 7 + 8
    L.box(h)
    const y = L.y
    page.drawRectangle({ x: L.x, y, width: L.width(), height: h, color: hex(HEAD_CELL), borderColor: hex(LINE), borderWidth: 0.6 })
    lineas.forEach((lin, i) => {
      page.drawText(lin, { x: L.x + 4, y: y + 5 + (lineas.length - i - 1) * 7, size: 7, font: bold, color: hex(INK) })
    })
    L.y -= h
    L.y -= 14
    L.box(20)
    const fy = L.y
    page.drawLine({ start: { x: L.x + 30, y: fy }, end: { x: L.x + 160, y: fy }, thickness: 0.6, color: hex(INK) })
    page.drawText('FIRMA Y NOMBRE DEL RESPONSABLE', { x: L.x + 30, y: fy - 8, size: 6.5, font: bold, color: hex(INK) })
  }
}

/**
 * Desplazador de páginas del documento EDAN.
 */
class Layouter {
  y = A4_H - 40
  x = M_L

  reset() { this.y = A4_H - 40 }

  remain(): number { return this.y - M_B }

  width(): number { return A4_W - M_L - M_R }

  box(height: number): number { this.y -= height; return this.y }
}