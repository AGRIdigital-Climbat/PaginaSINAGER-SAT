// Generador del "Manual de Usuario — Plataforma SINAGER-SAT (Web)".
// Uso:  node scripts/manual-web.mjs  ->  docs/MANUAL_USUARIO_WEB_SINAGER-SAT.pdf
// Contenido operativo en src/docs/manualWeb/conten1..3.mjs (formato RAG: secciones autoexplicativas).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pdfMakePkg from 'pdfmake/build/pdfmake.js'
import vfsFonts from 'pdfmake/build/vfs_fonts.js'

const pdfMake = pdfMakePkg.pdfMake || pdfMakePkg
pdfMake.vfs = vfsFonts.pdfMake?.vfs || vfsFonts.vfs || vfsFonts

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const { parte1 } = await import('../src/docs/manualWeb/conten1.mjs')
const { parte2 } = await import('../src/docs/manualWeb/conten2.mjs')
const { parte3 } = await import('../src/docs/manualWeb/conten3.mjs')
const { parte4 } = await import('../src/docs/manualWeb/conten4.mjs')
const secciones = [...parte1, ...parte2, ...parte3, ...parte4]

// Logo institucional para la portada (asset estático de la propia web)
const logoPath = path.join(root, 'public/images/LOGO_VIDECI.png')
const logo = fs.existsSync(logoPath) ? 'data:image/png;base64,' + fs.readFileSync(logoPath).toString('base64') : null

const AZUL = '#1D4ED8'
const CELESTE = '#0E7490'

const Cajas = {
  ejemplo: { fill: '#ECFDF5', border: '#059669', label: 'EJEMPLO' },
  nota: { fill: '#EFF6FF', border: '#2563EB', label: 'NOTA' },
  aviso: { fill: '#FEF2F2', border: '#DC2626', label: 'IMPORTANTE' }
}

function bloque(b) {
  switch (b.t) {
    case 'p':
      return { text: b.text, style: 'body', margin: [0, 3, 0, 3] }
    case 'ul':
      return { ul: b.items.map((i) => ({ text: i, style: 'li' })), style: 'list', margin: [0, 3, 0, 5] }
    case 'ol':
      return { ol: b.items.map((i) => ({ text: i, style: 'li' })), style: 'list', margin: [0, 3, 0, 5] }
    case 'h2':
      return { text: b.text, style: 'header2', margin: [0, 10, 0, 2] }
    case 'h3':
      return { text: b.text, style: 'header3', margin: [0, 7, 0, 2] }
    case 'table':
      return {
        table: {
          headerWidths: b.widths || [100, 'auto'],
          widths: b.widths || [100, 'auto'],
          body: [b.head.map((h) => ({ text: h, style: 'th' })), ...b.rows.map((r) => r.map((c) => ({ text: c, style: 'td' })))]
        },
        layout: tablaLayout,
        margin: [0, 4, 0, 8]
      }
    case 'ejemplo':
    case 'nota':
    case 'aviso': {
      const c = Cajas[b.t]
      return {
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: c.label, fontSize: 7.5, bold: true, characterSpacing: 1, color: c.border, margin: [0, 0, 0, 2] },
              { text: b.text, style: 'body', fontSize: 9 }
            ],
            fillColor: c.fill,
            margin: [10, 7, 10, 8]
          }]]
        },
        layout: cajaLayout,
        margin: [0, 6, 0, 8]
      }
    }
    default:
      return { text: String(b), style: 'body' }
  }
}

const tablaLayout = {
  hLineWidth: () => 0.5,
  vLineWidth: () => 0.5,
  hLineColor: () => '#CBD5E1',
  vLineColor: () => '#CBD5E1',
  fillColor: (rowIdx) => (rowIdx === 0 ? '#F1F5F9' : null),
  paddingLeft: () => 5,
  paddingRight: () => 5,
  paddingTop: () => 3.5,
  paddingBottom: () => 3.5
}

const cajaLayout = {
  hLineWidth: () => 0,
  vLineWidth: (i, dd) => (i === 0 ? 2.2 : 0),
  vLineColor: () => '#94A3B8',
  hLineColor: () => '#94A3B8'
}

// cuerpo del documento
const contenido = []
for (const s of secciones) {
  contenido.push({ text: s.h1, style: 'header1', margin: [0, 12, 0, 3] })
  for (const b of s.blocks) contenido.push(bloque(b))
}

const fecha = new Date().toLocaleDateString('es-BO', { year: 'numeric', month: 'long', day: 'numeric' })

