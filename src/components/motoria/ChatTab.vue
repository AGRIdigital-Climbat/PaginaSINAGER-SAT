<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { chatStream } from '../../api/motoria'
import { useTipos } from '../../composables/useTipos'
import { renderMd, ahora, pct, copyToClipboard } from '../../utils/motoria'
import AppIcon from './AppIcon.vue'

const { activos, loadTipos, claseDe } = useTipos()

const SUGERENCIAS = [
  'Leyes de residuos solidos',
  'Requisitos ordenanzas municipales',
  'Derechos de funcionarios publicos',
  'Normativa proteccion civil'
]

const mensajes = ref<any[]>([])
const input = ref('')
const tipoFilter = ref('')
const enviando = ref(false)
const avisoLento = ref(false)
const ta = ref<HTMLTextAreaElement>()
const chatScroll = ref<HTMLDivElement>()
let ctrl: AbortController | null = null
let avisoTimer: ReturnType<typeof setTimeout> | null = null

const CHAT_VERSION = 2
const CHAT_KEY = 'motoria_chat_history'

function guardarHistorial() {
  const data = mensajes.value.map(m => ({
    rol: m.rol,
    texto: m.texto,
    fuentes: m.fuentes,
    tiempo: m.tiempo,
    transcrito: m.transcrito,
    error: m.error,
    errorNota: m.errorNota || ''
  }))
  try { localStorage.setItem(CHAT_KEY, JSON.stringify({ _v: CHAT_VERSION, msgs: data })) } catch {}
}

function notaInterrumpido(texto: string) {
  mensajes.value.push({
    rol: 'assistant', texto,
    fuentes: [], fuentesAbiertas: false,
    tiempo: ahora(), loading: false,
    transcrito: '', error: false, errorNota: '',
    copiado: false, interrumpido: true
  })
}

function cargarHistorial(): boolean {
  try {
    const raw = localStorage.getItem(CHAT_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw)
    if (parsed._v !== CHAT_VERSION) {
      localStorage.removeItem(CHAT_KEY)
      return false
    }
    const data = parsed.msgs
    if (!Array.isArray(data) || data.length === 0) return false
    mensajes.value = data.map((m: any) => ({
      ...m,
      fuentesAbiertas: false,
      loading: false,
      copiado: false,
      texto: m.texto || ''
    }))
    const last = mensajes.value[mensajes.value.length - 1]
    if (last && last.rol === 'user') {
      notaInterrumpido('Tu pregunta anterior quedó sin respuesta porque se cerró el panel o se recargó la página. Vuelve a enviarla si la necesitas.')
    } else if (last && last.rol === 'assistant' && !last.texto && !(last.fuentes?.length) && !last.interrumpido) {
      mensajes.value.pop()
      notaInterrumpido('La respuesta anterior se interrumpió antes de llegar. Vuelve a enviar tu pregunta si la necesitas.')
    }
    guardarHistorial()
    return true
  } catch { return false }
}

function nuevoMensaje(rol: string, texto: string, opts: any = {}) {
  mensajes.value.push({
    rol, texto,
    fuentes: opts.fuentes || [],
    fuentesAbiertas: false,
    tiempo: opts.tiempo || ahora(),
    loading: opts.loading || false,
    transcrito: opts.transcrito || '',
    error: opts.error || false,
    copiado: false
  })
  guardarHistorial()
}

onMounted(async () => {
  const restored = cargarHistorial()
  if (!restored) {
    nuevoMensaje('assistant', 'Hola, soy tu asistente. Estoy aqui para orientarte con la normativa cargada en la biblioteca.', { tiempo: '' })
  }
  await loadTipos()
  scrollAbajo()
})

onUnmounted(() => {
  ctrl?.abort()
  if (avisoTimer) clearTimeout(avisoTimer)
})

function usarSugerencia(s: string) { input.value = s; enviar() }

