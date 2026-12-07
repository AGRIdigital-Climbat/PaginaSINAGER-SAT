<template>
  <div class="censo-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Censo 2024 — Población, Vivienda y Hogares</h1>
        <p class="page-subtitle">Datos de respaldo del Censo 2024 para la toma de decisiones</p>
      </div>
      <div class="search-wrap">
        <div class="global-search">
          <svg class="search-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Buscar departamento, provincia, municipio, comunidad o manzana..."
            @focus="searchOpen = true"
            @blur="closeSearch"
            @keydown.enter="seleccionar(searchResults[0])"
            @keydown.esc="searchOpen = false; searchQuery = ''"
          />
          <svg v-if="searchLoading" class="search-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 6V3M12 21v-3M6 12H3M21 12h-3M7.5 7.5L5 5M19 19l-2.5-2.5M16.5 7.5L19 5M5 19l2.5-2.5"/></svg>
          <button v-else-if="searchQuery" class="search-clear" @mousedown.prevent="searchQuery = ''">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>

          <div v-if="searchOpen && searchResults.length" class="search-results">
            <template v-for="g in grupoResultados" :key="g.tipo">
              <div v-if="g.items.length" class="search-group">
                <span class="search-group-label">{{ g.titulo }} <b>{{ g.items.length }}</b></span>
                <button
                  v-for="r in g.items"
                  :key="g.tipo + r.codigo_ine"
                  class="search-item"
                  type="button"
                  :class="r.tipo"
                  @mousedown.prevent="seleccionar(r)"
                >
                  <span class="si-badge" :class="r.tipo">{{ tipoCorto(r.tipo) }}</span>
                  <span class="si-nombre">{{ r.nombre }}</span>
                  <span class="si-ine">{{ r.codigo_ine || '' }}</span>
                </button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══════ FILTROS GEOGRAFIA ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="qRapida" type="text" class="input" placeholder="Dpto, provincia, municipio..." autocomplete="off"
              @focus="qAbierto = true; cargarGeo()" @blur="qAbierto = false" @input="qAbierto = true; qActIdx = -1" @keydown="tecladoRapido" />
            <ul v-if="qAbierto && sugerencias.length" class="fb-sug">
              <li v-for="(s, i) in sugerencias" :key="s.cat + '|' + s.val" :class="{ 'fb-act': i === qActIdx }" @mousedown.prevent="elegirSugg(s)" @mouseenter="qActIdx = i">
                <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
                <span class="fb-txt"><template v-for="(p, pi) in partesRapida(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template><i v-if="s.sub" class="fb-sub">{{ s.sub }}</i></span>
              </li>
            </ul>
          </div>
        </div>
        <template v-if="scope === 'nacional'">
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
        <template v-else-if="scope === 'departamento'">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" class="input" disabled>
              <option :value="auth.idDepartamento">{{ auth.departamentoNombre ?? deptoNombre }}</option>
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
          <input type="text" class="input" :value="munNombre" disabled />
        </div>
        <div v-if="filtroMun" class="filtro-group filtro-unit-switch">
          <label>Nivel</label>
          <div class="unit-switch">
            <button
              type="button"
              :class="{ active: unidadesModo === 'comunidades' }"
              @click="cambiarModoUnidades('comunidades')"
            >Comunidad</button>
            <button
              type="button"
              :class="{ active: unidadesModo === 'manzanos' }"
              @click="cambiarModoUnidades('manzanos')"
            >Manzano</button>
          </div>
        </div>
        <div v-if="filtroMun && unidadesModo === 'comunidades'" class="filtro-group">
          <label>Comunidad</label>
          <select v-model="filtroCom" @change="onComChange" class="input">
            <option :value="null">Todas</option>
            <option v-for="c in filasComunidades" :key="c.codigo_ine" :value="c.codigo_ine">{{ c.nombre }}</option>
          </select>
        </div>
        <div v-else-if="filtroMun && unidadesModo === 'manzanos'" class="filtro-group">
          <label>Manzano</label>
          <select v-model="filtroManz" @change="onManzChange" class="input">
            <option :value="null">Todos</option>
            <option v-for="mz in filasManzanos" :key="mz.codigo_ine" :value="mz.codigo_ine">{{ mz.nombre }}</option>
          </select>
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" :disabled="refreshing" @click="refrescar" title="Recargar datos con los filtros aplicados">
            <svg class="refresh-ico" :class="{ 'is-spinning': refreshing }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10"/><path d="M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
            {{ refreshing ? 'Refrescando…' : 'Refrescar' }}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" @click="clearGeograficos" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>

      <div class="datos-strip">
        <span v-if="resumen" class="strip-chip strip-all">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          Mostrando {{ rows.length }} unidad{{ rows.length === 1 ? '' : 'es' }} — {{ resumen.nombre || 'Nacional' }}
        </span>
        <span v-for="chip in filtrosActivos" :key="chip" class="strip-chip strip-filter">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>
          {{ chip }}
        </span>
        <span v-if="unidadSel" class="strip-chip strip-unit">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>
          {{ tipoLargo(unidadSel.tipo) }}: {{ unidadSel.nombre }}
          <button class="strip-x" type="button" @click="limpiarUnidad" title="Quitar unidad">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </span>
      </div>
    </div>

    <div v-if="error" class="sync-banner error">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      {{ error }}
    </div>

    <!-- Carga inicial: resumen aún vacío — se muestra el spinner con mensaje
         para que la pantalla nunca quede en blanco mientras la API responde. -->
    <div v-else-if="loading && !resumen" class="loading-area loading-initial">
      <div class="loading-spinner" style="width:36px;height:36px"></div>
      <div class="loading-initial-text">
        <strong>Cargando información del censo…</strong>
        <span>Descargando población y viviendas del Censo 2024, puede tardar unos segundos.</span>
      </div>
    </div>

    <template v-else-if="resumen">
      <div v-if="loading" class="loading-area">
        <div class="loading-spinner" style="width:36px;height:36px"></div>
      </div>
      <div v-if="unidadesLoading" class="unid-loading-bar" role="status" aria-live="polite">
        <div class="loading-spinner" style="width:24px;height:24px"></div>
        <div class="unid-loading-text">
          <strong>Cargando {{ unidadesModo === 'manzanos' ? 'Manzanos' : 'Comunidades' }} del municipio de {{ munNombre || '—' }}...</strong>
          <span>Descargando la información, puede tardar unos segundos por la cantidad de registros.</span>
        </div>
      </div>
      <!-- ═══════ KPIS ═══════ -->
      <div class="kpi-context">
        <span class="kpi-context-badge">{{ resumenCtx.etiqueta }}</span>
        <span v-if="resumenCtx.nombre" class="kpi-context-name">{{ resumenCtx.nombre }}</span>
      </div>
      <div class="kpi-grid">
        <div v-for="kpi in kpis" :key="kpi.label" class="kpi-card">
          <div class="kpi-icon" :style="{ background: kpi.bgColor, color: kpi.color }">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" v-html="kpi.icon"></svg>
          </div>
          <div class="kpi-content">
            <span class="kpi-value">{{ formatNumber(kpi.value) }}</span>
            <span class="kpi-label">{{ kpi.label }}</span>
          </div>
        </div>
      </div>

      <!-- ═══════ UNIDAD SELECCIONADA (comunidad / manzano) ═══════ -->
      <div v-if="unidadSel" class="unidad-card" :class="unidadSel.tipo">
        <div class="unidad-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>
        </div>
        <div class="unidad-body">
          <span class="unidad-tag">{{ tipoLargo(unidadSel.tipo) }}</span>
          <h3 class="unidad-nombre">{{ unidadSel.nombre }}</h3>
          <span class="unidad-ine">Código INE: {{ unidadSel.codigo_ine }}</span>
        </div>
        <div class="unidad-stats" v-if="unidadDetalle">
          <div class="unidad-stat"><b>{{ formatNumber(unidadDetalle.poblacion) }}</b><span>Población</span></div>
          <div class="unidad-stat"><b>{{ formatNumber(unidadDetalle.viviendas) }}</b><span>Viviendas</span></div>
          <div class="unidad-stat"><b>{{ fmtOrNull(unidadDetalle.hogares) }}</b><span>Hogares</span></div>
          <div class="unidad-stat"><b>{{ fmtOrNull(unidadDetalle.personas_por_hogar) }}</b><span>Personas por hogar</span></div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" @click="limpiarUnidad">Quitar</button>
      </div>

      <!-- ═══════ GRAFICAS (siempre visibles) ═══════ -->
      <div class="charts-row">
        <div class="chart-card">
          <div class="card-head">
            <div>
              <h3>Población, Viviendas y Hogares — {{ chartTitulo }}</h3>
              <div class="chart-note">
                <em>Mostrando {{ topRows.length }} de {{ totalGrafico }}</em>
              </div>
            </div>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('bar')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chBar" class="chart-container"></div>
        </div>
        <div class="chart-card">
          <div class="card-head">
            <div>
              <h3>Distribución de Población — {{ chartTitulo }}</h3>
              <div class="chart-note">
                <em>Mostrando {{ pieData.length }} de {{ totalGrafico }}</em>
              </div>
            </div>
            <button class="dl-btn" title="Descargar PNG" @click="descargar('pie')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            </button>
          </div>
          <div ref="chPie" class="chart-container"></div>
        </div>
      </div>

      <!-- ═══════ MAPA COROPLETICO (mismo nivel que las gráficas) ═══════ -->
      <div class="map-card">
        <div class="card-head">
          <div>
            <h3>Mapa — {{ chartTitulo }}</h3>
            <div class="chart-note">
              <em v-if="mapaTotalGeo">Mostrando {{ mapaTotalGeo }} polígono{{ mapaTotalGeo === 1 ? '' : 's' }} — {{ mapaConDatos }} con datos</em>
            </div>
          </div>
          <div class="unit-switch" role="tablist" aria-label="Métrica del mapa">
            <button type="button" :class="{ active: mapaMetrica === 'poblacion' }" @click="mapaMetrica = 'poblacion'">Población</button>
            <button type="button" :class="{ active: mapaMetrica === 'viviendas' }" @click="mapaMetrica = 'viviendas'">Viviendas</button>
            <button type="button" :class="{ active: mapaMetrica === 'hogares' }" @click="mapaMetrica = 'hogares'">Hogares</button>
            <button type="button" :class="{ active: mapaMetrica === 'pph' }" @click="mapaMetrica = 'pph'">Personas/hog.</button>
          </div>
        </div>
        <div ref="mapaWrap" class="mapa-wrap">
          <!-- Botón pantalla completa sobre el mapa -->
          <button v-if="!fullScreen" class="btn-fullscreen-overlay" @click="toggleFullScreen" title="Pantalla completa">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/>
            </svg>
          </button>
          <button v-else class="btn-fullscreen-overlay" @click="toggleFullScreen" title="Salir pantalla completa">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"/>
            </svg>
          </button>
          
          <div ref="mapContainer" class="leaflet-map"></div>
          <div v-if="mapaListo && mapaLeyenda.length" class="mapa-legend">
            <div class="legend-title">{{ etiquetaMetricaMapa }} — {{ chartTitulo }}</div>
            <div v-for="c in mapaLeyenda" :key="c.etiqueta" class="legend-item">
              <span class="legend-swatch" :style="{ background: c.color }"></span>
              <span>{{ c.etiqueta }}</span>
            </div>
            <p class="legend-note">Haz clic en una zona para profundizar</p>
          </div>
          <div v-if="mapaLoading" class="map-loading-overlay">
            <div class="map-progress">
              <div class="map-progress-track">
                <div
                  class="map-progress-bar"
                  :class="{ 'is-indeterminate': mapaProgreso == null }"
                  :style="mapaProgreso != null ? { width: mapaProgreso + '%' } : null"
                ></div>
              </div>
              <span class="map-progress-label">
                {{ mapaProgreso != null ? `Descargando… ${Math.round(mapaProgreso)}%` : 'Cargando mapa…' }}
              </span>
            </div>
          </div>
          <div v-if="mapaError" class="map-error">
            <span>{{ mapaError }}</span>
            <button type="button" class="btn btn-ghost btn-sm" :disabled="mapaLoading" @click="cargarMapa">Reintentar</button>
          </div>
        </div>
      </div>

      <!-- ═══════ TABLA ═══════ -->
      <div class="table-card">
        <div class="table-toolbar">
          <div class="search-box">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input v-model="searchQueryTable" type="text" placeholder="Filtrar tabla por nombre o codigo INE..." />
            <button v-if="searchQueryTable" class="btn-icon-sm" @click="searchQueryTable = ''">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <div class="vista-switch" v-if="filtroMun">
            <button v-for="opt in opcionesVista" :key="opt.id" type="button" :class="{ active: tablaModo === opt.id }" @click="cambiarModo(opt.id)">{{ opt.t }}</button>
          </div>

          <div class="toolbar-actions">
            <span class="filter-count">{{ filtered.length }} resultados</span>
            <button class="btn btn-sm btn-secondary" @click="exportToCSV" title="Exportar a CSV">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Exportar
            </button>
          </div>
        </div>

        <div class="reports-table-container">
          <table class="reports-table">
            <thead>
              <tr>
                <th v-for="col in columnas" :key="col.key" class="sortable" :class="col.left ? 'th-left' : 'th-right'" @click="sort(col.field)">
                  <span>{{ col.label }}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in paginated" :key="r.clave" class="report-row" :class="{ 'row-foco': unidadSel && r.clave === unidadSel.codigo_ine }">
                <td v-for="col in columnas" :key="col.key" :class="col.left ? 'td-left' : 'td-right'">
                  <template v-if="col.key === 'nivel'">
                    <span class="badge-nivel" :class="r.nivel">{{ tipoLargo(r.nivel) }}</span>
                  </template>
                  <template v-else-if="col.key === 'codigo'">
                    <span class="txt-ine">{{ r.codigoIne || '-' }}</span>
                  </template>
                  <template v-else-if="col.key === 'nombre'">
                    <span class="txt-strong">{{ r.nombre }}</span>
                  </template>
                  <template v-else-if="col.key === 'depto'">
                    <span class="txt-padre">{{ r.deptoTxt }}</span>
                  </template>
                  <template v-else-if="col.key === 'prov'">
                    <span class="txt-padre">{{ r.provTxt }}</span>
                  </template>
                  <template v-else-if="col.key === 'mun'">
                    <span class="txt-padre">{{ r.munTxt }}</span>
                  </template>
                  <template v-else-if="col.key === 'area'">
                    <span class="txt-flag">{{ r.area_oficial || '—' }}</span>
                  </template>
                  <template v-else>
                    <span class="txt-num" :class="{ 'txt-pob': col.field === 'poblacion', 'txt-viv': col.field === 'viviendas', 'txt-hog': col.field === 'hogares', 'txt-dudoso': col.field === 'personas_por_hogar' && esPphDudoso(r.personas_por_hogar) }">{{ formatCell(col.field, r) }}</span>
                  </template>
                </td>
              </tr>
              <tr v-if="!paginated.length">
                <td :colspan="columnas.length" class="empty-cell">
                  {{ unidadesLoading ? 'Cargando...' : 'No hay registros para mostrar' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="totalPages > 1" class="pagination">
          <button class="btn btn-sm btn-secondary" :disabled="currentPage === 1" @click="currentPage = 1">&laquo;</button>
          <button class="btn btn-sm btn-secondary" :disabled="currentPage === 1" @click="currentPage--">&lsaquo;</button>
          <span class="page-info">Página {{ currentPage }} de {{ totalPages }}</span>
          <button class="btn btn-sm btn-secondary" :disabled="currentPage === totalPages" @click="currentPage++">&rsaquo;</button>
          <button class="btn btn-sm btn-secondary" :disabled="currentPage === totalPages" @click="currentPage = totalPages">&raquo;</button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { useAuthStore } from '../stores/auth'
import { censoService, type ResumenPoblacionUnidad, type UnidadCenso } from '../api/censo'
import {
  getMunicipiosGeoJson, getComunidadesGeoJson, getManzanosGeoJson,
  filtrarGeoJson, disolverPor
} from '../utils/geojsonCache'
import { getAlcanceGeo } from '../utils/roles'
import type { Municipio, Provincia, ResumenPoblacion } from '../types'
import markerIconUrl from 'leaflet/dist/images/marker-icon.png'
import markerIcon2xUrl from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadowUrl from 'leaflet/dist/images/marker-shadow.png'

const catalogos = useCatalogosStore()
const auth = useAuthStore()

type Scope = 'nacional' | 'departamento' | 'municipio'
type ModoTabla = 'resumen' | 'comunidades' | 'manzanos' | 'unidad'

const scope = computed<Scope>(() => getAlcanceGeo(auth.idRol) as Scope)

const rows = ref<ResumenPoblacion[]>([])
const resumen = ref<ResumenPoblacion | null>(null)
const loading = ref(true)
const error = ref('')

const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroCom = ref<string | null>(null)
const filtroManz = ref<string | null>(null)

type UnidadesModo = 'comunidades' | 'manzanos'
const unidadesModo = ref<UnidadesModo>('comunidades')

const deptoNombre = computed(() =>
  catalogos.departamentos.find(d => d.id === filtroDepto.value)?.nombre || ''
)
const munNombre = computed(() =>
  catalogos.municipios.find(m => m.id === filtroMun.value)?.nombre || auth.municipioNombre || ''
)

const filtrosActivos = computed<string[]>(() => {
  const chips: string[] = []
  if (scope.value === 'nacional') {
    if (filtroDepto.value != null) chips.push('Departamento: ' + (catalogos.departamentos.find(d => d.id === filtroDepto.value)?.nombre ?? filtroDepto.value))
    if (filtroProv.value != null) chips.push('Provincia: ' + (catalogos.provincias.find(p => p.id === filtroProv.value)?.nombre ?? filtroProv.value))
    if (filtroMun.value != null) chips.push('Municipio: ' + (catalogos.municipios.find(m => m.id === filtroMun.value)?.nombre ?? filtroMun.value))
  } else if (scope.value === 'departamento') {
    // Solo muestra departamento, sin provincia/municipio
  }
  return chips
})

function formatNumber(n: number): string {
  return (n ?? 0).toLocaleString('es-BO')
}

/** Formatea promedios/valores que pueden venir nulos del backend (mostrables con '—'). */
function fmtOrNull(x?: number | null): string {
  return x == null ? '—' : formatNumber(x)
}

/** Promedio personas/hogar por encima del umbral: población colectiva, dato dudoso. */
function esPphDudoso(v?: number | null): boolean {
  return typeof v === 'number' && v >= pphUmbralDudoso.value
}

function tipoCorto(tipo: string): string {
  const t: Record<string, string> = { departamento: 'DEP', provincia: 'PRO', municipio: 'MUN', comunidad: 'COM', manzano: 'MAN' }
  return t[tipo] || tipo.slice(0, 3).toUpperCase()
}

function tipoLargo(tipo: string): string {
  const t: Record<string, string> = {
    departamento: 'Departamento', provincia: 'Provincia', municipio: 'Municipio',
    comunidad: 'Comunidad', manzano: 'Manzano'
  }
  return t[tipo] || tipo
}

const kpis = computed(() => {
  const r = resumen.value
  const v = (x?: number | null) => x ?? 0
  return [
    { label: 'Población', value: v(r?.poblacion), color: '#B45309', bgColor: '#FFFBEB', icon: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
    { label: 'Viviendas', value: v(r?.viviendas), color: '#0F766E', bgColor: '#F0FDFA', icon: '<path d="M3 10.5V21h18v-10.5L12 3z"/><path d="M9 21v-6h6v6"/>' },
    { label: 'Hogares', value: v(r?.hogares), color: '#BE185D', bgColor: '#FDF2F8', icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 12v9h14v-9"/><circle cx="12" cy="15.5" r="1.8"/><path d="M9.2 21a2.8 2.8 0 0 1 5.6 0"/>' },
    { label: 'Personas por Hogar', value: v(r?.personas_por_hogar), color: '#4338CA', bgColor: '#EEF2FF', icon: '<path d="M4 20 20 4"/><circle cx="7.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="7.5" r="2.5"/>' },
    { label: 'Manzanos', value: v(r?.manzanos), color: '#0369A1', bgColor: '#F0F9FF', icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' },
    { label: 'Comunidades', value: v(r?.comunidades), color: '#7C3AED', bgColor: '#F5F3FF', icon: '<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M10 21v-5h4v5"/>' },
    { label: 'Unidades Censales', value: v(r?.unidades_censales), color: '#DC2626', bgColor: '#FEF2F2', icon: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>' }
  ]
})

// ═══════ UNIDAD SELECCIONADA (comunidad / manzano) ═══════
const unidadSel = ref<{
  tipo: string
  codigo_ine: string
  nombre: string
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
} | null>(null)
const unidadDetalle = ref<ResumenPoblacionUnidad | null>(null)

function limpiarUnidad() {
  unidadSel.value = null
  unidadDetalle.value = null
  filtroCom.value = null
  filtroManz.value = null
  if (tablaModo.value === 'unidad') tablaModo.value = 'resumen'
}

// ═══════ BUSCADOR GLOBAL ═══════
interface ResultadoBusqueda {
  tipo: string
  nombre: string
  codigo_ine?: string | null
  id?: number
  id_departamento?: number | null
  id_provincia?: number | null
  id_municipio?: number | null
}

const searchQuery = ref('')
const searchLoading = ref(false)
const searchOpen = ref(false)
const searchResults = ref<ResultadoBusqueda[]>([])
let searchTimer: number | undefined
let searchSeq = 0
const cacheProvincias = ref<Provincia[] | null>(null)
const cacheMunicipios = ref<Municipio[] | null>(null)

const grupoResultados = computed(() => [
  { tipo: 'manzano', titulo: 'Manzanos', items: searchResults.value.filter(r => r.tipo === 'manzano') },
  { tipo: 'comunidad', titulo: 'Comunidades', items: searchResults.value.filter(r => r.tipo === 'comunidad') },
  { tipo: 'municipio', titulo: 'Municipios', items: searchResults.value.filter(r => r.tipo === 'municipio') },
  { tipo: 'provincia', titulo: 'Provincias', items: searchResults.value.filter(r => r.tipo === 'provincia') },
  { tipo: 'departamento', titulo: 'Departamentos', items: searchResults.value.filter(r => r.tipo === 'departamento') }
])

async function cargarProvincias(): Promise<Provincia[]> {
  if (!cacheProvincias.value) cacheProvincias.value = await censoService.todasProvincias()
  return cacheProvincias.value
}

async function cargarMunicipios(): Promise<Municipio[]> {
  if (!cacheMunicipios.value) cacheMunicipios.value = await censoService.todosMunicipios()
  return cacheMunicipios.value
}

function closeSearch() {
  setTimeout(() => { searchOpen.value = false }, 120)
}

watch(searchQuery, (q) => {
  window.clearTimeout(searchTimer)
  if (!q || !q.trim()) {
    searchSeq++
    searchResults.value = []
    searchOpen.value = false
    searchLoading.value = false
    return
  }
  searchTimer = window.setTimeout(() => buscar(q.trim()), 250)
})

async function buscar(q: string) {
  const seq = ++searchSeq
  searchLoading.value = true
  try {
    const unDepto = (scope.value === 'departamento' ? auth.idDepartamento : null) ?? undefined
    const unMun = (scope.value === 'municipio' ? auth.idMunicipio : null) ?? undefined
    const ql = q.toLowerCase()

    const provs = await cargarProvincias()
    const muns = await cargarMunicipios()
    const [coms, manz] = await Promise.all([
      censoService.buscarComunidades(q, unMun),
      censoService.buscarManzanos(q, unMun)
    ])

    const departamentos: ResultadoBusqueda[] = scope.value === 'nacional'
      ? catalogos.departamentos
          .filter(d => d.nombre.toLowerCase().includes(ql))
          .slice(0, 6)
          .map(d => ({ tipo: 'departamento', nombre: d.nombre, codigo_ine: d.codigo_ine, id: d.id }))
      : []

    const provinciasR: ResultadoBusqueda[] = provs
      .filter(p => p.nombre.toLowerCase().includes(ql))
      .filter(p => unDepto == null || p.id_departamento === unDepto)
      .slice(0, 6)
      .map(p => ({ tipo: 'provincia', nombre: p.nombre, codigo_ine: p.codigo_ine, id: p.id, id_departamento: p.id_departamento }))

    const municipiosR: ResultadoBusqueda[] = muns
      .filter(m => m.nombre.toLowerCase().includes(ql))
      .filter(m => unDepto == null || m.id_departamento === unDepto)
      .slice(0, 6)
      .map(m => ({ tipo: 'municipio', nombre: m.nombre, codigo_ine: m.codigo_ine, id: m.id, id_departamento: m.id_departamento, id_provincia: m.id_provincia }))

    const comunidadesR: ResultadoBusqueda[] = coms
      .filter(c => unDepto == null || c.id_departamento == null || c.id_departamento === unDepto)
      .slice(0, 5)
      .map(c => ({ tipo: 'comunidad', nombre: c.nombre, codigo_ine: c.codigo_ine, id_departamento: c.id_departamento, id_provincia: c.id_provincia, id_municipio: c.id_municipio }))

    const manzanosR: ResultadoBusqueda[] = manz
      .filter(m => unDepto == null || m.id_departamento == null || m.id_departamento === unDepto)
      .slice(0, 5)
      .map(m => ({ tipo: 'manzano', nombre: m.nombre, codigo_ine: m.codigo_ine, id_departamento: m.id_departamento, id_provincia: m.id_provincia, id_municipio: m.id_municipio }))

    if (seq !== searchSeq) return
    searchResults.value = [...departamentos, ...provinciasR, ...municipiosR, ...comunidadesR, ...manzanosR]
    searchOpen.value = true
  } catch {
    if (seq === searchSeq) searchResults.value = []
  } finally {
    if (seq === searchSeq) searchLoading.value = false
  }
}

function seleccionar(r?: ResultadoBusqueda) {
  if (!r) return
  searchOpen.value = false
  searchQuery.value = ''
  limpiarUnidad()
  resetTabla()

  const targets = (d?: number | null, p?: number | null, m?: number | null) => {
    filtroDepto.value = d ?? null
    filtroProv.value = p ?? null
    filtroMun.value = m ?? null
    if (d) catalogos.fetchProvincias(d)
    if (p && d) catalogos.fetchMunicipios(p, d)
  }

  if (r.tipo === 'departamento' && r.id != null) {
    targets(r.id)
  } else if (r.tipo === 'provincia' && r.id != null && r.id_departamento != null) {
    targets(r.id_departamento, r.id)
  } else if (r.tipo === 'municipio' && r.id != null && r.id_departamento != null) {
    targets(r.id_departamento, r.id_provincia, r.id)
  } else if ((r.tipo === 'comunidad' || r.tipo === 'manzano') && r.id_municipio != null) {
    unidadSel.value = {
      tipo: r.tipo, codigo_ine: r.codigo_ine || '', nombre: r.nombre,
      id_departamento: r.id_departamento, id_provincia: r.id_provincia, id_municipio: r.id_municipio
    }
    targets(r.id_departamento, r.id_provincia, r.id_municipio)
    unidadesModo.value = r.tipo === 'manzano' ? 'manzanos' : 'comunidades'
    filtroCom.value = r.tipo === 'comunidad' ? (r.codigo_ine || null) : null
    filtroManz.value = r.tipo === 'manzano' ? (r.codigo_ine || null) : null
    tablaModo.value = 'unidad'
  } else {
    return
  }
  load()
}

// ═══════ TABLA (modos resumen / comunidades / manzanos) ═══════
interface FilaView {
  clave: string
  nivel: string
  nombre: string
  codigoIne: string
  deptoTxt: string
  provTxt: string
  munTxt: string
  manzanos?: number
  comunidades?: number
  unidades_censales?: number
  poblacion?: number
  viviendas?: number
  hogares?: number | null
  personas_por_hogar?: number | null
  area_oficial?: string | null
}

interface Columna {
  key: string
  label: string
  field: string
  left?: boolean
}

const tablaModo = ref<ModoTabla>('resumen')
const filasComunidades = ref<UnidadCenso[]>([])
const filasManzanos = ref<UnidadCenso[]>([])
const unidadesLoading = ref(false)

const opcionesVista = computed<Array<{ id: ModoTabla; t: string }>>(() => {
  const opts: Array<{ id: ModoTabla; t: string }> = [
    { id: 'resumen', t: 'Resumen' },
    { id: 'comunidades', t: 'Comunidades' },
    { id: 'manzanos', t: 'Manzanos' }
  ]
  if (unidadSel.value) {
    opts.unshift({ id: 'unidad', t: unidadSel.value.tipo === 'manzano' ? 'Manzano' : 'Comunidad' })
  }
  return opts
})

function nivelDe(f: ResumenPoblacion): string {
  if (f.nivel) return f.nivel
  if (f.id_municipio) return 'municipio'
  if (f.id_provincia) return 'provincia'
  return 'departamento'
}

/** Etiqueta legible del ámbito del resumen: normaliza el nivel (inglés del API o derivado por IDs). */
function etiquetaNivelResumen(r: ResumenPoblacion): string {
  const n = (r.nivel || '').toLowerCase()
  if (n === 'national') return 'Nacional'
  if (n === 'department') return 'Departamental'
  if (n === 'province') return 'Provincial'
  if (n === 'municipality') return 'Municipal'
  const derivado = nivelDe(r)
  if (derivado === 'departamento') return 'Departamental'
  if (derivado === 'provincia') return 'Provincial'
  if (derivado === 'municipio') return 'Municipal'
  return 'Nacional'
}

/** Contexto de las tarjetas KPI: nivel + nombre del área que resumen representan. */
const resumenCtx = computed(() => {
  const r = resumen.value
  if (!r) return { etiqueta: 'Nacional', nombre: '' }
  return { etiqueta: etiquetaNivelResumen(r), nombre: r.nombre || '' }
})

function datosDepto(id?: number | null): { n: string; i: string } | null {
  const d = catalogos.departamentos.find(x => x.id === id)
  return d ? { n: d.nombre, i: d.codigo_ine } : null
}

function datosProv(id?: number | null): { n: string; i: string } | null {
  const p = cacheProvincias.value?.find(x => x.id === id)
  return p ? { n: p.nombre, i: p.codigo_ine } : null
}

function datosMun(id?: number | null): { n: string; i: string } | null {
  const m = cacheMunicipios.value?.find(x => x.id === id)
  return m ? { n: m.nombre, i: m.codigo_ine } : null
}

const filasResumen = computed<FilaView[]>(() => rows.value.map(r => {
  const nivel = nivelDe(r)
  const d = datosDepto(r.id_departamento)
  const p = datosProv(r.id_provincia)
  const m = datosMun(r.id_municipio)
  return {
    clave: (r.codigo_ine || '') + '|' + r.nombre,
    nivel,
    nombre: r.nombre,
    codigoIne: r.codigo_ine || '',
    deptoTxt: nivel === 'departamento'
      ? `${r.nombre}\n${r.codigo_ine || ''}`
      : (d ? `${d.n}\n${d.i}` : ''),
    provTxt: nivel === 'provincia'
      ? `${r.nombre}\n${r.codigo_ine || ''}`
      : (p ? `${p.n}\n${p.i}` : ''),
    munTxt: nivel === 'municipio'
      ? `${r.nombre}\n${r.codigo_ine || ''}`
      : (m ? `${m.n}\n${m.i}` : ''),
    manzanos: r.manzanos,
    comunidades: r.comunidades,
    unidades_censales: r.unidades_censales,
    poblacion: r.poblacion,
    viviendas: r.viviendas,
    hogares: r.hogares ?? null,
    personas_por_hogar: r.personas_por_hogar ?? null,
    area_oficial: null
  }
}))

const filasUnidades = computed<FilaView[]>(() =>
  (tablaModo.value === 'comunidades' ? filasComunidades.value : filasManzanos.value).map(u => {
    const nivel = tablaModo.value === 'comunidades' ? 'comunidad' : 'manzano'
    const d = datosDepto(u.id_departamento)
    const p = datosProv(u.id_provincia)
    const m = datosMun(u.id_municipio)
    return {
      clave: u.codigo_ine || '',
      nivel,
      nombre: u.nombre,
      codigoIne: u.codigo_ine || '',
      deptoTxt: d ? `${d.n}\n${d.i}` : '',
      provTxt: p ? `${p.n}\n${p.i}` : '',
      munTxt: m ? `${m.n}\n${m.i}` : '',
      poblacion: u.personas,
      viviendas: u.viviendas,
      hogares: u.hogares ?? null,
      personas_por_hogar: u.personas_por_hogar ?? null,
      area_oficial: u.area_oficial || null
    }
  })
)

const columnas = computed<Columna[]>(() => {
  const base: Columna[] = [
    { key: 'nivel', label: 'Nivel', field: 'nivel', left: true },
    { key: 'codigo', label: 'Código INE', field: 'codigoIne', left: true },
    { key: 'nombre', label: 'Nombre', field: 'nombre', left: true },
    { key: 'depto', label: 'Departamento', field: 'deptoTxt', left: true },
    { key: 'prov', label: 'Provincia', field: 'provTxt', left: true },
    { key: 'mun', label: 'Municipio', field: 'munTxt', left: true }
  ]
  if (tablaModo.value === 'resumen') {
    base.push(
      { key: 'manz', label: 'Manzanos', field: 'manzanos' },
      { key: 'com', label: 'Comunidades', field: 'comunidades' },
      { key: 'uc', label: 'Unid. Censales', field: 'unidades_censales' }
    )
  }
  base.push(
    { key: 'pob', label: tablaModo.value === 'resumen' ? 'Población' : 'Personas', field: 'poblacion' },
    { key: 'viv', label: 'Viviendas', field: 'viviendas' },
    { key: 'hog', label: 'Hogares', field: 'hogares' },
    { key: 'pph', label: 'Personas/hog.', field: 'personas_por_hogar' }
  )
  if (tablaModo.value !== 'resumen') {
    base.push({ key: 'area', label: 'Área', field: 'area_oficial', left: true })
  }
  return base
})

const filaUnidad = computed<FilaView | null>(() => {
  const u = unidadSel.value
  if (!u) return null
  const d = datosDepto(u.id_departamento)
  const p = datosProv(u.id_provincia)
  const m = datosMun(u.id_municipio)
  return {
    clave: u.codigo_ine,
    nivel: u.tipo,
    nombre: u.nombre,
    codigoIne: u.codigo_ine,
    deptoTxt: d ? `${d.n}\n${d.i}` : '',
    provTxt: p ? `${p.n}\n${p.i}` : '',
    munTxt: m ? `${m.n}\n${m.i}` : '',
    poblacion: unidadDetalle.value?.poblacion,
    viviendas: unidadDetalle.value?.viviendas,
    hogares: unidadDetalle.value?.hogares ?? null,
    personas_por_hogar: unidadDetalle.value?.personas_por_hogar ?? null,
    area_oficial: null
  }
})

const filasTabla = computed<FilaView[]>(() => {
  if (tablaModo.value === 'unidad') return filaUnidad.value ? [filaUnidad.value] : []
  return tablaModo.value === 'resumen' ? filasResumen.value : filasUnidades.value
})

function cambiarModo(m: ModoTabla) {
  if (tablaModo.value === m) return
  tablaModo.value = m
  currentPage.value = 1
}

function resetTabla() {
  tablaModo.value = 'resumen'
  filasComunidades.value = []
  filasManzanos.value = []
  comKey = ''
  manKey = ''
}

let comKey = ''
let manKey = ''

async function cargarUnidades(idMun: number) {
  const pend: Array<Promise<unknown>> = []
  if (comKey !== String(idMun)) {
    comKey = String(idMun)
    pend.push(
      censoService.buscarComunidades('', idMun, 50000)
        .then(r => { filasComunidades.value = r })
        .catch(() => { filasComunidades.value = [] })
    )
  }
  if (manKey !== String(idMun)) {
    manKey = String(idMun)
    pend.push(
      censoService.buscarManzanos('', idMun, 50000)
        .then(r => { filasManzanos.value = r })
        .catch(() => { filasManzanos.value = [] })
    )
  }
  if (!pend.length) return
  unidadesLoading.value = true
  try { await Promise.all(pend) } finally { unidadesLoading.value = false }
}

// ═══════ GRAFICAS (echarts) ═══════
let echarts: any = null
const instancias = new Map<string, any>()
const chBar = ref<HTMLElement | null>(null)
const chPie = ref<HTMLElement | null>(null)
let resizeObserver: ResizeObserver | null = null

interface FilaGrafico { nombre: string; poblacion: number; viviendas: number; hogares: number }

const chartTitulo = computed(() => {
  if (unidadSel.value?.tipo === 'manzano') return `Manzanos del municipio de ${munNombre.value || '—'}`
  if (unidadSel.value) return `Comunidades del municipio de ${munNombre.value || '—'}`
  if (filtroMun.value != null) {
    const nivelEtiqueta = unidadesModo.value === 'manzanos' ? 'Manzanos' : 'Comunidades'
    return `${nivelEtiqueta} del municipio de ${munNombre.value || '—'}`
  }
  if (filtroProv.value) return `Municipios de ${catalogos.provincias.find(p => p.id === filtroProv.value)?.nombre || '—'}`
  if (filtroDepto.value) return `Provincias de ${catalogos.departamentos.find(d => d.id === filtroDepto.value)?.nombre || '—'}`
  return 'Departamentos de Bolivia'
})

const chartTipo = computed<'comunidades' | 'manzanos' | null>(() => {
  if (unidadSel.value?.tipo === 'manzano') return 'manzanos'
  if (unidadSel.value?.tipo === 'comunidad') return 'comunidades'
  if (filtroMun.value != null) return unidadesModo.value
  return null
})

const chartFuente = computed<FilaGrafico[]>(() => {
  const unidades = chartTipo.value === 'manzanos'
    ? filasManzanos.value
    : chartTipo.value === 'comunidades'
      ? filasComunidades.value
      : null
  if (unidades && unidades.length) {
    return unidades
      .map(u => ({ nombre: u.nombre, poblacion: u.personas ?? 0, viviendas: u.viviendas ?? 0, hogares: u.hogares ?? 0 }))
      .sort((a, b) => b.poblacion - a.poblacion)
  }
  return rows.value.map(r => ({ nombre: r.nombre, poblacion: r.poblacion ?? 0, viviendas: r.viviendas ?? 0, hogares: r.hogares ?? 0 }))
})

const topRows = computed(() => chartFuente.value.slice(0, 12))

const pieData = computed(() => chartFuente.value.filter(d => d.poblacion > 0))

const totalGrafico = computed(() => chartFuente.value.length)

// ═══════ MAPA COROPLETICO (leaflet + geojson del censo) ═══════
type NivelMapa = 'departamentos' | 'provincias' | 'municipios' | 'comunidades' | 'manzanos'

const mapaNivel = computed<NivelMapa>(() => {
  if (unidadSel.value?.tipo === 'manzano') return 'manzanos'
  if (unidadSel.value?.tipo === 'comunidad') return 'comunidades'
  if (filtroMun.value != null) return unidadesModo.value
  if (filtroProv.value) return 'municipios'
  if (filtroDepto.value != null) return 'provincias'
  if (scope.value === 'departamento') return 'provincias'
  return 'departamentos'
})

const mapaDatos = computed(() => {
  const datos = new Map<string | number, { poblacion: number; viviendas: number; hogares: number | null; personas_por_hogar: number | null }>()
  const nivel = mapaNivel.value
  if (nivel === 'comunidades') {
    for (const u of filasComunidades.value) datos.set(u.codigo_ine, { poblacion: u.personas ?? 0, viviendas: u.viviendas ?? 0, hogares: u.hogares ?? null, personas_por_hogar: u.personas_por_hogar ?? null })
  } else if (nivel === 'manzanos') {
    for (const u of filasManzanos.value) datos.set(u.codigo_ine, { poblacion: u.personas ?? 0, viviendas: u.viviendas ?? 0, hogares: u.hogares ?? null, personas_por_hogar: u.personas_por_hogar ?? null })
  } else {
    for (const r of rows.value) {
      const id = nivel === 'departamentos' ? r.id_departamento : (nivel === 'provincias' ? r.id_provincia : r.id_municipio)
      if (id != null) datos.set(Number(id), { poblacion: r.poblacion ?? 0, viviendas: r.viviendas ?? 0, hogares: r.hogares ?? null, personas_por_hogar: r.personas_por_hogar ?? null })
    }
  }
  return datos
})

/** Métrica pintada en la coropleta: población, viviendas, hogares o promedio de personas por hogar. */
const mapaMetrica = ref<'poblacion' | 'viviendas' | 'hogares' | 'pph'>('poblacion')
const etiquetaMetricaMapa = computed(() => (
  mapaMetrica.value === 'viviendas' ? 'Viviendas'
    : mapaMetrica.value === 'hogares' ? 'Hogares'
      : mapaMetrica.value === 'pph' ? 'Personas por hogar'
        : 'Población'
))

function valorMapa(d: { poblacion?: number; viviendas?: number; hogares?: number | null; personas_por_hogar?: number | null } | null | undefined): number {
  if (!d) return 0
  if (mapaMetrica.value === 'viviendas') return d.viviendas ?? 0
  if (mapaMetrica.value === 'hogares') return d.hogares ?? 0
  if (mapaMetrica.value === 'pph') return d.personas_por_hogar ?? 0
  return d.poblacion ?? 0
}

/** Redondea un valor de corte al número "bonito" más cercano de la escalera 1…10×10ᵏ. */
function corteRedondo(v: number): number {
  const mag = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / mag
  const escala = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10]
  const elegido = escala.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a))
  return Math.round(elegido * mag)
}

function calcularCortesMapa(counts: number[]): number[] {
  const vals = counts.filter(c => c > 0).sort((a, b) => a - b)
  if (!vals.length) return []
  const max = vals[vals.length - 1]
  const q = (p: number) => {
    const pos = (vals.length - 1) * p
    const lo = Math.floor(pos)
    const hi = Math.ceil(pos)
    return vals[lo] + (vals[hi] - vals[lo]) * (pos - lo)
  }
  /* 7 cortes (octavos) → hasta 8 clases de color. */
  let cortes = [...new Set([1, 2, 3, 4, 5, 6, 7].map(k => q(k / 8))
    .map(v => Math.max(1, Math.round(v)))
    .map(corteRedondo)
    .filter(c => c > 1 && c < max))].sort((a, b) => a - b)
  /* Si el último corte queda muy lejos del máximo (outliers: ej. casi todo el
   * municipio en 3–6 personas/hogar pero uno en 77), los cuantiles colapsan por
   * el redondeo y la última clase queda tipo "6 – 77", pintando igual un valor
   * moderado que el outlier. Partimos ese hueco con pasos geométricos
   (√(prev·max) redondeado a número bonito) hasta rellenar las 7 clases. */
  while (cortes.length > 0 && cortes.length < 7) {
    const prev = cortes[cortes.length - 1]
    if (max / prev < 2) break
    const siguiente = Math.max(prev + 1, corteRedondo(Math.sqrt(prev * max)))
    if (siguiente >= max) break
    cortes.push(siguiente)
    cortes = [...new Set(cortes)].sort((a, b) => a - b)
  }
  return cortes
}

/* Paleta por métrica: azules para población, verdes agua para viviendas, rosa para hogares, violeta para personas/hogar (índice 0 = sin datos). */
const PALETAS_MAPA: Record<'poblacion' | 'viviendas' | 'hogares' | 'pph', string[]> = {
  poblacion: ['#E5E7EB', '#DBEAFE', '#BFDBFE', '#93C5FD', '#60A5FA', '#3B82F6', '#2563EB', '#1D4ED8', '#1E3A8A'],
  viviendas: ['#E5E7EB', '#CCFBF1', '#99F6E4', '#5EEAD4', '#2DD4BF', '#14B8A6', '#0D9488', '#0F766E', '#134E4A'],
  hogares: ['#E5E7EB', '#FCE7F3', '#FBCFE8', '#F9A8D4', '#F472B6', '#EC4899', '#DB2777', '#BE185D', '#9D174D'],
  pph: ['#E5E7EB', '#EDE9FE', '#DDD6FE', '#C4B5FD', '#A78BFA', '#8B5CF6', '#7C3AED', '#6D28D9', '#5B21B6']
}

const paletaMapa = computed(() => PALETAS_MAPA[mapaMetrica.value])

/* ——— Escala del promedio personas/hogar: centrada en el promedio general ———
 * Los cuantiles fallan aquí: ~99% de las unidades vale 2–6 y los edificios con
 * población colectiva (hoteles, hospitales, internados: promedio 17–77) se comen
 * la cola de la escala. Las clases se generan alrededor del promedio general del
 * resumen actual (el de las tarjetas KPI): la clase CENTRAL equivale al promedio
 * del ámbito y el mapa es comparable entre municipios. Valores >= umbral (2x el
 * promedio, piso 10) NO son hogares reales: se marcan en rojo como dudosos. */
const pphCentro = computed(() => {
  const r = resumen.value?.personas_por_hogar
  if (r != null && r > 0) return r
  let sum = 0, n = 0
  mapaDatos.value.forEach(d => { const v = d.personas_por_hogar; if (v != null && v > 0) { sum += v; n++ } })
  return n ? Math.max(1, Math.round(sum / n)) : 4
})
const pphUmbralDudoso = computed(() => Math.max(10, pphCentro.value * 2))
const pphCortes = computed(() => {
  const c = Math.min(8, Math.max(2, pphCentro.value))
  const umb = pphUmbralDudoso.value
  return [...new Set([c - 2, c - 1, c, c + 1, umb - 1])].filter(x => x >= 1).sort((a, b) => a - b)
})

const mapaCortes = computed(() => {
  if (mapaMetrica.value === 'pph') return pphCortes.value
  const vals: number[] = []
  mapaDatos.value.forEach(d => { const v = valorMapa(d); if (v > 0) vals.push(v) })
  return calcularCortesMapa(vals)
})

function colorMapa(valor: number): string {
  const paleta = paletaMapa.value
  if (!valor || valor <= 0) return paleta[0]
  if (mapaMetrica.value === 'pph' && valor >= pphUmbralDudoso.value) return '#DC2626'
  const cortes = mapaCortes.value
  if (!cortes.length) return paleta[3]
  let clase = 0
  for (const c of cortes) {
    if (valor > c) clase++
    else break
  }
  return paleta[Math.min(1 + clase, paleta.length - 1)]
}

function maxMapa(): number {
  let m = 0
  mapaDatos.value.forEach(d => { const v = valorMapa(d); if (v > m) m = v })
  return m
}

const mapaLeyenda = computed(() => {
  const paleta = paletaMapa.value
  const cortes = mapaCortes.value
  const max = maxMapa()
  const leyenda: Array<{ color: string; etiqueta: string }> = [
    { color: paleta[0], etiqueta: 'Sin datos' }
  ]
  /* Promedio personas/hogar: leyenda fija centrada en el promedio general,
   * con la clase dudosa en rojo al final. */
  if (mapaMetrica.value === 'pph') {
    const centro = pphCentro.value
    const umb = pphUmbralDudoso.value
    const limitesPph = [0, ...cortes]
    for (let i = 0; i < limitesPph.length - 1; i++) {
      const desde = i === 0 ? 1 : limitesPph[i] + 1
      const hasta = limitesPph[i + 1]
      if (desde > hasta) continue
      const texto = desde === hasta ? `${formatNumber(desde)}` : `${formatNumber(desde)} – ${formatNumber(hasta)}`
      leyenda.push({
        color: paleta[Math.min(1 + i, paleta.length - 1)],
        etiqueta: desde <= centro && centro <= hasta ? `${texto} · promedio` : texto
      })
    }
    leyenda.push({ color: '#DC2626', etiqueta: `${formatNumber(umb)} o más · dudoso` })
    return leyenda
  }
  if (!cortes.length) {
    if (max > 0) leyenda.push({ color: paleta[3], etiqueta: max === 1 ? '1' : `1 – ${formatNumber(max)}` })
    return leyenda
  }
  /* Cortes como tope superior de cada clase: [1..c1], [c1+1..c2], ..., [ck+1..max]. */
  const limites = [0, ...cortes, max]
  for (let i = 0; i < limites.length - 1; i++) {
    const desde = i === 0 ? 1 : limites[i] + 1
    const hasta = limites[i + 1]
    if (desde > hasta) continue
    leyenda.push({
      color: paleta[Math.min(1 + i, paleta.length - 1)],
      etiqueta: desde === hasta ? formatNumber(desde) : `${formatNumber(desde)} – ${formatNumber(hasta)}`
    })
  }
  return leyenda
})

const mapContainer = ref<HTMLElement | null>(null)
const mapaWrap = ref<HTMLElement | null>(null)
const fullScreen = ref(false)

/** Alterna el modo pantalla completa. */
function toggleFullScreen() {
  fullScreen.value = !fullScreen.value
  if (fullScreen.value) {
    if (mapaWrap.value) {
      mapaWrap.value.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:9999'
      document.body.style.overflow = 'hidden'
      setTimeout(() => { if (mapa) mapa.invalidateSize() }, 100)
    }
  } else {
    if (mapaWrap.value) {
      mapaWrap.value.removeAttribute('style')
    }
    document.body.style.overflow = ''
    setTimeout(() => { if (mapa) mapa.invalidateSize() }, 100)
  }
}

let mapa: any = null
let capaMapa: any = null
let capaContorno: any = null
let mapaGeo: any = null
const mapaLoading = ref(false)
const mapaListo = ref(false)
const mapaError = ref('')
/** % de descarga del GeoJSON; null = sin dato (barra indeterminada). */
const mapaProgreso = ref<number | null>(null)
const mapaNivelActual = ref<NivelMapa | null>(null)

const mapaTotalGeo = computed(() => (mapaGeo && Array.isArray(mapaGeo.features)) ? mapaGeo.features.length : 0)

/** Con datos = unidades con valor > 0 para la métrica ACTIVA (no solo presentes en el mapa). */
const mapaConDatos = computed(() => {
  let n = 0
  if (!mapaGeo) return 0
  for (const f of mapaGeo.features) {
    const k = claveFeature(f)
    if (k == null) continue
    const d = mapaDatos.value.get(k)
    if (d && valorMapa(d) > 0) n++
  }
  return n
})

function claveFeature(f: any): string | number | null {
  const pr = f?.properties
  if (!pr) return null
  if (pr.id != null && pr.id !== '') return Number(pr.id)
  if (pr.codigo_ine != null && pr.codigo_ine !== '') return pr.codigo_ine
  return null
}

function escHtml(s: any): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function estiloMapa(feature: any) {
  const k = claveFeature(feature)
  const d = k != null ? mapaDatos.value.get(k) : null
  const count = valorMapa(d)
  const sel = unidadSel.value ? (feature?.properties?.codigo_ine === unidadSel.value.codigo_ine) : false
  /* En niveles de puntos (comunidades/manzanos) usar borde negro delgado para
   * que el marcador no se pierda sobre el fondo; los polígonos mantienen borde blanco. */
  const esPunto = String(feature?.geometry?.type || '').toLowerCase() === 'point'
  return {
    // Selección: casi negro + borde discontinuo. El rojo #DC2626 queda reservado
    // para la clase "dudoso" de la escala pph (líneas de colorMapa/leyenda), así
    // el orlo del punto seleccionado no se lee como una clase de dato.
    color: sel ? '#0F172A' : (esPunto ? '#000000' : '#ffffff'),
    weight: sel ? 3.5 : (esPunto ? 1 : 1),
    dashArray: sel ? '6 4' : undefined,
    opacity: 0.95,
    fillColor: colorMapa(count),
    fillOpacity: count > 0 ? 0.78 : 0.32
  }
}

function tooltipMapa(feature: any) {
  const k = claveFeature(feature)
  const d = k != null ? mapaDatos.value.get(k) : null
  const pr = feature?.properties || {}
  const nombre = escHtml(pr.nombre || '')
  const ine = pr.codigo_ine ? `<br>Código INE: <b>${escHtml(String(pr.codigo_ine))}</b>` : ''
  return `<b>${nombre}</b>${ine}<br>${metricaHtml('poblacion', 'Población', d?.poblacion)}<br>${metricaHtml('viviendas', 'Viviendas', d?.viviendas)}<br>${metricaHtml('hogares', 'Hogares', d?.hogares)}<br>${metricaHtml('pph', 'Personas/hog', d?.personas_por_hogar)}`
}

/** Etiqueta "Población/Viviendas/Hogares: n" resaltando la métrica activa del mapa; '—' si no hay dato. */
function metricaHtml(m: 'poblacion' | 'viviendas' | 'hogares' | 'pph', label: string, valor?: number | null): string {
  const activa = mapaMetrica.value === m
  const dudoso = m === 'pph' && valor != null && valor >= pphUmbralDudoso.value
  const estilo = dudoso
    ? 'font-weight:800;color:#DC2626'
    : activa ? 'font-weight:800;color:#0F172A' : 'font-weight:500;color:#94A3B8'
  return `<span style="${estilo}">${label}: ${valor == null ? '—' : formatNumber(valor)}${dudoso ? ' ⚠' : ''}</span>`
}

function actualizarEstilosMapa() {
  if (!capaMapa) return
  capaMapa.eachLayer((layer: any) => {
    try { layer.setStyle(estiloMapa(layer.feature)) } catch { /* noop */ }
  })
}

const etiquetaNivelMapa: Record<NivelMapa, string> = {
  departamentos: 'departamento', provincias: 'provincia', municipios: 'municipio',
  comunidades: 'comunidad', manzanos: 'manzano'
}

async function drillMapa(feature: any) {
  const nivel = mapaNivelActual.value
  const pr = feature?.properties || {}
  try {
    if (nivel === 'departamentos') {
      filtroDepto.value = Number(pr.id)
      await onDeptoChange()
    } else if (nivel === 'provincias') {
      filtroProv.value = Number(pr.id)
      await onProvChange()
    } else if (nivel === 'municipios') {
      filtroMun.value = Number(pr.id)
      onMunChange()
    } else if (nivel === 'comunidades') {
      unidadesModo.value = 'comunidades'
      filtroCom.value = pr.codigo_ine
      onComChange()
    } else if (nivel === 'manzanos') {
      unidadesModo.value = 'manzanos'
      filtroManz.value = pr.codigo_ine
      onManzChange()
    }
  } catch (e) {
    console.error('[CensoMapa] drillMapa:', e)
  }
}

async function cargarMapa() {
  if (!mapa || !capaMapa) return
  const nivel = mapaNivel.value
  mapaLoading.value = true
  mapaError.value = ''
  mapaProgreso.value = null
  const reportarProgreso = (loaded: number, total: number) => {
    if (total > 0) mapaProgreso.value = Math.min(100, (loaded / total) * 100)
  }
  try {
    let fc: any = null
    if (nivel === 'departamentos' || nivel === 'provincias') {
      const geo = await getMunicipiosGeoJson()
      fc = disolverPor(geo, nivel === 'departamentos' ? 'departamento' : 'provincia')
      if (nivel === 'provincias' && filtroDepto.value != null) {
        fc = { ...fc, features: fc.features.filter((f: any) => Number(f.properties?.departamento?.id) === Number(filtroDepto.value)) }
      }
    } else if (nivel === 'municipios') {
      const geo = await getMunicipiosGeoJson()
      fc = filtrarGeoJson(geo, { idDepartamento: filtroDepto.value, idProvincia: filtroProv.value, idMunicipio: null })
    } else if (nivel === 'comunidades') {
      fc = await getComunidadesGeoJson(filtroMun.value ?? undefined, reportarProgreso)
    } else {
      fc = await getManzanosGeoJson(filtroMun.value ?? undefined, reportarProgreso)
    }
    mapaGeo = fc
    mapaNivelActual.value = nivel
    capaMapa.clearLayers()
    capaMapa.addData(fc)
    actualizarEstilosMapa()
    await cargarContorno(nivel)
    try {
      const b = capaMapa.getBounds()
      if (b && b.isValid()) mapa.fitBounds(b, { padding: [30, 30], maxZoom: 10 })
    } catch { /* noop */ }
  } catch (e: any) {
    const esTimeout = e?.code === 'ECONNABORTED' || /timeout/i.test(e?.message || '')
    mapaError.value = esTimeout
      ? 'La descarga del mapa tardó demasiado. Pulsa Reintentar.'
      : (e?.message || 'Error al cargar el mapa')
  } finally {
    mapaLoading.value = false
    mapaProgreso.value = null
  }
}

async function cargarContorno(nivel: NivelMapa) {
  if (!capaContorno) return
  capaContorno.clearLayers()
  let features: any[] = []
  try {
    if (nivel === 'comunidades' || nivel === 'manzanos') {
      const munId = filtroMun.value
      if (munId != null) {
        const geo = await getMunicipiosGeoJson()
        features = geo.features.filter((f: any) => Number(f.properties?.id) === Number(munId))
      }
    } else if (nivel === 'municipios') {
      const provId = filtroProv.value
      if (provId != null) {
        const geo = await getMunicipiosGeoJson()
        features = disolverPor(geo, 'provincia').features.filter((f: any) => Number(f.properties?.id) === Number(provId))
      }
    } else if (nivel === 'provincias') {
      const deptoId = filtroDepto.value
      if (deptoId != null) {
        const geo = await getMunicipiosGeoJson()
        features = disolverPor(geo, 'departamento').features.filter((f: any) => Number(f.properties?.id) === Number(deptoId))
      }
    }
  } catch { /* contorno opcional: no debe romper el mapa */ }
  if (features.length) capaContorno.addData({ type: 'FeatureCollection', features })
}

async function initMapa() {
  if (!mapContainer.value || mapa) return
  const L: any = await import('leaflet')
  await import('leaflet/dist/leaflet.css')
  /* El pin por defecto de Leaflet (GeoJSON con geometría Point en el nivel
   * "Comunidades"): Vite inlinea las imágenes del paquete como data-URI en el
   * CSS de producción, por lo que la autodetección de ruta de `Icon.Default`
   * falla y el icono queda como `marker-icon.png` relativo (404). Se fijan las
   * URLs importadas explícitamente para que funcione igual en dev y en dominio. */
  L.Icon.Default.mergeOptions({
    iconUrl: markerIconUrl,
    iconRetinaUrl: markerIcon2xUrl,
    shadowUrl: markerShadowUrl
  })
  /* `Icon.Default._getIconUrl()` devuelve `imagePath + iconUrl` (leaflet-src.esm.js),
   * así que una ruta autodetectada se antepondría a la URL importada y rompería el
   * icono. Fijándola en '' la detección queda anulada y se usa la URL literal. */
  L.Icon.Default.imagePath = ''
  await nextTick()
  if (!mapContainer.value) return
  const map = L.map(mapContainer.value, {
    center: [-17.7833, -63.1821],
    zoom: 6,
    zoomControl: true,
    attributionControl: false
  })
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(map)
  capaMapa = L.geoJSON(null, {
    style: (f: any) => estiloMapa(f),
    /* Puntos (comunidades/manzanos): círculo coloreado por la escala de la métrica
     * activa, con borde negro delgado. circleMarker acepta setStyle(), así que
     * actualizarEstilosMapa() repinta el color al cambiar de métrica o de datos. */
    pointToLayer: (f: any, latlng: any) => L.circleMarker(latlng, { radius: 6, ...estiloMapa(f) }),
    onEachFeature: (feature: any, layer: any) => {
      layer.bindTooltip(() => tooltipMapa(feature), { direction: 'top', offset: [0, -6], opacity: 0.92, sticky: true })
      layer.bindPopup(() => {
        const k = claveFeature(feature)
        const d = k != null ? mapaDatos.value.get(k) : null
        const pr = feature?.properties || {}
        const nombre = escHtml(pr.nombre || '')
        const jer = []
        if (pr.departamento?.codigo_ine) {
          jer.push(`Depto ${escHtml(String(pr.departamento.nombre))}: ${escHtml(String(pr.departamento.codigo_ine))}`)
        }
        if (pr.provincia?.codigo_ine) {
          jer.push(`Prov. ${escHtml(String(pr.provincia.nombre))}: ${escHtml(String(pr.provincia.codigo_ine))}`)
        }
        if (pr.municipio?.codigo_ine) {
          jer.push(`Mun. ${escHtml(String(pr.municipio.nombre))}: ${escHtml(String(pr.municipio.codigo_ine))}`)
        }
        if (pr.codigo_ine) {
          jer.push(`Código: <span class="mapa-popup-ine">${escHtml(String(pr.codigo_ine))}</span>`)
        }
        return `<div class="mapa-popup"><b>${nombre}</b>` +
          `<span class="mapa-popup-sub">${tipoLargo(etiquetaNivelMapa[mapaNivelActual.value ?? 'departamentos'])}</span>` +
          (jer.length ? `<span class="mapa-popup-ine-line">${jer.join(' · ')}</span>` : '') +
          `<div class="mapa-popup-count">${metricaHtml('poblacion', 'Población', d?.poblacion)} · ${metricaHtml('viviendas', 'Viviendas', d?.viviendas)} · ${metricaHtml('hogares', 'Hogares', d?.hogares)} · ${metricaHtml('pph', 'Personas/hog', d?.personas_por_hogar)}</div>` +
          (d ? '' : `<span class="mapa-popup-sub">Sin datos censados</span>`) +
          `<span class="mapa-popup-hint">Haz clic para profundizar</span></div>`
      }, { maxWidth: 300 })
      layer.on('click', () => { void drillMapa(feature) })
    }
  }).addTo(map)
  capaContorno = L.geoJSON(null, {
    style: () => ({ color: '#334155', weight: 2.2, opacity: 1, fill: false }),
    interactive: false
  }).addTo(map)
  mapa = map
  mapaListo.value = true
  await cargarMapa()
  setTimeout(() => map.invalidateSize(), 300)
}

watch(mapaNivel, () => { void cargarMapa() })
watch([mapaDatos, mapaCortes, mapaMetrica, () => unidadSel.value?.codigo_ine], () => { actualizarEstilosMapa() })

const COLORS = ['#3B82F6', '#0F766E', '#f59e0b', '#7C3AED', '#DC2626', '#0369A1', '#16A34A', '#94A3B8', '#ec4899']

async function initCharts() {
  if (echarts) return
  echarts = await import('echarts/core')
  const { BarChart, PieChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  echarts.use([BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])
  refreshCharts()
}

function vincularObserver() {
  resizeObserver?.disconnect()
  resizeObserver = new ResizeObserver(() => instancias.forEach(c => c.resize()))
  ;[chBar.value, chPie.value].forEach(el => { if (el) resizeObserver!.observe(el) })
}

function descargar(key: string) {
  const c = instancias.get(key)
  if (!c) return
  const url = c.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#ffffff' })
  const a = document.createElement('a')
  a.href = url
  a.download = `censo_${key}.png`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

function updateBar() {
  const c = instancias.get('bar')
  if (!c) return
  const data = topRows.value
  if (!data.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (val: number) => formatNumber(val) },
    legend: { top: 0, textStyle: { fontSize: 11 } },
    grid: { left: '3%', right: '8%', bottom: '3%', top: '12%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { fontSize: 11, formatter: (v: number) => formatNumber(v) } },
    yAxis: { type: 'category', data: data.map(r => r.nombre).reverse(), axisLabel: { fontSize: 11, width: 100, overflow: 'truncate' } },
    series: [
      {
        name: 'Población',
        type: 'bar',
        data: data.map(r => r.poblacion ?? 0).reverse(),
        barWidth: '26%',
        itemStyle: { color: '#3B82F6', borderRadius: [0, 4, 4, 0] }
      },
      {
        name: 'Viviendas',
        type: 'bar',
        data: data.map(r => r.viviendas ?? 0).reverse(),
        barWidth: '26%',
        itemStyle: { color: '#0F766E', borderRadius: [0, 4, 4, 0] }
      },
      {
        name: 'Hogares',
        type: 'bar',
        data: data.map(r => r.hogares ?? 0).reverse(),
        barWidth: '26%',
        itemStyle: { color: '#DB2777', borderRadius: [0, 4, 4, 0] }
      }
    ]
  }, true)
}

function updatePie() {
  const c = instancias.get('pie')
  if (!c) return
  const data = pieData.value.map(d => ({ name: d.nombre, value: d.poblacion }))
  if (!data.length) { c.clear(); return }
  c.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, type: 'scroll', textStyle: { fontSize: 11 } },
    color: COLORS,
    series: [{
      type: 'pie',
      radius: ['42%', '70%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data
    }]
  }, true)
}

function refreshCharts() {
  if (!echarts) return
  const pares: Array<[string, HTMLElement | null]> = [['bar', chBar.value], ['pie', chPie.value]]
  let reinstalar = false
  pares.forEach(([key, el]) => {
    if (!el) return
    const c = instancias.get(key)
    if (c && c.getDom() !== el) {
      c.dispose()
      instancias.delete(key)
      reinstalar = true
    }
    if (!instancias.has(key)) {
      instancias.set(key, echarts.init(el))
      reinstalar = true
    }
  })
  if (reinstalar) vincularObserver()
  updateBar()
  updatePie()
}

watch(() => [rows.value, resumen.value], () => {
  currentPage.value = 1
  refreshCharts()
})

watch(chartFuente, () => {
  refreshCharts()
})

// ═══════ TABLA: ORDEN / BUSQUEDA / PAGINADO / CSV ═══════
const searchQueryTable = ref('')
const sortField = ref('nombre')
const sortDirection = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)
const itemsPerPage = 10

function sort(field: string) {
  if (sortField.value === field) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = field
    sortDirection.value = 'asc'
  }
}

