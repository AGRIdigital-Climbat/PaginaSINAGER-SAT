<template>
  <div class="preview-page rea-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Vista Previa del Reporte</h1>
        <p class="page-subtitle">Revise los datos antes de enviar</p>
      </div>
      <button class="btn btn-secondary" @click="goBack">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Volver y Editar
      </button>
    </div>

    <div class="preview-layout">
      <div class="preview-document">
        <div class="doc-header">
          <div class="doc-header-top">
            <svg width="36" height="36" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="rgba(255,255,255,0.2)"/>
              <path d="M12 24C12 17.4 17.4 12 24 12s12 5.4 12 12-5.4 12-12 12" stroke="white" stroke-width="3" stroke-linecap="round"/>
              <path d="M24 18v12M18 24h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
            </svg>
            <div>
              <h2>REPORTE DE EVENTO ADVERSO</h2>
              <p>Eventos Adversos - SINAGER SAT</p>
            </div>
          </div>
          <div class="doc-date">{{ formattedDate }}</div>
        </div>

        <div class="doc-section">
          <h3><span class="section-num">01</span> Ubicacion</h3>
          <div class="doc-grid">
            <div class="doc-field"><label>Departamento</label><span>{{ data.departamentoNombre }}</span></div>
            <div class="doc-field"><label>Provincia</label><span>{{ data.provinciaNombre }}</span></div>
            <div class="doc-field"><label>Municipio</label><span>{{ data.municipioNombre }}</span></div>
            <div class="doc-field"><label>Comunidad</label><span>{{ data.comunidad }}</span></div>
          </div>
        </div>

        <div class="doc-section">
          <h3><span class="section-num">02</span> Datos del Evento</h3>
          <div class="doc-grid">
            <div class="doc-field"><label>Tipo de Evento</label><span>{{ data.tipoEventoNombre }}</span></div>
            <div class="doc-field"><label>Fecha</label><span>{{ formatDate(data.fecha_evento) }}</span></div>
            <div class="doc-field"><label>Hora</label><span>{{ formatTime(data.hora_evento) }}</span></div>
            <div class="doc-field full-width" v-if="data.descripcion">
              <label>Descripcion</label>
              <span>{{ data.descripcion }}</span>
            </div>
          </div>
        </div>

        <div class="doc-section" v-if="data.coordenada_lat && data.coordenada_lon">
          <h3><span class="section-num">03</span> Coordenadas GPS</h3>
          <div class="coords-display">
            <span>Lat: {{ data.coordenada_lat?.toFixed(6) }}</span>
            <span>Lon: {{ data.coordenada_lon?.toFixed(6) }}</span>
          </div>
          <div class="map-preview" ref="mapContainer"></div>
        </div>

        <div class="doc-section" v-if="data.imagenPreview">
          <h3><span class="section-num">04</span> Evidencia Fotografica</h3>
          <div class="photo-preview">
            <img :src="data.imagenPreview" alt="Evidencia" />
          </div>
        </div>

        <div class="doc-section" v-if="data.categoria_ids?.length">
          <h3><span class="section-num">05</span> Categorias de Afectacion</h3>
          <div class="cat-tags">
            <span v-for="catId in data.categoria_ids" :key="catId" class="cat-tag">
              {{ getCategoriaNombre(catId) }}
            </span>
          </div>
        </div>

        <div class="doc-footer">
          <div class="status-line">
            <span class="badge badge-warning">Pendiente</span>
          </div>
          <p>SINAGER-SAT - Verificacion de datos</p>
          <p>Fecha de creacion: {{ formattedDate }}</p>
        </div>
      </div>

      <div class="preview-actions">
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:15px; font-weight:700; margin-bottom:16px; color:var(--gray-800)">Enviar Reporte</h3>
            <div v-if="submitError" class="alert alert-error" style="margin-bottom:12px">{{ submitError }}</div>
            <p style="font-size:13px; color:var(--gray-500); margin-bottom:20px; line-height:1.6">
              La informacion se registrara como un EDAN localidad. Asegurese de que todos los datos sean correctos.
            </p>
            <button class="btn btn-primary btn-lg" style="width:100%" @click="confirmSend" :disabled="isSubmitting">
              <span v-if="isSubmitting" class="loading-spinner"></span>
              <template v-else>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                Confirmar y Enviar
              </template>
            </button>
            <button class="btn btn-ghost" style="width:100%; margin-top:8px" @click="goBack">
              Volver a editar
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useCatalogosStore } from '../stores/catalogos'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { useAuthStore } from '../stores/auth'
import { getPendingPhotos, clearPendingPhotos } from '../stores/pendingPhotos'

