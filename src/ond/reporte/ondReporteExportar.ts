import type { OndReporteAfectacionData } from '../types'

export type VarianteReporte = 'completo' | 'solo_resumen' | 'solo_detalle'

export interface OndReporteOpciones {
  variante: VarianteReporte
  modulosSeleccionados: string[]
  /** total de municipios por departamento (id_depto -> {nombre,total}) para lámina 2 */
  municipiosPorDepto: Array<{ id: number; nombre: string; total: number }>
  nombreArchivo?: string
  alcanceLabel?: string
}

type DispEstado = 'reportado' | 'cero_reportado' | 'sin_registros' | 'no_disponible' | 'parcial'

const EVENTO_MODULOS = ['lluvias', 'nevadas_heladas_granizadas', 'sequias', 'incendios_forestales', 'vientos_fuertes'] as const
type EventoCodigo = typeof EVENTO_MODULOS[number]

const EVENTO_META: Record<EventoCodigo, { titulo: string; color: string; colorOscuro: string; colorSuave: string; colorBarra: string; periodoLabel: (p: any) => string; incluye: string }> = {
  lluvias: { titulo: 'LLUVIAS E INUNDACIONES', color: '#2F7DB8', colorOscuro: '#1F5E8A', colorSuave: '#EEF5FD', colorBarra: '#2F7DB8', periodoLabel: (p) => rango(p), incluye: 'Incluye lluvias intensas, inundaciones, riadas, desbordes, mazamorras y tormentas eléctricas.' },
  nevadas_heladas_granizadas: { titulo: 'NEVADAS, HELADAS Y GRANIZADAS', color: '#EF8E24', colorOscuro: '#B86712', colorSuave: '#FEF6E9', colorBarra: '#EF8E24', periodoLabel: (p) => rango(p), incluye: 'Incluye nevadas, heladas y granizadas. Puede incluir registros de temporada según el corte.' },
  sequias: { titulo: 'SEQUÍAS', color: '#CA6824', colorOscuro: '#8F4716', colorSuave: '#FCF3EE', colorBarra: '#CA6824', periodoLabel: (p) => rango(p), incluye: 'Incluye sequía, también combinada con otro evento adverso.' },
  incendios_forestales: { titulo: 'INCENDIOS FORESTALES', color: '#E45425', colorOscuro: '#B53E18', colorSuave: '#FFF1EE', colorBarra: '#E45425', periodoLabel: (p) => rango(p), incluye: 'Incluye incendios e incendios forestales.' },
  vientos_fuertes: { titulo: 'VIENTOS FUERTES', color: '#F09F3F', colorOscuro: '#B86D16', colorSuave: '#FFF6ED', colorBarra: '#F09F3F', periodoLabel: (p) => rango(p), incluye: 'Incluye vientos fuertes, también combinados con otro evento adverso.' }
}

let _alcanceLabel = ''

function esc(s: any): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function n0(v: any): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function fmtNum(v: any): string {
  if (v === null || v === undefined || v === '' || v === '-') return '-'
  const num = Number(v)
  if (!Number.isFinite(num)) return String(v)
  const neg = num < 0
  const abs = Math.abs(num)
  const [ent, dec] = abs.toString().split('.')
  const miles = ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return (neg ? '-' : '') + miles + (dec ? ',' + dec : '')
}

function fmtVal(obj: any, key: string): string {
  const disp = obj?.disponibilidad?.[key]
  const estado: DispEstado | undefined = disp?.estado
  const v = obj?.[key]
  if (estado === 'sin_registros' || estado === 'no_disponible') return '-'
  if (estado === 'cero_reportado') return '0'
  if (v === null || v === undefined || v === '') return '-'
  if (typeof v === 'number' && Number.isFinite(v)) return fmtNum(v)
  const num = Number(v)
  if (v !== '' && Number.isFinite(num) && typeof v !== 'boolean') return fmtNum(num)
  return String(v)
}

function numVal(obj: any, key: string): number | null {
  const disp = obj?.disponibilidad?.[key]
  const estado: DispEstado | undefined = disp?.estado
  if (estado === 'sin_registros' || estado === 'no_disponible') return null
  const v = obj?.[key]
  if (v === null || v === undefined || v === '') return null
  const num = Number(v)
  return Number.isFinite(num) ? num : null
}

function fmtFechaCorta(iso: any): string {
  if (!iso) return '-'
  const s = String(iso)
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return s
  const meses = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC']
  return `${m[3]}-${meses[Number(m[2]) - 1] || m[2]}-${m[1].slice(-2)}`
}

function fmtFechaLarga(iso: any): string {
  if (!iso) return '-'
  const s = String(iso)
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return s
  const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
  return `${Number(m[3])} de ${meses[Number(m[2]) - 1] || m[2]} del ${m[1]}`
}

function rango(p: any): string {
  if (!p || (!p.desde && !p.hasta)) return 'Periodo no especificado'
  return `${fmtFechaCorta(p.desde)} al ${fmtFechaCorta(p.hasta)}`
}

function hoyNombreArchivo(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `Afectacion_OND_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function pieFuente(meta: any): string {
  const fuente = meta?.fuente || 'EDAN + Repositorio (OND)'
  const corte = meta?.fecha_corte || ''
  const corteTxt = corte ? ` (actualizado al ${fmtFechaLarga(String(corte).slice(0, 10))})` : ''
  return `Fuente: Viceministerio de Defensa Civil, Observatorio Nacional de Desastres, base de afectaciones${corteTxt}. ${esc(fuente)}. Declaratorias conforme a la Ley N.º 602 de Gestión de Riesgos y su reglamento, Decreto Supremo N.º 2342.`
}

function chipCorte(meta: any, alcanceLabel?: string): string {
  const c = meta?.fecha_corte ? fmtFechaCorta(String(meta.fecha_corte).slice(0, 10)) : 'SIN CORTE'
  const desde = meta?.filtros_aplicados?.desde || (meta?.periodos && Object.values(meta.periodos)[0] && (Object.values(meta.periodos)[0] as any).desde) || ''
  const desdeTxt = desde ? fmtFechaCorta(String(desde).slice(0, 10)) : ''
  const ini = desdeTxt ? `<span class="chip-corte-ini">Inicio: ${esc(desdeTxt)}</span>` : ''
  const alcance = alcanceLabel ? `<span class="chip-alcance">${esc(alcanceLabel)}</span>` : ''
  return `<div class="chip-corte-wrap">${alcance}<div class="chip-corte">${ini}<span class="chip-corte-k">CORTE</span><span class="chip-corte-v">${esc(c)}</span></div></div>`
}

function logosDerecha(): string {
  // Logos institucionales como en el diseño original.
  return `<div class="logos">
    <img src="__BASE_URL__images/LOGO_VIDECI.png" alt="VIDECI" style="height:34pt" onerror="this.style.display='none'"/>
    <img src="__BASE_URL__images/logo_sinager.png" alt="SINAGER" onerror="this.style.display='none'"/>
  </div>`
}

function iconoSvg(kind: string): string {
  const common = 'width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"'
  const icons: Record<string, string> = {
    resumen: `<svg ${common}><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    mapa: `<svg ${common}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>`,
    personas: `<svg ${common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`,
    lluvia: `<svg ${common}><path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/><line x1="8" y1="16" x2="8" y2="20"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="16" y1="16" x2="16" y2="20"/></svg>`,
    nieve: `<svg ${common}><path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="8" y1="20" x2="8.01" y2="20"/><line x1="12" y1="18" x2="12.01" y2="18"/><line x1="12" y1="22" x2="12.01" y2="22"/><line x1="16" y1="16" x2="16.01" y2="16"/><line x1="16" y1="20" x2="16.01" y2="20"/></svg>`,
    sequia: `<svg ${common}><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    incendio: `<svg ${common}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
    viento: `<svg ${common}><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>`
  }
  return icons[kind] || '<span class="icon-dot"></span>'
}

function iconoPorCodigo(codigo: EventoCodigo): string {
  const map: Record<EventoCodigo, string> = {
    lluvias: 'lluvia',
    nevadas_heladas_granizadas: 'nieve',
    sequias: 'sequia',
    incendios_forestales: 'incendio',
    vientos_fuertes: 'viento'
  }
  return map[codigo] || 'resumen'
}

function headSlide(color: string, titulo: string, subtitulo: string, meta: any, icono = '', alcanceLabel = _alcanceLabel): string {
  return `<div class="slide-head">
    <div class="slide-head-left">
      <div class="icon-box" style="background:${color}">${icono || '<span class="icon-dot"></span>'}</div>
      <div class="slide-titles">
        <div class="slide-title">${esc(titulo)}</div>
        <div class="slide-sub">${subtitulo}</div>
      </div>
    </div>
    <div class="slide-head-right">
      ${logosDerecha()}
      ${chipCorte(meta, alcanceLabel)}
    </div>
  </div>
  <div class="rule" style="background:linear-gradient(90deg, ${color}, ${color}55, transparent)"></div>`
}

