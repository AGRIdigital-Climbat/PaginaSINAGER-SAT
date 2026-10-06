<template>
  <div class="input-group alta-select" :style="{ '--cat-c': color, '--cat-co': colorOsc, '--cat-suave': suave, '--cat-borde': bordeSuave }">
    <label v-if="etiqueta">{{ etiqueta }} <span v-if="requerido" class="sm-req">*</span></label>

    <select class="input" :value="String(modelValue ?? '')" :disabled="deshabilitado" @change="onChange">
      <option value="">{{ placeholderTexto }}</option>
      <option v-for="o in opciones" :key="String(o.id)" :value="String(o.id)">{{ p.etiqueta(o) }}</option>
      <option v-if="!deshabilitado" value="__agregar__" class="alta-op">＋ Agregar {{ p.singular }}…</option>
    </select>

    <slot />

    <p v-if="!sinVacio && !opciones.length && !deshabilitado && !cargando" class="alta-vacio">
      No hay {{ p.plural }} — elija «＋ Agregar {{ p.singular }}…» en el selector.
    </p>

    <transition name="alta-t">
      <div v-if="abierto" class="alta-form">
        <p class="alta-form-title">{{ p.titulo }}</p>

        <div class="alta-campos">
          <div v-for="c in p.campos" :key="c.n" class="alta-campo">
            <label>
              {{ c.l }}
              <span v-if="c.r" class="sm-req">*</span>
              <span v-else class="alta-optl">opcional</span>
            </label>
            <input class="input"
              :type="c.tipo === 'number' ? 'number' : 'text'"
              v-model="valores[c.n]"
              :maxlength="c.max ?? 255"
              :placeholder="c.ph ?? ''"
              @keyup.enter="crear" />
          </div>
        </div>

        <p v-if="mensaje" class="alta-error">⚠ {{ mensaje }}</p>

        <div class="alta-acciones">
          <button type="button" class="btn" :disabled="guardando" @click="cancelar">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="guardando || !listo" @click="crear">
            {{ guardando ? 'Guardando…' : 'Agregar y usar' }}
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { crearCrudSinb } from '../../api/crud'
import { mensajeError } from '../../api/env'

/* ═══ Selector con alta en línea — réplica del patrón de SinbCategoriaAlta
   («＋ Agregar …» como última opción del select + panel de creación debajo),
   generalizado a los demás catálogos del modal 3 de largo plazo.

   POST con el payload mínimo del spec 1.4.0:
     grupo          /sinb/grupo             { codigo, nombre, descripcion? }
     indicador      /sinb/indicador-natural { codigo, nombre_cientifico, nombre_comun?, id_grupo }
     caracteristica /sinb/caracteristica    { id_indicador_natural, caracteristica }
     comportamiento /sinb/comportamiento    { id_caracteristica, comportamiento }
     escenario      /sinb/escenario         { id_categoria, nombre, descripcion?, valor_min?, valor_max? }

   `extras` lleva el id del padre (id_grupo, id_indicador_natural, …) para que
   el registro nuevo nazca ya vinculado al nivel de la cascada elegido. ═══ */

export interface CampoAlta { n: string; l: string; r?: boolean; ph?: string; max?: number; tipo?: 'text' | 'number' }

type Recurso = 'grupo' | 'indicador' | 'caracteristica' | 'comportamiento' | 'escenario'

interface Preset {
  singular: string
  plural: string
  titulo: string
  campos: CampoAlta[]
  etiqueta: (o: any) => string
}

function etiquetaIndicador(o: any) {
  const base = o.nombre_comun || o.nombre_cientifico || o.codigo || o.id
  return o.nombre_comun && o.nombre_cientifico && o.nombre_comun !== o.nombre_cientifico
    ? `${o.nombre_comun} (${o.nombre_cientifico})`
    : String(base)
}

const PRESETS: Record<Recurso, { ruta: string } & Preset> = {
  grupo: {
    ruta: '/sinb/grupo',
    singular: 'grupo',
    plural: 'grupos de la cadena',
    titulo: 'Nuevo grupo de la cadena biocultural',
    campos: [
      { n: 'codigo', l: 'Código', r: true, ph: 'Ej. AVES', max: 30 },
      { n: 'nombre', l: 'Nombre', r: true, ph: 'Ej. Aves', max: 100 },
      { n: 'descripcion', l: 'Descripción', ph: 'Ej. Aves silvestres del altiplano' }
    ],
    etiqueta: (o) => (o.codigo ? `${o.nombre} · ${o.codigo}` : String(o.nombre ?? o.id))
  },
  indicador: {
    ruta: '/sinb/indicador-natural',
    singular: 'indicador',
    plural: 'indicadores naturales',
    titulo: 'Nuevo indicador natural del grupo elegido',
    campos: [
      { n: 'codigo', l: 'Código', r: true, ph: 'Ej. IND-014', max: 30 },
      { n: 'nombre_cientifico', l: 'Nombre científico', r: true, ph: 'Ej. Poospiza', max: 120 },
      { n: 'nombre_comun', l: 'Nombre común', ph: 'Ej. Pardillo', max: 120 }
    ],
    etiqueta: etiquetaIndicador
  },
  caracteristica: {
    ruta: '/sinb/caracteristica',
    singular: 'característica',
    plural: 'características',
    titulo: 'Nueva característica del indicador elegido',
    campos: [{ n: 'caracteristica', l: 'Característica', r: true, ph: 'Ej. Canto al amanecer', max: 150 }],
    etiqueta: (o) => String(o.caracteristica ?? o.id)
  },
  comportamiento: {
    ruta: '/sinb/comportamiento',
    singular: 'comportamiento',
    plural: 'comportamientos',
    titulo: 'Nuevo comportamiento de la característica elegida',
    campos: [{ n: 'comportamiento', l: 'Comportamiento', r: true, ph: 'Ej. Canta todos los días del periodo seco', max: 200 }],
    etiqueta: (o) => String(o.comportamiento ?? o.id)
  },
  escenario: {
    ruta: '/sinb/escenario',
    singular: 'escenario',
    plural: 'escenarios',
    titulo: 'Nuevo escenario de la categoría elegida',
    campos: [
      { n: 'nombre', l: 'Nombre', r: true, ph: 'Ej. Sequía severa', max: 100 },
      { n: 'descripcion', l: 'Descripción', ph: 'Ej. Sin lluvias durante toda la temporada' },
      { n: 'valor_min', l: 'Valor mínimo', tipo: 'number', ph: 'Ej. 0' },
      { n: 'valor_max', l: 'Valor máximo', tipo: 'number', ph: 'Ej. 10' }
    ],
    etiqueta: (o) => (o.valor_min != null ? `${o.nombre} (${o.valor_min}-${o.valor_max})` : String(o.nombre ?? o.id))
  }
}

