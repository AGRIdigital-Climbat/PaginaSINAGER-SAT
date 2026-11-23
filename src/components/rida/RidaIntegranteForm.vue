<template>
  <form class="ri-form" @submit.prevent="onSubmit">
    <section class="ri-panel">
      <div class="ri-panel-head">
        <span class="ri-panel-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        </span>
        <div>
          <h4 class="ri-panel-title">Buscar persona ya registrada</h4>
          <p class="ri-panel-sub">La búsqueda se realiza solo por número de documento (CI o certificado) para evitar duplicados.</p>
        </div>
      </div>

      <div class="ri-buscar">
        <input
          v-model="busquedaPersona"
          type="text"
          class="input"
          maxlength="20"
          placeholder="Ej. 1234567 LP"
          @input="soloDocumento"
          @keyup.enter="buscarPersona"
          @blur="ocultarResultados"
        />
        <button type="button" class="btn ri-btn-buscar" :disabled="buscandoPersona || busquedaPersona.trim().length < 3" @click="buscarPersona">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          {{ buscandoPersona ? 'Buscando…' : 'Buscar' }}
        </button>
      </div>

      <ul v-if="personas.length" class="ri-resultados">
        <li v-for="p in personas" :key="String(p.idIntegrante)">
          <button type="button" @mousedown.prevent="usarPersona(p)">
            <span class="ri-res-doc">
              <span class="ri-res-tipo" :class="p.tipoDocumento === 'CERTIFICADO' ? 'cert' : 'ci'">
                {{ p.tipoDocumento === 'CERTIFICADO' ? 'CERT' : 'CI' }}
              </span>
              <strong>{{ p.numeroDocumento || 'Sin documento' }}</strong>
            </span>
            <span class="ri-res-nombre">
              {{ [p.nombre, p.apellido].filter(Boolean).join(' ') || 'Sin nombre' }}
              <em v-if="p.localidadNombre || p.municipioNombre">
                {{ [p.localidadNombre, p.municipioNombre].filter(Boolean).join(' · ') }}
              </em>
            </span>
            <span class="ri-res-use">Usar</span>
          </button>
        </li>
      </ul>
      <p v-else-if="busquedaPersona.trim().length >= 3 && !buscandoPersona" class="ri-panel-empty">
        Sin coincidencias con “{{ busquedaPersona.trim() }}”. Puedes registrar a la persona de todos modos.
      </p>
    </section>

    <h4 class="ri-section-title">
      <span class="ri-section-icon">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>
      </span>
      Datos personales
    </h4>
    <div class="ri-grid">
      <div class="input-group">
        <label class="required">Nombre</label>
        <input ref="nombreRef" v-model="form.nombre" type="text" class="input" :class="{ error: fieldErrors.nombre }" placeholder="Nombres" @blur="validarCampo('nombre')" />
        <span class="ri-slot"><span v-if="fieldErrors.nombre" class="ri-err">{{ fieldErrors.nombre }}</span></span>
      </div>
      <div class="input-group">
        <label class="required">Apellido</label>
        <input v-model="form.apellido" type="text" class="input" :class="{ error: fieldErrors.apellido }" placeholder="Apellidos" @blur="validarCampo('apellido')" />
        <span class="ri-slot"><span v-if="fieldErrors.apellido" class="ri-err">{{ fieldErrors.apellido }}</span></span>
      </div>
      <div class="input-group">
        <label>Tipo de documento</label>
        <select v-model="form.tipoDocumento" class="input">
          <option v-for="t in TIPO_DOCUMENTO_OPCIONES" :key="t.value" :value="t.value">{{ t.label }}</option>
        </select>
        <span class="ri-slot"><span class="ri-hint--info">Cédula de identidad o certificado de nacimiento.</span></span>
      </div>
      <div class="input-group">
        <label>{{ form.tipoDocumento === 'CERTIFICADO' ? 'Nro. de certificado' : 'Nro. de cédula' }}</label>
        <input
          v-model="form.numeroDocumento"
          type="text"
          class="input"
          :class="{ error: fieldErrors.numeroDocumento }"
          maxlength="20"
          :placeholder="form.tipoDocumento === 'CERTIFICADO' ? 'Ej. 0012345' : 'Ej. 1234567 LP'"
          @blur="validarCampo('numeroDocumento')"
        />
        <span class="ri-slot">
          <span v-if="fieldErrors.numeroDocumento" class="ri-err">{{ fieldErrors.numeroDocumento }}</span>
          <span v-else class="ri-hint--info">Máx. 20 caracteres.</span>
        </span>
      </div>
      <div class="input-group">
        <label>Sexo</label>
        <RidaSegmented v-model="form.sexo" :options="OPCIONES_SEXO" />
        <span class="ri-slot"></span>
      </div>
      <div class="input-group">
        <label>Fecha de nacimiento</label>
        <div class="ri-date">
          <input v-model="form.fechaNacimiento" type="date" class="input" :class="{ error: fieldErrors.fechaNacimiento }" @blur="validarCampo('fechaNacimiento')" />
          <span v-if="edad != null" class="ri-age">{{ edad }} años</span>
        </div>
        <span class="ri-slot"><span v-if="fieldErrors.fechaNacimiento" class="ri-err">{{ fieldErrors.fechaNacimiento }}</span></span>
      </div>
      <div class="input-group">
        <label>Teléfono</label>
        <input v-model="form.telefono" type="text" class="input" placeholder="Ej. 71234567" />
        <span class="ri-slot"></span>
      </div>
    </div>

    <h4 class="ri-section-title">
      <span class="ri-section-icon">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.9"/></svg>
      </span>
      Información familiar
    </h4>
    <div class="ri-grid ri-grid--familiar">
      <div class="input-group">
        <label>Parentesco</label>
        <!--
          "Jefe/a de hogar" no se ofrece como elección libre: se deriva del rol.
          Si el valor actual es ese parentesco (la persona es jefe/a) se muestra
          igual para no ocultar el dato, pero queda fijo.
        -->
        <select
          v-model="form.idParentesco"
          class="input"
          :disabled="jefeBloqueado || form.esJefe"
          :title="form.esJefe ? 'El parentesco del jefe/a se asigna con el rol' : undefined"
        >
          <option :value="null">Seleccionar</option>
          <option v-for="p in parentescosVisibles" :key="p.id" :value="p.id">{{ p.nombre }}</option>
          <option v-if="parentescoJefeVisible" :value="idJefeCat">{{ nombreParentescoJefe }}</option>
        </select>
        <span class="ri-slot">
          <span v-if="jefeBloqueado" class="ri-hint--info">
            Fijado en <b>Jefe/a de hogar</b> por el rol de este hogar.
          </span>
          <span v-else-if="form.esJefe" class="ri-hint--info">
            Fijado en <b>Jefe/a de hogar</b> por el rol; desactívalo para elegir otro parentesco.
          </span>
        </span>
      </div>
      <div class="ri-rol">
        <label>Rol en la familia</label>
        <!--
          Paso 2 del modal: el rol ya está dado, así que se muestra como
          etiqueta fija en vez de un control (evita duplicar lo mismo que
          acaba de fijar el parentesco).
        -->
        <div v-if="jefeBloqueado" class="ri-rol-fijo">
          <span class="ri-rol-fijo-icon" v-html="ICON_JEFE"></span>
          <span class="ri-rol-fijo-label">Jefe/a de familia</span>
          <span class="ri-rol-fijo-check" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </span>
        </div>
        <RidaToggleCard
          v-else
          v-model="form.esJefe"
          :disabled="jefeYaRegistrado && !form.esJefe"
          label="Jefe/a de familia"
          :icon="ICON_JEFE"
        />
        <span class="ri-slot">
          <span v-if="jefeYaRegistrado && !form.esJefe" class="ri-warn">
            Ya existe un jefe/a registrado en esta familia.
          </span>
          <span v-else-if="jefeBloqueado" class="ri-hint--info">Se asignará como jefe/a de este hogar.</span>
          <span v-else-if="form.esJefe" class="ri-hint--info">Será el jefe/a de este hogar.</span>
        </span>
      </div>
    </div>

    <h4 class="ri-section-title">
      <span class="ri-section-icon">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v6c0 4.4-3 8-7 9-4-1-7-4.6-7-9V6l7-3z"/><path d="M12 9v4M12 16h.01"/></svg>
      </span>
      Condiciones particulares
      <span class="ri-section-note">Activa solo si aplica</span>
    </h4>
    <div class="ri-toggle-grid">
      <RidaToggleCard v-if="esFemenino" v-model="flags.gestante" label="Gestante" :icon="ICON_GESTANTE">
        <div class="input-group">
          <label>Semanas de gestación</label>
          <input v-model.number="form.gestanteSemanas" type="number" min="0" max="45" class="input" placeholder="0 - 45" />
        </div>
      </RidaToggleCard>
      <RidaToggleCard v-if="esFemenino" v-model="flags.lactante" label="Lactante" :icon="ICON_LACTANTE">
        <div class="input-group">
          <label>Meses de lactancia</label>
          <input v-model.number="form.lactanteMeses" type="number" min="0" max="36" class="input" placeholder="0 - 36" />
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
      <p v-if="!esFemenino" class="ri-toggle-hint">Selecciona <b>Femenino</b> para habilitar las condiciones de gestación y lactancia.</p>
    </div>

    <p v-if="fieldErrors._general" class="ri-err ri-err--general">{{ fieldErrors._general }}</p>
  </form>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import type {
  Integrante,
  IntegranteCreate,
  PersonaBusqueda,
  RidaCatalogoItem,
  TipoDocumento
} from '../../types/rida'
import { ridaService } from '../../api/rida'
import { calcularEdad, idParentescoJefe, TIPO_DOCUMENTO_OPCIONES, validarIntegrante } from '../../utils/rida'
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
  tipoDocumento: TipoDocumento
  numeroDocumento: string | null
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
  tipoDocumento: 'CARNET',
  numeroDocumento: null,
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

