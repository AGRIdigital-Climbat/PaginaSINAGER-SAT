<script setup lang="ts">
import { computed, ref } from 'vue'
import { useOndStore } from '../../stores/ond'
import { columnasDinamicas, fmtFechaHora } from '../../utils/columnas'
import { barrasUnaSerie } from '../../utils/graficos'
import { ondQueries } from '../../utils/queries'
import OndGrafico from '../OndGrafico.vue'
import OndTabla from '../OndTabla.vue'
import OndApiLink from '../OndApiLink.vue'

/* Pestaña · Calidad de datos: registros inconsistentes (no suman pero
   cuentan municipio/declaratoria hasta su corrección) + cortes publicados. */
const ond = useOndStore()
const sub = computed(() => `Corte ${fmtFechaHora(ond.fechaCorte) || '—'} · ${ond.fuente}`)

const incons = computed(() => ond.inconsistentes)
const tipoInconsistente = (r: any) => {
  const s = `${r?.fuente || ''} ${r?.motivo || ''}`.toLowerCase()
  if (/rida/.test(s)) return 'RIDA'
  if (/edan|localidad/.test(s)) return 'EDAN'
  if (/declaratoria/.test(s)) return 'Declaratoria'
  if (/repositorio|documento/.test(s)) return 'Documento'
  return 'Auditoría mixta'
}
const colsInconsAudit = [
  { key: 'id_edan_localidad', label: 'ID EDAN localidad', tipo: 'num' as const, wch: 14 },
  { key: 'codigo_edan_audit', label: 'Código EDAN', get: (r: any) => lookupEdan(r)?.codigo || (r.id_edan_localidad ? `ID localidad #${r.id_edan_localidad}` : '-'), wch: 24 },
  { key: 'tipo_registro', label: 'Tipo de registro', get: tipoInconsistente, wch: 18 },
  { key: 'motivo', label: 'Motivo', wch: 55 },
  { key: 'fuente', label: 'Fila de origen', wch: 35 }
]
const cortes = computed(() => ond.cortes)
const colsCortes = computed(() => cortes.value.length ? columnasDinamicas(cortes.value) : [])

const reporte = computed(() => ond.reporteAfectacion as any)
const cargandoReporte = computed(() => ond.estados.reporteAfectacion.cargando)
const modulosReporte = computed(() => reporte.value?.modulos || {})
const estadosModulo = computed(() => new Map((reporte.value?.meta?.modulos || []).map((m: any) => [m.codigo, m])))
const nombresModulo = computed(() => new Map((ond.catalogoModulos || []).map((m: any) => [m.codigo, m.nombre])))

/* No son incidencias de calidad:
   - campos que no existen en la fuente EDAN (`DATO_NO_DISPONIBLE_*`);
   - recordatorios de cálculo como `MULTIEVENTO_NO_SUMAR`;
   - módulos sin datos para el filtro actual (no existe registro que auditar);
   - variantes de presentación del PDF. */
function esAlertaRelevante(a: any) {
  const code = String(a?.codigo || '').toUpperCase()
  const campo = String(a?.campo || '').toLowerCase()
  if (code.includes('DATO_NO_DISPONIBLE') || [
    'umee_efectivos', 'focos_calor_referencia',
    'porcentaje_declaratorias', 'superficie_incendios'
  ].includes(campo)) return false
  if (code === 'MULTIEVENTO_NO_SUMAR') return false
  if (a?.modulo === 'solo_resumen_evento' || a?.modulo === 'solo_detalle_evento') return false
  return (estadosModulo.value.get(a?.modulo) as any)?.tiene_datos !== false
}

const alertas = computed<any[]>(() => (reporte.value?.alertas_calidad || [])
  .filter(esAlertaRelevante))

