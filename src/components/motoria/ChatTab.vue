<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { chatStream, motoriaApi } from '../../api/motoria'
import { useTipos } from '../../composables/useTipos'
import { renderMd, ahora, pct, copyToClipboard } from '../../utils/motoria'
import AppIcon from './AppIcon.vue'
import DocChatModal from './DocChatModal.vue'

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

const inicialUsuario = computed(() => {
  try {
    const raw = localStorage.getItem('rea_user')
    const u = raw ? JSON.parse(raw) : null
    const nombre = String(u?.nombre || u?.nombreCompleto || u?.usuario || '').trim()
    return (nombre[0] || 'U').toUpperCase()
  } catch { return 'U' }
})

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
    nuevoMensaje('assistant', 'Hola. Soy el asistente de SINAGER-SAT. Puedo orientarte con la normativa y los documentos cargados en la biblioteca. ¿Qué necesitas consultar?', { tiempo: '' })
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

const docModal = ref<{ show: boolean; doc: any; url: string }>({ show: false, doc: null, url: '' })

function docIdDeFuente(f: any): number | null {
  const v = f?.documento_id ?? f?.id_documento ?? f?.documentoId ?? f?.doc_id ?? f?.id ?? f?.documento?.id
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
}

function abrirFuente(f: any) {
  const id = docIdDeFuente(f)
  if (!id) return
  docModal.value = {
    show: true,
    doc: {
      id,
      titulo: f?.titulo || f?.nombre || f?.nombre_documento || 'Documento',
      tipo_nombre: f?.tipo || f?.tipo_nombre || ''
    },
    url: motoriaApi.descargarDoc(id)
  }
}

function cerrarDocModal() {
  docModal.value = { show: false, doc: null, url: '' }
}



function scrollAbajo() {
  nextTick(() => { if (chatScroll.value) chatScroll.value.scrollTop = chatScroll.value.scrollHeight })
}

watch(mensajes, scrollAbajo, { deep: true })

const muestraSugerencias = computed(() => mensajes.value.length === 1)
</script>

