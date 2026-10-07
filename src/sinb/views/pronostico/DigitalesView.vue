<template>
  <div class="sinb-digitales">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronósticos digitales</h1>
        <p class="sinb-page-sub">Predicción automática — 16 días para los 343 municipios de Bolivia · Seleccione un municipio para abrir su detalle y el pronóstico completo a nivel municipio</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando || cargandoMapa" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando || cargandoMapa" @click="actualizar">Actualizar</button>
      </div>
    </div>

    <!-- 2ª fila del encabezado: aviso de uso del pronóstico -->
    <div class="sinb-aviso-fila">
      <span class="sinb-sub-aviso"><b>· Información referencial:</b> predicción automática basada en modelos, solo orientativa — los valores deben verificarse antes de usarse para la toma de decisiones.</span>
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

    <!-- ══ Sección desactivada por pedido (sólo se muestra el mapa):
         filtros geo/fechas, KPIs, gráfica, tabla y consulta por coordenadas.
         Se recupera cambiando `mostrarPronostico` a true. ══ -->
    <template v-if="mostrarPronostico">
      <!-- Filtros tipo A: el endpoint /pronostico-digital/diario acepta geo + fechas -->
      <SinbFiltrosGeo @cambio="onGeoChange">
        <template #extra>
          <div class="filtro-group">
            <label>Fecha desde</label>
            <input type="date" class="input" v-model="desde" @change="recargar" />
          </div>
          <div class="filtro-group">
            <label>Fecha hasta</label>
            <input type="date" class="input" v-model="hasta" @change="recargar" />
          </div>
          <div class="filtro-group" v-if="municipiosDisponibles.length > 1">
            <label>Municipio del dato</label>
            <select class="input" v-model="municipioSel">
              <option v-for="m in municipiosDisponibles" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>
        </template>
      </SinbFiltrosGeo>
    </template>

    <!-- ═══ PESTAÑA: MAPA ═══ -->
    <section v-show="tab === 'Mapa'">
      <!-- Mapa nacional: coropleta (degradé) por municipio — sin marcadores -->
      <div class="sinb-chart-card" style="margin-top:18px">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Mapa nacional — pronóstico de 16 días</span>
        </div>
        <SinbMapaDigitales :filas="filasMapa" :cargando="cargandoMapa"
          :error="errorMapa" @reintentar="cargarMapaNacional" />
      </div>
    </section>

    <!-- ═══ PESTAÑA: TABLA DE DATOS ═══ -->
    <section v-show="tab === 'Tabla de datos'">
      <!-- Mismo filtro geo que el resto de rutas (catálogos shared):
           departamento → provincia → municipio. La tabla SIEMPRE lista
           MUNICIPIOS: depto → sus municipios; provincia → los de esa
           provincia; municipio → ese. Sin comunidad (/mapa es municipal). -->
      <SinbFiltrosGeo
        :mostrar-comunidad="false"
        style="margin-top:18px"
        @cambio="onGeoChange"
        @limpiar="onLimpiar"
      >
        <template #extra>
          <div class="filtro-group">
            <label>Variable</label>
            <select class="input" v-model="varSel">
              <option v-for="v in VARIABLES" :key="v.key" :value="v.key">{{ v.label }} ({{ v.unit }})</option>
            </select>
          </div>
        </template>
      </SinbFiltrosGeo>

      <div class="toolbar" style="margin-top:14px">
        <span class="result-count">
          {{ matrizFilas.length }} municipio{{ matrizFilas.length === 1 ? '' : 's' }}
          · {{ fechasTabla.length }} días · {{ variableActiva.label }} ({{ variableActiva.unit }})
        </span>
        <span class="result-count" style="color:var(--gray-400)">Fondo por rangos fijos · letra blanca o negra según el color</span>
      </div>

      <div v-if="errorMapa" class="empty-state" style="margin-top:14px">
        <p class="empty-state-title">No se pudieron cargar los datos de la tabla</p>
        <p class="empty-state-text">{{ errorMapa }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarMapaNacional">Reintentar</button>
      </div>

      <!-- Scroll horizontal: la columna Municipio y las geo quedan fijas (sticky) -->
      <div v-else class="sinb-table-wrap" style="margin-top:6px">
        <table class="sinb-table dig-matriz">
          <thead>
            <tr>
              <th class="c-dep">Departamento</th>
              <th class="c-prov">Provincia</th>
              <th class="c-mun">Municipio</th>
              <th v-for="f in fechasTabla" :key="f" class="c-fecha">{{ fechaCortaTabla(f) }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="cargandoMapa">
              <td :colspan="3 + fechasTabla.length" style="text-align:center;color:var(--gray-400);padding:28px">
                Cargando datos…
              </td>
            </tr>
            <template v-else-if="!filasPagina.length">
              <tr>
                <td :colspan="3 + fechasTabla.length" style="text-align:center;color:var(--gray-400);padding:28px">
                  No hay municipios para los filtros seleccionados.
                </td>
              </tr>
            </template>
            <tr v-for="(fila, i) in filasPagina" :key="fila.id + '-' + i">
              <td v-if="fila.depSpan" :rowspan="fila.depSpan" class="c-dep">{{ fila.dep }}</td>
              <td v-if="fila.provSpan" :rowspan="fila.provSpan" class="c-prov">{{ fila.prov }}</td>
              <td class="c-mun">{{ fila.mun }}</td>
              <td
                v-for="f in fechasTabla"
                :key="f"
                class="c-fecha"
                :style="{ background: fila.celdas[f].bg, color: fila.celdas[f].fg }"
              >{{ fila.celdas[f].txt }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
        <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
        <div style="display:flex;gap:6px">
          <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargandoMapa" @click="pagina--">← Anterior</button>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargandoMapa" @click="pagina++">Siguiente →</button>
        </div>
      </div>
    </section>

    <!-- ══ Todo lo siguiente está DESACTIVADO por pedido (la vista sólo
             muestra el mapa). Se recupera con `mostrarPronostico = true`. ══ -->
    <template v-if="mostrarPronostico">
    <div class="toolbar">
      <span class="result-count">
        {{ filasVisibles.length }} día{{ filasVisibles.length === 1 ? '' : 's' }} con dato digital · {{ total }} registro{{ total === 1 ? '' : 's' }} en total
        <template v-if="municipiosDisponibles.length"> · {{ municipiosDisponibles.length }} municipio{{ municipiosDisponibles.length === 1 ? '' : 's' }}</template>
      </span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar los pronósticos digitales</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <!-- KPIs calculados defensivamente sobre los datos visibles -->
    <div class="sinb-kpi-grid">
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ grados(kpi.max) }}</div><div class="sinb-kpi-label">Temp. máx. más alta</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ grados(kpi.min) }}</div><div class="sinb-kpi-label">Temp. mín. más baja</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 13v8H8v-8"/><path d="M3 13h18v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4z"/><path d="M12 3v6"/></svg></div>
        <div><div class="sinb-kpi-value">{{ kpi.lluvia }}</div><div class="sinb-kpi-label">Días con lluvia</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ milimetros(kpi.acum) }}</div><div class="sinb-kpi-label">Precipitación acumulada</div></div>
      </div>
    </div>

    <!-- Gráfica interactiva (§1.8): líneas de temperatura + barras de precipitación -->
    <div class="sinb-chart-card" style="margin-top:18px">
      <div class="sinb-chart-head">
        <span class="sinb-chart-title">Temperatura y precipitación — serie diaria</span>
        <SinbChartTools :chart="chartDigital.chart.value" :filas="filasCsv" nombre="pronosticos-digitales" />
      </div>
      <div ref="chartEl" class="sinb-chart"></div>
    </div>

    <!-- Tabla de los días disponibles -->
    <div class="sinb-table-wrap" style="margin-top:18px">
      <table class="sinb-table">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Temp. máx (°C)</th>
            <th>Temp. mín (°C)</th>
            <th>Precipitación (mm)</th>
            <th>Viento</th>
            <th>Amanecer</th>
            <th>Atardecer</th>
            <th>Descripción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(f, i) in filasVisibles" :key="f.fecha + '-' + i">
            <td>{{ fechaLegible(f.fecha) }}</td>
            <td>{{ grados(f.tempMax) }}</td>
            <td>{{ grados(f.tempMin) }}</td>
            <td>{{ milimetros(f.precip) }}</td>
            <td>{{ viento(f.viento) }}</td>
            <td>{{ hora(f.sunrise) }}</td>
            <td>{{ hora(f.sunset) }}</td>
            <td><span class="celda-trunca" :title="f.descripcion || '—'">{{ f.descripcion || '—' }}</span></td>
          </tr>
          <tr v-if="!filasVisibles.length && !cargando && !error">
            <td colspan="8" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay datos digitales para los filtros seleccionados.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ═══ Consulta directa por coordenadas ═══ -->
    <div class="sinb-chart-card" style="margin-top:18px">
      <div class="sinb-chart-head">
        <span class="sinb-chart-title">Consulta directa por coordenadas</span>
      </div>

      <div class="coord-fila">
        <div class="coord-campo">
          <label class="coord-label">Latitud <span class="req">*</span></label>
          <input type="number" step="any" class="input" v-model="lat" placeholder="-17.78" />
          <p class="hint">Ej. -17.78 — Santa Cruz.</p>
        </div>
        <div class="coord-campo">
          <label class="coord-label">Longitud <span class="req">*</span></label>
          <input type="number" step="any" class="input" v-model="lon" placeholder="-63.18" />
          <p class="hint">Ej. -63.18 — Santa Cruz.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" :disabled="consultando || !coordValidas" @click="consultar">
          {{ consultando ? 'Consultando…' : 'Consultar' }}
        </button>
      </div>
      <p class="hint" style="margin-top:8px">Formato: Ej. -17.78 / -63.18 — Santa Cruz. Latitud entre -90 y 90, longitud entre -180 y 180.</p>

      <div v-if="errorCoord" class="empty-state" style="margin-top:14px">
        <p class="empty-state-title">No se pudo consultar</p>
        <p class="empty-state-text">{{ errorCoord }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="consultar">Reintentar</button>
      </div>

      <div v-else-if="filasCoord.length" class="sinb-table-wrap" style="margin-top:14px">
        <table class="sinb-table">
          <thead>
            <tr><th v-for="c in colsCoord" :key="c">{{ etiquetaCol(c) }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(f, i) in filasCoord" :key="i">
              <td v-for="c in colsCoord" :key="c">{{ valorCelda(f[c]) }}</td>
            </tr>
          </tbody>
        </table>
        <p class="hint" style="margin-top:8px">Primeras {{ filasCoord.length }} filas de la respuesta.</p>
      </div>

      <p v-else class="hint" style="margin-top:14px">
        Ingrese una latitud y una longitud válidas y pulse “Consultar” para ver el pronóstico por horas.
      </p>
    </div>
    </template>

    <!-- ═══ PESTAÑA: GRÁFICOS — análisis de riesgo por municipio (16 días) ═══ -->
    <!-- ═══ PESTAÑA: GRÁFICOS — dashboard agroclimático (eventos → evolución → concentración → variables) ═══ -->
    <section v-show="tab === 'Gráficos'" style="margin-top:16px">
      <SinbFiltrosGeo :mostrar-comunidad="false" @cambio="onGeoGraf" />

      <div v-if="cargandoMapa" class="sinb-badge sinb-badge-outline" style="margin-top:12px">Cargando datos del pronóstico…</div>

      <div v-else-if="!baseGrafDig.length" class="sinb-empty-graf">
        Sin datos para los filtros actuales — cambia la ubicación (el pronóstico nacional cubre todos los departamentos).
      </div>

      <template v-else>
        <!-- ═══ 1 · Eventos de los próximos días ═══ -->
        <div class="graf-banda">
          <span class="graf-banda-titulo">Eventos de los próximos {{ diasG.length }} días</span>
          <span class="graf-banda-sub">Resumen de severidad y municipios afectados — clic en una tarjeta para ver el detalle</span>
        </div>

        <div class="sinb-kpi-grid kpi-grid-mini">
          <button type="button" class="sinb-kpi kpi-click kpi-mini" :disabled="!analisisRiesgo.criticos" @click="abrirRiesgoModal('criticos')">
            <span class="kpi-mini-head">
              <span class="kpi-mini-ic" style="color:#B91C1C;background:#FEE2E2"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></span>
              <span class="kpi-mini-val">{{ analisisRiesgo.criticos }}</span>
              <svg class="kpi-mini-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="kpi-mini-txt"><span class="kpi-mini-tit">Eventos críticos</span><span class="kpi-mini-sub">nivel 4</span></span>
          </button>
          <button type="button" class="sinb-kpi kpi-click kpi-mini" :disabled="!analisisRiesgo.altos" @click="abrirRiesgoModal('altos')">
            <span class="kpi-mini-head">
              <span class="kpi-mini-ic" style="color:#C2410C;background:#FFEDD5"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5"/><polyline points="5 12 12 5 19 12"/></svg></span>
              <span class="kpi-mini-val">{{ analisisRiesgo.altos }}</span>
              <svg class="kpi-mini-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="kpi-mini-txt"><span class="kpi-mini-tit">Eventos altos</span><span class="kpi-mini-sub">nivel 3</span></span>
          </button>
          <button type="button" class="sinb-kpi kpi-click kpi-mini" :disabled="!evMun('helada')" @click="abrirRiesgoModal('helada')">
            <span class="kpi-mini-head">
              <span class="kpi-mini-ic" style="color:#0369A1;background:#E0F2FE"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="2" x2="12" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="4.9" y2="19.1"/></svg></span>
              <span class="kpi-mini-val">{{ evMun('helada') }}</span>
              <svg class="kpi-mini-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="kpi-mini-txt"><span class="kpi-mini-tit">Frío extremo</span><span class="kpi-mini-sub">municipios con helada</span></span>
          </button>
          <button type="button" class="sinb-kpi kpi-click kpi-mini" :disabled="!evMun('calor')" @click="abrirRiesgoModal('calor')">
            <span class="kpi-mini-head">
              <span class="kpi-mini-ic" style="color:#DC2626;background:#FEE2E2"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 00-5 0v11.26a4.5 4.5 0 105 0z"/></svg></span>
              <span class="kpi-mini-val">{{ evMun('calor') }}</span>
              <svg class="kpi-mini-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="kpi-mini-txt"><span class="kpi-mini-tit">Calor extremo</span><span class="kpi-mini-sub">T. máx ≥ 35 °C</span></span>
          </button>
          <button type="button" class="sinb-kpi kpi-click kpi-mini" :disabled="!evMun('lluvia')" @click="abrirRiesgoModal('lluvia')">
            <span class="kpi-mini-head">
              <span class="kpi-mini-ic" style="color:#1D4ED8;background:#DBEAFE"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 13.59A5 5 0 0014 4h-1.26A8 8 0 104 15.25"/><line x1="8" y1="19" x2="8" y2="21"/><line x1="12" y1="18" x2="12" y2="21"/><line x1="16" y1="19" x2="16" y2="21"/></svg></span>
              <span class="kpi-mini-val">{{ evMun('lluvia') }}</span>
              <svg class="kpi-mini-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="kpi-mini-txt"><span class="kpi-mini-tit">Lluvia extrema</span><span class="kpi-mini-sub">≥ 20 mm</span></span>
          </button>
          <button type="button" class="sinb-kpi kpi-click kpi-mini" :disabled="!evMun('eto')" @click="abrirRiesgoModal('eto')">
            <span class="kpi-mini-head">
              <span class="kpi-mini-ic" style="color:#15803D;background:#DCFCE7"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"/></svg></span>
              <span class="kpi-mini-val">{{ evMun('eto') }}</span>
              <svg class="kpi-mini-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="kpi-mini-txt"><span class="kpi-mini-tit">Alta demanda atmosférica</span><span class="kpi-mini-sub">ET₀ ≥ 6 mm/día</span></span>
          </button>
          <button type="button" class="sinb-kpi kpi-click kpi-mini" :disabled="!evMun('viento')" @click="abrirRiesgoModal('viento')">
            <span class="kpi-mini-head">
              <span class="kpi-mini-ic" style="color:#475569;background:#E2E8F0"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.59 4.59A2 2 0 1111 8H2m10.59 11.41A2 2 0 1014 16H2m15.73-8.27A2.5 2.5 0 1119.5 12H2"/></svg></span>
              <span class="kpi-mini-val">{{ evMun('viento') }}</span>
              <svg class="kpi-mini-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="kpi-mini-txt"><span class="kpi-mini-tit">Viento fuerte</span><span class="kpi-mini-sub">≥ 40 km/h</span></span>
          </button>
        </div>

        <div v-if="!analisisRiesgo.eventos.length" class="sinb-riesgo-ok">
          ✓ Sin eventos en los próximos {{ diasG.length }} días para la selección actual.
          Umbrales: frío ≤ 0 °C · calor ≥ 35 °C · lluvia ≥ 20 mm · viento ≥ 40 km/h · UV ≥ 11 · sequedad ≤ 20 % · ET₀ ≥ 6 mm.
        </div>

        <template v-else>
          <SinbGrafica
            titulo="Eventos dominantes"
            sub="alertas (municipio·día) por tipo de evento — el principal problema de los próximos días"
            :option="opDominacion" :filas="fDominacion" nombre="dig-dominacion"
            clickeable @click="(p) => onGrafClick('dominacion', p)" />

          <!-- ═══ 2 · Evolución de eventos ═══ -->
          <div class="graf-banda">
            <span class="graf-banda-titulo">Evolución de eventos</span>
            <span class="graf-banda-sub">Municipios en alerta por día y severidad de cada evento a lo largo del período</span>
          </div>
          <SinbGrafica
            titulo="Evolución diaria de eventos"
            sub="municipio·días por tipo de evento — clic en un día: wizard con sus eventos y municipios"
            :option="opEvolucion" :filas="fEvolucion" nombre="dig-evolucion"
            clickeable @click="(p) => onGrafClick('evolucion', p)" />
          <SinbGrafica
            titulo="Intensidad por evento y día"
            sub="color = severidad (1 atención → 4 crítico) · cifra = municipios alertados — clic en una celda"
            :option="opIntensidad" :filas="fIntensidad" nombre="dig-intensidad"
            clickeable @click="(p) => onGrafClick('intensidad', p)" />

          <!-- ═══ 3 · Municipios con más eventos ═══ -->
          <div class="graf-banda">
            <span class="graf-banda-titulo">Municipios con más eventos</span>
            <span class="graf-banda-sub">Dónde se concentran más alertas — filtra por tipo de evento</span>
          </div>
          <SinbGrafica titulo="Ranking de municipios" sub="top 12 por número de alertas — clic en una barra: detalle del municipio" :option="opRanking" :filas="fRanking" nombre="dig-ranking" clickeable @click="(p) => onGrafClick('ranking', p)">
            <template #extra>
              <div class="rank-chips">
                <button v-for="o in rankOpciones" :key="o.key" type="button" class="rank-chip" :class="{ active: rankEv === o.key }" @click="rankEv = o.key">{{ o.label }}</button>
              </div>
            </template>
          </SinbGrafica>

          <!-- ═══ 4 · Persistencia ═══ -->
          <div class="graf-banda">
            <span class="graf-banda-titulo">Persistencia de eventos</span>
            <span class="graf-banda-sub">Duración promedio de los episodios consecutivos — un evento largo pesa más que uno intenso de un solo día</span>
          </div>
          <SinbGrafica
            titulo="Duración promedio de los eventos"
            sub="días consecutivos por episodio (municipio) — clic en una barra: sus episodios"
            :option="opPersistencia" :filas="fPersistencia" nombre="dig-persistencia" alto="260px"
            clickeable @click="(p) => onGrafClick('persistencia', p)" />
        </template>

        <!-- ═══ 5 · Variables meteorológicas ═══ -->
        <div class="graf-banda">
          <span class="graf-banda-titulo">Variables meteorológicas</span>
          <span class="graf-banda-sub">Temperatura, precipitación y demanda atmosférica que generan los eventos</span>
        </div>
        <div class="graf-grid">
          <SinbGrafica
            titulo="Extremos de temperatura"
            sub="Tmax máx. y Tmin mín. previstas por día — clic en un punto: el detalle municipal"
            :option="opTemperatura" :filas="fTemperatura" nombre="dig-temperatura"
            clickeable @click="(p) => onGrafClick('temperatura', p)" />
          <SinbGrafica
            titulo="Precipitación y cobertura"
            sub="mm máx. por día + municipios con lluvia ≥ 20 mm — clic: el detalle del día"
            :option="opPrecipitacion" :filas="fPrecipitacion" nombre="dig-precipitacion"
            clickeable @click="(p) => onGrafClick('precipitacion', p)" />
        </div>
        <SinbGrafica
          titulo="Demanda atmosférica (ET₀)"
          sub="ET₀ promedio nacional + municipios con ET₀ ≥ 6 mm/día — clic: el detalle del día"
          :option="opEto" :filas="fEto" nombre="dig-eto"
          clickeable @click="(p) => onGrafClick('eto', p)" />

        <SinbListaModal :visible="riesgoModal.visible" :titulo="riesgoModal.titulo" :sub="riesgoModal.sub" :cols="riesgoModal.cols" :filas="riesgoModal.filas" :acento="riesgoModal.acento" :celda-colores="riesgoModal.celdaColores" @close="riesgoModal.visible = false" />

        <!-- Wizard de un día (clic en "Evolución de eventos"): resumen → un paso por evento -->
        <SinbListaModal
          :visible="wiz.visible"
          :titulo="wizContenido.titulo"
          :sub="wizContenido.sub"
          :cols="wizContenido.cols"
          :filas="wizContenido.filas"
          :navegable="true"
          :paso-actual="wiz.paso"
          :paso-total="wizPasos"
          :filas-clickeables="wiz.paso === 0"
          :acento="wizContenido.acento"
          :fila-colores="wizContenido.filaColores"
          :celda-colores="wizContenido.celdaColores"
          @anterior="wizAnterior"
          @siguiente="wizSiguiente"
          @fila-click="wizIrPasoFila"
          @close="wiz.visible = false"
        />
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbChartTools from '../../components/common/SinbChartTools.vue'
import SinbGrafica from '../../components/common/SinbGrafica.vue'
import SinbListaModal from '../../components/modales/SinbListaModal.vue'
import SinbMapaDigitales from '../../components/mapa/SinbMapaDigitales.vue'
import { useChartEcharts } from '../../../composables/useChartEcharts'
import { listarDigitales, consultarMapaDigital, consultarHourly } from '../../api/pronosticos'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getMunicipiosGeoJson } from '../../../utils/geojsonCache'
import { VARIABLES, SIN_DATO, colorDe, textoSobre } from '../../utils/varsDigitales'
import { diaCorto, ejeFechas, truncaPalabras } from '../../utils/opcionesGraficos'

/* ═══ C4 — Pronósticos digitales (Open-Meteo, SOLO LECTURA y etiquetados aparte).
   GET /sinb/pronostico-digital/diario (geo + fechas) para la tabla y la gráfica,
   GET /sinb/pronostico-digital/mapa (343 mun × 16 días) para el mapa nacional y
   GET /sinb/pronostico-digital/hourly/{lat}/{lon} para la consulta directa.
   Todos los campos de respuesta se leen de forma defensiva (sin asumir shape). ═══ */

const auth = useSinbAuthStore()

/* Sección de pronóstico (filtros/KPIs/gráfica/tabla/consulta por coordenadas)
   DESACTIVADA por pedido: la vista sólo muestra el mapa nacional.
   Se recupera poniendo esto en true. */
const mostrarPronostico = ref(false)

/* ─── Pestañas Mapa | Tabla de datos (la selección viaja en ?tab=) ─── */
const TABS = ['Mapa', 'Tabla de datos', 'Gráficos'] as const
type Tab = typeof TABS[number]
const route = useRoute()
const router = useRouter()
const tab = ref<Tab>('Mapa')
function cambiarTab(t: Tab) {
  tab.value = t
  void router.replace({ query: { ...route.query, tab: t === 'Tabla de datos' ? 'tabla' : t === 'Gráficos' ? 'graficos' : 'mapa' } })
}

/* ─── Tabla matriz: variable pintada + paginado de 25 (municipios agrupados
       por departamento → provincia; filtros geo en cliente como los demás) ─── */
const varSel = ref('tempMax')
const variableActiva = computed(() => VARIABLES.find((v) => v.key === varSel.value) ?? VARIABLES[0])
const TAM = 25
const pagina = ref(0)
/** id_municipio → { dep, prov } (fallback de filtro) + id → nombre de
    departamento/provincia: /mapa no trae esos nombres, el GeoJSON sí. */
const munGeo = ref<Map<number, { dep: number | null; prov: number | null }>>(new Map())
const depPorId = ref<Map<number, string>>(new Map())
const provPorId = ref<Map<number, string>>(new Map())

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const total = ref(0)

const desde = ref('')
const hasta = ref('')
const geoParams = ref<Record<string, any>>({})
const municipioSel = ref('')

const lat = ref<number | string>('')
const lon = ref<number | string>('')
const consultando = ref(false)
const errorCoord = ref('')
const filasCoord = ref<any[]>([])

/* ─── Lectura defensiva de la respuesta ─── */
function valorDe(obj: any, claves: string[]): any {
  if (!obj || typeof obj !== 'object') return null
  for (const c of claves) {
    if (obj[c] !== undefined && obj[c] !== null && obj[c] !== '') return obj[c]
  }
  return null
}
/** Busca una clave en la fila y, si no está, en los anidados habituales. */
function leer(f: any, claves: string[]): any {
  if (!f) return null
  let v = valorDe(f, claves)
  if (v == null) {
    for (const n of ['daily', 'hourly', 'data', 'datos', 'pronostico', 'forecast', 'datos_diarios']) {
      const hijo = f[n]
      if (hijo && typeof hijo === 'object' && !Array.isArray(hijo)) {
        v = valorDe(hijo, claves)
        if (v != null) break
      }
    }
  }
  if (Array.isArray(v)) v = v[0]
  return v ?? null
}
function num(f: any, claves: string[]): number | null {
  const v = leer(f, claves)
  if (v == null) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}
function str(f: any, claves: string[]): string {
  const v = leer(f, claves)
  return v == null ? '' : String(v)
}

/* Campos REALES (verificado 05/10/2026):
   /diario → fecha, temp_max, temp_min, precipitacion_suma, precipitacion_prob_max,
   sunrise, sunset, id_municipio, municipio_nombre, provincia_nombre,
   departamento_nombre, fuente + humedad_relativa_max/min, evapotranspiracion,
   viento_velocidad_max, viento_direccion, radiacion_solar, uv_index_max.
   /mapa (modo mapa) → los mismos SIN sunrise/sunset/fuente y SIN nombres de
   depto/prov (solo trae municipio_nombre), más id_departamento, id_provincia,
   latitud, longitud → los nombres de depto/prov se resuelven desde el GeoJSON.
   Numéricos llegan como strings. */
const CLAVES = {
  fecha: ['fecha', 'date', 'time', 'fecha_dia', 'dia'],
  idMunicipio: ['id_municipio', 'id_mun', 'municipio_id'],
  idDepartamento: ['id_departamento'],
  idProvincia: ['id_provincia'],
  tempMax: ['temp_max', 'temperature_2m_max', 'tmax', 'temp_maxima', 'max_temp', 'temperatura_max'],
  tempMin: ['temp_min', 'temperature_2m_min', 'tmin', 'temp_minima', 'min_temp', 'temperatura_min'],
  precip: ['precipitacion_suma', 'precipitacion', 'precipitacion_mm', 'precip_mm', 'precipitation', 'lluvia', 'rain', 'precipitation_sum'],
  prob: ['precipitacion_prob_max', 'prob_precipitacion_max', 'precipitation_probability_max', 'prob_lluvia'],
  viento: ['viento_velocidad_max', 'viento', 'viento_max', 'wind_speed_10m_max', 'wind_speed', 'viento_kmh'],
  vientoDir: ['viento_direccion', 'wind_direction_10m', 'direccion_viento'],
  humedad: ['humedad_relativa_max', 'relative_humidity_2m_max', 'humedad', 'humedad_max'],
  humedadMin: ['humedad_relativa_min', 'relative_humidity_2m_min', 'humedad_min'],
  radiacion: ['radiacion_solar', 'shortwave_radiation_sum', 'radiacion', 'solar'],
  uv: ['uv_index_max', 'uv_index', 'uv'],
  eto: ['evapotranspiracion', 'et0', 'evapotranspiration'],
  sunrise: ['sunrise', 'amanecer', 'salida_sol'],
  sunset: ['sunset', 'atardecer', 'puesta_sol'],
  descripcion: ['descripcion', 'weather_description', 'estado', 'condicion', 'wmo_weather_code'],
  municipio: ['municipio_nombre', 'nombre_municipio', 'municipio', 'nombre_comuna', 'localidad'],
  departamento: ['departamento_nombre', 'nombre_departamento'],
  provincia: ['provincia_nombre', 'nombre_provincia']
}

const filasDiarias = computed(() =>
  items.value.map((f) => ({
    municipio: str(f, CLAVES.municipio),
    fecha: str(f, CLAVES.fecha),
    tempMax: num(f, CLAVES.tempMax),
    tempMin: num(f, CLAVES.tempMin),
    precip: num(f, CLAVES.precip),
    viento: num(f, CLAVES.viento),
    sunrise: str(f, CLAVES.sunrise),
    sunset: str(f, CLAVES.sunset),
    descripcion: str(f, CLAVES.descripcion)
  }))
)

const municipiosDisponibles = computed(() => {
  const set = new Set(filasDiarias.value.map((f) => f.municipio).filter(Boolean))
  return [...set].sort((a, b) => a.localeCompare(b, 'es'))
})

const filasVisibles = computed(() => {
  const todos = filasDiarias.value
  const lista = municipiosDisponibles.value
  if (!lista.length) return todos
  const sel = lista.includes(municipioSel.value) ? municipioSel.value : lista[0]
  return todos.filter((f) => f.municipio === sel)
})

const kpi = computed(() => {
  const f = filasVisibles.value
  const tmax = f.map((x) => x.tempMax).filter((n): n is number => n != null)
  const tmin = f.map((x) => x.tempMin).filter((n): n is number => n != null)
  const pr = f.map((x) => x.precip).filter((n): n is number => n != null)
  return {
    max: tmax.length ? Math.max(...tmax) : null,
    min: tmin.length ? Math.min(...tmin) : null,
    lluvia: f.filter((x) => x.precip != null && x.precip > 0).length,
    acum: pr.length ? pr.reduce((a, b) => a + b, 0) : null
  }
})

/* ─── Formateo defensivo (toda columna con fallback —) ─── */
function grados(n: number | null) { return n == null ? '—' : `${Number(n.toFixed(1))} °C` }
function milimetros(n: number | null) { return n == null ? '—' : `${Number(n.toFixed(1))} mm` }
function viento(n: number | null) { return n == null ? '—' : `${Number(n.toFixed(1))} km/h` }
function hora(v: any) {
  if (!v) return '—'
  const s = String(v)
  const m = s.match(/T(\d{2}:\d{2})/)
  if (m) return m[1]
  if (/^\d{2}:\d{2}$/.test(s)) return s
  try {
    const d = new Date(s)
    if (!Number.isNaN(d.getTime())) return d.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
  } catch { /* formato no reconocido */ }
  return s
}
function fechaLegible(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00` : s)
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
    }
  } catch { /* formato no reconocido */ }
  return s
}
function etiquetaDia(v: any) {
  if (!v) return '—'
  const s = String(v)
  const m = s.match(/^\d{4}-(\d{2})-(\d{2})/)
  if (m) return `${m[2]}/${m[1]}`
  try {
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T12:00:00` : s)
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit' })
  } catch { /* formato no reconocido */ }
  return s.length > 10 ? s.slice(0, 10) : s
}