function pieSlide(meta: any): string {
  return `<div class="slide-foot">
    <div class="foot-left">${esc(pieFuente(meta))}</div>
    <div class="foot-right">Viceministerio de Defensa Civil · Sistema Integrado de Información y Alerta para la Gestión del Riesgo de Desastres (SINAGER-SAT)</div>
  </div>`
}

function kpi(label: string, valor: string, grande = false): string {
  return `<div class="kpi ${grande ? 'kpi-grande' : ''}">
    <div class="kpi-v">${esc(valor)}</div>
    <div class="kpi-l">${esc(label)}</div>
  </div>`
}

function barraAfectadosDamnificados(af: number | null, da: number | null): string {
  const a = af ?? 0
  const d = da ?? 0
  const total = a + d
  const pa = total > 0 ? (a / total) * 100 : 50
  const pd = total > 0 ? (d / total) * 100 : 50
  return `<div class="bar-split">
    <div class="bar-seg bar-af" style="width:${pa}%"></div>
    <div class="bar-seg bar-da" style="width:${pd}%"></div>
  </div>
  <div class="bar-legend"><span><i class="dot dot-af"></i>Familias afectadas</span><span><i class="dot dot-da"></i>Familias damnificadas</span></div>`
}

function notaMultievento(): string {
  return `<div class="nota-multi">* Declaratoria multievento: abarca este y otros eventos adversos. Las láminas no deben sumarse entre sí.</div>`
}

function declCounts(mod: any): { des: number; eme: number } {
  const r = mod?.resumen || {}
  const des = n0(r.desastre_departamental) + n0(r.desastre_municipal)
  const eme = n0(r.emergencia_departamental) + n0(r.emergencia_municipal)
  return { des, eme }
}

function mayorAfectacion(mod: any): { depto: string; pct: number } | null {
  const rows = (mod?.por_departamento || []) as any[]
  const total = n0(mod?.resumen?.familias_damnificadas)
  if (!rows.length || total <= 0) return null
  let best: any = null
  for (const r of rows) {
    const v = n0(r.familias_damnificadas)
    if (!best || v > n0(best.familias_damnificadas)) best = r
  }
  if (!best) return null
  const pct = Math.round((n0(best.familias_damnificadas) / total) * 100)
  const nombre = best?.departamento?.nombre || best?.nombre || ''
  return nombre ? { depto: nombre, pct } : null
}

function slideResumenNacional(data: OndReporteAfectacionData): string {
  const meta = data?.meta || data?.general || {}
  const cards = EVENTO_MODULOS.map((codigo) => {
    const mod = (data?.modulos as any)?.[codigo]
    const metaEv = EVENTO_META[codigo]
    if (!mod) return `<div class="ev-card" style="border-top:4px solid ${metaEv.color}"><div class="ev-name" style="color:${metaEv.color}">${esc(metaEv.titulo)}</div><div class="muted">Sin datos</div></div>`
    const r = mod.resumen || {}
    const af = numVal(r, 'familias_afectadas')
    const da = numVal(r, 'familias_damnificadas')
    const tot = numVal(r, 'total_familias')
    const dc = declCounts(mod)
    const mayor = mayorAfectacion(mod)
    const haA = fmtVal(r, 'has_afectadas')
    const haP = fmtVal(r, 'has_perdidas')
    const ganado = fmtVal(r, 'ganado_perdido')
    const periodo = mod.periodo ? rango(mod.periodo) : (meta?.periodos?.[codigo] ? rango(meta.periodos[codigo]) : '')
    const metricRows = [
      { label: 'Municipios afectados', value: fmtVal(r,'municipios') },
      { label: 'Departamentos', value: fmtVal(r,'departamentos_con_afectacion') },
      { label: 'Comunidades', value: fmtVal(r,'comunidades') },
    ]
    if (haA !== '-' || haP !== '-') {
      metricRows.push({ label: 'Hectáreas afectadas', value: haA })
      metricRows.push({ label: 'Hectáreas perdidas', value: haP })
    }
    if (ganado !== '-') metricRows.push({ label: 'Cabezas de ganado perdidas', value: ganado })
    if (codigo === 'incendios_forestales') {
      metricRows.push({ label: 'Viviendas afectadas', value: fmtVal(r,'viviendas_afectadas') })
      metricRows.push({ label: 'Viviendas destruidas', value: fmtVal(r,'viviendas_destruidas') })
    }
    const metricRowsHtml = metricRows.map(x => `<div class="ev-row"><span class="ev-row-l">${esc(x.label)}</span><span class="ev-row-v">${esc(x.value)}</span></div>`).join('')

    return `<div class="ev-card" style="background:${metaEv.colorSuave}">
      <div class="ev-head" style="background:${metaEv.color}">
        <div class="ev-head-icon">${iconoSvg(iconoPorCodigo(codigo))}</div>
        <div class="ev-head-txt">
          <div class="ev-name">${esc(metaEv.titulo)}</div>
          <div class="ev-periodo">${esc(periodo)}</div>
        </div>
      </div>
      <div class="ev-body">
        <div class="ev-total-label">Total de familias afectadas y damnificadas</div>
        <div class="ev-total" style="color:${metaEv.colorOscuro}">${esc(tot == null ? '-' : fmtNum(tot))}</div>
        ${barraAfectadosDamnificados(af, da)}
        <div class="ev-two">
          <div class="ev-two-box"><div class="ev-num">${esc(fmtVal(r,'familias_afectadas'))}</div><div class="ev-lbl">afectadas</div></div>
          <div class="ev-two-box"><div class="ev-num">${esc(fmtVal(r,'familias_damnificadas'))}</div><div class="ev-lbl">damnificadas</div></div>
        </div>
        <div class="ev-rows">${metricRowsHtml}</div>
        <div class="ev-bottom">
          <div class="ev-decls">
            <span class="decl-badge decl-des">Desastre ${dc.des}</span>
            <span class="decl-badge decl-eme">Emergencia ${dc.eme}</span>
          </div>
          ${mayor ? `<div class="ev-mayor" style="border-left:4px solid ${metaEv.color}"><strong>${esc(mayor.depto)}</strong> concentra la mayor afectación<span>${mayor.pct} % de las familias damnificadas</span></div>` : `<div class="ev-mayor ev-mayor-empty">Sin concentración destacada</div>`}
        </div>
      </div>
    </div>`
  }).join('')

  return `<section class="slide">
    ${headSlide('#D86A27', 'AFECTACIÓN POR EVENTOS ADVERSOS', `<p>Resumen nacional por evento adverso. Las declaratorias multievento se contabilizan en cada evento que corresponda; los totales por evento no deben sumarse entre sí.</p>`, meta, iconoSvg('resumen'))}
    <div class="slide-body">
      <div class="ev-cards">${cards}</div>
    </div>
    ${pieSlide(meta)}
  </section>`
}

function normName(s: any): string {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
}

