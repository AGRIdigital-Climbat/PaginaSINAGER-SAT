<template>
  <div class="chat-wrap">
    <header class="chat-header">
      <div class="chat-title">
        <div class="chat-avatar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
        </div>
        <div>
          <h3>Asistente Juridico</h3>
          <span class="sub">Responde citando normativa boliviana</span>
        </div>
      </div>
    </header>

    <div class="chat-scroll" ref="chatScroll">
      <div class="chat-messages">
        <TransitionGroup name="msg">
          <div v-for="(m, i) in mensajes" :key="m.tiempo + i" class="message" :class="[m.rol, { 'message--error': m.error }]">
            <div v-if="m.rol === 'assistant'" class="msg-avatar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
            </div>

            <div class="msg-body">
              <div class="msg-meta">
                <span class="msg-author">{{ m.rol === 'user' ? 'Usted' : 'Asistente Juridico' }}</span>
                <span v-if="m.tiempo" class="msg-time">{{ m.tiempo }}</span>
              </div>

              <div v-if="m.loading" class="typing">
                <span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>
                <span class="typing-label">buscando en la normativa...</span>
              </div>

              <template v-else>
                <div class="msg-text" v-html="renderMd(m.texto)"></div>

                <div v-if="m.fuentes.length" class="fuentes">
                  <button class="fuentes-toggle" :class="{ open: m.fuentesAbiertas }" @click="m.fuentesAbiertas = !m.fuentesAbiertas">
                    <span class="ft-left">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>
                      Fuentes ({{ m.fuentes.length }} documentos)
                    </span>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" :style="{ transform: m.fuentesAbiertas ? 'rotate(180deg)' : '' }"><path d="m6 9 6 6 6-6"/></svg>
                  </button>

                  <Transition name="fuentes">
                    <div v-if="m.fuentesAbiertas" class="fuentes-list">
                      <div v-for="(f, fi) in m.fuentes" :key="fi" class="fuente-item">
                        <span class="fuente-num">{{ fi + 1 }}</span>
                        <div class="fuente-info">
                          <span class="m-badge m-badge--info">{{ f.tipo }}</span>
                          <strong>{{ f.titulo }}</strong>
                          <span v-if="f.numerals?.length" class="fuente-numeral">({{ f.numerals.join(', ') }}<span v-if="f.numerals_truncados">...</span>)</span>
                          <span class="fuente-similitud">Relevancia {{ pct(f.similitud) }}</span>
                        </div>
                      </div>
                    </div>
                  </Transition>
                </div>
              </template>

              <button v-if="m.rol === 'assistant' && m.texto && !m.loading" class="copy-btn" title="Copiar respuesta" @click="copiar(m)">
                <svg v-if="m.copiado" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>
                <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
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

      <div class="chat-input-area">
        <div class="input-box">
          <textarea ref="ta" v-model="input" rows="1" placeholder="Escriba su consulta juridica..." @input="ajustarAlto" @keydown="onKeydown"></textarea>
        </div>
        <button class="send-btn" :disabled="enviando || !input.trim()" title="Enviar" @click="enviar">
          <span v-if="enviando" class="spin"></span>
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { chatStream } from '../../api/motoria'
import { renderMd, pct, ahora, copyToClipboard } from '../../utils/motoria'

interface Fuente { tipo: string; titulo: string; numerals?: string[]; numerals_truncados?: boolean; similitud?: number; prioridad?: number; tipo_id?: number }
interface Mensaje { rol: 'user' | 'assistant'; texto: string; fuentes: Fuente[]; fuentesAbiertas: boolean; tiempo: string; loading: boolean; error: boolean; copiado: boolean }

const SUGERENCIAS = [
  'Que leyes regulan la gestion de residuos solidos en Bolivia?',
  'Requisitos para una ordenanza municipal de areas verdes',
  'Derechos de los funcionarios publicos',
  'Que normativa rige la proteccion civil ante desastres?'
]

const mensajes = ref<Mensaje[]>([])
const input = ref('')
const enviando = ref(false)
const ta = ref<HTMLTextAreaElement | null>(null)
const chatScroll = ref<HTMLDivElement | null>(null)

function nuevoMensaje(rol: 'user' | 'assistant', texto: string, opts: Partial<Mensaje> = {}) {
  mensajes.value.push({
    rol, texto,
    fuentes: opts.fuentes || [],
    fuentesAbiertas: false,
    tiempo: opts.tiempo || ahora(),
    loading: opts.loading || false,
    error: opts.error || false,
    copiado: false
  })
}

