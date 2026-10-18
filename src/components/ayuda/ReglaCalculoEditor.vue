<template>
  <Teleport to="body">
    <div v-if="open" class="rce-overlay" @click.self="cerrar">
      <div class="rce-panel">
        <header class="rce-header">
          <div>
            <h2>{{ esEdicion ? 'Editar regla de cálculo' : 'Nueva regla de cálculo' }}</h2>
            <p class="rce-sub">Configura cómo el motor calcula los artículos de ayuda humanitaria.</p>
          </div>
          <button class="btn-close" @click="cerrar">&times;</button>
        </header>

        <div class="rce-body">
          <div v-if="error" class="rce-alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            {{ error }}
          </div>

          <div class="rce-layout">
            <!-- ═══════ Columna: formulario ═══════ -->
            <section class="rce-form">
              <h3 class="rce-sec">Información general</h3>
              <div class="rce-grid">
                <label class="rce-field">
                  <span>Código de la regla</span>
                  <input v-model.trim="form.codigo" class="input" placeholder="RACION_ALIMENTARIA_REGIONAL" />
                  <small>Referencia interna. No se envía al servidor.</small>
                </label>
                <label class="rce-field">
                  <span>Ámbito <em>*</em></span>
                  <select v-model="form.criterio_aplicacion" class="input">
                    <option value="POR_FAMILIA">Por familia</option>
                    <option value="POR_INTEGRANTE">Por integrante</option>
                    <option value="POR_CONDICION_ESPECIAL">Por condición especial</option>
                  </select>
                </label>
                <label class="rce-field rce-col-full">
                  <span>Nombre <em>*</em></span>
                  <input v-model.trim="form.nombre_regla" class="input" placeholder="Ración alimentaria regional" />
                </label>
                <label class="rce-field rce-col-full">
                  <span>Descripción</span>
                  <textarea v-model="form.descripcion" class="input" rows="2" maxlength="500"></textarea>
                  <small>{{ form.descripcion.length }}/500 · No se envía al servidor.</small>
                </label>
              </div>

              <div class="rce-sec-row">
                <h3 class="rce-sec">Artículos de la regla</h3>
                <button type="button" class="btn btn-sm btn-secondary" @click="agregarDetalle">+ Agregar artículo</button>
              </div>
              <div class="rce-tabla">
                <div class="rce-tabla-head">
                  <span>Artículo</span>
                  <span>Cantidad base / día</span>
                  <span>Cant. mín</span>
                  <span>Cant. máx</span>
                  <span></span>
                </div>
                <div v-for="(d, i) in form.detalles" :key="i" class="rce-tabla-row">
                  <select v-model.number="d.id_articulo" class="input">
                    <option value="" disabled>Seleccione…</option>
                    <option v-for="a in articulos" :key="a.id_articulo" :value="a.id_articulo">
                      {{ nombreArticulo(a) }}
                    </option>
                  </select>
                  <input v-model.number="d.cantidad_base_diaria" type="number" min="0" step="0.01" class="input" placeholder="0" />
                  <input v-model.number="d.cantidad_min" type="number" min="0" step="0.01" class="input" placeholder="—" />
                  <input v-model.number="d.cantidad_max" type="number" min="0" step="0.01" class="input" placeholder="—" />
                  <button type="button" class="btn-remove" :disabled="form.detalles.length === 1" @click="quitarDetalle(i)" title="Quitar artículo">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              </div>

              <h3 class="rce-sec">Parámetros de cálculo</h3>
              <div class="rce-grid rce-grid-3">
                <label class="rce-field">
                  <span>Días de asistencia <em>*</em></span>
                  <input v-model.number="form.dias_duracion" type="number" min="1" step="1" class="input" />
                </label>
                <label class="rce-field">
                  <span>Redondeo</span>
                  <select v-model="form.redondeo" class="input">
                    <option value="ninguno">Ninguno</option>
                    <option value="techo">Techo</option>
                    <option value="piso">Piso</option>
                  </select>
                </label>
                <label class="rce-field">
                  <span>Prioridad</span>
                  <input v-model.number="form.prioridad" type="number" min="0" step="1" class="input" />
                  <small>Menor = se evalúa antes.</small>
                </label>
                <label class="rce-field">
                  <span>Orden</span>
                  <input v-model.number="form.orden" type="number" min="0" step="1" class="input" />
                </label>
                <label class="rce-field">
                  <span>Edad mínima (días)</span>
                  <input v-model.number="form.rango_edad_min_dias" type="number" min="0" step="1" class="input" placeholder="—" />
                </label>
                <label class="rce-field">
                  <span>Edad máxima (días)</span>
                  <input v-model.number="form.rango_edad_max_dias" type="number" min="0" step="1" class="input" placeholder="—" />
                </label>
                <label class="rce-field">
                  <span>Sexo</span>
                  <select v-model="form.sexo" class="input">
                    <option value="">Cualquiera</option>
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                  </select>
                </label>
                <label class="rce-check"><input type="checkbox" v-model="form.requiere_gestante" /> Solo gestantes</label>
                <label class="rce-check"><input type="checkbox" v-model="form.requiere_discapacidad" /> Solo con discapacidad</label>
                <label class="rce-check"><input type="checkbox" v-model="form.activo" /> Regla activa</label>
              </div>

              <div class="rce-formula">
                <span class="rce-formula-ic">∑</span>
                <div>
                  <b>Estrategia de cálculo</b>
                  <p>{{ formulaTexto }}</p>
                  <small>{{ ejemploTexto }}</small>
                </div>
              </div>
            </section>

            <!-- ═══════ Columna: simulador ═══════ -->
            <aside class="rce-aside">
              <div class="rce-result">
                <div class="rce-result-head"><span class="rce-check-ic">✓</span><b>Simulación</b></div>
                <label class="rce-field">
                  <span>{{ etiquetaPoblacion }} (N)</span>
                  <input v-model.number="simPoblacion" type="number" min="0" step="1" class="input" />
                </label>
                <div class="rce-result-rows">
                  <div v-for="(r, i) in simulacion" :key="i" class="rce-result-row">
                    <div class="rce-result-art">{{ r.articulo }}</div>
                    <div class="rce-result-num">{{ fmt(r.total) }} <small>{{ r.unidad }}</small></div>
                    <div class="rce-result-unit">{{ fmt(r.porUnidad) }} {{ r.unidad }} por {{ etiquetaPoblacionSingular }}</div>
                  </div>
                  <p v-if="!simulacion.length" class="rce-muted">Agregue al menos un artículo con cantidad base.</p>
                </div>
                <p class="rce-note">Resultado de referencia. No representa aprobación, reserva de inventario ni entrega.</p>
              </div>

              <div class="rce-summary">
                <h4>Resumen de la regla</h4>
                <div class="rce-sum-row"><span>Nombre</span><b>{{ form.nombre_regla || '—' }}</b></div>
                <div class="rce-sum-row"><span>Ámbito</span><b>{{ ambitoLabel }}</b></div>
                <div class="rce-sum-row"><span>Artículos</span><b>{{ detallesValidos.length }}</b></div>
                <div class="rce-sum-row"><span>Días</span><b>{{ num(form.dias_duracion) }}</b></div>
                <div class="rce-sum-row"><span>Redondeo</span><b>{{ form.redondeo }}</b></div>
                <div class="rce-sum-row"><span>Estado</span><b>{{ form.activo ? 'Activa' : 'Inactiva' }}</b></div>
              </div>

              <div class="rce-valid" :class="{ 'is-error': errores.length > 0 }">
                <h4>Validaciones</h4>
                <p v-if="!errores.length">✓ Configuración válida.</p>
                <p v-for="e in errores" :key="e">! {{ e }}</p>
              </div>
            </aside>
          </div>
        </div>

        <footer class="rce-footer">
          <button type="button" class="btn btn-secondary" @click="cerrar">Cancelar</button>
          <button type="button" class="btn btn-secondary" @click="reset">Restablecer</button>
          <button type="button" class="btn btn-primary" :disabled="guardando || errores.length > 0" @click="guardar">
            <span v-if="guardando" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ esEdicion ? 'Guardar cambios' : 'Crear regla' }}
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { catalogosAdminService } from '../../api/catalogosAdmin'
import type { CriterioAplicacionKit } from '../../types/ayudaHumanitaria'