const busquedaPersona = ref('')
const personas = ref<PersonaBusqueda[]>([])
const buscandoPersona = ref(false)

const esFemenino = computed(() => form.sexo === 'F')
const edad = computed(() => calcularEdad(form.fechaNacimiento))

/* ---------------------------------------------------------------------------
 * Jefatura ↔ parentesco: el toggle `esJefe` es la única fuente de verdad y el
 * parentesco "Jefe/a de hogar" se deriva de él (nunca se elige libremente).
 * ------------------------------------------------------------------------- */

/** Id del parentesco "Jefe/a de hogar" del catálogo vigente (null si no está). */
const idJefeCat = computed(() => idParentescoJefe(props.parentescos))

/** Opciones del select sin el parentesco de jefe. */
const parentescosVisibles = computed(() =>
  props.parentescos.filter((p) => p.id !== idJefeCat.value)
)

/** Se muestra la opción de jefe solo si el valor actual ya es ese parentesco. */
const parentescoJefeVisible = computed(
  () => idJefeCat.value != null && form.idParentesco === idJefeCat.value
)

const nombreParentescoJefe = computed(
  () => props.parentescos.find((p) => p.id === idJefeCat.value)?.nombre || 'Jefe/a de hogar'
)

/** Ajusta el parentesco para que nunca contradiga el rol. */
function normalizarParentesco() {
  const idJefe = idJefeCat.value
  if (idJefe == null) return
  if (form.esJefe) {
    form.idParentesco = idJefe
  } else if (form.idParentesco === idJefe) {
    form.idParentesco = null
  }
}

