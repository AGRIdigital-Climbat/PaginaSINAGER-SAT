<template>
  <section v-if="esVisible" class="det-card">
    <div class="det-bar">
      <div class="det-bar-titulos">
        <h2 class="det-title">Necesidades calculadas por el motor</h2>
        <p class="det-sub">
          Genera las necesidades por familia a partir del empadronamiento y las reglas de necesidad (propuesta).
          El backend puede no exponer aún este cálculo; en ese caso se muestra el error sin interrumpir la vista.
        </p>
      </div>
      <span class="det-chip" :class="chipClase">{{ chipTexto }}</span>
    </div>

    <div v-if="cargando" class="det-loading">
      <div class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
      <span>Cargando necesidades calculadas…</span>
    </div>

    <template v-else>
      <p v-if="error" class="det-error">{{ error }}</p>

      <div class="det-toolbar">
        <button type="button" class="btn btn-secondary det-btn" :disabled="previewCargando || aplicando" @click="calcular">
          <span v-if="previewCargando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ previewCargando ? 'Calculando…' : 'Calcular necesidades' }}
        </button>
        <button type="button" class="btn btn-ghost det-btn" @click="usarMock">Datos de ejemplo</button>
        <span v-if="previewActivo && !persistido" class="det-hint">Vista previa — aún no se guarda.</span>
      </div>

      <div v-if="necesidades.length" class="det-tabla det-tabla--2">
        <div class="det-tabla-head">
          <h3>Necesidades por familia</h3>
          <span class="det-badge">{{ necesidades.length }}</span>
        </div>
        <div class="det-scroll">
          <table class="det-table det-table--edit">
            <thead>
              <tr>
                <th>Familia</th>
                <th>Localidad</th>
                <th>Artículo</th>
                <th>Categoría</th>
                <th class="num">Cantidad</th>
                <th>Unidad</th>
                <th>Fuente</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(n, i) in necesidades" :key="i">
                <td>{{ n.idFamilia ?? '—' }}</td>
                <td>{{ n.localidad || '—' }}</td>
                <td>{{ n.articulo }}</td>
                <td>{{ n.categoria || '—' }}</td>
                <td class="num det-strong">{{ n.cantidad }}</td>
                <td class="det-unidad">{{ n.unidad || '—' }}</td>
                <td>
                  <span v-if="n.fuente === 'manual'" class="det-fuente">manual</span>
                  <span v-else class="det-fuente" style="background:var(--success-light);color:var(--success)">motor</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <p v-else class="det-vacio">Todavía no hay necesidades calculadas. Pulsa "Calcular necesidades".</p>

      <div v-if="resumen" class="det-acciones" style="border-top:none;padding-top:0">
        <span class="det-meta">Familias: <strong>{{ resumen.familias }}</strong></span>
        <span class="det-meta">Artículos: <strong>{{ resumen.articulosDistintos }}</strong></span>
        <span class="det-meta">Unidades: <strong>{{ resumen.unidades }}</strong></span>
        <span class="det-spacer"></span>
        <button type="button" class="btn btn-primary det-btn" :disabled="!necesidades.length || aplicando" @click="aplicar">
          <span v-if="aplicando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ aplicando ? 'Aplicando…' : 'Aplicar necesidades' }}
        </button>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import type { NecesidadCalculada, NecesidadesPreview } from '../../types/ayudaHumanitaria'

const props = defineProps<{ idSolicitud: number | null }>()

const cargando = ref(false)
const error = ref('')
const necesidades = ref<NecesidadCalculada[]>([])
const resumen = ref<NecesidadesPreview['resumen']>(null)
const persistido = ref(false)
const previewActivo = ref(false)
const previewCargando = ref(false)
const aplicando = ref(false)

const esVisible = computed(() => props.idSolicitud != null)

async function cargar() {
  if (!props.idSolicitud) return
  cargando.value = true
  error.value = ''
  try {
    // Intento de carga silenciosa: si no hay expediente aún, no falla la vista
    const r = await ayudaHumanitariaService.previewNecesidades(props.idSolicitud).catch(() => null)
    if (r) {
      necesidades.value = r.necesidades || []
      resumen.value = r.resumen
      persistido.value = r.persistido
    }
  } catch (e: any) {
    // silencioso: el backend puede no exponer aún el endpoint
  } finally {
    cargando.value = false
  }
}

async function calcular() {
  if (!props.idSolicitud) return
  previewCargando.value = true
  error.value = ''
  try {
    const r: NecesidadesPreview = await ayudaHumanitariaService.previewNecesidades(props.idSolicitud)
    necesidades.value = r.necesidades || []
    resumen.value = r.resumen
    persistido.value = false
    previewActivo.value = true
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'No se pudieron calcular las necesidades.'
  } finally {
    previewCargando.value = false
  }
}

async function aplicar() {
  if (!props.idSolicitud) return
  aplicando.value = true
  error.value = ''
  try {
    const r: NecesidadesPreview = await ayudaHumanitariaService.ejecutarNecesidades(props.idSolicitud, true)
    necesidades.value = r.necesidades || []
    resumen.value = r.resumen
    persistido.value = r.persistido
    previewActivo.value = false
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'No se pudieron aplicar las necesidades.'
  } finally {
    aplicando.value = false
  }
}

