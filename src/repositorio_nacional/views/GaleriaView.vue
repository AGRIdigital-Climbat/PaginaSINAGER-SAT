<template>
  <div class="repo-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Repositorio Nacional de Documentos</h1>
        <p class="page-subtitle">{{ subtitle }}</p>
      </div>
      <div class="head-actions">
        <button type="button" class="btn btn-primary btn-head" @click="abrirSubir('DOC_PRECEDENTE')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Subir documento (EDAN PRECEDENTE)
        </button>
        <button type="button" class="btn btn-otros btn-head" @click="abrirSubir('OTROS')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Otros
        </button>
      </div>
    </div>

    <!-- Contador general de documentos (todo el historial, según el alcance del rol) -->
    <!-- KPIs clickeables: cada uno filtra por origen, en expediente y en tabla -->
    <div class="stats-row" :class="{ 'is-loading': conteoCargando }">
      <button
        type="button"
        class="stat-card sc-total"
        :class="{ 'is-on': filtroOrigen === null }"
        :aria-pressed="filtroOrigen === null"
        title="Ver todos los orígenes (sin filtro)"
        @click="filtrarPorOrigen(null)"
      >
        <span class="stat-ico st-total">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg>
        </span>
        <div class="stat-txt">
          <span class="stat-value">{{ textoConteo(conteo.total) }}</span>
          <span class="stat-label">Total de documentos</span>
        </div>
      </button>
      <button
        type="button"
        class="stat-card sc-edan"
        :class="{ 'is-on': filtroOrigen === 'EDAN' }"
        :aria-pressed="filtroOrigen === 'EDAN'"
        :title="filtroOrigen === 'EDAN' ? 'Quitar el filtro EDAN' : 'Filtrar solo EDAN'"
        @click="filtrarPorOrigen('EDAN')"
      >
        <span class="stat-ico st-edan">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </span>
        <div class="stat-txt">
          <span class="stat-value">{{ textoConteo(conteo.edan) }}</span>
          <span class="stat-label">EDAN</span>
        </div>
        <svg v-if="filtroOrigen === 'EDAN'" class="stat-filtro" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>
      </button>
      <button
        type="button"
        class="stat-card sc-rida"
        :class="{ 'is-on': filtroOrigen === 'RIDA' }"
        :aria-pressed="filtroOrigen === 'RIDA'"
        :title="filtroOrigen === 'RIDA' ? 'Quitar el filtro RIDA' : 'Filtrar solo RIDA'"
        @click="filtrarPorOrigen('RIDA')"
      >
        <span class="stat-ico st-rida">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86 1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </span>
        <div class="stat-txt">
          <span class="stat-value">{{ textoConteo(conteo.rida) }}</span>
          <span class="stat-label">RIDA</span>
        </div>
        <svg v-if="filtroOrigen === 'RIDA'" class="stat-filtro" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>
      </button>
      <button
        type="button"
        class="stat-card sc-doc"
        :class="{ 'is-on': filtroOrigen === 'DOC_PRECEDENTE' }"
        :aria-pressed="filtroOrigen === 'DOC_PRECEDENTE'"
        :title="filtroOrigen === 'DOC_PRECEDENTE' ? 'Quitar el filtro EDAN PRECEDENTE' : 'Filtrar solo EDAN PRECEDENTE'"
        @click="filtrarPorOrigen('DOC_PRECEDENTE')"
      >
        <span class="stat-ico st-doc">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
        </span>
        <div class="stat-txt">
          <span class="stat-value">{{ textoConteo(conteo.doc_precedente) }}</span>
          <span class="stat-label">EDAN PRECEDENTE</span>
        </div>
        <svg v-if="filtroOrigen === 'DOC_PRECEDENTE'" class="stat-filtro" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>
      </button>
      <button
        type="button"
        class="stat-card sc-otros"
        :class="{ 'is-on': filtroOrigen === 'OTROS' }"
        :aria-pressed="filtroOrigen === 'OTROS'"
        :title="filtroOrigen === 'OTROS' ? 'Quitar el filtro OTROS' : 'Filtrar solo OTROS'"
        @click="filtrarPorOrigen('OTROS')"
      >
        <span class="stat-ico st-otros">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
        </span>
        <div class="stat-txt">
          <span class="stat-value">{{ textoConteo(conteo.otros) }}</span>
          <span class="stat-label">OTROS</span>
        </div>
        <svg v-if="filtroOrigen === 'OTROS'" class="stat-filtro" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>
      </button>
    </div>

    <!-- Barra de filtros (misma estructura que EDAN Local / Historial) -->
    <div class="filtros-card">
      <div class="filtros-row">
        <template v-if="alcanceGeo === 'nacional'">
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
              <option v-for="p in filtroProvincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in filtroMunicipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <template v-else-if="alcanceGeo === 'departamento'">
          <div class="filtro-group">
            <label>Departamento</label>
            <select v-model="filtroDepto" class="input" disabled>
              <option :value="auth.idDepartamento">{{ auth.departamentoNombre || 'Mi departamento' }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Provincia</label>
            <select v-model="filtroProv" @change="onProvChange" class="input">
              <option :value="null">Todas</option>
              <option v-for="p in filtroProvincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="filtro-group">
            <label>Municipio</label>
            <select v-model="filtroMun" @change="onMunChange" class="input" :disabled="!filtroProv">
              <option :value="null">Todos</option>
              <option v-for="m in filtroMunicipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
        </template>
        <div class="filtro-group" v-else>
          <label>Municipio</label>
          <input type="text" class="input" :value="auth.municipioNombre || 'Mi municipio'" disabled />
        </div>

        <div class="filtro-group">
          <label>Tipo documento</label>
          <select v-model="filtroTipoDoc" @change="aplicarFiltros" class="input">
            <option :value="null">Todos</option>
            <option v-for="t in tiposDocumento" :key="tipoId(t)" :value="tipoId(t)">{{ tipoNombre(t) }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Origen</label>
          <select v-model="filtroOrigen" @change="aplicarFiltros" class="input">
            <option :value="null">Todos</option>
            <option value="EDAN">EDAN</option>
            <option value="RIDA">RIDA</option>
            <option value="DOC_PRECEDENTE">EDAN PRECEDENTE</option>
            <option value="OTROS">OTROS</option>
          </select>
        </div>
        <div class="filtro-group filtro-fechas">
          <label>Rango de fechas</label>
          <div class="fechas-inputs">
            <input type="date" v-model="filtroDesde" class="input" @change="aplicarFiltros" title="Desde" />
            <span class="fechas-sep">–</span>
            <input type="date" v-model="filtroHasta" class="input" @change="aplicarFiltros" title="Hasta" />
          </div>
        </div>
        <div class="filtros-actions">
          <button type="button" class="btn btn-ghost btn-sm" @click="clearFiltros" title="Limpiar filtros">Limpiar</button>
        </div>
      </div>
    </div>

    <!-- Toolbar -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="searchInput" type="text" class="search-input" placeholder="Buscar por nombre de documento..." @input="onBuscarInput" />
        <button v-if="searchInput" type="button" class="search-clear" @click="clearSearch">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count" :title="modoAgrupado ? 'Expedientes (documentos agrupados por expediente/padre)' : 'Documentos individuales'"
        >{{ total }} {{ modoAgrupado ? (total === 1 ? 'expediente' : 'expedientes') : total === 1 ? 'documento' : 'documentos' }}</span
      >
      <!-- Selector de vista: la actual (por expediente) y la tabla -->
      <div class="view-switch" role="group" aria-label="Cambiar vista de la galería">
        <button
          type="button"
          class="vs-btn"
          :class="{ 'is-on': vista === 'expediente' }"
          :aria-pressed="vista === 'expediente'"
          title="Una fila por expediente con sus documentos en carrusel"
          @click="cambiarVista('expediente')"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
          Expediente
        </button>
        <button
          type="button"
          class="vs-btn"
          :class="{ 'is-on': vista === 'tabla' }"
          :aria-pressed="vista === 'tabla'"
          title="Listado plano de documentos en tabla"
          @click="cambiarVista('tabla')"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="9" y1="10" x2="9" y2="20"/></svg>
          Tabla
        </button>
      </div>
    </div>

    <!-- Estado carga / vacío -->
    <div v-if="cargando" class="loading-area">
      <div class="loading-spinner" style="width:34px;height:34px"></div>
    </div>
    <div v-else-if="errorCarga" class="empty-state error-state">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#B91C1C" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p class="empty-title">No se pudo cargar el repositorio</p>
      <p class="empty-text">{{ errorCarga }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:8px" @click="cargarDocumentos">Reintentar</button>
    </div>
    <div v-else-if="(modoAgrupado ? grupos.length : documentos.length) === 0" class="empty-state">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      <p class="empty-title">No hay documentos</p>
      <p class="empty-text">
        Rango aplicado: <b>{{ rangoTexto }}</b>. Ajuste los filtros o suba un respaldo municipal (EDAN PRECEDENTE).
      </p>
      <button v-if="filtroDesde || filtroHasta" type="button" class="btn btn-ghost btn-sm" style="margin-top:8px" @click="quitarFiltroFechas">
        Buscar en todo el historial
      </button>
    </div>

    <!-- Filas por expediente (modo agrupado): header + carrusel horizontal propio -->
    <div v-else-if="modoAgrupado" class="filas-exp">
      <section v-for="g in grupos" :key="g.clave" class="fila">
        <header class="fila-head">
          <div class="fila-titulo">
            <span class="repo-badge-origen" :class="origenClase(g)">{{ origenLabelDoc(g) }}</span>
            <h3 :title="grupoTitulo(g)">{{ grupoTitulo(g) }}</h3>
          </div>
          <div class="fila-meta">
            <span class="fila-datos">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              {{ g.total_documentos }} documento{{ g.total_documentos === 1 ? '' : 's' }}
            </span>
            <span v-if="ubicacionTexto(g)" class="fila-datos" title="Departamento | Provincia | Municipio">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {{ ubicacionTexto(g) }}
            </span>
            <button
              v-if="(g.documentos_compartidos ?? 0) > 0"
              type="button"
              class="share-badge"
              :title="shareTooltip(g)"
              @click="toggleShare(g.clave)"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
              Mismo PDF en {{ g.documentos_compartidos }} expediente{{ g.documentos_compartidos === 1 ? '' : 's' }}
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" class="share-caret" :class="{ open: sharesOpen[g.clave] }"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          </div>
        </header>

        <!-- Coincidencias por hash (expansión en línea) -->
        <div v-if="sharesOpen[g.clave] && g.comparte_con && g.comparte_con.length" class="exp-share">
          <div v-for="(c, i) in g.comparte_con" :key="i" class="exp-share-item">
            <span class="repo-badge-origen mini" :class="origenClase(c)">{{ origenLabelDoc(c) }}</span>
            <div class="exp-share-body">
              <div class="exp-share-head">
                <b :title="c.etiqueta || c.clave">{{ c.etiqueta || c.clave }}</b>
                <span class="exp-share-n">{{ c.documentos_comunes }} documento{{ c.documentos_comunes === 1 ? '' : 's' }} idéntico{{ c.documentos_comunes === 1 ? '' : 's' }}</span>
              </div>
              <ul class="exp-share-docs">
                <li v-for="dd in c.documentos" :key="dd.id_documento">
                  <span class="exp-doc-name" :title="dd.nombre_documento ?? undefined">{{ dd.nombre_documento || `Documento #${dd.id_documento}` }}</span>
                  <code v-if="dd.hash_sha256" class="hash16" title="Hash SHA-256 (coincidencia exacta)">{{ dd.hash_sha256 }}</code>
                  <button type="button" class="btn btn-ghost btn-sm" @click="verDocumento({ id_documento: dd.id_documento, nombre_documento: dd.nombre_documento ?? undefined, origen: c.tipo })">Ver</button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Carrusel de documentos (scroll individual por fila) -->
        <div class="fila-lane" tabindex="0" role="group" :aria-label="'Documentos del expediente ' + grupoTitulo(g)">
          <article v-for="d in g.documentos" :key="docId(d)" class="lane-card">
            <!-- Nombre + estado de firma en UNA sola línea: si el nombre es largo se trunca con puntos suspensivos antes del badge -->
            <div class="doc-top">
              <h4 class="lane-titulo" :title="docNombre(d)">{{ docNombre(d) }}</h4>
              <span class="firma-badge" :class="firmaBadge(d)!.clase" :title="firmaBadge(d)!.tooltip">
                <svg v-if="firmaBadge(d)!.clase === 'sig-ok'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                {{ firmaBadge(d)!.label }}
              </span>
            </div>
            <div class="lane-meta">
              <span v-if="docTipoNombre(d)" class="meta-chip" title="Tipo de documento">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                {{ docTipoNombre(d) }}
              </span>
            </div>
            <!-- Quién lo subió (alineado a la izquierda) -->
            <div v-if="docSubidoNombre(d)" class="meta-line meta-user" title="Subido por">
              <svg class="meta-ico" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span class="meta-user-text">
                <span class="meta-user-name">{{ docSubidoNombre(d) }}</span>
                <span v-if="docSubidoCargo(d)" class="meta-user-cargo">{{ docSubidoCargo(d) }}</span>
              </span>
            </div>
            <!-- Nota de observaciones (pequeña, azul, cursiva) -->
            <p v-if="docObservaciones(d)" class="doc-nota" :title="docObservaciones(d)">
              <span class="nota-text">{{ docObservaciones(d) }}</span>
            </p>
            <div class="lane-actions">
              <button type="button" class="btn btn-sm btn-primary" :disabled="abriendoId === docId(d)" @click="verDocumento(d)">
                <svg v-if="abriendoId === docId(d)" class="spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                Ver documento
              </button>
              <div class="repo-card-icons icons-end">
                <!-- Fecha a la izquierda del pie, iconos a la derecha -->
                <span v-if="docFecha(d)" class="meta-date" title="Fecha del documento">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  {{ formatFecha(docFecha(d)) }}
                </span>
                <button
                  v-if="firmaBadge(d)!.clase === 'sig-ok'"
                  class="icon-btn firmas"
                  :title="'Ver firmas digitales' + ((d.cantidad_firmas ?? 0) > 0 ? ` (${d.cantidad_firmas})` : '')"
                  @click="verFirmas(d)"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                </button>
                <button class="icon-btn" title="Descargar" @click="descargar(d)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                </button>
                <template v-if="puedeGestionarDoc(d)">
                  <button class="icon-btn" title="Editar observaciones (solo creador, ≤ 3 días)" @click="abrirEditar(d)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z"/></svg>
                  </button>
                  <button class="icon-btn danger" title="Eliminar (solo creador, ≤ 3 días)" @click="confirmarEliminar(d)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                  </button>
                </template>
              </div>
            </div>
          </article>
          <p v-if="!g.documentos.length" class="fila-vacia">Sin documentos visibles para su alcance en este expediente.</p>
        </div>
      </section>
    </div>

    <!-- Vista en tabla (documentos individuales: el mismo listado plano, paginado) -->
    <div v-else class="tabla-wrap">
      <table class="repo-table">
        <thead>
          <tr>
            <th
              v-for="c in columnasTabla"
              :key="c.key"
              :class="[c.clase, 'th-sort', { 'is-active': ordenCol === c.key }]"
              :aria-sort="ordenCol === c.key ? (ordenDir === 'asc' ? 'ascending' : 'descending') : 'none'"
              :title="ordenCol === c.key ? 'Ordenado por ' + c.label.toLowerCase() + ' · clic para invertir' : 'Ordenar por ' + c.label.toLowerCase()"
              @click="ordenarColumna(c)"
            >
              {{ c.label }}
              <svg v-if="ordenCol === c.key" class="sort-ico on" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path v-if="ordenDir === 'asc'" d="m6 15 6-6 6 6"/><path v-else d="m6 9 6 6 6-6"/></svg>
              <svg v-else class="sort-ico" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m8 10 4-4 4 4"/><path d="m8 14 4 4 4-4"/></svg>
            </th>
            <th class="th-acciones">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="doc in documentosVisibles" :key="docId(doc)">
            <td class="c-origen"><span class="repo-badge-origen" :class="origenClase(doc)">{{ origenLabelDoc(doc) }}</span></td>
            <td class="c-nombre" :title="docNombre(doc)">{{ docNombre(doc) }}</td>
            <td class="c-tipo">{{ docTipoNombre(doc) || '—' }}</td>
            <td class="c-fecha">
              <span v-if="docFecha(doc)" class="meta-date" title="Fecha del documento">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                {{ formatFecha(docFecha(doc)) }}
              </span>
              <template v-else>—</template>
            </td>
            <td class="c-firma">
              <span class="firma-badge" :class="firmaBadge(doc)!.clase" :title="firmaBadge(doc)!.tooltip">
                <svg v-if="firmaBadge(doc)!.clase === 'sig-ok'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                {{ firmaBadge(doc)!.label }}
              </span>
            </td>
            <td class="c-subido">
              <template v-if="docSubidoNombre(doc)">
                <div class="c-sub">{{ docSubidoNombre(doc) }}</div>
                <div v-if="docSubidoCargo(doc)" class="c-sub-cargo">{{ docSubidoCargo(doc) }}</div>
              </template>
              <template v-else>—</template>
            </td>
            <td class="c-loc">{{ ubicacionTexto(doc) || '—' }}</td>
            <td class="c-obs" :title="docObservaciones(doc)">{{ docObservaciones(doc) || '—' }}</td>
            <td class="c-acciones">
              <button type="button" class="icon-btn" :disabled="abriendoId === docId(doc)" title="Ver documento" @click="verDocumento(doc)">
                <svg v-if="abriendoId === docId(doc)" class="spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button type="button" class="icon-btn" title="Descargar" @click="descargar(doc)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              </button>
              <button
                v-if="firmaBadge(doc)!.clase === 'sig-ok'"
                type="button"
                class="icon-btn firmas"
                :title="'Ver firmas digitales' + ((doc.cantidad_firmas ?? 0) > 0 ? ` (${doc.cantidad_firmas})` : '')"
                @click="verFirmas(doc)"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
              </button>
              <template v-if="puedeGestionarDoc(doc)">
                <button type="button" class="icon-btn" title="Editar observaciones (solo creador, ≤ 3 días)" @click="abrirEditar(doc)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z"/></svg>
                </button>
                <button type="button" class="icon-btn danger" title="Eliminar (solo creador, ≤ 3 días, EDAN PRECEDENTE u OTROS)" @click="confirmarEliminar(doc)">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Aviso de límite del repositorio completo (modo agrupado: /todo no pagina grupos) -->
    <p v-if="!cargando && modoAgrupado && docsTruncados && grupos.length > 0" class="todo-limit-aviso">
      Se muestran solo los primeros documentos del repositorio (límite por consulta). Aplique filtros para ver el resto con detalle.
    </p>

    <!-- Paginación (solo modo plano: el listado agrupado trae todos los expedientes) -->
    <div v-if="!cargando && !modoAgrupado && documentos.length > 0 && totalPaginas > 1" class="paginacion">
      <span class="pag-info">Mostrando {{ rangoInicio }}–{{ rangoFin }} de {{ total }}</span>
      <div class="pag-nav">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina <= 1" @click="irPagina(pagina - 1)">Anterior</button>
        <span class="pag-info">Página {{ pagina }} de {{ totalPaginas }}</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina >= totalPaginas" @click="irPagina(pagina + 1)">Siguiente</button>
      </div>
    </div>


    <!-- Visor PDF -->
    <RidaPdfVerModal
      :show="pdfVerVisible"
      :url="pdfVerUrl"
      :nombre="pdfVerNombre"
      :origen="pdfVerOrigen"
      :tipo="pdfVerTipo"
      :meta="pdfVerMeta"
      :firma="pdfVerFirma"
      @close="cerrarPdfVer"
      @ver-firma="pdfVerDoc && verFirmas(pdfVerDoc)"
    />

    <!-- Modal firmas digitales -->
    <div v-if="firmaVisible" class="modal-overlay" @click.self="cerrarFirmas">
      <div class="modal-firma">
        <div class="modal-firma-header">
          <h3>Información de la firma digital</h3>
          <button class="modal-close" aria-label="Cerrar" @click="cerrarFirmas">&times;</button>
        </div>
        <div class="modal-firma-body">
          <div v-if="firmaCargando" class="loading-area" style="padding:24px">
            <div class="loading-spinner" style="width:24px;height:24px"></div>
          </div>
          <template v-else>
            <p class="firma-doc-name">{{ firmaNombreDoc }}</p>
            <div class="firma-resumen">
              <span class="firma-chip" :class="firmaOk ? 'ok' : 'bad'">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path v-if="firmaOk" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path v-if="firmaOk" d="m9 12 2 2 4-4"/><circle v-if="!firmaOk" cx="12" cy="12" r="10"/><line v-if="!firmaOk" x1="12" y1="8" x2="12" y2="12"/><line v-if="!firmaOk" x1="12" y1="16" x2="12.01" y2="16"/></svg>
                {{ firmaOk ? 'Firma válida' : 'Revisar firma' }}
              </span>
              <span class="firma-meta">Firmas detectadas: {{ firmaCantidad }}</span>
              <span v-if="firmaFechaValidacion" class="firma-meta">Validado: {{ firmaFechaValidacion }}</span>
            </div>
            <p v-if="firmaMensaje" class="firma-mensaje">{{ firmaMensaje }}</p>
            <div v-if="firmaHash" class="firma-hash">
              <span class="fl">Hash del documento</span>
              <code>{{ firmaHash }}</code>
            </div>

            <div v-if="!firmasDetalle.length" class="firma-sin-firmas">No hay información detallada de firmas registrada.</div>
            <div v-for="(f, i) in firmasDetalle" :key="i" class="firma-card">
              <div class="firma-card-head">
                <span class="firma-idx">Firma {{ i + 1 }}</span>
                <span class="firma-estado" :class="firmaValida(f) ? 'ok' : 'bad'">{{ firmaValida(f) ? 'Válida' : 'Rechazada' }}</span>
              </div>
              <div class="firma-grid">
                <div class="firma-item"><span class="fl">Firmante</span><span class="fv">{{ f.certificado?.nombreSignatario || f.certificado?.nombre || '—' }}</span></div>
                <div class="firma-item"><span class="fl">CI / NIT</span><span class="fv">{{ f.certificado?.ciSignatario || f.certificado?.ci || f.certificado?.nitSignatario || '—' }}</span></div>
                <div class="firma-item"><span class="fl">Cargo</span><span class="fv">{{ f.certificado?.cargoSignatario || '—' }}</span></div>
                <div class="firma-item"><span class="fl">Organización</span><span class="fv">{{ f.certificado?.organizacionSignatario || '—' }}</span></div>
                <div class="firma-item"><span class="fl">Correo electrónico</span><span class="fv">{{ f.certificado?.correoElectronicoSignatario || f.certificado?.emailSignatario || '—' }}</span></div>
                <div class="firma-item"><span class="fl">Fecha de firma</span><span class="fv">{{ f.fechaFirma ? formatearFechaFirma(f.fechaFirma) : '—' }}</span></div>
              </div>
              <div class="firma-checks">
                <span :class="checkClase(f.noModificado)">No modificado</span>
                <span :class="checkClase(f.cadenaConfianza)">Cadena de confianza</span>
                <span :class="checkClase(f.firmadoDuranteVigencia)">Firmado en vigencia</span>
                <span :class="checkClase(f.timeStamp)">Sello de tiempo</span>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Modal subir -->
    <div v-if="modalSubir" class="modal-overlay" @click.self="cerrarSubir">
      <div class="modal">
        <div class="modal-header">
          <h3>{{ modoSubida === 'OTROS' ? 'Subir documento (OTROS)' : 'Subir documento (EDAN PRECEDENTE)' }}</h3>
          <button class="modal-close" @click="cerrarSubir">&times;</button>
        </div>
        <div class="modal-body">
          <p class="modal-subhint">
            {{ modoSubida === 'OTROS'
              ? 'Registro de documento OTROS. El código de expediente es opcional: si lo dejas vacío, la API genera uno automáticamente (OTROS-...).'
              : 'Registro de documento EDAN PRECEDENTE asociado a un expediente/código.' }}
          </p>
          <div class="form-group">
            <label class="required">Archivo (PDF)</label>
            <input type="file" class="form-input" accept=".pdf,application/pdf" @change="onFileChange" />
            <span v-if="uploadFile" class="file-hint">{{ uploadFile.name }} ({{ (uploadFile.size / 1024 / 1024).toFixed(2) }} MB)</span>
          </div>
          <div class="form-group">
            <label class="required">Tipo de documento</label>
            <select v-model="uploadForm.idTipoDocumento" class="form-input">
              <option :value="null" disabled>Seleccione tipo</option>
              <option v-for="t in tiposDocumento" :key="tipoId(t)" :value="tipoId(t)">{{ tipoNombre(t) }}</option>
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="required">Departamento</label>
              <select v-model="uploadForm.idDepartamento" class="form-input" :disabled="alcanceGeo !== 'nacional'" @change="onUpDeptoChange">
                <option :value="null" disabled>Seleccione</option>
                <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="required">Provincia</label>
              <select v-model="uploadForm.idProvincia" class="form-input" :disabled="alcanceGeo === 'municipio' || !uploadForm.idDepartamento" @change="onUpProvChange">
                <option :value="null" disabled>Seleccione</option>
                <option v-for="p in upProvincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="required">Municipio</label>
              <select v-model="uploadForm.idMunicipio" class="form-input" :disabled="alcanceGeo === 'municipio' || !uploadForm.idProvincia">
                <option :value="null" disabled>Seleccione</option>
                <option v-for="m in upMunicipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="required">Fecha de publicación</label>
              <input type="date" v-model="uploadForm.fechaDocumento" class="form-input" />
            </div>
            <div class="form-group" style="flex:2">
              <label class="required">Nombre del documento</label>
              <input type="text" v-model="uploadForm.nombreDocumento" class="form-input" placeholder="Título del documento" />
            </div>
          </div>
          <div class="form-group">
            <label :class="{ required: modoSubida !== 'OTROS' }">Código de expediente</label>
            <input
              type="text"
              v-model="uploadForm.codigoDocumento"
              class="form-input"
              maxlength="64"
              :placeholder="modoSubida === 'OTROS' ? 'Opcional: déjalo vacío para autogenerar (OTROS-...)' : 'Código EDAN o código del documento'"
            />
            <span v-if="modoSubida === 'OTROS'" class="file-hint">Si lo dejas vacío, la API genera el código (ej. OTROS-010101-2026-00006). Si indicas uno, se anexará a ese expediente.</span>
          </div>
          <div class="form-group">
            <label>Observaciones (opcional)</label>
            <textarea v-model="uploadForm.observaciones" class="form-input" rows="2" placeholder="Texto libre"></textarea>
          </div>
          <p v-if="uploadError" class="error-text">{{ uploadError }}</p>
          <p v-if="uploadOk" class="ok-text">{{ uploadOk }}</p>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" @click="cerrarSubir">Cancelar</button>
          <button class="btn btn-primary" :disabled="subiendo || !formValido" @click="subirDocumento">
            <span v-if="subiendo" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ subiendo ? 'Subiendo...' : 'Subir documento' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal editar (solo EDAN PRECEDENTE/OTROS propio, ≤ 3 días) -->
    <div v-if="modalEditar" class="modal-overlay" @click.self="cerrarEditar">
      <div class="modal modal--edit">
        <div class="modal-header">
          <h3>Editar documento</h3>
          <button class="modal-close" @click="cerrarEditar">&times;</button>
        </div>
        <div class="modal-body">
          <div v-if="editCargando" class="loading-area" style="padding:16px"><div class="loading-spinner" style="width:24px;height:24px"></div></div>
          <template v-else>
            <div class="edit-locked">
              <div class="form-group">
                <label>Origen</label>
                <span class="edit-badge"><span class="repo-badge-origen" :class="origenClase(editDocData)">{{ origenLabelDoc(editDocData) }}</span></span>
              </div>
              <div class="form-group" style="flex:2">
                <label>Nombre del documento</label>
                <input class="form-input" :value="editNombre" readonly />
              </div>
            </div>
            <div class="edit-locked">
              <div class="form-group">
                <label>Tipo de documento</label>
                <input class="form-input" :value="editCampo(editTipoNombre)" placeholder="—" readonly />
              </div>
              <div class="form-group">
                <label>Fecha del documento</label>
                <input class="form-input" :value="editCampo(editFechaTexto)" placeholder="—" readonly />
              </div>
              <div class="form-group">
                <label>Fecha de subida</label>
                <input class="form-input" :value="editCampo(editSubidaTexto)" placeholder="—" readonly />
              </div>
            </div>
            <div class="form-group">
              <label>Ubicación (Departamento | Provincia | Municipio)</label>
              <input class="form-input" :value="editCampo(editUbicacion)" placeholder="Sin ubicación" readonly />
            </div>
            <div class="form-group">
              <label>Código de expediente</label>
              <input class="form-input" :value="editCampo(editDocData.codigo_documento)" placeholder="—" readonly />
            </div>
            <div class="edit-locked">
              <div class="form-group" style="flex:2">
                <label>Subido por</label>
                <input class="form-input" :value="editCampo(editSubidoPor)" placeholder="—" readonly />
              </div>
              <div class="form-group">
                <label>Firma digital</label>
                <input class="form-input" :value="editCampo(editFirmaTexto)" placeholder="—" readonly />
              </div>
            </div>

            <div class="form-group">
              <label>Observaciones (editables)</label>
              <textarea v-model="editObservaciones" class="form-input" rows="3" placeholder="Texto libre"></textarea>
            </div>
            <p class="hint-text">El servidor solo permite actualizar las <b>observaciones</b> (PUT /repositorio/documentos/{id}). Los demás campos son de lectura. Solo el creador puede editar, dentro de los 3 días posteriores a la subida.</p>
            <p v-if="editError" class="error-text">{{ editError }}</p>
          </template>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" @click="cerrarEditar">Cancelar</button>
          <button class="btn btn-primary" :disabled="guardandoEdit || editCargando || !editListo" @click="guardarEditar">
            <span v-if="guardandoEdit" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ guardandoEdit ? 'Guardando...' : 'Guardar observaciones' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal eliminar (confirmación) -->
    <div v-if="modalEliminar" class="modal-overlay" @click.self="cerrarEliminar">
      <div class="modal-confirm" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
        <div class="modal-confirm-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
        </div>
        <h3 id="del-title" class="modal-confirm-title">¿Eliminar este documento?</h3>
        <p class="modal-confirm-doc" :title="delNombre">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <span>{{ delNombre }}</span>
        </p>
        <p class="modal-confirm-text">
          Solo es posible si es <b>EDAN PRECEDENTE</b> u <b>OTROS</b>, usted lo creó y no pasaron más de <b>3 días</b> desde la subida.
        </p>
        <div class="modal-confirm-note">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>Esta acción no se puede deshacer: el documento y su archivo se eliminan de forma permanente del repositorio.</span>
        </div>
        <p v-if="delError" class="error-text">{{ delError }}</p>
        <div class="modal-confirm-actions">
          <button type="button" class="btn btn-ghost" :disabled="eliminando" @click="cerrarEliminar">Cancelar</button>
          <button type="button" class="btn btn-danger" :disabled="eliminando" @click="ejecutarEliminar">
            <span v-if="eliminando" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
            {{ eliminando ? 'Eliminando...' : 'Eliminar definitivamente' }}
          </button>
        </div>
      </div>
    </div>

    <Transition name="toast-fade">
      <div v-if="toast.visible" class="toast" :class="{ 'is-error': toast.error }">{{ toast.message }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import RidaPdfVerModal from '../../components/rida/RidaPdfVerModal.vue'
import { useRepoAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../../stores/catalogos'
import { getAlcanceGeo } from '../../utils/roles'
import { rangoUltimoAnio, parseFechaLocal, aFechaISO } from '../../utils/fechas'
import { listarNacional, listarTodo, listarTipos, descargarDocumento, subirDocPrecedente, actualizarDocumento, obtenerDocumento, eliminarDocumentoHard, resolverUsuariosSubida, obtenerDepartamentos, obtenerProvincias, obtenerMunicipios, type RepoDocumento, type RepoGrupo } from '../api/repositorio'
import { parseResultadoFirma } from '../../api/repositorio'
import { formatearFechaFirma } from '../../api/firmaDigital'
import { mensajeError } from '../api/env'

const auth = useRepoAuthStore()
const catalogos = useCatalogosStore()

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))

const subtitle = computed(() => {
  if (alcanceGeo.value === 'nacional') return 'Vista nacional: EDAN, RIDA y respaldos municipales (EDAN PRECEDENTE)'
  if (alcanceGeo.value === 'departamento') return 'Documentos de su departamento (según su rol)'
  return 'Documentos de su municipio (según su rol)'
})

// Filtros (barra como historial)
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroProvincias = ref<any[]>([])
const filtroMunicipios = ref<any[]>([])
const filtroTipoDoc = ref<number | null>(null)
const filtroOrigen = ref<'EDAN' | 'RIDA' | 'DOC_PRECEDENTE' | 'OTROS' | null>(null)
const searchInput = ref('')
let searchTimer: any = null

const rangoDefecto = rangoUltimoAnio()
const filtroDesde = ref(rangoDefecto.desde)
const filtroHasta = ref(rangoDefecto.hasta)

// Datos — el GET nacional trae EXPEDIENTES (modo=agrupado) o documentos sueltos (modo=plano)
/* Dos vistas: 'expediente' (filas con carrusel de documentos) y 'tabla' (listado plano en tabla). */
type VistaGaleria = 'expediente' | 'tabla'
const VISTA_STORAGE_KEY = 'repo_vista'
function leerVista(): VistaGaleria {
  return localStorage.getItem(VISTA_STORAGE_KEY) === 'tabla' ? 'tabla' : 'expediente'
}
const vista = ref<VistaGaleria>(leerVista())
/* 'expediente' usa /documentos/todo; 'tabla' usa el listado plano paginado. */
const modoAgrupado = computed(() => vista.value === 'expediente')
const grupos = ref<RepoGrupo[]>([])
const documentos = ref<RepoDocumento[]>([])
const total = ref(0)
const cargando = ref(false)
const errorCarga = ref('')

/* Nombres resueltos de usuarios y ubicaciones (la API solo manda ids). */
const usuariosSubida = ref<Record<number, any>>({})
const geoDeptos = ref<any[]>([])
const geoProvincias = ref<Record<number, any[]>>({})
const geoMunicipios = ref<Record<string, any[]>>({})
const pagina = ref(1)
const porPagina = 50
const tiposDocumento = ref<any[]>([])

// Visor
const abriendoId = ref<number | string>('')
const pdfVerVisible = ref(false)
const pdfVerUrl = ref('')
const pdfVerNombre = ref('')
const pdfVerOrigen = ref('')
const pdfVerTipo = ref('')
const pdfVerMeta = ref('')
const pdfVerFirma = ref<{ clase: string; label: string; tooltip: string } | null>(null)
const pdfVerDoc = ref<any>(null)

// Firmas digitales
const firmaVisible = ref(false)
const firmaDoc = ref<any>(null)
const firmaCargando = ref(false)

// Subida
const modalSubir = ref(false)
const modoSubida = ref<'DOC_PRECEDENTE' | 'OTROS'>('DOC_PRECEDENTE')
const subiendo = ref(false)
const uploadFile = ref<File | null>(null)
const uploadError = ref('')
const uploadOk = ref('')
const upProvincias = ref<any[]>([])
const upMunicipios = ref<any[]>([])

// Edición (solo EDAN PRECEDENTE propio, ≤ 3 días)
const modalEditar = ref(false)
const editDoc = ref<any>(null)
const editDocData = ref<any>({})
const editNombre = ref('')
const editObservaciones = ref('')
const editError = ref('')
const editCargando = ref(false)
const editListo = ref(false)
const guardandoEdit = ref(false)

/* Campos de lectura del modal (se rellenan con la metadata GET /documentos/{id}) */
function editCampo(v: any): string {
  return v == null ? '' : String(v)
}
const editTipoNombre = computed(() => docTipoNombre(editDocData.value))
const editFechaTexto = computed(() => {
  const f = editDocData.value?.fecha_documento ?? editDocData.value?.fechaDocumento
  return f ? formatFecha(String(f)) : ''
})
const editSubidaTexto = computed(() => {
  const f = editDocData.value?.fecha_subida ?? editDocData.value?.fechaSubida
  return f ? formatFecha(String(f)) : ''
})
const editUbicacion = computed(() => ubicacionTexto(editDocData.value))
const editSubidoPor = computed(() => {
  const n = docSubidoNombre(editDocData.value)
  const c = docSubidoCargo(editDocData.value)
  if (!n) return ''
  return c ? `${n} · ${c}` : n
})
const editFirmaTexto = computed(() => {
  const d = editDocData.value || {}
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? 0)
  if (n > 0) return `Con firma digital (${n} firma${n === 1 ? '' : 's'})`
  return 'Sin firma digital'
})

/* Contador general (todo el historial, según el alcance del rol) */
const conteo = ref<{ total: number | null; edan: number | null; rida: number | null; doc_precedente: number | null; otros: number | null }>({
  total: null, edan: null, rida: null, doc_precedente: null, otros: null
})
const conteoCargando = ref(false)
const textoConteo = (n: number | null) => (n == null ? '—' : n.toLocaleString('es-BO'))

function alcanceGlobalParams(): { id_departamento?: number; id_provincia?: number; id_municipio?: number } {
  const p: { id_departamento?: number; id_provincia?: number; id_municipio?: number } = {}
  if (alcanceGeo.value === 'departamento') {
    if (auth.idDepartamento != null) p.id_departamento = auth.idDepartamento
  } else if (alcanceGeo.value === 'municipio') {
    if (auth.idDepartamento != null) p.id_departamento = auth.idDepartamento
    if (auth.idProvincia != null) p.id_provincia = auth.idProvincia
    if (auth.idMunicipio != null) p.id_municipio = auth.idMunicipio
  }
  return p
}

/** El `total` de la respuesta ya viene sin paginar: basta con pedir 1 ítem. */
async function cargarConteo() {
  conteoCargando.value = true
  const base = alcanceGlobalParams()
  const [t, e, r, d, o] = await Promise.allSettled([
    listarNacional({ ...base, modo: 'plano', limit: 1, skip: 0 }),
    listarNacional({ ...base, modo: 'plano', origen: 'EDAN', limit: 1, skip: 0 }),
    listarNacional({ ...base, modo: 'plano', origen: 'RIDA', limit: 1, skip: 0 }),
    listarNacional({ ...base, modo: 'plano', origen: 'DOC_PRECEDENTE', limit: 1, skip: 0 }),
    listarNacional({ ...base, modo: 'plano', origen: 'OTROS', limit: 1, skip: 0 })
  ])
  const val = (s: PromiseSettledResult<{ items: RepoDocumento[]; total: number }>) =>
    s.status === 'fulfilled' ? s.value.total : null
  conteo.value = { total: val(t), edan: val(e), rida: val(r), doc_precedente: val(d), otros: val(o) }
  conteoCargando.value = false
}

// Eliminación (confirmación en modal, solo EDAN PRECEDENTE propio ≤ 3 días)
const modalEliminar = ref(false)
const delDoc = ref<any>(null)
const delNombre = ref('')
const delError = ref('')
const eliminando = ref(false)
const sharesOpen = ref<Record<string, boolean>>({})
/* `/todo` acota los documentos anidados con limite_documentos: aviso si truncó. */
const docsTruncados = ref(false)

const uploadForm = ref({
  idTipoDocumento: null as number | null,
  idDepartamento: null as number | null,
  idProvincia: null as number | null,
  idMunicipio: null as number | null,
  fechaDocumento: aFechaISO(new Date()),
  nombreDocumento: '',
  codigoDocumento: '',
  observaciones: ''
})

const toast = ref<{ visible: boolean; message: string; error?: boolean }>({ visible: false, message: '' })
let toastTimer: any = null
function toastShow(message: string, error?: boolean) {
  if (toastTimer) clearTimeout(toastTimer)
  toast.value = { visible: true, message, error }
  toastTimer = setTimeout(() => { toast.value.visible = false }, 3200)
}

/* ── Orden por columna en la vista de tabla ──
   El endpoint no ordena (ignora ordenar_por / sort_by / limit alto), así que el
   orden se hace en cliente sobre el listado completo traído con `todos=true`. */
type ColTabla = {
  key: string
  label: string
  /** clase compartida con el <td> de la columna (ahí viven los anchos fijos) */
  clase: string
  tipo: 'texto' | 'fecha' | 'numero'
  get: (d: RepoDocumento) => string | number | null
}
const columnasTabla: ColTabla[] = [
  { key: 'origen', label: 'Origen', clase: 'c-origen', tipo: 'texto', get: (d) => origenLabelDoc(d) },
  { key: 'nombre', label: 'Documento', clase: 'c-nombre', tipo: 'texto', get: (d) => docNombre(d) },
  { key: 'tipo', label: 'Tipo', clase: 'c-tipo', tipo: 'texto', get: (d) => docTipoNombre(d) },
  { key: 'fecha', label: 'Fecha', clase: 'c-fecha', tipo: 'fecha', get: (d) => docFecha(d) },
  { key: 'firma', label: 'Firma', clase: 'c-firma', tipo: 'numero', get: (d) => Number(d.cantidad_firmas ?? 0) },
  { key: 'subido', label: 'Subido por', clase: 'c-subido', tipo: 'texto', get: (d) => docSubidoNombre(d) },
  { key: 'ubicacion', label: 'Ubicación', clase: 'c-loc', tipo: 'texto', get: (d) => ubicacionTexto(d) },
  { key: 'obs', label: 'Observaciones', clase: 'c-obs', tipo: 'texto', get: (d) => docObservaciones(d) },
]
const ordenCol = ref('')
const ordenDir = ref<'asc' | 'desc'>('asc')
/** Clic en el cabezal: la misma columna invierte la dirección; otra columna arranca con su orden natural. */
function ordenarColumna(c: ColTabla) {
  if (ordenCol.value === c.key) {
    ordenDir.value = ordenDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    ordenCol.value = c.key
    ordenDir.value = c.tipo === 'fecha' ? 'desc' : 'asc'
  }
  pagina.value = 1
}
/** Valor normalizado para comparar; null = sin dato (siempre queda al final). */
function valorOrdenTabla(d: RepoDocumento, c: ColTabla): string | number | null {
  const v = c.get(d)
  if (v === null || v === undefined) return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  const s = String(v).trim()
  if (!s || s === '—') return null
  if (c.tipo === 'fecha') {
    const ms = new Date(s).getTime()
    return Number.isFinite(ms) ? ms : null
  }
  return s.toLocaleLowerCase('es')
}
const documentosOrdenados = computed(() => {
  const c = columnasTabla.find((x) => x.key === ordenCol.value)
  const arr = [...documentos.value]
  if (!c) return arr
  const dir = ordenDir.value === 'asc' ? 1 : -1
  return arr.sort((a, b) => {
    const va = valorOrdenTabla(a, c)
    const vb = valorOrdenTabla(b, c)
    if (va === null && vb === null) return 0
    if (va === null) return 1
    if (vb === null) return -1
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir
    return String(va).localeCompare(String(vb), 'es', { numeric: true, sensitivity: 'base' }) * dir
  })
})
/** Página visible de la tabla: el corte se hace DESPUÉS de ordenar el listado completo. */
const documentosVisibles = computed(() => {
  if (modoAgrupado.value) return documentos.value
  const ini = (pagina.value - 1) * porPagina
  return documentosOrdenados.value.slice(ini, ini + porPagina)
})

const totalPaginas = computed(() => Math.max(1, Math.ceil(total.value / porPagina)))
const rangoInicio = computed(() => (pagina.value - 1) * porPagina + 1)
const rangoFin = computed(() => rangoInicio.value - 1 + (modoAgrupado.value ? grupos.value.length : documentosVisibles.value.length))
const rangoTexto = computed(() => {
  const f = (v: string) => (v ? formatFecha(v) : 'sin límite')
  return `${f(filtroDesde.value)} – ${f(filtroHasta.value)}`
})

function docId(d: any): number { return Number(d.id_documento ?? d.idDocumento ?? 0) }
function docNombre(d: any): string { return String(d.nombre_documento ?? d.nombreDocumento ?? d.nombre_original ?? 'Documento') }
function docFecha(d: any): string { return String(d.fecha_documento ?? d.fechaDocumento ?? '') }
/** Observaciones libres del documento (campo `observaciones` del `/todo`). */
function docObservaciones(d: any): string { return String(d.observaciones ?? '').trim() }
function tipoId(t: any): number { return Number(t.id_tipo_documento ?? t.idTipoDocumento ?? t.id ?? 0) }
function tipoNombre(t: any): string { return String(t.nombre ?? t.descripcion ?? t.tipo ?? `Tipo ${tipoId(t)}`) }

function origenNorm(d: any): 'edan' | 'rida' | 'doc_precedente' | 'otros' {
  /* Los grupos del listado nacional usan `tipo`; los documentos usan `origen`. */
  const o = String(d.origen ?? d.tipo ?? '').toUpperCase()
  if (o === 'RIDA') return 'rida'
  if (o === 'DOC_PRECEDENTE') return 'doc_precedente'
  if (o === 'OTROS') return 'otros'
  return 'edan'
}
function origenLabelDoc(d: any): string {
  const o = origenNorm(d)
  if (o === 'rida') return 'RIDA'
  if (o === 'doc_precedente') return 'EDAN PRECEDENTE'
  if (o === 'otros') return 'OTROS'
  return 'EDAN'
}
function origenClase(d: any): string {
  const o = origenNorm(d)
  if (o === 'rida') return 'es-rida'
  if (o === 'doc_precedente') return 'es-doc'
  if (o === 'otros') return 'es-otros'
  return 'es-edan'
}

function docTipoNombre(d: any): string {
  const t = d.tipo_documento ?? d.tipoDocumento
  if (t && typeof t === 'object') return String(t.nombre ?? t.descripcion ?? '')
  const id = d.id_tipo_documento ?? d.idTipoDocumento
  if (id != null) {
    const hit = tiposDocumento.value.find(x => tipoId(x) === Number(id))
    if (hit) return tipoNombre(hit)
  }
  return ''
}

function idNum(v: any): number {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}
function nombreDepartamento(idDepartamento: any): string {
  const id = idNum(idDepartamento)
  if (!id) return ''
  return geoDeptos.value.find((d) => idNum(d.id) === id)?.nombre || ''
}
function nombreProvincia(idProvincia: any, idDepartamento: any): string {
  const id = idNum(idProvincia)
  const dep = idNum(idDepartamento)
  if (!id || !dep) return ''
  return (geoProvincias.value[dep] || []).find((p) => idNum(p.id) === id)?.nombre || ''
}
function nombreMunicipio(idMunicipio: any, idProvincia: any, idDepartamento: any): string {
  const id = idNum(idMunicipio)
  const prov = idNum(idProvincia)
  const dep = idNum(idDepartamento)
  if (!id || !prov || !dep) return ''
  return (geoMunicipios.value[`${dep}-${prov}`] || []).find((m) => idNum(m.id) === id)?.nombre || ''
}

/** Ubicación directa: Departamento | Provincia | Municipio (sin títulos). */
function ubicacionTexto(d: any): string {
  const dep = nombreDepartamento(d.id_departamento ?? d.idDepartamento)
  const prov = nombreProvincia(d.id_provincia ?? d.idProvincia, d.id_departamento ?? d.idDepartamento)
  const mun = nombreMunicipio(d.id_municipio ?? d.idMunicipio, d.id_provincia ?? d.idProvincia, d.id_departamento ?? d.idDepartamento)
  return [dep, prov, mun].filter(Boolean).join(' | ')
}

/** Nombre del usuario que subió el documento; si la API los trae, se usan directo. */
function docSubidoNombre(d: any): string {
  const id = idNum(d.id_usuario_subio ?? d.idUsuarioSubio)
  const u = id ? usuariosSubida.value[id] : null

  const nombre = u?.nombre || u?.usuario ||
    d.usuario_nombre || d.nombre_usuario || d.usuario_subio_nombre || d.subido_por ||
    (d.usuario && typeof d.usuario === 'object' ? d.usuario.nombre : typeof d.usuario === 'string' ? d.usuario : '')

  if (nombre && String(nombre).trim()) return String(nombre).trim()
  return id ? `Usuario #${id}` : ''
}

/** Cargo del usuario que subió el documento. */
function docSubidoCargo(d: any): string {
  const id = idNum(d.id_usuario_subio ?? d.idUsuarioSubio)
  const u = id ? usuariosSubida.value[id] : null
  const cargo = u?.cargo || d.cargo_usuario || d.usuario_cargo || d.cargo || ''
  return String(cargo).trim()
}

/**
 * Resuelve el nombre/cargo de los usuarios que subieron los documentos de la
 * página actual (la API solo devuelve `id_usuario_subio`). Si el usuario no
 * tiene permiso de SISTEMA la consulta devuelve 403 y se conserva el id.
 */
async function resolverUsuarios(docs: any[]) {
  try {
    const mapa = await resolverUsuariosSubida(docs)
    usuariosSubida.value = { ...usuariosSubida.value, ...mapa }
  } catch {
    /* sin nombres: la tarjeta muestra el id */
  }
}

/** Resuelve nombres de departamento/provincia/municipio de los documentos de la página. */
async function resolverUbicaciones(docs: any[]) {
  try {
    if (!geoDeptos.value.length) geoDeptos.value = await obtenerDepartamentos()

    const deptos = [...new Set(docs.map((d) => idNum(d.id_departamento ?? d.idDepartamento)).filter(Boolean))]
    await Promise.allSettled(deptos.map(async (idDep) => {
      if (geoProvincias.value[idDep]) return
      try { geoProvincias.value = { ...geoProvincias.value, [idDep]: await obtenerProvincias(idDep) } } catch { /* ignore */ }
    }))

    const pares = [...new Set(
      docs
        .map((d) => {
          const dep = idNum(d.id_departamento ?? d.idDepartamento)
          const prov = idNum(d.id_provincia ?? d.idProvincia)
          return dep && prov ? `${dep}-${prov}` : ''
        })
        .filter(Boolean)
    )]

    await Promise.allSettled(pares.map(async (clave) => {
      if (geoMunicipios.value[clave]) return
      const [dep, prov] = clave.split('-').map(Number)
      try { geoMunicipios.value = { ...geoMunicipios.value, [clave]: await obtenerMunicipios(prov, dep) } } catch { /* ignore */ }
    }))
  } catch {
    /* sin nombres geográficos: la tarjeta omite la ubicación */
  }
}

function formatFecha(f: string): string {
  if (!f) return ''
  try { return parseFechaLocal(f).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return f }
}

function firmaBadge(d: any): { clase: string; label: string; tooltip: string } | null {
  const tiene = d.tiene_firma_digital ?? d.tieneFirmaDigital
  if (tiene === true || tiene === 'true' || Number(d.cantidad_firmas ?? d.cantidadFirmas ?? 0) > 0) {
    const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? 0)
    return { clase: 'sig-ok', label: n > 0 ? (n === 1 ? '1 firma' : `${n} firmas`) : 'Firmado', tooltip: 'Documento con firma digital' }
  }
  return { clase: 'sig-none', label: 'Sin firma', tooltip: 'Sin firma digital registrada' }
}

/* ── Detalle de firmas digitales (AGETIC) ── */
const firmaResumen = computed(() => (firmaDoc.value ? parseResultadoFirma(firmaDoc.value.resultado_firma ?? firmaDoc.value.resultadoFirma) : null))
const firmaOk = computed(() => {
  const rf = firmaResumen.value
  if (rf) return rf.finalizado !== false && rf.tipoRespuesta === 'Exito'
  return Boolean(firmaDoc.value?.firma_validada ?? firmaDoc.value?.firmaValida)
})
const firmaCantidad = computed(() => {
  const d = firmaDoc.value
  if (!d) return 0
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? firmaResumen.value?.cantidad_firmas)
  if (Number.isFinite(n) && n > 0) return n
  return Array.isArray(firmaResumen.value?.firmas) ? firmaResumen.value.firmas.length : 0
})
const firmaMensaje = computed(() => firmaResumen.value?.mensaje || '')
const firmaHash = computed(() => firmaResumen.value?.codigoHash || '')
const firmaFechaValidacion = computed(() => {
  const f = firmaDoc.value?.fecha_validacion_firma ?? firmaDoc.value?.fechaValidacionFirma
  return f ? formatFecha(String(f)) : ''
})
const firmaNombreDoc = computed(() => (firmaDoc.value ? docNombre(firmaDoc.value) : ''))
const firmasDetalle = computed<any[]>(() => {
  const rf = firmaResumen.value
  return Array.isArray(rf?.firmas) ? rf.firmas : []
})

