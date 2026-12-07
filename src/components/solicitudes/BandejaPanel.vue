<template>
  <div class="rida-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Bandeja de tareas pendientes</h1>
        <p class="page-subtitle">
          Consulta tus procesos RIDA por modalidad y su estado en el motor de aprobación, para saber qué requiere tu atención y a dónde ingresar.
        </p>
      </div>
      <div class="page-head-actions">
        <span v-if="perfil" class="rol-chip">{{ perfil.nombre }}</span>
        <span class="scope-chip">{{ alcanceTexto }}</span>
        <span class="scope-chip">Actualizado: {{ ultimaActualizacion }}</span>
        <button type="button" class="btn btn-ghost" :disabled="cargando || cargandoLista" @click="recargarTodo(true)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div v-if="!perfil" class="bn-vacio">
      <strong>Tu rol no participa en la bandeja RIDA</strong>
      <p>Las bandejas existen para gestión municipal, revisión VIDECI, visación y supervisión.</p>
    </div>

    <template v-else>
      <div v-if="mensaje" class="rida-toast ok">{{ mensaje }}</div>
      <div v-if="error" class="rida-alert">{{ error }}</div>

      <section class="bn-panel bn-panel--hero">
        <div class="bn-hero-top">
          <div>
            <div class="bn-sec-titulo">
              <h2>Hoy te toca</h2>
              <span class="bn-meta">{{ pendientesVisibles.length }} pendiente(s) en tu cola</span>
            </div>
            <p class="bn-hero-copy">La bandeja no ejecuta acciones: te indica el estado y te lleva al módulo correcto.</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" @click="marcarComoVisto">
            Marcar como visto
          </button>
        </div>

        <div class="bn-kpis">
          <button
            v-for="c in CATEGORIAS"
            :key="c.key"
            type="button"
            class="bn-kpi"
            :class="[`bn-kpi--${c.tone}`, { active: kpiActivo === c.key }]"
            :title="c.desc"
            @click="filtrarPorCategoria(c.key)"
          >
            <strong>{{ panelData?.totales?.[c.key] ?? 0 }}</strong>
            <span>{{ c.label }}</span>
          </button>
        </div>
      </section>

      <section class="bn-panel">
        <nav class="vista-tabs" aria-label="Vistas de bandeja">
          <button
            v-for="v in vistasVisibles"
            :key="v.key"
            type="button"
            class="vista-tab"
            :class="{ active: vista === v.key }"
            @click="cambiarVista(v.key)"
          >
            {{ v.label }}
            <span v-if="v.key === 'pendientes' && (panelData?.misPendientes ?? 0) > 0" class="vista-tab-count">{{ panelData?.misPendientes }}</span>
          </button>
        </nav>

        <div class="bn-filtros-row">
          <div class="bn-chips">
            <button v-for="m in motoresFiltro" :key="m.key" type="button" class="bn-chip" :class="{ active: filtroMotor === m.key }" @click="cambiarMotor(m.key)">
              {{ m.label }}
            </button>
          </div>
          <div class="bn-search filtro-buscador">
            <label class="fb-label">Búsqueda rápida</label>
            <div class="fb-wrap">
              <svg class="fb-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input v-model="busqueda" type="text" class="fb-input" placeholder="Código RIDA o municipio..." autocomplete="off" @keyup.enter="cargarLista" />
            </div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm bn-btn-limpiar" @click="limpiarFiltros">Limpiar</button>
          <span class="bn-count">
            <template v-if="cargandoLista">Cargando…</template>
            <template v-else>{{ lista.length }} de {{ total }} expediente(s)</template>
          </span>
        </div>

        <div v-if="cargandoLista && !lista.length" class="bn-empty">Cargando expedientes…</div>
        <div v-else-if="!lista.length" class="bn-empty">
          <strong>No hay expedientes en esta vista</strong>
          <p>{{ vacioVista }}</p>
        </div>

        <div v-else class="proc-list">
          <article v-for="p in lista" :key="p.idSolicitud" class="proc-card" :class="`proc--${(p.categoria || '').toLowerCase()}`">
            <div class="proc-main">
              <div class="proc-top">
                <div class="proc-identidad">
                  <span class="proc-motor" :class="motorClase(p.motor)">{{ motorCorto(p.motor) }}</span>
                  <div class="proc-titulo">
                    <div class="proc-titulo-linea">
                      <strong>#{{ p.idSolicitud }}</strong>
                      <span class="proc-codigo">{{ p.codigoRida || 'Sin código RIDA' }}</span>
                    </div>
                    <span class="proc-sub">{{ p.nombreMunicipio || '—' }} · {{ p.nombreDepartamento || '—' }}</span>
                  </div>
                </div>
                <div class="proc-badges">
                  <span class="proc-cat" :class="catClase(p.categoria)">{{ etiquetaCategoria(p.categoria) }}</span>
                  <span class="proc-dias" :class="diasClase(p.diasEnEstado)">{{ p.diasEnEstado ?? 0 }}d en estado</span>
                </div>
              </div>

              <div class="proc-contexto">
                <span class="proc-tag">Modalidad: {{ etiquetaMotor(p.motor) }}</span>
                <span v-if="p.nivelActual" class="proc-tag">Nivel actual: {{ etiquetaNivel(p.nivelActual) }}</span>
                <span class="proc-tag">Estado: {{ p.estadoGlobal || '—' }}</span>
                <span class="proc-tag">Docs: {{ p.documentosValidos }}/{{ p.documentosTotal }}</span>
                <span v-if="p.fechaUltimoEvento" class="proc-tag">Último movimiento: {{ fechaHora(p.fechaUltimoEvento) }}</span>
              </div>

              <div v-if="p.accion" class="proc-accion">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/></svg>
                <span><b>Siguiente paso:</b> {{ p.accion }}</span>
              </div>
              <div v-if="p.faltante" class="proc-faltante">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                <span><b>Falta:</b> {{ FALTANTES[p.faltante] || p.faltante }}</span>
              </div>
            </div>

            <div class="proc-cta">
              <button type="button" class="btn btn-primary proc-btn-principal" @click="irATomarAccion(p)">
                {{ textoCta(p) }}
              </button>
              <span class="proc-destino">Abre: {{ destinoCta(p) }}</span>
            </div>
          </article>
        </div>
      </section>

      <section v-if="panelData?.eventos?.length" class="bn-panel">
        <button type="button" class="bn-collapse-head" @click="eventosAbiertos = !eventosAbiertos">
          <div class="bn-sec-titulo">
            <h2>Eventos RIDA en mi alcance</h2>
            <span class="bn-meta">{{ panelData.eventos.length }} evento(s)</span>
          </div>
          <svg class="bn-chevron" :class="{ open: eventosAbiertos }" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
        </button>

        <div v-if="eventosAbiertos" class="ev-grid">
          <article v-for="ev in panelData.eventos" :key="ev.idEventoRida" class="ev-card" @click="abrirEvento(ev)">
            <div class="ev-top">
              <span class="ev-codigo">{{ ev.codigo }}</span>
              <span class="ev-badge" :class="ev.estadoEvento === 'HABILITADO' ? 'is-ok' : 'is-warn'">{{ ev.estadoEvento }}</span>
            </div>
            <div class="ev-sub">{{ ev.municipio || '—' }} · {{ ev.departamento || '—' }}</div>
            <div class="ev-counts">
              <span class="ev-c"><b>{{ ev.solicitudes ?? 0 }}</b> sol.</span>
              <span class="ev-c is-pend"><b>{{ ev.pendientes ?? 0 }}</b> pendientes</span>
              <span class="ev-c is-bloq"><b>{{ ev.bloqueados ?? 0 }}</b> bloqueados</span>
            </div>
          </article>
        </div>
      </section>
    </template>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { procesosService } from '../../api/procesos'