/* ─── Gráfica (§1.8) ─── */
const chartEl = ref<HTMLElement | null>(null)

function opcionDigital() {
  const f = filasVisibles.value
  return {
    tooltip: { trigger: 'axis' },
    legend: { bottom: 0, textStyle: { fontSize: 11 } },
    grid: { left: 52, right: 56, top: 26, bottom: 60 },
    xAxis: { type: 'category', data: f.map((x) => etiquetaDia(x.fecha)), axisLabel: { fontSize: 11 } },
    yAxis: [
      { type: 'value', name: '°C', splitLine: { lineStyle: { color: '#EEF2F0' } } },
      { type: 'value', name: 'mm', minInterval: 1, splitLine: { show: false } }
    ],
    series: [
      {
        name: 'Temp. máxima (°C)', type: 'line', smooth: true, showSymbol: true, symbolSize: 6,
        data: f.map((x) => x.tempMax), itemStyle: { color: '#DC2626' }, lineStyle: { width: 2 }
      },
      {
        name: 'Temp. mínima (°C)', type: 'line', smooth: true, showSymbol: true, symbolSize: 6,
        data: f.map((x) => x.tempMin), itemStyle: { color: '#2563EB' }, lineStyle: { width: 2 }
      },
      {
        name: 'Precipitación (mm)', type: 'bar', yAxisIndex: 1, barMaxWidth: 24,
        data: f.map((x) => x.precip), itemStyle: { color: '#38BDF8', borderRadius: [4, 4, 0, 0] }
      }
    ]
  }
}
const chartDigital = useChartEcharts(chartEl, opcionDigital)