interface DetalleForm {
  id_articulo: number | ''
  cantidad_base_diaria: number | ''
  cantidad_min: number | ''
  cantidad_max: number | ''
}

interface FormularioRegla {
  codigo: string
  nombre_regla: string
  descripcion: string
  criterio_aplicacion: CriterioAplicacionKit
  dias_duracion: number | ''
  redondeo: 'piso' | 'techo' | 'ninguno'
  prioridad: number | ''
  orden: number | ''
  activo: boolean
  rango_edad_min_dias: number | ''
  rango_edad_max_dias: number | ''
  requiere_gestante: boolean
  requiere_discapacidad: boolean
  sexo: '' | 'M' | 'F'
  detalles: DetalleForm[]
}

const props = defineProps<{
  open: boolean
  item?: any | null
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'saved'): void
}>()

const articulos = ref<any[]>([])
const guardando = ref(false)
const error = ref('')
const simPoblacion = ref<number | ''>(1)

function detalleVacio(): DetalleForm {
  return { id_articulo: '', cantidad_base_diaria: '', cantidad_min: '', cantidad_max: '' }
}

const form = reactive<FormularioRegla>({
  codigo: '',
  nombre_regla: '',
  descripcion: '',
  criterio_aplicacion: 'POR_FAMILIA',
  dias_duracion: 7,
  redondeo: 'techo',
  prioridad: 100,
  orden: 1,
  activo: true,
  rango_edad_min_dias: '',
  rango_edad_max_dias: '',
  requiere_gestante: false,
  requiere_discapacidad: false,
  sexo: '',
  detalles: [detalleVacio()]
})

