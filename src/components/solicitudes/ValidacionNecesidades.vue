<script setup lang="ts">
/* Bandeja de validación departamental (§4 del flujo).
 *
 * Muestra las necesidades ya registradas en RIDA por familia, que es el punto de
 * partida del proceso. El backend todavía NO expone la validación por necesidad
 * (`PATCH /rida/solicitudes/{id}/necesidades/{id}`): sin ese endpoint no hay
 * forma de registrar "validada / observada / cantidad ajustada" de forma
 * auditable, así que las acciones quedan visibles pero desactivadas.
 */
import { computed, ref, watch } from 'vue'
import { ridaNecesidadesService } from '../../api/ridaNecesidades'
import { fecha, mensajeError } from '../../utils/solicitudes'
import type { Necesidad } from '../../types/rida'

const props = defineProps<{ idFormulario: number | null }>()

/** El detalle reutiliza las filas ya cargadas para mostrar el total de familias. */
const emit = defineEmits<{ cargadas: [necesidades: Necesidad[]] }>()

type Filtro = 'todas' | 'prioridad-alta' | 'prioridad-media' | 'sin-cantidad'

const necesidades = ref<Necesidad[]>([])
const cargando = ref(false)
const error = ref('')
const filtro = ref<Filtro>('todas')
const busqueda = ref('')
const familiaAbierta = ref<number | null>(null)

const PRIORIDAD: Record<number, { etiqueta: string; clase: string }> = {
  1: { etiqueta: 'Alta', clase: 'prio-1' },
  2: { etiqueta: 'Media', clase: 'prio-2' },
  3: { etiqueta: 'Baja', clase: 'prio-3' }
}

function prioridad(n: Necesidad) {
  return PRIORIDAD[n.prioridad] ?? { etiqueta: `P${n.prioridad}`, clase: 'prio-0' }
}

function cantidad(n: Necesidad): number {
  const v = Number(n.cantidad)
  return Number.isFinite(v) ? v : 0
}

async function cargar() {
  if (!props.idFormulario) {
    necesidades.value = []
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const { rows } = await ridaNecesidadesService.listarPorFormularioPaginado(props.idFormulario, {
      limit: 200,
      todos: true
    })
    necesidades.value = rows
    emit('cargadas', rows)
  } catch (e: any) {
    console.error('[solicitudes] no se pudieron cargar las necesidades', e.response?.status, e.response?.data)
    error.value = mensajeError(e)
    necesidades.value = []
  } finally {
    cargando.value = false
  }
}

/* ═══════ Filtros y agrupación ═══════ */
const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return necesidades.value.filter((n) => {
    if (filtro.value === 'prioridad-alta' && n.prioridad !== 1) return false
    if (filtro.value === 'prioridad-media' && n.prioridad !== 2) return false
    if (filtro.value === 'sin-cantidad' && cantidad(n) > 0) return false
    if (!q) return true
    return [n.articuloNombre, n.categoriaNombre, n.articuloCodigo, String(n.idFamilia ?? '')]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q))
  })
})

/** Una fila por familia, con sus necesidades. */
const porFamilia = computed(() => {
  const mapa = new Map<number, { idFamilia: number; filas: Necesidad[]; total: number }>()
  for (const n of filtradas.value) {
    const key = n.idFamilia ?? -1
    const actual = mapa.get(key) ?? { idFamilia: key, filas: [], total: 0 }
    actual.filas.push(n)
    actual.total += cantidad(n)
    mapa.set(key, actual)
  }
  return [...mapa.values()].sort((a, b) => a.idFamilia - b.idFamilia)
})

/** Consolidado por artículo de la tabla: la lectura que necesita la nacional. */
const consolidado = computed(() => {
  const mapa = new Map<number, { nombre: string; unidad: string; categoria: string; cantidad: number; familias: Set<number> }>()
  for (const n of filtradas.value) {
    const key = n.idArticulo
    const actual = mapa.get(key) ?? {
      nombre: n.articuloNombre || `Artículo #${n.idArticulo}`,
      unidad: n.unidadDeMedida || '—',
      categoria: n.categoriaNombre || '—',
      cantidad: 0,
      familias: new Set<number>()
    }
    actual.cantidad += cantidad(n)
    if (n.idFamilia != null) actual.familias.add(n.idFamilia)
    mapa.set(key, actual)
  }
  return [...mapa.entries()]
    .map(([idArticulo, v]) => ({ idArticulo, ...v, familias: v.familias.size }))
    .sort((a, b) => b.cantidad - a.cantidad)
})

const totales = computed(() => ({
  familias: porFamilia.value.length,
  filas: filtradas.value.length,
  articulos: consolidado.value.length
}))

