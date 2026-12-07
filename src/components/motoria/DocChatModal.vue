<script setup lang="ts">
import { ref, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { chatStream, motoriaApi } from '../../api/motoria'
import { renderMd, copyToClipboard } from '../../utils/motoria'
import AppIcon from './AppIcon.vue'

const props = defineProps<{
  show: boolean
  doc?: any
  url?: string
}>()

const emit = defineEmits<{ close: [] }>()

const blobUrl = ref('')
const cargandoPdf = ref(false)
const errorPdf = ref('')

watch(() => [props.show, props.url], async ([show, url]) => {
  if (!show || !url) {
    if (blobUrl.value) { URL.revokeObjectURL(blobUrl.value); blobUrl.value = '' }
    return
  }
  cargandoPdf.value = true
  errorPdf.value = ''
  try {
    const r = await fetch(url as string)
    if (!r.ok) throw new Error('Error ' + r.status)
    const b = await r.blob()
    if (blobUrl.value) URL.revokeObjectURL(blobUrl.value)
    blobUrl.value = URL.createObjectURL(b)
  } catch (e: any) {
    errorPdf.value = 'No se pudo cargar el PDF: ' + (e?.message || '')
  } finally { cargandoPdf.value = false }
})

function onKeydownModal(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.show) {
    e.stopImmediatePropagation()
    emit('close')
  }
}
watch(() => props.show, (v) => {
  if (v) document.addEventListener('keydown', onKeydownModal)
  else document.removeEventListener('keydown', onKeydownModal)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydownModal)
  if (blobUrl.value) URL.revokeObjectURL(blobUrl.value)
})

const mensajes = ref<any[]>([])
const input = ref('')
const enviando = ref(false)
const avisoLento = ref(false)
const ta = ref<HTMLTextAreaElement>()
const chatScroll = ref<HTMLDivElement>()
let ctrl: AbortController | null = null
let avisoTimer: ReturnType<typeof setTimeout> | null = null

const docId = computed(() => props.doc?.id)

const SUGERENCIAS = [
  'Que establece este documento?',
  'Cuales son los requisitos que exige?',
  'Que plazos o procedimientos define?',
  'Resume el contenido principal'
]

const DOCCHAT_VERSION = 1
function claveHistorial() { return 'motoria_docchat_' + (docId.value || 'gral') }

function hhmm() {
  return new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
}

function guardarHistorial() {
  const data = mensajes.value.map(m => ({
    rol: m.rol, texto: m.texto, fuentes: m.fuentes,
    tiempo: m.tiempo, error: m.error || false, errorNota: m.errorNota || ''
  }))
  try { localStorage.setItem(claveHistorial(), JSON.stringify({ _v: DOCCHAT_VERSION, msgs: data })) } catch {}
}

function cargarHistorial() {
  try {
    const raw = localStorage.getItem(claveHistorial())
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed._v !== DOCCHAT_VERSION) {
      localStorage.removeItem(claveHistorial())
      return
    }
    const data = parsed.msgs
    if (Array.isArray(data) && data.length) {
      mensajes.value = data.map((m: any) => ({
        ...m, fuentesAbiertas: false, loading: false, copiado: false, texto: m.texto || ''
      }))
    }
  } catch {}
}

function scrollAbajo() {
  nextTick(() => { if (chatScroll.value) chatScroll.value.scrollTop = chatScroll.value.scrollHeight })
}

function ajustarAlto() {
  if (!ta.value) return
  ta.value.style.height = 'auto'
  ta.value.style.height = Math.min(ta.value.scrollHeight, 120) + 'px'
}

watch(() => props.show, (show) => {
  if (show) {
    mensajes.value = []
    input.value = ''
    cargarHistorial()
    scrollAbajo()
  }
})