function slideMunicipiosDesastre(data: OndReporteAfectacionData, municipiosPorDepto: Array<{ id: number; nombre: string; total: number }>): string {
  const meta = data?.meta || data?.general || {}
  const filtros = (meta as any)?.filtros_aplicados || {}
  const idsDepFiltro: number[] = (filtros.id_departamentos || filtros.id_departamento || []).map((x: any) => Number(x)).filter(Boolean)
  const filtrarPorDepto = idsDepFiltro.length > 0
  // provincia/municipio: el alcance geográfico se refleja por departamento cuando aplica
  // gather per-depto sets across selected event modules
  const depMap = new Map<string, { id: number; nombre: string; total: number; desastre: Set<string>; emergencia: Set<string>; afectados: Set<string> }>()
  for (const d of municipiosPorDepto) {
    if (filtrarPorDepto && !idsDepFiltro.includes(Number(d.id))) continue
    const key = String(d.id || normName(d.nombre))
    depMap.set(key, { id: d.id, nombre: d.nombre, total: d.total || 0, desastre: new Set(), emergencia: new Set(), afectados: new Set() })
  }
  const ensure = (id: any, nombre: any) => {
    const key = String(id || normName(nombre))
    if (!depMap.has(key)) depMap.set(key, { id: Number(id)||0, nombre: String(nombre||'Sin departamento'), total: 0, desastre: new Set(), emergencia: new Set(), afectados: new Set() })
    return depMap.get(key)!
  }
  const muniKey = (m: any) => String(m?.municipio?.id || m?.id || normName(m?.municipio?.nombre || m?.nombre))

  for (const codigo of EVENTO_MODULOS) {
    const mod = (data?.modulos as any)?.[codigo]
    if (!mod) continue
    // declaratorias
    for (const dec of (mod.declaratorias || [])) {
      if (dec?.nivel !== 'municipal') continue
      const dep = ensure(dec?.departamento?.id, dec?.departamento?.nombre)
      const mk = muniKey(dec)
      if (dec?.tipo === 'desastre') dep.desastre.add(mk)
      else if (dec?.tipo === 'emergencia') dep.emergencia.add(mk)
    }
    // afectados por municipio
    for (const row of (mod.por_municipio || [])) {
      const dep = ensure(row?.departamento?.id, row?.departamento?.nombre)
      dep.afectados.add(muniKey(row))
    }
  }

  // precedence: desastre > emergencia > afectado sin declaratoria
  const rows = [...depMap.values()].map(d => {
    // remove overlaps by precedence
    const desastre = d.desastre
    const emergencia = new Set([...d.emergencia].filter(x => !desastre.has(x)))
    const afectadosSolo = new Set([...d.afectados].filter(x => !desastre.has(x) && !emergencia.has(x)))
    const total = d.total || (desastre.size + emergencia.size + afectadosSolo.size) || 0
    const afectados = desastre.size + emergencia.size + afectadosSolo.size
    const noAfectados = Math.max(0, total - afectados)
    const pct = total > 0 ? Math.round((desastre.size / total) * 100) : 0
    return { nombre: d.nombre, total, desastre: desastre.size, emergencia: emergencia.size, afectadosSolo: afectadosSolo.size, afectados, noAfectados, pct }
  }).sort((a,b) => b.pct - a.pct || b.desastre - a.desastre)

  const totalMun = rows.reduce((s,r) => s + r.total, 0) || 343
  const totalAfectados = rows.reduce((s,r) => s + r.afectados, 0)
  const totalDesastre = rows.reduce((s,r) => s + r.desastre, 0)
  const totalEmergencia = rows.reduce((s,r) => s + r.emergencia, 0)

  const barras = rows.map(r => {
    const t = r.total || 1
    const pDes = (r.desastre / t) * 100
    const pEme = (r.emergencia / t) * 100
    const pAfe = (r.afectadosSolo / t) * 100
    const pNo = Math.max(0, 100 - pDes - pEme - pAfe)
    return `<div class="md-row">
      <div class="md-name">${esc(r.nombre)}</div>
      <div class="md-bar-wrap">
        <div class="md-bar">
          <span class="md-seg md-des" style="width:${pDes}%"></span>
          <span class="md-seg md-eme" style="width:${pEme}%"></span>
          <span class="md-seg md-afe" style="width:${pAfe}%"></span>
          <span class="md-seg md-no" style="width:${pNo}%"></span>
        </div>
      </div>
      <div class="md-pct">${r.pct} %</div>
      <div class="md-meta">${r.desastre} con desastre<br>${r.afectados} afectados (${r.total ? Math.round(r.afectados/r.total*100) : 0} %)${r.emergencia ? ` · ${r.emergencia} con emergencia` : ''}</div>
    </div>`
  }).join('')

  // declaratorias (across modules, unique)
  const decDep = new Map<string, any>()
  const decMun = new Map<string, any>()
  for (const codigo of EVENTO_MODULOS) {
    const mod = (data?.modulos as any)?.[codigo]
    for (const dec of (mod?.declaratorias || [])) {
      const depId = Number(dec?.departamento?.id || 0)
      if (filtrarPorDepto && depId && !idsDepFiltro.includes(depId)) continue
      const k = String(dec?.id_documento || `${dec?.nivel}-${dec?.tipo}-${dec?.departamento?.id}-${dec?.municipio?.id}-${dec?.documento?.nro_documento || dec?.numero_ley_decreto || ''}`)
      if (dec?.nivel === 'departamental') { if (!decDep.has(k)) decDep.set(k, dec) }
      else if (dec?.nivel === 'municipal') { if (!decMun.has(k)) decMun.set(k, dec) }
    }
  }
  const decDepItems = [...decDep.values()].sort((a,b) => String(a?.tipo||'').localeCompare(String(b?.tipo||'')) || String(a?.departamento?.nombre||'').localeCompare(String(b?.departamento?.nombre||'')))
  const decMunItems = [...decMun.values()].sort((a,b) => String(a?.departamento?.nombre||'').localeCompare(String(b?.departamento?.nombre||'')) || String(a?.municipio?.nombre||'').localeCompare(String(b?.municipio?.nombre||'')))
  const renderDecDep = (d:any) => {
    const tipo = String(d?.tipo||'').toLowerCase() === 'desastre' ? 'Desastre' : 'Emergencia'
    const dep = d?.departamento?.nombre || '-'
    const doc = d?.documento?.nro_documento || d?.numero_ley_decreto || ''
    const fecha = d?.fecha_promulgacion ? fmtFechaCorta(d.fecha_promulgacion) : ''
    return `<div class="dec-item dec-item-dep"><span class="dec-tipo ${tipo==='Desastre'?'t-des':'t-eme'}">${tipo}</span> <strong>${esc(dep)}</strong> <span>${esc(doc)}</span>${fecha ? ` <span class="muted">${esc(fecha)}</span>` : ''}</div>`
  }
  const renderDecMun = (d:any) => {
    const tipo = String(d?.tipo||'').toLowerCase() === 'desastre' ? 'Desastre' : 'Emergencia'
    const dep = d?.departamento?.nombre || '-'
    const mun = d?.municipio?.nombre ? ` / ${d.municipio.nombre}` : ''
    const doc = d?.documento?.nro_documento || d?.numero_ley_decreto || ''
    const fecha = d?.fecha_promulgacion ? fmtFechaCorta(d.fecha_promulgacion) : ''
    return `<div class="dec-item"><span class="dec-tipo ${tipo==='Desastre'?'t-des':'t-eme'}">${tipo}</span> <strong>${esc(dep)}${esc(mun)}</strong> ${esc(doc)}${fecha ? ` <span class="muted">${esc(fecha)}</span>` : ''}</div>`
  }
  const decDepHtml = decDepItems.length ? decDepItems.map(renderDecDep).join('') : '<div class="muted">Sin declaratorias departamentales en el alcance seleccionado.</div>'
  const decMunHtml = decMunItems.length ? decMunItems.slice(0,12).map(renderDecMun).join('') + (decMunItems.length>12 ? `<div class="muted small">+ ${decMunItems.length-12} declaratoria(s) municipal(es) más.</div>` : '') : '<div class="muted">Sin declaratorias municipales en el alcance seleccionado.</div>'

  return `<section class="slide">
    ${headSlide('#C63B36', 'MUNICIPIOS CON DESASTRE', `<p>Porcentaje de municipios por departamento con declaratoria municipal de desastre en los eventos considerados. Cada municipio se contabiliza una sola vez.</p>`, meta, iconoSvg('mapa'))}
    <div class="slide-body md-layout">
      <div class="md-left">
        <div class="md-legend">
          <span><i class="lg lg-des"></i>Con declaratoria municipal de desastre</span>
          <span><i class="lg lg-eme"></i>Con declaratoria municipal de emergencia</span>
          <span><i class="lg lg-afe"></i>Afectados sin declaratoria</span>
          <span><i class="lg lg-no"></i>No afectados</span>
        </div>
        <div class="md-rows">${barras || '<div class="muted">Sin datos territoriales para el filtro seleccionado.</div>'}</div>
        <div class="md-nacional">
          <div class="md-nac-title">Bolivia: ${fmtNum(totalMun)} municipios</div>
          <div class="md-nac-kpis">
            <div><b>${totalMun ? Math.round(totalAfectados/totalMun*100) : 0} %</b> ${fmtNum(totalAfectados)} municipios afectados</div>
            <div><b>${totalMun ? Math.round(totalDesastre/totalMun*100) : 0} %</b> ${fmtNum(totalDesastre)} con declaratoria de desastre</div>
            <div><b>${totalMun ? Math.round(totalEmergencia/totalMun*100) : 0} %</b> ${fmtNum(totalEmergencia)} con declaratoria de emergencia</div>
          </div>
        </div>
      </div>
      <div class="md-right">
        <div class="panel">
          <div class="panel-title" style="color:#C63B36">Resumen</div>
          <div class="md-resumen-grid">
            <div class="md-resumen-item"><span class="md-resumen-v">${fmtNum(totalDesastre)}</span><span class="md-resumen-l">Municipios con desastre</span></div>
            <div class="md-resumen-item"><span class="md-resumen-v">${fmtNum(totalEmergencia)}</span><span class="md-resumen-l">Municipios con emergencia</span></div>
            <div class="md-resumen-item"><span class="md-resumen-v">${fmtNum(totalAfectados)}</span><span class="md-resumen-l">Municipios afectados</span></div>
            <div class="md-resumen-item"><span class="md-resumen-v">${fmtNum(totalMun)}</span><span class="md-resumen-l">Total municipios (alcance)</span></div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-title" style="color:#C63B36">Declaratorias departamentales</div>
          ${decDepHtml}
        </div>
        <div class="panel">
          <div class="panel-title" style="color:#C63B36">Declaratorias municipales</div>
          ${decMunHtml}
        </div>
        <div class="panel muted small">
          <strong>Cómo leer:</strong> el porcentaje indica la proporción de municipios del departamento con declaratoria municipal de desastre. Si un municipio tiene desastre y emergencia en eventos distintos, se contabiliza como desastre. Base: ${fmtNum(totalMun)} municipios en el alcance mostrado.        </div>
      </div>
    </div>
    ${pieSlide(meta)}
  </section>`
}

