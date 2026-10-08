<template>
  <div class="rida-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">RIDA</h1>
        <p class="page-subtitle">
          EDAN aprobados que originan un RIDA. Habilítalos para crear el RIDA
          padre, ábrelos para verlos o deshabilítalos si aún no tienen datos.
        </p>
      </div>
      <div class="page-head-actions">
        <button
          type="button"
          class="btn btn-primary"
          :disabled="reporteCargando || !municipiosConRida.length"
          title="PDF municipal: RIDAs, comunidades, familias, integrantes y necesidades por tipo de evento"
          @click="abrirReporteMunicipal"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          {{ reporteCargando ? 'Generando…' : 'Reporte municipal PDF' }}
        </button>
        <button type="button" class="btn btn-ghost" @click="actualizar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>
    <div v-if="reporteError" class="rida-alert">{{ reporteError }}</div>

    <!-- ═══════ SECCIÓN: EDAN APROBADOS PARA RIDA ═══════ -->
    <section class="rida-section">
      <h2 class="rida-section-title">
        EDAN aprobados para RIDA
        <span v-if="edanes.length" class="rida-count-badge">{{ edanes.length }}</span>
      </h2>

      <div class="filtros-card">
        <div class="filtros-row">
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMunicipio" class="input" :disabled="municipios.length < 2">
              <option value="">Todos</option>
              <option v-for="m in municipios" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>

          <div class="filtro-group">
            <label>Estado del RIDA</label>
            <select v-model="filtroEstado" class="input">
              <option value="todos">Todos</option>
              <option value="habilitado">Habilitados</option>
              <option value="atendido">Atendidos</option>
              <option value="cerrado">Cerrados</option>
              <option value="disponible">Sin habilitar</option>
            </select>
          </div>

          <div class="filtros-actions">
            <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros" title="Limpiar filtros">Limpiar</button>
          </div>
        </div>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input v-model="busqueda" type="text" class="search-input" placeholder="Buscar por código de EDAN o tipo de evento..." />
          <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <span class="result-count">{{ filtrados.length }} de {{ edanes.length }}</span>
      </div>

      <div v-if="store.cargandoEdanes" class="rida-vacio-inline">Cargando EDAN aprobados…</div>

      <div v-else-if="!edanes.length" class="rida-vacio">
        <strong>No hay EDAN aprobados en tu alcance</strong>
        <p>Aprueba un EDAN consolidado para poder habilitar RIDA.</p>
      </div>

      <div v-else-if="!filtrados.length" class="rida-vacio">
        <strong>Ningún EDAN coincide con los filtros</strong>
        <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros">Limpiar filtros</button>
      </div>

      <div v-else class="rida-tabla-wrap">
        <table class="rida-tabla">
          <thead>
            <tr>
              <th>EDAN</th>
              <th>Municipio</th>
              <th>Tipo de evento</th>
              <th>Habilitación</th>
              <th class="rida-th-accion">Acción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in filtrados" :key="e.idEdan" :class="{ busy: store.guardando }">
              <td>
                <strong class="rida-codigo">{{ e.codigoEdan || `EDAN #${e.idEdan}` }}</strong>
              </td>
              <td>{{ e.municipioNombre || '—' }}</td>
              <td>{{ e.tipoEventoNombre || '—' }}</td>
              <td class="rida-fecha">
                <span v-if="e.fechaHabilitacion">{{ fecha(e.fechaHabilitacion) }}</span>
                <span v-else class="rida-sin-badge">—</span>
              </td>
              <td class="rida-td-accion">
                <div class="rida-acciones">
                  <!-- Sin RIDA: habilitar (POST /rida/evento/{id_edan}/habilitar) -->
                  <button
                    v-if="!e.idEventoRida"
                    type="button"
                    class="btn btn-sm btn-habilitar"
                    :disabled="store.guardando"
                    title="Habilitar RIDA para este EDAN"
                    @click="habilitar(e)"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Habilitar
                  </button>

                  <!-- RIDA habilitado: abrir y deshabilitar si no tiene datos -->
                  <template v-else>
                    <button
                      type="button"
                      class="btn btn-sm btn-success"
                      :title="`Abrir RIDA #${e.idEventoRida}`"
                      @click="abrir(e)"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                      Abrir
                    </button>
                    <button
                      type="button"
                      class="btn btn-sm btn-danger-outline"
                      :disabled="store.guardando || deshabilitandoId === e.idEventoRida || conDatos(e)"
                      :title="conDatos(e) ? 'Tiene datos registrados (familias, integrantes o necesidades): no se puede deshabilitar' : `Deshabilitar RIDA #${e.idEventoRida}`"
                      @click="pedirDeshabilitar(e)"
                    >
                      <svg
                        v-if="deshabilitandoId === e.idEventoRida"
                        class="rida-spin"
                        width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"
                      ><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                      <svg
                        v-else
                        width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
                      ><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                      Deshabilitar
                    </button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ═══════ MODAL CONFIRMACIÓN DESHABILITAR ═══════ -->
    <Transition name="rida-fade">
      <div v-if="deshabAbierto" class="mi-modal-overlay" @click.self="cerrarDeshabilitar">
        <div class="mi-modal mi-modal--sm">
          <div class="mi-modal-head">
            <h3>Deshabilitar RIDA #{{ deshabEdan?.idEventoRida }}</h3>
            <button class="mi-modal-close" title="Cerrar" @click="cerrarDeshabilitar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <div class="mi-modal-body">
            <p class="rida-modal-note">
              {{ deshabEdan?.municipioNombre || '—' }} — {{ deshabEdan?.tipoEventoNombre || '—' }}
            </p>

            <div class="rida-chequeo rida-chequeo--error">
              <strong class="rida-chequeo-titulo">Se borrará el evento RIDA</strong>
              Desaparecen el evento y sus formularios auto-creados, y el EDAN vuelve
              a estar disponible. Solo se puede deshabilitar si el RIDA no tiene
              datos registrados (familias, necesidades o solicitudes).
            </div>
          </div>

          <div class="mi-modal-foot">
            <button type="button" class="btn btn-ghost" :disabled="store.guardando" @click="cerrarDeshabilitar">
              Cancelar
            </button>
            <button type="button" class="btn btn-danger" :disabled="store.guardando" @click="confirmarDeshabilitar">
              <span v-if="store.guardando" class="mi-spin mi-spin--white"></span>
              Deshabilitar
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ═══════ MODAL ELEGIR MUNICIPIO DEL REPORTE ═══════ -->
    <Transition name="rida-fade">
      <div v-if="pickerAbierto" class="mi-modal-overlay" @click.self="pickerAbierto = false">
        <div class="mi-modal mi-modal--sm">
          <div class="mi-modal-head">
            <h3>Reporte municipal</h3>
            <button class="mi-modal-close" title="Cerrar" @click="pickerAbierto = false">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div class="mi-modal-body">
            <p class="rida-modal-note">
              Elige el municipio del reporte: RIDAs, comunidades, familias, integrantes y
              necesidades, agrupados por tipo de evento.
            </p>
            <div class="rida-picker">
              <button
                v-for="m in municipiosConRida"
                :key="m"
                type="button"
                class="btn btn-ghost"
                @click="generarReporteMunicipal(m)"
              >
                {{ m }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- ═══════ VISTA PREVIA DEL REPORTE MUNICIPAL ═══════ -->
    <RidaReporteModal
      :visible="reporteModalAbierto"
      :pdf="reportePdf?.pdf"
      :nombre-archivo="reportePdf?.nombreArchivo || ''"
      :cargando="reporteCargando"
      :error="reporteError"
      @close="reporteModalAbierto = false"
      @descargar="descargarReporte"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useRidaEventosStore } from '../stores/ridaEventos'
