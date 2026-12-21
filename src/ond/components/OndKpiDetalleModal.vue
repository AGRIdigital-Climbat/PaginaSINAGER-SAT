<template>
  <Teleport to="body">
    <div v-if="visible" class="okd-overlay" @click.self="$emit('close')">
      <div class="okd-modal" role="dialog" aria-modal="true" :aria-label="`Detalle: ${card?.label || ''}`">
        <header class="okd-head">
          <div class="okd-head-left">
            <div class="okd-icon" :style="{ background: card?.bg || '#EFF6FF', color: card?.color || '#1A365D' }">
              <svg v-if="card?.iconPath" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="card.iconPath"></svg>
              <svg v-else width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
            </div>
            <div>
              <p class="okd-kicker">Detalle del indicador</p>
              <h2 class="okd-title">{{ card?.label }}</h2>
              <p class="okd-sub">{{ descripcion }}</p>
            </div>
          </div>
          <button type="button" class="okd-close" @click="$emit('close')" title="Cerrar">×</button>
        </header>

        <div class="okd-body">
          <div class="okd-kpi-row">
            <div class="okd-kpi-main">
              <span class="okd-kpi-label">Valor (filtros actuales)</span>
              <span class="okd-kpi-value"><OndKpiNum :valor="card?.valor" /></span>
            </div>
            <div class="okd-kpi-meta">
              <div class="meta-item"><span class="meta-k">Corte</span><span class="meta-v">{{ fmtFechaHora(ond.fechaCorte) || '—' }}</span></div>
              <div class="meta-item"><span class="meta-k">Fuente</span><span class="meta-v">{{ ond.fuente || '—' }}</span></div>
              <div class="meta-item">
                <span class="meta-k">Estado del dato</span>
                <span class="meta-v">
                  <span class="estado-pill" :data-estado="estadoDato.estado">{{ estadoDato.label }}</span>
                </span>
              </div>
            </div>
          </div>

          <p v-if="estadoDato.razon" class="okd-razon">
            <strong>Nota:</strong> {{ estadoDato.razon }}
          </p>

          <div v-if="card?.campos?.length" class="okd-block">
            <h3 class="okd-block-title">Composición</h3>
            <div class="comp-grid">
              <div v-for="c in composicion" :key="c.campo" class="comp-item">
                <span class="comp-label">{{ c.label }}</span>
                <span class="comp-value"><OndKpiNum :valor="c.valor" /></span>
                <span class="estado-pill sm" :data-estado="c.estado">{{ c.estadoLabel }}</span>
              </div>
            </div>
          </div>

          <div v-if="campoPrincipal" class="okd-block">
            <div class="okd-block-head">
              <h3 class="okd-block-title">Desglose por departamento</h3>
              <span class="okd-block-hint">Top departamentos según "{{ card?.label }}"</span>
            </div>
            <div v-if="ond.estados.porDepto?.cargando" class="okd-loading">Cargando desglose…</div>
            <div v-else-if="!desgloseDepto.length" class="okd-empty">Sin desglose por departamento para los filtros actuales.</div>
            <div v-else class="desglose-list">
              <div v-for="(r, i) in desgloseDepto" :key="r.nombre + '-' + i" class="desglose-row">
                <span class="desglose-rank">{{ i + 1 }}</span>
                <span class="desglose-name">{{ r.nombre }}</span>
                <div class="desglose-bar-wrap"><div class="desglose-bar" :style="{ width: r.pct + '%', background: card?.color || '#1A365D' }"></div></div>
                <span class="desglose-val">{{ fmtNum(r.valor) }}</span>
              </div>
            </div>
          </div>

          <div v-if="campoPrincipal" class="okd-block">
            <div class="okd-block-head">
              <h3 class="okd-block-title">Desglose por evento</h3>
              <span class="okd-block-hint">Eventos que aportan a este indicador</span>
            </div>
            <div v-if="ond.estados.porEvento?.cargando" class="okd-loading">Cargando desglose…</div>
            <div v-else-if="!desgloseEvento.length" class="okd-empty">Sin desglose por evento para los filtros actuales.</div>
            <div v-else class="desglose-list">
              <div v-for="(r, i) in desgloseEvento" :key="r.nombre + '-' + i" class="desglose-row">
                <span class="desglose-rank">{{ i + 1 }}</span>
                <span class="desglose-name">{{ r.nombre }}</span>
                <div class="desglose-bar-wrap"><div class="desglose-bar" :style="{ width: r.pct + '%', background: card?.color || '#D97706' }"></div></div>
                <span class="desglose-val">{{ fmtNum(r.valor) }}</span>
              </div>
            </div>
          </div>

          <div class="okd-block">
            <div class="okd-block-head">
              <h3 class="okd-block-title">Observaciones de impacto</h3>
              <span class="okd-block-hint">Detalle cualitativo reportado en EDAN ({{ observaciones.length }} grupo(s))</span>
            </div>
            <div v-if="!observaciones.length" class="okd-empty">No hay observaciones de impacto para los filtros actuales.</div>
            <div v-else class="obs-list">
              <article v-for="(g, gi) in observaciones" :key="gi" class="obs-group">
                <div class="obs-group-head">
                  <span class="obs-edan">{{ g.id_edan == null ? 'Sin EDAN asociado' : `EDAN #${g.id_edan}` }}</span>
                  <span class="obs-count">{{ (g.observaciones || []).length }} nota(s)</span>
                </div>
                <ul class="obs-items">
                  <li v-for="(txt, ti) in (g.observaciones || [])" :key="ti">{{ txt }}</li>
                </ul>
              </article>
            </div>
          </div>
        </div>

        <footer class="okd-foot">
          <span class="okd-foot-note">Los valores respetan los filtros aplicados en la barra superior.</span>
          <button type="button" class="okd-btn" @click="$emit('close')">Cerrar</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useOndStore } from '../stores/ond'