function onCitaClick(e: Event, msg: any) {
  const target = e.target as HTMLElement
  if (!target.classList.contains('cita-chip')) return
  const num = parseInt(target.dataset.fuente || '0')
  if (!num || !msg.fuentes.length) return
  if (!msg.fuentesAbiertas) msg.fuentesAbiertas = true
  nextTick(() => {
    const msgEl = (target.closest('.message') as HTMLElement)
    if (!msgEl) return
    const fuenteEl = msgEl.querySelector(`[data-fuente-index="${num}"]`) as HTMLElement
    if (fuenteEl) fuenteEl.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

function ajustarAlto() {
  if (!ta.value) return
  ta.value.style.height = 'auto'
  ta.value.style.height = Math.min(ta.value.scrollHeight, 140) + 'px'
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() }
}

async function enviar() {
  const pregunta = input.value.trim()
  if (!pregunta || enviando.value) return

  enviando.value = true
  avisoLento.value = false
  if (avisoTimer) clearTimeout(avisoTimer)
  // Solo se descarta el mensaje de bienvenida, nunca el historial restaurado
  if (mensajes.value.length === 1 && mensajes.value[0].rol === 'assistant' && !mensajes.value[0].tiempo) {
    mensajes.value = []
  }

  nuevoMensaje('user', pregunta)
  input.value = ''
  ajustarAlto()
  scrollAbajo()

  const idx = mensajes.value.push({
    rol: 'assistant', texto: '', fuentes: [], loading: true, tiempo: ahora(), error: false
  }) - 1

  avisoTimer = setTimeout(() => { if (enviando.value) avisoLento.value = true }, 20000)

  const body: any = { pregunta, limite: 10 }
  if (tipoFilter.value) body.tipo_id = parseInt(tipoFilter.value)

  ctrl?.abort()
  ctrl = new AbortController()

  await chatStream(body,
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
        // Se conserva el texto parcial y se avisa del corte
        m.loading = false
        m.error = true
        m.errorNota = err
      } else {
        mensajes.value[idx] = { rol: 'assistant', texto: err, fuentes: [], loading: false, tiempo: ahora(), error: true }
      }
      enviando.value = false
      avisoLento.value = false
      if (avisoTimer) clearTimeout(avisoTimer)
      guardarHistorial()
    },
    ctrl.signal
  )
}

async function copiar(m: any) {
  try { await copyToClipboard(m.texto); m.copiado = true; setTimeout(() => m.copiado = false, 1600) } catch {}
}

function scrollAbajo() {
  nextTick(() => { if (chatScroll.value) chatScroll.value.scrollTop = chatScroll.value.scrollHeight })
}

watch(mensajes, scrollAbajo, { deep: true })

const muestraSugerencias = computed(() => mensajes.value.length === 1)
</script>