const CFG_ID = 'id_regla'
const esEdicion = computed(() => props.item != null && props.item[CFG_ID] != null)

/* ═══════ Carga ═══════ */

watch(
  () => props.open,
  (abierto) => {
    if (abierto) {
      cargarArticulos()
      cargarFormulario()
    }
  }
)

async function cargarArticulos() {
  if (articulos.value.length) return
  try {
    articulos.value = await catalogosAdminService.articulosAyuda.listar()
  } catch {
    articulos.value = []
  }
}

function cargarFormulario() {
  error.value = ''
  simPoblacion.value = 1
  const it = props.item
  if (!it) {
    Object.assign(form, {
      codigo: '',
      nombre_regla: '',
      descripcion: '',
      criterio_aplicacion: 'POR_FAMILIA' as CriterioAplicacionKit,
      dias_duracion: 7,
      redondeo: 'techo' as const,
      prioridad: 100,
      orden: 1,
      activo: true,
      rango_edad_min_dias: '',
      rango_edad_max_dias: '',
      requiere_gestante: false,
      requiere_discapacidad: false,
      sexo: '' as const,
      detalles: [detalleVacio()]
    })
    return
  }
  form.codigo = it.codigo || codigoDesdeNombre(it.nombre_regla || '')
  form.nombre_regla = it.nombre_regla || ''
  form.descripcion = it.descripcion || ''
  form.criterio_aplicacion = it.criterio_aplicacion || 'POR_FAMILIA'
  form.dias_duracion = numOrBlank(it.dias_duracion)
  form.redondeo = it.redondeo || 'techo'
  form.prioridad = numOrBlank(it.prioridad, 100)
  form.orden = numOrBlank(it.orden, 1)
  form.activo = it.activo !== false
  form.rango_edad_min_dias = numOrBlank(it.rango_edad_min_dias)
  form.rango_edad_max_dias = numOrBlank(it.rango_edad_max_dias)
  form.requiere_gestante = it.requiere_gestante === true
  form.requiere_discapacidad = it.requiere_discapacidad === true
  form.sexo = it.sexo || ''
  const det = Array.isArray(it.detalles) ? it.detalles : []
  form.detalles = det.length
    ? det.map((d: any) => ({
        id_articulo: d.id_articulo ?? '',
        cantidad_base_diaria: numOrBlank(d.cantidad_base_diaria),
        cantidad_min: numOrBlank(d.cantidad_min),
        cantidad_max: numOrBlank(d.cantidad_max)
      }))
    : [detalleVacio()]
}

watch(
  () => form.nombre_regla,
  (n) => {
    if (!esEdicion.value && !form.codigo) form.codigo = codigoDesdeNombre(n)
  }
)

