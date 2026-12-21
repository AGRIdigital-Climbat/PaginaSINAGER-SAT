<template>
  <Teleport to="body">
    <div v-if="visible" class="orp-overlay" @click.self="cerrar">
      <div class="orp-modal" :class="{ 'orp-modal-preview': paso === 2 }">
        <header class="orp-head">
          <div class="orp-head-left">
            <div class="orp-stepper">
              <button type="button" class="step" :class="{ active: paso === 1, done: paso === 2 }" @click="paso = 1">
                <span class="step-n">1</span> Filtros y láminas
              </button>
              <span class="step-sep">›</span>
              <button type="button" class="step" :class="{ active: paso === 2 }" :disabled="!html" @click="html && (paso = 2)">
                <span class="step-n">2</span> Vista previa
              </button>
            </div>
            <p class="orp-sub">El PDF se arma con los datos actuales de la API. Los filtros de este modal no modifican la página.</p>
          </div>
          <button type="button" class="btn-close" @click="cerrar" title="Cerrar">×</button>
        </header>

        <div v-if="paso === 1" class="orp-body orp-body-paso1">
          <div class="orp-cols">
            <section class="orp-col orp-col-filtros">
              <h3 class="sec-title">Filtros del reporte</h3>
              <div class="f-grid">
                <div class="f-group f-wide">
                  <label>Búsqueda rápida</label>
                  <div class="fb-wrap">
                    <input v-model="q" type="text" class="input" placeholder="Dpto, provincia, municipio, evento o categoría…" autocomplete="off"
                      @focus="abierto = true; cargarGeo()" @blur="abierto = false" @input="abierto = true; actIdx = -1" @keydown="teclado" />
                    <ul v-if="abierto && sugerencias.length" class="fb-sug">
                      <li v-for="(s,i) in sugerencias" :key="s.cat+'|'+s.val" :class="{ 'fb-act': i===actIdx }" @mousedown.prevent="elegir(s)" @mouseenter="actIdx=i">
                        <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                        <span class="fb-txt"><template v-for="(p,pi) in partes(s.val)" :key="pi"><b v-if="pi===1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template><i v-if="s.sub" class="fb-sub">{{ s.sub }}</i></span>
                      </li>
                    </ul>
                  </div>
                  <p class="help">Aplica al filtro (no se envía como búsqueda `q` a la API).</p>
                </div>
                <div class="f-group">
                  <label>Departamento</label>
                  <select v-model="f.idDepartamento" class="input" @change="onDeptoChange">
                    <option :value="null">Todos</option>
                    <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                  </select>
                </div>
                <div class="f-group">
                  <label>Provincia</label>
                  <select v-model="f.idProvincia" class="input" :disabled="f.idDepartamento == null" @change="onProvChange">
                    <option :value="null">Todas</option>
                    <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                  </select>
                </div>
                <div class="f-group">
                  <label>Municipio</label>
                  <select v-model="f.idMunicipio" class="input" :disabled="f.idProvincia == null">
                    <option :value="null">Todos</option>
                    <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                  </select>
                </div>
                <div class="f-group">
                  <label>Agrupar por</label>
                  <select v-model="f.agruparPor" class="input" @change="onAgrupacionChange">
                    <option value="tipo_evento">Tipo de evento</option>
                    <option value="categoria">Categoría de evento</option>
                  </select>
                </div>
                <div class="f-group" v-if="f.agruparPor === 'tipo_evento'">
                  <label>Evento adverso</label>
                  <select v-model="f.idTipoEvento" class="input">
                    <option :value="null">Todos</option>
                    <option v-for="e in ond.eventosFiltro" :key="e.id" :value="e.id">{{ e.nombre }}</option>
                  </select>
                </div>
                <div class="f-group" v-else>
                  <label>Categoría de evento</label>
                  <select v-model="f.categoria" class="input">
                    <option :value="null">Todas</option>
                    <option v-for="c in ond.categoriasFiltro" :key="c" :value="c">{{ c }}</option>
                  </select>
                </div>
                <div class="f-group">
                  <label>Procedencia</label>
                  <select v-model="f.procedencia" class="input">
                    <option :value="null">Todas</option>
                    <option value="sistema">Sistema</option>
                    <option value="excel_legacy">Excel histórico</option>
                    <option value="api_import">Importación API</option>
                  </select>
                </div>
                <div class="f-group f-fechas">
                  <label>Rango de fechas</label>
                  <div class="fechas-inputs">
                    <input type="date" v-model="f.desde" class="input" />
                    <span class="fechas-sep">–</span>
                    <input type="date" v-model="f.hasta" class="input" />
                  </div>
                </div>
                <div class="f-group">
                  <label>Registros</label>
                  <div class="seg">
                    <button type="button" class="seg-btn" :class="{ 'seg-on': f.registros==='aprobados' }" @click="f.registros='aprobados'">Aprobados</button>
                    <button type="button" class="seg-btn" :class="{ 'seg-on': f.registros==='todos' }" @click="f.registros='todos'">Todos</button>
                  </div>
                </div>
              </div>


            </section>

            <section class="orp-col orp-col-modulos">
              <div class="sec-title-row">
                <h3 class="sec-title">Láminas del reporte</h3>
                <div class="mini-actions">
                  <button type="button" class="link-btn" @click="selTodo(true)">Todas</button>
                  <button type="button" class="link-btn" @click="selTodo(false)">Ninguna</button>
                </div>
              </div>
              <div class="mods-list">
                <label v-for="m in modulosOrdenados" :key="m.codigo" class="mod-item" :class="{ off: !modulosSel.includes(m.codigo) }">
                  <input type="checkbox" :value="m.codigo" v-model="modulosSel" />
                  <span class="mod-name">{{ m.nombre }}</span>
                  <span class="mod-tipo">{{ etiquetaTipo(m) }}</span>
                </label>
              </div>

              <div class="variante-box">
                <div class="sec-title sm">Salida por evento</div>
                <label class="radio-item"><input type="radio" value="completo" v-model="variante" /> Completo (resumen + detalle)</label>
                <label class="radio-item"><input type="radio" value="solo_resumen" v-model="variante" /> Solo resumen</label>
                <label class="radio-item"><input type="radio" value="solo_detalle" v-model="variante" /> Solo detalle</label>
              </div>

              <label class="check-inline"><input type="checkbox" v-model="soloConDatos" /> Omitir módulos sin datos (<code>solo_con_datos</code>)</label>

              <div v-if="error" class="orp-error">{{ error }}</div>
            </section>
          </div>
        </div>

        <div v-else class="orp-body orp-body-paso2">
          <div class="preview-bar">
            <div class="preview-meta">
              <strong>{{ nombreArchivo }}</strong>
              <span class="muted">{{ paginasEstimadas }} lámina(s) · Carta horizontal</span>
            </div>
            <div class="preview-actions">
              <button type="button" class="btn btn-ghost btn-sm" @click="paso = 1">← Editar filtros</button>
              <button type="button" class="btn btn-primary btn-sm" :disabled="generandoPdf || !pdfListo" @click="descargarPdf">
                <span v-if="generandoPdf" class="spinner-mini"></span>
                {{ generandoPdf ? 'Generando…' : 'Descargar PDF' }}
              </button>
            </div>
          </div>
          <div class="preview-frame-wrap">
            <iframe v-if="html" ref="iframeRef" :srcdoc="html" class="preview-frame" title="Vista previa reporte OND"></iframe>
          </div>
        </div>

        <footer v-if="paso === 1" class="orp-foot">
          <div class="orp-foot-left muted"></div>
          <div class="orp-foot-actions">
            <button type="button" class="btn btn-ghost" @click="cerrar">Cancelar</button>
            <button type="button" class="btn btn-primary" :disabled="generando || !modulosSel.length" @click="previsualizar">
              <span v-if="generando" class="spinner-mini"></span>
              {{ generando ? 'Generando…' : 'Previsualizar' }}
            </button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useOndStore } from '../stores/ond'