import { ridaEventosService } from '../api/ridaEventos'
import { mergeScopeParams } from '../utils/scope'
import RidaReporteModal from '../components/rida/RidaReporteModal.vue'
import {
  generarPdfReporteMunicipio,
  type DatosReporteMunicipio
} from '../services/ridaPdfMake'
import { comunidadesDeEvento, gruposPorTipo } from '../services/ridaReporteDatos'
import type { EventoRida, RidaEdanAprobado, RidaEventosFiltro } from '../types/rida'

const router = useRouter()
const store = useRidaEventosStore()

const busqueda = ref('')
const filtroEstado = ref('todos')
const filtroMunicipio = ref('')
/** Municipios acumulados para que el filtro no se vacíe al aplicarlo. */
const municipios = ref<string[]>([])

/** Confirmación de deshabilitado (POST /rida/evento/{id}/deshabilitar). */
const deshabAbierto = ref(false)
const deshabEdan = ref<RidaEdanAprobado | null>(null)
const deshabilitandoId = ref<number | null>(null)

/**
 * Conteo de datos por RIDA (n_familias / n_integrantes / n_necesidades) de
 * `GET /rida/eventos?todos=true`. Si la petición falla queda vacío y el
 * botón se queda habilitado: el backend es el que rechaza el 400 final.
 */