function enviar() {
  const pregunta = input.value.trim()
  if (!pregunta || enviando.value || !docId.value) return

  enviando.value = true
  avisoLento.value = false
  if (avisoTimer) clearTimeout(avisoTimer)

  mensajes.value.push({
    rol: 'user', texto: pregunta, fuentes: [], fuentesAbiertas: false,
    tiempo: hhmm(), loading: false, error: false, errorNota: '', copiado: false
  })
  input.value = ''
  ajustarAlto()
  scrollAbajo()

  const idx = mensajes.value.push({
    rol: 'assistant', texto: '', fuentes: [], fuentesAbiertas: false,
    tiempo: hhmm(), loading: true, error: false, errorNota: '', copiado: false
  }) - 1

  avisoTimer = setTimeout(() => { if (enviando.value) avisoLento.value = true }, 20000)

  ctrl?.abort()
  ctrl = new AbortController()

  const body: any = { pregunta, documento_id: docId.value, limite: 10 }

  chatStream(
    body,
    (token: string) => {
      mensajes.value[idx].texto += token
      if (token) {
        mensajes.value[idx].loading = false
        avisoLento.value = false
        if (avisoTimer) clearTimeout(avisoTimer)
      }
      guardarHistorial()
      scrollAbajo()
    },
    (done: any) => {
      mensajes.value[idx].fuentes = done.fuentes || []
      mensajes.value[idx].loading = false
      enviando.value = false
      avisoLento.value = false
      if (avisoTimer) clearTimeout(avisoTimer)
      guardarHistorial()
      scrollAbajo()
    },
    (err: string) => {
      const m = mensajes.value[idx]
      if (m && m.texto) {
        m.loading = false
        m.error = true
        m.errorNota = err
      } else if (m) {
        mensajes.value[idx] = {
          rol: 'assistant', texto: err, fuentes: [], fuentesAbiertas: false,
          tiempo: hhmm(), loading: false, error: true, errorNota: '', copiado: false
        }
      }
      enviando.value = false
      avisoLento.value = false
      if (avisoTimer) clearTimeout(avisoTimer)
      guardarHistorial()
    }
  )
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() }
}

async function copiar(m: any) {
  try { await copyToClipboard(m.texto); m.copiado = true; setTimeout(() => m.copiado = false, 1600) } catch {}
}

function limpiar() {
  mensajes.value = []
  try { localStorage.removeItem(claveHistorial()) } catch {}
}

function descargarUrl() { return motoriaApi.descargarDoc(props.doc?.id) }
</script>

