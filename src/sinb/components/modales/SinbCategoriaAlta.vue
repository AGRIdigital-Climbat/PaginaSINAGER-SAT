<template>
  <div class="cat-alta" :style="{ '--cat-c': color, '--cat-co': colorOsc, '--cat-suave': suave, '--cat-borde': bordeSuave }">
    <!-- Selector modo chips -->
    <div v-if="modo === 'chips'" class="sm-chips">
      <button v-for="c in categorias" :key="String(c.id)" type="button" class="sm-chip"
        :class="{ on: String(modelValue) === String(c.id) }"
        :style="String(modelValue) === String(c.id) ? { background: color, borderColor: color } : {}"
        @click="seleccionar(String(c.id))">
        {{ c.nombre }}
      </button>
      <button type="button" class="cat-mas" @click="alternar">＋ Agregar categoría</button>
    </div>

    <!-- Selector modo select (los 3 modales) -->
    <template v-else>
      <div class="input-group">
        <select class="input" :value="String(modelValue ?? '')" @change="onChange">
          <option value="">— Seleccione la categoría —</option>
          <option v-for="c in categorias" :key="String(c.id)" :value="String(c.id)">
            {{ c.nombre }}<template v-if="c.descripcion"> — {{ c.descripcion }}</template>
          </option>
          <option value="__agregar__" class="cat-op-agregar">＋ Agregar categoría…</option>
        </select>
        <p class="sm-hint">{{ hint }}</p>
      </div>
    </template>

    <p v-if="!cargando && !categorias.length && !abierto" class="cat-vacio">
      No hay categorías registradas. Elija «＋ Agregar categoría…» en el selector.
    </p>

    <!-- Alta en línea (hay internet: se crea y se usa de inmediato) -->
    <transition name="cat-form-t">
      <div v-if="abierto" class="cat-form">
        <p class="cat-form-title">Nueva categoría de pronóstico</p>

        <div class="sm-grid">
          <div class="input-group">
            <label>Nombre <span class="sm-req">*</span></label>
            <input class="input" v-model="nuevo.nombre" maxlength="100" placeholder="Ej. GRANIZO"
              @keyup.enter="crear" />
          </div>
          <div class="input-group">
            <label>Descripción <span class="sm-opt">opcional</span></label>
            <input class="input" v-model="nuevo.descripcion" maxlength="255" placeholder="Ej. Granizo en la zona alta" />
          </div>
        </div>

        <p v-if="mensaje" class="cat-error">⚠ {{ mensaje }}</p>

        <div class="cat-acciones">
          <button type="button" class="btn" :disabled="guardando" @click="cancelar">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="guardando || !nuevo.nombre.trim()" @click="crear">
            {{ guardando ? 'Guardando…' : 'Agregar y usar' }}
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { listarCatalogo, categoriasPronostico } from '../../api/catalogos'
import { mensajeError } from '../../api/env'

/* ═══ Selector + alta en línea del catálogo /sinb/categoria-pronostico.
   Compartido por los 3 modales de registro (aviso / corto / largo).
   Si el catálogo está vacío —o si hace falta una nueva— se crea aquí mismo
   y queda seleccionada, sin salir del modal. ═══ */

const props = withDefaults(
  defineProps<{
    modelValue?: string | number
    modo?: 'chips' | 'select'
    color?: string
    colorOsc?: string
    suave?: string
    bordeSuave?: string
    hint?: string
  }>(),
  {
    modelValue: '',
    modo: 'select',
    color: '#EA580C',
    colorOsc: '#9A3412',
    suave: '#FFF7ED',
    bordeSuave: '#FED7AA',
    hint: ''
  }
)

const emit = defineEmits<{ 'update:modelValue': [id: string]; error: [msg: string] }>()

const categorias = ref<any[]>([])
const cargando = ref(false)
const abierto = ref(false)
const guardando = ref(false)
const mensaje = ref('')