function alternarFamilia(id: number) {
  familiaAbierta.value = familiaAbierta.value === id ? null : id
}

watch(() => props.idFormulario, cargar, { immediate: true })
defineExpose({ recargar: cargar })
</script>

<template>
  <div class="sol-panel">
    <header class="sol-panel-head">
      <div>
        <h3>Necesidades por familia</h3>
        <p class="sol-panel-sub">
          Punto de partida del expediente: lo registrado en el empadronamiento, sin volver a digitarlo.
        </p>
      </div>
      <button type="button" class="btn btn-sm btn-ghost" :disabled="cargando" @click="cargar">Recargar</button>
    </header>

    <div class="sol-nota">
      <b>Validación departamental pendiente de backend.</b>
      Registrar “validada”, “observada” o una cantidad ajustada requiere el endpoint
      <code>PATCH /rida/solicitudes/{id}/necesidades/{idNecesidad}</code>. Mientras no exista, la bandeja es de
      lectura: los totales de abajo son los que la nacional revisará.
    </div>

    <div v-if="cargando" class="sol-hint">Cargando necesidades…</div>
    <div v-else-if="error" class="sol-error">{{ error }}</div>

    <template v-else>
      <div class="sol-kpis">
        <div class="sol-kpi"><strong>{{ totales.familias }}</strong><span>Familias con necesidades</span></div>
        <div class="sol-kpi"><strong>{{ totales.filas }}</strong><span>Necesidades</span></div>
        <div class="sol-kpi"><strong>{{ totales.articulos }}</strong><span>Artículos distintos</span></div>
      </div>

      <div class="sol-filtros">
        <input v-model="busqueda" type="search" class="sol-busca" placeholder="Buscar artículo o familia…" />
        <select v-model="filtro" class="sol-select">
          <option value="todas">Todas las prioridades</option>
          <option value="prioridad-alta">Prioridad alta</option>
          <option value="prioridad-media">Prioridad media</option>
          <option value="sin-cantidad">Sin cantidad</option>
        </select>
      </div>

      <p v-if="!filtradas.length" class="sol-hint">
        Este formulario no tiene necesidades registradas.
      </p>

      <template v-else>
        <div class="sol-tabla-wrap">
          <table class="sol-tabla">
            <thead>
              <tr>
                <th>Familia</th>
                <th>Necesidad</th>
                <th class="num">Cantidad</th>
                <th>Unidad</th>
                <th>Prioridad</th>
                <th class="sol-celda-accion">Validación</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="f in porFamilia" :key="f.idFamilia">
                <tr class="sol-fila-familia" @click="alternarFamilia(f.idFamilia)">
                  <td><b>FAM-{{ String(f.idFamilia).padStart(3, '0') }}</b></td>
                  <td colspan="5" class="sol-resumen-familia">
                    {{ f.filas.length }} necesidad(es) · {{ f.total }} unidad(es) en total
                    <span class="sol-caret" :class="{ 'sol-caret--open': familiaAbierta === f.idFamilia }">▾</span>
                  </td>
                  <td class="sol-celda-accion">
                    <span class="sol-pill sol-pill--off" title="Requiere el endpoint de validación por necesidad">
                      Pendiente
                    </span>
                  </td>
                </tr>
                <tr v-for="n in f.filas" :key="n.idNecesidad" :class="{ 'sol-fila-detalle': familiaAbierta === f.idFamilia }">
                  <td />
                  <td>
                    {{ n.articuloNombre || `Artículo #${n.idArticulo}` }}
                    <span v-if="n.categoriaNombre" class="sol-sub">· {{ n.categoriaNombre }}</span>
                  </td>
                  <td class="num">{{ cantidad(n) }}</td>
                  <td>{{ n.unidadDeMedida || '—' }}</td>
                  <td><span class="sol-prio" :class="prioridad(n).clase">{{ prioridad(n).etiqueta }}</span></td>
                  <td class="sol-celda-accion">
                    <div class="sol-acciones-off">
                      <button type="button" disabled title="Requiere backend">Validar</button>
                      <button type="button" disabled title="Requiere backend">Observar</button>
                    </div>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <h4 class="sol-subtitulo">Consolidado por artículo</h4>
        <div class="sol-tabla-wrap">
          <table class="sol-tabla">
            <thead>
              <tr>
                <th>Artículo</th>
                <th class="num">Familias</th>
                <th class="num">Cantidad total</th>
                <th>Unidad</th>
                <th>Categoría</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in consolidado" :key="a.idArticulo">
                <td>{{ a.nombre }}</td>
                <td class="num">{{ a.familias }}</td>
                <td class="num"><b>{{ a.cantidad }}</b></td>
                <td>{{ a.unidad }}</td>
                <td class="sol-sub">{{ a.categoria }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </template>

    <footer v-if="necesidades.length" class="sol-panel-foot">
      Fuente: <code>/rida/necesidades/formularios/{idFormulario}/necesidades</code> · consulta {{ fecha(new Date().toISOString()) }}
    </footer>
  </div>
</template>

<style scoped>
.sol-panel {
  background: var(--white, #fff);
  border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-md, 10px);
  padding: 16px;
}
.sol-panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sol-panel-head h3 { font-size: 14px; font-weight: 700; color: var(--gray-800, #1f2937); margin: 0 0 3px; }
.sol-panel-sub { font-size: 12px; color: var(--gray-500, #6b7280); margin: 0; }
.sol-panel-foot { margin-top: 12px; font-size: 11px; color: var(--gray-400, #9ca3af); }
.sol-panel-foot code { font-size: 10.5px; }
.sol-hint { padding: 16px; text-align: center; font-size: 13px; color: var(--gray-500, #6b7280); }
.sol-error { padding: 12px; font-size: 13px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }

.sol-nota {
  margin: 12px 0 0; padding: 10px 12px; font-size: 12px; line-height: 1.45;
  background: #fef3c7; color: #92400e; border-radius: 8px;
}
.sol-nota code { font-size: 11px; }

.sol-kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0; }
.sol-kpi {
  background: var(--gray-50, #f9fafb); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 8px; padding: 9px 11px; display: flex; flex-direction: column; gap: 2px;
}
.sol-kpi strong { font-size: 17px; color: var(--gray-800, #1f2937); }
.sol-kpi span { font-size: 11px; color: var(--gray-500, #6b7280); }

.sol-filtros { display: flex; gap: 8px; margin-bottom: 10px; }
.sol-busca, .sol-select {
  font-size: 12.5px; padding: 7px 10px; border-radius: 8px;
  border: 1px solid var(--gray-300, #d1d5db); background: var(--white, #fff); color: var(--gray-700, #374151);
}
.sol-busca { flex: 1; }

.sol-tabla-wrap { overflow-x: auto; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px; }
.sol-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.sol-tabla th {
  text-align: left; padding: 8px 10px; font-size: 11px; text-transform: uppercase;
  letter-spacing: .03em; color: var(--gray-500, #6b7280);
  background: var(--gray-50, #f9fafb); border-bottom: 1px solid var(--gray-200, #e5e7eb);
}
.sol-tabla td { padding: 7px 10px; border-bottom: 1px solid var(--gray-100, #f3f4f6); color: var(--gray-700, #374151); }
.sol-tabla .num { text-align: right; }
.sol-subtitulo { margin: 18px 0 8px; font-size: 12.5px; font-weight: 700; color: var(--gray-700, #374151); }

.sol-fila-familia { cursor: pointer; background: var(--gray-50, #f9fafb); }
.sol-fila-familia:hover { background: var(--gray-100, #f3f4f6); }
.sol-fila-familia td { font-size: 12px; }
.sol-resumen-familia { color: var(--gray-500, #6b7280); }
.sol-fila-detalle td { background: var(--white, #fff); }
.sol-sub { color: var(--gray-400, #9ca3af); font-size: 11.5px; }
.sol-caret { display: inline-block; margin-left: 6px; transition: transform .15s; }
.sol-caret--open { transform: rotate(180deg); }

.sol-prio { font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; }
.prio-1 { background: #fee2e2; color: #b91c1c; }
.prio-2 { background: #fef3c7; color: #92400e; }
.prio-3 { background: var(--gray-100, #f3f4f6); color: var(--gray-600, #4b5563); }
.prio-0 { background: var(--gray-100, #f3f4f6); color: var(--gray-500, #6b7280); }

.sol-celda-accion { text-align: right; white-space: nowrap; }
.sol-pill { font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.sol-pill--off { background: var(--gray-100, #f3f4f6); color: var(--gray-500, #6b7280); }
.sol-acciones-off { display: inline-flex; gap: 4px; }
.sol-acciones-off button {
  font-size: 10.5px; padding: 3px 8px; border-radius: 6px;
  border: 1px solid var(--gray-200, #e5e7eb); background: var(--gray-50, #f9fafb);
  color: var(--gray-400, #9ca3af); cursor: not-allowed;
}

@media (max-width: 768px) {
  .sol-kpis { grid-template-columns: 1fr; }
  .sol-filtros { flex-direction: column; }
}
</style>