const conteos = ref<Map<number, { nFamilias: number; nIntegrantes: number; nNecesidades: number }>>(new Map())

/** Un RIDA "tiene datos" si algún formulario ya registró familias/integrantes/necesidades. */
function conDatos(e: RidaEdanAprobado): boolean {
  if (!e.idEventoRida) return false
  const c = conteos.value.get(e.idEventoRida)
  if (!c) return false
  return (c.nFamilias || 0) > 0 || (c.nIntegrantes || 0) > 0 || (c.nNecesidades || 0) > 0
}

async function cargarConteos() {
  try {
    const lista = await ridaEventosService.listar(mergeScopeParams({ todos: true }) as RidaEventosFiltro)
    const m = new Map<number, { nFamilias: number; nIntegrantes: number; nNecesidades: number }>()
    for (const ev of lista) {
      if (ev.idEventoRida) {
        m.set(ev.idEventoRida, {
          nFamilias: Number(ev.nFamilias) || 0,
          nIntegrantes: Number(ev.nIntegrantes) || 0,
          nNecesidades: Number(ev.nNecesidades) || 0
        })
      }
    }
    conteos.value = m
  } catch {
    /* Sin conteos: deshabilitar queda habilitado y decide el backend. */
  }
}

function actualizar() {
  store.cargarEdanAprobados()
  cargarConteos()
}

const edanes = computed<RidaEdanAprobado[]>(() => store.edanAprobados)

function fecha(f: string | null | undefined): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

/** Código/nombre de estado de la fila, en minúsculas, para comparaciones. */
function estadoCod(e: RidaEdanAprobado): string {
  return String(e.eventoEstadoCodigo || e.eventoEstadoNombre || '').toLowerCase()
}

function estadoDe(e: RidaEdanAprobado): string {
  if (!e.ridaHabilitado) return 'disponible'
  const c = estadoCod(e)
  if (c.includes('cerrad')) return 'cerrado'
  if (c.includes('atendid')) return 'atendido'
  return 'habilitado'
}

const filtrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const mun = filtroMunicipio.value
  return edanes.value.filter((e) => {
    if (mun && (e.municipioNombre || '').trim() !== mun) return false
    if (filtroEstado.value !== 'todos' && estadoDe(e) !== filtroEstado.value) return false
    if (!q) return true
    return [e.codigoEdan, e.municipioNombre, e.tipoEventoNombre]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

watch(
  edanes,
  (items) => {
    const vistos = new Set(municipios.value)
    for (const i of items) {
      const n = (i.municipioNombre || '').trim()
      if (n) vistos.add(n)
    }
    municipios.value = [...vistos].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
    // UGR: un solo municipio en alcance, se deja fijo el filtro.
    if (!filtroMunicipio.value && items.length) {
      const nombres = [...new Set(items.map((i) => (i.municipioNombre || '').trim()).filter(Boolean))]
      if (nombres.length === 1) filtroMunicipio.value = nombres[0]
    }
  },
  { immediate: true }
)

function limpiarFiltros() {
  busqueda.value = ''
  filtroEstado.value = 'todos'
  filtroMunicipio.value = ''
}

/** Habilita RIDA: POST /rida/evento/{id_edan}/habilitar y abre el detalle. */
async function habilitar(e: RidaEdanAprobado) {
  const idEvento = await store.habilitarDesdeEdan(e.idEdan)
  if (idEvento) {
    await store.cargarEdanAprobados()
    router.push({ name: 'rida-evento-detalle', params: { id: String(idEvento) } })
  } else {
    await store.cargarEdanAprobados()
  }
}

/** Abre el RIDA ya habilitado. */
function abrir(e: RidaEdanAprobado) {
  if (e.idEventoRida) {
    router.push({ name: 'rida-evento-detalle', params: { id: String(e.idEventoRida) } })
  }
}

function pedirDeshabilitar(e: RidaEdanAprobado) {
  deshabEdan.value = e
  deshabAbierto.value = true
}

function cerrarDeshabilitar() {
  if (store.guardando) return
  deshabAbierto.value = false
  deshabEdan.value = null
}

/** Deshabilita el evento con POST /rida/evento/{id}/deshabilitar (sin body). */
async function confirmarDeshabilitar() {
  const e = deshabEdan.value
  if (!e?.idEventoRida) return

  const idEvento = e.idEventoRida
  deshabilitandoId.value = idEvento
  const ok = await store.deshabilitar(idEvento)
  deshabilitandoId.value = null

  if (ok) {
    // El RIDA dejó de existir: su conteo ya no aplica.
    const m = new Map(conteos.value)
    m.delete(idEvento)
    conteos.value = m
    cerrarDeshabilitar()
    await store.cargarEdanAprobados()
  } else {
    // El backend rechazó (p. ej. tiene datos o está cerrado): recargamos
    // conteos y lista para que el botón refleje el estado real.
    await Promise.all([store.cargarEdanAprobados(), cargarConteos()])
    const actualizado = store.edanAprobados.find((x) => x.idEdan === e.idEdan)
    if (actualizado) deshabEdan.value = actualizado
  }
}

/* ═══════ Reporte municipal (PDF por tipo de evento) ═══════ */
const reporteCargando = ref(false)
const reporteError = ref('')
const reporteModalAbierto = ref(false)
const reportePdf = ref<{ pdf: any; nombreArchivo: string } | null>(null)
const pickerAbierto = ref(false)

/** Municipios del alcance con RIDA habilitado (candidatos al reporte). */
const municipiosConRida = computed(() =>
  Array.from(
    new Set(
      edanes.value
        .filter((e) => e.idEventoRida)
        .map((e) => (e.municipioNombre || '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))
)

/** Municipio del reporte: el del filtro, o el único con RIDA en el alcance. */
function municipioObjetivo(): string | null {
  if (filtroMunicipio.value && municipiosConRida.value.includes(filtroMunicipio.value)) {
    return filtroMunicipio.value
  }
  if (municipiosConRida.value.length === 1) return municipiosConRida.value[0]
  return null
}

function abrirReporteMunicipal() {
  if (reporteCargando.value || !municipiosConRida.value.length) return
  const mun = municipioObjetivo()
  if (mun) {
    generarReporteMunicipal(mun)
    return
  }
  pickerAbierto.value = true
}

/** Mensaje legible: el `detail` de FastAPI (texto o lista) antes que el de axios. */
function msgError(e: any, alternativo: string): string {
  const d = e?.response?.data
  if (typeof d?.detail === 'string' && d.detail) return d.detail
  if (Array.isArray(d?.detail)) {
    const texto = d.detail.map((x: any) => x?.msg || String(x)).join(' ')
    if (texto) return texto
  }
  return e?.message || alternativo
}

/**
 * Genera el PDF municipal (por tipo de evento) y lo abre en vista previa.
 *
 * Los RIDAs del municipio ya están en la bandeja (`edanes`, restringida al
 * alcance del rol por `cargarEdanAprobados`): no se lista `/rida/eventos` en
 * seco (responde 400 sin parámetros de alcance); cada evento se trae con
 * `GET /rida/evento/{id}`, el mismo del detalle.
 */
async function generarReporteMunicipal(municipio: string) {
  if (reporteCargando.value) return
  pickerAbierto.value = false
  reporteCargando.value = true
  reporteError.value = ''
  try {
    const ridas = edanes.value.filter(
      (e) => e.idEventoRida && (e.municipioNombre || '').trim() === municipio
    )
    if (!ridas.length) {
      reporteError.value = `No hay RIDAs habilitados en ${municipio}.`
      return
    }
    const eventos = await Promise.all(
      ridas.map(async (e) => {
        try {
          return await ridaEventosService.obtener(Number(e.idEventoRida))
        } catch {
          return null
        }
      })
    )
    const validos = eventos.filter((e): e is EventoRida => e != null && !e.anulado)
    if (!validos.length) {
      reporteError.value = `No se pudieron cargar los RIDAs de ${municipio}.`
      return
    }
    const conComunidades = await Promise.all(
      validos.map(async (e) => ({ evento: e, comunidades: await comunidadesDeEvento(e) }))
    )
    const datos: DatosReporteMunicipio = {
      idMunicipio: Number(validos[0].municipio?.id) || null,
      municipioNombre: municipio,
      departamentoNombre: String(validos[0].departamento?.nombre || '') || null,
      grupos: gruposPorTipo(conComunidades)
    }
    reportePdf.value = await generarPdfReporteMunicipio(datos)
    reporteModalAbierto.value = true
  } catch (e: any) {
    reporteError.value = msgError(e, 'No se pudo generar el reporte municipal.')
  } finally {
    reporteCargando.value = false
  }
}

function descargarReporte() {
  const r = reportePdf.value
  if (r?.pdf) r.pdf.download(r.nombreArchivo)
}

onMounted(() => actualizar())
</script>

<style scoped>
.rida-page {
  display: flex;
  flex-direction: column;
}
.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.page-head-actions { display: flex; gap: 8px; align-items: center; }
.rida-picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 6px;
}
.rida-picker .btn {
  justify-content: flex-start;
}
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; }

/* Secciones apiladas */
.rida-section { margin-top: 24px; }
.rida-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 14px;
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-800);
}
.rida-count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--gray-200);
  color: var(--gray-600);
  font-size: 11px;
  font-weight: 700;
}