function firmaValida(f: any): boolean {
  return Boolean(f?.noModificado && f?.cadenaConfianza)
}
function checkClase(valor: boolean | undefined): string {
  if (valor === undefined) return 'na'
  return valor ? 'ok' : 'bad'
}

async function verFirmas(doc: any) {
  const id = docId(doc)
  if (!id) return
  firmaDoc.value = doc
  firmaVisible.value = true
  firmaCargando.value = true
  try {
    /* El listado puede no incluir `resultado_firma`: se pide la metadata del documento. */
    const fresh: any = await obtenerDocumento(id)
    if (firmaDoc.value && docId(firmaDoc.value) === id) firmaDoc.value = { ...doc, ...fresh }
  } catch (e: any) {
    toastShow(mensajeError(e), true)
  } finally {
    firmaCargando.value = false
  }
}
function cerrarFirmas() {
  firmaVisible.value = false
  firmaDoc.value = null
  firmaCargando.value = false
}

function puedeGestionarDoc(d: any): boolean {
  const o = origenNorm(d)
  if (o !== 'doc_precedente' && o !== 'otros') return false
  const owner = d.id_usuario_subio ?? d.idUsuarioSubio
  if (owner == null || auth.userId == null) return false
  if (Number(owner) !== Number(auth.userId)) return false
  // Regla informativa (backend hace cumplir 72h): mostrar acción solo si <= ~3 días desde subida
  const fs = d.fecha_subida ?? d.fechaSubida
  if (!fs) return true
  const dt = new Date(fs).getTime()
  if (isNaN(dt)) return true
  const diffH = (Date.now() - dt) / 36e5
  return diffH <= 72
}