import { useCatalogosStore } from '../../stores/catalogos'
import { catalogosService } from '../../api/catalogos'
import { ondApi } from '../api/ond'
import { generarHtmlReporteOnd, type VarianteReporte } from '../reporte/ondReporteExportar'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const ond = useOndStore()
const catalogos = useCatalogosStore()

const paso = ref<1 | 2>(1)
const generando = ref(false)
const generandoPdf = ref(false)
const pdfListo = ref(false)
const error = ref('')
const html = ref('')
const nombreArchivo = ref('')
const iframeRef = ref<HTMLIFrameElement | null>(null)
let readyTimer: ReturnType<typeof setInterval> | null = null

const f = reactive({
  idDepartamento: null as number | null,
  idProvincia: null as number | null,
  idMunicipio: null as number | null,
  idTipoEvento: null as number | null,
  categoria: null as string | null,
  procedencia: null as string | null,
  desde: null as string | null,
  hasta: null as string | null,
  registros: 'todos' as 'aprobados' | 'todos',
  agruparPor: 'tipo_evento' as 'tipo_evento' | 'categoria' | 'departamento' | 'provincia' | 'municipio'
})

const modulosSel = ref<string[]>([])
const variante = ref<VarianteReporte>('completo')
const soloConDatos = ref(false)
const periodos = reactive<Record<string, { desde: string; hasta: string }>>({})