import OndKpiNum from './OndKpiNum.vue'
import { fmtFechaHora } from '../utils/columnas'

export interface KpiCardDef {
  label: string
  valor: number | null | undefined
  campo?: string | null          // campo principal en indicadores
  campos?: Array<{ campo: string; label: string }> // para tarjetas compuestas (suma)
  color?: string
  bg?: string
  iconPath?: string
  descripcion?: string
}

const props = defineProps<{ visible: boolean; card: KpiCardDef | null }>()
defineEmits<{ (e: 'close'): void }>()

const ond = useOndStore()

const campoPrincipal = computed(() => props.card?.campo || props.card?.campos?.[0]?.campo || null)

const descripcion = computed(() => {
  if (props.card?.descripcion) return props.card.descripcion
  const c = campoPrincipal.value
  const map: Record<string, string> = {
    municipios: 'Cantidad de municipios con afectación registrada.',
    provincias_afectadas: 'Provincias que registran al menos un municipio afectado.',
    comunidades: 'Comunidades/localidades reportadas con afectación.',
    familias_afectadas: 'Familias que sufrieron afectación (no implica pérdida total).',
    familias_damnificadas: 'Familias con daño severo/pérdida (damnificadas).',
    fallecidos: 'Personas fallecidas reportadas en eventos.',
    evacuados: 'Personas evacuadas reportadas.',
    viviendas_afectadas: 'Viviendas con daños pero no destruidas totalmente.',
    viviendas_destruidas: 'Viviendas destruidas o inhabitables.',
    has_afectadas: 'Hectáreas agrícolas afectadas.',
    has_perdidas: 'Hectáreas agrícolas perdidas.',
    ganado_afectadas: 'Cabezas de ganado afectadas.',
    ganado_perdido: 'Cabezas de ganado perdidas.',
    desaparecidos: 'Personas reportadas como desaparecidas.',
    departamentos_con_afectacion: 'Departamentos con al menos una afectación registrada.',
    desastre_departamental: 'Declaratorias de desastre a nivel departamental.',
    emergencia_departamental: 'Declaratorias de emergencia a nivel departamental.',
    desastre_municipal: 'Declaratorias de desastre a nivel municipal.',
    emergencia_municipal: 'Declaratorias de emergencia a nivel municipal.',
  }
  return (c && map[c]) || 'Indicador del consolidado OND con los filtros actuales.'
})