/* ═══════ Detalles ═══════ */

function agregarDetalle() {
  form.detalles.push(detalleVacio())
}

function quitarDetalle(i: number) {
  if (form.detalles.length > 1) form.detalles.splice(i, 1)
}

/* ═══════ Cálculos (solo vista) ═══════ */

const ambitoLabel = computed(() => {
  if (form.criterio_aplicacion === 'POR_FAMILIA') return 'Por familia'
  if (form.criterio_aplicacion === 'POR_INTEGRANTE') return 'Por integrante'
  return 'Por condición especial'
})

const etiquetaPoblacion = computed(() =>
  form.criterio_aplicacion === 'POR_FAMILIA' ? 'N.º de familias' : 'N.º de integrantes'
)

const etiquetaPoblacionSingular = computed(() =>
  form.criterio_aplicacion === 'POR_FAMILIA' ? 'familia' : 'integrante'
)

const dias = computed(() => {
  const n = Number(form.dias_duracion)
  return Number.isFinite(n) && n > 0 ? n : 0
})

const detallesValidos = computed(() => form.detalles.filter((d) => d.id_articulo !== ''))

const formulaTexto = computed(
  () => `Cantidad = cantidad base por día × ${dias.value || 'N'} días × ${etiquetaPoblacion.value.toLowerCase()}`
)

const ejemploTexto = computed(() => {
  const d = detallesValidos.value.find((x) => Number(x.cantidad_base_diaria) > 0)
  if (!d) return 'Seleccione un artículo y una cantidad base mayor que cero.'
  const base = Number(d.cantidad_base_diaria)
  const porUnidad = calcularCantidad(base * dias.value, numOrNull(d.cantidad_min), numOrNull(d.cantidad_max))
  return `${fmt(base)} × ${dias.value || 0} días = ${fmt(porUnidad)} por ${etiquetaPoblacionSingular.value}`
})

const simulacion = computed(() => {
  const poblacion = Number(simPoblacion.value) || 0
  return detallesValidos.value
    .filter((d) => Number(d.cantidad_base_diaria) > 0)
    .map((d) => {
      const base = Number(d.cantidad_base_diaria)
      const min = numOrNull(d.cantidad_min)
      const max = numOrNull(d.cantidad_max)
      const art = articulos.value.find((a) => Number(a.id_articulo) === Number(d.id_articulo))
      return {
        articulo: art ? nombreArticulo(art) : `#${d.id_articulo}`,
        unidad: art?.unidad_medida || art?.unidad || '',
        porUnidad: calcularCantidad(base * dias.value, min, max),
        total: calcularCantidad(base * dias.value * poblacion, min, max)
      }
    })
})

function calcularCantidad(cantidad: number, min: number | null, max: number | null): number {
  let n = cantidad
  if (min !== null && n < min) n = min
  if (max !== null && n > max) n = max
  if (form.redondeo === 'techo') n = Math.ceil(n)
  else if (form.redondeo === 'piso') n = Math.floor(n)
  return n
}

const errores = computed(() => {
  const e: string[] = []
  if (!form.nombre_regla.trim()) e.push('El nombre es obligatorio.')
  if (form.codigo && /\s/.test(form.codigo)) e.push('El código no debe contener espacios.')
  if (!detallesValidos.value.length) e.push('Agregue al menos un artículo.')
  for (const d of detallesValidos.value) {
    if (!(Number(d.cantidad_base_diaria) > 0)) e.push('Cada artículo debe tener una cantidad base mayor que cero.')
  }
  const ids = detallesValidos.value.map((d) => Number(d.id_articulo))
  if (new Set(ids).size !== ids.length) e.push('No repita el mismo artículo en dos filas.')
  const dias = Number(form.dias_duracion)
  if (!Number.isInteger(dias) || dias <= 0) e.push('Los días de asistencia deben ser un entero positivo.')
  return e
})

/* ═══════ Guardar ═══════ */

