<template>
  <div class="sinb-avisos">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Avisos (hasta 3 días)</h1>
        <p class="sinb-page-sub">Alertas inmediatas por comunidad: se emiten y vencen en horas, <strong>máximo 3 días (72 h)</strong> · ver en el <strong>Mapa</strong> (coropleta por municipio + marcadores por comunidad) o en la <strong>Tabla de datos</strong> o en <strong>Gráficos</strong> · alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <button type="button" class="manual-btn" style="--manual-accent:#EA580C" @click="mostrarManual = true" title="Ver manual de avisos">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
      </div>
    </div>

    <!-- Pestañas Mapa | Tabla de datos (la selección viaja en ?tab=) -->
    <div class="sinb-tabs">
      <button
        v-for="t in TABS"
        :key="t"
        type="button"
        class="sinb-tab"
        :class="{ active: tab === t }"
        @click="cambiarTab(t)"
      >{{ t }}</button>
    </div>

    <!-- Filtros de estado COMUNES a ambas pestañas: Activos · Vencidos · Todas
         (→ GET /sinb/avisos?vigente=true|false|—).
         En la pestaña Tabla van en esta fila; en la pestaña Mapa se pintan
         SOBRE el mapa, en la misma fila del buscador de municipios. -->
    <div v-if="tab === 'Tabla de datos'" class="avisos-estado">
      <div class="avisos-estado-chips">
        <button
          v-for="e in ESTADOS"
          :key="e.k"
          type="button"
          class="avisos-chip"
          :class="{ on: estadoSel === e.k }"
          @click="cambiarEstado(e.k)"
        >{{ e.label }}</button>
      </div>
      <select class="input avisos-tsel" v-model="tiempo" @change="pagina = 0"
        title="Mostrar avisos según su fecha de emisión">
        <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">Tiempo: {{ o.t.toLowerCase() }}</option>
      </select>
      <span class="result-count avisos-estado-total">{{ resumenEstado }}</span>
    </div>

    <div v-if="ok" class="sinb-ok-msg" style="margin-top:16px">{{ ok }}</div>

    <!-- ═══ PESTAÑA: MAPA ═══ -->
    <section v-show="tab === 'Mapa'" class="avisos-seccion">
      <div class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Mapa nacional — avisos por municipio y comunidad</span>
        </div>
        <SinbMapaAvisos :avisos="itemsFiltradas" :cargando="cargando" :error="error"
          :estado-label="estadoLabel" @reintentar="recargar">
          <!-- Chips de Estado SOBRE el mapa, en la fila del buscador -->
          <template #controles>
            <div class="avisos-estado-chips">
              <button
                v-for="e in ESTADOS"
                :key="e.k"
                type="button"
                class="avisos-chip"
                :class="{ on: estadoSel === e.k }"
                @click="cambiarEstado(e.k)"
              >{{ e.label }}</button>
            </div>
            <select class="mapa-sel" v-model="tiempo" @change="pagina = 0"
              title="Mostrar avisos según su fecha de emisión">
              <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">Tiempo: {{ o.t.toLowerCase() }}</option>
            </select>
          </template>
        </SinbMapaAvisos>
      </div>
    </section>

    <!-- ═══ PESTAÑA: TABLA DE DATOS ═══ -->
    <section v-show="tab === 'Tabla de datos'" class="avisos-seccion">
      <!-- Filtros geo: sólo aquí (el mapa queda siempre nacional) -->
      <SinbFiltrosGeo @cambio="onGeoChange" />

      <div v-if="error" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudieron cargar los avisos</p>
        <p class="empty-state-text">{{ error }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por mensaje, comunidad o municipio…" />
        </div>
        <span class="result-count">{{ modoServidor ? `${filasPagina.length} aviso(s) en esta página` : `${filasTabla.length} aviso${filasTabla.length === 1 ? '' : 's'}` }}</span>
      </div>

      <div class="sinb-table-wrap">
        <table class="sinb-table">
          <thead>
            <tr>
              <th>Emisión</th>
              <th>Comunidad</th>
              <th>Cód. comunidad</th>
              <th>Municipio</th>
              <th>Cód. INE</th>
              <th>Categoría</th>
              <th>Mensaje</th>
              <th>Vigencia (h)</th>
              <th>Estado</th>
              <th style="width:110px">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in filasVisibles" :key="clave(a)">
              <td class="col-emision">{{ fechaHora(emision(a)) }}</td>
              <td class="col-com-nom">{{ texto(nombreComunidad(a)) }}</td>
              <td class="col-cod">{{ texto(a.codigo_comunidad) }}</td>
              <td>{{ texto(a.nombre_municipio ?? a.municipio_nombre ?? a.municipio ?? a.id_municipio) }}</td>
              <td class="col-cod">{{ ineMunicipio(a) }}</td>
              <td>{{ nombreCategoria(a) }}</td>
              <td><span class="celda-trunca" :title="texto(a.mensaje)">{{ texto(a.mensaje) }}</span></td>
              <td>{{ horas(a) }}</td>
              <td>
                <span class="sinb-badge" :class="esVigente(a) ? 'sinb-badge-verde' : 'sinb-badge-sindato'">
                  {{ esVigente(a) ? 'Vigente' : 'Vencido' }}
                </span>
              </td>
              <td>
                <div class="acciones">
                  <!-- Sólo el creador puede eliminar y sólo mientras el aviso esté vigente -->
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    :disabled="!idAviso(a) || !puedeEliminar(a) || !!eliminando"
                    :title="motivoNoEliminar(a)"
                    @click="eliminar(a)"
                  >{{ eliminando && eliminando === idAviso(a) ? 'Quitando…' : 'Eliminar' }}</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filasVisibles.length && !cargando && !error">
              <td colspan="10" style="text-align:center;color:var(--gray-400);padding:28px">
                No hay avisos para los filtros seleccionados.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
        <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina--">← Anterior</button>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++">Siguiente →</button>
        </div>
      </div>
    </section>

    <!-- ═══ PESTAÑA: GRÁFICOS (dashboard nacional — todos los registros) ═══ -->
    <section v-show="tab === 'Gráficos'" class="avisos-seccion">
      <SinbFiltrosGeo @cambio="onGeoChange">
        <template #extra>
          <div class="filtro-group">
            <label>Tiempo</label>
            <select class="input" v-model="tiempo" title="Mostrar avisos según su fecha de emisión">
              <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">{{ o.t }}</option>
            </select>
          </div>
        </template>
      </SinbFiltrosGeo>

      <!-- Estado también aplica a los gráficos (por defecto "Todas" al entrar) -->
      <div class="avisos-estado" style="margin-top:12px">
        <div class="avisos-estado-chips">
          <button
            v-for="e in ESTADOS"
            :key="e.k"
            type="button"
            class="avisos-chip"
            :class="{ on: estadoSel === e.k }"
            @click="cambiarEstado(e.k)"
          >{{ e.label }}</button>
        </div>
        <span class="result-count avisos-estado-total">{{ resumenEstado }}</span>
      </div>

      <div class="sinb-kpi-grid" style="margin-top:14px">
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisAvisos.total }}</div><div class="sinb-kpi-label">Avisos ({{ estadoLabel }})</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisAvisos.muns }}</div><div class="sinb-kpi-label">Municipios</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisAvisos.coms }}</div><div class="sinb-kpi-label">Comunidades</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisAvisos.promHoras == null ? '—' : kpisAvisos.promHoras + ' h' }}</div><div class="sinb-kpi-label">Vigencia promedio</div></div>
        </div>
      </div>

      <div v-show="baseGraficas.length" class="graf-grid">
        <SinbGrafica titulo="Avisos emitidos por día" :option="opSerie" :filas="fSerie" nombre="av-emision" />
        <SinbGrafica titulo="Avisos por categoría" :option="opCat" :filas="fCat" nombre="av-categorias" />
        <SinbGrafica titulo="Vigencia (horas de alerta)" :option="opVigencia" :filas="fVigencia" nombre="av-vigencia" />
        <SinbGrafica titulo="Top 10 municipios" :option="opTopMun" :filas="fTopMun" nombre="av-municipios" />
        <SinbGrafica titulo="Avisos por departamento" :option="opDep" :filas="fDep" nombre="av-departamentos" />
      </div>
      <div v-if="!baseGraficas.length" class="sinb-empty-graf">
        Sin avisos para el estado/periodo/ubicación elegidos — cambia los filtros de arriba.
      </div>
    </section>

    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="SINAGER - SAT / SIN-B"
      :perfil="manualPerfil"
      badge="Avisos"
      portada-sub="Guía de avisos por comunidad (máx. 72 h)"
      accent="#EA580C"
      anchor-id="manual-sinb-avisos"
      titulo="Manual de avisos SIN-B"
      titulo-line1="Manual de"
      titulo-line2="Avisos"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbGrafica from '../../components/common/SinbGrafica.vue'
