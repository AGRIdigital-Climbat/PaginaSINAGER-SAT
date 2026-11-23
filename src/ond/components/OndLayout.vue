<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../stores/ond'
import { fmtFechaHora } from '../utils/columnas'

/* Cabecera pública del módulo OND (sin sesión, sin menú EDAN). */
const ond = useOndStore()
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
.ond-volver { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: #fff; text-decoration: none; border: 1px solid rgba(255,255,255,.45); padding: 6px 12px; border-radius: 8px; }
.ond-volver:hover { background: rgba(255,255,255,.15); }
.ond-main { flex: 1; width: 100%; max-width: 1400px; margin: 0 auto; padding: 20px; }
.ond-footer { text-align: center; font-size: 11px; color: var(--gray-500, #64748b); padding: 16px 20px 22px; }
@media (max-width: 768px) { .fuente-chip { display: none; } }
</style>
