<template>
  <div class="wfi-wraper">
    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      class="wfi-hidden-input"
      @change="onFile"
    />

    <button
      v-if="!path"
      type="button"
      class="wfi-trigger"
      @click="openSheet"
    >
      <span class="wfi-trigger-icon">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
      </span>
      <span class="wfi-trigger-text">
        <strong>{{ uploading ? 'Subiendo…' : 'Sin foto — es importante sacar una foto' }}</strong>
        <small>Tocar para capturar coordenadas y tomar la foto</small>
      </span>
    </button>

    <div v-else class="wfi-listo" @click="openSheet">
      <img :src="photoSrc" alt="Foto" class="wfi-listo-img" />
      <span class="wfi-listo-check">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
      </span>
      <span class="wfi-listo-text">
        <strong>Foto OK</strong>
        <small>{{ coordsTexto }}</small>
      </span>
    </div>

    <!-- ═══════════ BOTTOM SHEET (Windows / web) ═══════════ -->
    <Teleport to="body">
      <Transition name="wfi-fade">
        <div v-if="open" class="wfi-overlay" @click.self="closeSheet">
          <div class="wfi-sheet" role="dialog" aria-label="Respaldo de foto">
            <div class="wfi-handle"></div>

            <div class="wfi-head">
              <span class="wfi-head-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
              </span>
              <strong class="wfi-head-titulo">Respaldo · {{ seccion }}</strong>
              <button type="button" class="wfi-head-close" aria-label="Cerrar" @click="closeSheet">×</button>
            </div>

            <div class="wfi-body">
              <div
                class="wfi-coords"
                :class="{ 'is-ok': coordsOk && fotoOk }"
              >
                <div class="wfi-coords-titulo">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                  Coordenadas del punto de muestreo
                </div>
                <div class="wfi-coords-inputs">
                  <label class="wfi-campo">
                    <span>Latitud</span>
                    <input v-model.trim.number="latInput" type="number" step="any" placeholder="-16.500000" />
                  </label>
                  <label class="wfi-campo">
                    <span>Longitud</span>
                    <input v-model.trim.number="lonInput" type="number" step="any" placeholder="-68.000000" />
                  </label>
                </div>
                <p v-if="errorCoord" class="wfi-coords-error">{{ errorCoord }}</p>
              </div>

              <div v-if="path" class="wfi-acciones">
                <button type="button" class="wfi-boton-outline" @click="verFoto = true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                  Ver foto actual
                </button>
                <button type="button" class="wfi-boton-outline is-danger" @click="quitarFoto">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /></svg>
                  Quitar foto
                </button>
              </div>

              <button
                type="button"
                class="wfi-boton-imagen"
                :disabled="!coordsOk || uploading"
                @click="fileInput?.click()"
              >
                <svg v-if="!uploading" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" /></svg>
                <span v-else class="wfi-spinner"></span>
                {{ uploading ? 'Subiendo imagen…' : (path ? 'Cambiar imagen' : 'Seleccionar imagen') }}
              </button>

              <p v-if="path" class="wfi-hint">
                Ya tienes una imagen seleccionada. El botón abrirá el selector para reemplazarla.
              </p>
              <p v-else class="wfi-hint">
                Para tomar una foto en Windows selecciona un archivo de imagen del equipo.
              </p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ═══════════ LIGHTBOX (ver foto) ═══════════ -->
    <Teleport to="body">
      <Transition name="wfi-fade">
        <div v-if="verFoto" class="wfi-lightbox" @click.self="verFoto = false">
          <div class="wfi-lightbox-card">
            <img :src="photoSrc" alt="Foto" class="wfi-lightbox-img" />
            <button type="button" class="wfi-lightbox-close" @click="verFoto = false">×</button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { API_HOST } from '../../api/config'
import {
  registrarFotoPendiente,
  descartarFotoPendiente,
  esFotoPendiente
} from '../../utils/fotoV2'

const props = withDefaults(
  defineProps<{
    path: string | null
    seccion?: string
    lat?: number | null
    lon?: number | null
    idEdanLocalidad?: number | null
  }>(),
  { seccion: 'Foto', lat: null, lon: null, idEdanLocalidad: null }
)

const emit = defineEmits<{
  'update:path': [path: string | null]
  'update:lat': [lat: number | null]
  'update:lon': [lon: number | null]
}>()

const fileInput = ref<HTMLInputElement | null>(null)
const open = ref(false)
const verFoto = ref(false)
const uploading = ref(false)
const localPreview = ref<string | null>(null)
const latInput = ref<number | null>(props.lat)
const lonInput = ref<number | null>(props.lon)
const errorCoord = ref('')

