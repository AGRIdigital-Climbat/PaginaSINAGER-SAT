<template>
  <div class="detail-page rea-theme" v-if="reporte">
    <div class="page-header">
      <div>
        <h1 class="page-title">Detalle #{{ reporte.id_reporte }}</h1>
        <p class="page-subtitle">{{ reporte.comunidad }} - {{ formatDate(reporte.fecha_evento) }}</p>
      </div>
      <div style="display:flex; gap:8px; align-items:center">
        <button v-if="reporte.id_usuario === auth.userId" class="btn btn-sm btn-primary" @click="handleEdit">Editar</button>
        <router-link to="/app/reportes" class="btn btn-secondary">Volver</router-link>
      </div>
    </div>

    <div class="detail-layout">
      <div class="detail-main">
        <div class="detail-document">

          <!-- Encabezado -->
          <div class="doc-header">
            <div class="doc-header-top">
              <div>
                <h2>EDAN LOCALIDAD</h2>
                <p>Eventos Adversos - SINAGER SAT</p>
              </div>
            </div>
            <span class="badge" :class="getEstadoBadgeClass(reporte.estado?.nombre)">{{ reporte.estado?.nombre || 'Borrador' }}</span>
          </div>

          <!-- 01. Datos Generales -->
          <div class="doc-section">
            <h3><span class="section-num">01</span> Datos Generales</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Tipo de Evento</label><span>{{ reporte.tipo_evento?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Tipo Localidad</label><span>{{ reporte.tipoLocalidad?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Localidad</label><span>{{ reporte.comunidad || '-' }}</span></div>
              <div class="doc-field"><label>Fecha Evento</label><span>{{ formatDate(reporte.fechaEvento) }}</span></div>
              <div class="doc-field"><label>Hora Evento</label><span>{{ reporte.horaEvento || '-' }}</span></div>
              <div class="doc-field"><label>Fecha Llenado</label><span>{{ formatDate(reporte.fechaLlenado) }}</span></div>
            </div>
          </div>

          <!-- 02. Ubicacion -->
          <div class="doc-section">
            <h3><span class="section-num">02</span> Ubicacion</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Departamento</label><span>{{ reporte.departamento?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ reporte.provincia?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ reporte.municipio?.nombre || '-' }}</span></div>
            </div>
          </div>

          <!-- 03. Totales -->
          <div class="doc-section">
            <h3><span class="section-num">03</span> Totales</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Poblacion afectada</label><span>{{ reporte.totalPoblacionAfectada || 0 }}</span></div>
              <div class="doc-field"><label>Familias afectadas</label><span>{{ reporte.totalFamiliasAfectadas || 0 }}</span></div>
              <div class="doc-field"><label>Familias damnificadas</label><span>{{ reporte.totalFamiliasDamnificadas || 0 }}</span></div>
            </div>
          </div>

          <!-- 04. Impactos seleccionados -->
          <div class="doc-section">
            <h3><span class="section-num">04</span> Impactos</h3>
            <div class="impact-tags">
            <span v-if="reporte.impPoblacion" class="tag tag-orange">Poblacion</span>
              <span v-if="reporte.impSalud" class="tag tag-red">Salud</span>
              <span v-if="reporte.impInfraestructura" class="tag tag-blue">Infraestructura</span>
              <span v-if="reporte.impServicios" class="tag tag-yellow">Servicios</span>
              <span v-if="reporte.impEducacion" class="tag tag-green">Educacion</span>
              <span v-if="reporte.impVivienda" class="tag tag-purple">Vivienda</span>
              <span v-if="reporte.impAgropecuario" class="tag tag-orange">Agropecuario</span>
              <span v-if="reporte.impProteccion" class="tag tag-red">Proteccion</span>
              <span v-if="reporte.impNecesidades" class="tag tag-yellow">Necesidades</span>
            </div>
          </div>

          <!-- 05. Impacto en Poblacion -->
          <div class="doc-section" v-if="reporte.impactoPoblacion?.length">
            <h3><span class="section-num">05</span> Impacto en Poblacion</h3>
            <div v-for="(imp, i) in reporte.impactoPoblacion" :key="'imp-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Grupo etario</span><span>{{ imp.rango || imp.grupoEtario || '-' }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Fallecidos</label><span class="danger">{{ imp.fallecidos || 0 }}</span></div>
                <div class="doc-field"><label>Heridos</label><span>{{ imp.heridos || 0 }}</span></div>
                <div class="doc-field"><label>Desaparecidos</label><span>{{ imp.desaparecidos || 0 }}</span></div>
              </div>
              <div v-if="imp.observaciones" class="card-row"><span class="card-label">Obs:</span><span>{{ imp.observaciones }}</span></div>
            </div>
          </div>

          <!-- 06. Primera Respuesta -->
          <div class="doc-section" v-if="reporte.necesidadPrimeraRespuesta">
            <h3><span class="section-num">06</span> Necesidades Primera Respuesta</h3>
            <div class="impact-tags">
              <span v-if="reporte.necesidadPrimeraRespuesta.busqueda" class="tag">Busqueda</span>
              <span v-if="reporte.necesidadPrimeraRespuesta.salvamento" class="tag">Salvamento</span>
              <span v-if="reporte.necesidadPrimeraRespuesta.evacuacion" class="tag">Evacuacion</span>
            </div>
            <div v-if="reporte.necesidadPrimeraRespuesta.observaciones" class="card-row" style="margin-top:8px"><span class="card-label">Obs:</span><span>{{ reporte.necesidadPrimeraRespuesta.observaciones }}</span></div>
          </div>

          <!-- 07. Salud -->
          <div class="doc-section" v-if="reporte.establecimientosSalud?.length">
            <h3><span class="section-num">07</span> Salud ({{ reporte.establecimientosSalud.length }} establecimientos)</h3>
            <div v-for="(s, i) in reporte.establecimientosSalud" :key="'salud-'+i" class="detail-card">
              <div class="card-header"><span>Establecimiento {{ Number(i) + 1 }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Nombre</label><span>{{ s.nombreEstablecimiento || '-' }}</span></div>
                <div class="doc-field"><label>Comunidad</label><span>{{ s.comunidad || '-' }}</span></div>
                <div class="doc-field"><label>Nivel</label><span>{{ s.nivelAtencion || '-' }}</span></div>
                <div class="doc-field"><label>Medicos</label><span>{{ s.medicosAfectados || 0 }}</span></div>
                <div class="doc-field"><label>Enfermeras</label><span>{{ s.enfermerasAfectados || s.enfermerasAfectadas || 0 }}</span></div>
                <div class="doc-field"><label>Otros</label><span>{{ s.otrosAfectados || 0 }}</span></div>
              </div>
              <div class="impact-tags" style="margin-top:6px">
                <span v-if="s.danoParcial" class="tag">Parcial</span>
                <span v-if="s.danoTotal" class="tag tag-danger">Total</span>
              </div>
            </div>
          </div>

          <!-- 08. Danos Viales -->
          <div class="doc-section" v-if="reporte.danosViales?.length">
            <h3><span class="section-num">08</span> Danos Viales ({{ reporte.danosViales.length }})</h3>
            <div v-for="(d, i) in reporte.danosViales" :key="'vial-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Tipo</span><span>{{ d.puente ? 'Puente' : 'Via' }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Tramo</label><span>{{ d.tramo || '-' }}</span></div>
                <div class="doc-field"><label>Km danio</label><span>{{ d.kmDanio || 0 }}</span></div>
              </div>
              <div class="impact-tags" style="margin-top:6px">
                <span v-if="d.danoParcial" class="tag">Parcial</span>
                <span v-if="d.danoTotal" class="tag tag-danger">Total</span>
              </div>
              <div v-if="d.observaciones" class="card-row"><span class="card-label">Obs:</span><span>{{ d.observaciones }}</span></div>
            </div>
          </div>

          <!-- 09. Infraestructura Publica -->
          <div class="doc-section" v-if="reporte.danosInfraPublica?.length">
            <h3><span class="section-num">09</span> Infraestructura Publica ({{ reporte.danosInfraPublica.length }})</h3>
            <div v-for="(d, i) in reporte.danosInfraPublica" :key="'infra-'+i" class="detail-card">
              <div class="doc-grid">
                <div class="doc-field"><label>Comunidad</label><span>{{ d.comunidad || '-' }}</span></div>
                <div class="doc-field"><label>Tipo</label><span>{{ d.tipoEstructura || '-' }}</span></div>
              </div>
              <div class="impact-tags" style="margin-top:6px">
                <span v-if="d.danoParcial" class="tag">Parcial</span>
                <span v-if="d.danoTotal" class="tag tag-danger">Total</span>
              </div>
            </div>
          </div>

          <!-- 10. Servicios Basicos -->
          <div class="doc-section" v-if="reporte.serviciosBasicos?.length || reporte.serviciosBasicos?.luzElectrica !== undefined">
            <h3><span class="section-num">10</span> Servicios Basicos</h3>
            <div v-if="Array.isArray(reporte.serviciosBasicos)">
              <div v-for="(s, i) in reporte.serviciosBasicos" :key="'serv-'+i" class="detail-card">
                <div class="card-row"><span class="card-label">Servicio</span><span>{{ s.tipo || '-' }}</span></div>
                <div class="impact-tags">
                  <span v-if="s.danoParcial" class="tag">Parcial</span>
                  <span v-if="s.danoTotal" class="tag tag-danger">Total</span>
                </div>
                <div v-if="s.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades:</span><span>{{ s.necesidadesInmediatas }}</span></div>
                <div v-if="s.observaciones" class="card-row"><span class="card-label">Obs:</span><span>{{ s.observaciones }}</span></div>
              </div>
            </div>
            <div v-else class="impact-tags">
              <span v-if="reporte.serviciosBasicos?.luzElectrica" class="tag">Luz</span>
              <span v-if="reporte.serviciosBasicos?.aguaPotable" class="tag">Agua</span>
              <span v-if="reporte.serviciosBasicos?.alcantarillado" class="tag">Alcantarillado</span>
              <span v-if="reporte.serviciosBasicos?.gasDomiciliario" class="tag">Gas</span>
              <span v-if="reporte.serviciosBasicos?.telecomunicaciones" class="tag">Telecomunicaciones</span>
            </div>
          </div>

          <!-- 11. Educacion -->
          <div class="doc-section" v-if="reporte.unidadesEducativas?.length">
            <h3><span class="section-num">11</span> Educacion ({{ reporte.unidadesEducativas.length }} unidades)</h3>
            <div v-for="(u, i) in reporte.unidadesEducativas" :key="'edu-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Unidad</span><span>{{ u.nombreEstablecimiento || '-' }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Comunidad</label><span>{{ u.comunidad || '-' }}</span></div>
                <div class="doc-field"><label>Estudiantes</label><span>{{ u.estudiantes || 0 }}</span></div>
                <div class="doc-field"><label>Profesores</label><span>{{ u.profesores || 0 }}</span></div>
                <div class="doc-field"><label>Administrativos</label><span>{{ u.administrativos || 0 }}</span></div>
              </div>
              <div class="impact-tags" style="margin-top:6px">
                <span v-if="u.danoParcial" class="tag">Parcial</span>
                <span v-if="u.danoTotal" class="tag tag-danger">Total</span>
                <span v-if="u.suspensionClases" class="tag">Suspension</span>
                <span v-if="u.funcionaAlbergue" class="tag">Albergue</span>
              </div>
            </div>
          </div>

          <!-- 12. Vivienda -->
          <div class="doc-section" v-if="reporte.danosVivienda?.length">
            <h3><span class="section-num">12</span> Vivienda ({{ reporte.danosVivienda.length }} comunidades)</h3>
            <div v-for="(v, i) in reporte.danosVivienda" :key="'viv-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Comunidad</span><span>{{ v.comunidad || '-' }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Dano parcial</label><span>{{ v.danoParcial || 0 }}</span></div>
                <div class="doc-field"><label>Dano total</label><span class="danger">{{ v.danoTotal || 0 }}</span></div>
              </div>
              <div v-if="v.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades:</span><span>{{ v.necesidadesInmediatas }}</span></div>
              <div v-if="v.observaciones" class="card-row"><span class="card-label">Obs:</span><span>{{ v.observaciones }}</span></div>
            </div>
          </div>

          <!-- 13. Agricultura -->
          <div class="doc-section" v-if="reporte.danosAgricultura?.length">
            <h3><span class="section-num">13</span> Agricultura ({{ reporte.danosAgricultura.length }} cultivos)</h3>
            <div v-for="(a, i) in reporte.danosAgricultura" :key="'agri-'+i" class="detail-card">
              <div class="doc-grid">
                <div class="doc-field"><label>Cultivo</label><span>{{ a.tipoCultivo || '-' }}</span></div>
                <div class="doc-field"><label>Ha afectadas</label><span>{{ a.hectareasAfectadas || 0 }}</span></div>
                <div class="doc-field"><label>Ha perdidas</label><span class="danger">{{ a.hectareasPerdidas || 0 }}</span></div>
              </div>
              <div v-if="a.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades:</span><span>{{ a.necesidadesInmediatas }}</span></div>
            </div>
          </div>

          <!-- 14. Pecuario -->
          <div class="doc-section" v-if="reporte.danosPecuarios?.length">
            <h3><span class="section-num">14</span> Pecuario ({{ reporte.danosPecuarios.length }} especies)</h3>
            <div v-for="(p, i) in reporte.danosPecuarios" :key="'pec-'+i" class="detail-card">
              <div class="doc-grid">
                <div class="doc-field"><label>Especie</label><span>{{ p.especie || '-' }}</span></div>
                <div class="doc-field"><label>Raza</label><span>{{ p.raza || '-' }}</span></div>
                <div class="doc-field"><label>Afectados</label><span>{{ p.animalesAfectados || 0 }}</span></div>
                <div class="doc-field"><label>Muertos</label><span class="danger">{{ p.animalesMuertos || 0 }}</span></div>
              </div>
              <div v-if="p.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades:</span><span>{{ p.necesidadesInmediatas }}</span></div>
            </div>
          </div>

          <!-- 15. Infraestructura Productiva -->
          <div class="doc-section" v-if="reporte.infraProductiva?.length">
            <h3><span class="section-num">15</span> Infraestructura Productiva ({{ reporte.infraProductiva.length }})</h3>
            <div v-for="(ip, i) in reporte.infraProductiva" :key="'iprod-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Tipo</span><span>{{ ip.tipo || '-' }}</span></div>
              <div class="impact-tags">
                <span v-if="ip.danoParcial" class="tag">Parcial</span>
                <span v-if="ip.danoTotal" class="tag tag-danger">Total</span>
              </div>
            </div>
          </div>

          <!-- 16. Proteccion -->
          <div class="doc-section" v-if="reporte.proteccion?.length">
            <h3><span class="section-num">16</span> Proteccion</h3>
            <div v-for="(g, i) in reporte.proteccion" :key="'prot-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Grupo</span><span>{{ g.grupo || '-' }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Mujeres</label><span>{{ g.mujeres || 0 }}</span></div>
                <div class="doc-field"><label>Hombres</label><span>{{ g.hombres || 0 }}</span></div>
                <div class="doc-field"><label>Total</label><span>{{ g.total || 0 }}</span></div>
              </div>
              <div class="impact-tags" style="margin-top:6px">
                <span v-if="g.apoyoPsicologico" class="tag">Apoyo psicologico</span>
                <span v-if="g.reposicionDocumentos" class="tag">Reposicion docs</span>
              </div>
              <div v-if="g.observaciones" class="card-row"><span class="card-label">Obs:</span><span>{{ g.observaciones }}</span></div>
            </div>
          </div>

          <!-- 17. Necesidades Humanitarias -->
          <div class="doc-section" v-if="reporte.necesidadHumanitaria">
            <h3><span class="section-num">17</span> Necesidades Humanitarias</h3>
            <div class="impact-tags">
              <span v-if="reporte.necesidadHumanitaria.alimentos" class="tag">Alimentos</span>
              <span v-if="reporte.necesidadHumanitaria.refugioVivienda" class="tag">Refugio</span>
              <span v-if="reporte.necesidadHumanitaria.ropaCama" class="tag">Ropa cama</span>
              <span v-if="reporte.necesidadHumanitaria.articulosHigiene" class="tag">Higiene</span>
              <span v-if="reporte.necesidadHumanitaria.articulosCocina" class="tag">Cocina</span>
              <span v-if="reporte.necesidadHumanitaria.prendasVestir" class="tag">Vestir</span>
              <span v-if="reporte.necesidadHumanitaria.herramientas" class="tag">Herramientas</span>
              <span v-if="reporte.necesidadHumanitaria.almacenamientoAgua" class="tag">Agua</span>
              <span v-if="reporte.necesidadHumanitaria.banos" class="tag">Banos</span>
            </div>
          </div>

          <!-- 18. Fotos -->
          <div class="doc-section" v-if="localityPhotos.length">
            <h3><span class="section-num">18</span> Fotografias</h3>
            <div class="locality-photos">
              <div v-for="(photo, index) in localityPhotos" :key="`${photo.url}-${index}`" class="locality-photo">
                <img :src="photo.url" :alt="`Foto de ${photo.label}`" />
                <span>{{ photo.label }}</span>
                <span v-if="photo.lat && photo.lon" class="photo-coords">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {{ Number(photo.lat).toFixed(6) }}, {{ Number(photo.lon).toFixed(6) }}
                </span>
              </div>
            </div>
          </div>

          <!-- 19. Mapa de fotos -->
          <div class="doc-section" v-if="photosWithCoords.length">
            <h3><span class="section-num">19</span> Mapa de Ubicacion de Fotos</h3>
            <div ref="photoMapContainer" class="photo-map"></div>
          </div>

        </div>
      </div>

      <!-- Sidebar -->
      <div class="detail-sidebar">
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;color:var(--gray-800)">Resumen</h3>
            <div class="info-rows">
              <div class="info-row"><span class="info-label">ID</span><span class="info-value">#{{ reporte.id_reporte }}</span></div>
              <div class="info-row"><span class="info-label">Estado</span><span class="badge" :class="getEstadoBadgeClass(reporte.estado?.nombre)">{{ reporte.estado?.nombre || 'Borrador' }}</span></div>
              <div class="info-row" v-if="reporte.usuario"><span class="info-label">Creado por</span><span class="info-value">{{ reporte.usuario?.nombre }}</span></div>
              <div class="info-row"><span class="info-label">Poblacion</span><span class="info-value">{{ reporte.totalPoblacionAfectada || 0 }}</span></div>
              <div class="info-row"><span class="info-label">Familias</span><span class="info-value">{{ reporte.totalFamiliasAfectadas || 0 }}</span></div>
              <div class="info-row"><span class="info-label">Damnificadas</span><span class="info-value">{{ reporte.totalFamiliasDamnificadas || 0 }}</span></div>
              <div class="info-row"><span class="info-label">Fecha evento</span><span class="info-value">{{ formatDate(reporte.fechaEvento) }}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="isLoading" class="loading-page">
    <div class="loading-spinner" style="width:40px;height:40px"></div>
  </div>
  <div v-else class="empty-page">
    <p>{{ loadError || 'Reporte no encontrado' }}</p>
    <router-link to="/app/reportes" class="btn btn-secondary">Volver al historial</router-link>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getEstadoBadgeClass } from '../utils/estados'
import { edanLocalidadesService } from '../api/edanLocalidades'
import api from '../api/config'

const route = useRoute()
const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()

const reporte = ref<any>(null)
const loadError = ref('')
const isLoading = ref(true)
const localityPhotos = ref<Array<{ label: string; url: string; lat?: number; lon?: number }>>([])
const photoMapContainer = ref<HTMLElement | null>(null)
let photoMapInstance: any = null

const photosWithCoords = computed(() => localityPhotos.value.filter(p => p.lat && p.lon))

onMounted(async () => {
  const id = Number(route.params.id)
  await reportes.loadReportes()
  const fromStore = reportes.reportes.find(r => r.id_reporte === id)
  if (fromStore) {
    reporte.value = fromStore
    isLoading.value = false
    loadLocalityPhotos()
    autoTransicionRevision()
    return
  }
  loadError.value = `Reporte #${id} no encontrado`
  isLoading.value = false
})

async function autoTransicionRevision() {
  if (auth.idRol !== 6) return
  const estadoId = reporte.value?.idEdanLocalidadEstado || reporte.value?.id_edan_localidad_estado
  if (estadoId !== 2) return
  try {
    await edanLocalidadesService.updateState(reporte.value.id_reporte, 6)
    if (reporte.value.estado) reporte.value.estado.nombre = 'En revision'
  } catch { /* silencioso */ }
}

async function loadLocalityPhotos() {
  const idLocalidad = reporte.value?.id_reporte
  if (!idLocalidad) return
  const sections = [
    ['Salud', 'salud-establecimientos'],
    ['Viales', 'danos-viales'],
    ['Infraestructura', 'danos-infra-publica'],
    ['Servicios', 'servicios-basicos'],
    ['Educacion', 'unidades-educativas'],
    ['Vivienda', 'danos-vivienda'],
    ['Agricultura', 'danos-agricultura'],
    ['Pecuario', 'danos-pecuarios'],
    ['Infra. productiva', 'infra-productiva']
  ]
  const photos: Array<{ label: string; url: string; lat?: number; lon?: number }> = []
  const results = await Promise.all(sections.map(async ([label, section]) => {
    try { return { label, items: await edanLocalidadesService.getSection(idLocalidad, section) } } catch { return { label, items: [] } }
  }))
  for (const result of results) {
    for (const item of result.items as any[]) {
      if (!item.fotografia) continue
      try {
        if (String(item.fotografia).startsWith('data:') || String(item.fotografia).startsWith('http')) {
          photos.push({ label: result.label, url: item.fotografia, lat: item.coordenadaLat || item.coordenada_lat, lon: item.coordenadaLon || item.coordenada_lon })
        } else {
          const response = await api.get(`/upload/descargar/${encodeURIComponent(item.fotografia)}`, { responseType: 'blob' })
          photos.push({ label: result.label, url: URL.createObjectURL(response.data), lat: item.coordenadaLat || item.coordenada_lat, lon: item.coordenadaLon || item.coordenada_lon })
        }
      } catch { /* unavailable */ }
    }
  }
  localityPhotos.value = photos
}

function formatDate(d?: string) {
  if (!d) return '-'
  try { return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' }) } catch { return d }
}

function handleEdit() {
  if (!reporte.value?.id_reporte) return
  sessionStorage.setItem('localidad_edit', JSON.stringify(reporte.value))
  router.push({ name: 'reporte-nuevo', query: { editar: String(reporte.value.id_reporte) } })
}

watch(photosWithCoords, async (coords: any[]) => {
  if (coords.length && photoMapContainer.value) {
    await nextTick()
    initPhotoMap(coords)
  }
})

async function initPhotoMap(coords: Array<{ label: string; url: string; lat: number; lon: number }>) {
  if (photoMapInstance) {
    photoMapInstance.remove()
    photoMapInstance = null
  }
  try {
    const L = await import('leaflet')
    await nextTick()
    if (!photoMapContainer.value) return

    const map = L.map(photoMapContainer.value, { zoomControl: true, attributionControl: false })
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', { maxZoom: 19 }).addTo(map)

    const bounds: any[] = []
    coords.forEach((photo) => {
      const lat = Number(photo.lat)
      const lon = Number(photo.lon)
      if (isNaN(lat) || isNaN(lon)) return

      const icon = L.divIcon({
        className: 'photo-marker',
        html: `<div style="width:12px;height:12px;border-radius:50%;background:var(--accent-orange);border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.3)"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6]
      })

      L.marker([lat, lon], { icon })
        .bindTooltip(photo.label, { direction: 'top', offset: [0, -8] })
        .bindPopup(`<b>${photo.label}</b><br>${lat.toFixed(6)}, ${lon.toFixed(6)}`)
        .addTo(map)
      bounds.push([lat, lon])
    })

    if (bounds.length === 1) {
      map.setView(bounds[0], 14)
    } else if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40] })
    }
    photoMapInstance = map
  } catch (e) { console.error('Photo map error', e) }
}
</script>

<style scoped>
.detail-page { max-width: 1200px; margin: 0 auto; }
.detail-layout { display: grid; grid-template-columns: 1fr 300px; gap: 24px; align-items: start; }
.detail-main { min-width: 0; }
.detail-document { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-md); overflow: hidden; }

.doc-header { background: linear-gradient(135deg, var(--primary-dark), var(--primary)); color: white; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; }
.doc-header h2 { font-size: 16px; font-weight: 800; }
.doc-header p { font-size: 11px; opacity: 0.8; margin-top: 2px; }

.doc-section { padding: 16px 24px; border-bottom: 1px solid var(--gray-100); }
.doc-section h3 { font-size: 13px; font-weight: 700; color: var(--gray-600); text-transform: uppercase; margin-bottom: 12px; display: flex; gap: 8px; align-items: center; }
.section-num { display: inline-flex; width: 22px; height: 22px; background: var(--primary-100); color: var(--primary); border-radius: 50%; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; }

.doc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.doc-field label { display: block; font-size: 11px; color: var(--gray-400); text-transform: uppercase; }
.doc-field span { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.full-width { grid-column: 1 / -1; }

.detail-card { background: var(--gray-50); border: 1px solid var(--gray-100); border-radius: var(--radius); padding: 12px; margin-bottom: 8px; }
.detail-card .card-header { font-size: 12px; font-weight: 700; color: var(--primary); margin-bottom: 8px; }
.card-row { display: flex; gap: 8px; font-size: 12px; padding: 3px 0; }
.card-label { color: var(--gray-400); font-weight: 600; min-width: 80px; }

.impact-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.tag { padding: 3px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; background: var(--primary-50); color: var(--primary); }
.tag-danger { background: var(--danger-light); color: var(--danger); }
.tag-orange { background: var(--primary-50); color: var(--primary-dark); }
.tag-red { background: var(--danger-light); color: var(--danger); }
.tag-blue { background: var(--primary-100); color: var(--primary-light); }
.tag-yellow { background: var(--warning-light); color: var(--warning); }
.tag-green { background: var(--success-light); color: var(--success); }
.tag-purple { background: var(--purple-light); color: var(--purple); }
.danger { color: var(--danger); font-weight: 700; }

.locality-photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px; }
.locality-photo { overflow: hidden; border: 1px solid var(--gray-200); border-radius: var(--radius); background: var(--gray-50); }
.locality-photo img { width: 100%; height: 140px; object-fit: cover; display: block; }
.locality-photo span { display: block; padding: 6px 8px; font-size: 11px; color: var(--gray-600); font-weight: 600; }
.photo-coords { display: flex; align-items: center; gap: 4px; font-size: 10px; color: var(--gray-400); font-family: monospace; }
.photo-map { width: 100%; height: 300px; border-radius: var(--radius); border: 1px solid var(--gray-200); }
:deep(.photo-marker) { background: transparent; border: none; }

.detail-sidebar { position: sticky; top: 20px; }
.info-rows { display: flex; flex-direction: column; gap: 8px; }
.info-row { display: flex; justify-content: space-between; align-items: center; padding: 4px 0; }
.info-label { font-size: 12px; color: var(--gray-400); }
.info-value { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.badge { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.badge-gray { background: var(--gray-100); color: var(--gray-600); }
.badge-success { background: var(--success-light); color: var(--success); }
.badge-warning { background: var(--warning-light); color: var(--warning); }
.badge-danger { background: var(--danger-light); color: var(--danger); }
.loading-page, .empty-page { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; gap: 16px; }

.rea-theme { }

@media (max-width: 900px) { .detail-layout { grid-template-columns: 1fr; } }
</style>