import type { ProcesoBandeja, ProcesoPanel, ProcesoPanelEvento } from '../../api/procesos'
import { perfilBandeja } from '../../utils/bandejasRida'
import { actualizarBandejaConteo, marcarBandejaVista } from '../../composables/useBandejaConteo'

const props = withDefaults(defineProps<{ rol?: number }>(), { rol: 0 })

const router = useRouter()
const auth = useAuthStore()

const rolEfectivo = computed(() => (props.rol > 0 ? props.rol : Number(auth.idRol ?? 0)))
const perfil = computed(() => perfilBandeja(rolEfectivo.value))

const panelData = ref<ProcesoPanel | null>(null)
const lista = ref<ProcesoBandeja[]>([])
const total = ref(0)
const cargando = ref(false)
const cargandoLista = ref(false)
const error = ref('')
const mensaje = ref('')
const ultimaActualizacion = ref('—')
const eventosAbiertos = ref(true)

const VISTAS: Array<{ key: string; label: string; solo?: number[] }> = [
  { key: 'pendientes', label: 'Para actuar' },
  { key: 'bloqueados', label: 'Bloqueados' },
  { key: 'por_iniciar', label: 'Por iniciar', solo: [1, 2, 6, 7, 8, 9, 18] },
  { key: 'seguimiento', label: 'Seguimiento' },
  { key: 'historial', label: 'Historial' },
  { key: 'todas', label: 'Todas' }
]
const vista = ref('pendientes')

