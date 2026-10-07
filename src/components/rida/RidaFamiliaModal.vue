<template>
  <Teleport to="body">
    <div v-if="visible" class="rfm-overlay" @click.self="cerrar">
      <div class="rfm-modal">
        <div class="rfm-head">
          <div>
            <h2 class="rfm-title">
              {{ esNueva && !familiaCreada ? 'Registrar familia' : `Familia #${idFamilia}` }}
            </h2>
            <p class="rfm-sub" v-if="formulario">
              Formulario RIDA #{{ formulario.idFormulario }} · {{ formulario.localidadNombre || 'Localidad' }}
            </p>
          </div>
          <button type="button" class="btn-close" @click="cerrar">✕</button>
        </div>

        <div class="rfm-body">
          <div v-if="store.mensaje" class="rfm-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
          <div v-if="store.error" class="rfm-alert">{{ store.error }}</div>

          <!-- ═══ PASO ÚNICO: FAMILIA + JEFE/A ═══ -->
          <template v-if="!familiaCreada">
            <div class="rfm-bloque">
              <div class="rfm-bloque-num">1</div>
              <div class="rfm-bloque-body">
                <h3 class="rfm-bloque-title">Datos de la familia</h3>
                <p class="rfm-bloque-sub">El identificador se genera automáticamente. Estos datos son opcionales.</p>
                <div class="rfm-grid">
                  <div class="input-group">
                    <label>Tipo de albergue / vivienda</label>
                    <select v-model="familiaForm.idCatTipoAlbergue" class="input">
                      <option :value="null">Seleccionar</option>
                      <option v-for="a in store.albergues" :key="a.id" :value="a.id">{{ a.nombre }}</option>
                    </select>
                  </div>
                </div>
                <details class="rfm-opts">
                  <summary>Datos opcionales</summary>
                  <div class="rfm-grid">
                    <div class="input-group">
                      <label>Latitud</label>
                      <input v-model.number="familiaForm.lat" type="number" step="any" class="input" placeholder="-17.7833" />
                    </div>
                    <div class="input-group">
                      <label>Longitud</label>
                      <input v-model.number="familiaForm.lon" type="number" step="any" class="input" placeholder="-63.1821" />
                    </div>
                  </div>
                  <div class="input-group">
                    <label>Observaciones</label>
                    <textarea v-model="familiaForm.observacion" class="input" rows="2" placeholder="Notas sobre la familia"></textarea>
                  </div>
                </details>
              </div>
            </div>

            <div class="rfm-bloque">
              <div class="rfm-bloque-num">2</div>
              <div class="rfm-bloque-body">
                <h3 class="rfm-bloque-title">Jefe/a de familia</h3>
                <p class="rfm-bloque-sub">Registra a la persona responsable del hogar.</p>
                <RidaIntegranteForm
                  ref="jefeFormRef"
                  :parentescos="store.parentescos"
                  :discapacidades="store.discapacidades"
                  :guardando="store.guardando"
                  :mostrar-cancelar="true"
                  :jefe-bloqueado="true"
                  texto-guardar="Registrar familia"
                  @submit="registrarFamilia"
                  @cancel="cerrar"
                />
              </div>
            </div>
          </template>

          <!-- ═══ COMPOSICIÓN FAMILIAR ═══ -->
          <template v-else>
            <div v-if="!modoForm" class="rfm-composicion">
              <div class="rfm-composicion-head">
                <div>
                  <h3 class="rfm-bloque-title">Composición familiar</h3>
                  <p class="rfm-bloque-sub">{{ store.integrantes.length }} integrante{{ store.integrantes.length === 1 ? '' : 's' }} registrado{{ store.integrantes.length === 1 ? '' : 's' }}</p>
                </div>
                <RidaAvatarStack :integrantes="store.integrantes" />
              </div>

              <RidaVulnerabilidadChips :integrantes="store.integrantes" />

              <p v-if="familiaActiva?.observacion" class="rfm-obs">{{ familiaActiva.observacion }}</p>

              <RidaIntegranteTabla
                :integrantes="store.integrantes"
                :parentescos="store.parentescos"
                :discapacidades="store.discapacidades"
                @editar="editarIntegrante"
                @eliminar="confirmarEliminarIntegrante"
              />
            </div>

            <div v-else class="rfm-bloque">
              <div class="rfm-bloque-num" :class="{ 'is-edit': !!integranteEditando }">
                <svg v-if="integranteEditando" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
              </div>
              <div class="rfm-bloque-body">
                <h3 class="rfm-bloque-title">{{ integranteEditando ? 'Editar integrante' : 'Nuevo integrante' }}</h3>
                <p class="rfm-bloque-sub">
                  {{ integranteEditando ? 'Actualiza los datos y guarda los cambios.' : 'Registra a una persona del hogar. Verifica primero el número de documento.' }}
                </p>
                <RidaIntegranteForm
                  :key="formKey"
                  ref="integranteFormRef"
                  :integrante="integranteEditando"
                  :parentescos="store.parentescos"
                  :discapacidades="store.discapacidades"
                  :guardando="store.guardando"
                  :jefe-ya-registrado="jefeYaRegistrado"
                  @submit="guardarIntegrante"
                  @cancel="modoForm = false"
                />
              </div>
            </div>
          </template>

          <!-- ═══ SOLICITUD DE AYUDA HUMANITARIA (paso 3) ═══ -->
          <SolicitudDesdeFamilia
            v-if="!modoForm && familiaCreada && idFormularioActual"
            :id-formulario="idFormularioActual"
          />
        </div>

        <div class="rfm-foot">
          <!-- Modo: registrar familia (datos + jefe/a) -->
          <template v-if="!familiaCreada">
            <button type="button" class="btn btn-ghost" @click="cerrar">Cancelar</button>
            <button
              type="button"
              class="btn rfm-btn-primary"
              :disabled="store.guardando"
              @click="jefeFormRef?.submit()"
            >
              Registrar familia
            </button>
          </template>

          <!-- Modo: alta/edición de integrante -->
          <template v-else-if="modoForm">
            <button type="button" class="btn btn-ghost" @click="modoForm = false">Cancelar</button>
            <button
              type="button"
              class="btn rfm-btn-primary"
              :disabled="store.guardando"
              @click="integranteFormRef?.submit()"
            >
              {{ integranteEditando ? 'Guardar cambios' : 'Guardar integrante' }}
            </button>
          </template>

          <!-- Modo: composición familiar -->
          <template v-else>
            <button type="button" class="btn btn-secondary" @click="agregarIntegrante">+ Agregar integrante</button>
            <button
              type="button"
              class="btn rfm-btn-primary"
              :disabled="!store.integrantes.length"
              :title="store.integrantes.length ? 'Cerrar y guardar la familia' : 'Registra al menos un integrante para finalizar'"
              @click="finalizar"
            >
              Finalizar registro
            </button>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRidaStore } from '../../stores/rida'
