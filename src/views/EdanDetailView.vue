<template>
  <div class="detail-page edan-theme" v-if="evaluacion">
    <div class="page-header">
      <div>
        <h1 class="page-title">Evaluacion EDAN #{{ evaluacion.idEdan }}</h1>
        <p class="page-subtitle">{{ evaluacion.municipio?.nombre }} - {{ formatDate(evaluacion.fechaEvento || undefined) }}</p>
      </div>
      <div class="header-actions">
        <router-link to="/app/edan" class="btn btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Volver
        </router-link>
      </div>
    </div>

    <div class="detail-header-card">
      <div class="header-info">
        <div class="header-badge" :class="getEstadoBadgeClass(typeof evaluacion.estado === 'string' ? evaluacion.estado : evaluacion.estado?.nombre)">
          <span v-html="getEstadoIcon(typeof evaluacion.estado === 'string' ? evaluacion.estado : evaluacion.estado?.nombre)"></span>
          {{ typeof evaluacion.estado === 'string' ? evaluacion.estado : evaluacion.estado?.nombre || 'Pendiente' }}
        </div>
        <div class="header-meta">
          <span>{{ evaluacion.tipoEvento?.nombre || '-' }}</span>
          <span>{{ evaluacion.fechaEvento }} {{ evaluacion.horaEvento }}</span>
          <span>{{ evaluacion.departamento?.nombre }} / {{ evaluacion.provincia?.nombre }}</span>
        </div>
      </div>
      <div class="header-stats">
        <div class="stat">
          <span class="stat-value">{{ evaluacion.totalPoblacionAfectada || 0 }}</span>
          <span class="stat-label">Afectados</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ evaluacion.totalFamiliasAfectadas || 0 }}</span>
          <span class="stat-label">Familias</span>
        </div>
        <div class="stat">
          <span class="stat-value">{{ evaluacion.totalFamiliasDamnificadas || 0 }}</span>
          <span class="stat-label">Damnificadas</span>
        </div>
      </div>
    </div>

    <div class="sections-grid">
      <!-- 01 Datos Generales -->
      <div class="section-card">
        <div class="section-header"><span class="section-num">01</span> Datos Generales</div>
        <div class="section-body">
          <div class="field-row"><span class="field-label">Alcalde</span><span class="field-value">{{ evaluacion.nombreAlcalde || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Fono</span><span class="field-value">{{ evaluacion.fonoAlcalde || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Departamento</span><span class="field-value">{{ evaluacion.departamento?.nombre || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Provincia</span><span class="field-value">{{ evaluacion.provincia?.nombre || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Municipio</span><span class="field-value">{{ evaluacion.municipio?.nombre || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Fecha llenado</span><span class="field-value">{{ evaluacion.fechaLlenado || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Localidades afectadas</span><span class="field-value">{{ evaluacion.localidadesAfectadas || evaluacion.localidades?.length || 0 }}</span></div>
        </div>
      </div>

      <!-- 02 Poblacion Afectada -->
      <div class="section-card">
        <div class="section-header"><span class="section-num">02</span> Poblacion Afectada</div>
        <div class="section-body">
          <div class="field-row"><span class="field-label">Total poblacion afectada</span><span class="field-value highlight">{{ evaluacion.totalPoblacionAfectada || 0 }}</span></div>
          <div class="field-row"><span class="field-label">Total familias afectadas</span><span class="field-value highlight">{{ evaluacion.totalFamiliasAfectadas || 0 }}</span></div>
          <div class="field-row"><span class="field-label">Total familias damnificadas</span><span class="field-value highlight">{{ evaluacion.totalFamiliasDamnificadas || 0 }}</span></div>
        </div>
      </div>

      <!-- 03 Impacto Poblacion -->
      <div class="section-card" v-if="evaluacion.impactoPoblacion">
        <div class="section-header"><span class="section-num">03</span> Impacto en Poblacion</div>
        <div class="section-body">
          <div class="field-row"><span class="field-label">Grupo etario</span><span class="field-value">{{ evaluacion.impactoPoblacion.grupoEtario || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Fallecidos</span><span class="field-value danger">{{ evaluacion.impactoPoblacion.fallecidos || 0 }}</span></div>
          <div class="field-row"><span class="field-label">Heridos</span><span class="field-value warning">{{ evaluacion.impactoPoblacion.heridos || 0 }}</span></div>
          <div class="field-row"><span class="field-label">Desaparecidos</span><span class="field-value danger">{{ evaluacion.impactoPoblacion.desaparecidos || 0 }}</span></div>
          <div v-if="evaluacion.impactoPoblacion.observaciones" class="field-row"><span class="field-label">Observaciones</span><span class="field-value">{{ evaluacion.impactoPoblacion.observaciones }}</span></div>
        </div>
      </div>

      <!-- 04 Necesidades Primera Respuesta -->
      <div class="section-card" v-if="evaluacion.necesidadPrimeraRespuesta">
        <div class="section-header"><span class="section-num">04</span> Necesidades Primera Respuesta</div>
        <div class="section-body">
          <div class="tags-row">
            <span v-if="evaluacion.necesidadPrimeraRespuesta.busqueda" class="tag">Busqueda</span>
            <span v-if="evaluacion.necesidadPrimeraRespuesta.salvamento" class="tag">Salvamento</span>
            <span v-if="evaluacion.necesidadPrimeraRespuesta.evacuacion" class="tag">Evacuacion</span>
            <span v-if="!evaluacion.necesidadPrimeraRespuesta.busqueda && !evaluacion.necesidadPrimeraRespuesta.salvamento && !evaluacion.necesidadPrimeraRespuesta.evacuacion" class="tag tag-empty">Ninguna seleccionada</span>
          </div>
          <div v-if="evaluacion.necesidadPrimeraRespuesta.observaciones" class="field-row"><span class="field-label">Observaciones</span><span class="field-value">{{ evaluacion.necesidadPrimeraRespuesta.observaciones }}</span></div>
        </div>
      </div>

      <!-- 05 Salud -->
      <div class="section-card" v-if="evaluacion.establecimientosSalud?.length">
        <div class="section-header"><span class="section-num">05</span> Salud</div>
        <div class="section-body">
          <div v-for="(s, i) in evaluacion.establecimientosSalud" :key="i" class="sub-card">
            <div class="sub-card-header">Establecimiento {{ i + 1 }}</div>
            <div class="field-row"><span class="field-label">Nombre</span><span class="field-value">{{ s.nombreEstablecimiento || '-' }}</span></div>
            <div class="field-row"><span class="field-label">Comunidad</span><span class="field-value">{{ s.comunidad || '-' }}</span></div>
            <div class="field-row"><span class="field-label">Nivel</span><span class="field-value">{{ s.nivelAtencion || '-' }}</span></div>
            <div class="tags-row">
              <span v-if="s.danoParcial" class="tag">Parcial</span>
              <span v-if="s.danoTotal" class="tag tag-danger">Total</span>
            </div>
            <div class="field-row"><span class="field-label">Medicos</span><span class="field-value">{{ s.medicosAfectados || 0 }}</span></div>
            <div class="field-row"><span class="field-label">Enfermeras</span><span class="field-value">{{ s.enfermerasAfectados || 0 }}</span></div>
          </div>
        </div>
      </div>

      <!-- 06 Infraestructura Vial -->
      <div class="section-card" v-if="evaluacion.danosViales?.length">
        <div class="section-header"><span class="section-num">06</span> Infraestructura Vial</div>
        <div class="section-body">
          <div v-for="(d, i) in evaluacion.danosViales" :key="i" class="sub-card">
            <div class="sub-card-header">Via {{ i + 1 }}</div>
            <div class="field-row"><span class="field-label">Via/Puente</span><span class="field-value">{{ d.via ? 'Via' : d.puente ? 'Puente' : '-' }}</span></div>
            <div class="field-row"><span class="field-label">Tramo</span><span class="field-value">{{ d.tramo || '-' }}</span></div>
            <div class="tags-row">
              <span v-if="d.danoParcial" class="tag">Parcial</span>
              <span v-if="d.danoTotal" class="tag tag-danger">Total</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 07 Infraestructura Publica -->
      <div class="section-card" v-if="evaluacion.danosInfraPublica?.length">
        <div class="section-header"><span class="section-num">07</span> Infraestructura Publica</div>
        <div class="section-body">
          <div v-for="(d, i) in evaluacion.danosInfraPublica" :key="i" class="sub-card">
            <div class="field-row"><span class="field-label">Comunidad</span><span class="field-value">{{ d.comunidad || '-' }}</span></div>
            <div class="field-row"><span class="field-label">Tipo</span><span class="field-value">{{ d.tipoEstructura || '-' }}</span></div>
            <div class="tags-row">
              <span v-if="d.danoParcial" class="tag">Parcial</span>
              <span v-if="d.danoTotal" class="tag tag-danger">Total</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 08 Servicios Basicos -->
      <div class="section-card" v-if="evaluacion.serviciosBasicos">
        <div class="section-header"><span class="section-num">08</span> Servicios Basicos</div>
        <div class="section-body">
          <div class="tags-row">
            <span v-if="evaluacion.serviciosBasicos.luzElectrica" class="tag">Luz electrica</span>
            <span v-if="evaluacion.serviciosBasicos.aguaPotable" class="tag">Agua potable</span>
            <span v-if="evaluacion.serviciosBasicos.alcantarillado" class="tag">Alcantarillado</span>
            <span v-if="evaluacion.serviciosBasicos.gasDomiciliario" class="tag">Gas</span>
            <span v-if="evaluacion.serviciosBasicos.telecomunicaciones" class="tag">Telecomunicaciones</span>
          </div>
          <div class="tags-row">
            <span v-if="evaluacion.serviciosBasicos.danoParcial" class="tag">Parcial</span>
            <span v-if="evaluacion.serviciosBasicos.danoTotal" class="tag tag-danger">Total</span>
          </div>
          <div v-if="evaluacion.serviciosBasicos.necesidadesInmediatas" class="field-row"><span class="field-label">Necesidades</span><span class="field-value">{{ evaluacion.serviciosBasicos.necesidadesInmediatas }}</span></div>
        </div>
      </div>

      <!-- 09 Educacion -->
      <div class="section-card" v-if="evaluacion.unidadesEducativas?.length || evaluacion.afectacionEducativa">
        <div class="section-header"><span class="section-num">09</span> Educacion</div>
        <div class="section-body">
          <div v-for="(u, i) in evaluacion.unidadesEducativas" :key="i" class="sub-card">
            <div class="sub-card-header">{{ u.nombreEstablecimiento || 'Unidad ' + (i+1) }}</div>
            <div class="field-row"><span class="field-label">Comunidad</span><span class="field-value">{{ u.comunidad || '-' }}</span></div>
            <div class="tags-row">
              <span v-if="u.danoParcial" class="tag">Parcial</span>
              <span v-if="u.danoTotal" class="tag tag-danger">Total</span>
              <span v-if="u.suspensionClases" class="tag">Suspension</span>
              <span v-if="u.funcionaAlbergue" class="tag">Albergue</span>
            </div>
          </div>
          <div v-if="evaluacion.afectacionEducativa" class="sub-card">
            <div class="sub-card-header">Afectacion Educativa</div>
            <div class="field-row"><span class="field-label">Estudiantes</span><span class="field-value">{{ evaluacion.afectacionEducativa.estudiantes || 0 }}</span></div>
            <div class="field-row"><span class="field-label">Profesores</span><span class="field-value">{{ evaluacion.afectacionEducativa.profesores || 0 }}</span></div>
            <div class="field-row"><span class="field-label">Administrativos</span><span class="field-value">{{ evaluacion.afectacionEducativa.administrativos || 0 }}</span></div>
          </div>
        </div>
      </div>

      <!-- 10 Vivienda -->
      <div class="section-card" v-if="evaluacion.danosVivienda?.length">
        <div class="section-header"><span class="section-num">10</span> Vivienda</div>
        <div class="section-body">
          <div v-for="(v, i) in evaluacion.danosVivienda" :key="i" class="sub-card">
            <div class="field-row"><span class="field-label">Comunidad</span><span class="field-value">{{ v.comunidad || '-' }}</span></div>
            <div class="field-row"><span class="field-label">Dano parcial</span><span class="field-value">{{ v.danoParcial || 0 }}</span></div>
            <div class="field-row"><span class="field-label">Dano total</span><span class="field-value danger">{{ v.danoTotal || 0 }}</span></div>
          </div>
        </div>
      </div>

      <!-- 11 Agropecuario -->
      <div class="section-card" v-if="evaluacion.danosAgricultura?.length || evaluacion.danosPecuarios?.length">
        <div class="section-header"><span class="section-num">11</span> Agropecuario</div>
        <div class="section-body">
          <div v-if="evaluacion.danosAgricultura?.length">
            <div class="sub-section-title">Agricultura</div>
            <div v-for="(a, i) in evaluacion.danosAgricultura" :key="'agri-'+i" class="sub-card">
              <div class="field-row"><span class="field-label">Cultivo</span><span class="field-value">{{ a.tipoCultivo || '-' }}</span></div>
              <div class="field-row"><span class="field-label">Ha afectadas</span><span class="field-value">{{ a.hectareasAfectadas || 0 }}</span></div>
              <div class="field-row"><span class="field-label">Ha perdidas</span><span class="field-value danger">{{ a.hectareasPerdidas || 0 }}</span></div>
            </div>
          </div>
          <div v-if="evaluacion.danosPecuarios?.length">
            <div class="sub-section-title">Pecuario</div>
            <div v-for="(p, i) in evaluacion.danosPecuarios" :key="'pec-'+i" class="sub-card">
              <div class="field-row"><span class="field-label">Especie</span><span class="field-value">{{ p.especie || '-' }}</span></div>
              <div class="field-row"><span class="field-label">Afectados</span><span class="field-value">{{ p.animalesAfectados || 0 }}</span></div>
              <div class="field-row"><span class="field-label">Muertos</span><span class="field-value danger">{{ p.animalesMuertos || 0 }}</span></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 12 Proteccion -->
      <div class="section-card" v-if="evaluacion.proteccion">
        <div class="section-header"><span class="section-num">12</span> Proteccion</div>
        <div class="section-body">
          <div v-if="evaluacion.proteccion.vulnerables" class="vulnerables-grid">
            <div class="vuln-item" v-for="g in vulnerablesList" :key="g.key">
              <span class="vuln-label">{{ g.label }}</span>
              <span class="vuln-value">{{ getVulnValue(g.key) }}</span>
            </div>
          </div>
          <div class="field-row" style="margin-top:12px"><span class="field-label">Total mujeres</span><span class="field-value">{{ evaluacion.proteccion.mujeres || 0 }}</span></div>
          <div class="field-row"><span class="field-label">Total hombres</span><span class="field-value">{{ evaluacion.proteccion.hombres || 0 }}</span></div>
          <div class="field-row"><span class="field-label">Total general</span><span class="field-value highlight">{{ evaluacion.proteccion.total || 0 }}</span></div>
        </div>
      </div>

      <!-- 13 Necesidades Humanitarias -->
      <div class="section-card" v-if="evaluacion.necesidadHumanitaria">
        <div class="section-header"><span class="section-num">13</span> Necesidades Humanitarias</div>
        <div class="section-body">
          <div class="tags-row">
            <span v-if="evaluacion.necesidadHumanitaria.alimentos" class="tag">Alimentos</span>
            <span v-if="evaluacion.necesidadHumanitaria.refugioVivienda" class="tag">Refugio</span>
            <span v-if="evaluacion.necesidadHumanitaria.ropaCama" class="tag">Ropa cama</span>
            <span v-if="evaluacion.necesidadHumanitaria.articulosHigiene" class="tag">Higiene</span>
            <span v-if="evaluacion.necesidadHumanitaria.articulosCocina" class="tag">Cocina</span>
            <span v-if="evaluacion.necesidadHumanitaria.prendasVestir" class="tag">Prendas</span>
            <span v-if="evaluacion.necesidadHumanitaria.herramientas" class="tag">Herramientas</span>
            <span v-if="evaluacion.necesidadHumanitaria.almacenamientoAgua" class="tag">Agua</span>
            <span v-if="evaluacion.necesidadHumanitaria.banos" class="tag">Banos</span>
          </div>
        </div>
      </div>

      <!-- Responsable -->
      <div class="section-card" v-if="evaluacion.responsable">
        <div class="section-header"><span class="section-num">14</span> Responsable</div>
        <div class="section-body">
          <div class="field-row"><span class="field-label">Nombre</span><span class="field-value">{{ evaluacion.responsable.nombre || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Cargo</span><span class="field-value">{{ evaluacion.responsable.cargo || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Fono</span><span class="field-value">{{ evaluacion.responsable.fono || '-' }}</span></div>
          <div class="field-row"><span class="field-label">Correo</span><span class="field-value">{{ evaluacion.responsable.correo || '-' }}</span></div>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="isLoading" class="loading-page"><div class="loading-spinner"></div></div>
  <div v-else class="loading-page">
    <p>Evaluacion no encontrada</p>
    <router-link to="/app/edan" class="btn btn-secondary" style="margin-top:16px">Volver al historial</router-link>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { edanService } from '../api/edan'
import type { Edan } from '../types'

const route = useRoute()
const evaluacion = ref<Edan | null>(null)
const isLoading = ref(true)

onMounted(async () => {
  const id = Number(route.params.id)
  try {
    evaluacion.value = await edanService.getById(id)
  } catch { evaluacion.value = null }
  isLoading.value = false
})

const vulnerablesList = [
  { key: 'ninos', label: 'Ninos' },
  { key: 'adolescentes', label: 'Adolescentes' },
  { key: 'mujeresLactantes', label: 'Mujeres lactantes' },
  { key: 'mujeresEmbarazadas', label: 'Mujeres embarazadas' },
  { key: 'adultosMayores', label: 'Adultos mayores' },
  { key: 'personasDiscapacidad', label: 'Con discapacidad' },
  { key: 'personasEnfermedad', label: 'Con enfermedad' }
]

function getVulnValue(key: string): number {
  return (evaluacion.value?.proteccion?.vulnerables as any)?.[key] || 0
}

function getEstadoBadgeClass(nombre?: string): string {
  const n = (nombre || '').toLowerCase()
  if (n === 'enviado') return 'badge-enviado'
  if (n.includes('revision')) return 'badge-revision'
  if (n === 'aprobado') return 'badge-aprobado'
  if (n === 'rechazado') return 'badge-rechazado'
  if (n === 'cerrado') return 'badge-cerrado'
  return 'badge-enviado'
}

function getEstadoIcon(nombre?: string): string {
  const n = (nombre || '').toLowerCase()
  if (n === 'enviado') return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>'
  if (n.includes('revision')) return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>'
  if (n === 'aprobado') return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
  if (n === 'rechazado') return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
  return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
}

function formatDate(d?: string) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
}
</script>

<style scoped>
.detail-page { max-width: 1100px; margin: 0 auto; }

.detail-header-card {
  background: linear-gradient(135deg, var(--primary-dark), var(--primary));
  color: white; border-radius: var(--radius-md); padding: 24px;
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 24px; flex-wrap: wrap; gap: 16px;
}
.header-info { display: flex; flex-direction: column; gap: 8px; }
.header-badge {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 12px; border-radius: 12px;
  font-size: 12px; font-weight: 700; width: fit-content;
  background: rgba(255,255,255,0.2); color: white;
}
.header-meta { display: flex; gap: 16px; font-size: 13px; opacity: 0.9; flex-wrap: wrap; }
.header-stats { display: flex; gap: 20px; }
.stat { display: flex; flex-direction: column; align-items: center; }
.stat-value { font-size: 24px; font-weight: 800; }
.stat-label { font-size: 11px; opacity: 0.8; }

.sections-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 32px; }

.section-card {
  background: var(--white); border-radius: var(--radius-md);
  border: 1px solid var(--gray-100); box-shadow: var(--shadow-sm);
  overflow: hidden;
}
.section-header {
  display: flex; align-items: center; gap: 10px;
  padding: 14px 20px; font-size: 14px; font-weight: 700;
  color: var(--gray-800); border-bottom: 1px solid var(--gray-100);
  background: var(--gray-50);
}
.section-num {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border-radius: 50%;
  background: var(--primary-50); color: var(--primary);
  font-size: 12px; font-weight: 800; flex-shrink: 0;
}
.section-body { padding: 16px 20px; }

.field-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 6px 0; border-bottom: 1px solid var(--gray-50);
}
.field-row:last-child { border-bottom: none; }
.field-label { font-size: 12px; color: var(--gray-400); }
.field-value { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.field-value.highlight { color: var(--primary); font-size: 16px; }
.field-value.danger { color: var(--danger); }
.field-value.warning { color: var(--warning); }

.tags-row { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.tag {
  padding: 3px 10px; background: var(--primary-50); color: var(--primary);
  border-radius: 12px; font-size: 11px; font-weight: 600;
}
.tag-danger { background: var(--danger-light); color: var(--danger); }
.tag-empty { background: var(--gray-100); color: var(--gray-400); }

.sub-card {
  background: var(--gray-50); border: 1px solid var(--gray-100);
  border-radius: var(--radius); padding: 12px; margin-bottom: 8px;
}
.sub-card:last-child { margin-bottom: 0; }
.sub-card-header {
  font-size: 12px; font-weight: 700; color: var(--gray-600);
  margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.04em;
}
.sub-section-title {
  font-size: 12px; font-weight: 700; color: var(--primary);
  margin: 12px 0 8px; text-transform: uppercase; letter-spacing: 0.04em;
}

.vulnerables-grid {
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;
}
.vuln-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 6px 10px; background: var(--gray-50); border-radius: var(--radius);
}
.vuln-label { font-size: 11px; color: var(--gray-500); }
.vuln-value { font-size: 13px; font-weight: 700; color: var(--gray-800); }

.badge-enviado { background: rgba(255,255,255,0.2); }
.badge-revision { background: rgba(255,255,255,0.2); }
.badge-aprobado { background: rgba(255,255,255,0.2); }
.badge-rechazado { background: rgba(255,255,255,0.2); }
.badge-cerrado { background: rgba(255,255,255,0.2); }

.loading-page { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 60vh; }

@media (max-width: 768px) {
  .sections-grid { grid-template-columns: 1fr; }
  .detail-header-card { flex-direction: column; text-align: center; }
  .header-stats { justify-content: center; }
  .vulnerables-grid { grid-template-columns: 1fr; }
}

.edan-theme { }
</style>