function estadoDe(campo?: string | null) {
  if (!campo) return { estado: 'reportado', label: 'Calculado', razon: '' }
  const info = (ond.indicadores as any)?.disponibilidad?.[campo]
  const estado = info?.estado || (props.card?.valor == null ? 'sin_registros' : 'reportado')
  const labels: Record<string, string> = {
    reportado: 'Reportado',
    cero_reportado: 'Cero reportado',
    sin_registros: 'Sin registros',
    no_disponible: 'No disponible',
    parcial: 'Parcial'
  }
  return { estado, label: labels[estado] || estado, razon: info?.razon || '' }
}

const estadoDato = computed(() => estadoDe(campoPrincipal.value))

const composicion = computed(() => {
  const campos = props.card?.campos || []
  return campos.map(c => {
    const v = (ond.indicadores as any)?.[c.campo]
    const e = estadoDe(c.campo)
    return { ...c, valor: v, estado: e.estado, estadoLabel: e.label }
  })
})

function nombreDepto(r: any) { return r?.departamento?.nombre || r?.nombre || r?.departamento_nombre || 'Sin nombre' }
function nombreEvento(r: any) { return r?.evento?.nombre || r?.nombre || r?.categoria || r?.grupo || 'Sin clasificar' }

function topPor(rows: any[], nombreFn: (r: any) => string, campo: string, max = 8) {
  const items = (rows || []).map(r => ({ nombre: nombreFn(r), valor: Number(r?.[campo]) }))
    .filter(x => Number.isFinite(x.valor) && x.valor > 0)
    .sort((a, b) => b.valor - a.valor)
    .slice(0, max)
  const maxVal = Math.max(1, ...items.map(i => i.valor))
  return items.map(i => ({ ...i, pct: Math.round((i.valor / maxVal) * 100) }))
}

const desgloseDepto = computed(() => {
  const c = campoPrincipal.value
  if (!c) return []
  // Para conteos geográficos el desglose por depto no aplica igual; igual mostramos si hay valor numérico.
  return topPor(ond.porDepto as any[], nombreDepto, c)
})

const desgloseEvento = computed(() => {
  const c = campoPrincipal.value
  if (!c) return []
  return topPor(ond.porEvento as any[], nombreEvento, c)
})

const observaciones = computed(() => {
  const list = (ond.indicadores as any)?.observaciones_impacto
  return Array.isArray(list) ? list : []
})

function fmtNum(v: any) {
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('es-BO')
}

watch(() => props.visible, async (v) => {
  if (!v) return
  // Cargar desgloses si faltan (para que el modal tenga "de dónde sale").
  const tareas: Promise<any>[] = []
  if (!ond.porDepto.length && !ond.estados.porDepto?.cargando) tareas.push(ond.cargarPorDepto())
  if (!ond.porEvento.length && !ond.estados.porEvento?.cargando) tareas.push(ond.cargarPorEvento())
  if (tareas.length) await Promise.allSettled(tareas)
})
</script>

