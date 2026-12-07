// Generador del "Manual de Usuario — Plataforma SINAGER-SAT (Web)".
// Uso:  node scripts/manual-web.mjs  ->  docs/MANUAL_USUARIO_WEB_SINAGER-SAT.pdf
// Contenido operativo en src/docs/manualWeb/conten1..3.mjs (formato RAG: secciones autoexplicativas).
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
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

/* ── Glifos seguros para la fuente embebida (Roboto de pdfmake) ──────────────
 * pdfmake escribe con fuentes CID subseteadas. Todo carácter que la fuente no
 * contiene se dibuja vacío y, al extraer el texto, aparece como U+0000. Si el
 * backend intercala ese texto en código JavaScript, revienta con:
 *     "A string literal cannot contain NUL (0x00) characters."
 * y el documento queda procesado a medias. Por eso se sustituyen ANTES de
 * renderizar. (Sonda empírica: → ✓ ─ ▸ extraen NUL; — – … ≥ ≤ − “ ” ‘ ’ • · » € OK.)
 * ──────────────────────────────────────────────────────────────────────────── */
const SOPORTADOS = new Set(['—', '–', '…', '≥', '≤', '−', '“', '”', '‘', '’', '•', '·', '»', '€'])
const GLIFOS = {
  '→': '»', '⇒': '»', '➔': '»', '➜': '»', '⇢': '»', '▸': '»', '▹': '»', '▶': '»', '▷': '»',
  '←': '<<', '⇐': '<<', '◂': '<<',
  '↑': '(arriba)', '↓': '(abajo)',
  '✓': 'OK', '✔': 'OK', '☑': '[x]', '☐': '[ ]',
  '✗': 'NO', '✘': 'NO',
  '─': '-', '━': '-', '│': '|', '┃': '|', '┌': '+', '┐': '+', '└': '+', '┘': '+', '├': '+', '┤': '+', '┬': '+', '┴': '+', '┼': '+',
  '★': '*', '☆': '*', '▲': '^', '▼': 'v', '►': '>', '◄': '<', '●': 'o', '○': 'o', '▪': '-', '▬': '=',
  '⚠': 'AVISO', '⚡': '!', '™': '(TM)', '®': '(R)'
}

function textoSeguro(str, avisos) {
  let sal = ''
  for (const ch of str) {
    if (GLIFOS[ch] !== undefined) { sal += GLIFOS[ch]; continue }
    if (ch.codePointAt(0) > 0xff && !SOPORTADOS.has(ch)) {
      avisos.add(ch)
      continue
    }
    sal += ch
  }
  return sal
}

/* Recorre el document-definition de pdfmake y limpia toda cadena (incluye
 * tablas, listas, estilos de carácter y cabeceras/pies de página). */
function glifosSeguros(nodo, avisos = new Set()) {
  if (typeof nodo === 'string') return textoSeguro(nodo, avisos)
  if (Array.isArray(nodo)) return nodo.map((x) => glifosSeguros(x, avisos))
  if (nodo && typeof nodo === 'object') {
    for (const k of Object.keys(nodo)) {
      const v = nodo[k]
      if (k === 'image' || k === 'vfs' || typeof v === 'function') continue
      nodo[k] = glifosSeguros(v, avisos)
    }
  }
  return nodo
}

const Cajas = {
  ejemplo: { fill: '#ECFDF5', border: '#059669', label: 'EJEMPLO' },
  nota: { fill: '#EFF6FF', border: '#2563EB', label: 'NOTA' },
  aviso: { fill: '#FEF2F2', border: '#DC2626', label: 'IMPORTANTE' }
}

