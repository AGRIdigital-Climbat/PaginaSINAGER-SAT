<template>
  <SinbModalBase
    :visible="visible"
    titulo="Registrar aviso"
    subtitulo="Aviso en horas — máximo 3 días (72 h)"
    color="#EA580C"
    colorOsc="#9A3412"
    :faltantes="faltantes"
    :guardando="guardando"
    :error="error"
    submit-label="Crear aviso"
    @close="$emit('close')"
    @submit="guardar"
  >
    <p class="sm-regla" :style="{ background: '#FFF7ED', borderColor: '#FED7AA', color: '#9A3412' }">
      ⏱ <span><strong>Regla:</strong> el aviso se emite en <strong>horas</strong> y vence a más tardar a los <strong>3 días (72 h)</strong>.</span>
    </p>

    <!-- 1 · Ubicación y comunidad -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#FFF7ED', color: '#EA580C' }">1</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Ubicación</h3>
        <p class="sm-bloque-sub">Departamento → provincia → municipio. Sólo se envía el municipio.</p>
        <div class="sm-grid">
          <div class="input-group">
            <label>Departamento</label>
            <select class="input" v-model="form.id_departamento" @change="cambiarDepartamento" :disabled="fijoDepartamento">
              <option value="">Seleccione…</option>
              <option v-for="d in cat.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </div>
          <div class="input-group">
            <label>Provincia</label>
            <select class="input" v-model="form.id_provincia" @change="cambiarProvincia" :disabled="!form.id_departamento || fijoProvincia">
              <option value="">Seleccione…</option>
              <option v-for="p in cat.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="input-group">
            <label>Municipio <span class="sm-req">*</span></label>
            <select class="input" v-model="form.id_municipio" @change="cambiarMunicipio" :disabled="!form.id_provincia || fijoMunicipio">
              <option value="">Seleccione…</option>
              <option v-for="m in cat.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </div>
        <p class="sm-hint" v-if="nombreMunicipio">Municipio seleccionado: <strong>{{ nombreMunicipio }}</strong>.</p>

        <div class="input-group av-comunidad">
          <label>Comunidad <span class="sm-req">*</span></label>
          <select class="input" v-model="form.codigo_comunidad" :disabled="!form.id_municipio">
            <option value="">Seleccione…</option>
            <option v-for="c in cat.comunidades" :key="c.codigo_ine ?? c.id" :value="String(c.codigo_ine ?? c.id)">
              {{ c.nombre }}<template v-if="c.codigo_ine"> ({{ c.codigo_ine }})</template>
            </option>
          </select>
          <p class="sm-hint" v-if="!form.id_municipio">Comunidad dentro del municipio seleccionado. Se habilita al elegir el municipio.</p>
          <p class="sm-hint" v-else-if="!cat.comunidades.length">Sin comunidades registradas en este municipio.</p>
          <p class="sm-hint" v-else>{{ cat.comunidades.length }} comunidades en {{ nombreMunicipio }}.</p>
        </div>
      </div>
    </div>

    <!-- 2 · Categoría -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#FFF7ED', color: '#EA580C' }">2</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Categoría de pronóstico</h3>
        <p class="sm-bloque-sub">Tipo de evento que se está pronosticando.</p>
        <SinbCategoriaAlta v-model="form.id_categoria" modo="select" color="#EA580C" colorOsc="#9A3412"
          suave="#FFF7ED" bordeSuave="#FED7AA" hint="Ej. LLUVIA, TEMPERATURA, VIENTO." @error="error = $event" />
      </div>
    </div>

    <!-- 3 · Mensaje -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#FFF7ED', color: '#EA580C' }">3</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Mensaje del aviso</h3>
        <p class="sm-bloque-sub">Texto claro y breve que leerá la comunidad.</p>
        <div class="input-group">
          <textarea class="input" rows="3" v-model="form.mensaje"
            placeholder="Ej. Se alerta sobre granizo para la comunidad El Carmen durante las próximas 6 horas."></textarea>
        </div>
        <p class="sm-hint">
          Ejemplo: <strong>“Se alerta sobre granizo para la comunidad El Carmen durante las próximas 6 horas”</strong>
          — qué pasa, dónde y cuándo.
        </p>
      </div>
    </div>

    <!-- 4 · Plazo -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#FFF7ED', color: '#EA580C' }">4</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">¿Dentro de cuánto tiempo ocurrirá?</h3>
        <p class="sm-bloque-sub">Plazo máximo de 72 horas (3 días).</p>
        <div class="sm-chips">
          <button v-for="p in VIG_PRESETS" :key="p.h" type="button" class="sm-chip"
            :class="{ on: Number(form.vigencia_horas) === p.h }"
            :style="Number(form.vigencia_horas) === p.h ? { background: '#EA580C', borderColor: '#EA580C' } : { borderColor: '#FED7AA', color: '#9A3412' }"
            @click="form.vigencia_horas = p.h">{{ p.label }}</button>
          <span class="av-vig-otra">
            <input class="input av-vig-h" type="number" min="1" max="72" step="1"
              v-model.number="form.vigencia_horas" aria-label="Horas de vigencia" />
            <span class="av-vig-u">horas</span>
          </span>
        </div>
        <p class="sm-hint" :style="venceTexto ? { color: '#9A3412', fontWeight: 700 } : {}">
          {{ venceTexto || 'Elige el plazo en que ocurrirá.' }}
        </p>
      </div>
    </div>
  </SinbModalBase>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSinbAuthStore } from '../../stores/auth'