function construirPayload(): Record<string, any> {
  const payload: Record<string, any> = {
    nombre_regla: form.nombre_regla.trim(),
    criterio_aplicacion: form.criterio_aplicacion,
    dias_duracion: Number(form.dias_duracion),
    redondeo: form.redondeo,
    prioridad: Number(form.prioridad) || 0,
    orden: Number(form.orden) || 0,
    activo: form.activo,
    requiere_gestante: form.requiere_gestante,
    requiere_discapacidad: form.requiere_discapacidad,
    sexo: form.sexo || null,
    detalles: detallesValidos.value.map((d) => ({
      id_articulo: Number(d.id_articulo),
      cantidad_base_diaria: Number(d.cantidad_base_diaria),
      cantidad_min: numOrNull(d.cantidad_min),
      cantidad_max: numOrNull(d.cantidad_max)
    }))
  }
  const edadMin = numOrNull(form.rango_edad_min_dias)
  if (edadMin !== null) payload.rango_edad_min_dias = edadMin
  const edadMax = numOrNull(form.rango_edad_max_dias)
  if (edadMax !== null) payload.rango_edad_max_dias = edadMax
  return payload
}

async function guardar() {
  if (errores.value.length) return
  guardando.value = true
  error.value = ''
  try {
    const api = catalogosAdminService.reglasCalculo
    if (esEdicion.value) await api.actualizar(props.item[CFG_ID], construirPayload())
    else await api.crear(construirPayload())
    emit('saved')
    cerrar()
  } catch (e: any) {
    error.value = extraerError(e) || 'No se pudo guardar la regla.'
  } finally {
    guardando.value = false
  }
}

function cerrar() {
  emit('update:open', false)
}

function reset() {
  cargarFormulario()
}

/* ═══════ Utilidades ═══════ */

function numOrBlank(value: any, defecto: number | '' = ''): number | '' {
  if (value === null || value === undefined || value === '') return defecto
  const n = Number(value)
  return Number.isFinite(n) ? n : defecto
}

function numOrNull(value: any): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function nombreArticulo(a: any): string {
  return a?.nombre || a?.codigo || `#${a?.id_articulo}`
}

