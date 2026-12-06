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
        <button type="button" class="btn btn-ghost" @click="actualizar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
          Actualizar
        </button>
      </div>
    </div>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>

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

      <div v-else class="rida-lista">
        <article v-for="e in filtrados" :key="e.idEdan" class="rida-card" :class="{ busy: store.guardando }">
          <div class="rida-card-main">
            <div class="rida-card-identidad">
              <div class="rida-card-topline">
                <strong class="rida-codigo">{{ e.codigoEdan || `EDAN #${e.idEdan}` }}</strong>
                <span v-if="e.idEventoRida" class="rida-rida-badge">RIDA #{{ e.idEventoRida }}</span>
                <span class="rida-estado-chip" :class="estadoDe(e)">{{ estadoDe(e) === 'habilitado' ? 'Habilitado' : estadoDe(e) === 'atendido' ? 'Atendido' : estadoDe(e) === 'cerrado' ? 'Cerrado' : 'Sin habilitar' }}</span>
              </div>
              <div class="rida-card-meta">
                <span class="rida-meta-item">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                  {{ e.municipioNombre || '—' }}
                </span>
                <span class="rida-meta-sep">·</span>
                <span class="rida-meta-item">{{ e.tipoEventoNombre || '—' }}</span>
                <span v-if="e.fechaHabilitacion" class="rida-meta-sep">·</span>
                <span v-if="e.fechaHabilitacion" class="rida-meta-item rida-meta-fecha">Habilitado {{ fecha(e.fechaHabilitacion) }}</span>
              </div>
            </div>

            <div class="rida-card-modalidades">
              <p class="rida-block-label">Modalidades</p>
              <template v-if="e.idEventoRida">
                <div v-if="(modalidadesPorEvento.get(e.idEventoRida) || []).length" class="rida-mod-list">
                  <span
                    v-for="mod in (modalidadesPorEvento.get(e.idEventoRida) || [])"
                    :key="mod.key"
                    class="rida-mod-chip"
                    :class="'is-' + mod.tono"
                  >{{ mod.label }}</span>
                </div>
                <span v-else class="rida-muted">Sin expedientes</span>
              </template>
              <span v-else class="rida-muted">Aún no habilitado</span>
            </div>

            <div class="rida-card-afectacion">
              <p class="rida-block-label">Afectación</p>
              <template v-if="e.idEventoRida && conteos.get(e.idEventoRida)">
                <div class="rida-stats">
                  <div class="rida-stat">
                    <span class="rida-stat-num">{{ conteos.get(e.idEventoRida)?.numLocalidades ?? 0 }}</span>
                    <span class="rida-stat-lbl">Localidades</span>
                  </div>
                  <div class="rida-stat">
                    <span class="rida-stat-num">{{ conteos.get(e.idEventoRida)?.nFamilias ?? 0 }}</span>
                    <span class="rida-stat-lbl">Familias</span>
                  </div>
                  <div class="rida-stat">
                    <span class="rida-stat-num">{{ conteos.get(e.idEventoRida)?.nIntegrantes ?? 0 }}</span>
                    <span class="rida-stat-lbl">Integrantes</span>
                  </div>
                  <div class="rida-stat">
                    <span class="rida-stat-num">{{ conteos.get(e.idEventoRida)?.nNecesidades ?? 0 }}</span>
                    <span class="rida-stat-lbl">Necesidades</span>
                  </div>
                </div>
              </template>
              <span v-else class="rida-muted">—</span>
            </div>
          </div>

          <div class="rida-card-accion">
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
                v-if="!conDatos(e)"
                :disabled="store.guardando || deshabilitandoId === e.idEventoRida"
                :title="`Deshabilitar RIDA #${e.idEventoRida}`"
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
        </article>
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useRidaEventosStore } from '../stores/ridaEventos'
import { ridaEventosService } from '../api/ridaEventos'
import { procesosService } from '../api/procesos'
import { mergeScopeParams } from '../utils/scope'
import type { RidaEdanAprobado, RidaEventosFiltro } from '../types/rida'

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
 * Conteo de datos por RIDA (localidades/familias/integrantes/necesidades) de
 * `GET /rida/eventos?todos=true`. Si la petición falla queda vacío y el
 * botón se queda habilitado: el backend es el que rechaza el 400 final.
 */
const conteos = ref<Map<number, { numLocalidades: number; nFamilias: number; nIntegrantes: number; nNecesidades: number }>>(new Map())

type ModChip = { key: string; label: string; tono: 'ah' | 'umee' | 'rehab' }
/** Modalidades con expediente por RIDA (derivadas de /rida/procesos). */
const modalidadesPorEvento = ref<Map<number, ModChip[]>>(new Map())

