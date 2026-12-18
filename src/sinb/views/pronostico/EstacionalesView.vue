<template>
  <div class="sinb-estacionales">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronóstico de largo plazo</h1>
        <p class="sinb-page-sub">Pronósticos de <strong>meses o temporadas</strong>, con escenarios y observadores (§1.2) — ver en el <strong>Mapa</strong> (coropleta por municipio + marcadores por comunidad) o en la <strong>Tabla de datos</strong> o en <strong>Gráficos</strong> · alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <button type="button" class="manual-btn" style="--manual-accent:#7C3AED" @click="mostrarManual = true" title="Ver manual de pronóstico de largo plazo">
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
          <span class="sinb-chart-title">Mapa nacional — pronósticos estacionales por municipio y comunidad</span>
        </div>
        <SinbMapaEstacionales :estacionales="itemsMapa" :cargando="cargando" :error="error"
          :estado-label="estadoLabel" @reintentar="recargar">
          <!-- Selectores SOBRE el mapa, en la fila del buscador (glass):
               Categoría · Estado · Indicador natural — mismos valores que la Tabla -->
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
            <select class="mapa-sel" v-model="indicadorSel" :disabled="!opcionesIndicador.length"
              title="Filtrar el mapa por indicador natural (cadena biocultural)">
              <option value="">Indicador: todos</option>
              <option v-for="o in opcionesIndicador" :key="o.id" :value="o.id">{{ o.nombre }}</option>
            </select>
            <select class="mapa-sel" v-model="tiempo" @change="pagina = 0"
              title="Mostrar pronósticos según su fecha de emisión">
              <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">Tiempo: {{ o.t.toLowerCase() }}</option>
            </select>
            <!-- Fotos del indicador filtrado (bajo el selector, fila glass) -->
            <div v-if="indicadorSel" class="mapa-fotos-glass">
              <SinbFotosIndicador :id="indicadorSel" modo="tira" :max="6" :alto="46" titulo="Fotos del indicador" />
            </div>
          </template>
        </SinbMapaEstacionales>
      </div>
    </section>

    <!-- ═══ PESTAÑA: TABLA DE DATOS ═══ -->
    <section v-show="tab === 'Tabla de datos'" class="avisos-seccion">
      <!-- Filtros geo (cliente) + filtros de contenido del endpoint.
           "Limpiar" resetea TODO (@limpiar → onLimpiar). -->
      <SinbFiltrosGeo @cambio="onGeoChange" @limpiar="onLimpiar">
        <template #extra>
          <div class="filtro-group">
            <label>Categoría de pronóstico</label>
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
            <label>Emisión hasta</label>
            <input type="date" class="input" v-model="hasta" @change="cambiarFiltroServer" />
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
          <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por código, comunidad, municipio, cadena u observador…" />
        </div>
        <span class="result-count">{{ modoServidor ? `${filasPagina.length} pronóstico(s) en esta página` : `${filasTabla.length} pronóstico${filasTabla.length === 1 ? '' : 's'}` }}</span>
      </div>

      <!-- TODOS los campos de la respuesta (scroll horizontal en .sinb-table-wrap) -->
      <div class="sinb-table-wrap">
        <table class="sinb-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Emisión</th>
              <th>Inicio</th>
              <th>Fin</th>
              <th>Estado</th>
              <th>Tipo registro</th>
              <th>Comunidad</th>
              <th>Cód. comunidad</th>
              <th>Municipio</th>
              <th>Cód. INE</th>
              <th>Grupo</th>
              <th>Indicador</th>
              <th>Característica</th>
              <th>Comportamiento</th>
              <th>Texto observador</th>
              <th>Latitud</th>
              <th>Longitud</th>
              <th>Altitud</th>
              <th>Notas contexto</th>
              <th>Categorías</th>
              <th>Escenarios</th>
              <th>Confianza</th>
              <th>Método validación</th>
              <th>Regla pronóstica</th>
              <th>Ejecutar en</th>
              <th>Fuente</th>
              <th>Orden</th>
              <th>Recomendaciones</th>
              <th>Observadores</th>
              <th>Creado en</th>
              <th>Actualizado en</th>
              <th>ID</th>
              <th>ID usuario subió</th>
              <th>ID municipio</th>
              <th>ID grupo</th>
              <th>ID indicador</th>
              <th>ID característica</th>
              <th>ID comportamiento</th>
              <th>ID categoría</th>
              <th>ID item OFF</th>
              <th>ID bloque</th>
              <th style="width:110px">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in filasVisibles" :key="clave(e)">
              <td class="col-cod">{{ texto(e.codigo) }}</td>
              <td class="col-emision">{{ fecha(e.fecha_emision) }}</td>
              <td class="col-emision">{{ fecha(e.periodo_inicio) }}</td>
              <td class="col-emision">{{ fecha(e.periodo_fin) }}</td>
              <td><span class="sinb-badge" :class="claseEstado(e.estado)">{{ etiquetaEstado(e.estado) }}</span></td>
              <td>{{ texto(e.tipo_registro) }}</td>
              <td class="col-com-nom">{{ nombreComunidad(e) }}</td>
              <td class="col-cod">{{ texto(e.codigo_comunidad) }}</td>
              <td>{{ nombreMunicipio(e) }}</td>
              <td class="col-cod">{{ ineMunicipio(e) }}</td>
              <td><span class="celda-trunca" :title="texto(e.cadena_biocultural?.grupo)">{{ texto(e.cadena_biocultural?.grupo) }}</span></td>
              <td>
                <span class="celda-trunca" :title="texto(e.cadena_biocultural?.indicador)">{{ texto(e.cadena_biocultural?.indicador) }}</span>
                <SinbFotosIndicador
                  v-if="e.cadena_biocultural?.id_indicador_natural"
                  modo="boton"
                  :id="e.cadena_biocultural.id_indicador_natural"
                />
              </td>
              <td><span class="celda-trunca" :title="texto(e.cadena_biocultural?.caracteristica)">{{ texto(e.cadena_biocultural?.caracteristica) }}</span></td>
              <td><span class="celda-trunca" :title="texto(e.cadena_biocultural?.comportamiento)">{{ texto(e.cadena_biocultural?.comportamiento) }}</span></td>
              <td><span class="celda-trunca" :title="texto(e.texto_observador)">{{ texto(e.texto_observador) }}</span></td>
              <td class="col-cod">{{ texto(e.contexto?.latitud) }}</td>
              <td class="col-cod">{{ texto(e.contexto?.longitud) }}</td>
              <td class="col-cod">{{ texto(e.contexto?.altitud) }}</td>
              <td><span class="celda-trunca" :title="texto(e.contexto?.notas)">{{ texto(e.contexto?.notas) }}</span></td>
              <td><span class="celda-trunca" :title="catsTxt(e)">{{ catsTxt(e) }}</span></td>
              <td><span class="celda-trunca" :title="escenariosTxt(e)">{{ escenariosTxt(e) }}</span></td>
              <td><span class="celda-trunca" :title="confTxt(e)">{{ confTxt(e) }}</span></td>
              <td><span class="celda-trunca" :title="metTxt(e)">{{ metTxt(e) }}</span></td>
              <td><span class="celda-trunca" :title="reglaTxt(e)">{{ reglaTxt(e) }}</span></td>
              <td><span class="celda-trunca" :title="ejecTxt(e)">{{ ejecTxt(e) }}</span></td>
              <td><span class="celda-trunca" :title="fuenteTxt(e)">{{ fuenteTxt(e) }}</span></td>
              <td class="col-cod">{{ ordenTxt(e) }}</td>
              <td><span class="celda-trunca" :title="recomTxt(e)">{{ recomTxt(e) }}</span></td>
              <td><span class="celda-trunca" :title="nombresObservadores(e)">{{ nombresObservadores(e) }}</span></td>
              <td class="col-emision">{{ fechaHora(e.creado_en) }}</td>
              <td class="col-emision">{{ fechaHora(e.actualizado_en) }}</td>
              <td><span class="col-id" :title="texto(e.id)">{{ texto(e.id) }}</span></td>
              <td class="col-cod">{{ texto(e.id_usuario_subio) }}</td>
              <td class="col-cod">{{ texto(e.id_municipio) }}</td>
              <td><span class="col-id" :title="texto(e.cadena_biocultural?.id_grupo)">{{ texto(e.cadena_biocultural?.id_grupo) }}</span></td>
              <td><span class="col-id" :title="texto(e.cadena_biocultural?.id_indicador_natural)">{{ texto(e.cadena_biocultural?.id_indicador_natural) }}</span></td>
              <td><span class="col-id" :title="texto(e.cadena_biocultural?.id_caracteristica)">{{ texto(e.cadena_biocultural?.id_caracteristica) }}</span></td>
              <td><span class="col-id" :title="texto(e.cadena_biocultural?.id_comportamiento)">{{ texto(e.cadena_biocultural?.id_comportamiento) }}</span></td>
              <td><span class="col-id" :title="idsBloque(e, 'id_categoria')">{{ idsBloque(e, 'id_categoria') }}</span></td>
              <td><span class="col-id" :title="idsBloque(e, 'id_item_off')">{{ idsBloque(e, 'id_item_off') }}</span></td>
              <td><span class="col-id" :title="idsBloque(e, 'id')">{{ idsBloque(e, 'id') }}</span></td>
              <td>
                <div class="acciones">
                  <!-- Sólo el usuario que creó el pronóstico puede editarlo -->
                  <router-link
                    v-if="esCreador(e)"
                    :to="`/sinb/pronostico/estacionales/${clave(e)}`"
                    class="btn btn-ghost btn-sm"
                  >Editar</router-link>
                  <button
                    v-else
                    type="button"
                    class="btn btn-ghost btn-sm"
                    disabled
                    :title="motivoNoEditar(e)"
                  >Editar</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filasVisibles.length && !cargando && !error">
              <td colspan="42" style="text-align:center;color:var(--gray-400);padding:28px">
                No hay pronósticos estacionales para los filtros seleccionados.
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
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisEst.total }}</div><div class="sinb-kpi-label">Pronósticos ({{ estadoLabel }})</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisEst.muns }}</div><div class="sinb-kpi-label">Municipios</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisEst.coms }}</div><div class="sinb-kpi-label">Comunidades</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisEst.esc }}</div><div class="sinb-kpi-label">Escenarios registrados</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div>
          <div><div class="sinb-kpi-value">{{ kpisEst.obs }}</div><div class="sinb-kpi-label">Observadores</div></div>
        </div>
      </div>

      <div v-show="baseGraficas.length" class="graf-grid">
        <SinbGrafica titulo="Emisiones por día" sub="serie completa del filtro" :option="opSerie" :filas="fSerie" nombre="est-emisiones" />
        <SinbGrafica titulo="Escenarios más mencionados" sub="suma de escenarios de todos los bloques" :option="opEsc" :filas="fEsc" nombre="est-escenarios" />
        <SinbGrafica titulo="Confianza de los escenarios" :option="opConf" :filas="fConf" nombre="est-confianza" />
        <SinbGrafica titulo="Pronósticos por categoría" sub="bloques por categoría de pronóstico" :option="opCat" :filas="fCat" nombre="est-categorias" />
        <SinbGrafica titulo="Top 10 municipios" :option="opTopMun" :filas="fTopMun" nombre="est-municipios" />
        <SinbGrafica titulo="Pronósticos por departamento" :option="opDep" :filas="fDep" nombre="est-departamentos" />
        <SinbGrafica titulo="Indicadores naturales" sub="cadena biocultural reportada" :option="opInd" :filas="fInd" nombre="est-indicadores" />
      </div>
      <div v-if="!baseGraficas.length" class="sinb-empty-graf">
        Sin pronósticos para los filtros actuales — cambia estado, categoría, periodo o ubicación.
      </div>
    </section>

    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="SINAGER - SAT / SIN-B"
      :perfil="manualPerfil"
      badge="Largo plazo"
      portada-sub="Guía de pronósticos estacionales (meses o temporadas)"
      accent="#7C3AED"
      anchor-id="manual-sinb-estacionales"
      titulo="Manual de pronóstico de largo plazo"
      titulo-line1="Manual de"
      titulo-line2="Largo plazo"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbGrafica from '../../components/common/SinbGrafica.vue'