const filtered = computed(() => {
  let result = filasTabla.value
  if (searchQueryTable.value) {
    const q = searchQueryTable.value.toLowerCase().trim()
    result = result.filter(r =>
      r.nombre.toLowerCase().includes(q) ||
      r.codigoIne.toLowerCase().includes(q) ||
      r.deptoTxt.toLowerCase().includes(q) ||
      r.provTxt.toLowerCase().includes(q) ||
      r.munTxt.toLowerCase().includes(q)
    )
  }
  return [...result].sort((a, b) => {
    let aVal: any = (a as any)[sortField.value]
    let bVal: any = (b as any)[sortField.value]
    if (aVal == null) aVal = ''
    if (bVal == null) bVal = ''
    if (typeof aVal === 'string') aVal = aVal.toLowerCase()
    if (typeof bVal === 'string') bVal = bVal.toLowerCase()
    if (aVal < bVal) return sortDirection.value === 'asc' ? -1 : 1
    if (aVal > bVal) return sortDirection.value === 'asc' ? 1 : -1
    return 0
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / itemsPerPage)))
const paginated = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  return filtered.value.slice(start, start + itemsPerPage)
})

function formatCell(field: string, r: FilaView): string {
  const v = (r as any)[field]
  return typeof v === 'number' ? formatNumber(v) : (v ?? '-')
}