import RidaIntegranteForm from './RidaIntegranteForm.vue'
import RidaIntegranteTabla from './RidaIntegranteTabla.vue'
import RidaAvatarStack from './RidaAvatarStack.vue'
import RidaVulnerabilidadChips from './RidaVulnerabilidadChips.vue'
import SolicitudDesdeFamilia from '../solicitudes/SolicitudDesdeFamilia.vue'
import { useConfirm } from '../../composables/useConfirm'
import type { Integrante, IntegranteCreate } from '../../types/rida'

const props = withDefaults(
  defineProps<{
    visible: boolean
    idFormulario?: number | null
    idFamilia?: number | null
  }>(),
  { idFormulario: null, idFamilia: null }
)

const emit = defineEmits<{ close: []; saved: [] }>()

const store = useRidaStore()
const { confirmar } = useConfirm()

const esNueva = computed(() => !props.idFamilia)
const idFamilia = computed(() => (esNueva.value ? (store.familiaActiva?.idFamilia ?? 0) : Number(props.idFamilia)))
const formulario = computed(() => store.formularioActivo)
const familiaActiva = computed(() => store.familiaActiva)

/** Localidad del formulario abierto; origen de las solicitudes de ayuda. */
const idFormularioActual = computed(() => formulario.value?.idFormulario ?? null)

const familiaCreada = ref(false)
const modoForm = ref(false)
const formKey = ref(0)
const integranteEditando = ref<Integrante | null>(null)
const jefeFormRef = ref<InstanceType<typeof RidaIntegranteForm> | null>(null)
const integranteFormRef = ref<InstanceType<typeof RidaIntegranteForm> | null>(null)

const jefeYaRegistrado = computed(() =>
  store.integrantes.some((i) => i.esJefe && i.idIntegrante !== integranteEditando.value?.idIntegrante)
)

const familiaForm = reactive({
  idCatTipoAlbergue: null as number | null,
  lat: null as number | null,
  lon: null as number | null,
  observacion: ''
})

function reset() {
  familiaCreada.value = !esNueva.value
  modoForm.value = false
  formKey.value = 0
  integranteEditando.value = null
  familiaForm.idCatTipoAlbergue = null
  familiaForm.lat = null
  familiaForm.lon = null
  familiaForm.observacion = ''
}

async function inicializar() {
  reset()
  await store.cargarCatalogos()
  if (esNueva.value) {
    if (props.idFormulario) await store.abrirFormulario(Number(props.idFormulario))
    familiaCreada.value = false
  } else {
    const f = await store.abrirFamilia(Number(props.idFamilia))
    if (f) {
      await store.abrirFormulario(f.idFormulario)
      familiaCreada.value = true
    }
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v) inicializar()
    else store.cerrarFamilia()
  },
  { immediate: true }
)

function cerrar() {
  emit('close')
}

