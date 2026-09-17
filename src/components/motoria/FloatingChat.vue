<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { motoriaApi } from '../../api/motoria'
import ChatTab from './ChatTab.vue'

const abierto = ref(false)
const status = ref<'ok' | 'error' | ''>('')

function toggle() { abierto.value = !abierto.value }
function cerrar() { abierto.value = false }

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && abierto.value) cerrar()
}

onMounted(async () => {
  document.addEventListener('keydown', onKeydown)
  try {
    const r = await motoriaApi.health()
    if (r.ok) status.value = 'ok'
    else status.value = 'error'
  } catch { status.value = 'error' }
})

onUnmounted(() => { document.removeEventListener('keydown', onKeydown) })
</script>

<template>
  <!-- FAB Button -->
  <button class="fab-chat" :class="{ open: abierto }" @click="toggle" :title="abierto ? 'Cerrar chat' : 'Abrir asistente'">
    <Transition name="fab-icon" mode="out-in">
      <svg v-if="!abierto" key="chat" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>
      </svg>
      <svg v-else key="close" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </Transition>
    <span v-if="status === 'ok'" class="fab-dot online"></span>
    <span v-else-if="status === 'error'" class="fab-dot offline"></span>
  </button>

  <!-- Panel lateral derecho (v-show: el chat sigue trabajando aunque se cierre) -->
  <Transition name="panel">
    <div v-show="abierto" class="chat-panel-overlay" @click.self="cerrar">
      <div class="chat-panel">
        <div class="panel-header">
          <div class="panel-header-left">
            <div class="panel-avatar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>
              </svg>
            </div>
            <div>
              <div class="panel-title">Asistente IA</div>
              <div class="panel-sub">{{ status === 'ok' ? 'En línea' : status === 'error' ? 'Sin conexión' : 'Conectando...' }}</div>
            </div>
          </div>
          <button class="panel-close" @click="cerrar" title="Cerrar chat">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div class="panel-body">
          <ChatTab />
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fab-chat {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 9000;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #2563eb, #7c3aed);
  color: #fff;
  display: grid;
  place-items: center;
  cursor: pointer;
  box-shadow: 0 6px 24px rgba(37, 99, 235, 0.45);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.fab-chat:hover {
  transform: scale(1.1);
  box-shadow: 0 8px 32px rgba(37, 99, 235, 0.55);
}
.fab-chat.open {
  background: linear-gradient(135deg, #475569, #334155);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
}
.fab-dot {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid #fff;
}
.fab-dot.online { background: #10b981; }
.fab-dot.offline { background: #ef4444; }

.fab-icon-enter-active, .fab-icon-leave-active { transition: all 0.15s ease; }
.fab-icon-enter-from { opacity: 0; transform: rotate(-90deg) scale(0.5); }
.fab-icon-leave-to { opacity: 0; transform: rotate(90deg) scale(0.5); }

/* Panel overlay */
.chat-panel-overlay {
  position: fixed;
  inset: 0;
  z-index: 9500;
  background: rgba(0, 0, 0, 0.2);
  display: flex;
  justify-content: flex-end;
  align-items: stretch;
}

/* Panel lateral */
.chat-panel {
  width: min(420px, 100vw);
  height: 100%;
  background: var(--white, #fff);
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.15);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid var(--gray-200, #e5e7eb);
  background: var(--white, #fff);
  flex-shrink: 0;
}
.panel-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.panel-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--primary-50, #eff6ff), rgba(201,168,76,.12));
  border: 1px solid var(--gray-200, #e5e7eb);
  display: grid;
  place-items: center;
  color: var(--primary, #2563eb);
  flex-shrink: 0;
}
.panel-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--gray-900, #111827);
}
.panel-sub {
  font-size: 11px;
  color: var(--gray-400, #9ca3af);
}
.panel-close {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: none;
  background: var(--gray-100, #f3f4f6);
  color: var(--gray-500, #6b7280);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: all 0.15s;
}
.panel-close:hover {
  background: var(--gray-200, #e5e7eb);
  color: var(--gray-900, #111827);
}

.panel-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Transiciones del panel */
.panel-enter-active { transition: opacity 0.25s ease; }
.panel-enter-active .chat-panel { transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
.panel-leave-active { transition: opacity 0.2s ease; }
.panel-leave-active .chat-panel { transition: transform 0.2s ease; }
.panel-enter-from { opacity: 0; }
.panel-enter-from .chat-panel { transform: translateX(100%); }
.panel-leave-to { opacity: 0; }
.panel-leave-to .chat-panel { transform: translateX(100%); }

@media (max-width: 480px) {
  .chat-panel { width: 100vw; }
  .fab-chat { bottom: 16px; right: 16px; }
}
</style>