function tipoFuenteAlerta(a: any): 'edan' | 'rida' | 'declaratorias' | 'no_disponible' | 'dataset' {
  const code = String(a?.codigo || '').toUpperCase()
  const s = `${code} ${a?.campo || ''} ${a?.mensaje || ''}`.toLowerCase()
  if (code === 'MULTIEVENTO_NO_SUMAR' || /declarator/.test(s)) return 'declaratorias'
  if (code.includes('FOCOS_CALOR')) return 'rida'
  if (code.includes('UMEE') || code.includes('SUPERFICIE_INCENDIOS')) return 'no_disponible'
  if (code.startsWith('DATO_') || /edan|localidad|afectac/.test(s)) return 'edan'
  return 'dataset'
}

function origenAlerta(a: any): string {
  const tipo = tipoFuenteAlerta(a)
  return {
    edan: 'Afectación EDAN',
    rida: 'RIDA / GEOSINAGER',
    declaratorias: 'Declaratorias (EDAN/RIDA)',
    no_disponible: 'Fuente no disponible',
    dataset: 'Dataset del reporte'
  }[tipo] as string
}

const normalizar = (v: any) => String(v ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const codigosEdan = computed(() => {
  const porId = new Map<string, { codigo: string; municipio?: string; evento?: string; rida?: string }>()
  const porClave = new Map<string, { codigo: string; municipio?: string; evento?: string; rida?: string }>()
  for (const e of (ond.edanes || []) as any[]) {
    const codigo = e?.codigoEdan || e?.codigo_edan || (e?.idEdan ? `EDAN ${e.idEdan}` : '')
    if (!codigo) continue
    const meta = {
      codigo,
      municipio: e?.municipio?.nombre || e?.municipioNombre || '',
      evento: e?.tipoEvento?.nombre || e?.tipo_evento?.nombre || '',
      rida: e?.idEventoRida || e?.id_evento_rida || ''
    }
    for (const l of (e.localidades || [])) {
      const cab = l?.cabecera || l
      const id = cab?.idEdanLocalidad ?? cab?.id_edan_localidad
      if (id != null) porId.set(String(id), meta)
      const loc = normalizar(cab?.localidad || cab?.nombre || e?.nombreLocalidad || '')
      const muni = normalizar(cab?.municipio?.nombre || e?.municipio?.nombre || '')
      const evento = normalizar(cab?.tipoEvento?.nombre || e?.tipoEvento?.nombre || cab?.tipo_evento?.nombre || '')
      const fecha = normalizar(cab?.fechaEvento || e?.fechaEvento || '')
      if (muni && fecha && evento) {
        if (loc) porClave.set(`l:${muni}|${loc}|${fecha}|${evento}`, meta)
        porClave.set(`m:${muni}|${fecha}|${evento}`, meta)
      }
    }
    if (e?.idEdan != null) porId.set(`edan:${e.idEdan}`, meta)
    if (e?.id_edan != null) porId.set(`edan:${e.id_edan}`, meta)
  }
  return { porId, porClave }
})

function lookupEdan(r: any) {
  const id = r?.id_edan_localidad ?? r?.idEdanLocalidad
  if (id != null && codigosEdan.value.porId.has(String(id))) return codigosEdan.value.porId.get(String(id))
  const muni = normalizar(r?.municipio?.nombre || r?.municipio_nombre || '')
  const loc = normalizar(r?.localidad || r?.nombre || '')
  const evento = normalizar(r?.tipo_evento?.nombre || r?.tipoEvento?.nombre || r?.evento?.nombre || '')
  const fecha = normalizar(r?.fecha_evento || r?.fechaEvento || '')
  if (!muni || !fecha || !evento) return undefined
  if (loc && codigosEdan.value.porClave.has(`l:${muni}|${loc}|${fecha}|${evento}`)) {
    return codigosEdan.value.porClave.get(`l:${muni}|${loc}|${fecha}|${evento}`)
  }
  return codigosEdan.value.porClave.get(`m:${muni}|${fecha}|${evento}`)
}

function filasParaAlerta(a: any): any[] {
  const mod = modulosReporte.value?.[a?.modulo]
  const eventos = Array.isArray(mod?.eventos) ? mod.eventos.map(Number) : []
  const universo = ond.porMunicipio as any[]
  const base = eventos.length ? universo.filter(r => eventos.includes(Number(r.id_tipo_evento))) : universo
  return base.filter(Boolean)
}

function identificadoresDeAlerta(a: any): string[] {
  const tipo = tipoFuenteAlerta(a)
  if (tipo === 'declaratorias') {
    const docs: any[] = []
    for (const m of Object.values(modulosReporte.value) as any[]) docs.push(...(m?.declaratorias || []))
    const vistos = new Set<string>()
    const out: string[] = []
    for (const d of docs) {
      const doc = d?.tipo_documento_nombre || d?.tipo_documento_codigo || 'Declaratoria'
      const edan = d?.codigo_edan || (d?.id_edan ? `EDAN ${d.id_edan}` : '')
      const rida = d?.id_evento_rida ? `RIDA ${d.id_evento_rida}` : (d?.origen === 'RIDA' ? 'RIDA' : '')
      const fuente = d?.origen ? `origen ${d.origen}` : ''
      const etiqueta = [doc, edan, rida, fuente].filter(Boolean).join(' · ')
      if (!etiqueta || vistos.has(etiqueta)) continue
      vistos.add(etiqueta)
      out.push(etiqueta)
    }
    return out.length ? out : ['Declaratorias del período (sin registro en el universo actual)']
  }
  if (tipo === 'no_disponible') {
    return [`Campo ${a?.campo || 'indicador'} · fuente oficial no publicada (no requiere código EDAN)`]
  }
  if (tipo === 'rida') {
    const municipios = new Set(filasParaAlerta(a).map((r: any) => r.municipio?.nombre || r.municipio_nombre || 'Sin municipio'))
    return [`RIDA / GEOSINAGER · observación de cobertura en ${municipios.size || filasParaAlerta(a).length} municipio(s)`]
  }
  if (tipo === 'dataset') return ['Consulta consolidada (EDAN + RIDA + complementos)']

  const filas = filasParaAlerta(a)
  if (!filas.length) return ['Sin registros EDAN en el universo del filtro']
  const claves = filas.map((r: any) => {
    const id = r.id_edan_localidad ?? r.idEdanLocalidad
    const info = lookupEdan(r)
    const codigo = info?.codigo || (id == null ? 'Sin identificador EDAN' : `ID localidad #${id}`)
    const muniCodigo = r.codigo_ine || r.municipio?.codigo_ine || ''
    const muni = r.municipio?.nombre || r.municipio_nombre || info?.municipio || (muniCodigo ? `Municipio ${muniCodigo}` : 'Sin municipio')
    const localidad = r.localidad || r.nombre || ''
    const evento = r.tipo_evento?.nombre || r.evento?.nombre || info?.evento || 'Sin evento'
    const fecha = r.fecha_evento || ''
    const partes = [codigo, muni, localidad && !codigo.includes(localidad) ? localidad : '', evento, fecha].filter(Boolean)
    return partes.join(' · ')
  }).filter(Boolean)
  return [...new Set(claves)]
}

const gruposAlertas = computed(() => {
  const mapa = new Map<string, any>()
  for (const a of alertas.value) {
    const origen = origenAlerta(a)
    for (const id of identificadoresDeAlerta(a)) {
      const clave = `${origen}|${id}`
      const prev = mapa.get(clave) || { origen, identificador: id, tipo: a.codigo, alertas: [] as any[] }
      if (!prev.alertas.some((x: any) => x.codigo === a.codigo && x.modulo === a.modulo && x.campo === a.campo)) {
        prev.alertas.push({ ...a, moduloNombre: nombresModulo.value.get(a.modulo) || a.modulo, severidad: a.severidad || 'informativa', origen })
      }
      mapa.set(clave, prev)
    }
  }
  const ordenOrigen: Record<string, number> = {
    'Afectación EDAN': 1, 'Declaratorias (EDAN/RIDA)': 2,
    'RIDA / GEOSINAGER': 3, 'Fuente no disponible': 4, 'Dataset del reporte': 5
  }
  return [...mapa.values()].sort((x, y) =>
    (ordenOrigen[x.origen] || 9) - (ordenOrigen[y.origen] || 9) ||
    y.alertas.length - x.alertas.length ||
    String(x.identificador).localeCompare(String(y.identificador), 'es'))
})

const filtroAlertas = ref('')
const gruposFiltrados = computed(() => {
  const q = filtroAlertas.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (!q) return gruposAlertas.value
  return gruposAlertas.value.filter((g: any) => {
    const texto = [
      g.origen, g.identificador,
      ...g.alertas.flatMap((a: any) => [a.codigo, a.campo, a.mensaje, a.moduloNombre])
    ].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    return texto.includes(q)
  })
})
const resumenAlertas = computed(() => {
  const grupos = new Map<string, Set<string>>()
  for (const a of alertas.value) {
    const origen = origenAlerta(a)
    if (!grupos.has(origen)) grupos.set(origen, new Set())
    grupos.get(origen)!.add(`${a.codigo}|${a.modulo}|${a.campo}|${a.mensaje}`)
  }
  return [...grupos].map(([origen, items]) => ({ origen, total: items.size }))
})

const contenedorAlertas = ref<HTMLElement | null>(null)
function alternarGrupos(abrir: boolean) {
  contenedorAlertas.value?.querySelectorAll('details').forEach((el) => { (el as HTMLDetailsElement).open = abrir })
}

function etiquetaOrigen(o: string) {
  return {
    'Afectación EDAN': 'EDAN', 'Declaratorias (EDAN/RIDA)': 'DECLARATORIAS',
    'RIDA / GEOSINAGER': 'RIDA', 'Fuente no disponible': 'NO DISPONIBLE',
    'Dataset del reporte': 'CONSULTA'
  }[o] || o
}
function chipOrigen(o: string) {
  return 'chip-' + String(o || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-')
}
function mayorSeveridad(list: any[]) {
  const sev = String(list[0]?.severidad || 'informativa').toLowerCase()
  return sev === 'critica' ? 'severity-critica' : sev === 'advertencia' ? 'severity-advertencia' : 'severity-info'
}

const chartMotivos = computed(() => {
  const m = new Map<string, number>()
  for (const r of incons.value) {
    const k = (r.motivo || 'sin motivo').slice(0, 60)
    m.set(k, (m.get(k) || 0) + 1)
  }
  const orden = [...m].sort((a, b) => b[1] - a[1])
  return barrasUnaSerie(orden.map(x => x[0]), orden.map(x => x[1]), 'Registros', '#DC2626')
})
</script>

<template>
  <div>
    <div class="reglas-card">
      <h4>Reglas de calidad aplicadas por la OND</h4>
      <ul>
        <li><b>Cifras que no disminuyen:</b> ningún valor publicado baja respecto al último corte; si el cálculo da menos, se mantiene el publicado y se alerta aquí.</li>
        <li><b>Registros inconsistentes:</b> duplicados, decimales anómalos, hectáreas iguales al ganado por copia, código INE que no coincide o fechas inválidas. No suman cantidades, pero sí cuentan su municipio y su declaratoria hasta que se corrijan.</li>
        <li><b>Fallecidos:</b> solo cuando el Ministerio de Salud y Deportes confirma el deceso como consecuencia directa del evento.</li>
        <li><b>Incendios forestales:</b> la superficie oficial es la de la DG de Gestión y Desarrollo Forestal; las estimaciones GEOSINAGER se rotulan como no oficiales.</li>
      </ul>
    </div>

    <section class="alert-center">
      <header class="alert-header">
        <div class="alert-title">
          <span class="alert-title-icon" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
          </span>
          <div>
            <h3>Alertas de calidad</h3>
            <p>Observaciones del reporte oficial agrupadas por código EDAN; si el expediente aún no está consolidado, se muestra su <code>id_edan_localidad</code>.</p>
          </div>
        </div>
        <div class="alert-header-actions">
          <OndApiLink endpoint="/reportes/afectacion" :query="() => ondQueries.reporteAfectacion(ond)" />
        </div>
      </header>

      <div v-if="cargandoReporte && !alertas.length" class="alert-loading">Cargando observaciones del reporte…</div>

      <template v-else>
        <div class="alert-metrics">
          <div class="alert-metric"><b>{{ alertas.length }}</b><span>Observaciones</span></div>
          <div v-for="r in resumenAlertas" :key="r.origen" class="alert-chip-resumen" :class="chipOrigen(r.origen)">
            <b>{{ r.total }}</b><span>{{ r.origen }}</span>
          </div>
        </div>

        <div v-if="!alertas.length" class="alert-empty">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>
          <div><b>Sin alertas para los filtros actuales.</b><br />El dataset oficial no devolvó observaciones de calidad.</div>
        </div>

        <div v-else class="alert-toolbar">
          <label class="alert-search">
            <span>Buscar código EDAN, RIDA o motivo</span>
            <input v-model="filtroAlertas" type="search" placeholder="Ej. 070101/2026/003, UMEE, ganado" />
          </label>
          <div class="alert-tools">
            <button type="button" @click="alternarGrupos(true)">Expandir todo</button>
            <button type="button" @click="alternarGrupos(false)">Colapsar todo</button>
          </div>
        </div>

        <div v-if="!gruposFiltrados.length" class="alert-filter-empty">Ningún grupo coincide con la búsqueda.</div>

        <div v-else ref="contenedorAlertas" class="alert-groups">
          <details v-for="g in gruposFiltrados" :key="`${g.origen}-${g.identificador}`" class="alert-group">
            <summary>
              <span class="alert-kind" :class="chipOrigen(g.origen)">{{ etiquetaOrigen(g.origen) }}</span>
              <span class="alert-code-main">{{ g.identificador }}</span>
              <span class="alert-count" :class="mayorSeveridad(g.alertas)">{{ g.alertas.length }}</span>
            </summary>
            <div class="alert-items">
              <article v-for="(a, j) in g.alertas" :key="j" class="alert-row" :class="'sev-' + String(a.severidad || 'informativa')">
                <div class="alert-row-main">
                  <span class="sev-pill">{{ a.severidad || 'informativa' }}</span>
                  <b>{{ a.codigo || 'ALERTA' }}</b>
                  <span v-if="a.moduloNombre" class="module-pill">{{ a.moduloNombre }}</span>
                </div>
                <p>{{ a.mensaje || a.campo || '-' }}</p>
                <div v-if="a.campo" class="alert-field">Campo: <code>{{ a.campo }}</code></div>
              </article>
            </div>
          </details>
        </div>
      </template>
    </section>

    <div class="charts-grid">
      <div class="chart-card">
        <div class="chart-head">
          <h3>Inconsistentes por motivo</h3>
          <OndApiLink endpoint="/auditoria/inconsistentes" :query="() => ondQueries.inconsistentes(ond)" />
        </div>
        <OndGrafico :option="chartMotivos" :alto="300" />
      </div>
      <div class="kpi-calidad">
        <div class="kc-box kc-rojo">
          <span class="kc-num">{{ incons.length.toLocaleString('es-BO') }}</span>
          <span class="kc-lbl">Registros inconsistentes</span>
        </div>
        <div class="kc-box kc-azul">
          <span class="kc-num">{{ cortes.length.toLocaleString('es-BO') }}</span>
          <span class="kc-lbl">Cortes publicados en historial</span>
        </div>
      </div>
    </div>

    <OndTabla
      titulo="Registros inconsistentes detectados (auditoría)"
      :subtitulo="sub"
      endpoint="/auditoria/inconsistentes"
      :query="() => ondQueries.inconsistentes(ond)"
      :cols="colsInconsAudit"
      :rows="incons"
      :cargando="ond.estados.inconsistentes.cargando"
      :error="ond.estados.inconsistentes.error"
      vacio-texto="Sin inconsistencias: la base pasó la auditoría con los filtros actuales."
      :tam-pagina="15"
    />

    <OndTabla
      titulo="Historial de cortes publicados"
      :subtitulo="sub + ' · base del control de no-disminución de cifras'"
      endpoint="/cortes"
      :query="() => ondQueries.cortes(ond)"
      :cols="colsCortes"
      :rows="cortes"
      :cargando="ond.estados.cortes.cargando"
      :error="ond.estados.cortes.error"
      vacio-texto="Aún no hay cortes publicados desde esta base."
      :tam-pagina="15"
    />
  </div>
</template>

<style scoped>
.reglas-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-left: 4px solid #D97706; border-radius: 10px; padding: 12px 18px; margin-bottom: 14px; }
.reglas-card h4 { margin: 0 0 6px; font-size: 13px; font-weight: 800; color: var(--gray-900, #0f172a); }
.reglas-card ul { margin: 0; padding-left: 18px; }
.reglas-card li { font-size: 12px; color: var(--gray-600, #475569); line-height: 1.6; }
.charts-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 14px; margin-bottom: 14px; }
.chart-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px 16px; }
.chart-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.chart-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-900, #0f172a); }
.kpi-calidad { display: flex; flex-direction: column; gap: 12px; }
.kc-box { flex: 1; border-radius: 12px; padding: 16px; display: flex; flex-direction: column; justify-content: center; gap: 2px; border: 1px solid; }
.kc-num { font-size: 28px; font-weight: 800; }
.kc-lbl { font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .03em; }
.kc-rojo { background: #fef2f2; border-color: #fecaca; }
.kc-rojo .kc-num { color: #b91c1c; }
.kc-rojo .kc-lbl { color: #991b1b; }
.kc-azul { background: #EFF6FF; border-color: #BFDBFE; }
.kc-azul .kc-num { color: #1A365D; }
.kc-azul .kc-lbl { color: #1e40af; }
.alert-center { background:#fff; border:1px solid var(--gray-200,#e2e8f0); border-radius:14px; padding:16px; margin-bottom:14px; box-shadow:0 1px 2px rgba(15,23,42,.04); }
.alert-header { display:flex; justify-content:space-between; align-items:flex-start; gap:14px; flex-wrap:wrap; margin-bottom:12px; }
.alert-title { display:flex; gap:10px; align-items:flex-start; }
.alert-title-icon { width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:#FFF7ED;color:#C2410C;border:1px solid #FED7AA;flex:0 0 auto; }
.alert-title h3 { margin:0;font-size:15px;color:#0f172a; }
.alert-title p { margin:3px 0 0;font-size:12px;color:#64748b;max-width:850px;line-height:1.5; }
.alert-loading { padding:14px;border:1px dashed #cbd5e1;border-radius:10px;color:#64748b;font-size:12px; }
.alert-metrics { display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px; }
.alert-metric,.alert-chip-resumen { border-radius:10px;padding:8px 12px;font-size:11.5px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;display:flex;align-items:center;gap:6px; }
.alert-metric b,.alert-chip-resumen b { font-size:16px;color:#0f172a; }
.alert-chip-resumen span { font-weight:700; text-transform:uppercase; letter-spacing:.03em; font-size:10px; }
.alert-toolbar { display:flex;justify-content:space-between;gap:12px;align-items:flex-end;flex-wrap:wrap;margin-bottom:10px; }
.alert-search { flex:1 1 340px;display:flex;flex-direction:column;gap:5px;font-size:10.5px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.04em; }
.alert-search input { min-height:36px;border:1px solid #cbd5e1;border-radius:9px;padding:8px 11px;font-size:13px;color:#0f172a;background:#fff; }
.alert-search input:focus { outline:none;border-color:#1A365D;box-shadow:0 0 0 3px rgba(26,54,93,.1); }
.alert-tools { display:flex;gap:6px; }
.alert-tools button { border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:8px;padding:8px 10px;font-size:12px;font-weight:700;cursor:pointer; }
.alert-tools button:hover { background:#f8fafc;border-color:#94a3b8; }
.alert-groups { display:grid;gap:8px;max-height:520px;overflow:auto;padding-right:4px; }
.alert-group { border:1px solid #e2e8f0;border-radius:11px;background:#fff;overflow:hidden; }
.alert-group summary { display:flex;align-items:center;gap:10px;padding:11px 13px;cursor:pointer;list-style:none; }
.alert-group summary::-webkit-details-marker { display:none; }
.alert-group summary:hover { background:#f8fafc; }
.alert-group summary::after { content:'＋'; color:#64748b;font-weight:900;margin-left:auto; }
.alert-group[open] summary::after { content:'−'; }
.alert-kind { font-size:9.5px;font-weight:900;padding:4px 8px;border-radius:999px;letter-spacing:.04em;white-space:nowrap; }
.alert-code-main { font-size:13px;font-weight:750;color:#0f172a;flex:1;min-width:0;overflow-wrap:anywhere; }
.alert-count { min-width:30px;text-align:center;border-radius:999px;padding:4px 9px;font-size:12px;font-weight:900;color:#fff;background:#94a3b8; }
.alert-items { display:grid;gap:7px;padding:0 11px 11px; }
.alert-row { border:1px solid #e2e8f0;border-radius:9px;padding:10px 11px;background:#fff; }
.alert-row-main { display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px; }
.alert-row p { margin:7px 0 0;font-size:12px;color:#475569;line-height:1.45; }
.alert-field { margin-top:5px;font-size:11.5px;color:#64748b; }
.alert-field code { background:#f1f5f9;padding:1px 5px;border-radius:4px;color:#334155; }
.sev-pill,.module-pill { font-size:9.5px;font-weight:900;padding:3px 7px;border-radius:999px;text-transform:uppercase;letter-spacing:.03em; }
.sev-pill { background:#F1F5F9;color:#475569;border:1px solid #CBD5E1; }
.sev-informativa { border-left:4px solid #0ea5e9; }
.sev-advertencia { border-left:4px solid #f59e0b;background:#fffbeb; }
.sev-critica { border-left:4px solid #dc2626;background:#fef2f2; }
.severity-info { background:#0284C7; }
.severity-advertencia { background:#D97706; }
.severity-critica { background:#DC2626; }
.module-pill { background:#EEF2FF;color:#3730A3;border:1px solid #C7D2FE; }
.chip-afectacion-edan { background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE; }
.chip-declaratorias-edan-rida { background:#F5F3FF;color:#6D28D9;border:1px solid #DDD6FE; }
.chip-rida-geosinager { background:#ECFDF5;color:#047857;border:1px solid #A7F3D0; }
.chip-fuente-no-disponible { background:#F8FAFC;color:#475569;border:1px solid #CBD5E1; }
.chip-dataset-del-reporte { background:#FFFBEB;color:#92400E;border:1px solid #FDE68A; }
.alert-empty,.alert-filter-empty { display:flex;align-items:center;gap:10px;padding:13px;border-radius:10px;background:#F0FDFA;color:#115E59;border:1px solid #99F6E4;font-size:12.5px; }
.alert-filter-empty { background:#F8FAFC;color:#475569;border-color:#cbd5e1; }
@media (max-width:760px) {
 .alert-header,.alert-toolbar { align-items:stretch; }
 .alert-toolbar { flex-direction:column; }
 .alert-tools button { flex:1; }
 .alert-group summary { align-items:flex-start;flex-wrap:wrap;padding-bottom:13px; }
 .alert-count { margin-left:auto; }
}
@media (max-width: 1000px) { .charts-grid { grid-template-columns: 1fr; } }
</style>