const nuevo = reactive({ nombre: '', descripcion: '' })

/** Última opción del select: «＋ Agregar categoría…». */
const VALOR_AGREGAR = '__agregar__'

function seleccionar(id: string) {
  emit('update:modelValue', id)
}

function onChange(e: Event) {
  const el = e.target as HTMLSelectElement
  if (el.value === VALOR_AGREGAR) {
    if (!abierto.value) alternar()
    el.value = String(props.modelValue ?? '')
    return
  }
  seleccionar(el.value)
}

function alternar() {
  abierto.value = !abierto.value
  mensaje.value = ''
}

function cancelar() {
  abierto.value = false
  mensaje.value = ''
  nuevo.nombre = ''
  nuevo.descripcion = ''
}

async function recargar() {
  cargando.value = true
  try {
    categorias.value = await listarCatalogo('/sinb/categoria-pronostico')
  } catch (e) {
    categorias.value = []
    emit('error', mensajeError(e))
  } finally { cargando.value = false }
}

async function crear() {
  const nombre = nuevo.nombre.trim()
  if (!nombre) { mensaje.value = 'Escriba el nombre de la categoría.'; return }
  guardando.value = true
  mensaje.value = ''
  try {
    const fila = await categoriasPronostico.crear({
      nombre,
      descripcion: nuevo.descripcion.trim() || null
    })
    await recargar()
    const id = String((fila as any)?.id ?? '')
    if (id) emit('update:modelValue', id)
    cancelar()
  } catch (e) {
    mensaje.value = mensajeError(e)
    emit('error', mensaje.value)
  } finally { guardando.value = false }
}

onMounted(recargar)
</script>

<style scoped>
/* ── Botón «＋ Agregar categoría»: contorno con el acento del modal ── */
.cat-mas {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 14px;
  border-radius: 9px;
  border: 1.5px solid var(--cat-co, #9A3412);
  background: #fff;
  color: var(--cat-co, #9A3412);
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1.2;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s, transform 0.1s;
}
.cat-mas:hover { background: var(--cat-co, #9A3412); color: #fff; }
.cat-mas:active { transform: translateY(1px); }

.sm-chips .cat-mas { border-radius: 999px; padding: 7px 15px; }

/* ── Aviso de catálogo vacío ── */
.cat-vacio { margin: 8px 0 0; font-size: 12.5px; color: var(--gray-400, #9CA3AF); }

/* ── Panel de alta en línea ── */
.cat-op-agregar { font-weight: 700; color: var(--cat-co, #9A3412); }
.cat-form {
  margin-top: 10px;
  padding: 12px;
  border: 1px solid var(--cat-borde, #FED7AA);
  border-radius: 10px;
  background: var(--cat-suave, #FFF7ED);
}
.cat-form-title { margin: 0 0 10px; font-size: 13.5px; font-weight: 700; color: var(--cat-co, #9A3412); }
.cat-error { margin: 10px 0 0; font-size: 12.5px; font-weight: 600; color: #B91C1C; }
.cat-acciones { display: flex; justify-content: flex-end; gap: 10px; margin-top: 12px; }
.cat-acciones .btn-primary {
  background: var(--cat-c, #EA580C);
  border-color: var(--cat-c, #EA580C);
  color: #fff;
}
.cat-acciones .btn-primary:hover:not(:disabled) {
  background: var(--cat-co, #9A3412);
  border-color: var(--cat-co, #9A3412);
}

.cat-form-t-enter-active, .cat-form-t-leave-active { transition: opacity 0.16s ease, transform 0.16s ease; }
.cat-form-t-enter-from, .cat-form-t-leave-to { opacity: 0; transform: translateY(-6px); }

.sm-req { color: #DC2626; }
.sm-opt { font-size: 11.5px; color: var(--gray-400, #9CA3AF); font-weight: 600; text-transform: none; }
</style>
