<template>
  <div class="rida-page">
    <template v-if="!modoAyuda">
    <!-- ═══════ CABECERA DEL RIDA ═══════ -->
    <section class="rida-hero">
      <div class="hero-top">
        <div class="hero-texto">
          <h1 class="hero-title">{{ modoAyuda ? 'Ayuda humanitaria detalle' : `RIDA #${id}` }}</h1>
          <p class="hero-sub" v-if="evento">
            <span v-if="codigoRida" class="hero-chip">RIDA {{ codigoRida }}</span>
            <span v-if="evento.codigoEdan" class="hero-chip hero-chip-edan">EDAN {{ evento.codigoEdan }}</span>
          </p>
          <div v-if="!modoAyuda && evento" class="hero-totales">
            <span class="hero-totales-item"><strong>{{ totalLocalidadesEvento }}</strong> localidades</span>
            <span class="hero-totales-sep">·</span>
            <span class="hero-totales-item"><strong>{{ totalFamiliasEvento }}</strong> familias</span>
            <span class="hero-totales-sep">·</span>
            <span class="hero-totales-item"><strong>{{ totalIntegrantesEvento }}</strong> integrantes</span>
            <span class="hero-totales-sep">·</span>
            <span class="hero-totales-item"><strong>{{ totalNecesidadesEvento }}</strong> necesidades</span>
          </div>
        </div>

        <div v-if="!modoAyuda && evento" class="hero-acciones">
          <button
            type="button"
            class="btn btn-solicitudes hero-exportar"
            :disabled="exportarCargando"
            title="Reporte consolidado del evento desde la API: datos del RIDA, resumen, grupos etarios, capacidades y necesidades"
            @click="abrirExportarRida"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            {{ exportarCargando ? 'Generando…' : 'Exportar RIDA' }}
          </button>
          <button type="button" class="btn btn-sm evt-btn-manual" @click="mostrarManualEvento = true" title="Ver manual del RIDA (ficha del evento)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
            Manual
          </button>
        </div>
      </div>

      <!-- ═══════ METADATOS DEL EVENTO ═══════ -->
      <dl class="hero-meta" v-if="evento && !modoAyuda">
        <div class="hero-meta-item">
          <dt>Tipo de evento</dt>
          <dd>{{ evento.tipoEvento?.nombre || '—' }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Fecha del evento</dt>
          <dd>{{ fecha(evento.fechaEvento) }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Hora</dt>
          <dd>{{ horaCorta(evento.horaEvento) }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Ubicación</dt>
          <dd>{{ ubicacion || '—' }}</dd>
        </div>
        <div class="hero-meta-item">
          <dt>Habilitado</dt>
          <dd>{{ fecha(evento.fechaHabilitacion) }}</dd>
        </div>
      </dl>
      <!-- FASES DE ATENCION -->
      <nav v-if="!modoAyuda" class="rida-fases" aria-label="Fases de atencion del RIDA">
        <span class="rida-fases-label">Crear solicitud a:</span>
        <button
          v-for="f in fases"
          :key="f.id"
          type="button"
          class="rida-fase"
          :class="{ active: fase === f.id, completada: f.id === 'ayuda-humanitaria' && solicitudAyudaExiste }"
          :aria-pressed="fase === f.id"
          @click="onClickFase(f.id)"
        >
          <span class="fase-dot" :class="`fase-dot--${faseEstados[f.id]?.dot || 'none'}`" :title="DOT_TITULO[faseEstados[f.id]?.dot || 'none']"></span>
          {{ f.label }}
          <span v-if="(faseEstados[f.id]?.count ?? 0) > 0" class="fase-count">{{ faseEstados[f.id].count }}</span>
        </button>
      </nav>
    </section>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>
    <div v-if="exportarError" class="rida-alert">{{ exportarError }}</div>

    <div v-if="evento?.anulado" class="rida-bloqueo rida-bloqueo-danger">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
      <div>
        <strong>RIDA anulado</strong>
        <p v-if="evento.motivoAnulacion">Motivo: {{ evento.motivoAnulacion }}</p>
        <p v-else>Este RIDA fue anulado y ya no admite registros.</p>
      </div>
    </div>

    <!-- DOCUMENTOS -->
    <section v-if="evento" class="rida-docs-franja">
      <div class="rida-docs-franja-head">
        <div class="rida-docs-franja-titulos">
          <h2>Documentación del EDAN y RIDA para verificación y respaldo</h2>
        </div>
        <div class="rida-docs-franja-actions">
          <button type="button" class="btn btn-primary btn-sm" @click="abrirSubirRepoDoc">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right:4px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Agregar documento
          </button>
          <span class="rida-count-badge">{{ documentos.length }}</span>
        </div>
      </div>
      <div v-if="docsCargando" class="rida-docs-cargando">
        <div class="loading-spinner" style="width:24px;height:24px"></div>
        <span>Cargando documentos…</span>
      </div>
      <div v-else-if="docsError" class="rida-alert">{{ docsError }}</div>
      <div v-else-if="!documentos.length" class="rida-docs-vacia">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <p>Este evento todavía no tiene documentos en el repositorio.</p>
        <p class="rida-docs-vacia-sub">Aquí aparecerán en un carrusel horizontal.</p>
      </div>
      <div v-else class="rida-docs-scroll">
        <article v-for="d in documentos" :key="docId(d)" class="rida-doc-card">
          <div class="rida-doc-top">
            <span class="rida-doc-nombre" :title="docNombre(d)">{{ docNombre(d) }}</span>
            <span class="rida-doc-origen" :class="docOrigen(d) === 'rida' ? 'es-rida' : 'es-edan'" :title="docOrigen(d) === 'rida' ? 'Documento subido en un formulario del RIDA' : 'Documento del EDAN'">
              {{ docOrigen(d) === 'rida' ? 'RIDA' : 'EDAN' }}
            </span>
          </div>
          <span class="rida-doc-tipo" :title="docTipoNombre(d)">{{ docTipoNombre(d) }}</span>
          <div class="rida-doc-row">
            <span v-if="docMeta(d)" class="rida-doc-meta" :title="docMeta(d)">{{ docMeta(d) }}</span>
            <span class="rida-doc-firma" :class="docFirmaBadge(d).clase" :title="docFirmaBadge(d).tooltip">
              <svg v-if="docFirmaBadge(d).clase === 'sig-ok'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
              <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <em>{{ docFirmaBadge(d).label }}</em>
            </span>
          </div>
          <div class="rida-doc-actions">
            <button type="button" class="btn btn-sm btn-primary rida-doc-btn" :disabled="docsAbriendo === docId(d)" title="Ver documento" @click="abrirDocumento(d)">
              <svg v-if="docsAbriendo === docId(d)" class="rida-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
              <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>Ver documento</span>
            </button>
            <div class="rida-doc-iconos">
              <button v-if="docFirmaBadge(d).clase === 'sig-ok'" type="button" class="rida-doc-action btn-firma" title="Ver firmas" @click="verFirma(d)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button type="button" class="rida-doc-action btn-descargar" title="Descargar" @click="descargarDocumento(d)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <FotogramaEvidencia
      v-if="evento"
      :fotos="fotos"
      :cargando="fotosCargando"
      :error="fotosError"
      titulo="Fotograma del evento"
      subtitulo="Evidencia fotografica capturada en el EDAN del municipio."
    />
    </template>


    <template v-else>
      <!-- ====== EXPEDIENTE AYUDA HUMANITARIA (vista guiada) ====== -->
      <section class="ahx-hero">
        <div class="ahx-hero-top">
          <div>
            <p class="ahx-kicker">Expediente de ayuda humanitaria</p>
            <h1 class="ahx-title">
              <span class="ahx-title-main">Solicitud #{{ idSolicitudAyuda || '—' }}</span>
              <span v-if="codigoRida" class="ahx-title-rida">RIDA {{ codigoRida }}</span>
            </h1>
            <p class="ahx-sub">
              <span class="ahx-sub-place">{{ ubicacion || '—' }}</span>
            </p>
            <div class="ahx-totales">
              <span class="ahx-totales-item"><strong>{{ totalLocalidadesEvento }}</strong> localidades</span>
              <span class="ahx-totales-sep">·</span>
              <span class="ahx-totales-item"><strong>{{ totalFamiliasEvento }}</strong> familias</span>
              <span class="ahx-totales-sep">·</span>
              <span class="ahx-totales-item"><strong>{{ totalIntegrantesEvento }}</strong> integrantes</span>
              <span class="ahx-totales-sep">·</span>
              <span class="ahx-totales-item"><strong>{{ totalNecesidadesEvento }}</strong> necesidades</span>
            </div>
          </div>
          <div class="ahx-hero-actions">
            <span class="ahx-estado" :class="'is-' + estadoAyudaTono">{{ estadoAyudaNombre }}</span>
            <button type="button" class="btn btn-sm ahx-btn-manual" @click="irAlManual">Manual del expediente</button>
            <button type="button" class="btn btn-primary btn-sm" :disabled="evento?.anulado" @click="abrirSubirRepoDoc">Agregar documento</button>
            <button type="button" class="btn btn-ghost btn-sm" @click="cargarExpedienteAyuda(); cargarEtapaSolicitudAyuda(); timelineKey++">Actualizar</button>
          </div>
        </div>

        <div class="ahx-meta">
          <div class="ahx-meta-item"><span class="ahx-meta-k">Tipo de evento</span><span class="ahx-meta-v">{{ evento?.tipoEvento?.nombre || expedienteAyuda?.tipoEvento || '—' }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Fecha del evento</span><span class="ahx-meta-v">{{ evento ? fecha(evento.fechaEvento) : '—' }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Hora</span><span class="ahx-meta-v">{{ evento?.horaEvento ? horaCorta(evento.horaEvento) : '—' }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Fecha solicitud</span><span class="ahx-meta-v">{{ expedienteAyuda?.fechaSolicitud ? fmtFechaCorta(expedienteAyuda.fechaSolicitud) : '—' }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Días en estado</span><span class="ahx-meta-v">{{ expedienteAyuda?.diasEnEstado ?? '—' }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Nivel actual</span><span class="ahx-meta-v">{{ pasoAyudaIndex + 1 }} de {{ pasosAyuda.length }} · {{ pasosAyuda[pasoAyudaIndex]?.label }}</span></div>
        </div>

        <div class="ahx-cta ahx-cta-timeline" id="ahx-hero-timeline">
          <div v-if="idSolicitudAyuda" class="ahx-inline-timeline ahx-inline-timeline-hero">
            <div v-if="expedienteAyuda && !(expedienteAyuda.motorIniciado ?? expedienteAyuda.motor_iniciado ?? expedienteAyuda.tieneMotor ?? expedienteAyuda.tiene_motor)" class="ahx-note ahx-note-warn" style="margin-bottom:.75rem;">
              <strong>El motor de aprobación aún no está iniciado.</strong> Inicia la aprobación aquí para habilitar el flujo.
            </div>
            <AprobacionAyudaTimeline :key="`timeline-${timelineKey}`" :id-solicitud="idSolicitudAyuda" :acciones-externas="nivelesExternosAyuda" @actualizado="actualizarDesdeMotor" />
          </div>
        </div>
      </section>

      <details class="ahx-context-details">
        <summary class="ahx-context-summary">
          <div class="ahx-context-summary-left">
            <span class="ahx-context-chevron" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
            <div class="ahx-context-summary-text">
              <span class="ahx-context-title">Documentos y evidencia del evento</span>
              <span class="ahx-context-hint"><span class="ahx-hint-closed">Clic para expandir</span><span class="ahx-hint-open">Clic para contraer</span></span>
            </div>
          </div>
          <div class="ahx-context-summary-right">
            <span class="ahx-context-pill">{{ documentos.length }} documento(s)</span>
          </div>
        </summary>
        <div class="ahx-context-body">
          <!-- Documentos del evento -->
          <section v-if="evento" class="rida-docs-franja" style="margin-top:0">
            <div class="rida-docs-franja-head">
              <div class="rida-docs-franja-titulos">
                <h2>Documentación de respaldo para la solicitud</h2>
              </div>
              <div class="rida-docs-franja-actions">
                <button type="button" class="btn btn-primary btn-sm" @click="abrirSubirRepoDoc">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right:4px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  Agregar documento
                </button>
                <span class="rida-count-badge">{{ documentos.length }}</span>
              </div>
            </div>
            <div v-if="docsCargando" class="rida-docs-cargando">
              <div class="loading-spinner" style="width:24px;height:24px"></div>
              <span>Cargando documentos…</span>
            </div>
            <div v-else-if="docsError" class="rida-alert">{{ docsError }}</div>
            <div v-else-if="!documentos.length" class="rida-docs-vacia">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <p>Este evento todavía no tiene documentos en el repositorio.</p>
              <p class="rida-docs-vacia-sub">Aquí aparecerán en un carrusel horizontal.</p>
            </div>
            <div v-else class="rida-docs-scroll">
              <article v-for="d in documentos" :key="docId(d)" class="rida-doc-card">
                <div class="rida-doc-top">
                  <span class="rida-doc-nombre" :title="docNombre(d)">{{ docNombre(d) }}</span>
                  <span class="rida-doc-origen" :class="docOrigen(d) === 'rida' ? 'es-rida' : 'es-edan'" :title="docOrigen(d) === 'rida' ? 'Documento subido en un formulario del RIDA' : 'Documento del EDAN'">
                    {{ docOrigen(d) === 'rida' ? 'RIDA' : 'EDAN' }}
                  </span>
                </div>
                <span class="rida-doc-tipo" :title="docTipoNombre(d)">{{ docTipoNombre(d) }}</span>
                <div class="rida-doc-row">
                  <span v-if="docMeta(d)" class="rida-doc-meta" :title="docMeta(d)">{{ docMeta(d) }}</span>
                  <span class="rida-doc-firma" :class="docFirmaBadge(d).clase" :title="docFirmaBadge(d).tooltip">
                    <svg v-if="docFirmaBadge(d).clase === 'sig-ok'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                    <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    <em>{{ docFirmaBadge(d).label }}</em>
                  </span>
                </div>
                <div class="rida-doc-actions">
                  <button type="button" class="btn btn-sm btn-primary rida-doc-btn" :disabled="docsAbriendo === docId(d)" title="Ver documento" @click="abrirDocumento(d)">
                    <svg v-if="docsAbriendo === docId(d)" class="rida-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
                    <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    <span>{{ docsAbriendo === docId(d) ? 'Abriendo…' : 'Ver documento' }}</span>
                  </button>
                  <div class="rida-doc-iconos">
                    <button v-if="docFirmaBadge(d).clase === 'sig-ok'" type="button" class="rida-doc-action btn-firma" title="Ver firmas" @click="verFirma(d)">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                    <button v-if="docOrigen(d) === 'rida' && esDocumentoMio(d)" type="button" class="rida-doc-action" title="Reemplazar (subir nueva versión)" @click="abrirReemplazarRepoDoc(d)">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>
                    </button>
                    <button v-if="docOrigen(d) === 'rida' && esDocumentoMio(d)" type="button" class="rida-doc-action btn-eliminar" title="Eliminar documento" @click="eliminarRepoDoc(d)">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                    </button>
                    <button type="button" class="rida-doc-action btn-descargar" title="Descargar" @click="descargarDocumento(d)">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </section>

          <div class="ahx-context-divider"></div>

          <div class="ahx-fotograma-wrap">
            <FotogramaEvidencia
              v-if="evento"
              :fotos="fotos"
              :cargando="fotosCargando"
              :error="fotosError"
              titulo="Fotograma del evento"
              subtitulo="Evidencia fotografica capturada en el EDAN del municipio."
            />
          </div>
        </div>
      </details>

      <div class="ahx-layout">
        <div class="ahx-main">
          <section class="ahx-card">
            <div class="ahx-card-head">
              <div>
                <h2 class="ahx-card-title">Flujo de gestión</h2>
                <p class="ahx-card-sub">Pasos operativos del expediente. Selecciona un paso para ver su detalle.</p>
              </div>
            </div>

            <div class="ahx-flow-top" id="ahx-timeline-top">
              <div class="ahx-flow-steps" style="grid-column:1 / -1;">
                <p class="ahx-steps-label">Pasos de gestión</p>
                <div class="ahx-stepper">
                  <button
                    v-for="p in pasosAyuda"
                    :key="p.key"
                    type="button"
                    class="ahx-step"
                    :class="['is-' + estadoPasoAyuda(p.key), { open: pasoAyudaVisible === p.key }]"
                    :style="{ '--step-accent': colorPasoAyuda(p.key) } as any"
                    @click="seleccionarPasoAyuda(p.key)"
                  >
                    <span class="ahx-step-num">{{ p.num }}</span>
                    <span class="ahx-step-label">{{ p.label }}</span>
                  </button>
                </div>
              </div>
            </div>

            <div v-if="!idSolicitudAyuda" class="ahx-note">Cargando solicitud de ayuda humanitaria...</div>
            <div class="ahx-panels" v-if="idSolicitudAyuda">

              <div id="ahx-panel-evaluacion" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'evaluacion' }" :style="{ '--step-accent': colorPasoAyuda('evaluacion') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('evaluacion')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 1</span>
                    <h3 class="ahx-panel-title">Evaluación nacional</h3>
                    <p class="ahx-panel-desc">Registra el técnico VIDECI a cargo y aprueba el nivel evaluación.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('evaluacion')">{{ estadoPasoAyuda('evaluacion') === 'done' ? 'Completado' : estadoPasoAyuda('evaluacion') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'evaluacion'" class="ahx-panel-body">
                  <FichaPaso v-if="fichaAyuda('evaluacion')" :rol="fichaAyuda('evaluacion')!.rol" :items="fichaAyuda('evaluacion')!.hacer" :accent="fichaAyuda('evaluacion')!.color" />
                  <EvaluacionAyuda :key="`evaluacion-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-determinacion" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'determinacion' }" :style="{ '--step-accent': colorPasoAyuda('determinacion') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('determinacion')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 2</span>
                    <h3 class="ahx-panel-title">Determinación de necesidades y artículos</h3>
                    <p class="ahx-panel-desc">Calcula necesidades, revisa el resultado y confirma artículos/cantidades.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('determinacion')">{{ estadoPasoAyuda('determinacion') === 'done' ? 'Completado' : estadoPasoAyuda('determinacion') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'determinacion'" class="ahx-panel-body">
                  <FichaPaso v-if="fichaAyuda('determinacion')" :rol="fichaAyuda('determinacion')!.rol" :items="fichaAyuda('determinacion')!.hacer" :accent="fichaAyuda('determinacion')!.color" />
                  <div v-if="[1, 2, 6].includes(Number(auth.idRol))" class="ahx-kits-cta">
                    <div class="ahx-kits-cta-copy">
                      <p class="ahx-kits-cta-title">Kits de ayuda (E1)</p>
                      <p class="ahx-kits-cta-text">Los kits definen los artículos y cantidades que el motor usa para calcular necesidades.</p>
                    </div>
                    <router-link class="btn btn-secondary btn-sm ahx-kits-cta-btn" to="/sinagersat/ayuda-humanitaria/kits">Configurar kits</router-link>
                  </div>
                  <AsignacionNecesidades
                    :key="`asignacion-${timelineKey}`"
                    :id-solicitud="idSolicitudAyuda"
                    :id-evento-rida="evento?.idEventoRida ?? null"
                    @actualizado="timelineKey++; cargarExpedienteAyuda()"
                  />
                </div>
              </div>

              <div id="ahx-panel-autorizacion" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'autorizacion' }" :style="{ '--step-accent': colorPasoAyuda('autorizacion') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('autorizacion')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 3</span>
                    <h3 class="ahx-panel-title">Autorización</h3>
                    <p class="ahx-panel-desc">Valida la solicitud y autoriza o devuelve con observación.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('autorizacion')">{{ estadoPasoAyuda('autorizacion') === 'done' ? 'Completado' : estadoPasoAyuda('autorizacion') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'autorizacion'" class="ahx-panel-body">
                  <FichaPaso v-if="fichaAyuda('autorizacion')" :rol="fichaAyuda('autorizacion')!.rol" :items="fichaAyuda('autorizacion')!.hacer" :accent="fichaAyuda('autorizacion')!.color" />
                  <AutorizacionAyuda :key="`autorizacion-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-almacen" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'almacen' }" :style="{ '--step-accent': colorPasoAyuda('almacen') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('almacen')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 4</span>
                    <h3 class="ahx-panel-title">Almacén</h3>
                    <p class="ahx-panel-desc">Genera la orden de despacho y márcala en preparación.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('almacen')">{{ estadoPasoAyuda('almacen') === 'done' ? 'Completado' : estadoPasoAyuda('almacen') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'almacen'" class="ahx-panel-body">
                  <FichaPaso v-if="fichaAyuda('almacen')" :rol="fichaAyuda('almacen')!.rol" :items="fichaAyuda('almacen')!.hacer" :accent="fichaAyuda('almacen')!.color" />
                  <OrdenDespachoAyuda :key="`orden-almacen-${timelineKey}`" :id-solicitud="idSolicitudAyuda" nivel="almacen" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-despacho" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'despacho' }" :style="{ '--step-accent': colorPasoAyuda('despacho') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('despacho')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 5</span>
                    <h3 class="ahx-panel-title">Despacho</h3>
                    <p class="ahx-panel-desc">Confirma el despacho de los artículos hacia el municipio.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('despacho')">{{ estadoPasoAyuda('despacho') === 'done' ? 'Completado' : estadoPasoAyuda('despacho') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'despacho'" class="ahx-panel-body">
                  <FichaPaso v-if="fichaAyuda('despacho')" :rol="fichaAyuda('despacho')!.rol" :items="fichaAyuda('despacho')!.hacer" :accent="fichaAyuda('despacho')!.color" />
                  <OrdenDespachoAyuda :key="`orden-despacho-${timelineKey}`" :id-solicitud="idSolicitudAyuda" nivel="despacho" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-entrega" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'entrega' }" :style="{ '--step-accent': colorPasoAyuda('entrega') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('entrega')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 6</span>
                    <h3 class="ahx-panel-title">Entrega</h3>
                    <p class="ahx-panel-desc">Confirma la entrega y registra la recepción/evidencia.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('entrega')">{{ estadoPasoAyuda('entrega') === 'done' ? 'Completado' : estadoPasoAyuda('entrega') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'entrega'" class="ahx-panel-body">
                  <FichaPaso v-if="fichaAyuda('entrega')" :rol="fichaAyuda('entrega')!.rol" :items="fichaAyuda('entrega')!.hacer" :accent="fichaAyuda('entrega')!.color" />
                  <EntregaAyuda :key="`entrega-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-cierre" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'cierre' }" :style="{ '--step-accent': colorPasoAyuda('cierre') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('cierre')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 7</span>
                    <h3 class="ahx-panel-title">Cierre</h3>
                    <p class="ahx-panel-desc">Cierra el expediente cuando la entrega fue completada.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('cierre')">{{ estadoPasoAyuda('cierre') === 'done' ? 'Completado' : estadoPasoAyuda('cierre') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'cierre'" class="ahx-panel-body">
                  <FichaPaso v-if="fichaAyuda('cierre')" :rol="fichaAyuda('cierre')!.rol" :items="fichaAyuda('cierre')!.hacer" :accent="fichaAyuda('cierre')!.color" />
                  <CierreAyuda :key="`cierre-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>
            </div>
          </section>
        </div>

            
      </div>

      <!-- Manual del expediente: se muestra en el modal libro (ManualModal) -->

      <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
      <div v-if="store.error" class="rida-alert">{{ store.error }}</div>
      <div v-if="exportarError" class="rida-alert">{{ exportarError }}</div>

      <div v-if="evento?.anulado" class="rida-bloqueo rida-bloqueo-danger">
        <div>
          <strong>RIDA anulado</strong>
          <p v-if="evento.motivoAnulacion">Motivo: {{ evento.motivoAnulacion }}</p>
          <p v-else>Este RIDA fue anulado y ya no admite registros.</p>
        </div>
      </div>


    </template>

    <!-- ═══════ CUERPO PRINCIPAL (blanco en modo Ayuda humanitaria) ═══════ -->
    <template v-if="!modoAyuda">
    <!-- ═══════ RIDA POR LOCALIDAD ═══════ -->
    <template v-if="fase !== 'respuesta-inmediata'">
    <div class="rida-seccion" v-if="evento && localidades.length">
      <div class="rida-seccion-texto">
        <h2>Empadronamiento RIDA por localidad</h2>
        <p>
          El EDAN municipal se conformó por {{ localidades.length }}
          {{ localidades.length === 1 ? 'comunidad' : 'comunidades' }}. En cada una se lleva su
          propio registro de familias.
        </p>
      </div>
      <span class="rida-count-badge">{{ filtradas.length }} de {{ localidades.length }}</span>
    </div>

    <!-- Filtro por estado (patrón de las demás rutas) -->
    <div v-if="localidades.length" class="rida-segment">
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'todos' }" @click="filtroEstado = 'todos'">
        Todas <span class="rida-seg-count">{{ localidades.length }}</span>
      </button>
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'pendiente' }" @click="filtroEstado = 'pendiente'">
        Pendientes <span class="rida-seg-count">{{ conteo('pendiente') }}</span>
      </button>
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'proceso' }" @click="filtroEstado = 'proceso'">
        En proceso <span class="rida-seg-count">{{ conteo('proceso') }}</span>
      </button>
      <button type="button" class="rida-seg" :class="{ active: filtroEstado === 'cerrado' }" @click="filtroEstado = 'cerrado'">
        Cerradas <span class="rida-seg-count">{{ conteo('cerrado') }}</span>
      </button>
    </div>

    <div v-if="localidades.length" class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input v-model="busqueda" type="text" class="search-input" placeholder="Buscar por nombre de comunidad o localidad..." />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <span class="result-count">{{ filtradas.length }} de {{ localidades.length }}</span>
    </div>

    <RidaSkeleton v-if="store.loading && !localidades.length" :filas="3" height="120px" />

    <div v-else-if="!localidades.length" class="rida-empty card">
      <p v-if="evento">Este RIDA todavía no tiene localidades registradas.</p>
      <p v-else>No se pudo cargar el RIDA.</p>
    </div>

    <div v-else-if="!filtradas.length" class="rida-empty card">
      <p>Ninguna localidad coincide con los filtros.</p>
      <button type="button" class="btn btn-ghost btn-sm" @click="limpiarFiltros">Limpiar filtros</button>
    </div>

    <div v-else class="rida-lista">
      <article
        v-for="l in filtradas"
        :key="String(l.idFormulario ?? l.idEdanLocalidad)"
        class="rida-row"
        :class="`es-${claveEstadoFormularioDe(l)}`"
      >
        <div class="rida-row-main">
          <div class="rida-row-titulo">
            <span class="rida-row-icono">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            </span>
            <h3 class="rida-row-title">{{ l.localidad || 'Localidad' }}</h3>
          </div>
          <p class="rida-row-sub">
            {{ [l.municipioNombre, l.departamentoNombre].filter(Boolean).join(' · ') || '—' }}
            <span class="rida-row-id">#{{ l.idFormulario ?? l.idEdanLocalidad ?? '—' }}</span>
          </p>
        </div>

        <div class="rida-row-stats">
          <span class="rida-row-stat"><b>{{ l.nFamilias || 0 }}</b> familias</span>
          <span class="rida-row-stat"><b>{{ l.nIntegrantes || 0 }}</b> integrantes</span>
          <span class="rida-row-stat"><b>{{ l.nNecesidades || 0 }}</b> necesidades</span>
        </div>

        <button
          v-if="l.idFormulario"
          type="button"
          class="btn btn-sm rida-row-btn"
          :class="claveEstadoFormularioDe(l) === 'cerrado' ? 'btn-ghost' : 'btn-primary'"
          @click="abrirFormulario(l)"
        >
          {{ etiquetaAccion(l) }}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
      </article>
    </div>
    </template>

    <EdanPdfPreview
      :visible="exportarModalAbierto"
      :html="exportarHtml"
      :nombre-archivo="exportarNombre"
      :mostrar-toggle="false"
      titulo="Vista previa del RIDA"
      color-icono="#2980B9"
      :cargando="exportarCargando"
      :texto-carga="exportarProgreso"
      @cerrar="exportarModalAbierto = false"
    />
    </template>

    <!-- ═══════ Visor PDF de documentos del repositorio ═══════ -->
    <RidaPdfVerModal
      :show="pdfVerVisible"
      :url="pdfVerUrl"
      :nombre="pdfVerNombre"
      :origen="pdfVerDoc ? docOrigen(pdfVerDoc) : ''"
      :tipo="pdfVerDoc ? docTipoNombre(pdfVerDoc) : ''"
      :meta="pdfVerDoc ? docMeta(pdfVerDoc) : ''"
      :firma="pdfVerDoc ? docFirmaBadge(pdfVerDoc) : null"
      @close="cerrarPdfVer"
      @ver-firma="pdfVerDoc && verFirma(pdfVerDoc)"
    />

    <!-- ═══════ Modal información de la firma digital ═══════ -->
    <div v-if="firmaInfo" class="firma-overlay" @click.self="firmaInfo = null">
      <div class="firma-modal">
        <div class="firma-modal-head">
          <h3>Información de la firma digital</h3>
          <button class="firma-modal-close" @click="firmaInfo = null" aria-label="Cerrar">&times;</button>
        </div>
        <div class="firma-modal-body">
          <p class="firma-doc-name">{{ nombreFirmaDoc }}</p>
          <div class="firma-resumen">
            <span class="firma-chip" :class="firmaOk ? 'ok' : 'bad'">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path v-if="firmaOk" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path v-if="firmaOk" d="m9 12 2 2 4-4"/><template v-else><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></template></svg>
              {{ firmaOk ? 'Firma válida' : 'Revisar firma' }}
            </span>
            <span class="firma-meta">Firmas detectadas: {{ firmaCantidad }}</span>
            <span v-if="firmaFechaValidacion" class="firma-meta">Validado: {{ firmaFechaValidacion }}</span>
          </div>
          <p v-if="firmaMensaje" class="firma-mensaje">{{ firmaMensaje }}</p>
          <div v-if="firmaHash" class="firma-hash">
            <span class="firma-fl">Hash del documento</span>
            <code>{{ firmaHash }}</code>
          </div>

          <div v-if="!firmasDetalle.length" class="firma-vacio">No hay información detallada de firmas registrada.</div>
          <div v-for="(f, i) in firmasDetalle" :key="i" class="firma-card">
            <div class="firma-card-head">
              <span class="firma-idx">Firma {{ i + 1 }}</span>
              <span class="firma-estado" :class="firmaValida(f) ? 'ok' : 'bad'">{{ firmaValida(f) ? 'Válida' : 'Rechazada' }}</span>
            </div>
            <div class="firma-grid">
              <div class="firma-item"><span class="firma-fl">Firmante</span><span class="firma-fv">{{ f.certificado?.nombreSignatario || f.certificado?.nombre || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">CI / NIT</span><span class="firma-fv">{{ f.certificado?.ciSignatario || f.certificado?.ci || f.certificado?.nitSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Cargo</span><span class="firma-fv">{{ f.certificado?.cargoSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Organización</span><span class="firma-fv">{{ f.certificado?.organizacionSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Correo electrónico</span><span class="firma-fv">{{ f.certificado?.correoElectronicoSignatario || f.certificado?.emailSignatario || '—' }}</span></div>
              <div class="firma-item"><span class="firma-fl">Fecha de firma</span><span class="firma-fv">{{ f.fechaFirma ? formatearFechaFirma(f.fechaFirma) : '—' }}</span></div>
            </div>
            <div class="firma-checks">
              <span :class="checkClase(f.noModificado)">No modificado</span>
              <span :class="checkClase(f.cadenaConfianza)">Cadena de confianza</span>
              <span :class="checkClase(f.firmadoDuranteVigencia)">Firmado en vigencia</span>
              <span :class="checkClase(f.timeStamp)">Sello de tiempo</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ═══════ Modal: enviar solicitud (Ayuda humanitaria) ═══════ -->
    <div v-if="modalSubir" class="modal-overlay" @click.self="cerrarSubir">
      <div class="modal">
        <div class="modal-header">
          <div>
            <h3>Enviar solicitud</h3>
            <p class="modal-subtitulo">Crear solicitud</p>
          </div>
          <button class="btn-close" @click="cerrarSubir" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-body">
          <!-- Mensaje de revisión -->
          <div class="rida-carga-aviso">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <span>Revise correctamente los documentos antes de cargarlos: deben ser PDF firmados y sin modificaciones.</span>
          </div>

          <!-- 2 botones en columna: cada uno abre su propio modal de carga -->
          <div class="rida-carga-botones">
            <div v-for="d in docs" :key="d.id" class="rida-carga-fila">
              <button
                type="button"
                class="btn rida-carga-btn"
                :class="d.subido ? 'btn-success' : 'btn-primary'"
                :disabled="subiendoGlobal"
                @click="abrirModalDoc(d)"
              >
                <svg v-if="d.subido" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6L9 17l-5-5"/></svg>
                <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                <span v-if="!d.subido">Cargar {{ d.label }}</span>
                <span v-else>{{ d.label }} · Subido</span>
              </button>
              <span v-if="d.subido" class="rida-doc-info ok" :title="d.nombreSubido || d.file?.name">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <span class="elp">{{ d.nombreSubido || d.file?.name }}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6L9 17l-5-5"/></svg>
              </span>
              <span v-else class="rida-doc-info vacio">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <span>Sin documento cargado</span>
              </span>
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="cerrarSubir">Cancelar</button>
          <button
            v-if="solicitudAyudaExiste && !solicitudAyudaEsBorrador"
            class="btn btn-success"
            @click="irAlMotor"
          >
            Abrir solicitud
          </button>
          <button
            v-else
            class="btn btn-success"
            :disabled="!todosSubidos || subiendoGlobal || enviandoSolicitud"
            @click="enviarSolicitud"
          >
            <span v-if="enviandoSolicitud" class="loading-spinner" style="width:13px;height:13px;border-width:2px"></span>
            {{ enviandoSolicitud ? (solicitudAyudaExiste ? 'Enviando…' : 'Creando solicitud…') : 'Enviar solicitud' }}
          </button>
        </div>
      </div>
    </div>
    <!-- Modal: documentacion del EDAN y RIDA (verificacion y respaldo) -->
    <div v-if="modalDocsRepo" class="modal-overlay" @click.self="cerrarDocsRepo">
      <div class="modal modal--amplio">
        <div class="modal-header">
          <div>
            <h3>Documentacion del EDAN y RIDA</h3>
            <p class="modal-subtitulo">Verificacion y respaldo</p>
          </div>
          <button class="btn-close" @click="cerrarDocsRepo" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-body">
          <div v-if="docsRepoCargando" class="motor-estado">Cargando documentos…</div>
          <p v-else-if="docsRepoError" class="motor-error">{{ docsRepoError }}</p>
          <template v-else>
            <div class="rida-docs-repo-toolbar">
              <button type="button" class="btn btn-primary btn-sm" @click="abrirSubirRepoDoc">Subir PDF</button>
              <span class="result-count">{{ docsRepo.length }} documento(s)</span>
            </div>
            <div v-if="!docsRepo.length" class="rida-vacio-inline">Sin documentos en el repositorio.</div>
            <div v-else class="rida-tabla-wrap">
              <table class="rida-tabla">
                <thead>
                  <tr>
                    <th>Documento</th>
                    <th>Origen</th>
                    <th>Tipo</th>
                    <th>Fecha</th>
                    <th>Firma</th>
                    <th class="rida-th-accion">Accion</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="d in docsRepo" :key="docId(d)">
                    <td><strong class="rida-codigo">{{ docNombre(d) }}</strong></td>
                    <td><span :class="'origen-badge ' + origenClase(d)">{{ origenLabel(d) }}</span></td>
                    <td>{{ docTipoNombre(d) }}</td>
                    <td class="rida-fecha">{{ docMeta(d) || '—' }}</td>
                    <td>
                      <span v-if="docTieneFirma(d)" class="doc-ok">Firmado</span>
                      <span v-else class="rida-doc-info vacio">Sin firma</span>
                    </td>
                    <td class="rida-td-accion">
                      <div class="rida-doc-acciones-tabla">
                        <button type="button" class="btn btn-sm btn-ghost" @click="verDocRepo(d)">Ver</button>
                        <button v-if="docOrigen(d) === 'rida' && esDocumentoMio(d)" type="button" class="btn btn-sm btn-ghost" @click="abrirReemplazarRepoDoc(d)">Reemplazar</button>
                        <button v-if="docOrigen(d) === 'rida' && esDocumentoMio(d)" type="button" class="btn btn-sm btn-ghost btn-peligro" @click="eliminarRepoDoc(d)">Eliminar</button>
                        <span v-if="docOrigen(d) === 'rida' && !esDocumentoMio(d)" class="rida-doc-ajeno">Solo lectura</span>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Modal: subir/reemplazar documento al repositorio RIDA -->
    <div v-if="modalSubirRepo" class="modal-overlay" @click.self="cerrarSubirRepo">
      <div class="modal">
        <div class="modal-header">
          <div>
            <h3>{{ repoReemplazando ? 'Reemplazar documento' : 'Subir PDF al repositorio RIDA' }}</h3>
            <p class="modal-subtitulo">{{ repoReemplazando ? 'Sube una nueva versión (solo quien subió el documento puede reemplazarlo).' : 'Documentación de respaldo' }}</p>
          </div>
          <button class="btn-close" @click="cerrarSubirRepo" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-body">
          <div class="rida-doc-campos">
            <div class="input-group">
              <label class="required">Archivo (PDF)</label>
              <input type="file" class="form-input" accept=".pdf,application/pdf" @change="onRepoFileChange" />
            </div>
            <div class="input-group">
              <label class="required">Nombre del documento</label>
              <input v-model="repoUpload.nombre" type="text" class="form-input" placeholder="Ej. Formulario RIDA" />
            </div>
            <div class="input-group">
              <label class="required">Tipo de documento</label>
              <select v-model="repoUpload.idTipo" class="form-input">
                <option value="">Seleccionar tipo</option>
                <option v-for="t in tipos" :key="tVal(t)" :value="tVal(t)">{{ tLabel(t) }}</option>
              </select>
            </div>
            <div class="input-group">
              <label class="required">Fecha</label>
              <input v-model="repoUpload.fecha" type="date" class="form-input" />
            </div>
            <div class="input-group">
              <label class="required">Observaciones</label>
              <textarea v-model="repoUpload.observaciones" class="form-input form-input-italic" rows="2" placeholder="Ej. Documento de respaldo..."></textarea>
            </div>
            <p v-if="repoUpload.error" class="upload-error">{{ repoUpload.error }}</p>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" :disabled="repoSubiendo" @click="cerrarSubirRepo">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="!repoFormValido || repoSubiendo" @click="subirRepoDoc">
            <span v-if="repoSubiendo" class="loading-spinner" style="width:13px;height:13px;border-width:2px;margin-right:5px"></span>
            {{ repoSubiendo ? (repoReemplazando ? 'Reemplazando…' : 'Subiendo…') : (repoReemplazando ? 'Reemplazar' : 'Subir') }}
          </button>
        </div>
      </div>
    </div>

    <!-- ═══════ Modal: consolidado por localidad (motor de cálculo AH) ═══════ -->
    <div v-if="motorModalAbierto" class="modal-overlay" @click.self="cerrarMotor">
      <div class="modal modal--amplio">
        <div class="modal-header">
          <div>
            <h3>Consolidado por localidad</h3>
            <p class="modal-subtitulo">
              Motor de cálculo · artículos a despachar
              <template v-if="motorResultado?.diasAsistencia != null">
                · {{ motorResultado.diasAsistencia }} días de asistencia
              </template>
            </p>
          </div>
          <button class="btn-close" @click="cerrarMotor" aria-label="Cerrar">&times;</button>
        </div>

        <div class="modal-body">
          <div v-if="motorCargando" class="motor-estado">
            <span class="loading-spinner" style="width:15px;height:15px;border-width:2px"></span>
            Ejecutando el motor de cálculo y guardando los artículos…
          </div>

          <p v-else-if="motorError" class="motor-error">{{ motorError }}</p>

          <template v-else-if="motorResultado">
            <div class="motor-resumen">
              <span class="motor-chip">{{ motorLocalidades.length }} localidad{{ motorLocalidades.length === 1 ? '' : 'es' }}</span>
              <span class="motor-chip">{{ motorArticulos.length }} artículo{{ motorArticulos.length === 1 ? '' : 's' }}</span>
              <span v-if="motorResultado.persistido" class="motor-chip ok">Guardado en el expediente</span>
              <span v-if="hayPeso" class="motor-meta">Peso total <b>{{ num(motorTotalPeso) }} kg</b></span>
              <span v-if="hayVolumen" class="motor-meta">Volumen total <b>{{ num(motorTotalVolumen) }} m³</b></span>
            </div>

            <div v-if="motorPorLocalidad.length" class="motor-scroll">
              <table class="motor-table">
                <thead>
                  <tr>
                    <th>Localidad</th>
                    <th>Artículo</th>
                    <th>Unidad</th>
                    <th class="num">Cantidad</th>
                    <th v-if="hayPeso" class="num">Peso (kg)</th>
                    <th v-if="hayVolumen" class="num">Volumen (m³)</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-for="g in motorPorLocalidad" :key="g.localidad">
                    <tr v-for="(f, i) in g.filas" :key="`${g.localidad}-${i}`">
                      <td v-if="i === 0" :rowspan="g.filas.length" class="motor-loc">{{ g.localidad }}</td>
                      <td>{{ f.articulo }}</td>
                      <td>{{ f.unidad || '—' }}</td>
                      <td class="num motor-fuerte">{{ num(f.cantidad) }}</td>
                      <td v-if="hayPeso" class="num">{{ num(pesoDe(f)) }}</td>
                      <td v-if="hayVolumen" class="num">{{ num(volumenDe(f)) }}</td>
                    </tr>
                  </template>
                </tbody>
              </table>
            </div>
            <p v-else class="motor-aviso">
              El backend no devolvió el desglose por localidad; se muestran los totales del expediente.
            </p>

            <div class="motor-totales">
              <h4>Total por artículo</h4>
              <p v-if="!motorArticulos.length" class="motor-aviso">El motor no generó artículos.</p>
              <div v-else class="motor-scroll">
                <table class="motor-table">
                  <thead>
                    <tr>
                      <th>Artículo</th>
                      <th>Unidad</th>
                      <th class="num">Cantidad</th>
                      <th v-if="hayPeso" class="num">Peso (kg)</th>
                      <th v-if="hayVolumen" class="num">Volumen (m³)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="a in motorArticulos" :key="a.idArticulo">
                      <td>{{ a.articulo }}</td>
                      <td>{{ a.unidad || '—' }}</td>
                      <td class="num motor-fuerte">{{ num(a.cantidad) }}</td>
                      <td v-if="hayPeso" class="num">{{ num(pesoDe(a)) }}</td>
                      <td v-if="hayVolumen" class="num">{{ num(volumenDe(a)) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" @click="cerrarMotor">Cerrar</button>
          <button
            type="button"
            class="btn btn-solicitudes"
            :disabled="motorCargando || pdfCargando || !motorResultado || !motorArticulos.length"
            @click="exportarMotorExcel"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Exportar Excel
          </button>
          <button
            type="button"
            class="btn btn-success"
            :disabled="motorCargando || pdfCargando || !motorResultado || !motorArticulos.length"
            @click="descargarPdfDesdeModal"
          >
            <span
              v-if="pdfCargando"
              class="loading-spinner"
              style="width:13px;height:13px;border-width:2px"
            ></span>
            {{ pdfCargando ? 'Generando PDF…' : 'Descargar PDF' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ═══════ Modal: cargar un documento (Solicitud de asistencia / Informe de validación) ═══════ -->
    <div v-if="modalDoc" class="modal-overlay" @click.self="cerrarModalDoc">
      <div class="modal">
        <div class="modal-header">
          <div>
            <h3>{{ modalDoc.label }}</h3>
            <p class="modal-subtitulo">Crear solicitud</p>
          </div>
          <button class="btn-close" @click="cerrarModalDoc" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-body">
          <div class="rida-doc-campos">
            <div class="input-group">
              <label class="required">Archivo (PDF)</label>
              <input type="file" class="form-input" accept=".pdf,application/pdf" @change="onFileChange(modalDoc, $event)" />
            </div>
            <div class="input-group">
              <label class="required">Nombre del documento</label>
              <input v-model="modalDoc.form.nombre" type="text" class="form-input" placeholder="Ej. Solicitud de asistencia" />
            </div>
            <div class="input-group">
              <label class="required">Tipo de documento</label>
              <select v-model="modalDoc.form.idTipo" class="form-input">
                <option value="">Seleccionar tipo</option>
                <option v-for="t in tipos" :key="tVal(t)" :value="tVal(t)">{{ tLabel(t) }}</option>
              </select>
            </div>
            <div class="input-group">
              <label class="required">Fecha</label>
              <input v-model="modalDoc.form.fecha" type="date" class="form-input" />
            </div>
            <div class="input-group">
              <label class="required">Observaciones</label>
              <textarea v-model="modalDoc.form.observaciones" class="form-input form-input-italic" rows="2" placeholder="Ej. Documento firmado por el responsable municipal..."></textarea>
            </div>
            <p v-if="modalDoc.error" class="upload-error">{{ modalDoc.error }}</p>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" :disabled="subiendoGlobal" @click="cerrarModalDoc">Cancelar</button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!formDocValido(modalDoc) || modalDoc.validando || modalDoc.subiendo"
            @click="validarAntesDeSubir(modalDoc)"
          >
            <span v-if="modalDoc.validando" class="loading-spinner" style="width:13px;height:13px;border-width:2px;margin-right:5px"></span>
            {{ modalDoc.validando ? 'Validando firma…' : 'Subir' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ═══════ Modal: resultado de validación de firma antes de subir ═══════ -->
    <div v-if="modalValidacion" class="modal-overlay" @click.self="cerrarValidacion">
      <div class="confirm-modal">
        <div class="confirm-icon" :class="validacionIconoClase">
          <svg v-if="validacion?.tipo === 'con'" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
          <svg v-else-if="validacion?.tipo === 'sin'" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <svg v-else width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
        </div>
        <h3 class="confirm-title">{{ validacionTitulo() }}</h3>
        <p class="confirm-text">{{ validacion?.detalle }}</p>
        <p v-if="validacion?.mensaje" class="confirm-subtext">{{ validacion.mensaje }}</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-secondary" :disabled="subiendoGlobal" @click="cerrarValidacion">Cancelar</button>
          <button
            type="button"
            class="btn"
            :class="validacion?.tipo === 'con' ? 'btn-success' : 'btn-primary'"
            :disabled="subiendoGlobal"
            @click="subirDocumento"
          >
            <span v-if="docValidando?.subiendo" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ docValidando?.subiendo ? 'Subiendo...' : (validacion?.tipo === 'error' ? 'Subir de todos modos' : 'Subir') }}
          </button>
        </div>
      </div>
    </div>

    <GuiaModalidad
      v-model:abierto="guiaAbierta"
      :motor="guiaMotor"
      :id-evento-rida="Number(id)"
      :id-edan="evento?.idEdan ?? null"
      :expediente-ah="idSolicitudAyuda"
      @abrir-subida="abrirSubirDocumento"
      @actualizado="cargarFaseEstados"
    />

    <!-- Manual del expediente (modal libro reutilizable) -->
    <ManualModal
      v-model="mostrarManualRida"
      :pages="manualPages"
      sistema="Ayuda Humanitaria"
      :perfil="rolActualNombre"
      badge="RIDA"
      portada-sub="Guía operativa del flujo de gestión"
      accent="#C81E45"
      anchor-id="ahx-manual-libro"
      :step-key="pasoManualRida"
    />

    <!-- Manual de la ficha del evento RIDA (modal libro estandar) -->
    <ManualModal
      v-model="mostrarManualEvento"
      :pages="manualPaginasEvento"
      sistema="Registro de Intervenciones y Ayuda Humanitaria"
      :perfil="rolActualNombre"
      badge="RIDA"
      portada-sub="Empadronamiento, solicitudes y documentos"
      accent="#3F6212"
      anchor-id="evt-manual-libro"
      titulo="Manual del RIDA"
      titulo-line1="Manual del"
      titulo-line2="RIDA"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import ManualModal from '../components/rida/ManualModal.vue'
import type { ManualPagina } from '../types/manual'
import { useRoute, useRouter } from 'vue-router'
import { useRidaEventosStore } from '../stores/ridaEventos'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import EdanPdfPreview from '../components/edan/EdanPdfPreview.vue'
import RidaPdfVerModal from '../components/rida/RidaPdfVerModal.vue'
import FotogramaEvidencia from '../components/fotograma/FotogramaEvidencia.vue'
import { claveEstadoFormulario } from '../utils/rida'
import { repositorioService, parseResultadoFirma, soloEdan, origenLabel, origenClase, type RepositorioDoc } from '../api/repositorio'
import { formatearFechaFirma, firmaDigitalService } from '../api/firmaDigital'
import type { ClaveEstadoFormulario } from '../utils/rida'
import { ridaEventosService } from '../api/ridaEventos'
import { procesosService } from '../api/procesos'
import GuiaModalidad from '../components/rida/GuiaModalidad.vue'
import { generarHtmlFormularioRida } from '../services/ridaExportarHtml'
import { repoDocsDeEvento, uploaderDeRepoDoc } from '../utils/guiaRida'
import type { EventoIntegrantes, EventoReporte, LocalidadEvento } from '../types/rida'
import AprobacionAyudaTimeline from '../components/ayuda/AprobacionAyudaTimeline.vue'
import EvaluacionAyuda from '../components/ayuda/EvaluacionAyuda.vue'
import AsignacionNecesidades from '../components/ayuda/AsignacionNecesidades.vue'
import AutorizacionAyuda from '../components/ayuda/AutorizacionAyuda.vue'
import OrdenDespachoAyuda from '../components/ayuda/OrdenDespachoAyuda.vue'
import EntregaAyuda from '../components/ayuda/EntregaAyuda.vue'
import CierreAyuda from '../components/ayuda/CierreAyuda.vue'
import FichaPaso from '../components/expediente/FichaPaso.vue'
import { ayudaHumanitariaService, NIVELES_AYUDA } from '../api/ayudaHumanitaria'
import { colorPasoAyuda, ROLES_NIVEL_AYUDA } from '../utils/ayudaHumanitaria'
import { ROLES } from '../utils/roles'
import type {
  AprobacionAyuda,
  CalculoArticulo,
  CalculoLocalidad,
  CalculoPreview,
  NivelAprobacionAyuda
} from '../types/ayudaHumanitaria'
import { exportarConsolidadoMotorExcel } from '../utils/exportConsolidadoMotor'
import { construirDatosMotorCalculo, descargarPdfMotorCalculo } from '../services/ridaPdfMake'
import { useSolicitudesStore } from '../stores/solicitudes'
import { useAuthStore } from '../stores/auth'
import { puedeGestionarSolicitudes } from '../utils/solicitudes'
import { listarFotos, urlDescargaFoto, descargarFotoBlob, limpiarFotoCache } from '../api/fotosEdan'
import { referenciaFoto } from '../utils/fotoItems'

const route = useRoute()
const router = useRouter()
const store = useRidaEventosStore()
const solicitudesStore = useSolicitudesStore()
const auth = useAuthStore()

const id = computed(() => Number(route.params.id))
const evento = computed(() => store.eventoActivo)
const localidades = computed<LocalidadEvento[]>(() => store.localidades)

/** En la ruta "Ayuda humanitaria detalle" se muestra el encabezado + documentos,
 *  sin los botones de acción y con el cuerpo principal en blanco. */
const modoAyuda = computed(() => route.name === 'rida-evento-ayuda-humanitaria')

/* ═══════ Solicitud de ayuda humanitaria (motor de aprobación) ═══════
 * El detalle es por evento RIDA, pero el motor de aprobación es por solicitud.
 * El listado (Work Queue) navega con `?solicitud=<id>`; si no viene, se resuelve
 * buscando el expediente de este evento en la Work Queue. */
const idSolicitudAyuda = ref<number | null>(null)
/** Etapa real de la solicitud (`BORRADOR`, `ENVIADA`, …). `null` = aún desconocida. */
const etapaSolicitudAyuda = ref<string | null>(null)

const expedienteAyuda = ref<any | null>(null)
/** Máquina real del motor (7 niveles): define el paso activo automático. */
const aprobacionAyuda = ref<AprobacionAyuda | null>(null)
const pasoAyudaAbierto = ref<string>('')
const pasosAyuda = [
  { key: 'evaluacion',    num: '1', label: 'Evaluación', desc: 'Registra el técnico VIDECI y aprueba la evaluación nacional.' },
  { key: 'determinacion', num: '2', label: 'Determinación', desc: 'Calcula necesidades y define artículos/cantidades.' },
  { key: 'autorizacion',  num: '3', label: 'Autorización',  desc: 'Autoriza o devuelve la solicitud.' },
  { key: 'almacen',       num: '4', label: 'Almacén', desc: 'Genera la orden de despacho y prepara en almacén.' },
  { key: 'despacho',      num: '5', label: 'Despacho', desc: 'Confirma el despacho hacia el municipio.' },
  { key: 'entrega',       num: '6', label: 'Entrega', desc: 'Confirma entrega y recepción.' },
  { key: 'cierre',        num: '7', label: 'Cierre', desc: 'Cierra el expediente.' }
] as const

/* Ficha operativa de cada paso: 1:1 con los 7 niveles del motor de aprobación.
 * Responsable real según ROLES_NIVEL_AYUDA + la acción descrita en el stepper.
 * Sustituye al aviso "este paso se habilitará cuando se complete el paso
 * anterior", que no mostraba contenido. */
const rolesNivelLabel = (niveles: (keyof typeof ROLES_NIVEL_AYUDA)[]) =>
  [...new Set(niveles.flatMap((n) => ROLES_NIVEL_AYUDA[n] || []))].map((r) => ROLES[r] ?? `Rol ${r}`).join(' · ')

function fichaAyuda(key: string) {
  const paso = pasosAyuda.find((p) => p.key === key)
  if (!paso) return null
  const niveles: (keyof typeof ROLES_NIVEL_AYUDA)[] = [key as keyof typeof ROLES_NIVEL_AYUDA]
  return { rol: rolesNivelLabel(niveles), hacer: [paso.desc], color: colorPasoAyuda(key) }
}

const estadoAyudaCodigo = computed(() => {
  const e: any = expedienteAyuda.value
  return String(e?.estado?.codigo || e?.estado?.nombre || etapaSolicitudAyuda.value || '').toUpperCase()
})
const estadoAyudaNombre = computed(() => {
  const e: any = expedienteAyuda.value
  return e?.estado?.nombre || e?.estado?.codigo || etapaSolicitudAyuda.value || 'Sin estado'
})
const estadoAyudaTono = computed(() => {
  const t = String((expedienteAyuda.value as any)?.estado?.tono || '').toLowerCase()
  if (t) return t
  const c = estadoAyudaCodigo.value
  if (c.includes('CERR')) return 'neutral'
  if (c.includes('RECHAZ') || c.includes('OBSERV')) return 'danger'
  if (c.includes('AUTORIZ') || c.includes('APROB')) return 'success'
  return 'warning'
})
/** Nivel real en turno según la máquina del motor (7 niveles), no por etapa. */
const nivelActivoMotor = computed<NivelAprobacionAyuda | null>(() => {
  const a = aprobacionAyuda.value
  if (!a) return null
  const orden: NivelAprobacionAyuda[] = a.cadena?.length ? a.cadena : NIVELES_AYUDA
  const estadoNivel = (k: NivelAprobacionAyuda) => a.niveles?.[k]?.estado ?? 'pendiente'
  const etapa = String(a.etapa ?? '').toUpperCase()
  const iniciado = !!a.estadoGlobal
    || orden.some(k => estadoNivel(k) !== 'pendiente')
    || ['EN_APROBACION', 'APROBADA', 'AUTORIZADA', 'PREPARADA', 'DESPACHADA', 'ENTREGADA', 'CERRADA'].includes(etapa)
  if (!iniciado) return 'evaluacion'
  const observado = orden.find(k => estadoNivel(k) === 'observado')
  if (observado) return observado
  return orden.find(k => estadoNivel(k) !== 'aprobado') ?? orden[orden.length - 1] ?? null
})

const pasoAyudaActual = computed(() => {
  const nivel = nivelActivoMotor.value
  if (nivel) {
    // 1:1 con el motor: cada nivel tiene su propio paso y panel.
    return nivel
  }
  // Respaldo por etapa mientras aún no se cargó la máquina del motor (1:1 con los 7 niveles).
  const c = estadoAyudaCodigo.value
  const ex: any = expedienteAyuda.value || {}
  const motorIniciado = !!(ex?.motorIniciado ?? ex?.motor_iniciado ?? ex?.tieneMotor ?? ex?.tiene_motor)
  if (c.includes('CERR')) return 'cierre'
  if (c.includes('ENTREGAD')) return 'cierre'
  if (c.includes('DESPACH')) return 'entrega'
  if (c.includes('PREPAR')) return 'despacho'
  if (c.includes('AUTORIZ')) return 'almacen'
  if (c.includes('APROBAD')) return 'almacen'
  if (c.includes('RECHAZ') || c.includes('OBSERV')) return 'determinacion'
  if (!motorIniciado) return 'evaluacion'
  // EN_APROBACION con motor iniciado -> determinacion por defecto
  return 'determinacion'
})
const pasoAyudaIndex = computed(() => Math.max(0, pasosAyuda.findIndex(p => p.key === pasoAyudaActual.value)))
function estadoPasoAyuda(key: string): 'done' | 'active' | 'todo' {
  const idx = pasosAyuda.findIndex(p => p.key === key)
  const cur = pasoAyudaIndex.value
  const c = estadoAyudaCodigo.value
  if (c.includes('CERR') && key === 'cierre') return 'done'
  if (idx < cur) return 'done'
  if (idx === cur) return c.includes('CERR') ? 'done' : 'active'
  return 'todo'
}
const pasoAyudaVisible = computed(() => pasoAyudaAbierto.value || pasoAyudaActual.value)
function togglePasoAyuda(key: string) {
  pasoAyudaAbierto.value = pasoAyudaVisible.value === key ? '' : key
}
function seleccionarPasoAyuda(key: string) {
  pasoAyudaAbierto.value = key
  // Lleva al usuario al panel del paso (1:1 con los niveles del motor)
  const targetId = `ahx-panel-${key}`
  requestAnimationFrame(() => {
    const el = document.getElementById(targetId)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
  irAManualPaso(key)
}
/* unused by template now: */
const _ctaAyuda = computed(() => {
  const c = estadoAyudaCodigo.value
  const ex: any = expedienteAyuda.value || {}
  const motorIniciado = !!(ex?.motorIniciado ?? ex?.motor_iniciado ?? ex?.tieneMotor ?? ex?.tiene_motor)
  if (c.includes('CERR')) return { label: 'Caso cerrado', hint: 'Este expediente ya fue cerrado.' }
  if (c.includes('ENTREG')) return { label: 'Registrar cierre', hint: 'Confirma el cierre y el acta del expediente.' }
  if (c.includes('DESPACH')) return { label: 'Confirmar entrega', hint: 'Registra la recepción/entrega al beneficiario.' }
  if (c.includes('PREPAR')) return { label: 'Despachar ayuda', hint: 'Genera/ejecuta el despacho desde el almacén.' }
  if (c.includes('AUTORIZ') || c.includes('APROBADA')) return { label: 'Preparar despacho', hint: 'La solicitud está autorizada; continúa con almacén y orden de despacho.' }
  if (c.includes('RECHAZ') || c.includes('OBSERV')) return { label: 'Corregir y reenviar', hint: 'Revisa observaciones, ajusta la determinación y vuelve a enviar.' }
  if (!motorIniciado && (c.includes('APROBACION') || c.includes('ENVIAD') || c.includes('BORRADOR'))) {
    return { label: 'Iniciar aprobación', hint: 'La solicitud está enviada pero el motor de aprobación aún no se inició. Inícialo en el Paso 1 (Evaluación).' }
  }
  return { label: 'Completar determinación', hint: 'Calcula necesidades, define artículos y avanza la aprobación.' }
})
const _ayudaContextoAbierto = ref(false)
function fmtFechaCorta(v: any): string {
  if (!v) return '—'
  const s = String(v)
  const d = new Date(s)
  return isNaN(d.getTime()) ? s.slice(0, 10) : d.toLocaleDateString('es-BO')
}

async function cargarExpedienteAyuda() {
  if (!idSolicitudAyuda.value) { expedienteAyuda.value = null; aprobacionAyuda.value = null; return }
  const idSol = idSolicitudAyuda.value
  const [exp, aprob] = await Promise.allSettled([
    ayudaHumanitariaService.obtener(idSol),
    ayudaHumanitariaService.obtenerAprobacion(idSol)
  ])
  if (exp.status === 'fulfilled') expedienteAyuda.value = exp.value
  if (aprob.status === 'fulfilled') aprobacionAyuda.value = aprob.value
}

/** El motor avanzó (inicio o aprobación de un nivel): refresca estado y hace
 *  que el manual se mueva solo a la primera hoja del nuevo paso activo. */
async function actualizarDesdeMotor() {
  await cargarExpedienteAyuda()
  await cargarEtapaSolicitudAyuda()
  timelineKey.value++
}

/** Expediente que todavía no entró al motor (sin etapa, `BORRADOR` o `ENVIADA`):
 *  permite reintentar "Enviar" en vez de quedarse bloqueado. */
const solicitudAyudaEsBorrador = computed(() => {
  if (idSolicitudAyuda.value == null) return false
  const etapa = String(etapaSolicitudAyuda.value ?? '').toUpperCase()
  return etapa === '' || etapa === 'BORRADOR' || etapa === 'ENVIADA'
})
/** Fuerza el remonte de la máquina de aprobación tras un cambio de nivel. */
const timelineKey = ref(0)

/** Niveles cuyo avance se gestiona en un panel propio (no en el timeline). */
const nivelesExternosAyuda: NivelAprobacionAyuda[] = [
  'determinacion',
  'autorizacion',
  'almacen',
  'despacho',
  'entrega',
  'cierre'
]













































async function resolverSolicitudAyuda() {
  const q = Number(route.query.solicitud)
  if (Number.isFinite(q) && q > 0) {
    idSolicitudAyuda.value = q
  } else {
    const ev = evento.value
    if (!ev?.idEventoRida) return
    try {
      const r = await ayudaHumanitariaService.listar({ limit: 100 })
      const fila = r.rows.find((e) => e.idEventoRida === ev.idEventoRida)
      idSolicitudAyuda.value = fila?.idSolicitud ?? null
    } catch {
      idSolicitudAyuda.value = null
    }
    /* Refleja la solicitud resuelta en la URL para que la cabecera muestre su numero. */
    if (modoAyuda.value && idSolicitudAyuda.value != null) {
      router.replace({ query: { ...route.query, solicitud: String(idSolicitudAyuda.value) } })
    }
  }
  await Promise.all([cargarEtapaSolicitudAyuda(), cargarExpedienteAyuda()])
}
async function cargarEtapaSolicitudAyuda() {
  etapaSolicitudAyuda.value = null
  if (idSolicitudAyuda.value == null) return
  try {
    await solicitudesStore.cargarDetalle(idSolicitudAyuda.value)
    etapaSolicitudAyuda.value = solicitudesStore.solicitud?.etapa ?? null
  } catch {
    /* silencioso: la etapa es orientativa, no bloquea la vista */
  }
}

/** El detalle reusa el mismo componente entre `rida-evento-detalle` y
 * `rida-evento-ayuda-humanitaria`, por eso `onMounted` no vuelve a correr al
 * navegar desde el RIDA: resolvemos la solicitud cuando entra en modo Ayuda. */
watch(modoAyuda, (activo) => {
  if (activo) resolverSolicitudAyuda()
})

watch(() => route.query.solicitud, () => {
  if (modoAyuda.value) resolverSolicitudAyuda()
})

const busqueda = ref('')
const filtroEstado = ref('todos')

const ubicacion = computed(() =>
  evento.value
    ? [evento.value.municipio?.nombre, evento.value.provincia?.nombre, evento.value.departamento?.nombre]
        .filter(Boolean)
        .join(' · ')
    : ''
)

/**
 * Código del RIDA padre: el `codigo` del evento (`<codigo_edan>-R`, v2.46.0)
 * o, si el backend aún no lo trae, el mismo formato derivado del EDAN.
 */
const codigoRida = computed(() => {
  const e = evento.value
  if (!e) return null
  if (e.codigo) return e.codigo
  return e.codigoEdan ? `${e.codigoEdan}-R` : null
})

/** Fases de atención del RIDA (tabs bajo la cabecera). */
const fases = [
  { id: 'ayuda-humanitaria', label: 'Ayuda humanitaria' },
  { id: 'respuesta-inmediata', label: 'Respuesta inmediata' },
  { id: 'rehabilitacion-insumos', label: 'Rehabilitación e insumos' }
] as const

const fase = ref<string>('ayuda-humanitaria')

/* ═══ Estado por modalidad (punto + conteo en los botones) ═══ */
const MOTOR_POR_FASE: Record<string, string> = {
  'ayuda-humanitaria': 'AYUDA_HUMANITARIA',
  'respuesta-inmediata': 'RESPUESTA_INMEDIATA',
  'rehabilitacion-insumos': 'REHABILITACION_INSUMOS'
}
type FaseEstado = { count: number; dot: 'none' | 'tramite' | 'observada' | 'cerrada' | 'rechazada' }
const faseEstados = ref<Record<string, FaseEstado>>({})

async function cargarFaseEstados() {
  try {
    const r = await procesosService.listar({ idEventoRida: id.value, todos: true })
    const porMotor: Record<string, any[]> = {}
    for (const p of r.rows) {
      const m = p.motor || ''
      ;(porMotor[m] ||= []).push(p)
    }
    const out: Record<string, FaseEstado> = {}
    for (const [faseId, motor] of Object.entries(MOTOR_POR_FASE)) {
      const items = porMotor[motor] || []
      if (!items.length) { out[faseId] = { count: 0, dot: 'none' }; continue }
      const g = (p: any) => (p.estadoGlobal || '').toUpperCase()
      const terminal = (p: any) => ['CERRADA', 'APROBADA', 'RECHAZADA'].includes(g(p))
      if (items.some((p) => g(p) === 'OBSERVADA')) out[faseId] = { count: items.length, dot: 'observada' }
      else if (items.some((p) => !terminal(p))) out[faseId] = { count: items.length, dot: 'tramite' }
      else if (items.every((p) => g(p) === 'RECHAZADA')) out[faseId] = { count: items.length, dot: 'rechazada' }
      else out[faseId] = { count: items.length, dot: 'cerrada' }
    }
    faseEstados.value = out
  } catch {
    faseEstados.value = {}
  }
}

const DOT_TITULO: Record<FaseEstado['dot'], string> = {
  none: 'Sin solicitudes',
  tramite: 'En trámite',
  observada: 'Observada: requiere corrección',
  cerrada: 'Cerrada',
  rechazada: 'Rechazada'
}

/* ═══ Guía por modalidad (modal informativo que se abre al hacer clic) ═══ */
const guiaAbierta = ref(false)
const guiaFase = ref<string>('ayuda-humanitaria')
const guiaMotor = computed<'AYUDA_HUMANITARIA' | 'RESPUESTA_INMEDIATA' | 'REHABILITACION_INSUMOS'>(() =>
  guiaFase.value === 'respuesta-inmediata' ? 'RESPUESTA_INMEDIATA'
    : guiaFase.value === 'rehabilitacion-insumos' ? 'REHABILITACION_INSUMOS'
      : 'AYUDA_HUMANITARIA')

/** Click en una fase: abre la guía con pasos, documentos y CTA de esa modalidad. */
function onClickFase(idFase: string) {
  fase.value = idFase
  guiaFase.value = idFase
  guiaAbierta.value = true
}

/* ═══════ Enviar solicitud (Ayuda humanitaria): 2 documentos ═══════ */
interface DocSlot {
  id: string
  label: string
  idTipoDocumento: number | null
  file: File | null
  form: { nombre: string; idTipo: '' | string | number; fecha: string; observaciones: string }
  subiendo: boolean
  validando: boolean
  subido: boolean
  error: string
  nombreSubido: string
}

function nuevoSlot(id: string, label: string, idTipoDocumento: number | null = null): DocSlot {
  return {
    id,
    label,
    idTipoDocumento,
    file: null,
    form: { nombre: label, idTipo: idTipoDocumento ?? '', fecha: todayISO(), observaciones: '' },
    subiendo: false,
    validando: false,
    subido: false,
    error: '',
    nombreSubido: ''
  }
}

const modalSubir = ref(false)
const modalDocsRepo = ref(false)
const docsRepo = ref<RepositorioDoc[]>([])
const docsRepoCargando = ref(false)
const docsRepoError = ref('')
const modalSubirRepo = ref(false)
const repoSubiendo = ref(false)
const repoReemplazando = ref<RepositorioDoc | null>(null)
const repoUpload = ref({ file: null as File | null, idTipo: '' as string | number, nombre: '', fecha: todayISO(), observaciones: '', error: '' })
const docs = ref<DocSlot[]>([
  nuevoSlot('edan-firmado', 'Formulario EDAN firmado', 6),
  nuevoSlot('formulario-rida', 'Formulario RIDA', 74),
  nuevoSlot('informe-tecnico', 'Informe técnico del municipio', 2),
  nuevoSlot('informe-financiero', 'Informe técnico financiero del municipio', 3),
  nuevoSlot('declaratoria', 'Declaratoria de desastre', 18)
])
/** Modal de carga de un documento: apunta al slot que se está llenando. */
const modalDoc = ref<DocSlot | null>(null)
const modalValidacion = ref(false)
const validacion = ref<{ tipo: 'con' | 'sin' | 'error'; detalle: string; mensaje: string } | null>(null)
const tipos = ref<any[]>([])
/** Slot en proceso en el modal de validación de firma. */
const docValidando = ref<DocSlot | null>(null)

const todosSubidos = computed(() => docs.value.every((d) => d.subido))
const subiendoGlobal = computed(() => docs.value.some((d) => d.subiendo || d.validando))
/** Creación del expediente de ayuda humanitaria en curso (una por municipio). */
const enviandoSolicitud = ref(false)

/** Ya existe una solicitud de ayuda humanitaria para este RIDA. */
const solicitudAyudaExiste = computed(() => idSolicitudAyuda.value != null)

function formDocValido(d: DocSlot | null): boolean {
  return (
    !!d?.file &&
    !!d.form.nombre.trim() &&
    !!d.form.idTipo &&
    !!d.form.fecha &&
    !!d.form.observaciones.trim() &&
    !!evento.value?.idEventoRida
  )
}

/**
 * Detecta los documentos ya subidos al evento RIDA y marca los slots del modal
 * ("Solicitud de asistencia" / "Informe de validación") con su estado real.
 */
async function detectarSlotsYaCargados() {
  const ev = evento.value
  if (!ev?.idEventoRida) return
  try {
    const docsYa = await repositorioService.listarDocumentosEventoRida(Number(ev.idEventoRida))
    for (const d of docsYa) {
      const idTipo = Number(d.id_tipo_documento ?? d.tipo_documento?.id ?? 0)
      if (!idTipo) continue
      const slot = docs.value.find((x) => x.idTipoDocumento === idTipo)
      if (!slot || slot.subido) continue
      slot.subido = true
      slot.nombreSubido = docNombre(d)
      slot.form.idTipo = idTipo
      if (d.nombre_documento) slot.form.nombre = docNombre(d)
      if (d.fecha_documento) slot.form.fecha = String(d.fecha_documento).slice(0, 10)
      if (d.observaciones) slot.form.observaciones = String(d.observaciones)
    }
  } catch {
    /* detección silenciosa */
  }
}

/**
 * Resumen legible de un error de API: `detail` del backend si existe; si no,
 * HTTP status + URL + trozo del cuerpo crudo (cuando el servidor revienta sin
 * JSON útil, `e.message` decía solo "Request failed with status code 500" y no
 * permitía diagnosticar qué petición ni por qué falló).
 */
function apiError(e: any, fallback = 'Error inesperado.'): string {
  const detail = e?.response?.data?.detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) return detail.map((d: any) => d?.msg || d?.message || JSON.stringify(d)).join(' · ')
  const st = e?.response?.status
  const url = e?.config?.url || ''
  let body = ''
  const raw = e?.response?.data
  if (raw && typeof raw === 'object') { try { body = JSON.stringify(raw).slice(0, 180) } catch { body = '' } }
  else if (typeof raw === 'string' && raw.trim()) body = raw.trim().slice(0, 180)
  if (st) return `HTTP ${st}${url ? ' en ' + url : ''}${body ? ' — ' + body : ''}`
  return e?.message || fallback
}

/**
 * Carga el catálogo de tipos de documento (GET /repositorio/tipos) y lo deja
 * ordenado por nombre. Idempotente: no repite la petición si ya está cargado.
 * Lo consumen los dos modales de subida (`modalSubir` y `modalSubirRepo`), que
 * comparten el `ref` `tipos` en sus `<select>`. Devuelve false si la API falló.
 */
let tiposUltimoError = ''
async function cargarTiposCatalogo(): Promise<boolean> {
  if (tipos.value.length) return true
  try {
    tipos.value = (await repositorioService.listarTipos()).sort((a: any, b: any) =>
      String(a.nombre || '').localeCompare(String(b.nombre || ''))
    )
    tiposUltimoError = ''
    return tipos.value.length > 0
  } catch (e: any) {
    tipos.value = []
    tiposUltimoError = apiError(e)
    return false
  }
}

async function abrirSubirDocumento() {
  if (docs.value.length === 0) {
    docs.value = [
      nuevoSlot('edan-firmado', 'Formulario EDAN firmado', 6),
      nuevoSlot('formulario-rida', 'Formulario RIDA', 74),
      nuevoSlot('informe-tecnico', 'Informe técnico del municipio', 2),
      nuevoSlot('informe-financiero', 'Informe técnico financiero del municipio', 3),
      nuevoSlot('declaratoria', 'Declaratoria de desastre', 18)
    ]
  }
  validacion.value = null
  await cargarTiposCatalogo()
  await detectarSlotsYaCargados()
  modalSubir.value = true
}

function abrirModalDoc(d: DocSlot) {
  if (d.subido) {
    const reemplazo = nuevoSlot(d.id, d.label)
    const i = docs.value.findIndex((x) => x.id === d.id)
    if (i >= 0) docs.value[i] = reemplazo
    modalDoc.value = reemplazo
    return
  }
  modalDoc.value = d
}

function cerrarModalDoc() {
  const d = modalDoc.value
  if (!d || d.subiendo || d.validando) return
  modalDoc.value = null
}

function cerrarSubir() {
  if (subiendoGlobal.value) return
  modalSubir.value = false
}

function onFileChange(d: DocSlot | null, e: Event) {
  if (!d) return
  const input = e.target as HTMLInputElement
  d.file = input.files?.[0] || null
  if (d.file && !d.form.nombre) {
    d.form.nombre = d.file.name.replace(/\.[^.]+$/, '')
  }
}

function esPdf(file: File): boolean {
  return file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf'
}

async function detectarFirma(d: DocSlot) {
  const file = d.file
  if (!file) return
  d.error = ''
  if (!esPdf(file)) {
    docValidando.value = d
    validacion.value = {
      tipo: 'error',
      detalle: 'Solo se permiten archivos PDF firmados.',
      mensaje: 'Archivo: ' + file.name
    }
    modalValidacion.value = true
    return
  }
  d.validando = true
  try {
    const resultado = await firmaDigitalService.validarPdf(await fileToBase64(file))
    const n = Number(resultado?.cantidad_firmas ?? resultado?.firmas?.length ?? 0)
    const tipo: 'con' | 'sin' = n > 0 ? 'con' : 'sin'
    validacion.value = {
      tipo,
      detalle: tipo === 'con' ? `Firmas detectadas: ${n}` : 'Sin firmas digitales detectadas.',
      mensaje: resultado?.mensaje || ''
    }
  } catch (e: any) {
    validacion.value = {
      tipo: 'error',
      detalle: 'No se pudo validar la firma del documento.',
      mensaje: e?.message || 'Servicio de validación no disponible.'
    }
  } finally {
    d.validando = false
    docValidando.value = d
    modalValidacion.value = true
  }
}

function tVal(t: any): string {
  return String(t?.id ?? t?.id_tipo_documento ?? '')
}
function tLabel(t: any): string {
  return String(t?.nombre ?? t?.tipo_documento ?? t?.descripcion ?? 'Tipo')
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const res = String(reader.result ?? '')
      const idx = res.indexOf(',')
      resolve(idx >= 0 ? res.slice(idx + 1) : res)
    }
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo.'))
    reader.readAsDataURL(file)
  })
}

async function validarAntesDeSubir(d: DocSlot | null) {
  if (!d || !formDocValido(d) || !d.file) return
  await detectarFirma(d)
}

function cerrarValidacion() {
  if (subiendoGlobal.value) return
  modalValidacion.value = false
  validacion.value = null
  docValidando.value = null
}

function validacionTitulo(): string {
  if (validacion.value?.tipo === 'con') return 'El documento sí tiene firma digital'
  if (validacion.value?.tipo === 'sin') return 'El documento no tiene firma digital'
  return 'No se pudo validar la firma'
}

function validacionIconoClase(): string {
  if (validacion.value?.tipo === 'con') return 'val-con'
  if (validacion.value?.tipo === 'sin') return 'val-sin'
  return 'val-err'
}

async function subirDocumento() {
  const ev = evento.value
  const d = docValidando.value
  if (!d || !ev?.idEventoRida || !d.file || !formDocValido(d)) return
  d.subiendo = true
  d.error = ''
  try {
    await repositorioService.subirDocumentoEventoRida({
      idEventoRida: Number(ev.idEventoRida),
      file: d.file,
      idTipoDocumento: Number(d.form.idTipo),
      nombreDocumento: d.form.nombre.trim(),
      fechaDocumento: d.form.fecha,
      idDepartamento: numId(ev.departamento),
      idProvincia: numId(ev.provincia),
      idMunicipio: numId(ev.municipio),
      observaciones: d.form.observaciones.trim()
    })
    d.subido = true
    d.nombreSubido = d.form.nombre.trim()
    modalValidacion.value = false
    validacion.value = null
    docValidando.value = null
    modalDoc.value = null
    store.notificar(`${d.label} subido correctamente.`, 'ok')
    await cargarDocumentos()
  } catch (e: any) {
    d.error = apiError(e, 'Error al subir el documento.')
    modalValidacion.value = false
    validacion.value = null
    docValidando.value = null
  } finally {
    d.subiendo = false
  }
}

/**
 * Crea el expediente de ayuda humanitaria del RIDA (uno por municipio) y
 * navega al detalle con el motor de aprobación. Si el evento ya tiene una
 * solicitud asociada, se reutiliza en vez de crear un duplicado.
 */
/**
 * Garantiza un expediente AH para el evento: reutiliza el existente (una
 * solicitud por municipio) o lo crea en la etapa que devuelve el backend
 * (`ENVIADA` en v2.60+). Devuelve `null` (con aviso) si no hay modalidad o el
 * backend rechaza la creación. Lo usan el envío y el motor de cálculo.
 */
async function asegurarExpedienteAyuda(): Promise<number | null> {
  /* ¿Ya existe una solicitud para este evento? (una por municipio) */
  if (!idSolicitudAyuda.value) await resolverSolicitudAyuda()
  else if (etapaSolicitudAyuda.value == null) await cargarEtapaSolicitudAyuda()
  if (idSolicitudAyuda.value != null) return idSolicitudAyuda.value

  const ev = evento.value
  if (!ev?.idEventoRida) return null

  await solicitudesStore.cargarCatalogos()
  const modalidad = solicitudesStore.modalidadesActivas.find((m) =>
    /ayuda\s*humanitaria/i.test(m.nombre)
  )
  if (!modalidad) {
    store.notificar('No se encontró la modalidad "Ayuda Humanitaria".', 'error')
    return null
  }

  const nueva = await solicitudesStore.crear({
    idEventoRida: Number(ev.idEventoRida),
    idModalidad: modalidad.idModalidad
  })
  if (!nueva) {
    store.notificar(solicitudesStore.error || 'No se pudo crear la solicitud.', 'error')
    return null
  }
  idSolicitudAyuda.value = nueva.idSolicitud
  etapaSolicitudAyuda.value = String(nueva.etapa ?? 'ENVIADA').toUpperCase()
  return nueva.idSolicitud
}

async function enviarSolicitud() {
  if (!todosSubidos.value || enviandoSolicitud.value) return
  if (!evento.value?.idEventoRida) return

  enviandoSolicitud.value = true
  try {
    const idSol = await asegurarExpedienteAyuda()
    if (idSol == null) return

    /* Crear o reutilizar no inicia el motor: `enviar` lo arranca (v2.60+).
       Si falla, se muestra el motivo real y NO se navega. */
    let enviada = false
    if (solicitudAyudaEsBorrador.value) {
      if (!puedeGestionarSolicitudes(auth.idRol)) {
        store.notificar('Tu rol no puede enviar la solicitud; debe hacerlo el municipio (6/7/8).', 'error')
        return
      }
      enviada = await solicitudesStore.transicionar(idSol, 'enviar')
      if (!enviada) {
        store.notificar(solicitudesStore.error || 'No se pudo enviar la solicitud.', 'error')
        return
      }
      etapaSolicitudAyuda.value = 'EN_APROBACION'
    }

    modalSubir.value = false
    store.notificar(
      enviada ? 'Solicitud de ayuda humanitaria enviada e iniciada.' : 'El expediente ya estaba en el motor.',
      'ok'
    )
    await irAlMotor()
  } finally {
    enviandoSolicitud.value = false
  }
}

/** Navega al detalle de ayuda humanitaria pasando el `idSolicitud` resuelto. */
async function irAlMotor() {
  await router.push({
    name: 'rida-evento-ayuda-humanitaria',
    params: { id: String(id.value) },
    query: idSolicitudAyuda.value ? { solicitud: String(idSolicitudAyuda.value) } : undefined
  })
}

/* ═══════════ Motor de cálculo · consolidado por localidad ═══════════ */

const motorModalAbierto = ref(false)
const motorCargando = ref(false)
const pdfCargando = ref(false)
const motorError = ref('')
const motorResultado = ref<CalculoPreview | null>(null)

/** Coacciona un decimal del backend (string) a número; `null` si no aplica. */
function toNum(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Formato de números en pantalla (mismo criterio que `DeterminacionArticulos`). */
function num(v: unknown): string {
  if (v === null || v === undefined || v === '') return '—'
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('es-BO', { maximumFractionDigits: 3 })
}

function mensajeErrorMotor(e: unknown, fallback = 'No se pudo ejecutar el motor de cálculo.'): string {
  const detail = (e as any)?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d.msg || d.message || JSON.stringify(d)).join(' · ')
  }
  if (typeof detail === 'string') return detail
  return (e as any)?.message || fallback
}

/** Pesos/volumen unitarios por artículo, para derivar filas sin totales. */
const motorUnitarios = computed(() => {
  const m = new Map<number, { peso: number | null; volumen: number | null }>()
  for (const a of motorResultado.value?.articulos ?? []) {
    m.set(a.idArticulo, { peso: toNum(a.pesoUnitarioKg), volumen: toNum(a.volumenUnitarioM3) })
  }
  return m
})

const motorLocalidades = computed<CalculoLocalidad[]>(() => motorResultado.value?.localidades ?? [])

/** Total por artículo: el del backend; si no viene, se suma desde `localidades[]`. */
const motorArticulos = computed<CalculoArticulo[]>(() => {
  const backend = motorResultado.value?.articulos ?? []
  if (backend.length) return backend

  const m = new Map<number, CalculoArticulo>()
  for (const f of motorLocalidades.value) {
    const q = toNum(f.cantidad) ?? 0
    const p = pesoDe(f)
    const v = volumenDe(f)
    const prev = m.get(f.idArticulo)
    if (prev) {
      prev.cantidad = (toNum(prev.cantidad) ?? 0) + q
      prev.pesoTotalKg = (toNum(prev.pesoTotalKg) ?? 0) + (p ?? 0)
      prev.volumenTotalM3 = (toNum(prev.volumenTotalM3) ?? 0) + (v ?? 0)
    } else {
      m.set(f.idArticulo, {
        idArticulo: f.idArticulo,
        articulo: f.articulo,
        unidad: f.unidad,
        cantidad: q,
        idRegla: null,
        detalles: null,
        pesoTotalKg: p,
        volumenTotalM3: v
      })
    }
  }
  return [...m.values()]
})

function pesoUnitarioDe(idArticulo: number): number | null {
  return motorUnitarios.value.get(idArticulo)?.peso ?? null
}

/** Peso total de una fila: el del backend o derivado (cantidad × unitario). */
function pesoDe(f: CalculoLocalidad | CalculoArticulo): number | null {
  const directo = toNum(f.pesoTotalKg)
  if (directo !== null) return directo
  const unitario = toNum((f as CalculoArticulo).pesoUnitarioKg) ?? pesoUnitarioDe(f.idArticulo)
  const q = toNum(f.cantidad)
  return unitario !== null && q !== null ? unitario * q : null
}

/** Volumen total de una fila: el del backend o derivado (cantidad × unitario). */
function volumenDe(f: CalculoLocalidad | CalculoArticulo): number | null {
  const directo = toNum(f.volumenTotalM3)
  if (directo !== null) return directo
  const unitario =
    toNum((f as CalculoArticulo).volumenUnitarioM3) ??
    motorUnitarios.value.get(f.idArticulo)?.volumen ??
    null
  const q = toNum(f.cantidad)
  return unitario !== null && q !== null ? unitario * q : null
}

/** Necesidad por localidad, agrupada en el orden en que la mandó el backend. */
const motorPorLocalidad = computed<{ localidad: string; filas: CalculoLocalidad[] }[]>(() => {
  const grupos = new Map<string, CalculoLocalidad[]>()
  for (const f of motorLocalidades.value) {
    const k = f.localidad || 'Sin localidad'
    const arr = grupos.get(k)
    if (arr) arr.push(f)
    else grupos.set(k, [f])
  }
  return [...grupos].map(([localidad, filas]) => ({ localidad, filas }))
})

const hayPeso = computed(() =>
  [...motorLocalidades.value, ...motorArticulos.value].some((f) => pesoDe(f) !== null)
)
const hayVolumen = computed(() =>
  [...motorLocalidades.value, ...motorArticulos.value].some((f) => volumenDe(f) !== null)
)

function totalDe(fila: (f: CalculoLocalidad | CalculoArticulo) => number | null): number | null {
  const base = motorResultado.value?.articulos.length
    ? motorResultado.value.articulos
    : [...motorLocalidades.value, ...motorArticulos.value]
  const ns = base.map(fila).filter((n): n is number => n !== null)
  if (!ns.length) return null
  return Math.round(ns.reduce((a, b) => a + b, 0) * 1000) / 1000
}

const motorTotalPeso = computed(() => totalDe(pesoDe))
const motorTotalVolumen = computed(() => totalDe(volumenDe))

/**
 * Abre el consolidado: resuelve (o crea) el expediente AH y ejecuta el motor
 * `POST /{id}/motor-calculo`, que **guarda** los artículos del expediente.
 */
/** Etapas desde las que `POST /motor-calculo` ya no reclama «motor iniciado». */
const ETAPAS_CON_MOTOR_AH = [
  'EN_APROBACION',
  'APROBADA',
  'AUTORIZADA',
  'EN_PREPARACION',
  'PREPARADA',
  'DESPACHADA',
  'EN_TRANSITO',
  'RECIBIDA',
  'EN_DISTRIBUCION',
  'ENTREGADA',
  'CERRADA'
]

/** Motivo legible cuando el expediente no puede entrar al motor. */
const MOTIVO_BLOQUEO: Record<string, string> = {
  BORRADOR:
    'La solicitud sigue en borrador: envíala desde el evento RIDA para iniciar la aprobación.',
  ENVIADA:
    'La solicitud está enviada pero el motor aún no inició: vuelve a enviarla para arrancar la aprobación.',
  RECHAZADA: 'La solicitud fue rechazada y no admite más acciones.',
  CERRADA: 'La solicitud está cerrada y no admite más acciones.'
}

/** Lee la etapa real del expediente tal como la ve el backend. */
async function refrescarEtapa(): Promise<string> {
  await cargarEtapaSolicitudAyuda()
  return String(etapaSolicitudAyuda.value ?? solicitudesStore.solicitud?.etapa ?? '').toUpperCase()
}

/**
 * `POST /motor-calculo` exige etapa `EN_APROBACION`. Si el expediente está en
 * `ENVIADA` (creado y aún sin motor), `POST /{id}/enviar` lo inicia en una sola
 * llamada; si ya está en el motor, se continúa sin tocar la etapa.
 */
async function prepararMotor(): Promise<number | null> {
  const idSol = await asegurarExpedienteAyuda()
  if (idSol == null) return null

  let etapa = await refrescarEtapa()
  if (!ETAPAS_CON_MOTOR_AH.includes(etapa)) {
    /* Envío idempotente: arranca el motor desde BORRADOR/ENVIADA. */
    const ok = await solicitudesStore.transicionar(idSol, 'enviar')
    if (ok) {
      timelineKey.value++
      etapa = await refrescarEtapa()
    }
  }

  if (ETAPAS_CON_MOTOR_AH.includes(etapa)) return idSol

  const motivo =
    solicitudesStore.error ||
    MOTIVO_BLOQUEO[etapa] ||
    `El expediente está en «${etapa || 'estado desconocido'}»; el motor de cálculo solo corre desde EN APROBACIÓN.`
  motorError.value = motivo
  store.notificar(motivo, 'error')
  return null
}

async function _abrirMotorCalculo() {
  if (motorCargando.value) return

  motorModalAbierto.value = true
  motorCargando.value = true
  motorError.value = ''
  motorResultado.value = null
  try {
    const idSol = await prepararMotor()
    if (idSol == null) return
    motorResultado.value = await ayudaHumanitariaService.ejecutarMotor(idSol, true)
    timelineKey.value++
  } catch (e: unknown) {
    motorError.value = mensajeErrorMotor(e)
  } finally {
    motorCargando.value = false
  }
}

function cerrarMotor() {
  if (motorCargando.value) return
  motorModalAbierto.value = false
}

function exportarMotorExcel() {
  const calc = motorResultado.value
  if (!calc || !motorArticulos.value.length) return

  exportarConsolidadoMotorExcel(
    {
      ...calc,
      articulos: motorArticulos.value,
      localidades: motorLocalidades.value.map((f) => ({
        ...f,
        pesoTotalKg: pesoDe(f),
        volumenTotalM3: volumenDe(f)
      }))
    },
    {
      codigoRida: codigoRida.value,
      municipio: evento.value?.municipio?.nombre ?? null,
      departamento: evento.value?.departamento?.nombre ?? null
    },
    `RIDA_${codigoRida.value || id.value}_consolidado_motor.xlsx`
  )
}

/**
 * Monta el PDF del estimado combinando la respuesta del motor con el reporte
 * del RIDA (censo por localidad: familias, integrantes y necesidades) y lo
 * descarga con el mismo formato que el resto de PDFs del módulo RIDA.
 */
async function descargarEstimado(calc: CalculoPreview): Promise<void> {
  let reporte: EventoReporte | null = null
  const idEv = Number(evento.value?.idEventoRida || 0)
  if (idEv) {
    try {
      reporte = await ridaEventosService.reporteEvento(idEv)
    } catch {
      reporte = null
    }
  }

  const datos = construirDatosMotorCalculo(reporte, calc, {
    idEventoRida: idEv || id.value,
    codigoRida: codigoRida.value,
    solicitud: idSolicitudAyuda.value != null ? `#${idSolicitudAyuda.value}` : null,
    municipio: evento.value?.municipio?.nombre ?? null,
    departamento: evento.value?.departamento?.nombre ?? null
  })

  await descargarPdfMotorCalculo(datos)
}

/** Botón de cabecera: ejecuta el motor y descarga el PDF del estimado. */
async function _generarPdfEstimado() {
  if (motorCargando.value || pdfCargando.value) return

  pdfCargando.value = true
  motorError.value = ''
  try {
    const idSol = await prepararMotor()
    if (idSol == null) return

    const calc = await ayudaHumanitariaService.ejecutarMotor(idSol, true)
    motorResultado.value = calc

    if (!calc?.calculados?.length) {
      store.notificar('El motor no devolvió artículos calculados para este expediente.', 'error')
      return
    }
    await descargarEstimado(calc)
    timelineKey.value++
    store.notificar('PDF del estimado generado correctamente.', 'ok')
  } catch (e: unknown) {
    const msg = mensajeErrorMotor(e, 'No se pudo generar el PDF del estimado.')
    motorError.value = msg
    store.notificar(msg, 'error')
  } finally {
    pdfCargando.value = false
  }
}

/** Botón «Descargar PDF» del modal: reusa el último cálculo en pantalla. */
async function descargarPdfDesdeModal() {
  const calc = motorResultado.value
  if (!calc || pdfCargando.value) return

  pdfCargando.value = true
  try {
    await descargarEstimado(calc)
    store.notificar('PDF del estimado generado correctamente.', 'ok')
  } catch (e: unknown) {
    const msg = mensajeErrorMotor(e, 'No se pudo generar el PDF del estimado.')
    motorError.value = msg
    store.notificar(msg, 'error')
  } finally {
    pdfCargando.value = false
  }
}

/** ID geográfico de un objeto `Record<string,any>` del evento (`id` o `id_*`). */
function numId(obj: any): number | null {
  const v = Number(obj?.id ?? obj?.id_departamento ?? obj?.id_provincia ?? obj?.id_municipio)
  return Number.isFinite(v) && v > 0 ? v : null
}

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const totalFamiliasEvento = computed(() => evento.value?.nFamilias ?? 0)
const totalIntegrantesEvento = computed(() => evento.value?.nIntegrantes ?? 0)
const totalNecesidadesEvento = computed(() => evento.value?.nNecesidades ?? 0)
const totalLocalidadesEvento = computed(() => evento.value?.numLocalidades ?? localidades.value.length)

const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  return localidades.value.filter((l) => {
    if (filtroEstado.value !== 'todos' && claveEstadoFormularioDe(l) !== filtroEstado.value) return false
    if (!q) return true
    return [l.localidad, l.municipioNombre, l.departamentoNombre]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

function claveEstadoFormularioDe(l: LocalidadEvento): ClaveEstadoFormulario {
  return claveEstadoFormulario(l.estadoCodigo || l.estadoNombre)
}

function conteo(clave: ClaveEstadoFormulario): number {
  return localidades.value.filter((l) => claveEstadoFormularioDe(l) === clave).length
}

function etiquetaAccion(l: LocalidadEvento): string {
  const k = claveEstadoFormularioDe(l)
  if (k === 'cerrado') return 'Ver registro'
  if (k === 'proceso') return 'Continuar empadronamiento'
  return 'Registrar familias'
}

function limpiarFiltros() {
  busqueda.value = ''
  filtroEstado.value = 'todos'
}

function fecha(f: string | null | undefined): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

/** Hora del evento en formato corto (HH:MM). Acepta ISO completo u hora simple. */
function horaCorta(h: string | null | undefined): string {
  if (!h) return '—'
  // Si viene como ISO completo, extrae solo la parte de hora.
  const s = String(h)
  const m = s.match(/(\d{2}):(\d{2})/)
  return m ? `${m[1]}:${m[2]}` : s
}

function abrirFormulario(l: LocalidadEvento) {
  if (!l.idFormulario) return
  router.push({ name: 'rida-formulario-detalle', params: { id: String(l.idFormulario) } })
}

/* ═══════ Exportar RIDA (consolidado oficial desde la API) ═══════ */
const exportarCargando = ref(false)
const exportarError = ref('')
const exportarModalAbierto = ref(false)
const exportarHtml = ref('')
const exportarNombre = ref('')
const exportarProgreso = ref('')

const PENDIENTE_RIDA_KEY = 'rida_export_pendiente'

/**
 * Mismo comportamiento que "Exportar PDF" del EDAN consolidado: marca la
 * solicitud en sessionStorage y recarga la página; al terminar de cargar,
 * `onMounted` detecta el pendiente y lanza `generarPreviewRida()`.
 */
function abrirExportarRida() {
  if (!evento.value || exportarCargando.value) return
  try {
    sessionStorage.setItem(PENDIENTE_RIDA_KEY, JSON.stringify({ idEvento: id.value }))
  } catch { /* storage no disponible */ }
  window.location.reload()
}

/**
 * Abre el modal al instante y va mostrando el progreso de descarga:
 * `GET /rida/evento/reporte` (1/3), `GET /rida/evento/{id}/integrantes` (2/3,
 * con reintento por código si el id numérico da 404) y generación del HTML
 * (3/3). El padrón de integrantes es opcional: si falla, el PDF se genera sin
 * esa sección y se avisa con un alert.
 */
async function generarPreviewRida() {
  const e = evento.value
  if (!e || exportarCargando.value) return
  exportarCargando.value = true
  exportarError.value = ''
  exportarHtml.value = ''
  exportarModalAbierto.value = true
  try {
    exportarProgreso.value = '1/3 · Descargando reporte consolidado del evento…'
    const reporte = await ridaEventosService.reporteEvento(id.value)

    exportarProgreso.value = '2/3 · Descargando padrón de integrantes…'
    let integrantes: EventoIntegrantes | null = null
    try {
      try {
        integrantes = await ridaEventosService.integrantesEvento(id.value)
      } catch (errInt: any) {
        if (errInt?.response?.status === 404 && e.codigo) {
          integrantes = await ridaEventosService.integrantesEvento(String(e.codigo))
        } else {
          throw errInt
        }
      }
    } catch (errInt2: any) {
      exportarError.value = 'El PDF se generó sin el padrón de integrantes: '
        + (errInt2?.response?.data?.detail || errInt2?.message || 'endpoint no disponible')
    }

    exportarProgreso.value = '3/3 · Generando documento…'
    const resultado = generarHtmlFormularioRida(reporte, integrantes)
    exportarNombre.value = resultado.nombreArchivo
    exportarHtml.value = resultado.html
  } catch (e2: any) {
    exportarError.value = e2?.response?.data?.detail || e2?.message || 'No se pudo generar el reporte consolidado.'
    exportarModalAbierto.value = false
  } finally {
    exportarCargando.value = false
    exportarProgreso.value = ''
  }
}

/* ═══════ Documentos del repositorio (EDAN + RIDA) ═══════ */
const documentos = ref<RepositorioDoc[]>([])
const docsCargando = ref(false)
const docsError = ref('')
const docsAbriendo = ref<string | null>(null)

/**
 * Carga la franja de documentos mezclando:
 *  - PDFs del RIDA (`GET /repositorio/rida/eventos/{id_evento_rida}/documentos`)
 *  - PDFs del EDAN (`GET /repositorio/edan/{id_edan}/documentos`) para su
 *    visualización; estos quedan en modo solo lectura.
 */
async function cargarDocumentos() {
  const eventoActual = evento.value
  if (!eventoActual?.idEventoRida) return
  documentos.value = []
  docsCargando.value = true
  docsError.value = ''
  try {
    const [deRida, deEdan] = await Promise.all([
      repositorioService.listarDocumentosEventoRida(Number(eventoActual.idEventoRida)),
      eventoActual.idEdan
        ? repositorioService.listarDocumentosEdan(Number(eventoActual.idEdan)).then((lista) => lista.filter(soloEdan))
        : Promise.resolve<RepositorioDoc[]>([])
    ])
    const vistos = new Set<string>()
    const combinados: RepositorioDoc[] = []
    for (const d of [...deRida, ...deEdan]) {
      const k = String(d.id_documento ?? d.idDocumento ?? '')
      if (k && vistos.has(k)) continue
      if (k) vistos.add(k)
      combinados.push(d)
    }
    documentos.value = combinados
  } catch (e: any) {
    docsError.value =
      'No se pudieron cargar los documentos' + (e?.message ? `: ${e.message}` : '.')
  } finally {
    docsCargando.value = false
  }
}

function docTieneFirma(d: RepositorioDoc): boolean {
  const rf = parseResultadoFirma(d.resultado_firma ?? d.resultadoFirma)
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? rf?.cantidad_firmas ?? 0)
  return d.tiene_firma_digital === true || d.tieneFirmaDigital === true || n > 0
}

async function cargarDocsRepo() {
  const ev = evento.value
  if (!ev?.idEventoRida) return
  docsRepoCargando.value = true
  docsRepoError.value = ''
  try {
    docsRepo.value = await repoDocsDeEvento(ev.idEventoRida, ev.idEdan)
  } catch (e: any) {
    docsRepoError.value = 'No se pudieron cargar los documentos' + (e?.message ? `: ${e.message}` : '.')
  } finally {
    docsRepoCargando.value = false
  }
}

function cerrarDocsRepo() {
  modalDocsRepo.value = false
}

async function verDocRepo(d: RepositorioDoc) {
  const idDoc = Number(d.id_documento ?? d.idDocumento)
  if (!idDoc) return
  try {
    const blob = await repositorioService.descargarDocumento(idDoc)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
  } catch (e: any) {
    alert(e?.response?.data?.detail || e?.message || 'No se pudo abrir el documento.')
  }
}

function esDocumentoMio(d: RepositorioDoc): boolean {
  const uploader = uploaderDeRepoDoc(d)
  const yo = Number(auth.userId ?? 0)
  return !!uploader && !!yo && uploader === yo
}

async function abrirSubirRepoDoc() {
  if (evento.value?.anulado) {
    store.notificar('Este RIDA está anulado y no admite documentos.', 'error')
    return
  }
  repoReemplazando.value = null
  repoUpload.value = { file: null, idTipo: '', nombre: '', fecha: todayISO(), observaciones: '', error: '' }
  modalSubirRepo.value = true
  // El <select> de "Tipo de documento" consume `tipos`: sin el catálogo no hay
  // opciones y "Subir" queda deshabilitado (repoFormValido exige idTipo).
  const ok = await cargarTiposCatalogo()
  if (!ok && modalSubirRepo.value) {
    repoUpload.value.error = 'No se pudo cargar el catálogo de tipos de documento'
      + (tiposUltimoError ? `: ${tiposUltimoError}` : ' (GET /repositorio/tipos devolvió 0 tipos).')
  }
}

async function abrirReemplazarRepoDoc(d: RepositorioDoc) {
  if (evento.value?.anulado) {
    store.notificar('Este RIDA está anulado y no admite documentos.', 'error')
    return
  }
  if (!esDocumentoMio(d)) {
    store.notificar('Solo quien subió el documento puede reemplazarlo.', 'error')
    return
  }
  const raw: any = d
  const tipoId = raw.id_tipo_documento ?? raw.idTipoDocumento ?? raw.tipo_documento?.id ?? raw.tipoDocumento?.id ?? ''
  repoReemplazando.value = d
  repoUpload.value = {
    file: null,
    idTipo: tipoId === '' || tipoId == null ? '' : Number(tipoId),
    nombre: String(raw.nombre_documento ?? raw.nombreDocumento ?? raw.nombre_original ?? raw.nombreOriginal ?? ''),
    fecha: todayISO(),
    observaciones: `Nueva versión de: ${String(raw.nombre_documento ?? raw.nombreDocumento ?? 'documento')}`,
    error: ''
  }
  modalSubirRepo.value = true
  const ok = await cargarTiposCatalogo()
  if (!ok && modalSubirRepo.value) {
    repoUpload.value.error = 'No se pudo cargar el catálogo de tipos de documento'
      + (tiposUltimoError ? `: ${tiposUltimoError}` : ' (GET /repositorio/tipos devolvió 0 tipos).')
  }
}

function cerrarSubirRepo() {
  if (repoSubiendo.value) return
  modalSubirRepo.value = false
  repoReemplazando.value = null
}

function onRepoFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const f = input.files?.[0] || null
  repoUpload.value.file = f
  if (f && !repoUpload.value.nombre) repoUpload.value.nombre = f.name.replace(/\\.[^.]+$/, '')
}

const repoFormValido = computed(() => {
  const u = repoUpload.value
  return !!u.file && !!u.nombre.trim() && !!u.idTipo && !!u.fecha && !!u.observaciones.trim() && !!evento.value?.idEventoRida
})

async function subirRepoDoc() {
  const ev = evento.value
  const u = repoUpload.value
  if (!ev?.idEventoRida || !u.file || !repoFormValido.value) return
  const reemplazo = repoReemplazando.value
  if (reemplazo && !esDocumentoMio(reemplazo)) {
    u.error = 'Solo quien subió el documento puede reemplazarlo.'
    return
  }
  repoSubiendo.value = true
  u.error = ''
  try {
    await repositorioService.subirDocumentoEventoRida({
      idEventoRida: Number(ev.idEventoRida),
      file: u.file,
      idTipoDocumento: Number(u.idTipo),
      nombreDocumento: u.nombre.trim(),
      fechaDocumento: u.fecha,
      idDepartamento: numId(ev.departamento),
      idProvincia: numId(ev.provincia),
      idMunicipio: numId(ev.municipio),
      observaciones: u.observaciones.trim()
    })

    if (reemplazo) {
      const oldId = Number((reemplazo as any).id_documento ?? (reemplazo as any).idDocumento)
      if (oldId) {
        try {
          await repositorioService.eliminarDocumentoHard(oldId)
        } catch (e: any) {
          store.notificar(
            'El nuevo documento se subió, pero no se pudo eliminar el anterior: ' + apiError(e, 'error desconocido'),
            'error'
          )
        }
      }
    }

    modalSubirRepo.value = false
    repoReemplazando.value = null
    await cargarDocsRepo()
    await cargarDocumentos()
    store.notificar(reemplazo ? 'Documento reemplazado correctamente.' : 'Documento subido correctamente.', 'ok')
  } catch (e: any) {
    u.error = apiError(e, 'Error al subir el documento.')
  } finally {
    repoSubiendo.value = false
  }
}

async function eliminarRepoDoc(d: RepositorioDoc) {
  if (evento.value?.anulado) {
    store.notificar('Este RIDA está anulado y no admite documentos.', 'error')
    return
  }
  if (!esDocumentoMio(d)) {
    store.notificar('Solo quien subió el documento puede eliminarlo.', 'error')
    return
  }
  const id = Number((d as any).id_documento ?? (d as any).idDocumento)
  if (!id) return
  const nombre = docNombre(d)
  const firmado = docTieneFirma(d)
  const msg = firmado
    ? `El documento "${nombre}" tiene firma registrada. Si lo eliminas, se perderá esa evidencia. ¿Deseas eliminarlo?`
    : `¿Eliminar el documento "${nombre}"?`
  if (!window.confirm(msg)) return
  try {
    await repositorioService.eliminarDocumentoHard(id)
    await cargarDocsRepo()
    await cargarDocumentos()
    store.notificar('Documento eliminado.', 'ok')
  } catch (e: any) {
    store.notificar(apiError(e, 'No se pudo eliminar el documento.'), 'error')
  }
}

function docId(d: RepositorioDoc): string {
  return String(d.id_documento ?? d.idDocumento ?? d.nombre_documento ?? '')
}

function docNombre(d: RepositorioDoc): string {
  return String(d.nombre_documento ?? d.nombreDocumento ?? 'documento.pdf')
}

function docMeta(d: RepositorioDoc): string {
  return String(d.fecha_documento ?? d.fechaDocumento ?? '')
}

/** Nombre del tipo de documento (badge). Espejo de DocumentosView. */
function docTipoNombre(d: RepositorioDoc): string {
  if (d.tipo_nombre) return String(d.tipo_nombre)
  const td = d.tipo_documento ?? d.tipoDocumento
  if (td && typeof td === 'object') return td.nombre || 'Documento'
  if (typeof td === 'string' && td) return td
  return 'Documento'
}

interface BadgeFirma { clase: 'sig-ok' | 'sig-none'; label: string; tooltip: string }

/** Badge de estado de firma digital del documento. */
function docFirmaBadge(d: RepositorioDoc): BadgeFirma {
  const rf = parseResultadoFirma(d.resultado_firma ?? d.resultadoFirma)
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? rf?.cantidad_firmas ?? 0)
  const tiene = d.tiene_firma_digital === true || d.tieneFirmaDigital === true || n > 0
  const fecha = d.fecha_validacion_firma || d.fechaValidacionFirma
  const fechaTxt = fecha
    ? ' · Validado ' + new Date(fecha).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : ''
  if (tiene) {
    const total = Math.max(n, 1)
    return {
      clase: 'sig-ok',
      label: `Firmado · ${total} ${total === 1 ? 'firma' : 'firmas'}`,
      tooltip: (rf?.mensaje || `Documento con firma digital (${total} ${total === 1 ? 'firma' : 'firmas'})`) + fechaTxt
    }
  }
  return { clase: 'sig-none', label: 'Sin firma', tooltip: (rf?.mensaje || 'Sin registro de validación de firma') + fechaTxt }
}

/* ═══════ Modal de firmas digitales ═══════ */
const firmaInfo = ref<RepositorioDoc | null>(null)

function verFirma(d: RepositorioDoc) { firmaInfo.value = d }

const firmaResumen = computed(() => {
  const d = firmaInfo.value
  if (!d) return null
  return parseResultadoFirma(d.resultado_firma ?? d.resultadoFirma)
})
const firmaOk = computed(() => {
  const rf = firmaResumen.value
  if (!rf) return false
  return rf.finalizado !== false && rf.tipoRespuesta === 'Exito'
})
const firmaCantidad = computed(() => {
  const d = firmaInfo.value
  if (!d) return 0
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? firmaResumen.value?.cantidad_firmas)
  if (Number.isFinite(n) && n > 0) return n
  return Array.isArray(firmaResumen.value?.firmas) ? firmaResumen.value!.firmas.length : 0
})
const firmaMensaje = computed(() => firmaResumen.value?.mensaje || '')
const firmaHash = computed(() => firmaResumen.value?.codigoHash || '')
const firmaFechaValidacion = computed(() => {
  const d = firmaInfo.value
  const f = d?.fecha_validacion_firma ?? d?.fechaValidacionFirma
  if (!f) return ''
  const dt = new Date(String(f))
  if (Number.isNaN(dt.getTime())) return String(f)
  return dt.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + dt.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' })
})
const nombreFirmaDoc = computed(() => {
  const d = firmaInfo.value
  return d ? String(d.nombre_documento ?? d.nombreDocumento ?? 'Documento') : ''
})
const firmasDetalle = computed<any[]>(() => {
  const rf = firmaResumen.value
  return Array.isArray(rf?.firmas) ? rf!.firmas : []
})

function firmaValida(f: any): boolean {
  return Boolean(f?.noModificado && f?.cadenaConfianza)
}

function checkClase(valor: boolean | undefined): string {
  if (valor === undefined) return 'na'
  return valor ? 'ok' : 'bad'
}

function docOrigen(d: RepositorioDoc): 'edan' | 'rida' {
  const o = String(d.origen ?? '').toLowerCase()
  if (o === 'rida' || o === 'edan') return o
  return d.id_formulario_rida != null ? 'rida' : 'edan'
}

/* ═══════ Visor PDF de documentos del repositorio ═══════ */
const pdfVerVisible = ref(false)
const pdfVerUrl = ref('')
const pdfVerNombre = ref('')
const pdfVerDoc = ref<RepositorioDoc | null>(null)

/** Descarga autenticada del PDF y lo muestra en el modal de previsualización. */
async function abrirDocumento(d: RepositorioDoc) {
  const id = Number(d.id_documento ?? d.idDocumento)
  if (!id) return
  docsAbriendo.value = docId(d)
  try {
    const blob = await repositorioService.descargarDocumento(id)
    if (pdfVerUrl.value) URL.revokeObjectURL(pdfVerUrl.value)
    pdfVerUrl.value = URL.createObjectURL(blob)
    pdfVerNombre.value = docNombre(d)
    pdfVerDoc.value = d
    pdfVerVisible.value = true
  } catch {
    docsError.value = 'No se pudo cargar el documento.'
  } finally {
    docsAbriendo.value = null
  }
}

/** Descarga directa del PDF del repositorio (sin abrir el visor). */
async function descargarDocumento(d: RepositorioDoc) {
  const id = Number(d.id_documento ?? d.idDocumento)
  if (!id) return
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = docNombre(d)
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  } catch {
    docsError.value = 'No se pudo descargar el documento.'
  }
}

function cerrarPdfVer() {
  pdfVerVisible.value = false
  if (pdfVerUrl.value) {
    URL.revokeObjectURL(pdfVerUrl.value)
    pdfVerUrl.value = ''
  }
  pdfVerNombre.value = ''
  pdfVerDoc.value = null
}

/* ═══════ Fotograma del evento (fotos del EDAN vinculado) ═══════
 * El RIDA no guarda fotos propias: se leen del EDAN del que nace usando la
 * API v2 uuid-first (`GET /edan/fotografias?_edan_localidad=id|uuid`) y
 * los bytes se bajan con la cola/caché de api/fotosEdan. La sección y el
 * grupo de impacto se derivan del `tipo_entidad` de cada foto
 * (utils/fotoItems → referenciaFoto). Solo lectura.
 */
interface FotoEvento {
  id: string
  url: string
  localidad: string
  seccion: string
  grupo: string
  detalle: string
}

const fotos = ref<FotoEvento[]>([])
const fotosCargando = ref(false)
const fotosError = ref('')
let fotogramaFirma = ''

async function cargarFotograma() {
  const idEv = evento.value?.idEventoRida
  if (!idEv) return
  fotosCargando.value = true
  fotosError.value = ''
  fotos.value = []
  try {
    const locs = localidades.value.filter((l) => l.idEdanLocalidad != null)
    if (!locs.length) {
      fotosError.value = 'El evento no está vinculado a ninguna localidad del EDAN.'
      return
    }
    // API v2 uuid-first: una fila de edan.fotografias por foto, por id|uuid de localidad
    const pares: Array<{ nombreLocalidad: string; f: any }> = []
    await Promise.all(
      locs.map(async (loc) => {
        const clave = String((loc as any).uuidEdanLocalidad ?? loc.idEdanLocalidad)
        try {
          const { items } = await listarFotos({ id_edan_localidad: clave })
          items.forEach((f: any) => pares.push({ nombreLocalidad: loc.localidad || '', f }))
        } catch { /* localidad sin acceso a fotos: continuar */ }
      })
    )
    if (!pares.length) {
      fotosError.value = 'El EDAN vinculado no tiene fotografías registradas.'
      return
    }
    const vistos = new Set<string>()
    const resueltas = await Promise.all(
      pares.map(async ({ nombreLocalidad, f }) => {
        const uuid = String(f.uuidFotografia ?? '')
        const key = uuid || String(f.urlDescarga ?? '') || String(f.rutaArchivo ?? '')
        if (!key || vistos.has(key)) return null
        vistos.add(key)
        const url = await descargarFotoBlob(urlDescargaFoto(f))
        if (!url) return null
        const ref = referenciaFoto(f.tipoEntidad)
        return { id: key, url, localidad: nombreLocalidad, seccion: ref.seccion, grupo: ref.grupo, detalle: '' } as FotoEvento
      })
    )
    fotos.value = resueltas.filter((f): f is FotoEvento => f !== null)
    if (!fotos.value.length) fotosError.value = 'No se pudieron cargar las fotografías.'
  } catch {
    fotosError.value = 'No se pudieron cargar las fotografías del EDAN.'
  } finally {
    fotosCargando.value = false
  }
}

/** Carga el fotograma cuando la vista entra en modo Ayuda humanitaria y el
 *  evento con sus localidades ya está resuelto. Evita recargar si nada cambió. */
watch(
  [() => evento.value?.idEventoRida, () => localidades.value.length],
  ([idEv, nLoc]) => {
    if (!idEv || !nLoc) return
    const firma = `${idEv}|${nLoc}`
    if (firma === fotogramaFirma) return
    fotogramaFirma = firma
    cargarFotograma()
  },
  { immediate: true }
)


const rolActualId = computed(() => {
  const v = (auth as any).idRol ?? (auth as any).id_rol ?? (auth as any).user?.idRol ?? (auth as any).user?.id_rol ?? null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
})
const rolActualNombre = computed(() => {
  const fromAuth = String((auth as any).rol ?? (auth as any).user?.rol ?? '').trim()
  if (fromAuth) return fromAuth
  const id = rolActualId.value
  const map: Record<number, string> = { 1:'Superadmin',2:'Admin',3:'VIDECI Regional',4:'UGR Sectores',5:'DGR Gobernacion',6:'UGR Municipio',7:'Responsable Local',8:'Alcalde',9:'VIDECI Departamental',14:'Encargado de Almacén',18:'Sistemas' }
  return id != null ? (map[id] || `Rol ${id}`) : 'Usuario'
})

type PerfilManual = 'ugr' | 'videci3' | 'videci9' | 'almacen' | 'general'
const perfilManual = computed<PerfilManual>(() => {
  const id = rolActualId.value
  if (id === 6) return 'ugr'
  if (id === 3) return 'videci3'
  if (id === 9) return 'videci9'
  if (id === 14) return 'almacen'
  return 'general'
})

  // Fuente: ManualAyudaHumanitaria.md (motor BD workflow_nivel AYUDA_HUMANITARIA)
  const rolAprueba: Record<string, string> = {
    evaluacion: 'VIDECI Regional (3) o VIDECI Departamental (9)',
    determinacion: 'VIDECI Regional (3) o VIDECI Departamental (9)',
    autorizacion: 'VIDECI Regional (3) o VIDECI Departamental (9)',
    despacho: 'Encargado de Almacén (14) y VIDECI Departamental (9) (preparación de orden: 14,3,9)',
    entrega: 'UGR Municipio (6), VIDECI Departamental (9) o VIDECI Regional (3)',
    cierre: 'VIDECI Regional (3) o VIDECI Departamental (9)',
  }

  function rolApruebaPaso(key: string): string {
    return rolAprueba[key] || 'Rol responsable'
  }

  function esMiPaso(key: string): boolean {
    const p = perfilManual.value
    if (p === 'ugr') return ['entrega'].includes(key) // UGR confirma recepción/acta (nivel 6). Pre-motor: registra/envía solicitud.
    if (p === 'videci3') return ['evaluacion', 'determinacion', 'autorizacion', 'almacen', 'despacho', 'entrega', 'cierre'].includes(key)
    if (p === 'videci9') return ['evaluacion', 'determinacion', 'autorizacion', 'almacen', 'despacho', 'entrega', 'cierre'].includes(key)
    if (p === 'almacen') return ['almacen', 'despacho'].includes(key) // Encargado de Almacén (14): niveles 4 y 5
    return true
  }

  /** Manual y flujo usan ahora las mismas claves de nivel (1:1 con el motor). */
  function manualKeyForStep(stepKey: string): string {
    return stepKey
  }

const manualPages = computed<ManualPagina[]>(() => {
  const perfil = perfilManual.value
  const nombre = rolActualNombre.value

  const resumen: ManualPagina = {
    kicker: 'Manual del expediente',
    title: `Guía para ${nombre}`,
    lead: 'Este cuaderno explica el flujo real de ayuda humanitaria (motor BD) y marca qué te corresponde según tu rol.',
    blocks: [
      { title: 'Regla general', kind: 'rule', text: 'El proceso es secuencial: un paso habilita al siguiente. Si falta información, devuelve con observación clara (motivo ≥ 10 caracteres). No cierres el caso.' },
      { title: 'Prerrequisito real (antes de iniciar motor)', kind: 'rule', text: 'La solicitud debe estar en etapa ENVIADA y el checklist de instancia 1 debe estar completo (documentos válidos). Luego se inicia el motor (POST /iniciar). No existe un paso aparte de "validar solicitud" (v2.60.0).' },
      { title: 'Kits y necesidades (E1/E2)', kind: 'rule', text: 'El cálculo de necesidades usa kits configurados por territorio (municipal/departamental/zona/nacional). Los kits se gestionan en "Kits de ayuda". En el Paso 2, E1 muestra qué se necesita (kit × empadronamiento) y E2 muestra qué se puede entregar según stock real.' },
      {
        title: 'Qué te corresponde',
        items: perfil === 'ugr'
          ? ['Registras el evento, empadronamiento y la solicitud con documentos (checklist instancia 1) y la dejas en ENVIADA.', 'Configuras/verificas el kit de ayuda de tu municipio cuando corresponda (Kits de ayuda).', 'Iniciado el motor, das seguimiento y atiendes observaciones/devoluciones corrigiendo datos o documentos.', 'Participas en Entrega/acta de recepción (nivel 6): confirmas recepción territorial y evidencia/acta cuando corresponda.']
          : perfil === 'videci3'
          ? ['Participas en la revisión técnica y en el inicio/aprobación según corresponda (motor BD).', 'Te corresponde aprobar: Evaluación, Determinación, Autorización, Almacén/preparación de orden, Entrega y Cierre (según cadena BD).', 'Verifica gates (checklist, cálculo operativo, orden, despacho, acta) antes de aprobar. Revisa E1/E2 en Determinación.']
          : perfil === 'videci9'
          ? ['Participas en revisión técnica/territorial y aprobaciones según cadena BD.', 'Te corresponde aprobar: Evaluación, Determinación, Autorización, Almacén/preparación de orden, Despacho, Entrega y Cierre (según cadena BD).', 'En niveles departamentales aplica alcance por departamento. Revisa E1/E2 en Determinación.']
          : perfil === 'almacen'
          ? ['Te corresponde: Almacén/preparación de orden (nivel 4) y Despacho (nivel 5) según cadena BD.', 'Debes cumplir gates: orden de despacho/PECOSA y despacho registrado con salida SALIDA en almacén.', 'Actúa cuando la solicitud ya esté autorizada; la entrega/cierre corresponden a otros roles.']
          : ['Este manual muestra el flujo real con el rol responsable de cada paso.', 'Los roles pueden variar según la configuración del motor (workflow) en BD.', 'Si tu rol no aparece como responsable en un paso, tu acción es dar seguimiento.']
      },
      {
        title: 'Quién aprueba cada paso (BD)',
        items: [
          '1. Evaluación: VIDECI Regional (3) o VIDECI Departamental (9). Gate: checklist instancia 1.',
          '2. Determinación: VIDECI Regional (3) o VIDECI Departamental (9). Gate: cálculo operativo persistido.',
          '3. Autorización: VIDECI Regional (3) o VIDECI Departamental (9).',
          '4. Almacén/preparación de orden: Encargado de Almacén (14), VIDECI Regional (3) o VIDECI Departamental (9). Gate: orden de despacho.',
          '5. Despacho: Encargado de Almacén (14) o VIDECI Departamental (9). Gate: despacho registrado + salida almacén.',
          '6. Entrega/acta de recepción: UGR Municipio (6), VIDECI Regional (3) o VIDECI Departamental (9). Gate: acta recepción.',
          '7. Cierre: VIDECI Regional (3) o VIDECI Departamental (9).',
        ]
      }
    ],
    hint: 'Pasa la página para ver el detalle de cada paso.'
  }
  const pasos: Array<{ key: string; step: string; title: string; when: string; hacer: string[]; resultado: string; ejemplo: string; prereq?: string }> = [
    {
      key: 'evaluacion', step: 'Paso 1 de 7', title: 'Evaluación',
      when: 'Cuándo inicia: la solicitud está ENVIADA y lista para iniciar el motor de aprobación.',
      prereq: 'Prerrequisito real (BD): solicitud en etapa ENVIADA + checklist de instancia 1 completo (documentos válidos). Luego se inicia el motor (POST /iniciar). No existe un paso aparte de "validar solicitud".',
      hacer: [
        'Verifica que el expediente y los documentos de instancia 1 estén completos (gate checklist_instancia_1).',
        'Inicia el motor de aprobación si aparece como no iniciado.',
        'Registra la evaluación técnica y aprueba el nivel cuando la información está completa.',
        'Si falta información, devuelve con observación clara (motivo ≥ 10 caracteres).',
      ],
      resultado: 'Evaluación aprobada; el expediente continúa en aprobación (se habilita Determinación).',
      ejemplo: 'Solicitud ENVIADA con checklist completo: se inicia motor, se registra evaluación y se aprueba el nivel.'
    },
    {
      key: 'determinacion', step: 'Paso 2 de 7', title: 'Determinación de necesidades y artículos',
      when: 'Cuándo inicia: la Evaluación fue aprobada.',
      prereq: 'Prerequisito: kit configurado para el territorio y empadronamiento registrado. Gate BD: cálculo operativo persistido (calculo_operativo).',
      hacer: [
        'Verifica/configura el kit de ayuda del territorio (botón "Configurar kits").',
        'En E1 ("Qué se necesita"), consulta el reporte: muestra necesidades calculadas por kit × empadronamiento.',
        'En E2 ("Qué puedo entregar"), previsualiza la asignación contra stock real para ver cobertura y faltantes.',
        'Revisa el consolidado de artículos/cantidades y aprueba el nivel cuando corresponda.',
      ],
      resultado: 'Necesidades y artículos determinados (con referencia de kit y cobertura de stock); se habilita Autorización.',
      ejemplo: '10 familias afectadas: se consulta E1 (kit × empadronamiento), se revisa E2 para ver stock disponible/faltantes y se aprueba la determinación.'
    },
    {
      key: 'autorizacion', step: 'Paso 3 de 7', title: 'Autorización',
      when: 'Cuándo inicia: la Determinación está completa (cálculo operativo guardado).',
      hacer: [
        'Revisa determinación, sustento y coherencia del expediente.',
        'Si todo es correcto, autoriza.',
        'Si hay observaciones, devuelve indicando claramente qué corregir (motivo ≥ 10 caracteres).',
      ],
      resultado: 'Autorizada: la solicitud pasa a APROBADA y habilita preparación de orden/almacén. Devuelta: regresa para corrección.',
      ejemplo: 'Se detecta cantidad inconsistente: se devuelve con observación "Ajustar cantidad de frazadas según informe técnico".'
    },
    {
      key: 'almacen', step: 'Paso 4 de 7', title: 'Almacén / preparación de la orden',
      when: 'Cuándo inicia: la solicitud fue autorizada (APROBADA/AUTORIZADA según nivel).',
      prereq: 'Gate BD: orden_despacho (existe PECOSA/entrega AH). Roles: Encargado de Almacén (14), VIDECI Regional (3) o Departamental (9).',
      hacer: [
        'Genera la orden de despacho con los artículos determinados (E1/E2).',
        'Verifica cantidades contra el plan de determinación antes de confirmar.',
        'Marca la orden en preparación cuando el physical picking está en curso.',
        'Aprueba el nivel almacén al dejar la orden lista para despacho.',
      ],
      resultado: 'Orden de despacho generada y preparada; se habilita el nivel Despacho.',
      ejemplo: 'El Encargado de Almacén genera la orden con 10 kits familiar y 15 raciones de leche; la orden queda PREPARADA para despacho.'
    },
    {
      key: 'despacho', step: 'Paso 5 de 7', title: 'Despacho',
      when: 'Cuándo inicia: la orden de almacén fue generada/aprobada.',
      prereq: 'Gate BD: despacho_registrado (movimiento SALIDA en almacén con referencia PECOSA). Roles: Encargado de Almacén (14) o VIDECI Departamental (9).',
      hacer: [
        'Confirma el despacho hacia el municipio desde el panel del paso.',
        'Verifica el descuento de stock (movimiento SALIDA) y la referencia PECOSA.',
        'Registra transporte/placa si corresponde al envío.',
        'Aprueba el nivel despacho cuando la salida está efectivamente realizada.',
      ],
      resultado: 'La ayuda sale de almacén y queda registrada (DESPACHADA) para entrega.',
      ejemplo: 'Se confirma el despacho de los 10 kits; el expediente pasa a etapa DESPACHADA y habilita la Entrega municipal.'
    },
    {
      key: 'entrega', step: 'Paso 6 de 7', title: 'Entrega / acta de recepción',
      when: 'Cuándo inicia: el despacho ya fue realizado (DESPACHADA).',
      prereq: 'Gate: acta_recepcion (acta de entrega/recepción registrada). Alcance departamental.',
      hacer: [
        'Coordina y confirma la entrega al beneficiario/municipio (UGR/territorio).',
        'Registra la recepción y el acta (firmas, documento, observaciones).',
        'Adjunta evidencia (acta, foto u otro respaldo).',
      ],
      resultado: 'Entrega confirmada con acta/evidencia; la solicitud pasa a ENTREGADA.',
      ejemplo: 'El municipio recibe los kits, se firma el acta y se registra la evidencia en el expediente.'
    },
    {
      key: 'cierre', step: 'Paso 7 de 7', title: 'Cierre',
      when: 'Cuándo inicia: la entrega fue confirmada (ENTREGADA).',
      hacer: [
        'Verifica cadena completa: evaluación, determinación/cálculo, autorización, orden/despacho, entrega/acta.',
        'Revisa que exista evidencia/respaldo suficiente.',
        'Cierra el expediente.',
      ],
      resultado: 'Expediente finalizado (CERRADA) con trazabilidad completa.',
      ejemplo: 'Todo el flujo está aprobado y la entrega tiene acta; se cierra el expediente y queda concluido.'
    },
  ]

  const detalle: ManualPagina[] = []

  const _blockWeight = (b: ManualPagina['blocks'][number]) => {
    const itemsLen = (b.items || []).reduce((n, it) => n + Math.ceil(String(it).length / 42), 0)
    const textLen = Math.ceil(String(b.text || '').length / 46)
    const base = b.kind === 'rule' ? 2 : 2
    return base + itemsLen + textLen + (b.items?.length ? Math.ceil(b.items.length * 0.8) : 0)
  }
  void _blockWeight

  for (const p of pasos) {
    const mio = esMiPaso(p.key)
    const responsable = rolApruebaPaso(p.key)
    const accent = colorPasoAyuda(p.key)

    const blocks: ManualPagina['blocks'] = [
      { title: 'Rol que aprueba este paso', kind: 'role', text: responsable + (mio ? ' (te corresponde).' : ' (no te corresponde).') },
    ]
    if (p.prereq) blocks.push({ title: 'Prerrequisito', kind: 'rule', text: p.prereq })
    if (mio) {
      blocks.push({ title: 'Qué debes hacer', items: p.hacer })
      blocks.push({ title: 'Resultado esperado', text: p.resultado })
      blocks.push({ title: 'Ejemplo', kind: 'example', text: p.ejemplo })
    } else {
      blocks.push({ title: 'Qué hace el rol responsable', items: p.hacer })
      blocks.push({ title: 'Tu acción', text: `Este paso lo realiza ${responsable}. Tu rol (${nombre}) debe dar seguimiento y esperar a que se complete para continuar con los pasos que te correspondan.` })
      blocks.push({ title: 'Resultado esperado', text: p.resultado })
    }

      // Fuente por sección; luego se pagina inteligentemente según alto real disponible
    detalle.push({
      kicker: 'Manual del expediente',
      title: p.title,
      lead: p.step,
      when: p.when,
      blocks,
      accent,
      stepKey: p.key,
      isStepStart: true,
      end: p.key === 'cierre',
    })
  }

  // Solo contenido: ManualExpediente agrega tapa frontal, contraportada y tapa trasera.
  return [resumen, ...detalle]
})


/* ═══════ MANUAL DE LA FICHA DEL EVENTO RIDA (modal libro) ═══════ */

const mostrarManualEvento = ref(false)

type PerfilEvento = 'municipio' | 'gobernacion' | 'videci' | 'almacen' | 'nacional'
const perfilEvento = computed<PerfilEvento>(() => {
  const id = rolActualId.value
  if (id === 6 || id === 7 || id === 8) return 'municipio'
  if (id === 5) return 'gobernacion'
  if (id === 3 || id === 9) return 'videci'
  if (id === 14 || id === 17) return 'almacen'
  return 'nacional'
})

const evtTuyoPorPerfil: Record<PerfilEvento, string[]> = {
  municipio: [
    'Es TU pantalla de trabajo diario: empadrona comunidad por comunidad (botón "Registrar familias" / "Continuar empadronamiento"), sube los documentos y crea las solicitudes desde las fases.',
    'Puedes ENVIAR la solicitud de ayuda humanitaria una vez subidos los documentos (roles 6/7/8); el envío arranca el motor de aprobación.',
    'Exporta el RIDA en PDF después de cada hito (empadronamiento completo, solicitud enviada) como copia de respaldo fechada.',
    'Antes de enviar, verifica que el EDAN firmado esté cargado en el slot correspondiente: es la base legal del expediente.'
  ],
  gobernacion: [
    'Gobernación (DGR, rol 5) interviene en las fases de Rehabilitación e Insumos y UMEE: usa la barra de fases para abrir SU guía y crear/seguir esa solicitud.',
    'En ayuda humanitaria tu acción es posterior: la aprobación DGR ocurre dentro del expediente de ayuda, no en esta ficha.',
    'Exporta el RIDA en PDF para informes departamentales: incluye resumen, grupos etarios, capacidades y necesidades.'
  ],
  videci: [
    'VIDECI Regional (3) / Departamental (9): consulta la ficha completa —cabecera, localidades, empadronamiento y documentos— para supervisar la respuesta municipal.',
    'La creación y envío de solicitudes pertenece al municipio; tú verificas calidad: familias empadronadas vs población del EDAN, documentos presentes.',
    'Si detectas inconsistencias, coordina la corrección con la UGR municipal antes de que el expediente avance en el motor.'
  ],
  almacen: [
    'Almacén (14/17) actúa aguas abajo: cuando la solicitud de una modalidad llega a su etapa, operas desde el expediente (despacho/PECOSA), no desde esta ficha.',
    'Aquí te sirve para contexto: tipo de evento, familias empadronadas y necesidades por localidad justifican lo que llega a tu almacén.',
    'Exporta el RIDA en PDF como respaldo del requerimiento cuando prepare el despacho.'
  ],
  nacional: [
    'Superadmin/Admin (1/2): visión nacional del evento; la ficha se lee igual, pero la operación (empadronar, subir, enviar) es del municipio.',
    'Recuerda que en la fase AYUDA HUMANITARIA el nivel VIDECI del motor lo ejercen tus roles (1/2): las aprobaciones de ese nivel llegan a tu bandeja en el expediente, no aquí.',
    'Usa "Exportar RIDA" para auditoría: el PDF es el formulario oficial consolidado del evento.'
  ]
}

const manualPaginasEvento = computed<ManualPagina[]>(() => [
  {
    kicker: 'La ficha',
    title: 'El RIDA: centro de atención del evento',
    lead: 'RIDA son siglas usadas en el sistema con dos lecturas complementarias: "Registro de Daños y Análisis de Necesidades" (la ficha de respuesta que nace del EDAN) y, en el producto de consultoría, "Registro de Intervenciones y Ayuda Humanitaria" (todo lo que se gestiona para atender el evento). En la práctica: es el expediente central del evento.',
    blocks: [
      {
        title: 'Qué es esta pantalla',
        text: 'El RIDA nace cuando el EDAN Municipal es habilitado. Desde aquí se empadrona a las familias, se crean las solicitudes de atención (hasta 3 modalidades) y se respalda todo con documentos y PDFs oficiales.'
      },
      {
        title: 'Qué se puede hacer aquí',
        items: [
          'Ver la identidad y magnitud del evento: códigos RIDA/EDAN, totales y metadatos de la cabecera.',
          'Crear solicitudes por modalidad desde la barra "Crear solicitud a:" (guías paso a paso incluidas).',
          'Empadronar familias por localidad: el registro nominal que alimenta el cálculo de ayuda.',
          'Gestionar la documentación del evento: subir, ver, firmar, descargar.',
          'Exportar el formulario RIDA en PDF oficial con un clic.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'RIDA #15 "Inundación": chips RIDA 070101-15 y EDAN 070101/2026/003; 3 localidades · 62 familias · 214 integrantes · 18 necesidades. Desde aquí la UGR empadrona las 3 comunidades, sube el acta de verificación y crea la solicitud de ayuda humanitaria con sus 5 documentos.'
      }
    ],
    hint: 'Un RIDA anulado bloquea toda operación: aparece el aviso rojo arriba y ya no admite registros.',
    accent: '#3F6212'
  },
  {
    kicker: 'Cabecera',
    title: 'Qué dice cada dato de arriba',
    blocks: [
      {
        title: 'Chips y totales',
        items: [
          '"RIDA <código>": identificador oficial del expediente de atención.',
          '"EDAN <código>": el EDAN Municipal que habilitó este RIDA: el origen verificado de la emergencia.',
          'Localidades: cuántas comunidades se atienden (cada una con su empadronamiento).',
          'Familias / Integrantes: resultado VIVO del empadronamiento (sube a medida que registras).',
          'Necesidades: lo que el motor determinó que hace falta para atender el evento.'
        ]
      },
      {
        title: 'Metadatos y botones',
        items: [
          'Tipo de evento, fecha y hora de ocurrencia, ubicación (municipio/departamento).',
          '"Habilitado": fecha en que el EDAN pasó a operativo y nació este RIDA.',
          '"Exportar RIDA": genera el formulario oficial en PDF (se explica más adelante).',
          '"Manual": este libro.'
        ]
      },
      {
        title: 'Ejemplo de lectura sana',
        kind: 'example',
        text: 'Cabecera con 3 localidades pero 0 familias: el EDAN dice 62 damnificadas, el empadronamiento aún no arrancó → la ayuda humanitaria NO podrá calcularse hasta registrar familias.'
      }
    ],
    accent: '#4D7C0F'
  },
  {
    kicker: 'Solicitudes',
    title: 'La barra de fases: hasta 3 solicitudes por evento',
    lead: '"Crear solicitud a:" reúne las modalidades de atención. Un mismo evento puede (y a veces debe) tener varias solicitudes, cada una con su propio flujo de aprobación.',
    blocks: [
      {
        title: 'Las tres modalidades',
        items: [
          'Ayuda humanitaria: kits/bienes para las familias afectadas (el flujo más completo: determinación → autorización → almacén → entrega → descargo).',
          'Respuesta inmediata (UMEE): equipamiento y servicios urgentes (maquinaria, rehabilitación de líneas vitales).',
          'Rehabilitación e insumos: reposición de activos e insumos productivos del municipio.'
        ]
      },
      {
        title: 'Los puntitos de estado (al pasar el cursor)',
        items: [
          'Gris: sin solicitudes creadas en esa modalidad.',
          'Azul en trámite: solicitud activa avanzando por el motor.',
          'Ámbar "Observada": un nivel la devolvió; requiere corrección.',
          'Verde "Cerrada": flujo terminado; Rojo "Rechazada": denegada.',
          'El número junto a la fase es la cantidad de solicitudes de esa modalidad.'
        ]
      },
      {
        title: 'Al pulsar una fase se abre su GUÍA',
        kind: 'rule',
        text: 'La guía muestra los pasos de esa modalidad, los documentos exigidos (los puedes subir allí mismo) y el botón para crear/continuar el expediente. "Abrir sin subir" deja avanzar aunque falten documentos (el motor los exigirá más tarde).'
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Evento con viviendas destruidas y camino cortado: crea la solicitud de AYUDA HUMANITARIA (carpas, alimentos) y OTRA de REHABILITACIÓN E INSUMOS (maquinaria para el camino). Verás la fase ayuda con puntito azul "en trámite" y la fase rehabilitación con su conteo 1.'
      }
    ],
    accent: '#0E7490'
  },
  {
    kicker: 'Guías',
    title: 'Qué abre cada fase: la guía-modal de la modalidad',
    lead: 'Cada una de las 3 fases abre su propia guía en un modal. La guía es el "manual operativo" de esa modalidad: contiene información vital que conviene leer ANTES de crear la solicitud. Cada guía tiene su página dedicada más adelante.',
    blocks: [
      {
        title: 'Las 3 secciones de toda guía',
        items: [
          '1 · Pasos: el recorrido completo de la modalidad, con el rol responsable de cada paso (subir documentos → envío → revisión → inicio del motor → aprobación por niveles → operación).',
          '2 · Documentos de instancia 1: la lista de PDFs exigidos para iniciar, con su descripción normativa (Art. 63 del DS 2342) y la carga directa desde la misma guía.',
          '3 · Quién interviene: fichas de rol con lo que cada uno hace (crea, revisa, autoriza, despacha, entrega, cierra).'
        ]
      },
      {
        title: 'El botón final de la guía (CTA) cambia según el estado',
        items: [
          'Sin expediente creado: botón de crear/iniciar la solicitud. Si faltan documentos bloqueantes está deshabilitado y avisa: "Sube primero los documentos obligatorios".',
          'Expediente ya creado y editable: "Abrir sin subir" (ir al expediente sin cargar nada) + el CTA principal (crear/enviar lo que falte).',
          'Expediente ya enviado: solo "Abrir expediente #N →" (el seguimiento sigue dentro del expediente).',
          'Expediente cerrado: la guía bloquea todo con "Expediente cerrado: no se pueden modificar documentos.".'
        ]
      },
      {
        title: 'Detección automática de documentos',
        kind: 'rule',
        text: 'La guía consulta el repositorio del evento y del EDAN: si un PDF requerido (mismo tipo de documento) ya fue subido en cualquier parte, la fila aparece marcada como subida. No hace falta duplicarlo: con que exista en el repositorio del RIDA o del EDAN, la guía lo da por satisfecho.'
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Subiste el EDAN Municipal firmado en la pantalla de documentos del consolidado. Al abrir la guía de Ayuda Humanitaria, la fila "Formulario EDAN firmado" ya aparece "Subida ✓": te queda solo subir RIDA, informe técnico, informe financiero y declaratoria.'
      }
    ],
    hint: 'Las tres guías comparten estructura pero cambian su contenido: documentos exigidos, número de niveles del motor y roles. Revisa cada guía por modalidad: tiene su página en este manual.',
    accent: '#CA8A04'
  },
  {
    kicker: 'Guía · Ayuda Humanitaria',
    title: 'Modalidad 1: Ayuda Humanitaria (motor de 7 niveles)',
    lead: 'Resumen oficial de la guía: "Entrega de kits de asistencia a familias damnificadas desde los almacenes de VIDECI (fase de Respuesta, Ley 602)".',
    blocks: [
      {
        title: 'Pasos de la guía (con su responsable)',
        items: [
          'Documentos: sube los de instancia 1 — EDAN, RIDA, informes técnico/financiero y declaratoria (UGR Municipio · Alcalde).',
          'Envío: la solicitud pasa a revisión (UGR Municipio · Alcalde).',
          'Revisión: VIDECI Regional/Departamental valida u observa.',
          'Inicio del motor: VIDECI Departamental arranca la aprobación → EN_APROBACIÓN.',
          'Aprobación ×7: los niveles de la cadena (VIDECI · Almacén · Suministro).',
          'Operación: PECOSA → despacho → entregas por familia con foto → cierre (Almacén · Suministro).'
        ]
      },
      {
        title: 'Los 7 niveles y su gate',
        kind: 'rule',
        items: [
          'Evaluación (UGR Sectores · VIDECI Dep) → Determinación (VIDECI Dep) → Autorización (VIDECI Reg; gate: necesidades persistidas).',
          'Almacén (gate: PECOSA creada) → Despacho (gate: orden de despacho) → Entrega (gate: despacho registrado) → Cierre (gate: acta de recepción).'
        ]
      },
      {
        title: 'Documentos exigidos (instancia 1, bloqueantes)',
        items: [
          'Formulario EDAN firmado (tipo 6): validación técnica de daños — EDAN (Art. 63 c-d DS 2342).',
          'Formulario RIDA (tipo 74): el PDF que genera "Exportar RIDA".',
          'Informe técnico del municipio (tipo 2): descripción y cuantificación de daños (Art. 63).',
          'Informe técnico financiero (tipo 3): costos estimados de la atención (Art. 63).',
          'Declaratoria de desastre (tipo 18): formaliza el evento (Art. 63).'
        ]
      },
      {
        title: 'Ejemplo de uso correcto de la guía',
        kind: 'example',
        text: 'UGR abre la guía de Ayuda Humanitaria, sube los 5 PDFs en sus filas (la guía detecta el EDAN que ya estaba), y el CTA pasa de "crea" a "enviar": al enviar nace el expediente #212 y la fase queda con puntito azul en trámite.'
      }
    ],
    accent: '#2563EB'
  },
  {
    kicker: 'Guía · Respuesta Inmediata',
    title: 'Modalidad 2: Respuesta Inmediata UMEE (motor de 8 niveles)',
    lead: 'Resumen oficial de la guía: "Equipamiento y logística para la respuesta inmediata ante eventos adversos (fase de Respuesta, Ley 602 / DS 2342; operación coordinada por VIDECI/SINAGER)".',
    blocks: [
      {
        title: 'Pasos de la guía (con su responsable)',
        items: [
          'Expediente: crea el expediente UMEE y registra el evento adverso / conformación del comando — checklist de instancia 1 (UGR Municipio · Alcalde).',
          'Requerimientos: registra requerimientos, disponibilidad y documentación de soporte de instancia 2 (UGR Municipio · Almacén).',
          'Envío a motor: gate = checklist de instancia 1 completo → EN_APROBACIÓN (VIDECI Departamental).',
          'Aprobación ×8: validación → conformación → requerimiento → factibilidad → autorización → suministro → entrega → cierre (VIDECI · Viceministro · DGEA · Suministro).',
          'Operación logística: solicitud de salida/PECOSA → despacho → entrega/acta → cierre (Almacén · Suministro · UGR).'
        ]
      },
      {
        title: 'Lo que hace única a esta guía',
        kind: 'rule',
        items: [
          'La instancia 1 NO exige PDFs en la guía: se cumple registrando el "Evento adverso" y la "Conformación del comando" desde el propio expediente (checklist). Por eso la lista de documentos de la guía aparece vacía: no es un error.',
          'Los niveles "factibilidad" y "requerimiento" son propios de UMEE: se evalúa si el equipo pedido corresponde y está disponible antes de autorizar.',
          'La autorización la dan Viceministro · DGEA (no VIDECI): el gate de suministro es la PECOSA creada; la entrega la registra la UGR Municipio con despacho previo; el cierre es de VIDECI Regional.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Acueducto comunal destruido: la UGR crea el expediente UMEE, registra evento + comando (checklist ✓), agrega el requerimiento "2 cisternas + 1 motobomba" con disponibilidad de almacén. VIDECI Departamental envía al motor; tras factibilidad y autorización del Viceministro/DGEA, Suministro crea la PECOSA y la UGR registra la entrega con acta. Cierre: VIDECI Regional.'
      }
    ],
    hint: 'El seguimiento de este expediente se hace en la pantalla de UMEE (expediente con su propio manual).',
    accent: '#D97706'
  },
  {
    kicker: 'Guía · Rehabilitación',
    title: 'Modalidad 3: Rehabilitación e Insumos (motor de 8 niveles)',
    lead: 'Resumen oficial de la guía: "Insumos y maquinaria para restituir servicios básicos, acceso vial y medios de vida (fase de Rehabilitación, Ley 602 / DS 2342; operación coordinada por VIDECI/SINAGER)".',
    blocks: [
      {
        title: 'Pasos de la guía (con su responsable)',
        items: [
          'Documentos: sube los de instancia 1 — documentación MUNICIPAL (EDAN firmado, informe técnico, informe financiero, declaratoria, solicitud MAE, formulario RIDA) y SOCIAL (fotograma, lista de familias) (UGR Municipio · Alcalde).',
          'Envío: la solicitud pasa a revisión (UGR Municipio · Alcalde).',
          'Revisión: VIDECI Regional/Departamental valida u observa.',
          'Inicio del motor (si corresponde) → EN_APROBACIÓN (VIDECI Departamental).',
          'Aprobación ×8: validación → viceministro → DGPR → revisión → suministro → despacho → entrega → descargo.',
          'Operación: PECOSA de insumos → maquinaria → despacho → acta de entrega → descargo → cierre (Almacén · Suministro · Alcalde · VIDECI Regional).'
        ]
      },
      {
        title: 'Documentos exigidos (instancia 1, bloqueantes)',
        items: [
          'Formulario EDAN firmado (6) · Informe técnico (2) · Informe técnico financiero (3) · Declaratoria de desastre (18) · Solicitud MAE municipal (23, Art. 63 i DS 2342) · Formulario RIDA (74).',
          'La Solicitud MAE (Maquinaria y Equipos) es EL documento distintivo de esta modalidad sin paralelo en ayuda humanitaria.'
        ]
      },
      {
        title: 'La cadena con sus gates',
        kind: 'rule',
        items: [
          'Validación (VIDECI Dep; gate: documentos iniciales) → Viceministro → DGPR (visación nacional) → Revisión (Viceministro).',
          'Suministro (gate: PECOSA creada) → Despacho (VIDECI Dep; gate: orden de despacho) → Entrega (UGR Municipio; gate: acta de entrega firmada por el Alcalde) → Descargo (VIDECI Reg/Dep; gate: carpeta de descargo).'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Camino a 3 comunidades cortado por deslizamiento: la UGR sube en la guía el EDAN firmado, informes, declaratoria y la SOLICITUD MAE para retroexcavadora. El motor avanza viceministro → visación DGPR → Suministro prepara la maquinaria, VIDECI Dep despacha, la UGR registra la entrega con ACTA firmada por el Alcalde y VIDECI Regional cierra con la carpeta de descargo.'
      }
    ],
    hint: 'El seguimiento con formularios operativos (suministro, entrega, descargo) está en la pantalla de Rehabilitación (su propio manual).',
    accent: '#15803D'
  },
  {
    kicker: 'Ayuda humanitaria',
    title: 'El formulario "Crear solicitud": cómo opera',
    lead: 'Ya viste en la guía de Ayuda Humanitaria qué 5 documentos se exigen (tipos 6, 74, 2, 3 y 18). Esta página explica el formulario que se abre desde esa guía y cómo se completa.',
    blocks: [
      {
        title: 'Cómo se llena cada tarjeta',
        items: [
          'Cada slot tiene Nombre, Tipo, Fecha y Observaciones editables + botón "Subir PDF".',
          'Al subir, la plataforma revisa el PDF: si detecta firmas muestra "Firmas detectadas: N"; si no, te avisa antes de aceptar.',
          'Los documentos ya cargados en el evento se detectan solos (la tarjeta aparece "Subido" y puedes reemplazarlos).',
          'El botón "Enviar solicitud" se habilita SOLO con los 5 subidos; al enviar, el expediente entra al motor (EN APROBACIÓN) y la ficha te lleva a su detalle.'
        ]
      },
      {
        title: 'Ejemplo con observaciones útiles',
        kind: 'example',
        text: 'Slot EDAN firmado → observación: "EDAN 070101/2026/003 firmado por el Alcalde el 12/06/2026". Slot informe técnico: "Prioridad: agua y alojamiento para 62 familias". El motor aprueba más rápido cuando cada documento se explica solo.'
      },
      {
        title: 'Permisos',
        kind: 'rule',
        text: 'Enviar la solicitud corresponde al municipio (roles 6/7/8). Si otro rol intenta enviarla, la app avisa: "Tu rol no puede enviar la solicitud; debe hacerlo el municipio (6/7/8)". Si el expediente ya existía y solo faltaba arrancar el motor, verás "El expediente ya estaba en el motor."'
      }
    ],
    accent: '#7C3AED'
  },
  {
    kicker: 'Empadronamiento',
    title: 'Empadronamiento RIDA por localidad: el corazón del evento',
    lead: 'El EDAN municipal se conformó con N comunidades, y en cada una se lleva SU PROPIO registro de familias: esa es la lista de la sección "Empadronamiento RIDA por localidad".',
    blocks: [
      {
        title: 'Cómo funciona',
        items: [
          'Cada tarjeta = una localidad con su formulario de empadronamiento (estado: pendiente, en proceso o cerrado).',
          'El botón dice qué hacer: "Registrar familias" (pendiente), "Continuar empadronamiento" (en proceso), "Ver registro" (cerrado, solo lectura).',
          'Dentro del formulario: familia por familia (jefe/a de hogar, CI, integrantes, grupos etarios, condiciones: gestante, NNA, adulto mayor, discapacidad…) — así el motor sabe a QUIÉN llega la ayuda.',
          'Filtros: Todas / Pendientes / En proceso / Cerradas con contadores; buscador por nombre de comunidad o localidad.',
          'Las cifras de la cabecera (familias/integrantes) se actualizan con estos registros: son el conteo vivo.'
        ]
      },
      {
        title: 'Por qué es tan importante',
        kind: 'rule',
        text: 'El motor de cálculo (E1) multiplica el kit del territorio por ESTE empadronamiento: familias e integrantes mal registrados = ayuda mal calculada. Después de enviar la solicitud, el padrón queda congelado como base del cálculo operativo.'
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Comunidad "Río Seco" (24 de 62 familias): registras 24 jefaturas, 89 integrantes; 3 gestantes y 6 niños 0-5. En la cabecera pasarás de 38 a 62 familias y 125 a 214 integrantes; E1 sumará por eso: +3 raciones de leche fortificada, +2 kits maternos.'
      },
      {
        title: 'Ojo con "Respuesta inmediata"',
        kind: 'rule',
        text: 'Mientras la fase activa es "respuesta-inmediata", el bloque de localidades se oculta (UMEE no empadrona familias). Vuelve a pulsar otra fase para recuperarlo.'
      }
    ],
    accent: '#2563EB'
  },
  {
    kicker: 'Documentos',
    title: 'La franja de documentación del evento',
    lead: '"Documentación del EDAN y RIDA para verificación y respaldo": carrusel con todo el respaldo PDF del expediente.',
    blocks: [
      {
        title: 'Qué hacer con él',
        items: [
          '"Agregar documento": PDF + Nombre + Tipo (catálogo) + Fecha + Observaciones; antes de guardar, la plataforma revisa si el archivo trae firma digital y te muestra cuántas detectó.',
          'Etiqueta de origen: "RIDA" (subido en un formulario del evento) o "EDAN" (viene del EDAN Municipal).',
          'Sello de estado: "Firmado" (con acceso a "Ver firmas": firmantes, CI/NIT, cargo, vigencia, sello de tiempo, hash) o "Revisar firma".',
          '"Ver documento": visor PDF con metadatos; "Descargar": baja el original.',
          'Sobre documentos RIDA subidos por ti: puedes Reemplazar (subir nueva versión) o Eliminar según tu rol.',
          'Justo debajo, el "Fotograma del evento": tira fotográfica con la evidencia capturada en el EDAN municipal —cada foto abre el visor con su coordenada GPS—, útil para corroborar necesidades antes de crear la solicitud.'
        ]
      },
      {
        title: 'Ejemplo de carpeta bien armada',
        kind: 'example',
        text: 'Para el evento #15: acta de verificación territorial, informe fotográfico consolidado, y el EDAN firmado. Con los 5 documentos de la solicitud + estos anexos, cualquier nivel del motor puede auditar sin pedirte nada por WhatsApp.'
      }
    ],
    hint: 'La franja también aparece dentro del detalle de Ayuda Humanitaria con acciones propias de la solicitud.',
    accent: '#B45309'
  },
  {
    kicker: 'PDF',
    title: '"Exportar RIDA": el formulario oficial en PDF',
    blocks: [
      {
        title: 'Qué genera',
        items: [
          'Consolida desde la API el REPORTE OFICIAL del evento: datos del RIDA, resumen, grupos etarios, capacidades y necesidades.',
          'Adjunta el PADRÓN de integrantes empadronados (si el padrón falla, el PDF se genera sin esa sección y te avisa).',
          'Se procesa con progreso visible: 1/3 reporte del evento, 2/3 padrón de integrantes, 3/3 composición del formulario.'
        ]
      },
      {
        title: 'Qué puedes hacer con él',
        items: [
          '"Descargar PDF" desde la vista previa: es el Formulario RIDA oficial (el mismo tipo de documento que exige el slot "Formulario RIDA" de la solicitud).',
          'Firmarlo digitalmente (Jacobitus) y subirlo: se recomienda tener el RIDA firmado junto al EDAN firmado.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Antes de enviar la solicitud de ayuda: pulsas "Exportar RIDA" → descargas RIDA_070101-15.pdf → lo subes al slot "Formulario RIDA" de la solicitud. Sin ese PDF, los 5 documentos no se completan y "Enviar solicitud" queda bloqueado.'
      }
    ],
    accent: '#DC2626'
  },
  {
    kicker: 'Motor de cálculo',
    title: 'El consolidado por localidad (motor de cálculo)',
    blocks: [
      {
        title: 'Qué es',
        items: [
          'Al previsualizar necesidades, la app ejecuta el motor y muestra un consolidado POR LOCALIDAD con total por artículo, peso (kg) y volumen (m³).',
          'Sirve para verificar ANTES de aplicar el cálculo operativo: si una localidad aparece con 0 familias, es que falta empadronar.',
          'Desde ese modal puedes exportar Excel y descargar el PDF del cálculo.',
          'Solo corre desde la etapa EN APROBACIÓN del expediente: en otros estados la app avisa que el motor no está disponible.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Consolidado: 40 carpas totales = 24 (Río Seco) + 16 (Laguna Verde); 160 L de agua; 1.850 kg y 6.2 m³. Ves Lagunas con 12 carpas pero solo 6 familias registradas: detienes, empadronas las otras 6, y recalculas.'
      }
    ],
    hint: 'Este cálculo vive dentro del expediente de Ayuda Humanitaria (Paso "Qué se necesita"); la ficha del evento te da el acceso por la fase.',
    accent: '#0F766E'
  },
  {
    kicker: 'Tu rol',
    title: 'Qué te corresponde en esta ficha',
    lead: `Según tu rol: ${rolActualNombre.value}.`,
    blocks: [{ title: 'Acciones esperadas de ti', items: evtTuyoPorPerfil[perfilEvento.value] }],
    hint: 'La ficha es de TODOS pero la OPERACIÓN es municipal: empadronar, subir y enviar pertenece al 6/7/8.',
    accent: '#475569'
  },
  {
    kicker: 'Cierre',
    title: 'Errores frecuentes y buenas prácticas',
    blocks: [
      {
        title: 'Si algo falla, revisa esto',
        items: [
          'No habilita "Enviar solicitud": falta algún slot de los 5 (la app lo aclara) o subiste un documento con validación pendiente.',
          '"Este formulario ya fue enviado" o el motor no corre: el expediente cambió de etapa; recarga y entra por su detalle.',
          'Puntito "Observada" en una fase: hay devolución pendiente; ábrela y corrige lo indicado.',
          'Exportar RIDA se queda en 2/3 o avisa del padrón: el PDF se genera sin integrantes (por tamaño o porque el evento aún no los tiene).',
          'No puedes crear nada y el RIDA está anulado: el aviso rojo lo confirma; la anulación es para reiniciar el expediente, no para editarlo.'
        ]
      },
      {
        title: 'Buenas prácticas',
        items: [
          'Primero empadrona, luego solicita: la solicitud sin padrón completo calcula ayuda incompleta.',
          'Exporta el RIDA y súbelo firmado: EDAN firmado + RIDA firmado son la dupla legal del expediente.',
          'Usa observaciones con hechos concretos (fechas, CI, cantidades) en cada documento.',
          'Revisa el consolidado por localidad ANTES de aplicar el cálculo operativo.',
          'Deja cada fase con su guía leída al menos una vez: cada modalidad tiene sus propios requisitos.'
        ]
      },
      {
        title: 'Ejemplo de orden perfecto',
        kind: 'example',
        text: 'RIDA habilitado → UGR empadrona 3 localidades → Exportar RIDA (PDF) → subir EDAN firmado + RIDA + informes + declaratoria → Enviar solicitud → motor: determinación con cálculo verificado por localidad → autorización → almacén despacha → entrega con actas → cierre. Toda esa trazabilidad nació en esta ficha.'
      }
    ],
    hint: 'Para el flujo paso a paso del expediente de ayuda, usa el "Manual del expediente" dentro de Ayuda Humanitaria.',
    accent: '#15803D',
    end: true
  }
])

/* /MANUAL DE LA FICHA DEL EVENTO */

/* Manual del expediente: libro en modal (ManualModal/ManualExpediente). */
const mostrarManualRida = ref(false)
const pasoManualRida = ref<string | null>(null)

function irAlManual() {
  mostrarManualRida.value = true
}

/** Lleva el libro (si ? abierto) a la primera hoja del paso indicado. */
function irAManualPaso(stepKey: string) {
  pasoManualRida.value = manualKeyForStep(stepKey)
}

/** El motor avanz? de nivel: marca el paso activo en el manual (hoja inicial
 *  del paso, nunca continuación) sin forzar la apertura del modal. */
let manualAutoStep = ''

/** El motor avanz? de nivel: sincroniza el paso del manual del modal. */
watch(pasoAyudaActual, () => {
  if (!modoAyuda.value) return
  const activeStep = pasosAyuda[pasoAyudaIndex.value]?.key
  if (!activeStep || activeStep === manualAutoStep) return
  manualAutoStep = activeStep
  pasoAyudaAbierto.value = activeStep
  pasoManualRida.value = manualKeyForStep(activeStep)
})

onUnmounted(() => {
  limpiarFotoCache()
})

onMounted(async () => {
  if (Number.isFinite(id.value) && id.value > 0) {
    await store.abrirEvento(id.value)
    await resolverSolicitudAyuda()
    await cargarDocumentos()
    void cargarFaseEstados()
    const pendienteRaw = sessionStorage.getItem(PENDIENTE_RIDA_KEY)
    if (pendienteRaw && evento.value) {
      sessionStorage.removeItem(PENDIENTE_RIDA_KEY)
      try {
        const pendiente = JSON.parse(pendienteRaw)
        if (Number(pendiente?.idEvento) === Number(id.value)) await generarPreviewRida()
      } catch { /* estado inválido: ignorar */ }
    }
  }
})
</script>

<style scoped>
/* Botón Manual de la ficha: mismo color de acento que su modal (#3F6212 oliva) */
.evt-btn-manual { background:#3F6212; color:#fff; border:1px solid #3F6212; font-weight:700; }
.evt-btn-manual:hover { background:#365314; border-color:#365314; color:#fff; }
.rida-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
}

/* ═══════ Cabecera ═══════ */
.rida-hero {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px 22px;
}
.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px 28px;
  flex-wrap: wrap;
}
.hero-acciones {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}
.hero-exportar {
  flex-shrink: 0;
  white-space: nowrap;
}
.hero-eyebrow {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--rida);
}
.hero-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--gray-800);
  margin: 4px 0 0;
}
.hero-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 6px;
}
.hero-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--rida-light);
  color: var(--rida-dark);
  border: 1px solid #BAE6FD;
  font-size: 12px;
  font-weight: 700;
  font-family: monospace;
}
/* Chip del EDAN: mismo formato, tono neutro para distinguirlo del RIDA */
.hero-chip-edan {
  background: var(--gray-100);
  color: var(--gray-600);
  border-color: var(--gray-200);
}
/* Fila de metadatos del evento, separada del título por una regla. */
.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 10px 28px;
  margin: 14px 0 0;
  padding: 12px 0 0;
  border: none;
  border-top: 1px solid var(--gray-100);
}
.hero-meta-item {
  padding-left: 14px;
  border-left: 2px solid var(--gray-200);
}
.hero-meta-item dt {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-400);
}
.hero-meta-item dd {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 2px 0 0;
  white-space: nowrap;
}

/* ═══════ Fases de atención: etiqueta + 4 botones rectangulares ═══════ */
.rida-fases {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--gray-200);
}
.rida-fases-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-700);
  margin-right: 2px;
}
.rida-fase {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border: 1px solid var(--gray-300);
  border-radius: 6px;
  background: var(--white);
  color: var(--gray-700);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  cursor: pointer;
  transition: all 0.15s ease;
}
.rida-fase:hover {
  border-color: var(--gray-500);
  color: var(--gray-900);
  background: var(--gray-50);
}
.rida-fase.active {
  border-color: var(--primary, #2563eb);
  background: var(--white);
  color: var(--gray-900);
}
.rida-fase.completada,
.rida-fase.completada:hover {
  border-color: var(--success, #16a34a);
  background: var(--success, #16a34a);
  color: #fff;
}
.rida-fase.active.completada { background: var(--gray-900); border-color: var(--gray-900); }

/* Estado de modalidad en el botón (punto + conteo) */
.fase-dot {
  width: 7px; height: 7px; border-radius: 50%;
  flex-shrink: 0; background: var(--gray-300);
}
.fase-dot--none { background: var(--gray-300); }
.fase-dot--tramite { background: #2563eb; }
.fase-dot--observada { background: #d97706; }
.fase-dot--cerrada { background: #16a34a; }
.fase-dot--rechazada { background: #dc2626; }
.rida-fase.active .fase-dot { outline: 2px solid rgba(255,255,255,0.5); }
.fase-count {
  font-size: 10px; font-weight: 800; line-height: 1;
  padding: 2px 6px; border-radius: 999px;
  background: var(--gray-100); color: var(--gray-600);
}
.rida-fase.active .fase-count { background: var(--primary-100, #dbeafe); color: var(--primary, #2563eb); }

/* ═══════ Franja de documentos (EDAN / RIDA): carrusel horizontal ═══════ */
.rida-docs-franja {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 10px 14px 4px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rida-docs-franja-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.rida-docs-franja-titulos h2 {
  font-size: 15px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.rida-docs-cargando {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px 8px;
  font-size: 13px;
  color: var(--gray-500);
}
.rida-docs-vacia {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 26px 16px;
  border: 2px dashed var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
  color: var(--gray-400);
  text-align: center;
  font-size: 13px;
}
.rida-docs-vacia p { margin: 0; }
.rida-docs-vacia-sub { font-size: 11.5px; color: var(--gray-400); }
.rida-docs-scroll {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 6px 2px 12px;
  scrollbar-width: thin;
}
.rida-docs-scroll::-webkit-scrollbar { height: 8px; }
.rida-docs-scroll::-webkit-scrollbar-thumb {
  background: var(--gray-300, #CBD5E1);
  border-radius: 999px;
}
.rida-doc-card {
  flex: 0 0 auto;
  width: 240px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 10px 11px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}
.rida-doc-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.rida-doc-nombre {
  flex: 1;
  min-width: 0;
  min-height: 32px;
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-800);
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.rida-doc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.rida-doc-meta {
  font-size: 10.5px;
  color: var(--gray-500);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  min-width: 0;
}
.rida-doc-origen {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 2px 6px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.4px;
}
.rida-doc-origen.es-edan {
  background: #FFF3E9;
  color: #E67E22;
  border-color: #F6CFA9;
}
.rida-doc-origen.es-rida {
  background: #EAF3FB;
  color: #2980B9;
  border-color: #BFDCF2;
}
.rida-doc-tipo {
  flex: none;
  min-width: 0;
  display: block;
  font-size: 11px;
  line-height: 1.25;
  font-weight: 700;
  color: var(--primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rida-doc-firma {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 62%;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
}
.rida-doc-firma em {
  font-style: normal;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.rida-doc-firma.sig-ok { background: var(--success-light); color: var(--success-dark, #15803D); }
.rida-doc-firma.sig-none { background: var(--gray-100); color: var(--gray-500); }
.rida-doc-actions {
  display: flex;
  gap: 6px;
  margin-top: auto;
  padding-top: 3px;
}
.rida-doc-btn {
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0 6px;
  gap: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
  font-weight: 700;
}
.rida-doc-btn > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rida-doc-btn > svg { flex-shrink: 0; }
.rida-doc-iconos { display: flex; gap: 6px; flex-shrink: 0; }
.rida-doc-iconos .rida-doc-action { width: 28px; height: 28px; }
.rida-doc-action {
  padding: 0;
  border: none;
  border-radius: 7px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.15s, filter 0.15s;
  flex-shrink: 0;
}
.rida-doc-action:hover { transform: translateY(-1px); }
.rida-doc-action.btn-firma { background: var(--warning-light, #FEF3C7); color: var(--warning, #B45309); }
.rida-doc-action.btn-firma:hover { filter: brightness(0.95); }
.rida-doc-action.btn-descargar { background: #EFF6FF; color: var(--primary-light); }
.rida-doc-action.btn-descargar:hover { filter: brightness(0.95); }
.rida-doc-action.btn-eliminar { background: #FEF2F2; color: #B91C1C; }
.rida-doc-action.btn-eliminar:hover { filter: brightness(0.97); }
.rida-doc-acciones-tabla { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.rida-doc-ajeno { font-size: 11px; color: var(--gray-400); font-style: italic; }
.btn-peligro { color: #B91C1C !important; border-color: #FECACA !important; }

/* ═══════ Modal de firmas digitales ═══════ */
.firma-overlay {
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.firma-modal {
  background: #fff;
  border-radius: 14px;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}
.firma-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--gray-200);
}
.firma-modal-head h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); margin: 0; }
.firma-modal-close { border: none; background: none; font-size: 22px; line-height: 1; color: var(--gray-400); cursor: pointer; padding: 2px 6px; border-radius: 6px; }
.firma-modal-close:hover { background: var(--gray-100); color: var(--gray-700); }
.firma-modal-body { padding: 18px 20px; overflow: auto; }
.firma-doc-name { font-size: 13px; font-weight: 700; color: var(--gray-800); margin: 0 0 10px; word-break: break-word; }
.firma-resumen { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.firma-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.firma-chip.ok { background: var(--success-light); color: var(--success); }
.firma-chip.bad { background: rgba(234, 88, 12, 0.12); color: #ea580c; }
.firma-meta { font-size: 11px; color: var(--gray-500); }
.firma-mensaje { font-size: 12px; color: var(--gray-600); background: var(--gray-50); border-radius: 8px; padding: 8px 12px; margin: 0 0 10px; }
.firma-hash { display: flex; flex-direction: column; gap: 3px; margin-bottom: 14px; }
.firma-hash code { font-size: 11px; color: var(--gray-600); background: var(--gray-100); padding: 4px 8px; border-radius: 6px; overflow-wrap: anywhere; }
.firma-vacio { font-size: 12px; color: var(--gray-500); }
.firma-card { border: 1px solid var(--gray-200); border-radius: 12px; padding: 14px; margin-bottom: 12px; }
.firma-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
.firma-idx { font-size: 12px; font-weight: 700; color: var(--gray-700); }
.firma-estado { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.firma-estado.ok { background: var(--success-light); color: var(--success); }
.firma-estado.bad { background: rgba(220, 38, 38, 0.1); color: var(--danger); }
.firma-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.firma-item { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.firma-fl { font-size: 10.5px; color: var(--gray-400); font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
.firma-fv { font-size: 12.5px; color: var(--gray-800); font-weight: 600; overflow-wrap: anywhere; }
.firma-checks { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--gray-200); }
.firma-checks span { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
.firma-checks span::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--gray-300); }
.firma-checks span.ok { background: var(--success-light); color: var(--success); }
.firma-checks span.ok::before { background: var(--success); }
.firma-checks span.bad { background: rgba(220, 38, 38, 0.08); color: var(--danger); }
.firma-checks span.bad::before { background: var(--danger); }
.firma-checks span.na { background: var(--gray-100); color: var(--gray-500); }
.rida-spin { animation: rida-spin 0.7s linear infinite; }
@keyframes rida-spin { to { transform: rotate(360deg); } }

/* ═══════ Modal subir documento + validación de firma ═══════ */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: 100%;
  max-width: 760px;
  max-height: 92vh;
  overflow: auto;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}
.modal--amplio { max-width: 980px; }

/* ─── Consolidado por localidad (motor de cálculo AH) ─── */
.motor-estado {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-500);
  padding: 8px 0;
}
.motor-error {
  padding: 10px 12px;
  border-radius: var(--radius);
  background: #FEF2F2;
  border: 1px solid #FECACA;
  color: #B91C1C;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
}
.motor-resumen {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.motor-chip {
  font-size: 12px;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--gray-100, #f3f4f6);
  color: var(--gray-600, #4b5563);
}
.motor-chip.ok {
  background: #f0fdf4;
  color: var(--success-dark, #15803d);
  border: 1px solid #bbf7d0;
}
.motor-meta { font-size: 12.5px; color: var(--gray-500); }
.motor-meta b { color: var(--gray-800); }
.motor-scroll {
  max-height: 46vh;
  overflow: auto;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
}
.motor-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}
.motor-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--gray-500);
  background: var(--gray-100, #f3f4f6);
  padding: 8px 10px;
  white-space: nowrap;
}
.motor-table td {
  padding: 8px 10px;
  border-top: 1px solid var(--gray-200);
  color: var(--gray-700, #374151);
}
.motor-table .num { text-align: right; font-variant-numeric: tabular-nums; }
.motor-table .motor-loc {
  font-weight: 700;
  color: var(--gray-800);
  background: var(--gray-50, #f9fafb);
  vertical-align: top;
}
.motor-table .motor-fuerte { font-weight: 700; color: var(--gray-900); }
.motor-aviso {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--gray-500);
  line-height: 1.5;
}
.motor-totales { margin-top: 16px; }
.motor-totales h4 {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--gray-500);
  margin: 0 0 8px;
}
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--gray-200);
}
.modal-header h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); margin: 0; }
.modal-subtitulo { font-size: 12px; font-weight: 600; color: var(--gray-400); margin: 2px 0 0; }
.modal-body { padding: 18px 20px; }
.rida-carga-botones { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.rida-carga-fila { display: flex; align-items: center; gap: 10px; }
.rida-carga-btn {
  flex: 0 0 auto;
  min-width: 280px;
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  padding: 10px 12px;
  font-size: 13px;
  font-weight: 700;
}
.rida-doc-info {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1 1 auto;
  font-size: 12px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
}
.rida-doc-info .elp { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rida-doc-info.ok { background: #f0fdf4; color: var(--success-dark, #15803d); border: 1px solid #bbf7d0; }
.rida-doc-info.vacio { background: var(--gray-100, #f3f4f6); color: var(--gray-400, #9ca3af); }
.rida-carga-aviso {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 14px;
  border-radius: var(--radius);
  background: #FEF3C7;
  border: 1px solid #FDE68A;
  color: #92400E;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.45;
}
.rida-carga-aviso svg { flex: 0 0 auto; margin-top: 1px; }
.rida-doc-campos { display: flex; flex-direction: column; gap: 10px; }
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid var(--gray-200);
}
.modal-body .input-group { margin-bottom: 14px; }
.form-input {
  width: 100%;
  padding: 9px 12px;
  border: 1.5px solid var(--gray-200);
  border-radius: var(--radius);
  font-size: 13px;
  font-family: inherit;
  color: var(--gray-900);
  background: var(--white);
  outline: none;
}
.form-input:focus { border-color: var(--gray-900); }
.form-input-italic::placeholder { font-style: italic; color: var(--gray-400); }
.upload-error { color: var(--danger); font-size: 12px; margin-top: 8px; }
.confirm-modal {
  background: var(--white);
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  max-width: 420px;
  width: 100%;
  padding: 32px;
  text-align: center;
}
.confirm-icon {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  background: var(--gray-100);
  color: var(--gray-500);
  border-radius: 14px;
}
.confirm-icon.val-con { background: var(--success-light, #dcfce7); color: var(--success-dark, #15803d); }
.confirm-icon.val-sin { background: var(--gray-100); color: var(--gray-500); }
.confirm-icon.val-err { background: var(--danger-light); color: var(--danger); }
.confirm-title { font-size: 18px; font-weight: 800; color: var(--gray-900); margin: 0 0 8px; }
.confirm-text { font-size: 14px; color: var(--gray-600); margin: 0 0 4px; line-height: 1.5; }
.confirm-subtext { font-size: 12px; color: var(--gray-400); margin: 0 0 24px; line-height: 1.5; }
.confirm-actions { display: flex; gap: 10px; justify-content: center; }
.confirm-actions .btn { min-width: 120px; justify-content: center; }

/* ═══════ Avisos ═══════ */
.rida-toast {
  padding: 12px 16px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 600;
}
.rida-toast.ok { background: var(--success-light); color: var(--success-dark); }
.rida-toast.error { background: var(--danger-light); color: var(--danger-dark); }
.rida-alert {
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
}
.rida-bloqueo {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  border: 1px solid var(--danger-light);
  border-left: 4px solid var(--danger);
  background: var(--danger-light);
  color: var(--gray-800);
}
.rida-bloqueo svg { color: var(--danger); flex-shrink: 0; margin-top: 2px; }
.rida-bloqueo strong { font-size: 14px; font-weight: 700; }
.rida-bloqueo p { font-size: 13px; color: var(--gray-600); margin-top: 2px; }

/* ═══════ Mis solicitudes ═══════ */
.rida-acciones {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 14px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
}
.btn-solicitudes {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--primary);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: filter 0.15s ease;
}
.btn-solicitudes:hover { filter: brightness(0.94); }
.rida-acciones-sub {
  font-size: 12px;
  color: var(--gray-500);
}

/* ═══════ Sección: RIDA por localidad ═══════ */
.rida-seccion {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}
.rida-seccion-texto h2 {
  font-size: 17px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.rida-seccion-texto p {
  font-size: 12.5px;
  color: var(--gray-500);
  margin: 4px 0 0;
  max-width: 640px;
}
.rida-count-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-700);
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: 999px;
  padding: 5px 12px;
  white-space: nowrap;
}
.rida-docs-franja-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* ═══════ Filtro por estado ═══════ */
.rida-segment {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius);
  padding: 4px;
  box-shadow: var(--shadow-sm);
}
.rida-seg {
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
.rida-seg:hover { color: var(--gray-700); background: var(--gray-50); }
.rida-seg.active { background: var(--gray-800); color: #fff; }
.rida-seg-count {
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 10px;
  background: var(--gray-200);
  color: var(--gray-600);
}
.rida-seg.active .rida-seg-count { background: rgba(255, 255, 255, 0.18); color: #fff; }

/* ═══════ Buscador ═══════ */
.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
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
  white-space: nowrap;
}

/* ═══════ Lista de localidades (filas) ═══════ */
.rida-lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rida-row {
  display: flex;
  align-items: center;
  gap: 20px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-left: 4px solid var(--gray-300);
  border-radius: var(--radius-md);
  padding: 13px 18px;
  box-shadow: var(--shadow-sm);
  transition: var(--transition);
}
.rida-row:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--gray-300);
  border-left-color: var(--rida);
}
.rida-row.es-pendiente { border-left-color: var(--rida); }
.rida-row.es-proceso { border-left-color: var(--success); }
.rida-row.es-cerrado { border-left-color: var(--gray-400); }
.rida-row-main {
  flex: 1;
  min-width: 0;
}
.rida-row-titulo {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}
.rida-row-icono {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--rida-light);
  color: var(--rida);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.rida-row-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rida-row-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: var(--gray-500);
  margin: 4px 0 0;
  padding-left: 37px;
}
.rida-row-id {
  font-family: monospace;
  font-size: 11px;
  font-weight: 700;
  color: var(--gray-500);
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: 6px;
  padding: 1px 7px;
}
.rida-row-stats {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.rida-row-stat {
  font-size: 12.5px;
  color: var(--gray-500);
  white-space: nowrap;
  padding: 5px 11px;
  background: var(--gray-50);
  border-radius: 999px;
}
.rida-row-stat b {
  font-size: 14px;
  font-weight: 800;
  color: var(--rida-dark);
  margin-right: 3px;
}
.rida-row-btn {
  width: 232px;
  flex-shrink: 0;
  justify-content: center;
  gap: 6px;
  white-space: nowrap;
}
/* ═══════ Vacíos ═══════ */
.rida-empty {
  text-align: center;
  color: var(--gray-500);
  padding: 40px 16px;
}

/* Cards de comunidades: en pantallas medianas/pequeñas se apilan para que
   stats, badge de estado y botones nunca desborden la tarjeta. */
@media (max-width: 900px) {
  .rida-row {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 14px;
  }
  .rida-row-main { min-width: 0; }
  .rida-row-sub { padding-left: 0; }
  .rida-row-title {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
  }
  .rida-row-stats {
    flex-wrap: wrap;
    width: 100%;
    row-gap: 6px;
  }
  .rida-row-stat { padding: 4px 10px; font-size: 12px; }
  .rida-row-btn {
    width: 100%;
    min-width: 0;
    flex: none;
  }
}
@media (max-width: 768px) {
  .hero-top { flex-direction: column; align-items: flex-start; }
  .hero-derecha { justify-content: flex-start; min-width: 0; }
  .hero-meta-item dd { white-space: normal; }
  .rida-seccion { flex-direction: column; align-items: flex-start; }
  .rida-acciones { flex-direction: column; align-items: stretch; }
  .btn-solicitudes { width: 100%; justify-content: center; }
  .toolbar { flex-wrap: wrap; }
  .search-box { max-width: none; flex-basis: 100%; }
  .rida-segment { overflow-x: auto; scrollbar-width: thin; }
  .rida-seg { flex: 0 0 auto; }
}

/* ═══ Fotograma del evento: ahora en el componente compartido
       components/fotograma/FotogramaEvidencia.vue (estilos incluidos). ═══ */
.hero-flujo {
  margin-top: 14px;
}
.hero-flujo-barra {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: 12px;
  background: var(--rida-light, #f0f9ff);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
}
.hero-flujo-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--rida-dark, #0c4a6e);
  margin-right: 2px;
}
.rida-ayuda-paneles {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.rida-kpis {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 18px;
}
.rida-kpi {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  box-shadow: var(--shadow-sm);
}
.rida-kpi-n {
  font-size: 22px;
  font-weight: 800;
  color: var(--gray-800);
  line-height: 1;
}
.rida-kpi-l {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-500);
}
@media (max-width: 640px) {
  .rida-kpis { grid-template-columns: repeat(2, 1fr); }
}


.hero-totales {
  margin: 8px 0 0;
  padding: 8px 12px;
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  font-size: 13px;
  color: var(--gray-700);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  width: fit-content;
}
.hero-totales-item { white-space: nowrap; }
.hero-totales-item strong { font-weight: 800; color: var(--gray-900); }
.hero-totales-sep { color: var(--gray-400); font-weight: 700; }


/* ===== Ayuda Humanitaria expediente guiado ===== */
.ahx-hero { background:#fff; border:1px solid var(--gray-200); border-radius:16px; padding:.85rem 1rem; margin-bottom:.1rem; }
.ahx-hero-top { display:flex; justify-content:space-between; gap:.75rem; align-items:flex-start; flex-wrap:wrap; }
.ahx-kicker { margin:0 0 .12rem; font-size:.62rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--gray-500); }
.ahx-title { margin:0; display:flex; align-items:baseline; gap:.55rem; flex-wrap:wrap; line-height:1.15; }
.ahx-title-main { font-size:1.55rem; font-weight:800; color:#1F2937; letter-spacing:-.01em; }
.ahx-title-rida { display:inline-flex; align-items:center; padding:.16rem .55rem; border-radius:999px; background:#F9FAFB; border:1px solid var(--gray-200); color:var(--gray-600); font-weight:700; font-size:.76rem; letter-spacing:.01em; white-space:nowrap; }
.ahx-sub { margin:.22rem 0 0; font-size:.84rem; color:var(--gray-600); line-height:1.35; display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
.ahx-sub-place { font-weight:600; color:#374151; }
.ahx-sub-sep { color:var(--gray-400); font-size:.8rem; line-height:1; }
.ahx-sub-event { color:var(--gray-600); }
.ahx-hero-actions { display:flex; align-items:center; gap:.55rem; margin-left:auto; flex-wrap:wrap; }
.ahx-btn-manual { background:#C81E45; color:#fff; border:1px solid #C81E45; font-weight:700; }
.ahx-btn-manual:hover { background:#9F1737; border-color:#9F1737; color:#fff; }
.ahx-totales { margin-top: .55rem; display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .5rem; font-size: .82rem; color: #64748b; }
.ahx-totales-item strong { color: #0f172a; font-weight: 800; }
.ahx-totales-sep { color: #cbd5e1; }
.ahx-estado { display:inline-flex; padding:.28rem .7rem; border-radius:999px; font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.03em; }
.ahx-estado.is-success { background:#DCFCE7; color:#166534; }
.ahx-estado.is-warning { background:#FEF3C7; color:#92400E; }
.ahx-estado.is-danger { background:#FEE2E2; color:#B91C1C; }
.ahx-estado.is-info { background:#DBEAFE; color:#1D4ED8; }
.ahx-estado.is-neutral { background:#F3F4F6; color:#4B5563; }
.ahx-meta { margin-top:.6rem; display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:.5rem; }
.ahx-meta--evento { margin-top: .75rem; padding-top: .75rem; border-top: 1px dashed #e2e8f0; }
.ahx-meta-item { background:#FAFAFA; border:1px solid var(--gray-200); border-radius:10px; padding:.55rem .75rem; }
.ahx-meta-item--wide { grid-column: span 1; }
.ahx-meta-k { display:block; font-size:.6rem; font-weight:700; text-transform:uppercase; letter-spacing:.05em; color:var(--gray-500); margin-bottom:.2rem; }
.ahx-meta-v { display:block; font-size:.84rem; color:var(--gray-800); font-weight:600; line-height:1.3; }
.ahx-cta { margin-top:.45rem; padding:.7rem .85rem; border:1px solid var(--gray-200); background:#FAFAFA; border-radius:12px; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap; }
.ahx-cta-timeline { display:block; }
.ahx-cta-timeline .ahx-cta-actions { margin-top:.75rem; justify-content:flex-end; }
.ahx-inline-timeline-hero :deep(.aah-card) { border:0; padding:0; margin:0; box-shadow:none; background:transparent; }
.ahx-cta-label { margin:0; font-size:.62rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:#3F6A3A; }
.ahx-cta-title { margin:.2rem 0 0; font-size:1rem; font-weight:700; color:var(--gray-900); }
.ahx-cta-hint { margin:.25rem 0 0; font-size:.78rem; color:var(--gray-600); }
.ahx-cta-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-left:auto; }

.ahx-layout { display:block; margin-bottom:1rem; }
.ahx-layout-single { display:block; }
.ahx-main, .ahx-side { min-width:0; display:flex; flex-direction:column; gap:1rem; }
.ahx-card { background:#fff; border:1px solid var(--gray-200); border-radius:16px; padding:.85rem; }
.ahx-card-head { margin-bottom:.55rem; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; }
.ahx-card-title { margin:0; font-size:1rem; color:var(--gray-900); }
.ahx-card-sub { margin:.25rem 0 0; font-size:.76rem; color:var(--gray-500); }

.ahx-stepper { display:flex; gap:.45rem; flex-wrap:wrap; margin: .25rem 0 .9rem; align-items:center; }
.ahx-step { display:inline-flex; align-items:center; gap:.5rem; padding:.55rem .8rem; border-radius:10px; border:1px solid var(--gray-200); background:#fff; cursor:pointer; color:var(--gray-700); font:inherit; }
.ahx-step:hover { border-color:var(--gray-400); background:#FAFAFA; }
.ahx-step.is-done { background:#fff; border-color:var(--gray-200); color:var(--gray-600); }
.ahx-step.is-active { background:#fff; border-color: var(--step-accent); color:#111827; box-shadow: 0 0 0 1px var(--step-accent); }
.ahx-step.is-todo { background:#fff; color:var(--gray-500); }
.ahx-step.open { outline:2px solid var(--step-accent, #4B5563); outline-offset:1px; }
.ahx-step.is-todo.open { background:#F9FAFB; border-color: var(--step-accent, #9CA3AF); color:var(--gray-800); }
.ahx-step-num { width:20px; height:20px; border-radius:999px; display:inline-flex; align-items:center; justify-content:center; font-size:.68rem; font-weight:800; background: color-mix(in srgb, var(--step-accent) 14%, #fff); color: var(--step-accent); flex-shrink:0; }
.ahx-step.is-active .ahx-step-num { background: var(--step-accent); color:#fff; }
.ahx-step.is-done .ahx-step-num { background: color-mix(in srgb, var(--step-accent) 14%, #fff); color: var(--step-accent); }
.ahx-step-label { font-size:.76rem; font-weight:700; white-space:nowrap; }

.ahx-panels { display:flex; flex-direction:column; gap:.75rem; }
.ahx-panel { border:1px solid var(--gray-200); border-left:4px solid var(--step-accent, var(--gray-200)); border-radius:14px; overflow:hidden; background:#fff; }
.ahx-panel.open { border-color: color-mix(in srgb, var(--step-accent) 42%, var(--gray-300)); border-left-color: var(--step-accent); box-shadow:0 1px 2px rgba(17,24,39,.04); }
.ahx-panel-head { width:100%; text-align:left; padding:.72rem .9rem; background:#FCFCFC; border:0; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; cursor:pointer; font:inherit; }
.ahx-panel.open .ahx-panel-head { background: color-mix(in srgb, var(--step-accent) 4%, #fff); border-bottom:1px solid var(--gray-200); }
.ahx-panel-kicker { display:block; font-size:.6rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color: var(--step-accent); margin-bottom:.2rem; }
.ahx-panel-title { margin:0; font-size:.92rem; color:var(--gray-900); }
.ahx-panel-desc { margin:.25rem 0 0; font-size:.74rem; color:var(--gray-500); line-height:1.45; }
.ahx-panel-state { flex-shrink:0; display:inline-flex; padding:.22rem .55rem; border-radius:999px; font-size:.64rem; font-weight:700; text-transform:uppercase; }
.ahx-panel-state.is-active { background: var(--step-accent); color:#fff; }
.ahx-panel-state.is-done { background: color-mix(in srgb, var(--step-accent) 14%, #fff); color: var(--step-accent); }
.ahx-panel-state.is-todo { background:#F3F4F6; color:#6B7280; }
.ahx-panel-body { padding:.75rem .9rem; display:flex; flex-direction:column; gap:.7rem; }
.ahx-note { padding:.6rem .75rem; background:#FAFAFA; border:1px solid var(--gray-200); border-radius:10px; font-size:.76rem; color:var(--gray-600); }
.ahx-note-warn { background:#FFFBEB; border-color:#FDE68A; color:#92400E; }
.ahx-kits-cta { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:.75rem .9rem; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:10px; }
.ahx-kits-cta-copy { min-width:0; }
.ahx-kits-cta-title { margin:0; font-size:.8rem; font-weight:700; color:#1F2937; }
.ahx-kits-cta-text { margin:2px 0 0; font-size:.74rem; color:#64748B; }
.ahx-kits-cta-btn { white-space:nowrap; text-decoration:none; display:inline-flex; align-items:center; padding:.45rem .8rem; border-radius:8px; border:1px solid #CBD5E1; background:#fff; color:#334155; font-size:.76rem; font-weight:600; }
.ahx-kits-cta-btn:hover { background:#F8FAFC; border-color:#94A3B8; }

.ahx-dl { margin:0; display:flex; flex-direction:column; gap:.65rem; }
.ahx-dl > div { display:flex; justify-content:space-between; gap:1rem; padding-bottom:.55rem; border-bottom:1px dashed var(--gray-100); }
.ahx-dl > div:last-child { border-bottom:0; padding-bottom:0; }
.ahx-dl dt { font-size:.72rem; color:var(--gray-500); }
.ahx-dl dd { margin:0; font-size:.78rem; color:var(--gray-800); font-weight:600; text-align:right; }
.ahx-manual-wrap { display:flex; flex-direction:column; gap:.55rem; max-width: 100%; }
.ahx-manual-toolbar { display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap; max-width: 100%; padding:.1rem 0 .35rem; border-bottom:1px solid var(--gray-100); margin-bottom:.25rem; }
.ahx-manual-toolbar-left { display:flex; align-items:center; gap:.5rem; }
.ahx-manual-page-label { font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.05em; color:var(--gray-500); }
.ahx-manual-page { font-size:.82rem; color:var(--gray-800); font-weight:700; }
.ahx-manual-nav { display:flex; gap:.75rem; align-items:center; flex-wrap:wrap; }
.ahx-manual-nav-arrows { display:flex; gap:.45rem; align-items:center; }
.ahx-manual-book-shell { border:1px solid var(--gray-200); border-radius:10px; background:#F7F7F5; padding:8px 52px; overflow:visible; max-width: 100%; width:100%; position:relative; box-sizing:border-box; }
.ahx-book-side-btn { position:absolute; top:50%; transform:translateY(-50%); width:38px; height:72px; border:1px solid #D8D8D8; background:rgba(255,255,255,.96); color:#555; border-radius:10px; display:flex; align-items:center; justify-content:center; cursor:pointer; z-index:8; font-size:.68rem; font-weight:700; box-shadow:0 1px 2px rgba(0,0,0,.06); }
.ahx-book-side-btn:hover:not(:disabled) { background:#fff; color:#222; border-color:#BDBDBD; }
.ahx-book-side-btn:disabled { opacity:.35; cursor:default; }
.ahx-book-side-btn.is-prev { left:7px; }
.ahx-book-side-btn.is-next { right:7px; }
.ahx-book-side-btn span { writing-mode:horizontal-tb; }
@media (max-width: 760px) {
  .ahx-book-side-btn { display:none; }
  .ahx-manual-book-shell { padding:8px; }
}
.ahx-manual-book { width:100%; min-height:320px; margin:0 auto; position:relative; }
/* sin sombreado vertical en bordes */
.ahx-book-page { background:#FFFEFC; border:1px solid #E7E5E4; box-shadow: inset 0 0 0 1px rgba(255,255,255,.6); overflow:hidden; }
.ahx-book-page.is-cover-page { background:#B91C3C; border:1px solid #9F1634; box-shadow:none; overflow:hidden; }
.ahx-book-page.is-cover-page .ahx-book-page-inner { padding:0; }
.ahx-cover { height:100%; min-height:100%; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; padding:2.2rem 2rem; background:#0F766E; color:#fff; position:relative; }
.ahx-cover-kicker { margin:0 0 1rem; font-size:.72rem; font-weight:800; letter-spacing:.18em; text-transform:uppercase; color:rgba(255,255,255,.85); }
.ahx-cover-logo-wrap { width:132px; height:132px; border-radius:999px; background:#fff; display:flex; align-items:center; justify-content:center; margin:0 0 1rem; box-shadow:0 4px 14px rgba(0,0,0,.12); padding:14px; flex-shrink:0; }
.ahx-cover-logo { width:100%; height:100%; object-fit:contain; display:block; }
.ahx-cover-badge { display:inline-flex; align-items:center; justify-content:center; padding:.55rem 1.1rem; border-radius:999px; background:#fff; color:#0F766E; font-size:.95rem; font-weight:900; letter-spacing:.1em; margin-bottom:1.2rem; }
.ahx-cover-system { margin:0 0 .5rem; font-size:.9rem; font-weight:700; color:rgba(255,255,255,.92); text-transform:uppercase; letter-spacing:.08em; }
.ahx-cover-title { margin:0; font-size:2.4rem; line-height:1.08; color:#fff; font-weight:900; max-width:340px; }
.ahx-cover-line { width:90px; height:4px; background:rgba(255,255,255,.75); margin:1.2rem 0; border-radius:2px; }
.ahx-cover-sub { margin:0; font-size:.95rem; color:rgba(255,255,255,.92); line-height:1.6; max-width:320px; }
.ahx-cover-meta { margin-top:1.2rem; }
.ahx-cover-meta-label { margin:0 0 .2rem; font-size:.62rem; font-weight:800; text-transform:uppercase; letter-spacing:.12em; color:rgba(255,255,255,.72); }
.ahx-cover-role { margin:0; font-size:1rem; font-weight:800; color:#fff; line-height:1.4; }
.ahx-cover-hint { margin-top:auto; padding-top:1.6rem; font-size:.72rem; color:rgba(255,255,255,.78); font-style:italic; }
.ahx-book-page,
.ahx-book-page-inner,
.ahx-manual-book .stf__item,
.ahx-manual-book .stf__block,
.ahx-manual-book .--soft,
.ahx-manual-book .--hard { background-color:#FFFEFC !important; }
.ahx-book-page-inner { height:100%; padding:1.35rem 1.45rem 2.2rem 1.45rem; position:relative; overflow:hidden; box-sizing:border-box; }
.ahx-book-page.is-step-page .ahx-book-page-inner { padding:1.35rem 1.45rem 2.2rem 1.7rem; }
.ahx-book-stepbar { position:absolute; top:0; bottom:0; width:7px; height:auto; border-radius:0; left:auto; right:auto; }
/* disposición de libro de 2 hojas: la línea va al borde exterior, nunca al lomo/medio */
.stf__item.--left .ahx-book-stepbar { left:0 !important; right:auto !important; }
.stf__item.--right .ahx-book-stepbar { right:0 !important; left:auto !important; }
.stf__item.--left .ahx-book-page.is-step-page .ahx-book-page-inner { padding-left:1.7rem; padding-right:1.45rem; }
.stf__item.--right .ahx-book-page.is-step-page .ahx-book-page-inner { padding-right:1.7rem; padding-left:1.45rem; }
/* portada (se ve sola a la derecha): borde exterior derecho */
.ahx-book-page.is-cover-page .ahx-book-stepbar { right:0 !important; left:auto !important; }
.ahx-book-step-badge { display:inline-flex; align-items:center; gap:.4rem; margin:0 0 .45rem; padding:.2rem .55rem; border:1px solid #D1D5DB; border-radius:999px; font-size:.6rem; font-weight:800; text-transform:uppercase; letter-spacing:.05em; }
.ahx-book-step-dot { width:8px; height:8px; border-radius:999px; flex:0 0 auto; }
.ahx-book-kicker { margin:0 0 .2rem; font-size:.6rem; font-weight:800; text-transform:uppercase; letter-spacing:.1em; color:var(--gray-500); }
.ahx-book-title { margin:0; font-size:1.1rem; line-height:1.2; color:var(--gray-900); }
.ahx-book-lead { margin:.35rem 0 .65rem; font-size:.74rem; color:var(--gray-600); line-height:1.55; }
.ahx-book-step { margin:0 0 .15rem; font-size:.62rem; font-weight:800; text-transform:uppercase; letter-spacing:.08em; color:var(--gray-500); }
.ahx-book-when { margin:.35rem 0 .55rem; font-size:.72rem; color:var(--gray-600); line-height:1.5; }
.ahx-book-rule { margin:0 0 .65rem 0; padding:.6rem .7rem; background:#FAFAFA; border:1px solid var(--gray-200); border-radius:8px; }
.ahx-book-rule-title { margin:0 0 .2rem; font-size:.64rem; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:var(--gray-600); }
.ahx-book-rule p:last-child { margin:0; font-size:.72rem; color:var(--gray-700); line-height:1.5; }
.ahx-book-block { margin-top:.5rem; }
.ahx-book-block-title { margin:0 0 .18rem; font-size:.64rem; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:var(--gray-500); }
.ahx-book-block p { margin:0; font-size:.73rem; color:var(--gray-700); line-height:1.55; }
.ahx-book-block ul { margin:0; padding-left:.95rem; font-size:.73rem; color:var(--gray-700); line-height:1.55; }
.ahx-book-block li + li { margin-top:.14rem; }
.ahx-book-summary-list b { color:var(--gray-800); }
.ahx-book-example { background:#FAFAFA; border:1px solid var(--gray-200); border-radius:8px; padding:.5rem .6rem; margin-left:0; }
.ahx-book-example .ahx-book-block-title { margin-bottom:.12rem; }
.ahx-book-role { background:#F8FAFC; border:1px solid #DDE3EA; border-radius:8px; padding:.5rem .6rem; margin-left:0; }
.ahx-book-role .ahx-book-block-title { color:#475569; margin-bottom:.12rem; }
.ahx-book-hint { margin:.7rem 0 0; font-size:.68rem; color:var(--gray-500); font-style:italic; }
.ahx-book-end { margin:.8rem 0 0; font-size:.72rem; color:var(--gray-500); font-style:italic; }
.ahx-book-num { position:absolute; right:14px; bottom:10px; font-size:.68rem; color:var(--gray-400); font-weight:600; }
.ahx-book-blank { height:100%; min-height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; color:#9CA3AF; padding:2rem; }
.ahx-book-blank-kicker { margin:0 0 .6rem; font-size:.68rem; font-weight:800; letter-spacing:.16em; text-transform:uppercase; color:#B0B7C3; }
.ahx-book-blank-title { margin:0; font-size:1.2rem; font-weight:800; color:#9CA3AF; }
.ahx-book-blank-sub { margin:.35rem 0 0; font-size:.76rem; color:#A8B0BA; }
.ahx-book-blank-note { margin:1.2rem 0 0; font-size:.7rem; color:#B5BDC6; font-style:italic; max-width:220px; line-height:1.5; }
.ahx-book-page.is-step-page .ahx-book-block-title { color: var(--step-accent, #6B7280); }

.ahx-tools { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap; padding:.65rem .75rem; background:#FAFAFA; border:1px solid var(--gray-200); border-radius:10px; }
.ahx-tools-title { margin:0; font-size:.76rem; font-weight:700; color:var(--gray-800); }
.ahx-tools-sub { margin:.2rem 0 0; font-size:.72rem; color:var(--gray-500); }
.ahx-tools-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-left:auto; }

.ahx-context-toggle { width:100%; text-align:left; background:transparent; border:0; padding:0; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; cursor:pointer; font:inherit; }
.ahx-context-body { padding: .6rem .9rem .8rem; }
.ahx-context-divider { height:1px; background: linear-gradient(90deg, transparent, var(--gray-200) 10%, var(--gray-200) 90%, transparent); margin: .6rem 0; }
.ahx-fotograma-wrap { margin-top: 0; }
.ahx-fotograma-wrap :deep(.fotograma-card),
.ahx-fotograma-wrap :deep(.fotograma-evidencia),
.ahx-fotograma-wrap :deep(section) { margin-top: 0; }
.ahx-context-body .rida-docs-franja { margin-bottom: 0; }
.ahx-context-body .rida-docs-franja-head { margin-bottom: .75rem; }
.ahx-flow-top { margin-bottom: .65rem; padding-bottom: .65rem; border-bottom: 1px solid var(--gray-100); }
.ahx-inline-timeline { min-width:0; }
.ahx-flow-steps { min-width:0; }
.ahx-steps-label { margin:0 0 .6rem; font-size:.64rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:var(--gray-500); }
.ahx-flow-steps .ahx-stepper { margin:0; }
.ahx-inline-timeline :deep(.aah-card) { border: 0; padding: 0; margin: 0; box-shadow: none; background: transparent; }
.ahx-inline-timeline :deep(.aah-title) { font-size: .92rem; margin-bottom: .2rem; }
.ahx-inline-timeline :deep(.aah-sub) { margin-bottom: .75rem; font-size: .74rem; }
.ahx-inline-timeline :deep(.aah-head),
.ahx-inline-timeline :deep(.aah-header) { margin-bottom: .5rem; }
.ahx-context-details { margin: 0 0 .1rem; background:#fff; border:1px solid var(--gray-200); border-radius:16px; overflow:hidden; box-shadow: 0 1px 2px rgba(17,24,39,.03); }
.ahx-context-summary { padding:.68rem .9rem; cursor:pointer; font-size:.82rem; color:var(--gray-700); display:flex; justify-content:space-between; gap:1rem; align-items:center; list-style:none; user-select:none; }
.ahx-context-summary::-webkit-details-marker { display:none; }
.ahx-context-summary:hover { background:#FAFCFA; }
.ahx-context-summary-left { display:flex; align-items:center; gap:.75rem; min-width:0; }
.ahx-context-summary-text { display:flex; flex-direction:column; gap:.1rem; }
.ahx-context-title { font-size:.9rem; font-weight:700; color:var(--gray-900); }
.ahx-context-hint { font-size:.72rem; color:var(--gray-500); font-weight:500; }
.ahx-hint-open { display:none; }
details[open] .ahx-hint-open { display:inline; }
details[open] .ahx-hint-closed { display:none; }
.ahx-context-chevron { width:28px; height:28px; border-radius:8px; background:#F3F6F3; border:1px solid #E7ECE7; display:inline-flex; align-items:center; justify-content:center; color:var(--gray-500); flex-shrink:0; transition: transform .18s ease, background .18s ease; }
details[open] .ahx-context-chevron { transform: rotate(180deg); background:#EEF5EE; color:#356B31; }
.ahx-context-summary-right { display:flex; align-items:center; gap:.5rem; }
.ahx-context-pill { font-size:.68rem; font-weight:700; color:var(--gray-600); background:#F9FAFB; border:1px solid var(--gray-200); padding:.28rem .6rem; border-radius:999px; white-space:nowrap; }

@media (max-width: 1100px) {
  .ahx-layout { display:block; }
  .ahx-meta { grid-template-columns:repeat(2, minmax(0,1fr)); }
  .ahx-flow-top { grid-template-columns:1fr; }
}
@media (max-width: 640px) {
  .ahx-meta { grid-template-columns:1fr; }
  .ahx-hero-actions { margin-left:0; }
  .ahx-flow-steps .ahx-stepper { flex-direction:row; flex-wrap:wrap; }
  .ahx-flow-steps .ahx-step { width:auto; }
}
</style>