/* Toasts */
.rida-toast {
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 14px;
}
.rida-toast.ok { background: #F0FDF4; border-color: #BBF7D0; color: #15803D; }
.rida-toast.error { background: #FEF2F2; border-color: #FECACA; color: #B91C1C; }
.rida-alert {
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #B91C1C;
  border-radius: var(--radius-md);
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 14px;
}

/* Filtros */
.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 14px 20px;
  margin-bottom: 16px;
}
.filtros-row { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.filtro-group { display: flex; flex-direction: column; gap: 4px; flex: 1; min-width: 150px; }
.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-500);
}
.filtro-group .input {
  padding: 8px 12px;
  font-size: 13px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  color: var(--gray-800);
  transition: border-color 0.2s;
}
.filtro-group .input:focus {
  border-color: var(--primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}
.filtro-group .input:disabled {
  background: var(--gray-100);
  color: var(--gray-400);
  cursor: not-allowed;
}
.filtros-actions { display: flex; align-items: flex-end; gap: 8px; padding-bottom: 2px; }

/* Toolbar */
.toolbar { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; }
.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 480px;
  padding: 0 12px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  transition: var(--transition);
}
.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-100);
}
.search-input {
  flex: 1;
  padding: 9px 0;
  border: none;
  outline: none;
  font-size: 13px;
  font-family: inherit;
  background: transparent;
  color: var(--gray-800);
}
.search-clear {
  display: flex;
  padding: 3px;
  border: none;
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
}
.search-clear:hover { color: var(--gray-600); }
.result-count { font-size: 12px; font-weight: 600; color: var(--gray-400); white-space: nowrap; }

