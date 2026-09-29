<template>
  <form class="ri-form" @submit.prevent="onSubmit">
    <div class="ri-section-title">Datos personales</div>
    <div class="ri-grid">
      <div class="input-group">
        <label class="required">Nombre</label>
        <input ref="nombreRef" v-model="form.nombre" type="text" class="input" :class="{ error: fieldErrors.nombre }" placeholder="Nombres" @blur="validarCampo('nombre')" />
        <span v-if="fieldErrors.nombre" class="ri-err">{{ fieldErrors.nombre }}</span>
      </div>
      <div class="input-group">
        <label class="required">Apellido</label>
        <input v-model="form.apellido" type="text" class="input" :class="{ error: fieldErrors.apellido }" placeholder="Apellidos" @blur="validarCampo('apellido')" />
        <span v-if="fieldErrors.apellido" class="ri-err">{{ fieldErrors.apellido }}</span>
      </div>
      <div class="input-group">
        <label>Cédula de identidad</label>
        <input v-model="form.numeroCi" type="text" class="input" :class="{ error: fieldErrors.numeroCi }" placeholder="Ej. 1234567 LP" @blur="validarCampo('numeroCi')" />
        <span v-if="fieldErrors.numeroCi" class="ri-err">{{ fieldErrors.numeroCi }}</span>
      </div>
      <div class="input-group">
        <label>Sexo</label>
        <RidaSegmented v-model="form.sexo" :options="OPCIONES_SEXO" />
      </div>
      <div class="input-group">
        <label>Fecha de nacimiento</label>
        <div class="ri-date">
          <input v-model="form.fechaNacimiento" type="date" class="input" :class="{ error: fieldErrors.fechaNacimiento }" @blur="validarCampo('fechaNacimiento')" />
          <span v-if="edad != null" class="ri-age">{{ edad }} años</span>
        </div>
        <span v-if="fieldErrors.fechaNacimiento" class="ri-err">{{ fieldErrors.fechaNacimiento }}</span>
      </div>
      <div class="input-group">
        <label>Teléfono</label>
        <input v-model="form.telefono" type="text" class="input" placeholder="Ej. 71234567" />
      </div>
    </div>

    <div class="ri-section-title">Información familiar</div>
    <div class="ri-grid ri-grid--familiar">
      <div class="input-group">
        <label>Parentesco</label>
        <select v-model="form.idParentesco" class="input">
          <option :value="null">Seleccionar</option>
          <option v-for="p in parentescos" :key="p.id" :value="p.id">{{ p.nombre }}</option>
        </select>
      </div>
      <RidaToggleCard
        v-model="form.esJefe"
        :disabled="jefeBloqueado || (jefeYaRegistrado && !form.esJefe)"
        label="Jefe/a de familia"
        :icon="ICON_JEFE"
      />
    </div>
    <p v-if="jefeYaRegistrado && !form.esJefe" class="ri-hint">
      Ya existe un jefe/a de familia registrado. Solo se permite uno por familia.
    </p>

    <div class="ri-section-title">Condiciones particulares</div>
    <div class="ri-toggle-grid">
      <RidaToggleCard v-if="esFemenino" v-model="flags.gestante" label="Gestante" :icon="ICON_GESTANTE">
        <div class="input-group">
          <label>Semanas de gestación</label>
          <input v-model.number="form.gestanteSemanas" type="number" min="1" max="42" class="input" placeholder="1 - 42" />
        </div>
      </RidaToggleCard>
      <RidaToggleCard v-if="esFemenino" v-model="flags.lactante" label="Lactante" :icon="ICON_LACTANTE">
        <div class="input-group">
          <label>Meses de lactancia</label>
          <input v-model.number="form.lactanteMeses" type="number" min="0" max="60" class="input" placeholder="0 - 60" />
        </div>
      </RidaToggleCard>
      <RidaToggleCard v-model="flags.discapacidad" label="Discapacidad" :icon="ICON_DISCAPACIDAD">
        <div class="input-group">
          <label>Tipo</label>
          <select v-model="form.idDiscapacidad" class="input">
            <option :value="null">Seleccionar</option>
            <option v-for="d in discapacidades" :key="d.id" :value="d.id">{{ d.nombre }}</option>
          </select>
        </div>
      </RidaToggleCard>
    </div>

    <p v-if="fieldErrors._general" class="ri-err">{{ fieldErrors._general }}</p>

    <div class="ri-actions">
      <button v-if="mostrarCancelar" type="button" class="btn btn-ghost" @click="emit('cancel')">Cancelar</button>
      <button type="submit" class="btn btn-primary" :disabled="guardando">
        {{ textoGuardar || (editando ? 'Guardar cambios' : 'Guardar integrante') }}
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import type { Integrante, IntegranteCreate, RidaCatalogoItem } from '../../types/rida'
import { calcularEdad, validarIntegrante } from '../../utils/rida'
import RidaSegmented from './RidaSegmented.vue'
import RidaToggleCard from './RidaToggleCard.vue'

const props = withDefaults(
  defineProps<{
    integrante?: Integrante | null
    parentescos: RidaCatalogoItem[]
    discapacidades: RidaCatalogoItem[]
    guardando?: boolean
    mostrarCancelar?: boolean
    jefeYaRegistrado?: boolean
    jefeBloqueado?: boolean
    textoGuardar?: string
  }>(),
  {
    integrante: null,
    guardando: false,
    mostrarCancelar: true,
    jefeYaRegistrado: false,
    jefeBloqueado: false,
    textoGuardar: ''
  }
)

const emit = defineEmits<{
  submit: [payload: IntegranteCreate]
  cancel: []
}>()