import SinbMapaEstacionales from '../../components/mapa/SinbMapaEstacionales.vue'
import SinbFotosIndicador from '../../components/fotos/SinbFotosIndicador.vue'
import { useCatalogosStore } from '../../stores/catalogos'
import { listarTodosEstacionales, estacionales } from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { getComunidades } from '../../api/shared'
import { getMunicipiosGeoJson } from '../../../utils/geojsonCache'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'
import { OPCIONES_TIEMPO, corteISO, enVentana } from '../../utils/filtroTiempo'
import { PALETA, barOption, donutOption, lineaOption, cuentaPor, topN, serieTemporal } from '../../utils/opcionesGraficos'
import ManualModal from '../../../components/rida/ManualModal.vue'
import { manualSinbEstacionalesPages } from '../../../utils/manualSinb'

/* ═══ Pronóstico de largo plazo (estacionales) con pestañas Mapa | Tabla de
    datos — mismo diseño que Temporales.
    · Estado (Todos · Emitido · En revisión · Aceptado · Rechazado) y Categoría
      → GET /sinb/pronostico-largo — COMÚN a ambas pestañas;
      listarTodosEstacionales pagina hasta agotar y el resto se filtra en
      cliente (el endpoint NO acepta id_departamento/id_provincia).
    · Mapa: SinbMapaEstacionales (coropleta por cantidad + marcadores por
      comunidad, siempre vista nacional); el popup muestra TODOS los campos
      de la API (cadena biocultural, contexto, bloques con escenarios,
      recomendaciones y observadores — ya vienen en el listado).
      Controles del mapa: Categoría · Estado · Indicador natural (filtro en
      cliente sobre cadena_biocultural.id_indicador_natural — el endpoint no
      lo acepta) · Tiempo.
    · Tabla: TODOS los campos con scroll horizontal + filtros geo en cliente
      + búsqueda + paginación en cliente. Nombre de comunidad e INE municipal
      resueltos con GET /shared/comunidades (cacheado por municipio); el
      nombre del municipio sale del GeoJSON compartido.
    · Acciones: SÓLO Editar y SÓLO para el creador (id_usuario_subio).
      Sin Eliminar y sin "Nuevo estacional" (decisiones de usuario). ═══ */