function valorCSV(col: Columna, r: FilaView): string {
  if (col.key === 'nivel') return tipoLargo(r.nivel)
  if (col.key === 'depto' || col.key === 'prov' || col.key === 'mun') {
    return ((r as any)[col.field] as string || '').replace(/\n/g, ' · ')
  }
  const v = (r as any)[col.field]
  return typeof v === 'number' ? String(v) : (v ?? '')
}

function exportToCSV() {
  const headers = columnas.value.map(c => c.label).join(',')
  const rowsCsv = filtered.value.map(r =>
    columnas.value.map(c => `"${valorCSV(c, r).replace(/"/g, '""')}"`).join(',')
  )
  const csv = [headers, ...rowsCsv].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `censo_poblacion_${new Date().toISOString().split('T')[0]}.csv`
  link.click()
}

// ═══════ CARGA ═══════
function aplicarUnidadSel() {
  if (filtroManz.value) {
    const mz = filasManzanos.value.find(x => x.codigo_ine === filtroManz.value)
    if (mz) {
      unidadSel.value = {
        tipo: 'manzano', codigo_ine: mz.codigo_ine, nombre: mz.nombre,
        id_departamento: mz.id_departamento, id_provincia: mz.id_provincia, id_municipio: mz.id_municipio
      }
      tablaModo.value = 'unidad'
      return
    }
  }
  if (filtroCom.value) {
    const c = filasComunidades.value.find(x => x.codigo_ine === filtroCom.value)
    if (c) {
      unidadSel.value = {
        tipo: 'comunidad', codigo_ine: c.codigo_ine, nombre: c.nombre,
        id_departamento: c.id_departamento, id_provincia: c.id_provincia, id_municipio: c.id_municipio
      }
      tablaModo.value = 'unidad'
      return
    }
  }
  limpiarUnidad()
}