const router = useRouter()
const route = useRoute()
const catalogos = useCatalogosStore()
const auth = useAuthStore()
const mapContainer = ref<HTMLElement | null>(null)
const isSubmitting = ref(false)
const submitError = ref('')

let mapData: any = null

try {
  const raw = (route.params.data as string) || sessionStorage.getItem('reporte_preview') || '{}'
  mapData = JSON.parse(raw || '{}')
} catch { mapData = {} }

const data = ref(mapData)

const formattedDate = computed(() => {
  return new Date().toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' })
})

function formatDate(d: string) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' })
}

function formatTime(t: string) {
  if (!t) return ''
  const [h] = t.split(':')
  const hour = parseInt(h)
  if (hour < 12) return `${hour || 12}:00 AM`
  return `${hour === 12 ? 12 : hour - 12}:00 PM`
}

function getCategoriaNombre(id: number) {
  return catalogos.categorias.find(c => c.id_categoria === id)?.nombre || `Cat ${id}`
}

function getImpactoPoblacion() {
  const impactos = Array.isArray(data.value.impactoPoblacion)
    ? data.value.impactoPoblacion
    : data.value.impactoPoblacion ? [data.value.impactoPoblacion] : []
  return impactos
    .filter((impacto: any) => impacto.grupoEtario || impacto.fallecidos || impacto.heridos || impacto.desaparecidos)
    .map((impacto: any) => ({
      rango: impacto.grupoEtario || '',
      fallecidos: impacto.fallecidos || 0,
      heridos: impacto.heridos || 0,
      desaparecidos: impacto.desaparecidos || 0,
      observaciones: impacto.observaciones || ''
    }))
}

function getServiciosBasicos() {
  const servicios = data.value.serviciosBasicos
  if (!servicios) return []
  const serviciosSeleccionados: Array<[string, string]> = [
    ['Luz electrica', 'luzElectrica'],
    ['Agua potable', 'aguaPotable'],
    ['Alcantarillado', 'alcantarillado'],
    ['Gas domiciliario', 'gasDomiciliario'],
    ['Telecomunicaciones', 'telecomunicaciones']
  ]
  return serviciosSeleccionados
    .filter(([, key]) => servicios[key])
    .map(([tipo]) => ({
      tipo,
      dano_parcial: !!servicios.danoParcial,
      dano_total: !!servicios.danoTotal,
      necesidades_inmediatas: servicios.necesidadesInmediatas || '',
      observaciones: servicios.observaciones || ''
    }))
}

function getProteccion() {
  const proteccion = data.value.proteccion
  if (!proteccion) return []
  const grupos = [
    ['ninos', 'Ninos'],
    ['adolescentes', 'Adolescentes'],
    ['mujeresLactantes', 'Mujeres lactantes'],
    ['mujeresEmbarazadas', 'Mujeres embarazadas'],
    ['adultosMayores', 'Adultos mayores'],
    ['personasDiscapacidad', 'Personas con discapacidad'],
    ['personasEnfermedad', 'Personas con enfermedad inhabilitante']
  ] as const
  const vulnerables: Record<string, unknown>[] = grupos
    .filter(([key]) => (proteccion.vulnerables?.[key] || 0) > 0)
    .map(([key, grupo]) => ({
      grupo,
      mujeres: 0,
      hombres: 0,
      total: proteccion.vulnerables[key] || 0,
      apoyo_psicologico: false,
      reposicion_documentos: false,
      observaciones: ''
    }))
  if (proteccion.mujeres || proteccion.hombres) {
    vulnerables.push({
      grupo: 'Poblacion general',
      mujeres: proteccion.mujeres || 0,
      hombres: proteccion.hombres || 0,
      total: (proteccion.mujeres || 0) + (proteccion.hombres || 0),
      apoyo_psicologico: false,
      reposicion_documentos: !!proteccion.reposicionDocumentos,
      observaciones: proteccion.observaciones || ''
    })
  }
  return vulnerables
}

function getDanosViales() {
  return (data.value.danosViales || [])
    .filter((item: any) => item.tipo || item.tramo || item.observaciones)
    .map((item: any) => ({
      via: item.tipo === 'via',
      puente: item.tipo === 'puente',
      tramo: item.tramo || '',
      dano_parcial: !!item.danoParcial,
      dano_total: !!item.danoTotal,
      km_danio: item.kmDanio || 0,
      necesidades_inmediatas: item.necesidadesInmediatas || '',
      observaciones: item.observaciones || ''
    }))
}

