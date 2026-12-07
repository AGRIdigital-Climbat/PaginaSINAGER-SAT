<template>
  <div class="rida-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Gestión de RIDA habilitados</h1>
        <p class="page-subtitle">
          Revisa los EDAN aprobados que originan un RIDA, habilítalos para crear su registro y accede a cada uno para gestionar sus modalidades.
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
      <div class="filtros-card">
        <div class="filtros-row">
          <div class="filtro-group filtro-buscador">
            <label>B?squeda r?pida</label>
            <div class="fb-wrap">
              <input v-model="busqueda" type="text" class="input" placeholder="Dpto, provincia, municipio, c?digo EDAN..." autocomplete="off"
                @focus="qAbierto = true; cargarGeo()" @blur="qAbierto = false" @input="qAbierto = true; qActIdx = -1" @keydown="tecladoRapido" />
              <ul v-if="qAbierto && sugerencias.length" class="fb-sug">
                <li v-for="(s, i) in sugerencias" :key="s.cat + '|' + s.val" :class="{ 'fb-act': i === qActIdx }" @mousedown.prevent="elegirSugg(s)" @mouseenter="qActIdx = i">
                  <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                  <span class="fb-txt"><template v-for="(p, pi) in partesRapida(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template><i v-if="s.sub" class="fb-sub">{{ s.sub }}</i></span>
                </li>
              </ul>
            </div>
          </div>
          <template v-if="!isLockedGeo">
            <div class="filtro-group">
              <label>Departamento</label>
              <select v-model="filtroDepto" @change="onDeptoChange" class="input">
                <option :value="null">Todos</option>
                <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
              </select>
            </div>
            <div class="filtro-group">
              <label>Provincia</label>
              <select v-model="filtroProv" @change="onProvChange" class="input" :disabled="!filtroDepto">
                <option :value="null">Todas</option>
                <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
              </select>
            </div>
            <div class="filtro-group">
              <label>Municipio</label>
              <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
                <option :value="null">Todos</option>
                <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
              </select>
            </div>
          </template>
          <template v-else-if="alcanceGeo === 'departamento'">
            <div class="filtro-group">
              <label>Departamento</label>
              <select v-model="filtroDepto" class="input" disabled>
                <option :value="auth.idDepartamento">{{ auth.departamentoNombre ?? '' }}</option>
              </select>
            </div>
            <div class="filtro-group">
              <label>Provincia</label>
              <select v-model="filtroProv" @change="onProvChange" class="input">
                <option :value="null">Todas</option>
                <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
              </select>
            </div>
            <div class="filtro-group">
              <label>Municipio</label>
              <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
                <option :value="null">Todos</option>
                <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
              </select>
            </div>
          </template>
          <div class="filtro-group" v-else>
            <label>Municipio</label>
            <input type="text" class="input" :value="auth.municipioNombre ?? ''" disabled />
          </div>

          <div class="filtro-group">
            <label>Desde</label>
            <input type="date" v-model="filtroDesde" @change="onFechasChange" class="input" />
          </div>
          <div class="filtro-group">
            <label>Hasta</label>
            <input type="date" v-model="filtroHasta" @change="onFechasChange" class="input" />
          </div>

          <div class="filtros-actions">
            <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros" title="Limpiar filtros">Limpiar</button>
          </div>
        </div>

        <div class="re-segs-row">
          <label class="re-segs-label">Estado del RIDA</label>
          <div class="re-segs">
            <button
              v-for="sg in segmentos"
              :key="sg.key"
              type="button"
              class="re-seg"
              :class="[{ active: filtroEstado === sg.key }, 'is-' + sg.key]"
              @click="filtroEstado = sg.key"
            >{{ sg.label }} <em>{{ sg.count }}</em></button>
          </div>
        </div>
      </div>

      <div class="toolbar">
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
        <article v-for="e in filtrados" :key="e.idEdan" class="rida-card" :class="['is-' + estadoDe(e), { busy: store.guardando }]">
          <div class="rida-card-main">
            <div class="rida-card-identidad">
              <div class="rida-card-topline">
                <strong class="rida-codigo">{{ e.codigoEdan || `EDAN #${e.idEdan}` }}</strong>
                <span v-if="e.idEventoRida" class="rida-rida-badge">RIDA #{{ e.idEventoRida }}</span>
                <span class="rida-estado-chip" :class="estadoDe(e)">
                  <span class="rida-pill-dot"></span>
                  {{ estadoDe(e) === 'habilitado' ? 'Habilitado' : estadoDe(e) === 'atendido' ? 'Atendido' : estadoDe(e) === 'cerrado' ? 'Cerrado' : 'Sin habilitar' }}
                </span>
              </div>
              <div class="rida-card-meta">
                <span class="rida-meta-item">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                  {{ e.municipioNombre || '—' }}
                </span>
                <span class="rida-meta-sep">·</span>
                <span class="rida-meta-item">{{ e.tipoEventoNombre || '—' }}</span>
                <span class="rida-meta-sep">·</span>
                <span class="rida-meta-item rida-meta-fecha">Fecha evento: {{ e.fechaEvento ? fecha(e.fechaEvento) : '—' }}</span>
                <span v-if="e.fechaHabilitacion" class="rida-meta-sep">·</span>
                <span v-if="e.fechaHabilitacion" class="rida-meta-item rida-meta-fecha">Habilitado {{ fecha(e.fechaHabilitacion) }}</span>
              </div>
            </div>

            <div class="rida-card-panels">
              <div class="rida-panel rida-panel--mods">
                <div class="rida-panel-head">
                  <span class="rida-panel-title">Modalidades / expedientes</span>
                  <span class="rida-panel-count" v-if="e.idEventoRida">{{ (modalidadesPorEvento.get(e.idEventoRida) || []).length }}</span>
                </div>
                <template v-if="e.idEventoRida">
                  <div v-if="(modalidadesPorEvento.get(e.idEventoRida) || []).length" class="rida-mod-list">
                    <template v-for="mod in (modalidadesPorEvento.get(e.idEventoRida) || [])" :key="mod.key">
                      <router-link
                        v-if="urlExpediente(e, mod)"
                        :to="urlExpediente(e, mod)!"
                        class="rida-mod-chip"
                        :class="'is-' + mod.tono"
                        :title="'Abrir expediente de ' + mod.label + (mod.estado ? ' (' + mod.estado + ')' : '')"
                      >
                        <span class="rida-mod-name">{{ mod.label }}</span>
                        <i v-if="mod.estado" class="rida-mod-estado">{{ mod.estado }}</i>
                        <svg class="rida-mod-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
                      </router-link>
                      <span v-else class="rida-mod-chip is-off" :class="'is-' + mod.tono">
                        <span class="rida-mod-name">{{ mod.label }}</span>
                      </span>
                    </template>
                  </div>
                  <p v-else class="rida-mod-empty">Sin expedientes creados todavía.</p>
                </template>
                <p v-else class="rida-mod-empty">Habilita el RIDA para crear modalidades.</p>
              </div>

              <div class="rida-panel rida-panel--afect">
                <div class="rida-panel-head"><span class="rida-panel-title">Afectación (RIDA)</span></div>
                <template v-if="e.idEventoRida && conteos.get(e.idEventoRida)">
                  <div class="rida-afectacion">
                    <div class="rida-af-item"><strong>{{ conteos.get(e.idEventoRida)?.numLocalidades ?? 0 }}</strong><span>Localidades</span></div>
                    <div class="rida-af-item"><strong>{{ conteos.get(e.idEventoRida)?.nFamilias ?? 0 }}</strong><span>Familias</span></div>
                    <div class="rida-af-item"><strong>{{ conteos.get(e.idEventoRida)?.nIntegrantes ?? 0 }}</strong><span>Integrantes</span></div>
                    <div class="rida-af-item"><strong>{{ conteos.get(e.idEventoRida)?.nNecesidades ?? 0 }}</strong><span>Necesidades</span></div>
                  </div>
                </template>
                <p v-else class="rida-mod-empty">Sin datos de afectación.</p>
              </div>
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
              Habilitar RIDA
            </button>
            <template v-else>
              <button
                type="button"
                class="btn btn-sm btn-success"
                :title="`Abrir RIDA #${e.idEventoRida}`"
                @click="abrir(e)"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                Abrir RIDA
              </button>
              <button
                type="button"
                class="btn btn-sm btn-danger-outline"
                v-if="!conDatos(e)"
                :disabled="store.guardando || deshabilitandoId === e.idEventoRida"
                :title="`Deshabilitar RIDA #${e.idEventoRida}`"
                @click="pedirDeshabilitar(e)"
              >
                <svg v-if="deshabilitandoId === e.idEventoRida" class="rida-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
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
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useRidaEventosStore } from '../stores/ridaEventos'
import { ridaEventosService } from '../api/ridaEventos'
import { procesosService } from '../api/procesos'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { rangoUltimoAnio } from '../utils/fechas'
import { mergeScopeParams } from '../utils/scope'
import type { RidaEdanAprobado, RidaEventosFiltro } from '../types/rida'