function scopeParams(): Record<string, any> {
  const p: Record<string, any> = {}
  if (alcanceGeo.value === 'nacional') {
    if (filtroDepto.value != null) p.id_departamento = filtroDepto.value
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  } else if (alcanceGeo.value === 'departamento') {
    p.id_departamento = auth.idDepartamento
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  } else {
    if (auth.idMunicipio != null) p.id_municipio = auth.idMunicipio
    if (auth.idProvincia != null) p.id_provincia = auth.idProvincia
    if (auth.idDepartamento != null) p.id_departamento = auth.idDepartamento
  }
  return p
}

async function cargarDocumentos() {
  cargando.value = true
  errorCarga.value = ''
  try {
    const base = {
      ...scopeParams(),
      origen: filtroOrigen.value || undefined,
      id_tipo_documento: filtroTipoDoc.value ?? undefined,
      q: searchInput.value.trim() || undefined,
      fecha_desde: filtroDesde.value || undefined,
      fecha_hasta: filtroHasta.value || undefined
    }
    if (modoAgrupado.value) {
      /* Una sola llamada trae las 3 secciones con los documentos anidados. */
      const res = await listarTodo({ ...base, limite_documentos: 2000 })
      grupos.value = ordenarGruposRecientes([
          ...res.edan.grupos,
          ...res.rida.grupos,
          ...res.doc_precedente.grupos,
          ...(res.otros?.grupos || [])
        ])
      documentos.value = []
      /* `res.total` del /todo suma DOCUMENTOS; aquí lo que se lista son EXPEDIENTES. */
      total.value = (res.edan.total_grupos + res.rida.total_grupos + res.doc_precedente.total_grupos + (res.otros?.total_grupos || 0)) || grupos.value.length
      docsTruncados.value = res.edan.truncateda || res.rida.truncateda || res.doc_precedente.truncateda || !!res.otros?.truncateda
      const docs = grupos.value.flatMap((g) => g.documentos)
      /* Autor y ubicación se muestran por documento dentro del carrusel. */
      await Promise.allSettled([resolverUsuarios(docs), resolverUbicaciones(docs)])
    } else {
      /* La tabla ordena por columna en cliente, así que necesita el listado COMPLETO
         (el endpoint ignora cualquier parámetro de orden y `limit` > 100 da 422,
         pero `todos=true` trae todos los documentos y el total). */
      const res = await listarNacional({ ...base, todos: true, modo: 'plano' })
      documentos.value = res.items || []
      grupos.value = []
      total.value = res.total ?? documentos.value.length
      docsTruncados.value = false
      await Promise.allSettled([resolverUsuarios(documentos.value), resolverUbicaciones(documentos.value)])
    }
  } catch (e: any) {
    grupos.value = []
    documentos.value = []
    total.value = 0
    errorCarga.value = mensajeError(e)
    toastShow(errorCarga.value, true)
  } finally {
    cargando.value = false
  }
}

