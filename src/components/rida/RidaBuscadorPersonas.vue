<template>
  <div class="rbp" ref="root">
    <div class="rbp-box" :class="{ focus: enfocado, busy: cargando }">
      <svg class="rbp-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>

      <input
        ref="inputRef"
        :value="modelValue"
        type="text"
        class="rbp-input"
        maxlength="20"
        placeholder="Buscar por número de documento…"
        autocomplete="off"
        @input="onInput"
        @focus="enfocado = true; abrir()"
        @keydown.down.prevent="mover(1)"
        @keydown.up.prevent="mover(-1)"
        @keydown.enter.prevent="entrar"
        @keydown.esc="cerrar"
      />

      <span v-if="cargando" class="rbp-spin" aria-hidden="true"></span>

      <button
        v-if="modelValue"
        type="button"
        class="rbp-clear"
        title="Limpiar búsqueda"
        @click="limpiar"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>

    <div v-if="abierto && visible" class="rbp-drop">
      <div class="rbp-drop-head">
        <span v-if="cargando">Buscando personas…</span>
        <span v-else-if="resultados.length">
          {{ resultados.length }} persona{{ resultados.length === 1 ? '' : 's' }} encontrada{{ resultados.length === 1 ? '' : 's' }}
        </span>
        <span v-else>Sin coincidencias para “{{ modelValue }}”</span>
        <button v-if="modelValue" type="button" class="rbp-drop-clear" @click="limpiar">Limpiar</button>
      </div>

      <ul class="rbp-list" v-if="resultados.length">
        <li v-for="(p, idx) in resultados" :key="String(p.idIntegrante ?? idx)">
          <button
            type="button"
            class="rbp-item"
            :class="{ active: idx === activo }"
            @mouseenter="activo = idx"
            @click="seleccionar(p)"
          >
            <span class="rbp-avatar" :class="{ fem: p.sexo === 'F', jefe: p.esJefe }">
              {{ iniciales(p.nombre, p.apellido) }}
            </span>

            <span class="rbp-main">
              <span class="rbp-name">
                {{ [p.nombre, p.apellido].filter(Boolean).join(' ') || 'Sin nombre' }}
                <em v-if="p.esJefe" class="rbp-jefe">Jefe/a</em>
              </span>
              <span class="rbp-sub">
                <template v-if="p.numeroDocumento">
                  <b class="rbp-tipo">{{ p.tipoDocumento === 'CERTIFICADO' ? 'CERT' : 'CI' }}</b>
                  {{ p.numeroDocumento }}
                </template>
                <template v-if="p.parentescoNombre"> · {{ p.parentescoNombre }}</template>
                <template v-if="p.localidadNombre"> · {{ p.localidadNombre }}</template>
              </span>
            </span>

            <span class="rbp-meta">
              <span class="rbp-fam" v-if="p.idFamilia">Familia #{{ p.idFamilia }}</span>
              <span class="rbp-place">{{ p.municipioNombre || p.departamentoNombre || '' }}</span>
            </span>
          </button>
        </li>
      </ul>

      <div class="rbp-foot">
        Búsqueda por número de documento de integrantes empadronados · evita registros duplicados
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ridaService } from '../../api/rida'
import { mergeScopeParams } from '../../utils/scope'
import { iniciales } from '../../utils/rida'
import type { PersonaBusqueda } from '../../types/rida'

const props = withDefaults(
  defineProps<{
    modelValue?: string
    limit?: number
    minChars?: number
    /** Filtros extra (ej. id_municipio de la localidad del formulario) */
    extra?: Record<string, any>
  }>(),
  { modelValue: '', limit: 12, minChars: 3, extra: () => ({}) }
)

const emit = defineEmits<{
  'update:modelValue': [valor: string]
  select: [persona: PersonaBusqueda]
}>()

const root = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const abierto = ref(false)
const enfocado = ref(false)
const cargando = ref(false)
const resultados = ref<PersonaBusqueda[]>([])
const busqueda = ref('')
const activo = ref(-1)
const buscado = ref(false)

let timer: ReturnType<typeof setTimeout> | null = null
let seq = 0

const visible = computed(() => busqueda.value.trim().length >= props.minChars)

function onInput(e: Event) {
  const valor = (e.target as HTMLInputElement).value.replace(/[^0-9A-Za-zÀ-ÿ/ -]/g, '')
  ;(e.target as HTMLInputElement).value = valor
  emit('update:modelValue', valor)
  programar(valor)
}

function programar(valor: string) {
  if (timer) clearTimeout(timer)
  const q = valor.trim()
  busqueda.value = q
  activo.value = -1
  if (q.length < props.minChars) {
    resultados.value = []
    buscado.value = false
    cargando.value = false
    return
  }
  cargando.value = true
  timer = setTimeout(() => void ejecutar(q), 350)
}

