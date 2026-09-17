<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import { useModals } from '../../composables/useModals'
import QualityChart from './QualityChart.vue'
import AppIcon from './AppIcon.vue'

const { openPdf } = useModals()

const INTENCIONES: Record<string, string> = {
  general: 'Consultas generales',
  definicion: 'Definiciones',
  procedimiento: 'Procedimientos',
  autoridad: 'Autoridades',
  requisito: 'Requisitos',
  plazo: 'Plazos y vigencia'
}

const PRUEBAS = [
  { nombre: 'Primer resultado', mide: 'De cada 100 consultas, en cuantas el fragmento correcto aparece en 1.er lugar.', como: '80 % o mas es excelente: el usuario encuentra la informacion de inmediato.' },
  { nombre: 'Dentro de los 3 mejores', mide: 'En cuantas consultas la respuesta correcta quedo entre las 3 mejores coincidencias.', como: 'Si no aparece en primer lugar, al menos queda en la primera pantalla.' },
  { nombre: 'Dentro de los 5 mejores', mide: 'En cuantas la respuesta quedo entre las 5 mejores (cobertura del ranking).', como: 'Indica que la informacion existe y el buscador la recupera.' },
  { nombre: 'Similitud del contenido', mide: 'Que tan parecidos son los fragmentos encontrados a la pregunta.', como: 'Valor de 0 (nada parecido) a 1 (muy parecido).' }
]

const docs = ref<any[]>([])
const resultados = reactive<Record<number, any>>({})
const verificando = reactive<Record<number, boolean>>({})
const cargando = ref(false)
const error = ref('')
const general = ref<any>(null)
const generalCargando = ref(false)
const generalError = ref('')
const numPreguntas = ref(20)
const muestraMetodo = ref(false)
const muestraQueries = ref(false)
const verificandoTodos = ref(false)
const progresoTodos = ref(0)

const busquedaQa = ref('')
const filtroEstado = ref('todos')

const docsVerificados = computed(() => Object.keys(resultados).length)

const docsFiltrados = computed(() => {
  let lista = [...docs.value]
  if (busquedaQa.value.trim()) {
    const q = busquedaQa.value.trim().toLowerCase()
    lista = lista.filter(d => d.titulo.toLowerCase().includes(q))
  }
  if (filtroEstado.value === 'verificados') lista = lista.filter(d => resultados[d.id]?.total_queries)
  else if (filtroEstado.value === 'pendientes') lista = lista.filter(d => !resultados[d.id]?.total_queries)
  return lista
})

const segmentos = computed(() => {
  const verificados = docs.value.filter(d => resultados[d.id]?.total_queries).length
  const pendientes = docs.value.length - verificados
  return [
    { key: 'todos', label: 'Todos', count: docs.value.length },
    { key: 'verificados', label: 'Verificados', count: verificados },
    { key: 'pendientes', label: 'Pendientes', count: pendientes }
  ]
})

function calidadDe(doc: any) {
  const r = resultados[doc.id]
  if (!r || !r.total_queries) return null
  return Math.round((r.precision_at_5 ?? 0) * 100)
}

function colorDe(val: number | null) {
  if (val == null) return ''
  if (val >= 80) return 'high'
  if (val >= 50) return 'mid'
  return 'low'
}

function intencionLabel(k: string) { return INTENCIONES[k] || k }
function pct(v: number) { return Math.round((v ?? 0) * 100) + '%' }
function pctVal(v: number) { return Math.round((v ?? 0) * 100) + '%' }

const TIPO_CLASES: Record<string, string> = { 1: 'tipo--ds', 2: 'tipo--ley', 3: 'tipo--guia', 4: 'tipo--resolucion', 5: 'tipo--constitucion' }
function claseDeLocal(tipoId: number) { return TIPO_CLASES[tipoId] || 'tipo--default' }

async function loadDocumentos() {
  cargando.value = true; error.value = ''
  try { const r = await motoriaApi.documentos(); const d = await r.json(); docs.value = d.documentos || [] }
  catch { error.value = 'Error al cargar documentos' } finally { cargando.value = false }
}

