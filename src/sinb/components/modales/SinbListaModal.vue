<template>
  <Teleport to="body">
    <div v-if="visible" class="rsm-overlay" @click.self="emit('close')">
      <div class="rsm-card" role="dialog" aria-modal="true" :aria-label="titulo">
        <div class="rsm-head" :style="acento ? { borderBottom: '3px solid ' + acento } : undefined">
          <div>
            <h3 class="rsm-titulo">
              <span v-if="acento" class="rsm-dot" :style="{ background: acento }"></span>{{ titulo }}
              <span class="rsm-count">{{ filas.length }} {{ filas.length === 1 ? 'fila' : 'filas' }}</span>
            </h3>
            <p v-if="sub" class="rsm-sub">{{ sub }}</p>
          </div>
          <button type="button" class="rsm-x" title="Cerrar" @click="emit('close')">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="rsm-body">
          <table class="sinb-table">
            <thead>
              <tr><th class="rsm-n">#</th><th v-for="c in cols" :key="c">{{ c }}</th></tr>
            </thead>
            <tbody>
              <tr
                v-for="(r, i) in filas"
                :key="i"
                :class="{ 'rsm-clic': filasClickeables }"
                @click="filasClickeables ? emit('filaClick', i) : undefined"
              >
                <td class="rsm-n">{{ i + 1 }}</td>
                <td v-for="(cel, j) in r" :key="j">
                  <span v-if="colorCelda(i, j)" class="rsm-dot" :style="{ background: colorCelda(i, j) }"></span>{{ cel }}
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="!filas.length" class="rsm-vacio">Sin registros para este filtro.</p>
        </div>
        <!-- Navegación tipo wizard (pasos): Anterior / Siguiente -->
        <div v-if="navegable" class="rsm-nav">
          <button type="button" class="rsm-btn" :disabled="(pasoActual ?? 0) <= 0" @click="emit('anterior')">← Anterior</button>
          <span class="rsm-paso">Paso {{ (pasoActual ?? 0) + 1 }} / {{ pasoTotal ?? 1 }}</span>
          <button type="button" class="rsm-btn" :disabled="(pasoActual ?? 0) + 1 >= (pasoTotal ?? 1)" @click="emit('siguiente')">Siguiente →</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
/* Modal de lista simple (título + subtítulo + tabla) para el drill-down de
   los paneles de gráficos SIN-B: "¿qué evento, cuándo y en qué municipios?". */

const props = defineProps<{
  visible: boolean
  titulo: string
  sub?: string
  cols: string[]
  filas: any[][]
  /** Muestra el pie de navegación entre pasos (wizard). */
  navegable?: boolean
  /** Paso actual (0-based) y total de pasos del wizard. */
  pasoActual?: number
  pasoTotal?: number
  /** Las filas son clicables (emiten `filaClick` con su índice). */
  filasClickeables?: boolean
  /** Color de acento del encabezado (punto + línea), p. ej. el del evento. */
  acento?: string
  /** Color por fila (punto en la 1ª celda), p. ej. el de cada evento. */
  filaColores?: (string | undefined)[]
  /** Color por celda [fila][columna], p. ej. severidad o serie del evento. */
  celdaColores?: (string | undefined)[][]
}>()

/** Punto de color de una celda: color específico o, si es la 1ª, el de su fila. */
function colorCelda(i: number, j: number): string | undefined {
  return props.celdaColores?.[i]?.[j] ?? (j === 0 ? props.filaColores?.[i] : undefined)
}

const emit = defineEmits<{
  close: []
  anterior: []
  siguiente: []
  filaClick: [i: number]
}>()
</script>

<style scoped>
.rsm-overlay {
  position: fixed; inset: 0; z-index: 1200;
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.rsm-card {
  background: #fff; border-radius: 16px;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.35);
  width: min(880px, 100%); max-height: 86vh;
  display: flex; flex-direction: column; overflow: hidden;
}
.rsm-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  padding: 18px 20px 12px; border-bottom: 1px solid #E5E7EB;
}
.rsm-titulo { margin: 0; font-size: 17px; font-weight: 800; color: #0F172A; display: flex; align-items: center; gap: 8px; }
.rsm-dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; display: inline-block; margin-right: 7px; vertical-align: middle; }
.rsm-count { font-size: 11.5px; font-weight: 700; color: #475569; background: #F1F5F9; border-radius: 999px; padding: 2px 9px; margin-left: 2px; }
.sinb-table .rsm-n { width: 50px; min-width: 50px; text-align: right; padding: 11px 12px 11px 6px; color: #9CA3AF; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.rsm-sub { margin: 4px 0 0; font-size: 12.5px; color: #6B7280; font-weight: 600; }
.rsm-x { border: 0; background: #F1F5F9; border-radius: 10px; padding: 7px; cursor: pointer; color: #334155; display: inline-flex; }
.rsm-x:hover { background: #E2E8F0; }
.rsm-body { overflow: auto; padding: 6px 20px 16px; }
.rsm-vacio { padding: 18px 0; text-align: center; color: #6B7280; font-size: 13px; }
.rsm-clic { cursor: pointer; }
.rsm-clic:hover td { background: #EEF2F0; }
.rsm-nav {
  display: flex; align-items: center; justify-content: center; gap: 14px;
  padding: 12px 20px; border-top: 1px solid #E5E7EB; background: #F9FAFB;
}
.rsm-btn {
  border: 1px solid #E5E7EB; background: #fff; color: #374151;
  border-radius: 10px; padding: 7px 14px; font-size: 13px; font-weight: 700; cursor: pointer;
}
.rsm-btn:hover:not(:disabled) { border-color: #15803D; color: #14532D; }
.rsm-btn:disabled { opacity: 0.45; cursor: default; }
.rsm-paso { font-size: 12.5px; font-weight: 700; color: #6B7280; }
</style>