function cambiarVista(v: VistaGaleria) {
  if (v === vista.value) return
  vista.value = v
  localStorage.setItem(VISTA_STORAGE_KEY, v)
  pagina.value = 1
  cargarDocumentos()
}

/* ── Filas de expediente: cabecera (modo agrupado) + carrusel de documentos ── */
/** Millis de un documento para ordenar: fecha del documento → subida → creación. */
function fechaDocMs(d: any): number {
  const candidatos = [d?.fecha_documento, d?.fechaDocumento, d?.fecha_subida, d?.fechaSubida, d?.created_at, d?.createdAt]
  for (const v of candidatos) {
    const s = String(v ?? '').trim()
    if (!s) continue
    const ms = new Date(s).getTime()
    if (Number.isFinite(ms)) return ms
  }
  return 0
}
/** Fecha del documento más nuevo de un expediente (0 si no trae docs). */
function grupoFechaMax(g: RepoGrupo): number {
  const docs = Array.isArray(g.documentos) ? g.documentos : []
  return docs.reduce((max, d) => Math.max(max, fechaDocMs(d)), 0)
}
/**
 * Orden pedido: expedientes MÁS RECIENTES arriba y, dentro de cada expediente,
 * los archivos del más antiguo al más nuevo (el más reciente queda al final del
 * carrusel). El `/todo` no acepta parámetros de orden, así que se ordena aquí.
 */
