<template>
  <div class="av-wrap">
    <div v-if="ok" class="av-ok">{{ ok }}</div>

    <!-- ═══ Sólo lectura (la API no tiene PUT de avisos) ═══ -->
    <div v-if="sinRegistro" class="empty-state">
      <p class="empty-state-title">No hay datos del aviso</p>
      <p class="empty-state-text">Abra el detalle desde la lista de avisos para ver su contenido.</p>
    </div>

    <template v-else>
      <div class="av-ro">
        <strong>Solo lectura.</strong> La API sólo permite crear y eliminar avisos.
        <span class="av-badge" :class="det.vigente ? 'b-on' : 'b-off'">{{ det.vigente ? 'Vigente' : 'No vigente' }}</span>
      </div>

      <div v-if="error" class="av-err">{{ error }}</div>

      <div class="av-card">
        <div class="av-fila"><label>1. Municipio</label><div class="av-ctl"><input class="input" :value="texto(det.municipio)" readonly /></div></div>
        <div class="av-fila"><label>2. Comunidad</label><div class="av-ctl"><input class="input" :value="comunidadTxt" readonly /></div></div>
        <div class="av-fila"><label>3. Categoría de pronóstico</label><div class="av-ctl"><input class="input" :value="texto(det.categoria)" readonly /></div></div>
        <div class="av-fila"><label>4. Mensaje</label><div class="av-ctl"><textarea class="input" rows="2" :value="texto(det.mensaje)" readonly></textarea></div></div>
        <div class="av-fila"><label>5. Vigencia</label><div class="av-ctl"><input class="input av-short" :value="texto(det.vigencia) + ' h'" readonly /><span class="av-sub2">{{ fechaHora(det.emision) }}</span></div></div>

        <div class="av-foot">
          <div class="av-foot-der av-foot-der--ini">
            <button v-if="puedeEscribir(auth.idRol)" type="button" class="av-guardar av-guardar--pel" :disabled="eliminando" @click="eliminar">
              {{ eliminando ? 'Eliminando…' : 'Eliminar aviso' }}
            </button>
            <span class="av-nota" v-if="!puedeEscribir(auth.idRol)">Su rol no tiene permisos de eliminación.</span>
          </div>
          <router-link to="/sinb/pronostico/avisos" class="av-cancelar">← Volver</router-link>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useSinbAuthStore } from '../../stores/auth'
import { avisos } from '../../api/avisos'
import { mensajeError } from '../../api/env'
import { puedeEscribir } from '../../utils/roles'

/* ═══ Detalle del aviso (GET/PUT no existen: se lee de la lista y se cachea
   en sessionStorage con CLAVE_STORAGE). La ALTA vive sólo en el modal
   SinbAvisoModal — la ruta /sinb/pronostico/avisos/nuevo fue eliminada.
   DELETE /sinb/avisos/{id} es la única mutación disponible. ═══ */

const CLAVE_STORAGE = 'sinb-aviso-seleccionado'

const router = useRouter()
const route = useRoute()
const auth = useSinbAuthStore()

const idActual = computed(() => String(route.params.id ?? ''))
const esDetalle = computed(() => !!route.params.id)

const eliminando = ref(false)
const error = ref('')
const ok = ref('')
const detalle = ref<any>(null)

const sinRegistro = computed(() => esDetalle.value && !detalle.value)

const det = computed(() => {
  const a: any = detalle.value ?? {}
  return {
    id: idActual.value || (a.id_aviso ?? a.id ?? a.id_aviso_off ?? a.aviso?.id ?? ''),
    emision: a.fecha_emision ?? a.fecha_creacion ?? a.creado_en ?? a.created_at ?? a.fecha ?? a.fecha_registro ?? '',
    municipio: a.nombre_municipio ?? a.municipio ?? a.id_municipio ?? '',
    codigo: a.codigo_comunidad ?? '',
    comunidad: a.nombre_comunidad ?? a.comunidad ?? '',
    categoria: a.nombre_categoria ?? a.categoria_pronostico ?? a.id_categoria ?? '',
    mensaje: a.mensaje ?? '',
    vigencia: a.vigencia_horas ?? '',
    vigente: esVigente(a)
  }
})

const comunidadTxt = computed(() => {
  const { codigo, comunidad } = det.value
  if (codigo && comunidad) return `${comunidad} (${codigo})`
  return String(codigo || comunidad || '—')
})