function bloque(b) {
  switch (b.t) {
    case 'p':
      return { text: b.text, style: 'body', margin: [0, 2, 0, 4] }
    case 'ul':
      return { ul: b.items.map((i) => ({ text: i, style: 'li' })), style: 'list', margin: [0, 2, 0, 6] }
    case 'ol':
      return { ol: b.items.map((i) => ({ text: i, style: 'li' })), style: 'list', margin: [0, 2, 0, 6] }
    case 'h2':
      return { text: b.text, style: 'header2', margin: [0, 10, 0, 3], keepWithNext: true }
    case 'h3':
      return { text: b.text, style: 'header3', margin: [0, 8, 0, 2], keepWithNext: true }
    case 'table':
      return {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          keepWithHeaderRows: 1,
          widths: b.widths || [100, 'auto'],
          body: [b.head.map((h) => ({ text: h, style: 'th' })), ...b.rows.map((r) => r.map((c) => ({ text: c, style: 'td' })))]
        },
        layout: tablaLayout,
        margin: [0, 4, 0, 10]
      }
    case 'ejemplo':
    case 'nota':
    case 'aviso': {
      const c = Cajas[b.t]
      return {
        unbreakable: true,
        table: {
          widths: ['*'],
          body: [[{
            stack: [
              { text: c.label, fontSize: 7.5, bold: true, characterSpacing: 1, color: c.border, margin: [0, 0, 0, 2] },
              { text: b.text, style: 'body', fontSize: 9, margin: [0, 0, 0, 0] }
            ],
            fillColor: c.fill,
            margin: [10, 7, 10, 8]
          }]]
        },
        layout: cajaLayout,
        margin: [0, 6, 0, 10]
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
for (let i = 0; i < secciones.length; i++) {
  const s = secciones[i]
  contenido.push({
    text: s.h1,
    style: 'header1',
    margin: [0, 10, 0, 6],
    keepWithNext: true,
    headlineLevel: 1
  })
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

/* ── Saneador de literales con NUL ────────────────────────────────────────────
 * PDFKit/pdfmake escriben el texto de los content streams como cadenas LITERALES
 * "(...)" con códigos de glifo de 2 bytes; cuando el CID es < 256 el byte alto es
 * 0x00 y varios extractores del servidor rechazan el PDF:
 *   "A string literal cannot contain NUL (0x00) characters."
 * Esta función reescribe SOLO los streams de contenido de página: cada literal que
 * contenga 0x00 se convierte a su forma hex-equivalente <...> (idéntica según la
 * especificación PDF), recomprime, actualiza /Length y reconstruye la tabla xref.
 * Fuentes, CMaps y ToUnicode quedan intactos. Ante cualquier imprevisto devuelve
 * el buffer original (nunca rompe la generación).
 * ──────────────────────────────────────────────────────────────────────────── */
function literalesNulAHex(data) {
  const out = []
  let i = 0
  let cambiadas = 0
  while (i < data.length) {
    const c = data[i]
    if (c !== 0x28) { // no '('
      let k = i
      while (k < data.length && data[k] !== 0x28) k++
      if (k === i) k = i + 1
      out.push(data.subarray(i, k))
      i = k
      continue
    }
    // leer literal completo con escapes y anidamiento
    let j = i + 1, depth = 1
    const raw = []
    let hayNul = false
    let cerrado = false
    while (j < data.length) {
      const b = data[j]
      if (b === 0x5c) { // \
        const nx = data[j + 1]
        if (nx === 0x28 || nx === 0x29 || nx === 0x5c) { raw.push(nx); j += 2; continue }
        if (nx >= 0x30 && nx <= 0x37) {
          let oct = '', k = j + 1
          while (k < data.length && oct.length < 3 && data[k] >= 0x30 && data[k] <= 0x37) { oct += String.fromCharCode(data[k]); k++ }
          raw.push(parseInt(oct, 8)); j = k; continue
        }
        const map = { 110: 10, 114: 13, 116: 9, 98: 8, 102: 12 } // n r t b f
        if (map[nx] !== undefined) { raw.push(map[nx]); j += 2; continue }
        if (nx === 0x0a) { j += 2; continue }
        if (nx === 0x0d) { j += (data[j + 2] === 0x0a ? 3 : 2); continue }
        raw.push(nx); j += 2; continue
      }
      if (b === 0x28) { depth++; raw.push(b); j++; continue }
      if (b === 0x29) { depth--; if (depth === 0) { j++; cerrado = true; break } raw.push(b); j++; continue }
      if (b === 0) hayNul = true
      raw.push(b); j++
    }
    if (!cerrado) { // literal mal formado: copiar tal cual y seguir
      out.push(data.subarray(i, j))
      i = j
      continue
    }
    if (hayNul) {
      out.push(Buffer.from('<' + Buffer.from(raw).toString('hex') + '>', 'latin1'))
      cambiadas++
    } else {
      out.push(data.subarray(i, j))
    }
    i = j
  }
  return { buf: Buffer.concat(out), cambiadas }
}

/* ASCII85 (sin atajo 'z' por compatibilidad) con terminador ~> */
function a85Encode(buf) {
  const out = []
  for (let i = 0; i < buf.length; i += 4) {
    const chunk = buf.subarray(i, Math.min(i + 4, buf.length))
    const padded = chunk.length === 4 ? chunk : Buffer.concat([chunk, Buffer.alloc(4 - chunk.length)])
    const n = padded.readUInt32BE(0)
    if (n === 0 && chunk.length === 4) { out.push('!!!!!'); continue }
    const cs = new Array(5)
    let v = n
    for (let k = 4; k >= 0; k--) { cs[k] = String.fromCharCode(33 + (v % 85)); v = Math.floor(v / 85) }
    out.push(cs.slice(0, chunk.length === 4 ? 5 : chunk.length + 1).join(''))
  }
  return out.join('') + '~>'
}

/* Envolvemos TODOS los streams con ASCII85 para que el archivo crudo no tenga
 * NULS (ciertos backends escanean bytes crudos buscando "(" + NUL). */
function envolverStreamA85(slice) {
  const txt = slice.toString('latin1')
  const stIdx = txt.indexOf('stream')
  if (stIdx < 0) return slice
  if (/\/Filter\s*\[?\s*\/ASCII85/.test(txt.slice(0, stIdx))) return slice // ya envuelto
  const dictTxt = txt.slice(0, stIdx)
  if (!/\/Length\s+\d+/.test(dictTxt)) return slice
  let bs = stIdx + 6
  if (txt[bs] === '\r') bs++
  if (txt[bs] === '\n') bs++
  const be = txt.indexOf('endstream', bs)
  if (be < 0) return slice
  let bodyEnd = be
  while (bodyEnd > bs && /[\r\n]/.test(txt[bodyEnd - 1])) bodyEnd--
  const raw = slice.subarray(bs, bodyEnd)
  const a85 = Buffer.from(a85Encode(raw) + '\n', 'latin1')
  const mLen = dictTxt.match(/\/Length\s+(\d+)/)
  const oldFilterMatch = dictTxt.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/)
  let nuevoDict
  if (oldFilterMatch) {
    const oldF = oldFilterMatch[1]
    const enc = oldF.startsWith('[')
      ? '[/ASCII85Decode ' + oldF.slice(1) // "[/FlateDecode]" → "[/ASCII85Decode /FlateDecode]"
      : '[/ASCII85Decode ' + oldF + ']'
    nuevoDict = dictTxt.replace(oldFilterMatch[0], '/Filter ' + enc)
  } else {
    nuevoDict = dictTxt.replace(/\/Length/, '/Filter /ASCII85Decode /Length')
  }
  nuevoDict = nuevoDict.replace(mLen[0], '/Length ' + a85.length)
  return Buffer.concat([Buffer.from(nuevoDict + 'stream\n', 'latin1'), a85, Buffer.from('endstream', 'latin1'), slice.subarray(be + 9)])
}

function sanearNulEnLiterales(buf) {
  try {
    const s = buf.toString('latin1')
    const sxIdx = s.lastIndexOf('startxref')
    const eofIdx = s.lastIndexOf('%%EOF')
    if (sxIdx < 0 || eofIdx < 0) return buf
    const xrefOff = Number((s.slice(sxIdx + 9).match(/\d+/) || [])[0])
    if (!xrefOff || !s.startsWith('xref', xrefOff)) return buf

    // 1) leer entradas xref → offsets por número de objeto
    const entradas = []
    const reEnt = /^(\d{10}) (\d{5}) ([nf]) ?$/
    const partes = s.slice(xrefOff + 4, sxIdx).split(/\r?\n/)
    let baseNum = 0
    for (const ln of partes) {
      const sub = ln.match(/^(\d+) (\d+)$/)
      if (sub) { baseNum = Number(sub[1]); continue }
      const e = ln.match(/^(\d{10}) (\d{5}) ([nf])/)
      if (e) entradas[baseNum + entradas.length % 1 === baseNum ? entradas.length : entradas.length] = null // noop guard
      if (e && e[3] === 'n') entradas.push(Number(e[1]))
      if (e) baseNum++
      if (!e && !sub && ln.trim().startsWith('trailer')) break
    }
    // reconstruir con numeración correcta: volver a parsear con posición de objeto
    const offsets = {}
    {
      const reLinea = /(\d{10}) (\d{5}) ([nf])/g
      const cabeceras = []
      const reSub = /^(\d+) (\d+)\r?\n/gm
      let msub
      const region = s.slice(xrefOff + 4, sxIdx)
      // recorrer líneas
      const lineas = region.split(/\r?\n/)
      let esperado = null, contador = 0
      for (const ln of lineas) {
        const cab = ln.match(/^(\d+) (\d+)$/)
        if (cab) { esperado = Number(cab[1]); contador = 0; continue }
        const ent = ln.match(/^(\d{10}) (\d{5}) ([nf])/)
        if (ent && esperado != null) {
          if (ent[3] === 'n') offsets[esperado + contador] = Number(ent[1])
          contador++
        }
        if (ln.startsWith('trailer')) break
      }
    }

    const trailerTxt = s.slice(s.lastIndexOf('trailer'), sxIdx)
    const refRoot = (trailerTxt.match(/\/Root\s+(\d+)\s+0\s+R/) || [])[1]
    const refInfo = (trailerTxt.match(/\/Info\s+(\d+)\s+0\s+R/) || [])[1]
    if (!refRoot || !refInfo) return buf

    // 2) por cada objeto: si es stream de contenido de página con NULs, reescribir
    const nums = Object.keys(offsets).map(Number).sort((a, b) => a - b)
    const objetos = []
    for (const num of nums) {
      const off = offsets[num]
      const fin = s.indexOf('endobj', off)
      if (fin < 0) return buf
      let corte = fin + 6
      while (corte < s.length && /\s/.test(s[corte]) && s.slice(corte, corte + 8).indexOf('obj') < 0 && !/^(\d+ 0 obj|trailer|xref|startxref|%%EOF)/.test(s.slice(corte))) break
      let slice = buf.subarray(off, fin + 6)
      const stIdx = slice.indexOf('stream', slice.indexOf('obj'))
      if (stIdx > 0 && /FlateDecode/.test(slice.subarray(0, stIdx).toString('latin1'))) {
        const bodyStartAbs = off + stIdx + 6
        let bs = bodyStartAbs
        if (s[bs] === '\r') bs++
        if (s[bs] === '\n') bs++
        const beAbs = s.indexOf('endstream', bs)
        if (beAbs > bs) {
          let be = beAbs
          if (s[be - 1] === '\n') be--
          if (s[be - 1] === '\r') be--
          const dict = slice.subarray(0, stIdx).toString('latin1')
          const esDictDeContenido = /\/Length\s+\d+/.test(dict) && !/FontFile|Type0|CIDSystemInfo|CMap/.test(dict)
          try {
            const plano = zlib.inflateSync(buf.subarray(bs, be))
            const planoTxt = plano.toString('latin1')
            if (esDictDeContenido && /Tj/.test(planoTxt) && /BT/.test(planoTxt)) {
              const { buf: nuevoPlano, cambiadas } = literalesNulAHex(plano)
              if (cambiadas > 0) {
                const recomprimido = zlib.deflateSync(nuevoPlano)
                const dictNuevo = dict.replace(/\/Length\s+\d+/, '/Length ' + recomprimido.length)
                const cab = Buffer.from(dictNuevo + 'stream\n', 'latin1')
                const pie = Buffer.from('\nendstream\nendobj', 'latin1')
                slice = Buffer.concat([cab, recomprimido, pie])
              }
            }
          } catch { /* stream no inflable (fuente binaria): dejar intacto */ }
        }
      }
      objetos.push({ num, slice })
    }

    // 3) reconstruir archivo: header + objetos + xref + trailer
    const trozos = [Buffer.from('%PDF-1.3\n%\xE2\xE3\xCF\xD3\n', 'latin1')]
    const nuevasOffs = {}
    let cursor = trozos[0].length
    for (const o of objetos) {
      nuevasOffs[o.num] = cursor
      trozos.push(o.slice, Buffer.from('\n', 'latin1'))
      cursor += o.slice.length + 1
    }
    const maxNum = objetos.length ? objetos[objetos.length - 1].num : 0
    let xrefTxt = 'xref\n0 ' + (maxNum + 1) + '\n0000000000 65535 f \n'
    for (let n = 1; n <= maxNum; n++) {
      xrefTxt += (nuevasOffs[n] != null ? String(nuevasOffs[n]).padStart(10, '0') + ' 00000 n \n'
        : '0000000000 65535 f \n')
    }
    const idM = trailerTxt.match(/\/ID\s*\[[\s\S]*?\]/)
    const trailer = 'trailer\n<< /Size ' + (maxNum + 1) + ' /Root ' + refRoot + ' 0 R /Info ' + refInfo + ' 0 R'
      + (idM ? ' ' + idM[0] : '') + ' >>\nstartxref\n' + cursor + '\n%%EOF\n'
    trozos.push(Buffer.from(xrefTxt + trailer, 'latin1'))
    return Buffer.concat(trozos)
  } catch (e) {
    console.log('sanear: omiso por', String(e && e.message).slice(0, 120))
    return buf
  }
}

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
      { text: 'Manual de Usuario — Plataforma SINAGER-SAT (Web) · Guía para usuarios', fontSize: 7, color: '#64748B' },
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
    { text: 'Versión 1.2 — ' + fecha, fontSize: 10, alignment: 'center', color: '#64748B', margin: [0, 0, 0, 4] },
    { text: 'Ministerio de Defensa Civil — VIDECI · Sistema Nacional de Gestión de Riesgos', fontSize: 9, alignment: 'center', color: '#64748B', margin: [0, 0, 0, 30] },
    { text: 'Documento de orientación para personas usuarias y para búsqueda semántica (RAG). Cubre la plataforma completa visible desde el navegador. No contiene datos personales ni información que facilite eludir los controles.', fontSize: 8.5, italics: true, alignment: 'center', color: '#475569', margin: [60, 0, 60, 0] },
    { text: 'Todo ejemplo usa nombres, municipios y cifras FICTICIOS.', fontSize: 8.5, bold: true, alignment: 'center', color: '#B45309', margin: [0, 10, 0, 0] },
    { text: '', pageBreak: 'after' },
    // ── Índice ──
    { toc: { title: { text: 'Índice', fontSize: 16, bold: true, color: AZUL, margin: [0, 0, 0, 10] }, numberType: 'numeric' }, tocLevels: ['header1', 'header2'] },
    { text: '', pageBreak: 'after' },
    // ── Contenido ──
    ...contenido
  ]
}

const outDir = path.join(root, 'docs')
fs.mkdirSync(outDir, { recursive: true })
const outFile = path.join(outDir, 'MANUAL_USUARIO_WEB_SINAGER-SAT.pdf')

const glifosAvisados = new Set()
glifosSeguros(doc, glifosAvisados)
if (glifosAvisados.size) {
  console.log('AVISO: glifos fuera de la fuente, eliminados del PDF:', [...glifosAvisados].map((c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase()).join(', '))
}

const pdfDoc = pdfMake.createPdf(doc)
const blob = await pdfDoc.getBlob()
const buffer = sanearNulEnLiterales(Buffer.from(await blob.arrayBuffer()))
fs.writeFileSync(outFile, buffer)

const paginas = buffer.toString('latin1').match(/\/Count (\d+)/g) || []
const maxPag = paginas.reduce((m, x) => Math.max(m, Number(x.replace('/Count ', ''))), 0)
console.log('OK ->', outFile)
console.log('páginas:', maxPag, '| tamaño:', (buffer.length / 1024).toFixed(0), 'KB')