function ordenarGruposRecientes(gs: RepoGrupo[]): RepoGrupo[] {
  return gs
    .map((g) => ({ ...g, documentos: [...(g.documentos || [])].sort((a, b) => fechaDocMs(a) - fechaDocMs(b)) }))
    .sort((a, b) => grupoFechaMax(b) - grupoFechaMax(a))
}
/**
 * Título de la fila: SOLO el código del expediente. El badge del origen ya dice
 * EDAN / RIDA / EDAN PRECEDENTE, así que repetirlo aquí duplicaba el texto
 * (antes salía "EDAN" en el badge y "EDAN 070101/2026/003" en el título).
 * En `/todo` `etiqueta` viene vacío y `clave` es el código real.
 */
function grupoTitulo(g: RepoGrupo | null): string {
  if (!g) return 'Expediente'
  const codigo = grupoCodigo(g)
  if (codigo) return codigo
  const etiqueta = String(g.etiqueta || '').trim()
  if (etiqueta) return etiqueta
  if (g.id_edan != null) return `#${g.id_edan}`
  if (g.id_evento_rida != null) return `#${g.id_evento_rida}`
  return 'Expediente'
}
/**
 * Código del expediente, según el origen:
 *  - EDAN           → código EDAN (Ej.: 070101/2026/003)
 *  - RIDA           → código RIDA con sufijo -R (Ej.: 070101/2026/003-R)
 *  - EDAN PRECEDENTE → codigo_documento (clave del respaldo municipal)
 */
function grupoCodigo(g: RepoGrupo): string {
  if (g.codigo_documento) return String(g.codigo_documento)
  /* `/todo` entrega `clave` como código real (con "/"); sin "/" no es un código. */
  const clave = String(g.clave || '')
  if (clave.includes('/')) return clave
  const m = String(g.etiqueta || '').match(/(\d{4,6}\s*\/\s*\d{4}\s*\/\s*\d{1,6})/)
  if (m) return m[1].replace(/\s+/g, '')
  return ''
}
function shareTooltip(g: RepoGrupo): string {
  const c = (g.comparte_con || []).map((x) => `${origenLabelDoc(x)}: ${x.etiqueta || x.clave}`)
  return c.length ? `El mismo PDF también está en: ${c.join(' · ')}` : 'PDF idéntico en otros expedientes'
}
function toggleShare(clave: string) {
  sharesOpen.value = { ...sharesOpen.value, [clave]: !sharesOpen.value[clave] }
}

function aplicarFiltros() { pagina.value = 1; cargarDocumentos() }

/**
 * KPIs clickeables: filtran por origen. Sirve en las dos vistas porque `origen`
 * se envía tanto a `/repositorio/documentos/todo` (expedientes) como al listado
 * plano (tabla). Segundo clic sobre el mismo origen quita el filtro.
 */
function filtrarPorOrigen(o: 'EDAN' | 'RIDA' | 'DOC_PRECEDENTE' | 'OTROS' | null) {
  filtroOrigen.value = filtroOrigen.value === o ? null : o
  aplicarFiltros()
}
function irPagina(p: number) {
  pagina.value = p
  /* En la tabla el listado completo ya está en memoria: solo se corta la página. */
  if (modoAgrupado.value) return
}

function onBuscarInput() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { pagina.value = 1; cargarDocumentos() }, 350)
}
function clearSearch() { searchInput.value = ''; aplicarFiltros() }

async function onDeptoChange() {
  filtroProv.value = null; filtroMun.value = null
  filtroMunicipios.value = []
  if (filtroDepto.value) {
    await catalogos.fetchProvincias(filtroDepto.value)
    filtroProvincias.value = [...catalogos.provincias]
  } else {
    filtroProvincias.value = []
  }
  aplicarFiltros()
}
async function onProvChange() {
  filtroMun.value = null
  const depto = filtroDepto.value ?? auth.idDepartamento
  if (filtroProv.value && depto) {
    await catalogos.fetchMunicipios(filtroProv.value, depto as number)
    filtroMunicipios.value = [...catalogos.municipios]
  } else {
    filtroMunicipios.value = []
  }
  aplicarFiltros()
}
function onMunChange() { aplicarFiltros() }

function clearFiltros() {
  if (alcanceGeo.value === 'nacional') {
    filtroDepto.value = null; filtroProv.value = null; filtroMun.value = null
    filtroProvincias.value = []; filtroMunicipios.value = []
  } else if (alcanceGeo.value === 'departamento') {
    filtroDepto.value = auth.idDepartamento
    filtroProv.value = null; filtroMun.value = null
    filtroMunicipios.value = []
  }
  filtroTipoDoc.value = null
  filtroOrigen.value = null
  searchInput.value = ''
  filtroDesde.value = rangoDefecto.desde
  filtroHasta.value = rangoDefecto.hasta
  pagina.value = 1
  cargarDocumentos()
}

/* Sin fechas: útil para ver documentos EDAN/RIDA de años anteriores. */
function quitarFiltroFechas() {
  filtroDesde.value = ''
  filtroHasta.value = ''
  pagina.value = 1
  cargarDocumentos()
}