const vistasVisibles = computed(() =>
  VISTAS.filter((v) => !v.solo || v.solo.includes(rolEfectivo.value))
)

const vacioVista = computed(() => {
  switch (vista.value) {
    case 'pendientes': return 'No hay expedientes que requieran tu acción en este momento.'
    case 'bloqueados': return 'No hay expedientes bloqueados por faltantes.'
    case 'por_iniciar': return 'No hay solicitudes enviadas pendientes de iniciar motor.'
    case 'seguimiento': return 'No hay expedientes activos en seguimiento dentro de tu alcance.'
    case 'historial': return 'Aún no hay expedientes cerrados o rechazados.'
    default: return 'No hay expedientes en tu alcance.'
  }
})

const CATEGORIAS: Array<{ key: string; label: string; desc: string; tone: string }> = [
  { key: 'ACCIONABLE', label: 'Accionable', desc: 'Requiere tu acción', tone: 'ok' },
  { key: 'BLOQUEADO', label: 'Bloqueado', desc: 'Falta operación o requisito', tone: 'bad' },
  { key: 'OBSERVADO', label: 'Observado', desc: 'Devuelto para corrección', tone: 'warn' },
  { key: 'POR_INICIAR', label: 'Por iniciar', desc: 'Enviado, falta iniciar motor', tone: 'info' },
  { key: 'SEGUIMIENTO', label: 'Seguimiento', desc: 'En curso, espera a otro rol', tone: 'gray' },
  { key: 'CERRADO', label: 'Cerrado', desc: 'Finalizado', tone: 'done' },
  { key: 'RECHAZADO', label: 'Rechazado', desc: 'Finalizado por rechazo', tone: 'mute' }
]

const kpiActivo = ref('')
function filtrarPorCategoria(key: string) {
  if (kpiActivo.value === key) {
    kpiActivo.value = ''
    cambiarVista('pendientes')
    return
  }
  kpiActivo.value = key
  switch (key) {
    case 'ACCIONABLE': cambiarVista('pendientes'); break
    case 'BLOQUEADO': cambiarVista('bloqueados'); break
    case 'OBSERVADO': cambiarVista('pendientes'); break
    case 'POR_INICIAR': cambiarVista('por_iniciar'); break
    case 'SEGUIMIENTO': cambiarVista('seguimiento'); break
    case 'CERRADO':
    case 'RECHAZADO': cambiarVista('historial'); break
    default: cambiarVista('todas')
  }
}