/* SinbChartTools captura `props.filas` una sola vez al montar, así que el
   array debe ser el MISMO objeto y mutarse in-place para que el CSV siempre
   exporte las filas visibles. */
const CABECERA_CSV = ['Fecha', 'Temp. máx (°C)', 'Temp. mín (°C)', 'Precipitación (mm)', 'Viento (km/h)', 'Descripción']
const filasCsv = ref<any[][]>([CABECERA_CSV])

watch(
  filasVisibles,
  (f) => {
    filasCsv.value.splice(
      0,
      filasCsv.value.length,
      CABECERA_CSV,
      ...f.map((x) => [
        fechaLegible(x.fecha),
        x.tempMax ?? '—',
        x.tempMin ?? '—',
        x.precip ?? '—',
        x.viento ?? '—',
        x.descripcion || '—'
      ])
    )
  },
  { immediate: true }
)

watch(filasVisibles, () => chartDigital.updateOption())

/* ─── Carga de la tabla principal ─── */
const LIMITE_PAGINA = 500
const TIMEOUT_LARGO = 60000 /* la API a veces tarda >30 s (default de axios) */

/** Hasta 3 intentos con espera creciente (la API devuelve 502/timeout puntual). */
async function reintenta<T>(fn: () => Promise<T>, intentos = 3): Promise<T> {
  let ultimo: any = null
  for (let i = 0; i < intentos; i++) {
    try { return await fn() } catch (e) {
      ultimo = e
      if (i < intentos - 1) await new Promise((r) => setTimeout(r, 600 * (i + 1)))
    }
  }
  throw ultimo
}

/**
 * Recorre las páginas hasta agotar `total`: la primera en serie (para conocer
 * el total) y el resto EN PARALELO → 2 idas y vueltas en vez de 5.
 */
async function traerTodo(base: Record<string, any>, maxPaginas = 6) {
  const cfg = { timeout: TIMEOUT_LARGO }
  const primero = await reintenta(() =>
    listarDigitales({ ...base, skip: 0, limit: LIMITE_PAGINA }, cfg)
  )
  const totalApi = primero.total ?? primero.items.length
  const acc = [...primero.items]
  const paginas = Math.min(maxPaginas, Math.ceil(totalApi / LIMITE_PAGINA) || 1)
  const resto: Promise<void>[] = []
  for (let p = 1; p < paginas; p++) {
    resto.push(
      reintenta(() => listarDigitales({ ...base, skip: p * LIMITE_PAGINA, limit: LIMITE_PAGINA }, cfg))
        .then((r) => { acc.push(...r.items) })
    )
  }
  await Promise.all(resto)
  return { items: acc, total: totalApi }
}