const TABS = ['Mapa', 'Tabla de datos', 'Gráficos'] as const
type Tab = typeof TABS[number]

const ESTADOS = [
  { k: 'EMITIDO', label: 'Emitido' },
  { k: 'EN_REVISION', label: 'En revisión' },
  { k: 'ACEPTADO', label: 'Aceptado' },
  { k: 'RECHAZADO', label: 'Rechazado' }
]

const TAM = 10

const route = useRoute()
const router = useRouter()
const auth = useSinbAuthStore()
const mostrarManual = ref(false)
const manualPerfil = computed(() => auth.nombre || auth.rol || 'Usuario SIN-B')
const manualPaginas = manualSinbEstacionalesPages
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
const hasta = ref('')
const tiempo = ref('')
/** Indicador natural de la cadena biocultural — filtra SÓLO el mapa. */
const indicadorSel = ref('')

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

/* ─── Bloques anidados (pronosticos[]) y sus campos combinados ─── */
function bloques(e: any): any[] { return Array.isArray(e?.pronosticos) ? e.pronosticos : [] }

/** Valores de un campo de TODOS los bloques, unidos (o "—"). */
function juntar(e: any, fn: (b: any) => any, sep = ', '): string {
  const vals = bloques(e)
    .map(fn)
    .filter((v) => v != null && v !== '')
    .map((v) => String(v))
  return vals.length ? vals.join(sep) : '—'
}