function slideFallecidos(data: OndReporteAfectacionData): string {
  const meta = data?.meta || data?.general || {}
  const rn = data?.resumen_nacional || {}
  const fallecidos = fmtVal(rn, 'fallecidos')
  const desaparecidos = fmtVal(rn, 'desaparecidos')

  // aggregate rows from all modules por_municipio where fallecidos/desaparecidos reported > 0 or not null
  const rows: Array<any> = []
  for (const codigo of EVENTO_MODULOS) {
    const mod = (data?.modulos as any)?.[codigo]
    if (!mod) continue
    const eventoNombre = EVENTO_META[codigo].titulo
    for (const m of (mod.por_municipio || [])) {
      const fal = numVal(m, 'fallecidos')
      const des = numVal(m, 'desaparecidos')
      if ((fal && fal > 0) || (des && des > 0)) {
        const obs = (m?.observaciones_impacto || []).flatMap((o: any) => Array.isArray(o?.observaciones) ? o.observaciones : []).filter(Boolean)
        rows.push({
          municipio: m?.municipio?.nombre || m?.nombre || '-',
          departamento: m?.departamento?.nombre || '',
          evento: eventoNombre,
          fallecidos: fal ?? 0,
          desaparecidos: des ?? 0,
          causa: obs.join(' | '),
          fecha: ''
        })
      }
    }
  }
  // if no municipality-level rows, try por_evento level
  if (!rows.length) {
    for (const codigo of EVENTO_MODULOS) {
      const mod = (data?.modulos as any)?.[codigo]
      if (!mod) continue
      const fal = numVal(mod?.resumen || {}, 'fallecidos')
      const des = numVal(mod?.resumen || {}, 'desaparecidos')
      if ((fal && fal > 0) || (des && des > 0)) {
        rows.push({ municipio: '(agregado)', departamento: '', evento: EVENTO_META[codigo].titulo, fallecidos: fal ?? 0, desaparecidos: des ?? 0, causa: '', fecha: '' })
      }
    }
  }

  const conFecha = rows.filter(r => r.fecha)
  const mesesDistintos = new Set(conFecha.map(r => String(r.fecha).slice(0,7))).size
  // agrupación dinámica: por mes o año según densidad; si no hay fechas, por evento (si hay varios) o sin grupo
  let modoGrupo: 'mes' | 'anio' | 'evento' | 'ninguno' = 'ninguno'
  if (conFecha.length > 0) {
    modoGrupo = (mesesDistintos > 12 || rows.length <= 6) ? 'anio' : 'mes'
  } else {
    const eventosDistintos = new Set(rows.map(r => r.evento)).size
    modoGrupo = (rows.length > 6 && eventosDistintos > 1) ? 'evento' : 'ninguno'
  }
  const grupos = new Map<string, any[]>()
  for (const r of rows) {
    let key = 'Todos'
    if (modoGrupo === 'mes') key = r.fecha ? String(r.fecha).slice(0,7) : 'Sin fecha reportada'
    else if (modoGrupo === 'anio') key = r.fecha ? String(r.fecha).slice(0,4) : 'Sin fecha reportada'
    else if (modoGrupo === 'evento') key = r.evento || 'Sin evento'
    if (!grupos.has(key)) grupos.set(key, [])
    grupos.get(key)!.push(r)
  }
  const labelGrupo = (key: string) => {
    const m = key.match(/^(\d{4})-(\d{2})$/)
    if (m) {
      const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
      return `${meses[Number(m[2]) - 1] || m[2]} ${m[1]}`
    }
    return key
  }
  const rowsHtml = rows.length ? [...grupos.entries()].map(([k, items]) => {
    const head = (modoGrupo === 'ninguno') ? '' : `<tr class="fd-group-row"><td colspan="6"><strong>${esc(labelGrupo(k))}</strong> <span class="muted">(${items.length} registro(s))</span></td></tr>`
    const body = items.map(r => `<tr>
    <td class="muted">${esc(r.fecha || '-')}</td>
    <td>${esc(r.municipio)}${r.departamento ? `<div class="muted small">${esc(r.departamento)}</div>` : ''}</td>
    <td>${esc(r.evento)}</td>
    <td class="num">${r.fallecidos ? fmtNum(r.fallecidos) : '-'}</td>
    <td class="num">${r.desaparecidos ? fmtNum(r.desaparecidos) : '-'}</td>
    <td>${r.causa ? esc(r.causa) : '<span class="muted">-</span>'}</td>
  </tr>`).join('')
    return head + body
  }).join('') : `<tr><td colspan="6" class="muted" style="text-align:center;padding:16px">Sin registros de personas fallecidas o desaparecidas en los datos disponibles.</td></tr>`

  return `<section class="slide">
    ${headSlide('#C63B36', 'FALLECIDOS Y DESAPARECIDOS', `<p>Personas fallecidas y desaparecidas registradas en eventos adversos.</p>`, meta, iconoSvg('personas'))}
    <div class="slide-body fd-layout">
      <div class="fd-kpis">
        <div class="fd-kpi"><div class="fd-kpi-v">${esc(fallecidos)}</div><div class="fd-kpi-l">personas fallecidas</div></div>
        <div class="fd-kpi"><div class="fd-kpi-v">${esc(desaparecidos)}</div><div class="fd-kpi-l">personas desaparecidas</div></div>
        <div class="fd-kpi fd-kpi-sm"><div class="fd-kpi-v">${fmtNum(rows.length)}</div><div class="fd-kpi-l">registros con afectación</div></div>
      </div>
      <div class="fd-table-wrap">
        <table class="tabla">
          <thead><tr><th>Fecha</th><th>Municipio</th><th>Evento adverso</th><th class="num">Fallecidas</th><th class="num">Desaparecidas</th><th>Causa / observaciones</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
    ${pieSlide(meta)}
  </section>`
}

function getDeptTotal(nombre: string, municipiosPorDepto: Array<{ id: number; nombre: string; total: number }>): number {
  const n = normName(nombre)
  const f = municipiosPorDepto.find(d => normName(d.nombre) === n || normName(d.nombre).includes(n) || n.includes(normName(d.nombre)))
  return f?.total || 0
}

function declPorNivel(mod: any, nivel: 'departamental' | 'municipal', tipo: 'desastre' | 'emergencia') {
  return (mod?.declaratorias || []).filter((d: any) => d?.nivel === nivel && d?.tipo === tipo)
}

function listaDeclaratorias(items: any[], nivel: 'departamental' | 'municipal'): string {
  if (!items.length) return '<div class="muted">Ninguno en el periodo.</div>'
  // group by departamento
  const byDep = new Map<string, any[]>()
  for (const d of items) {
    const dep = d?.departamento?.nombre || 'Sin departamento'
    if (!byDep.has(dep)) byDep.set(dep, [])
    byDep.get(dep)!.push(d)
  }
  return [...byDep.entries()].map(([dep, arr]) => {
    const names = arr.map((d: any) => {
      const muni = d?.municipio?.nombre || dep
      const doc = d?.documento?.nro_documento ? ` (${d.documento.nro_documento})` : ''
      const star = d?.multievento ? '*' : ''
      return `${muni}${star}${doc}`
    })
    const label = nivel === 'municipal' ? `${dep} (${arr.length})` : dep
    return `<div class="dec-line"><strong>${esc(label)}:</strong> ${esc(names.join(', '))}</div>`
  }).join('')
}

function listaDeclaratoriasDepartamental(items: any[]): string {
  if (!items.length) return '<div class="muted">Sin declaratorias departamentales en el periodo.</div>'
  return items.map((d: any) => {
    const tipo = d?.tipo === 'desastre' ? 'Desastre' : 'Emergencia'
    const dep = d?.departamento?.nombre || '-'
    const doc = d?.documento?.nro_documento || ''
    const fecha = d?.fecha_promulgacion ? fmtFechaCorta(d.fecha_promulgacion) : ''
    const star = d?.multievento ? '*' : ''
    return `<div class="dec-line"><span class="dec-tipo ${tipo==='Desastre'?'t-des':'t-eme'}">${tipo}</span> <strong>${esc(dep)}${star}</strong> ${esc(doc)} ${fecha ? `<span class="muted">${esc(fecha)}</span>` : ''}</div>`
  }).join('')
}