async function recargar() {
  /* La sección /diario (filtros/KPIs/gráfica/tabla clásica) está DESACTIVADA:
     el filtro geo de la pestaña Tabla no debe disparar esta llamada. */
  if (!mostrarPronostico.value) return
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = { ...geoParams.value }
  if (desde.value) params.fecha_desde = desde.value
  if (hasta.value) params.fecha_hasta = hasta.value
  try {
    const res = await traerTodo(params)
    items.value = res.items
    total.value = res.total
    const ms = municipiosDisponibles.value
    if (!ms.includes(municipioSel.value)) municipioSel.value = ms[0] ?? ''
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

/* ─── Mapa nacional: SIEMPRE todos los municipios y los 16 días del
       pronóstico, sin filtros geo y con vista nacional para todos los
       roles (el backend no restringe los GET). Endpoint nuevo /mapa:
       1 sola llamada → 343 municipios × 16 días = 5.488 registros. ─── */
const cargandoMapa = ref(false)
const errorMapa = ref('')
const filasNac = ref<any[]>([])

/* Reintento automático si la API está caída (502/reinicio): 2 intentos más
   con 10 s de espera, manteniendo la pastilla "Cargando datos" en pantalla. */
let reintentosMapa = 0

async function cargarMapaNacional() {
  cargandoMapa.value = true
  errorMapa.value = ''
  try {
    const res = await reintenta(() => consultarMapaDigital({ todosLosDias: true, timeout: TIMEOUT_LARGO }))
    filasNac.value = res.items
    reintentosMapa = 0
    cargandoMapa.value = false
  } catch (e) {
    if (reintentosMapa < 2) {
      reintentosMapa++
      setTimeout(() => { void cargarMapaNacional() }, 10000)
      return /* la pastilla de carga sigue visible */
    }
    filasNac.value = []
    errorMapa.value = mensajeError(e)
    cargandoMapa.value = false
  }
}

const filasMapa = computed(() =>
  filasNac.value.map((f) => ({
    id_municipio: num(f, CLAVES.idMunicipio),
    id_departamento: num(f, CLAVES.idDepartamento),
    id_provincia: num(f, CLAVES.idProvincia),
    fecha: str(f, CLAVES.fecha),
    tempMax: num(f, CLAVES.tempMax),
    tempMin: num(f, CLAVES.tempMin),
    precip: num(f, CLAVES.precip),
    prob: num(f, CLAVES.prob),
    humedad: num(f, CLAVES.humedad),
    humedadMin: num(f, CLAVES.humedadMin),
    viento: num(f, CLAVES.viento),
    vientoDir: num(f, CLAVES.vientoDir),
    radiacion: num(f, CLAVES.radiacion),
    uv: num(f, CLAVES.uv),
    eto: num(f, CLAVES.eto),
    sunrise: str(f, CLAVES.sunrise),
    sunset: str(f, CLAVES.sunset),
    municipio: str(f, CLAVES.municipio),
    departamento: str(f, CLAVES.departamento),
    provincia: str(f, CLAVES.provincia)
  }))
)

/* ─── Tabla matriz: 1 municipio = 1 fila · fechas = columnas · SIEMPRE
       municipios agrupados por departamento → provincia → alfabético. ─── */
const fechasTabla = computed(() => {
  const s = new Set(filasMapa.value.map((f) => f.fecha).filter(Boolean))
  return [...s].sort()
})

const matrizFilas = computed(() => {
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const porMun = new Map<number, { id: number; dep: string; prov: string; mun: string; porFecha: Map<string, any> }>()
  for (const f of filasMapa.value) {
    const id = Number(f.id_municipio)
    if (!Number.isFinite(id)) continue
    if (idMun != null && id !== idMun) continue
    const mg = munGeo.value.get(id)
    const rDep = f.id_departamento ?? mg?.dep ?? null
    const rProv = f.id_provincia ?? mg?.prov ?? null
    if (idDep != null && rDep !== idDep) continue
    if (idProv != null && rProv !== idProv) continue
    let e = porMun.get(id)
    if (!e) {
      e = {
        id,
        dep: f.departamento || (rDep != null ? depPorId.value.get(rDep) || '—' : '—'),
        prov: f.provincia || (rProv != null ? provPorId.value.get(rProv) || '—' : '—'),
        mun: f.municipio || '—',
        porFecha: new Map()
      }
      porMun.set(id, e)
    }
    if (f.fecha) e.porFecha.set(String(f.fecha), f)
  }
  return [...porMun.values()].sort((a, b) =>
    a.dep.localeCompare(b.dep, 'es') ||
    a.prov.localeCompare(b.prov, 'es') ||
    a.mun.localeCompare(b.mun, 'es')
  )
})

const paginas = computed(() => Math.max(1, Math.ceil(matrizFilas.value.length / TAM)))

/** Página actual con rowspan calculados (departamento/provincia agrupados)
    y las celdas de color ya resueltas para la variable activa. */
const filasPagina = computed(() => {
  const base = matrizFilas.value.slice(pagina.value * TAM, pagina.value * TAM + TAM)
  const va = variableActiva.value
  return base.map((f, i) => {
    const ant = i > 0 ? base[i - 1] : null
    const nuevoDep = !ant || ant.dep !== f.dep
    const nuevoProv = !ant || ant.dep !== f.dep || ant.prov !== f.prov
    let depSpan = 1
    if (nuevoDep) while (i + depSpan < base.length && base[i + depSpan].dep === f.dep) depSpan++
    let provSpan = 1
    if (nuevoProv) {
      while (
        i + provSpan < base.length &&
        base[i + provSpan].dep === f.dep &&
        base[i + provSpan].prov === f.prov
      ) provSpan++
    }
    const celdas: Record<string, { bg: string; fg: string; txt: string }> = {}
    for (const fecha of fechasTabla.value) {
      const raw = f.porFecha.get(fecha)?.[va.key]
      const n = Number(raw)
      if (raw == null || raw === '' || !Number.isFinite(n)) {
        celdas[fecha] = { bg: SIN_DATO, fg: '#9CA3AF', txt: '—' }
      } else {
        const bg = colorDe(n, va)
        celdas[fecha] = { bg, fg: textoSobre(bg), txt: n.toFixed(va.dec) }
      }
    }
    return { ...f, depSpan: nuevoDep ? depSpan : 0, provSpan: nuevoProv ? provSpan : 0, celdas }
  })
})

watch(geoParams, () => { pagina.value = 0 })
watch(varSel, () => { pagina.value = 0 })
watch(paginas, (p) => { if (pagina.value > p - 1) pagina.value = Math.max(0, p - 1) })

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
function fechaCortaTabla(v: any) {
  const m = String(v ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return String(v ?? '').slice(0, 10)
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return `${DIAS_SEMANA[d.getDay()]}. ${m[3]}/${m[2]}`
}

/** GeoJSON compartido: municipio → ids dep/prov (fallback de filtro) y
    id → nombre de departamento/provincia (para las columnas de la tabla). */
async function cargarMunGeo() {
  if (munGeo.value.size) return
  try {
    const g = await getMunicipiosGeoJson()
    const m = new Map<number, { dep: number | null; prov: number | null }>()
    const deps = new Map<number, string>()
    const provs = new Map<number, string>()
    for (const f of (g?.features ?? [])) {
      const id = Number(f?.properties?.id)
      if (!Number.isFinite(id)) continue
      m.set(id, {
        dep: f?.properties?.departamento?.id != null ? Number(f.properties.departamento.id) : null,
        prov: f?.properties?.provincia?.id != null ? Number(f.properties.provincia.id) : null
      })
      const d = f?.properties?.departamento
      if (d?.id != null && d.nombre) deps.set(Number(d.id), String(d.nombre))
      const p = f?.properties?.provincia
      if (p?.id != null && p.nombre) provs.set(Number(p.id), String(p.nombre))
    }
    munGeo.value = m
    depPorId.value = deps
    provPorId.value = provs
  } catch { /* sin GeoJSON: los filtros depto/prov no podrán aplicarse */ }
}

/* ═══════════ PESTAÑA GRÁFICOS: DASHBOARD AGROCLIMÁTICO ═══════════
   El PRODUCTO son los EVENTOS (no las variables): escaneo municipio·día
   con umbrales fijos + severidad 1–4; el dashboard responde evolución,
   concentración territorial, persistencia y variables generadoras.
   Variables crudas: tempMax/tempMin (°C), precip (mm), prob (%),
   humedad (%), viento (km/h), uv (UV), eto (mm/día). NULO ≠ 0. */
const gGraf = ref<Record<string, any>>({})
function onGeoGraf(params: Record<string, any>) { gGraf.value = params }

const diasG = computed(() => {
  const s = new Set<string>()
  for (const f of filasMapa.value) if (f.fecha) s.add(String(f.fecha))
  return [...s].sort()
})

const baseGrafDig = computed(() => {
  const g = gGraf.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  return filasMapa.value.filter((f) => {
    const id = Number(f.id_municipio)
    if (idMun != null && id !== idMun) return false
    const mg = munGeo.value.get(id)
    const rDep = f.id_departamento ?? mg?.dep ?? null
    const rProv = f.id_provincia ?? mg?.prov ?? null
    if (idDep != null && rDep !== idDep) return false
    if (idProv != null && rProv !== idProv) return false
    return true
  })
})

const labelsDias = computed(() => diasG.value.map(diaCorto))
const idxDiaG = computed(() => new Map<string, number>(diasG.value.map((d, i) => [String(d), i])))

function valGraf(f: any, key: string): number | null {
  const raw = f?.[key]
  if (raw == null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

/** Nombre de departamento: /mapa NO lo trae → se resuelve igual que en la
    Tabla (id_departamento → depPorId desde el GeoJSON, con munGeo de apoyo). */
function nombreDep(f: any): string {
  if (f.departamento) return String(f.departamento)
  const id = f.id_departamento ?? munGeo.value.get(Number(f.id_municipio))?.dep ?? null
  return id != null ? depPorId.value.get(Number(id)) ?? '—' : '—'
}

interface EventoDef {
  key: string
  label: string
  color: string
  unidad: string
  /** true: el extremo "peor" es el valor MÁS BAJO (helada, sequedad). */
  minimo: boolean
  crit: string
  /** Severidad: umbrales de los niveles 1..4 (el último cruzado manda). */
  niveles: number[]
  test: (f: any) => { hit: boolean; val: number | null }
}

const EVENTOS: EventoDef[] = [
  { key: 'helada', label: 'Frío extremo', color: '#0EA5E9', unidad: '°C', minimo: true,
    crit: 'T. mínima ≤ 0 °C (helada)', niveles: [0, -3, -6, -9],
    test: (f) => { const v = valGraf(f, 'tempMin'); return { hit: v != null && v <= 0, val: v } } },
  { key: 'calor', label: 'Calor extremo', color: '#EF4444', unidad: '°C', minimo: false,
    crit: 'T. máxima ≥ 35 °C', niveles: [35, 38, 41, 44],
    test: (f) => { const v = valGraf(f, 'tempMax'); return { hit: v != null && v >= 35, val: v } } },
  { key: 'lluvia', label: 'Lluvia intensa', color: '#2563EB', unidad: 'mm', minimo: false,
    crit: 'lluvia ≥ 20 mm (o ≥10 mm con prob. ≥ 70 %)', niveles: [10, 20, 40, 60],
    test: (f) => {
      const v = valGraf(f, 'precip')
      const p = valGraf(f, 'prob')
      return { hit: v != null && (v >= 20 || (v >= 10 && (p ?? 0) >= 70)), val: v }
    } },
  { key: 'viento', label: 'Viento fuerte', color: '#64748B', unidad: 'km/h', minimo: false,
    crit: 'viento ≥ 40 km/h', niveles: [40, 55, 70, 85],
    test: (f) => { const v = valGraf(f, 'viento'); return { hit: v != null && v >= 40, val: v } } },
  { key: 'uv', label: 'UV extremo', color: '#F59E0B', unidad: 'UV', minimo: false,
    crit: 'índice UV ≥ 11', niveles: [11, 12, 13, 14],
    test: (f) => { const v = valGraf(f, 'uv'); return { hit: v != null && v >= 11, val: v } } },
  { key: 'sequedad', label: 'Ambiente muy seco', color: '#B45309', unidad: '%', minimo: true,
    crit: 'humedad máxima ≤ 20 %', niveles: [20, 15, 10, 5],
    test: (f) => { const v = valGraf(f, 'humedad'); return { hit: v != null && v <= 20, val: v } } },
  { key: 'eto', label: 'Alta demanda atmosférica', color: '#16A34A', unidad: 'mm', minimo: false,
    crit: 'ET₀ ≥ 6 mm/día', niveles: [6, 7, 8, 9],
    test: (f) => { const v = valGraf(f, 'eto'); return { hit: v != null && v >= 6, val: v } } }
]

const NIVEL_NOMBRES = ['Atención', 'Moderado', 'Alto', 'Crítico']
/** Colores de severidad 1–4 — mismos del heatmap "Intensidad por evento y día". */
const NIVEL_COLORES = ['#FDE68A', '#FB923C', '#EF4444', '#7F1D1D']

/** Nivel de severidad 1–4 de un valor que ya dispara el evento. */
function nivelDe(def: EventoDef, val: number, hit: boolean): number {
  if (!hit) return 0
  let n = 1
  for (let i = 0; i < def.niveles.length; i++) {
    if (def.minimo ? val <= def.niveles[i] : val >= def.niveles[i]) n = i + 1
  }
  return n
}

interface MunicipioRiesgo {
  id: number
  mun: string
  dep: string
  dias: number
  extrem: number
  /** Fecha en que ocurrió el extremo (dd/MM en los modales). */
  fechaExtrem: string
  /** Compañero del extremo (lluvia: probabilidad % ese día). */
  comp: number | null
  nivelMax: number
}

/** Alerta en severidad alta (nivel ≥ 3) para el modal de críticos/altos. */
interface AlertaFuerte {
  nivel: number
  evKey: string
  evLabel: string
  mun: string
  dep: string
  fecha: string
  valor: number
  unidad: string
}

interface Episodio { mun: string; dep: string; dias: number; ini: string; fin: string }

interface EventoRiesgo {
  def: EventoDef
  municipios: MunicipioRiesgo[]
  episodios: Episodio[]
  durProm: number
  durMax: number
  diaPico: { fecha: string; label: string; muns: number; dias: number; extrem: number | null } | null
}

const analisisRiesgo = computed(() => {
  const idx = idxDiaG.value
  const porMun = new Map<number, { id: number; mun: string; dep: string; filas: any[] }>()
  for (const f of baseGrafDig.value) {
    const id = Number(f.id_municipio)
    if (!Number.isFinite(id)) continue
    let g = porMun.get(id)
    if (!g) {
      g = { id, mun: f.municipio || `Mun. ${id}`, dep: nombreDep(f), filas: [] }
      porMun.set(id, g)
    }
    g.filas.push(f)
  }
  /* Orden cronológico por municipio (necesario para los episodios). */
  for (const g of porMun.values()) g.filas.sort((a, b) => String(a.fecha ?? '').localeCompare(String(b.fecha ?? '')))

  const diaAlertas = new Map<string, Record<string, number>>()
  /** fecha → clave de evento → nº de municipios afectados ese día. */
  const diaEvMun = new Map<string, Record<string, number>>()
  /** fecha → clave de evento → extremo de la variable ese día. */
  const diaEvExtrem = new Map<string, Record<string, number | null>>()
  /** fecha → clave de evento → severidad máxima (1..4) ese día. */
  const diaEvNivel = new Map<string, Record<string, number>>()
  const alertasMun = new Map<number, number>()
  const fuertes: AlertaFuerte[] = []
  /** `${fecha}|${evKey}` → municipios alertados ese día (detalle por clic). */
  const diaMunLista = new Map<string, { id: number; mun: string; dep: string; evLabel: string; valor: number; unidad: string; nivel: number }[]>()
  let criticos = 0
  let altos = 0
  const eventos: EventoRiesgo[] = []

  for (const def of EVENTOS) {
    const afect: MunicipioRiesgo[] = []
    const episodios: Episodio[] = []
    /** fecha → municipios en condición ese día + extremo y severidad del día. */
    const porDia = new Map<string, { muns: Set<number>; dias: number; extrem: number | null; nivel: number }>()
    for (const g of porMun.values()) {
      let dias = 0
      let extrem: number | null = null
      let fechaExtrem = ''
      let comp: number | null = null
      let nivelMax = 0
      const hitIdx: number[] = []
      for (const f of g.filas) {
        const { hit, val } = def.test(f)
        if (!hit || val == null) continue
        const nivel = nivelDe(def, val, hit)
        dias++
        alertasMun.set(g.id, (alertasMun.get(g.id) ?? 0) + 1)
        if (nivel >= 4) criticos++
        else if (nivel === 3) altos++
        if (nivel >= 3) {
          fuertes.push({ nivel, evKey: def.key, evLabel: def.label, mun: g.mun, dep: g.dep, fecha: String(f.fecha ?? ''), valor: val, unidad: def.unidad })
        }
        const fk = String(f.fecha ?? '')
        const lk = `${fk}|${def.key}`
        const lista = diaMunLista.get(lk) ?? []
        lista.push({ id: g.id, mun: g.mun, dep: g.dep, evLabel: def.label, valor: val, unidad: def.unidad, nivel })
        diaMunLista.set(lk, lista)
        const di = idx.get(fk)
        if (di != null) hitIdx.push(di)
        const rec = diaAlertas.get(fk) ?? {}
        rec[def.key] = (rec[def.key] ?? 0) + 1
        diaAlertas.set(fk, rec)
        const pd = porDia.get(fk) ?? { muns: new Set<number>(), dias: 0, extrem: null, nivel: 0 }
        pd.muns.add(g.id)
        pd.dias++
        pd.extrem = pd.extrem == null ? val : (def.minimo ? Math.min(pd.extrem, val) : Math.max(pd.extrem, val))
        pd.nivel = Math.max(pd.nivel, nivel)
        porDia.set(fk, pd)
        if (extrem == null || (def.minimo ? val < extrem : val > extrem)) {
          extrem = val
          fechaExtrem = fk
          nivelMax = nivel
          comp = def.key === 'lluvia' ? (valGraf(f, 'prob') ?? null) : null
        }
      }
      if (dias > 0 && extrem != null) {
        afect.push({ id: g.id, mun: g.mun, dep: g.dep, dias, extrem, fechaExtrem, comp, nivelMax })
        /* Episodios = tramos de días consecutivos en condición. */
        const idxs = [...new Set(hitIdx)].sort((a, b) => a - b)
        let ini = 0
        for (let i = 1; i <= idxs.length; i++) {
          if (i === idxs.length || idxs[i] !== idxs[i - 1] + 1) {
            episodios.push({ mun: g.mun, dep: g.dep, dias: i - ini, ini: diasG.value[idxs[ini]] ?? '', fin: diasG.value[idxs[i - 1]] ?? '' })
            ini = i
          }
        }
      }
    }
    afect.sort((a, b) => b.dias - a.dias || (def.minimo ? a.extrem - b.extrem : b.extrem - a.extrem))
    episodios.sort((a, b) => b.dias - a.dias)
    let diaPico: { fecha: string; label: string; muns: number; dias: number; extrem: number | null } | null = null
    for (const [fk, pd] of porDia) {
      if (!diaPico || pd.muns.size > diaPico.muns || (pd.muns.size === diaPico.muns && pd.dias > diaPico.dias)) {
        diaPico = { fecha: fk, label: diaCorto(fk), muns: pd.muns.size, dias: pd.dias, extrem: pd.extrem }
      }
      const rec = diaEvMun.get(fk) ?? {}
      rec[def.key] = pd.muns.size
      diaEvMun.set(fk, rec)
      const rex = diaEvExtrem.get(fk) ?? {}
      rex[def.key] = pd.extrem
      diaEvExtrem.set(fk, rex)
      const rn = diaEvNivel.get(fk) ?? {}
      rn[def.key] = pd.nivel
      diaEvNivel.set(fk, rn)
    }
    if (afect.length) {
      const durProm = episodios.length ? episodios.reduce((s, e) => s + e.dias, 0) / episodios.length : 0
      eventos.push({ def, municipios: afect, episodios, durProm, durMax: episodios[0]?.dias ?? 0, diaPico })
    }
  }
  eventos.sort((a, b) => b.municipios.length - a.municipios.length)

  return { totalMun: porMun.size, enRiesgo: alertasMun.size, criticos, altos, eventos, fuertes, diaMunLista, diaAlertas, diaEvMun, diaEvExtrem, diaEvNivel, alertasMun, porMun }
})

/** Nº de municipios afectados por un evento (para las tarjetas). */
function evMun(key: string): number {
  return analisisRiesgo.value.eventos.find((e) => e.def.key === key)?.municipios.length ?? 0
}

/* ─── G1 · Eventos dominantes (barras horizontales) ─── */
const opDominacion = computed(() => {
  const a = analisisRiesgo.value
  const rows = a.eventos.map((ev) => ({
    label: ev.def.label,
    color: ev.def.color,
    alertas: ev.municipios.reduce((s, m) => s + m.dias, 0),
    muns: ev.municipios.length
  }))
  return {
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps: any) => {
        const p = Array.isArray(ps) ? ps[0] : ps
        const r = rows[p.dataIndex]
        return r ? `<b>${r.label}</b><br/>${r.alertas} alertas (municipio·día)<br/>${r.muns} municipio(s) afectado(s)` : ''
      }
    },
    grid: { left: 176, right: 66, top: 8, bottom: 30 },
    xAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#EEF2F0' } }, axisLabel: { fontSize: 10.5, color: '#6B7280' } },
    yAxis: {
      type: 'category', inverse: true, data: rows.map((r) => r.label),
      axisLabel: { fontSize: 11, color: '#374151', width: 156, overflow: 'truncate' },
      axisLine: { lineStyle: { color: '#E5E7EB' } }, axisTick: { show: false }
    },
    series: [{
      type: 'bar', barMaxWidth: 26,
      data: rows.map((r) => ({ value: r.alertas, itemStyle: { color: r.color, borderRadius: [0, 6, 6, 0] } })),
      label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: '#374151' }
    }]
  }
})

const fDominacion = computed(() => {
  const a = analisisRiesgo.value
  return [['Evento', 'Alertas (municipio·día)', 'Municipios'],
    ...a.eventos.map((ev) => [ev.def.label, ev.municipios.reduce((s, m) => s + m.dias, 0), ev.municipios.length])] as any[][]
})

/* ─── G2 · Evolución diaria de eventos (barras apiladas por día) ─── */
const opEvolucion = computed(() => {
  const a = analisisRiesgo.value
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { bottom: 0, textStyle: { fontSize: 10.5 }, type: 'scroll' },
    grid: { left: 46, right: 18, top: 16, bottom: 64 },
    xAxis: ejeFechas(labelsDias.value),
    yAxis: {
      type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#EEF2F0' } },
      axisLabel: { fontSize: 11, color: '#6B7280' },
      name: 'municipio·días', nameTextStyle: { fontSize: 10, color: '#9CA3AF' }
    },
    series: a.eventos.map((ev) => ({
      name: ev.def.label, type: 'bar', stack: 'ev', barMaxWidth: 30,
      data: diasG.value.map((d) => a.diaEvMun.get(String(d))?.[ev.def.key] ?? 0),
      itemStyle: { color: ev.def.color }
    }))
  }
})

const fEvolucion = computed(() => {
  const a = analisisRiesgo.value
  return [['Día', ...a.eventos.map((e) => e.def.label)],
    ...diasG.value.map((d, i) => [labelsDias.value[i], ...a.eventos.map((e) => a.diaEvMun.get(String(d))?.[e.def.key] ?? 0)])] as any[][]
})

/* ─── G3 · Intensidad por evento y día (heatmap: severidad 1–4) ─── */
const opIntensidad = computed(() => {
  const a = analisisRiesgo.value
  const evs = a.eventos
  const idxDia = new Map<string, number>()
  diasG.value.forEach((d, i) => idxDia.set(String(d), i))
  const cells: [number, number, number][] = []
  const cifras = new Map<string, number>()
  const textos = new Map<string, string>()
  for (const [fk, rec] of a.diaEvNivel) {
    const di = idxDia.get(String(fk))
    if (di == null) continue
    for (const [k, niv] of Object.entries(rec)) {
      if (!niv) continue
      const ei = evs.findIndex((e) => e.def.key === k)
      if (ei < 0) continue
      cells.push([di, ei, niv])
      const n = a.diaEvMun.get(String(fk))?.[k] ?? 0
      cifras.set(`${di}|${ei}`, n)
      const ex = a.diaEvExtrem.get(String(fk))?.[k]
      textos.set(`${di}|${ei}`,
        `<b>${evs[ei].def.label}</b> — ${diaCorto(fk)}<br/>Intensidad: ${NIVEL_NOMBRES[niv - 1]} (${niv}/4)<br/>${n} municipio(s) alertado(s)` +
        (ex != null ? `<br/>Extremo del día: ${ex} ${evs[ei].def.unidad}` : ''))
    }
  }
  return {
    tooltip: { position: 'top', formatter: (p: any) => textos.get(`${p.value[0]}|${p.value[1]}`) ?? '' },
    grid: { left: 170, right: 18, top: 8, bottom: 74 },
    xAxis: {
      type: 'category', data: labelsDias.value, splitArea: { show: true },
      axisLabel: { fontSize: 10, rotate: 38, hideOverlap: true, interval: 0, color: '#6B7280' }
    },
    yAxis: {
      type: 'category', data: evs.map((e) => e.def.label), inverse: true, splitArea: { show: true },
      axisLabel: { fontSize: 11, color: '#374151', width: 158, overflow: 'truncate' }
    },
    visualMap: {
      type: 'piecewise',
      orient: 'horizontal', left: 'center', bottom: 0,
      itemWidth: 14, itemHeight: 14,
      textStyle: { fontSize: 10.5, color: '#6B7280' },
      pieces: [
        { value: 1, label: '1 Atención', color: '#FDE68A' },
        { value: 2, label: '2 Moderado', color: '#FB923C' },
        { value: 3, label: '3 Alto', color: '#EF4444' },
        { value: 4, label: '4 Crítico', color: '#7F1D1D' }
      ]
    },
    series: [{
      type: 'heatmap', data: cells,
      label: {
        show: true, fontSize: 10, fontWeight: 700, color: 'auto',
        formatter: (p: any) => cifras.get(`${p.value[0]}|${p.value[1]}`) ?? ''
      },
      emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(15,23,42,0.35)' } },
      itemStyle: { borderColor: '#fff', borderWidth: 1 }
    }]
  }
})

const fIntensidad = computed(() => {
  const a = analisisRiesgo.value
  return [['Evento', ...labelsDias.value],
    ...a.eventos.map((ev) => [ev.def.label, ...diasG.value.map((d) => {
      const niv = a.diaEvNivel.get(String(d))?.[ev.def.key]
      if (!niv) return ''
      const n = a.diaEvMun.get(String(d))?.[ev.def.key] ?? 0
      return `${NIVEL_NOMBRES[niv - 1]} (${niv}) · ${n} mun`
    })])] as any[][]
})

/* ─── G4 · Ranking de municipios (selector por evento) ─── */
const rankEv = ref('todos')
const rankOpciones = computed(() => [
  { key: 'todos', label: 'Todos' },
  ...analisisRiesgo.value.eventos.map((e) => ({ key: e.def.key, label: e.def.label }))
])
watch(rankOpciones, (ops) => { if (!ops.some((o) => o.key === rankEv.value)) rankEv.value = 'todos' })

const rankingMun = computed(() => {
  const a = analisisRiesgo.value
  type Row = { id: number; mun: string; dep: string; valor: number; extra: string }
  let rows: Row[]
  if (rankEv.value === 'todos') {
    rows = []
    for (const [id, n] of a.alertasMun) {
      const g = a.porMun.get(id)
      if (g) rows.push({ id, mun: g.mun, dep: g.dep, valor: n, extra: '' })
    }
  } else {
    const ev = a.eventos.find((e) => e.def.key === rankEv.value)
    rows = ev
      ? ev.municipios.map((m) => ({
          id: m.id, mun: m.mun, dep: m.dep, valor: m.dias,
          extra: `${m.extrem} ${ev.def.unidad}${ev.def.key === 'lluvia' && m.comp != null ? ` · ${m.comp} %` : ''}`
        }))
      : []
  }
  rows.sort((x, y) => y.valor - x.valor)
  return rows.slice(0, 12)
})

const opRanking = computed(() => {
  const ev = analisisRiesgo.value.eventos.find((e) => e.def.key === rankEv.value)
  const esTodos = !ev
  const color = ev?.def.color ?? '#15803D'
  const rows = rankingMun.value
  return {
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps: any) => {
        const p = Array.isArray(ps) ? ps[0] : ps
        const r = rows[p.dataIndex]
        if (!r) return ''
        return `<b>${r.mun}</b> (${r.dep})<br/>` +
          (esTodos ? `${r.valor} alertas (municipio·día)` : `${r.valor} día(s) en riesgo${r.extra ? `<br/>Extremo: ${r.extra}` : ''}`)
      }
    },
    grid: { left: 130, right: 62, top: 8, bottom: 30 },
    xAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#EEF2F0' } }, axisLabel: { fontSize: 10.5, color: '#6B7280' } },
    yAxis: {
      type: 'category', inverse: true, data: rows.map((r) => r.mun),
      axisLabel: { fontSize: 11, color: '#374151', formatter: (v: string) => truncaPalabras(v, 2) },
      axisLine: { lineStyle: { color: '#E5E7EB' } }, axisTick: { show: false }
    },
    series: [{
      type: 'bar', barMaxWidth: 24, data: rows.map((r) => r.valor),
      itemStyle: { color, borderRadius: [0, 6, 6, 0] },
      label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: '#374151' }
    }]
  }
})

