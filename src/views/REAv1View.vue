<template>
  <div class="report-form-page rea-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Nuevo Reporte</h1>
        <p class="page-subtitle">Complete los datos del evento adverso</p>
      </div>
      <router-link to="/" class="btn btn-secondary">Cancelar</router-link>
    </div>

    <form @submit.prevent="goToPreview" class="form-layout">
      <div class="form-main">
        <div class="card">
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
            <h3>Datos del Evento</h3>
          </div>
          <div class="card-body">
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Tipo de Evento</label>
                <select v-model="form.id_tipo_evento" class="input" :class="{ error: errors.id_tipo_evento }">
                  <option :value="0">Seleccione un tipo...</option>
                  <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
                </select>
                <span v-if="errors.id_tipo_evento" class="error-text">{{ errors.id_tipo_evento }}</span>
              </div>

              <div class="input-group">
                <label class="required">Fecha del Evento</label>
                <input v-model="form.fecha_evento" type="date" class="input" :class="{ error: errors.fecha_evento }" :max="today" />
                <span v-if="errors.fecha_evento" class="error-text">{{ errors.fecha_evento }}</span>
              </div>

              <div class="input-group">
                <label class="required">Hora del Evento</label>
                <div class="time-input-group">
                  <select v-model="hour12" class="input time-select">
                    <option v-for="h in hours12" :key="h" :value="h">{{ h }}</option>
                  </select>
                  <div class="ampm-toggle">
                    <button type="button" class="ampm-btn" :class="{ active: ampm === 'AM' }" @click="ampm = 'AM'">AM</button>
                    <button type="button" class="ampm-btn" :class="{ active: ampm === 'PM' }" @click="ampm = 'PM'">PM</button>
                  </div>
                </div>
              </div>
            </div>

              <div class="input-group" style="margin-top: 16px">
                <label class="required">Descripcion del Evento</label>
                <textarea v-model="form.descripcion" class="input" :class="{ error: errors.descripcion }" rows="3" placeholder="Describa el evento adverso..." required></textarea>
                <span v-if="errors.descripcion" class="error-text">{{ errors.descripcion }}</span>
              </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <h3>Ubicacion y Coordenadas</h3>
          </div>
          <div class="card-body">
            <div class="location-card">
              <div class="location-info">
                <div class="location-row">
                  <span class="loc-label">Departamento</span>
                  <span class="loc-value">{{ auth.departamentoNombre || 'No definido' }}</span>
                </div>
                <div class="location-row">
                  <span class="loc-label">Provincia</span>
                  <span class="loc-value">{{ auth.provinciaNombre || 'No definido' }}</span>
                </div>
                <div class="location-row">
                  <span class="loc-label">Municipio</span>
                  <span class="loc-value">{{ auth.municipioNombre || 'No definido' }}</span>
                </div>
                <div class="location-row">
                  <span class="loc-label">Comunidad</span>
                  <span class="loc-value">{{ auth.comunidad || 'No definido' }}</span>
                </div>
              </div>
            </div>

            <div class="gps-section" style="margin-top: 16px">
              <div class="gps-header">
                <label class="required">Coordenadas GPS</label>
                <button type="button" class="btn btn-sm" :class="gpsMode === 'auto' ? 'btn-primary' : 'btn-secondary'" @click="gpsMode = 'auto'">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>
                  GPS Automatico
                </button>
                <button type="button" class="btn btn-sm" :class="gpsMode === 'manual' ? 'btn-primary' : 'btn-secondary'" @click="gpsMode = 'manual'">
                  Ingreso Manual
                </button>
              </div>

              <div v-if="gpsMode === 'auto'" class="gps-auto">
                <button type="button" class="btn btn-primary" @click="getGPS" :disabled="geoLoading">
                  <span v-if="geoLoading" class="loading-spinner"></span>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {{ geoLoading ? 'Obteniendo posicion...' : 'Obtener Coordenadas' }}
                </button>
                <span v-if="accuracy" class="gps-accuracy">Precision: {{ Math.round(accuracy) }}m</span>
              </div>

              <div v-else class="gps-manual grid-2">
                <div class="input-group">
                  <label>Latitud</label>
                  <input v-model.number="form.coordenada_lat" type="number" step="any" class="input" placeholder="-16.5000" />
                </div>
                <div class="input-group">
                  <label>Longitud</label>
                  <input v-model.number="form.coordenada_lon" type="number" step="any" class="input" placeholder="-68.1500" />
                </div>
              </div>
              <span v-if="errors.coordenadas" class="error-text" style="margin-top:8px;display:block">{{ errors.coordenadas }}</span>

              <div v-if="form.coordenada_lat && form.coordenada_lon" class="gps-preview">
                <span class="gps-coords">Lat: {{ form.coordenada_lat.toFixed(6) }} | Lon: {{ form.coordenada_lon.toFixed(6) }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <h3>Evidencia Fotografica</h3>
          </div>
          <div class="card-body">
            <div class="upload-area" @click="triggerFileInput" @dragover.prevent @drop.prevent="onDrop">
              <input ref="fileInput" type="file" accept="image/*" class="hidden-input" @change="onFileSelect" />
              <div v-if="!imagePreview" class="upload-placeholder">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                <p>Haga clic o arrastre una imagen aqui</p>
                <span>JPG, PNG (max 5MB)</span>
              </div>
              <div v-else class="upload-preview">
                <img :src="imagePreview" alt="Preview" />
                <button type="button" class="remove-image" @click.stop="removeImage">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="form-sidebar">
        <div class="card">
          <div class="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <h3 class="required">Categorias de Afectacion</h3>
          </div>
          <div class="card-body">
            <div class="categories-list">
              <label
                v-for="cat in catalogos.categorias"
                :key="cat.id_categoria"
                class="category-check"
                :class="{ active: form.categoria_ids.includes(cat.id_categoria) }"
              >
                <input
                  type="checkbox"
                  :value="cat.id_categoria"
                  v-model="form.categoria_ids"
                  class="hidden-check"
                />
                <span class="check-indicator">
                  <svg v-if="form.categoria_ids.includes(cat.id_categoria)" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                </span>
                <span>{{ cat.nombre }}</span>
              </label>
            </div>
            <span v-if="errors.categoria_ids" class="error-text" style="margin-top:8px;display:block">{{ errors.categoria_ids }}</span>
          </div>
        </div>

        <div class="card" style="margin-top: 16px">
          <div class="card-body">
            <div class="verify-banner">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span>Verifique que todos los datos sean correctos antes de enviar.</span>
            </div>
            <button type="submit" class="btn btn-primary btn-lg" style="width: 100%; margin-top: 12px">
              Revisar y Enviar
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { useGeolocation } from '../composables/useGeolocation'

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const { accuracy, isLoading: geoLoading, getCurrentPosition } = useGeolocation()
const router = useRouter()

const hours12 = ['01','02','03','04','05','06','07','08','09','10','11','12']
const hour12 = ref('08')
const ampm = ref('AM')
const gpsMode = ref<'auto' | 'manual'>('auto')
const imageFile = ref<File | null>(null)
const imagePreview = ref<string | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const today = computed(() => {
  const d = new Date()
  return d.toISOString().split('T')[0]
})

const form = reactive({
  id_tipo_evento: 0,
  fecha_evento: today.value,
  descripcion: '',
  coordenada_lat: null as number | null,
  coordenada_lon: null as number | null,
  categoria_ids: [] as number[]
})

const errors = reactive<Record<string, string>>({})

const horaEvento = computed(() => {
  let h = parseInt(hour12.value)
  if (ampm.value === 'PM' && h !== 12) h += 12
  if (ampm.value === 'AM' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:00`
})

onMounted(() => {
  catalogos.fetchCatalogs()
  catalogos.fetchDepartamentos()
})

async function getGPS() {
  const pos = await getCurrentPosition(30, 15000)
  if (pos) {
    form.coordenada_lat = pos.lat
    form.coordenada_lon = pos.lng
  }
}

function triggerFileInput() {
  fileInput.value?.click()
}

function onFileSelect(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.[0]) setImage(input.files[0])
}

function onDrop(e: DragEvent) {
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type.startsWith('image/')) setImage(file)
}

function setImage(file: File) {
  if (file.size > 5 * 1024 * 1024) {
    alert('La imagen no debe superar 5MB')
    return
  }
  imageFile.value = file
  imagePreview.value = URL.createObjectURL(file)
}

function removeImage() {
  imageFile.value = null
  imagePreview.value = null
  if (fileInput.value) fileInput.value.value = ''
}

function validate(): boolean {
  const e: Record<string, string> = {}
  if (!form.id_tipo_evento) e.id_tipo_evento = 'Seleccione un tipo de evento'
  if (!form.fecha_evento) e.fecha_evento = 'La fecha es obligatoria'
  if (!form.descripcion?.trim()) e.descripcion = 'La descripcion es obligatoria'
  if (!form.coordenada_lat || !form.coordenada_lon) e.coordenadas = 'Debe ingresar las coordenadas GPS'
  if (!form.categoria_ids.length) e.categoria_ids = 'Seleccione al menos una categoria'
  Object.keys(errors).forEach(k => delete errors[k])
  Object.assign(errors, e)
  return Object.keys(e).length === 0
}

function goToPreview() {
  if (!validate()) return
  const previewData = {
    ...form,
    hora_evento: horaEvento.value,
    id_departamento: auth.idDepartamento || 0,
    id_provincia: auth.idProvincia || 0,
    id_municipio: auth.idMunicipio || 0,
    comunidad: auth.comunidad || '',
    departamentoNombre: auth.departamentoNombre || '',
    provinciaNombre: auth.provinciaNombre || '',
    municipioNombre: auth.municipioNombre || '',
    tipoEventoNombre: catalogos.getTipoEventoNombre(form.id_tipo_evento),
    imagenFile: imageFile.value,
    imagenPreview: imagePreview.value
  }
  sessionStorage.setItem('reporte_preview', JSON.stringify({
    ...previewData,
    imagenFile: undefined,
    imagenPreview: undefined
  }))
  if (imageFile.value) {
    const fd = new FormData()
    fd.append('imagen', imageFile.value)
  }
  router.push({ name: 'reporte-preview', params: { data: JSON.stringify(previewData) } })
}
</script>

<style scoped>
.report-form-page {
  max-width: 1100px;
  margin: 0 auto;
}

.form-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 24px;
  align-items: start;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 24px;
  border-bottom: 1px solid var(--gray-100);
}

.card-header h3 {
  font-size: 15px;
  font-weight: 700;
  color: var(--gray-800);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
}

.location-card {
  background: var(--gray-50);
  border-radius: var(--radius);
  padding: 16px;
  border: 1px solid var(--gray-100);
}

.location-row {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  border-bottom: 1px solid var(--gray-100);
}

.location-row:last-child { border-bottom: none; }

.loc-label {
  font-size: 13px;
  color: var(--gray-500);
}

.loc-value {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-800);
}

.gps-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.gps-header label {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-600);
  margin-right: auto;
}

.gps-auto {
  display: flex;
  align-items: center;
  gap: 12px;
}

.gps-accuracy {
  font-size: 12px;
  color: var(--gray-400);
}

.gps-preview {
  margin-top: 12px;
  padding: 8px 12px;
  background: var(--primary-50);
  border-radius: var(--radius-sm);
}

.gps-coords {
  font-size: 12px;
  font-family: monospace;
  color: var(--primary);
}

.upload-area {
  border: 2px dashed var(--gray-200);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: var(--transition);
  overflow: hidden;
}

.upload-area:hover {
  border-color: var(--primary-light);
  background: var(--primary-50);
}

.hidden-input { display: none; }

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px;
  text-align: center;
}

.upload-placeholder p {
  font-size: 14px;
  color: var(--gray-500);
  font-weight: 500;
}

.upload-placeholder span {
  font-size: 12px;
  color: var(--gray-400);
}

.upload-preview {
  position: relative;
  max-height: 250px;
}

.upload-preview img {
  width: 100%;
  height: 250px;
  object-fit: cover;
  display: block;
}

.remove-image {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(0,0,0,0.6);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: var(--transition);
}

.remove-image:hover { background: var(--danger); }

.categories-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.category-check {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius);
  cursor: pointer;
  font-size: 13px;
  color: var(--gray-600);
  transition: var(--transition);
}

.category-check:hover { background: var(--gray-50); }
.category-check.active { background: var(--primary-50); color: var(--primary); font-weight: 600; }

.hidden-check { display: none; }

.check-indicator {
  width: 18px;
  height: 18px;
  border: 2px solid var(--gray-300);
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: var(--transition);
}

.category-check.active .check-indicator {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--white);
}

.verify-banner {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  background: var(--warning-light);
  border-radius: var(--radius);
  font-size: 12px;
  color: var(--warning);
  line-height: 1.5;
}

.time-input-group {
  display: flex;
  gap: 8px;
}

.time-select { flex: 1; }

.ampm-toggle {
  display: flex;
  border-radius: var(--radius);
  overflow: hidden;
  border: 1.5px solid var(--gray-200);
}

.ampm-btn {
  padding: 8px 14px;
  border: none;
  background: var(--white);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  color: var(--gray-400);
  transition: var(--transition);
}

.ampm-btn.active {
  background: var(--primary);
  color: var(--white);
}

@media (max-width: 1024px) {
  .form-layout { grid-template-columns: 1fr; }
  .form-grid { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 640px) {
  .form-grid { grid-template-columns: 1fr; }
}
.rea-theme { --primary: #991B1B; --primary-light: #C0392B; --primary-dark: #7F1D1D; --primary-50: #FEF2F2; --primary-100: #FEE2E2; --primary-200: #FECACA; }
</style>