const modulosOrdenados = computed(() => (ond.catalogoModulos || []).slice().sort((a: any, b: any) => Number(a.orden||0) - Number(b.orden||0)))

function etiquetaTipo(m: any): string {
  if (m?.tipo === 'presentacion') return 'presentación'
  if (m?.tipo === 'metadatos') return 'metadatos'
  return 'datos'
}

const EVENTO_CODES = ['lluvias','nevadas_heladas_granizadas','sequias','incendios_forestales','vientos_fuertes']
function asegurarPeriodos() {
  for (const c of EVENTO_CODES) {
    if (!periodos[c]) periodos[c] = { desde: '', hasta: '' }
  }
  for (const m of modulosOrdenados.value) {
    if (!periodos[m.codigo]) periodos[m.codigo] = { desde: '', hasta: '' }
  }
}

function copiarFiltros() {
  f.idDepartamento = ond.idDepartamento
  f.idProvincia = ond.idProvincia
  f.idMunicipio = ond.idMunicipio
  f.idTipoEvento = ond.idTipoEvento
  f.categoria = ond.categoriaSeleccionada
  f.procedencia = ond.procedencia
  f.desde = ond.desde
  f.hasta = ond.hasta
  f.registros = ond.incluirHistorico ? 'todos' : 'aprobados'
  f.agruparPor = ond.reporteAgrupacion as any
}

function resetEstado() {
  paso.value = 1
  generando.value = false
  generandoPdf.value = false
  pdfListo.value = false
  error.value = ''
  html.value = ''
  nombreArchivo.value = ''
  copiarFiltros()
  const mods = (ond.catalogoModulos || []).map((m: any) => m.codigo).filter((c: string) => c !== 'solo_resumen_evento' && c !== 'solo_detalle_evento')
  modulosSel.value = mods.length ? mods : ['general','resumen_nacional','lluvias','nevadas_heladas_granizadas','sequias','incendios_forestales','vientos_fuertes']
  variante.value = 'completo'
  soloConDatos.value = false
  for (const k of Object.keys(periodos)) delete (periodos as any)[k]
  asegurarPeriodos()
}

watch(() => props.visible, async (v) => {
  if (v) {
    resetEstado()
    try { if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos() } catch {}
    try { await ond.cargarCatalogosFiltros() } catch {}
    try { await ond.cargarCatalogoModulos() } catch {}
    asegurarPeriodos()
    if (modulosSel.value.length <= 2 && ond.catalogoModulos.length) {
      modulosSel.value = ond.catalogoModulos.map((m:any)=>m.codigo).filter((c:string)=>c!=='solo_resumen_evento' && c!=='solo_detalle_evento')
    }
    // sync geo lists to copied filters
    try {
      if (f.idDepartamento != null) await catalogos.fetchProvincias(f.idDepartamento)
      if (f.idProvincia != null && f.idDepartamento != null) await catalogos.fetchMunicipios(f.idProvincia, f.idDepartamento)
    } catch {}
  } else {
    detenerPollingListo()
  }
}, { immediate: true })

