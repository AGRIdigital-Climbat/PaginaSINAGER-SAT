<template>
  <div class="rmu-page">
    <!-- ═══════ CABECERA ═══════ -->
    <section class="rida-hero">
      <div class="hero-top">
        <div class="hero-texto">
          <span class="hero-eyebrow">Resumen municipal · RIDA</span>
          <h1 class="hero-title">{{ municipioNombre || `Municipio #${idMunicipio}` }}</h1>
          <p class="hero-sub" v-if="departamentoNombre">
            <span class="hero-chip hero-chip-gray">{{ departamentoNombre }}</span>
          </p>
        </div>

        <div class="hero-derecha">
          <div class="hero-reportes">
            <button
              type="button"
              class="btn btn-solicitudes"
              :disabled="cargando || !grupos.length"
              title="PDF municipal: necesidades e integrantes por tipo de evento"
              @click="abrirReportePdf"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              {{ reporteCargando ? 'Generando…' : 'Reporte PDF' }}
            </button>
            <button type="button" class="btn btn-ghost" @click="volver">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
              Volver a los RIDA
            </button>
          </div>
        </div>
      </div>
    </section>

    <div v-if="error" class="rida-alert">{{ error }}</div>

    <RidaSkeleton v-if="cargando && !grupos.length" :filas="3" height="120px" />

    <div v-else-if="!eventos.length" class="rida-empty card">
      <p>Este municipio todavía no tiene RIDAs habilitados con registros.</p>
    </div>

    <template v-else>
      <!-- ═══════ RESUMEN MUNICIPAL ═══════ -->
      <div class="rida-kpis">
        <RidaKpiCard compact label="RIDAs" :value="totalEventos" tone="rida" :icon="ICON_RIDA" />
        <RidaKpiCard compact label="Comunidades" :value="totalComunidades" tone="info" :icon="ICON_LOC" />
        <RidaKpiCard compact label="Familias" :value="totalFamilias" tone="success" :icon="ICON_FAM" />
        <RidaKpiCard compact label="Integrantes" :value="totalIntegrantes" tone="purple" :icon="ICON_PERS" />
        <RidaKpiCard compact label="Necesidades" :value="totalNecesidades" tone="warning" :icon="ICON_NEC" />
      </div>

      <!-- ═══════ POR TIPO DE EVENTO ═══════ -->
      <div class="rida-seccion">
        <div class="rida-seccion-texto">
          <h2>La misma información, por tipo de evento</h2>
          <p>
            Todos los RIDAs del municipio con sus comunidades, familias, integrantes y
            necesidades, agrupados según el tipo de evento que los originó.
          </p>
        </div>
        <span class="rida-count-badge">{{ gruposPorTipo.length }} tipo{{ gruposPorTipo.length === 1 ? '' : 's' }}</span>
      </div>

      <section v-for="g in gruposPorTipo" :key="g.tipo" class="rmu-grupo">
        <header class="rmu-grupo-head">
          <div class="rmu-grupo-titulo">
            <h3>{{ g.tipo }}</h3>
            <div class="rmu-grupo-stats">
              <span><b>{{ g.eventos.length }}</b> RIDA{{ g.eventos.length === 1 ? '' : 's' }}</span>
              <span><b>{{ comunidadesDe(g).length }}</b> comunidad{{ comunidadesDe(g).length === 1 ? '' : 'es' }}</span>
              <span><b>{{ familiasDe(g) }}</b> familias</span>
              <span><b>{{ integrantesDe(g) }}</b> integrantes</span>
            </div>
          </div>
        </header>

        <div class="rmu-tabla-wrap">
          <table class="rmu-tabla">
            <thead>
              <tr>
                <th>RIDA</th>
                <th>EDAN</th>
                <th>Estado</th>
                <th class="num">Comunidades</th>
                <th class="num">Familias</th>
                <th class="num">Integrantes</th>
                <th class="num">Necesidades</th>
                <th class="acc"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="x in g.eventos" :key="x.evento.idEventoRida" class="rmu-evento">
                <td><strong>#{{ x.evento.idEventoRida }}</strong></td>
                <td>{{ x.evento.codigoEdan || '—' }}</td>
                <td>
                  <RidaEstadoBadge
                    tipo="evento"
                    :estado="x.evento.estado"
                    :id-estado="x.evento.idEstado"
                    :anulado="x.evento.anulado"
                    :nombre="x.evento.estado?.nombre || null"
                  />
                </td>
                <td class="num">{{ x.comunidades.length }}</td>
                <td class="num">{{ x.comunidades.reduce((a, c) => a + c.familias.length, 0) }}</td>
                <td class="num">{{ integrantesComunidades(x.comunidades) }}</td>
                <td class="num">{{ x.comunidades.reduce((a, c) => a + c.necesidades.length, 0) }}</td>
                <td class="acc">
                  <button
                    type="button"
                    class="btn btn-sm btn-primary"
                    @click="abrirEvento(x.evento.idEventoRida)"
                  >
                    Abrir
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="categoriasDe(g).length" class="rmu-categorias">
          <span class="rmu-categorias-label">Necesidades por categoría:</span>
          <span v-for="c in categoriasDe(g)" :key="c.categoria" class="rmu-cat-chip">
            {{ c.categoria }} <b>×{{ c.familias }}</b>
          </span>
        </div>
      </section>
    </template>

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
/**
 * Resumen municipal del RIDA: la misma información de necesidades e
 * integrantes por familias, pero a nivel de todo el municipio y agrupada por
 * tipo de evento. Se llega desde el detalle de un RIDA
 * (`/sinagersat/rida/evento/{id}`) con el botón "Resumen municipal".
 */
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ridaEventosService } from '../api/ridaEventos'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import RidaEstadoBadge from '../components/rida/RidaEstadoBadge.vue'
import RidaReporteModal from '../components/rida/RidaReporteModal.vue'
import {
  generarPdfReporteMunicipio,
  resumenPorCategoria,
  type DatosComunidad,
  type DatosEventoMunicipio,
  type DatosReporteMunicipio
} from '../services/ridaPdfMake'
import { comunidadesDeEvento, gruposPorTipo as gruposPorTipoDe } from '../services/ridaReporteDatos'
import type { EventoRida } from '../types/rida'