watch(() => form.esJefe, () => normalizarParentesco())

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
  form.tipoDocumento = (i?.tipoDocumento as TipoDocumento) || 'CARNET'
  form.numeroDocumento = i?.numeroDocumento ?? null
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
  /* El rol manda: alineamos el parentesco cargado con la jefatura. */
  normalizarParentesco()
  limpiarErrores()
  limpiarBusqueda()
}

function limpiarBusqueda() {
  busquedaPersona.value = ''
  personas.value = []
}

/** Solo permite caracteres válidos en un número de documento. */
function soloDocumento() {
  busquedaPersona.value = busquedaPersona.value.replace(/[^0-9A-Za-zÀ-ÿ/ -]/g, '').slice(0, 20)
}

async function buscarPersona() {
  const q = busquedaPersona.value.trim()
  if (q.length < 3) {
    personas.value = []
    return
  }
  buscandoPersona.value = true
  try {
    personas.value = await ridaService.buscarPersonas({ numeroDocumento: q, limit: 20 })
  } catch {
    personas.value = []
  } finally {
    buscandoPersona.value = false
  }
}

function ocultarResultados() {
  setTimeout(() => { personas.value = [] }, 150)
}

/** Rellena el formulario con una persona ya empadronada (control de duplicados). */
function usarPersona(p: PersonaBusqueda) {
  form.nombre = p.nombre || form.nombre
  form.apellido = p.apellido || form.apellido
  form.numeroDocumento = p.numeroDocumento ?? form.numeroDocumento
  if (p.tipoDocumento === 'CARNET' || p.tipoDocumento === 'CERTIFICADO') {
    form.tipoDocumento = p.tipoDocumento
  }
  form.sexo = p.sexo || form.sexo
  form.fechaNacimiento = p.fechaNacimiento || form.fechaNacimiento
  limpiarBusqueda()
  limpiarErrores()
}