function getSectionPayloads() {
  return [
    ['impacto-poblacion', getImpactoPoblacion()],
    ['salud-establecimientos', (data.value.establecimientosSalud || [])
      .filter((item: any) => item.nombreEstablecimiento)
      .map((item: any) => ({
        nombre_establecimiento: item.nombreEstablecimiento,
        comunidad: item.comunidad,
        nivel_atencion: item.nivelAtencion,
        dano_parcial: !!item.danoParcial,
        dano_total: !!item.danoTotal,
        medicos_afectados: item.medicosAfectados || 0,
        enfermeras_afectadas: item.enfermerasAfectados || 0,
        otros_afectados: item.otrosAfectados || 0,
        coordenada_lat: item.coordenadaLat || null,
        coordenada_lon: item.coordenadaLon || null
      }))
    ],
    ['danos-viales', getDanosViales()],
    ['danos-infra-publica', (data.value.danosInfraPublica || [])
      .filter((item: any) => item.comunidad || item.tipoEstructura)
    ],
    ['servicios-basicos', getServiciosBasicos()],
    ['unidades-educativas', (data.value.unidadesEducativas || [])
      .filter((item: any) => item.nombreEstablecimiento)
    ],
    ['danos-vivienda', (data.value.danosVivienda || []).filter((item: any) => item.comunidad)],
    ['danos-agricultura', (data.value.danosAgricultura || []).filter((item: any) => item.tipoCultivo)],
    ['danos-pecuarios', (data.value.danosPecuarios || [])
      .filter((item: any) => item.especie)
      .map((item: any) => ({
        especie: item.especie,
        id_especie: item.idEspecie || null,
        raza: item.raza || '',
        animales_afectados: item.animalesAfectados || 0,
        animales_muertos: item.animalesMuertos || 0,
        necesidades_inmediatas: item.necesidadesInmediatas || ''
      }))
    ],
    ['infra-productiva', (data.value.infraProductiva || [])
      .filter((item: any) => item.tipo)
      .map((item: any) => ({
        tipo: item.tipo,
        dano_parcial: item.danoParcial || 0,
        dano_total: item.danoTotal || 0,
        coordenada_lat: item.coordenadaLat || null,
        coordenada_lon: item.coordenadaLon || null
      }))
    ],
    ['proteccion', getProteccion()]
  ] as [string, Record<string, unknown>[]][]
}

async function initMap() {
  if (!data.value.coordenada_lat || !data.value.coordenada_lon || !mapContainer.value) return
  try {
    const L = await import('leaflet')
    await nextTick()
    if (!mapContainer.value) return
    const map = L.map(mapContainer.value, { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19, subdomains: 'abcd'
    }).addTo(map)
    const lat = Number(data.value.coordenada_lat)
    const lon = Number(data.value.coordenada_lon)
    if (isNaN(lat) || isNaN(lon)) return
    const color = '#991b1b'
    const icon = L.divIcon({
      className: 'custom-marker',
      html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2.5px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    })
    L.marker([lat, lon], { icon }).addTo(map)
    map.setView([lat, lon], 16)
    setTimeout(() => map.invalidateSize(), 200)
  } catch (e) { console.error('Map error', e) }
}

onMounted(() => {
  catalogos.fetchCatalogs()
  setTimeout(() => initMap(), 300)
})