function cerrar() { if (generando.value) return; emit('close') }

function selTodo(v: boolean) {
  modulosSel.value = v ? modulosOrdenados.value.map((m:any)=>m.codigo).filter((c:string)=>c!=='solo_resumen_evento' && c!=='solo_detalle_evento') : []
}

const paginasEstimadas = computed(() => {
  let n = 0
  const s = new Set(modulosSel.value)
  if (s.has('general') || s.has('resumen_nacional')) n += 1 // page 1
  if (s.has('resumen_nacional')) n += 2 // page 2 + 3
  const ev = ['lluvias','nevadas_heladas_granizadas','sequias','incendios_forestales','vientos_fuertes'].filter(c=>s.has(c)).length
  if (variante.value === 'completo') n += ev * 2
  else n += ev
  return n
})

/* ---- filtros geo (local, sin recargar dashboard) ---- */
async function onDeptoChange() {
  f.idProvincia = null
  f.idMunicipio = null
  catalogos.municipios = []
  if (f.idDepartamento != null) await catalogos.fetchProvincias(f.idDepartamento).catch(()=>{})
  else catalogos.provincias = []
}
async function onProvChange() {
  f.idMunicipio = null
  catalogos.municipios = []
  if (f.idProvincia != null && f.idDepartamento != null) await catalogos.fetchMunicipios(f.idProvincia, f.idDepartamento).catch(()=>{})
}
async function onAgrupacionChange() {
  if (f.agruparPor === 'categoria') {
    f.idTipoEvento = null
    await ond.cargarCategoriasFiltro().catch(()=>{})
  } else {
    f.categoria = null
  }
}