const ICON_RIDA =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4"/></svg>'
const ICON_LOC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>'
const ICON_FAM =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
const ICON_PERS =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg>'
const ICON_NEC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>'

const route = useRoute()
const router = useRouter()

const idMunicipio = computed(() => Number(route.params.id))
const municipioNombre = ref(String(route.query.nombre || ''))
const departamentoNombre = ref('')

const cargando = ref(false)
const error = ref('')
const eventos = ref<EventoRida[]>([])
const grupos = computed<DatosEventoMunicipio[]>(() => eventos.value.map((e) => ({ evento: e, comunidades: comunidadesPorEvento.value[e.idEventoRida] ?? [] })))

const comunidadesPorEvento = ref<Record<number, DatosComunidad[]>>({})

/* ── Totales municipales ── */
const todasComunidades = computed(() => grupos.value.flatMap((g) => g.comunidades))
const totalEventos = computed(() => eventos.value.length)
const totalComunidades = computed(() => todasComunidades.value.length)
const totalFamilias = computed(() => todasComunidades.value.reduce((a, c) => a + c.familias.length, 0))
const totalIntegrantes = computed(() =>
  todasComunidades.value.reduce(
    (a, c) => a + (c.formulario.nIntegrantes ?? c.familias.reduce((s, f) => s + (f.integrantes || []).length, 0)),
    0
  )
)
const totalNecesidades = computed(() => todasComunidades.value.reduce((a, c) => a + c.necesidades.length, 0))

/* ── Por tipo de evento ── */
const gruposPorTipo = computed<{ tipo: string; eventos: DatosEventoMunicipio[] }[]>(() =>
  gruposPorTipoDe(grupos.value)
)

function comunidadesDe(g: { eventos: DatosEventoMunicipio[] }): DatosComunidad[] {
  return g.eventos.flatMap((x) => x.comunidades)
}
function familiasDe(g: { eventos: DatosEventoMunicipio[] }): number {
  return comunidadesDe(g).reduce((a, c) => a + c.familias.length, 0)
}
function integrantesDe(g: { eventos: DatosEventoMunicipio[] }): number {
  return comunidadesDe(g).reduce(
    (a, c) => a + (c.formulario.nIntegrantes ?? c.familias.reduce((s, f) => s + (f.integrantes || []).length, 0)),
    0
  )
}
function integrantesComunidades(comunidades: DatosComunidad[]): number {
  return comunidades.reduce(
    (a, c) => a + (c.formulario.nIntegrantes ?? c.familias.reduce((s, f) => s + (f.integrantes || []).length, 0)),
    0
  )
}
function categoriasDe(g: { eventos: DatosEventoMunicipio[] }): { categoria: string; familias: number }[] {
  return resumenPorCategoria(
    comunidadesDe(g).flatMap((c) => c.necesidades),
    comunidadesDe(g).reduce((a, c) => a + c.familias.length, 0)
  )
}

