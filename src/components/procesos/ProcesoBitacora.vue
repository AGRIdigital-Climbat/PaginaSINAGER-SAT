<template>
  <div class="bit-card">
    <div class="bit-bar">
      <span class="bit-title">Bitácora del expediente</span>
      <span class="bit-count">{{ eventosOrdenados.length }} evento{{ eventosOrdenados.length === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="loading && !eventos.length" class="bit-loading">Cargando…</div>

    <ul v-else-if="eventosOrdenados.length" class="bit-list">
      <li v-for="(e, idx) in eventosOrdenados" :key="idx" class="bit-item">
        <span class="bit-dot" :class="dotClase(e)"></span>
        <div class="bit-content">
          <div class="bit-line1">
            <strong class="bit-accion">{{ e.tipoEvento || e.accion || 'evento' }}</strong>
            <span v-if="e.nivel" class="bit-nivel">{{ e.nivel }}</span>
            <span v-if="e.estadoResultante" class="bit-estado">{{ e.estadoResultante }}</span>
            <span class="bit-fecha">{{ fmtFecha(e.fecha) }}</span>
          </div>
          <div v-if="e.usuarioNombre" class="bit-user">
            {{ e.usuarioNombre }}<template v-if="e.usuarioRolNombre"> · {{ e.usuarioRolNombre }}</template>
          </div>
          <div v-if="e.observaciones" class="bit-obs">{{ e.observaciones }}</div>
        </div>
      </li>
    </ul>

    <div v-else class="bit-loading">Sin eventos registrados.</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ProcesoTimelineEvento } from '../../api/procesos'

const props = defineProps<{
  eventos: ProcesoTimelineEvento[]
  loading?: boolean
}>()

const eventosOrdenados = computed(() =>
  [...(props.eventos ?? [])].sort((a, b) => (a.fecha < b.fecha ? 1 : -1))
)

function dotClase(e: ProcesoTimelineEvento): string {
  const t = (e.tipoEvento || e.accion || '').toUpperCase()
  if (t.includes('RECHAZ')) return 'bad'
  if (t.includes('DEVOLV') || t.includes('OBSERV')) return 'warn'
  if (t.includes('APROB') || t.includes('DESPACH') || t.includes('CIERRE') || t.includes('ENTREG')) return 'ok'
  return 'neutral'
}

function fmtFecha(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return iso
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mi = String(d.getMinutes()).padStart(2, '0')
  return `${dd}/${mm} ${hh}:${mi}`
}
</script>

<style scoped>
.bit-card {
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  padding: 10px 14px;
}

.bit-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.bit-title { font-size: 12px; font-weight: 800; color: var(--gray-800); }
.bit-count { font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.bit-loading { font-size: 12px; color: var(--gray-500); padding: 8px 0; }

.bit-list { list-style: none; padding: 0; margin: 0; }
.bit-item { display: flex; gap: 10px; padding: 7px 0; border-bottom: 1px solid var(--gray-100); }
.bit-item:last-child { border-bottom: none; }

.bit-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--gray-300); flex-shrink: 0; margin-top: 5px; }
.bit-dot.ok { background: var(--success); }
.bit-dot.warn { background: var(--warning); }
.bit-dot.bad { background: var(--danger); }

.bit-content { flex: 1; min-width: 0; }
.bit-line1 { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.bit-accion { font-size: 12px; font-weight: 700; color: var(--gray-800); text-transform: capitalize; }
.bit-nivel, .bit-estado { font-size: 10px; font-weight: 700; padding: 1px 7px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.bit-fecha { font-size: 10.5px; color: var(--gray-400); margin-left: auto; white-space: nowrap; }
.bit-user { font-size: 11px; color: var(--gray-500); margin-top: 2px; }
.bit-obs { font-size: 11.5px; color: var(--gray-600); margin-top: 3px; line-height: 1.4; }
</style>