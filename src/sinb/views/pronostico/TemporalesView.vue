<template>
  <div class="sinb-temporales">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronóstico de corto plazo</h1>
        <p class="sinb-page-sub">Pronósticos temporales de días a <strong>semanas</strong>, por categoría y confianza — ver en el <strong>Mapa</strong> (coropleta por municipio + marcadores por comunidad) o en la <strong>Tabla de datos</strong> o en <strong>Gráficos</strong> · alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <button type="button" class="manual-btn" style="--manual-accent:#2563EB" @click="mostrarManual = true" title="Ver manual de pronóstico de corto plazo">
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

    <!-- ═══ PESTAÑA: MAPA ═══ -->
    <section v-show="tab === 'Mapa'" class="avisos-seccion">
      <div class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Mapa nacional — pronósticos por municipio y comunidad</span>
        </div>
        <SinbMapaTemporales :temporales="itemsFiltradas" :cargando="cargando" :error="error"
          :estado-label="estadoLabel" @reintentar="recargar">
          <!-- Selectores SOBRE el mapa, en la fila del buscador (glass):
               Categoría · Estado — mismos valores que la Tabla -->
          <template #controles>
            <select class="mapa-sel" v-model="categoria" @change="cambiarFiltroServer"
              title="Filtrar por categoría de pronóstico">
              <option value="">Categoría: todas</option>
              <option v-for="c in categorias" :key="c.id" :value="c.id">{{ c.nombre }}</option>
            </select>
            <select class="mapa-sel" v-model="estadoSel" @change="cambiarFiltroServer"
              title="Filtrar por estado del pronóstico">
              <option value="">Estado: todos</option>
              <option v-for="e in ESTADOS" :key="e.k" :value="e.k">{{ e.label }}</option>
            </select>
            <select class="mapa-sel" v-model="tiempo" @change="pagina = 0"
              title="Mostrar pronósticos según su fecha de emisión">
              <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">Tiempo: {{ o.t.toLowerCase() }}</option>
            </select>
          </template>
        </SinbMapaTemporales>
      </div>
    </section>

    <!-- ═══ PESTAÑA: TABLA DE DATOS ═══ -->
    <section v-show="tab === 'Tabla de datos'" class="avisos-seccion">
      <!-- Filtros geo (cliente) + filtros de contenido del endpoint.
           "Limpiar" resetea TODO (@limpiar → onLimpiar). -->
      <SinbFiltrosGeo @cambio="onGeoChange" @limpiar="onLimpiar">
        <template #extra>
          <div class="filtro-group">
            <label>Categoría</label>
            <select class="input" v-model="categoria" @change="cambiarFiltroServer">
              <option value="">Todas</option>
              <option v-for="c in categorias" :key="c.id" :value="c.id">{{ c.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Estado</label>
            <select class="input" v-model="estadoSel" @change="cambiarFiltroServer">
              <option value="">Todos</option>
              <option v-for="e in ESTADOS" :key="e.k" :value="e.k">{{ e.label }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Emisión desde</label>
            <input type="date" class="input" v-model="desde" @change="cambiarFiltroServer" />
          </div>
          <div class="filtro-group">
            <label>Tiempo</label>
            <select class="input" v-model="tiempo" @change="pagina = 0" title="Mostrar según la fecha de emisión">
              <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">{{ o.t }}</option>
            </select>
          </div>
        </template>
      </SinbFiltrosGeo>

      <div v-if="error" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudieron cargar los pronósticos</p>
        <p class="empty-state-text">{{ error }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por valor esperado, comunidad, municipio o código…" />
        </div>
        <span class="result-count">{{ modoServidor ? `${filasPagina.length} pronóstico(s) en esta página` : `${filasTabla.length} pronóstico${filasTabla.length === 1 ? '' : 's'}` }}</span>
      </div>

      <div class="sinb-table-wrap">
        <table class="sinb-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Emisión</th>
              <th>Inicio</th>
              <th>Fin</th>
              <th>Comunidad</th>
              <th>Cód. comunidad</th>
              <th>Municipio</th>
              <th>Cód. INE</th>
              <th>Categoría</th>
              <th>Valor esperado</th>
              <th>Confianza</th>
              <th>Estado</th>
              <th>Observadores</th>
              <th>ID</th>
              <th>ID PT</th>
              <th>ID mun.</th>
              <th>ID categoría</th>
              <th>Creado en</th>
              <th style="width:110px">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in filasVisibles" :key="clave(t)">
              <td class="col-cod">{{ texto(t.codigo) }}</td>
              <td class="col-emision">{{ fecha(t.fecha_emision) }}</td>
              <td class="col-emision">{{ fecha(t.fecha_inicio) }}</td>
              <td class="col-emision">{{ fecha(t.fecha_fin) }}</td>
              <td class="col-com-nom">{{ nombreComunidad(t) }}</td>
              <td class="col-cod">{{ texto(t.codigo_comunidad) }}</td>
              <td>{{ nombreMunicipio(t) }}</td>
              <td class="col-cod">{{ ineMunicipio(t) }}</td>
              <td>{{ nombreCategoria(t) }}</td>
              <td><span class="celda-trunca" :title="texto(t.texto_observador)">{{ texto(t.texto_observador) }}</span></td>
              <td><span class="sinb-badge" :class="claseConfianza(t.confianza)">{{ (t.confianza || '—').toLowerCase() }}</span></td>
              <td><span class="sinb-badge" :class="claseEstado(t.estado)">{{ etiquetaEstado(t.estado) }}</span></td>
              <td><span class="celda-trunca" :title="nombresObservadores(t)">{{ nombresObservadores(t) }}</span></td>
              <td><span class="col-id" :title="texto(t.id)">{{ texto(t.id) }}</span></td>
              <td><span class="col-id" :title="texto(t.id_pt_off)">{{ texto(t.id_pt_off) }}</span></td>
              <td class="col-cod">{{ texto(t.id_municipio) }}</td>
              <td><span class="col-id" :title="texto(t.id_categoria)">{{ texto(t.id_categoria) }}</span></td>
              <td class="col-emision">{{ fechaHora(t.creado_en) }}</td>
              <td>
                <div class="acciones">
                  <!-- Sólo el usuario que creó el pronóstico puede editarlo -->
                  <router-link
                    v-if="esCreador(t)"
                    :to="`/sinb/pronostico/temporales/${clave(t)}`"
                    class="btn btn-ghost btn-sm"
                  >Editar</router-link>
                  <button
                    v-else
                    type="button"
                    class="btn btn-ghost btn-sm"
                    disabled
                    :title="motivoNoEditar(t)"
                  >Editar</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filasVisibles.length && !cargando && !error">
              <td colspan="19" style="text-align:center;color:var(--gray-400);padding:28px">
                No hay pronósticos temporales para los filtros seleccionados.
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
      <SinbFiltrosGeo @cambio="onGeoChange" @limpiar="onLimpiar">
        <template #extra>
          <div class="filtro-group">
            <label>Tiempo</label>
            <select class="input" v-model="tiempo" title="Mostrar según la fecha de emisión">
              <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">{{ o.t }}</option>
            </select>
          </div>
        </template>
      </SinbFiltrosGeo>

      <div class="sinb-kpi-grid" style="margin-top:14px">
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l-1-8z"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisTemp.total }}</div><div class="sinb-kpi-label">Pronósticos ({{ estadoLabel }})</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisTemp.muns }}</div><div class="sinb-kpi-label">Municipios</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisTemp.coms }}</div><div class="sinb-kpi-label">Comunidades</div></div>
        </div>
      </div>

      <div v-show="baseGraficas.length" class="graf-grid">
        <SinbGrafica titulo="Emisiones por día" :option="opSerie" :filas="fSerie" nombre="temp-emisiones" />
        <SinbGrafica titulo="Pronósticos por categoría" :option="opCat" :filas="fCat" nombre="temp-categorias" />
        <SinbGrafica titulo="Estado del pronóstico" :option="opEstado" :filas="fEstado" nombre="temp-estado" />
        <SinbGrafica titulo="Confianza informada" :option="opConf" :filas="fConf" nombre="temp-confianza" />
        <SinbGrafica titulo="Top 10 municipios" :option="opTopMun" :filas="fTopMun" nombre="temp-municipios" />
        <SinbGrafica titulo="Pronósticos por departamento" :option="opDep" :filas="fDep" nombre="temp-departamentos" />
      </div>
      <div v-if="!baseGraficas.length" class="sinb-empty-graf">
        Sin pronósticos para los filtros actuales — cambia estado, periodo o ubicación.
      </div>
    </section>

    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="SINAGER - SAT / SIN-B"
      :perfil="manualPerfil"
      badge="Corto plazo"
      portada-sub="Guía de pronósticos temporales (días a semanas)"
      accent="#2563EB"
      anchor-id="manual-sinb-temporales"
      titulo="Manual de pronóstico de corto plazo"
      titulo-line1="Manual de"
      titulo-line2="Corto plazo"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbGrafica from '../../components/common/SinbGrafica.vue'
import SinbMapaTemporales from '../../components/mapa/SinbMapaTemporales.vue'
import { useCatalogosStore } from '../../stores/catalogos'
import { listarTodosTemporales, temporales } from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { getComunidades } from '../../api/shared'
import { getMunicipiosGeoJson } from '../../../utils/geojsonCache'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'
import { OPCIONES_TIEMPO, corteISO, enVentana } from '../../utils/filtroTiempo'
import { PALETA, barOption, donutOption, lineaOption, cuentaPor, topN, serieTemporal } from '../../utils/opcionesGraficos'
import ManualModal from '../../../components/rida/ManualModal.vue'
import { manualSinbTemporalesPages } from '../../../utils/manualSinb'

/* ═══ Pronóstico de corto plazo (temporales) con pestañas Mapa | Tabla de datos.
    · Estado (Todos · Emitido · En revisión · Aceptado · Rechazado) →
      GET /sinb/pronostico-corto?estado=… — COMÚN a ambas pestañas;
      listarTodosTemporales usa `todos=true` (1 llamada) y sobre esa base
      trabajan mapa y gráficos.
    · Mapa: SinbMapaTemporales (coropleta por cantidad + marcadores por
      comunidad, siempre vista nacional); el popup muestra TODOS los campos
      de la API (incl. observadores del GET /{id}).
    · Tabla: paginación EN EL SERVIDOR (skip/limit; filtros API: estado,
      id_categoria, fecha_emision_desde, codigo_comunidad). Búsqueda, rango
      de tiempo y geo depto/prov/mun son SOLO CLIENTE → ahí se pagina sobre
      el dataset completo (el endpoint no acepta id_departamento/
      id_provincia). Nombre de comunidad e INE municipal resueltos con
      GET /shared/comunidades (cacheado por municipio); el nombre del
      municipio sale del GeoJSON compartido.
    · Acciones: SÓLO Editar y SÓLO para el creador (id_usuario_subio).
      Sin Eliminar y sin "Nuevo temporal" (decisiones de usuario). ═══ */

const TABS = ['Mapa', 'Tabla de datos', 'Gráficos'] as const
type Tab = typeof TABS[number]

const ESTADOS = [
  { k: 'EMITIDO', label: 'Emitido' },
  { k: 'EN_REVISION', label: 'En revisión' },
  { k: 'ACEPTADO', label: 'Aceptado' },
  { k: 'RECHAZADO', label: 'Rechazado' }
]

const TAM = 15

const route = useRoute()
const router = useRouter()
const auth = useSinbAuthStore()
const mostrarManual = ref(false)
const manualPerfil = computed(() => auth.nombre || auth.rol || 'Usuario SIN-B')
const manualPaginas = manualSinbTemporalesPages
const catalogos = useCatalogosStore()

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const categorias = ref<any[]>([])

const tab = ref<Tab>('Mapa')
const estadoSel = ref('')
const pagina = ref(0)
const busqueda = ref('')
const geoParams = ref<Record<string, any>>({})
/** Fila de la página que viene de la API (skip/limit) cuando la tabla pagina en servidor. */
const filasPagina = ref<any[]>([])
/** Total real del endpoint cuando lo trae; null = se infiere de página corta. */
const totalServidor = ref<number | null>(null)
const cargandoPagina = ref(false)
/** id_municipio → { dep, prov, ine, nombre } desde el GeoJSON compartido (filtros en cliente). */
const munGeo = ref<Map<number, { dep: number | null; prov: number | null; ine: string | null; nombre: string }>>(new Map())

/** codigo_comunidad → { nombre, ineMun } vía GET /shared/comunidades (cacheado por municipio). */
const nomsCom = ref<Map<string, { nombre: string; ineMun: string }>>(new Map())
const comPromesas = new Map<number, Promise<void>>()

const categoria = ref('')
const desde = ref('')
const tiempo = ref('')

/** Resuelve en paralelo los nombres de comunidad y el INE municipal de los
 *  municipios presentes en el dataset (1 llamada por municipio, cacheada;
 *  si falla se reintenta en la próxima recarga). */
async function resolverComunidades() {
  const ids = [...new Set(items.value
    .map((t) => Number(t?.id_municipio))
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

/** Enriquece cada fila con sus observadores vía GET /{id} (el detalle es el
 *  único que trae `observadores[]`). Lotes de 6, máx. 100 filas; si algo
 *  falla la fila queda con lista vacía ("—"). Al terminar se emite un nuevo
 *  array para que el mapa repinte los popups con la lista completa.
 *  `objetivo` = página de la tabla servidor (contador propio para no
 *  cancelar la carga del dataset completo). */
let detGen = 0
let pagGen = 0
async function enriquecerDetalles(objetivo?: any[]) {
  const enPagina = Array.isArray(objetivo)
  const gen = enPagina ? ++pagGen : ++detGen
  const fuente: any[] = enPagina ? (objetivo as any[]) : items.value
  /* Atajo: el dataset completo ya cargado suele tener las mismas filas
     enriquecidas → se copian sin volver a pedir el detalle. */
  if (enPagina) {
    const cache = new Map<any, any[]>()
    for (const t of items.value) if (Array.isArray(t?.observadores)) cache.set(clave(t), t.observadores)
    let falta = false
    for (const t of fuente) {
      if (Array.isArray(t?.observadores)) continue
      const obs = cache.get(clave(t))
      if (obs) t.observadores = obs
      else falta = true
    }
    if (!falta) { filasPagina.value = [...filasPagina.value]; return }
  }
  const pend = fuente
    .filter((t: any) => !Array.isArray(t?.observadores))
    .slice(0, 100) as any[]
  if (!pend.length) return
  const LOTE = 6
  for (let i = 0; i < pend.length; i += LOTE) {
    if (gen !== (enPagina ? pagGen : detGen)) return
    await Promise.all(pend.slice(i, i + LOTE).map(async (t) => {
      try {
        const d: any = await temporales.obtener(t.id)
        const obj = d?.pronostico ?? d?.temporal ?? d ?? {}
        const obs = Array.isArray(obj.observadores) ? obj.observadores : (Array.isArray(d?.observadores) ? d.observadores : [])
        t.observadores = obs
      } catch { t.observadores = [] }
    }))
  }
  if (gen === (enPagina ? pagGen : detGen)) {
    if (enPagina) filasPagina.value = [...filasPagina.value]
    else items.value = [...items.value]
  }
}

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

function etiquetaEstado(e: any): string {
  const mapa: Record<string, string> = { EMITIDO: 'Emitido', EN_REVISION: 'En revisión', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado' }
  return mapa[String(e ?? '').toUpperCase()] || (e != null && e !== '' ? String(e) : 'Sin estado')
}

const estadoLabel = computed(() => {
  const mapa: Record<string, string> = { '': 'registrados', EMITIDO: 'emitidos', EN_REVISION: 'en revisión', ACEPTADO: 'aceptados', RECHAZADO: 'rechazados' }
  return mapa[estadoSel.value] ?? 'registrados'
})

/** Ítems dentro del periodo elegido (el Mapa y la Tabla comparten la base). */
const itemsFiltradas = computed(() => {
  const corte = corteISO(tiempo.value)
  return corte ? items.value.filter((t) => enVentana(t?.fecha_emision, corte)) : items.value
})

/* ─── Tabla: filtros geo + búsqueda en CLIENTE sobre el dataset completo ─── */
const filasTabla = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const cod = g.codigo_comunidad ? String(g.codigo_comunidad) : ''
  return itemsFiltradas.value.filter((t) => {
    const m = Number(t?.id_municipio)
    if (idMun != null && m !== idMun) return false
    if (cod && String(t?.codigo_comunidad ?? '') !== cod) return false
    if (idDep != null || idProv != null) {
      const mg = munGeo.value.get(m)
      if (idDep != null && (!mg || mg.dep !== idDep)) return false
      if (idProv != null && (!mg || mg.prov !== idProv)) return false
    }
    if (q) {
      const codCom = String(t.codigo_comunidad ?? '')
      const nomResuelto = codCom ? nomsCom.value.get(codCom)?.nombre ?? '' : ''
      const hit = [
        t.codigo, t.texto_observador, t.categoria_nombre, t.id_categoria, t.codigo_comunidad,
        nomResuelto, nombreMunicipio(t), t.estado, t.confianza, t.id, t.id_pt_off,
        nombresObservadores(t)
      ].some((v) => v != null && v !== '' && String(v).toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })
})

/* ─── Tabla paginada EN EL SERVIDOR (skip/limit) ───
   GET /sinb/pronostico-corto soporta skip/limit + estado, id_categoria,
   fecha_emision_desde y codigo_comunidad → con esos filtros la página viene
   de la API. Búsqueda, rango de tiempo y geo depto/prov/mun son SOLO
   CLIENTE, así que en esos casos se pagina sobre el dataset completo. */
const modoServidor = computed(() => {
  const g = geoParams.value
  const geoNoSoportado = (g.id_departamento != null && g.id_departamento !== '') ||
    (g.id_provincia != null && g.id_provincia !== '') ||
    (g.id_municipio != null && g.id_municipio !== '')
  return !busqueda.value.trim() && !corteISO(tiempo.value) && !geoNoSoportado
})

const paginas = computed(() => {
  if (modoServidor.value) {
    if (totalServidor.value != null) return Math.max(1, Math.ceil(totalServidor.value / TAM))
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
  if (estadoSel.value) p.estado = estadoSel.value
  if (categoria.value) p.id_categoria = categoria.value
  if (desde.value) p.fecha_emision_desde = desde.value
  if (g.codigo_comunidad) p.codigo_comunidad = String(g.codigo_comunidad)
  return p
}

async function cargarPaginaServidor() {
  if (!modoServidor.value) return
  cargandoPagina.value = true
  try {
    const res = await temporales.listar(paramsTablaServidor(pagina.value))
    filasPagina.value = res.items
    const n = res.items.length
    /* total fiable sólo si el endpoint lo informó real (> página) o si la
       página vino corta (entonces ésa es la última). */
    totalServidor.value = n < TAM
      ? (pagina.value * TAM + n) || null
      : (res.total > n ? res.total : null)
    void enriquecerDetalles(filasPagina.value)
  } catch {
    filasPagina.value = []
  } finally {
    cargandoPagina.value = false
  }
}

watch([pagina, modoServidor], () => { if (modoServidor.value) void cargarPaginaServidor() })

/* ─── Helpers defensivos (toda fila/columna con fallback —) ─── */
function clave(t: any) { return t.id ?? t.id_pronostico_temporal ?? Math.random() }
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function fecha(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return s.slice(0, 10)
    return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch { return s }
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
/** Nombre de la comunidad (catálogo /shared/comunidades); fallback: código. */
function nombreComunidad(t: any): string {
  const cod = String(t?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  return hit?.nombre || cod || '—'
}
/** Código INE del municipio (traído con la comunidad; fallback: GeoJSON). */
function ineMunicipio(t: any): string {
  const cod = String(t?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  if (hit?.ineMun) return hit.ineMun
  const ine = munGeo.value.get(Number(t?.id_municipio))?.ine
  return ine ?? '—'
}
/** Nombre del municipio desde el GeoJSON compartido; fallback: el id. */
function nombreMunicipio(t: any): string {
  const nom = munGeo.value.get(Number(t?.id_municipio))?.nombre
  return nom || texto(t?.id_municipio)
}
function nombreCategoria(t: any) {
  const directo = t?.categoria_nombre ?? t?.nombre_categoria ?? t?.categoria_pronostico
  if (directo != null && directo !== '') return texto(directo)
  const id = t?.id_categoria
  const c = categorias.value.find((x) => String(x.id) === String(id))
  return texto(c?.nombre ?? id)
}
function nombresObservadores(t: any): string {
  const obs = Array.isArray(t?.observadores) ? t.observadores : null
  if (!obs) return '…'
  if (!obs.length) return '—'
  return obs.map((o: any) => o?.nombre ?? o?.usuario ?? '—').join(', ')
}
function claseEstado(e: any) {
  const v = String(e ?? '').toUpperCase()
  if (v === 'ACEPTADO') return 'sinb-badge-verde'
  if (v === 'RECHAZADO') return 'sinb-badge-alto'
  if (v === 'EN_REVISION') return 'sinb-badge-medio'
  return 'sinb-badge-outline'
}
function claseConfianza(c: any) {
  if (c === 'ALTA') return 'sinb-badge-verde'
  if (c === 'MEDIA') return 'sinb-badge-medio'
  if (c === 'BAJA') return 'sinb-badge-alto'
  return 'sinb-badge-sindato'
}

/* ─── Permisos de acción: SÓLO el creador (id_usuario_subio === usuario
       logueado) puede editar. Sin Eliminar (decisión de usuario). ─── */
function miUsuarioId(): number | null {
  const id = (auth.user as any)?.userId
  return id == null || id === '' ? null : Number(id)
}
function esCreador(t: any): boolean {
  const mio = miUsuarioId()
  const creador = t?.id_usuario_subio
  if (mio == null || !Number.isFinite(mio)) return false
  if (creador == null || creador === '') return false
  return Number(creador) === mio
}
function motivoNoEditar(t: any): string {
  if (!esCreador(t)) return 'Sólo el usuario que creó este pronóstico puede editarlo'
  return 'Editar este pronóstico'
}

/* ─── PESTAÑA GRÁFICOS: base = dataset completo + filtros geo/tiempo ─── */
const baseGraficas = computed(() => {
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const cod = g.codigo_comunidad ? String(g.codigo_comunidad) : ''
  return itemsFiltradas.value.filter((t) => {
    const m = Number(t?.id_municipio)
    if (idMun != null && m !== idMun) return false
    if (cod && String(t?.codigo_comunidad ?? '') !== cod) return false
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

const kpisTemp = computed(() => {
  const arr = baseGraficas.value
  const muns = new Set<number>()
  const coms = new Set<string>()
  for (const t of arr) {
    const m = Number(t?.id_municipio)
    if (Number.isFinite(m) && m > 0) muns.add(m)
    const c = String(t?.codigo_comunidad ?? '')
    if (c) coms.add(c)
  }
  return { total: arr.length, muns: muns.size, coms: coms.size }
})

const porCategoria = computed(() => topN(cuentaPor(baseGraficas.value, (t) => nombreCategoria(t) || null), 12))
const porEstado = computed(() => cuentaPor(baseGraficas.value, (t) => etiquetaEstado(t?.estado)))
const porConfianza = computed(() => cuentaPor(baseGraficas.value, (t) => {
  const c = t?.confianza
  return c != null && c !== '' ? String(c).toUpperCase() : 'Sin confianza'
}))
const porDepartamento = computed(() => cuentaPor(baseGraficas.value, (t) => {
  const mg = munGeo.value.get(Number(t?.id_municipio))
  return mg?.dep != null ? nomDep(mg.dep) : null
}))
const serieEmision = computed(() => {
  const m = new Map<string, number>()
  for (const t of baseGraficas.value) {
    const d = String(t?.fecha_emision ?? '').slice(0, 10)
    if (!d) continue
    m.set(d, (m.get(d) ?? 0) + 1)
  }
  return serieTemporal(m)
})
const topMunicipios = computed(() => topN(cuentaPor(baseGraficas.value, (t) => {
  const mg = munGeo.value.get(Number(t?.id_municipio))
  return mg?.nombre || (t?.id_municipio != null ? `Mun. ${t.id_municipio}` : null)
}), 10))

const opCat = computed(() => barOption(porCategoria.value, { color: PALETA[0], unidad: 'pronósticos' }))
const opEstado = computed(() => donutOption(porEstado.value, { colores: ['#15803D', '#F59E0B', '#0EA5E9', '#EF4444', '#94A3B8'] }))
const opConf = computed(() => donutOption(porConfianza.value, { colores: ['#15803D', '#F59E0B', '#EF4444', '#94A3B8'] }))
const opDep = computed(() => barOption(porDepartamento.value, { color: PALETA[2], unidad: 'pronósticos' }))
const opSerie = computed(() => lineaOption(serieEmision.value.labels, [{ nombre: 'Emisiones', datos: serieEmision.value.datos, color: PALETA[0], area: true }]))
const opTopMun = computed(() => barOption(topMunicipios.value, { h: true, color: PALETA[3], unidad: 'pronósticos' }))

const fCat = computed(() => [['Categoría', 'Pronósticos'], ...porCategoria.value] as any[][])
const fEstado = computed(() => [['Estado', 'Pronósticos'], ...porEstado.value] as any[][])
const fConf = computed(() => [['Confianza', 'Pronósticos'], ...porConfianza.value] as any[][])
const fDep = computed(() => [['Departamento', 'Pronósticos'], ...porDepartamento.value] as any[][])
const fSerie = computed(() => [['Fecha', 'Emisiones'], ...serieEmision.value.labels.map((l, i) => [l, serieEmision.value.datos[i]])] as any[][])
const fTopMun = computed(() => [['Municipio', 'Pronósticos'], ...topMunicipios.value] as any[][])

/* ─── Pestañas y filtros ─── */
function cambiarTab(t: Tab) {
  if (tab.value === t) return
  tab.value = t
  void router.replace({ query: { ...route.query, tab: t === 'Tabla de datos' ? 'tabla' : t === 'Gráficos' ? 'graficos' : 'mapa' } })
}

function cambiarFiltroServer() {
  pagina.value = 0
  void recargar()
}

/** "Limpiar" de SinbFiltrosGeo: resetea TODOS los filtros propios de la vista
 *  (los geo los reinicia el propio componente y su @cambio llega con debounce). */
function onLimpiar() {
  estadoSel.value = ''
  categoria.value = ''
  desde.value = ''
  tiempo.value = ''
  busqueda.value = ''
  pagina.value = 0
  void recargar()
}

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  pagina.value = 0
  void cargarPaginaServidor() /* geoParams ya cambió: re-pide la página aunque pagina siga en 0 */
}

/* ─── Carga: TODOS los pronósticos del estado/filtro elegido ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = {}
  if (estadoSel.value) params.estado = estadoSel.value
  if (categoria.value) params.id_categoria = categoria.value
  if (desde.value) params.fecha_emision_desde = desde.value
  try {
    const res = await listarTodosTemporales(params)
    items.value = res.items
    void cargarPaginaServidor() /* página visible cuando la tabla pagina en servidor */
    void resolverComunidades()
    void enriquecerDetalles()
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
  if (route.query.tab === 'graficos') tab.value = 'Gráficos'
  void catalogos.fetchDepartamentos()
  void recargar()
  try { categorias.value = await listarCatalogo('/sinb/categoria-pronostico') } catch { categorias.value = [] }
  /* Mapa municipio → departamento/provincia/código INE/nombre (filtros en cliente) */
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
.celda-trunca { display: block; max-width: 230px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.col-emision { white-space: nowrap; }
.col-com-nom { font-weight: 700; color: var(--gray-900, #0F172A); white-space: nowrap; }
.col-cod {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--gray-500, #6B7280);
  white-space: nowrap;
}
/* UUIDs largos: truncados en la celda, completos en el title */
.col-id {
  display: block;
  max-width: 96px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  color: var(--gray-500, #6B7280);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.acciones { display: flex; gap: 6px; flex-wrap: wrap; }

.avisos-seccion { margin-top: 16px; }

/* Grillas de la pestaña Gráficos */
.graf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1100px) { .graf-grid { grid-template-columns: 1fr; } }
.sinb-empty-graf { margin-top: 16px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 12px; padding: 14px 16px; font-size: 13.5px; font-weight: 600; }

/* Selectores SOBRE el mapa (fila glass del buscador): Categoría · Estado —
   mismo acabado glass que los chips/Ajustar de SinbMapaAvisos. */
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
  .mapa-avi-top .mapa-sel { max-width: 140px; }
}
.manual-btn{--manual-accent:#2563EB;--manual-accent-contrast:#fff;display:inline-flex;align-items:center;gap:8px;background:var(--manual-accent);color:var(--manual-accent-contrast);border:1px solid var(--manual-accent);font-weight:700;padding:8px 14px;border-radius:9px;font-size:12.5px;cursor:pointer;animation:manual-pulse 1.8s ease-in-out infinite;transform-origin:center;white-space:nowrap}
.manual-btn:hover,.manual-btn:focus-visible{background:color-mix(in srgb,var(--manual-accent) 85%, #000);border-color:color-mix(in srgb,var(--manual-accent) 85%, #000);color:var(--manual-accent-contrast);animation:none;transform:translateY(-1px)}
@keyframes manual-pulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 color-mix(in srgb,var(--manual-accent) 35%, transparent)}50%{transform:scale(1.06);box-shadow:0 0 0 8px color-mix(in srgb,var(--manual-accent) 0%, transparent)}}
@media (prefers-reduced-motion: reduce){.manual-btn{animation:none}}
</style>
