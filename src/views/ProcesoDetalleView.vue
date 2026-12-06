<template>
  <div class="rida-page">
    <!-- ═══════ CABECERA (hero) ═══════ -->
    <section class="rida-hero">
      <div class="hero-top">
        <div class="hero-texto">
          <span class="hero-eyebrow">RIDA · {{ nombreMotorLabel }}</span>
          <h1 class="hero-title">Expediente #{{ idSolicitud }}</h1>
          <p class="hero-sub">
            <span v-if="seguimiento?.codigoRida" class="hero-chip">RIDA {{ seguimiento.codigoRida }}</span>
            <span v-if="municipio" class="hero-chip hero-chip-edan">{{ municipio }}</span>
            <span v-if="seguimiento" class="proc-etapa" :class="etapaClase">{{ seguimiento.estadoGlobal }}</span>
          </p>
        </div>
        <div class="hero-acciones">
          <button type="button" class="btn btn-ghost" :disabled="loading" @click="cargar">Actualizar</button>
          <button type="button" class="btn btn-ghost" @click="router.back()">Volver</button>
        </div>
      </div>

      <dl v-if="seguimiento" class="hero-meta">
        <div class="hero-meta-item"><dt>Motor</dt><dd>{{ nombreMotorLabel }}</dd></div>
        <div class="hero-meta-item"><dt>Etapa</dt><dd>{{ seguimiento.etapa || '—' }}</dd></div>
        <div class="hero-meta-item"><dt>Nivel actual</dt><dd>{{ seguimiento.nivelActual || '—' }}</dd></div>
        <div class="hero-meta-item"><dt>Días en estado</dt><dd>{{ seguimiento.diasEnEstado ?? '—' }}</dd></div>
        <div class="hero-meta-item"><dt>Próximo paso</dt><dd>{{ seguimiento.proximoPaso || '—' }}</dd></div>
        <div class="hero-meta-item"><dt>Asignado</dt><dd>{{ seguimiento.asignadoNombre || '—' }}</dd></div>
      </dl>

      <div class="hero-flujo">
        <span class="hero-flujo-label">Motor de aprobación</span>
        <div v-if="error" class="rida-alert">{{ error }}</div>
        <ProcesoTimeline :seguimiento="seguimiento" :loading="loading" @aprobar="accionarNivel" />
      </div>
    </section>

    <!-- ═══════ FRANJA DE DOCUMENTOS ═══════ -->
    <section v-if="seguimiento" class="rida-docs-franja">
      <div class="rida-docs-franja-head">
        <div class="rida-docs-franja-titulos"><h2>Documentos del expediente</h2></div>
        <span class="rida-count-badge">{{ seguimiento.documentosValidos ?? 0 }}/{{ seguimiento.documentosTotal ?? (seguimiento.documentos?.length ?? 0) }} válidos</span>
      </div>
      <div v-if="!(seguimiento.documentos?.length)" class="rida-docs-vacia">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <p>Sin documentos en el expediente.</p>
      </div>
      <div v-else class="rida-docs-scroll">
        <article v-for="d in seguimiento.documentos" :key="d.idDocumento" class="rida-doc-card">
          <div class="rida-doc-top">
            <span class="rida-doc-nombre" :title="d.nombre">{{ d.nombre }}</span>
            <span class="doc-valid" :class="d.valido ? 'is-ok' : 'is-bad'">{{ d.valido ? 'válido' : 'revisar' }}</span>
          </div>
          <div class="rida-doc-row">
            <span class="rida-doc-meta">{{ d.fecha ? String(d.fecha).slice(0, 10) : '—' }}</span>
          </div>
        </article>
      </div>
    </section>

    <!-- ═══════ PANEL OPERATIVO (solo Rehabilitación e Insumos) ═══════ -->
    <section v-if="esRehab && operacion" class="panel">
      <div class="panel-head">
        <h2>Panel operativo de rehabilitación</h2>
        <span class="proc-meta" :class="operacion.pendientes?.length ? 'warn' : 'ok'">
          {{ operacion.pendientes?.length ? `${operacion.pendientes.length} pendiente(s)` : 'Sin pendientes' }}
        </span>
      </div>
      <ul v-if="operacion.pendientes?.length" class="pendientes">
        <li v-for="(pd, i) in operacion.pendientes" :key="i">{{ typeof pd === 'string' ? pd : (pd.mensaje || pd.pendiente || JSON.stringify(pd)) }}</li>
      </ul>

      <h3 class="sub-titulo">PECOSAs ({{ operacion.pecosas?.length ?? 0 }})</h3>
      <table v-if="operacion.pecosas?.length" class="proc-tabla">
        <thead><tr><th>Orden</th><th>Tipo</th><th>Estado despacho</th><th class="th-num">Acción</th></tr></thead>
        <tbody>
          <tr v-for="p in operacion.pecosas" :key="p.idEntrega">
            <td>{{ p.nroOrden || `#${p.idEntrega}` }}</td>
            <td>{{ p.tipo || 'INSUMOS_REHABILITACION' }}</td>
            <td><span class="proc-chip" :class="pecosaClase(p)">{{ p.estadoDespacho || p.estado || '—' }}</span></td>
            <td class="th-num">
              <button v-if="(p.estadoDespacho || p.estado) === 'GENERADA'" class="btn btn-sm btn-primary" @click="despachar(p)">Despachar</button>
              <span v-else class="proc-meta">—</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="proc-vacio">Sin PECOSAs. Se crea con <code>POST /expedientes/{id}/pecosa</code> (no descuenta stock hasta despachar).</p>

      <h3 class="sub-titulo">Maquinaria ({{ operacion.maquinaria?.length ?? 0 }})</h3>
      <table v-if="operacion.maquinaria?.length" class="proc-tabla">
        <thead><tr><th>Tipo</th><th>Placa</th><th>Operador</th><th>Horas</th><th>Días</th><th>Ubicación</th></tr></thead>
        <tbody>
          <tr v-for="(m, i) in operacion.maquinaria" :key="i">
            <td>{{ m.tipoMaquinaria || '—' }}</td>
            <td>{{ m.placa || '—' }}</td>
            <td>{{ m.operadorNombre || '—' }}</td>
            <td class="is-num">{{ m.cantidadHoras ?? '—' }}</td>
            <td class="is-num">{{ m.cantidadDias ?? '—' }}</td>
            <td>{{ m.lat != null ? `${m.lat}, ${m.lon}` : '—' }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="proc-vacio">Sin registros de maquinaria.</p>

      <h3 class="sub-titulo">Actas ({{ operacion.actas?.length ?? 0 }})</h3>
      <ul v-if="operacion.actas?.length" class="actas">
        <li v-for="(a, i) in operacion.actas" :key="i">
          <span class="proc-chip is-ok">{{ a.tipo }}</span>
          <span class="proc-meta">{{ a.fecha ? String(a.fecha).slice(0, 10) : '' }} {{ a.nombreRecibe ? `· ${a.nombreRecibe}` : '' }}</span>
        </li>
      </ul>
      <p v-else class="proc-vacio">Sin actas registradas.</p>
    </section>

    <!-- ═══════ BITÁCORA ═══════ -->
    <section v-if="seguimiento" class="panel panel-flush">
      <ProcesoBitacora :eventos="seguimiento.timeline ?? []" :loading="loading" />
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { procesosService } from '../api/procesos'
import type { ProcesoSeguimiento } from '../api/procesos'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import { rehabilitacionService } from '../api/rehabilitacion'
import { respuestaInmediataService } from '../api/respuestaInmediata'
import { almacenesService } from '../api/almacenes'
import ProcesoTimeline from '../components/procesos/ProcesoTimeline.vue'
import ProcesoBitacora from '../components/procesos/ProcesoBitacora.vue'

const route = useRoute()
const router = useRouter()
const idSolicitud = Number(route.params.id)

const loading = ref(false)
const error = ref<string | null>(null)
const seguimiento = ref<ProcesoSeguimiento | null>(null)
const operacion = ref<any | null>(null)

const esRehab = computed(() => seguimiento.value?.motor === 'REHABILITACION_INSUMOS')

const nombreMotorLabel = computed(() => {
  const m = seguimiento.value?.motor
  if (m === 'AYUDA_HUMANITARIA') return 'Ayuda Humanitaria'
  if (m === 'RESPUESTA_INMEDIATA') return 'Respuesta Inmediata'
  if (m === 'REHABILITACION_INSUMOS') return 'Rehabilitación e Insumos'
  return 'RIDA'
})

const municipio = computed(() => {
  const s = seguimiento.value as any
  return s?.nombreMunicipio || (s?.idMunicipio ? `Municipio ${s.idMunicipio}` : '')
})

const etapaClase = computed(() => {
  const g = (seguimiento.value?.estadoGlobal || '').toUpperCase()
  if (g === 'CERRADA' || g === 'APROBAD') return 'is-ok'
  if (g === 'RECHAZADA' || g === 'OBSERVADA') return 'is-bad'
  return 'is-warn'
})

function pecosaClase(p: any): string {
  const e = (p.estadoDespacho || p.estado || '').toUpperCase()
  if (e === 'DESPACHADA') return 'is-ok'
  if (e === 'GENERADA') return 'is-turn'
  return ''
}

async function cargar() {
  loading.value = true
  error.value = null
  try {
    seguimiento.value = await procesosService.seguimiento(idSolicitud)
    if (esRehab.value) {
      try { operacion.value = await rehabilitacionService.operacion(idSolicitud) } catch { operacion.value = null }
    }
  } catch (e: any) {
    error.value = e?.response?.data?.detail || 'Error al cargar seguimiento'
  } finally {
    loading.value = false
  }
}

async function accionarNivel(nivel: string, observacion: string | null) {
  const aprobado = observacion == null
  loading.value = true
  error.value = null
  try {
    const motor = seguimiento.value?.motor
    if (motor === 'REHABILITACION_INSUMOS') {
      await rehabilitacionService.aprobarNivel(idSolicitud, nivel, { aprobado, observacion })
    } else if (motor === 'RESPUESTA_INMEDIATA') {
      await respuestaInmediataService.aprobarNivel(idSolicitud, nivel, { aprobado, observacion })
    } else if (motor === 'AYUDA_HUMANITARIA') {
      await ayudaHumanitariaService.aprobarNivel(idSolicitud, nivel as any, { aprobado, observacion } as any)
    } else {
      throw new Error(`Motor desconocido: ${motor}`)
    }
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    error.value = typeof detail === 'string' ? detail : (e?.message || 'No se pudo actualizar el nivel.')
  } finally {
    await cargar()
    loading.value = false
  }
}

async function despachar(p: any) {
  error.value = null
  try {
    await almacenesService.despachar(p.idEntrega, { transporte: 'Volqueta', placa: 'S/N' })
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    error.value = typeof detail === 'string' ? detail : 'No se pudo despachar.'
  } finally {
    await cargar()
  }
}

onMounted(cargar)
</script>

<style scoped>
/* ═══════ mismo vocabulario visual que RidaEventoDetailView (modo ayuda) ═══════ */
.rida-page { display: flex; flex-direction: column; gap: 16px; max-width: 1180px; margin: 0 auto; width: 100%; }

.rida-hero { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); padding: 20px 22px; }
.hero-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px 28px; flex-wrap: wrap; }
.hero-eyebrow { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: var(--rida); }
.hero-title { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: var(--gray-800); margin: 4px 0 0; }
.hero-sub { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; color: var(--gray-500); margin-top: 6px; }
.hero-acciones { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hero-chip { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; background: var(--rida-light); color: var(--rida-dark); border: 1px solid #BAE6FD; font-size: 12px; font-weight: 700; font-family: monospace; }
.hero-chip-edan { background: var(--gray-100); color: var(--gray-600); border-color: var(--gray-200); }

.proc-etapa { font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.proc-etapa.is-ok { background: var(--success-light, #dcfce7); color: var(--success, #15803D); }
.proc-etapa.is-warn { background: var(--warning-light, #fef3c7); color: var(--warning, #b45309); }
.proc-etapa.is-bad { background: var(--danger-light, #fee2e2); color: var(--danger, #b91c1c); }

.hero-meta { display: flex; flex-wrap: wrap; align-items: stretch; gap: 10px 28px; margin: 14px 0 0; padding: 12px 0 0; border: none; border-top: 1px solid var(--gray-100); }
.hero-meta-item { padding-left: 14px; border-left: 2px solid var(--gray-200); }
.hero-meta-item dt { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--gray-400); }
.hero-meta-item dd { font-size: 13px; font-weight: 600; color: var(--gray-700); margin: 2px 0 0; white-space: nowrap; }

.hero-flujo { margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--gray-200); display: flex; flex-direction: column; gap: 8px; }
.hero-flujo-label { font-size: 12px; font-weight: 800; color: var(--gray-700); text-transform: uppercase; letter-spacing: 0.4px; }

.rida-alert { padding: 10px 12px; font-size: 12.5px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }

/* franja documentos */
.rida-docs-franja { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); padding: 10px 14px 4px; display: flex; flex-direction: column; gap: 8px; }
.rida-docs-franja-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.rida-docs-franja-titulos h2 { font-size: 15px; font-weight: 800; color: var(--gray-800); margin: 0; }
.rida-count-badge { font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.rida-docs-vacia { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 26px 16px; border: 2px dashed var(--gray-200); border-radius: var(--radius-md); background: var(--gray-50); color: var(--gray-400); text-align: center; font-size: 13px; }
.rida-docs-vacia p { margin: 0; }
.rida-docs-scroll { display: flex; gap: 10px; overflow-x: auto; padding: 6px 2px 12px; scrollbar-width: thin; }
.rida-doc-card { flex: 0 0 auto; width: 240px; display: flex; flex-direction: column; gap: 5px; padding: 10px 11px; background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); }
.rida-doc-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.rida-doc-nombre { flex: 1; min-width: 0; font-size: 12px; font-weight: 600; color: var(--gray-800); line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
.rida-doc-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.rida-doc-meta { font-size: 10.5px; color: var(--gray-500); }
.doc-valid { flex-shrink: 0; font-size: 9px; font-weight: 800; padding: 2px 7px; border-radius: 999px; }
.doc-valid.is-ok { background: var(--success-light, #dcfce7); color: var(--success, #15803D); }
.doc-valid.is-bad { background: var(--danger-light, #fee2e2); color: var(--danger, #b91c1c); }

/* paneles */
.panel { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); padding: 16px 18px; }
.panel-flush { padding: 0; border: none; background: transparent; box-shadow: none; }
.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.panel-head h2 { margin: 0; font-size: 14px; font-weight: 800; color: var(--gray-800); }
.sub-titulo { font-size: 12px; font-weight: 800; color: var(--gray-600); text-transform: uppercase; letter-spacing: 0.05em; margin: 16px 0 6px; }

.proc-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.proc-tabla th { text-align: left; padding: 8px 10px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--gray-500); border-bottom: 1px solid var(--gray-200); }
.proc-tabla td { padding: 8px 10px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
.proc-tabla .is-num, .proc-tabla .th-num { text-align: right; }
.proc-chip { display: inline-block; font-size: 10px; font-weight: 700; padding: 1px 8px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.proc-chip.is-ok { background: var(--success-light, #dcfce7); color: var(--success, #15803D); }
.proc-chip.is-turn { background: var(--warning-light, #fef3c7); color: var(--warning, #b45309); }
.proc-meta { font-size: 11px; color: var(--gray-500); }
.proc-meta.ok { color: var(--success, #15803D); font-weight: 700; }
.proc-meta.warn { color: var(--danger, #b91c1c); font-weight: 700; }
.proc-vacio { padding: 12px; text-align: center; font-size: 12.5px; color: var(--gray-500); background: var(--gray-50); border-radius: 8px; }

.pendientes { margin: 0 0 10px; padding-left: 18px; font-size: 12.5px; color: var(--danger, #b91c1c); }
.actas { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.actas li { display: flex; align-items: center; gap: 8px; font-size: 12.5px; }

.btn { border: none; border-radius: var(--radius-md, 8px); cursor: pointer; font-weight: 700; padding: 8px 14px; font-size: 12.5px; transition: all 0.15s; }
.btn-primary { background: var(--primary, #2563eb); color: #fff; }
.btn-ghost { background: transparent; border: 1px solid var(--gray-200); color: var(--gray-600); }
.btn-ghost:hover { color: var(--primary); border-color: var(--primary); }
.btn-sm { padding: 5px 10px; font-size: 11.5px; }
.btn:disabled { opacity: 0.6; }

@media (max-width: 640px) {
  .hero-meta { gap: 10px 16px; }
}
</style>