import { useCatalogosStore } from '../../stores/catalogos'
import { avisos } from '../../api/avisos'
import { mensajeError } from '../../api/env'
import { getAlcanceGeo, type AlcanceGeo } from '../../utils/roles'
import { generarIdOffline } from '../../../utils/offlineId'
import SinbModalBase from './SinbModalBase.vue'
import SinbCategoriaAlta from './SinbCategoriaAlta.vue'

/* ═══ Modal de registro de AVISO (alta sólo por modal; la ruta
   /sinb/pronostico/avisos/nuevo fue eliminada).
   POST /sinb/avisos (AvisoCreate): id_municipio, codigo_comunidad,
   id_categoria, mensaje (+ opc. vigencia_horas 1-72, id_aviso_off,
   id_usuario_subio). Los selectores de departamento/provincia NO se envían. ═══ */

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()

const router = useRouter()
const auth = useSinbAuthStore()
const cat = useCatalogosStore()

/** ID offline: una sola generación por instancia del modal. */
const idAvisoOff = generarIdOffline()

const guardando = ref(false)
const error = ref('')
const cargado = ref(false)

const form = reactive({
  id_departamento: '' as number | string,
  id_provincia: '' as number | string,
  id_municipio: '' as number | string,
  codigo_comunidad: '',
  id_categoria: '',
  mensaje: '',
  vigencia_horas: 24
})

/* ─── Alcance geográfico (roles.ts `getAlcanceGeo`) ─── */
const alcanceGeo = computed<AlcanceGeo>(() => getAlcanceGeo(auth.idRol))
const fijoDepartamento = computed(() => alcanceGeo.value !== 'nacional')
const fijoProvincia = computed(() => alcanceGeo.value === 'municipio')
const fijoMunicipio = computed(() => alcanceGeo.value === 'municipio')

const nombreMunicipio = computed(() => {
  const m = cat.municipios.find((x) => String(x.id) === String(form.id_municipio))
  return String(m?.nombre ?? auth.municipioNombre ?? '')
})

/* ─── Plazo y texto del aviso ─── */
const VIG_PRESETS = [
  { h: 1, label: '1 h' },
  { h: 2, label: '2 h' },
  { h: 3, label: '3 h' },
  { h: 6, label: '6 h' },
  { h: 12, label: '12 h' },
  { h: 24, label: '24 h' },
  { h: 36, label: '36 h' },
  { h: 48, label: '2 días' },
  { h: 60, label: '2,5 días' },
  { h: 72, label: '3 días' }
]

const vigenciaHoras = computed(() => {
  const h = Number(form.vigencia_horas)
  if (!Number.isFinite(h) || h < 1) return 0
  return Math.min(Math.round(h), 72)
})

/** Momento aproximado en que ocurrirá el aviso. */
const venceTexto = computed(() => {
  const h = vigenciaHoras.value
  if (!h) return ''
  if (h < 24) return `Ocurrirá dentro de ${h} ${h === 1 ? 'hora' : 'horas'}`
  if (h % 24 === 0) {
    const d = h / 24
    return `Ocurrirá dentro de ${d} ${d === 1 ? 'día' : 'días'}`
  }
  return `Ocurrirá dentro de ${h} horas`
})