function onComChange() {
  unidadesModo.value = 'comunidades'
  filtroManz.value = null
  aplicarUnidadSel()
  load()
}

function onManzChange() {
  unidadesModo.value = 'manzanos'
  aplicarUnidadSel()
  load()
}

async function cambiarModoUnidades(modo: UnidadesModo) {
  if (unidadesModo.value === modo) return
  unidadesModo.value = modo
  limpiarUnidad()
  unidadesLoading.value = true
  const ini = Date.now()
  try {
    if (filtroMun.value != null) await cargarUnidades(filtroMun.value)
    await load()
  } finally {
    const rest = 400 - (Date.now() - ini)
    if (rest > 0) await new Promise(r => setTimeout(r, rest))
    unidadesLoading.value = false
  }
}

async function onDeptoChange() {
  limpiarUnidad()
  resetTabla()
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  load()
}

async function onProvChange() {
  limpiarUnidad()
  resetTabla()
  filtroMun.value = null
  if (filtroProv.value && filtroDepto.value) await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
  load()
}

function onMunChange() {
  limpiarUnidad()
  resetTabla()
  load()
}


/* Búsqueda rápida (sugerencias geo) */
const qRapida = ref('')
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMunGeo = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() { if (todosMunGeo.value.length || geoCargando) return; geoCargando = true; try { todosMunGeo.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false } }
const todasProvGeo = computed(() => { const m = new Map<number, any>(); for (const x of todosMunGeo.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(qRapida.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = scope.value === 'municipio'; const esDepto = scope.value === 'departamento'
  if (!esMunicipal) {
    if (scope.value === 'nacional') for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMunGeo.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' · '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
    for (const p of todasProvGeo.value) { if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) }) }
  }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (scope.value !== 'nacional') return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (scope.value === 'municipio') return
  if (scope.value === 'nacional') { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = scope.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null; limpiarUnidad(); resetTabla(); load()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (scope.value === 'municipio') return
  if (scope.value === 'nacional') { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = scope.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id; onMunChange()
}
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; qRapida.value = s.val; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter' && qActIdx.value >= 0) { ev.preventDefault(); elegirSugg(sugerencias.value[qActIdx.value]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(qRapida.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

function clearGeograficos() {
  limpiarUnidad()
  resetTabla()
  filtroDepto.value = scope.value === 'departamento' ? auth.idDepartamento : null
  filtroProv.value = scope.value === 'municipio' ? auth.idProvincia : null
  filtroMun.value = scope.value === 'municipio' ? auth.idMunicipio : null
  qRapida.value = ''
  qAbierto.value = false
  load()
}

const refreshing = ref(false)

/** Reintenta descargar todo lo que haya fallado, conservando los filtros aplicados. */
async function refrescar() {
  if (refreshing.value) return
  refreshing.value = true
  try {
    comKey = ''
    manKey = ''
    filasComunidades.value = []
    filasManzanos.value = []
    cacheProvincias.value = null
    cacheMunicipios.value = null

    if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
    if (filtroDepto.value && !catalogos.provincias.length) await catalogos.fetchProvincias(filtroDepto.value)
    if (filtroProv.value && filtroDepto.value && !catalogos.municipios.length) {
      await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
    }
    await cargarProvincias()
    await cargarMunicipios()
    await load()
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'Error al refrescar los datos del censo'
  } finally {
    refreshing.value = false
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    let resumenR: ResumenPoblacion
    let rowsR: ResumenPoblacion[]
    if (filtroMun.value) {
      resumenR = await censoService.municipio(filtroMun.value)
      rowsR = [resumenR]
    } else if (filtroProv.value) {
      rowsR = await censoService.porMunicipios({
        id_departamento: filtroDepto.value ?? undefined,
        id_provincia: filtroProv.value
      })
      resumenR = await censoService.provincia(filtroProv.value)
    } else if (filtroDepto.value) {
      rowsR = await censoService.porProvincias({ id_departamento: filtroDepto.value })
      resumenR = await censoService.departamento(filtroDepto.value)
    } else {
      rowsR = await censoService.porDepartamentos()
      resumenR = await censoService.resumenNacional()
    }
    rows.value = rowsR
    resumen.value = resumenR
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'Error al cargar datos del censo'
    rows.value = []
    resumen.value = null
  } finally {
    loading.value = false
  }

  if (filtroMun.value) cargarUnidades(filtroMun.value)

  unidadDetalle.value = null
  if (unidadSel.value) {
    try {
      unidadDetalle.value = unidadSel.value.tipo === 'manzano'
        ? await censoService.poblacionManzano(unidadSel.value.codigo_ine)
        : await censoService.poblacionComunidad(unidadSel.value.codigo_ine)
    } catch {
      unidadDetalle.value = null
    }
  }

  await nextTick()
  refreshCharts()
}

onMounted(async () => {
  if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  cargarProvincias()
  cargarMunicipios()
  if (scope.value === 'departamento' || scope.value === 'municipio') {
    filtroDepto.value = auth.idDepartamento
    // Rol 9: provincia/municipio son filtros opcionales, se dejan sin seleccionar.
    filtroProv.value = scope.value === 'municipio' ? auth.idProvincia : null
    filtroMun.value = scope.value === 'municipio' ? auth.idMunicipio : null
    if (filtroDepto.value) {
      await catalogos.fetchProvincias(filtroDepto.value)
    }
    if (filtroProv.value && filtroDepto.value) {
      await catalogos.fetchMunicipios(filtroProv.value, filtroDepto.value)
    }
  }
  await load()
  await nextTick()
  initCharts()
  initMapa()
})

onBeforeUnmount(() => {
  window.clearTimeout(searchTimer)
  resizeObserver?.disconnect()
  instancias.forEach(c => c.dispose())
  instancias.clear()
  echarts = null
  if (mapa) { mapa.remove(); mapa = null }
})
</script>

<style scoped>
.censo-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.page-header {
  display: flex; align-items: flex-start; justify-content: space-between;
  margin-bottom: 20px; gap: 20px; flex-wrap: wrap;
}
.page-title { font-size: 24px; font-weight: 800; color: var(--gray-900); letter-spacing: -0.03em; }
.page-subtitle { color: var(--gray-500); font-size: 14px; margin-top: 4px; }

/* ═══ BUSCADOR GLOBAL ═══ */
.search-wrap { flex: 1; max-width: 460px; min-width: 280px; }
.global-search { position: relative; }
.global-search .search-ico {
  position: absolute; left: 14px; top: 50%; transform: translateY(-50%);
  color: var(--gray-400); pointer-events: none;
}
.global-search input {
  width: 100%; padding: 12px 40px; border: 1px solid var(--gray-200);
  border-radius: 12px; font-size: 14px; color: var(--gray-800);
  background: var(--white); box-shadow: var(--shadow-sm); transition: border-color 0.2s, box-shadow 0.2s;
}
.global-search input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-50); }
.search-clear {
  position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
  display: inline-flex; padding: 4px; border: none; background: none;
  color: var(--gray-400); cursor: pointer;
}
.search-clear:hover { color: var(--gray-700); }
.search-spin {
  position: absolute; right: 14px; top: 50%; transform: translateY(-50%);
  color: var(--primary); animation: spin 1s linear infinite; pointer-events: none;
}
@keyframes spin { to { transform: translateY(-50%) rotate(360deg); } }