const ICON_SEXO_M = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="14" r="5"/><path d="M19 5l-5.4 5.4M19 5h-4M19 5v4"/></svg>'
const ICON_SEXO_F = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/></svg>'
const ICON_JEFE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.4H22l-6 4.5 2.3 7.1-6.3-4.6L6.3 21 8.6 14 2.6 9.4h7.6z"/></svg>'
const ICON_GESTANTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2"/><path d="M10 22v-6H8l1-6h6a4 4 0 014 4v2h-3"/></svg>'
const ICON_LACTANTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="3"/><path d="M6 21v-4a4 4 0 014-4h4a4 4 0 014 4v4"/></svg>'
const ICON_DISCAPACIDAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="4" r="2"/><path d="M9 8h6M12 8v6h5M12 14l-3 7"/></svg>'

const OPCIONES_SEXO = [
  { value: 'M', label: 'Masculino', icon: ICON_SEXO_M },
  { value: 'F', label: 'Femenino', icon: ICON_SEXO_F }
]

const form = reactive<{
  nombre: string
  apellido: string
  numeroCi: string | null
  sexo: string | null
  fechaNacimiento: string | null
  telefono: string | null
  idParentesco: number | null
  esJefe: boolean
  gestanteSemanas: number | null
  lactanteMeses: number | null
  idDiscapacidad: number | null
}>({
  nombre: '',
  apellido: '',
  numeroCi: null,
  sexo: null,
  fechaNacimiento: null,
  telefono: null,
  idParentesco: null,
  esJefe: false,
  gestanteSemanas: null,
  lactanteMeses: null,
  idDiscapacidad: null
})

const flags = reactive({ gestante: false, lactante: false, discapacidad: false })
const fieldErrors = reactive<Record<string, string>>({})
const editando = ref(false)
const nombreRef = ref<HTMLInputElement | null>(null)

const esFemenino = computed(() => form.sexo === 'F')
const edad = computed(() => calcularEdad(form.fechaNacimiento))

watch(
  () => form.sexo,
  (s) => {
    if (s !== 'F') {
      flags.gestante = false
      flags.lactante = false
      form.gestanteSemanas = null
      form.lactanteMeses = null
    }
  }
)

function limpiarErrores() {
  Object.keys(fieldErrors).forEach((k) => delete fieldErrors[k])
}

function reset(i: Integrante | null) {
  editando.value = !!i
  form.nombre = i?.nombre || ''
  form.apellido = i?.apellido || ''
  form.numeroCi = i?.numeroCi ?? null
  form.sexo = i?.sexo ?? null
  form.fechaNacimiento = i?.fechaNacimiento ?? null
  form.telefono = i?.telefono ?? null
  form.idParentesco = i?.idParentesco ?? null
  form.esJefe = props.jefeBloqueado ? true : i ? (i.esJefe ?? false) : !props.jefeYaRegistrado
  form.gestanteSemanas = i?.gestanteSemanas ?? null
  form.lactanteMeses = i?.lactanteMeses ?? null
  form.idDiscapacidad = i?.idDiscapacidad ?? null
  flags.gestante = i?.gestanteSemanas != null
  flags.lactante = i?.lactanteMeses != null
  flags.discapacidad = i?.idDiscapacidad != null
  limpiarErrores()
}

watch(() => props.integrante, (i) => reset(i), { immediate: true })

onMounted(() => {
  nextTick(() => nombreRef.value?.focus())
})

function validarCampo(campo: string) {
  const v = validarIntegrante(buildPayload())
  delete fieldErrors[campo]
  const msg = v.errores.find((e) => {
    const t = e.toLowerCase()
    if (campo === 'nombre') return t.includes('nombre')
    if (campo === 'apellido') return t.includes('apellido')
    if (campo === 'numeroCi') return t.includes('cédula')
    if (campo === 'fechaNacimiento') return t.includes('nacimiento')
    return false
  })
  if (msg) fieldErrors[campo] = msg
}

function buildPayload(): IntegranteCreate {
  return {
    nombre: String(form.nombre || '').trim(),
    apellido: String(form.apellido || '').trim(),
    numeroCi: form.numeroCi || null,
    sexo: form.sexo || null,
    fechaNacimiento: form.fechaNacimiento || null,
    telefono: form.telefono || null,
    idParentesco: form.idParentesco ?? null,
    esJefe: props.jefeBloqueado ? true : !!form.esJefe,
    gestanteSemanas: flags.gestante && form.sexo === 'F' ? form.gestanteSemanas ?? null : null,
    lactanteMeses: flags.lactante ? form.lactanteMeses ?? null : null,
    idDiscapacidad: flags.discapacidad ? form.idDiscapacidad ?? null : null
  }
}

function onSubmit() {
  const payload = buildPayload()
  const v = validarIntegrante(payload)
  limpiarErrores()
  if (!v.valido) {
    v.errores.forEach((e) => {
      const t = e.toLowerCase()
      if (t.includes('nombre')) fieldErrors.nombre = e
      else if (t.includes('apellido')) fieldErrors.apellido = e
      else if (t.includes('cédula')) fieldErrors.numeroCi = e
      else if (t.includes('nacimiento')) fieldErrors.fechaNacimiento = e
      else fieldErrors._general = e
    })
    return
  }
  emit('submit', payload)
}
</script>

<style scoped>
.ri-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ri-section-title {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--rida);
  margin: 16px 0 4px;
}
.ri-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
}
.ri-grid--familiar {
  align-items: end;
}
.ri-date {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ri-age {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--rida-accent);
  background: var(--rida-light);
  padding: 4px 10px;
  border-radius: 20px;
  white-space: nowrap;
}
.ri-err {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--danger);
  margin-top: 4px;
}
.ri-hint {
  font-size: 12px;
  color: var(--warning);
  font-weight: 600;
  margin-top: -4px;
}
.ri-toggle-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
}
.ri-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
}
</style>