/* ─── Importancia derivada en cliente: fuera de la vista (decisión 2026-10).
   La API no tiene ese campo; sólo se mostraba como texto en el hint. ─── */

const faltantes = computed(() => {
  const f: string[] = []
  if (!form.id_municipio) f.push('Municipio')
  if (!form.codigo_comunidad) f.push('Comunidad')
  if (!form.id_categoria) f.push('Categoría de pronóstico')
  if (!form.mensaje.trim()) f.push('Mensaje')
  const v = Number(form.vigencia_horas)
  if (!Number.isFinite(v) || v < 1 || v > 72) f.push('Plazo 1-72 h')
  return f
})

/* ─── Cascada geográfica ─── */
async function cambiarDepartamento() {
  form.id_provincia = ''
  form.id_municipio = ''
  form.codigo_comunidad = ''
  cat.provincias = []
  cat.municipios = []
  cat.comunidades = []
  if (form.id_departamento) await cat.fetchProvincias(Number(form.id_departamento))
}

async function cambiarProvincia() {
  form.id_municipio = ''
  form.codigo_comunidad = ''
  cat.municipios = []
  cat.comunidades = []
  if (form.id_provincia && form.id_departamento) {
    await cat.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento))
  }
}

async function cambiarMunicipio() {
  form.codigo_comunidad = ''
  cat.comunidades = []
  if (form.id_municipio) await cat.fetchComunidades(Number(form.id_municipio))
}

/** Precarga la cascada con el territorio del usuario. */
async function precargarAlcance() {
  await cat.fetchDepartamentos()
  if (auth.idDepartamento && cat.departamentos.some((d) => String(d.id) === String(auth.idDepartamento))) {
    form.id_departamento = auth.idDepartamento
  }
  if (!form.id_departamento) return

  await cat.fetchProvincias(Number(form.id_departamento))
  if (auth.idProvincia && cat.provincias.some((p) => String(p.id) === String(auth.idProvincia))) {
    form.id_provincia = auth.idProvincia
  } else if (fijoProvincia.value && cat.provincias.length) {
    form.id_provincia = cat.provincias[0].id
  }
  if (!form.id_provincia) return

  await cat.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento))
  if (auth.idMunicipio && cat.municipios.some((m) => String(m.id) === String(auth.idMunicipio))) {
    form.id_municipio = auth.idMunicipio
  } else if (fijoMunicipio.value && cat.municipios.length) {
    form.id_municipio = cat.municipios[0].id
  }
  if (!form.id_municipio) return

  await cat.fetchComunidades(Number(form.id_municipio))
  if (auth.comunidad) {
    const mi = auth.comunidad
    const hallada = cat.comunidades.find((c) => String(c.codigo_ine ?? '') === String(mi))
      ?? cat.comunidades.find((c) => String(c.nombre ?? '').toLowerCase() === String(mi).toLowerCase())
    if (hallada) form.codigo_comunidad = String(hallada.codigo_ine ?? hallada.id)
  }
}

async function cargar() {
  if (cargado.value) return
  error.value = ''
  try {
    await precargarAlcance()
    cargado.value = true
  } catch (e) { error.value = mensajeError(e) }
}

async function guardar() {
  if (faltantes.value.length) return
  guardando.value = true
  error.value = ''
  try {
    await avisos.crear({
      id_aviso_off: idAvisoOff,
      id_categoria: form.id_categoria,
      codigo_comunidad: form.codigo_comunidad,
      id_municipio: Number(form.id_municipio),
      mensaje: form.mensaje.trim(),
      vigencia_horas: Number(form.vigencia_horas) || 24,
      id_usuario_subio: auth.user.userId ?? null
    })
    emit('close')
    router.push('/sinb/pronostico/avisos')
  } catch (e) { error.value = mensajeError(e) } finally { guardando.value = false }
}

watch(() => props.visible, (v) => { if (v) cargar() }, { immediate: true })
onMounted(() => { if (props.visible) cargar() })
</script>

<style scoped>
.av-vig-otra { display: inline-flex; align-items: center; gap: 6px; }
.av-vig-h { width: 74px; padding: 7px 9px; font-size: 13.5px; text-align: center; border-radius: 9px; }
.av-vig-u { font-size: 12.5px; color: var(--gray-400, #9CA3AF); }
.av-comunidad { margin-top: 12px; }
</style>