<style scoped>
.okd-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.55); display: flex; align-items: center; justify-content: center; z-index: 1300; padding: 20px; }
.okd-modal { background: #fff; border-radius: 16px; width: min(980px, 100%); max-height: calc(100vh - 40px); overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.okd-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 18px 20px; border-bottom: 1px solid #e2e8f0; background: linear-gradient(180deg, #fbfdff 0%, #fff 100%); }
.okd-head-left { display: flex; gap: 14px; align-items: flex-start; }
.okd-icon { width: 46px; height: 46px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.okd-kicker { margin: 0; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
.okd-title { margin: 2px 0 4px; font-size: 20px; font-weight: 800; color: #0f172a; }
.okd-sub { margin: 0; font-size: 13px; color: #475569; line-height: 1.45; }
.okd-close { border: none; background: #f1f5f9; color: #334155; width: 34px; height: 34px; border-radius: 9px; font-size: 22px; line-height: 1; cursor: pointer; }
.okd-close:hover { background: #e2e8f0; }
.okd-body { padding: 18px 20px; overflow: auto; }
.okd-kpi-row { display: flex; gap: 18px; align-items: stretch; flex-wrap: wrap; margin-bottom: 14px; }
.okd-kpi-main { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; min-width: 220px; }
.okd-kpi-label { display: block; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 6px; }
.okd-kpi-value { font-size: 34px; font-weight: 800; color: #0f172a; line-height: 1; }
.okd-kpi-meta { display: flex; gap: 14px; flex-wrap: wrap; align-items: stretch; flex: 1; }
.meta-item { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; min-width: 180px; }
.meta-k { display: block; font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px; }
.meta-v { font-size: 12.5px; color: #1e293b; font-weight: 600; }
.estado-pill { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
.estado-pill[data-estado="cero_reportado"] { background: #eff6ff; color: #1d4ed8; border-color: #bfdbfe; }
.estado-pill[data-estado="sin_registros"] { background: #f8fafc; color: #475569; border-color: #cbd5e1; }
.estado-pill[data-estado="no_disponible"] { background: #fffbeb; color: #b45309; border-color: #fde68a; }
.estado-pill[data-estado="parcial"] { background: #f5f3ff; color: #6d28d9; border-color: #ddd6fe; }
.estado-pill.sm { font-size: 10px; padding: 2px 7px; }
.okd-razon { margin: 0 0 14px; padding: 10px 12px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 10px; font-size: 12.5px; }
.okd-block { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 14px; background: #fff; }
.okd-block-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
.okd-block-title { margin: 0 0 10px; font-size: 14px; font-weight: 800; color: #0f172a; }
.okd-block-head .okd-block-title { margin-bottom: 0; }
.okd-block-hint { font-size: 11.5px; color: #64748b; }
.okd-loading, .okd-empty { font-size: 12.5px; color: #64748b; padding: 10px 0; font-style: italic; }
.comp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.comp-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
.comp-label { font-size: 12px; color: #475569; font-weight: 600; }
.comp-value { font-size: 22px; font-weight: 800; color: #0f172a; }
.desglose-list { display: flex; flex-direction: column; gap: 8px; }
.desglose-row { display: grid; grid-template-columns: 28px minmax(120px, 220px) 1fr 90px; gap: 10px; align-items: center; }
.desglose-rank { font-size: 11px; color: #64748b; font-weight: 700; text-align: center; }
.desglose-name { font-size: 12.5px; color: #1e293b; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.desglose-bar-wrap { height: 8px; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
.desglose-bar { height: 100%; border-radius: 999px; min-width: 0; }
.desglose-val { font-size: 12.5px; font-weight: 700; color: #0f172a; text-align: right; font-variant-numeric: tabular-nums; }
.obs-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 10px; }
.obs-group { border: 1px solid #e2e8f0; border-radius: 10px; background: #f8fafc; padding: 10px 12px; }
.obs-group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.obs-edan { font-size: 12px; font-weight: 800; color: #1A365D; }
.obs-count { font-size: 10.5px; color: #64748b; font-weight: 600; }
.obs-items { margin: 0; padding-left: 18px; color: #334155; font-size: 12.5px; line-height: 1.45; }
.obs-items li + li { margin-top: 4px; }
.okd-foot { padding: 14px 20px; border-top: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; background: #fafafa; }
.okd-foot-note { font-size: 11.5px; color: #64748b; }
.okd-btn { padding: 9px 16px; border-radius: 9px; border: 1px solid #cbd5e1; background: #fff; color: #334155; font-size: 13px; font-weight: 700; cursor: pointer; }
.okd-btn:hover { background: #f8fafc; }
@media (max-width: 720px) {
  .desglose-row { grid-template-columns: 24px minmax(80px, 1fr) 72px; }
  .desglose-bar-wrap { grid-column: 1 / -1; }
  .okd-kpi-value { font-size: 28px; }
}
</style>
