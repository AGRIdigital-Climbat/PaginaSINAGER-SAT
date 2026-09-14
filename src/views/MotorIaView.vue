<template>
  <div class="motoria-layout">
    <aside class="motoria-sidebar">
      <div class="sidebar-header">
        <router-link to="/" class="btn-back" title="Volver al inicio">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </router-link>
        <div class="brand-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>
        </div>
        <div class="brand-text">
          <div class="brand-title">Motor IA</div>
          <div class="brand-sub">Asistente Jurídico</div>
        </div>
      </div>

      <nav class="sidebar-nav">
        <button v-for="tab in TABS" :key="tab.id" class="nav-item" :class="{ active: activeTab === tab.id }" @click="activeTab = tab.id">
          <span class="nav-icon" v-html="tab.icon"></span>
          <span class="nav-label">{{ tab.label }}</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="health-pill" :class="status.online ? 'online' : status.online === false ? 'offline' : ''">
          <span class="health-dot"></span>
          {{ status.text }}
        </div>
      </div>
    </aside>

    <div class="motoria-content">
      <header class="motoria-topbar">
        <button class="btn-back-mobile" @click="$router.push('/')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Volver
        </button>
        <span class="topbar-title">{{ TABS.find(t => t.id === activeTab)?.label }}</span>
        <div class="health-pill-mobile" :class="status.online ? 'online' : status.online === false ? 'offline' : ''">
          <span class="health-dot"></span>
        </div>
      </header>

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
  { id: 'tipos', label: 'Normativa', icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/></svg>' }
]

const status = ref<{ text: string; online: boolean | null }>({ text: 'Conectando...', online: null })

onMounted(async () => {
  try {
    const r = await motoriaApi.health()
    await r.json()
    status.value = { text: 'En línea', online: true }
  } catch {
    status.value = { text: 'Sin conexión', online: false }
  }
})
</script>

<style scoped>
.motoria-layout {
  display: flex;
  height: 100vh;
  height: 100dvh;
  overflow: hidden;
  background: var(--gray-50);
}

/* ═══ SIDEBAR ═══ */
.motoria-sidebar {
  width: 260px;
  background: var(--white);
  border-right: 1px solid var(--gray-100);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  z-index: 100;
}

.sidebar-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px;
  border-bottom: 1px solid var(--gray-100);
}

.btn-back {
  width: 34px;
  height: 34px;
  border-radius: var(--radius);
  border: 1px solid var(--gray-200);
  background: var(--white);
  color: var(--gray-500);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: var(--transition);
  flex-shrink: 0;
  text-decoration: none;
}
.btn-back:hover {
  background: var(--gray-50);
  color: var(--primary);
  border-color: var(--gray-300);
}

.brand-icon {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background: linear-gradient(135deg, var(--primary), var(--primary-light));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-text { min-width: 0; }
.brand-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--gray-900);
  line-height: 1.2;
}
.brand-sub {
  font-size: 11px;
  color: var(--gray-400);
  font-weight: 500;
}

/* ═══ NAV ITEMS ═══ */
.sidebar-nav {
  flex: 1;
  padding: 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  overflow-y: auto;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: var(--radius);
  color: var(--gray-500);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: var(--transition);
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  font-family: inherit;
}
.nav-item:hover {
  background: var(--gray-50);
  color: var(--gray-700);
}
.nav-item.active {
  background: var(--primary-50);
  color: var(--primary);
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

/* ═══ SIDEBAR FOOTER ═══ */
.sidebar-footer {
  padding: 12px 16px;
  border-top: 1px solid var(--gray-100);
}

.health-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--gray-400);
  padding: 6px 10px;
  border-radius: var(--radius);
  background: var(--gray-50);
}

.health-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--gray-300);
}
.health-pill.online .health-dot {
  background: var(--success);
  box-shadow: 0 0 6px rgba(5, 150, 105, 0.4);
}
.health-pill.offline .health-dot {
  background: var(--danger);
}

/* ═══ CONTENT AREA ═══ */
.motoria-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.motoria-topbar {
  display: none;
}

.motoria-main {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding: 20px 24px;
}

/* ═══ TRANSITIONS ═══ */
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

/* ═══ TABLET ═══ */
@media (max-width: 1024px) {
  .motoria-sidebar {
    position: fixed;
    left: -280px;
    top: 0;
    bottom: 0;
    z-index: 200;
    box-shadow: none;
    transition: left 0.25s ease;
  }
  .motoria-sidebar.mobile-open {
    left: 0;
    box-shadow: var(--shadow-xl);
  }

  .motoria-topbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    background: var(--white);
    border-bottom: 1px solid var(--gray-100);
    flex-shrink: 0;
  }

  .btn-back-mobile {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: var(--radius);
    border: 1px solid var(--gray-200);
    background: var(--white);
    color: var(--gray-600);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    transition: var(--transition);
    font-family: inherit;
  }
  .btn-back-mobile:hover {
    background: var(--gray-50);
    color: var(--primary);
  }

  .topbar-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--gray-900);
    flex: 1;
  }

  .health-pill-mobile {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--gray-300);
    flex-shrink: 0;
  }
  .health-pill-mobile.online {
    background: var(--success);
    box-shadow: 0 0 6px rgba(5, 150, 105, 0.4);
  }
  .health-pill-mobile.offline {
    background: var(--danger);
  }

  .motoria-main {
    padding: 16px;
  }
}

/* ═══ MOBILE ═══ */
@media (max-width: 640px) {
  .motoria-main {
    padding: 12px;
  }
}
</style>