import SinbMapaAvisos from '../../components/mapa/SinbMapaAvisos.vue'
import { listarTodosAvisos, avisos } from '../../api/avisos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { getComunidades } from '../../api/shared'
import { getMunicipiosGeoJson } from '../../../utils/geojsonCache'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'
import { OPCIONES_TIEMPO, corteISO, enVentana } from '../../utils/filtroTiempo'
import { PALETA, barOption, donutOption, lineaOption, cuentaPor, topN, serieTemporal } from '../../utils/opcionesGraficos'
import { useCatalogosStore } from '../../stores/catalogos'
import ManualModal from '../../../components/rida/ManualModal.vue'
import { manualSinbAvisosPages } from '../../../utils/manualSinb'

/* ═══ Avisos (horas, máx. 3 días) con pestañas Mapa | Tabla de datos.
   · Estado (Activos · Vencidos · Todas) → GET /sinb/avisos?vigente=… — COMÚN
     a ambas pestañas; listarTodosAvisos usa `todos=true` (1 llamada) y sobre
     esa base trabajan mapa y gráficos.
   · Mapa: SinbMapaAvisos (coropleta por cantidad + marcadores por comunidad,
     siempre vista nacional); el popup resalta el NOMBRE de la comunidad.
   · Tabla: paginación EN EL SERVIDOR (skip/limit, filtros soportados por la
      API: vigente, id_municipio, codigo_comunidad). Búsqueda por texto,
      rango de tiempo y depto/prov son filtros SOLO CLIENTE, así que en esos
      casos se pagina sobre el dataset completo que trae listarTodosAvisos
      (id_departamento/id_provincia NO filtran en el backend — se aplican con
      el GeoJSON de municipios). Nombre de comunidad e INE municipal
      resueltos con GET /shared/comunidades (cacheado por municipio). ═══ */

