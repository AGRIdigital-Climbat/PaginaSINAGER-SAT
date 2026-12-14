<template>
  <div class="consolidar-page edan-theme">
    <!-- ═══════ HEADER ═══════ -->
    <div class="page-head">
      <div>
        <h1 class="page-title">Localidades</h1>
        <p class="page-subtitle">{{ resumen.total }} localidad{{ resumen.total === 1 ? '' : 'es' }} · {{ resumen.sinConsolidar }} sin consolidar · {{ resumen.consolidadas }} consolidada{{ resumen.consolidadas === 1 ? '' : 's' }}</p>
      </div>
      <div class="head-actions">
        <button type="button" class="btn manual-btn eh-btn-manual btn-head" style="--manual-accent:#7C3AED" @click="mostrarManual = true" title="Ver manual de verificación y consolidación">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
        <button v-if="!modoConsolidacion" type="button" class="btn btn-primary btn-head" :class="{ 'btn-no-permiso': ![1, 2, 6].includes(auth.idRol ?? -1) }" @click="activarConsolidacion" :disabled="aprobadasSinConsolidar.length === 0">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          Consolidar EDAN
        </button>
      </div>
    </div>

    <!-- ═══════ FILTROS GEOGRAFÍA / TIPO EVENTO / FECHAS ═══════ -->
    <div class="filtros-card">
      <div class="filtros-row">
        <div class="filtro-group filtro-buscador">
          <label>Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="qRapida" type="text" class="input" placeholder="Dpto, provincia, municipio, evento…" autocomplete="off"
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
          <label>Tipo Evento</label>
          <select v-model="filtroTipoEvento" @change="onTipoEventoChange" class="input">
            <option :value="null">Todos</option>
            <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
          </select>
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
    </div>

    <!-- ═══════ FILTROS SEGMENTADOS (ESTADOS) ═══════ -->
    <div class="filtros-bar">
      <button
        v-for="s in stats"
        :key="s.key"
        type="button"
        class="filtro-item"
        :class="{ active: vistaLocal === s.key }"
        @click="vistaLocal = s.key"
      >
        {{ s.label }}
        <span class="filtro-count">{{ s.count }}</span>
      </button>
    </div>

    <!-- ═══════ TOOLBAR: BUSCADOR ═══════ -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busquedaLocal" type="text" class="search-input" placeholder="Buscar por nombre o tipo de localidad..." />
        <button v-if="busquedaLocal" type="button" class="search-clear" @click="busquedaLocal = ''">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ filtradas.length }} localidad{{ filtradas.length === 1 ? '' : 'es' }}</span>
    </div>

    <!-- ═══════ AVISO: LOCALIDADES PENDIENTES DE REVISIÓN ═══════ -->
    <div v-if="pendientesRevision.length > 0 && !modoConsolidacion" class="cp-alert">
      <div class="cp-alert-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
      </div>
      <div class="cp-alert-body">
        <strong class="cp-alert-title">{{ pendientesRevision.length }} localidad{{ pendientesRevision.length === 1 ? ' requiere' : 'es requieren' }} revisión</strong>
        <p class="cp-alert-text">Revise la información, verifique los datos y proceda a <b>aprobar</b> o <b>rechazar</b> para poder consolidar en un EDAN municipal.</p>
      </div>
    </div>

    <!-- ═══════ BANNER CONSOLIDACIÓN ═══════ -->
    <div v-if="modoConsolidacion" class="cp-consol-banner">
      <div class="cb-info">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span><b>{{ seleccionadas.size }}</b> seleccionado{{ seleccionadas.size === 1 ? '' : 's' }} de {{ aprobadasSinConsolidar.length }} aprobada{{ aprobadasSinConsolidar.length === 1 ? '' : 's' }}</span>
      </div>
      <div class="cb-actions">
        <button type="button" class="btn btn-ghost btn-sm" @click="cancelarConsolidacion">Cancelar</button>
        <button type="button" class="btn btn-primary btn-sm" :disabled="seleccionadas.size === 0" @click="vistaPreviaConsolidacion">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          Vista previa EDAN
        </button>
      </div>
    </div>

    <!-- ═══════ TOAST ═══════ -->
    <div v-if="store.mensaje" class="cp-toast" :class="store.mensajeTipo">
      <svg v-if="store.mensajeTipo === 'ok'" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      <span>{{ store.mensaje }}</span>
      <button type="button" class="toast-close" @click="store.mensaje = ''">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    </div>

    <!-- ═══════ MODAL RECHAZO (motivo obligatorio: observacion_estado) ═══════ -->
    <div v-if="rechazarTarget" class="rechazo-overlay" @click.self="rechazarTarget = null">
      <div class="rechazo-modal">
        <h3 class="rechazo-titulo">Rechazar localidad {{ nombreLoc(rechazarTarget) }}</h3>
        <p class="rechazo-nota">La observación es obligatoria: queda registrada como motivo del rechazo para quien reportó la localidad.</p>
        <textarea v-model="rechazoTexto" class="rechazo-textarea" rows="4" maxlength="1000" placeholder="Ej.: Falta la sección de daños en vivienda"></textarea>
        <p v-if="rechazoTexto.trim().length < 10" class="rechazo-hint">Mínimo 10 caracteres — lleva {{ rechazoTexto.trim().length }}</p>
        <div class="rechazo-acciones">
          <button type="button" class="btn-acc" @click="rechazarTarget = null">Cancelar</button>
          <button type="button" class="btn-acc btn-rechazar" :disabled="rechazoTexto.trim().length < 10 || store.procesando" @click="confirmarRechazo">
            {{ store.procesando ? 'Rechazando...' : 'Rechazar localidad' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ═══════ CARGA / VACÍO ═══════ -->
    <div v-if="loading" class="cp-loading">
      <div class="loading-spinner" style="width:34px;height:34px"></div>
    </div>

    <div v-else-if="store.error" class="cp-empty cp-empty-error">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p class="cp-empty-title">{{ store.error }}</p>
      <p class="cp-empty-text">Revisa tu sesión y vuelve a cargar la pantalla.</p>
      <button type="button" class="btn btn-secondary btn-sm cp-retry" @click="store.cargar()">Reintentar</button>
    </div>

    <div v-else-if="listaVacia" class="cp-empty">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
      <p class="cp-empty-title">{{ busquedaLocal ? 'Sin resultados' : (modoConsolidacion ? 'No hay localidades aprobadas para consolidar' : 'No hay localidades registradas') }}</p>
      <p class="cp-empty-text">{{ busquedaLocal ? 'Intente con otro término' : (modoConsolidacion ? 'Solo las aprobadas y sin consolidar aparecen aquí' : 'Las localidades de tu área aparecerán aquí') }}</p>
    </div>

    <!-- ═══════ MODO NORMAL: TIMELINE ═══════ -->
    <div v-else-if="!modoConsolidacion" class="cp-timeline">
      <div v-for="grupo in gruposPorFecha" :key="grupo.key" class="tl-group">
        <div class="tl-label">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          {{ grupo.label }}
        </div>
        <div
          v-for="l in grupo.items"
          :key="idLoc(l)"
          class="tl-card"
          :class="{ 'tl-card-pending': esRevisable(l) }"
          @click="onCardClick(l)"
        >
          <span class="tl-dot" :style="{ background: colorEstado(l) }"></span>
          <div class="tl-body">
            <div class="tl-top">
              <div class="tl-ident">
                <span class="tl-id">#{{ idLoc(l) }}</span>
                <span v-if="tipoEvento(l) && tipoEvento(l) !== 'Sin tipo'" class="tl-badge-evento" :style="estiloEvento(l)">{{ tipoEvento(l) }}</span>
              </div>
              <div class="tl-badges">
                <button v-if="esFuerzaMayor(l)" type="button" class="tl-badge tl-badge-fm tl-badge-fm-btn" :title="detalleFuerzaMayor(l) + ' (clic para ver detalle)'" @click.stop="abrirFuerzaMayor(l)">
                  Editado por autoridad nacional
                </button>
                <span v-if="consolidada(l)" class="tl-badge tl-badge-consolidada">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                  Consolidada
                </span>
                <span class="tl-badge" :style="badgeStyle(l)">{{ labelEstado(l) }}</span>
              </div>
            </div>
            <h4 class="tl-nombre">
              <span v-if="tipoLocalidad(l)" class="tl-tag">{{ tipoLocalidad(l) }}</span>
              {{ nombreLoc(l) }}
            </h4>
            <div class="tl-meta">
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                {{ fecha(l) }}
              </span>
              <span class="tl-meta-sep">·</span>
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {{ ubicacion(l) }}
              </span>
            </div>
            <div class="tl-stats">
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><b>{{ num(l.totalPoblacionAfectada) }}</b> personas</span>
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><b>{{ num(l.totalFamiliasAfectadas) }}</b> familias</span>
              <span v-if="num(l.totalFamiliasDamnificadas) > 0" class="tl-stat tl-stat-warn"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg><b>{{ num(l.totalFamiliasDamnificadas) }}</b> damnificadas</span>
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg><b>{{ numFotos(l) }}</b> fotos</span>
            </div>
            <div v-if="impactos(l).length" class="tl-impactos">
              <span v-for="imp in impactos(l)" :key="imp" class="imp-tag">{{ imp }}</span>
            </div>
            <div class="tl-foot">
              <span v-if="consolidada(l)" class="tl-edan">Consolidada en EDAN #{{ l.idEdan || l.id_edan }}</span>
              <p v-else-if="esRevisable(l)" class="tl-nota tl-nota-alert">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                Revise la información y proceda a aprobar o rechazar para consolidar.
              </p>
              <div v-if="esRevisable(l) && (Number(auth.idRol) === 6 || (Number(auth.idRol) === 1 && esLocalidadPropia(l)))" class="tl-acciones" @click.stop>
                <button type="button" class="btn-acc btn-rechazar" :disabled="store.procesando" @click="rechazar(l)">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  Rechazar
                </button>
                <button type="button" class="btn-acc btn-aprobar" :disabled="store.procesando" @click="aprobar(l)">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  Aprobar
                </button>
              </div>
              <div v-if="Number(auth.idRol) === 1" class="tl-acciones" @click.stop>
                <button type="button" class="btn-acc btn-editar-fm" :disabled="store.procesando" @click="editarLocalidadCompleta(l)" title="Editar formulario completo">Editar</button>
              </div>
            </div>
          </div>
          <svg class="tl-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
      </div>
    </div>

    <!-- Modal: detalle de edicion por autoridad nacional (fuerza mayor) -->
    <div v-if="fmModal.open" class="rechazo-overlay" @click.self="cerrarFuerzaMayor">
      <div class="rechazo-modal fm-modal">
        <h3 class="rechazo-titulo">Edicion por autoridad nacional</h3>
        <p class="rechazo-desc" v-if="fmModal.localidad">Localidad: <b>{{ fmModal.localidad }}</b></p>

        <div v-if="fmModal.loading" class="fm-state">Cargando cambios...</div>
        <div v-else-if="fmModal.error" class="fm-state fm-state-error">{{ fmModal.error }}</div>
        <template v-else>
          <div v-if="!fmModal.ediciones.length" class="fm-state">No se encontraron cambios registrados para esta localidad.</div>
          <div v-for="ed in fmModal.ediciones" :key="ed.id_edicion_fuerza_mayor" class="fm-edicion">
            <div class="fm-meta">
              <span><b>Fecha:</b> {{ fmtFechaHora(ed.fecha_edicion) }}</span>
              <span><b>Editor:</b> {{ ed.editor?.nombre || ed.editor?.usuario || '-' }} <template v-if="ed.editor?.rol_nombre">({{ ed.editor.rol_nombre }})</template></span>
            </div>
            <div class="fm-cambios" v-if="(ed.cambios_detallados || []).length">
              <div class="fm-cambios-head"><span>Campo</span><span>Antes</span><span>Despues</span></div>
              <div v-for="(camb, i) in ed.cambios_detallados" :key="i" class="fm-cambio-row">
                <span class="fm-ruta">{{ etiquetaRutaFm(camb.ruta) }}</span>
                <span class="fm-antes">{{ valorFm(camb.antes) }}</span>
                <span class="fm-despues">{{ valorFm(camb.despues) }}</span>
              </div>
            </div>
            <div v-else class="fm-campos">
              <span class="fm-campos-label">Campos editados:</span>
              <span class="fm-chip" v-for="campo in (ed.campos_editados || [])" :key="campo">{{ etiquetaRutaFm(campo) }}</span>
              <span v-if="!(ed.campos_editados || []).length" class="fm-muted">Sin detalle de campos.</span>
            </div>
          </div>
        </template>

        <div class="rechazo-acciones">
          <button type="button" class="btn-acc" @click="cerrarFuerzaMayor">Cerrar</button>
        </div>
      </div>
    </div>

    <!-- ═══════ MODO CONSOLIDACIÓN ═══════ -->
    <div v-else class="cp-timeline">
      <div v-for="grupo in gruposPorTipoEvento" :key="grupo.tipo" class="tl-group">
        <div class="tl-label tl-label-consol" :style="{ '--ev-color': colorEvento(grupo.items[0]) }">
          <span>{{ grupo.tipo }}</span>
          <span class="tl-label-count">{{ grupo.items.length }}</span>
          <button type="button" class="tl-label-btn" @click="seleccionarTodos(grupo)">
            {{ todosSeleccionados(grupo) ? 'Deseleccionar' : 'Seleccionar todos' }}
          </button>
        </div>
        <label
          v-for="l in grupo.items"
          :key="idLoc(l)"
          class="tl-card tl-card-selectable"
          :class="{
            'tl-card-selected': seleccionadas.has(idLoc(l)),
            'tl-card-disabled': consolidada(l),
            'tl-card-bloqueada': bloqueadaPorTipo(l)
          }"
        >
          <input
            type="checkbox"
            class="tl-checkbox"
            :checked="seleccionadas.has(idLoc(l))"
            :disabled="consolidada(l) || bloqueadaPorTipo(l)"
            @change="toggle(idLoc(l))"
          />
          <span class="tl-dot" :style="{ background: colorEstado(l) }"></span>
          <div class="tl-body">
            <div class="tl-top">
              <span class="tl-codigo-inline">#{{ idLoc(l) }} · {{ nombreLoc(l) }}</span>
              <span v-if="tipoEvento(l) && tipoEvento(l) !== 'Sin tipo'" class="tl-badge-evento" :style="estiloEvento(l)">{{ tipoEvento(l) }}</span>
              <span v-if="consolidada(l)" class="tl-badge tl-badge-consolidada">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                Consolidada
              </span>
            </div>
            <div class="tl-meta">
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {{ ubicacion(l) }}
              </span>
              <span class="tl-meta-sep">·</span>
              <span class="tl-meta-item">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                {{ fecha(l) }}
              </span>
            </div>
            <div class="tl-stats">
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><b>{{ num(l.totalPoblacionAfectada) }}</b> personas</span>
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><b>{{ num(l.totalFamiliasAfectadas) }}</b> familias</span>
              <span class="tl-stat"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg><b>{{ numFotos(l) }}</b> fotos</span>
            </div>
          </div>
        </label>
      </div>
    </div>

    <!-- Manual de verificación y consolidación (modal libro estándar) -->
    <ManualModal
      v-model="mostrarManual"
      :pages="manualPages"
      sistema="EDAN Local → EDAN Municipal"
      :perfil="manualPerfil"
      badge="UGR"
      portada-sub="Guía de verificación y consolidación"
      accent="#7C3AED"
      anchor-id="consol-manual-libro"
      titulo="Manual de consolidación"
      titulo-line1="Manual de"
      titulo-line2="consolidación"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUgrStore, ESTADOS_LOCALIDAD } from '../stores/ugr'
