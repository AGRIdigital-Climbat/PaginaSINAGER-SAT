<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../stores/ond'
import { useAuthStore } from '../../stores/auth'
import { fmtFechaHora } from '../utils/columnas'

/* Cabecera pública del módulo OND (sin sesión propia). El chip de usuario
   SOLO aparece si hay una sesión EDAN-RIDA activa en el navegador — el
   dashboard sigue siendo accesible sin autenticarse. */
const ond = useOndStore()
const edan = useAuthStore()
const haySesion = computed(() => {
  try { return edan.isAuthenticated && !edan.cacheEliminado() && !edan.estaExpirada() } catch { return false }
})
const iniciales = computed(() => {
  const partes = String(edan.nombre || '').trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return '··'
  return (partes[0][0] + (partes[1]?.[0] || '')).toUpperCase()
})
const fechaCorte = computed(() => ond.fechaCorte ? fmtFechaHora(ond.fechaCorte) : '—')
</script>

<template>
  <div class="ond-app">
    <header class="ond-topbar">
      <div class="topbar-inner">
        <router-link to="/" class="ond-brand" title="Volver al inicio">
          <img src="/images/LOGO_VIDECI-2026.png" alt="Viceministerio de Defensa Civil" class="ond-logo" />
          <span class="ond-brand-txt">
            <span class="ond-brand-inst">Viceministerio de Defensa Civil</span>
            <span class="ond-brand-name">OND · Reportes</span>
          </span>
        </router-link>

        <div class="ond-top-info">
          <span class="corte-chip" title="Fecha de corte de los datos publicados">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Corte: {{ fechaCorte }}
          </span>
          <span class="fuente-chip" :title="ond.fuente">{{ ond.fuente }}</span>
          <router-link v-if="haySesion" to="/sinagersat/perfil" class="ond-user" title="Mi perfil">
            <span class="ond-avatar">{{ iniciales }}</span>
            <span class="ond-user-info">
              <span class="ond-user-name">{{ edan.nombre }}</span>
              <span class="ond-user-role">{{ edan.rol || 'Usuario' }}</span>
            </span>
          </router-link>
          <router-link to="/" class="ond-volver">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Inicio
          </router-link>
        </div>
      </div>
    </header>

    <main class="ond-main">
      <router-view />
    </main>

    <footer class="ond-footer">
      © 2026 Viceministerio de Defensa Civil · Observatorio Nacional de Desastres — datos abiertos del SINAGER-SAT (Ley N.º 602, art. 44)
    </footer>
  </div>
</template>

<style scoped>
.ond-app { min-height: 100vh; display: flex; flex-direction: column; background: #f4f6fa; font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; }
.ond-topbar { position: sticky; top: 0; z-index: 50; background: var(--primary, #1A365D); box-shadow: 0 2px 10px rgba(0,0,0,.2); }
.topbar-inner { max-width: 1400px; margin: 0 auto; padding: 0 20px; height: 60px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ond-brand { display: flex; align-items: center; gap: 10px; text-decoration: none; }
.ond-logo { width: 38px; height: 38px; object-fit: contain; background: #fff; border-radius: 9px; padding: 4px; }
.ond-brand-txt { display: flex; flex-direction: column; line-height: 1.2; }
.ond-brand-inst { font-size: 9px; text-transform: uppercase; letter-spacing: .07em; color: #93c5fd; font-weight: 700; }
.ond-brand-name { font-size: 16px; font-weight: 800; color: #fff; }
.ond-top-info { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.corte-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: #fff; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.25); padding: 5px 11px; border-radius: 999px; }
.fuente-chip { font-size: 11px; color: #bfdbfe; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Chip de usuario (mismo patrón del header del Repositorio): solo si hay sesión EDAN-RIDA activa */
.ond-user { display: inline-flex; align-items: center; gap: 8px; padding: 4px 10px 4px 4px; border-radius: 999px; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.22); text-decoration: none; transition: background .15s; }
.ond-user:hover { background: rgba(255,255,255,.2); }
.ond-avatar { width: 30px; height: 30px; border-radius: 50%; background: #D97706; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 11.5px; font-weight: 800; }
.ond-user-info { display: flex; flex-direction: column; line-height: 1.15; text-align: left; }
.ond-user-name { font-size: 12px; font-weight: 700; color: #fff; }
.ond-user-role { font-size: 10px; color: #bfdbfe; }
.ond-volver { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: #fff; text-decoration: none; border: 1px solid rgba(255,255,255,.45); padding: 6px 12px; border-radius: 8px; }
.ond-volver:hover { background: rgba(255,255,255,.15); }
.ond-main { flex: 1; width: 100%; max-width: 1400px; margin: 0 auto; padding: 20px; }
.ond-footer { text-align: center; font-size: 11px; color: var(--gray-500, #64748b); padding: 16px 20px 22px; }
@media (max-width: 768px) { .fuente-chip { display: none; } .ond-user-info { display: none; } }
</style>