const TABS = ['Mapa', 'Tabla de datos', 'Gráficos'] as const
type Tab = typeof TABS[number]

const ESTADOS = [
  { k: 'activos', label: 'Activos' },
  { k: 'vencidos', label: 'Vencidos' },
  { k: 'todas', label: 'Todas' }
] as const
type EstadoSel = typeof ESTADOS[number]['k']

const TAM = 15

const route = useRoute()
const router = useRouter()
const auth = useSinbAuthStore()
const mostrarManual = ref(false)
const manualPerfil = computed(() => auth.nombre || auth.rol || 'Usuario SIN-B')
const manualPaginas = manualSinbAvisosPages
const catalogos = useCatalogosStore()

const cargando = ref(false)
const error = ref('')
const ok = ref('')
const items = ref<any[]>([])
const categorias = ref<any[]>([])
const eliminando = ref('')

const tab = ref<Tab>('Mapa')
const estadoSel = ref<EstadoSel>('activos')
const pagina = ref(0)
const busqueda = ref('')
const tiempo = ref('')
const geoParams = ref<Record<string, any>>({})
/** Fila de la página que viene de la API (skip/limit) cuando la tabla pagina en servidor. */
const filasPagina = ref<any[]>([])
/** Total real del endpoint cuando lo trae; null = el endpoint no lo informa. */
const totalServidor = ref<number | null>(null)
const cargandoPagina = ref(false)
/** id_municipio → { dep, prov, ine, nombre } desde el GeoJSON compartido (filtros en cliente). */
const munGeo = ref<Map<number, { dep: number | null; prov: number | null; ine: string | null; nombre: string }>>(new Map())

/** codigo_comunidad → { nombre, ineMun } vía GET /shared/comunidades (cacheado por municipio). */
const nomsCom = ref<Map<string, { nombre: string; ineMun: string }>>(new Map())
const comPromesas = new Map<number, Promise<void>>()