// Visor
async function verDocumento(doc: any) {
  const id = docId(doc)
  if (!id) return
  abriendoId.value = id
  try {
    const blob = await descargarDocumento(id)
    if (pdfVerUrl.value) URL.revokeObjectURL(pdfVerUrl.value)
    pdfVerUrl.value = URL.createObjectURL(blob)
    pdfVerNombre.value = docNombre(doc)
    pdfVerOrigen.value = origenNorm(doc)
    pdfVerTipo.value = docTipoNombre(doc)
    pdfVerMeta.value = docFecha(doc) ? `Fecha doc.: ${formatFecha(docFecha(doc))}` : ''
    pdfVerFirma.value = firmaBadge(doc)
    pdfVerDoc.value = doc
    pdfVerVisible.value = true
  } catch (e: any) {
    toastShow(mensajeError(e) || 'No se pudo abrir el documento.', true)
  } finally {
    abriendoId.value = ''
  }
}
function cerrarPdfVer() {
  pdfVerVisible.value = false
  if (pdfVerUrl.value) { URL.revokeObjectURL(pdfVerUrl.value); pdfVerUrl.value = '' }
  pdfVerNombre.value = ''; pdfVerOrigen.value = ''; pdfVerTipo.value = ''; pdfVerMeta.value = ''; pdfVerFirma.value = null
  pdfVerDoc.value = null
}

async function descargar(doc: any) {
  const id = docId(doc)
  if (!id) return
  try {
    const blob = await descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const n = docNombre(doc)
    a.download = n.toLowerCase().endsWith('.pdf') ? n : `${n}.pdf`
    document.body.appendChild(a); a.click(); a.remove()
    URL.revokeObjectURL(url)
  } catch (e: any) {
    toastShow(mensajeError(e) || 'No se pudo descargar.', true)
  }
}

async function abrirEditar(doc: any) {
  if (!puedeGestionarDoc(doc)) return
  const id = docId(doc)
  if (!id) return
  editDoc.value = doc
  editDocData.value = { ...doc }
  editNombre.value = docNombre(doc)
  editObservaciones.value = ''
  editError.value = ''
  editListo.value = false
  modalEditar.value = true
  // La lista puede no traer `observaciones`: se consulta la metadata del documento.
  editCargando.value = true
  try {
    const fresh: any = await obtenerDocumento(id)
    if (editDoc.value && docId(editDoc.value) === id) {
      editDocData.value = { ...doc, ...(fresh || {}) }
      editObservaciones.value = String(fresh?.observaciones ?? doc.observaciones ?? '')
      editListo.value = true
      /* El modal muestra todos los campos: se resuelven nombre/cargo y geografía si faltan. */
      await Promise.allSettled([resolverUsuarios([editDocData.value]), resolverUbicaciones([editDocData.value])])
    }
  } catch (e: any) {
    editError.value = mensajeError(e)
  } finally {
    editCargando.value = false
  }
}
function cerrarEditar() {
  modalEditar.value = false
  editDoc.value = null
  editDocData.value = {}
  editNombre.value = ''
  editObservaciones.value = ''
  editError.value = ''
  editListo.value = false
}
async function guardarEditar() {
  const id = docId(editDoc.value)
  if (!id || !editListo.value) return
  guardandoEdit.value = true
  editError.value = ''
  try {
    await actualizarDocumento(id, { observaciones: editObservaciones.value })
    toastShow('Documento actualizado')
    cerrarEditar()
    await cargarDocumentos()
  } catch (e: any) {
    editError.value = mensajeError(e)
  } finally {
    guardandoEdit.value = false
  }
}

function confirmarEliminar(doc: any) {
  if (!puedeGestionarDoc(doc)) return
  delDoc.value = doc
  delNombre.value = docNombre(doc)
  delError.value = ''
  modalEliminar.value = true
}
function limpiarEliminar() {
  modalEliminar.value = false
  delDoc.value = null
  delNombre.value = ''
  delError.value = ''
}
/** Cierre iniciado por el usuario: se ignora mientras la petición esté en vuelo. */
function cerrarEliminar() {
  if (eliminando.value) return
  limpiarEliminar()
}
async function ejecutarEliminar() {
  const id = docId(delDoc.value)
  if (!id) return
  eliminando.value = true
  delError.value = ''
  try {
    await eliminarDocumentoHard(id)
    toastShow('Documento eliminado')
    // No usar cerrarEliminar aquí: su guardia bloquearía el cierre (eliminando = true).
    limpiarEliminar()
    await Promise.allSettled([cargarDocumentos(), cargarConteo()])
  } catch (e: any) {
    delError.value = mensajeError(e) || 'No se pudo eliminar el documento.'
  } finally {
    eliminando.value = false
  }
}

// Subida
const formValido = computed(() => {
  const base = !!uploadFile.value && !!uploadForm.value.idTipoDocumento && !!uploadForm.value.idDepartamento && !!uploadForm.value.idProvincia && !!uploadForm.value.idMunicipio && !!uploadForm.value.fechaDocumento && !!uploadForm.value.nombreDocumento.trim()
  if (modoSubida.value === 'OTROS') return base
  return base && !!uploadForm.value.codigoDocumento.trim()
})

async function abrirSubir(modo: 'DOC_PRECEDENTE' | 'OTROS' = 'DOC_PRECEDENTE') {
  modoSubida.value = modo
  uploadError.value = ''; uploadOk.value = ''; uploadFile.value = null
  uploadForm.value.fechaDocumento = aFechaISO(new Date())
  uploadForm.value.nombreDocumento = ''; uploadForm.value.observaciones = ''
  uploadForm.value.codigoDocumento = ''
  uploadForm.value.idTipoDocumento = tiposDocumento.value.length ? tipoId(tiposDocumento.value[0]) : null
  // Prellenar geografía según alcance
  if (alcanceGeo.value === 'departamento') {
    uploadForm.value.idDepartamento = auth.idDepartamento
    if (auth.idDepartamento) { await catalogos.fetchProvincias(auth.idDepartamento); upProvincias.value = [...catalogos.provincias] } else { upProvincias.value = [] }
    uploadForm.value.idProvincia = null; uploadForm.value.idMunicipio = null; upMunicipios.value = []
  } else if (alcanceGeo.value === 'municipio') {
    uploadForm.value.idDepartamento = auth.idDepartamento
    uploadForm.value.idProvincia = auth.idProvincia
    uploadForm.value.idMunicipio = auth.idMunicipio
    if (auth.idDepartamento) { await catalogos.fetchProvincias(auth.idDepartamento); upProvincias.value = [...catalogos.provincias] }
    if (auth.idProvincia && auth.idDepartamento) { await catalogos.fetchMunicipios(auth.idProvincia, auth.idDepartamento); upMunicipios.value = [...catalogos.municipios] }
  } else {
    // nacional: dejar que elija, pero precargar lista si ya hay depto seleccionado en filtros
    uploadForm.value.idDepartamento = filtroDepto.value
    uploadForm.value.idProvincia = filtroProv.value
    uploadForm.value.idMunicipio = filtroMun.value
    if (uploadForm.value.idDepartamento) { await catalogos.fetchProvincias(uploadForm.value.idDepartamento); upProvincias.value = [...catalogos.provincias] } else { upProvincias.value = [] }
    if (uploadForm.value.idProvincia && uploadForm.value.idDepartamento) { await catalogos.fetchMunicipios(uploadForm.value.idProvincia, uploadForm.value.idDepartamento); upMunicipios.value = [...catalogos.municipios] } else { upMunicipios.value = [] }
  }
  modalSubir.value = true
}
function cerrarSubir() { modalSubir.value = false }
function onFileChange(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0] || null
  uploadFile.value = f
  if (f && !uploadForm.value.nombreDocumento) uploadForm.value.nombreDocumento = f.name.replace(/\.pdf$/i, '')
}
async function onUpDeptoChange() {
  uploadForm.value.idProvincia = null; uploadForm.value.idMunicipio = null; upMunicipios.value = []
  if (uploadForm.value.idDepartamento) { await catalogos.fetchProvincias(uploadForm.value.idDepartamento); upProvincias.value = [...catalogos.provincias] } else { upProvincias.value = [] }
}
async function onUpProvChange() {
  uploadForm.value.idMunicipio = null
  if (uploadForm.value.idProvincia && uploadForm.value.idDepartamento) { await catalogos.fetchMunicipios(uploadForm.value.idProvincia, uploadForm.value.idDepartamento); upMunicipios.value = [...catalogos.municipios] } else { upMunicipios.value = [] }
}

async function subirDocumento() {
  if (!formValido.value || !uploadFile.value) return
  subiendo.value = true; uploadError.value = ''; uploadOk.value = ''
  try {
    const creado: any = await subirDocPrecedente({
      file: uploadFile.value,
      idTipoDocumento: uploadForm.value.idTipoDocumento!,
      nombreDocumento: uploadForm.value.nombreDocumento.trim(),
      fechaDocumento: uploadForm.value.fechaDocumento,
      idDepartamento: uploadForm.value.idDepartamento!,
      idProvincia: uploadForm.value.idProvincia!,
      idMunicipio: uploadForm.value.idMunicipio!,
      codigoDocumento: uploadForm.value.codigoDocumento.trim() || undefined,
      observaciones: uploadForm.value.observaciones,
      origen: modoSubida.value
    })
    const codigo = creado?.codigo_documento || creado?.codigoDocumento
    uploadOk.value = codigo ? `Documento subido correctamente. Código: ${codigo}` : 'Documento subido correctamente.'
    toastShow(uploadOk.value)
    /* La subida puede crear/engrosar un expediente: recargar la galería y contadores. */
    await cargarDocumentos()
    cargarConteo()
    setTimeout(() => { cerrarSubir() }, 600)
  } catch (e: any) {
    uploadError.value = mensajeError(e)
  } finally {
    subiendo.value = false
  }
}

function onKeyEscape(e: KeyboardEvent) {
  if (e.key === 'Escape' && modalEliminar.value) cerrarEliminar()
}

onMounted(async () => {
  window.addEventListener('keydown', onKeyEscape)
  /* Rango por defecto: 1 de enero del año en curso → hoy. Se recalcula al montar
     para que la vista no quede con fechas de una sesión abierta desde el año pasado. */
  const rangoActual = rangoUltimoAnio()
  filtroDesde.value = rangoActual.desde
  filtroHasta.value = rangoActual.hasta

  if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  try { tiposDocumento.value = await listarTipos() } catch { tiposDocumento.value = [] }

  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    filtroDepto.value = auth.idDepartamento
    await catalogos.fetchProvincias(auth.idDepartamento)
    filtroProvincias.value = [...catalogos.provincias]
  } else if (alcanceGeo.value === 'municipio') {
    filtroDepto.value = auth.idDepartamento
    filtroProv.value = auth.idProvincia
    filtroMun.value = auth.idMunicipio
  }
  await cargarDocumentos()
  cargarConteo()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyEscape)
})
</script>