const photoSrc = computed(() => {
  if (localPreview.value) return localPreview.value
  const p = props.path
  // Un token pendiente aún no tiene URL: solo se ve el preview local.
  if (!p || esFotoPendiente(p)) return undefined
  if (p.startsWith('http')) return p
  if (p.startsWith('/')) return `${API_HOST}${p}`
  return p
})

const coordsOk = computed(() => {
  const lat = Number(latInput.value)
  const lon = Number(lonInput.value)
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180
})

const fotoOk = computed(() => !!props.path || !!localPreview.value)

const coordsTexto = computed(() => {
  const lat = Number(latInput.value)
  const lon = Number(lonInput.value)
  if (Number.isFinite(lat) && Number.isFinite(lon)) return `${lat.toFixed(6)}, ${lon.toFixed(6)}`
  // Literal de la app (`edan_item_card.dart:237`): con foto pero sin
  // coordenadas dice exactamente "Coordenadas: pendiente".
  return 'Coordenadas: pendiente'
})

function openSheet() {
  latInput.value = props.lat
  lonInput.value = props.lon
  errorCoord.value = ''
  open.value = true
}

function closeSheet() {
  if (!uploading.value) open.value = false
}

function quitarFoto() {
  const actual = String(props.path ?? '')
  if (esFotoPendiente(actual)) descartarFotoPendiente(actual)
  if (localPreview.value) URL.revokeObjectURL(localPreview.value)
  localPreview.value = null
  emit('update:path', null)
}

/**
 * Selección de imagen: ya NO sube al servidor. Registra el binario y deja un
 * token `pend:<uuid_fotografia>` en la fila; la vista lo sube por
 * `POST /edan/fotografias` después de confirmar el documento (orden de la app:
 * la foto solo viaja cuando su fila dueña existe en el servidor).
 */
function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!coordsOk.value) {
    errorCoord.value = 'Ingrese coordenadas válidas antes de seleccionar la imagen.'
    input.value = ''
    return
  }
  if (localPreview.value) URL.revokeObjectURL(localPreview.value)
  localPreview.value = URL.createObjectURL(file)
  const anterior = String(props.path ?? '')
  if (esFotoPendiente(anterior)) descartarFotoPendiente(anterior)
  emit('update:path', registrarFotoPendiente(file))
  emit('update:lat', Number(latInput.value))
  emit('update:lon', Number(lonInput.value))
  if (fileInput.value) fileInput.value.value = ''
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) closeSheet()
  if (e.key === 'Escape' && verFoto.value) verFoto.value = false
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.wfi-hidden-input {
  display: none;
}

/*
 * Banner de estado de foto. En la app (`_bannerFoto` + `_banner`,
 * `edan_item_card.dart:226-307`) es SIEMPRE visible y a lo ancho de la tarjeta:
 *   sin foto → ámbar  AppColors.pending #FFA000 (fondo 8 %, borde 40 %)
 *              título `Sin foto — es importante sacar una foto`
 *              subtítulo `Tocar para capturar coordenadas y tomar la foto`
 *   con foto → verde  AppColors.completed #4CAF50 (fondo 8 %, borde 40 %)
 *              título `Foto OK`, subtítulo coords o `Coordenadas: pendiente`
 *   título 12/w700 en el color; subtítulo 11 italic secundario; icono 20 suelto.
 */
.wfi-trigger {
  display: flex;
  box-sizing: border-box;
  width: 100%;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 160, 0, 0.4);
  border-radius: 10px;
  background: rgba(255, 160, 0, 0.08);
  cursor: pointer;
  transition: var(--transition);
  text-align: left;
}
.wfi-trigger:hover {
  border-color: rgba(255, 160, 0, 0.7);
  background: rgba(255, 160, 0, 0.14);
}
.wfi-trigger-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 20px;
  height: 20px;
  color: #FFA000;
}
.wfi-trigger-icon :deep(svg) { width: 20px; height: 20px; }
.wfi-trigger-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  text-align: left;
}
.wfi-trigger-text strong {
  font-size: 12px;
  font-weight: 700;
  color: #FFA000;
}
.wfi-trigger-text small {
  font-size: 11px;
  font-style: italic;
  color: var(--gray-500);
}