/* ---- busqueda rapida (copia local, sin recargar) ---- */
const q = ref('')
const abierto = ref(false)
const actIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() {
  if (todosMun.value.length || geoCargando) return
  geoCargando = true
  try { todosMun.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false }
}
const todasProv = computed(() => {
  const m = new Map<number, any>()
  for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) }
  return [...m.values()]
})
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(q.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []
  for (const d of catalogos.departamentos) if (norm(d.nombre).includes(n)) out.push({ cat:'Departamento', val:String(d.nombre), sub:'', aplicar: () => aplicarDepto(d.id) })
  for (const m of todosMun.value) if (norm(m.nombre).includes(n)) out.push({ cat:'Municipio', val:String(m.nombre), sub:[m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' · '), aplicar: () => aplicarMunicipio(m.id, m.id_provincia, m.id_departamento) })
  for (const p of todasProv.value) if (norm(p.nombre).includes(n)) out.push({ cat:'Provincia', val:String(p.nombre), sub:p.departamento?.nombre ?? '', aplicar: () => aplicarProvincia(p.id, p.id_departamento) })
  for (const e of ond.eventosFiltro) if (norm(e.nombre).includes(n)) out.push({ cat:'Evento', val:String(e.nombre), sub:e.categoria||'', aplicar: () => aplicarEvento(e.id, e.nombre) })
  for (const c of ond.categoriasFiltro) if (norm(c).includes(n)) out.push({ cat:'Categoría', val:String(c), sub:'Categoría de evento', aplicar: () => aplicarCategoria(c) })
  for (const [val,label] of [['sistema','Sistema'],['excel_legacy','Excel histórico'],['api_import','Importación API']] as const) if (norm(label).includes(n) || val.includes(n)) out.push({ cat:'Procedencia', val:label, sub:'', aplicar: () => { f.procedencia = val; q.value = label } })
  const peso = (c:string)=>({Departamento:0,Municipio:1,Provincia:2,Evento:3,Categoría:4,Procedencia:5} as any)[c] ?? 6
  out.sort((a,b)=>{ const sa = norm(a.val).startsWith(n)?0:1; const sb=norm(b.val).startsWith(n)?0:1; return sa-sb || peso(a.cat)-peso(b.cat) || a.val.localeCompare(b.val,'es') })
  return out.slice(0,12)
})
async function aplicarDepto(id:number){ f.idDepartamento=id; f.idProvincia=null; f.idMunicipio=null; catalogos.municipios=[]; await catalogos.fetchProvincias(id).catch(()=>{}) }
async function aplicarProvincia(id:number, idDepto:number){ f.idDepartamento=idDepto; f.idProvincia=id; f.idMunicipio=null; await Promise.all([catalogos.fetchProvincias(idDepto).catch(()=>{}), catalogos.fetchMunicipios(id,idDepto).catch(()=>{})]) }
async function aplicarMunicipio(id:number,idProv:number,idDepto:number){ f.idDepartamento=idDepto; f.idProvincia=idProv; f.idMunicipio=id; await Promise.all([catalogos.fetchProvincias(idDepto).catch(()=>{}), catalogos.fetchMunicipios(idProv,idDepto).catch(()=>{})]) }
function aplicarEvento(id:number,nombre:string){ f.agruparPor='tipo_evento'; f.categoria=null; f.idTipoEvento=id; q.value=nombre }
function aplicarCategoria(nombre:string){ f.agruparPor='categoria'; f.idTipoEvento=null; f.categoria=nombre; q.value=nombre }
function elegir(s:Sugg){ abierto.value=false; actIdx.value=-1; if(s.cat!=='Evento'&&s.cat!=='Categoría'&&s.cat!=='Procedencia') q.value=s.val; s.aplicar() }
function teclado(ev:KeyboardEvent){ if(ev.key==='Escape'){abierto.value=false;return} if(!abierto.value||!sugerencias.value.length) return; if(ev.key==='ArrowDown'){ev.preventDefault(); actIdx.value=Math.min(actIdx.value+1,sugerencias.value.length-1)} else if(ev.key==='ArrowUp'){ev.preventDefault(); actIdx.value=Math.max(actIdx.value-1,0)} else if(ev.key==='Enter'){ev.preventDefault(); elegir(sugerencias.value[Math.max(0,actIdx.value)])} }
function partes(val:string): [string,string,string]{ const n=norm(q.value.trim()); const i=n?norm(val).indexOf(n):-1; if(i<0) return [val,'','']; return [val.slice(0,i), val.slice(i,i+n.length), val.slice(i+n.length)] }

function buildQuery(): Record<string, any> {
  const query: Record<string, any> = {
    agrupar_por: f.agruparPor,
    registros: f.registros,
    incluir_historico: f.registros === 'todos',
    incluir_catalogos: true,
    incluir_alertas: true
  }
  if (f.desde) query.desde = f.desde
  if (f.hasta) query.hasta = f.hasta
  if (f.idDepartamento != null) query.id_departamento = f.idDepartamento
  if (f.idProvincia != null) query.id_provincia = f.idProvincia
  if (f.idMunicipio != null) query.id_municipio = f.idMunicipio
  if (f.procedencia) query.procedencia = f.procedencia
  if (f.agruparPor === 'categoria') {
    if (f.categoria) query.categoria = f.categoria
  } else {
    if (f.idTipoEvento != null) query.id_tipo_evento = f.idTipoEvento
  }
  if (modulosSel.value.length) query.modulo = [...modulosSel.value]
  if (soloConDatos.value) query.solo_con_datos = true
  return query
}

async function obtenerDenominadores(): Promise<Array<{ id: number; nombre: string; total: number }>> {
  try {
    const municipios = await catalogosService.getTodosMunicipios()
    const map = new Map<number, { id: number; nombre: string; total: number }>()
    for (const m of municipios as any[]) {
      const dep = m?.departamento
      const id = Number(dep?.id || m?.id_departamento || 0)
      const nombre = String(dep?.nombre || 'Sin departamento')
      if (!id && !nombre) continue
      const key = id || nombre as any
      if (!map.has(key)) map.set(key, { id, nombre, total: 0 })
      map.get(key)!.total += 1
    }
    return [...map.values()]
  } catch {
    // fallback: denominadores conocidos (aprox) no; devolver vacío y la tabla usará total observado
    return []
  }
}