async function verificarUno(id: number) {
  verificando[id] = true
  try { const r = await motoriaApi.verificar(id); resultados[id] = await r.json() }
  catch { resultados[id] = { total_queries: 0, precision_at_1: 0, precision_at_3: 0, precision_at_5: 0, average_similarity: 0 } }
  finally { verificando[id] = false }
}

async function verificarTodos() {
  verificandoTodos.value = true; progresoTodos.value = 0
  for (const doc of docs.value) { if (!resultados[doc.id]) await verificarUno(doc.id); progresoTodos.value++ }
  verificandoTodos.value = false
}

async function ejecutarGeneral() {
  generalCargando.value = true; generalError.value = ''; general.value = null
  try {
    const r = await motoriaApi.verificarSistema({ num_preguntas: numPreguntas.value, probar_respuestas: false })
    const d = await r.json()
    if (d.error) generalError.value = d.error; else general.value = d
  } catch { generalError.value = 'Error al ejecutar la evaluacion.' } finally { generalCargando.value = false }
}

onMounted(loadDocumentos)
</script>

<template>
  <div class="mi-pane-qa">
    <section class="qa-section">
      <header class="mi-header">
        <div class="mi-header-left">
          <h2>Evaluacion del sistema</h2>
          <div class="mi-sub">Prueba toda la plataforma: busqueda hibrida, ranking y respuestas del modelo.</div>
        </div>
        <div class="mi-header-right">
          <label class="qa-num">
            Consultas
            <select v-model.number="numPreguntas" class="mi-field-input" style="width:auto;min-width:70px;padding:7px 10px;font-size:13px" :disabled="generalCargando">
              <option :value="10">10</option>
              <option :value="20">20</option>
              <option :value="30">30</option>
            </select>
          </label>
          <button class="mi-btn mi-btn-primary" @click="ejecutarGeneral" :disabled="generalCargando">
            <span v-if="generalCargando" class="mi-spin mi-spin--white"></span>
            <AppIcon v-else name="zap" :size="16" />
            {{ generalCargando ? 'Evaluando...' : general ? 'Reevaluar' : 'Evaluar sistema' }}
          </button>
        </div>
      </header>

      <div v-if="generalCargando" class="mi-card qa-loading" style="text-align:center;padding:40px">
        <div class="mi-spin" style="width:34px;height:34px;margin:0 auto 14px"></div>
        <p>Ejecutando {{ numPreguntas }} consultas de prueba...</p>
        <p style="font-size:12.5px;color:var(--gray-400);margin-top:4px">Puede tomar alrededor de un minuto.</p>
      </div>

      <div v-else-if="generalError" class="mi-alert mi-alert--error">{{ generalError }}</div>

      <div v-else-if="general && !general.error" class="qa-results">
        <div class="qa-summary">
          <div class="qa-chart mi-card">
            <QualityChart :verificacion="general" :indice="general.indice_general" titulo="Indice general del sistema" />
          </div>
          <div class="qa-method mi-card">
            <h4>Como se midio</h4>
            <ol>
              <li>Se tomaron <strong>{{ general.total_queries }} oraciones reales</strong> al azar de los {{ general.total_documentos }} documentos indexados.</li>
              <li>Cada oracion se uso como consulta contra el <strong>mismo buscador</strong> que usa el chat.</li>
              <li>Se verifico en que posicion aparece el fragmento correcto de cada consulta.</li>
            </ol>
            <button class="method-toggle" :class="{ open: muestraMetodo }" @click="muestraMetodo = !muestraMetodo">
              <span class="ft-left">
                <AppIcon name="info" :size="14" />
                Que significa cada prueba?
              </span>
              <svg class="chevron" :class="{ open: muestraMetodo }" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            <Transition name="fuentes">
              <div v-if="muestraMetodo" class="pruebas-list">
                <div v-for="p in PRUEBAS" :key="p.nombre" class="prueba-item">
                  <strong>{{ p.nombre }}</strong>
                  <span>{{ p.mide }}</span>
                  <em>{{ p.como }}</em>
                </div>
              </div>
            </Transition>
          </div>
        </div>

        <div class="qa-breakdown">
          <div class="mi-card bd-card">
            <h4>Desglose por tipo de consulta</h4>
            <div v-if="!general.por_intencion?.length" class="mi-empty" style="padding:20px">Sin datos.</div>
            <div v-else class="bd-rows">
              <div v-for="g in general.por_intencion" :key="g.intencion" class="bd-row">
                <span class="bd-label">{{ intencionLabel(g.intencion) }}</span>
                <div class="bd-track"><div class="bd-fill" :class="colorDe(g.precision_at_5 * 100)" :style="{ width: pct(g.precision_at_5) }"></div></div>
                <span class="bd-value" :class="colorDe(g.precision_at_5 * 100)">{{ pct(g.precision_at_5) }}</span>
                <span class="bd-total">{{ g.total }} consultas</span>
              </div>
            </div>
          </div>
          <div class="mi-card bd-card">
            <h4>Desglose por tipo de norma</h4>
            <div v-if="!general.por_tipo?.length" class="mi-empty" style="padding:20px">Sin datos.</div>
            <div v-else class="bd-rows">
              <div v-for="g in general.por_tipo" :key="g.tipo_id" class="bd-row">
                <span class="bd-label">{{ g.tipo_nombre }}</span>
                <div class="bd-track"><div class="bd-fill" :class="colorDe(g.precision_at_5 * 100)" :style="{ width: pct(g.precision_at_5) }"></div></div>
                <span class="bd-value" :class="colorDe(g.precision_at_5 * 100)">{{ pct(g.precision_at_5) }}</span>
                <span class="bd-total">{{ g.total }} consultas</span>
              </div>
            </div>
          </div>
        </div>

        <div class="mi-card qa-queries" style="margin-top:16px">
          <button class="method-toggle" :class="{ open: muestraQueries }" @click="muestraQueries = !muestraQueries">
            <span class="ft-left">
              <AppIcon name="list" :size="14" />
              Ver las {{ general.total_queries }} consultas de prueba
            </span>
            <svg class="chevron" :class="{ open: muestraQueries }" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <Transition name="fuentes">
            <div v-if="muestraQueries" class="queries-list">
              <div v-for="(q, i) in general.queries" :key="i" class="qa-item">
                <div class="qa-item-q">
                  <span class="qa-tag qa-tag--q">Pregunta {{ Number(i) + 1 }}</span>
                  <p class="qa-pregunta">{{ q.query }}</p>
                </div>
                <div class="qa-item-r">
                  <span class="qa-tag qa-tag--r">Resultado</span>
                  <div class="qa-resultado">
                    <span class="qa-pos" :class="q.passed ? 'ok' : 'no'">
                      <AppIcon :name="q.passed ? 'check' : 'x'" :size="12" />
                      {{ q.passed ? `Encontrada en posicion #${q.found_position}` : 'No se encontro' }}
                    </span>
                    <span class="qa-sim" :class="colorDe(q.similitud * 100)">Similitud: {{ pctVal(q.similitud) }}</span>
                  </div>
                  <p v-if="q.respuesta" class="qa-respuesta">"{{ q.respuesta }}"</p>
                  <p v-if="q.documento" class="qa-meta-doc">{{ q.documento }} - {{ intencionLabel(q.intencion) }}</p>
                </div>
              </div>
            </div>
          </Transition>
        </div>
      </div>

      <div v-else class="mi-card qa-empty" style="text-align:center;padding:40px">
        <div class="qa-empty-icon">
          <AppIcon name="bar-chart" :size="26" />
        </div>
        <p style="font-weight:600;color:var(--gray-700);margin-bottom:4px">Ejecute una evaluacion general</p>
        <p style="color:var(--gray-500);font-size:13px">El sistema tomara consultas al azar y medira que tan bien encuentra la informacion.</p>
      </div>
    </section>

    <section class="qa-section">
      <header class="mi-header">
        <div class="mi-header-left">
          <h2>Calidad por documento</h2>
          <div class="mi-sub">{{ docs.length }} documento(s) - {{ docsVerificados }} verificados</div>
        </div>
        <div class="mi-header-right">
          <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="loadDocumentos" :disabled="verificandoTodos" title="Actualizar">
            <AppIcon name="refresh" :size="16" />
          </button>
          <button class="mi-btn mi-btn-primary" @click="verificarTodos" :disabled="verificandoTodos || !docs.length">
            <span v-if="verificandoTodos" class="mi-spin mi-spin--white"></span>
            <AppIcon v-else name="zap" :size="16" />
            {{ verificandoTodos ? `Verificando ${progresoTodos}/${docs.length}...` : 'Verificar todos' }}
          </button>
        </div>
      </header>

      <p v-if="error" class="mi-alert mi-alert--error">{{ error }}</p>

      <!-- ═══ FILTROS (estilo EDAN) ═══ -->
      <div class="mi-filtros-card">
        <div class="mi-filtros-row">
          <div class="mi-filtro-group" style="flex:2">
            <label>Buscar</label>
            <div class="mi-search-bar" style="margin-bottom:0">
              <AppIcon name="search" :size="16" class="mi-search-icon" />
              <input v-model="busquedaQa" class="mi-search-input" placeholder="Buscar por titulo..." />
            </div>
          </div>
          <div class="mi-filtros-actions">
            <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="busquedaQa = ''; filtroEstado = 'todos'" :disabled="!busquedaQa && filtroEstado === 'todos'">Limpiar</button>
          </div>
        </div>
      </div>

      <!-- Filtros segmentados -->
      <div class="mi-filtros-bar">
        <button v-for="s in segmentos" :key="s.key" class="mi-filtro-item" :class="{ active: filtroEstado === s.key }" @click="filtroEstado = s.key">
          {{ s.label }}
          <span class="mi-filtro-count">{{ s.count }}</span>
        </button>
      </div>

      <div v-if="cargando" class="qa-grid">
        <div v-for="i in 4" :key="i" class="mi-card qa-doc-card"><div class="mi-skeleton" style="height:220px"></div></div>
      </div>

      <div v-else-if="!docs.length" class="mi-empty">
        <div class="mi-empty-icon"><AppIcon name="book" :size="26" /></div>
        <strong>No hay documentos cargados</strong>
        <p>Use la pestana Biblioteca para subir normas.</p>
      </div>

      <div v-else-if="!docsFiltrados.length" class="mi-empty">
        <div class="mi-empty-icon"><AppIcon name="search" :size="26" /></div>
        <strong>Sin resultados</strong>
        <p>No se encontraron documentos con los filtros aplicados.</p>
        <button class="mi-btn mi-btn-ghost" style="margin-top:12px" @click="busquedaQa = ''; filtroEstado = 'todos'">Limpiar filtros</button>
      </div>

      <div v-else class="qa-grid">
        <div v-for="doc in docsFiltrados" :key="doc.id" class="mi-card qa-doc-card">
          <div class="qa-doc-head">
            <div class="qa-doc-meta">
              <span class="mi-badge" :class="claseDeLocal(doc.prioridad ?? doc.tipo_id)">{{ doc.tipo_nombre }}</span>
              <span class="mi-badge" style="background:var(--gray-100);color:var(--gray-500)">{{ doc.total_chunks }} secciones</span>
            </div>
            <h4 class="qa-doc-titulo">{{ doc.titulo }}</h4>
            <div class="qa-doc-actions">
              <span v-if="verificando[doc.id]" class="qa-badge qa-badge--eval">
                <span class="mi-spin" style="border-top-color:var(--primary);border-color:rgba(26,54,93,.2)"></span> Evaluando...
              </span>
              <span v-else-if="calidadDe(doc) != null" class="qa-badge" :class="'qa-badge--' + colorDe(calidadDe(doc))">{{ calidadDe(doc) }}%</span>
              <span v-else class="qa-badge qa-badge--none">Sin evaluar</span>
              <button class="mi-btn mi-btn-ghost mi-btn-sm" @click="openPdf(doc)" title="Ver PDF">
                <AppIcon name="eye" :size="14" /> Ver PDF
              </button>
              <button class="mi-btn mi-btn-primary mi-btn-sm" @click="verificarUno(doc.id)" :disabled="verificando[doc.id]">
                <span v-if="verificando[doc.id]" class="mi-spin mi-spin--white"></span>
                <AppIcon v-else name="zap" :size="14" />
                {{ resultados[doc.id]?.total_queries ? 'Re-verificar' : 'Verificar' }}
              </button>
            </div>
          </div>
          <div class="qa-doc-body">
            <div v-if="verificando[doc.id]" style="display:flex;align-items:center;gap:10px;color:var(--gray-500);font-size:13px;padding:8px 0">
              <span class="mi-spin"></span> Verificando este documento...
            </div>
            <template v-else-if="resultados[doc.id]?.total_queries">
              <QualityChart :verificacion="resultados[doc.id]" :titulo="`Calidad de ${doc.titulo}`" />
              <div v-if="resultados[doc.id].queries?.length" class="queries-list" style="margin-top:10px">
                <p style="margin-top:18px;font-size:12.5px;font-weight:600;color:var(--gray-500)">Preguntas de prueba ({{ resultados[doc.id].queries.length }})</p>
                <div v-for="(q, i) in resultados[doc.id].queries" :key="i" class="qa-item">
                  <div class="qa-item-q">
                    <span class="qa-tag qa-tag--q">Pregunta {{ Number(i) + 1 }}</span>
                    <p class="qa-pregunta">{{ q.query }}</p>
                  </div>
                  <div class="qa-item-r">
                    <span class="qa-tag qa-tag--r">Resultado</span>
                    <div class="qa-resultado">
                      <span class="qa-pos" :class="q.passed ? 'ok' : 'no'">
                        <AppIcon :name="q.passed ? 'check' : 'x'" :size="12" />
                        {{ q.passed ? `Posicion #${q.found_position}` : 'No encontrada' }}
                      </span>
                      <span class="qa-sim" :class="colorDe(q.similitud * 100)">Similitud: {{ pctVal(q.similitud) }}</span>
                    </div>
                    <p v-if="q.respuesta" class="qa-respuesta">"{{ q.respuesta }}"</p>
                  </div>
                </div>
              </div>
            </template>
            <p v-else class="mi-empty" style="padding:20px">Pulse <strong>"Verificar"</strong> para medir su calidad de indexacion.</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.qa-section { margin-bottom: 34px; }
