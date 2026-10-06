<template>
  <div class="sinb-temporal-form">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">'Pronóstico temporal'</p>
        <h1 class="sinb-page-title">'Detalle y edición'</h1>
        <p class="sinb-page-sub">Primero el texto del observador, luego la categoría y la vigencia de días a <strong>semanas</strong> (§1.1)</p>
      </div>
      <div class="sinb-page-actions">
        <router-link to="/sinb/pronostico/temporales" class="btn btn-ghost btn-sm">← Volver</router-link>
        <button v-if="esEdicion" type="button" class="btn btn-ghost btn-sm" @click="exportarPDF">Exportar PDF</button>
      </div>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar</p>
      <p class="empty-state-text">{{ error }}</p>
    </div>
    <div v-if="ok" class="wiz-ok" style="margin-bottom:16px">{{ ok }}</div>

    <!-- Sólo lectura: sin permiso de rol o (en edición) si no soy el creador -->
    <div v-if="esEdicion && soloLectura" class="wiz-solo-lectura">{{ motivoSoloLectura }}</div>

    <p class="regla-registro">⏱ <strong>Regla:</strong> el pronóstico de corto plazo cubre de <strong>días a semanas</strong> — no horas (eso es el aviso) ni temporadas (eso es el largo plazo).</p>

    <!-- Formulario VERTICAL: PRIMERO el texto del observador (pedido del usuario) -->
    <div class="wiz-card">
      <div class="wiz-fields">
        <div class="wiz-field">
          <label>1. Texto del observador <span class="req">*</span></label>
          <textarea class="input" rows="3" v-model="form.texto_observador" :disabled="soloLectura" placeholder="Ej. Se espera lluvia moderada los próximos 3 días en la zona norte"></textarea>
          <p class="hint">Lo que el observador dice literalmente — escríbalo con sus palabras antes que nada. Ej. “Se espera 45 mm”, “Lluvia moderada el viernes”.</p>
        </div>

        <div class="wiz-field">
          <label>2. Categoría de pronóstico <span class="req">*</span></label>
          <select class="input" v-model="form.id_categoria" :disabled="soloLectura">
            <option value="">— Seleccione la categoría —</option>
            <option v-for="c in categorias" :key="c.id" :value="c.id">{{ c.nombre }}<template v-if="c.descripcion"> — {{ c.descripcion }}</template></option>
          </select>
          <p class="hint">A qué familia de pronóstico pertenece, ej. LLUVIA, TEMPERATURA, VIENTO.</p>
        </div>

        <div class="wiz-field">
          <label>3. Fecha de emisión <span class="req">*</span></label>
          <input type="date" class="input" v-model="form.fecha_emision" :disabled="soloLectura" />
          <p class="hint">Día en que se emite el pronóstico. Ej. 03/10/2026.</p>
        </div>

        <div class="wiz-field">
          <label>4. Vigencia desde <span class="req">*</span></label>
          <input type="date" class="input" v-model="form.fecha_inicio" :disabled="soloLectura" />
          <p class="hint">Primer día de validez del pronóstico.</p>
        </div>

        <div class="wiz-field">
          <label>5. Vigencia hasta <span class="req">*</span></label>
          <input type="date" class="input" v-model="form.fecha_fin" :min="form.fecha_inicio || undefined" :disabled="soloLectura" />
          <p class="hint">Último día de validez — no puede ser anterior al inicio.</p>
        </div>

        <div class="wiz-field">
          <label>6. Confianza</label>
          <select class="input" v-model="form.confianza" :disabled="soloLectura">
            <option value="">— Sin confianza asignada —</option>
            <option value="ALTA">Alta — el observador está muy seguro</option>
            <option value="MEDIA">Media — segura pero con dudas</option>
            <option value="BAJA">Baja — pronóstico débil</option>
          </select>
          <p class="hint">Opcional: qué tan seguro está quien escribe el pronóstico.</p>
        </div>

        <div class="wiz-field" v-if="esEdicion">
          <label>7. Estado del pronóstico</label>
          <select class="input" v-model="form.estado" :disabled="soloLectura">
            <option v-for="e in ESTADOS" :key="e" :value="e">{{ etiquetaEstado(e) }}</option>
          </select>
          <p class="hint">Flujo: Emitido → En revisión → Aceptado / Rechazado.</p>
        </div>
      </div>

      <div class="wizard-nav">
        <router-link to="/sinb/pronostico/temporales" class="btn btn-ghost">Cancelar</router-link>
        <div class="wiz-nav-right">
          <p class="wiz-falta" v-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
          <p class="wiz-falta wiz-falta-ok" v-else>✓ Listo para guardar</p>
          <button type="button" class="btn btn-primary" :disabled="guardando || faltantes.length > 0 || soloLectura" @click="guardar">
            {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useSinbAuthStore } from '../../stores/auth'
import { temporales } from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { puedeEscribir } from '../../utils/roles'

/* ═══ C3 — Formulario vertical de pronóstico de corto plazo (crear / editar).
   POST/PUT /sinb/pronostico-corto (PronosticoCortoCreate/Update).
   `texto_observador` va PRIMERO (pedido del usuario).
   `id_pt_off` (UUID v4) se genera UNA sola vez al crear — nunca al editar
   ni en reintentos — con el mismo generador de RIDA. ═══ */

const ESTADOS = ['EMITIDO', 'EN_REVISION', 'ACEPTADO', 'RECHAZADO']