const router = useRouter()
const store = useRidaEventosStore()
const catalogos = useCatalogosStore()
const auth = useAuthStore()

const busqueda = ref('')
const filtroEstado = ref('todos')

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroDesde = ref(rangoUltimoAnio().desde)
const filtroHasta = ref(rangoUltimoAnio().hasta)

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

type ModChip = { key: string; label: string; tono: 'ah' | 'umee' | 'rehab'; idSolicitud: number | null; estado: string | null }
/** Modalidades con expediente por RIDA (derivadas de /rida/procesos). */
const modalidadesPorEvento = ref<Map<number, ModChip[]>>(new Map())

function normalizarModalidad(row: any): ModChip | null {
  const base = { idSolicitud: Number(row?.idSolicitud ?? row?.id_solicitud ?? 0) || null, estado: String(row?.estadoGlobal || row?.etapa || '') || null }
  const motor = String(row?.motor || row?.codigoMotor || '').toUpperCase()
  const id = Number(row?.idModalidad ?? row?.id_modalidad)
  if (motor.includes('AYUDA_HUMANITARIA') || id === 1) return { key: 'AH', label: 'Ayuda humanitaria', tono: 'ah', ...base }
  if (motor.includes('RESPUESTA_INMEDIATA') || id === 2) return { key: 'RI', label: 'Respuesta rápida (UMEE)', tono: 'umee', ...base }
  if (motor.includes('REHABILITACION') || id === 3) return { key: 'REHAB', label: 'Rehabilitación e insumos', tono: 'rehab', ...base }
  const nombre = String(row?.nombreModalidad || row?.nombreMotor || '').trim()
  if (!nombre) return null
  return { key: nombre, label: nombre, tono: 'ah', ...base }
}