const filtroMotor = ref('')
const busqueda = ref('')

const motoresFiltro = [
  { key: '', label: 'Todas' },
  { key: 'AYUDA_HUMANITARIA', label: 'Ayuda Humanitaria' },
  { key: 'RESPUESTA_INMEDIATA', label: 'Respuesta Inmediata' },
  { key: 'REHABILITACION_INSUMOS', label: 'Rehabilitación' }
]

function cambiarMotor(key: string) {
  filtroMotor.value = key
  void cargarLista()
}
function cambiarVista(key: string) {
  vista.value = key
  void cargarLista()
}
function limpiarFiltros() {
  filtroMotor.value = ''
  busqueda.value = ''
  kpiActivo.value = ''
  cambiarVista('pendientes')
}

let qTimer: ReturnType<typeof setTimeout> | null = null
watch(busqueda, () => {
  if (qTimer) clearTimeout(qTimer)
  qTimer = setTimeout(() => void cargarLista(), 450)
})

const CAT_LABEL: Record<string, string> = {
  ACCIONABLE: 'Te toca actuar',
  BLOQUEADO: 'Bloqueado',
  OBSERVADO: 'Observado',
  POR_INICIAR: 'Por iniciar',
  SEGUIMIENTO: 'En seguimiento',
  CERRADO: 'Cerrado',
  RECHAZADO: 'Rechazado'
}
function etiquetaCategoria(c?: string | null) { return c ? CAT_LABEL[c] || c : '—' }
function catClase(c?: string | null) { return c ? 'cat-' + c.toLowerCase() : '' }

const NIVEL_LABEL: Record<string, string> = {
  evaluacion: 'Evaluación', determinacion: 'Determinación', autorizacion: 'Autorización',
  almacen: 'Almacén', despacho: 'Despacho', entrega: 'Entrega', cierre: 'Cierre',
  validacion: 'Validación', viceministro: 'Viceministro', dgpr: 'DGPR', revision: 'Revisión',
  suministro: 'Suministro', descargo: 'Descargo', conformacion: 'Conformación',
  requerimiento: 'Requerimiento', factibilidad: 'Factibilidad'
}
function etiquetaNivel(n: string) { return NIVEL_LABEL[n] || n }

const FALTANTES: Record<string, string> = {
  checklist_instancia_1: 'checklist de instancia 1',
  calculo_operativo: 'cálculo operativo (kits)',
  orden_despacho: 'orden de despacho / PECOSA',
  despacho_registrado: 'despacho de la PECOSA',
  acta_recepcion: 'acta de recepción',
  pecosa_creada: 'PECOSA de rehabilitación',
  carpeta_descargo: 'carpeta de descargo',
  necesidades_persistidas: 'necesidades persistidas',
  requerimiento_umee: 'requerimiento UMEE',
  factibilidad_umee: 'factibilidad UMEE'
}

function motorCorto(m: string) {
  if (m === 'AYUDA_HUMANITARIA') return 'AH'
  if (m === 'RESPUESTA_INMEDIATA') return 'RI'
  if (m === 'REHABILITACION_INSUMOS') return 'REHAB'
  return m || '—'
}
function motorClase(m: string) { return 'motor-' + motorCorto(m).toLowerCase() }
function etiquetaMotor(m: string) {
  if (m === 'AYUDA_HUMANITARIA') return 'Ayuda Humanitaria'
  if (m === 'RESPUESTA_INMEDIATA') return 'Respuesta Inmediata (UMEE)'
  if (m === 'REHABILITACION_INSUMOS') return 'Rehabilitación e insumos'
  return m || '—'
}

function diasClase(d?: number | null) {
  const v = d ?? 0
  if (v > 7) return 'dias-rojo'
  if (v >= 3) return 'dias-ambar'
  return 'dias-gris'
}