import { useAuthStore } from '../stores/auth'
import { getAlcanceGeo } from '../utils/roles'
import { rangoUltimoAnio, fechaEdan, fechaEdanTS, fechaEdanBruta, aFechaISO } from '../utils/fechas'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { usePermiso } from '../composables/usePermiso'
import { edanV2Service } from '../api/edanV2'
import { listarFotos } from '../api/fotosEdan'
import { apiV2 } from '../api/config'
import ManualModal from '../components/rida/ManualModal.vue'
import type { ManualPagina } from '../types/manual'

const router = useRouter()
const store = useUgrStore()
const auth = useAuthStore()
const catalogos = useCatalogosStore()
const { mostrar: mostrarPermiso } = usePermiso()

/** Catálogo de estados de localidad cargado desde /edan/localidades-estado. */
const localidadEstados = ref<any[]>([])

const busquedaLocal = ref('')
const vistaLocal = ref<string | number>('todos')
const filtroDepto = ref<number | null>(null)
const filtroProv = ref<number | null>(null)
const filtroMun = ref<number | null>(null)
const filtroTipoEvento = ref<number | null>(null)
const filtroDesde = ref(rangoUltimoAnio().desde)
const filtroHasta = ref(rangoUltimoAnio().hasta)
const modoConsolidacion = ref(false)
const seleccionadas = ref<Set<number>>(new Set())

/** Conteo de fotos por localidad (`id_edan_localidad` → nº de fotos). */
const fotoCounts = ref<Record<string, number>>({})

/** Carga el conteo de fotos de todo el alcance en una sola consulta paginada. */
async function cargarConteosFotos() {
  const counts: Record<string, number> = {}
  let skip = 0
  const limit = 1000
  for (let page = 0; page < 10; page++) {
    try {
      const { items, total } = await listarFotos({}, skip, limit)
      for (const f of items) {
        const idLoc = String(f.idEdanLocalidad ?? f.id_edan_localidad ?? '')
        if (!idLoc) continue
        counts[idLoc] = (counts[idLoc] || 0) + 1
      }
      skip += limit
      if (total == null || skip >= total || !items.length) break
    } catch {
      break
    }
  }
  fotoCounts.value = counts
}

function numFotos(l: any): number {
  return fotoCounts.value[String(l.idEdanLocalidad ?? l.id_edan_localidad ?? l.idLocalidad ?? '')] || 0
}

const alcanceGeo = computed(() => getAlcanceGeo(auth.idRol))
const isLockedGeo = computed(() => alcanceGeo.value !== 'nacional')

onMounted(() => {
  if (alcanceGeo.value === 'departamento' && auth.idDepartamento) {
    // Rol 9: deja el departamento fijo y carga sus provincias para los selectores.
    filtroDepto.value = auth.idDepartamento
    catalogos.fetchProvincias(auth.idDepartamento)
  }
  store.cargar()
  cargarConteosFotos().catch(() => { /* tolerante: el conteo es opcional */ })
  if (!catalogos.departamentos.length) catalogos.fetchDepartamentos()
  if (!catalogos.tiposEvento.length) catalogos.fetchCatalogs()
  edanV2Service.getLocalidadesEstados()
    .then((d) => { localidadEstados.value = d || [] })
    .catch(() => { localidadEstados.value = [] })
})
onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  if (!store.modoConsolidacion) store.salir()
})

/* ── Helpers ── */

function idLoc(l: any): number {
  return Number(l.idEdanLocalidad ?? l.id_edan_localidad ?? l.id_local ?? 0)
}

function esFuerzaMayor(l: any): boolean {
  return !!(l?.edicionFuerzaMayor ?? l?.edicion_fuerza_mayor)
}
function detalleFuerzaMayor(l: any): string {
  const fecha = l?.fechaEdicionFuerzaMayor ?? l?.fecha_edicion_fuerza_mayor
  const campos = l?.camposEditadosFuerzaMayor ?? l?.campos_editados_fuerza_mayor
  const partes = ['Editado por autoridad nacional (rol 1)']
  if (fecha) partes.push('Fecha: ' + new Date(fecha).toLocaleString('es-BO'))
  if (campos) partes.push('Campos: ' + campos)
  return partes.join(' · ')
}

function nombreLoc(l: any): string {
  return l.localidad || l.comunidad || l.nombre || 'Sin nombre'
}

function tipoEvento(l: any): string {
  return l.tipoEvento?.nombre || l.tipoEventoNombre || 'Sin tipo'
}

/* ── Badge de tipo de evento: color por `grupo` del catálogo ── */

const COLOR_POR_GRUPO: Record<string, string> = {
  hidrologico: '#2563eb',
  geologico: '#c2410c',
  meteorologico: '#7c3aed',
  'cambio climatico': '#d97706',
  'antropico y tecnologico': '#dc2626',
  biologico: '#16a34a',
  otro: '#6b7280'
}