/** Enlace directo al expediente de la modalidad dentro de este RIDA. */
function urlExpediente(ev: RidaEdanAprobado, mod: ModChip): string | null {
  const idEv = ev.idEventoRida
  if (!idEv || !mod.idSolicitud) return null
  if (mod.key === 'AH') return `/sinagersat/rida/evento/${idEv}/ayuda-humanitaria?solicitud=${mod.idSolicitud}`
  if (mod.key === 'RI') return `/sinagersat/umee/expediente/${mod.idSolicitud}`
  if (mod.key === 'REHAB') return `/sinagersat/rehabilitacion/${mod.idSolicitud}`
  return null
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

function filtrosGeo() {
  const p: any = { todos: true }
  if (alcanceGeo.value === 'nacional') {
    if (filtroDepto.value != null) p.idDepartamento = filtroDepto.value
    if (filtroProv.value != null) p.idProvincia = filtroProv.value
    if (filtroMun.value != null) p.idMunicipio = filtroMun.value
  } else if (alcanceGeo.value === 'departamento') {
    if (filtroProv.value != null) p.idProvincia = filtroProv.value
    if (filtroMun.value != null) p.idMunicipio = filtroMun.value
  }
  return p
}

async function cargarLista() {
  await store.cargarEdanAprobados(filtrosGeo())
}

function actualizar() {
  cargarLista()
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

function fechaEventoDe(e: RidaEdanAprobado): number | null {
  const f = String((e as any).fechaEvento || '').trim()
  if (!f) return null
  const t = new Date(f.length > 10 ? f : `${f}T00:00:00`).getTime()
  return Number.isNaN(t) ? null : t
}

function pasaFechas(e: RidaEdanAprobado): boolean {
  if (!filtroDesde.value && !filtroHasta.value) return true
  const t = fechaEventoDe(e)
  if (t == null) return false
  if (filtroDesde.value) {
    const d = new Date(`${filtroDesde.value}T00:00:00`).getTime()
    if (t < d) return false
  }
  if (filtroHasta.value) {
    const h = new Date(`${filtroHasta.value}T23:59:59`).getTime()
    if (t > h) return false
  }
  return true
}

/** Base: geográfico (backend) + fechas + búsqueda. */
const baseFiltrada = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return edanes.value.filter((e) => {
    if (!pasaFechas(e)) return false
    if (!q) return true
    return [e.codigoEdan, e.municipioNombre, e.tipoEventoNombre]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

/** Resumen general para la cabecera (respeta geo/fechas/búsqueda). */
const resumen = computed(() => {
  let hab = 0, aten = 0, cerr = 0, disp = 0
  for (const e of baseFiltrada.value) {
    const st = estadoDe(e)
    if (st === 'habilitado') hab++
    else if (st === 'atendido') aten++
    else if (st === 'cerrado') cerr++
    else disp++
  }
  let loc = 0, fam = 0, integ = 0, nec = 0
  const ids = new Set(baseFiltrada.value.map((e) => e.idEventoRida).filter((n): n is number => n != null))
  for (const [id, c] of conteos.value.entries()) {
    if (!ids.has(id)) continue
    loc += c.numLocalidades || 0; fam += c.nFamilias || 0; integ += c.nIntegrantes || 0; nec += c.nNecesidades || 0
  }
  return { hab, aten, cerr, disp, loc, fam, integ, nec, total: baseFiltrada.value.length }
})

/** Segmentos de filtro con conteo. */
const segmentos = computed(() => [
  { key: 'todos', label: 'Todos', count: resumen.value.total },
  { key: 'habilitado', label: 'Habilitados', count: resumen.value.hab },
  { key: 'atendido', label: 'Atendidos', count: resumen.value.aten },
  { key: 'cerrado', label: 'Cerrados', count: resumen.value.cerr },
  { key: 'disponible', label: 'Sin habilitar', count: resumen.value.disp }
])

const filtrados = computed(() => {
  if (filtroEstado.value === 'todos') return baseFiltrada.value
  return baseFiltrada.value.filter((e) => estadoDe(e) === filtroEstado.value)
})

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  await cargarLista()
}
async function onProvChange() {
  filtroMun.value = null
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (filtroProv.value && depto) await catalogos.fetchMunicipios(filtroProv.value, depto)
  await cargarLista()
}
async function onMunChange() {
  await cargarLista()
}
function onFechasChange() {
  // filtra localmente (sin recargar backend)
}


/* Búsqueda rápida (sugerencias geo) */
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() { if (todosMun.value.length || geoCargando) return; geoCargando = true; try { todosMun.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false } }
const todasProv = computed(() => { const m = new Map<number, any>(); for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(busqueda.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = alcanceGeo.value === 'municipio'; const esDepto = alcanceGeo.value === 'departamento'
  if (!esMunicipal) {
    if (!isLockedGeo.value) for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMun.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' ? '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
    for (const p of todasProv.value) { if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) }) }
  }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (isLockedGeo.value) return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null; await cargarLista()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id; await cargarLista()
}
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; busqueda.value = ''; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter' && qActIdx.value >= 0) { ev.preventDefault(); elegirSugg(sugerencias.value[qActIdx.value]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(busqueda.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

function limpiarFiltros() {
  busqueda.value = ''
  qAbierto.value = false
  filtroEstado.value = 'todos'
  filtroDepto.value = alcanceGeo.value === 'departamento' ? (auth.idDepartamento ?? null) : null
  filtroProv.value = null
  filtroMun.value = null
  filtroDesde.value = rangoUltimoAnio().desde
  filtroHasta.value = rangoUltimoAnio().hasta
  cargarLista()
}

/** Habilita RIDA: POST /rida/evento/{id_edan}/habilitar y abre el detalle. */
async function habilitar(e: RidaEdanAprobado) {
  const idEvento = await store.habilitarDesdeEdan(e.idEdan)
  if (idEvento) {
    await cargarLista()
    router.push({ name: 'rida-evento-detalle', params: { id: String(idEvento) } })
  } else {
    await cargarLista()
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
    await cargarLista()
  } else {
    // El backend rechazó (p. ej. tiene datos o está cerrado): recargamos
    // conteos y lista para que el botón refleje el estado real.
    await Promise.all([cargarLista(), cargarConteos()])
    const actualizado = store.edanAprobados.find((x) => x.idEdan === e.idEdan)
    if (actualizado) deshabEdan.value = actualizado
  }
}

/* ═══════ Reporte municipal (PDF por tipo de evento) ═══════ */

onMounted(async () => {
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    filtroDepto.value = auth.idDepartamento
    catalogos.fetchProvincias(auth.idDepartamento)
  } else {
    catalogos.fetchDepartamentos()
  }
  await Promise.all([cargarLista(), cargarConteos(), cargarModalidades()])
})
</script>

<style scoped>
.rida-page {
  display: flex;
  flex-direction: column;
  width: 100%;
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

/* Resumen */
.re-stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr)) minmax(260px, 1.6fr);
  gap: 12px;
  margin-bottom: 4px;
}
.re-stat-card {
  display: flex; align-items: center; gap: 12px;
  background: var(--white); border: 1px solid var(--gray-200);
  border-radius: 14px; padding: 14px 14px;
  box-shadow: 0 1px 2px rgba(15,23,42,.04);
}
.re-stat-ico {
  width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: #F1F5F9; color: #475569;
}
.re-stat-ico--total { background: #EFF6FF; color: #1D4ED8; }
.re-stat-ico .re-dot { width: 10px; height: 10px; border-radius: 999px; background: currentColor; display: block; }
.re-stat-ico.is-habilitado { background: #ECFDF5; color: #059669; }
.re-stat-ico.is-atendido { background: #EFF6FF; color: #2563EB; }
.re-stat-ico.is-cerrado { background: #F5F3FF; color: #7C3AED; }
.re-stat-ico.is-disponible { background: #FFFBEB; color: #D97706; }
.re-stat-n { display: block; font-size: 22px; line-height: 1.1; font-weight: 800; color: var(--gray-800); }
.re-stat-l { display: block; font-size: 11px; font-weight: 700; color: var(--gray-500); margin-top: 2px; text-transform: uppercase; letter-spacing: .03em; }
.re-stat-card--afect { flex-direction: column; align-items: flex-start; justify-content: center; gap: 8px; background: #F8FAFC; }
.re-afect-head { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 800; color: var(--gray-500); text-transform: uppercase; letter-spacing: .04em; }
.re-afect-head svg { color: #0F766E; }
.re-afect-nums { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12.5px; color: var(--gray-600); }
.re-afect-nums strong { color: var(--gray-800); font-weight: 800; margin-right: 2px; }

/* Segmentos de estado */
.re-segs-row { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--gray-100, #F3F4F6); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.re-segs-label { font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .04em; white-space: nowrap; }
.filtro-group--seg { flex: 1; min-width: 260px; }
.re-segs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
.re-seg {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px;
  border-radius: 999px; border: 1px solid var(--gray-200); background: var(--white);
  font-size: 11.5px; font-weight: 700; color: var(--gray-600); cursor: pointer;
}
.re-seg em { font-style: normal; font-weight: 800; background: var(--gray-100, #F3F4F6); border-radius: 999px; padding: 1px 7px; font-size: 10.5px; }
.re-seg:hover { border-color: var(--gray-300); }
.re-seg.active { background: #0F172A; border-color: #0F172A; color: #fff; }
.re-seg.active em { background: rgba(255,255,255,.18); color: #fff; }
.re-seg.is-habilitado.active { background: #065F46; border-color: #065F46; }
.re-seg.is-atendido.active { background: #1D4ED8; border-color: #1D4ED8; }
.re-seg.is-cerrado.active { background: #5B21B6; border-color: #5B21B6; }
.re-seg.is-disponible.active { background: #92400E; border-color: #92400E; }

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
.rida-card.is-habilitado { border-left: 4px solid #10B981; }
.rida-card.is-atendido { border-left: 4px solid #3B82F6; }
.rida-card.is-cerrado { border-left: 4px solid #8B5CF6; }
.rida-card.is-disponible { border-left: 4px solid #F59E0B; }
.rida-card-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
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
  gap: 8px;
  padding: 7px 10px;
  border-radius: 10px;
  font-size: 11.5px;
  font-weight: 700;
  border: 1px solid transparent;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  transition: filter .12s ease, transform .12s ease, box-shadow .12s ease;
}
.rida-mod-chip:hover:not(.is-off) { filter: brightness(0.97); transform: translateY(-1px); box-shadow: 0 2px 6px rgba(15,23,42,.06); }
.rida-mod-chip.is-off { cursor: default; opacity: .75; }
.rida-mod-chip.is-ah { background: #ECFDF5; color: #0F766E; border-color: #A7F3D0; }
.rida-mod-chip.is-umee { background: #FEF2F2; color: #C8102E; border-color: #FECACA; }
.rida-mod-chip.is-rehab { background: #FFFBEB; color: #B45309; border-color: #FDE68A; }
.rida-mod-name { line-height: 1.2; }
.rida-mod-estado { font-style: normal; font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: .03em; padding: 2px 6px; border-radius: 999px; background: rgba(255,255,255,.7); border: 1px solid currentColor; opacity: .85; }
.rida-mod-arrow { opacity: .65; flex-shrink: 0; }
.rida-mod-empty { margin: 0; font-size: 12.5px; color: var(--gray-400); }

@media (max-width: 1280px) { .re-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); } .re-stat-card--afect { grid-column: span 3; } }
@media (max-width: 700px) { .re-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } .re-stat-card--afect { grid-column: span 2; } }
.rida-muted { color: var(--gray-400); font-size: 12px; }

/* Paneles dentro de la tarjeta */
.rida-card-panels { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 14px; margin-top: 4px; }
.rida-panel { background: var(--gray-50, #F9FAFB); border: 1px solid var(--gray-100, #F3F4F6); border-radius: 12px; padding: 12px 14px; min-width: 0; }
.rida-panel-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.rida-panel-title { font-size: 10px; font-weight: 800; color: var(--gray-500); text-transform: uppercase; letter-spacing: .06em; }
.rida-panel-count { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: #E0E7FF; color: #3730A3; font-size: 10px; font-weight: 800; }

/* Afectacion */
.rida-afectacion { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; min-width: 0; }
.rida-af-item { background: var(--white); border: 1px solid var(--gray-200); border-radius: 10px; padding: 10px 10px; min-width: 0; text-align: center; }
.rida-af-item strong { display: block; font-size: 20px; line-height: 1.1; font-weight: 800; color: var(--gray-800); }
.rida-af-item span { display: block; margin-top: 3px; font-size: 10px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .03em; }

.rida-card-accion { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; justify-content: center; flex-shrink: 0; min-width: 140px; padding-left: 4px; }
.rida-pill-dot { width: 7px; height: 7px; border-radius: 999px; background: currentColor; display: inline-block; margin-right: 6px; vertical-align: middle; }

@media (max-width: 1200px) {
  .rida-card-panels { grid-template-columns: 1fr; }
  .rida-card { flex-direction: column; align-items: stretch; }
  .rida-card-accion { flex-direction: row; align-items: center; justify-content: flex-start; min-width: 0; padding-left: 0; }
}
@media (max-width: 700px) {
  .rida-afectacion { grid-template-columns: repeat(2, minmax(0, 1fr)); }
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
/* Búsqueda rápida */
.filtro-buscador { min-width: 240px; flex: 1; position: relative; }
.filtro-buscador--toolbar { max-width: 520px; }
.filtro-buscador--toolbar label { display: block; font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
.fb-wrap { position: relative; }
.fb-sug { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 40; background: #fff; border: 1px solid #d1d5db; border-radius: 8px; box-shadow: 0 8px 18px rgba(15,23,42,.12); max-height: 280px; overflow-y: auto; list-style: none; margin: 0; padding: 4px 0; }
.fb-sug li { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; font-size: 13px; }
.fb-sug li:hover, .fb-sug li.fb-act { background: #f0f9ff; }
.fb-cat { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; padding: 2px 6px; border-radius: 4px; background: #e5e7eb; color: #374151; white-space: nowrap; flex-shrink: 0; }
.fb-cat[data-cat="departamento"] { background: #dbeafe; color: #1d4ed8; }
.fb-cat[data-cat="provincia"] { background: #ede9fe; color: #6d28d9; }
.fb-cat[data-cat="municipio"] { background: #dcfce7; color: #166534; }
.fb-cat[data-cat="evento"] { background: #ffedd5; color: #c2410c; }
.fb-txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-hit { color: #0f766e; }
.fb-sub { margin-left: 6px; color: #6b7280; font-style: normal; font-size: 11px; }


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
