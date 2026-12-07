<template>
  <section v-if="activo" class="ap-card">
    <template v-if="activo">
    <div class="ap-bar">
      <div class="ap-bar-titulos">
        <h2 class="ap-title">Paso 4 · Almacén y despacho</h2>
        <p class="ap-sub">
          Genera la orden de despacho con los artículos determinados, márcala en
          preparación y confirma el despacho hacia el municipio.
        </p>
      </div>
      <span class="ap-chip mid">{{ pasoActivo === 'almacen' ? 'Almacén' : 'Despacho' }}</span>
    </div>

    <div v-if="cargandoDatos" class="ap-loading">
      <div class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
      <span>Cargando orden de despacho…</span>
    </div>

    <template v-else>
      <p v-if="error" class="ap-error">{{ error }}</p>

      <!-- Resumen de la orden -->
      <dl v-if="orden" class="ap-resumen">
        <div><dt>Nro. orden</dt><dd>{{ orden.nroOrden || '—' }}</dd></div>
        <div><dt>Estado</dt><dd>{{ orden.estado || '—' }}</dd></div>
        <div><dt>Almacén</dt><dd>{{ orden.idAlmacen ?? '—' }}</dd></div>
        <div><dt>Generada</dt><dd>{{ fecha(orden.fechaGeneracion) }}</dd></div>
      </dl>
      <p v-if="pasoActivo === 'almacen'" class="ap-info">
        La orden de despacho aún no fue generada. Al generarla, el nivel <b>almacén</b>
        queda aprobado y se habilita el despacho.
      </p>

      <!-- Artículos a despachar -->
      <div class="ap-tabla">
        <div class="ap-tabla-head">
          <h3>Artículos a despachar</h3>
          <span class="ap-badge">{{ articulos.length }}</span>
        </div>
        <p v-if="!articulos.length" class="ap-empty">
          La determinación no tiene artículos aprobados.
        </p>
        <div v-else class="ap-scroll">
          <table class="ap-table">
            <thead>
              <tr>
                <th>Artículo</th>
                <th>Unidad</th>
                <th class="num">Cantidad</th>
                <th class="mid">Aprobado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in articulos" :key="a.idArticulo">
                <td class="ap-strong">{{ a.articulo }}</td>
                <td>{{ a.unidad || '—' }}</td>
                <td class="num">{{ num(a.cantidad) }}</td>
                <td class="mid">{{ a.aprobado === false ? 'No' : 'Sí' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Acciones por nivel activo -->
      <div class="ap-acciones">
        <template v-if="pasoActivo === 'almacen'">
          <span class="ap-spacer"></span>
          <button type="button" class="btn btn-primary ap-btn" :disabled="accionando || !!orden" @click="generarOrden">
            <span v-if="accionando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
            {{ accionando ? 'Generando…' : 'Generar orden de despacho' }}
          </button>
        </template>

        <template v-else>
          <button type="button" class="btn btn-secondary ap-btn" :disabled="accionando" @click="prepararOrden">
            Preparar orden
          </button>
          <span class="ap-spacer"></span>
          <button type="button" class="btn btn-success ap-btn" :disabled="accionando" @click="despachar">
            <span v-if="accionando" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
            {{ accionando ? 'Despachando…' : 'Confirmar despacho' }}
          </button>
        </template>
      </div>
    </template>
    </template>
    <template v-if="!activo">
      <div class="ap-bar">
        <div class="ap-bar-titulos">
          <h2 class="ap-title">Paso 4 · Almacén y despacho</h2>
          <p class="ap-sub">
            Estado en la cadena: almacén <b>{{ estadoNivelDe('almacen') }}</b> · despacho
            <b>{{ estadoNivelDe('despacho') }}</b>. Cuando la autorización sea aprobada
            aparecerán aquí la orden de despacho y sus acciones.
          </p>
        </div>
        <span class="ap-chip mid">Fuera de turno</span>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
/* Paso 4 — «Almacén / despacho» del expediente de ayuda humanitaria
 * (AYUDA_HUMANITARIA_BACKEND.md §1 y tabla de endpoints §5.3).
 *
 * Cubre dos niveles del motor en un mismo panel:
 *   almacen  → `POST /{id}/orden-despacho` genera la orden y aprueba `almacen`.
 *   despacho → `POST /{id}/preparar` mueve la orden; `POST /{id}/despachar`
 *              aprueba `despacho`.
 * `GET /{id}/orden-despacho` lee la orden vigente.
 */
import { computed, ref, toRef, watch } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'
import { mensajeError, usePasoAyuda } from '../../composables/usePasoAyuda'
import type { AprobacionAyuda, ExpedienteDetalle, NivelAprobacionAyuda } from '../../types/ayudaHumanitaria'

const props = defineProps<{ idSolicitud: number }>()
const emit = defineEmits<{ aprobado: [] }>()

const { pasoActivo, recargar } = usePasoAyuda(toRef(props, 'idSolicitud'), 'almacen')

const activo = computed(
  () => pasoActivo.value === 'almacen' || pasoActivo.value === 'despacho'
)

/** Cadena de niveles: se consulta solo cuando el panel está fuera de turno,
 *  para mostrar el estado real (pendiente/aprobado/observado) en vez de ocultar
 *  todo el paso. */
const aprobacion = ref<AprobacionAyuda | null>(null)
function estadoNivelDe(nivel: NivelAprobacionAyuda): string {
  return aprobacion.value?.niveles?.[nivel]?.estado ?? 'pendiente'
}
async function cargarAprobacion() {
  try {
    aprobacion.value = await ayudaHumanitariaService.obtenerAprobacion(props.idSolicitud)
  } catch {
    aprobacion.value = null
  }
}

const detalle = ref<ExpedienteDetalle | null>(null)
const cargandoDatos = ref(false)
const accionando = ref(false)
const error = ref('')

const orden = computed(() => detalle.value?.ordenDespacho ?? null)
const articulos = computed(() => detalle.value?.articulos ?? [])

function num(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('es-BO', { maximumFractionDigits: 3 })
}

function fecha(v: string | null | undefined): string {
  if (!v) return '—'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString('es-BO')
}

async function cargarDetalle() {
  cargandoDatos.value = true
  error.value = ''
  try {
    detalle.value = await ayudaHumanitariaService.obtener(props.idSolicitud)
  } catch (e: any) {
    detalle.value = null
    error.value = mensajeError(e, 'No se pudo cargar la orden de despacho.')
  } finally {
    cargandoDatos.value = false
  }
}

async function refrescar() {
  await Promise.all([cargarDetalle(), recargar()])
}

async function generarOrden() {
  accionando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.generarOrdenDespacho(props.idSolicitud)
    await refrescar()
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo generar la orden de despacho.')
  } finally {
    accionando.value = false
  }
}

async function prepararOrden() {
  accionando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.preparar(props.idSolicitud)
    await cargarDetalle()
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo marcar la orden en preparación.')
  } finally {
    accionando.value = false
  }
}

async function despachar() {
  accionando.value = true
  error.value = ''
  try {
    await ayudaHumanitariaService.despachar(props.idSolicitud)
    await refrescar()
    emit('aprobado')
  } catch (e: any) {
    error.value = mensajeError(e, 'No se pudo confirmar el despacho.')
  } finally {
    accionando.value = false
  }
}

watch(activo, (v) => { if (v) cargarDetalle(); else cargarAprobacion() }, { immediate: true })
</script>
