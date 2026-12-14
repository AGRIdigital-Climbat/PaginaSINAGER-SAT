<template>
  <div class="wfi-wraper">
    <input ref="fileInput" type="file" accept="image/*" class="wfi-hidden-input" @change="onFile" />
    <input ref="cameraInput" type="file" accept="image/*" capture="environment" class="wfi-hidden-input" @change="onFile" />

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
      <img
        v-if="photoSrc && !imgError"
        :src="photoSrc"
        alt="Foto"
        class="wfi-listo-img is-clickable"
        title="Ver foto en grande"
        @error="imgError = true"
        @click.stop="verFoto = true"
      />
      <span v-else class="wfi-listo-img wfi-listo-img--empty"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></span>
      <span class="wfi-listo-check">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
      </span>
      <span class="wfi-listo-text">
        <strong>Foto OK</strong>
        <small>{{ coordsTexto }}</small>
      </span>
      <button type="button" class="wfi-listo-ver" title="Ver foto" @click.stop="verFoto = true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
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
              <div class="wfi-coords" :class="{ 'is-ok': coordsOk && fotoOk }">
                <div class="wfi-coords-top">
                  <div class="wfi-coords-titulo">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                    Coordenadas del punto
                  </div>
                  <button type="button" class="wfi-btn-geo" :disabled="geoLoading" @click="obtenerUbicacion">
                    <span v-if="geoLoading" class="wfi-spinner is-sm"></span>
                    <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/></svg>
                    {{ geoLoading ? 'Ubicando…' : 'Usar mi ubicación' }}
                  </button>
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

              <div class="wfi-drop" :class="{ 'is-over': dragOver, 'has-photo': !!photoSrc && !imgError }" @dragover.prevent="dragOver = true" @dragleave.prevent="dragOver = false" @drop.prevent="onDrop">
                <template v-if="photoSrc && !imgError">
                  <img :src="photoSrc" alt="Vista previa" class="wfi-preview" @error="imgError = true" @click="verFoto = true" />
                  <div class="wfi-preview-meta">
                    <span class="wfi-preview-ok"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg> Foto cargada</span>
                    <div class="wfi-preview-actions">
                      <button type="button" class="wfi-link" @click="verFoto = true">Ver</button>
                      <button type="button" class="wfi-link is-danger" @click="quitarFoto">Quitar</button>
                    </div>
                  </div>
                </template>
                <template v-else>
                  <div class="wfi-drop-empty">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                    <p><strong>Arrastra una imagen aquí</strong> o usa los botones de abajo</p>
                    <small>JPG/PNG/WebP. Se optimiza al guardar.</small>
                  </div>
                </template>
              </div>
              <p v-if="imgError" class="wfi-coords-error">No se pudo cargar la vista previa. Puedes seleccionar la imagen de nuevo.</p>
              <p v-if="errorFoto" class="wfi-coords-error">{{ errorFoto }}</p>

              <div class="wfi-actions-row">
                <button type="button" class="wfi-boton-imagen" :disabled="!coordsOk || uploading" @click="cameraInput?.click()">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>
                  Tomar foto
                </button>
                <button type="button" class="wfi-boton-outline is-primary" :disabled="!coordsOk || uploading" @click="fileInput?.click()">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
                  {{ path ? 'Cambiar archivo' : 'Elegir archivo' }}
                </button>
              </div>
              <p class="wfi-hint">La imagen se guarda al guardar el formulario (no se sube antes). Las coordenadas viajan con la fila.</p>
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
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { apiV2 } from '../../api/config'
import {
  registrarFotoPendiente,
  descartarFotoPendiente,
  esFotoPendiente,
  obtenerFotoPendiente,
  optimizarFoto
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
const cameraInput = ref<HTMLInputElement | null>(null)
const open = ref(false)
const verFoto = ref(false)
const uploading = ref(false)
const localPreview = ref<string | null>(null)
const latInput = ref<number | null>(props.lat)
const lonInput = ref<number | null>(props.lon)
const errorCoord = ref('')
const errorFoto = ref('')
const imgError = ref(false)
const geoLoading = ref(false)
const dragOver = ref(false)
/**
 * Preview de una foto pendiente (`pend:<uuid>`) cuando este componente se
 * remonta: el binario vive en el registro de `fotoV2`, no en `localPreview`.
 * Sin esto la tarjeta decía "Foto OK" pero sin imagen.
 */
const pendPreview = ref<string | null>(null)
/** Preview de foto de servidor cargada con Authorization (el <img> no envía Bearer). */
const serverPreview = ref<string | null>(null)
let serverPreviewPath = ''

const photoSrc = computed(() => {
  if (localPreview.value) return localPreview.value
  if (pendPreview.value) return pendPreview.value
  if (serverPreview.value) return serverPreview.value
  const p = props.path
  // Un token pendiente aun no tiene URL: solo se ve el preview local.
  if (!p || esFotoPendiente(p)) return undefined
  if (p.startsWith('data:') || p.startsWith('blob:') || p.startsWith('http')) return p
  // Ruta servidor: se carga por fetch autenticado (ver watch). Mientras carga, sin src.
  return undefined
})
const coordsOk = computed(() => {
  const lat = Number(latInput.value)
  const lon = Number(lonInput.value)
  return Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180
})

const fotoOk = computed(() => !!props.path || !!localPreview.value)

watch(
  () => props.path,
  async (p) => {
    imgError.value = false
    // Rehacer el preview de un token pendiente cuando el componente se remonta
    // (el objeto local localPreview se pierde, el binario no).
    if (pendPreview.value) {
      URL.revokeObjectURL(pendPreview.value)
      pendPreview.value = null
    }
    if (serverPreview.value) {
      URL.revokeObjectURL(serverPreview.value)
      serverPreview.value = null
    }
    serverPreviewPath = ''
    if (localPreview.value) return
    if (p && esFotoPendiente(p)) {
      const pend = obtenerFotoPendiente(p)
      if (pend) pendPreview.value = URL.createObjectURL(pend.file)
      return
    }
    // Foto de servidor: cargar como blob con Authorization (el img src no envia Bearer).
    if (p && !esFotoPendiente(p) && !p.startsWith('data:') && !p.startsWith('blob:') && !p.startsWith('http')) {
      const wanted = p
      serverPreviewPath = wanted
      try {
        const resp = await apiV2.get('/upload/descargar/' + encodeURIComponent(wanted), { responseType: 'blob' })
        if (props.path !== wanted || serverPreviewPath !== wanted) return
        const blob = resp.data as Blob
        if (blob && blob.size > 0) {
          serverPreview.value = URL.createObjectURL(blob)
        } else {
          imgError.value = true
        }
      } catch {
        if (props.path === wanted) imgError.value = true
      }
    }
  },
  { immediate: true }
)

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
  errorFoto.value = ''
  imgError.value = false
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
 *
 * Igual que `ImageService._optimizarFoto` de la app, la compresión ocurre al
 * capturar (1280/q75 → 1024/q65, tope ~300 KB), así la cola persistida no
 * acumula originales de varios MB.
 */
async function aplicarArchivo(file: File) {
  if (!coordsOk.value) {
    errorCoord.value = 'Ingrese coordenadas válidas antes de seleccionar la imagen.'
    return
  }
  if (!file.type.startsWith('image/')) {
    errorFoto.value = 'Selecciona un archivo de imagen válido (JPG, PNG, WebP).'
    return
  }
  errorFoto.value = ''
  errorCoord.value = ''
  imgError.value = false
  if (localPreview.value) URL.revokeObjectURL(localPreview.value)
  localPreview.value = URL.createObjectURL(file)

  uploading.value = true
  try {
    const opt = await optimizarFoto(file)
    const final = opt.comprimido
      ? new File([opt.blob], `${Date.now()}.${opt.extension}`, { type: opt.mime })
      : file
    const anterior = String(props.path ?? '')
    if (esFotoPendiente(anterior)) descartarFotoPendiente(anterior)
    emit('update:path', registrarFotoPendiente(final, { optimizada: true }))
    emit('update:lat', Number(latInput.value))
    emit('update:lon', Number(lonInput.value))
  } finally {
    uploading.value = false
  }
}

function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  void aplicarArchivo(file)
  if (fileInput.value) fileInput.value.value = ''
  if (cameraInput.value) cameraInput.value.value = ''
}