/** Crea la familia, su ubicación (si existe) y su jefe/a en un solo paso. */
async function registrarFamilia(payload: IntegranteCreate) {
  const creada = await store.crearFamilia(Number(props.idFormulario), {
    observacion: familiaForm.observacion.trim() || null,
    idEdanLocalidad: formulario.value?.idEdanLocalidad ?? null
  })
  if (!creada) return
  await store.abrirFamilia(creada.idFamilia)
  if (familiaForm.idCatTipoAlbergue || familiaForm.lat != null || familiaForm.lon != null) {
    await store.crearUbicacion(creada.idFamilia, {
      idCatTipoAlbergue: familiaForm.idCatTipoAlbergue,
      coordenadaLat: familiaForm.lat,
      coordenadaLon: familiaForm.lon
    })
  }
  const jefe = await store.crearIntegrante(creada.idFamilia, { ...payload, esJefe: true })
  if (jefe) familiaCreada.value = true
}

function agregarIntegrante() {
  integranteEditando.value = null
  formKey.value++
  modoForm.value = true
}

function editarIntegrante(i: Integrante) {
  integranteEditando.value = i
  formKey.value++
  modoForm.value = true
}

async function guardarIntegrante(payload: IntegranteCreate) {
  if (integranteEditando.value) {
    await store.actualizarIntegrante(integranteEditando.value.idIntegrante, payload)
  } else {
    await store.crearIntegrante(idFamilia.value, payload)
  }
  integranteEditando.value = null
  modoForm.value = false
}

async function confirmarEliminarIntegrante(i: Integrante) {
  const ok = await confirmar({
    titulo: 'Eliminar integrante',
    mensaje: `¿Eliminar a ${i.nombre} ${i.apellido}?`,
    confirmText: 'Eliminar'
  })
  if (!ok) return
  await store.eliminarIntegrante(i.idIntegrante)
}

function finalizar() {
  emit('saved')
  emit('close')
}
</script>

<style scoped>
.rfm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
  padding: 24px;
  overflow-y: auto;
}
.rfm-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: min(960px, 100%);
  height: min(760px, calc(100vh - 48px));
  margin: auto;
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 48px);
  overflow: hidden;
}
.rfm-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 24px;
  border-bottom: 1px solid var(--gray-100);
  background: linear-gradient(135deg, var(--rida) 0%, var(--rida-dark) 100%);
  flex-shrink: 0;
}
.rfm-head .btn-close {
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.15);
  color: var(--white);
}
.rfm-title {
  font-size: 18px;
  font-weight: 800;
  color: var(--white);
}
.rfm-sub {
  font-size: 13px;
  color: var(--rida-light);
  margin-top: 2px;
  opacity: 0.9;
}
.rfm-head .btn-close:hover {
  background: rgba(255, 255, 255, 0.3);
  color: var(--white);
}
.rfm-body {
  padding: 20px 24px 24px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
}
.rfm-toast {
  padding: 10px 14px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 12px;
}
.rfm-toast.ok { background: var(--success-light); color: var(--success-dark); }
.rfm-toast.error { background: var(--danger-light); color: var(--danger-dark); }
.rfm-alert {
  padding: 10px 14px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
  margin-bottom: 12px;
}
.rfm-bloque {
  display: flex;
  gap: 14px;
  margin-bottom: 20px;
  animation: rfmIn 0.2s ease;
}
.rfm-bloque-num {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--rida-light);
  color: var(--rida);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}
.rfm-bloque-num.is-edit {
  background: var(--warning-light);
  color: var(--warning);
}
.rfm-bloque-num:not(.is-edit) {
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
}
.rfm-bloque-body {
  flex: 1;
  min-width: 0;
}
.rfm-bloque-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--gray-800);
}
.rfm-bloque-sub {
  font-size: 13px;
  color: var(--gray-500);
  margin: 2px 0 12px;
}
.rfm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
}
.rfm-opts {
  margin-top: 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 10px 14px;
}
.rfm-opts summary {
  cursor: pointer;
  font-size: 13px;
  font-weight: 700;
  color: var(--rida);
}
.rfm-opts[open] summary {
  margin-bottom: 12px;
}
.rfm-composicion {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.rfm-composicion-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
}
.rfm-obs {
  font-size: 13px;
  color: var(--gray-500);
  font-style: italic;
  border-left: 3px solid var(--rida-light);
  padding-left: 10px;
}
.rfm-foot {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 24px;
  background: var(--gray-50);
  border-top: 1px solid var(--gray-100);
}
.rfm-btn-primary {
  background: var(--rida);
  border: 1.5px solid var(--rida);
  color: var(--white);
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.rfm-btn-primary:hover:not(:disabled) {
  background: var(--rida-dark);
  border-color: var(--rida-dark);
  color: var(--white);
}
.rfm-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
}
.rfm-actions--split {
  justify-content: space-between;
}
.rfm-hint {
  font-size: 12px;
  color: var(--warning);
  text-align: right;
}
@keyframes rfmIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