const router = useRouter()
const route = useRoute()
const auth = useSinbAuthStore()

const esEdicion = computed(() => !!route.params.id)
const idActual = computed(() => String(route.params.id ?? ''))

/** id_usuario_subio del registro (lo trae el GET /{id}) — sólo el creador edita. */
const creadorId = ref<number | null>(null)

const guardando = ref(false)
const error = ref('')
const ok = ref('')
const categorias = ref<any[]>([])
const form = reactive({
  id_categoria: '',
  fecha_emision: new Date().toISOString().slice(0, 10),
  fecha_inicio: '',
  fecha_fin: '',
  texto_observador: '',
  confianza: '',
  estado: 'EMITIDO'
})

const faltantes = computed(() => {
  const f: string[] = []
  if (!form.texto_observador.trim()) f.push('Texto del observador (primero)')
  if (!form.id_categoria) f.push('Categoría de pronóstico')
  if (!form.fecha_emision) f.push('Fecha de emisión')
  if (!form.fecha_inicio) f.push('Vigencia desde')
  if (!form.fecha_fin) f.push('Vigencia hasta')
  if (form.fecha_inicio && form.fecha_fin && form.fecha_fin < form.fecha_inicio) f.push('La vigencia fin debe ser ≥ al inicio')
  return f
})

function etiquetaEstado(e: string) {
  return { EMITIDO: 'Emitido', EN_REVISION: 'En revisión', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado' }[e] || e
}

const miId = computed(() => {
  const id = (auth.user as any)?.userId
  return id == null || id === '' ? null : Number(id)
})

/** Sólo lectura: sin permiso de escritura por rol, o (en edición) si no soy
 *  el creador del pronóstico (id_usuario_subio). Si la API no devolviera el
 *  creador se permite editar (defensivo). */
const soloLectura = computed(() => {
  if (!puedeEscribir(auth.idRol)) return true
  if (!esEdicion.value) return false
  if (creadorId.value == null) return false
  return creadorId.value !== miId.value
})

const motivoSoloLectura = computed(() =>
  !puedeEscribir(auth.idRol)
    ? 'Su rol no tiene permiso de edición.'
    : 'Sólo el usuario que creó este pronóstico puede editarlo.'
)

async function cargarDetalle(id: string) {
  const d: any = await temporales.obtener(id)
  const obj = d?.pronostico ?? d?.temporal ?? d ?? {}
  creadorId.value = obj.id_usuario_subio == null || obj.id_usuario_subio === '' ? null : Number(obj.id_usuario_subio)
  form.id_categoria = obj.id_categoria ?? ''
  form.fecha_emision = String(obj.fecha_emision ?? '').slice(0, 10)
  form.fecha_inicio = String(obj.fecha_inicio ?? '').slice(0, 10)
  form.fecha_fin = String(obj.fecha_fin ?? '').slice(0, 10)
  form.texto_observador = obj.texto_observador ?? ''
  form.confianza = obj.confianza ?? ''
  form.estado = obj.estado ?? 'EMITIDO'
}

async function guardar() {
  if (faltantes.value.length || soloLectura.value) return
  guardando.value = true
  error.value = ''
  try {
    await temporales.actualizar(idActual.value, {
      id_categoria: form.id_categoria,
      fecha_emision: form.fecha_emision,
      fecha_inicio: form.fecha_inicio,
      fecha_fin: form.fecha_fin,
      texto_observador: form.texto_observador || null,
      confianza: form.confianza || null,
      estado: form.estado
    })
    ok.value = 'Cambios guardados ✓'
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}

function exportarPDF() { window.dispatchEvent(new CustomEvent('sinb-pdf-temporal', { detail: { id: idActual.value } })) }

onMounted(async () => {
  auth.asegurarCargado()
  if (!esEdicion.value) {
    router.replace('/sinb/pronostico/temporales')
    return
  }
  if (!puedeEscribir(auth.idRol) && !esEdicion.value) {
    router.replace('/sinb/pronostico/temporales')
    return
  }
  const rs = await Promise.allSettled([
    listarCatalogo('/sinb/categoria-pronostico'),
    esEdicion.value ? cargarDetalle(idActual.value) : Promise.resolve()
  ])
  categorias.value = rs[0].status === 'fulfilled' ? rs[0].value : []
  if (rs[1].status === 'rejected') error.value = mensajeError(rs[1].reason)
})
</script>

<style scoped>
.wiz-solo-lectura {
  background: #FFFBEB;
  border: 1px solid #FDE68A;
  color: #92400E;
  border-radius: 10px;
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 16px;
}
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }
.wiz-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 26px 28px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04); }
.wiz-fields { display: flex; flex-direction: column; gap: 18px; max-width: 560px; }
.wiz-field label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.wiz-field .input { width: 100%; padding: 10px 12px; font-size: 14px; border-radius: 10px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }
.wizard-nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--gray-100, #f3f4f6); flex-wrap: wrap; }
.wiz-nav-right { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.wiz-falta { font-size: 12.5px; color: #b45309; margin: 0; }
.wiz-falta-ok { color: var(--sinb-accent, #15803d); font-weight: 600; }
.wiz-ok { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }

/* ── Regla de temporalidad explícita ── */
.regla-registro { margin: 0 0 16px; background: #F0F9FF; border: 1px solid #BAE6FD; color: #075985; border-radius: 10px; padding: 10px 14px; font-size: 13.5px; line-height: 1.55; }
.regla-registro strong { color: #0C4A6E; }
</style>
