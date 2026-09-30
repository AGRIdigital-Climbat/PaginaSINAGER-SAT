<template>
  <div class="rida-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">RIDA</h1>
        <p class="page-subtitle">
          EDAN aprobados que originan un RIDA. Habilítalos para crear el RIDA padre
          o abre los que ya están habilitados.
        </p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn btn-ghost" @click="cargar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>

    <!-- ═══════ FILTROS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group">
          <label>Municipio</label>
          <select v-model="filtroMunicipio" class="input" :disabled="municipios.length < 2">
            <option value="">Todos</option>
            <option v-for="m in municipios" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>

        <div class="filtro-group">
          <label>Estado del RIDA</label>
          <select v-model="filtroEstado" class="input">
            <option value="todos">Todos</option>
            <option value="habilitado">Habilitados</option>
            <option value="cerrado">Cerrados</option>
            <option value="disponible">Sin habilitar</option>
          </select>
        </div>

        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <!-- ═══════ BUSCADOR ═══════ -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busqueda" type="text" class="search-input" placeholder="Buscar por código de EDAN o tipo de evento..." />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <span class="result-count">{{ filtrados.length }} de {{ edanes.length }}</span>
    </div>

    <!-- ═══════ LISTA DE EDAN APROBADOS (GET /rida/edan-aprobados) ═══════ -->
    <div v-if="store.cargandoEdanes" class="rida-vacio-inline">Cargando EDAN aprobados…</div>

    <div v-else-if="!edanes.length" class="rida-vacio">
      <strong>No hay EDAN aprobados en tu alcance</strong>
      <p>Aprueba un EDAN consolidado para poder habilitar RIDA.</p>
    </div>

    <div v-else-if="!filtrados.length" class="rida-vacio">
      <strong>Ningún EDAN coincide con los filtros</strong>
      <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros">Limpiar filtros</button>
    </div>

    <div v-else class="rida-tabla-wrap">
      <table class="rida-tabla">
        <thead>
          <tr>
            <th>EDAN</th>
            <th>Municipio</th>
            <th>Tipo de evento</th>
            <th>Habilitación</th>
            <th class="rida-th-accion">Acción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in filtrados" :key="e.idEdan" :class="{ busy: store.guardando }">
            <td>
              <strong class="rida-codigo">{{ e.codigoEdan || `EDAN #${e.idEdan}` }}</strong>
            </td>
            <td>{{ e.municipioNombre || '—' }}</td>
            <td>{{ e.tipoEventoNombre || '—' }}</td>
            <td class="rida-fecha">
              <span v-if="e.fechaHabilitacion">{{ fecha(e.fechaHabilitacion) }}</span>
              <span v-else class="rida-sin-badge">—</span>
            </td>
            <td class="rida-td-accion">
              <button
                v-if="e.puedeHabilitar"
                type="button"
                class="btn btn-sm btn-habilitar"
                :disabled="store.guardando"
                @click="habilitar(e)"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                Habilitar
              </button>
              <button
                v-else-if="e.idEventoRida"
                type="button"
                class="btn btn-sm btn-success"
                @click="abrir(e)"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                Abrir
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useRidaEventosStore } from '../stores/ridaEventos'
import type { RidaEdanAprobado } from '../types/rida'

const router = useRouter()
const store = useRidaEventosStore()

const busqueda = ref('')
const filtroEstado = ref('todos')
const filtroMunicipio = ref('')
/** Municipios acumulados para que el filtro no se vacíe al aplicarlo. */
const municipios = ref<string[]>([])

const edanes = computed<RidaEdanAprobado[]>(() => store.edanAprobados)

function fecha(f: string | null | undefined): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

function estadoDe(e: RidaEdanAprobado): string {
  if (!e.ridaHabilitado) return 'disponible'
  return String(e.eventoEstadoCodigo || '').toLowerCase().includes('cerrad') ? 'cerrado' : 'habilitado'
}

const filtrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const mun = filtroMunicipio.value
  return edanes.value.filter((e) => {
    if (mun && (e.municipioNombre || '').trim() !== mun) return false
    if (filtroEstado.value !== 'todos' && estadoDe(e) !== filtroEstado.value) return false
    if (!q) return true
    return [e.codigoEdan, e.municipioNombre, e.tipoEventoNombre]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

watch(
  edanes,
  (items) => {
    const vistos = new Set(municipios.value)
    for (const i of items) {
      const n = (i.municipioNombre || '').trim()
      if (n) vistos.add(n)
    }
    municipios.value = [...vistos].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
    // UGR: un solo municipio en alcance, se deja fijo el filtro.
    if (!filtroMunicipio.value && items.length) {
      const nombres = [...new Set(items.map((i) => (i.municipioNombre || '').trim()).filter(Boolean))]
      if (nombres.length === 1) filtroMunicipio.value = nombres[0]
    }
  },
  { immediate: true }
)

function limpiarFiltros() {
  busqueda.value = ''
  filtroEstado.value = 'todos'
  filtroMunicipio.value = ''
}

async function cargar() {
  await store.cargarEdanAprobados()
}

/** Habilita RIDA: POST /rida/evento/{id_edan}/habilitar y abre el detalle. */
async function habilitar(e: RidaEdanAprobado) {
  const idEvento = await store.habilitarDesdeEdan(e.idEdan)
  if (idEvento) {
    router.push({ name: 'rida-evento-detalle', params: { id: String(idEvento) } })
  } else {
    await cargar()
  }
}

/** Abre el RIDA ya habilitado. */
function abrir(e: RidaEdanAprobado) {
  if (e.idEventoRida) {
    router.push({ name: 'rida-evento-detalle', params: { id: String(e.idEventoRida) } })
  }
}

onMounted(cargar)
</script>

<style scoped>
.rida-page {
  display: flex;
  flex-direction: column;
}
.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.page-head-actions { display: flex; gap: 8px; align-items: center; }
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; }

.rida-toast {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  border: 1px solid transparent;
}
.rida-toast.ok { background: #F0FDF4; border-color: #BBF7D0; color: #15803D; }
.rida-toast.error { background: #FEF2F2; border-color: #FECACA; color: #B91C1C; }
.rida-alert {
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 13px;
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #B91C1C;
}

/* Filtros (patrón de las demás rutas) */
.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}
.filtros-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}
.filtro-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 150px;
  flex: 1;
}
.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.filtro-group .input {
  padding: 8px 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: var(--white);
  color: var(--gray-800);
  transition: border-color 0.2s;
}
.filtro-group .input:focus {
  border-color: var(--primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.filtro-group .input:disabled {
  background: var(--gray-100);
  color: var(--gray-400);
  cursor: not-allowed;
}
.filtros-actions {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  padding-bottom: 2px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 480px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 0 12px;
  transition: var(--transition);
}
.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-100);
}
.search-input {
  border: none;
  outline: none;
  padding: 9px 0;
  font-family: inherit;
  font-size: 13px;
  background: transparent;
  color: var(--gray-800);
  flex: 1;
}
.search-clear {
  border: none;
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
  padding: 3px;
  display: flex;
}
.search-clear:hover { color: var(--gray-600); }
.result-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-400);
  white-space: nowrap;
}
@media (max-width: 768px) {
  .filtro-group { min-width: 100%; }
  .toolbar { flex-wrap: wrap; }
  .search-box { max-width: none; flex-basis: 100%; }
}

/* Botones de acción */
.btn-habilitar {
  background: var(--rida);
  color: var(--white);
}
.btn-habilitar:hover:not(:disabled) {
  background: var(--rida-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(41, 128, 185, 0.3);
}
.btn-success:hover:not(:disabled) {
  transform: translateY(-1px);
}

/* Tabla */
.rida-tabla-wrap {
  background: #fff;
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  overflow-x: auto;
}
.rida-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.rida-tabla thead th {
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--gray-500);
  padding: 12px 14px;
  border-bottom: 1px solid var(--gray-200);
  white-space: nowrap;
}
.rida-tabla tbody td {
  padding: 12px 14px;
  border-bottom: 1px solid var(--gray-200);
  color: var(--gray-700);
  vertical-align: middle;
}
.rida-tabla tbody tr:last-child td { border-bottom: none; }
.rida-tabla tbody tr:hover { background: var(--rida-light); }
.rida-tabla tbody tr.busy { opacity: 0.6; }
.rida-codigo { color: var(--gray-800); white-space: nowrap; }
.rida-fecha { color: var(--gray-500); white-space: nowrap; }
.rida-sin-badge { color: var(--gray-300); }
.rida-tabla thead th.rida-th-accion,
.rida-tabla tbody td.rida-td-accion {
  text-align: right;
}
.rida-tabla tbody td.rida-td-accion { white-space: nowrap; }

/* Vacíos */
.rida-vacio {
  background: #fff;
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 28px 20px;
  text-align: center;
}
.rida-vacio strong { display: block; font-size: 14px; color: var(--gray-700); margin-bottom: 4px; }
.rida-vacio p { font-size: 13px; color: var(--gray-500); margin: 0 0 8px; }
.rida-vacio-inline {
  background: #fff;
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 22px;
  text-align: center;
  font-size: 13px;
  color: var(--gray-500);
}
</style>