<template>
  <Transition name="modal">
    <div v-if="show" class="mi-overlay" @click.self="emit('close')">
      <div class="mi-modal-split">
        <header class="mi-split-head">
          <div class="mi-split-head-left">
            <div class="mi-split-head-icon"><AppIcon name="scale" :size="20" /></div>
            <div>
              <h3 class="mi-split-title">{{ doc ? doc.titulo : 'Documento' }}</h3>
              <p class="mi-split-sub">
                <span v-if="doc?.tipo_nombre" class="mi-badge-split">{{ doc.tipo_nombre }}</span>
                Consulte este documento mientras ve el PDF
              </p>
            </div>
          </div>
          <div class="mi-split-head-right">
            <a v-if="doc" class="mi-dl-btn" :href="descargarUrl()" download target="_blank" rel="noopener">
              <AppIcon name="download" :size="14" /> Descargar
            </a>
            <button class="mi-split-close" title="Cerrar" @click="emit('close')">
              <AppIcon name="x" :size="18" />
            </button>
          </div>
        </header>

        <div class="mi-split-body">
          <div class="mi-pdf-col">
            <div v-if="cargandoPdf" class="mi-col-state"><div class="mi-spin"></div> Cargando PDF...</div>
            <div v-else-if="errorPdf" class="mi-col-state mi-col-error">{{ errorPdf }}</div>
            <iframe v-else-if="blobUrl" :src="blobUrl" class="mi-pdf-frame" title="PDF"></iframe>
            <div v-else class="mi-col-state">No se pudo cargar el documento</div>
          </div>

          <aside class="mi-chat-col">
            <div class="mi-chat-hint">
              <AppIcon name="send" :size="14" />
              <span>Pregunte sobre<strong> {{ doc ? doc.titulo : 'este documento' }}</strong></span>
              <button class="mi-hint-clear" title="Limpiar" @click="limpiar"><AppIcon name="trash" :size="13" /></button>
            </div>

            <div class="mi-chat-scroll" ref="chatScroll">
              <div class="mi-chat-msgs">
                <TransitionGroup name="msg">
                  <div v-for="(m, i) in mensajes" :key="m.tiempo + i" class="mi-msg" :class="[m.rol, { 'mi-msg-err': m.error }]">
                    <div class="mi-msg-body">
                      <div class="mi-msg-meta">
                        <span class="mi-msg-author">{{ m.rol === 'user' ? 'Usted' : 'Asistente' }}</span>
                        <span class="mi-msg-time">{{ m.tiempo }}</span>
                      </div>
                      <div v-if="m.loading" class="mi-typing">
                        <span class="mi-dot"></span><span class="mi-dot"></span><span class="mi-dot"></span>
                        <span class="mi-typing-lbl">buscando en el documento...</span>
                        <p v-if="avisoLento" class="mi-slow">Puede seguir esperando; la respuesta continuara generandose.</p>
                      </div>
                      <template v-else>
                        <div class="mi-msg-text" v-html="renderMd(m.texto)"></div>
                        <p v-if="m.errorNota" class="mi-msg-errnote">{{ m.errorNota }}</p>
                        <div v-if="m.fuentes && m.fuentes.length" class="mi-fuentes">
                          <button class="mi-fuentes-btn" :class="{ open: m.fuentesAbiertas }" @click="m.fuentesAbiertas = !m.fuentesAbiertas">
                            <span class="mi-ft-l"><AppIcon name="layers" :size="13" /> Fuentes ({{ m.fuentes.length }})</span>
                            <svg class="mi-chv" :class="{ open: m.fuentesAbiertas }" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                          </button>
                          <Transition name="fades">
                            <div v-if="m.fuentesAbiertas" class="mi-fuentes-list">
                              <div v-for="(f, fi) in m.fuentes" :key="fi" class="mi-fuente">
                                <span class="mi-fuente-n">{{ Number(fi) + 1 }}</span>
                                <div class="mi-fuente-info">
                                  <span class="mi-badge-split">{{ f.tipo }}</span>
                                  <strong>{{ f.titulo }}</strong>
                                  <span v-if="f.numerals && f.numerals.length" class="mi-fuente-num">({{ f.numerals.join(', ') }})</span>
                                </div>
                              </div>
                            </div>
                          </Transition>
                        </div>
                        <button v-if="m.rol === 'assistant' && m.texto && !m.loading" class="mi-copy" title="Copiar" @click="copiar(m)">
                          <span v-if="m.copiado"><AppIcon name="check" :size="12" /> Copiado</span>
                          <span v-else><AppIcon name="copy" :size="12" /> Copiar</span>
                        </button>
                      </template>
                    </div>
                  </div>
                </TransitionGroup>
              </div>
            </div>

            <div v-if="mensajes.filter(m => m.rol === 'user').length === 0 && !enviando" class="mi-sugerencias">
              <span class="mi-sug-label">Ideas para consultar</span>
              <button v-for="s in SUGERENCIAS" :key="s" class="mi-sug-chip" @click="input = s; enviar()">{{ s }}</button>
            </div>

            <footer class="mi-chat-foot">
              <div class="mi-input-bubble">
                <textarea ref="ta" v-model="input" rows="1" placeholder="Escribe tu consulta..." @input="ajustarAlto" @keydown="onKeydown"></textarea>
                <button class="mi-send-circle" :disabled="enviando || !input.trim()" title="Enviar" @click="enviar">
                  <span v-if="enviando" class="mi-spin-w"></span>
                  <span v-else><AppIcon name="send" :size="17" /></span>
                </button>
              </div>
            </footer>
          </aside>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-enter-active, .modal-leave-active { transition: opacity .2s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }

.mi-overlay {
  position: fixed; inset: 0; z-index: 1000;
  background: rgba(15,23,42,.5); backdrop-filter: blur(2px);
  display: grid; place-items: center; padding: 20px;
}
.mi-modal-split {
  width: min(1160px, calc(100vw - 40px)); height: 94vh;
  background: #fff; border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0,0,0,.25);
  display: flex; flex-direction: column; overflow: hidden;
}
.mi-split-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 14px 20px; border-bottom: 1px solid var(--gray-200); flex-shrink: 0;
}
.mi-split-head-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
.mi-split-head-icon {
  width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; flex-shrink: 0;
  background: linear-gradient(135deg, var(--primary-50), rgba(201,168,76,.12));
  border: 1px solid var(--gray-200); color: var(--primary);
}
.mi-split-title {
  font-size: 15px; font-weight: 700; color: var(--gray-900);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 55vw;
}
.mi-split-sub { font-size: 12px; color: var(--gray-500); margin-top: 2px; display: flex; align-items: center; gap: 8px; }
.mi-split-head-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.mi-dl-btn {
  display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600;
  color: var(--gray-600); border: 1px solid var(--gray-200); border-radius: 8px;
  padding: 7px 12px; text-decoration: none; transition: all .15s;
}
.mi-dl-btn:hover { color: var(--primary); border-color: rgba(99,102,241,.4); background: var(--primary-50); }
.mi-split-close {
  width: 32px; height: 32px; border: none; border-radius: 8px; display: grid; place-items: center;
  cursor: pointer; background: var(--gray-100); color: var(--gray-500); transition: all .15s;
}
.mi-split-close:hover { background: var(--gray-200); color: var(--gray-900); }