function codigoDesdeNombre(nombre: string): string {
  return (nombre || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

function fmt(n: any): string {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  return new Intl.NumberFormat('es-BO', { maximumFractionDigits: 3 }).format(v)
}

function num(v: any): string {
  if (v === '' || v === null || v === undefined) return '—'
  return String(v)
}

function extraerError(e: any): string {
  const d = e?.response?.data
  if (typeof d?.detail === 'string') return d.detail
  if (Array.isArray(d?.detail)) {
    return d.detail.map((v: any) => v?.msg || v?.message || JSON.stringify(v)).join(' · ')
  }
  if (typeof d?.message === 'string') return d.message
  if (typeof e?.message === 'string') return e.message
  return ''
}
</script>

<style scoped>
.rce-overlay {
  position: fixed; inset: 0; z-index: 1100; background: rgba(15,23,42,0.55);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}

.rce-panel {
  background: var(--white); border-radius: var(--radius-lg); width: 100%; max-width: 1040px;
  max-height: 92vh; display: flex; flex-direction: column; box-shadow: var(--shadow-xl);
}

.rce-header {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
  padding: 20px 24px; border-bottom: 1px solid var(--gray-100);
}
.rce-header h2 { font-size: 18px; font-weight: 700; color: var(--gray-900); }
.rce-sub { font-size: 13px; color: var(--gray-500); margin-top: 2px; }

.rce-body { padding: 22px 24px; overflow-y: auto; }

.rce-alert {
  display: flex; align-items: center; gap: 8px; margin-bottom: 16px; padding: 12px 14px;
  border-radius: var(--radius); background: var(--danger-light); color: var(--danger);
  font-size: 13px; font-weight: 600;
}

.rce-layout {
  display: grid; grid-template-columns: minmax(0, 1.75fr) minmax(280px, 1fr);
  gap: 22px; align-items: start;
}

.rce-sec { font-size: 14px; font-weight: 700; color: var(--gray-800); margin: 0 0 12px; }
.rce-sec:not(:first-child) { margin-top: 24px; }
.rce-sec-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.rce-sec-row .rce-sec { margin-bottom: 12px; }

.rce-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 18px; }
.rce-grid-3 { grid-template-columns: 1fr 1fr 1fr; }
.rce-col-full { grid-column: 1 / -1; }

.rce-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.rce-field > span { font-size: 13px; font-weight: 600; color: var(--gray-600); }
.rce-field small { font-size: 11px; color: var(--gray-400); }
em { font-style: normal; color: var(--danger); }

.rce-check {
  display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600;
  color: var(--gray-600); align-self: end; padding-bottom: 8px;
}
.rce-check input { width: 16px; height: 16px; }

.rce-tabla {
  border: 1px solid var(--gray-200); border-radius: var(--radius); overflow: hidden;
}
.rce-tabla-head, .rce-tabla-row {
  display: grid; grid-template-columns: 2fr 1.1fr 0.9fr 0.9fr 40px;
  gap: 10px; align-items: center; padding: 10px 12px;
}
.rce-tabla-head {
  background: var(--gray-50); font-size: 12px; font-weight: 700; color: var(--gray-500);
}
.rce-tabla-row { border-top: 1px solid var(--gray-100); }
.rce-tabla-row .input { padding: 8px 10px; font-size: 13px; }

.rce-formula {
  display: flex; gap: 12px; margin-top: 20px; padding: 16px;
  border: 1px solid var(--primary-200); background: var(--primary-50);
  border-radius: var(--radius); color: var(--primary);
}
.rce-formula-ic { font-size: 22px; line-height: 1; }
.rce-formula b { font-size: 13px; }
.rce-formula p { font-size: 13px; font-weight: 600; margin: 6px 0; color: var(--primary-light); }
.rce-formula small { font-size: 12px; color: var(--gray-500); }

.rce-aside { display: grid; gap: 14px; }
.rce-result {
  border: 1px solid var(--success-light); border-radius: var(--radius-md);
  background: linear-gradient(135deg, #f0fff7, #e5f8ee); padding: 16px;
}
.rce-result-head { display: flex; align-items: center; gap: 8px; color: var(--success-dark); margin-bottom: 12px; }
.rce-check-ic {
  display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%;
  background: var(--success); color: #fff; font-weight: 800; font-size: 13px;
}
.rce-result .rce-field > span { color: var(--success-dark); }
.rce-result-rows { margin-top: 12px; display: grid; gap: 10px; }
.rce-result-row {
  background: rgba(255, 255, 255, 0.75); border-radius: var(--radius); padding: 10px 12px;
}
.rce-result-art { font-size: 13px; font-weight: 600; color: var(--gray-700); }
.rce-result-num { font-size: 20px; font-weight: 800; color: var(--success-dark); }
.rce-result-num small { font-size: 12px; font-weight: 600; color: var(--gray-500); }
.rce-result-unit { font-size: 11.5px; color: var(--gray-500); }
.rce-muted { font-size: 12px; color: var(--gray-500); }
.rce-note {
  margin-top: 12px; padding: 10px; border-radius: var(--radius); background: var(--primary-50);
  color: var(--gray-600); font-size: 11.5px; line-height: 1.5;
}

.rce-summary, .rce-valid {
  border: 1px solid var(--gray-200); border-radius: var(--radius-md); padding: 14px 16px;
}
.rce-summary h4, .rce-valid h4 { font-size: 13px; font-weight: 700; color: var(--gray-800); margin-bottom: 8px; }
.rce-sum-row {
  display: grid; grid-template-columns: 90px 1fr; gap: 8px; padding: 7px 0;
  border-bottom: 1px solid var(--gray-100); font-size: 12px;
}
.rce-sum-row:last-child { border-bottom: none; }
.rce-sum-row span { color: var(--gray-500); }
.rce-sum-row b { font-weight: 600; overflow-wrap: anywhere; }

.rce-valid p { font-size: 12px; color: var(--success); line-height: 1.5; margin: 6px 0; }
.rce-valid.is-error p { color: var(--danger); }

.rce-footer {
  display: flex; justify-content: flex-end; gap: 10px; padding: 16px 24px;
  border-top: 1px solid var(--gray-100); background: var(--gray-50);
  border-radius: 0 0 var(--radius-md) var(--radius-md);
}

@media (max-width: 900px) {
  .rce-layout, .rce-grid, .rce-grid-3 { grid-template-columns: 1fr; }
  .rce-tabla-head { display: none; }
  .rce-tabla-row { grid-template-columns: 1fr 1fr; gap: 10px; }
}
</style>