.qa-num { display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 600; color: var(--gray-500); }

.qa-summary { display: grid; grid-template-columns: 1.1fr 1fr; gap: 16px; align-items: stretch; }
.qa-chart, .qa-method { border-radius: var(--radius-md); padding: 20px; }
.qa-method h4, .bd-card h4 { font-size: 13px; font-weight: 700; color: var(--gray-900); margin-bottom: 12px; }
.qa-method ol { padding-left: 18px; font-size: 13px; color: var(--gray-500); line-height: 1.6; }
.qa-method li { margin-bottom: 6px; }

.method-toggle { display: flex; align-items: center; justify-content: space-between; width: 100%; margin-top: 14px; padding: 9px 12px; font-size: 12.5px; font-weight: 600; color: var(--gray-500); background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 8px; cursor: pointer; font-family: inherit; }
.method-toggle:hover { color: var(--gray-900); border-color: var(--gray-300); }
.ft-left { display: inline-flex; align-items: center; gap: 8px; }
.chevron { transition: transform 0.2s ease; }
.chevron.open { transform: rotate(180deg); }

.pruebas-list { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
.prueba-item { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 10px; }
.prueba-item strong { font-size: 12.5px; color: var(--gray-900); }
.prueba-item span { font-size: 12px; color: var(--gray-500); line-height: 1.5; }
.prueba-item em { font-size: 11.5px; color: var(--gray-400); font-style: normal; }

.qa-breakdown { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
.bd-card { border-radius: var(--radius-md); padding: 18px; }
.bd-rows { display: flex; flex-direction: column; gap: 12px; }
.bd-row { display: flex; align-items: center; gap: 10px; }
.bd-label { flex: 0 0 34%; font-size: 12.5px; color: var(--gray-500); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bd-track { flex: 1; height: 8px; border-radius: 999px; background: var(--gray-100); overflow: hidden; }
.bd-fill { height: 100%; border-radius: 999px; transition: width 0.7s ease; }
.bd-fill.high { background: var(--success); }
.bd-fill.mid { background: var(--warning); }
.bd-fill.low { background: var(--danger); }
.bd-value { flex: 0 0 44px; text-align: right; font-family: monospace; font-size: 12px; font-weight: 700; }
.bd-value.high { color: var(--success); }
.bd-value.mid { color: var(--warning); }
.bd-value.low { color: var(--danger); }
.bd-total { flex: 0 0 auto; font-size: 10.5px; color: var(--gray-400); background: var(--gray-100); border-radius: 6px; padding: 2px 7px; }

.qa-queries { border-radius: var(--radius-md); padding: 18px; }
.qa-queries .method-toggle { margin-top: 0; }

.qa-item { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 10px; }
.qa-item-q, .qa-item-r { display: flex; gap: 10px; align-items: flex-start; }
.qa-item-r { padding-top: 8px; border-top: 1px dashed var(--gray-200); }
.qa-tag { flex-shrink: 0; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; border-radius: 6px; padding: 3px 8px; margin-top: 1px; }
.qa-tag--q { background: var(--primary-50); color: var(--primary); }
.qa-tag--r { background: var(--gray-100); color: var(--gray-400); }
.qa-pregunta { font-size: 13px; font-weight: 600; color: var(--gray-900); line-height: 1.5; white-space: pre-wrap; margin: 0; }
.qa-resultado { flex: 1; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.qa-pos { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; }
.qa-pos.ok { color: var(--success); }
.qa-pos.no { color: var(--danger); }
.qa-sim { font-family: monospace; font-size: 12px; font-weight: 700; }
.qa-sim.high { color: var(--success); }
.qa-sim.mid { color: var(--warning); }
.qa-sim.low { color: var(--danger); }
.qa-respuesta { flex: 1; font-size: 12px; color: var(--gray-500); line-height: 1.55; white-space: pre-wrap; margin: 0; }
.qa-meta-doc { width: 100%; font-size: 11px; color: var(--gray-400); margin-top: 2px; }

.qa-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; }
.qa-doc-card { display: flex; flex-direction: column; overflow: hidden; border-radius: var(--radius-md); }
.qa-doc-head { padding: 16px 18px; border-bottom: 1px solid var(--gray-200); }
.qa-doc-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
.qa-doc-titulo { font-size: 14.5px; font-weight: 700; color: var(--gray-900); line-height: 1.35; margin-bottom: 12px; }
.qa-doc-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.qa-doc-actions .mi-btn:last-child { margin-left: auto; }
.qa-doc-body { padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 12px; }

.qa-badge { display: inline-flex; align-items: center; gap: 6px; min-width: 74px; justify-content: center; padding: 4px 12px; border-radius: 999px; font-family: monospace; font-size: 12px; font-weight: 700; }
.qa-badge--high { background: rgba(16,185,129,.12); color: var(--success); }
.qa-badge--mid { background: rgba(245,158,11,.12); color: var(--warning); }
.qa-badge--low { background: rgba(239,68,68,.12); color: var(--danger); }
.qa-badge--none { background: var(--gray-100); color: var(--gray-400); }
.qa-badge--eval { background: var(--primary-50); color: var(--primary); font-family: inherit; font-weight: 600; }

.queries-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; max-height: 500px; overflow-y: auto; }

.qa-empty-icon { width: 56px; height: 56px; margin: 0 auto 14px; border-radius: 16px; display: grid; place-items: center; background: var(--primary-50); color: var(--primary); }

.mi-card { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--radius-md); }

.fuentes-enter-active, .fuentes-leave-active { transition: all 0.25s ease; }
.fuentes-enter-from, .fuentes-leave-to { opacity: 0; transform: translateY(-8px); }

@media (max-width: 900px) { .qa-summary, .qa-breakdown { grid-template-columns: 1fr; } }
@media (max-width: 700px) { .qa-grid { grid-template-columns: 1fr; } .qa-doc-actions .mi-btn:last-child { margin-left: 0; } }
</style>