<template>
  <div class="chat-wrap">
    <div class="chat-topbar">
      <label class="filter-label" for="tipoFilter">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
        Filtrar
      </label>
      <select id="tipoFilter" v-model="tipoFilter" class="filter-select">
        <option value="">Todas las normas</option>
        <option v-for="t in activos" :key="t.id" :value="t.id">{{ t.prioridad }} . {{ t.nombre }}</option>
      </select>
    </div>

    <div class="chat-scroll" ref="chatScroll">
      <div class="chat-messages">
        <TransitionGroup name="msg">
          <div v-for="(m, i) in mensajes" :key="m.tiempo + i" class="message" :class="[m.rol, { 'message--error': m.error }]">
            <div v-if="m.rol === 'assistant'" class="msg-avatar bot" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>
              </svg>
            </div>

            <div class="msg-body">
              <div class="msg-meta">
                <span class="msg-author">{{ m.rol === 'user' ? 'Tú' : 'Asistente' }}</span>
                <span v-if="m.tiempo" class="msg-time">{{ m.tiempo }}</span>
              </div>

              <div v-if="m.loading" class="typing">
                <span class="typing-dots"><span></span><span></span><span></span></span>
                <span class="typing-label">Consultando la normativa…</span>
                <p v-if="avisoLento" class="slow-hint">Está tardando más de lo normal. Puedes cerrar el panel: la respuesta seguirá generándose.</p>
              </div>

              <template v-else>
                <div class="msg-text" v-html="renderMd(m.texto)" @click="onCitaClick($event, m)"></div>
                <p v-if="m.errorNota" class="error-nota">{{ m.errorNota }}</p>
                <p v-if="m.transcrito" class="transcript"><em>Transcripción: {{ m.transcrito }}</em></p>

                <div v-if="m.fuentes.length" class="fuentes">
                  <button class="fuentes-toggle" :class="{ open: m.fuentesAbiertas }" @click="m.fuentesAbiertas = !m.fuentesAbiertas">
                    <span class="ft-left">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>
                      Fuentes ({{ m.fuentes.length }})
                    </span>
                    <svg class="chevron" :class="{ open: m.fuentesAbiertas }" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 9 6 6 6-6"/></svg>
                  </button>

                  <Transition name="fuentes">
                    <div v-if="m.fuentesAbiertas" class="fuentes-list">
                      <component
                        :is="docIdDeFuente(f) ? 'button' : 'div'"
                        v-for="(f, fi) in m.fuentes"
                        :key="fi"
                        class="fuente-item"
                        :class="{ 'fuente-item--link': !!docIdDeFuente(f) }"
                        :data-fuente-index="Number(fi) + 1"
                        :type="docIdDeFuente(f) ? 'button' : undefined"
                        :title="docIdDeFuente(f) ? 'Abrir documento' : undefined"
                        @click="docIdDeFuente(f) && abrirFuente(f)"
                      >
                        <span class="fuente-num">{{ Number(fi) + 1 }}</span>
                        <div class="fuente-info">
                          <span class="badge" :class="claseDe(f.prioridad ?? f.tipo_id)">{{ f.tipo }}</span>
                          <strong class="fuente-titulo">{{ f.titulo }}</strong>
                          <span v-if="f.numerals && f.numerals.length" class="fuente-numeral">
                            ({{ f.numerals.join(', ') }}<span v-if="f.numerals_truncados">…</span>)
                          </span>
                          <span class="fuente-similitud">Relevancia {{ pct(f.similitud) }}</span>
                        </div>
                        <span v-if="docIdDeFuente(f)" class="fuente-open" aria-hidden="true">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        </span>
                      </component>
                    </div>
                  </Transition>
                </div>
              </template>

              <button v-if="m.texto && !m.loading" class="copy-btn" :class="{ 'copy-btn-user': m.rol === 'user' }" type="button" :title="m.rol === 'user' ? 'Copiar mensaje' : 'Copiar respuesta'" @click="copiar(m)">
                <AppIcon :name="m.copiado ? 'check' : 'copy'" :size="13" />
                {{ m.copiado ? 'Copiado' : 'Copiar' }}
              </button>
            </div>

            <div v-if="m.rol === 'user'" class="msg-avatar user" aria-hidden="true">{{ inicialUsuario }}</div>
          </div>
        </TransitionGroup>
      </div>
    </div>

    <div class="chat-footer">
      <Transition name="fuentes">
        <div v-if="muestraSugerencias" class="suggestions">
          <span class="suggestions-label">Sugerencias rápidas</span>
          <div class="suggestions-chips">
            <button v-for="s in SUGERENCIAS" :key="s" type="button" class="suggestion-chip" @click="usarSugerencia(s)">{{ s }}</button>
          </div>
        </div>
      </Transition>

      <div class="composer">
        <textarea ref="ta" v-model="input" rows="1" placeholder="Escribe tu consulta…" @input="ajustarAlto" @keydown="onKeydown"></textarea>
        <button class="send-btn" :disabled="enviando || !input.trim()" title="Enviar" aria-label="Enviar consulta" @click="enviar">
          <span v-if="enviando" class="spin"></span>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>
          </svg>
        </button>
      </div>
      <p class="composer-hint">Enter para enviar · Shift + Enter para salto de línea</p>
    </div>

    <Teleport to="body">
      <DocChatModal :show="docModal.show" :doc="docModal.doc" :url="docModal.url" @close="cerrarDocModal" />
    </Teleport>
  </div>
</template>

<style scoped>
.chat-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #F8FAFC; }