const fRanking = computed(() => {
  const ev = analisisRiesgo.value.eventos.find((e) => e.def.key === rankEv.value)
  const esTodos = !ev
  return [['Departamento', 'Municipio', esTodos ? 'Alertas (municipio·día)' : 'Días en riesgo', esTodos ? '' : `Extremo (${ev!.def.unidad})`],
    ...rankingMun.value.map((r) => [r.dep, r.mun, r.valor, r.extra])] as any[][]
})

/* ─── G5 · Persistencia de eventos (duración promedio de episodios) ─── */
const persistencia = computed(() =>
  analisisRiesgo.value.eventos
    .map((ev) => ({
      label: ev.def.label,
      color: ev.def.color,
      prom: Math.round(ev.durProm * 10) / 10,
      max: ev.durMax,
      eps: ev.episodios.length,
      top: ev.episodios[0] ?? null
    }))
    .sort((a, b) => b.prom - a.prom)
)

const opPersistencia = computed(() => {
  const rows = persistencia.value
  return {
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps: any) => {
        const p = Array.isArray(ps) ? ps[0] : ps
        const r = rows[p.dataIndex]
        if (!r) return ''
        return `<b>${r.label}</b><br/>Duración promedio: ${r.prom} días<br/>Máximo: ${r.max} día(s)${r.top ? ` (${r.top.mun})` : ''}<br/>Episodios: ${r.eps}`
      }
    },
    grid: { left: 176, right: 76, top: 8, bottom: 30 },
    xAxis: {
      type: 'value', splitLine: { lineStyle: { color: '#EEF2F0' } },
      axisLabel: { fontSize: 10.5, color: '#6B7280', formatter: (v: number) => `${v} d` }
    },
    yAxis: {
      type: 'category', inverse: true, data: rows.map((r) => r.label),
      axisLabel: { fontSize: 11, color: '#374151', width: 156, overflow: 'truncate' },
      axisLine: { lineStyle: { color: '#E5E7EB' } }, axisTick: { show: false }
    },
    series: [{
      type: 'bar', barMaxWidth: 26,
      data: rows.map((r) => ({ value: r.prom, itemStyle: { color: r.color, borderRadius: [0, 6, 6, 0] } })),
      label: { show: true, position: 'right', fontSize: 10.5, fontWeight: 700, color: '#374151', formatter: (p: any) => `${p.value} d` }
    }]
  }
})

