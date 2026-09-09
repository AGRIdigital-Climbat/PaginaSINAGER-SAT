import * as pdfjs from 'pdfjs-dist';
import fs from 'fs';
const data = new Uint8Array(fs.readFileSync('edan.pdf'));
const pdf = await pdfjs.getDocument({ data }).promise;
let out = '';
for (let i = 1; i <= pdf.numPages; i++) {
  const page = await pdf.getPage(i);
  const tc = await page.getTextContent();
  out += '\n===== PAGINA ' + i + ' =====\n';
  for (const it of tc.items) if ('str' in it) out += it.str + '|';
}
fs.writeFileSync('edan_pdf_text.txt', out, 'utf8');
console.log('paginas', pdf.numPages);
