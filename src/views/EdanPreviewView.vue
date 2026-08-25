<template>
  <div class="preview-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Vista Previa EDAN</h1>
        <p class="page-subtitle">Revise los datos antes de enviar</p>
      </div>
      <button class="btn btn-secondary" @click="goBack">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Volver y Editar
      </button>
    </div>

    <div v-if="data" class="preview-document">
      <div class="doc-header">
        <div class="doc-header-top">
          <div><h2>EVALUACION EDAN</h2><p>SINAGER SAT</p></div>
        </div>
      </div>

      <!-- 1. DATOS GENERALES -->
      <div class="doc-section"><h3><span class="sn">01</span> Datos Generales</h3>
        <div class="dg"><div class="df"><label>Alcalde</label><span>{{ data.nombreAlcalde }}</span></div><div class="df"><label>Fono</label><span>{{ data.fonoAlcalde }}</span></div><div class="df"><label>Departamento</label><span>{{ data.departamentoNombre }}</span></div><div class="df"><label>Municipio</label><span>{{ data.municipioNombre }}</span></div><div class="df"><label>Fecha llenado</label><span>{{ data.fechaLlenado }}</span></div><div class="df"><label>Fecha evento</label><span>{{ data.fechaEvento }}</span></div><div class="df"><label>Hora evento</label><span>{{ data.horaEvento }}</span></div><div class="df"><label>Localidades afectadas</label><span>{{ data.localidadesAfectadas }}</span></div></div>
      </div>

      <!-- 2. POBLACION -->
      <div class="doc-section"><h3><span class="sn">02</span> Poblacion Afectada y Damnificada</h3>
        <div class="dg"><div class="df"><label>Poblacion afectada</label><span>{{ data.totalPoblacionAfectada }}</span></div><div class="df"><label>Familias afectadas</label><span>{{ data.totalFamiliasAfectadas }}</span></div><div class="df"><label>Familias damnificadas</label><span>{{ data.totalFamiliasDamnificadas }}</span></div></div>
      </div>

      <!-- 3. MUNICIPIO -->
      <div class="doc-section"><h3><span class="sn">03</span> Municipio Afectado</h3>
        <div class="df"><label>Tipo de evento</label><span>{{ data.tipoEventoNombre || '-' }}</span></div>
        <h4 class="sh">Impacto en la poblacion</h4>
        <div class="dg"><div class="df"><label>Grupo etario</label><span>{{ data.impactoPoblacion?.grupoEtario || '-' }}</span></div><div class="df"><label>Fallecidos</label><span>{{ data.impactoPoblacion?.fallecidos || 0 }}</span></div><div class="df"><label>Heridos</label><span>{{ data.impactoPoblacion?.heridos || 0 }}</span></div><div class="df"><label>Desaparecidos</label><span>{{ data.impactoPoblacion?.desaparecidos || 0 }}</span></div></div>
        <div class="df" v-if="data.impactoPoblacion?.observaciones"><label>Observaciones</label><span>{{ data.impactoPoblacion.observaciones }}</span></div>
        <h4 class="sh">Necesidades primera respuesta</h4>
        <div class="tags"><span v-if="data.necesidadPrimeraRespuesta?.busqueda" class="tag">Busqueda</span><span v-if="data.necesidadPrimeraRespuesta?.salvamento" class="tag">Salvamento</span><span v-if="data.necesidadPrimeraRespuesta?.evacuacion" class="tag">Evacuacion</span></div>
        <div class="df" v-if="data.necesidadPrimeraRespuesta?.observaciones"><label>Observaciones</label><span>{{ data.necesidadPrimeraRespuesta.observaciones }}</span></div>
      </div>

      <!-- 4. SALUD -->
      <div class="doc-section"><h3><span class="sn">04</span> Salud</h3>
        <h4 class="sh">Danos en servicios de salud ({{ data.establecimientosSalud?.length || 0 }})</h4>
        <div v-for="(e,i) in data.establecimientosSalud" :key="i" class="tb">
          <div class="tb-row"><span class="tb-label">Nombre</span><span>{{ e.nombreEstablecimiento || '-' }}</span></div>
          <div class="tb-row"><span class="tb-label">Comunidad</span><span>{{ e.comunidad || '-' }}</span></div>
          <div class="tb-row"><span class="tb-label">Nivel</span><span>{{ e.nivelAtencion || '-' }}</span></div>
          <div class="tags"><span v-if="e.danoParcial" class="tag">Dano parcial</span><span v-if="e.danoTotal" class="tag">Dano total</span></div>
          <div class="tb-row"><span class="tb-label">Medicos</span><span>{{ e.medicosAfectados }}</span></div>
          <div class="tb-row"><span class="tb-label">Enfermeras</span><span>{{ e.enfermerasAfectados }}</span></div>
        </div>
        <h4 class="sh">Necesidades en salud</h4>
        <div class="tags"><span v-if="data.necesidadSalud?.botiquines" class="tag">Botiquines</span></div>
        <div class="df" v-if="data.necesidadSalud?.atencionInmediata"><label>Atencion inmediata</label><span>{{ data.necesidadSalud.atencionInmediata }}</span></div>
      </div>

      <!-- 5. INFRAESTRUCTURA -->
      <div class="doc-section"><h3><span class="sn">05</span> Infraestructura</h3>
        <h4 class="sh">Vias y puentes ({{ data.danosViales?.length || 0 }})</h4>
        <div v-for="(d,i) in data.danosViales" :key="i" class="tb">
          <div class="tb-row"><span class="tb-label">Via</span><span>{{ d.viaPuente || '-' }}</span></div>
          <div class="tb-row"><span class="tb-label">Tramo</span><span>{{ d.tramo || '-' }}</span></div>
          <div class="tags"><span v-if="d.danoParcial" class="tag">Parcial</span><span v-if="d.danoTotal" class="tag">Total</span></div>
        </div>
        <h4 class="sh">Infraestructura publica ({{ data.danosInfraPublica?.length || 0 }})</h4>
        <div v-for="(d,i) in data.danosInfraPublica" :key="i" class="tb">
          <div class="tb-row"><span class="tb-label">Comunidad</span><span>{{ d.comunidad || '-' }}</span></div>
          <div class="tb-row"><span class="tb-label">Tipo</span><span>{{ d.tipoEstructura || '-' }}</span></div>
          <div class="tags"><span v-if="d.danoParcial" class="tag">Parcial</span><span v-if="d.danoTotal" class="tag">Total</span></div>
        </div>
      </div>

      <!-- 6. SERVICIOS BASICOS -->
      <div class="doc-section"><h3><span class="sn">06</span> Servicios Basicos</h3>
        <div class="tags">
          <span v-if="data.serviciosBasicos?.luzElectrica" class="tag">Luz electrica</span>
          <span v-if="data.serviciosBasicos?.aguaPotable" class="tag">Agua potable</span>
          <span v-if="data.serviciosBasicos?.alcantarillado" class="tag">Alcantarillado</span>
          <span v-if="data.serviciosBasicos?.gasDomiciliario" class="tag">Gas</span>
          <span v-if="data.serviciosBasicos?.telecomunicaciones" class="tag">Telecomunicaciones</span>
        </div>
        <div class="tags"><span v-if="data.serviciosBasicos?.danoParcial" class="tag">Parcial</span><span v-if="data.serviciosBasicos?.danoTotal" class="tag">Total</span></div>
      </div>

      <!-- 7. EDUCACION -->
      <div class="doc-section"><h3><span class="sn">07</span> Educacion</h3>
        <h4 class="sh">Unidades educativas ({{ data.unidadesEducativas?.length || 0 }})</h4>
        <div v-for="(u,i) in data.unidadesEducativas" :key="i" class="tb">
          <div class="tb-row"><span class="tb-label">Nombre</span><span>{{ u.nombreEstablecimiento || '-' }}</span></div>
          <div class="tb-row"><span class="tb-label">Comunidad</span><span>{{ u.comunidad || '-' }}</span></div>
          <div class="tags"><span v-if="u.danoParcial" class="tag">Parcial</span><span v-if="u.danoTotal" class="tag">Total</span><span v-if="u.suspensionClases" class="tag">Suspension clases</span><span v-if="u.perdidaMaterial" class="tag">Perdida material</span><span v-if="u.funcionaAlbergue" class="tag">Albergue</span></div>
        </div>
        <h4 class="sh">Afectacion educativa</h4>
        <div class="dg"><div class="df"><label>Estudiantes</label><span>{{ data.afectacionEducativa?.estudiantes || 0 }}</span></div><div class="df"><label>Profesores</label><span>{{ data.afectacionEducativa?.profesores || 0 }}</span></div><div class="df"><label>Administrativos</label><span>{{ data.afectacionEducativa?.administrativos || 0 }}</span></div><div class="df"><label>Total</label><span>{{ data.afectacionEducativa?.totalAfectados || 0 }}</span></div></div>
      </div>

      <!-- 8. VIVIENDA -->
      <div class="doc-section"><h3><span class="sn">08</span> Vivienda</h3>
        <div v-for="(v,i) in data.danosVivienda" :key="i" class="tb">
          <div class="tb-row"><span class="tb-label">Comunidad</span><span>{{ v.comunidad || '-' }}</span></div>
          <div class="dg"><div class="df"><label>Dano parcial</label><span>{{ v.danoParcial }}</span></div><div class="df"><label>Dano total</label><span>{{ v.danoTotal }}</span></div></div>
        </div>
      </div>

      <!-- 9. AGROPECUARIO -->
      <div class="doc-section"><h3><span class="sn">09</span> Agropecuario</h3>
        <h4 class="sh">Agricultura ({{ data.danosAgricultura?.length || 0 }})</h4>
        <div v-for="(a,i) in data.danosAgricultura" :key="i" class="tb"><div class="tb-row"><span class="tb-label">Cultivo</span><span>{{ a.tipoCultivo || '-' }}</span></div><div class="dg"><div class="df"><label>Ha afectadas</label><span>{{ a.hectareasAfectadas }}</span></div><div class="df"><label>Ha perdidas</label><span>{{ a.hectareasPerdidas }}</span></div></div></div>
        <h4 class="sh">Pecuario ({{ data.danosPecuarios?.length || 0 }})</h4>
        <div v-for="(p,i) in data.danosPecuarios" :key="i" class="tb"><div class="tb-row"><span class="tb-label">Especie</span><span>{{ p.especie || '-' }}</span></div><div class="dg"><div class="df"><label>Afectados</label><span>{{ p.animalesAfectados }}</span></div><div class="df"><label>Muertos</label><span>{{ p.animalesMuertos }}</span></div></div></div>
      </div>

      <!-- 10. PROTECCION -->
      <div class="doc-section"><h3><span class="sn">10</span> Proteccion</h3>
        <h4 class="sh">Vulnerables</h4>
        <div class="dg"><div class="df" v-for="v in vulnItems" :key="v.k"><label>{{ v.l }}</label><span>{{ getVuln(v.k) }}</span></div></div>
        <div class="dg"><div class="df"><label>Mujeres</label><span>{{ data.proteccion?.mujeres || 0 }}</span></div><div class="df"><label>Hombres</label><span>{{ data.proteccion?.hombres || 0 }}</span></div><div class="df"><label>Total</label><span>{{ data.proteccion?.total || 0 }}</span></div></div>
      </div>

      <!-- 11. NECESIDADES HUMANITARIAS -->
      <div class="doc-section"><h3><span class="sn">11</span> Necesidades Humanitarias</h3>
        <div class="tags">
          <span v-if="data.necesidadHumanitaria?.alimentos" class="tag">Alimentos</span>
          <span v-if="data.necesidadHumanitaria?.refugioVivienda" class="tag">Refugio</span>
          <span v-if="data.necesidadHumanitaria?.ropaCama" class="tag">Ropa cama</span>
          <span v-if="data.necesidadHumanitaria?.articulosHigiene" class="tag">Higiene</span>
          <span v-if="data.necesidadHumanitaria?.articulosCocina" class="tag">Cocina</span>
          <span v-if="data.necesidadHumanitaria?.prendasVestir" class="tag">Prendas</span>
          <span v-if="data.necesidadHumanitaria?.herramientas" class="tag">Herramientas</span>
          <span v-if="data.necesidadHumanitaria?.almacenamientoAgua" class="tag">Agua</span>
          <span v-if="data.necesidadHumanitaria?.banos" class="tag">Banos</span>
        </div>
      </div>

      <!-- 12. COMUNIDADES -->
      <div class="doc-section"><h3><span class="sn">12</span> Comunidades Afectadas</h3>
        <div class="tags"><span v-for="(c,i) in data.comunidadesAfectadas" :key="i" class="tag">{{ c.nombreComunidad || '-' }}</span></div>
      </div>

      <!-- 13. RESPONSABLE -->
      <div class="doc-section"><h3><span class="sn">13</span> Responsable</h3>
        <div class="dg"><div class="df"><label>Nombre</label><span>{{ data.responsable?.nombre }}</span></div><div class="df"><label>Cargo</label><span>{{ data.responsable?.cargo }}</span></div><div class="df"><label>Fono</label><span>{{ data.responsable?.fono }}</span></div><div class="df"><label>Correo</label><span>{{ data.responsable?.correo || '-' }}</span></div></div>
      </div>

      <div class="doc-footer"><p>Declaracion Jurada - El presente documento tiene caracter de declaracion jurada.</p></div>
    </div>

    <div class="actions-bar">
      <button class="btn btn-secondary" @click="goBack">Volver y Editar</button>
      <button class="btn btn-primary btn-lg" @click="submitEdan" :disabled="submitting">
        <span v-if="submitting" class="loading-spinner" style="width:16px;height:16px;border-width:2px;"></span>
        {{ submitting ? 'Enviando...' : 'Confirmar y Enviar Evaluacion' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useEdanStore } from '../stores/edan'
import { edanService } from '../api/edan'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'

const router = useRouter()
const edan = useEdanStore()
const auth = useAuthStore()
const catalogos = useCatalogosStore()
const submitting = ref(false)

const data = ref<any>(null)

const vulnItems = [
  { l: 'Ninas/os', k: 'ninos' },
  { l: 'Adolescentes', k: 'adolescentes' },
  { l: 'Mujeres lactantes', k: 'mujeresLactantes' },
  { l: 'Mujeres embarazadas', k: 'mujeresEmbarazadas' },
  { l: 'Adultos mayores', k: 'adultosMayores' },
  { l: 'Discapacidad', k: 'personasDiscapacidad' },
  { l: 'Enfermedad inhabilitante', k: 'personasEnfermedad' }
]

function getVuln(key: string) {
  return (data.value?.proteccion?.vulnerables?.[key]) || 0
}

onMounted(() => {
  const raw = sessionStorage.getItem('edan_preview')
  catalogos.fetchCatalogs()
  if (!raw) {
    router.push({ name: 'edan-nuevo' })
    return
  }
  data.value = JSON.parse(raw)
})

function goBack() {
  if (data.value?.modoConsolidar) {
    router.push({ name: 'edan-nuevo', query: { consolidar: 'true' } })
  } else {
    router.push({ name: 'edan-nuevo' })
  }
}

async function submitEdan() {
  if (!data.value) return
  submitting.value = true
  try {
    if (data.value.modoConsolidar) {
      await edanService.consolidar(
        data.value.id_municipio || auth.idMunicipio || 0,
        data.value.idTipoEvento,
        data.value.localidad_ids || []
      )
    } else {
      await edan.crearEvaluacion({
        id_departamento: auth.idDepartamento || data.value.id_departamento || 0,
        id_provincia: auth.idProvincia || data.value.id_provincia || 0,
        id_municipio: auth.idMunicipio || data.value.id_municipio || 0,
        nombreAlcalde: data.value.nombreAlcalde,
        fonoAlcalde: data.value.fonoAlcalde,
        fechaLlenado: data.value.fechaLlenado,
        fechaEvento: data.value.fechaEvento,
        horaEvento: data.value.horaEvento,
        localidadesAfectadas: data.value.localidadesAfectadas,
        totalPoblacionAfectada: data.value.totalPoblacionAfectada,
        totalFamiliasAfectadas: data.value.totalFamiliasAfectadas,
        totalFamiliasDamnificadas: data.value.totalFamiliasDamnificadas,
        idTipoEvento: data.value.idTipoEvento,
        impactoPoblacion: data.value.impactoPoblacion,
        necesidadPrimeraRespuesta: data.value.necesidadPrimeraRespuesta,
        establecimientosSalud: data.value.establecimientosSalud,
        necesidadSalud: data.value.necesidadSalud,
        danosViales: data.value.danosViales,
        danosInfraPublica: data.value.danosInfraPublica,
        serviciosBasicos: data.value.serviciosBasicos,
        unidadesEducativas: data.value.unidadesEducativas,
        afectacionEducativa: data.value.afectacionEducativa,
        danosVivienda: data.value.danosVivienda,
        danosAgricultura: data.value.danosAgricultura,
        danosPecuarios: data.value.danosPecuarios,
        infraProductiva: data.value.infraProductiva,
        proteccion: data.value.proteccion,
        necesidadHumanitaria: data.value.necesidadHumanitaria,
        comunidadesAfectadas: data.value.comunidadesAfectadas,
        responsable: data.value.responsable,
        id_estado: 1
      })
    }
    sessionStorage.removeItem('edan_preview')
    sessionStorage.removeItem('consolidar_data')
    router.push('/app/edan')
  } catch (e: any) {
    const detail = e.response?.data?.detail
    alert(typeof detail === 'string' ? detail : 'Error al guardar')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.preview-page { max-width: 900px; margin: 0 auto; }
.preview-document { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-md); overflow: hidden; margin-bottom: 24px; }
.doc-header { background: linear-gradient(135deg, var(--primary-dark), var(--primary)); color: white; padding: 20px 24px; }
.doc-header h2 { font-size: 16px; font-weight: 800; }
.doc-section { padding: 16px 24px; border-bottom: 1px solid var(--gray-100); }
.doc-section h3 { font-size: 13px; font-weight: 700; color: var(--gray-600); text-transform: uppercase; margin-bottom: 12px; display: flex; gap: 8px; align-items: center; }
.sn { width: 22px; height: 22px; background: var(--primary-100); color: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; }
.sh { font-size: 12px; font-weight: 600; color: var(--gray-500); margin: 12px 0 6px; }
.df { display: flex; justify-content: space-between; padding: 4px 0; }
.df label { font-size: 12px; color: var(--gray-400); }
.df span { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.dg { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.tags { display: flex; flex-wrap: wrap; gap: 4px; margin: 6px 0; }
.tag { padding: 2px 8px; background: var(--primary-50); color: var(--primary); border-radius: 10px; font-size: 11px; font-weight: 600; }
.tb { border: 1px solid var(--gray-100); border-radius: var(--radius); padding: 8px 12px; margin-bottom: 6px; background: var(--gray-50); }
.tb-row { display: flex; gap: 12px; padding: 2px 0; font-size: 12px; }
.tb-label { color: var(--gray-400); min-width: 80px; }
.doc-footer { padding: 16px 24px; text-align: center; background: var(--gray-50); }
.doc-footer p { font-size: 12px; color: var(--gray-400); }
.actions-bar { display: flex; justify-content: space-between; gap: 12px; padding-bottom: 40px; }
.edan-theme { --primary: #E67E22; --primary-light: #F0A04B; --primary-dark: #C24100; --primary-50: #FFF7ED; --primary-100: #FFEDD5; --primary-200: #FED7AA; }
</style>
