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
          <h2>{{ modoAyuda ? 'Documentacion de respaldo para la solicitud de ayuda humanitaria para el municipio' : 'Documentacion del EDAN y RIDA para verificacion y respaldo' }}</h2>
        </div>
        <div class="rida-docs-franja-actions">
          <span class="rida-count-badge">{{ documentos.length }}</span>
          <button type="button" class="btn btn-sm btn-primary" @click="abrirSubirRepoDoc">Agregar documento</button>
        </div>
      </div>
      <div v-if="docsCargando" class="rida-docs-cargando">
        <div class="loading-spinner" style="width:24px;height:24px"></div>
        <span>Cargando documentos...</span>
      </div>
      <div v-else-if="docsError" class="rida-alert">{{ docsError }}</div>
      <div v-else-if="!documentos.length" class="rida-docs-vacia">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <p>Este EDAN todavia no tiene documentos en el repositorio.</p>
        <p class="rida-docs-vacia-sub">Aqui apareceran en un carrusel horizontal.</p>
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
            <span class="rida-doc-firma" :class="docFirmaBadge(d).clase" :title="docFirmaBadge(d).texto">{{ docFirmaBadge(d).texto }}</span>
            <span v-if="docOrigen(d) === 'edan' && docDigital(d)" class="rida-doc-firma rida-doc-origen es-digital" title="Documento digital cargado en sistema">Digital</span>
            <span v-else-if="docOrigen(d) === 'edan'" class="rida-doc-firma rida-doc-origen es-fisico" title="Documento de respaldo fisico/escaneado">Fisico</span>
          </div>
          <div class="rida-doc-actions">
            <button type="button" class="btn btn-sm btn-primary rida-doc-btn" :disabled="docsAbriendo === docId(d)" title="Ver documento" @click="abrirDocumento(d)">
              <svg v-if="docsAbriendo === docId(d)" class="rida-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
              <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>Ver documento</span>
            </button>
            <button v-if="docFirmaBadge(d).clase === 'sig-ok'" type="button" class="btn btn-sm btn-ghost rida-doc-btn rida-doc-btn-firma" title="Ver todas las firmas digitales del documento" @click="verFirma(d)">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            </button>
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
            <h1 class="ahx-title">Solicitud #{{ idSolicitudAyuda || '—' }} <span v-if="codigoRida" class="ahx-title-rida">· RIDA {{ codigoRida }}</span></h1>
            <p class="ahx-sub">
              <span>{{ expedienteAyuda?.nombreMunicipio || evento?.nombreMunicipio || 'Municipio' }}</span>
              <span v-if="expedienteAyuda?.nombreDepartamento || evento?.departamentoNombre"> · {{ expedienteAyuda?.nombreDepartamento || evento?.departamentoNombre }}</span>
              <span v-if="expedienteAyuda?.tipoEvento || evento?.tipoEvento?.nombre"> · {{ expedienteAyuda?.tipoEvento || evento?.tipoEvento?.nombre }}</span>
            </p>
          </div>
          <div class="ahx-hero-actions">
            <span class="ahx-estado" :class="'is-' + estadoAyudaTono">{{ estadoAyudaNombre }}</span>
            <button type="button" class="btn btn-ghost btn-sm" @click="cargarExpedienteAyuda(); cargarEtapaSolicitudAyuda(); timelineKey++">Actualizar</button>
          </div>
        </div>

        <div class="ahx-meta">
          <div class="ahx-meta-item"><span class="ahx-meta-k">Fecha solicitud</span><span class="ahx-meta-v">{{ fmtFechaCorta(expedienteAyuda?.fechaSolicitud || evento?.fechaEvento) }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Días en estado</span><span class="ahx-meta-v">{{ expedienteAyuda?.diasEnEstado ?? '—' }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Responsable</span><span class="ahx-meta-v">{{ expedienteAyuda?.nombreTecnico || 'Sin asignar' }}</span></div>
          <div class="ahx-meta-item"><span class="ahx-meta-k">Nivel actual</span><span class="ahx-meta-v">{{ pasoAyudaIndex + 1 }} de {{ pasosAyuda.length }} · {{ pasosAyuda[pasoAyudaIndex]?.label }}</span></div>
        </div>

        <div class="ahx-cta ahx-cta-timeline" id="ahx-hero-timeline">
          <div v-if="idSolicitudAyuda" class="ahx-inline-timeline ahx-inline-timeline-hero">
            <div v-if="expedienteAyuda && !(expedienteAyuda.motorIniciado ?? expedienteAyuda.motor_iniciado ?? expedienteAyuda.tieneMotor ?? expedienteAyuda.tiene_motor)" class="ahx-note ahx-note-warn" style="margin-bottom:.75rem;">
              <strong>El motor de aprobación aún no está iniciado.</strong> Inicia la aprobación aquí para habilitar el flujo.
            </div>
            <AprobacionAyudaTimeline :key="`timeline-${timelineKey}`" :id-solicitud="idSolicitudAyuda" :acciones-externas="nivelesExternosAyuda" />
          </div>
          <div class="ahx-cta-actions">
            <button type="button" class="btn btn-secondary btn-sm" @click="generarPdfEstimado" :disabled="pdfCargando || motorCargando">{{ pdfCargando ? 'Generando…' : 'PDF estimado' }}</button>
            <button type="button" class="btn btn-secondary btn-sm" @click="abrirMotorCalculo" :disabled="motorCargando || pdfCargando">{{ motorCargando ? 'Calculando…' : 'Consolidado' }}</button>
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
                <span class="rida-count-badge">{{ documentos.length }}</span>
                <button type="button" class="btn btn-sm btn-primary" @click="abrirSubirRepoDoc">Agregar documento</button>
              </div>
            </div>
            <div v-if="docsCargando" class="rida-docs-cargando">
              <div class="loading-spinner" style="width:24px;height:24px"></div>
              <span>Cargando documentos…</span>
            </div>
            <div v-else-if="docsError" class="rida-alert">{{ docsError }}</div>
            <div v-else-if="!documentos.length" class="rida-docs-vacia">
              <p>Este evento no tiene documentos cargados.</p>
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
                  <span class="rida-doc-firma" :class="docFirmaBadge(d).clase" :title="docFirmaBadge(d).texto">{{ docFirmaBadge(d).texto }}</span>
                  <span v-if="docOrigen(d) === 'edan' && docDigital(d)" class="rida-doc-firma rida-doc-origen es-digital" title="Documento digital cargado en sistema">Digital</span>
                  <span v-else-if="docOrigen(d) === 'edan'" class="rida-doc-firma rida-doc-origen es-fisico" title="Documento de respaldo fisico/escaneado">Fisico</span>
                </div>
                <div class="rida-doc-actions">
                  <button type="button" class="btn btn-sm btn-primary rida-doc-btn" :disabled="docsAbriendo === docId(d)" title="Ver documento" @click="abrirDocumento(d)">
                    <span>{{ docsAbriendo === docId(d) ? 'Abriendo…' : 'Ver documento' }}</span>
                  </button>
                  <button v-if="docFirmaBadge(d).clase === 'sig-ok'" type="button" class="btn btn-sm btn-ghost rida-doc-btn rida-doc-btn-firma" title="Ver firmas" @click="verFirma(d)">Firmas</button>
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
                    v-for="(p, i) in pasosAyuda"
                    :key="p.key"
                    type="button"
                    class="ahx-step"
                    :class="['is-' + estadoPasoAyuda(p.key), { open: pasoAyudaVisible === p.key }]"
                    @click="seleccionarPasoAyuda(p.key)"
                  >
                    <span class="ahx-step-num">{{ estadoPasoAyuda(p.key) === 'done' ? '✓' : p.num }}</span>
                    <span class="ahx-step-label">{{ p.label }}</span>
                  </button>
                </div>
              </div>
            </div>

            <div v-if="!idSolicitudAyuda" class="ahx-note">Cargando solicitud de ayuda humanitaria...</div>
            <div class="ahx-panels" v-if="idSolicitudAyuda">

              <div id="ahx-panel-determinacion" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'determinacion' }">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('determinacion')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 2</span>
                    <h3 class="ahx-panel-title">Determinación de necesidades y artículos</h3>
                    <p class="ahx-panel-desc">Calcula necesidades, revisa el resultado y confirma artículos/cantidades.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('determinacion')">{{ estadoPasoAyuda('determinacion') === 'done' ? 'Completado' : estadoPasoAyuda('determinacion') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'determinacion'" class="ahx-panel-body">
                  <div v-if="estadoPasoAyuda('determinacion') !== 'active'" class="ahx-note">{{ estadoPasoAyuda('determinacion') === 'done' ? 'Este paso ya fue completado. Puedes revisar su información.' : 'Este paso se habilitará cuando se complete el paso anterior.' }}</div>
                  <div class="ahx-note">Orden recomendado: 1) calcular necesidades, 2) revisar artículos/cantidades, 3) guardar/aprobar determinación.</div>
                  <div class="ahx-tools">
                    <div>
                      <p class="ahx-tools-title">Herramientas de apoyo</p>
                      <p class="ahx-tools-sub">Sirven para revisar el cálculo antes de confirmar la determinación.</p>
                    </div>
                    <div class="ahx-tools-actions">
                      <button type="button" class="btn btn-secondary btn-sm" @click="abrirMotorCalculo" :disabled="motorCargando || pdfCargando">{{ motorCargando ? 'Calculando…' : 'Ver consolidado por localidad' }}</button>
                      <button type="button" class="btn btn-secondary btn-sm" @click="generarPdfEstimado" :disabled="pdfCargando || motorCargando">{{ pdfCargando ? 'Generando…' : 'Descargar PDF estimado' }}</button>
                    </div>
                  </div>
                  <DeterminacionNecesidades :key="`necesidades-${timelineKey}`" :id-solicitud="idSolicitudAyuda" />
                  <DeterminacionArticulos :key="`determinacion-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-autorizacion" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'autorizacion' }">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('autorizacion')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 3</span>
                    <h3 class="ahx-panel-title">Autorización</h3>
                    <p class="ahx-panel-desc">Valida la solicitud y autoriza o devuelve con observación.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('autorizacion')">{{ estadoPasoAyuda('autorizacion') === 'done' ? 'Completado' : estadoPasoAyuda('autorizacion') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'autorizacion'" class="ahx-panel-body">
                  <div v-if="estadoPasoAyuda('autorizacion') !== 'active'" class="ahx-note">{{ estadoPasoAyuda('autorizacion') === 'done' ? 'Este paso ya fue completado. Puedes revisar su información.' : 'Este paso se habilitará cuando se complete el paso anterior.' }}</div>
                  <AutorizacionAyuda :key="`autorizacion-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-almacen" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'almacen' }">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('almacen')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 4</span>
                    <h3 class="ahx-panel-title">Preparación y despacho en almacén</h3>
                    <p class="ahx-panel-desc">Genera la orden, prepara y ejecuta el despacho.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('almacen')">{{ estadoPasoAyuda('almacen') === 'done' ? 'Completado' : estadoPasoAyuda('almacen') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'almacen'" class="ahx-panel-body">
                  <div v-if="estadoPasoAyuda('almacen') !== 'active'" class="ahx-note">{{ estadoPasoAyuda('almacen') === 'done' ? 'Este paso ya fue completado. Puedes revisar su información.' : 'Este paso se habilitará cuando se complete el paso anterior.' }}</div>
                  <OrdenDespachoAyuda :key="`despacho-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-entrega" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'entrega' }">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('entrega')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 5</span>
                    <h3 class="ahx-panel-title">Entrega</h3>
                    <p class="ahx-panel-desc">Confirma la entrega y registra la recepción/evidencia.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('entrega')">{{ estadoPasoAyuda('entrega') === 'done' ? 'Completado' : estadoPasoAyuda('entrega') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'entrega'" class="ahx-panel-body">
                  <div v-if="estadoPasoAyuda('entrega') !== 'active'" class="ahx-note">{{ estadoPasoAyuda('entrega') === 'done' ? 'Este paso ya fue completado. Puedes revisar su información.' : 'Este paso se habilitará cuando se complete el paso anterior.' }}</div>
                  <EntregaAyuda :key="`entrega-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>

              <div id="ahx-panel-cierre" class="ahx-panel" :class="{ open: pasoAyudaVisible === 'cierre' }">
                <button type="button" class="ahx-panel-head" @click="togglePasoAyuda('cierre')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 6</span>
                    <h3 class="ahx-panel-title">Cierre</h3>
                    <p class="ahx-panel-desc">Cierra el expediente cuando la entrega fue completada.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoAyuda('cierre')">{{ estadoPasoAyuda('cierre') === 'done' ? 'Completado' : estadoPasoAyuda('cierre') === 'active' ? 'Activo' : 'Pendiente' }}</span>
                </button>
                <div v-show="pasoAyudaVisible === 'cierre'" class="ahx-panel-body">
                  <div v-if="estadoPasoAyuda('cierre') !== 'active'" class="ahx-note">{{ estadoPasoAyuda('cierre') === 'done' ? 'Este paso ya fue completado. Puedes revisar su información.' : 'Este paso se habilitará cuando se complete el paso anterior.' }}</div>
                  <CierreAyuda :key="`cierre-${timelineKey}`" :id-solicitud="idSolicitudAyuda" @aprobado="timelineKey++; cargarExpedienteAyuda()" />
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside class="ahx-side">

          <section class="ahx-card">
            <div class="ahx-card-head">
              <div>
                <h2 class="ahx-card-title">Guía rápida</h2>
                <p class="ahx-card-sub">Qué hacer en este expediente, paso a paso.</p>
              </div>
            </div>

            <div class="ahx-guide-intro">
              <strong>Idea clave:</strong> sigue el orden del flujo. Cada paso habilita al siguiente. Si algo está mal, devuelve con observación (no cierres el caso).
            </div>

            <ol class="ahx-guide ahx-guide-steps">
              <li>
                <div class="ahx-guide-step-title">1. Evaluación (aprobación inicial)</div>
                <div class="ahx-guide-step-text"><strong>Qué hacer:</strong> revisa la solicitud y aprueba el nivel en el flujo superior.</div>
                <div class="ahx-guide-step-text"><strong>Resultado:</strong> la solicitud queda validada para calcular la ayuda.</div>
                <div class="ahx-guide-example">Ejemplo: la solicitud llega “En aprobación” → inicias/apruebas evaluación → pasa a Determinación.</div>
              </li>
              <li>
                <div class="ahx-guide-step-title">2. Determinación (necesidades y artículos)</div>
                <div class="ahx-guide-step-text"><strong>Qué hacer:</strong> calcula necesidades, revisa cantidades y confirma los artículos.</div>
                <div class="ahx-guide-step-text"><strong>Resultado:</strong> queda definido qué se entregará (kit/artículos).</div>
                <div class="ahx-guide-example">Ejemplo: 10 familias afectadas → el motor sugiere alimentos/colchones → ajustas cantidades y guardas.</div>
              </li>
              <li>
                <div class="ahx-guide-step-title">3. Autorización</div>
                <div class="ahx-guide-step-text"><strong>Qué hacer:</strong> un responsable revisa y autoriza o devuelve con observación.</div>
                <div class="ahx-guide-step-text"><strong>Resultado:</strong> autorizado para preparar despacho, o devuelto para corrección.</div>
                <div class="ahx-guide-example">Ejemplo: falta justificar una cantidad → “Devolver con observación” → se corrige en Determinación.</div>
              </li>
              <li>
                <div class="ahx-guide-step-title">4. Preparación y despacho</div>
                <div class="ahx-guide-step-text"><strong>Qué hacer:</strong> genera la orden, prepara en almacén y ejecuta el despacho.</div>
                <div class="ahx-guide-step-text"><strong>Resultado:</strong> la ayuda sale del almacén con registro.</div>
                <div class="ahx-guide-example">Ejemplo: se genera orden de despacho → almacén prepara items → se marca como despachado.</div>
              </li>
              <li>
                <div class="ahx-guide-step-title">5. Entrega y 6. Cierre</div>
                <div class="ahx-guide-step-text"><strong>Qué hacer:</strong> registra la entrega/recepción y luego cierra el expediente.</div>
                <div class="ahx-guide-step-text"><strong>Resultado:</strong> caso finalizado con evidencia y trazabilidad.</div>
                <div class="ahx-guide-example">Ejemplo: beneficiario recibe la ayuda → se registra acta/evidencia → “Cerrar expediente”.</div>
              </li>
            </ol>
          </section>
        </aside>

            
      </div>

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
        <h2>RIDA por localidad</h2>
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
                      <button type="button" class="btn btn-sm btn-ghost" @click="verDocRepo(d)">Ver documento</button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Modal: subir documento al repositorio RIDA -->
    <div v-if="modalSubirRepo" class="modal-overlay" @click.self="cerrarSubirRepo">
      <div class="modal">
        <div class="modal-header">
          <div>
            <h3>Subir PDF al repositorio RIDA</h3>
            <p class="modal-subtitulo">Documentacion de respaldo</p>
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
            {{ repoSubiendo ? 'Subiendo…' : 'Subir' }}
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

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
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
import { repoDocsDeEvento } from '../utils/guiaRida'
import type { EventoIntegrantes, EventoReporte, LocalidadEvento } from '../types/rida'
import AprobacionAyudaTimeline from '../components/ayuda/AprobacionAyudaTimeline.vue'
import DeterminacionArticulos from '../components/ayuda/DeterminacionArticulos.vue'
import DeterminacionNecesidades from '../components/ayuda/DeterminacionNecesidades.vue'
import AutorizacionAyuda from '../components/ayuda/AutorizacionAyuda.vue'
import OrdenDespachoAyuda from '../components/ayuda/OrdenDespachoAyuda.vue'
import EntregaAyuda from '../components/ayuda/EntregaAyuda.vue'
import CierreAyuda from '../components/ayuda/CierreAyuda.vue'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import type {
  CalculoArticulo,
  CalculoLocalidad,
  CalculoPreview,
  NivelAprobacionAyuda
} from '../types/ayudaHumanitaria'
import { exportarConsolidadoMotorExcel } from '../utils/exportConsolidadoMotor'
import { construirDatosMotorCalculo, descargarPdfMotorCalculo } from '../services/ridaPdfMake'
import { useSolicitudesStore } from '../stores/solicitudes'
import { useAuthStore } from '../stores/auth'
import { accionesDisponibles, puedeGestionarSolicitudes } from '../utils/solicitudes'
import type { AccionSolicitud } from '../api/solicitudes'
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
const pasoAyudaAbierto = ref<string>('')
const pasosAyuda = [
  { key: 'evaluacion',    num: '1', label: 'Evaluación', desc: 'Inicia y aprueba la evaluación de la solicitud.' },
  { key: 'determinacion', num: '2', label: 'Determinación', desc: 'Calcula necesidades y define artículos/cantidades.' },
  { key: 'autorizacion',  num: '3', label: 'Autorización',  desc: 'Autoriza o devuelve la solicitud.' },
  { key: 'almacen',       num: '4', label: 'Preparación y despacho', desc: 'Genera orden, prepara y despacha desde almacén.' },
  { key: 'entrega',       num: '5', label: 'Entrega', desc: 'Confirma entrega y recepción.' },
  { key: 'cierre',        num: '6', label: 'Cierre', desc: 'Cierra el expediente.' }
] as const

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
const pasoAyudaActual = computed(() => {
  const c = estadoAyudaCodigo.value
  const ex: any = expedienteAyuda.value || {}
  const motorIniciado = !!(ex?.motorIniciado ?? ex?.motor_iniciado ?? ex?.tieneMotor ?? ex?.tiene_motor)
  if (c.includes('CERR')) return 'cierre'
  if (c.includes('ENTREGAD')) return 'cierre'
  if (c.includes('DESPACH')) return 'entrega'
  if (c.includes('PREPAR') || c.includes('DESPACH')) return 'almacen'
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
  // Lleva al usuario al panel/timeline correspondiente
  const targetId = key === 'evaluacion' ? 'ahx-hero-timeline' : `ahx-panel-${key}`
  requestAnimationFrame(() => {
    const el = document.getElementById(targetId)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}
const ctaAyuda = computed(() => {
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
const ayudaContextoAbierto = ref(false)
function fmtFechaCorta(v: any): string {
  if (!v) return '—'
  const s = String(v)
  const d = new Date(s)
  return isNaN(d.getTime()) ? s.slice(0, 10) : d.toLocaleDateString('es-BO')
}

async function cargarExpedienteAyuda() {
  if (!idSolicitudAyuda.value) { expedienteAyuda.value = null; return }
  try { expedienteAyuda.value = await ayudaHumanitariaService.obtener(idSolicitudAyuda.value) }
  catch { /* no bloquea la vista */ }
}

/** Expediente existente que todavía no salió de borrador (o con etapa desconocida):
 *  permite reintentar "Enviar" en vez de quedarse bloqueado. */
const solicitudAyudaEsBorrador = computed(() => {
  if (idSolicitudAyuda.value == null) return false
  const etapa = String(etapaSolicitudAyuda.value ?? '').toUpperCase()
  return etapa === '' || etapa === 'BORRADOR'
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
const repoUpload = ref({ file: null as File | null, idTipo: '' as string | number, nombre: '', fecha: todayISO(), observaciones: '', error: '' })
const docs = ref<DocSlot[]>([
  nuevoSlot('edan-firmado', 'Formulario EDAN firmado', 6),
  nuevoSlot('formulario-rida', 'Formulario RIDA', 74),
  nuevoSlot('informe-tecnico', 'Informe tecnico del municipio', 2),
  nuevoSlot('informe-financiero', 'Informe tecnico financiero del municipio', 3),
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
      nuevoSlot('informe-tecnico', 'Informe tecnico del municipio', 2),
      nuevoSlot('informe-financiero', 'Informe tecnico financiero del municipio', 3),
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
 * solicitud por municipio) o lo crea en BORRADOR. Devuelve `null` (con aviso)
 * si no hay modalidad o el backend rechaza la creación. Lo usan el envío y el
 * motor de cálculo.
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
  etapaSolicitudAyuda.value = 'BORRADOR'
  return nueva.idSolicitud
}

async function enviarSolicitud() {
  if (!todosSubidos.value || enviandoSolicitud.value) return
  if (!evento.value?.idEventoRida) return

  enviandoSolicitud.value = true
  try {
    const idSol = await asegurarExpedienteAyuda()
    if (idSol == null) return

    /* Envía a revisión el expediente recién creado o uno que sigue en BORRADOR
       (solo rol municipal 6/7/8). Sin esto, un expediente existente en borrador
       quedaba atascado: el botón solo abría el motor. */
    let enviada = false
    if (solicitudAyudaEsBorrador.value && puedeGestionarSolicitudes(auth.idRol)) {
      enviada = await solicitudesStore.transicionar(idSol, 'enviar')
      if (!enviada) {
        store.notificar(solicitudesStore.error || 'La solicitud quedó en borrador.', 'error')
      } else {
        etapaSolicitudAyuda.value = 'ENVIADA'
      }
    }

    modalSubir.value = false
    store.notificar(enviada ? 'Solicitud de ayuda humanitaria enviada.' : 'El expediente ya estaba enviado.', 'ok')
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

/** Motivo legible cuando el rol del usuario no puede avanzar la etapa. */
const MOTIVO_BLOQUEO: Record<string, string> = {
  BORRADOR:
    'La solicitud sigue en borrador: faltan documentos de respaldo o el rol municipal (6/7/8) debe enviarla a revisión.',
  ENVIADA: 'La solicitud fue enviada y espera revisión institucional (VIDECI 3/9).',
  EN_REVISION: 'La solicitud está en revisión: debe validarse (VIDECI 3/9).',
  VALIDADA: 'La solicitud está validada: falta iniciar el flujo de aprobación (VIDECI 3/9).',
  CORREGIDA: 'La solicitud fue corregida: VIDECI (3/9) debe retomarla para validarla.',
  OBSERVADA: 'La solicitud está observada: el municipio (6/7/8) debe corregirla y reenviarla.',
  RECHAZADA: 'La solicitud fue rechazada y no admite más acciones.'
}

/** Lee la etapa real del expediente tal como la ve el backend. */
async function refrescarEtapa(): Promise<string> {
  await cargarEtapaSolicitudAyuda()
  return String(etapaSolicitudAyuda.value ?? solicitudesStore.solicitud?.etapa ?? '').toUpperCase()
}

/**
 * `POST /motor-calculo` exige etapa `EN_APROBACION`. Aquí se avanza el
 * expediente por las etapas que el rol del usuario puede ejecutar
 * (`enviar → revisar → validar → iniciar`) y, si aún no se llega, se devuelve
 * `null` con un mensaje que dice exactamente qué falta.
 */
async function prepararMotor(): Promise<number | null> {
  const idSol = await asegurarExpedienteAyuda()
  if (idSol == null) return null

  let etapa = await refrescarEtapa()
  if (ETAPAS_CON_MOTOR_AH.includes(etapa)) return idSol

  for (let i = 0; i < 5 && !ETAPAS_CON_MOTOR_AH.includes(etapa); i++) {
    const acc = accionesDisponibles(etapa, auth.idRol)[0]
    if (!acc) break

    /* `enviar` exige la documentación de respaldo cargada. */
    if (acc.endpoint === 'enviar' && !todosSubidos.value) {
      etapa = 'BORRADOR'
      break
    }

    let ok = false
    if (acc.endpoint === 'iniciar-aprobacion') {
      /* Regla 0 del motor AH: crea los niveles y deja EN_APROBACION. */
      try {
        await ayudaHumanitariaService.iniciar(idSol)
        ok = true
      } catch {
        ok = await solicitudesStore.transicionar(idSol, acc.endpoint as AccionSolicitud)
      }
    } else {
      ok = await solicitudesStore.transicionar(idSol, acc.endpoint as AccionSolicitud)
    }
    if (!ok) break

    timelineKey.value++
    etapa = await refrescarEtapa()
  }

  if (ETAPAS_CON_MOTOR_AH.includes(etapa)) return idSol

  const motivo =
    MOTIVO_BLOQUEO[etapa] ||
    `El expediente está en «${etapa || 'estado desconocido'}»; el motor de cálculo solo corre desde EN APROBACIÓN.`
  motorError.value = motivo
  store.notificar(motivo, 'error')
  return null
}

async function abrirMotorCalculo() {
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
async function generarPdfEstimado() {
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

async function abrirSubirRepoDoc() {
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

function cerrarSubirRepo() {
  if (repoSubiendo.value) return
  modalSubirRepo.value = false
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
    modalSubirRepo.value = false
    await cargarDocsRepo()
    await cargarDocumentos()
  } catch (e: any) {
    u.error = apiError(e, 'Error al subir el documento.')
  } finally {
    repoSubiendo.value = false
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

/** Origen del documento: `origen` del backend o, en su defecto, id_formulario_rida. */
function docDigital(d: RepositorioDoc): boolean {
  const x: any = d
  return !!(x?.digital ?? x?.esDigital ?? x?.es_digital ?? x?.documentoDigital ?? x?.documento_digital)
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
 * API v2 uuid-first (`GET /edan/fotografias?id_edan_localidad=id|uuid`) y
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
.rida-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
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
.rida-doc-acciones {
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
.rida-doc-btn-firma {
  flex: 0 0 28px;
  padding: 0;
  border-color: var(--success, #16a34a);
  color: var(--success, #16a34a);
}
.rida-doc-btn-firma:hover { background: var(--success-light); }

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
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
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
.ahx-hero { background:#fff; border:1px solid var(--gray-200); border-radius:16px; padding:1rem 1.1rem; margin-bottom:1rem; }
.ahx-hero-top { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap; }
.ahx-kicker { margin:0 0 .25rem; font-size:.66rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:var(--gray-500); }
.ahx-title { margin:0; font-size:1.5rem; color:var(--gray-900); line-height:1.2; }
.ahx-title-rida { color:var(--gray-500); font-weight:600; font-size:1.05rem; }
.ahx-sub { margin:.35rem 0 0; font-size:.82rem; color:var(--gray-600); }
.ahx-hero-actions { display:flex; align-items:center; gap:.6rem; margin-left:auto; }
.ahx-estado { display:inline-flex; padding:.28rem .7rem; border-radius:999px; font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.03em; }
.ahx-estado.is-success { background:#DCFCE7; color:#166534; }
.ahx-estado.is-warning { background:#FEF3C7; color:#92400E; }
.ahx-estado.is-danger { background:#FEE2E2; color:#B91C1C; }
.ahx-estado.is-info { background:#DBEAFE; color:#1D4ED8; }
.ahx-estado.is-neutral { background:#F3F4F6; color:#4B5563; }
.ahx-meta { margin-top:1rem; display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:.75rem; }
.ahx-meta-item { background:#F8FAF8; border:1px solid #EDF2EC; border-radius:12px; padding:.7rem .8rem; }
.ahx-meta-k { display:block; font-size:.62rem; font-weight:700; text-transform:uppercase; letter-spacing:.05em; color:var(--gray-500); margin-bottom:.25rem; }
.ahx-meta-v { display:block; font-size:.86rem; color:var(--gray-800); font-weight:600; }
.ahx-cta { margin-top:1rem; padding:.9rem 1rem; border:1px solid #D9E8D7; background:#F6FAF5; border-radius:12px; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap; }
.ahx-cta-timeline { display:block; }
.ahx-cta-timeline .ahx-cta-actions { margin-top:.75rem; justify-content:flex-end; }
.ahx-inline-timeline-hero :deep(.aah-card) { border:0; padding:0; margin:0; box-shadow:none; background:transparent; }
.ahx-cta-label { margin:0; font-size:.62rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:#3F6A3A; }
.ahx-cta-title { margin:.2rem 0 0; font-size:1rem; font-weight:700; color:var(--gray-900); }
.ahx-cta-hint { margin:.25rem 0 0; font-size:.78rem; color:var(--gray-600); }
.ahx-cta-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-left:auto; }

.ahx-layout { display:grid; grid-template-columns:minmax(0, 1.8fr) minmax(280px, .9fr); gap:1rem; align-items:start; }
.ahx-main, .ahx-side { min-width:0; display:flex; flex-direction:column; gap:1rem; }
.ahx-card { background:#fff; border:1px solid var(--gray-200); border-radius:16px; padding:1rem; }
.ahx-card-head { margin-bottom:.75rem; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; }
.ahx-card-title { margin:0; font-size:1rem; color:var(--gray-900); }
.ahx-card-sub { margin:.25rem 0 0; font-size:.76rem; color:var(--gray-500); }

.ahx-stepper { display:flex; gap:.45rem; flex-wrap:wrap; margin: .25rem 0 .9rem; align-items:center; }
.ahx-step { display:inline-flex; align-items:center; gap:.5rem; padding:.55rem .8rem; border-radius:10px; border:1px solid var(--gray-200); background:#fff; cursor:pointer; color:var(--gray-600); font:inherit; }
.ahx-step:hover { border-color:#B9D3B5; }
.ahx-step.is-done { background:#F3FAF2; border-color:#CFE3CC; color:#2F6A2A; }
.ahx-step.is-active { background:#1a3d16; border-color:#1a3d16; color:#fff; box-shadow:0 1px 2px rgba(0,0,0,.06); }
.ahx-step.is-todo { background:#fff; color:var(--gray-500); }
.ahx-step.open { outline:2px solid rgba(26,92,20,0.10); outline-offset:1px; }
.ahx-step-num { width:20px; height:20px; border-radius:999px; display:inline-flex; align-items:center; justify-content:center; font-size:.68rem; font-weight:800; background:rgba(0,0,0,.06); flex-shrink:0; }
.ahx-step.is-active .ahx-step-num { background:rgba(255,255,255,.2); color:#fff; }
.ahx-step.is-done .ahx-step-num { background:#DCEFE0; color:#2F6A2A; }
.ahx-step-label { font-size:.76rem; font-weight:700; white-space:nowrap; }

.ahx-panels { display:flex; flex-direction:column; gap:.75rem; }
.ahx-panel { border:1px solid var(--gray-200); border-radius:14px; overflow:hidden; background:#fff; }
.ahx-panel.open { border-color:#CFE0CC; box-shadow:0 1px 2px rgba(17,24,39,.03); }
.ahx-panel-head { width:100%; text-align:left; padding:.9rem 1rem; background:#FCFDFC; border:0; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; cursor:pointer; font:inherit; }
.ahx-panel.open .ahx-panel-head { background:#F6FAF5; border-bottom:1px solid #E6EFE5; }
.ahx-panel-kicker { display:block; font-size:.6rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:var(--gray-500); margin-bottom:.2rem; }
.ahx-panel-title { margin:0; font-size:.92rem; color:var(--gray-900); }
.ahx-panel-desc { margin:.25rem 0 0; font-size:.74rem; color:var(--gray-500); line-height:1.45; }
.ahx-panel-state { flex-shrink:0; display:inline-flex; padding:.22rem .55rem; border-radius:999px; font-size:.64rem; font-weight:700; text-transform:uppercase; }
.ahx-panel-state.is-active { background:#FEF3C7; color:#92400E; }
.ahx-panel-state.is-done { background:#DCFCE7; color:#166534; }
.ahx-panel-state.is-todo { background:#F3F4F6; color:#6B7280; }
.ahx-panel-body { padding:.9rem 1rem; display:flex; flex-direction:column; gap:.85rem; }
.ahx-note { padding:.75rem .9rem; background:#F8FAFC; border:1px solid #E5E7EB; border-radius:10px; font-size:.76rem; color:var(--gray-600); }
.ahx-note-warn { background:#FFFBEB; border-color:#FDE68A; color:#92400E; }

.ahx-dl { margin:0; display:flex; flex-direction:column; gap:.65rem; }
.ahx-dl > div { display:flex; justify-content:space-between; gap:1rem; padding-bottom:.55rem; border-bottom:1px dashed var(--gray-100); }
.ahx-dl > div:last-child { border-bottom:0; padding-bottom:0; }
.ahx-dl dt { font-size:.72rem; color:var(--gray-500); }
.ahx-dl dd { margin:0; font-size:.78rem; color:var(--gray-800); font-weight:600; text-align:right; }
.ahx-guide { margin:0; padding-left:1.1rem; color:var(--gray-700); font-size:.77rem; line-height:1.6; }
.ahx-guide li + li { margin-top:.45rem; }
.ahx-guide-intro { margin-bottom:.8rem; padding:.7rem .8rem; background:#F6FAF5; border:1px solid #E3ECE1; border-radius:10px; font-size:.74rem; color:var(--gray-700); line-height:1.5; }
.ahx-guide-steps { padding-left:1rem; }
.ahx-guide-steps > li + li { margin-top:.8rem; padding-top:.75rem; border-top:1px dashed var(--gray-200); }
.ahx-guide-step-title { font-weight:700; color:var(--gray-900); margin-bottom:.2rem; font-size:.78rem; }
.ahx-guide-step-text { font-size:.74rem; color:var(--gray-700); line-height:1.5; margin-top:.15rem; }
.ahx-guide-example { margin-top:.35rem; font-size:.72rem; color:#4B6348; background:#FAFCFA; border-left:3px solid #CFE0CC; padding:.35rem .55rem; border-radius:0 6px 6px 0; line-height:1.45; }

.ahx-tools { display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; flex-wrap:wrap; padding:.8rem .9rem; background:#F8FAFC; border:1px solid #E5E7EB; border-radius:10px; }
.ahx-tools-title { margin:0; font-size:.76rem; font-weight:700; color:var(--gray-800); }
.ahx-tools-sub { margin:.2rem 0 0; font-size:.72rem; color:var(--gray-500); }
.ahx-tools-actions { display:flex; gap:.5rem; flex-wrap:wrap; margin-left:auto; }

.ahx-context-toggle { width:100%; text-align:left; background:transparent; border:0; padding:0; display:flex; justify-content:space-between; gap:1rem; align-items:flex-start; cursor:pointer; font:inherit; }
.ahx-context-body { padding: .75rem 1rem 1rem; }
.ahx-context-divider { height:1px; background: linear-gradient(90deg, transparent, #DDE6DB 10%, #DDE6DB 90%, transparent); margin: .75rem 0; }
.ahx-fotograma-wrap { margin-top: 0; }
.ahx-fotograma-wrap :deep(.fotograma-card),
.ahx-fotograma-wrap :deep(.fotograma-evidencia),
.ahx-fotograma-wrap :deep(section) { margin-top: 0; }
.ahx-context-body .rida-docs-franja { margin-bottom: 0; }
.ahx-context-body .rida-docs-franja-head { margin-bottom: .75rem; }
.ahx-flow-top { margin-bottom: .9rem; padding-bottom: .9rem; border-bottom: 1px solid var(--gray-100); }
.ahx-inline-timeline { min-width:0; }
.ahx-flow-steps { min-width:0; }
.ahx-steps-label { margin:0 0 .6rem; font-size:.64rem; font-weight:700; text-transform:uppercase; letter-spacing:.06em; color:var(--gray-500); }
.ahx-flow-steps .ahx-stepper { margin:0; }
.ahx-inline-timeline :deep(.aah-card) { border: 0; padding: 0; margin: 0; box-shadow: none; background: transparent; }
.ahx-inline-timeline :deep(.aah-title) { font-size: .92rem; margin-bottom: .2rem; }
.ahx-inline-timeline :deep(.aah-sub) { margin-bottom: .75rem; font-size: .74rem; }
.ahx-inline-timeline :deep(.aah-head),
.ahx-inline-timeline :deep(.aah-header) { margin-bottom: .5rem; }
.ahx-context-details { margin: 0 0 1rem; background:#fff; border:1px solid var(--gray-200); border-radius:16px; overflow:hidden; box-shadow: 0 1px 2px rgba(17,24,39,.03); }
.ahx-context-summary { padding:.85rem 1rem; cursor:pointer; font-size:.82rem; color:var(--gray-700); display:flex; justify-content:space-between; gap:1rem; align-items:center; list-style:none; user-select:none; }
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
.ahx-context-pill { font-size:.68rem; font-weight:700; color:#3F6A3A; background:#EFF6EE; border:1px solid #DCE9DA; padding:.28rem .6rem; border-radius:999px; white-space:nowrap; }

@media (max-width: 1100px) {
  .ahx-layout { grid-template-columns:1fr; }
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