/* Combinaciones por columna (helpers nombrados para usarlos en el template) */
function catsTxt(e: any) { return juntar(e, (b: any) => b?.categoria_nombre) }
/** Confianza ALTA|MEDIA|BAJA: vive en b.escenarios[] (spec 1.4.0), no en el bloque. */
function confTxt(e: any): string {
  const vals: string[] = []
  for (const b of bloques(e)) {
    if (b?.confianza != null && b.confianza !== '') vals.push(String(b.confianza))
    const escs = Array.isArray(b?.escenarios) ? b.escenarios : []
    for (const s of escs) if (s?.confianza != null && s.confianza !== '') vals.push(String(s.confianza))
  }
  return vals.length ? [...new Set(vals)].join(', ') : '—'
}
function metTxt(e: any) { return juntar(e, (b: any) => b?.metodo_validacion) }
function reglaTxt(e: any) { return juntar(e, (b: any) => b?.id_regla_pronostica) }
function ejecTxt(e: any) { return juntar(e, (b: any) => b?.ejecutar_en) }
function fuenteTxt(e: any) { return juntar(e, (b: any) => b?.fuente) }
function ordenTxt(e: any) { return juntar(e, (b: any) => b?.orden) }
function idsBloque(e: any, campo: string) { return juntar(e, (b: any) => b?.[campo]) }