.search-results {
  position: absolute; top: calc(100% + 6px); left: 0; right: 0; z-index: 60;
  background: var(--white); border: 1px solid var(--gray-200); border-radius: 12px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.12); max-height: 380px; overflow-y: auto;
  padding: 8px;
}
.search-group + .search-group { margin-top: 6px; border-top: 1px solid var(--gray-50); padding-top: 6px; }
.search-group-label {
  display: flex; justify-content: space-between; padding: 4px 8px;
  font-size: 11px; font-weight: 700; color: var(--gray-400); text-transform: uppercase; letter-spacing: 0.5px;
}
.search-group-label b { color: var(--gray-300); font-weight: 700; }
.search-item {
  display: flex; align-items: center; gap: 10px; width: 100%;
  padding: 8px 10px; border: none; background: none; border-radius: 8px; cursor: pointer; text-align: left;
}
.search-item:hover { background: var(--gray-50); }
.si-badge {
  flex-shrink: 0; font-size: 10px; font-weight: 700; letter-spacing: 0.5px;
  padding: 3px 7px; border-radius: 6px; color: var(--white);
}
.si-badge.departamento { background: #3B82F6; }
.si-badge.provincia { background: #0F766E; }
.si-badge.municipio { background: #7C3AED; }
.si-badge.comunidad { background: #f59e0b; }
.si-badge.manzano { background: #DC2626; }
.si-nombre { flex: 1; font-size: 13px; color: var(--gray-800); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.si-ine { font-size: 11px; color: var(--gray-400); font-family: monospace; }

/* Filters */
.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}
.filtros-row {
  display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end;
}
.filtro-group {
  display: flex; flex-direction: column; gap: 4px; min-width: 170px; flex: 1;
}
.filtro-group label {
  font-size: 11px; font-weight: 600; color: var(--gray-500);
  text-transform: uppercase; letter-spacing: 0.5px;
}
.filtro-group .input {
  padding: 8px 12px; border: 1px solid var(--gray-200); border-radius: var(--radius-md);
  font-size: 13px; background: var(--white); color: var(--gray-800); transition: border-color 0.2s;
}
.filtro-group .input:focus { border-color: var(--primary); outline: none; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
.filtro-group .input:disabled { background: var(--gray-100); color: var(--gray-400); cursor: not-allowed; }

/* Búsqueda rápida */
.filtro-buscador { min-width: 240px; flex: 1.4; position: relative; }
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
.filtros-actions { display: flex; gap: 8px; align-items: flex-end; padding-bottom: 2px; }
    .filtros-actions .btn { display: inline-flex; align-items: center; gap: 6px; }
    .refresh-ico { flex: none; }
    .refresh-ico.is-spinning { animation: refreshSpin 0.9s linear infinite; }
    @keyframes refreshSpin { to { transform: rotate(360deg); } }

.filtro-unit-switch { flex: 0 1 auto; min-width: 180px; }
.unit-switch {
  display: inline-flex; flex-wrap: wrap; gap: 2px; background: var(--gray-100);
  border-radius: 9px; padding: 3px; border: 1px solid var(--gray-200);
  align-self: flex-start;
}
.unit-switch button {
  border: none; background: none; padding: 6px 10px; border-radius: 7px;
  font-size: 12px; font-weight: 600; color: var(--gray-500); cursor: pointer;
  transition: background 0.2s, color 0.2s, box-shadow 0.2s; white-space: nowrap;
}
.unit-switch button:hover { color: var(--gray-800); }
.unit-switch button.active {
  background: var(--white); color: var(--primary); box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);
}

.datos-strip {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--gray-200);
}
.strip-chip {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px;
  border-radius: 999px; font-size: 12px; font-weight: 600;
}
.strip-all { background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0; }
.strip-filter { background: var(--primary-50); color: var(--primary); border: 1px solid var(--primary-200); font-weight: 500; }
.strip-unit { background: #fff7ed; color: #c2410c; border: 1px solid #fed7aa; }
.strip-x { display: inline-flex; border: none; background: none; color: inherit; cursor: pointer; padding: 0; margin-left: 2px; }
.strip-x:hover { color: #9a3412; }

.sync-banner {
  display: flex; align-items: center; gap: 10px; padding: 14px 18px;
  border-radius: var(--radius-md); font-size: 13px; font-weight: 500; margin-bottom: 16px;
}
.sync-banner.error { background: var(--danger-light); color: var(--danger); }

.loading-area { display: flex; justify-content: center; padding: 60px 0; }
.loading-initial { flex-direction: column; align-items: center; gap: 14px; padding: 80px 20px; }
.loading-initial-text { display: flex; flex-direction: column; align-items: center; gap: 4px; line-height: 1.4; text-align: center; }
.loading-initial-text strong { font-size: 15px; font-weight: 700; color: var(--gray-800); }
.loading-initial-text span { font-size: 13px; color: var(--gray-500); }

/* KPIs */
.kpi-context { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.kpi-context-badge {
  font-size: 11px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase;
  padding: 3px 10px; border-radius: 999px; background: #EFF6FF; color: #0369A1; border: 1px solid #BFDBFE;
}
.kpi-context-name { font-size: 13px; font-weight: 600; color: var(--gray-700, #334155); }
.kpi-grid {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 20px;
}
.kpi-card {
  background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg);
  padding: 18px; display: flex; align-items: center; gap: 14px;
  box-shadow: var(--shadow-sm);
}
.kpi-icon {
  width: 44px; height: 44px; border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.kpi-content { display: flex; flex-direction: column; min-width: 0; }
.kpi-value { font-size: 20px; font-weight: 700; color: var(--gray-900); line-height: 1.2; }
.kpi-label { font-size: 11px; color: var(--gray-500); font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* ═══════ UNIDAD SELECCIONADA (tarjeta clara) ═══════ */
.unidad-card {
  position: relative; display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
  background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg);
  padding: 16px 20px 16px 26px; margin-bottom: 20px; box-shadow: var(--shadow-sm);
  overflow: hidden;
}
.unidad-card::before {
  content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 5px;
  background: linear-gradient(180deg, #f59e0b, #b45309);
}
.unidad-card.manzano::before { background: linear-gradient(180deg, #ef4444, #b91c1c); }
.unidad-icon {
  width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: #fffbeb; color: #b45309;
}
.unidad-card.manzano .unidad-icon { background: #fef2f2; color: #b91c1c; }
.unidad-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.unidad-tag { font-size: 11px; font-weight: 800; color: #b45309; text-transform: uppercase; letter-spacing: 0.5px; }
.unidad-card.manzano .unidad-tag { color: #b91c1c; }
.unidad-nombre { font-size: 17px; font-weight: 700; color: var(--gray-900); margin: 0; }
.unidad-ine { font-size: 12px; color: var(--gray-500); font-family: monospace; }
.unidad-stats { display: flex; gap: 14px; }
.unidad-stat {
  display: flex; flex-direction: column; align-items: flex-start; gap: 2px;
  background: var(--gray-50); border: 1px solid var(--gray-100); border-radius: 10px; padding: 8px 14px;
}
.unidad-stat b { font-size: 17px; color: var(--gray-900); }
.unidad-stat span { font-size: 11px; color: var(--gray-500); }

/* Charts */
.charts-row {
  display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;
}
.chart-card {
  background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg);
  padding: 20px 24px; box-shadow: var(--shadow-sm);
}
.card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; gap: 12px; }
.chart-note { display: flex; align-items: center; gap: 8px; margin-top: 2px; }
.chart-note em { font-size: 12px; font-style: italic; color: var(--gray-500); }
.chart-card h3 { font-size: 14px; font-weight: 600; color: var(--gray-700); margin: 0; }
.dl-btn {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: 6px; border: 1px solid var(--gray-200);
  background: var(--white); color: var(--gray-500); cursor: pointer; transition: color 0.2s, border-color 0.2s;
}
.dl-btn:hover { color: var(--primary); border-color: var(--primary); }
.chart-container { height: 320px; }

/* ═══════ MAPA COROPLETICO ═══════ */
.map-card {
  background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg);
  padding: 20px 24px; box-shadow: var(--shadow-sm); margin-bottom: 20px;
}
.map-card h3 { font-size: 14px; font-weight: 600; color: var(--gray-700); margin: 0; }
.mapa-wrap {
  position: relative; border-radius: var(--radius); overflow: hidden; height: 460px;
  border: 1px solid var(--gray-100);
}
.mapa-wrap .leaflet-map { width: 100%; height: 100%; position: relative; z-index: 1; }
.mapa-wrap :deep(.leaflet-container) { width: 100%; height: 100%; }
.mapa-wrap :deep(.leaflet-interactive:focus) { outline: none; }
.mapa-wrap :deep(.leaflet-container:focus) { outline: none; }
.mapa-legend {
  position: absolute; left: 12px; bottom: 12px; z-index: 500;
  background: rgba(255, 255, 255, 0.94); border: 1px solid var(--gray-200);
  border-radius: 10px; padding: 10px 12px; box-shadow: var(--shadow-sm);
  font-size: 11px; color: var(--gray-600); max-width: 240px;
}
.legend-title { font-weight: 700; font-size: 11px; color: var(--gray-700); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.03em; }
.legend-item { display: flex; align-items: center; gap: 8px; line-height: 1.7; }
.legend-swatch { width: 12px; height: 12px; border-radius: 3px; flex-shrink: 0; }
.legend-note { margin-top: 6px; color: var(--gray-400); font-size: 10px; }

.btn-fullscreen-overlay {
  position: absolute; top: 12px; right: 12px; z-index: 1001;
  width: 36px; height: 36px; border-radius: var(--radius-md);
  background: rgba(255,255,255,0.9); backdrop-filter: blur(8px);
  border: 1px solid var(--gray-200); box-shadow: 0 2px 8px rgba(0,0,0,0.15);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background 0.2s, transform 0.2s;
}
.btn-fullscreen-overlay:hover {
  background: var(--white); transform: scale(1.05);
}

.map-loading-overlay {
    position: absolute; inset: 0; z-index: 600;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
    background: rgba(248, 250, 252, 0.75); color: var(--gray-500); font-size: 13px;
    backdrop-filter: blur(2px);
    }
    .map-progress { width: 260px; max-width: 80%; display: flex; flex-direction: column; gap: 8px; }
    .map-progress-track { height: 8px; background: var(--gray-200); border-radius: 999px; overflow: hidden; }
    .map-progress-bar {
      height: 100%; background: var(--primary); border-radius: 999px;
      transition: width 0.25s ease;
    }
    .map-progress-bar.is-indeterminate {
      width: 40%; animation: mapProgressSlide 1.2s ease-in-out infinite;
    }
    @keyframes mapProgressSlide {
      0% { margin-left: -45%; }
      100% { margin-left: 105%; }
    }
    .map-progress-label { font-size: 12px; color: var(--gray-500); text-align: center; }
.map-error {
    position: absolute; left: 50%; top: 12px; transform: translateX(-50%); z-index: 600;
    background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA;
    padding: 8px 14px; border-radius: 8px; font-size: 12px; max-width: 90%;
    display: flex; align-items: center; gap: 8px;
    }
.mapa-popup { font-size: 13px; }
.mapa-popup b { font-size: 14px; color: var(--gray-900); }
.mapa-popup-sub { display: block; color: var(--gray-500); font-size: 11px; margin-top: 2px; }
.mapa-popup-ine-line { display: block; margin-top: 3px; color: var(--gray-400); font-size: 10px; line-height: 1.5; }
.mapa-popup-ine { font-size: 10px; font-weight: 700; color: var(--gray-700); }
.mapa-popup-count { margin-top: 6px; color: var(--gray-700); }
.mapa-popup-hint { display: block; margin-top: 6px; color: var(--gray-400); font-size: 10px; }

/* ═══════ TABLA ═══════ */
.table-card {
  background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-sm);
  border: 1px solid var(--gray-100);
}
.table-toolbar {
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 16px; border-bottom: 1px solid var(--gray-100);
}
.search-box { position: relative; display: flex; align-items: center; flex: 1; max-width: 360px; }
.search-box svg { position: absolute; left: 12px; color: var(--gray-400); pointer-events: none; }
.search-box input {
  width: 100%; padding: 10px 36px 10px 40px; border: 1px solid var(--gray-200);
  border-radius: var(--radius); font-size: 14px; color: var(--gray-800);
}
.search-box input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-50); }
.search-box .btn-icon-sm {
  position: absolute; right: 8px; display: inline-flex; padding: 4px; border: none;
  background: none; color: var(--gray-400); cursor: pointer;
}
.toolbar-actions { display: flex; align-items: center; gap: 12px; }
.filter-count { font-size: 12px; color: var(--gray-500); font-weight: 500; }

.vista-switch {
  display: inline-flex; gap: 2px; background: var(--gray-100);
  border-radius: 9px; padding: 3px; border: 1px solid var(--gray-200);
}
.vista-switch button {
  border: none; background: none; padding: 6px 14px; border-radius: 7px;
  font-size: 12px; font-weight: 600; color: var(--gray-500); cursor: pointer;
  transition: background 0.2s, color 0.2s, box-shadow 0.2s;
}
.vista-switch button:hover { color: var(--gray-800); }
.vista-switch button.active {
  background: var(--white); color: var(--primary); box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);
}

.unid-loading-bar {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 16px; margin-bottom: 14px;
  border: 1px solid #bfdbfe; border-radius: var(--radius-md);
  background: linear-gradient(90deg, #eff6ff, #dbeafe, #eff6ff);
  background-size: 200% 100%;
  animation: unidBarMove 1.6s linear infinite;
  color: var(--gray-700);
}
.unid-loading-text { display: flex; flex-direction: column; gap: 2px; line-height: 1.35; }
.unid-loading-text strong { font-size: 13px; font-weight: 600; }
.unid-loading-text span { font-size: 12px; color: var(--gray-500); }
@keyframes unidBarMove { 0% { background-position: 0% 0; } 100% { background-position: -200% 0; } }

.reports-table-container { overflow-x: auto; }
.reports-table { width: max-content; min-width: 100%; table-layout: auto; border-collapse: separate; border-spacing: 0; }
.reports-table th, .reports-table td { border-bottom: 1px solid var(--gray-50); }
.reports-table thead { background: var(--gray-50); border-bottom: 1px solid var(--gray-100); }
.reports-table th {
  padding: 12px 16px; font-size: 11px; font-weight: 700;
  color: var(--gray-500); text-transform: uppercase; letter-spacing: 0.04em; white-space: nowrap;
}
.th-left { text-align: left; }
.th-right { text-align: right; }
.reports-table td { padding: 13px 16px; vertical-align: middle; }
.td-left { text-align: left; }
.td-right { text-align: right; }
.sortable { cursor: pointer; user-select: none; }
.sortable:hover { background: var(--gray-100); }
.report-row { transition: var(--transition); }
.report-row:hover { background: var(--gray-50); }
.report-row.row-foco { background: #fffbeb; }

.badge-nivel {
  display: inline-flex; align-items: center; justify-content: center; min-width: 42px;
  padding: 3px 8px; font-size: 10px; font-weight: 800; letter-spacing: 0.5px;
  border-radius: 6px; color: #fff; white-space: nowrap;
}
.badge-nivel.departamento { background: #3B82F6; }
.badge-nivel.provincia { background: #0F766E; }
.badge-nivel.municipio { background: #7C3AED; }
.badge-nivel.comunidad { background: #f59e0b; }
.badge-nivel.manzano { background: #DC2626; }

.txt-ine { font-family: monospace; font-size: 13px; font-weight: 600; color: var(--gray-500); }
.txt-strong { font-size: 14px; font-weight: 600; color: var(--gray-900); }
.txt-padre { font-size: 13px; color: var(--gray-600); white-space: pre-line; line-height: 1.45; }
.txt-num { font-size: 14px; color: var(--gray-800); }
.txt-pob { color: var(--primary); font-weight: 600; }
.txt-viv { color: var(--success); font-weight: 600; }
.txt-hog { color: #DB2777; font-weight: 600; }
.txt-dudoso { color: #DC2626; font-weight: 700; }
.txt-flag {
  display: inline-block; font-size: 11px; padding: 3px 10px; border-radius: 999px;
  background: var(--gray-50); border: 1px solid var(--gray-200); color: var(--gray-600); text-transform: capitalize;
}
.empty-cell { text-align: center !important; color: var(--gray-400); padding: 28px !important; font-size: 13px; }

.pagination {
  display: flex; justify-content: center; align-items: center; gap: 8px;
  padding: 20px; border-top: 1px solid var(--gray-100); background: var(--gray-50);
}
.page-info { font-size: 13px; color: var(--gray-600); font-weight: 500; min-width: 120px; text-align: center; }

@media (max-width: 1100px) {
  .kpi-grid { grid-template-columns: repeat(2, 1fr); }
  .charts-row { grid-template-columns: 1fr; }
}
@media (max-width: 768px) {
  .kpi-grid { grid-template-columns: 1fr; }
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
  .search-wrap { max-width: none; }
  .table-toolbar { flex-direction: column; align-items: stretch; }
  .search-box { max-width: none; }
  .unidad-card { flex-direction: column; align-items: flex-start; }
  .mapa-wrap { height: 340px; }
}
</style>