/** Resuelve en paralelo los nombres de comunidad y el INE municipal de los
 *  municipios presentes en el dataset (1 llamada por municipio, cacheada;
 *  si falla se reintenta en la próxima recarga). */
async function resolverComunidades() {
  const ids = [...new Set(items.value
    .map((a) => Number(a?.id_municipio))
    .filter((n) => Number.isFinite(n) && n > 0))]
  const faltan = ids.filter((id) => !comPromesas.has(id))
  await Promise.all(faltan.map((id) => {
    const p = getComunidades({ id_municipio: id, limit: 500 })
      .then((lista) => {
        for (const c of lista) {
          const cod = String(c?.codigo_ine ?? '')
          if (!cod) continue
          nomsCom.value.set(cod, {
            nombre: String(c?.nombre ?? ''),
            ineMun: String(c?.municipio?.codigo_ine ?? '')
          })
        }
      })
      .catch(() => { comPromesas.delete(id) })
    comPromesas.set(id, p)
    return p
  }))
}

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

const estadoLabel = computed(() =>
  estadoSel.value === 'activos' ? 'vigentes' : estadoSel.value === 'vencidos' ? 'vencidos' : 'registrados'
)

/** Ítems dentro del periodo elegido (el Mapa y la Tabla comparten la base). */
const itemsFiltradas = computed(() => {
  const corte = corteISO(tiempo.value)
  return corte ? items.value.filter((a) => enVentana(emision(a), corte)) : items.value
})

const resumenEstado = computed(() => {
  const n = itemsFiltradas.value.length
  const s = n === 1 ? 'aviso' : 'avisos'
  if (estadoSel.value === 'activos') return `${n} ${s} vigente${n === 1 ? '' : 's'}`
  if (estadoSel.value === 'vencidos') return `${n} ${s} vencido${n === 1 ? '' : 's'}`
  return `${n} ${s} en total`
})

/* ─── Tabla: filtros geo + búsqueda en CLIENTE sobre el dataset completo ─── */
const filasTabla = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const cod = g.codigo_comunidad ? String(g.codigo_comunidad) : ''
  return itemsFiltradas.value.filter((a) => {
    const m = Number(a?.id_municipio)
    if (idMun != null && m !== idMun) return false
    if (cod && String(a?.codigo_comunidad ?? '') !== cod) return false
    if (idDep != null || idProv != null) {
      const mg = munGeo.value.get(m)
      if (idDep != null && (!mg || mg.dep !== idDep)) return false
      if (idProv != null && (!mg || mg.prov !== idProv)) return false
    }
    if (q) {
      const codCom = String(a.codigo_comunidad ?? '')
      const nomResuelto = codCom ? nomsCom.value.get(codCom)?.nombre ?? '' : ''
      const hit = [a.mensaje, a.codigo_comunidad, nomResuelto, a.nombre_comunidad, a.municipio_nombre, a.municipio, a.categoria_nombre, a.id_categoria]
        .some((v) => v != null && String(v).toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })
})

/* ─── Tabla paginada EN EL SERVIDOR (skip/limit) ───
   Cuando TODOS los filtros activos son soportados por el endpoint
   (vigente, id_municipio, codigo_comunidad), la página viene de la API.
   La búsqueda por texto, el rango de tiempo y depto/prov sólo existen en
   cliente, así que en esos casos la tabla pagina sobre el dataset completo. */
const modoServidor = computed(() => {
  const g = geoParams.value
  const conDepProv = g.id_departamento != null && g.id_departamento !== '' || g.id_provincia != null && g.id_provincia !== ''
  return !busqueda.value.trim() && !corteISO(tiempo.value) && !conDepProv
})

const paginas = computed(() => {
  if (modoServidor.value) {
    if (totalServidor.value != null) return Math.max(1, Math.ceil(totalServidor.value / TAM))
    /* Sin total fiable: se conoce la página actual + la siguiente si vino llena. */
    return Math.max(1, pagina.value + (filasPagina.value.length >= TAM ? 2 : 1))
  }
  return Math.max(1, Math.ceil(filasTabla.value.length / TAM))
})
const filasVisibles = computed(() =>
  modoServidor.value
    ? filasPagina.value
    : filasTabla.value.slice(pagina.value * TAM, pagina.value * TAM + TAM)
)