function normTexto(s: unknown): string {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
}

function colorPorTipo(idTipo: number | null, nombre: string): string {
  const gris = COLOR_POR_GRUPO.otro
  if (!nombre || nombre === 'Sin tipo') return gris
  const cat = catalogos.tiposEvento as any[]
  const porId = idTipo ? cat.find((t: any) => Number(t.id_tipo_evento) === idTipo) : undefined
  const porNombre = porId || cat.find((t: any) => normTexto(t.nombre) === normTexto(nombre))
  if (porNombre?.grupo) {
    const c = COLOR_POR_GRUPO[normTexto(porNombre.grupo)]
    if (c) return c
  }
  const n = normTexto(nombre)
  if (/inund|riada|anegam|turbion|desborde/.test(n)) return COLOR_POR_GRUPO.hidrologico
  if (/desliz|sismo|terremot|temblor|lava|ceniza|volcan|lodo|hundim|derrumb|mazamorra/.test(n)) return COLOR_POR_GRUPO.geologico
  if (/sequi|derretim/.test(n)) return COLOR_POR_GRUPO['cambio climatico']
  if (/incendi|explosi|transporte|colapso|radiacion|contamin|escasez/.test(n)) return COLOR_POR_GRUPO['antropico y tecnologico']
  if (/plaga/.test(n)) return COLOR_POR_GRUPO.biologico
  if (/helad|graniz|torment|viento|tornado|lluvia|nevada|frio|calor|arena/.test(n)) return COLOR_POR_GRUPO.meteorologico
  return gris
}

function colorEvento(l: any): string {
  return colorPorTipo(tipoDe(l) || null, tipoEvento(l))
}

function estiloEvento(l: any): Record<string, string> {
  const c = colorEvento(l)
  return { backgroundColor: `${c}1f`, color: c, borderColor: `${c}59` }
}

function tipoLocalidad(l: any): string {
  const t = l.tipoLocalidad ?? l.tipoLocalidadNombre
  if (t && typeof t === 'object') return t.nombre || ''
  return String(t || '')
}

function municipio(l: any): string {
  return l.municipio?.nombre || l.municipioNombre || ''
}

function departamento(l: any): string {
  return l.departamento?.nombre || l.departamentoNombre || ''
}

function ubicacion(l: any): string {
  return [municipio(l), departamento(l)].filter(s => s.trim()).join(', ') || 'Sin ubicación'
}

function estadoId(l: any): number {
  const id = Number(l.idEdanLocalidadEstado ?? l.id_edan_localidad_estado)
  if (Number.isFinite(id) && id > 0) return id
  const n = String(l.estadoLocalidad?.nombre || l.estado?.nombre || '').toLowerCase()
  if (n.includes('borrador')) return 1
  if (n.includes('revisi')) return 6
  if (n.includes('rechazado')) return 4
  if (n.includes('aprobado')) return 3
  if (n.includes('enviado')) return 2
  return 1
}

function labelEstado(l: any): string {
  return ESTADOS_LOCALIDAD[estadoId(l)]?.label || 'Sin estado'
}

function colorEstado(l: any): string {
  return ESTADOS_LOCALIDAD[estadoId(l)]?.color || '#64748B'
}

function badgeStyle(l: any): Record<string, string> {
  const c = colorEstado(l)
  return { background: c + '18', color: c, border: '1px solid ' + c + '40' }
}

function esRevisable(l: any): boolean {
  const id = estadoId(l)
  return (id === 2 || id === 6) && !consolidada(l)
}

function consolidada(l: any): boolean {
  return Number(l.idEdan || l.id_edan) > 0
}

function impactos(l: any): string[] {
  const labels: Array<[string, string]> = [
    ['impPoblacion', 'Población'], ['impSalud', 'Salud'],
    ['impInfraestructura', 'Infraestructura'], ['impServicios', 'Servicios'],
    ['impEducacion', 'Educación'], ['impVivienda', 'Vivienda'],
    ['impAgropecuario', 'Agropecuario'], ['impProteccion', 'Protección'],
    ['impNecesidades', 'Necesidades']
  ]
  return labels.filter(([flag]) => l[flag]).map(([, label]) => label)
}

function num(v: any): number { return Number(v) || 0 }