.mi-split-body { flex: 1; min-height: 0; display: flex; }

.mi-pdf-col { flex: 1.35; min-width: 0; display: flex; flex-direction: column; border-right: 1px solid var(--gray-200); }
.mi-pdf-frame { flex: 1; width: 100%; border: 0; background: var(--gray-100); }
.mi-col-state { flex: 1; display: flex; align-items: center; justify-content: center; gap: 12px; color: var(--gray-400); font-size: 13px; }
.mi-col-error { color: var(--danger); }

.mi-chat-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.mi-chat-hint {
  display: flex; align-items: center; gap: 8px; padding: 12px 16px;
  font-size: 12.5px; color: var(--gray-500); background: var(--primary-50);
  border-bottom: 1px solid var(--gray-200);
}
.mi-chat-hint strong { color: var(--gray-800); }
.mi-hint-clear {
  margin-left: auto; width: 26px; height: 26px; border: none; border-radius: 6px;
  display: grid; place-items: center; cursor: pointer; background: transparent; color: var(--gray-400);
}
.mi-hint-clear:hover { background: var(--gray-200); color: var(--danger); }

.mi-chat-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 14px; }
.mi-chat-msgs { display: flex; flex-direction: column; gap: 12px; }
.mi-msg { display: flex; }
.mi-msg.user { justify-content: flex-end; }
.mi-msg-body {
  max-width: 92%; min-width: 0; background: #fff; border: 1px solid var(--gray-200);
  border-radius: 14px; padding: 10px 14px; box-shadow: 0 1px 2px rgba(15,23,42,.04);
}
.mi-msg.user .mi-msg-body {
  background: linear-gradient(135deg, rgba(99,102,241,.12), rgba(139,92,246,.06));
  border-color: rgba(99,102,241,.25);
}
.mi-msg-err .mi-msg-body { border-color: rgba(239,68,68,.4); }
.mi-msg-meta { display: flex; align-items: baseline; gap: 8px; margin-bottom: 4px; }
.mi-msg-author { font-size: 11.5px; font-weight: 700; color: var(--primary); }
.mi-msg.user .mi-msg-author { color: #c9a84c; }
.mi-msg-time { font-size: 10.5px; color: var(--gray-400); }
.mi-msg-text { font-size: 13px; line-height: 1.6; color: var(--gray-800); word-break: break-word; }
.mi-msg-text :deep(p) { margin: 6px 0; }
.mi-msg-text :deep(ul) { margin: 6px 0; padding-left: 20px; }
.mi-msg-text :deep(strong) { font-weight: 700; }
.mi-msg-errnote { margin-top: 6px; font-size: 11px; color: var(--danger); background: rgba(239,68,68,.06); border-radius: 8px; padding: 5px 10px; }

.mi-typing { display: flex; align-items: center; gap: 4px; padding: 4px 0; }
.mi-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--primary); animation: bounce 1.2s infinite; }
.mi-dot:nth-child(2) { animation-delay: .15s; }
.mi-dot:nth-child(3) { animation-delay: .3s; }
@keyframes bounce { 0%,60%,100% { transform: translateY(0); opacity:.5; } 30% { transform: translateY(-4px); opacity:1; } }
.mi-typing-lbl { margin-left: 8px; font-size: 11.5px; color: var(--gray-400); }
.mi-slow { width: 100%; font-size: 11px; color: var(--warning, #d97706); background: rgba(217,119,6,.07); border-radius: 8px; padding: 5px 9px; margin-top: 5px; }

.mi-fuentes { margin-top: 8px; border-top: 1px dashed var(--gray-200); padding-top: 6px; }
.mi-fuentes-btn {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  font-size: 11.5px; font-weight: 600; color: var(--gray-500); background: var(--gray-50);
  border: 1px solid var(--gray-200); border-radius: 8px; padding: 5px 10px; cursor: pointer;
}
.mi-ft-l { display: inline-flex; align-items: center; gap: 6px; }
.mi-chv { transition: transform .2s; }
.mi-chv.open { transform: rotate(180deg); }
.mi-fuentes-list { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
.mi-fuente { display: flex; gap: 8px; align-items: flex-start; background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 8px; padding: 7px 10px; }
.mi-fuente-n { flex-shrink: 0; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 10px; font-weight: 700; background: var(--primary-50); color: var(--primary); }
.mi-fuente-info { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 11.5px; min-width: 0; }
.mi-fuente-info strong { color: var(--gray-900); }
.mi-fuente-num { color: var(--gray-400); font-size: 10.5px; }
.mi-badge-split { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; background: var(--primary-50); color: var(--primary); }
.mi-copy {
  margin-top: 6px; font-size: 11px; color: var(--gray-400); padding: 3px 8px; border-radius: 6px;
  background: var(--gray-50); border: 1px solid var(--gray-200); display: inline-flex; align-items: center; gap: 5px; cursor: pointer;
}
.mi-copy:hover { color: var(--primary); border-color: rgba(99,102,241,.4); }

.mi-sugerencias { padding: 8px 14px 0; }
.mi-sug-label { font-size: 11px; color: var(--gray-400); display: block; margin-bottom: 5px; }
.mi-sug-chip {
  font-size: 11.5px; color: var(--gray-500); background: #fff; border: 1px solid var(--gray-200);
  border-radius: 999px; padding: 5px 11px; margin: 0 5px 5px 0; cursor: pointer; transition: all .15s;
}
.mi-sug-chip:hover { color: var(--primary); border-color: rgba(99,102,241,.4); background: var(--primary-50); }

.mi-chat-foot { padding: 8px 14px 12px; border-top: 1px solid var(--gray-100); flex-shrink: 0; }
.mi-input-bubble {
  display: flex; align-items: flex-end; gap: 6px; background: var(--gray-50); border: 1.5px solid var(--gray-200);
  border-radius: 22px; padding: 6px 6px 6px 16px; transition: border-color .2s, box-shadow .2s;
}
.mi-input-bubble:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(99,102,241,.1); background: #fff; }
.mi-input-bubble textarea {
  flex: 1; border: none; outline: none; resize: none; font-family: inherit; font-size: 14px;
  line-height: 1.5; max-height: 120px; padding: 6px 0; background: transparent; color: var(--gray-800);
}
.mi-send-circle {
  flex-shrink: 0; width: 36px; height: 36px; border: none; border-radius: 50%;
  display: grid; place-items: center; cursor: pointer;
  background: var(--primary); color: #fff;
  transition: transform .15s, opacity .15s;
}
.mi-send-circle:hover:not(:disabled) { transform: scale(1.08); }
.mi-send-circle:disabled { opacity: .35; cursor: not-allowed; }
.mi-spin-w {
  width: 14px; height: 14px; border: 2px solid rgba(255,255,255,.35);
  border-top-color: #fff; border-radius: 50%; display: inline-block; animation: rot .6s linear infinite;
}
.mi-spin {
  width: 14px; height: 14px; border: 2px solid var(--gray-300);
  border-top-color: var(--primary); border-radius: 50%; display: inline-block; animation: rot .6s linear infinite;
}
@keyframes rot { to { transform: rotate(360deg); } }

.msg-enter-active { transition: all .25s ease; }
.msg-enter-from { opacity: 0; transform: translateY(10px); }
.fades-enter-active, .fades-leave-active { transition: all .18s ease; }
.fades-enter-from, .fades-leave-to { opacity: 0; transform: translateY(-4px); }

@media (max-width: 860px) {
  .mi-split-body { flex-direction: column; }
  .mi-pdf-col { flex: none; height: 40vh; border-right: none; border-bottom: 1px solid var(--gray-200); }
}
</style>