async function confirmSend() {
  isSubmitting.value = true
  submitError.value = ''
  try {
    const idLocal = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`
    const editing = !!data.value.idEdanLocalidad
    const idLocalidad = data.value.idEdanLocalidad
    if (editing && !idLocalidad) throw new Error('La localidad no tiene un identificador valido')
    const basePayload = {
      id_local: data.value.idLocal || idLocal,
      id_tipo_localidad: data.value.idTipoLocalidad,
      id_edan_localidad_estado: data.value.idEdanLocalidad ? undefined : 1,
      id_usuario: auth.userId,
      id_tipo_evento: data.value.id_tipo_evento,
      id_departamento: data.value.id_departamento,
      id_provincia: data.value.id_provincia,
      id_municipio: data.value.id_municipio,
      fecha_llenado: data.value.fecha_llenado || new Date().toISOString().split('T')[0],
      fecha_evento: data.value.fecha_evento,
      hora_evento: data.value.hora_evento,
      localidad: data.value.localidad?.nombre || data.value.comunidad,
      total_poblacion_afectada: data.value.totalPoblacionAfectada,
      total_familias_afectadas: data.value.totalFamiliasAfectadas,
      total_familias_damnificadas: data.value.totalFamiliasDamnificadas,
      imp_poblacion: data.value.localidad?.impactos?.poblacion || false,
      imp_salud: data.value.localidad?.impactos?.salud || false,
      imp_infraestructura: data.value.localidad?.impactos?.infraestructura || false,
      imp_servicios: data.value.localidad?.impactos?.servicios || false,
      imp_educacion: data.value.localidad?.impactos?.educacion || false,
      imp_vivienda: data.value.localidad?.impactos?.vivienda || false,
      imp_agropecuario: data.value.localidad?.impactos?.agropecuario || false,
      imp_proteccion: data.value.localidad?.impactos?.proteccion || false,
      imp_necesidades: data.value.localidad?.impactos?.necesidades || false,
      necesidad_primera_respuesta: data.value.necesidadPrimeraRespuesta,
      necesidad_salud: data.value.necesidadSalud,
      necesidad_humanitaria: data.value.necesidadHumanitaria
    }
    const sectionPayloads = getSectionPayloads()
    if (editing) {
      await edanLocalidadesService.update(idLocalidad, {
        ...basePayload,
        ...Object.fromEntries(sectionPayloads)
      })
    } else {
      const created = await edanLocalidadesService.create(basePayload)
      const createdId = created.idEdanLocalidad || created.id_localidad
      if (!createdId) throw new Error('La API no devolvio el id de la localidad')
      for (const [section, items] of sectionPayloads) {
        if (items.length) {
          const photoKey = section.replace(/-/g, '_')
          const pendingPhotos = getPendingPhotos()
          const photoFile = pendingPhotos[photoKey]
          if (photoFile) {
            await edanLocalidadesService.addSectionWithPhoto(createdId, section, items[0], photoFile)
            if (items.length > 1) {
              for (let i = 1; i < items.length; i++) {
                await edanLocalidadesService.addSection(createdId, section, [items[i]])
              }
            }
          } else {
            await edanLocalidadesService.addSection(createdId, section, items)
          }
        }
      }
      await edanLocalidadesService.updateState(createdId, 2)
    }
    sessionStorage.removeItem('reporte_preview')
    sessionStorage.removeItem('localidad_edit')
    clearPendingPhotos()
    router.push('/app')
  } catch (e: any) {
    const detail = e.response?.data?.detail
    submitError.value = Array.isArray(detail)
      ? detail.map((item: any) => item.msg).join(', ')
      : detail || e.response?.data?.message || 'Error al crear EDAN localidad'
  } finally {
    isSubmitting.value = false
  }
}

function goBack() {
  router.back()
}
</script>

<style scoped>
.preview-page { max-width: 1100px; margin: 0 auto; }

.preview-layout {
  display: grid;
  grid-template-columns: 1fr 320px;
  gap: 24px;
  align-items: start;
}

.preview-document {
  background: var(--white);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  overflow: hidden;
}

.doc-header {
  background: linear-gradient(135deg, var(--primary-dark), var(--primary));
  color: white;
  padding: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.doc-header-top {
  display: flex;
  align-items: center;
  gap: 16px;
}

.doc-header h2 {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.doc-header p {
  font-size: 11px;
  opacity: 0.8;
  margin-top: 2px;
}

.doc-date {
  font-size: 12px;
  opacity: 0.8;
}

.doc-section {
  padding: 20px 24px;
  border-bottom: 1px solid var(--gray-100);
}

.doc-section h3 {
  font-size: 13px;
  font-weight: 700;
  color: var(--gray-600);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--primary-100);
  color: var(--primary);
  font-size: 11px;
  font-weight: 800;
}

.doc-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.doc-field label {
  display: block;
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-400);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 4px;
}

.doc-field span {
  font-size: 14px;
  font-weight: 500;
  color: var(--gray-800);
}

.full-width { grid-column: 1 / -1; }

.coords-display {
  display: flex;
  gap: 16px;
  font-family: monospace;
  font-size: 13px;
  color: var(--primary);
  margin-bottom: 12px;
}

.map-preview {
  height: 200px;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--gray-100);
}

.photo-preview {
  border-radius: var(--radius);
  overflow: hidden;
}

.photo-preview img {
  width: 100%;
  max-height: 300px;
  object-fit: cover;
  display: block;
}

.cat-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.cat-tag {
  padding: 4px 12px;
  background: var(--primary-50);
  color: var(--primary);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.doc-footer {
  padding: 20px 24px;
  background: var(--gray-50);
  text-align: center;
}

.status-line { margin-bottom: 12px; }

.doc-footer p {
  font-size: 11px;
  color: var(--gray-400);
  margin-top: 4px;
}

@media (max-width: 1024px) {
  .preview-layout { grid-template-columns: 1fr; }
  .preview-actions { order: -1; }
}
.rea-theme { --primary: #991B1B; --primary-light: #C0392B; --primary-dark: #7F1D1D; --primary-50: #FEF2F2; --primary-100: #FEE2E2; --primary-200: #FECACA; }
</style>