function normalizarModalidad(row: any): ModChip | null {
  const motor = String(row?.motor || row?.codigoMotor || '').toUpperCase()
  const id = Number(row?.idModalidad ?? row?.id_modalidad)
  if (motor.includes('AYUDA_HUMANITARIA') || id === 1) return { key: 'AH', label: 'Ayuda humanitaria', tono: 'ah' }
  if (motor.includes('RESPUESTA_INMEDIATA') || id === 2) return { key: 'RI', label: 'Respuesta rápida (UMEE)', tono: 'umee' }
  if (motor.includes('REHABILITACION') || id === 3) return { key: 'REHAB', label: 'Rehabilitación e insumos', tono: 'rehab' }
  const nombre = String(row?.nombreModalidad || row?.nombreMotor || '').trim()
  if (!nombre) return null
  return { key: nombre, label: nombre, tono: 'ah' }
}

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
    const m = new Map<number, { numLocalidades: number; nFamilias: number; nIntegrantes: number; nNecesidades: number }>()
    for (const ev of lista) {
      if (ev.idEventoRida) {
        m.set(ev.idEventoRida, {
          numLocalidades: Number((ev as any).numLocalidades) || 0,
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

async function cargarModalidades() {
  try {
    const res = await procesosService.listar({ limit: 200 } as any)
    const rows = Array.isArray((res as any)?.rows) ? (res as any).rows : Array.isArray(res) ? (res as any) : []
    const m = new Map<number, ModChip[]>()
    for (const row of rows) {
      const idEv = Number((row as any).idEventoRida ?? (row as any).id_evento_rida)
      if (!Number.isFinite(idEv) || idEv <= 0) continue
      const chip = normalizarModalidad(row)
      if (!chip) continue
      const list = m.get(idEv) || []
      if (!list.some((x) => x.key === chip.key)) list.push(chip)
      m.set(idEv, list)
    }
    const orden: Record<string, number> = { AH: 1, RI: 2, REHAB: 3 }
    for (const [k, list] of m.entries()) {
      list.sort((a, b) => (orden[a.key] || 99) - (orden[b.key] || 99))
      m.set(k, list)
    }
    modalidadesPorEvento.value = m
  } catch {
    /* Sin modalidades: se muestra "Sin expedientes". */
  }
}

function actualizar() {
  store.cargarEdanAprobados()
  cargarConteos()
  cargarModalidades()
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

/* Lista tipo tarjeta */
.rida-lista { display: flex; flex-direction: column; gap: 12px; }
.rida-card {
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 18px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 14px;
  box-shadow: 0 1px 2px rgba(15,23,42,.04);
}
.rida-card.busy { opacity: .7; }
.rida-card-main {
  flex: 1;
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(220px, 1.1fr) minmax(220px, 1fr) minmax(280px, 1.2fr);
  gap: 16px;
  align-items: start;
}
.rida-card-identidad { min-width: 0; }
.rida-card-topline { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.rida-rida-badge {
  display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
  font-size: 10px; font-weight: 800; background: #EFF6FF; color: #1D4ED8; border: 1px solid #BFDBFE;
}
.rida-estado-chip {
  display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
  font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .02em;
  background: #F3F4F6; color: #6B7280; border: 1px solid #E5E7EB;
}
.rida-estado-chip.habilitado { background: #ECFDF5; color: #166534; border-color: #BBF7D0; }
.rida-estado-chip.atendido { background: #EFF6FF; color: #1D4ED8; border-color: #BFDBFE; }
.rida-estado-chip.cerrado { background: #F5F3FF; color: #6D28D9; border-color: #DDD6FE; }
.rida-estado-chip.disponible { background: #FFFBEB; color: #92400E; border-color: #FDE68A; }
.rida-card-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12.5px; color: var(--gray-600); }
.rida-meta-item { display: inline-flex; align-items: center; gap: 5px; }
.rida-meta-sep { color: var(--gray-300); }
.rida-meta-fecha { color: var(--gray-500); }

.rida-block-label { margin: 0 0 8px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .05em; color: var(--gray-400); }

/* Modalidades por RIDA */
.rida-modalidades { min-width: 0; }
.rida-mod-list { display: flex; flex-wrap: wrap; gap: 6px; }
.rida-mod-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  border: 1px solid transparent;
  white-space: nowrap;
}
.rida-mod-chip.is-ah { background: #ECFDF5; color: #0F766E; border-color: #A7F3D0; }
.rida-mod-chip.is-umee { background: #FEF2F2; color: #C8102E; border-color: #FECACA; }
.rida-mod-chip.is-rehab { background: #FFFBEB; color: #B45309; border-color: #FDE68A; }
.rida-muted { color: var(--gray-400); font-size: 12px; }

/* Afectación */
.rida-afectacion { min-width: 0; }
.rida-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.rida-stat { background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 10px; padding: 8px 10px; min-width: 0; }
.rida-stat-num { display: block; font-size: 18px; line-height: 1.1; font-weight: 800; color: var(--gray-800); }
.rida-stat-lbl { display: block; margin-top: 3px; font-size: 10px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .03em; }

.rida-card-accion { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; justify-content: center; flex-shrink: 0; min-width: 120px; }

@media (max-width: 1200px) {
  .rida-card-main { grid-template-columns: 1fr; gap: 12px; }
  .rida-card { flex-direction: column; }
  .rida-card-accion { flex-direction: row; align-items: center; justify-content: flex-start; }
}
@media (max-width: 700px) {
  .rida-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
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