.chat-topbar {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 14px; border-bottom: 1px solid #E5E7EB; background: #fff; flex-shrink: 0;
}
.filter-label { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 700; color: #64748B; white-space: nowrap; }
.filter-select {
  flex: 1; min-width: 0; padding: 7px 10px; font-size: 12.5px; color: #334155;
  border: 1px solid #E2E8F0; border-radius: 8px; background: #F8FAFC; font-family: inherit;
}
.filter-select:focus { outline: 2px solid #BFDBFE; outline-offset: 1px; border-color: #93C5FD; }

.chat-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 14px; }
.chat-messages { display: flex; flex-direction: column; gap: 14px; }

.message { display: flex; gap: 10px; max-width: 94%; }
.message.user { align-self: flex-end; flex-direction: row-reverse; }
.msg-avatar {
  flex-shrink: 0; width: 32px; height: 32px; border-radius: 10px;
  display: grid; place-items: center; font-size: 12px; font-weight: 800;
}
.msg-avatar.bot { background: #EFF6FF; color: var(--primary, #1A365D); border: 1px solid #DBEAFE; }
.msg-avatar.user { background: var(--primary, #1A365D); color: #fff; border-radius: 10px; }

.msg-body {
  min-width: 0; background: #FFFFFF; border: 1px solid #E5E7EB;
  border-radius: 4px 14px 14px 14px; padding: 10px 14px;
  box-shadow: 0 1px 2px rgba(15,23,42,.03);
}
.message.user .msg-body {
  background: #EFF6FF; border-color: #BFDBFE; border-radius: 14px 4px 14px 14px;
}
.message--error .msg-body { border-color: #FECACA; background: #FFF7F7; }
.msg-meta { display: flex; align-items: baseline; gap: 8px; margin-bottom: 5px; }
.msg-author { font-size: 11.5px; font-weight: 800; color: var(--primary, #1A365D); letter-spacing: .01em; }
.message.user .msg-author { color: #1D4ED8; }
.msg-time { font-size: 10.5px; color: #94A3B8; }

.msg-text { font-size: 13.8px; line-height: 1.65; word-break: break-word; color: #334155; }
.msg-text :deep(p) { margin: 6px 0; }
.msg-text :deep(p:first-child) { margin-top: 0; }
.msg-text :deep(p:last-child) { margin-bottom: 0; }
.msg-text :deep(strong) { font-weight: 700; color: #1E293B; }
.msg-text :deep(ul), .msg-text :deep(ol) { margin: 8px 0; padding-left: 20px; }
.msg-text :deep(li) { margin: 4px 0; }
.msg-text :deep(h1), .msg-text :deep(h2), .msg-text :deep(h3) { margin: 10px 0 6px; font-weight: 700; color: #1E293B; }
.msg-text :deep(code) { background: #F1F5F9; padding: 1px 5px; border-radius: 4px; font-size: 12px; font-family: ui-monospace, monospace; }
.msg-text :deep(blockquote) { border-left: 3px solid #93C5FD; margin: 8px 0; padding: 6px 10px; color: #475569; background: #F8FAFC; border-radius: 0 6px 6px 0; }
.msg-text :deep(a) { color: #2563EB; text-decoration: underline; }
.cita-chip { display: inline-block; background: #EFF6FF; border: 1px solid #BFDBFE; color: #1D4ED8; font-size: 10.5px; font-weight: 700; padding: 1px 7px; border-radius: 10px; margin: 0 2px; vertical-align: baseline; line-height: 1.6; cursor: pointer; }
.transcript { margin-top: 8px; font-size: 12px; color: #64748B; }

/* Fuentes */
.fuentes { margin-top: 10px; border-top: 1px dashed #E2E8F0; padding-top: 10px; }
.fuentes-toggle {
  display: flex; align-items: center; justify-content: space-between; width: 100%;
  font-size: 12px; font-weight: 700; color: #475569; background: #F8FAFC;
  border: 1px solid #E2E8F0; border-radius: 8px; padding: 7px 10px; cursor: pointer; font-family: inherit;
}
.ft-left { display: inline-flex; align-items: center; gap: 8px; }
.fuentes-toggle:hover { color: var(--primary, #1A365D); border-color: #CBD5E1; background: #F1F5F9; }
.chevron { transition: transform .2s ease; color: #64748B; }
.chevron.open { transform: rotate(180deg); }
.fuentes-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.fuente-item { display: flex; gap: 10px; align-items: flex-start; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 9px 10px; width: 100%; text-align: left; font-family: inherit; }
.fuente-item--link { cursor: pointer; transition: border-color .15s, background .15s, box-shadow .15s; }
.fuente-item--link:hover { border-color: #93C5FD; background: #EFF6FF; box-shadow: 0 2px 6px rgba(37,99,235,.06); }
.fuente-item--link:hover .fuente-titulo { color: #1D4ED8; text-decoration: underline; text-underline-offset: 2px; }
.fuente-item--link:focus-visible { outline: 2px solid #93C5FD; outline-offset: 2px; }
.fuente-num { flex-shrink: 0; width: 20px; height: 20px; border-radius: 6px; background: #DBEAFE; color: #1D4ED8; font-size: 10.5px; font-weight: 800; display: grid; place-items: center; }
.fuente-info { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; font-size: 12px; min-width: 0; color: #475569; flex: 1; }
.fuente-titulo { color: #1E293B; }
.fuente-numeral { color: #64748B; font-size: 11px; }
.fuente-similitud { margin-left: auto; font-size: 10.5px; color: #64748B; font-family: ui-monospace, monospace; }
.fuente-open { flex-shrink: 0; color: #64748B; display: grid; place-items: center; margin-top: 2px; }
.fuente-item--link:hover .fuente-open { color: #1D4ED8; }

.copy-btn {
  margin-top: 8px; font-size: 11px; color: #64748B; padding: 4px 8px; border-radius: 7px;
  background: transparent; border: 1px solid transparent; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-family: inherit;
}
.copy-btn:hover { color: var(--primary, #1A365D); background: #F8FAFC; border-color: #E2E8F0; }

/* Typing */
.typing { display: flex; align-items: center; gap: 8px; padding: 4px 0; flex-wrap: wrap; }
.typing-dots { display: inline-flex; gap: 4px; }
.typing-dots span { width: 7px; height: 7px; border-radius: 50%; background: #60A5FA; animation: bounce 1.2s infinite; }
.typing-dots span:nth-child(2) { animation-delay: .15s; }
.typing-dots span:nth-child(3) { animation-delay: .3s; }
@keyframes bounce { 0%,60%,100% { transform: translateY(0); opacity: .45; } 30% { transform: translateY(-4px); opacity: 1; } }
.typing-label { font-size: 12px; color: #64748B; }
.slow-hint { width: 100%; margin: 6px 0 0; font-size: 11.5px; color: #92400E; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 7px 10px; line-height: 1.45; }
.error-nota { margin-top: 8px; font-size: 11.5px; color: #B91C1C; background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 7px 10px; line-height: 1.45; }

/* Footer / composer */
.chat-footer { padding: 12px 14px 14px; border-top: 1px solid #E8EDF3; background: linear-gradient(180deg, #FBFCFE 0%, #FFFFFF 100%); flex-shrink: 0; }
.suggestions { margin-bottom: 12px; }
.suggestions-label { display: block; font-size: 10.5px; font-weight: 800; color: #64748B; text-transform: uppercase; letter-spacing: .05em; margin-bottom: 8px; }
.suggestions-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.suggestion-chip {
  font-size: 11.5px; color: #334155; background: #FFFFFF; border: 1px solid #E2E8F0;
  border-radius: 999px; padding: 7px 12px; cursor: pointer; font-family: inherit; transition: all .15s;
  box-shadow: 0 1px 2px rgba(15,23,42,.03);
}
.suggestion-chip:hover { color: var(--primary, #1A365D); border-color: #93C5FD; background: #EFF6FF; }

.composer {
  display: flex; align-items: flex-end; gap: 10px;
  background: #FFFFFF; border: 1px solid #D7DFEA; border-radius: 22px;
  padding: 8px 8px 8px 16px; transition: border-color .18s, box-shadow .18s, transform .18s;
  box-shadow: 0 2px 8px rgba(15,23,42,.04), 0 1px 2px rgba(15,23,42,.03);
}
.composer:focus-within {
  border-color: #7CB3F7;
  box-shadow: 0 0 0 4px rgba(59,130,246,.10), 0 4px 12px rgba(15,23,42,.05);
}
.composer textarea {
  flex: 1; border: none; outline: none; background: transparent; resize: none;
  font-size: 13.5px; line-height: 1.55; max-height: 140px; min-height: 42px; padding: 10px 0; font-family: inherit; color: #1E293B;
}
.composer textarea::placeholder { color: #94A3B8; }
.send-btn {
  flex-shrink: 0; width: 42px; height: 42px; border-radius: 14px;
  background: linear-gradient(180deg, #23497d 0%, var(--primary, #1A365D) 100%); color: #fff; border: none;
  display: grid; place-items: center; cursor: pointer; transition: transform .15s, box-shadow .15s, opacity .15s;
  box-shadow: 0 4px 10px rgba(26,54,93,.22);
  align-self: flex-end;
}
.send-btn:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 14px rgba(26,54,93,.28); }
.send-btn:active:not(:disabled) { transform: translateY(0); }
.send-btn:disabled { opacity: .4; cursor: not-allowed; box-shadow: none; background: #94A3B8; }
.composer-hint { margin: 8px 4px 0; font-size: 10.5px; color: #94A3B8; text-align: center; }

.spin {
  width: 16px; height: 16px; border: 2px solid rgba(255,255,255,.35); border-top-color: #fff;
  border-radius: 50%; animation: spin .8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.badge { font-size: 9.5px; font-weight: 700; padding: 2px 7px; border-radius: 6px; }
.m-badge--lvl1 { background: #FCE7F3; color: #9D174D; }
.m-badge--lvl2 { background: #FEF3C7; color: #92400E; }
.m-badge--lvl3 { background: #E0E7FF; color: #3730A3; }
.m-badge--lvl4 { background: #DBEAFE; color: #1E40AF; }
.m-badge--lvl5 { background: #D1FAE5; color: #065F46; }
.m-badge--lvl6 { background: #F1F5F9; color: #475569; }

.msg-enter-active { transition: all .22s ease; }
.msg-enter-from { opacity: 0; transform: translateY(8px); }
.fuentes-enter-active, .fuentes-leave-active { transition: all .18s ease; }
.fuentes-enter-from, .fuentes-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