const fPersistencia = computed(() =>
  [['Evento', 'Duración promedio (días)', 'Máximo (días)', 'Episodios'],
    ...persistencia.value.map((r) => [r.label, r.prom, r.max, r.eps])] as any[][]
)

/* ─── Agregados diarios para las variables (G6/G7/G8) ─── */
interface AggDia {
  tmax: number | null
  tmin: number | null
  pmax: number | null
  nLluvia: number
  etoSum: number
  etoN: number
  nEto: number
}

const aggDiaria = computed(() => {
  const m = new Map<string, AggDia>()
  for (const f of baseGrafDig.value) {
    const d = String(f.fecha ?? '')
    if (!d) continue
    let e = m.get(d)
    if (!e) { e = { tmax: null, tmin: null, pmax: null, nLluvia: 0, etoSum: 0, etoN: 0, nEto: 0 }; m.set(d, e) }
    const tx = valGraf(f, 'tempMax')
    if (tx != null) e.tmax = e.tmax == null ? tx : Math.max(e.tmax, tx)
    const tn = valGraf(f, 'tempMin')
    if (tn != null) e.tmin = e.tmin == null ? tn : Math.min(e.tmin, tn)
    const pr = valGraf(f, 'precip')
    if (pr != null) {
      e.pmax = e.pmax == null ? pr : Math.max(e.pmax, pr)
      if (pr >= 20) e.nLluvia++
    }
    const et = valGraf(f, 'eto')
    if (et != null) {
      e.etoSum += et
      e.etoN++
      if (et >= 6) e.nEto++
    }
  }
  return m
})

function serieDia(sel: (e: AggDia) => number | null): (number | null)[] {
  return diasG.value.map((d) => {
    const e = aggDiaria.value.get(String(d))
    return e ? sel(e) : null
  })
}

/* ─── G6 · Extremos de temperatura (Tmax máx / Tmin mín nacional) ─── */
const opTemperatura = computed(() => ({
  tooltip: { trigger: 'axis', valueFormatter: (v: any) => v == null ? '—' : `${v} °C` },
  legend: { bottom: 0, textStyle: { fontSize: 11 } },
  grid: { left: 50, right: 18, top: 18, bottom: 64 },
  xAxis: ejeFechas(labelsDias.value),
  yAxis: {
    type: 'value', scale: true, splitLine: { lineStyle: { color: '#EEF2F0' } },
    axisLabel: { fontSize: 11, color: '#6B7280', formatter: (v: number) => `${v} °C` }
  },
  series: [
    {
      name: 'Máxima Tmax prevista', type: 'line', smooth: true, showSymbol: true, symbolSize: 6, connectNulls: true,
      data: serieDia((e) => e.tmax), lineStyle: { width: 2.5, color: '#DC2626' }, itemStyle: { color: '#DC2626' },
      markLine: {
        silent: true, symbol: 'none',
        lineStyle: { color: '#DC2626', type: 'dashed', opacity: 0.55 },
        label: { fontSize: 10, color: '#DC2626', formatter: '35 °C calor' },
        data: [{ yAxis: 35 }]
      }
    },
    {
      name: 'Mínima Tmin prevista', type: 'line', smooth: true, showSymbol: true, symbolSize: 6, connectNulls: true,
      data: serieDia((e) => e.tmin), lineStyle: { width: 2.5, color: '#2563EB' }, itemStyle: { color: '#2563EB' },
      markLine: {
        silent: true, symbol: 'none',
        lineStyle: { color: '#0EA5E9', type: 'dashed', opacity: 0.55 },
        label: { fontSize: 10, color: '#0284C7', formatter: '0 °C helada' },
        data: [{ yAxis: 0 }]
      }
    }
  ]
}))

const fTemperatura = computed(() => {
  const a = serieDia((e) => e.tmax)
  const b = serieDia((e) => e.tmin)
  return [['Día', 'Máx. Tmax (°C)', 'Mín. Tmin (°C)'],
    ...labelsDias.value.map((l, i) => [l, a[i] ?? '—', b[i] ?? '—'])] as any[][]
})

/* ─── G7 · Precipitación: intensidad (mm máx) + cobertura (municipios ≥ 20 mm) ─── */
const opPrecipitacion = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { bottom: 0, textStyle: { fontSize: 11 } },
  grid: { left: 50, right: 54, top: 22, bottom: 64 },
  xAxis: ejeFechas(labelsDias.value),
  yAxis: [
    {
      type: 'value', name: 'mm', splitLine: { lineStyle: { color: '#EEF2F0' } },
      axisLabel: { fontSize: 10.5, color: '#6B7280' }, nameTextStyle: { fontSize: 10, color: '#9CA3AF' }
    },
    {
      type: 'value', name: 'municipios', minInterval: 1, splitLine: { show: false },
      axisLabel: { fontSize: 10.5, color: '#6B7280' }, nameTextStyle: { fontSize: 10, color: '#9CA3AF' }
    }
  ],
  series: [
    {
      name: 'Precipitación máx. prevista (mm)', type: 'bar', barMaxWidth: 26,
      data: serieDia((e) => e.pmax),
      itemStyle: { color: '#38BDF8', borderRadius: [5, 5, 0, 0] }
    },
    {
      name: 'Municipios con lluvia ≥ 20 mm', type: 'line', yAxisIndex: 1, smooth: true, connectNulls: true,
      data: serieDia((e) => e.nLluvia),
      lineStyle: { width: 2.5, color: '#2563EB' }, itemStyle: { color: '#2563EB' }
    }
  ]
}))

const fPrecipitacion = computed(() => {
  const a = serieDia((e) => e.pmax)
  const b = serieDia((e) => e.nLluvia)
  return [['Día', 'Precipitación máx. (mm)', 'Municipios con ≥ 20 mm'],
    ...labelsDias.value.map((l, i) => [l, a[i] ?? '—', b[i] ?? '—'])] as any[][]
})

/* ─── G8 · Demanda atmosférica: ET₀ promedio + cobertura ≥ 6 mm ─── */
const opEto = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { bottom: 0, textStyle: { fontSize: 11 } },
  grid: { left: 54, right: 54, top: 22, bottom: 64 },
  xAxis: ejeFechas(labelsDias.value),
  yAxis: [
    {
      type: 'value', name: 'mm/día', splitLine: { lineStyle: { color: '#EEF2F0' } },
      axisLabel: { fontSize: 10.5, color: '#6B7280' }, nameTextStyle: { fontSize: 10, color: '#9CA3AF' }
    },
    {
      type: 'value', name: 'municipios', minInterval: 1, splitLine: { show: false },
      axisLabel: { fontSize: 10.5, color: '#6B7280' }, nameTextStyle: { fontSize: 10, color: '#9CA3AF' }
    }
  ],
  series: [
    {
      name: 'ET₀ promedio nacional (mm/día)', type: 'line', smooth: true, connectNulls: true,
      data: serieDia((e) => e.etoN ? Math.round((e.etoSum / e.etoN) * 100) / 100 : null),
      lineStyle: { width: 2.5, color: '#16A34A' }, itemStyle: { color: '#16A34A' }, areaStyle: { opacity: 0.1 }
    },
    {
      name: 'Municipios con ET₀ ≥ 6 mm', type: 'bar', yAxisIndex: 1, barMaxWidth: 26,
      data: serieDia((e) => e.nEto),
      itemStyle: { color: '#86EFAC', borderRadius: [5, 5, 0, 0] }
    }
  ]
}))

const fEto = computed(() => {
  const a = serieDia((e) => e.etoN ? Math.round((e.etoSum / e.etoN) * 100) / 100 : null)
  const b = serieDia((e) => e.nEto)
  return [['Día', 'ET₀ promedio (mm/día)', 'Municipios con ET₀ ≥ 6 mm'],
    ...labelsDias.value.map((l, i) => [l, a[i] ?? '—', b[i] ?? '—'])] as any[][]
})

/* ─── Modal de detalle (tarjetas Y gráficas: todo es clicable) ─── */
const riesgoModal = ref<{ visible: boolean; titulo: string; sub: string; cols: string[]; filas: any[][]; acento?: string; celdaColores?: (string | undefined)[][] }>({
  visible: false, titulo: '', sub: '', cols: [], filas: []
})

/** Hereda colores de las gráficas a las celdas: columna "Severidad" → color 1–4
    del heatmap; columna "Evento" → color de su serie (barras/ranking). */
