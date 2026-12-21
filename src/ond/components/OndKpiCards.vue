<script setup lang="ts">
import { computed } from 'vue'
import { useOndStore } from '../stores/ond'
import OndKpiNum from './OndKpiNum.vue'
import type { KpiCardDef } from './OndKpiDetalleModal.vue'

/* Tarjetas KPI nacionales: afectadas != damnificadas, afectadas != perdidas. */
const ond = useOndStore()
const k = computed(() => ond.indicadores || {})
const cargando = computed(() => ond.estados.indicadores.cargando)

const emit = defineEmits<{
  (e: 'detalle', payload: KpiCardDef): void
}>()

const ICONOS: Record<string, string> = {
  muni: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/>',
  pueblo: '<circle cx="9" cy="7" r="3"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/><path d="M16 3.5a3.5 3.5 0 0 1 0 7M22 21v-2a5 5 0 0 0-3.5-4.8"/>',
  familia: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  alerta: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  cruz: '<path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6.5 5.5 5.5 0 0 1 21.5 12C19 16.5 12 21 12 21z"/>',
  gente: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>'
}

const primario = computed(() => [
  { label: 'Municipios afectados', valor: k.value.municipios, color: '#1A365D', bg: '#EFF6FF', icon: 'muni', campo: 'municipios' },
  { label: 'Provincias afectadas', valor: k.value.provincias_afectadas, color: '#0369A1', bg: '#F0F9FF', icon: 'muni', campo: 'provincias_afectadas' },
  { label: 'Comunidades', valor: k.value.comunidades, color: '#0F766E', bg: '#F0FDFA', icon: 'pueblo', campo: 'comunidades' },
  { label: 'Familias afectadas', valor: k.value.familias_afectadas, color: '#B45309', bg: '#FFFBEB', icon: 'familia', campo: 'familias_afectadas' },
  { label: 'Familias damnificadas', valor: k.value.familias_damnificadas, color: '#DC2626', bg: '#FEF2F2', icon: 'alerta', campo: 'familias_damnificadas' },
  { label: 'Fallecidos', valor: k.value.fallecidos, color: '#7C3AED', bg: '#F5F3FF', icon: 'cruz', campo: 'fallecidos' },
  { label: 'Evacuados', valor: k.value.evacuados, color: '#0369A1', bg: '#F0F9FF', icon: 'gente', campo: 'evacuados' }
])

/* Si ambos componentes son nulos, no se inventa un cero (MD §7). */
const sumaParcial = (a: any, b: any) => (a == null && b == null) ? null : Number(a || 0) + Number(b || 0)

const secundario = computed(() => [
  { label: 'Viviendas afectadas', valor: k.value.viviendas_afectadas, campo: 'viviendas_afectadas' },
  { label: 'Viviendas destruidas', valor: k.value.viviendas_destruidas, campo: 'viviendas_destruidas' },
  { label: 'Ha. agrícolas afectadas', valor: k.value.has_afectadas, campo: 'has_afectadas' },
  { label: 'Ha. agrícolas perdidas', valor: k.value.has_perdidas, campo: 'has_perdidas' },
  { label: 'Ganado afectado', valor: k.value.ganado_afectadas, campo: 'ganado_afectadas' },
  { label: 'Ganado perdido', valor: k.value.ganado_perdido, campo: 'ganado_perdido' },
  { label: 'Desaparecidos', valor: k.value.desaparecidos, campo: 'desaparecidos' },
  { label: 'Declaratorias dptales', valor: sumaParcial(k.value.desastre_departamental, k.value.emergencia_departamental), campos: [ { campo: 'desastre_departamental', label: 'Desastre departamental' }, { campo: 'emergencia_departamental', label: 'Emergencia departamental' } ] },
  { label: 'Declaratorias municipales', valor: sumaParcial(k.value.desastre_municipal, k.value.emergencia_municipal), campos: [ { campo: 'desastre_municipal', label: 'Desastre municipal' }, { campo: 'emergencia_municipal', label: 'Emergencia municipal' } ] },
  { label: 'Deptos. con afectación', valor: k.value.departamentos_con_afectacion, campo: 'departamentos_con_afectacion' }
])

