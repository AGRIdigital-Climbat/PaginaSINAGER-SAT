import { marked } from 'marked'
import DOMPurify from 'dompurify'

export function escapeHtml(str: string | null | undefined): string {
  if (str === null || str === undefined) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const renderer = new marked.Renderer()
renderer.link = function ({ href, title, text }: any) {
  const url = href || ''
  if (/^https?:\/\//i.test(url)) {
    const t = title ? ` title="${escapeHtml(title)}"` : ''
    return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"${t}>${text}</a>`
  }
  return text
}

marked.setOptions({ renderer, breaks: true, gfm: true })

const CITATION_RE = /\[(\d+(?:\s*,\s*\d+)*)\]/g

function citationChips(html: string): string {
  return html.replace(CITATION_RE, (_, nums: string) => {
    return nums
      .split(',')
      .map((n: string) => `<span class="cita-chip" data-fuente="${n.trim()}">${n.trim()}</span>`)
      .join(' ')
  })
}

export function renderMd(texto: string): string {
  if (!texto) return ''
  const html = marked.parse(escapeHtml(texto)) as string
  return citationChips(DOMPurify.sanitize(html))
}

export function pct(similitud?: number): string {
  return ((similitud ?? 0) * 100).toFixed(1) + '%'
}

export function ahora(): string {
  return new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
}

export function fechaCorta(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('es-BO')
}

export function fechaHora(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? iso : d.toLocaleString('es-BO')
}

export function badgeLevel(prioridad: number): number {
  if (prioridad === 1) return 1
  if (prioridad >= 2 && prioridad <= 3) return 2
  if (prioridad >= 4 && prioridad <= 5) return 3
  if (prioridad >= 6 && prioridad <= 8) return 4
  if (prioridad >= 9 && prioridad <= 13) return 5
  return 6
}

export function badgeClass(prioridad: number): string {
  return `m-badge m-badge--lvl${badgeLevel(prioridad)}`
}

export async function copyToClipboard(texto: string): Promise<void> {
  if (navigator.clipboard) {
    return navigator.clipboard.writeText(texto)
  }
  const ta = document.createElement('textarea')
  ta.value = texto
  document.body.appendChild(ta)
  ta.select()
  try { document.execCommand('copy') } finally { document.body.removeChild(ta) }
  return Promise.resolve()
}
