<template>
  <SinbModalBase
    :visible="visible"
    titulo="Registrar pronóstico de corto plazo"
    subtitulo="De días a semanas"
    color="#0284C7"
    colorOsc="#075985"
    :faltantes="faltantes"
    :guardando="guardando"
    :error="error"
    submit-label="Crear pronóstico"
    @close="$emit('close')"
    @submit="guardar"
  >
    <p class="sm-regla" :style="{ background: '#F0F9FF', borderColor: '#BAE6FD', color: '#075985' }">
      ⏱ <span><strong>Regla:</strong> el pronóstico de corto plazo cubre de <strong>días a semanas</strong> — no horas (eso es el aviso) ni temporadas (eso es el largo plazo).</span>
    </p>

    <!-- 1 · Texto del observador (primero, pedido del usuario) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F0F9FF', color: '#0284C7' }">1</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Texto del observador</h3>
        <p class="sm-bloque-sub">Lo que el observador dice literalmente — escríbalo con sus palabras antes que nada.</p>
        <div class="input-group">
          <textarea class="input" rows="3" v-model="form.texto_observador"
            placeholder="Ej. Se espera lluvia moderada los próximos 3 días en la zona norte"></textarea>
        </div>
        <p class="sm-hint">Ejemplos: “Se espera 45 mm”, “Lluvia moderada el viernes”.</p>
      </div>
    </div>

    <!-- 2 · Categoría -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F0F9FF', color: '#0284C7' }">2</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Categoría de pronóstico</h3>
        <p class="sm-bloque-sub">Tipo de evento que se está pronosticando.</p>
        <SinbCategoriaAlta v-model="form.id_categoria" modo="select" color="#0284C7" colorOsc="#075985"
          suave="#F0F9FF" bordeSuave="#BAE6FD" hint="Ej. LLUVIA, TEMPERATURA, VIENTO." @error="error = $event" />
      </div>
    </div>

    <!-- 3 · Fechas -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F0F9FF', color: '#0284C7' }">3</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Fechas del pronóstico</h3>
        <p class="sm-bloque-sub">Vigencia de días a semanas: desde y hasta.</p>
        <div class="sm-grid">
          <div class="input-group">
            <label>Vigencia desde <span class="sm-req">*</span></label>
            <input type="date" class="input" v-model="form.fecha_inicio" />
          </div>
          <div class="input-group">
            <label>Vigencia hasta <span class="sm-req">*</span></label>
            <input type="date" class="input" v-model="form.fecha_fin" :min="form.fecha_inicio || undefined" />
          </div>
          <div class="input-group">
            <label>Confianza</label>
            <select class="input" v-model="form.confianza">
              <option value="">— Sin confianza asignada —</option>
              <option value="ALTA">Alta — el observador está muy seguro</option>
              <option value="MEDIA">Media — segura pero con dudas</option>
              <option value="BAJA">Baja — pronóstico débil</option>
            </select>
            <p class="sm-hint">Opcional: qué tan seguro está quien escribe el pronóstico.</p>
          </div>
        </div>
        <p class="sm-hint" v-if="diasTexto"><strong>{{ diasTexto }}</strong> — la vigencia fin no puede ser anterior al inicio.</p>
      </div>
    </div>
  </SinbModalBase>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { temporales } from '../../api/pronosticos'
import { mensajeError } from '../../api/env'
import { generarIdOffline } from '../../../utils/offlineId'
import SinbModalBase from './SinbModalBase.vue'
import SinbCategoriaAlta from './SinbCategoriaAlta.vue'

/* ═══ Modal de registro de PRONÓSTICO DE CORTO PLAZO (la ruta
   /sinb/pronostico/temporales/nuevo fue eliminada).
   POST /sinb/pronostico-corto (PronosticoCortoCreate) con `id_pt_off`
   (UUID v4) generado UNA sola vez por instancia del modal. ═══ */

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()

const router = useRouter()

/** ID offline: una sola generación por instancia del modal. */
const idPtOff = generarIdOffline()

const guardando = ref(false)
const error = ref('')
const cargado = ref(false)

/** Fecha local en YYYY-MM-DD (sin el desfase horario de toISOString). */
function hoy() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const form = reactive({
  id_categoria: '',
  fecha_emision: hoy(),
  fecha_inicio: '',
  fecha_fin: '',
  texto_observador: '',
  confianza: ''
})

const faltantes = computed(() => {
  const f: string[] = []
  if (!form.texto_observador.trim()) f.push('Texto del observador')
  if (!form.id_categoria) f.push('Categoría de pronóstico')
  if (!form.fecha_emision) f.push('Fecha de emisión')
  if (!form.fecha_inicio) f.push('Vigencia desde')
  if (!form.fecha_fin) f.push('Vigencia hasta')
  if (form.fecha_inicio && form.fecha_fin && form.fecha_fin < form.fecha_inicio) f.push('La vigencia fin debe ser ≥ al inicio')
  return f
})

/** Días entre inicio y fin — recuerda que el corto plazo es de días a semanas. */
const diasTexto = computed(() => {
  if (!form.fecha_inicio || !form.fecha_fin || form.fecha_fin < form.fecha_inicio) return ''
  const d = Math.round((new Date(form.fecha_fin).getTime() - new Date(form.fecha_inicio).getTime()) / 86400000)
  if (d < 1) return 'Mismo día'
  if (d <= 21) return `Vigencia de ${d} días`
  return `Vigencia de ${Math.round(d / 7)} semanas — eso ya es territorio del pronóstico de largo plazo`
})

async function cargar() {
  if (cargado.value) return
  error.value = ''
  cargado.value = true
}

async function guardar() {
  if (faltantes.value.length) return
  guardando.value = true
  error.value = ''
  try {
    await temporales.crear({
      id_pt_off: idPtOff,
      id_categoria: form.id_categoria,
      fecha_emision: form.fecha_emision,
      fecha_inicio: form.fecha_inicio,
      fecha_fin: form.fecha_fin,
      texto_observador: form.texto_observador.trim() || null,
      confianza: form.confianza || null
    })
    emit('close')
    router.push('/sinb/pronostico/temporales')
  } catch (e) { error.value = mensajeError(e) } finally { guardando.value = false }
}

watch(() => props.visible, (v) => { if (v) cargar() }, { immediate: true })
onMounted(() => { if (props.visible) cargar() })
</script>