function renderBienvenida() {
  nuevoMensaje('assistant', 'Hola, soy el asistente juridico de Bolivia. Puedo responder consultas sobre la Constitucion, leyes, decretos, resoluciones, ordenanzas municipales y demas normativa cargada en la biblioteca. Las respuestas se basan exclusivamente en los documentos que contiene el sistema.', { tiempo: '' })
}

onMounted(() => { renderBienvenida() })

function usarSugerencia(s: string) { input.value = s; enviar() }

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
  if (mensajes.value.length === 1) mensajes.value = []

  nuevoMensaje('user', pregunta)
  input.value = ''
  ajustarAlto()
  scrollAbajo()

  const idx = mensajes.value.push({
    rol: 'assistant', texto: '', fuentes: [], loading: true,
    tiempo: ahora(), error: false, fuentesAbiertas: false, copiado: false
  }) - 1

  await chatStream(
    { pregunta, limite: 10 },
    (token) => {
      mensajes.value[idx].texto += token
      if (token) mensajes.value[idx].loading = false
      scrollAbajo()
    },
    (done) => {
      mensajes.value[idx].fuentes = done.fuentes || []
      mensajes.value[idx].loading = false
      enviando.value = false
      scrollAbajo()
    },
    (err) => {
      mensajes.value[idx] = {
        rol: 'assistant', texto: err, fuentes: [], loading: false,
        tiempo: ahora(), error: true, fuentesAbiertas: false, copiado: false
      }
      enviando.value = false
    }
  )
}

async function copiar(m: Mensaje) {
  try {
    await copyToClipboard(m.texto)
    m.copiado = true
    setTimeout(() => { m.copiado = false }, 1600)
  } catch {}
}

function scrollAbajo() {
  nextTick(() => { if (chatScroll.value) chatScroll.value.scrollTop = chatScroll.value.scrollHeight })
}

watch(mensajes, scrollAbajo, { deep: true })

const muestraSugerencias = computed(() => mensajes.value.length === 1)
</script>