function fecha(l: any): string {
  const raw = fechaEdanBruta(l)
  if (!raw) return ''
  const dt = fechaEdan(l)
  if (!dt) return raw
  const f = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`
  const hora = l.horaEvento || ''
  if (hora) {
    const t = String(hora).trim()
    const h = /^\d{1,2}:\d{2}/.test(t) ? t.slice(0, 5) : t
    return `${f} ${h}`
  }
  return f
}

/* ── Filtros (geo/tipo → servidor, fechas → cliente) ── */

let debounceTimer: ReturnType<typeof setTimeout> | undefined

function filtrosServer(): Record<string, number> {
  const p: Record<string, number> = {}
  if (alcanceGeo.value === 'nacional') {
    if (filtroDepto.value != null) p.id_departamento = filtroDepto.value
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  } else if (alcanceGeo.value === 'departamento') {
    if (auth.idDepartamento != null) p.id_departamento = auth.idDepartamento
    if (filtroProv.value != null) p.id_provincia = filtroProv.value
    if (filtroMun.value != null) p.id_municipio = filtroMun.value
  }
  if (filtroTipoEvento.value != null) p.id_tipo_evento = filtroTipoEvento.value
  return p
}

function programarRefetch() {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    store.cargar(filtrosServer())
  }, 350)
}

async function onDeptoChange() {
  filtroProv.value = null
  filtroMun.value = null
  if (filtroDepto.value) await catalogos.fetchProvincias(filtroDepto.value)
  programarRefetch()
}

async function onProvChange() {
  filtroMun.value = null
  // En alcance departamento (rol 9) el depto es fijo: se usa el del usuario.
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (filtroProv.value && depto) await catalogos.fetchMunicipios(filtroProv.value, depto)
  programarRefetch()
}

function onMunChange() {
  programarRefetch()
}

function onTipoEventoChange() {
  programarRefetch()
}

function onFechasChange() {
  /* cambio reactivo, no requiere nada más */
}


/* Búsqueda rápida (sugerencias) */
const qRapida = ref('')
const qAbierto = ref(false)
const qActIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false
function norm(s: string): string { return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
async function cargarGeo() { if (todosMun.value.length || geoCargando) return; geoCargando = true; try { todosMun.value = await catalogosService.getTodosMunicipios() } catch {} finally { geoCargando = false } }
const todasProv = computed(() => { const m = new Map<number, any>(); for (const x of todosMun.value) { const p = x.provincia; if (p?.id) m.set(p.id, p) } return [...m.values()] })
interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }
const sugerencias = computed<Sugg[]>(() => {
  const n = norm(qRapida.value.trim()); if (n.length < 2) return []
  const out: Sugg[] = []; const esMunicipal = alcanceGeo.value === 'municipio'; const esDepto = alcanceGeo.value === 'departamento'
  if (!esMunicipal) {
    if (!isLockedGeo.value) for (const d of catalogos.departamentos) { if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDeptoRapido(d.id) }) }
    for (const m of todosMun.value) { if (esDepto && Number(m.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(m.nombre).includes(n)) out.push({ cat: 'Municipio', val: String(m.nombre), sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' ? '), aplicar: () => aplicarMunicipioRapido(m.id, m.id_provincia, m.id_departamento) }) }
    for (const p of todasProv.value) { if (esDepto && Number(p.id_departamento) !== Number(auth.idDepartamento)) continue; if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvinciaRapida(p.id, p.id_departamento) }) }
  }
  for (const e of catalogos.tiposEvento) { if (norm(e.nombre).includes(n)) out.push({ cat: 'Evento', val: String(e.nombre), sub: '', aplicar: () => aplicarEventoRapido((e as any).id_tipo_evento ?? (e as any).id, e.nombre) }) }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2, Evento: 3 } as Record<string, number>)[c] ?? 5
  out.sort((a, b) => (peso(a.cat) - peso(b.cat)) || a.val.localeCompare(b.val, 'es', { sensitivity: 'base' })); return out.slice(0, 12)
})
async function aplicarDeptoRapido(id: number) { if (isLockedGeo.value) return; filtroDepto.value = id; await onDeptoChange() }
async function aplicarProvinciaRapida(idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = null; programarRefetch()
}
async function aplicarMunicipioRapido(id: number, idProv: number, idDepto: number) {
  if (alcanceGeo.value === 'municipio') return
  if (!isLockedGeo.value) { filtroDepto.value = idDepto; await catalogos.fetchProvincias(idDepto).catch(() => {}) }
  filtroProv.value = idProv
  const depto = alcanceGeo.value === 'departamento' ? auth.idDepartamento : filtroDepto.value
  if (depto) await catalogos.fetchMunicipios(idProv, Number(depto)).catch(() => {})
  filtroMun.value = id; programarRefetch()
}
function aplicarEventoRapido(id: number, nombre: string) { filtroTipoEvento.value = id; qRapida.value = nombre; onTipoEventoChange() }
function elegirSugg(s: Sugg) { qAbierto.value = false; qActIdx.value = -1; if (s.cat !== 'Evento') qRapida.value = s.val; s.aplicar() }
function tecladoRapido(ev: KeyboardEvent) { if (ev.key === 'Escape') { qAbierto.value = false; return } if (!qAbierto.value || !sugerencias.value.length) return; if (ev.key === 'ArrowDown') { ev.preventDefault(); qActIdx.value = Math.min(qActIdx.value + 1, sugerencias.value.length - 1) } else if (ev.key === 'ArrowUp') { ev.preventDefault(); qActIdx.value = Math.max(qActIdx.value - 1, 0) } else if (ev.key === 'Enter') { ev.preventDefault(); elegirSugg(sugerencias.value[Math.max(0, qActIdx.value)]) } }
function partesRapida(val: string): [string, string, string] { const n = norm(qRapida.value.trim()); const i = n ? norm(val).indexOf(n) : -1; if (i < 0) return [val, '', '']; return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)] }

function limpiarFiltros() {
  // El departamento del rol 9 es su alcance fijo: "Limpiar" no puede borrarlo.
  filtroDepto.value = alcanceGeo.value === 'departamento' ? auth.idDepartamento : null
  filtroProv.value = null
  filtroMun.value = null
  filtroTipoEvento.value = null
  // "Limpiar" restaura el rango por defecto (1 enero del año actual → hoy),
  // igual que en la lista EDAN consolidado.
  filtroDesde.value = rangoUltimoAnio().desde
  filtroHasta.value = rangoUltimoAnio().hasta
  qRapida.value = ''
  qAbierto.value = false
  programarRefetch()
}

function matchFiltros(l: any): boolean {
  if (!filtroDesde.value && !filtroHasta.value) return true
  const fe = fechaTSDe(l)
  // Localidades sin fecha no se pueden evaluar contra el rango: se muestran.
  if (!fe) return true
  if (filtroDesde.value && fe < new Date(`${filtroDesde.value}T00:00:00`).getTime()) return false
  if (filtroHasta.value && fe > new Date(`${filtroHasta.value}T23:59:59`).getTime()) return false
  return true
}

function fechaTSDe(l: any): number {
  return fechaEdanTS(l)
}

/* ── Datos ── */

const loading = computed(() => store.loading)

/** Base ya filtrada: geo/tipo llegan filtrados del servidor (store) y las fechas se aplican aquí. */
const baseLocalidades = computed(() => store.localidades.filter(matchFiltros))

const aprobadasSinConsolidar = computed(() =>
  baseLocalidades.value.filter(l => estadoId(l) === 3 && !(Number(l.idEdan || l.id_edan) > 0))
)

const consolidadoras = computed(() => {
  const q = busquedaLocal.value.trim().toLowerCase()
  let lista = aprobadasSinConsolidar.value.filter(matchFiltros)
  if (q) {
    lista = lista.filter(l =>
      nombreLoc(l).toLowerCase().includes(q) ||
      tipoEvento(l).toLowerCase().includes(q) ||
      municipio(l).toLowerCase().includes(q)
    )
  }
  return [...lista].sort((a, b) => fechaEdanTS(b) - fechaEdanTS(a))
})

const pendientesRevision = computed(() =>
  baseLocalidades.value.filter(l => esRevisable(l))
)

const resumen = computed(() => ({
  total: baseLocalidades.value.length,
  sinConsolidar: baseLocalidades.value.filter(l => !(Number(l.idEdan || l.id_edan) > 0)).length,
  consolidadas: baseLocalidades.value.filter(l => Number(l.idEdan || l.id_edan) > 0).length
}))

const stats = computed(() => {
  const base = baseLocalidades.value
  const contadores = new Map<number, number>()
  for (const l of base) {
    const id = estadoId(l)
    contadores.set(id, (contadores.get(id) ?? 0) + 1)
  }
  const items: Array<{ key: string | number; label: string; count: number }> = []
  const catalogo = [...localidadEstados.value].sort((a, b) => (Number(a?.orden ?? 0)) - (Number(b?.orden ?? 0)))
  if (catalogo.length) {
    for (const est of catalogo) {
      const id = Number(est?.idEdanLocalidadEstado ?? est?.id_edan_localidad_estado ?? est?.id ?? 0)
      if (!id) continue
      items.push({ key: id, label: String(est?.nombre ?? ESTADOS_LOCALIDAD[id]?.label ?? `Estado ${id}`), count: contadores.get(id) ?? 0 })
    }
  } else {
    for (const [id, e] of Object.entries(ESTADOS_LOCALIDAD)) {
      const nid = Number(id)
      items.push({ key: nid, label: e.label, count: contadores.get(nid) ?? 0 })
    }
  }
  items.unshift({ key: 'todos' as const, label: 'Todas', count: base.length })
  return items
})

const filtradas = computed(() => {
  let lista = [...baseLocalidades.value]
  if (typeof vistaLocal.value === 'number') lista = lista.filter(l => estadoId(l) === vistaLocal.value)

  const q = busquedaLocal.value.trim().toLowerCase()
  if (q) {
    lista = lista.filter(l =>
      nombreLoc(l).toLowerCase().includes(q) ||
      tipoEvento(l).toLowerCase().includes(q) ||
      municipio(l).toLowerCase().includes(q)
    )
  }
  return lista.sort((a, b) => fechaEdanTS(b) - fechaEdanTS(a))
})

/* ── Agrupación por fecha ── */

interface GrupoFecha { key: string; label: string; items: any[] }

function agruparPorFecha(items: any[]): GrupoFecha[] {
  const hoy = new Date()
  const ayer = new Date(hoy); ayer.setDate(ayer.getDate() - 1)
  const map = new Map<string, GrupoFecha>()

  for (const l of items) {
    // Fecha de negocio (evento > llenado > modificación): los EDANs históricos
    // cargados hace poco no deben caer en "Hoy" solo por su updated_at.
    const dt = fechaEdan(l)
    let key: string, label: string

    if (!dt) {
      key = 'sin-fecha'; label = 'Sin fecha'
    } else if (dt.toDateString() === hoy.toDateString()) {
      key = 'hoy'; label = 'Hoy'
    } else if (dt.toDateString() === ayer.toDateString()) {
      key = 'ayer'; label = 'Ayer'
    } else {
      key = aFechaISO(dt)
      label = dt.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      label = label.charAt(0).toUpperCase() + label.slice(1)
    }

    if (!map.has(key)) map.set(key, { key, label, items: [] })
    map.get(key)!.items.push(l)
  }

  return Array.from(map.values())
}

const gruposPorFecha = computed(() => agruparPorFecha(filtradas.value))

/* ── Agrupación por tipo de evento ── */

interface GrupoTipo { tipo: string; items: any[] }

function agruparPorTipoEvento(items: any[]): GrupoTipo[] {
  const map = new Map<string, GrupoTipo>()
  for (const l of items) {
    const tipo = tipoEvento(l)
    if (!map.has(tipo)) map.set(tipo, { tipo, items: [] })
    map.get(tipo)!.items.push(l)
  }
  return Array.from(map.values()).sort((a, b) => b.items.length - a.items.length)
}

const gruposPorTipoEvento = computed(() => agruparPorTipoEvento(consolidadoras.value))

const listaVacia = computed(() =>
  modoConsolidacion.value ? consolidadoras.value.length === 0 : filtradas.value.length === 0
)

/* ── Acciones ── */

async function onCardClick(l: any) {
  if (modoConsolidacion.value) {
    toggle(idLoc(l))
    return
  }
  await store.pasarARevision(l)
  router.push(`/sinagersat/edanlocal/${idLoc(l)}`)
}

async function aprobar(l: any) {
  await store.cambiarEstado(l, 3)
}

/* El rechazo EXIGE motivo: el backend responde 422 si falta observacion_estado.
   Se abre un modal con textarea obligatorio (mín. 10 caracteres). */
const rechazarTarget = ref<any | null>(null)
const rechazoTexto = ref('')

const fmModal = reactive({
  open: false,
  loading: false,
  error: '',
  localidad: '',
  ediciones: [] as any[]
})

function fmtFechaHora(v: any): string {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  return d.toLocaleString('es-BO')
}

function valorFm(v: any): string {
  if (v === null || v === undefined || v === '') return '(vacío)'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

const FM_LABELS: Record<string, string> = {
  'cabecera.total_familias_afectadas': 'Familias afectadas',
  'cabecera.total_poblacion_afectada': 'Población afectada',
  'cabecera.total_familias_damnificadas': 'Familias damnificadas',
  'cabecera.total_personas_damnificadas': 'Personas damnificadas',
  'cabecera.localidad': 'Localidad',
  'cabecera.id_edan_localidad_estado': 'Estado del formulario',
  'cabecera.fecha_evento': 'Fecha del evento',
  'cabecera.hora_evento': 'Hora del evento',
  'cabecera.pendiente_actualizacion': 'Pendiente de actualización',
  'proteccion': 'Protección',
  'danos_agricultura': 'Daños agricultura',
  'danos_viales': 'Daños viales',
  'danos_infra_publica': 'Infraestructura pública',
  'servicios_basicos': 'Servicios básicos',
  'unidades_educativas': 'Unidades educativas',
  'establecimientos_salud': 'Establecimientos de salud',
  'necesidad_salud': 'Necesidad en salud',
  'viviendas': 'Viviendas',
  'impacto_poblacion': 'Impacto en población'
}
function etiquetaRutaFm(ruta: string): string {
  const r = String(ruta || '')
  if (FM_LABELS[r]) return FM_LABELS[r]
  const parts = r.split('.')
  if (parts.length >= 2 && FM_LABELS[parts[0]]) {
    if (parts.length === 2) return FM_LABELS[parts[0]] + ' / ' + parts[1]
    return FM_LABELS[parts[0]] + ' / ' + parts.slice(2).join('.')
  }
  return r || '-'
}

async function abrirFuerzaMayor(l: any) {
  fmModal.open = true
  fmModal.loading = true
  fmModal.error = ''
  fmModal.localidad = nombreLoc(l)
  fmModal.ediciones = []
  try {
    const id = Number(l?.idEdanLocalidad ?? l?.id_edan_localidad ?? l?.id ?? 0)
    const params: any = { limit: 20 }
    if (id > 0) params.id_edan_localidad = id
    else {
      const uuid = String(l?.uuidEdanLocalidad ?? l?.uuid_edan_localidad ?? '')
      if (uuid) params.uuid_edan_localidad = uuid
    }
    const { data } = await apiV2.get('/edan/fuerza-mayor/ediciones', { params })
    const list = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : [])
    fmModal.ediciones = list.map((ed: any) => ({
      ...ed,
      cambios_detallados: (ed.cambios_detallados || []).filter((c: any) => c?.ruta !== 'cabecera.id_edan_localidad_estado'),
      campos_editados: (ed.campos_editados || []).filter((c: any) => c !== 'cabecera.id_edan_localidad_estado')
    }))
  } catch (e: any) {
    fmModal.error = e?.response?.data?.detail || e?.response?.data?.message || 'No se pudo cargar el detalle de cambios.'
  } finally {
    fmModal.loading = false
  }
}

function cerrarFuerzaMayor() {
  fmModal.open = false
  fmModal.loading = false
  fmModal.error = ''
  fmModal.ediciones = []
}

function rechazar(l: any) {
  rechazarTarget.value = l
  rechazoTexto.value = ''
}

async function confirmarRechazo() {
  const texto = rechazoTexto.value.trim()
  if (!rechazarTarget.value || texto.length < 10) return
  const ok = await store.cambiarEstado(rechazarTarget.value, 4, texto)
  if (ok) rechazarTarget.value = null
}

/* Edición excepcional (rol 1): abre el formulario completo del EDAN Localidad. */
function editarLocalidadCompleta(l: any) {
  const id = idLoc(l)
  if (!id) return
  sessionStorage.setItem('localidad_edit', JSON.stringify({ ...l, id_reporte: id, idLocal: id }))
  router.push({ name: 'edanlocal-nuevo', query: { editar: String(id) } })
}

/* ── Consolidación ── */

function puedeConsolidarEdan(): boolean {
  // v2.92: rol 6 consolida cualquier aprobada (no tocar); rol 1 (y rol 2=admin) solo sus propios registros.
  return [1, 2, 6].includes(auth.idRol ?? -1)
}

function esLocalidadPropia(l: any): boolean {
  const rol = auth.idRol ?? -1
  if (rol === 6) return true // UGR: cualquier aprobada (sin cambios)
  if (rol !== 1 && rol !== 2) return false
  const uid = Number(l?.idUsuario ?? l?.id_usuario ?? l?.id_usuario_creo ?? 0)
  const myId = Number(auth.userId ?? 0)
  return uid > 0 && myId > 0 && uid === myId
}

function activarConsolidacion() {
  if (!puedeConsolidarEdan()) {
    mostrarPermiso({ mensaje: 'No tiene permiso para consolidar EDANs. Solo la UGR (rol 6) puede consolidar; el rol 1 solo puede consolidar sus propios registros.' })
    return
  }
  modoConsolidacion.value = true
  seleccionadas.value = new Set()
}

function cancelarConsolidacion() {
  modoConsolidacion.value = false
  seleccionadas.value = new Set()
}

function tipoDe(l: any): number {
  return Number(l?.idTipoEvento ?? l?.id_tipo_evento ?? 0) || 0
}

function avisarTipoEvento(texto: string) {
  store.mensaje = texto
  store.mensajeTipo = 'error'
}

/** Tipo de evento de la localidad actualmente seleccionada (null si no hay selección). */
function tipoSelActual(): number | null {
  for (const l of consolidadoras.value) {
    if (!seleccionadas.value.has(idLoc(l))) continue
    const t = tipoDe(l)
    if (t > 0) return t
  }
  return null
}

/** En modo consolidación, con una selección activa, las localidades de otro
 *  tipo de evento quedan deshabilitadas (check no clicable). */
function bloqueadaPorTipo(l: any): boolean {
  if (!modoConsolidacion.value || consolidada(l)) return false
  const sel = tipoSelActual()
  const t = tipoDe(l)
  return sel != null && t > 0 && t !== sel
}

function toggle(id: number) {
  const s = new Set(seleccionadas.value)
  if (s.has(id)) {
    s.delete(id)
    seleccionadas.value = s
    return
  }
  const fila = consolidadoras.value.find(l => idLoc(l) === id)
  if (fila && bloqueadaPorTipo(fila)) {
    avisarTipoEvento('Solo puede consolidar localidades del mismo tipo de evento')
    // Reasignar el Set fuerza re-render y desmarca el checkbox visual.
    seleccionadas.value = new Set(s)
    return
  }
  // Rol 1: puede ver todo, pero solo consolidar sus propios registros.
  if (fila && !esLocalidadPropia(fila)) {
    seleccionadas.value = new Set(s)
    return
  }
  s.add(id)
  seleccionadas.value = s
}

function seleccionarTodos(grupo: GrupoTipo) {
  const s = new Set(seleccionadas.value)
  // Backend v2.92: rol 1/2/18 solo consolida propias; rol 6 cualquier aprobada.
  const elegibles = grupo.items.filter(l => esLocalidadPropia(l))
  const ids = elegibles.map(l => idLoc(l))
  // Rol 1 sin registros propios: no selecciona nada (solo puede consolidar los suyos).
  if (ids.length === 0) {
    seleccionadas.value = new Set(s)
    return
  }
  const allSelected = ids.every(id => s.has(id))
  if (allSelected) {
    ids.forEach(id => s.delete(id))
    seleccionadas.value = s
    return
  }
  const tipoGrupo = elegibles.length ? tipoDe(elegibles[0]) : 0
  let reemplazado = false
  if (s.size > 0) {
    for (const sel of consolidadoras.value) {
      if (!s.has(idLoc(sel))) continue
      const tipoSel = tipoDe(sel)
      if (tipoSel && tipoGrupo && tipoSel !== tipoGrupo) {
        s.clear()
        reemplazado = true
        break
      }
    }
  }
  ids.forEach(id => s.add(id))
  seleccionadas.value = s
  if (reemplazado) {
    avisarTipoEvento('Selección limitada: solo puede consolidar un tipo de evento a la vez')
  }
}

function todosSeleccionados(grupo: GrupoTipo): boolean {
  const elegibles = grupo.items.filter(l => esLocalidadPropia(l))
  const items = elegibles.length ? elegibles : grupo.items
  return items.length > 0 && items.every(l => seleccionadas.value.has(idLoc(l)))
}

function vistaPreviaConsolidacion() {
  if (seleccionadas.value.size === 0) return
  const lista = consolidadoras.value.filter(l => seleccionadas.value.has(idLoc(l)))
  // Rol 1/2: puede ver todo, pero solo consolidar sus propios registros.
  if (Number(auth.idRol) === 1 || Number(auth.idRol) === 2) {
    const propias = lista.filter(l => esLocalidadPropia(l))
    if (propias.length === 0) {
      avisarTipoEvento('Solo puede consolidar sus propios registros.')
      return
    }
  }
  const tipos = new Set(lista.map(tipoDe).filter(n => n > 0))
  if (tipos.size > 1) {
    avisarTipoEvento('Solo puede consolidar localidades del mismo tipo de evento')
    return
  }
  store.modoConsolidacion = true
  store.idsSeleccionados = new Set(seleccionadas.value)
  router.push({ name: 'edanmunicipal-consolidado-preview' })
}

/* ═══════════ MANUAL DE VERIFICACIÓN Y CONSOLIDACIÓN (modal libro) ═══════════ */

const mostrarManual = ref(false)

const manualPerfil = computed(() => {
  const from = String(auth.rol ?? '').trim()
  if (from) return from
  const map: Record<number, string> = {
    1: 'Superadministrador', 2: 'Admin', 3: 'VIDECI Regional', 5: 'VIDECI Departamental',
    6: 'UGR Municipio', 7: 'Responsable Local', 8: 'Alcalde', 9: 'VIDECI Departamental'
  }
  return map[Number(auth.idRol)] || 'Usuario'
})

type PerfilConsol = 'ugr' | 'municip' | 'nacional' | 'visor' | 'reporter'
const perfilConsol = computed<PerfilConsol>(() => {
  const id = Number(auth.idRol)
  if (id === 6) return 'ugr'
  if (id === 8) return 'municip'
  if (id === 1 || id === 2) return 'nacional'
  if (id === 7) return 'reporter'
  return 'visor'
})

const consolTuyoPorPerfil: Record<PerfilConsol, string[]> = {
  ugr: [
    'Eres el rol clave de esta pantalla: verificar, aprobar o rechazar cada EDAN Local y consolidar los aprobados.',
    'Aprueba solo después de corroborar en el lugar: fotografías con coordenadas, totales coherentes y impactos reales.',
    'Al rechazar, escribe una observación clara (mínimo 10 caracteres): es la guía con la que el Responsable Local corrige y reenvía.',
    'Consolida por tipo de evento y el mismo día que apruebas: así el Alcalde firma pronto el EDAN Municipal.'
  ],
  municip: [
    'Tu papel sigue en "EDAN Municipal": revisa el consolidado, aprovalo como Alcalde y firma el documento.',
    'Si detectas datos dudosos, coordina con la UGR antes de firmar: el consolidado tiene efecto de declaración jurada.',
    'Aquí puedes usar la pantalla como consulta: los chips de estado te muestran la carga de trabajo de tu UGR.'
  ],
  nacional: [
    'Ves el flujo completo de cualquier territorio (filtros de departamento, provincia y municipio libres).',
    'Puedes entrar al modo consolidación para supervisión. La aprobación/rechazo por tarjeta es de la UGR (rol 6); el rol 1 solo puede aprobar/rechazar registros propios.',
    'Úsala para auditoría: verifica que no haya localidades "Enviado UGR" acumuladas sin revisar en tu alcance.'
  ],
  visor: [
    'Tu rol (VIDECI Regional/Departamental u otros) tiene acceso de consulta con su alcance geográfico.',
    'El botón "Consolidar EDAN" está limitado: el sistema avisa "Solo la UGR puede consolidar EDANs, luego de verificar y revisar la información."',
    'Aun así es útil: los chips por estado y el banner de pendientes te dicen dónde se está atrasando la verificación municipal.'
  ],
  reporter: [
    'Tu lugar de trabajo es el EDAN Local (crear, corregir y enviar): aquí solo consultas el estado de tus localidades.',
    'Si una localidad aparece "Rechazado UGR": abre el detalle, corrige lo indicado en la observación y vuelve a enviar; entrará de nuevo a la cola de la UGR.',
    'Una vez "Consolidada", el dato ya es parte del EDAN Municipal: cualquier corrección posterior se gestiona hablando con la UGR.'
  ]
}

const manualPages = computed<ManualPagina[]>(() => [
  {
    kicker: 'Empecemos',
    title: 'Qué es esta pantalla y por qué importa',
    lead: 'Es el escritorio de la UGR: recibe los EDAN que se llenaron en cada localidad afectada, los VERIFICA en sitio, los aprueba y, recién entonces, los CONSOLIDA en un EDAN Municipal.',
    blocks: [
      {
        title: 'El ciclo de un EDAN',
        items: [
          'Borrador: el Responsable Local llena el formulario en el lugar afectado (declaración jurada).',
          'Enviado UGR: llega a tu cola; un banner cuenta cuántas esperan revisión.',
          'En revisión UGR: la abriste para verificar (queda registrado que estás trabajando en ella).',
          'Aprobado o Rechazado UGR: tu decisión; el rechazo exige observación.',
          'Consolidado: los aprobados se fusionan en un EDAN Municipal (código nuevo, efecto de declaración jurada municipal).'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Tres comunidades a lo largo del mismo río resultan inundadas. Cada una reporta su EDAN Local. La UGR visita, contrasta fotos y totales, aprueba las tres y las consolida: nace un único EDAN Municipal de "Inundación" listo para la firma del Alcalde y la verificación departamental.'
      },
      {
        title: 'Por qué tu verificación es la defensa del dato',
        kind: 'rule',
        text: 'El dato del lugar se declara bajo juramento, pero llega sin prueba física: la UGR es quien corrobora que sea VERDADERO antes de darle validez municipal. Aprobar sin verificar contamina el consolidado y las gestiones de ayuda.'
      }
    ],
    hint: 'Subtítulo superior: total de localidades · sin consolidar · consolidadas en tu alcance.',
    accent: '#7C3AED'
  },
  {
    kicker: 'Verificar',
    title: 'Qué corroborar antes de aprobar',
    lead: 'Checklist recomendado para cada EDAN Local. Ábrelo desde la tarjeta: el detalle completo muestra todas las secciones y las fotos.',
    blocks: [
      {
        title: 'En el terreno',
        items: [
          'Lugar y fecha/hora del evento: ¿coinciden con lo observado? (la fecha del evento NO es la fecha de llenado).',
          'Población y familias: ¿los totales cuadran con el listado nominal de la comunidad?',
          'Damnificado ≠ afectado: familias damnificadas son las que perdieron vivienda o medio de vida; revisa que no estén infladas.',
          'Impactos marcados: ¿cada sección marcada existe de verdad (puente cortado, escuela sin clases, pozo inutilizable)?',
          'Fotos: la tarjeta muestra el número de fotografías; dentro del EDAN verifica que tengan coordenadas y correspondan al daño reportado.'
        ]
      },
      {
        title: 'Consistencias típicas que debes cazar',
        kind: 'rule',
        items: [
          'Fallecidos/heridos declarados → deberían poder confirmarse con Salud (SEDES) o el centro de salud local.',
          'Viviendas con daño total → contraste con el conteo comunitario; una diferencia grande es señal de error o exageración.',
          'Servicios básicos "daño total" → confirma con la empresa proveedora o la Junta de agua.',
          'Necesidades infladas para "atraer ayuda" → el consolidado pasa a verificación departamental/VIDECI: el exceso se detecta después y desgasta la credibilidad municipal.'
        ]
      },
      {
        title: 'Ejemplo de verificación completa',
        kind: 'example',
        text: 'Comunidad "Rio Seco": EDAN con 45 afectados, 10 damnificados, 1 puente cortado. La UGR va, cuenta 45 personas en el listado, ve 10 familias con vivienda inhabitable, fotografía el puente con coordenadas y confirma el corte con el dirigente. Todo cuadra → APRUEBA.'
      }
    ],
    hint: 'Si algo NO cuadra: no apruebes a medias. Rechaza con observación específica o corrige con el Responsable.',
    accent: '#6D28D9'
  },
  {
    kicker: 'Estados',
    title: 'Los estados de una localidad (chips con contador)',
    lead: 'La barra de chips filtra por estado; cada color cuenta una historia del flujo:',
    blocks: [
      {
        title: 'Qué significa cada uno',
        items: [
          'Borrador (ámbar): el lugar aún está editando; todavía no es tu responsabilidad.',
          'Enviado UGR (gris): en tu cola esperando verificación; el banner rojo "N localidades requieren revisión" las cuenta.',
          'En revisión UGR (naranja): ya la abriste desde esta pantalla; el sistema lo registró automáticamente.',
          'Aprobado UGR (verde): verificada y apta para consolidar.',
          'Rechazado UGR (rojo): devuelta al lugar con observación obligatoria; se corrige y reenvía.',
          'Aprobado con ajuste (verde): aprobación con ajustes registrados desde el detalle.',
          'Consolidada: la etiqueta verde "Consolidada" y el enlace "Consolidada en EDAN #N" indican que ya vive en el consolidado; sale de la cola.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Chips: "Enviado UGR 4" y banner "4 localidades requieren revisión". Procesas una a una (quedan "En revisión"), apruebas 3 y rechazas 1. Mañana: chip "Aprobado UGR 3" → esas tres entran al modo consolidación.'
      }
    ],
    hint: 'El contador de cada chip es tu termómetro de carga de trabajo; "Limpiar" reordena todo el rango de fechas al año en curso.',
    accent: '#0E7490'
  },
  {
    kicker: 'Decidir',
    title: 'Aprobar y rechazar: cómo funciona',
    blocks: [
      {
        title: 'Aprobar',
        items: [
          'Botón "Aprobar" (verde) directo en la tarjeta: deja la localidad en "Aprobado UGR" sin pasos extra.',
          'Aparece para la UGR Municipio (rol 6) y, como excepción, para el rol 1 (admin) solo en registros propios; únicamente en localidades "Enviado UGR / En revisión UGR" aún no consolidadas.'
        ]
      },
      {
        title: 'Rechazar',
        items: [
          'Botón "Rechazar" (rojo) abre un modal: la observación es OBLIGATORIA con mínimo 10 caracteres (el contador te guía).',
          'Sin motivo, el servidor responde 422 y la acción no se realiza: el rechazo sin explicación no existe en el sistema.',
          'La observación queda registrada y la ve quien reportó la localidad: es su guía para corregir.',
          'Corregida y reenviada, la localidad vuelve a tu cola como "Enviado UGR". Rechazar NO elimina nada.'
        ]
      },
      {
        title: 'Ejemplo de buen rechazo',
        kind: 'example',
        text: 'Mal: "está mal". Bien: "La fecha del evento no coincide (reportan 02/06, el desborde fue 28/05). Falta sección de viviendas con 2 fotos de daño total. Corregir y reenviar."'
      }
    ],
    hint: 'Consejo: si dudas entre rechazar o aprobar "porque falta poco", rechaza: el rechazo corrige, el consolidado no perdona.',
    accent: '#B91C1C'
  },
  {
    kicker: 'Filtrar',
    title: 'Filtros y buscador: encuentra tu cola',
    blocks: [
      {
        title: 'Geografía según tu rol',
        items: [
          'UGR Municipio (6): tu municipio va fijado; solo ves tus localidades.',
          'VIDECI Departamental (9): departamento fijo + cascada provincia → municipio.',
          'Alcance nacional (Admin): cascada completa departamento → provincia → municipio.',
          'Los cambios consultan al servidor automáticamente (con una pequeña pausa anti-parpadeo).'
        ]
      },
      {
        title: 'Tipo, fechas y búsqueda',
        items: [
          '"Tipo Evento": deja a la vista solo el tipo que vas a consolidar.',
          '"Desde/Hasta": por fecha del EVENTO; por defecto 1 de enero del año en curso → hoy. "Limpiar" vuelve a ese rango.',
          'Buscador: nombre de la localidad, tipo de evento o municipio.',
          'El timeline agrupa por fecha de evento ("Hoy", "Ayer", fecha completa): el punto de cada tarjeta da el estado y la etiqueta de color es el tipo de evento (inundación azul, deslizamiento naranja, helada violeta…).'
        ]
      },
      {
        title: 'Ejemplo de preparación de consolidación',
        kind: 'example',
        text: 'Filtro Tipo Evento = "Inundación" + chip "Aprobado UGR": lo que ves es exactamente la materia prima del consolidado de mañana.'
      }
    ],
    accent: '#2563EB'
  },
  {
    kicker: 'Consolidar',
    title: 'Modo consolidación: mismo tipo de evento, SIEMPRE',
    lead: 'Regla central del sistema: un EDAN Municipal mezcla una o MÁS localidades, pero todas deben ser del MISMO tipo de evento.',
    blocks: [
      {
        title: 'Entrar',
        items: [
          'Botón "Consolidar EDAN" (arriba): se habilita solo si existe al menos una "Aprobado UGR" sin consolidar.',
          'Roles Admin (2), VIDECI (3, 4, 9) reciben el aviso: "Solo la UGR puede consolidar EDANs, luego de verificar y revisar la información."'
        ]
      },
      {
        title: 'Seleccionar',
        items: [
          'La pantalla cambia a modo selección: tarjetas agrupadas POR TIPO DE EVENTO, cada grupo con "Seleccionar todos".',
          'En cuanto marcas una localidad, las de OTRO tipo se bloquean visualmente (check gris): no puedes mezclarlas.',
          'Si intentas marcar una de otro tipo salta el aviso "Solo puede consolidar localidades del mismo tipo de evento".',
          '"Seleccionar todos" de un tipo distinto al ya seleccionado REEMPLAZA la selección (aviso: "Selección limitada: solo puede consolidar un tipo de evento a la vez").',
          'El banner superior dice "N seleccionados de M aprobadas" y ofrece "Vista previa EDAN" (desactivado con 0) o "Cancelar".'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Aprobadas: 2 inundaciones y 1 deslizamiento. Entras al modo, seleccionas las 2 inundaciones → el deslizamiento queda bloqueado. Vista previa → consolidar. Vuelves, re-entras al modo y consolidas el deslizamiento en su propio EDAN Municipal.'
      }
    ],
    hint: 'Una localidad rechazada o en borrador NO aparece en la selección: solo "Aprobado UGR" sin consolidar.',
    accent: '#7C3AED'
  },
  {
    kicker: 'Vista previa',
    title: 'La vista previa: el consolidado antes de nacer',
    lead: '"Vista previa EDAN" abre el documento consolidado completo con "#Previa": revísalo SIN prisa; es tu última oportunidad de detectar un error.',
    blocks: [
      {
        title: 'Qué verás',
        items: [
          '01 Datos generales: tipo de evento, tu ubicación, fechas del evento y de llenado, responsable y N° de localidades afectadas + tabla de las localidades incluidas.',
          '02 Totales: población afectada, familias afectadas y damnificadas = SUMA de todas las localidades.',
          'Secciones de impacto (03 en adelante): solo aparecen las marcadas; cada cifra es la sumatoria y los detalles conservan el origen.',
          'Panel expandible por localidad: responsable, fechas e impactos de cada una (saber QUIÉN dijo QUÉ).',
          'Respaldos fotográficos: visor a pantalla completa con flechas/Esc y COORDENADAS con precisión (± m) de cada foto.',
          'Sidebar "Resumen": localidades, población, familias, damnificadas y fecha del evento.',
          'Franja final: la DECLARACIÓN JURADA — la información es correcta y será verificada por las autoridades.'
        ]
      },
      {
        title: 'Ejemplo de revisión de sumas',
        kind: 'example',
        text: 'Loc A: 45 personas/10 familias · Loc B: 30/8 · Loc C: 25/7 → el consolidado debe mostrar 100 personas y 25 familias. Si no cuadra, algo se marcó mal en origen: sal con "Salir", revisa la localidad y vuelve.'
      }
    ],
    hint: 'Botón "Salir" te devuelve a la pantalla de localidades sin consolidar nada.',
    accent: '#0F766E'
  },
  {
    kicker: 'Confirmar',
    title: 'Confirmar consolidación: el acto que crea el EDAN Municipal',
    blocks: [
      {
        title: 'El paso a paso',
        items: [
          '"Confirmar consolidación" (verde): deshabilitado si la selección no tiene un tipo de evento válido.',
          'Se abre un modal resumen: "Se consolidará un EDAN municipal con N localidades del evento X" → "Confirmar".',
          'El sistema envía los identificadores de las localidades seleccionadas al servidor (POST de consolidación) y crea el EDAN Municipal.',
          'Al terminar, la web te lleva sola a "EDAN Municipal": allí ves el consolidado (#ID), su detalle, documentos y firma.'
        ]
      },
      {
        title: 'Cómo se genera el código EDAN',
        kind: 'rule',
        items: [
          'En la vista previa el código aparece como "Pendiente de asignación": el servidor lo genera SOLO al confirmar la consolidación.',
          'Formato: CÓDIGO MUNICIPIO (6 dígitos) / AÑO / CONSECUATIVO (3 dígitos). Ej.: "070101/2026/003" = municipio 070101, año 2026, tercer EDAN municipal consolidado del año.',
          'El consecutivo es por municipio y año: cada municipio lleva su propia serie (001, 002, 003…) y el contador se reinicia con el año.',
          'El código es único e inmutable: identifica al consolidado en reportes, documentos y firma; al anularse el consolidado, el consecutivo no se reutiliza.',
          'Si el consolidado habilita un expediente RIDA, este toma el mismo código con sufijo "-R": "070101/2026/003-R".'
        ]
      },
      {
        title: 'Ejemplo de código en la práctica',
        kind: 'example',
        text: 'Hoy consolidaste las inundaciones de marzo → nació "070101/2026/003". La próxima consolidación del municipio, aunque sea de otro evento (mismo municipio, mismo año), recibirá "070101/2026/004": el número solo dice orden de emisión, no el tipo de evento.'
      },
      {
        title: 'Qué pasa con las localidades',
        items: [
          'Cada tarjeta de localidad queda etiquetada "Consolidada" con enlace "Consolidada en EDAN #N".',
          'Su historial NO se borra: el EDAN Local sigue existiendo como origen auditado del municipal.',
          'Salen de la cola de consolidación hasta que algo las devuelva (p. ej. anulación administrativa por niveles superiores).'
        ]
      },
      {
        title: 'Efecto jurídico',
        kind: 'rule',
        text: 'El EDAN Municipal es el documento oficial del municipio para la atención del evento: consolida bajo declaración jurada la información verificada por la UGR. Sustenta solicitudes de PECOSA, ayuda humanitaria y declaratorias de emergencia cuando el alcance lo requiere.'
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Confirmas 3 localidades inundadas → nace EDAN Municipal #42 "Inundación Río Grande". Desde su detalle, el Alcalde revisa, aprueba y firma; la UGR Departamental lo verifica en su nivel; el expediente ya puede pedir kits y maquinaria.'
      }
    ],
    hint: 'Si el servidor responde un error (localidad ya no aprobada, sesión caducada), el mensaje aparece en pantalla: corrige y reintenta.',
    accent: '#B45309'
  },
  {
    kicker: 'Tu rol',
    title: 'Qué te corresponde',
    lead: `Perfil detectado: ${manualPerfil.value}.`,
    blocks: [{ title: 'Según tu rol en esta pantalla', items: consolTuyoPorPerfil[perfilConsol.value] }],
    hint: 'La regla transversal: verificar antes de aprobar, aprobar antes de consolidar, y nunca mezclar tipos de evento.',
    accent: '#475569'
  },
  {
    kicker: 'Cierre',
    title: 'Buenas prácticas y casos límite',
    blocks: [
      {
        title: 'Rutina recomendada de la UGR',
        items: [
          'Revisa la cola a diario: "Enviado UGR" acumulado = ayuda retrasada para esas familias.',
          'Verifica con checklist (fotos con coordenadas + totales + impactos) antes de cada aprobación.',
          'Consolida el mismo día que apruebas: grupos de localidades del mismo evento que esperan son riesgo de olvido.',
          'Al cerrar la jornada, deja el filtro en "En revisión UGR": ahí está lo que empezaste y no terminaste.',
          'Después de consolidar, avisa al Alcalde para la firma: el consolidado espera aprobación municipal para tener pleno efecto.'
        ]
      },
      {
        title: 'Casos límite',
        kind: 'rule',
        items: [
          'Una sola localidad aprobada: se puede consolidar "una o más" — un consolidado de una localidad es válido.',
          'Evento con dos nombres ("Inundación" y "Inundación urbana" son tipos distintos): aunque suenen parecidos, el sistema los separa; unifica el catálogo primero si es un mismo desastre.',
          'Rechazo en cascada: si el lugar reenvía y vuelve a tener errores, rechaza otra vez con observación cada vez más específica.',
          'Localidad enviada en doble: verifica, aprueba solo la correcta y rechaza la duplicada para que no sume dos veces en el consolidado.'
        ]
      },
      {
        title: 'Ejemplo final',
        kind: 'example',
        text: 'Semana difícil: 6 enviadas, apruebas 4 tras visita, rechazas 2 con observación clara, consolidas 2 inundaciones y 2 deslizamientos (2 consolidados, nunca los 4 juntos), avisas al Alcalde y dejas por escrito a las 2 rechazadas qué falta. El municipio avanza sin comprometer la verdad de los datos.'
      }
    ],
    hint: 'Para el después del consolidado (firma, documentos, mapa de calor), explora las pantallas de "EDAN Municipal".',
    accent: '#15803D',
    end: true
  }
])

/* ═══════════ /MANUAL ═══════════ */
</script>

<style scoped>
.consolidar-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}

/* ═══════ HEADER ═══════ */

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}
.head-actions { display: flex; align-items: flex-start; gap: 10px; }
/* Botón Manual: mismo color de acento que el modal del manual de consolidación (#7C3AED) */
.eh-btn-manual { --manual-accent: #7C3AED; }
.page-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin: 0 0 2px; }
.page-subtitle { font-size: 12.5px; color: var(--gray-500); margin: 0; }
.btn-head { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
.btn-no-permiso { opacity: 0.55; cursor: not-allowed; }

/* ═══════ FILTROS ═══════ */

.filtros-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius);
  padding: 4px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}

.filtro-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: none;
  border-radius: calc(var(--radius) - 3px);
  background: transparent;
  color: var(--gray-500);
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition);
  white-space: nowrap;
}

.filtro-item:hover { color: var(--gray-700); background: var(--gray-50); }

.filtro-item.active {
  background: var(--gray-800);
  color: #fff;
}

.filtro-count {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--gray-200);
  color: var(--gray-600);
}

.filtro-item.active .filtro-count { background: rgba(255, 255, 255, 0.18); color: #fff; }

/* ═══════ FILTROS CARD (GEOGRAFÍA / TIPO / FECHAS) ═══════ */

.filtros-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  padding: 14px 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-sm);
}

.filtros-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.filtro-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 150px;
  flex: 1;
}

.filtro-group label {
  font-size: 11px;
  font-weight: 600;
  color: var(--gray-500);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.filtro-group .input {
  padding: 8px 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  font-size: 13px;
  background: var(--white);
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
.filtros-actions {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  padding-bottom: 2px;
}

@media (max-width: 768px) {
  .filtros-row { flex-direction: column; }
  .filtro-group { min-width: 100%; }
}

/* ═══════ TOOLBAR ═══════ */

.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 480px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  padding: 0 12px;
  transition: var(--transition);
}

.search-box:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary-100);
}

.search-input {
  border: none;
  outline: none;
  padding: 9px 0;
  font-family: inherit;
  font-size: 13px;
  background: transparent;
  color: var(--gray-800);
  flex: 1;
}

.search-clear {
  border: none;
  background: transparent;
  color: var(--gray-400);
  cursor: pointer;
  padding: 3px;
  display: flex;
}
.search-clear:hover { color: var(--gray-600); }

.result-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-400);
}

/* ═══════ AVISO REVISIÓN ═══════ */

.cp-alert {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 14px 16px; margin-bottom: 16px;
  background: rgba(255, 247, 237, 0.9);
  border: 1px solid rgba(234, 88, 12, 0.35);
  border-left: 4px solid #ea580c;
  border-radius: 10px;
  color: var(--gray-800);
}
.cp-alert-icon {
  flex-shrink: 0; width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: #ea580c; border-radius: 9px; color: #fff;
}
.cp-alert-body { flex: 1; min-width: 0; }
.cp-alert-title { font-size: 13.5px; font-weight: 700; color: #7c2d12; display: block; margin-bottom: 3px; }
.cp-alert-text { font-size: 12.5px; color: #57534e; margin: 0; line-height: 1.5; }

/* ═══════ BANNER CONSOLIDACIÓN ═══════ */

.cp-consol-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 12px 16px; background: var(--primary-50); border: 1px solid var(--primary-200);
  border-radius: var(--radius-md); margin-bottom: 16px;
}
.cb-info { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--primary-dark); }
.cb-info svg { color: var(--primary); flex-shrink: 0; }
.cb-actions { display: flex; gap: 8px; }

/* ═══════ TOAST ═══════ */

.cp-toast {
  display: flex; align-items: center; gap: 8px; padding: 10px 14px;
  border-radius: var(--radius-md); margin-bottom: 16px; font-size: 13px;
}
.cp-toast.ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
.cp-toast.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
.cp-toast svg { flex-shrink: 0; }
.toast-close {
  margin-left: auto; border: none; background: transparent; cursor: pointer;
  color: inherit; opacity: 0.6; transition: opacity 0.15s;
}
.toast-close:hover { opacity: 1; }

/* ═══════ CARGA / VACÍO ═══════ */

.cp-loading { display: flex; justify-content: center; padding: 60px 0; }
.cp-empty { text-align: center; padding: 60px 16px; background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg); }
.cp-empty-error { border-color: #fecaca; }
.cp-empty-title { font-size: 15px; font-weight: 600; color: var(--gray-700); margin-top: 12px; }
.cp-empty-error .cp-empty-title { color: #b91c1c; }
.cp-empty-text { font-size: 13px; color: var(--gray-400); margin-top: 4px; }
.cp-retry { margin-top: 14px; }

/* ═══════ TIMELINE ═══════ */

.cp-timeline { display: flex; flex-direction: column; gap: 24px; padding-bottom: 24px; }
.tl-group { display: flex; flex-direction: column; gap: 8px; }
.tl-label {
  font-size: 12px; font-weight: 700; color: var(--gray-500);
  text-transform: uppercase; letter-spacing: 0.05em;
  padding-left: 4px; display: flex; align-items: center; gap: 6px;
}
.tl-label svg { opacity: 0.6; }
.tl-label-consol { text-transform: none; letter-spacing: 0; font-size: 13px; color: var(--gray-700); border-left: 3px solid var(--ev-color, var(--gray-300)); padding-left: 8px; }
.tl-label-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 20px; height: 20px; padding: 0 6px;
  background: var(--gray-100); border-radius: 10px;
  font-size: 11px; font-weight: 700; color: var(--gray-600);
}
.tl-label-btn {
  margin-left: auto; font-size: 12px; font-weight: 500; color: var(--primary);
  background: none; border: none; cursor: pointer; padding: 2px 6px;
  border-radius: var(--radius-sm); transition: var(--transition);
}
.tl-label-btn:hover { background: var(--primary-50); }

/* Card */
.tl-card {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 14px 16px; background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  cursor: pointer; transition: box-shadow 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}
.tl-card:hover {
  box-shadow: var(--shadow-md); transform: translateY(-1px);
}
.tl-card:active { transform: translateY(0); box-shadow: var(--shadow-sm); }

.tl-card-selectable { cursor: pointer; }
.tl-card-selected { border-color: var(--primary); background: var(--primary-50); }
.tl-card-selected:hover { border-color: var(--primary); }

.tl-card-disabled { opacity: 0.55; cursor: not-allowed; }
.tl-card-disabled:hover { transform: none; box-shadow: none; }
.tl-card-disabled.tl-card-selected { border-color: var(--gray-200); background: var(--white); }
/* Bloqueada por tipo de evento distinto al seleccionado (modo consolidación). */
.tl-card-bloqueada { opacity: 0.45; cursor: not-allowed; }
.tl-card-bloqueada:hover { transform: none; box-shadow: none; }
.tl-card-bloqueada .tl-checkbox { cursor: not-allowed; }

/* Card pendiente de revisión (enviado UGR / en revisión UGR) */
.tl-card-pending {
  box-shadow: 0 1px 3px rgba(217, 119, 6, 0.1);
}
.tl-card-pending:hover {
  box-shadow: 0 4px 12px rgba(217, 119, 6, 0.18);
  transform: translateY(-2px);
}
.tl-card-pending .tl-badge {
  animation: badge-pulse 2s ease-in-out infinite;
}
@keyframes badge-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.tl-dot {
  width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; margin-top: 4px;
  box-shadow: 0 0 0 2px rgba(255,255,255,0.8);
}

.tl-checkbox {
  width: 18px; height: 18px; accent-color: var(--primary); flex-shrink: 0; cursor: pointer; margin-top: 2px;
}

.tl-body { flex: 1; min-width: 0; }
.tl-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.tl-ident { display: flex; align-items: center; gap: 6px; }
.tl-id { font-size: 12px; font-weight: 700; color: var(--gray-500); }
.tl-tag {
  display: inline-flex; align-items: center; padding: 2px 8px;
  background: var(--gray-100); border-radius: 6px;
  font-size: 11px; font-weight: 600; color: var(--gray-600);
}
.tl-badge-evento {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 2px 9px; border-radius: 999px; border: 1px solid;
  font-size: 11px; font-weight: 700; line-height: 1.4;
  white-space: nowrap; flex-shrink: 0; max-width: 220px;
  overflow: hidden; text-overflow: ellipsis;
}
.tl-badge-evento::before {
  content: ''; width: 6px; height: 6px; border-radius: 50%;
  background: currentColor; opacity: 0.85; flex-shrink: 0;
}
.tl-nombre { font-size: 14px; font-weight: 600; color: var(--gray-900); margin: 4px 0 0; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.tl-codigo-inline { font-size: 13px; font-weight: 600; color: var(--gray-800); }

.tl-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px; border-radius: 10px;
  font-size: 11px; font-weight: 700; letter-spacing: 0.02em; flex-shrink: 0;
}

.tl-badges { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

.tl-badge-consolidada {
  background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0;
}
.tl-badge-consolidada svg { flex-shrink: 0; }
.tl-badge-fm {
  background: #fff7ed; color: #c2410c; border: 1px solid #fdba74;
  font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 999px;
}
.btn-editar-fm { background: transparent; color: #94a3b8; border: 1px dashed #cbd5e1; font-size: 11px; padding: 4px 10px; }
.btn-editar-fm:hover { color: #475569; border-color: #94a3b8; background: #f8fafc; }
.fm-label { font-size: 12px; color: #475569; font-weight: 600; margin-top: 6px; display:block; }
.fm-input { width: 100%; margin-top: 4px; }
.fm-grid { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 10px; margin-top: 6px; }
@media (max-width: 640px) { .fm-grid { grid-template-columns: 1fr; } }

.tl-meta {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  margin-top: 4px; font-size: 12px; color: var(--gray-500);
}
.tl-meta-item { display: inline-flex; align-items: center; gap: 4px; }
.tl-meta-item svg { opacity: 0.7; flex-shrink: 0; }
.tl-meta-sep { color: var(--gray-300); }

.tl-stats {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  margin-top: 6px; font-size: 12px; color: var(--gray-600);
}
.tl-stat { display: inline-flex; align-items: center; gap: 4px; }
.tl-stat svg { opacity: 0.6; flex-shrink: 0; }
.tl-stat-warn { color: var(--amber-600); }

.tl-impactos {
  display: flex; gap: 4px; flex-wrap: wrap; margin-top: 6px;
}
.imp-tag {
  display: inline-flex; align-items: center; padding: 2px 7px;
  background: var(--gray-100); border-radius: 6px;
  font-size: 11px; font-weight: 500; color: var(--gray-600);
}

.tl-foot {
  display: flex; align-items: center; gap: 8px;
  margin-top: 8px; flex-wrap: wrap;
}
.tl-edan { font-size: 11px; font-weight: 600; color: var(--primary); }
.tl-nota { font-size: 11px; color: var(--gray-400); margin: 0; }
.tl-nota-alert {
  display: inline-flex; align-items: center; gap: 4px;
  color: #92400E; font-weight: 600;
}
.tl-nota-alert svg { color: #D97706; flex-shrink: 0; }

.tl-acciones { display: flex; gap: 6px; margin-left: auto; }
.btn-acc {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 5px 10px; font-size: 12px; font-weight: 600; font-family: inherit;
  border-radius: var(--radius-sm); cursor: pointer; border: none; transition: var(--transition);
}
.btn-rechazar { background: #fef2f2; color: #dc2626; }
.btn-rechazar:hover { background: #fee2e2; }
/* Modal de rechazo: motivo obligatorio (observacion_estado) */
.rechazo-overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
.rechazo-modal { background: #fff; border-radius: 12px; box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25); padding: 18px 20px; width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 8px; }
.fm-modal { max-width: 760px; }
.fm-state { padding: 14px 0; color: #64748B; font-size: 13px; }
.fm-state-error { color: #b91c1c; }
.fm-edicion { border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; margin-top: 8px; background: #F8FAFC; }
.fm-meta { display: flex; flex-wrap: wrap; gap: 10px 18px; font-size: 12px; color: #334155; margin-bottom: 10px; }
.fm-cambios { border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden; background: #fff; }
.fm-cambios-head, .fm-cambio-row { display: grid; grid-template-columns: minmax(160px,1.4fr) minmax(120px,1fr) minmax(120px,1fr); gap: 10px; padding: 8px 10px; font-size: 12px; }
.fm-cambios-head { background: #F1F5F9; font-weight: 700; color: #334155; }
.fm-cambio-row { border-top: 1px solid #EEF2F7; color: #0f172a; align-items: start; }
.fm-ruta { font-weight: 600; word-break: break-word; }
.fm-antes { color: #b91c1c; white-space: pre-wrap; word-break: break-word; }
.fm-despues { color: #166534; white-space: pre-wrap; word-break: break-word; }
.fm-campos { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.fm-campos-label { font-size: 12px; color: #475569; font-weight: 600; margin-right: 4px; }
.fm-chip { font-size: 11px; background: #EEF2FF; color: #3730A3; border: 1px solid #C7D2FE; padding: 2px 8px; border-radius: 999px; }
.fm-muted { font-size: 12px; color: #64748B; }
.tl-badge-fm-btn { cursor: pointer; border: 1px solid #F59E0B; }
.tl-badge-fm-btn:hover { filter: brightness(0.97); transform: translateY(-1px); }
.rechazo-titulo { font-size: 15px; font-weight: 800; color: #1E293B; margin: 0; }
.rechazo-nota { font-size: 12.5px; color: #64748B; line-height: 1.5; margin: 0; }
.rechazo-textarea { width: 100%; min-height: 88px; resize: vertical; font-size: 13px; font-family: inherit; padding: 8px 10px; border: 1px solid #E2E8F0; border-radius: 8px; box-sizing: border-box; }
.rechazo-hint { font-size: 11px; color: #B91C1C; margin: 0; }
.rechazo-acciones { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
.btn-aprobar { background: #ecfdf5; color: #059669; }
.btn-aprobar:hover { background: #d1fae5; }
.btn-acc:disabled { opacity: 0.5; cursor: not-allowed; }

.tl-chevron { color: var(--gray-300); flex-shrink: 0; transition: color 0.15s, transform 0.15s; margin-top: 4px; }
.tl-card:hover .tl-chevron { color: var(--primary); transform: translateX(2px); }
</style>