watch(paginas, (p) => { if (pagina.value > p - 1) pagina.value = Math.max(0, p - 1) })
watch(busqueda, () => { pagina.value = 0 })

function paramsTablaServidor(paginaN: number): Record<string, any> {
  const g = geoParams.value
  const p: Record<string, any> = { skip: paginaN * TAM, limit: TAM }
  if (estadoSel.value === 'activos') p.vigente = true
  else if (estadoSel.value === 'vencidos') p.vigente = false
  if (g.id_municipio != null && g.id_municipio !== '') p.id_municipio = Number(g.id_municipio)
  if (g.codigo_comunidad) p.codigo_comunidad = String(g.codigo_comunidad)
  return p
}

async function cargarPaginaServidor() {
  if (!modoServidor.value) return
  cargandoPagina.value = true
  try {
    const res = await avisos.listar(paramsTablaServidor(pagina.value))
    filasPagina.value = res.items
    const n = res.items.length
    /* total fiable sólo si el endpoint lo informó real (> página) o si la
       página vino corta (entonces ésa es la última); si no, se infiere. */
    totalServidor.value = n < TAM
      ? (pagina.value * TAM + n) || null
      : (res.total > n ? res.total : null)
  } catch {
    filasPagina.value = []
  } finally {
    cargandoPagina.value = false
  }
}

watch([pagina, modoServidor], () => { if (modoServidor.value) void cargarPaginaServidor() })

