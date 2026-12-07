<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import ChatTab from './ChatTab.vue'

const abierto = ref(false)
const status = ref<'ok' | 'error' | ''>('')
const chatKey = ref(0)

function toggle() {
  abierto.value = !abierto.value
  if (abierto.value && status.value !== 'ok') comprobarSalud()
}
function cerrar() { abierto.value = false }

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && abierto.value) {
    // Si hay otro modal abierto por encima (visor PDF/manual), no cerrar el chat.
    if (document.querySelector('.mi-overlay, .manual-modal-overlay, .doc-modal-overlay')) return
    cerrar()
  }
}

async function comprobarSalud() {
  status.value = ''
  let timer: ReturnType<typeof setTimeout> | null = null
  try {
    const r = await Promise.race([
      motoriaApi.health(),
      new Promise<Response>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), 6000)
      })
    ])
    if (timer) clearTimeout(timer)
    status.value = r.ok ? 'ok' : 'error'
  } catch {
    if (timer) clearTimeout(timer)
    status.value = 'error'
  }
}

function nuevaConversacion() {
  try { localStorage.removeItem('motoria_chat_history') } catch { /* sin storage */ }
  chatKey.value += 1
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  comprobarSalud()
})

onUnmounted(() => { document.removeEventListener('keydown', onKeydown) })
</script>

<template>
  <!-- FAB: píldora en escritorio, círculo en móvil -->
  <button
    class="fab-chat"
    :class="{ open: abierto }"
    :aria-label="abierto ? 'Cerrar asistente IA' : 'Abrir asistente IA'"
    :aria-expanded="abierto"
    aria-controls="asistente-ia-panel"
    @click="toggle"
  >
    <span class="fab-icon" aria-hidden="true">
      <svg v-if="!abierto" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>
      </svg>
      <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </span>
    <span class="fab-label">{{ abierto ? 'Cerrar' : 'Asistente IA' }}</span>
    <span
      class="fab-dot"
      :class="status === 'ok' ? 'online' : status === 'error' ? 'offline' : 'pending'"
      :title="status === 'ok' ? 'En línea' : status === 'error' ? 'Sin conexión' : 'Conectando'"
    ></span>
  </button>

  <!-- Panel lateral -->
  <Transition name="panel">
    <div v-show="abierto" class="chat-panel-overlay" @click.self="cerrar">
      <aside id="asistente-ia-panel" class="chat-panel" role="dialog" aria-modal="true" aria-label="Asistente IA">
        <header class="panel-header">
          <div class="panel-header-left">
            <div class="panel-avatar" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>
              </svg>
            </div>
            <div class="panel-head-txt">
              <div class="panel-title-row">
                <span class="panel-title">Asistente IA</span>
                <span class="panel-status" :class="status === 'ok' ? 'is-ok' : status === 'error' ? 'is-err' : 'is-pending'">
                  <span class="panel-status-dot"></span>
                  {{ status === 'ok' ? 'En línea' : status === 'error' ? 'Sin conexión' : 'Conectando' }}
                </span>
              </div>
              <p class="panel-sub">Consulta la normativa y la información de la plataforma</p>
            </div>
          </div>
          <div class="panel-actions">
            <button class="panel-icon-btn" type="button" title="Nueva conversación" aria-label="Nueva conversación" @click="nuevaConversacion">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"/>
              </svg>
            </button>
            <button class="panel-icon-btn" type="button" title="Cerrar" aria-label="Cerrar asistente" @click="cerrar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </header>

        <div class="panel-body">
          <ChatTab :key="chatKey" />
        </div>
      </aside>
    </div>
  </Transition>
</template>