function heredarColores(cols: string[], filas: any[][]): (string | undefined)[][] | undefined {
  const si = cols.indexOf('Severidad')
  const ei = cols.indexOf('Evento')
  if (si < 0 && ei < 0) return undefined
  const celdas = filas.map((r) => {
    const arr: (string | undefined)[] = []
    if (si >= 0) {
      const m = /\((\d)\/4\)/.exec(String(r[si] ?? ''))
      if (m) arr[si] = NIVEL_COLORES[Number(m[1]) - 1]
    }
    if (ei >= 0) {
      const def = EVENTOS.find((d) => d.label === String(r[ei] ?? ''))
      if (def) arr[ei] = def.color
    }
    return arr
  })
  return celdas.some((r) => r.some(Boolean)) ? celdas : undefined
}

function abrirModal(titulo: string, sub: string, cols: string[], filas: any[][], acento?: string) {
  riesgoModal.value = { visible: true, titulo, sub, cols, filas, acento, celdaColores: heredarColores(cols, filas) }
}

function nivelTxt(n: number) { return n ? `${NIVEL_NOMBRES[n - 1]} (${n}/4)` : '—' }

/** Municipios de un evento (tarjeta y clic en "Eventos dominantes"). */
function detalleEvento(ev: EventoRiesgo) {
  abrirModal(
    `${ev.def.label} — municipios afectados`,
    `Umbral: ${ev.def.crit} · ${ev.municipios.length} municipios · día pico: ${ev.diaPico?.label ?? '—'}${ev.diaPico?.extrem != null ? ` (${ev.diaPico.extrem} ${ev.def.unidad})` : ''}`,
    ['Departamento', 'Municipio', 'Días en riesgo', `Extremo (${ev.def.unidad})`, 'Fecha del extremo'],
    ev.municipios.slice(0, 80).map((m) => [m.dep, m.mun, m.dias, m.extrem, diaCorto(m.fechaExtrem)]),
    ev.def.color
  )
}

/** Contenido (columnas/filas) de UN evento en UN día — base del modal y del wizard. */
function contenidoDiaEvento(fecha: string, ev: EventoRiesgo): { cols: string[]; filas: any[][]; n: number } {
  const lista = analisisRiesgo.value.diaMunLista.get(`${fecha}|${ev.def.key}`) ?? []
  const filas = [...lista]
    .sort((x, y) => y.nivel - x.nivel || (ev.def.minimo ? x.valor - y.valor : y.valor - x.valor))
    .map((r) => [r.dep, r.mun, `${r.valor} ${r.unidad}`, nivelTxt(r.nivel)])
  return { cols: ['Departamento', 'Municipio', 'Valor', 'Severidad'], filas, n: filas.length }
}

/** Municipios alertados por UN evento en UN día (clic en el heatmap). */
function detalleDiaEvento(fecha: string, ev: EventoRiesgo) {
  const c = contenidoDiaEvento(fecha, ev)
  abrirModal(
    `${ev.def.label} — ${diaCorto(fecha)}`,
    `${ev.def.crit} · ${c.n} municipio(s) en alerta ese día`,
    c.cols,
    c.filas,
    ev.def.color
  )
}

/* ─── Wizard de un día (clic en "Evolución de eventos"): paso 1 = resumen
   con los eventos activos en la fecha; un paso por cada evento con sus
   municipios. Las filas del resumen son clicables para saltar al paso. ─── */
const wiz = ref<{ visible: boolean; fecha: string; paso: number }>({ visible: false, fecha: '', paso: 0 })

const wizEventos = computed(() => {
  const a = analisisRiesgo.value
  const fk = wiz.value.fecha
  if (!wiz.value.visible || !fk) return []
  const rec = a.diaEvMun.get(fk) ?? {}
  return a.eventos.filter((ev) => (rec[ev.def.key] ?? 0) > 0)
})

const wizPasos = computed(() => 1 + wizEventos.value.length)

const wizContenido = computed(() => {
  const a = analisisRiesgo.value
  const fk = wiz.value.fecha
  const paso = wiz.value.paso
  const vacio = { titulo: '', sub: '', cols: [] as string[], filas: [] as any[][], acento: undefined as string | undefined, filaColores: undefined as (string | undefined)[] | undefined, celdaColores: undefined as (string | undefined)[][] | undefined }
  if (!fk) return vacio
  if (paso <= 0) {
    const rec = a.diaEvMun.get(fk) ?? {}
    const niv = a.diaEvNivel.get(fk) ?? {}
    const ex = a.diaEvExtrem.get(fk) ?? {}
    const evs = wizEventos.value
    if (!evs.length) return { ...vacio, titulo: `Eventos del ${diaCorto(fk)}` }
    return {
      titulo: `Eventos del ${diaCorto(fk)}`,
      sub: `${evs.length} evento(s) activos ese día — clic en un evento para ver sus municipios`,
      cols: ['Evento', 'Municipios', 'Severidad máx', 'Extremo del día'],
      acento: undefined,
      filaColores: evs.map((ev) => ev.def.color),
      celdaColores: undefined,
      filas: evs.map((ev) => [
        ev.def.label,
        rec[ev.def.key] ?? 0,
        nivelTxt(niv[ev.def.key] ?? 0),
        ex[ev.def.key] != null ? `${ex[ev.def.key]} ${ev.def.unidad}` : '—'
      ]) as any[][]
    }
  }
  const ev = wizEventos.value[paso - 1]
  if (!ev) return vacio
  const c = contenidoDiaEvento(fk, ev)
  return {
    titulo: `${ev.def.label} — ${diaCorto(fk)}`,
    sub: `${ev.def.crit} · ${c.n} municipio(s) en alerta ese día`,
    cols: c.cols,
    acento: ev.def.color,
    filaColores: undefined,
    celdaColores: heredarColores(c.cols, c.filas),
    filas: c.filas
  }
})

function abrirWizardDia(fecha: any) {
  const fk = String(fecha ?? '')
  if (!fk) return
  wiz.value = { visible: true, fecha: fk, paso: 0 }
}
function wizAnterior() { if (wiz.value.paso > 0) wiz.value.paso-- }
function wizSiguiente() { if (wiz.value.paso < wizPasos.value - 1) wiz.value.paso++ }
function wizIrPasoFila(i: number) { if (i >= 0 && i < wizEventos.value.length) wiz.value.paso = i + 1 }

/** Un municipio del ranking: todas sus alertas por día. */
function detalleMunicipio(row: { id: number; mun: string; dep: string; valor: number }) {
  const a = analisisRiesgo.value
  const soloEv = rankEv.value !== 'todos' ? a.eventos.find((e) => e.def.key === rankEv.value) : null
  const filas: any[][] = []
  for (const [k, arr] of a.diaMunLista) {
    for (const it of arr) {
      if (it.id !== row.id) continue
      if (soloEv && it.evLabel !== soloEv.def.label) continue
      filas.push([diaCorto(k.split('|')[0]), it.evLabel, `${it.valor} ${it.unidad}`, nivelTxt(it.nivel)])
    }
  }
  filas.sort((x, y) => String(x[0]).localeCompare(String(y[0])))
  abrirModal(
    `${row.mun} — detalle por día`,
    `${row.dep} · ${filas.length} alerta(s)${soloEv ? ` · ${soloEv.def.label}` : ' · todos los eventos'}`,
    ['Día', 'Evento', 'Valor', 'Severidad'],
    filas.slice(0, 150),
    soloEv?.def.color
  )
}

/** Episodios de un evento (clic en "Persistencia"). */
function detalleEpisodios(ev: EventoRiesgo) {
  abrirModal(
    `Persistencia — ${ev.def.label}`,
    `${ev.episodios.length} episodio(s) · promedio ${Math.round(ev.durProm * 10) / 10} días · máximo ${ev.durMax} días`,
    ['Departamento', 'Municipio', 'Días', 'Inicio', 'Fin'],
    ev.episodios.slice(0, 120).map((e) => [e.dep, e.mun, e.dias, diaCorto(e.ini), diaCorto(e.fin)]),
    ev.def.color
  )
}

/** Clic en un día de temperatura / precipitación / ET₀ → detalle municipal. */
function detalleDiaVariable(di: number, tipo: 'temperatura' | 'precip' | 'eto') {
  const fecha = diasG.value[di]
  if (fecha == null) return
  const filasF = baseGrafDig.value.filter((f) => String(f.fecha ?? '') === fecha)
  const nombre = (f: any) => f.municipio || `Mun. ${f.id_municipio}`
  const depDe = (f: any) => nombreDep(f)
  let titulo = ''
  let sub = ''
  let cols: string[] = []
  let filas: any[][] = []
  let acento: string | undefined

  if (tipo === 'temperatura') {
    acento = '#DC2626'
    const evCalor = EVENTOS.find((e) => e.key === 'calor')!
    const evHelada = EVENTOS.find((e) => e.key === 'helada')!
    titulo = `Extremos de temperatura — ${diaCorto(fecha)}`
    cols = ['Departamento', 'Municipio', 'T. máx (°C)', 'T. mín (°C)', 'Evento']
    const out: { mun: string; dep: string; tx: number | null; tn: number | null; ev: string; nivel: number }[] = []
    for (const f of filasF) {
      const tx = valGraf(f, 'tempMax')
      const tn = valGraf(f, 'tempMin')
      const hc = tx != null && tx >= 35 ? nivelDe(evCalor, tx, true) : 0
      const hf = tn != null && tn <= 0 ? nivelDe(evHelada, tn, true) : 0
      const ev = [hc ? 'Calor extremo' : '', hf ? 'Frío extremo' : ''].filter(Boolean).join(' + ')
      if (hc || hf) out.push({ mun: nombre(f), dep: depDe(f), tx, tn, ev, nivel: Math.max(hc, hf) })
    }
    out.sort((a, b) => b.nivel - a.nivel || (b.tx ?? -99) - (a.tx ?? -99))
    if (out.length) {
      filas = out.map((r) => [r.dep, r.mun, r.tx ?? '—', r.tn ?? '—', r.ev])
      sub = `${out.length} municipio(s) con evento de temperatura el ${diaCorto(fecha)}`
    } else {
      const top = filasF
        .filter((f) => valGraf(f, 'tempMax') != null)
        .sort((a, b) => (valGraf(b, 'tempMax') ?? -999) - (valGraf(a, 'tempMax') ?? -999))
        .slice(0, 10)
      filas = top.map((f) => [depDe(f), nombre(f), valGraf(f, 'tempMax') ?? '—', valGraf(f, 'tempMin') ?? '—', 'sin evento'])
      sub = `Sin eventos de temperatura el ${diaCorto(fecha)} — los 10 municipios más calurosos`
    }
  } else if (tipo === 'precip') {
    acento = '#38BDF8'
    const evLluvia = EVENTOS.find((e) => e.key === 'lluvia')!
    titulo = `Precipitación — ${diaCorto(fecha)}`
    cols = ['Departamento', 'Municipio', 'Precipitación (mm)', 'Prob. (%)', 'Severidad']
    const out = filasF
      .map((f) => ({ mun: nombre(f), dep: depDe(f), pr: valGraf(f, 'precip'), pb: valGraf(f, 'prob') }))
      .filter((r) => r.pr != null && r.pr > 0)
      .sort((a, b) => (b.pr ?? 0) - (a.pr ?? 0))
    const n20 = out.filter((r) => (r.pr ?? 0) >= 20).length
    filas = out.slice(0, 100).map((r) => {
      const hit = r.pr != null && (r.pr >= 20 || (r.pr >= 10 && (r.pb ?? 0) >= 70))
      return [r.dep, r.mun, r.pr ?? '—', r.pb != null ? `${r.pb} %` : '—', hit ? nivelTxt(nivelDe(evLluvia, r.pr!, true)) : '—']
    })
    sub = `${out.length} municipio(s) con lluvia · ${n20} con ≥ 20 mm (cobertura del evento)${out.length > 100 ? ' · primeros 100' : ''}`
  } else {
    acento = '#16A34A'
    const evEto = EVENTOS.find((e) => e.key === 'eto')!
    titulo = `Demanda atmosférica — ${diaCorto(fecha)}`
    cols = ['Departamento', 'Municipio', 'ET₀ (mm/día)', 'Severidad']
    const out = filasF
      .map((f) => ({ mun: nombre(f), dep: depDe(f), et: valGraf(f, 'eto') }))
      .filter((r) => r.et != null)
      .sort((a, b) => (b.et ?? 0) - (a.et ?? 0))
    const n6 = out.filter((r) => (r.et ?? 0) >= 6).length
    filas = out.slice(0, 100).map((r) => [r.dep, r.mun, r.et ?? '—', (r.et ?? 0) >= 6 ? nivelDe(evEto, r.et!, true) : 0])
    filas = filas.map((r) => [r[0], r[1], r[2], nivelTxt(Number(r[3]))])
    sub = `${n6} de ${out.length} municipio(s) con ET₀ ≥ 6 mm${out.length > 100 ? ' · primeros 100' : ''}`
  }
  abrirModal(titulo, sub, cols, filas, acento)
}