function slideEventoResumen(codigo: EventoCodigo, mod: any, data: OndReporteAfectacionData): string {
  const meta = data?.meta || data?.general || {}
  const m = EVENTO_META[codigo]
  const r = mod?.resumen || {}
  const af = numVal(r, 'familias_afectadas')
  const da = numVal(r, 'familias_damnificadas')
  const tot = numVal(r, 'total_familias')
  const periodo = mod?.periodo ? rango(mod.periodo) : (meta?.periodos?.[codigo] ? rango(meta.periodos[codigo]) : '-')

  const depRows = [...(mod?.por_departamento || [])].sort((a: any,b: any) => (n0(b.familias_damnificadas) - n0(a.familias_damnificadas)) || (n0(b.familias_afectadas) - n0(a.familias_afectadas)))
  const maxD = Math.max(1, ...depRows.map((x: any) => n0(x.familias_damnificadas)))
  const barras = depRows.map((row: any) => {
    const nombre = row?.departamento?.nombre || row?.nombre || '-'
    const v = numVal(row, 'familias_damnificadas')
    const w = v == null ? 0 : (v / maxD) * 100
    return `<div class="bar-row"><div class="bar-name">${esc(nombre)}</div><div class="bar-track"><div class="bar-fill" style="width:${w}%;background:${m.color}"></div></div><div class="bar-val">${esc(fmtVal(row,'familias_damnificadas'))}</div></div>`
  }).join('') || '<div class="muted">Sin datos por departamento.</div>'

  const decDep = (mod?.declaratorias || []).filter((d:any) => d?.nivel === 'departamental')
  const decMunDes = declPorNivel(mod, 'municipal', 'desastre')
  const decMunEme = declPorNivel(mod, 'municipal', 'emergencia')
  const mayor = mayorAfectacion(mod)

  const alertas = (mod?.alertas_calidad || []).slice(0, 3)
  const alertasHtml = alertas.length ? `<div class="panel"><div class="panel-title" style="color:${m.colorOscuro}">Alertas de calidad</div>${alertas.map((a:any)=>`<div class="dec-line small muted">• ${esc(a?.mensaje || a?.codigo || '')}</div>`).join('')}</div>` : ''

  return `<section class="slide">
    ${headSlide(m.color, m.titulo, `<p>Periodo: ${esc(periodo)}. ${esc(m.incluye)}</p>`, meta, iconoSvg(iconoPorCodigo(codigo)))}
    <div class="slide-body er-layout">
      <div class="er-left">
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Afectación</div>
          <div class="er-total-label">Total de familias afectadas y damnificadas</div>
          <div class="er-total" style="color:${m.colorOscuro}">${esc(tot == null ? '-' : fmtNum(tot))}</div>
          ${barraAfectadosDamnificados(af, da)}
          <div class="er-kpis">
            ${kpi('familias afectadas', fmtVal(r,'familias_afectadas'))}
            ${kpi('familias damnificadas', fmtVal(r,'familias_damnificadas'))}
            ${kpi('municipios afectados', fmtVal(r,'municipios'))}
            ${kpi('departamentos', fmtVal(r,'departamentos_con_afectacion'))}
            ${kpi('comunidades', fmtVal(r,'comunidades'))}
            ${kpi('hectáreas afectadas', fmtVal(r,'has_afectadas'))}
            ${kpi('hectáreas perdidas', fmtVal(r,'has_perdidas'))}
            ${kpi('cabezas de ganado perdidas', fmtVal(r,'ganado_perdido'))}
            ${kpi('personas fallecidas', fmtVal(r,'fallecidos'))}
            ${kpi('personas desaparecidas', fmtVal(r,'desaparecidos'))}
          </div>
        </div>
        ${mayor ? `<div class="ev-mayor" style="border-left:4px solid ${m.color}"><strong>${esc(mayor.depto)}</strong> concentra la mayor afectación<br><span>${mayor.pct} % de las familias damnificadas</span></div>` : ''}
      </div>
      <div class="er-mid">
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Familias damnificadas por departamento</div>
          <div class="bars">${barras}</div>
        </div>
        ${alertasHtml}
      </div>
      <div class="er-right">
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Declaratorias departamentales</div>
          ${listaDeclaratoriasDepartamental(decDep)}
        </div>
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Declaratorias municipales</div>
          <div class="dec-line"><span class="dec-tipo t-des">Desastre</span> ${decMunDes.length} municipio(s)</div>
          <div class="dec-line"><span class="dec-tipo t-eme">Emergencia</span> ${decMunEme.length} municipio(s)</div>
          ${ (decMunDes.some((d:any)=>d.multievento) || decMunEme.some((d:any)=>d.multievento) || decDep.some((d:any)=>d.multievento)) ? `<div class="muted small" style="margin-top:6px">Hay declaratorias multievento (*). Detalle en la lámina siguiente.</div>` : ''}
        </div>
      </div>
    </div>
    ${pieSlide(meta)}
  </section>`
}

function slideEventoDetalle(codigo: EventoCodigo, mod: any, data: OndReporteAfectacionData, municipiosPorDepto: Array<{ id: number; nombre: string; total: number }>): string {
  const meta = data?.meta || data?.general || {}
  const m = EVENTO_META[codigo]
  const periodo = mod?.periodo ? rango(mod.periodo) : (meta?.periodos?.[codigo] ? rango(meta.periodos[codigo]) : '-')
  const depRows = [...(mod?.por_departamento || [])].sort((a: any,b: any) => (n0(b.familias_damnificadas) - n0(a.familias_damnificadas)) || (n0(b.total_familias) - n0(a.total_familias)))

  const totalMunPais = municipiosPorDepto.reduce((s,d)=>s + (d.total||0), 0) || 343
  const totalDes = (mod?.declaratorias || []).filter((d:any)=>d?.nivel==='municipal' && d?.tipo==='desastre').length
  const totalEme = (mod?.declaratorias || []).filter((d:any)=>d?.nivel==='municipal' && d?.tipo==='emergencia').length

  let sumA=0,sumD=0,sumHa=0
  const rowsHtml = depRows.map((row: any) => {
    const nombre = row?.departamento?.nombre || row?.nombre || '-'
    const munAfect = fmtVal(row,'municipios')
    const des = (mod?.declaratorias || []).filter((d:any)=>d?.nivel==='municipal' && d?.tipo==='desastre' && normName(d?.departamento?.nombre)===normName(nombre)).length
    const eme = (mod?.declaratorias || []).filter((d:any)=>d?.nivel==='municipal' && d?.tipo==='emergencia' && normName(d?.departamento?.nombre)===normName(nombre)).length
    const den = getDeptTotal(nombre, municipiosPorDepto)
    const desTxt = den ? `${des} de ${den} (${Math.round(des/den*100)} %)` : (des ? String(des) : '-')
    const emeTxt = eme ? String(eme) : '-'
    const af = numVal(row,'familias_afectadas'); const da = numVal(row,'familias_damnificadas'); const ha = numVal(row,'has_afectadas')
    if (af!=null) sumA += af; if (da!=null) sumD += da; if (ha!=null) { sumHa += ha }
    return `<tr>
      <td>${esc(nombre)}</td>
      <td class="num">${esc(munAfect)}</td>
      <td class="num">${esc(desTxt)}</td>
      <td class="num">${esc(emeTxt)}</td>
      <td class="num">${esc(fmtVal(row,'familias_afectadas'))}</td>
      <td class="num">${esc(fmtVal(row,'familias_damnificadas'))}</td>
      <td class="num">${esc(fmtVal(row,'has_afectadas'))}</td>
    </tr>`
  }).join('')

  const totalRow = `<tr class="row-total">
    <td><strong>Total</strong></td>
    <td class="num"><strong>${esc(fmtVal(mod?.resumen||{},'municipios'))}</strong></td>
    <td class="num"><strong>${totalDes} de ${fmtNum(totalMunPais)} (${totalMunPais?Math.round(totalDes/totalMunPais*100):0} %)</strong></td>
    <td class="num"><strong>${totalEme}</strong></td>
    <td class="num"><strong>${esc(fmtVal(mod?.resumen||{},'familias_afectadas'))}</strong></td>
    <td class="num"><strong>${esc(fmtVal(mod?.resumen||{},'familias_damnificadas'))}</strong></td>
    <td class="num"><strong>${esc(fmtVal(mod?.resumen||{},'has_afectadas'))}</strong></td>
  </tr>`

  const decDep = (mod?.declaratorias || []).filter((d:any)=>d?.nivel==='departamental')
  const decMunDes = declPorNivel(mod,'municipal','desastre')
  const decMunEme = declPorNivel(mod,'municipal','emergencia')

  return `<section class="slide">
    ${headSlide(m.color, `${m.titulo}: DETALLE`, `<p>Periodo: ${esc(periodo)}. Afectación por departamento y municipios con declaratoria.</p>`, meta, iconoSvg(iconoPorCodigo(codigo)))}
    <div class="slide-body ed-layout">
      <div class="ed-left">
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Afectación por departamento</div>
          <table class="tabla tabla-compacta">
            <thead>
              <tr>
                <th>Departamento</th>
                <th class="num">Municipios afectados</th>
                <th class="num">Con declaratoria de desastre</th>
                <th class="num">Con declaratoria de emergencia</th>
                <th class="num">Familias afectadas</th>
                <th class="num">Familias damnificadas</th>
                <th class="num">Hectáreas afectadas</th>
              </tr>
            </thead>
            <tbody>${rowsHtml || '<tr><td colspan="7" class="muted" style="text-align:center">Sin datos</td></tr>'}${rowsHtml ? totalRow : ''}</tbody>
          </table>
        </div>
        <div class="nota-multi">${notaMultievento()}</div>
      </div>
      <div class="ed-right">
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Declaratorias departamentales</div>
          ${listaDeclaratoriasDepartamental(decDep)}
        </div>
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Municipios con declaratoria de desastre (${decMunDes.length})</div>
          <div class="dec-list">${listaDeclaratorias(decMunDes, 'municipal')}</div>
        </div>
        <div class="panel">
          <div class="panel-title" style="color:${m.color}">Municipios con declaratoria de emergencia (${decMunEme.length})</div>
          <div class="dec-list">${listaDeclaratorias(decMunEme, 'municipal')}</div>
        </div>
      </div>
    </div>
    ${pieSlide(meta)}
  </section>`
}