/** Escenarios de todos los bloques: "Atrasada 100% · Mucho 100%". */
function escenariosTxt(e: any): string {
  const out: string[] = []
  for (const b of bloques(e)) {
    const escs = Array.isArray(b?.escenarios) ? b.escenarios : []
    for (const s of escs) {
      out.push(`${s?.nombre ?? '—'}${s?.confianza ? ' ' + s.confianza : s?.probabilidad != null ? ' ' + s.probabilidad + '%' : ''}`)
    }
  }
  return out.length ? out.join(' · ') : '—'
}

/** Recomendaciones en TEXTO LIBRE: "Sembrar despues de las lluvias, …".
    Spec 1.4.0: { id, id_recomendacion_off, nombre } (antes recomendacion_nombre). */
function recomTxt(e: any): string {
  const rs = Array.isArray(e?.recomendaciones) ? e.recomendaciones : []
  const noms = rs.map((r: any) => r?.nombre ?? r?.recomendacion_nombre ?? '').filter(Boolean)
  return noms.length ? noms.join(', ') : '—'
}

/** Ítems dentro del periodo elegido (el Mapa y la Tabla comparten la base). */
const itemsFiltradas = computed(() => {
  const corte = corteISO(tiempo.value)
  return corte ? items.value.filter((e) => enVentana(e?.fecha_emision, corte)) : items.value
})

/* ─── Filtro de indicador natural (SÓLO el mapa) ───
   El endpoint /sinb/pronostico-largo NO acepta id_indicador_natural (filtros:
   id_categoria, fechas, estado, id_usuario_subio, id_municipio, codigo_comunidad),
   así que se deriva en CLIENTE de cadena_biocultural.id_indicador_natural. */