<style scoped>
.chat-wrap { flex: 1; min-height: 0; display: flex; flex-direction: column; max-width: 980px; width: 100%; margin: 0 auto; }
.chat-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 8px 14px; border-bottom: 1px solid var(--gray-200); flex-wrap: wrap; }
.chat-title { display: flex; align-items: center; gap: 12px; }
.chat-avatar { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 20px; background: linear-gradient(135deg, rgba(99,102,241,0.09), rgba(217,119,6,0.12)); border: 1px solid var(--gray-200); }
.chat-title h3 { font-size: 16.5px; font-weight: 700; }
.chat-title .sub { font-size: 12px; color: var(--gray-500); }
.chat-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 20px 8px; }
.chat-messages { display: flex; flex-direction: column; gap: 18px; }
.message { display: flex; gap: 12px; max-width: 92%; }
.message.user { align-self: flex-end; flex-direction: row-reverse; }
.msg-avatar { flex-shrink: 0; width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; font-size: 16px; background: var(--gray-50); border: 1px solid var(--gray-200); }
.msg-avatar.user { background: linear-gradient(135deg, var(--primary-light), var(--primary)); border: none; color: #fff; font-weight: 700; font-size: 13px; }
.msg-body { min-width: 0; background: #ffffff; border: 1px solid var(--gray-200); border-radius: 4px 16px 16px 16px; padding: 12px 16px; }
.message.user .msg-body { background: linear-gradient(135deg, rgba(99,102,241,0.13), rgba(139,92,246,0.07)); border-color: rgba(99,102,241,0.26); border-radius: 16px 4px 16px 16px; }
.message--error .msg-body { border-color: rgba(248,113,113,0.4); }
.msg-meta { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
.msg-author { font-size: 12.5px; font-weight: 700; color: var(--primary-light); }
.message.user .msg-author { color: var(--accent); }
.msg-time { font-size: 11px; color: var(--gray-400); }
.msg-text { font-size: 14.5px; line-height: 1.65; word-break: break-word; }
.msg-text:deep(p) { margin: 8px 0; }
.msg-text:deep(strong) { font-weight: 700; }
.msg-text:deep(em) { font-style: italic; }
.msg-text:deep(ul), .msg-text:deep(ol) { margin: 8px 0; padding-left: 24px; }
.msg-text:deep(li) { margin: 4px 0; }
.msg-text:deep(h1), .msg-text:deep(h2), .msg-text:deep(h3), .msg-text:deep(h4) { margin: 12px 0 6px; font-weight: 700; }
.msg-text:deep(code) { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 13px; font-family: monospace; }
.msg-text:deep(blockquote) { border-left: 3px solid var(--primary-light); margin: 8px 0; padding: 6px 12px; color: var(--gray-500); background: #f8fafc; border-radius: 0 6px 6px 0; }
.msg-text:deep(a) { color: var(--primary-light); text-decoration: underline; }
.cita-chip { display: inline-block; background: linear-gradient(135deg, #c9a84c22, #c9a84c33); border: 1px solid #c9a84c; color: var(--accent); font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 10px; margin: 0 2px; vertical-align: baseline; line-height: 1.6; }
.fuentes { margin-top: 12px; border-top: 1px dashed var(--gray-200); padding-top: 10px; }
.fuentes-toggle { display: flex; align-items: center; justify-content: space-between; width: 100%; font-size: 12.5px; font-weight: 600; color: var(--gray-500); background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 8px; padding: 7px 12px; }
.ft-left { display: inline-flex; align-items: center; gap: 8px; }
.fuentes-toggle:hover { color: var(--gray-900); border-color: var(--gray-200); }
.fuentes-list { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.fuente-item { display: flex; gap: 10px; align-items: flex-start; background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 10px; padding: 10px 12px; }
.fuente-num { flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%; background: rgba(99,102,241,0.09); color: var(--primary-light); font-size: 11.5px; font-weight: 700; display: grid; place-items: center; }
.fuente-info { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 13px; min-width: 0; }
.fuente-info strong { color: var(--gray-900); }
.fuente-numeral { color: var(--gray-400); font-size: 12px; }
.fuente-similitud { margin-left: auto; font-size: 11px; color: var(--gray-400); font-family: monospace; }
.copy-btn { margin-top: 10px; font-size: 11.5px; color: var(--gray-400); padding: 4px 10px; border-radius: 7px; background: var(--gray-50); border: 1px solid var(--gray-200); display: inline-flex; align-items: center; gap: 6px; }
.copy-btn:hover { color: var(--primary-light); border-color: rgba(99,102,241,0.4); }
.typing { display: flex; align-items: center; gap: 4px; padding: 4px 0; }
.typing-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--primary-light); animation: bounce 1.2s infinite; }
.typing-dot:nth-child(2) { animation-delay: 0.15s; }
.typing-dot:nth-child(3) { animation-delay: 0.3s; }
@keyframes bounce { 0%,60%,100% { transform: translateY(0); opacity: 0.5; } 30% { transform: translateY(-5px); opacity: 1; } }
.typing-label { margin-left: 10px; font-size: 12px; color: var(--gray-400); }
.chat-footer { padding: 10px 8px 18px; }
.suggestions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }
.suggestions-label { font-size: 12px; color: var(--gray-400); width: 100%; margin-bottom: 2px; }
.suggestion-chip { font-size: 12.5px; color: var(--gray-500); background: #ffffff; border: 1px solid var(--gray-200); border-radius: 999px; padding: 7px 14px; transition: all 0.15s; }
.suggestion-chip:hover { color: var(--primary-light); border-color: rgba(99,102,241,0.5); background: rgba(99,102,241,0.09); }
.chat-input-area { display: flex; align-items: flex-end; gap: 10px; background: #ffffff; border: 1px solid var(--gray-200); border-radius: 16px; padding: 10px; transition: border-color 0.15s, box-shadow 0.15s; }
.chat-input-area:focus-within { border-color: var(--primary-light); box-shadow: 0 0 0 3px rgba(99,102,241,0.15); }
.input-box { position: relative; flex: 1; }
.input-box textarea { width: 100%; border: none; outline: none; background: transparent; resize: none; font-size: 14.5px; line-height: 1.5; max-height: 140px; padding: 8px 4px; font-family: inherit; }
.send-btn { flex-shrink: 0; width: 40px; height: 40px; border-radius: 12px; background: linear-gradient(135deg, var(--primary-light), var(--primary)); color: #fff; font-size: 15px; display: grid; place-items: center; box-shadow: 0 6px 16px rgba(99,102,241,0.35); }
.send-btn:disabled { opacity: 0.45; box-shadow: none; }
.spin { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.msg-enter-active { transition: all 0.3s ease; }
.msg-enter-from { opacity: 0; transform: translateY(14px) scale(0.98); }
.fuentes-enter-active, .fuentes-leave-active { transition: all 0.18s ease; }
.fuentes-enter-from, .fuentes-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