function baseUrl(): string {
  const base = (import.meta as any).env?.BASE_URL || '/'
  try { return new URL(base, window.location.origin).href } catch { return window.location.origin + '/' }
}

export function generarHtmlReporteOnd(data: OndReporteAfectacionData, opts: OndReporteOpciones): { html: string; nombreArchivo: string } {
  _alcanceLabel = opts.alcanceLabel || 'Nacional'
  const meta = data?.meta || data?.general || {}
  const sel = new Set(opts.modulosSeleccionados || [])
  const variante = opts.variante || 'completo'
  const muniPorDepto = opts.municipiosPorDepto || []
  const slides: string[] = []

  const quiere = (codigo: string) => sel.size === 0 || sel.has(codigo)
  const hayDatosModulo = (codigo: string) => !!(data?.modulos as any)?.[codigo]

  if (quiere('general') && hayDatosModulo('general') || quiere('resumen_nacional')) {
    // page 1: resumen nacional
    slides.push(slideResumenNacional(data))
  }

  if (quiere('resumen_nacional')) {
    // page 2: municipios con desastre
    slides.push(slideMunicipiosDesastre(data, muniPorDepto))
    // page 3: fallecidos y desaparecidos
    slides.push(slideFallecidos(data))
  }

  for (const codigo of EVENTO_MODULOS) {
    if (!quiere(codigo)) continue
    const mod = (data?.modulos as any)?.[codigo]
    if (!mod) continue
    if (variante === 'completo' || variante === 'solo_resumen') slides.push(slideEventoResumen(codigo, mod, data))
    if (variante === 'completo' || variante === 'solo_detalle') slides.push(slideEventoDetalle(codigo, mod, data, muniPorDepto))
  }

  // if nothing selected/produced, at least show a cover
  if (!slides.length) {
    slides.push(`<section class="slide"><div class="slide-body" style="display:flex;align-items:center;justify-content:center;height:100%"><div class="muted">No hay láminas seleccionadas o no se encontraron datos para los módulos elegidos.</div></div></section>`)
  }

  const nombre = (opts.nombreArchivo || hoyNombreArchivo()).replace(/[^A-Za-z0-9_\-]+/g, '_')
  const b = baseUrl()
  const html = buildDocument(slides.join('\n'), nombre, b, meta)
  return { html, nombreArchivo: nombre + '.pdf' }
}

function buildDocument(slidesHtml: string, nombre: string, base: string, _meta: any): string {
  slidesHtml = slidesHtml.replace(/__BASE_URL__/g, base)
  const css = getCss()
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<title>Reporte de afectación OND</title>
<script src="${base}vendor-edan/js/html2pdf.bundle.min.js"></script>
<style>${css}</style>
</head>
<body>
<div class="toolbar no-print">
  <div class="toolbar-inner">
    <div>
      <div class="toolbar-title">Vista previa — Reporte de afectación OND</div>
      <div class="toolbar-sub">Hojas apaisadas tamaño carta (Letter, horizontal). Use "Descargar PDF" para exportar.</div>
    </div>
    <div class="toolbar-actions">
      <div class="rida-zoom">
        <button type="button" id="zoomOut">-</button>
        <span id="zoomLabel">100%</span>
        <button type="button" id="zoomIn">+</button>
      </div>
    </div>
  </div>
</div>
<div class="stage" id="stage">
  <div id="pdf-container">
    ${slidesHtml}
  </div>
</div>
<script>
(function(){
  var zoom = 1;
  var container = document.getElementById('pdf-container');
  function applyZoom(){ container.style.transform = 'scale(' + zoom + ')'; container.style.transformOrigin = 'top center'; document.getElementById('zoomLabel').textContent = Math.round(zoom*100) + '%'; }
  document.getElementById('zoomIn').onclick = function(){ zoom = Math.min(2, zoom + 0.1); applyZoom(); };
  document.getElementById('zoomOut').onclick = function(){ zoom = Math.max(0.4, zoom - 0.1); applyZoom(); };

  function waitForAssets(){
    var imgs = Array.from(document.images || []);
    var imgPromises = imgs.map(function(img){ if (img.complete) return Promise.resolve(); return new Promise(function(res){ img.onload=res; img.onerror=res; }); });
    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return Promise.all(imgPromises.concat([fontsReady]));
  }

  function autoFitSlides(){
    var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    slides.forEach(function(slide){
      // compactar KPIs vacíos
      slide.querySelectorAll('.kpi').forEach(function(k){
        var v = k.querySelector('.kpi-v');
        var txt = (v ? v.textContent : '').trim();
        if (txt === '-' || txt === '' || txt === '—') k.classList.add('is-empty'); else k.classList.remove('is-empty');
      });
      // ajustar títulos de tarjetas (hoja 1) a altura fija
      slide.querySelectorAll('.ev-head').forEach(function(head){
        var name = head.querySelector('.ev-name');
        var period = head.querySelector('.ev-periodo');
        if (!name) return;
        var size = 10.5;
        name.style.fontSize = size + 'pt';
        if (period) period.style.fontSize = '6.6pt';
        for (var i=0; i<20; i++){
          var nameH = name.scrollHeight;
          var periodH = period ? period.scrollHeight : 0;
          var totalH = nameH + periodH + 4;
          if (totalH <= head.clientHeight - 8) break;
          size = Math.max(7.2, size - 0.3);
          name.style.fontSize = size + 'pt';
          if (period && size < 9) period.style.fontSize = '6pt';
        }
      });
      var body = slide.querySelector('.slide-body');
      if (!body) return;
      // reset
      slide.style.setProperty('--s', '1');
      // ajustar por overflow / espacio vacío
      var s = 1;
      // si hay overflow, reducir
      for (var i=0; i<12; i++){
        var over = body.scrollHeight - body.clientHeight > 6 || body.scrollWidth - body.clientWidth > 6;
        if (!over) break;
        s = Math.max(0.72, s - 0.04);
        slide.style.setProperty('--s', String(s));
      }
      // si sobra mucho espacio, agrandar
      for (var j=0; j<14; j++){
        var slack = body.clientHeight - body.scrollHeight;
        var over2 = body.scrollHeight - body.clientHeight > 6;
        if (over2 || slack < body.clientHeight * 0.18) break;
        var next = Math.min(1.35, s + 0.03);
        if (next === s) break;
        s = next;
        slide.style.setProperty('--s', String(s));
      }
      // un paso atrás si el último agrandado causó overflow
      for (var k=0; k<8; k++){
        var over3 = body.scrollHeight - body.clientHeight > 6;
        if (!over3 || s <= 0.72) break;
        s = Math.max(0.72, s - 0.02);
        slide.style.setProperty('--s', String(s));
      }
    });
  }

  var isGenerating = { value: false };
  async function descargarPdf(){
    isGenerating.value = true;
    var originalTransform = container.style.transform;
    try {
      await waitForAssets();
      await new Promise(function(r){ requestAnimationFrame(r); });
      var stage = document.querySelector('.stage');
      if (stage) stage.scrollTop = 0;
      document.documentElement.scrollTop = 0;
      window.scrollTo(0,0);
      await new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); });
      autoFitSlides();
      await new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); });
      container.style.transform = 'none';
      container.classList.add('is-exporting');
      var opt = {
        margin: 0,
        filename: ${JSON.stringify(nombre + '.pdf')},
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false, scrollX: 0, scrollY: 0 },
        jsPDF: { unit: 'pt', format: 'letter', orientation: 'landscape' },
        pagebreak: { mode: ['css'], after: '.slide', avoid: ['tr','td','th','.no-break'] }
      };
      await html2pdf().set(opt).from(container).save();
    } catch(e) {
      console.error('Error generando PDF OND', e);
      alert('No se pudo generar el PDF: ' + (e && e.message ? e.message : e));
    } finally {
      container.classList.remove('is-exporting');
      container.style.transform = originalTransform;
      isGenerating.value = false;
    }
  }

  window.__edanDownloadPDF = descargarPdf;
  window.__edanIsGenerating = isGenerating;
  async function init(){
    await waitForAssets();
    autoFitSlides();
    await new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); });
    autoFitSlides();
    window.__edanPdfReady = true;
  }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();