/* ─── Helpers defensivos (toda fila/columna con fallback —) ─── */
function clave(a: any) { return a.id ?? a.id_aviso ?? a.id_aviso_off ?? Math.random() }
function idAviso(a: any): string {
  const v = a?.id ?? a?.id_aviso ?? a?.id_aviso_off ?? a?.aviso?.id ?? ''
  return v == null || v === '' ? '' : String(v)
}
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function emision(a: any) {
  return a?.fecha_emision ?? a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha ?? a?.fecha_registro ?? ''
}
function fechaHora(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return s
    return d.toLocaleString('es-BO', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })
  } catch { return s }
}
function horas(a: any) {
  const h = a?.vigencia_horas
  if (h == null || h === '') return '—'
  const n = Number(h)
  return Number.isFinite(n) ? String(n) : '—'
}
/** Nombre de la comunidad (catálogo /shared/comunidades); fallback: código. */
function nombreComunidad(a: any): string {
  const nom = a?.nombre_comunidad ?? a?.comunidad
  if (nom != null && nom !== '') return String(nom)
  const cod = String(a?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  return hit?.nombre || cod || '—'
}
/** Código INE del municipio (traído con la comunidad; fallback: GeoJSON). */
function ineMunicipio(a: any): string {
  const cod = String(a?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  if (hit?.ineMun) return hit.ineMun
  const ine = munGeo.value.get(Number(a?.id_municipio))?.ine
  return ine ?? '—'
}
function nombreCategoria(a: any) {
  const directo = a?.categoria_nombre ?? a?.nombre_categoria ?? a?.categoria_pronostico
  if (directo != null && directo !== '') return texto(directo)
  const id = a?.id_categoria
  const c = categorias.value.find((x) => String(x.id) === String(id))
  return texto(c?.nombre ?? id)
}

/** ¿El aviso sigue vigente? Prioriza fecha_vencimiento (viene en la fila);
 *  si no, fecha_emision + vigencia_horas frente a ahora. */
function esVigente(a: any): boolean {
  const v = a?.vigente
  if (typeof v === 'boolean') return v
  if (v === 'true' || v === 1 || v === '1') return true
  if (v === 'false' || v === 0 || v === '0') return false
  const fv = a?.fecha_vencimiento
  if (fv) {
    const t = new Date(String(fv)).getTime()
    if (Number.isFinite(t)) return Date.now() < t
  }
  const horasV = Number(a?.vigencia_horas ?? 24)
  const creada = a?.fecha_emision ?? a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha
  if (!creada) return false
  const t = new Date(String(creada)).getTime()
  if (Number.isNaN(t)) return false
  const duracion = (Number.isFinite(horasV) && horasV > 0 ? horasV : 24) * 3600000
  return Date.now() - t < duracion
}

/* ─── Permisos de acción: sólo el creador (id_usuario_subio === usuario
       logueado) puede eliminar, y sólo mientras el aviso siga vigente ─── */
function miUsuarioId(): number | null {
  const id = (auth.user as any)?.userId
  return id == null || id === '' ? null : Number(id)
}
function esCreador(a: any): boolean {
  const mio = miUsuarioId()
  const creador = a?.id_usuario_subio
  if (mio == null || !Number.isFinite(mio)) return false
  if (creador == null || creador === '') return false
  return Number(creador) === mio
}
function puedeEliminar(a: any): boolean {
  return esCreador(a) && esVigente(a)
}
function motivoNoEliminar(a: any): string {
  if (!idAviso(a)) return 'Aviso sin identificador: no se puede eliminar'
  if (!esCreador(a)) return 'Sólo el usuario que creó el aviso puede eliminarlo'
  if (!esVigente(a)) return 'El aviso ya venció: no se puede eliminar'
  return 'Eliminar este aviso'
}

/* ─── Acciones ─── */
async function eliminar(a: any) {
  const id = idAviso(a)
  if (!id) return
  if (!puedeEliminar(a)) return
  const mensaje = String(a?.mensaje ?? '').slice(0, 60)
  const seguro = window.confirm(
    `¿Eliminar el aviso ${mensaje ? `"${mensaje}"` : ''}? Esta acción no se puede deshacer.`
  )
  if (!seguro) return
  eliminando.value = id
  error.value = ''
  try {
    await avisos.eliminar(id)
    ok.value = 'Aviso eliminado ✓'
    setTimeout(() => (ok.value = ''), 2500)
    await recargar()
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    eliminando.value = ''
  }
}

/* ─── PESTAÑA GRÁFICOS: base = dataset completo + filtros geo/tiempo ─── */
const baseGraficas = computed(() => {
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const cod = g.codigo_comunidad ? String(g.codigo_comunidad) : ''
  return itemsFiltradas.value.filter((a) => {
    const m = Number(a?.id_municipio)
    if (idMun != null && m !== idMun) return false
    if (cod && String(a?.codigo_comunidad ?? '') !== cod) return false
    if (idDep != null || idProv != null) {
      const mg = munGeo.value.get(m)
      if (idDep != null && (!mg || mg.dep !== idDep)) return false
      if (idProv != null && (!mg || mg.prov !== idProv)) return false
    }
    return true
  })
})

function nomDep(id: number | null | undefined): string {
  if (id == null) return 'Sin dato'
  const d = catalogos.departamentos.find((x) => Number(x.id) === Number(id))
  return d?.nombre ?? `Dep. ${id}`
}

function nomCatAviso(a: any): string {
  const directo = a?.categoria_nombre ?? a?.nombre_categoria
  if (directo != null && directo !== '') return String(directo)
  const c = categorias.value.find((x) => String(x.id) === String(a?.id_categoria))
  return c?.nombre != null && c.nombre !== '' ? String(c.nombre) : 'Sin categoría'
}

const kpisAvisos = computed(() => {
  const arr = baseGraficas.value
  const muns = new Set<number>()
  const coms = new Set<string>()
  let horasSum = 0
  let horasN = 0
  for (const a of arr) {
    const m = Number(a?.id_municipio)
    if (Number.isFinite(m) && m > 0) muns.add(m)
    const c = String(a?.codigo_comunidad ?? '')
    if (c) coms.add(c)
    const h = Number(a?.vigencia_horas)
    if (Number.isFinite(h)) { horasSum += h; horasN++ }
  }
  return { total: arr.length, muns: muns.size, coms: coms.size, promHoras: horasN ? Math.round(horasSum / horasN) : null }
})

const porCategoria = computed(() => topN(cuentaPor(baseGraficas.value, (a) => nomCatAviso(a)), 12))
const porDepartamento = computed(() => cuentaPor(baseGraficas.value, (a) => {
  const mg = munGeo.value.get(Number(a?.id_municipio))
  return mg?.dep != null ? nomDep(mg.dep) : null
}))
const serieEmision = computed(() => {
  const m = new Map<string, number>()
  for (const a of baseGraficas.value) {
    const d = String(emision(a) ?? '').slice(0, 10)
    if (!d || d === '—') continue
    m.set(d, (m.get(d) ?? 0) + 1)
  }
  return serieTemporal(m)
})
const topMunicipios = computed(() => topN(cuentaPor(baseGraficas.value, (a) => {
  const mg = munGeo.value.get(Number(a?.id_municipio))
  return mg?.nombre || (a?.id_municipio != null ? `Mun. ${a.id_municipio}` : null)
}), 10))
const porVigencia = computed(() => cuentaPor(baseGraficas.value, (a) => {
  const h = Number(a?.vigencia_horas)
  if (!Number.isFinite(h)) return 'Sin vigencia'
  if (h <= 6) return '≤ 6 h'
  if (h <= 12) return '7-12 h'
  if (h <= 24) return '13-24 h'
  if (h <= 48) return '25-48 h'
  return '49-72 h'
}))

const opCat = computed(() => barOption(porCategoria.value, { color: PALETA[0], unidad: 'avisos' }))
const opDep = computed(() => barOption(porDepartamento.value, { color: PALETA[2], unidad: 'avisos' }))
const opSerie = computed(() => lineaOption(serieEmision.value.labels, [{ nombre: 'Avisos emitidos', datos: serieEmision.value.datos, color: '#EA580C', area: true }], { unidad: 'avisos' }))
const opTopMun = computed(() => barOption(topMunicipios.value, { h: true, color: PALETA[3], unidad: 'avisos' }))
const opVigencia = computed(() => donutOption(porVigencia.value, { colores: ['#EA580C', '#F59E0B', '#FDE047', '#4ADE80', '#0EA5E9', '#94A3B8'] }))

const fCat = computed(() => [['Categoría', 'Avisos'], ...porCategoria.value] as any[][])
const fDep = computed(() => [['Departamento', 'Avisos'], ...porDepartamento.value] as any[][])
const fSerie = computed(() => [['Fecha', 'Avisos'], ...serieEmision.value.labels.map((l, i) => [l, serieEmision.value.datos[i]])] as any[][])
const fTopMun = computed(() => [['Municipio', 'Avisos'], ...topMunicipios.value] as any[][])
const fVigencia = computed(() => [['Vigencia', 'Avisos'], ...porVigencia.value] as any[][])

/* ─── Pestañas y chips de estado ─── */
function cambiarTab(t: Tab) {
  if (tab.value === t) return
  tab.value = t
  /* En Gráficos se parte de "Todas" para que los vencidos también se analicen. */
  if (t === 'Gráficos' && estadoSel.value !== 'todas') {
    estadoSel.value = 'todas'
    pagina.value = 0
    void recargar()
  }
  void router.replace({ query: { ...route.query, tab: t === 'Tabla de datos' ? 'tabla' : t === 'Gráficos' ? 'graficos' : 'mapa' } })
}

function cambiarEstado(k: EstadoSel) {
  if (estadoSel.value === k) return
  estadoSel.value = k
  pagina.value = 0
  void recargar()
}

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  pagina.value = 0
  void cargarPaginaServidor() /* geoParams ya cambió: la página API se re-pide aunque pagina siga en 0 */
}

/* ─── Carga: TODOS los avisos del estado elegido (paginate hasta agotar) ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = {}
  if (estadoSel.value === 'activos') params.vigente = true
  else if (estadoSel.value === 'vencidos') params.vigente = false
  try {
    const res = await listarTodosAvisos(params)
    items.value = res.items
    void cargarPaginaServidor() /* página visible cuando la tabla pagina en servidor */
    void resolverComunidades()
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

onMounted(async () => {
  auth.asegurarCargado()
  if (route.query.tab === 'tabla') tab.value = 'Tabla de datos'
  if (route.query.tab === 'graficos') { tab.value = 'Gráficos'; estadoSel.value = 'todas' }
  void catalogos.fetchDepartamentos()
  void recargar()
  try { categorias.value = await listarCatalogo('/sinb/categoria-pronostico') } catch { categorias.value = [] }
  /* Mapa municipio → departamento/provincia para filtrar en cliente */
  try {
    const g = await getMunicipiosGeoJson()
    const m = new Map<number, { dep: number | null; prov: number | null; ine: string | null; nombre: string }>()
    for (const f of (g?.features ?? [])) {
      const id = Number(f?.properties?.id)
      if (!Number.isFinite(id)) continue
      m.set(id, {
        dep: f?.properties?.departamento?.id != null ? Number(f.properties.departamento.id) : null,
        prov: f?.properties?.provincia?.id != null ? Number(f.properties.provincia.id) : null,
        ine: f?.properties?.codigo_ine != null ? String(f.properties.codigo_ine) : null,
        nombre: f?.properties?.nombre != null ? String(f.properties.nombre) : ''
      })
    }
    munGeo.value = m
  } catch { /* sin GeoJSON: los filtros depto/prov no podrán aplicarse */ }
})
</script>

<style scoped>
.sinb-ok-msg { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }
.celda-trunca { display: block; max-width: 230px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.col-emision { white-space: nowrap; }
.col-com-nom { font-weight: 700; color: var(--gray-900, #0F172A); white-space: nowrap; }
.col-cod {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--gray-500, #6B7280);
  white-space: nowrap;
}
.acciones { display: flex; gap: 6px; flex-wrap: wrap; }

/* Selector de periodo "Tiempo:" en la fila de estado (pestaña Tabla) */
.avisos-estado .avisos-tsel { width: auto; padding: 6px 10px; font-size: 13px; white-space: nowrap; }

/* Chips de estado comunes a ambas pestañas */
.avisos-estado {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 14px;
}
.avisos-estado-chips {
  display: flex;
  gap: 4px;
  background: #fff;
  border: 1px solid var(--gray-200, #E5E7EB);
  border-radius: 999px;
  padding: 4px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}
.avisos-chip {
  border: 0;
  background: transparent;
  border-radius: 999px;
  padding: 6px 15px;
  font-size: 13px;
  font-weight: 700;
  color: var(--gray-500, #6B7280);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.avisos-chip:hover { background: var(--gray-100, #F3F4F6); color: var(--gray-700, #374151); }
.avisos-chip.on { background: #0F172A; color: #fff; }
.avisos-estado-total { margin-left: auto; }

.avisos-seccion { margin-top: 16px; }

/* Grillas de la pestaña Gráficos */
.graf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1100px) { .graf-grid { grid-template-columns: 1fr; } }
.sinb-empty-graf { margin-top: 16px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 12px; padding: 14px 16px; font-size: 13.5px; font-weight: 600; }

/* Versión de los chips SOBRE el mapa (fila glass del buscador): más compactos */
.mapa-avi-top .avisos-estado-chips { padding: 3px; gap: 2px; }
.mapa-avi-top .avisos-chip { padding: 5px 11px; font-size: 12.5px; }

/* Selector "Tiempo" SOBRE el mapa: mismo acabado glass que en los otros
   mapas (Estacionales · Temporales). */
.mapa-avi-top .mapa-sel {
  height: 34px;
  max-width: 170px;
  padding: 0 8px;
  border-radius: 10px;
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.18);
  font-size: 12.5px;
  font-weight: 800;
  color: #0F172A;
  outline: none;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
}
.mapa-avi-top .mapa-sel:hover { background: rgba(255, 255, 255, 0.92); }
.mapa-avi-top .mapa-sel:focus {
  background: rgba(255, 255, 255, 0.96);
  border-color: #0EA5E9;
  box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
}
@media (max-width: 720px) {
  .avisos-estado-total { margin-left: 0; }
  .mapa-avi-top .mapa-sel { max-width: 140px; }
}
.manual-btn{--manual-accent:#EA580C;--manual-accent-contrast:#fff;display:inline-flex;align-items:center;gap:8px;background:var(--manual-accent);color:var(--manual-accent-contrast);border:1px solid var(--manual-accent);font-weight:700;padding:8px 14px;border-radius:9px;font-size:12.5px;cursor:pointer;animation:manual-pulse 1.8s ease-in-out infinite;transform-origin:center;white-space:nowrap}
.manual-btn:hover,.manual-btn:focus-visible{background:color-mix(in srgb,var(--manual-accent) 85%, #000);border-color:color-mix(in srgb,var(--manual-accent) 85%, #000);color:var(--manual-accent-contrast);animation:none;transform:translateY(-1px)}
@keyframes manual-pulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 color-mix(in srgb,var(--manual-accent) 35%, transparent)}50%{transform:scale(1.06);box-shadow:0 0 0 8px color-mix(in srgb,var(--manual-accent) 0%, transparent)}}
@media (prefers-reduced-motion: reduce){.manual-btn{animation:none}}
</style>