function usarMock() {
  necesidades.value = [
    { idFamilia: 12, idLocalidad: 1, localidad: 'La Paz', idArticulo: 7, articulo: 'Arroz', categoria: 'Alimentos', cantidad: 1, unidad: 'kit', fuente: 'motor', idRegla: 5 },
    { idFamilia: 15, idLocalidad: 1, localidad: 'La Paz', idArticulo: 7, articulo: 'Arroz', categoria: 'Alimentos', cantidad: 1, unidad: 'kit', fuente: 'motor', idRegla: 5 },
    { idFamilia: 12, idLocalidad: 1, localidad: 'La Paz', idArticulo: 9, articulo: 'Aceite', categoria: 'Alimentos', cantidad: 2, unidad: 'L', fuente: 'motor', idRegla: 6 },
    { idFamilia: 20, idLocalidad: 2, localidad: 'El Alto', idArticulo: 10, articulo: 'Agua', categoria: 'Higiene', cantidad: 10, unidad: 'L', fuente: 'manual', idRegla: null }
  ]
  resumen.value = { familias: 3, articulosDistintos: 3, unidades: 14 }
  persistido.value = false
  previewActivo.value = true
  error.value = ''
}

const chipTexto = computed(() => {
  if (!necesidades.value.length) return 'Sin calcular'
  if (!persistido.value) return 'Vista previa'
  return `${necesidades.value.length} necesidades`
})

const chipClase = computed(() => {
  if (!necesidades.value.length) return ''
  if (!persistido.value) return 'mid'
  return 'ok'
})

watch(() => props.idSolicitud, cargar, { immediate: true })
</script>

<style scoped>
.det-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 16px 20px;
}
.det-bar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.det-title { margin: 0; font-size: 16px; font-weight: 800; color: var(--gray-800); }
.det-sub { margin: 3px 0 0; font-size: 12.5px; color: var(--gray-500); max-width: 640px; }
.det-chip {
  flex-shrink: 0;
  font-size: 11.5px;
  font-weight: 800;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--gray-100);
  color: var(--gray-600);
  white-space: nowrap;
}
.det-chip.mid { background: var(--warning-light); color: var(--warning); }
.det-chip.ok { background: var(--success-light); color: var(--success); }

.det-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--gray-500);
  padding: 14px 0 6px;
}
.det-error {
  margin: 12px 0 0;
  padding: 8px 12px;
  border-radius: var(--radius-md);
  background: var(--danger-light);
  color: var(--danger);
  font-size: 12.5px;
  font-weight: 600;
}

.det-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 14px 0 4px;
  flex-wrap: wrap;
}
.det-btn { font-size: 12.5px; font-weight: 700; }
.det-hint { font-size: 11.5px; color: var(--warning); font-weight: 600; }
.det-meta { font-size: 11.5px; color: var(--gray-500); white-space: nowrap; }
.det-meta strong { color: var(--gray-800); }

.det-tabla { margin-top: 14px; }
.det-tabla-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.det-tabla-head h3 { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-800); }
.det-badge {
  font-size: 11px;
  font-weight: 800;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--primary-100);
  color: var(--primary-light);
}
.det-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: var(--gray-600);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  padding: 4px 0;
}
.det-toggle svg { transition: transform 0.15s; }

.det-scroll {
  overflow-x: auto;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
}
.det-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}
.det-table th {
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--gray-500);
  background: var(--gray-50);
  padding: 8px 10px;
  white-space: nowrap;
  border-bottom: 1px solid var(--gray-200);
}
.det-table td {
  padding: 7px 10px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
  vertical-align: middle;
}
.det-table tr:last-child td { border-bottom: none; }
.det-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.det-table .mid { text-align: center; }
.det-strong { font-weight: 700; color: var(--gray-900); }
.det-kit { display: block; font-weight: 600; color: var(--gray-800); }
.det-criterio { font-size: 10px; color: var(--gray-400); text-transform: uppercase; letter-spacing: 0.03em; }
.det-unidad { color: var(--gray-500); font-size: 11.5px; }
.det-fuente {
  margin-left: 6px;
  font-size: 9.5px;
  font-weight: 800;
  text-transform: uppercase;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--warning-light);
  color: var(--warning);
}

.det-input {
  width: 96px;
  padding: 5px 8px;
  border: 1.5px solid var(--gray-200);
  border-radius: 7px;
  font-size: 12.5px;
  color: var(--gray-800);
  background: var(--white);
}
.det-input:focus {
  outline: none;
  border-color: var(--primary-light);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}
.det-input--txt { width: 100%; min-width: 160px; }
.det-vacio {
  font-size: 12.5px;
  color: var(--gray-500);
  padding: 12px 14px;
  border: 1px dashed var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
}

.det-acciones {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px dashed var(--gray-200);
  flex-wrap: wrap;
}
.det-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--gray-600);
  cursor: pointer;
}
.det-spacer { flex: 1 1 auto; }
</style>