watch(() => props.integrante, (i) => reset(i), { immediate: true })

onMounted(() => {
  nextTick(() => nombreRef.value?.focus())
})

function validarCampo(campo: string) {
  const v = validarIntegrante(buildPayload(), idJefeCat.value)
  delete fieldErrors[campo]
  const msg = v.errores.find((e) => {
    const t = e.toLowerCase()
    if (campo === 'nombre') return t.includes('nombre')
    if (campo === 'apellido') return t.includes('apellido')
    if (campo === 'numeroDocumento') return t.includes('documento')
    if (campo === 'fechaNacimiento') return t.includes('nacimiento')
    return false
  })
  if (msg) fieldErrors[campo] = msg
}

function buildPayload(): IntegranteCreate {
  const esJefe = props.jefeBloqueado ? true : !!form.esJefe
  /* Nunca se envía una mezcla contradictoria: el parentesco sigue al rol. */
  const idJefe = idJefeCat.value
  const idParentesco =
    idJefe != null && (esJefe || form.idParentesco === idJefe)
      ? esJefe
        ? idJefe
        : null
      : form.idParentesco ?? null
  return {
    nombre: String(form.nombre || '').trim(),
    apellido: String(form.apellido || '').trim(),
    numeroDocumento: form.numeroDocumento || null,
    tipoDocumento: form.tipoDocumento,
    sexo: form.sexo || null,
    fechaNacimiento: form.fechaNacimiento || null,
    telefono: form.telefono || null,
    idParentesco,
    esJefe,
    gestanteSemanas: flags.gestante && form.sexo === 'F' ? form.gestanteSemanas ?? null : null,
    lactanteMeses: flags.lactante ? form.lactanteMeses ?? null : null,
    idDiscapacidad: flags.discapacidad ? form.idDiscapacidad ?? null : null
  }
}

function onSubmit() {
  const payload = buildPayload()
  const v = validarIntegrante(payload, idJefeCat.value)
  limpiarErrores()
  if (!v.valido) {
    v.errores.forEach((e) => {
      const t = e.toLowerCase()
      if (t.includes('nombre')) fieldErrors.nombre = e
      else if (t.includes('apellido')) fieldErrors.apellido = e
      else if (t.includes('tipo de documento')) fieldErrors._general = e
      else if (t.includes('documento')) fieldErrors.numeroDocumento = e
      else if (t.includes('nacimiento')) fieldErrors.fechaNacimiento = e
      else fieldErrors._general = e
    })
    return
  }
  emit('submit', payload)
}

/** Expuesto para que el pie del modal pueda disparar el guardado. */
defineExpose({ submit: onSubmit })
</script>