const opcionesIndicador = computed(() => {
  const m = new Map<string, string>()
  for (const e of items.value) {
    const id = String(e?.cadena_biocultural?.id_indicador_natural ?? '')
    if (!id || m.has(id)) continue
    m.set(id, String(e?.cadena_biocultural?.indicador ?? 'Sin indicador'))
  }
  return [...m.entries()]
    .map(([id, nombre]) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
})

const itemsMapa = computed(() => {
  const id = indicadorSel.value
  if (!id) return itemsFiltradas.value
  return itemsFiltradas.value.filter(
    (e) => String(e?.cadena_biocultural?.id_indicador_natural ?? '') === id
  )
})

/* ─── Tabla: filtros geo + búsqueda en CLIENTE sobre el dataset completo ─── */
const filasTabla = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const cod = g.codigo_comunidad ? String(g.codigo_comunidad) : ''
  return itemsFiltradas.value.filter((e) => {
    const m = Number(e?.id_municipio)
    if (idMun != null && m !== idMun) return false
    if (cod && String(e?.codigo_comunidad ?? '') !== cod) return false
    if (idDep != null || idProv != null) {
      const mg = munGeo.value.get(m)
      if (idDep != null && (!mg || mg.dep !== idDep)) return false
      if (idProv != null && (!mg || mg.prov !== idProv)) return false
    }
    if (q) {
      const codCom = String(e.codigo_comunidad ?? '')
      const nomResuelto = codCom ? nomsCom.value.get(codCom)?.nombre ?? '' : ''
      const c = e?.cadena_biocultural ?? {}
      const hit = [
        e.codigo, e.texto_observador, e.estado, e.tipo_registro, codCom,
        nomResuelto, nombreMunicipio(e),
        c.grupo, c.indicador, c.caracteristica, c.comportamiento,
        catsTxt(e),
        nombresObservadores(e)
      ].some((v) => v != null && v !== '' && String(v).toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })
})

/* ─── Tabla paginada EN EL SERVIDOR (skip/limit) ───
   GET /sinb/pronostico-largo soporta skip/limit + estado, id_categoria,
   fecha_emision_desde/hasta, id_municipio y codigo_comunidad → con esos
   filtros la página viene de la API (devuelve `total` real, p. ej. 223).
   Búsqueda, rango de tiempo y geo depto/prov son SOLO CLIENTE → ahí se
   pagina sobre el dataset completo. */
const modoServidor = computed(() => {
  const g = geoParams.value
  const conDepProv = (g.id_departamento != null && g.id_departamento !== '') ||
    (g.id_provincia != null && g.id_provincia !== '')
  return !busqueda.value.trim() && !corteISO(tiempo.value) && !conDepProv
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
  if (hasta.value) p.fecha_emision_hasta = hasta.value
  if (g.id_municipio != null && g.id_municipio !== '') p.id_municipio = Number(g.id_municipio)
  if (g.codigo_comunidad) p.codigo_comunidad = String(g.codigo_comunidad)
  return p
}

async function cargarPaginaServidor() {
  if (!modoServidor.value) return
  cargandoPagina.value = true
  try {
    const res = await estacionales.listar(paramsTablaServidor(pagina.value))
    filasPagina.value = res.items
    const n = res.items.length
    /* total fiable sólo si el endpoint lo informó real (> página) o si la
       página vino corta (entonces ésa es la última). */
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
function clave(e: any) { return e.id ?? e.id_pe ?? e.id_pronostico_estacional ?? Math.random() }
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
function nombreComunidad(e: any): string {
  const cod = String(e?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  return hit?.nombre || cod || '—'
}
/** Código INE del municipio (traído con la comunidad; fallback: GeoJSON). */
function ineMunicipio(e: any): string {
  const cod = String(e?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  if (hit?.ineMun) return hit.ineMun
  const ine = munGeo.value.get(Number(e?.id_municipio))?.ine
  return ine ?? '—'
}
/** Nombre del municipio desde el GeoJSON compartido; fallback: el id. */
function nombreMunicipio(e: any): string {
  const nom = munGeo.value.get(Number(e?.id_municipio))?.nombre
  return nom || texto(e?.id_municipio)
}
function nombresObservadores(e: any): string {
  const obs = Array.isArray(e?.observadores) ? e.observadores : null
  if (!obs) return '—'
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

/* ─── Permisos de acción: SÓLO el creador (id_usuario_subio === usuario
       logueado) puede editar. Sin Eliminar (decisión de usuario). ─── */
function miUsuarioId(): number | null {
  const id = (auth.user as any)?.userId
  return id == null || id === '' ? null : Number(id)
}
function esCreador(e: any): boolean {
  const mio = miUsuarioId()
  const creador = e?.id_usuario_subio
  if (mio == null || !Number.isFinite(mio)) return false
  if (creador == null || creador === '') return false
  return Number(creador) === mio
}
function motivoNoEditar(e: any): string {
  if (!esCreador(e)) return 'Sólo el usuario que creó este pronóstico puede editarlo'
  return 'Editar este pronóstico'
}

/* ─── PESTAÑA GRÁFICOS: base = dataset completo + filtros geo/tiempo ─── */
const baseGraficas = computed(() => {
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const cod = g.codigo_comunidad ? String(g.codigo_comunidad) : ''
  return itemsFiltradas.value.filter((e) => {
    const m = Number(e?.id_municipio)
    if (idMun != null && m !== idMun) return false
    if (cod && String(e?.codigo_comunidad ?? '') !== cod) return false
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

const kpisEst = computed(() => {
  const arr = baseGraficas.value
  const muns = new Set<number>()
  const coms = new Set<string>()
  const obs = new Set<string>()
  let esc = 0
  for (const e of arr) {
    const m = Number(e?.id_municipio)
    if (Number.isFinite(m) && m > 0) muns.add(m)
    const c = String(e?.codigo_comunidad ?? '')
    if (c) coms.add(c)
    for (const o of (Array.isArray(e?.observadores) ? e.observadores : [])) {
      const n = String(o?.nombre ?? o?.usuario ?? '')
      if (n) obs.add(n)
    }
    for (const b of bloques(e)) esc += (Array.isArray(b?.escenarios) ? b.escenarios : []).length
  }
  return { total: arr.length, muns: muns.size, coms: coms.size, obs: obs.size, esc }
})

const porEscenario = computed(() => {
  const arr: string[] = []
  for (const e of baseGraficas.value) for (const b of bloques(e)) {
    for (const s of (Array.isArray(b?.escenarios) ? b.escenarios : [])) arr.push(String(s?.nombre ?? 'Sin nombre'))
  }
  return topN(cuentaPor(arr, (x) => x), 10)
})

const porConfianza = computed(() => {
  const arr: string[] = []
  for (const e of baseGraficas.value) for (const b of bloques(e)) {
    for (const s of (Array.isArray(b?.escenarios) ? b.escenarios : [])) arr.push(String(s?.confianza ?? ''))
  }
  return cuentaPor(arr.map((x) => x || 'Sin confianza'), (x) => x)
})

const porCategoria = computed(() => {
  const arr: string[] = []
  for (const e of baseGraficas.value) for (const b of bloques(e)) {
    arr.push(b?.categoria_nombre != null && b.categoria_nombre !== '' ? String(b.categoria_nombre) : 'Sin categoría')
  }
  return topN(cuentaPor(arr, (x) => x), 12)
})

const porIndicador = computed(() => topN(cuentaPor(baseGraficas.value, (e) => {
  const c = e?.cadena_biocultural
  return c?.indicador != null && c.indicador !== '' ? String(c.indicador) : null
}), 12))

const porDepartamento = computed(() => cuentaPor(baseGraficas.value, (e) => {
  const mg = munGeo.value.get(Number(e?.id_municipio))
  return mg?.dep != null ? nomDep(mg.dep) : null
}))

const serieEmision = computed(() => {
  const m = new Map<string, number>()
  for (const e of baseGraficas.value) {
    const d = String(e?.fecha_emision ?? '').slice(0, 10)
    if (!d) continue
    m.set(d, (m.get(d) ?? 0) + 1)
  }
  return serieTemporal(m)
})

const topMunicipios = computed(() => topN(cuentaPor(baseGraficas.value, (e) => {
  const mg = munGeo.value.get(Number(e?.id_municipio))
  return mg?.nombre || (e?.id_municipio != null ? `Mun. ${e.id_municipio}` : null)
}), 10))

const opEsc = computed(() => barOption(porEscenario.value, { h: true, color: PALETA[0], unidad: 'menciones' }))
const opConf = computed(() => donutOption(porConfianza.value, { colores: ['#15803D', '#F59E0B', '#EF4444', '#94A3B8'] }))
const opCat = computed(() => barOption(porCategoria.value, { color: PALETA[1], unidad: 'bloques' }))
const opInd = computed(() => barOption(porIndicador.value, { color: PALETA[3], unidad: 'pronósticos' }))
const opDep = computed(() => barOption(porDepartamento.value, { color: PALETA[2], unidad: 'pronósticos' }))
const opSerie = computed(() => lineaOption(serieEmision.value.labels, [{ nombre: 'Emisiones', datos: serieEmision.value.datos, color: PALETA[0], area: true }]))
const opTopMun = computed(() => barOption(topMunicipios.value, { h: true, color: PALETA[4], unidad: 'pronósticos' }))

const fEsc = computed(() => [['Escenario', 'Menciones'], ...porEscenario.value] as any[][])
const fConf = computed(() => [['Confianza', 'Escenarios'], ...porConfianza.value] as any[][])
const fCat = computed(() => [['Categoría', 'Bloques'], ...porCategoria.value] as any[][])
const fInd = computed(() => [['Indicador', 'Pronósticos'], ...porIndicador.value] as any[][])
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
  hasta.value = ''
  tiempo.value = ''
  indicadorSel.value = ''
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
  if (hasta.value) params.fecha_emision_hasta = hasta.value
  try {
    const res = await listarTodosEstacionales(params)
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

/* Botón de fotos del indicador en la celda de la tabla */
.sfotos--boton { margin-top: 4px; }

/* Tira de fotos bajo el selector de indicador (fila glass sobre el mapa) */
.mapa-fotos-glass {
  flex: 1 1 100%;
  max-width: 560px;
  background: rgba(255, 255, 255, .78);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  border: 1.5px solid rgba(255, 255, 255, .7);
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(15, 23, 42, .18);
  padding: 7px 10px;
}

.avisos-seccion { margin-top: 16px; }

/* Grillas de la pestaña Gráficos */
.graf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
@media (max-width: 1100px) { .graf-grid { grid-template-columns: 1fr; } }
.sinb-empty-graf { margin-top: 16px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 12px; padding: 14px 16px; font-size: 13.5px; font-weight: 600; }

/* Selectores SOBRE el mapa (fila glass del buscador): Categoría · Estado —
   mismo acabado glass que los chips/Ajustar de SinbMapaEstacionales. */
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
.manual-btn{--manual-accent:#7C3AED;--manual-accent-contrast:#fff;display:inline-flex;align-items:center;gap:8px;background:var(--manual-accent);color:var(--manual-accent-contrast);border:1px solid var(--manual-accent);font-weight:700;padding:8px 14px;border-radius:9px;font-size:12.5px;cursor:pointer;animation:manual-pulse 1.8s ease-in-out infinite;transform-origin:center;white-space:nowrap}
.manual-btn:hover,.manual-btn:focus-visible{background:color-mix(in srgb,var(--manual-accent) 85%, #000);border-color:color-mix(in srgb,var(--manual-accent) 85%, #000);color:var(--manual-accent-contrast);animation:none;transform:translateY(-1px)}
@keyframes manual-pulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 color-mix(in srgb,var(--manual-accent) 35%, transparent)}50%{transform:scale(1.06);box-shadow:0 0 0 8px color-mix(in srgb,var(--manual-accent) 0%, transparent)}}
@media (prefers-reduced-motion: reduce){.manual-btn{animation:none}}
</style>