/** Clic en cualquier gráfica → popup con el detalle correspondiente. */
function onGrafClick(graf: string, p: any) {
  if (!p) return
  const a = analisisRiesgo.value
  if (graf === 'dominacion') {
    const ev = a.eventos[p.dataIndex]
    if (ev) detalleEvento(ev)
    return
  }
  if (graf === 'evolucion') {
    const fecha = diasG.value[p.dataIndex]
    if (fecha != null) abrirWizardDia(fecha)
    return
  }
  if (graf === 'intensidad') {
    const fecha = diasG.value[p.value?.[0]]
    const ev = a.eventos[p.value?.[1]]
    if (fecha != null && ev) detalleDiaEvento(fecha, ev)
    return
  }
  if (graf === 'ranking') {
    const row = rankingMun.value[p.dataIndex]
    if (row) detalleMunicipio(row)
    return
  }
  if (graf === 'persistencia') {
    const pr = persistencia.value[p.dataIndex]
    const ev = pr ? a.eventos.find((e) => e.def.label === pr.label) : null
    if (ev) detalleEpisodios(ev)
    return
  }
  if (graf === 'temperatura') { detalleDiaVariable(p.dataIndex, 'temperatura'); return }
  if (graf === 'precipitacion') { detalleDiaVariable(p.dataIndex, 'precip'); return }
  if (graf === 'eto') { detalleDiaVariable(p.dataIndex, 'eto'); return }
}

function abrirRiesgoModal(tipo: string) {
  const a = analisisRiesgo.value
  if (tipo === 'criticos' || tipo === 'altos') {
    const nivel = tipo === 'criticos' ? 4 : 3
    const lista = a.fuertes
      .filter((f) => f.nivel === nivel)
      .sort((x, y) => x.fecha.localeCompare(y.fecha))
    abrirModal(
      tipo === 'criticos' ? 'Eventos críticos' : 'Eventos altos',
      `${lista.length} alertas en nivel ${tipo === 'criticos' ? 'crítico (4)' : 'alto (3)'} — municipio · día · evento`,
      ['Día', 'Evento', 'Departamento', 'Municipio', 'Valor'],
      lista.slice(0, 120).map((f) => [diaCorto(f.fecha), f.evLabel, f.dep, f.mun, `${f.valor} ${f.unidad}`])
    )
    return
  }
  const ev = a.eventos.find((e) => e.def.key === tipo)
  if (ev) detalleEvento(ev)
}



/* El buscador de municipios y los botones de encuadre viven SOBRE el mapa
   (fila del Menú, dentro de SinbMapaDigitales). */

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  recargar()
}

/** "Limpiar" de SinbFiltrosGeo (sección Tabla): resetea los filtros geo. */
function onLimpiar() {
  geoParams.value = {}
  recargar()
}

/** Botón “Actualizar” de la cabecera: recarga lo que esté activo. */
function actualizar() {
  if (mostrarPronostico.value) recargar()
  cargarMapaNacional()
}

/* ─── Consulta directa por coordenadas ─── */
const coordValidas = computed(() => {
  const la = Number(lat.value)
  const lo = Number(lon.value)
  return lat.value !== '' && lon.value !== '' && Number.isFinite(la) && Number.isFinite(lo) &&
    la >= -90 && la <= 90 && lo >= -180 && lo <= 180
})

/** Convierte `hourly`/`daily`/`data` (objeto de series o array) en filas planas. */
function aplanar(resp: any): any[] {
  if (!resp) return []
  if (Array.isArray(resp)) return resp
  if (typeof resp !== 'object') return []
  const candidato = resp.hourly ?? resp.daily ?? resp.data ?? resp.resultados ?? resp.datos ?? null
  if (Array.isArray(candidato)) return candidato
  if (candidato && typeof candidato === 'object') return zipear(candidato)
  const conSeries = Object.keys(resp).filter((k) => Array.isArray(resp[k]))
  if (conSeries.length) return zipear(resp)
  return [resp]
}
function zipear(obj: Record<string, any>): any[] {
  const claves = Object.keys(obj).filter((k) => Array.isArray(obj[k]))
  if (!claves.length) return [obj]
  const n = Math.max(...claves.map((k) => obj[k].length), 0)
  const filas: any[] = []
  for (let i = 0; i < n; i++) {
    const f: Record<string, any> = {}
    for (const k of claves) f[k] = obj[k][i]
    filas.push(f)
  }
  return filas
}

const colsCoord = computed(() => {
  const prioridad = ['time', 'date', 'fecha', 'interval', 'datetime']
  const set: string[] = []
  for (const f of filasCoord.value) {
    for (const k of Object.keys(f ?? {})) if (!set.includes(k)) set.push(k)
  }
  return set
    .sort((a, b) => {
      const ia = prioridad.indexOf(a)
      const ib = prioridad.indexOf(b)
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
    })
    .slice(0, 10)
})

const ETIQUETAS: Record<string, string> = {
  time: 'Fecha y hora', date: 'Fecha', fecha: 'Fecha', datetime: 'Fecha y hora', interval: 'Intervalo',
  temperature_2m: 'Temperatura (°C)', temperature_2m_apparent: 'Sensación (°C)',
  precipitation: 'Precipitación (mm)', rain: 'Lluvia (mm)', snowfall: 'Nieve (cm)',
  wind_speed_10m: 'Viento (km/h)', wind_direction_10m: 'Dirección viento (°)',
  relative_humidity_2m: 'Humedad (%)', cloud_cover: 'Nubosidad (%)',
  weather_code: 'Código WMO', is_day: 'Día (1) / Noche (0)',
  sunrise: 'Amanecer', sunset: 'Atardecer'
}
function etiquetaCol(c: string): string {
  if (ETIQUETAS[c]) return ETIQUETAS[c]
  return c.replace(/_/g, ' ').replace(/^\w/, (m) => m.toUpperCase())
}
function valorCelda(v: any): string {
  if (v == null || v === '') return '—'
  if (Array.isArray(v)) return v.length ? valorCelda(v[0]) : '—'
  if (typeof v === 'object') { try { return JSON.stringify(v) } catch { return '—' } }
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)))
  const s = String(v)
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 16).replace('T', ' ')
  return s
}

async function consultar() {
  if (!coordValidas.value) return
  consultando.value = true
  errorCoord.value = ''
  try {
    const resp = await consultarHourly(Number(lat.value), Number(lon.value), 72)
    const filas = aplanar(resp)
    filasCoord.value = filas.slice(0, 24)
    if (!filas.length) errorCoord.value = 'La consulta no devolvió datos para esas coordenadas.'
  } catch (e) {
    filasCoord.value = []
    errorCoord.value = mensajeError(e)
  } finally {
    consultando.value = false
  }
}

onMounted(() => {
  auth.asegurarCargado()
  if (route.query.tab === 'tabla') tab.value = 'Tabla de datos'
  if (route.query.tab === 'graficos') tab.value = 'Gráficos'
  if (mostrarPronostico.value) recargar()
  cargarMapaNacional()
  void cargarMunGeo()
  nextTick(() => chartDigital.updateOption())
})
</script>

<style scoped>
/* Grillas de la pestaña Gráficos */
.graf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
.graf-wide { grid-column: 1 / -1; }
@media (max-width: 1100px) { .graf-grid { grid-template-columns: 1fr; } }
.sinb-empty-graf { margin-top: 16px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 12px; padding: 14px 16px; font-size: 13.5px; font-weight: 600; }
.sinb-sub-aviso { background: #FFFBEB; border: 1px solid #FDE68A; color: #92400E; border-radius: 999px; padding: 3px 11px; font-size: 12px; font-weight: 500; white-space: normal; }
.sinb-sub-aviso b { font-weight: 800; }
.sinb-aviso-fila { display: flex; margin: -12px 0 20px; }
.sinb-riesgo-ok { margin-top: 16px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 12px; padding: 14px 16px; font-size: 13.5px; font-weight: 600; line-height: 1.55; }
/* Bandas del dashboard (títulos de sección) */
.graf-banda { display: flex; flex-direction: column; gap: 2px; margin-top: 22px; margin-bottom: 10px; }
.graf-banda-titulo { font-size: 15px; font-weight: 800; color: var(--gray-800, #1F2937); }
.graf-banda-sub { font-size: 12.5px; color: var(--gray-500, #6B7280); }

/* Chips del ranking de municipios (selector de evento) */
.rank-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.rank-chip {
  border: 1px solid var(--gray-200, #E5E7EB); background: #fff; color: var(--gray-600, #4B5563);
  border-radius: 999px; padding: 4px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
  transition: background .12s, border-color .12s, color .12s;
}
.rank-chip:hover { border-color: #15803D; color: #14532D; }
.rank-chip.active { background: #14532D; border-color: #14532D; color: #fff; }

/* Tarjetas KPI clicables (abren el modal de detalle) */
button.sinb-kpi.kpi-click { font: inherit; color: inherit; text-align: left; cursor: pointer; transition: transform .12s, box-shadow .12s, border-color .12s; }
button.sinb-kpi.kpi-click:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15, 23, 42, 0.14); border-color: #15803D; }
button.sinb-kpi.kpi-click:disabled { opacity: .55; cursor: default; }

/* Tarjetas KPI del resumen: compactas — badge pequeño + valor + chevron arriba,
   título y criterio en dos líneas abajo */
.kpi-grid-mini { grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
button.sinb-kpi.kpi-mini { flex-direction: column; align-items: stretch; gap: 9px; padding: 13px 14px; border-radius: 12px; }
.kpi-mini-head { display: flex; align-items: center; gap: 9px; }
.kpi-mini-ic { width: 26px; height: 26px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.kpi-mini-val { font-size: 20px; font-weight: 800; color: var(--gray-900, #0F172A); line-height: 1; font-variant-numeric: tabular-nums; }
.kpi-mini-arrow { margin-left: auto; color: #9CA3AF; transition: color .12s, transform .12s; }
.kpi-mini:hover:not(:disabled) .kpi-mini-arrow { color: #15803D; transform: translateX(2px); }
.kpi-mini-txt { display: flex; flex-direction: column; gap: 2px; }
.kpi-mini-tit { font-size: 12.5px; font-weight: 700; color: var(--gray-800, #1F2937); line-height: 1.3; }
.kpi-mini-sub { font-size: 11px; font-weight: 500; color: var(--gray-500, #6B7280); line-height: 1.35; }

.celda-trunca { display: block; max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.coord-fila { display: flex; gap: 14px; align-items: flex-start; flex-wrap: wrap; margin-top: 6px; }
.coord-campo { min-width: 180px; flex: 0 1 220px; }
.coord-campo .input { width: 100%; }
.coord-label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.coord-fila .btn { margin-top: 24px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }

/* ─── Tabla matriz: columnas Departamento/Provincia/Municipio fijas (sticky)
       mientras la tabla hace scroll horizontal entre las fechas. ─── */
.dig-matriz { width: max-content; min-width: 100%; }
.dig-matriz td, .dig-matriz th { white-space: nowrap; }
.dig-matriz thead th { position: sticky; top: 0; z-index: 2; }
.dig-matriz .c-dep {
  position: sticky; left: 0;
  width: 150px; min-width: 150px; max-width: 150px;
  background: var(--white, #fff); z-index: 1;
  overflow: hidden; text-overflow: ellipsis;
}
.dig-matriz .c-prov {
  position: sticky; left: 150px;
  width: 140px; min-width: 140px; max-width: 140px;
  background: var(--white, #fff); z-index: 1;
  overflow: hidden; text-overflow: ellipsis;
}
.dig-matriz .c-mun {
  position: sticky; left: 290px;
  width: 170px; min-width: 170px; max-width: 170px;
  background: var(--white, #fff); z-index: 1;
  border-right: 1px solid var(--gray-200, #E5E7EB);
  overflow: hidden; text-overflow: ellipsis;
}
.dig-matriz thead .c-dep, .dig-matriz thead .c-prov, .dig-matriz thead .c-mun {
  z-index: 4; background: var(--gray-50, #F9FAFB);
}
.dig-matriz td { padding: 6px 8px; font-size: 12.5px; text-align: center; font-weight: 700; }
.dig-matriz td.c-dep, .dig-matriz td.c-prov, .dig-matriz td.c-mun {
  text-align: left; padding-left: 14px; padding-right: 10px;
  color: var(--gray-700, #374151);
}
.dig-matriz td.c-mun { font-weight: 600; color: var(--gray-600, #4B5563); }
.dig-matriz .c-fecha { min-width: 78px; }
.dig-matriz tbody tr:hover td.c-dep,
.dig-matriz tbody tr:hover td.c-prov,
.dig-matriz tbody tr:hover td.c-mun { background: var(--sinb-50, #EEF2FF); }
</style>