function abrir(c: any) {
  emit('detalle', {
    label: c.label,
    valor: c.valor,
    campo: c.campo ?? null,
    campos: c.campos,
    color: c.color || '#1A365D',
    bg: c.bg || '#EFF6FF',
    iconPath: c.icon ? ICONOS[c.icon] : undefined,
    descripcion: c.descripcion
  })
}
</script>

<template>
  <div class="kpi-zona">
    <div v-if="cargando && !ond.indicadores" class="kpi-loading">Cargando indicadores nacionales…</div>
    <div class="kpi-grid">
      <div
        v-for="c in primario"
        :key="c.label"
        class="kpi-card clickable"
        @click="abrir(c)"
        @keydown.enter="abrir(c)"
        tabindex="0"
        role="button"
        :title="`Ver detalle de ${c.label}`"
      >
        <div class="kpi-icon" :style="{ background: c.bg, color: c.color }">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="ICONOS[c.icon]"></svg>
        </div>
        <div class="kpi-txt">
          <span class="kpi-valor"><OndKpiNum :valor="c.valor" /></span>
          <span class="kpi-label">{{ c.label }}</span>
        </div>
      </div>
    </div>
    <div class="kpi-mini-grid">
      <div
        v-for="c in secundario"
        :key="c.label"
        class="kpi-mini clickable"
        @click="abrir(c)"
        @keydown.enter="abrir(c)"
        tabindex="0"
        role="button"
        :title="`Ver detalle de ${c.label}`"
      >
        <span class="mini-valor"><OndKpiNum :valor="c.valor" /></span>
        <span class="mini-label">{{ c.label }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kpi-zona { margin-bottom: 18px; }
.kpi-loading { font-size: 12px; color: var(--gray-500, #64748b); margin-bottom: 8px; font-style: italic; }
.kpi-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px; margin-bottom: 12px; }
.kpi-card { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 12px; padding: 14px; display: flex; align-items: center; gap: 12px; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
.kpi-card.clickable, .kpi-mini.clickable { cursor: pointer; transition: transform .12s, box-shadow .12s, border-color .12s; }
.kpi-card.clickable:hover, .kpi-mini.clickable:hover { transform: translateY(-1px); box-shadow: 0 6px 14px rgba(15,23,42,.08); border-color: #cbd5e1; }
.kpi-card.clickable:focus-visible, .kpi-mini.clickable:focus-visible { outline: 2px solid #D97706; outline-offset: 2px; }
.kpi-icon { width: 42px; height: 42px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.kpi-txt { display: flex; flex-direction: column; min-width: 0; }
.kpi-valor { font-size: 20px; font-weight: 800; color: var(--gray-900, #0f172a); line-height: 1.15; }
.kpi-label { font-size: 10.5px; color: var(--gray-500, #64748b); font-weight: 600; text-transform: uppercase; letter-spacing: .02em; }
.kpi-mini-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.kpi-mini { background: #fff; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 10px; padding: 9px 12px; display: flex; flex-direction: column; gap: 1px; }
.mini-valor { font-size: 15px; font-weight: 800; color: var(--primary, #1A365D); }
.mini-label { font-size: 10.5px; color: var(--gray-500, #64748b); font-weight: 600; }
@media (max-width: 1200px) { .kpi-grid { grid-template-columns: repeat(3, 1fr); } .kpi-mini-grid { grid-template-columns: repeat(5, 1fr); } }
@media (max-width: 720px) { .kpi-grid { grid-template-columns: repeat(2, 1fr); } .kpi-mini-grid { grid-template-columns: repeat(2, 1fr); } }
</style>