const props = withDefaults(
  defineProps<{
    modelValue?: string | number
    recurso: Recurso
    opciones: any[]
    etiqueta?: string
    requerido?: boolean
    placeholder?: string
    cargando?: boolean
    deshabilitado?: boolean
    extras?: Record<string, any>
    sinVacio?: boolean
    color?: string
    colorOsc?: string
    suave?: string
    bordeSuave?: string
  }>(),
  {
    modelValue: '',
    etiqueta: '',
    requerido: false,
    placeholder: '— Seleccione —',
    cargando: false,
    deshabilitado: false,
    sinVacio: false,
    color: '#4D7C0F',
    colorOsc: '#365314',
    suave: '#F7FEE7',
    bordeSuave: '#D9F99D'
  }
)

const emit = defineEmits<{ 'update:modelValue': [id: string]; creado: [fila: any]; error: [msg: string] }>()

const p = PRESETS[props.recurso]

const abierto = ref(false)
const guardando = ref(false)
const mensaje = ref('')
const valores = reactive<Record<string, any>>({})

function limpiarValores() {
  for (const c of p.campos) valores[c.n] = c.tipo === 'number' ? '' : ''
}
limpiarValores()

const placeholderTexto = computed(() => (props.cargando ? 'Cargando…' : props.placeholder))

const listo = computed(() => p.campos.every((c) => !c.r || String(valores[c.n] ?? '').trim() !== ''))

function onChange(e: Event) {
  const el = e.target as HTMLSelectElement
  if (el.value === '__agregar__') {
    if (!abierto.value) { mensaje.value = ''; abierto.value = true }
    el.value = String(props.modelValue ?? '')
    return
  }
  emit('update:modelValue', el.value)
}

function cancelar() {
  abierto.value = false
  mensaje.value = ''
  limpiarValores()
}

async function crear() {
  const faltan = p.campos.filter((c) => c.r && String(valores[c.n] ?? '').trim() === '')
  if (faltan.length) { mensaje.value = `Complete: ${faltan.map((c) => c.l).join(', ')}.`; return }

  const body: any = { ...(props.extras ?? {}) }
  for (const c of p.campos) {
    const v = valores[c.n]
    if (v === '' || v === null || v === undefined) continue
    body[c.n] = c.tipo === 'number' ? Number(v) : String(v).trim()
  }

  guardando.value = true
  mensaje.value = ''
  try {
    const fila = await crearCrudSinb(p.ruta).crear(body)
    const id = String((fila as any)?.id ?? '')
    if (!id) { mensaje.value = 'El servidor no devolvió el identificador.'; return }
    emit('update:modelValue', id)
    emit('creado', fila)
    cancelar()
  } catch (e) {
    mensaje.value = mensajeError(e)
    emit('error', mensaje.value)
  } finally { guardando.value = false }
}
</script>

<style scoped>
.alta-select { min-width: 0; }

.alta-op { font-weight: 700; color: var(--cat-co, #365314); }
.alta-vacio { margin: 6px 0 0; font-size: 12.5px; color: var(--gray-400, #9CA3AF); }

.alta-form {
  margin-top: 10px;
  padding: 12px;
  border: 1px solid var(--cat-borde, #D9F99D);
  border-radius: 10px;
  background: var(--cat-suave, #F7FEE7);
}
.alta-form-title { margin: 0 0 10px; font-size: 13.5px; font-weight: 700; color: var(--cat-co, #365314); }
.alta-campos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 12px; }
.alta-campo { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.alta-campo label { font-size: 12.5px; font-weight: 700; color: var(--gray-600, #4B5563); }
.alta-optl { font-size: 11.5px; color: var(--gray-400, #9CA3AF); font-weight: 600; text-transform: none; }
.alta-error { margin: 10px 0 0; font-size: 12.5px; font-weight: 600; color: #B91C1C; }
.alta-acciones { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
.alta-acciones .btn-primary {
  background: var(--cat-c, #4D7C0F);
  border-color: var(--cat-c, #4D7C0F);
  color: #fff;
}
.alta-acciones .btn-primary:hover:not(:disabled) {
  background: var(--cat-co, #365314);
  border-color: var(--cat-co, #365314);
}

.alta-t-enter-active, .alta-t-leave-active { transition: opacity 0.16s ease, transform 0.16s ease; }
.alta-t-enter-from, .alta-t-leave-to { opacity: 0; transform: translateY(-6px); }

@media (max-width: 720px) { .alta-campos { grid-template-columns: 1fr; } }
</style>