/* Tabla */
.rida-tabla-wrap {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  overflow-x: auto;
}
.rida-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
.rida-tabla thead th {
  text-align: left;
  padding: 12px 14px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--gray-500);
  border-bottom: 1px solid var(--gray-200);
  white-space: nowrap;
}
.rida-tabla tbody td {
  padding: 12px 14px;
  border-bottom: 1px solid var(--gray-200);
  color: var(--gray-700);
  vertical-align: middle;
}
.rida-tabla tbody tr:last-child td { border-bottom: none; }
.rida-tabla tbody tr:hover { background: var(--rida-light); }
.rida-tabla tbody tr.busy { opacity: 0.6; }
.rida-codigo { color: var(--gray-800); white-space: nowrap; }
.rida-fecha { color: var(--gray-500); white-space: nowrap; }
.rida-sin-badge { color: var(--gray-300); }
/* Acción: encabezado y celdas centrados */
.rida-tabla thead th.rida-th-accion,
.rida-tabla tbody td.rida-td-accion { text-align: center; }

/* Acciones por fila: centradas y con wrap para que nunca desborden la celda */
.rida-acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 6px;
}
.rida-acciones .btn { white-space: nowrap; }
.rida-spin { animation: rida-spin 0.7s linear infinite; }
@keyframes rida-spin { to { transform: rotate(360deg); } }

/* Botones */
.btn-habilitar { background: var(--rida); color: var(--white); }
.btn-habilitar:hover:not(:disabled) {
  background: var(--rida-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(41, 128, 185, 0.3);
}
.btn-success:hover:not(:disabled) { transform: translateY(-1px); }
.btn-danger-outline { color: #B91C1C; background: var(--white); border: 1px solid #FECACA; }
.btn-danger-outline:hover:not(:disabled) { background: #FEF2F2; border-color: #F87171; color: #991B1B; }
.btn-danger-outline:disabled { opacity: 0.5; cursor: not-allowed; }

.rida-modal-note { margin: 0 0 14px; font-size: 12.5px; color: var(--gray-500); line-height: 1.5; }

/* Aviso del modal de deshabilitado */
.rida-chequeo {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
  padding: 11px 13px;
  border: 1px solid;
  border-radius: var(--radius-md);
  font-size: 12.5px;
  line-height: 1.5;
}
.rida-chequeo--error {
  background: #FEF2F2;
  border-color: #FECACA;
  color: #B91C1C;
}
.rida-chequeo-titulo { font-size: 13px; font-weight: 700; }

.rida-fade-enter-active, .rida-fade-leave-active { transition: opacity 0.2s ease; }
.rida-fade-enter-from, .rida-fade-leave-to { opacity: 0; }

/* Vacíos */
.rida-vacio {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 28px 20px;
  text-align: center;
}
.rida-vacio strong { display: block; font-size: 14px; color: var(--gray-700); margin-bottom: 4px; }
.rida-vacio p { font-size: 13px; color: var(--gray-500); margin: 0 0 8px; }
.rida-vacio-inline {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  padding: 22px;
  font-size: 13px;
  color: var(--gray-500);
  text-align: center;
}

@media (max-width: 768px) {
  .filtro-group { min-width: 100%; }
  .toolbar { flex-wrap: wrap; }
  .search-box { flex-basis: 100%; max-width: none; }
  .filtros-actions { width: 100%; }
  .page-head { flex-direction: column; align-items: stretch; }
  .page-head-actions .btn { width: 100%; justify-content: center; }
}

@media (max-width: 480px) {
  .mi-modal-overlay { padding: 10px; }
  .mi-modal--sm { width: calc(100vw - 20px); }
  .mi-modal-body,
  .mi-modal-head,
  .mi-modal-foot { padding-left: 14px; padding-right: 14px; }
  .mi-modal-foot { flex-wrap: wrap; }
  .mi-modal-foot .btn { flex: 1 1 auto; justify-content: center; }
}
</style>