/* ── Carga ── */
async function cargar() {
  if (!Number.isFinite(idMunicipio.value) || idMunicipio.value <= 0) {
    error.value = 'Municipio inválido.'
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const lista = await ridaEventosService.listar({ idMunicipio: idMunicipio.value })
    eventos.value = lista.filter((e) => !e.anulado)
    if (!municipioNombre.value && lista.length) municipioNombre.value = String(lista[0].municipio?.nombre || '')
    if (!departamentoNombre.value && lista.length) departamentoNombre.value = String(lista[0].departamento?.nombre || '')

    const porEvento: Record<number, DatosComunidad[]> = {}
    await Promise.all(
      eventos.value.map(async (e) => {
        porEvento[e.idEventoRida] = await comunidadesDeEvento(e)
      })
    )
    comunidadesPorEvento.value = porEvento
  } catch (e: any) {
    const d = e?.response?.data
    if (typeof d?.detail === 'string' && d.detail) error.value = d.detail
    else if (Array.isArray(d?.detail)) error.value = d.detail.map((x: any) => x?.msg || String(x)).join(' ')
    else error.value = e?.message || 'No se pudo cargar el resumen del municipio.'
    eventos.value = []
  } finally {
    cargando.value = false
  }
}

/* ── Reporte PDF municipal ── */
const reporteCargando = ref(false)
const reporteError = ref('')
const reporteModalAbierto = ref(false)
const reportePdf = ref<{ pdf: any; nombreArchivo: string } | null>(null)

async function abrirReportePdf() {
  if (reporteCargando.value || !gruposPorTipo.value.length) return
  reporteCargando.value = true
  reporteError.value = ''
  try {
    const datos: DatosReporteMunicipio = {
      idMunicipio: idMunicipio.value,
      municipioNombre: municipioNombre.value || `Municipio #${idMunicipio.value}`,
      departamentoNombre: departamentoNombre.value || null,
      grupos: gruposPorTipo.value
    }
    reportePdf.value = await generarPdfReporteMunicipio(datos)
    reporteModalAbierto.value = true
  } catch (e: any) {
    reporteError.value = e?.message || 'No se pudo generar el reporte municipal.'
  } finally {
    reporteCargando.value = false
  }
}

function descargarReporte() {
  const r = reportePdf.value
  if (r?.pdf) r.pdf.download(r.nombreArchivo)
}

/* ── Navegación ── */
function abrirEvento(idEventoRida: number) {
  router.push({ name: 'rida-evento-detalle', params: { id: String(idEventoRida) } })
}

function volver() {
  router.push({ name: 'rida-eventos' })
}

onMounted(cargar)
</script>

<style scoped>
.rmu-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.rida-hero {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px 22px;
}
.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px 28px;
  flex-wrap: wrap;
}
.hero-eyebrow {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--rida);
}
.hero-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--gray-800);
  margin: 4px 0 0;
}
.hero-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 6px;
}
.hero-chip-gray {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--gray-100);
  color: var(--gray-600);
  border: 1px solid var(--gray-200);
  font-size: 12px;
  font-weight: 700;
}
.hero-derecha {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.hero-reportes {
  display: inline-flex;
  gap: 8px;
  flex-wrap: wrap;
}

.rida-alert {
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
}

.rida-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
}

.rida-seccion {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}
.rida-seccion-texto h2 {
  font-size: 17px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.rida-seccion-texto p {
  font-size: 12.5px;
  color: var(--gray-500);
  margin: 4px 0 0;
  max-width: 640px;
}
.rida-count-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  border-radius: 999px;
  padding: 5px 12px;
  white-space: nowrap;
}

.rmu-grupo {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-top: 4px solid var(--rida);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.rmu-grupo-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.rmu-grupo-titulo h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  color: var(--rida-dark);
}
.rmu-grupo-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.rmu-grupo-stats span {
  font-size: 12px;
  color: var(--gray-500);
  background: var(--gray-50);
  border-radius: 999px;
  padding: 4px 10px;
  white-space: nowrap;
}
.rmu-grupo-stats b {
  font-weight: 800;
  color: var(--rida-dark);
  margin-right: 2px;
}

.rmu-tabla-wrap {
  overflow-x: auto;
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
}
.rmu-tabla {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
  background: var(--white);
}
.rmu-tabla th {
  text-align: left;
  padding: 9px 12px;
  background: var(--rida-light);
  color: var(--rida-dark);
  font-size: 10.5px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  border-bottom: 2px solid #BAE6FD;
  white-space: nowrap;
}
.rmu-tabla td {
  padding: 9px 12px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
  vertical-align: middle;
}
.rmu-tabla tbody tr:last-child td {
  border-bottom: none;
}
.rmu-tabla tbody tr:hover td {
  background: var(--rida-light);
}
.rmu-tabla .num {
  text-align: center;
  white-space: nowrap;
}
.rmu-tabla .acc {
  text-align: right;
}

.rmu-categorias {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.rmu-categorias-label {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.03em;
  margin-right: 2px;
}
.rmu-cat-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  color: var(--rida-dark);
  font-size: 11.5px;
  font-weight: 600;
}
.rmu-cat-chip b {
  font-weight: 800;
}

.rida-empty {
  text-align: center;
  color: var(--gray-500);
  padding: 40px 16px;
}

@media (max-width: 768px) {
  .hero-top { flex-direction: column; align-items: flex-start; }
  .hero-reportes { width: 100%; }
}
</style>