<style scoped>
/* ── FAB ── */
.fab-chat {
  position: fixed;
  bottom: 22px;
  right: 22px;
  z-index: 820;
  height: 52px;
  padding: 0 18px 0 14px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,.18);
  background: linear-gradient(135deg, var(--primary, #1A365D), var(--primary-dark, #0F172A));
  color: #fff;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  box-shadow: 0 8px 24px rgba(15, 23, 42, .28), 0 2px 6px rgba(15,23,42,.12);
  transition: transform .18s ease, box-shadow .18s ease, background .18s ease;
  font-family: inherit;
}
.fab-chat:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(15, 23, 42, .34), 0 4px 10px rgba(15,23,42,.14);
}
.fab-chat:focus-visible,
.panel-icon-btn:focus-visible {
  outline: 2px solid #93C5FD;
  outline-offset: 2px;
}
.fab-chat.open {
  background: #334155;
  box-shadow: 0 6px 18px rgba(15, 23, 42, .22);
}
.fab-icon { display: grid; place-items: center; flex-shrink: 0; }
.fab-label { font-size: 13.5px; font-weight: 700; letter-spacing: .01em; white-space: nowrap; }
.fab-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  border: 2px solid rgba(255,255,255,.9);
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(255,255,255,.12);
}
.fab-dot.online { background: #34D399; }
.fab-dot.offline { background: #F87171; }
.fab-dot.pending { background: #FBBF24; }

/* ── Overlay / panel ── */
.chat-panel-overlay {
  position: fixed;
  inset: 0;
  z-index: 840;
  background: rgba(15, 23, 42, 0.28);
  backdrop-filter: blur(1.5px);
  display: flex;
  justify-content: flex-end;
}
.chat-panel {
  width: min(440px, calc(100vw - 16px));
  height: calc(100% - 16px);
  margin: 8px 8px 8px 0;
  background: #F8FAFC;
  display: flex;
  flex-direction: column;
  box-shadow: 0 18px 50px rgba(15, 23, 42, 0.22), 0 4px 12px rgba(15,23,42,.08);
  border: 1px solid rgba(15,23,42,.08);
  border-radius: 22px;
  overflow: hidden;
}

/* ── Header ── */
.panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 16px 14px;
  background: linear-gradient(135deg, var(--primary, #1A365D) 0%, #163a6b 55%, var(--primary-dark, #0F172A) 100%);
  color: #fff;
  flex-shrink: 0;
}
.panel-header-left { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
.panel-avatar {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: rgba(255,255,255,.14);
  border: 1px solid rgba(255,255,255,.18);
  display: grid;
  place-items: center;
  color: #fff;
  flex-shrink: 0;
}
.panel-head-txt { min-width: 0; }
.panel-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.panel-title { font-size: 15px; font-weight: 800; letter-spacing: .01em; color: #fff; }
.panel-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(255,255,255,.12);
  color: rgba(255,255,255,.92);
  border: 1px solid rgba(255,255,255,.14);
}
.panel-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #FBBF24; }
.panel-status.is-ok .panel-status-dot { background: #34D399; box-shadow: 0 0 0 3px rgba(52,211,153,.18); }
.panel-status.is-err .panel-status-dot { background: #F87171; }
.panel-status.is-pending .panel-status-dot { background: #FBBF24; }
.panel-sub { margin: 4px 0 0; font-size: 11.5px; color: rgba(255,255,255,.72); line-height: 1.35; }

.panel-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.panel-icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  border: 1px solid rgba(255,255,255,.16);
  background: rgba(255,255,255,.08);
  color: rgba(255,255,255,.9);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background .15s ease, border-color .15s ease;
}
.panel-icon-btn:hover { background: rgba(255,255,255,.18); border-color: rgba(255,255,255,.28); }

.panel-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Transiciones ── */
.panel-enter-active { transition: opacity .22s ease; }
.panel-enter-active .chat-panel { transition: transform .26s cubic-bezier(0.16, 1, 0.3, 1); }
.panel-leave-active { transition: opacity .18s ease; }
.panel-leave-active .chat-panel { transition: transform .18s ease; }
.panel-enter-from { opacity: 0; }
.panel-enter-from .chat-panel { transform: translateX(100%); }
.panel-leave-to { opacity: 0; }
.panel-leave-to .chat-panel { transform: translateX(100%); }

@media (max-width: 640px) {
  .fab-label { display: none; }
  .fab-chat { width: 54px; height: 54px; padding: 0; justify-content: center; border-radius: 16px; }
  .fab-dot { position: absolute; top: 8px; right: 8px; }
  .fab-chat { position: fixed; }
}
@media (max-width: 480px) {
  .chat-panel { width: 100vw; }
  .fab-chat { bottom: 16px; right: 16px; }
  .panel-sub { display: none; }
}
</style>