<style scoped>
.repo-page { max-width: 1400px; margin: 0 auto; }
.head-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.page-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.page-title { font-size: 20px; font-weight: 800; color: var(--gray-800, #1f2937); margin: 0 0 1px; line-height: 1.2; }
.page-subtitle { font-size: 12px; color: var(--gray-500, #6b7280); margin: 0; }
.btn-head { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }

/* Contador general (todo el historial, según alcance del rol) */
.stats-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
.stat-card { display: flex; align-items: center; gap: 10px; background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 9px 12px; box-shadow: 0 1px 2px rgba(0,0,0,.04); min-width: 0; width: 100%; font: inherit; text-align: left; cursor: pointer; position: relative; }
/* KPI activo (la tabla y el listado por expediente están filtrados por ese origen) */
.stat-card:hover { border-color: #99F6E4; background: #F0FDFA; }
.stat-card:focus-visible { outline: 2px solid #0D9488; outline-offset: 2px; }
.stat-card.is-on { box-shadow: inset 0 0 0 1px rgba(0,0,0,.06); }
/* Cada tarjeta se ilumina con SU color de origen al seleccionarse
   (mismo color que su icono: teal / azul / morado / verde). */
.stat-card.sc-total.is-on { border-color: #0D9488; background: #F0FDFA; box-shadow: inset 0 0 0 1px rgba(13,148,136,.28); }
.stat-card.sc-total.is-on .stat-label { color: #0D9488; }
.stat-card.sc-total:hover { border-color: #99F6E4; background: #F0FDFA; }
.stat-card.sc-edan.is-on { border-color: #1D4ED8; background: #EFF6FF; box-shadow: inset 0 0 0 1px rgba(29,78,216,.25); }
.stat-card.sc-edan.is-on .stat-label { color: #1D4ED8; }
.stat-card.sc-edan.is-on .stat-filtro { color: #1D4ED8; }
.stat-card.sc-edan:hover { border-color: #BFDBFE; background: #EFF6FF; }
.stat-card.sc-rida.is-on { border-color: #6D28D9; background: #F5F3FF; box-shadow: inset 0 0 0 1px rgba(109,40,217,.25); }
.stat-card.sc-rida.is-on .stat-label { color: #6D28D9; }
.stat-card.sc-rida.is-on .stat-filtro { color: #6D28D9; }
.stat-card.sc-rida:hover { border-color: #DDD6FE; background: #F5F3FF; }
.stat-card.sc-doc.is-on { border-color: #047857; background: #ECFDF5; box-shadow: inset 0 0 0 1px rgba(4,120,87,.25); }
.stat-card.sc-doc.is-on .stat-label { color: #047857; }
.stat-card.sc-doc.is-on .stat-filtro { color: #047857; }
.stat-card.sc-doc:hover { border-color: #A7F3D0; background: #ECFDF5; }
.stat-card.is-on .stat-label { font-weight: 700; }
.stat-filtro { position: absolute; top: 7px; right: 8px; color: var(--repo-dark, #0D9488); flex-shrink: 0; }
.stats-row.is-loading .stat-value { opacity: .45; }
.stat-ico { width: 30px; height: 30px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.st-total { background: #F0FDFA; color: #0D9488; }
.st-edan { background: #EFF6FF; color: #1D4ED8; }
.st-rida { background: #F5F3FF; color: #6D28D9; }
.st-doc { background: #ECFDF5; color: #047857; }
.stat-txt { display: flex; flex-direction: column; min-width: 0; gap: 1px; }
.stat-value { font-size: 16px; font-weight: 800; color: var(--gray-800, #1f2937); line-height: 1.15; }
.stat-label { font-size: 10.5px; font-weight: 600; color: var(--gray-500, #6b7280); text-transform: uppercase; letter-spacing: .03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.filtros-card { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 10px 14px; margin-bottom: 10px; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
.filtros-row { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: flex-end; }
.filtro-group { display: flex; flex-direction: column; gap: 3px; min-width: 132px; flex: 0 1 auto; }
.filtro-group label { font-size: 10px; font-weight: 700; color: var(--gray-500, #6b7280); text-transform: uppercase; letter-spacing: 0.4px; }
.filtro-group .input { padding: 6px 9px; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 7px; font-size: 12px; background: #fff; color: var(--gray-800, #1f2937); }
.filtro-group .input:disabled { background: var(--gray-100, #f3f4f6); color: var(--gray-400, #9ca3af); }
.filtro-fechas { min-width: 250px; flex: 1 1 250px; }
.fechas-inputs { display: flex; align-items: center; gap: 5px; }
.fechas-inputs .input { flex: 1; min-width: 0; }
.fechas-sep { color: var(--gray-400, #9ca3af); font-size: 12px; flex-shrink: 0; }
.filtros-actions { display: flex; gap: 8px; align-items: flex-end; padding-bottom: 1px; margin-left: auto; }

.toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
.search-box { display: flex; align-items: center; gap: 8px; flex: 1; max-width: 420px; background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px; padding: 0 10px; }
.search-input { border: none; outline: none; padding: 7px 0; font-size: 12.5px; background: transparent; flex: 1; }
.search-clear { border: none; background: transparent; color: var(--gray-400); cursor: pointer; padding: 3px; display: flex; }
.result-count { font-size: 12px; font-weight: 600; color: var(--gray-400); white-space: nowrap; }

.loading-area { display: flex; justify-content: center; padding: 50px; }
.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; padding: 48px 20px; background: #fff; border: 1px dashed var(--gray-200, #e5e7eb); border-radius: 10px; }
.empty-state svg { width: 32px; height: 32px; }
.empty-title { font-size: 13.5px; font-weight: 700; color: var(--gray-500); margin: 0; }
.empty-text { font-size: 12px; color: var(--gray-400); margin: 0; }
.empty-state.error-state { border-color: #FCA5A5; background: #FEF2F2; }
.empty-state.error-state .empty-title { color: #B91C1C; }
.empty-state.error-state .empty-text { color: #7F1D1D; text-align: center; max-width: 620px; line-height: 1.5; }

/* ── Vista en tabla (documentos individuales) ── */
.tabla-wrap { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 12px; overflow: auto; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
/* Cada columna lleva su ancho fijo y el total (1976px) desborda el contenedor:
   con el scroll horizontal ya activo, ningún contenido se comprime. */
.repo-table { border-collapse: collapse; font-size: 12px; table-layout: fixed; width: 100%; min-width: 1807px; }
.repo-table thead th { position: sticky; top: 0; z-index: 1; background: #F8FAFC; text-align: left; font-size: 10.5px; font-weight: 700; color: var(--gray-600, #4b5563); text-transform: uppercase; letter-spacing: .03em; padding: 9px 10px; border-bottom: 1px solid var(--gray-200, #e5e7eb); white-space: nowrap; }
.repo-table tbody td { padding: 8px 10px; border-bottom: 1px solid var(--gray-100, #f3f4f6); vertical-align: top; color: var(--gray-600, #4b5563); }
.repo-table tbody tr:last-child td { border-bottom: none; }
.repo-table tbody tr:hover { background: #F8FAFC; }
/* Anchos por columna (table-layout: fixed). Cortas = una línea; largas = holgadas y con salto de línea. */
.repo-table .c-origen { width: 128px; }
.repo-table .c-nombre { width: 270px; font-weight: 700; color: var(--gray-800, #1f2937); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.repo-table .c-tipo { width: 220px; overflow-wrap: anywhere; }
.repo-table .c-fecha { width: 118px; white-space: nowrap; }
.repo-table .c-firma { width: 110px; white-space: nowrap; }
.repo-table .c-subido { width: 165px; overflow-wrap: anywhere; }
.repo-table .c-loc { width: 300px; overflow-wrap: anywhere; }
.repo-table .c-obs { width: 340px; }
/* Acciones: columna compacta (íconos algo menores y menos separación) */
.repo-table .c-acciones { width: 156px; }
.repo-table td.c-acciones { padding: 8px 7px; }
.repo-table td.c-acciones .icon-btn { width: 25px; height: 25px; margin-left: 3px; }
.c-sub { color: var(--gray-700, #374151); font-weight: 600; }
.c-sub-cargo { color: var(--gray-500, #6b7280); font-size: 10.5px; }
/* Observaciones en la tabla: letra pequeña, azul y cursiva (igual que en la tarjeta) */
.repo-table td.c-obs { font-size: 11px; font-style: italic; color: #1D4ED8; line-height: 1.45; white-space: normal; overflow-wrap: anywhere; }
.th-acciones, .c-acciones { text-align: right; white-space: nowrap; }
/* Cabezales ordenables: clic para ordenar toda la tabla (asc/desc) */
.th-sort { cursor: pointer; user-select: none; }
.th-sort:hover { background: #EEF2F7; color: var(--repo-dark, #0D9488); }
.th-sort.is-active { color: var(--repo-dark, #0D9488); }
.th-sort .sort-ico { flex-shrink: 0; opacity: .35; vertical-align: middle; margin-left: 3px; }
.th-sort:hover .sort-ico, .th-sort.is-active .sort-ico { opacity: 1; }
/* Scroll horizontal explícito (la tabla tiene ancho mínimo, el contenedor desplaza) */
.tabla-wrap { scrollbar-width: thin; scrollbar-color: #CBD5E1 #EEF2F7; }
.tabla-wrap::-webkit-scrollbar { height: 10px; width: 10px; }
.tabla-wrap::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 8px; }
.tabla-wrap::-webkit-scrollbar-thumb:hover { background: #0D9488; }
.tabla-wrap::-webkit-scrollbar-track { background: #EEF2F7; border-radius: 8px; }
/* Columna de ACCIONES fija al final (derecha): no se pierde al hacer scroll horizontal */
.repo-table th.th-acciones, .repo-table td.c-acciones { position: sticky; right: 0; background: #fff; border-left: 1px solid var(--gray-200, #e5e7eb); box-shadow: -7px 0 9px -9px rgba(15,23,42,.45); }
.repo-table thead th.th-acciones { background: #F8FAFC; z-index: 2; }
.repo-table tbody tr:hover td.c-acciones { background: #F8FAFC; }
.meta-line { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; row-gap: 4px; min-width: 0; }
.meta-chip { display: inline-flex; align-items: flex-start; gap: 5px; padding: 3px 9px; border-radius: 8px; background: #F1F5F9; color: #334155; font-size: 11px; font-weight: 600; line-height: 1.3; max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
.meta-chip svg { flex-shrink: 0; margin-top: 1px; color: var(--gray-500, #6b7280); }
.meta-date { display: inline-flex; align-items: center; gap: 4px; color: var(--gray-500, #6b7280); font-size: 11.5px; white-space: nowrap; flex-shrink: 0; }
.meta-date svg { color: var(--gray-400, #9ca3af); flex-shrink: 0; }
.meta-ico { flex-shrink: 0; color: var(--gray-400, #9ca3af); }
.meta-user { gap: 6px; align-items: flex-start; }
/* Nombre y cargo del que subió el documento: en DOS líneas, alineadas a la izquierda */
.meta-user-text { display: flex; flex-direction: column; align-items: flex-start; min-width: 0; color: var(--gray-600, #4b5563); white-space: normal; overflow-wrap: anywhere; }
.meta-user-name { color: var(--gray-700, #374151); font-weight: 600; font-size: 11px; line-height: 1.25; }
.meta-user-cargo { color: var(--gray-500, #6b7280); font-size: 10px; line-height: 1.25; }
/* Pie de la tarjeta del carrusel: botón ancho arriba, fecha + iconos en la última fila */
.repo-card-icons { display: flex; align-items: center; gap: 5px; }
.icons-end { justify-content: flex-end; }
/* Fecha del documento en el pie: a la izquierda, iconos a la derecha */
.icons-end .meta-date { margin-right: auto; }
/* Encabezado de la tarjeta del carrusel: nombre (izq., se trunca) + estado de firma (der.) */
.doc-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
.doc-top .firma-badge { flex-shrink: 0; }
/* Nota de observaciones: letra pequeña, azul y cursiva (máx. 3 líneas; el title trae el texto completo) */
.doc-nota { margin: 0; font-size: 11px; font-style: italic; line-height: 1.45; color: #1D4ED8; background: #EFF6FF; border-left: 3px solid #93C5FD; border-radius: 0 6px 6px 0; padding: 5px 8px; }
.doc-nota .nota-text { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
/* Icono "Ver firmas" junto a descargar/editar/eliminar (solo documentos firmados) */
.icon-btn.firmas { color: #15803D; background: #F0FDF4; border-color: #BBF7D0; }
.icon-btn.firmas:hover { background: #DCFCE7; border-color: #86EFAC; color: #14532D; }
.icon-btn { display: inline-flex; align-items: center; justify-content: center; width: 27px; height: 27px; border-radius: 7px; border: 1px solid var(--gray-200, #e5e7eb); background: #fff; color: #334155; cursor: pointer; }
.icon-btn:hover { background: #F1F5F9; }
.icon-btn.danger { color: #B91C1C; border-color: #FECACA; }
.icon-btn.danger:hover { background: #FEF2F2; }

.firma-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 700; border: 1px solid; font-family: inherit; }
.firma-badge.sig-ok { background: #F0FDF4; color: #15803D; border-color: #BBF7D0; }
.firma-badge.sig-none { background: #F1F5F9; color: #64748B; border-color: #E2E8F0; }
.firma-badge.is-clickable { cursor: pointer; }
.firma-badge.is-clickable:hover { background: #DCFCE7; border-color: #86EFAC; }
.firma-badge:disabled { cursor: default; opacity: 1; }

/* ── Modal de firmas digitales ── */
.modal-firma { background: #fff; border-radius: 14px; width: 100%; max-width: 560px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0,0,0,.3); overflow: hidden; }
.modal-firma-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--gray-200, #e5e7eb); }
.modal-firma-header h3 { font-size: 15px; font-weight: 700; color: var(--gray-800, #1f2937); margin: 0; }
.modal-firma-body { padding: 18px 20px; overflow: auto; }
.firma-doc-name { font-size: 13px; font-weight: 700; color: var(--repo-dark, #0D9488); margin: 0 0 10px; word-break: break-word; }
.firma-resumen { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.firma-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.firma-chip.ok { background: #F0FDF4; color: #15803D; }
.firma-chip.bad { background: #FFF7ED; color: #EA580C; }
.firma-meta { font-size: 11px; color: var(--gray-500, #6b7280); }
.firma-mensaje { font-size: 12px; color: var(--gray-600, #4b5563); background: var(--gray-50, #f9fafb); border-radius: 8px; padding: 8px 12px; margin: 0 0 10px; }
.firma-hash { display: flex; flex-direction: column; gap: 3px; margin-bottom: 14px; }
.firma-hash code { font-size: 11px; color: var(--gray-600, #4b5563); background: var(--gray-100, #f3f4f6); padding: 4px 8px; border-radius: 6px; overflow-wrap: anywhere; }
.firma-sin-firmas { font-size: 12px; color: var(--gray-500, #6b7280); }
.firma-card { border: 1px solid var(--gray-200, #e5e7eb); border-radius: 12px; padding: 14px; margin-bottom: 12px; }
.firma-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.firma-idx { font-size: 12px; font-weight: 700; color: var(--gray-700, #374151); }
.firma-estado { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.firma-estado.ok { background: #F0FDF4; color: #15803D; }
.firma-estado.bad { background: #FEF2F2; color: #DC2626; }
.firma-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.firma-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.firma-item .fl, .firma-hash .fl { font-size: 10.5px; color: var(--gray-400, #9ca3af); font-weight: 600; text-transform: uppercase; letter-spacing: .03em; }
.firma-item .fv { font-size: 12.5px; color: var(--gray-800, #1f2937); font-weight: 600; overflow-wrap: anywhere; }
.firma-checks { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--gray-200, #e5e7eb); }
.firma-checks span { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: var(--gray-100, #f3f4f6); color: var(--gray-500, #6b7280); }
.firma-checks span::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--gray-300, #d1d5db); }
.firma-checks span.ok { background: #F0FDF4; color: #15803D; }
.firma-checks span.ok::before { background: #15803D; }
.firma-checks span.bad { background: #FEF2F2; color: #DC2626; }
.firma-checks span.bad::before { background: #DC2626; }

/* ── Tarjetas de expediente (modo agrupado) ── */
.share-badge {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px;
  border-radius: 999px; font-size: 10.5px; font-weight: 700; font-family: inherit;
  background: #FFF7ED; color: #9A3412; border: 1px solid #FED7AA; cursor: pointer;
}
.share-badge:hover { background: #FFEDD5; border-color: #FDBA74; }

/* Selector de vista: la de expedientes (filas con carrusel) y la tabla */
.view-switch { display: inline-flex; margin-left: auto; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 9px; overflow: hidden; background: #fff; }
.vs-btn { display: inline-flex; align-items: center; gap: 5px; padding: 5px 11px; border: none; background: transparent; color: var(--gray-600, #4b5563); font-size: 11.5px; font-weight: 600; cursor: pointer; }
.vs-btn + .vs-btn { border-left: 1px solid var(--gray-200, #e5e7eb); }
.vs-btn:hover { background: #F1F5F9; color: var(--repo-dark, #0D9488); }
.vs-btn.is-on { background: var(--repo-dark, #0D9488); color: #fff; }
.vs-btn.is-on:hover { background: var(--repo-dark, #0D9488); color: #fff; }

/* ── Filas de expediente (modo agrupado) ── */
.filas-exp { display: flex; flex-direction: column; gap: 12px; }
.fila { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 12px; padding: 12px 14px 6px; box-shadow: 0 1px 2px rgba(0,0,0,.04); content-visibility: auto; contain-intrinsic-size: auto 220px; }
.fila-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
.fila-titulo { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
.fila-titulo h3 { margin: 0; font-size: 14px; font-weight: 800; color: var(--gray-800, #1f2937); max-width: 480px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Código del expediente junto al badge: EDAN / RIDA / código del documento (EDAN precedente) */
/* Sin chip de código en la cabecera: el código es el título de la fila (el badge ya indica el origen). */
.fila-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 11.5px; color: var(--gray-500, #6b7280); }
.fila-datos { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
.fila-datos svg { color: var(--gray-400, #9ca3af); flex-shrink: 0; }
.share-caret { transition: transform .18s ease; }
.share-caret.open { transform: rotate(180deg); }

/* Carrusel: scroll horizontal individual por fila.
   overflow-x: scroll (no auto) para que la PISTA SIEMPRE se vea como zona desplazable,
   incluso cuando los documentos caben en la fila. */
.fila-lane { display: flex; gap: 10px; overflow-x: scroll; overflow-y: hidden; padding: 2px 2px 10px; scroll-snap-type: x proximity; overscroll-behavior-x: contain; scrollbar-width: thin; scrollbar-color: #CBD5E1 #EEF2F7; }
.fila-lane:focus-visible { outline: 2px solid #0D9488; outline-offset: 2px; }
.fila-lane::-webkit-scrollbar { height: 9px; }
.fila-lane::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 8px; }
.fila-lane::-webkit-scrollbar-thumb:hover { background: #0D9488; }
.fila-lane::-webkit-scrollbar-track { background: #EEF2F7; border-radius: 8px; margin: 0 2px; }

.lane-card { flex: 0 0 300px; min-width: 0; scroll-snap-align: start; display: flex; flex-direction: column; gap: 5px; background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 10px 12px; }
.lane-card:hover { border-color: #99F6E4; box-shadow: 0 3px 10px rgba(13,148,136,.10); }
.lane-titulo { margin: 0; font-size: 12.5px; font-weight: 700; color: var(--gray-800, #1f2937); line-height: 1.3; flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lane-meta { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; min-width: 0; }
/* Pie de la tarjeta del carrusel: botones apilados + iconos alineados a la derecha */
.lane-actions { margin-top: auto; padding-top: 6px; border-top: 1px solid var(--gray-100, #f3f4f6); display: flex; flex-direction: column; gap: 6px; }
.lane-actions .btn-primary { width: 100%; }

.fila-vacia { font-size: 12px; color: var(--gray-400, #9ca3af); padding: 14px 4px 18px; margin: 0; }
/* Aviso cuando /todo acotó los documentos anidados (limite_documentos). */
.todo-limit-aviso { font-size: 12px; color: #92400E; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 10px; padding: 9px 12px; margin: 10px 0 0; }

.exp-share { background: #FFF7ED; border: 1px solid #FED7AA; border-radius: 10px; padding: 10px 12px; margin: 8px 0 12px; }
.exp-share-title { display: flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 700; color: #9A3412; margin-bottom: 8px; }
.exp-share-item { display: flex; gap: 8px; padding: 7px 0; border-top: 1px dashed #FDBA74; }
.exp-share-item:first-of-type { border-top: none; padding-top: 0; }
.repo-badge-origen.mini { align-self: flex-start; flex-shrink: 0; }
.exp-share-body { min-width: 0; flex: 1; }
.exp-share-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.exp-share-head b { font-size: 12.5px; color: var(--gray-800, #1f2937); }
.exp-share-n { font-size: 11px; color: #9A3412; font-weight: 600; }
.exp-share-docs { list-style: none; margin: 6px 0 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.exp-share-docs li { display: flex; align-items: center; gap: 7px; min-width: 0; }
.exp-doc-name { flex: 1; min-width: 0; font-size: 12px; color: var(--gray-700, #374151); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hash16 { font-family: ui-monospace, Menlo, monospace; font-size: 9.5px; color: var(--gray-500, #6b7280); background: var(--gray-100, #f3f4f6); padding: 1px 5px; border-radius: 4px; flex-shrink: 0; }

.paginacion { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; padding: 6px 10px; background: #fff; border: 1px solid var(--gray-100); border-radius: 9px; }
.pag-info { font-size: 12px; color: var(--gray-500); }
.pag-nav { display: inline-flex; align-items: center; gap: 8px; }

.spin { animation: spin .9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

/* Modal */
.modal-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.5); display: flex; align-items: center; justify-content: center; z-index: 1100; padding: 16px; }
.modal { width: 100%; max-width: 720px; background: #fff; border-radius: 14px; box-shadow: 0 20px 50px rgba(0,0,0,.25); max-height: 92vh; display: flex; flex-direction: column; }
.modal--sm { max-width: 520px; }
.modal--edit { max-width: 660px; }
.edit-locked { display: flex; gap: 10px; flex-wrap: wrap; }
.edit-locked .form-group { min-width: 150px; }
.form-input[readonly] { background: var(--gray-100, #f3f4f6); color: var(--gray-700, #374151); font-weight: 600; cursor: default; }
.edit-badge { display: inline-flex; align-items: center; height: 33px; }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 14px 18px; border-bottom: 1px solid var(--gray-200, #e5e7eb); }
.modal-header h3 { margin: 0; font-size: 16px; font-weight: 800; color: var(--gray-800); }
.modal-close { border: none; background: transparent; font-size: 22px; color: var(--gray-500); cursor: pointer; line-height: 1; }
.modal-subhint { margin: 0 0 12px; font-size: 12px; color: var(--gray-600, #475569); line-height: 1.45; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; }
.modal-body { padding: 16px 18px; overflow: auto; display: flex; flex-direction: column; gap: 12px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--gray-200, #e5e7eb); }
.form-group { display: flex; flex-direction: column; gap: 4px; flex: 1; }
.form-group label { font-size: 12px; font-weight: 600; color: var(--gray-600); }
.form-group label.required::after { content: ' *'; color: #dc2626; }
.form-input { padding: 8px 10px; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px; font-size: 13px; }
.form-row { display: flex; gap: 10px; flex-wrap: wrap; }
.file-hint { font-size: 11.5px; color: var(--gray-500); }
.edit-doc-name { font-size: 13.5px; font-weight: 700; color: var(--gray-800); margin: 0; }

/* Modal de confirmación de eliminación */
.modal-confirm { background: #fff; border-radius: 16px; width: 100%; max-width: 430px; padding: 24px 22px 18px; box-shadow: 0 24px 60px -12px rgba(0,0,0,.32); text-align: center; }
.modal-confirm-icon { width: 52px; height: 52px; margin: 0 auto 12px; border-radius: 50%; background: #FEF2F2; color: #DC2626; border: 1px solid #FECACA; display: flex; align-items: center; justify-content: center; }
.modal-confirm-title { margin: 0 0 10px; font-size: 16.5px; font-weight: 800; color: var(--gray-800, #1f2937); }
.modal-confirm-doc { display: flex; align-items: center; gap: 8px; margin: 0 auto 12px; padding: 8px 12px; max-width: 100%; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 9px; font-size: 12.5px; font-weight: 600; color: #334155; }
.modal-confirm-doc svg { flex-shrink: 0; color: var(--gray-400, #9ca3af); }
.modal-confirm-doc span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.modal-confirm-text { margin: 0 0 12px; font-size: 12.5px; line-height: 1.5; color: var(--gray-500, #6b7280); }
.modal-confirm-text b { color: var(--gray-700, #374151); font-weight: 700; }
.modal-confirm-note { display: flex; gap: 9px; text-align: left; align-items: flex-start; background: #FFF7ED; border: 1px solid #FED7AA; color: #9A3412; border-radius: 10px; padding: 10px 12px; font-size: 11.5px; line-height: 1.45; }
.modal-confirm-note svg { flex-shrink: 0; margin-top: 1px; }
.modal-confirm-note + .error-text { margin-top: 10px; }
.modal-confirm-actions { display: flex; gap: 10px; justify-content: center; margin-top: 18px; }
.modal-confirm-actions .btn { min-width: 132px; }
.btn-danger { background: #DC2626; color: #fff; border-color: #DC2626; }
.btn-danger:hover:not(:disabled) { background: #B91C1C; border-color: #B91C1C; }
.btn-danger:disabled { opacity: .65; cursor: not-allowed; }
.hint-text { font-size: 11.5px; color: var(--gray-500); margin: 0; line-height: 1.45; }
.error-text { color: #B91C1C; font-size: 12.5px; margin: 0; }
.ok-text { color: #15803D; font-size: 12.5px; margin: 0; }

.toast { position: fixed; bottom: 24px; right: 24px; z-index: 1200; padding: 12px 20px; border-radius: 10px; background: #1f2937; color: #fff; font-size: 13px; font-weight: 600; box-shadow: 0 10px 30px rgba(0,0,0,.2); }
.toast.is-error { background: #dc2626; }
.toast-fade-enter-active, .toast-fade-leave-active { transition: all 0.25s ease; }
.toast-fade-enter-from { opacity: 0; transform: translateY(12px); }
.toast-fade-leave-to { opacity: 0; transform: translateY(12px); }

@media (max-width: 768px) {
  .page-head { flex-direction: column; align-items: flex-start; }
  .stats-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .edit-locked { flex-direction: column; }
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
  .form-row { flex-direction: column; }
  .paginacion { flex-direction: column; align-items: flex-start; }
  .firma-grid { grid-template-columns: 1fr; }
}
.st-otros { background: #f3e8ff; color: #7c3aed; }
.sc-otros.is-on { border-color: #c4b5fd; background: #faf5ff; }
.repo-badge-origen.es-otros { background: #f3e8ff; color: #7c3aed; }
.btn-otros { background: #7c3aed; color: #fff; border: 1px solid #7c3aed; }
.btn-otros:hover { background: #6d28d9; border-color: #6d28d9; }
</style>