async function previsualizar() {
  if (!modulosSel.value.length) { error.value = 'Seleccione al menos una lámina.'; return }
  generando.value = true
  error.value = ''
  html.value = ''
  pdfListo.value = false
  detenerPollingListo()
  try {
    const query = buildQuery()
    const edanesQuery: Record<string, any> = {
      desde: query.desde || null,
      hasta: query.hasta || null,
      id_departamento: query.id_departamento ?? null,
      id_provincia: query.id_provincia ?? null,
      id_municipio: query.id_municipio ?? null,
      procedencia: query.procedencia ?? null,
      id_tipo_evento: query.id_tipo_evento ?? null,
      registros: query.registros,
      incluir_historico: query.incluir_historico,
      todos: true
    }
    const [reporteResp, denominadores, edanesResp] = await Promise.all([
      ondApi.reporteAfectacion(query),
      obtenerDenominadores(),
      ondApi.edanesDetallado(edanesQuery).catch(() => null)
    ])
    const data = (reporteResp as any)?.data
    if (!data) throw new Error('La API no devolvió datos del reporte.')
    const alcanceLabel = (() => {
      if (f.idMunicipio != null) {
        const m = (catalogos.municipios || []).find((x: any) => x.id === f.idMunicipio)
        return `Municipio: ${m?.nombre || f.idMunicipio}`
      }
      if (f.idProvincia != null) {
        const p = (catalogos.provincias || []).find((x: any) => x.id === f.idProvincia)
        return `Provincia: ${p?.nombre || f.idProvincia}`
      }
      if (f.idDepartamento != null) {
        const d = (catalogos.departamentos || []).find((x: any) => x.id === f.idDepartamento)
        return `Departamento: ${d?.nombre || f.idDepartamento}`
      }
      return 'Nacional'
    })()
    const res = generarHtmlReporteOnd(data, {
      variante: variante.value,
      modulosSeleccionados: [...modulosSel.value],
      municipiosPorDepto: denominadores,
      alcanceLabel,
      edanes: (edanesResp as any)?.data || []
    })
    html.value = res.html
    nombreArchivo.value = res.nombreArchivo
    paso.value = 2
    iniciarPollingListo()
  } catch (e: any) {
    console.error('Error generando reporte OND', e)
    error.value = e?.message || 'No se pudo generar el reporte.'
  } finally {
    generando.value = false
  }
}

function detenerPollingListo() { if (readyTimer) { clearInterval(readyTimer); readyTimer = null } }
function iniciarPollingListo() {
  detenerPollingListo()
  readyTimer = setInterval(() => {
    const win = iframeRef.value?.contentWindow as any
    pdfListo.value = win?.__edanPdfReady === true
  }, 300)
}

function descargarPdf() {
  if (generandoPdf.value) return
  const win = iframeRef.value?.contentWindow as any
  if (!win || typeof win.__edanDownloadPDF !== 'function') {
    window.alert('La vista previa aún no está lista.')
    return
  }
  generandoPdf.value = true
  try { win.__edanDownloadPDF() } catch (e: any) { console.error(e); window.alert(e?.message || 'Error al descargar PDF') }
  const t = setInterval(() => {
    try {
      if (win.__edanIsGenerating?.value === false) { clearInterval(t); generandoPdf.value = false }
    } catch { clearInterval(t); generandoPdf.value = false }
  }, 300)
  // safety timeout
  setTimeout(() => { generandoPdf.value = false }, 60000)
}
</script>