function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function fechaHora(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(s)
    return Number.isNaN(d.getTime()) ? s : d.toLocaleString('es-BO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  } catch { return s }
}

function esVigente(a: any): boolean {
  const v = a?.vigente
  if (typeof v === 'boolean') return v
  if (v === 'true' || v === 1 || v === '1') return true
  if (v === 'false' || v === 0 || v === '0') return false
  const creada = a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha_emision ?? a?.fecha
  if (!creada) return false
  const t = new Date(String(creada)).getTime()
  if (Number.isNaN(t)) return false
  const h = Number(a?.vigencia_horas ?? 24)
  return Date.now() - t < (Number.isFinite(h) && h > 0 ? h : 24) * 3600000
}

async function leerDetalle() {
  try {
    const raw = sessionStorage.getItem(CLAVE_STORAGE)
    detalle.value = raw ? JSON.parse(raw) : null
  } catch { detalle.value = null }
}

async function eliminar() {
  const id = det.value.id
  if (!id) return
  if (!window.confirm('¿Eliminar este aviso? Esta acción no se puede deshacer.')) return
  eliminando.value = true
  error.value = ''
  try {
    await avisos.eliminar(String(id))
    ok.value = 'Aviso eliminado ✓'
    setTimeout(() => router.push('/sinb/pronostico/avisos'), 700)
  } catch (e) { error.value = mensajeError(e) } finally { eliminando.value = false }
}

onMounted(async () => {
  auth.asegurarCargado()
  if (!esDetalle.value) {
    router.replace('/sinb/pronostico/avisos')
    return
  }
  await leerDetalle()
})
</script>

<style scoped>
/* ═══ Paleta Aviso: #EA580C · #9A3412 · #FFF7ED · #FED7AA ═══ */
.av-wrap {
  --c: #EA580C; --c-osc: #9A3412; --c-suave: #FFF7ED; --c-borde: #FED7AA;
  display: flex; flex-direction: column; gap: 12px;
}

.av-ok { background: #ECFDF5; border: 1px solid #A7F3D0; color: #065F46; border-radius: 10px; padding: 9px 14px; font-size: 13.5px; }
.av-err { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; border-radius: 10px; padding: 9px 14px; font-size: 13.5px; }
.av-ro { display: flex; align-items: center; gap: 10px; background: var(--c-suave); border: 1px solid var(--c-borde); color: var(--c-osc); border-radius: 10px; padding: 8px 14px; font-size: 13px; }
.av-badge { margin-left: auto; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 800; }
.b-on { background: #ECFDF5; color: #065F46; }
.b-off { background: var(--gray-100, #F3F4F6); color: var(--gray-500, #6B7280); }

/* ── Tarjeta con filas planas ── */
.av-card { background: #fff; border: 1px solid var(--gray-200, #E5E7EB); border-radius: 14px; padding: 6px 18px; box-shadow: 0 1px 3px rgba(9, 13, 20, .04); }
.av-fila { display: grid; grid-template-columns: 178px minmax(0, 1fr); gap: 14px; align-items: start; padding: 11px 0; border-bottom: 1px solid var(--gray-100, #F3F4F6); }
.av-fila:last-of-type { border-bottom: none; }
.av-fila > label { font-size: 13px; font-weight: 700; color: var(--gray-600, #4B5563); padding-top: 9px; }
.av-ctl { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.av-ctl .input { width: 100%; padding: 8px 11px; font-size: 14px; border-radius: 9px; }
.av-ctl textarea.input { min-height: 62px; resize: vertical; line-height: 1.5; }
.av-short { width: 86px !important; flex: 0 0 auto; }
.av-sub2 { font-size: 12.5px; color: var(--gray-400, #9CA3AF); }

/* ── Pie: acciones visibles ── */
.av-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 0 12px; border-top: 2px solid var(--gray-100, #F3F4F6); flex-wrap: wrap; }
.av-foot-der { display: flex; align-items: center; gap: 12px; margin-left: auto; }
.av-foot-der--ini { margin-left: 0; }
.av-nota { margin: 0; font-size: 12.5px; color: var(--c-osc); }
.av-guardar { background: var(--c); border: 1px solid var(--c); color: #fff; padding: 11px 26px; border-radius: 11px; font-size: 14.5px; font-weight: 800; cursor: pointer; box-shadow: 0 2px 6px rgba(234, 88, 12, .25); }
.av-guardar:hover:not(:disabled) { background: var(--c-osc); border-color: var(--c-osc); }
.av-guardar:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }
.av-guardar--pel { background: #fff; border: 1.5px solid #FECACA; color: #B91C1C; box-shadow: none; }
.av-guardar--pel:hover:not(:disabled) { background: #FEF2F2; border-color: #DC2626; color: #991B1B; }
.av-cancelar { display: inline-flex; align-items: center; padding: 10px 18px; border: 1.5px solid var(--gray-300, #D1D5DB); background: #fff; color: var(--gray-600, #4B5563); border-radius: 11px; font-size: 14px; font-weight: 700; text-decoration: none; }
.av-cancelar:hover { border-color: var(--gray-400, #9CA3AF); color: var(--gray-900, #111827); }

@media (max-width: 720px) {
  .av-fila { grid-template-columns: 1fr; gap: 6px; }
  .av-fila > label { padding-top: 0; }
}
</style>