<template>
  <div class="chat-wrap">
    <header class="chat-header">
      <div class="chat-filter">
        <label for="tipoFilter">Norma:</label>
        <select id="tipoFilter" v-model="tipoFilter" class="form-control filter-select">
          <option value="">Todas las normas</option>
          <option v-for="t in activos" :key="t.id" :value="t.id">{{ t.prioridad }} . {{ t.nombre }}</option>
        </select>
      </div>
    </header>

    <div class="chat-scroll" ref="chatScroll">
      <div class="chat-messages">
        <TransitionGroup name="msg">
          <div v-for="(m, i) in mensajes" :key="m.tiempo + i" class="message" :class="[m.rol, { 'message--error': m.error }]">
            <div v-if="m.rol === 'assistant'" class="msg-avatar"><AppIcon name="bot" :size="16" /></div>

            <div class="msg-body">
              <div class="msg-meta">
                <span class="msg-author">{{ m.rol === 'user' ? 'Usted' : 'Asistente' }}</span>
                <span v-if="m.tiempo" class="msg-time">{{ m.tiempo }}</span>
              </div>

              <div v-if="m.loading" class="typing">
                <span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>
                <span class="typing-label">buscando en la normativa...</span>
                <p v-if="avisoLento" class="slow-hint">El modelo está tardando más de lo normal (puede tomar 1–2 minutos). Puedes cerrar el panel; la respuesta seguirá generándose.</p>
              </div>

              <template v-else>
                <div class="msg-text" v-html="renderMd(m.texto)" @click="onCitaClick($event, m)"></div>
                <p v-if="m.errorNota" class="error-nota">{{ m.errorNota }}</p>

                <p v-if="m.transcrito" class="transcript"><em>Transcripcion: {{ m.transcrito }}</em></p>

                <div v-if="m.fuentes.length" class="fuentes">
                  <button class="fuentes-toggle" :class="{ open: m.fuentesAbiertas }" @click="m.fuentesAbiertas = !m.fuentesAbiertas">
                    <span class="ft-left">
                      <span class="app-icon"><AppIcon name="layers" :size="14" /></span>
                      Fuentes ({{ m.fuentes.length }} documentos)
                    </span>
                    <svg class="chevron" :class="{ open: m.fuentesAbiertas }" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                  </button>

                  <Transition name="fuentes">
                    <div v-if="m.fuentesAbiertas" class="fuentes-list">
                      <div v-for="(f, fi) in m.fuentes" :key="fi" class="fuente-item" :data-fuente-index="Number(fi) + 1">
                        <span class="fuente-num">{{ Number(fi) + 1 }}</span>
                        <div class="fuente-info">
                          <span class="badge" :class="claseDe(f.prioridad ?? f.tipo_id)">{{ f.tipo }}</span>
                          <strong>{{ f.titulo }}</strong>
                          <span v-if="f.numerals && f.numerals.length" class="fuente-numeral">
                            ({{ f.numerals.join(', ') }}<span v-if="f.numerals_truncados">...</span>)
                          </span>
                          <span class="fuente-similitud">Relevancia {{ pct(f.similitud) }}</span>
                        </div>
                      </div>
                    </div>
                  </Transition>
                </div>
              </template>

              <button v-if="m.rol === 'assistant' && m.texto && !m.loading" class="copy-btn" title="Copiar respuesta" @click="copiar(m)">
                <span v-if="m.copiado" class="app-icon"><AppIcon name="check" :size="13" /></span>
                <span v-else class="app-icon"><AppIcon name="copy" :size="13" /></span>
                {{ m.copiado ? 'Copiado' : 'Copiar' }}
              </button>
            </div>

            <div v-if="m.rol === 'user'" class="msg-avatar user">U</div>
          </div>
        </TransitionGroup>
      </div>
    </div>

    <div class="chat-footer">
      <Transition name="fuentes">
        <div v-if="muestraSugerencias" class="suggestions">
          <span class="suggestions-label">Que deseas consultar?</span>
          <button v-for="s in SUGERENCIAS" :key="s" class="suggestion-chip" @click="usarSugerencia(s)">{{ s }}</button>
        </div>
      </Transition>

      <div class="chat-input-bubble">
        <textarea ref="ta" v-model="input" rows="1" placeholder="Escribe tu consulta..." @input="ajustarAlto" @keydown="onKeydown"></textarea>
        <button class="chat-send" :disabled="enviando || !input.trim()" title="Enviar" @click="enviar">
          <span v-if="enviando" class="spin"></span>
          <span v-else><AppIcon name="send" :size="18" /></span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chat-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; max-width: 980px; width: 100%; margin: 0 auto; }
.chat-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 8px 14px; border-bottom: 1px solid var(--gray-200); flex-wrap: wrap; }
.chat-title { display: flex; align-items: center; gap: 12px; }
.chat-avatar { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 20px; background: linear-gradient(135deg, var(--primary-50), rgba(201,168,76,.12)); border: 1px solid var(--gray-200); }
.chat-title h3 { font-size: 16.5px; font-weight: 700; color: var(--gray-900); }
.chat-title .sub { font-size: 12px; color: var(--gray-500); }
.chat-filter { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--gray-500); }
.filter-select { width: auto; min-width: 180px; padding: 7px 30px 7px 10px; font-size: 13px; }