function onDrop(e: DragEvent) {
  dragOver.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) void aplicarArchivo(file)
}

function obtenerUbicacion() {
  if (!navigator.geolocation) {
    errorCoord.value = 'Este navegador no soporta geolocalización. Ingresa las coordenadas manualmente.'
    return
  }
  geoLoading.value = true
  errorCoord.value = ''
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      latInput.value = Number(pos.coords.latitude.toFixed(6))
      lonInput.value = Number(pos.coords.longitude.toFixed(6))
      geoLoading.value = false
    },
    () => {
      errorCoord.value = 'No se pudo obtener la ubicación. Verifica permisos o ingresa las coordenadas manualmente.'
      geoLoading.value = false
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  )
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && open.value) closeSheet()
  if (e.key === 'Escape' && verFoto.value) verFoto.value = false
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  if (localPreview.value) URL.revokeObjectURL(localPreview.value)
  if (pendPreview.value) URL.revokeObjectURL(pendPreview.value)
  if (serverPreview.value) URL.revokeObjectURL(serverPreview.value)
})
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

/* Web plus */
.wfi-coords-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.wfi-coords-titulo{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:#047857}
.wfi-btn-geo{display:inline-flex;align-items:center;gap:6px;border:1px solid #A7F3D0;background:#fff;color:#047857;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer}
.wfi-btn-geo:disabled{opacity:.6;cursor:not-allowed}
.wfi-drop{border:1px dashed var(--gray-300);border-radius:12px;background:#fff;min-height:160px;display:flex;align-items:center;justify-content:center;overflow:hidden;transition:all .15s ease}
.wfi-drop.is-over{border-color:var(--primary);background:var(--primary-50)}
.wfi-drop.has-photo{border-style:solid;padding:8px;flex-direction:column;align-items:stretch}
.wfi-preview{width:100%;max-height:260px;object-fit:contain;border-radius:8px;background:#f8fafc;cursor:zoom-in}
.wfi-preview-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap}
.wfi-preview-ok{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#059669}
.wfi-preview-actions{display:flex;gap:10px}
.wfi-link{border:none;background:none;padding:0;font-size:12px;font-weight:600;color:var(--primary);cursor:pointer;text-decoration:underline}
.wfi-link.is-danger{color:var(--danger)}
.wfi-drop-empty{padding:20px;text-align:center;color:var(--gray-500);display:flex;flex-direction:column;align-items:center;gap:6px}
.wfi-drop-empty p{margin:0;font-size:13px;color:var(--gray-700)}
.wfi-drop-empty small{font-size:11px}
.wfi-actions-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.wfi-boton-outline.is-primary{border-color:var(--primary);color:var(--primary);background:var(--primary-50)}
.wfi-boton-outline.is-primary:disabled{opacity:.5;cursor:not-allowed}
.wfi-listo-img--empty{display:inline-flex;align-items:center;justify-content:center;background:#f1f5f9;color:var(--gray-400)}
.wfi-spinner.is-sm{width:12px;height:12px;border-width:2px;margin:0}
@media (max-width:640px){.wfi-actions-row{grid-template-columns:1fr}.wfi-preview{max-height:200px}.wfi-listo-img{width:52px;height:44px}}

.wfi-listo-img.is-clickable{cursor:zoom-in}
.wfi-listo-img.is-clickable:hover{opacity:.9}
.wfi-listo-ver{margin-left:auto;border:1px solid #A7F3D0;background:#fff;color:#047857;width:32px;height:32px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none}
.wfi-listo-ver:hover{background:#ECFDF5}
.wfi-lightbox-img{max-width:min(92vw,1100px);max-height:82vh;object-fit:contain;border-radius:8px;display:block}
</style>