</script>
</body>
</html>`;
}

function getCss(): string {
  return `
    * { box-sizing: border-box; }
    body { margin: 0; background: #334155; font-family: Arial, Helvetica, sans-serif; color: #1f2937; }
    .no-print {}
    .toolbar { position: sticky; top: 0; z-index: 10; background: #0f172a; color: #fff; border-bottom: 1px solid #334155; }
    .toolbar-inner { max-width: 1400px; margin: 0 auto; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .toolbar-title { font-size: 14px; font-weight: 700; }
    .toolbar-sub { font-size: 11px; color: #94a3b8; margin-top: 2px; }
    .rida-zoom { display: flex; align-items: center; background: #1e293b; border: 1px solid #334155; border-radius: 4px; padding: 0 4px; }
    .rida-zoom button { background: none; border: 0; color: #cbd5e1; padding: 5px 10px; cursor: pointer; font-size: 14px; }
    .rida-zoom span { font-size: 12px; padding: 0 8px; color: #cbd5e1; min-width: 48px; text-align: center; }
    .stage { padding: 18px; overflow: auto; display: flex; justify-content: center; }
    #pdf-container { width: 792pt; }
    #pdf-container.is-exporting .slide { margin: 0 !important; box-shadow: none !important; }

    .slide {
      width: 792pt; height: 612pt; background: #fff; margin: 0 auto 18px auto;
      padding: 18pt 22pt 14pt 22pt; overflow: hidden; position: relative;
      display: flex; flex-direction: column; box-shadow: 0 10px 28px rgba(0,0,0,.35);
      page-break-after: always; break-after: page;
    }
    .slide:last-child { page-break-after: auto; break-after: auto; }

    .slide-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12pt; min-height: 56pt; }
    .slide-head-left { display: flex; gap: 10pt; align-items: flex-start; flex: 1; }
    .icon-box { width: 34pt; height: 34pt; border-radius: 8pt; flex: none; display: flex; align-items: center; justify-content: center; }
    .icon-dot { width: 14pt; height: 14pt; border-radius: 3pt; background: rgba(255,255,255,.9); display: inline-block; }
    .slide-titles { flex: 1; }
    .slide-title { font-size: 20pt; line-height: 1.05; font-weight: 800; color: #291F17; letter-spacing: .2px; text-transform: uppercase; }
    .slide-sub { margin-top: 4pt; font-size: 8.5pt; color: #5f564f; line-height: 1.35; max-width: 640pt; }
    .slide-sub p { margin: 0; }
    .slide-head-right { display: flex; align-items: flex-start; gap: 10pt; }
    .logos { display: flex; gap: 8pt; align-items: center; }
    .logos img { height: 28pt; width: auto; object-fit: contain; }
    .chip-corte { border: 1px solid #d6d3d1; background: #fff; padding: 4pt 8pt; text-align: center; min-width: 70pt; }
    .chip-corte-wrap { display: flex; flex-direction: column; align-items: flex-end; gap: 3pt; }
    .chip-alcance { font-size: 6.2pt; font-weight: 700; color: #64748b; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 999pt; padding: 2pt 7pt; letter-spacing: .2px; max-width: 160pt; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .chip-corte-ini { display: block; font-size: 5.5pt; color: #78716c; line-height: 1.1; margin-bottom: 2pt; white-space: nowrap; }
    .chip-corte-k { display: block; font-size: 7pt; font-weight: 700; color: #57534e; letter-spacing: .8px; }
    .chip-corte-v { display: block; font-size: 13pt; font-weight: 800; color: #1f2937; margin-top: 2pt; }

    .rule { height: 3pt; margin: 6pt 0 10pt 0; border-radius: 2pt; }
    .slide-body { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; }
    .slide-body > * { width: 100%; }
    .slide { --s: 1; }
    .slide .slide-title { font-size: calc(20pt * var(--s)); }
    .slide .slide-sub { font-size: calc(9.5pt * var(--s)); }
    .slide .ev-name { font-size: calc(10.5pt * var(--s)); }
    .slide .ev-periodo { font-size: calc(7pt * var(--s)); }
    .slide .ev-total-label, .slide .er-total-label { font-size: calc(7.5pt * var(--s)); }
    .slide .ev-total { font-size: calc(30pt * var(--s)); }
    .slide .er-total { font-size: calc(38pt * var(--s)); }
    .slide .ev-num, .slide .kpi-v { font-size: calc(16pt * var(--s)); }
    .slide .ev-lbl, .slide .kpi-l, .slide .ev-stat-l, .slide .bar-legend, .slide .md-meta, .slide .dec-line, .slide .nota-multi { font-size: calc(6.8pt * var(--s)); }
    .slide .ev-stat-v { font-size: calc(12pt * var(--s)); }
    .slide .panel-title { font-size: calc(10.5pt * var(--s)); }
    .slide .tabla th, .slide .tabla td { font-size: calc(8.2pt * var(--s)); padding: calc(7pt * var(--s)) calc(7pt * var(--s)); }
    .slide .md-name, .slide .bar-name, .slide .bar-val, .slide .md-nac-kpis, .slide .dec-item { font-size: calc(8.2pt * var(--s)); }
    .slide .md-pct { font-size: calc(14pt * var(--s)); }
    .slide .fd-kpi-v { font-size: calc(34pt * var(--s)); }
    .slide .fd-kpi-l { font-size: calc(9pt * var(--s)); }
    .slide .foot-left, .slide .foot-right { font-size: calc(6.5pt * var(--s)); }
    .kpi.is-empty { opacity: .45; }
    .kpi.is-empty .kpi-v { font-size: calc(13pt * var(--s)); }
    .slide-foot { margin-top: 8pt; padding-top: 5pt; border-top: 1px solid #d6d3d1; display: flex; justify-content: space-between; gap: 12pt; font-size: 5.8pt; color: #6b7280; line-height: 1.35; }
    .foot-left { flex: 1; }
    .foot-right { width: 250pt; text-align: right; color: #57534e; }

    .muted { color: #6b7280; }
    .small { font-size: 7pt; }
    .num { text-align: right; white-space: nowrap; }

    /* Page 1 */
    .ev-cards { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8pt; height: 100%; flex: 1; align-items: stretch; }
    .ev-card { border: 1px solid #e5e7eb; border-radius: 8pt; padding: 0; display: flex; flex-direction: column; min-width: 0; overflow: hidden; }
    .ev-head { padding: 8pt 9pt; display: flex; gap: 8pt; align-items: center; height: 46pt; min-height: 46pt; max-height: 46pt; overflow: hidden; }
    .ev-head-icon { width: 24pt; height: 24pt; flex: none; display: flex; align-items: center; justify-content: center; }
    .ev-head-icon svg { width: 22pt; height: 22pt; }
    .ev-head-txt { min-width: 0; flex: 1; display: flex; flex-direction: column; justify-content: center; min-height: 0; }
    .ev-name { font-size: 10.5pt; font-weight: 800; line-height: 1.1; margin-bottom: 2pt; color: #fff; overflow: hidden; }
    .ev-periodo { font-size: 6.6pt; color: rgba(255,255,255,.92); line-height: 1.1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ev-body { padding: 8pt 9pt 9pt; display: flex; flex-direction: column; flex: 1; min-height: 0; }
    .ev-total-label { font-size: 6.8pt; color: #6b7280; line-height: 1.25; }
    .ev-total { font-size: 30pt; font-weight: 800; line-height: 1; margin: 3pt 0 8pt; }
    .bar-split { height: 8pt; background: #f3d7c8; border-radius: 4pt; overflow: hidden; display: flex; width: 100%; }
    .bar-seg { height: 100%; }
    .bar-af { background: #d7a98a; }
    .bar-da { background: #8f3d10; }
    .bar-legend { display: flex; justify-content: space-between; gap: 4pt; font-size: 6.2pt; color: #6b7280; margin-top: 4pt; line-height: 1.2; }
    .dot { display: inline-block; width: 6pt; height: 6pt; border-radius: 2pt; margin-right: 3pt; vertical-align: middle; }
    .dot-af { background: #d7a98a; } .dot-da { background: #8f3d10; }
    .ev-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; margin: 10pt 0 8pt; padding: 6pt 0; border-top: 1px solid rgba(0,0,0,.06); border-bottom: 1px solid rgba(0,0,0,.06); }
    .ev-num { font-size: 16pt; font-weight: 800; color: #291F17; line-height: 1; }
    .ev-lbl { font-size: 6.4pt; color: #6b7280; margin-top: 3pt; line-height: 1.2; }
    .ev-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7pt 8pt; margin-top: 6pt; align-content: start; flex: 1; }
    .ev-stat-v { display: block; font-size: 12pt; font-weight: 800; color: #291F17; line-height: 1; }
    .ev-stat-l { display: block; font-size: 5.8pt; color: #6b7280; line-height: 1.25; margin-top: 2pt; }
    .ev-decls { display: flex; gap: 5pt; margin-top: 8pt; flex-wrap: wrap; }
    .decl-badge { font-size: 6.5pt; padding: 3pt 6pt; border-radius: 10pt; font-weight: 700; }
    .decl-des { background: #fde8e7; color: #b91c1c; }
    .decl-eme { background: #fff3d6; color: #92400e; }
    .ev-mayor { margin-top: 8pt; padding: 6pt 7pt; background: rgba(255,255,255,.72); font-size: 7pt; color: #44403c; line-height: 1.3; border-radius: 2pt; }
    .ev-mayor span { color: #78716c; display: block; margin-top: 2pt; }
    .ev-two-box { min-width: 0; }
    .ev-rows { margin-top: 8pt; display: flex; flex-direction: column; gap: 5pt; flex: 1; }
    .ev-row { display: flex; justify-content: space-between; gap: 8pt; align-items: baseline; padding-bottom: 3pt; border-bottom: 1px dotted rgba(0,0,0,.08); }
    .ev-row-l { font-size: 6.4pt; color: #57534e; line-height: 1.2; }
    .ev-row-v { font-size: 9.5pt; font-weight: 800; color: #291F17; line-height: 1; white-space: nowrap; }
    .ev-bottom { margin-top: auto; padding-top: 8pt; }
    .ev-mayor-empty { color: #a8a29e; border-left: 4px solid #e7e5e4; background: rgba(255,255,255,.45); }

    /* Page 2 */
    .md-layout { display: grid; grid-template-columns: 1.8fr 1fr; gap: 16pt; flex: 1; min-height: 0; align-items: stretch; }
    .md-left { display: flex; flex-direction: column; min-height: 0; }
    .md-right { display: flex; flex-direction: column; min-height: 0; gap: 8pt; }
    .md-legend { display: flex; flex-wrap: wrap; gap: 8pt 14pt; font-size: 7.2pt; color: #57534e; margin-bottom: 10pt; }
    .lg { display: inline-block; width: 10pt; height: 10pt; border-radius: 2pt; margin-right: 4pt; vertical-align: middle; }
    .lg-des { background: #C63B36; } .lg-eme { background: #E7B464; } .lg-afe { background: #F2CDAA; } .lg-no { background: #EEE6E1; }
    .md-rows { display: flex; flex-direction: column; gap: 8pt; flex: 1; justify-content: flex-start; min-height: 0; padding: 8pt 0; }
    .md-row { display: grid; grid-template-columns: 95pt 1fr 46pt 155pt; gap: 10pt; align-items: center; padding: 3pt 0; }
    .md-name { font-size: 10.5pt; font-weight: 700; color: #374151; }
    .md-bar { height: 20pt; background: #EEE6E1; border-radius: 3pt; overflow: hidden; display: flex; width: 100%; }
    .md-seg { height: 100%; display: inline-block; }
    .md-des { background: #C63B36; } .md-eme { background: #E7B464; } .md-afe { background: #F2CDAA; } .md-no { background: #EEE6E1; }
    .md-pct { font-size: 18pt; font-weight: 800; color: #B91C1C; text-align: right; line-height: 1; }
    .md-meta { font-size: 7.2pt; color: #6b7280; line-height: 1.35; }
    .md-nacional { margin-top: auto; padding: 10pt 12pt; border: 1px solid #e5e7eb; border-radius: 8pt; background: #fafaf9; }
    .md-nac-title { font-size: 11pt; font-weight: 800; color: #44403c; margin-bottom: 6pt; }
    .md-nac-kpis { display: flex; gap: 16pt; flex-wrap: wrap; font-size: 8pt; color: #57534e; }
    .md-nac-kpis b { color: #1f2937; }
    .md-resumen-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; }
    .md-resumen-item { padding: 6pt 0; }
    .md-resumen-v { display: block; font-size: 20pt; font-weight: 800; color: #B91C1C; line-height: 1; }
    .md-resumen-l { display: block; font-size: 7pt; color: #57534e; margin-top: 3pt; line-height: 1.2; }
    .panel { border: 1px solid #ece7e2; background: #fff; border-radius: 6pt; padding: 8pt; margin-bottom: 8pt; }
    .panel-title { font-size: 9pt; font-weight: 800; margin-bottom: 6pt; }
    .dec-item { font-size: 7.2pt; color: #44403c; margin-bottom: 4pt; line-height: 1.35; }
    .dec-item-dep { padding: 2pt 0; }
    .dec-tipo { display: inline-block; font-size: 6.2pt; font-weight: 700; padding: 1pt 5pt; border-radius: 3pt; margin-right: 4pt; min-width: 52pt; text-align: center; }
    .t-des { background: #fde8e7; color: #b91c1c; } .t-eme { background: #fff3d6; color: #92400e; }

    /* Page 3 */
    .fd-layout { display: flex; flex-direction: column; gap: 12pt; height: 100%; flex: 1; min-height: 0; }
    .fd-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10pt; }
    .fd-kpi { padding: 12pt 14pt; border: 1px solid #f0e4e2; background: #fff8f7; border-radius: 10pt; display: flex; align-items: baseline; gap: 10pt; }
    .fd-kpi-v { font-size: 34pt; font-weight: 800; color: #B91C1C; line-height: 1; min-width: 50pt; }
    .fd-kpi-l { font-size: 9pt; color: #57534e; line-height: 1.2; }
    .fd-kpi-sm .fd-kpi-v { font-size: 28pt; color: #57534e; }
    .fd-table-wrap { overflow: visible; flex: 1; min-height: 0; border: 1px solid #ece7e2; border-radius: 8pt; background: #fff; }
    .tabla { width: 100%; border-collapse: collapse; font-size: 8.2pt; }
    .tabla th, .tabla td { padding: 8pt 8pt; border-bottom: 1px solid #e7e5e4; text-align: left; vertical-align: top; }
    .tabla th { font-size: 7.5pt; color: #57534e; font-weight: 700; background: #fafaf9; }
    .tabla .num { text-align: right; white-space: nowrap; }
    .tabla-compacta th, .tabla-compacta td { padding: 4pt 4pt; font-size: 6.5pt; }
    .row-total td { background: #faf7f5; border-top: 1px solid #d6d3d1; }
    .fd-group-row td { background: #f8fafc; color: #334155; font-size: 8pt; padding-top: 7pt; padding-bottom: 7pt; border-bottom: 1px solid #dbe3ee; }

    /* Event summary */
    .er-layout { display: grid; grid-template-columns: 1.05fr 1fr 0.95fr; gap: 10pt; height: 100%; flex: 1; min-height: 0; }
    .er-total-label { font-size: 7pt; color: #6b7280; }
    .er-total { font-size: 34pt; font-weight: 800; line-height: 1; margin: 2pt 0 6pt; }
    .er-kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 6pt; margin-top: 8pt; }
    .kpi-v { font-size: 14pt; font-weight: 800; color: #291F17; line-height: 1; }
    .kpi-l { font-size: 5.8pt; color: #6b7280; margin-top: 2pt; line-height: 1.2; }
    .bars { display: flex; flex-direction: column; gap: 5pt; }
    .bar-row { display: grid; grid-template-columns: 72pt 1fr 42pt; gap: 6pt; align-items: center; }
    .bar-name { font-size: 7pt; color: #44403c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bar-track { height: 10pt; background: #f3efec; border-radius: 2pt; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 2pt; }
    .bar-val { font-size: 7pt; font-weight: 700; color: #44403c; text-align: right; }
    .dec-line { font-size: 6.8pt; color: #44403c; margin-bottom: 4pt; line-height: 1.3; }

    /* Event detail */
    .ed-layout { display: grid; grid-template-columns: 1.55fr 1fr; gap: 10pt; height: 100%; flex: 1; min-height: 0; }
    .ed-left { display: flex; flex-direction: column; min-width: 0; }
    .ed-right { display: flex; flex-direction: column; min-width: 0; overflow: hidden; }
    .dec-list { max-height: none; overflow: visible; column-count: 2; column-gap: 10pt; }
    .nota-multi { font-size: 6.3pt; color: #78716c; line-height: 1.35; margin-top: auto; padding-top: 6pt; }

    @page { size: letter landscape; margin: 0; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .stage { padding: 0; }
      .slide { margin: 0; box-shadow: none; }
    }
  `;
}