<style scoped>
.orp-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.55); z-index: 1200; display: flex; align-items: center; justify-content: center; padding: 18px; }
.orp-modal { background: #fff; border-radius: 14px; width: min(1280px, 96vw); max-height: calc(100vh - 36px); display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,.35); }
.orp-modal-preview { width: min(1400px, 98vw); height: min(920px, calc(100vh - 24px)); }
.orp-head { display: flex; justify-content: space-between; gap: 16px; padding: 14px 18px; border-bottom: 1px solid var(--gray-200, #e5e7eb); background: #f8fafc; }
.orp-head-left { min-width: 0; }
.orp-stepper { display: flex; align-items: center; gap: 10px; }
.step { border: 0; background: transparent; padding: 0; font: inherit; font-size: 13px; font-weight: 700; color: #94a3b8; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
.step.active { color: var(--primary, #1A365D); }
.step.done { color: #059669; }
.step:disabled { cursor: default; }
.step-n { width: 22px; height: 22px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; background: #e2e8f0; color: #475569; font-size: 11px; font-weight: 800; }
.step.active .step-n { background: var(--primary, #1A365D); color: #fff; }
.step.done .step-n { background: #059669; color: #fff; }
.step-sep { color: #cbd5e1; font-size: 16px; }
.orp-sub { margin: 6px 0 0; font-size: 12px; color: #64748b; }
.btn-close { border: 0; background: #eef2f7; color: #475569; width: 32px; height: 32px; border-radius: 8px; font-size: 22px; line-height: 1; cursor: pointer; flex: none; }
.btn-close:hover { background: #e2e8f0; }

.orp-body { overflow: auto; }
.orp-body-paso1 { padding: 16px 18px; }
.orp-body-paso2 { display: flex; flex-direction: column; min-height: 0; flex: 1; overflow: hidden; }
.orp-cols { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(320px, 0.9fr); gap: 18px; align-items: start; }
.orp-col { min-width: 0; }
.sec-title { margin: 0 0 10px; font-size: 13px; font-weight: 800; color: #0f172a; }
.sec-title.sm { font-size: 12px; margin-bottom: 8px; }
.sec-title-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.mini-actions { display: flex; gap: 10px; }
.link-btn { border: 0; background: transparent; padding: 0; font: inherit; font-size: 12px; color: var(--primary, #1A365D); font-weight: 700; cursor: pointer; text-decoration: underline; }

.f-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 12px; }
.f-group { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.f-group label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: #64748b; }
.f-wide { grid-column: span 3; }
.f-fechas { grid-column: span 2; }
.input { padding: 7px 9px; border: 1px solid #dbe3ee; border-radius: 8px; font-size: 12.5px; background: #fff; color: #1e293b; min-height: 34px; width: 100%; }
.input:focus { outline: none; border-color: var(--primary, #1A365D); box-shadow: 0 0 0 3px rgba(26,54,93,.10); }
.input:disabled { background: #f1f5f9; color: #94a3b8; }
.help { margin: 4px 0 0; font-size: 11px; color: #64748b; }
.fechas-inputs { display: flex; align-items: center; gap: 8px; }
.fechas-sep { color: #94a3b8; font-weight: 700; }
.seg { display: flex; gap: 2px; height: 34px; padding: 2px; border: 1px solid #dbe3ee; border-radius: 8px; background: #f1f5f9; }
.seg-btn { flex: 1; border: 0; border-radius: 6px; background: transparent; font-size: 12.5px; font-weight: 600; color: #475569; cursor: pointer; }
.seg-on { background: var(--primary, #1A365D); color: #fff; }

/* Buscador */
.fb-wrap { position: relative; }
.fb-sug { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40; margin: 0; padding: 4px; list-style: none; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 12px 32px rgba(15,23,42,.16); max-height: 260px; overflow-y: auto; }
.fb-sug li { display: flex; align-items: center; gap: 8px; padding: 6px 7px; border-radius: 7px; cursor: pointer; font-size: 12.5px; color: #1e293b; }
.fb-act { background: #eff6ff; }
.fb-cat { flex: none; font-size: 9.5px; font-weight: 700; text-transform: uppercase; border-radius: 999px; padding: 2px 7px; background: #f1f5f9; color: #475569; }
.fb-cat[data-cat="departamento"] { background: #dcfce7; color: #15803d; }
.fb-cat[data-cat="municipio"] { background: #dbeafe; color: #1d4ed8; }
.fb-cat[data-cat="provincia"] { background: #dcfce7; color: #166534; }
.fb-cat[data-cat="evento"], .fb-cat[data-cat="categoría"] { background: #fef3c7; color: #92400e; }
.fb-cat[data-cat="procedencia"] { background: #ede9fe; color: #6d28d9; }
.fb-txt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-hit { background: #fde68a; border-radius: 3px; font-weight: 700; }
.fb-sub { font-style: normal; margin-left: 6px; font-size: 11px; color: #94a3b8; }

.periodos-box { margin-top: 14px; border: 1px solid #e5e7eb; border-radius: 10px; padding: 8px 12px; background: #fafafa; }
.periodos-box summary { cursor: pointer; font-size: 12px; font-weight: 700; color: #334155; }
.periodos-grid { margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
.periodo-row { display: grid; grid-template-columns: minmax(0,1.4fr) 140px 16px 140px; gap: 8px; align-items: center; }
.periodo-name { font-size: 12px; color: #334155; }

.mods-list { display: flex; flex-direction: column; gap: 6px; border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px; background: #fcfcfd; max-height: 320px; overflow: auto; }
.mod-item { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #1e293b; cursor: pointer; }
.mod-item.off { opacity: .7; }
.mod-name { flex: 1; min-width: 0; }
.mod-tipo { font-size: 10px; color: #64748b; background: #f1f5f9; padding: 2px 6px; border-radius: 999px; }
.variante-box { margin-top: 14px; padding: 10px 0; border-top: 1px solid #e5e7eb; display: flex; flex-direction: column; gap: 8px; }
.radio-item, .check-inline { font-size: 12.5px; color: #334155; display: flex; align-items: center; gap: 8px; }
.check-inline { margin-top: 10px; }
.orp-error { margin-top: 12px; padding: 10px 12px; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; border-radius: 8px; font-size: 12px; }

.orp-foot { padding: 12px 18px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; gap: 12px; align-items: center; background: #f8fafc; }
.orp-foot-actions { display: flex; gap: 8px; }
.muted { color: #64748b; font-size: 12px; }

.preview-bar { display: flex; justify-content: space-between; gap: 12px; align-items: center; padding: 10px 16px; border-bottom: 1px solid #e5e7eb; background: #fff; }
.preview-meta { display: flex; align-items: baseline; gap: 10px; font-size: 13px; color: #0f172a; }
.preview-actions { display: flex; gap: 8px; align-items: center; }
.preview-frame-wrap { flex: 1; min-height: 0; background: #334155; }
.preview-frame { width: 100%; height: 100%; border: 0; min-height: 620px; background: #334155; }

.btn { display: inline-flex; align-items: center; gap: 8px; border: 1px solid transparent; border-radius: 8px; font: inherit; font-size: 13px; font-weight: 600; padding: 9px 14px; cursor: pointer; }
.btn-sm { padding: 7px 12px; font-size: 12px; }
.btn-primary { background: #16a34a; color: #fff; }
.btn-primary:hover { background: #15803d; }
.btn-primary:disabled { opacity: .6; cursor: wait; }
.btn-ghost { background: #fff; border-color: #dbe3ee; color: #475569; }
.btn-ghost:hover { background: #f8fafc; }
.spinner-mini { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.35); border-top-color: #fff; border-radius: 50%; animation: spin .7s linear infinite; }
.btn-ghost .spinner-mini { border-color: rgba(71,85,105,.25); border-top-color: #475569; }
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 1100px) {
  .orp-cols { grid-template-columns: 1fr; }
  .f-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .f-wide { grid-column: span 2; }
  .f-fechas { grid-column: span 2; }
}
@media (max-width: 700px) {
  .f-grid { grid-template-columns: 1fr; }
  .f-wide, .f-fechas { grid-column: span 1; }
  .periodo-row { grid-template-columns: 1fr; }
}
</style>