function fechaHora(v: any): string {
  if (!v) return '—'
  const date = new Date(String(v))
  if (isNaN(date.getTime())) return String(v)
  return date.toLocaleString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function rutaAccion(p: ProcesoBandeja): string {
  if (p.motor === 'AYUDA_HUMANITARIA') return '/sinagersat/ayuda-humanitaria'
  if (p.motor === 'RESPUESTA_INMEDIATA') return '/sinagersat/umee'
  if (p.motor === 'REHABILITACION_INSUMOS') return '/sinagersat/rehabilitacion'
  return '/sinagersat/proceso/' + p.idSolicitud
}

function destinoCta(p: ProcesoBandeja): string {
  if (p.motor === 'AYUDA_HUMANITARIA') return 'Ayuda humanitaria'
  if (p.motor === 'RESPUESTA_INMEDIATA') return 'UMEE / Respuesta inmediata'
  if (p.motor === 'REHABILITACION_INSUMOS') return 'Rehabilitación e insumos'
  return 'Detalle del proceso'
}

function textoCta(p: ProcesoBandeja): string {
  if (p.categoria === 'OBSERVADO') return 'Ir a corregir'
  if (p.categoria === 'BLOQUEADO') return 'Ver qué falta'
  if (p.categoria === 'POR_INICIAR') return 'Ir a iniciar'
  if (p.categoria === 'ACCIONABLE') return 'Tomar acción'
  return 'Ver expediente'
}

function irATomarAccion(p: ProcesoBandeja) {
  router.push(rutaAccion(p))
}

const pendientesVisibles = computed(() =>
  lista.value.filter((p) => ['ACCIONABLE', 'BLOQUEADO', 'OBSERVADO', 'POR_INICIAR'].includes(String(p.categoria || '')))
)

const alcanceTexto = computed(() => {
  const rolNum = rolEfectivo.value
  const t = panelData.value?.alcance?.tipo
  if (t === 'municipio' || [8].includes(rolNum)) return auth.municipioNombre ? 'Municipio: ' + auth.municipioNombre : 'Tu municipio'
  if (t === 'departamento' || [5, 9, 14].includes(rolNum)) return auth.departamentoNombre ? 'Departamento: ' + auth.departamentoNombre : 'Tu departamento'
  return 'Nacional'
})

async function cargarPanel() {
  cargando.value = true
  error.value = ''
  try {
    panelData.value = await procesosService.panel()
  } catch (e: any) {
    error.value = e?.response?.data?.detail || 'No se pudo cargar el panel.'
  } finally {
    cargando.value = false
  }
}

async function cargarLista() {
  cargandoLista.value = true
  try {
    const r = await procesosService.listar({
      vista: vista.value,
      motor: filtroMotor.value || undefined,
      q: busqueda.value.trim() || undefined,
      todos: true
    })
    lista.value = r.rows
    total.value = r.total
  } catch (e: any) {
    error.value = e?.response?.data?.detail || 'No se pudo cargar la lista.'
    lista.value = []
    total.value = 0
  } finally {
    cargandoLista.value = false
  }
}

async function recargarTodo(mostrarMensaje = false) {
  mensaje.value = ''
  await Promise.all([cargarPanel(), cargarLista()])
  ultimaActualizacion.value = new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
  await actualizarBandejaConteo(rolEfectivo.value)
  marcarBandejaVista(rolEfectivo.value)
  if (mostrarMensaje) {
    mensaje.value = 'Bandeja actualizada.'
    setTimeout(() => { if (mensaje.value === 'Bandeja actualizada.') mensaje.value = '' }, 2200)
  }
}

function marcarComoVisto() {
  // Marca todas las novedades pendientes del rol (no solo la vista/filtrada actual).
  marcarBandejaVista(rolEfectivo.value)
  mensaje.value = 'Novedades marcadas como vistas.'
  setTimeout(() => { if (mensaje.value === 'Novedades marcadas como vistas.') mensaje.value = '' }, 2200)
}

function abrirEvento(ev: ProcesoPanelEvento) {
  router.push('/sinagersat/rida/evento/' + ev.idEventoRida)
}

onMounted(() => {
  void recargarTodo()
  const interval = setInterval(() => {
    if (document.visibilityState === 'visible') void recargarTodo()
  }, 60000)
  onUnmounted(() => clearInterval(interval))
})
</script>
<style scoped>
.rida-page { display: flex; flex-direction: column; gap: 16px; width: 100%; }
.page-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
.page-head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.page-eyebrow { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: var(--rida); }
.page-title { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: var(--gray-900); margin: 2px 0; }
.page-subtitle { font-size: 13px; color: var(--gray-500); margin: 0; max-width: 72ch; }
.rol-chip { padding: 4px 12px; border-radius: 999px; background: var(--rida-light); color: var(--rida-dark); border: 1px solid #BAE6FD; font-size: 12px; font-weight: 700; }
.scope-chip { font-size: 12px; color: var(--gray-500); }
.rida-toast { border: 1px solid #BBF7D0; background: #F0FDF4; color: #15803D; border-radius: var(--radius-md); padding: 10px 14px; font-size: 13px; }
.rida-alert { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; border-radius: var(--radius-md); padding: 10px 14px; font-size: 13px; }
.bn-panel { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); padding: 16px 18px; }
.bn-panel--hero { border-left: 4px solid var(--rida-accent); }
.bn-hero-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 14px; flex-wrap: wrap; }
.bn-hero-copy { margin: 4px 0 0; font-size: 12.5px; color: var(--gray-500); }
.bn-sec-titulo { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.bn-sec-titulo h2 { margin: 0; font-size: 13px; font-weight: 800; color: var(--gray-800); text-transform: uppercase; letter-spacing: 0.05em; }
.bn-meta { font-size: 11.5px; color: var(--gray-500); }
.bn-kpis { display: flex; gap: 8px; flex-wrap: wrap; }
.bn-kpi { background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 999px; padding: 8px 12px; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; transition: all 0.15s; }
.bn-kpi:hover { border-color: var(--rida); }
.bn-kpi.active { background: var(--rida-light); border-color: var(--rida); }
.bn-kpi strong { font-size: 14px; font-weight: 800; color: var(--gray-800); line-height: 1; min-width: 14px; text-align: center; }
.bn-kpi span { font-size: 11px; font-weight: 700; color: var(--gray-600); }
.bn-kpi--ok strong { color: #15803D; }
.bn-kpi--bad strong { color: #B91C1C; }
.bn-kpi--warn strong { color: #B45309; }
.bn-kpi--info strong { color: #1D4ED8; }
.vista-tabs { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 14px; border-bottom: 1px solid var(--gray-100); padding-bottom: 10px; }
.vista-tab { padding: 7px 14px; border: none; background: transparent; border-radius: 999px; font-size: 12.5px; font-weight: 700; color: var(--gray-500); cursor: pointer; transition: all 0.15s; display: inline-flex; align-items: center; gap: 8px; }
.vista-tab:hover { background: var(--gray-50); color: var(--gray-700); }
.vista-tab.active { background: var(--rida-light); color: var(--rida-dark); }
.vista-tab-count { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #dc2626; color: #fff; font-size: 10px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
.bn-filtros-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.bn-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.bn-chip { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--gray-200); background: var(--white); color: var(--gray-600); font-size: 11.5px; font-weight: 600; cursor: pointer; transition: all 0.15s; }
.bn-chip:hover { border-color: var(--rida); color: var(--rida); }
.bn-chip.active { background: var(--rida-light); border-color: var(--rida); color: var(--rida-dark); }
.bn-search { flex: 1; min-width: 240px; position: relative; }
.bn-search .fb-label { display:block; font-size:10px; font-weight:700; color: var(--gray-500); text-transform:uppercase; letter-spacing:.4px; margin-bottom:4px; }
.bn-search .fb-wrap { position: relative; display:flex; align-items:center; }
.bn-search .fb-icon { position: absolute; left: 11px; color: var(--gray-400); pointer-events: none; }
.bn-search .fb-input { width: 100%; padding: 8px 12px 8px 34px; border: 1px solid var(--gray-200); border-radius: var(--radius); font-size: 13px; }
.bn-search .fb-input:focus { outline: none; border-color: var(--rida); box-shadow: 0 0 0 3px var(--rida-light); }
.bn-btn-limpiar { background: transparent; border: 1px solid var(--gray-200); color: var(--gray-600); border-radius: var(--radius-md); cursor: pointer; }
.bn-count { margin-left: auto; font-size: 12px; font-weight: 700; color: var(--gray-500); background: var(--gray-100); padding: 5px 12px; border-radius: 999px; white-space: nowrap; }
.proc-list { display: flex; flex-direction: column; gap: 10px; }
.proc-card { border: 1px solid var(--gray-200); border-left: 4px solid var(--gray-300); border-radius: var(--radius-md); padding: 14px 16px; display: grid; grid-template-columns: minmax(0, 1fr) 220px; gap: 16px; align-items: start; background: #fff; }
.proc--accionable { border-left-color: #15803D; background: linear-gradient(90deg, #f0fdf4 0, #ffffff 140px); }
.proc--bloqueado { border-left-color: #B91C1C; background: linear-gradient(90deg, #fef2f2 0, #ffffff 140px); }
.proc--observado { border-left-color: #B45309; background: linear-gradient(90deg, #fffbeb 0, #ffffff 140px); }
.proc--por_iniciar { border-left-color: #1D4ED8; background: linear-gradient(90deg, #eff6ff 0, #ffffff 140px); }
.proc--seguimiento { border-left-color: #94a3b8; }
.proc-main { min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.proc-top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; flex-wrap: wrap; }
.proc-identidad { display: flex; gap: 10px; align-items: flex-start; min-width: 0; }
.proc-motor { font-size: 10px; font-weight: 800; letter-spacing: 0.05em; padding: 5px 9px; border-radius: 6px; background: var(--gray-100); color: var(--gray-600); flex-shrink: 0; }
.proc-motor.motor-ah { background: #EFF6FF; color: #1D4ED8; }
.proc-motor.motor-ri { background: #FEF3C7; color: #B45309; }
.proc-motor.motor-rehab { background: #DCFCE7; color: #15803D; }
.proc-titulo { min-width: 0; }
.proc-titulo-linea { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; font-size: 14px; color: var(--gray-800); }
.proc-codigo { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; color: var(--gray-500); }
.proc-sub { display: block; font-size: 12px; color: var(--gray-500); margin-top: 2px; }
.proc-badges { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.proc-cat { font-size: 10.5px; font-weight: 800; padding: 4px 10px; border-radius: 999px; white-space: nowrap; }
.cat-accionable { background: #DCFCE7; color: #15803D; }
.cat-bloqueado { background: #FEE2E2; color: #B91C1C; }
.cat-observado { background: #FEF3C7; color: #92400E; }
.cat-por_iniciar { background: #DBEAFE; color: #1D4ED8; }
.cat-seguimiento { background: var(--gray-100); color: var(--gray-600); }
.cat-cerrado, .cat-rechazado { background: var(--gray-100); color: var(--gray-500); }
.proc-dias { font-size: 10.5px; font-weight: 800; padding: 4px 8px; border-radius: 999px; }
.proc-dias.dias-rojo { background: #FEE2E2; color: #B91C1C; }
.proc-dias.dias-ambar { background: #FEF3C7; color: #92400E; }
.proc-dias.dias-gris { background: var(--gray-100); color: var(--gray-500); }
.proc-contexto { display: flex; gap: 8px; flex-wrap: wrap; }
.proc-tag { font-size: 11px; color: var(--gray-600); background: #f8fafc; border: 1px solid var(--gray-100); padding: 4px 9px; border-radius: 999px; }
.proc-accion { display: flex; align-items: flex-start; gap: 7px; font-size: 12.5px; color: #1D4ED8; background: #EFF6FF; padding: 8px 10px; border-radius: 8px; }
.proc-accion svg { flex-shrink: 0; margin-top: 2px; }
.proc-faltante { display: flex; align-items: flex-start; gap: 7px; font-size: 12.5px; color: #B91C1C; background: #FEF2F2; padding: 8px 10px; border-radius: 8px; }
.proc-faltante svg { flex-shrink: 0; margin-top: 2px; }
.proc-cta { display: flex; flex-direction: column; gap: 8px; align-items: stretch; justify-content: center; padding-left: 16px; border-left: 1px solid var(--gray-100); }
.proc-btn-principal { width: 100%; justify-content: center; }
.proc-destino { font-size: 11px; color: var(--gray-500); text-align: center; line-height: 1.4; }
.bn-collapse-head { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; border: none; background: transparent; padding: 0; cursor: pointer; text-align: left; }
.bn-chevron { color: var(--gray-400); transition: transform .15s ease; flex-shrink: 0; }
.bn-chevron.open { transform: rotate(180deg); }
.ev-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; margin-top: 14px; }
.ev-card { border: 1px solid var(--gray-200); border-radius: var(--radius-md); padding: 12px 14px; cursor: pointer; transition: all 0.15s; display: flex; flex-direction: column; gap: 6px; }
.ev-card:hover { border-color: var(--rida); box-shadow: var(--shadow-sm); }
.ev-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.ev-codigo { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; font-size: 12.5px; color: var(--gray-800); }
.ev-badge { font-size: 10px; font-weight: 800; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
.ev-badge.is-ok { background: #DCFCE7; color: #15803D; }
.ev-badge.is-warn { background: #FEF3C7; color: #92400E; }
.ev-sub { font-size: 12px; color: var(--gray-500); }
.ev-counts { display: flex; gap: 10px; flex-wrap: wrap; font-size: 11px; color: var(--gray-500); }
.ev-c b { font-weight: 800; }
.ev-c.is-pend b { color: #B91C1C; }
.ev-c.is-bloq b { color: #B45309; }
.bn-empty { padding: 26px; text-align: center; color: var(--gray-500); font-size: 13px; background: var(--gray-50); border-radius: var(--radius-md); }
.bn-empty strong { display: block; color: var(--gray-700); margin-bottom: 4px; }
.bn-vacio { padding: 26px; text-align: center; color: var(--gray-500); font-size: 13px; background: var(--gray-50); border-radius: var(--radius-md); border: 1px solid var(--gray-200); }
.bn-vacio strong { display: block; color: var(--gray-700); margin-bottom: 4px; }
.btn { border: none; border-radius: var(--radius-md, 8px); cursor: pointer; font-weight: 700; padding: 8px 14px; font-size: 12.5px; transition: all 0.15s; display: inline-flex; align-items: center; gap: 8px; }
.btn-primary { background: var(--rida, #2980B9); color: #fff; }
.btn-primary:hover { filter: brightness(0.96); }
.btn-ghost { background: transparent; border: 1px solid var(--gray-200); color: var(--gray-600); }
.btn-ghost:hover { color: var(--rida); border-color: var(--rida); }
.btn-sm { padding: 6px 12px; font-size: 11.5px; }
.btn:disabled { opacity: 0.6; cursor: wait; }
@media (max-width: 980px) {
  .proc-card { grid-template-columns: 1fr; }
  .proc-cta { padding-left: 0; border-left: none; border-top: 1px solid var(--gray-100); padding-top: 12px; align-items: flex-start; }
  .proc-btn-principal { width: auto; }
  .proc-destino { text-align: left; }
}
</style>