async function ejecutar(q: string) {
  const miSeq = ++seq
  try {
    const lista = await ridaService.buscarPersonas(
      mergeScopeParams({ numeroDocumento: q, limit: props.limit, ...props.extra })
    )
    if (miSeq !== seq) return
    resultados.value = lista
    buscado.value = true
    abierto.value = true
  } catch {
    if (miSeq !== seq) return
    resultados.value = []
    buscado.value = true
  } finally {
    if (miSeq === seq) cargando.value = false
  }
}

function abrir() {
  if (visible.value) abierto.value = true
}

function cerrar() {
  abierto.value = false
  inputRef.value?.blur()
}

function limpiar() {
  emit('update:modelValue', '')
  programar('')
  abierto.value = false
  resultados.value = []
  nextTick(() => inputRef.value?.focus())
}

function mover(paso: number) {
  if (!resultados.value.length) return
  abierto.value = true
  const n = resultados.value.length
  activo.value = activo.value < 0 ? (paso > 0 ? 0 : n - 1) : (activo.value + paso + n) % n
}

function entrar() {
  if (activo.value >= 0 && resultados.value[activo.value]) {
    seleccionar(resultados.value[activo.value])
    return
  }
  if (resultados.value.length === 1) seleccionar(resultados.value[0])
}

function seleccionar(p: PersonaBusqueda) {
  emit('select', p)
  cerrar()
}

function alClickearFuera(e: MouseEvent) {
  if (root.value && !root.value.contains(e.target as Node)) abierto.value = false
}

watch(
  () => props.modelValue,
  (v) => {
    if (v !== undefined && v.trim() !== busqueda.value) programar(v)
  }
)

onMounted(() => document.addEventListener('mousedown', alClickearFuera))
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', alClickearFuera)
  if (timer) clearTimeout(timer)
})
</script>

<style scoped>
.rbp {
  position: relative;
  flex: 0 1 420px;
  min-width: 260px;
}
.rbp-box {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  border-radius: 999px;
  padding: 0 8px 0 14px;
  transition: var(--transition);
}
.rbp-box.focus {
  background: var(--white);
  border-color: var(--rida-accent);
  box-shadow: 0 0 0 3px var(--rida-light);
}
.rbp-icon { color: var(--gray-400); flex-shrink: 0; }
.rbp-input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  color: var(--gray-800);
  padding: 9px 0;
}
.rbp-input::placeholder { color: var(--gray-400); }
.rbp-clear {
  border: none;
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
  padding: 4px;
  display: flex;
  border-radius: 50%;
  transition: var(--transition);
}
.rbp-clear:hover { color: var(--danger); background: var(--danger-light); }
.rbp-spin {
  width: 14px;
  height: 14px;
  border: 2px solid var(--gray-200);
  border-top-color: var(--rida);
  border-radius: 50%;
  animation: rbpSpin 0.7s linear infinite;
  flex-shrink: 0;
}
@keyframes rbpSpin { to { transform: rotate(360deg); } }

.rbp-drop {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: min(560px, 90vw);
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-xl);
  z-index: 900;
  overflow: hidden;
  animation: rbpIn 0.15s ease;
}
@keyframes rbpIn {
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: translateY(0); }
}
.rbp-drop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 14px;
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--gray-500);
  background: var(--gray-50);
  border-bottom: 1px solid var(--gray-100);
}
.rbp-drop-clear {
  border: none;
  background: transparent;
  color: var(--rida);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  text-transform: none;
}
.rbp-drop-clear:hover { text-decoration: underline; }
.rbp-list {
  list-style: none;
  margin: 0;
  padding: 6px;
  max-height: 320px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.rbp-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  transition: var(--transition);
}
.rbp-item:hover,
.rbp-item.active {
  background: var(--rida-light);
  border-color: #BAE6FD;
}
.rbp-avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 800;
  background: var(--gray-200);
  color: var(--gray-600);
}
.rbp-avatar.fem { background: var(--purple-light); color: var(--purple); }
.rbp-avatar.jefe { background: var(--rida-accent); color: var(--white); }
.rbp-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.rbp-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--gray-800);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rbp-jefe {
  font-style: normal;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--rida);
  background: var(--rida-light);
  border-radius: 999px;
  padding: 1px 7px;
  margin-left: 6px;
  vertical-align: middle;
}
.rbp-sub { font-size: 11.5px; color: var(--gray-500); }
.rbp-tipo {
  font-weight: 800;
  color: var(--rida-dark);
  background: var(--rida-light);
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 10px;
  margin-right: 4px;
}
.rbp-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  flex-shrink: 0;
  text-align: right;
}
.rbp-fam {
  font-size: 11.5px;
  font-weight: 800;
  color: var(--rida-dark);
}
.rbp-place {
  font-size: 11px;
  color: var(--gray-400);
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rbp-foot {
  padding: 8px 14px;
  font-size: 11px;
  color: var(--gray-400);
  border-top: 1px solid var(--gray-100);
  background: var(--gray-50);
}

@media (max-width: 768px) {
  .rbp { flex: 1 1 100%; min-width: 0; }
  .rbp-drop { right: auto; left: 0; width: 100%; }
}
</style>
