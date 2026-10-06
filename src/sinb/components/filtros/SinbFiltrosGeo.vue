<template>
  <!-- ═══════ FILTROS GEOGRAFÍA (+ slot de contenido de la ruta) — mismo diseño EDAN ═══════ -->
  <div class="filtros-card">
    <div class="filtros-row">
      <!-- Ramas de bloqueo por rol (idénticas a ReportesHistorialView.vue de EDAN).
           soloContenido=true → SIN selects geográficos (catálogos, rankings, rutas
           cuyo endpoint no acepta parámetros territoriales — decisión 28). -->
      <template v-if="!soloContenido">
        <template v-if="!isLockedGeo">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" @change="onDeptoChange" class="input">
              <option :value="null">Todos</option>
              <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input" :disabled="!filtroDepto">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>

        <template v-else-if="alcanceGeo === 'departamento'">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" class="input" disabled>
              <option :value="auth.idDepartamento">{{ auth.departamentoNombre ?? '' }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input">
              <option :value="null">Todas</option>
              <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>

        <div class="filtro-group" v-else>
          <label>Municipio</label>
          <input type="text" class="input" :value="auth.municipioNombre ?? ''" disabled />
        </div>

        <!-- 4º nivel SIN-B: Comunidad (bloqueada si aún no hay municipio) -->
        <div class="filtro-group" v-if="mostrarComunidad">
          <label>Comunidad</label>
          <select v-model="filtroComunidad" @change="onComunidadChange" class="input" :disabled="!puedeElegirComunidad">
            <option :value="null">Todas</option>
            <option v-for="c in catalogos.comunidades" :key="c.id ?? c.codigo_ine" :value="c.codigo_ine ?? c.id">
              {{ c.nombre }}
            </option>
          </select>
        </div>
      </template>

      <!-- Filtros de CONTENIDO propios de cada ruta (estado, tipo, fechas, dimensión…) -->
      <slot name="extra" />

      <div class="filtros-actions">
        <button type="button" class="btn btn-ghost btn-sm" @click="limpiar" title="Limpiar filtros">Limpiar</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useSinbAuthStore } from '../../stores/auth'
import { useCatalogosStore } from '../../stores/catalogos'
import { getAlcanceGeo } from '../../utils/roles'
import { mergeScopeParams } from '../../utils/scope'

/* ═══════════════════════════════════════════════════════════════════
   SinbFiltrosGeo — bloque geo ÚNICO para todas las rutas del SIN-B.
   Mismo markup/clases que las vistas EDAN (.filtros-card/.filtros-row/
   .filtro-group), bloqueo por rol y cascada Depto→Prov→Mun→Comunidad.
   Uso:  <SinbFiltrosGeo ref="geo" @cambio="recargar">  + slot #extra
   ═══════════════════════════════════════════════════════════════════ */

const props = withDefaults(
  defineProps<{ mostrarComunidad?: boolean; soloContenido?: boolean }>(),
  { mostrarComunidad: true, soloContenido: false }
)

const emit = defineEmits<{
  /** Params geográficos mergeados con el alcance del rol (debounce 350 ms). */
  cambio: [params: Record<string, any>]
  /** Se presionó "Limpiar" (el alcance del rol NO se borra). */
  limpiar: []
}>()

const auth = useSinbAuthStore()
const catalogos = useCatalogosStore()

const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroComunidad = ref<string | number | null>(null)

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

/** Municipio efectivo: el del filtro o el del rol (rama municipio). */
const municipioEfectivo = computed(() =>
  filtroMun.value ?? (alcanceGeo.value === 'municipio' ? auth.idMunicipio : null)
)

const puedeElegirComunidad = computed(() => !!municipioEfectivo.value)

/** Params geográficos (sin scope) tal como están en la UI. */
function paramsGeo(): Record<string, any> {
  return {
    id_departamento: filtroDepto.value,
    id_provincia: filtroProv.value,
    id_municipio: filtroMun.value ?? (alcanceGeo.value === 'municipio' ? auth.idMunicipio : null),
    codigo_comunidad: filtroComunidad.value
  }
}

/** Params mergeados con el alcance del rol (listos para la query).
 *  En modo soloContenido NO hay geo que enviar (decisión 28). */
function obtenerParams(): Record<string, any> {
  if (props.soloContenido) return {}
  return mergeScopeParams(paramsGeo())
}

let debounceId: ReturnType<typeof setTimeout> | null = null
function emitirCambio() {
  if (props.soloContenido) return
  if (debounceId) clearTimeout(debounceId)
  debounceId = setTimeout(() => emit('cambio', obtenerParams()), 350)
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  filtroComunidad.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  else catalogos.limpiar()
  emitirCambio()
}

async function onProvChange() {
  filtroMun.value = null
  filtroComunidad.value = null
  if (filtroProv.value && filtroDepto.value) await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
  else catalogos.municipios = []
  await cargarComunidades()
  emitirCambio()
}

async function onMunChange() {
  filtroComunidad.value = null
  await cargarComunidades()
  emitirCambio()
}

function onComunidadChange() {
  emitirCambio()
}

async function cargarComunidades() {
  await catalogos.fetchComunidades(municipioEfectivo.value ?? undefined)
}

/** "Limpiar" no borra el alcance del rol (igual que EDAN). */
async function limpiar() {
  filtroDepto.value = alcanceGeo.value === 'departamento' ? auth.idDepartamento : null
  filtroProv.value = null
  filtroMun.value = null
  filtroComunidad.value = null
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    await catalogos.fetchProvincias(auth.idDepartamento)
  } else if (alcanceGeo.value === 'municipio') {
    await cargarComunidades()
  } else {
    catalogos.limpiar()
  }
  emit('limpiar')
  emitirCambio()
}

onMounted(async () => {
  if (props.soloContenido) return // sin geo: no precarga catálogos territoriales
  auth.asegurarCargado()
  await catalogos.fetchDepartamentos()

  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    // Precarga del alcance (rol 5/9): depto fijo + provincias listas.
    filtroDepto.value = auth.idDepartamento
    await catalogos.fetchProvincias(auth.idDepartamento)
  } else if (alcanceGeo.value === 'municipio' && auth.idMunicipio) {
    await cargarComunidades()
  }
  emitirCambio()
})

/** Si el rol cambia (p.ej. re-login), re-sincroniza el bloqueo. */
watch(() => auth.idRol, async () => {
  if (props.soloContenido) return
  filtroDepto.value = null
  filtroProv.value = null
  filtroMun.value = null
  filtroComunidad.value = null
  catalogos.limpiar()
  await catalogos.fetchDepartamentos(true)
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    filtroDepto.value = auth.idDepartamento
    await catalogos.fetchProvincias(auth.idDepartamento)
  } else if (alcanceGeo.value === 'municipio' && auth.idMunicipio) {
    await cargarComunidades()
  }
  emitirCambio()
})

defineExpose({ obtenerParams, limpiar, filtroDepto, filtroProv, filtroMun, filtroComunidad })
</script>

<style scoped>
/* El CSS base (.filtros-card/.filtros-row/.filtro-group) vive en sinb.css bajo .sinb-app —
   definido UNA vez y compartido por todas las rutas del módulo (a diferencia de EDAN,
   que repite estas clases en <style scoped> de cada vista). */
</style>