// Los metadatos del PDF van en cadenas LITERALES: si contienen caracteres no-ASCII,
// PDFKit los escribe en UTF-16BE con bytes NUL que rechazan pdf.js y pypdf
// ("A string literal cannot contain NUL (0x00) characters"). Todo el info va en ASCII puro.
const ascii = (v) => v
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[—–−]/g, '-').replace(/[·]/g, '-').replace(/[→]/g, '->')
  .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
  .replace(/[^\x20-\x7E]/g, '')

const doc = {
  pageSize: 'A4',
  pageMargins: [46, 56, 46, 48],
  info: {
    title: ascii('Manual de Usuario — Plataforma SINAGER-SAT (Web)'),
    author: ascii('VIDECI / SINAGER-SAT'),
    subject: ascii('Guía operativa completa de la web: EDAN, RIDA, ayuda humanitaria, almacenes y censo'),
    keywords: ascii('SINAGER-SAT, EDAN, RIDA, empadronamiento, PECOSA, almacenes, manual de usuario')
  },
  styles: {
    body: { fontSize: 9.5, lineHeight: 1.28 },
    li: { fontSize: 9.5, lineHeight: 1.25 },
    list: { fontSize: 9.5 },
    th: { fontSize: 8.6, bold: true, color: '#0F172A' },
    td: { fontSize: 8.8, lineHeight: 1.2 },
    header1: { fontSize: 15, bold: true, color: AZUL },
    header2: { fontSize: 11.5, bold: true, color: '#155E75' },
    header3: { fontSize: 10, bold: true, color: '#334155' }
  },
  defaultStyle: { fontSize: 9.5 },
  footer: (page, size) => ({
    text: [
      { text: 'Manual de Usuario — Plataforma SINAGER-SAT (Web) · solo parte operativa', fontSize: 7, color: '#64748B' },
      { text: `   ·   Página ${page}`, fontSize: 7.5, color: '#64748B', bold: true }
    ],
    alignment: 'center',
    margin: [0, 6, 0, 0]
  }),
  content: [
    // ── Portada ──
    logo ? { image: logo, width: 150, alignment: 'center', margin: [0, 70, 0, 18] } : { text: '', margin: [0, 40, 0, 0] },
    { text: 'PLATAFORMA SINAGER-SAT (Web)', fontSize: 12, bold: true, color: '#0E7490', alignment: 'center', characterSpacing: 2, margin: [0, 0, 0, 6] },
    { text: 'Manual de Usuario', fontSize: 30, bold: true, alignment: 'center', color: AZUL, margin: [0, 0, 0, 4] },
    { text: 'Guía completa de toda la plataforma web: EDAN, RIDA, empadronamiento,\nalmacenes, censo, SINB, OND, Repositorio Nacional y configuración', fontSize: 12, alignment: 'center', color: '#334155', margin: [0, 0, 0, 26] },
    { text: 'Versión 1.0 — ' + fecha, fontSize: 10, alignment: 'center', color: '#64748B', margin: [0, 0, 0, 4] },
    { text: 'Ministerio de Defensa Civil — VIDECI · Sistema Nacional de Gestión de Riesgos', fontSize: 9, alignment: 'center', color: '#64748B', margin: [0, 0, 0, 30] },
    { text: 'Documento de orientación para personas usuarias y para búsqueda semántica (RAG). Cubre la plataforma completa visible desde el navegador. No contiene datos personales ni información que facilite eludir los controles.', fontSize: 8.5, italics: true, alignment: 'center', color: '#475569', margin: [60, 0, 60, 0] },
    { text: 'Todo ejemplo usa nombres, municipios y cifras FICTICIOS.', fontSize: 8.5, bold: true, alignment: 'center', color: '#B45309', margin: [0, 10, 0, 0] },
    { text: '', pageBreak: 'after' },
    // ── Índice ──
    { toc: { title: { text: 'Índice', fontSize: 16, bold: true, color: AZUL, margin: [0, 0, 0, 10] }, numberType: 'numeric' }, tocLevels: ['header1', 'header2'] },
    // ── Contenido ──
    ...contenido
  ]
}

const outDir = path.join(root, 'docs')
fs.mkdirSync(outDir, { recursive: true })
const outFile = path.join(outDir, 'MANUAL_USUARIO_WEB_SINAGER-SAT.pdf')

const pdfDoc = pdfMake.createPdf(doc)
const blob = await pdfDoc.getBlob()
const buffer = Buffer.from(await blob.arrayBuffer())
fs.writeFileSync(outFile, buffer)

const paginas = buffer.toString('latin1').match(/\/Count (\d+)/g) || []
const maxPag = paginas.reduce((m, x) => Math.max(m, Number(x.replace('/Count ', ''))), 0)
console.log('OK ->', outFile)
console.log('páginas:', maxPag, '| tamaño:', (buffer.length / 1024).toFixed(0), 'KB')