/* Con foto: verde AppColors.completed #4CAF50 (fondo 8 %, borde 40 %). */
.wfi-listo {
  display: flex;
  box-sizing: border-box;
  width: 100%;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(76, 175, 80, 0.08);
  border: 1px solid rgba(76, 175, 80, 0.4);
  cursor: pointer;
}
.wfi-listo-img {
  width: 40px;
  height: 34px;
  object-fit: cover;
  border-radius: 6px;
  border: 1px solid var(--gray-200);
}
.wfi-listo-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 20px;
  height: 20px;
  color: #4CAF50;
}
.wfi-listo-check :deep(svg) { width: 20px; height: 20px; }
.wfi-listo-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  text-align: left;
}
.wfi-listo-text strong {
  font-size: 12px;
  font-weight: 700;
  color: #4CAF50;
}
.wfi-listo-text small {
  font-size: 11px;
  font-style: italic;
  color: var(--gray-500);
}

/* ─── Bottom sheet ─── */
.wfi-overlay {
  position: fixed;
  inset: 0;
  z-index: 1080;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(15, 23, 42, 0.5);
}
.wfi-sheet {
  width: 100%;
  max-width: 560px;
  background: var(--white);
  border-radius: 20px 20px 0 0;
  padding: 16px 20px 20px;
  box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.18);
}
.wfi-handle {
  width: 40px;
  height: 4px;
  border-radius: 2px;
  background: var(--gray-200);
  margin: 0 auto 16px;
}
.wfi-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.wfi-head-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--success-50, #ECFDF5);
  color: var(--success);
}
.wfi-head-titulo {
  flex: 1;
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-800);
}
.wfi-head-close {
  border: none;
  background: none;
  font-size: 22px;
  line-height: 1;
  color: var(--gray-500);
  cursor: pointer;
}
.wfi-body {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.wfi-coords {
  padding: 14px;
  border-radius: 12px;
  background: var(--gray-50);
  border: 1px solid var(--gray-200);
  transition: var(--transition);
}
.wfi-coords.is-ok {
  background: #ECFDF5;
  border-color: #A7F3D0;
}
.wfi-coords-titulo {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-700);
  margin-bottom: 12px;
}
.wfi-coords-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.wfi-campo {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.wfi-campo span {
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-500);
}
.wfi-campo input {
  width: 100%;
  padding: 9px 10px;
  font-size: 13px;
  border: 1px solid var(--gray-200);
  border-radius: 8px;
  background: var(--white);
  color: var(--gray-800);
}
.wfi-campo input:focus {
  outline: none;
  border-color: var(--success);
  box-shadow: 0 0 0 2px var(--success-50, #ECFDF5);
}
.wfi-coords-error {
  margin-top: 8px;
  font-size: 11px;
  color: var(--danger);
}
.wfi-acciones {
  display: flex;
  gap: 8px;
}
.wfi-boton-outline {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 10px;
  font-size: 12px;
  font-weight: 600;
  border: 1.5px solid var(--gray-200);
  border-radius: 8px;
  background: var(--white);
  color: var(--gray-600);
  cursor: pointer;
}
.wfi-boton-outline:hover {
  border-color: var(--primary-200);
  color: var(--primary);
}
.wfi-boton-outline.is-danger:hover {
  border-color: var(--danger);
  color: var(--danger);
}
.wfi-boton-imagen {
  height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: none;
  border-radius: 12px;
  background: var(--success);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
}
.wfi-boton-imagen:disabled {
  background: var(--gray-300);
  cursor: not-allowed;
}
.wfi-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-top-color: #fff;
  border-radius: 50%;
  animation: wfi-spin 0.8s linear infinite;
}
@keyframes wfi-spin {
  to { transform: rotate(360deg); }
}
.wfi-hint {
  font-size: 12px;
  font-style: italic;
  color: var(--gray-500);
  text-align: center;
}

/* ─── Lightbox ─── */
.wfi-lightbox {
  position: fixed;
  inset: 0;
  z-index: 1090;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(15, 23, 42, 0.7);
}
.wfi-lightbox-card {
  position: relative;
  max-width: 90vw;
  max-height: 90vh;
}
.wfi-lightbox-img {
  max-width: 90vw;
  max-height: 90vh;
  border-radius: 10px;
  box-shadow: var(--shadow-xl);
}
.wfi-lightbox-close {
  position: absolute;
  top: -12px;
  right: -12px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: var(--danger);
  color: #fff;
  font-size: 18px;
  cursor: pointer;
}

.wfi-fade-enter-active,
.wfi-fade-leave-active {
  transition: opacity 0.2s ease;
}
.wfi-fade-enter-active .wfi-sheet,
.wfi-fade-leave-active .wfi-sheet {
  transition: transform 0.2s ease;
}
.wfi-fade-enter-from,
.wfi-fade-leave-to {
  opacity: 0;
}
.wfi-fade-enter-from .wfi-sheet,
.wfi-fade-leave-to .wfi-sheet {
  transform: translateY(24px);
}
</style>