<template>
  <div class="motoria-layout">
    <aside class="motoria-sidebar">
      <div class="sidebar-brand">
        <div class="brand-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
        </div>
        <div>
          <div class="brand-title">MotorIA</div>
          <div class="brand-sub">Asistente Juridico</div>
        </div>
      </div>

      <nav class="sidebar-nav">
        <button v-for="tab in TABS" :key="tab.id" class="nav-btn" :class="{ active: activeTab === tab.id }" @click="activeTab = tab.id">
          <span class="nav-icon" v-html="tab.icon"></span>
          {{ tab.label }}
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="health-pill" :class="status.online ? 'online' : status.online === false ? 'offline' : ''">
          <span class="health-dot"></span>
          {{ status.text }}
        </div>
        <router-link to="/" class="back-link">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Volver al inicio
        </router-link>
      </div>
    </aside>

    <main class="motoria-main">
      <Transition name="pane" mode="out-in">
        <ChatTab v-if="activeTab === 'chat'" key="chat" />
        <BusquedaTab v-else-if="activeTab === 'busqueda'" key="busqueda" />
        <DocumentosTab v-else-if="activeTab === 'documentos'" key="documentos" />
        <CalidadesTab v-else-if="activeTab === 'calidad'" key="calidad" />
        <TiposTab v-else-if="activeTab === 'tipos'" key="tipos" />
      </Transition>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { motoriaApi } from '../api/motoria'
import ChatTab from '../components/motoria/ChatTab.vue'
import BusquedaTab from '../components/motoria/BusquedaTab.vue'
import DocumentosTab from '../components/motoria/DocumentosTab.vue'
import CalidadesTab from '../components/motoria/CalidadesTab.vue'
import TiposTab from '../components/motoria/TiposTab.vue'

const activeTab = ref('chat')

const TABS = [
  { id: 'chat', label: 'Consultar', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h8"/><path d="M8 8h5"/></svg>' },
  { id: 'busqueda', label: 'Buscar', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' },
  { id: 'documentos', label: 'Biblioteca', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/></svg>' },
  { id: 'calidad', label: 'Calidad', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>' },
  { id: 'tipos', label: 'Tipos de norma', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/></svg>' }
]

const status = ref<{ text: string; online: boolean | null }>({ text: 'Conectando...', online: null })

onMounted(async () => {
  try {
    const r = await motoriaApi.health()
    await r.json()
    status.value = { text: 'En linea', online: true }
  } catch {
    status.value = { text: 'Sin conexion', online: false }
  }
})
</script>

<style scoped>
.motoria-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background:
    radial-gradient(1100px 700px at 88% -10%, rgba(99, 102, 241, 0.06), transparent 60%),
    radial-gradient(900px 600px at -10% 110%, rgba(139, 92, 246, 0.05), transparent 55%),
    var(--gray-50);
}

.motoria-sidebar {
  width: 264px;
  background: #fff;
  border-right: 1px solid var(--gray-200);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 16px;
  border-bottom: 1px solid var(--gray-200);
}

.brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--primary-light), var(--primary));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand-title {
  font-size: 18px;
  font-weight: 800;
  color: var(--gray-900);
}

.brand-sub {
  font-size: 11px;
  color: var(--gray-500);
  font-weight: 500;
}

.sidebar-nav {
  flex: 1;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
}

.nav-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  color: var(--gray-500);
  transition: all 0.15s;
  cursor: pointer;
  border: none;
  background: transparent;
  font-family: inherit;
  width: 100%;
  text-align: left;
}

.nav-btn:hover {
  background: var(--gray-50);
  color: var(--gray-900);
}

.nav-btn.active {
  background: rgba(99, 102, 241, 0.09);
  color: var(--primary-light);
  font-weight: 600;
}

.nav-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.sidebar-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--gray-200);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.health-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--gray-400);
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--gray-50);
}

.health-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--gray-400);
}

.health-pill.online .health-dot {
  background: var(--success);
  box-shadow: 0 0 6px rgba(22, 163, 74, 0.4);
}

.health-pill.offline .health-dot {
  background: var(--danger);
}

.back-link {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--gray-500);
  text-decoration: none;
  padding: 6px 10px;
  border-radius: 8px;
  transition: all 0.15s;
}

.back-link:hover {
  background: var(--gray-50);
  color: var(--primary-light);
}

.motoria-main {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding: 0 24px;
}

.pane-enter-active, .pane-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.pane-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.pane-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (max-width: 768px) {
  .motoria-layout { flex-direction: column; }
  .motoria-sidebar {
    width: 100%;
    flex-direction: row;
    border-right: none;
    border-bottom: 1px solid var(--gray-200);
    overflow-x: auto;
  }
  .sidebar-brand { display: none; }
  .sidebar-nav {
    flex-direction: row;
    padding: 8px;
    gap: 4px;
    flex: 1;
    overflow-x: auto;
  }
  .nav-btn {
    padding: 8px 12px;
    font-size: 12px;
    white-space: nowrap;
  }
  .sidebar-footer { display: none; }
  .motoria-main { padding: 0 12px; }
}
</style>