.chat-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 8px; }
.chat-messages { display: flex; flex-direction: column; gap: 18px; }
.message { display: flex; gap: 12px; max-width: 92%; }
.message.user { align-self: flex-end; flex-direction: row-reverse; }
.msg-avatar { flex-shrink: 0; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; font-size: 16px; background: var(--gray-50); border: 1px solid var(--gray-200); }
.msg-avatar.user { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); border: none; color: #fff; font-weight: 700; font-size: 13px; }
.msg-body { min-width: 0; background: #fff; border: 1px solid var(--gray-200); border-radius: 4px 16px 16px 16px; padding: 12px 16px; }
.message.user .msg-body { background: linear-gradient(135deg, rgba(99,102,241,.13), rgba(139,92,246,.07)); border-color: rgba(99,102,241,.26); border-radius: 16px 4px 16px 16px; }
.message--error .msg-body { border-color: rgba(248,113,113,.4); }
.msg-meta { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
.msg-author { font-size: 12.5px; font-weight: 700; color: var(--primary); }
.message.user .msg-author { color: #c9a84c; }
.msg-time { font-size: 11px; color: var(--gray-400); }
.msg-text { font-size: 14.5px; line-height: 1.65; word-break: break-word; color: var(--gray-800); }
.msg-text :deep(p) { margin: 8px 0; }
.msg-text :deep(strong) { font-weight: 700; }
.msg-text :deep(em) { font-style: italic; }
.msg-text :deep(ul), .msg-text :deep(ol) { margin: 8px 0; padding-left: 24px; }
.msg-text :deep(li) { margin: 4px 0; }
.msg-text :deep(h1), .msg-text :deep(h2), .msg-text :deep(h3), .msg-text :deep(h4) { margin: 12px 0 6px; font-weight: 700; }
.msg-text :deep(h1) { font-size: 18px; }
.msg-text :deep(h2) { font-size: 16px; }
.msg-text :deep(h3) { font-size: 15px; }
.msg-text :deep(code) { background: var(--gray-100); padding: 2px 6px; border-radius: 4px; font-size: 13px; font-family: monospace; }
.msg-text :deep(blockquote) { border-left: 3px solid var(--primary); margin: 8px 0; padding: 6px 12px; color: var(--gray-500); background: var(--gray-50); border-radius: 0 6px 6px 0; }
.msg-text :deep(a) { color: var(--primary); text-decoration: underline; }
.cita-chip { display: inline-block; background: linear-gradient(135deg, #c9a84c22, #c9a84c33); border: 1px solid #c9a84c; color: #8b6914; font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 10px; margin: 0 2px; vertical-align: baseline; line-height: 1.6; }
.transcript { margin-top: 8px; font-size: 12px; color: var(--gray-500); }

.fuentes { margin-top: 12px; border-top: 1px dashed var(--gray-200); padding-top: 10px; }
.fuentes-toggle { display: flex; align-items: center; justify-content: space-between; width: 100%; font-size: 12.5px; font-weight: 600; color: var(--gray-500); background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 8px; padding: 7px 12px; cursor: pointer; }
.ft-left { display: inline-flex; align-items: center; gap: 8px; }
.fuentes-toggle:hover { color: var(--gray-900); border-color: var(--gray-300); }
.chevron { transition: transform 0.2s ease; }
.chevron.open { transform: rotate(180deg); }
.fuentes-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.fuente-item { display: flex; gap: 10px; align-items: flex-start; background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 10px; padding: 10px 12px; }
.fuente-num { flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%; background: var(--primary-50); color: var(--primary); font-size: 11.5px; font-weight: 700; display: grid; place-items: center; }
.fuente-info { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 13px; min-width: 0; }
.fuente-info strong { color: var(--gray-900); }
.fuente-numeral { color: var(--gray-400); font-size: 12px; }
.fuente-similitud { margin-left: auto; font-size: 11px; color: var(--gray-400); font-family: monospace; }
.copy-btn { margin-top: 10px; font-size: 11.5px; color: var(--gray-400); padding: 4px 10px; border-radius: 7px; background: var(--gray-50); border: 1px solid var(--gray-200); display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
.copy-btn:hover { color: var(--primary); border-color: rgba(99,102,241,.4); }

.typing { display: flex; align-items: center; gap: 4px; padding: 4px 0; }
.typing-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--primary); animation: bounce 1.2s infinite; }
.typing-dot:nth-child(2) { animation-delay: 0.15s; }
.typing-dot:nth-child(3) { animation-delay: 0.3s; }
@keyframes bounce { 0%, 60%, 100% { transform: translateY(0); opacity: .5; } 30% { transform: translateY(-5px); opacity: 1; } }
.typing-label { margin-left: 10px; font-size: 12px; color: var(--gray-400); }
.slow-hint { width: 100%; margin-top: 8px; font-size: 11.5px; color: var(--warning, #d97706); background: rgba(217,119,6,.08); border: 1px solid rgba(217,119,6,.25); border-radius: 8px; padding: 6px 10px; line-height: 1.5; }
.error-nota { margin-top: 8px; font-size: 11.5px; color: var(--danger, #dc2626); background: rgba(220,38,38,.06); border: 1px solid rgba(220,38,38,.2); border-radius: 8px; padding: 6px 10px; line-height: 1.5; }

.chat-footer { padding: 8px 12px 12px; border-top: 1px solid var(--gray-100); background: #fff; flex-shrink: 0; }
.suggestions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }
.suggestions-label { font-size: 12px; color: var(--gray-400); width: 100%; margin-bottom: 2px; }
.suggestion-chip { font-size: 12.5px; color: var(--gray-500); background: #fff; border: 1px solid var(--gray-200); border-radius: 999px; padding: 7px 14px; transition: all 0.15s; cursor: pointer; }
.suggestion-chip:hover { color: var(--primary); border-color: rgba(99,102,241,.5); background: var(--primary-50); }

.chat-input-bubble { display: flex; align-items: flex-end; gap: 6px; background: var(--gray-50); border: 1.5px solid var(--gray-200); border-radius: 22px; padding: 6px 6px 6px 16px; transition: border-color .2s, box-shadow .2s; }
.chat-input-bubble:focus-within { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(99,102,241,.1); background: #fff; }
.chat-input-bubble textarea { flex: 1; border: none; outline: none; background: transparent; resize: none; font-size: 14px; line-height: 1.5; max-height: 120px; padding: 6px 0; font-family: inherit; }
.chat-send { flex-shrink: 0; width: 36px; height: 36px; border-radius: 50%; background: var(--primary); color: #fff; border: none; display: grid; place-items: center; cursor: pointer; transition: transform .15s, opacity .15s; }
.chat-send:hover:not(:disabled) { transform: scale(1.08); }
.chat-send:disabled { opacity: .35; cursor: not-allowed; }

.badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; }
.m-badge--lvl1 { background: #FCE7F3; color: #9D174D; }
.m-badge--lvl2 { background: #FEF3C7; color: #92400E; }
.m-badge--lvl3 { background: #E0E7FF; color: #3730A3; }
.m-badge--lvl4 { background: #DBEAFE; color: #1E40AF; }
.m-badge--lvl5 { background: #D1FAE5; color: #065F46; }
.m-badge--lvl6 { background: var(--gray-100); color: var(--gray-600); }

.msg-enter-active { transition: all 0.3s ease; }
.msg-enter-from { opacity: 0; transform: translateY(14px) scale(0.98); }
.fuentes-enter-active, .fuentes-leave-active { transition: all 0.18s ease; }
.fuentes-enter-from, .fuentes-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