<style scoped>
.ri-form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* ── Panel de búsqueda ── */
.ri-panel {
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  border-radius: var(--radius-md);
  padding: 14px;
  margin-bottom: 6px;
}
.ri-panel-head {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 12px;
}
.ri-panel-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--white);
  color: var(--rida);
  border: 1px solid #BAE6FD;
  flex-shrink: 0;
}
.ri-panel-title {
  font-size: 13.5px;
  font-weight: 800;
  color: var(--rida-dark);
}
.ri-panel-sub {
  font-size: 12px;
  color: var(--gray-500);
  margin-top: 1px;
}
.ri-panel-empty {
  margin-top: 10px;
  font-size: 12px;
  color: var(--gray-500);
  background: var(--white);
  border: 1px dashed var(--gray-300);
  border-radius: var(--radius);
  padding: 8px 12px;
}
.ri-buscar {
  display: flex;
  gap: 8px;
  align-items: stretch;
}
.ri-buscar .input {
  flex: 1;
  background: var(--white);
}
.ri-btn-buscar {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: var(--rida);
  color: var(--white);
  border: 1.5px solid var(--rida);
  white-space: nowrap;
}
.ri-btn-buscar:hover:not(:disabled) {
  background: var(--rida-dark);
  border-color: var(--rida-dark);
  color: var(--white);
}
.ri-resultados {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 10px;
}
.ri-resultados button {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
  padding: 8px 12px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: var(--transition);
}
.ri-resultados button:hover {
  border-color: var(--rida);
  background: var(--white);
  box-shadow: var(--shadow-sm);
}
.ri-res-doc {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}
.ri-res-doc strong {
  font-family: monospace;
  font-weight: 700;
  color: var(--gray-800);
}
.ri-res-tipo {
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  padding: 2px 7px;
  border-radius: 20px;
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
}
.ri-res-tipo.cert {
  color: var(--purple);
  background: var(--purple-light);
  border-color: #DDD6FE;
}
.ri-res-nombre {
  flex: 1;
  min-width: 0;
  color: var(--gray-700);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ri-res-nombre em {
  font-style: normal;
  font-size: 11.5px;
  color: var(--gray-400);
  margin-left: 6px;
}
.ri-res-use {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--rida);
  background: var(--rida-light);
  padding: 3px 10px;
  border-radius: 20px;
}

/* ── Secciones ── */
.ri-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--rida);
  margin: 18px 0 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--gray-100);
}
.ri-section-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--rida-light);
  color: var(--rida);
  flex-shrink: 0;
}
.ri-section-note {
  margin-left: auto;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
  color: var(--gray-400);
}

/* ── Campos ── */
.ri-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px 14px;
}
.ri-grid--familiar {
  align-items: start;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
}
.ri-rol {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.ri-rol > label {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-600);
}
.ri-rol :deep(.rtoggle-head) {
  padding: 10px 14px;
  min-height: 40px;
}
/* Etiqueta estática del rol (paso 2 del modal): sin control redundante. */
.ri-rol-fijo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  min-height: 40px;
  border: 1.5px solid var(--rida-accent);
  border-radius: var(--radius-md);
  background: var(--rida-light);
}
.ri-rol-fijo-icon {
  display: inline-flex;
  color: var(--rida-accent);
  line-height: 0;
}
.ri-rol-fijo-icon :deep(svg) {
  width: 18px;
  height: 18px;
}
.ri-rol-fijo-label {
  flex: 1;
  font-size: 14px;
  font-weight: 700;
  color: var(--rida-dark);
}
.ri-rol-fijo-check {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--rida-accent);
  border: 1.5px solid var(--rida-accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--white);
  flex-shrink: 0;
}
.ri-warn {
  color: var(--warning);
  font-weight: 600;
}
.ri-slot {
  display: block;
  min-height: 16px;
  margin-top: 3px;
  font-size: 11.5px;
  line-height: 1.35;
}
.ri-hint--info {
  color: var(--gray-400);
  font-weight: 500;
}
.ri-err {
  display: block;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--danger);
}
.ri-err--general {
  margin-top: 12px;
  background: var(--danger-light);
  border-radius: var(--radius);
  padding: 9px 12px;
  font-size: 12.5px;
}
.ri-hint {
  font-size: 12px;
  color: var(--warning);
  font-weight: 600;
  margin-top: 6px;
}
.ri-date {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ri-date .input { flex: 1; min-width: 0; }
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

/* ── Condiciones ── */
.ri-toggle-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  align-items: start;
}
.ri-toggle-hint {
  grid-column: 1 / -1;
  font-size: 12px;
  color: var(--gray-400);
  background: var(--gray-50);
  border: 1px dashed var(--gray-200);
  border-radius: var(--radius);
  padding: 10px 12px;
}
.ri-toggle-hint b { color: var(--gray-600); }

/* ── Pie (lo renderiza el modal padre) ── */
</style>
