<template>
  <div class="rida-page" style="--manual-accent:#B45309">
    <!-- ═══════ CABECERA (hero guiado, igual que ayuda humanitaria / UMEE) ═══════ -->
    <section class="ahx-hero">
      <div class="ahx-hero-top">
        <div>
          <p class="ahx-kicker">Expediente de rehabilitación e insumos (RIDA)</p>
          <h1 class="ahx-title">
            <span class="ahx-title-main">Solicitud #{{ seguimiento?.idSolicitud ?? idSolicitud }}</span>
            <span v-if="codigoRida" class="ahx-title-rida">RIDA {{ codigoRida }}</span>
          </h1>
          <p class="ahx-sub">
            <span class="ahx-sub-place">{{ [nombreMunicipio, (eventoRida as any)?.provincia?.nombre, nombreDepartamento].filter(Boolean).join(' · ') || 'Sin ubicación' }}</span>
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
          <span v-if="seguimiento" class="ahx-estado" :class="'is-' + estadoTono">{{ seguimiento.estadoGlobal }}</span>
          <button type="button" class="btn btn-sm manual-btn ahx-btn-manual" style="--manual-accent:#B45309" @click="irAlManual" title="Ver manual del expediente">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            Manual
          </button>
          <button type="button" class="btn btn-primary btn-sm" @click="irADocumentos">Agregar documento</button>
          <router-link v-if="idEventoRida" class="btn btn-ghost btn-sm" :to="`/sinagersat/rida/evento/${idEventoRida}`">Ver evento RIDA</router-link>
          <button v-if="puedeEnviar" class="btn btn-primary btn-sm" :disabled="actuando" @click="enviarSolicitud">Enviar a revisión</button>
          <button class="btn btn-ghost btn-sm" :disabled="cargando" @click="cargarTodo">Actualizar</button>
        </div>
      </div>

      <div class="ahx-meta">
        <div class="ahx-meta-item"><span class="ahx-meta-k">Modalidad</span><span class="ahx-meta-v">Rehabilitación e insumos</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Evento RIDA</span><span class="ahx-meta-v">{{ idEventoRida ? ('#' + idEventoRida) : '—' }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Departamento</span><span class="ahx-meta-v">{{ nombreDepartamento || '—' }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Municipio</span><span class="ahx-meta-v">{{ nombreMunicipio || '—' }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Inicio</span><span class="ahx-meta-v">{{ fmtFechaHora((seguimiento as any)?.fechaInicio) }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Días en estado</span><span class="ahx-meta-v">{{ seguimiento?.diasEnEstado ?? '—' }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Nivel actual</span><span class="ahx-meta-v">{{ pasoRehabIndex + 1 }} de {{ pasosRehab.length }} · {{ pasosRehab[pasoRehabIndex]?.label }}</span></div>
      </div>

      <div class="ahx-cta ahx-cta-timeline" id="rh-hero-timeline">
        <div class="ahx-inline-timeline ahx-inline-timeline-hero">
          <div v-if="errAprob" class="ahx-note ahx-note-warn" style="margin-bottom:.65rem;">{{ errAprob }}</div>
          <div v-if="msgAprob" class="rida-ok-franja" style="margin-bottom:.65rem;">{{ msgAprob }}</div>
          <ProcesoTimeline
            :seguimiento="seguimiento"
            :loading="cargando || actuando"
            @aprobar="accionarMotor"
          />
          <div style="margin-top:.65rem; display:flex; gap:.5rem; flex-wrap:wrap;">
            <button class="btn btn-ghost btn-sm" :disabled="actuando" @click="iniciarMotor">Iniciar / Reintentar motor</button>
          </div>
        </div>
      </div>
    </section>

    <div v-if="cargando && !seguimiento" class="rida-panel-nota">Cargando expediente…</div>
    <div v-else-if="error" class="rida-alert">{{ error }}</div>

    <template v-else-if="seguimiento">
      <!-- ═══════ DOCUMENTOS Y EVIDENCIA (expandible) ═══════ -->
      <details class="ahx-context-details" id="rh-docs">
        <summary class="ahx-context-summary">
          <div class="ahx-context-summary-left">
            <span class="ahx-context-chevron" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
            <div class="ahx-context-summary-text">
              <span class="ahx-context-title">Documentos y evidencia del expediente</span>
              <span class="ahx-context-hint"><span class="ahx-hint-closed">Clic para expandir</span><span class="ahx-hint-open">Clic para contraer</span></span>
            </div>
          </div>
          <div class="ahx-context-summary-right">
            <span class="ahx-context-pill">{{ docsTotalRehab }} documento(s)</span>
          </div>
        </summary>
        <div class="ahx-context-body">
          <div v-if="msgDoc" class="msg msg-ok">{{ msgDoc }}</div>
          <div v-if="errDoc" class="msg msg-error">{{ errDoc }}</div>

          <DocumentosExpediente
            :id-evento-rida="idEventoRida"
            :id-edan="eventoRida?.idEdan ?? null"
            titulo="Documentos del repositorio (EDAN y RIDA)"
            subtitulo="Se muestran los documentos del EDAN y del evento RIDA vinculados al expediente."
            :extra="seguimiento.documentos || []"
            origen-extra="REHAB"
            @total="docsTotalRehab = $event"
          />

          <div class="ahx-context-divider"></div>

          <div class="ahx-fotograma-wrap">
            <FotogramaEvidencia
              :fotos="fotos"
              :cargando="fotosCargando"
              :error="fotosError"
              titulo="Fotograma del evento"
              subtitulo="Evidencia fotográfica capturada en el EDAN del municipio."
            />
          </div>
        </div>
      </details>

      <!-- ═══════ FLUJO DE GESTIÓN GUIADO (mismo layout que AH/UMEE) ═══════ -->
      <div class="ahx-layout">
        <div class="ahx-main">
          <section class="ahx-card" id="rh-flujo">
            <div class="ahx-card-head">
              <div>
                <h2 class="ahx-card-title">Flujo de gestión</h2>
                <p class="ahx-card-sub">Pasos operativos del expediente de rehabilitación e insumos. Selecciona un paso para ver su detalle.</p>
              </div>
            </div>

            <div class="ahx-flow-top">
              <div class="ahx-flow-steps" style="grid-column:1 / -1;">
                <p class="ahx-steps-label">Pasos de gestión</p>
                <div class="ahx-stepper">
                  <button
                    v-for="p in pasosRehab"
                    :key="p.key"
                    type="button"
                    class="ahx-step"
                    :class="['is-' + estadoPasoRehab(p.key), { open: pasoRehabVisible === p.key }]"
                    :style="{ '--step-accent': colorPasoRehab(p.key) } as any"
                    @click="seleccionarPasoRehab(p.key)"
                  >
                    <span class="ahx-step-num">{{ p.num }}</span>
                    <span class="ahx-step-label">{{ p.label }}</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="ahx-panels">
              <!-- Paso 1 · Validación -->
              <div id="rh-panel-validacion" class="ahx-panel" :class="{ open: pasoRehabVisible === 'validacion' }" :style="{ '--step-accent': colorPasoRehab('validacion') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('validacion')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 1</span>
                    <h3 class="ahx-panel-title">Validación</h3>
                    <p class="ahx-panel-desc">Revisa el expediente municipal y los documentos iniciales. Envía a revisión cuando esté completo.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('validacion')">{{ estadoPasoTextoRehab('validacion') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'validacion'" class="ahx-panel-body">
                  <FichaPaso
                    v-if="fichaRehab('validacion')"
                    :rol="fichaRehab('validacion')!.rol"
                    :items="fichaRehab('validacion')!.hacer"
                    :gate="fichaRehab('validacion')!.gate"
                    :resultado="fichaRehab('validacion')!.resultado"
                    :accent="fichaRehab('validacion')!.color"
                  />
                  <div class="req-block">
                    <h3 class="subttl">Requisitos / carga de documentos</h3>
                    <div v-if="cargandoReq" class="muted">Cargando requisitos…</div>
                    <div v-else-if="requisitos.length" class="req-list">
                      <div v-for="r in requisitos" :key="getReqKey(r)" class="req-row">
                        <div class="req-main">
                          <div class="req-name">{{ r.nombrePaso || r.nombre || r.codigo || ('Requisito #' + (r.idRequisito ?? '')) }}</div>
                          <div class="req-meta">
                            <span>{{ r.esDocumento ? 'Documento' : 'Hito' }}</span>
                            <span v-if="r.instancia">· Instancia {{ r.instancia }}</span>
                            <span v-if="(r.completado ?? r.cumplido) != null" :class="(r.completado ?? r.cumplido) ? 'oktxt' : 'warntxt'">{{ (r.completado ?? r.cumplido) ? 'Completado' : 'Pendiente' }}</span>
                          </div>
                        </div>
                        <div v-if="r.esDocumento !== false" class="req-actions">
                          <input class="input file" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" @change="onFileChange(r, $event)" />
                          <button class="btn btn-primary btn-sm" :disabled="subiendoDoc || !files[getReqKey(r)]" @click="subirReq(r)">Subir</button>
                        </div>
                      </div>
                    </div>
                    <p v-else class="muted">No se pudieron cargar requisitos o no hay requisitos configurados.</p>
                  </div>
                </div>
              </div>

              <!-- Paso 2 · Viceministro -->
              <div id="rh-panel-viceministro" class="ahx-panel" :class="{ open: pasoRehabVisible === 'viceministro' }" :style="{ '--step-accent': colorPasoRehab('viceministro') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('viceministro')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 2</span>
                    <h3 class="ahx-panel-title">Viceministro</h3>
                    <p class="ahx-panel-desc">Revisión de pertinencia y sustento de la solicitud.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('viceministro')">{{ estadoPasoTextoRehab('viceministro') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'viceministro'" class="ahx-panel-body">
                  <FichaPaso
                    v-if="fichaRehab('viceministro')"
                    :rol="fichaRehab('viceministro')!.rol"
                    :items="fichaRehab('viceministro')!.hacer"
                    :gate="fichaRehab('viceministro')!.gate"
                    :resultado="fichaRehab('viceministro')!.resultado"
                    :accent="fichaRehab('viceministro')!.color"
                  />
                  <div class="nivel-resumen" v-if="nivelPorClave('viceministro')">
                    <p><strong>Estado:</strong> {{ nivelPorClave('viceministro')?.estado || '—' }}</p>
                    <p v-if="nivelPorClave('viceministro')?.observacion"><strong>Observación:</strong> {{ nivelPorClave('viceministro')?.observacion }}</p>
                  </div>
                  <p v-else class="muted">El nivel aún no está disponible en el motor.</p>
                </div>
              </div>

              <!-- Paso 3 · DGPR -->
              <div id="rh-panel-dgpr" class="ahx-panel" :class="{ open: pasoRehabVisible === 'dgpr' }" :style="{ '--step-accent': colorPasoRehab('dgpr') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('dgpr')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 3</span>
                    <h3 class="ahx-panel-title">DGPR</h3>
                    <p class="ahx-panel-desc">Visación técnica y administrativa del requerimiento.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('dgpr')">{{ estadoPasoTextoRehab('dgpr') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'dgpr'" class="ahx-panel-body">
                  <FichaPaso
                    v-if="fichaRehab('dgpr')"
                    :rol="fichaRehab('dgpr')!.rol"
                    :items="fichaRehab('dgpr')!.hacer"
                    :gate="fichaRehab('dgpr')!.gate"
                    :resultado="fichaRehab('dgpr')!.resultado"
                    :accent="fichaRehab('dgpr')!.color"
                  />
                  <div class="nivel-resumen" v-if="nivelPorClave('dgpr')">
                    <p><strong>Estado:</strong> {{ nivelPorClave('dgpr')?.estado || '—' }}</p>
                    <p v-if="nivelPorClave('dgpr')?.observacion"><strong>Observación:</strong> {{ nivelPorClave('dgpr')?.observacion }}</p>
                  </div>
                  <p v-else class="muted">El nivel aún no está disponible en el motor.</p>
                </div>
              </div>

              <!-- Paso 4 · Revisión -->
              <div id="rh-panel-revision" class="ahx-panel" :class="{ open: pasoRehabVisible === 'revision' }" :style="{ '--step-accent': colorPasoRehab('revision') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('revision')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 4</span>
                    <h3 class="ahx-panel-title">Revisión</h3>
                    <p class="ahx-panel-desc">Control previo a la operación de rehabilitación.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('revision')">{{ estadoPasoTextoRehab('revision') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'revision'" class="ahx-panel-body">
                  <FichaPaso
                    v-if="fichaRehab('revision')"
                    :rol="fichaRehab('revision')!.rol"
                    :items="fichaRehab('revision')!.hacer"
                    :gate="fichaRehab('revision')!.gate"
                    :resultado="fichaRehab('revision')!.resultado"
                    :accent="fichaRehab('revision')!.color"
                  />
                  <div class="nivel-resumen" v-if="nivelPorClave('revision')">
                    <p><strong>Estado:</strong> {{ nivelPorClave('revision')?.estado || '—' }}</p>
                    <p v-if="nivelPorClave('revision')?.observacion"><strong>Observación:</strong> {{ nivelPorClave('revision')?.observacion }}</p>
                  </div>
                  <p v-else class="muted">El nivel aún no está disponible en el motor.</p>
                </div>
              </div>

              <!-- Paso 5 · Suministro -->
              <div id="rh-panel-suministro" class="ahx-panel" :class="{ open: pasoRehabVisible === 'suministro' }" :style="{ '--step-accent': colorPasoRehab('suministro') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('suministro')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 5</span>
                    <h3 class="ahx-panel-title">Suministro</h3>
                    <p class="ahx-panel-desc">Registra PECOSA/insumos y la maquinaria necesaria (gate de suministro).</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('suministro')">{{ estadoPasoTextoRehab('suministro') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'suministro'" class="ahx-panel-body">
                  <div v-if="msgOp" class="msg msg-ok">{{ msgOp }}</div>
                  <div v-if="errOp" class="msg msg-error">{{ errOp }}</div>
                  <div class="op-grid">
                    <div class="op-card">
                      <h3>PECOSA / Insumos</h3>
                      <p class="muted">Registra solicitud de salida/insumos (gate de Suministro).</p>
                      <label class="field"><span>N° PECOSA / referencia</span><input v-model="pecosaForm.numero" class="input" placeholder="Ej. PECOSA-001" /></label>
                      <label class="field"><span>Fecha</span><input v-model="pecosaForm.fecha" type="date" class="input" /></label>
                      <label class="field"><span>Detalle / insumos</span><textarea v-model="pecosaForm.detalle" class="input" rows="3" placeholder="Detalle de insumos, cantidades, observaciones"></textarea></label>
                      <button class="btn btn-primary btn-sm" :disabled="guardandoOp" @click="guardarPecosa">Guardar PECOSA</button>
                      <pre v-if="op?.pecosa" class="json-box">{{ pretty(op.pecosa) }}</pre>
                    </div>
                    <div class="op-card">
                      <h3>Maquinaria</h3>
                      <p class="muted">Registra apoyo de maquinaria/equipo para rehabilitación.</p>
                      <label class="field"><span>Tipo de maquinaria</span><input v-model="maqForm.tipo" class="input" placeholder="Ej. Retroexcavadora" /></label>
                      <label class="field"><span>Cantidad / horas</span><input v-model="maqForm.cantidad" class="input" placeholder="Ej. 1 equipo / 8 horas" /></label>
                      <label class="field"><span>Detalle</span><textarea v-model="maqForm.detalle" class="input" rows="3" placeholder="Uso, operador, lugar, observaciones"></textarea></label>
                      <button class="btn btn-primary btn-sm" :disabled="guardandoOp" @click="guardarMaquinaria">Guardar maquinaria</button>
                      <pre v-if="op?.maquinaria" class="json-box">{{ pretty(op.maquinaria) }}</pre>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Paso 6 · Despacho -->
              <div id="rh-panel-despacho" class="ahx-panel" :class="{ open: pasoRehabVisible === 'despacho' }" :style="{ '--step-accent': colorPasoRehab('despacho') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('despacho')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 6</span>
                    <h3 class="ahx-panel-title">Despacho</h3>
                    <p class="ahx-panel-desc">Salida y despacho de insumos y maquinaria (orden de despacho).</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('despacho')">{{ estadoPasoTextoRehab('despacho') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'despacho'" class="ahx-panel-body">
                  <FichaPaso
                    v-if="fichaRehab('despacho')"
                    :rol="fichaRehab('despacho')!.rol"
                    :items="fichaRehab('despacho')!.hacer"
                    :gate="fichaRehab('despacho')!.gate"
                    :resultado="fichaRehab('despacho')!.resultado"
                    :accent="fichaRehab('despacho')!.color"
                  />
                  <div v-if="op?.pecosa || op?.maquinaria" class="nivel-resumen">
                    <p v-if="op?.pecosa"><strong>PECOSA registrada:</strong> {{ op.pecosa.numero || op.pecosa.nroOrden || op.pecosa.referencia || 'sí' }}<span v-if="op.pecosa.fecha"> · {{ String(op.pecosa.fecha).slice(0, 10) }}</span></p>
                    <p v-if="op?.maquinaria"><strong>Maquinaria:</strong> {{ op.maquinaria.tipo || 'registrada' }}<span v-if="op.maquinaria.cantidad"> · {{ op.maquinaria.cantidad }}</span></p>
                  </div>
                  <div class="nivel-resumen" v-if="nivelPorClave('despacho')">
                    <p><strong>Estado:</strong> {{ nivelPorClave('despacho')?.estado || '—' }}</p>
                    <p v-if="nivelPorClave('despacho')?.observacion"><strong>Observación:</strong> {{ nivelPorClave('despacho')?.observacion }}</p>
                  </div>
                  <p v-else class="muted">El nivel aún no está disponible en el motor.</p>
                </div>
              </div>

              <!-- Paso 7 · Entrega -->
              <div id="rh-panel-entrega" class="ahx-panel" :class="{ open: pasoRehabVisible === 'entrega' }" :style="{ '--step-accent': colorPasoRehab('entrega') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('entrega')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 7</span>
                    <h3 class="ahx-panel-title">Entrega municipal</h3>
                    <p class="ahx-panel-desc">Registra el acta/entrega al municipio (gate de entrega).</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('entrega')">{{ estadoPasoTextoRehab('entrega') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'entrega'" class="ahx-panel-body">
                  <div v-if="msgOp" class="msg msg-ok">{{ msgOp }}</div>
                  <div v-if="errOp" class="msg msg-error">{{ errOp }}</div>
                  <div class="op-grid">
                    <div class="op-card">
                      <h3>Entrega municipal</h3>
                      <p class="muted">Registra acta/entrega al municipio (gate de Entrega).</p>
                      <label class="field"><span>N° acta / referencia</span><input v-model="entregaForm.numeroActa" class="input" placeholder="Ej. ACTA-001" /></label>
                      <label class="field"><span>Fecha entrega</span><input v-model="entregaForm.fechaEntrega" type="date" class="input" /></label>
                      <label class="field"><span>Responsable receptor</span><input v-model="entregaForm.receptor" class="input" placeholder="Nombre / cargo" /></label>
                      <label class="field"><span>Detalle</span><textarea v-model="entregaForm.detalle" class="input" rows="3" placeholder="Qué se entregó, lugar, observaciones"></textarea></label>
                      <button class="btn btn-primary btn-sm" :disabled="guardandoOp" @click="guardarEntrega">Guardar entrega</button>
                      <pre v-if="op?.entregaMunicipio || op?.entrega" class="json-box">{{ pretty(op?.entregaMunicipio || op?.entrega) }}</pre>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Paso 8 · Descargo -->
              <div id="rh-panel-descargo" class="ahx-panel" :class="{ open: pasoRehabVisible === 'descargo' }" :style="{ '--step-accent': colorPasoRehab('descargo') } as any">
                <button type="button" class="ahx-panel-head" @click="togglePasoRehab('descargo')">
                  <div>
                    <span class="ahx-panel-kicker">Paso 8</span>
                    <h3 class="ahx-panel-title">Descargo / cierre</h3>
                    <p class="ahx-panel-desc">Registra la carpeta de descargo y verifica la trazabilidad del expediente.</p>
                  </div>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoRehab('descargo')">{{ estadoPasoTextoRehab('descargo') }}</span>
                </button>
                <div v-show="pasoRehabVisible === 'descargo'" class="ahx-panel-body">
                  <div v-if="msgOp" class="msg msg-ok">{{ msgOp }}</div>
                  <div v-if="errOp" class="msg msg-error">{{ errOp }}</div>
                  <div class="op-grid" style="margin-bottom:12px;">
                    <div class="op-card">
                      <h3>Descargo / cierre</h3>
                      <p class="muted">Registra carpeta de descargo (gate de Descargo).</p>
                      <label class="field"><span>N° descargo / referencia</span><input v-model="descargoForm.numero" class="input" placeholder="Ej. DESC-001" /></label>
                      <label class="field"><span>Fecha</span><input v-model="descargoForm.fecha" type="date" class="input" /></label>
                      <label class="field"><span>Detalle</span><textarea v-model="descargoForm.detalle" class="input" rows="3" placeholder="Documentos de respaldo, observaciones"></textarea></label>
                      <button class="btn btn-primary btn-sm" :disabled="guardandoOp" @click="guardarDescargo">Guardar descargo</button>
                      <pre v-if="op?.descargo" class="json-box">{{ pretty(op.descargo) }}</pre>
                    </div>
                  </div>

                  <h3 class="subttl">Bitácora</h3>
                  <div v-if="(seguimiento.timeline || []).length" class="bitacora">
                    <div v-for="(ev, i) in seguimiento.timeline" :key="i" class="bit-item">
                      <div class="bit-dot"></div>
                      <div class="bit-body">
                        <div class="bit-top">
                          <strong>{{ ev.tipoEvento || ev.accion || 'Evento' }}</strong>
                          <span class="bit-date">{{ fmtFechaHora(ev.fecha) }}</span>
                        </div>
                        <div class="bit-meta">
                          <span v-if="ev.nivel">Nivel: {{ ev.nivel }}</span>
                          <span v-if="ev.accion">Acción: {{ ev.accion }}</span>
                          <span v-if="ev.estadoResultante">Estado: {{ ev.estadoResultante }}</span>
                          <span v-if="ev.usuarioNombre">Por: {{ ev.usuarioNombre }}</span>
                        </div>
                        <p v-if="ev.observaciones" class="bit-obs">{{ ev.observaciones }}</p>
                      </div>
                    </div>
                  </div>
                  <p v-else class="muted">Sin eventos registrados.</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

          <!-- Manual del expediente (modal libro reutilizable) -->
    <ManualModal
      v-model="mostrarManualRehab"
      :pages="manualPages"
      sistema="Rehabilitación e insumos"
      :perfil="rolNombre"
      badge="REHAB"
      portada-sub="Guía operativa del flujo de gestión"
      accent="#B45309"
      anchor-id="rh-manual-libro"
      :step-key="pasoManualRehab"
    />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { procesosService, type ProcesoSeguimiento } from '../api/procesos'
import { rehabilitacionService } from '../api/rehabilitacion'
import { solicitudesService } from '../api/solicitudes'
import ProcesoTimeline from '../components/procesos/ProcesoTimeline.vue'
import ManualModal from '../components/rida/ManualModal.vue'
import FichaPaso from '../components/expediente/FichaPaso.vue'
import DocumentosExpediente from '../components/expediente/DocumentosExpediente.vue'
import FotogramaEvidencia from '../components/fotograma/FotogramaEvidencia.vue'
import { ridaEventosService } from '../api/ridaEventos'
import type { EventoRida, LocalidadEvento } from '../types/rida'
import type { ManualPagina } from '../types/manual'
import { listarFotos, urlDescargaFoto, descargarFotoBlob } from '../api/fotosEdan'
import { referenciaFoto } from '../utils/fotoItems'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const auth = useAuthStore()

const idSolicitud = computed(() => {
  const p = Number(route.params.id)
  if (Number.isFinite(p) && p > 0) return p
  const q = route.query.solicitud
  const n = Number(Array.isArray(q) ? q[0] : q)
  return Number.isFinite(n) && n > 0 ? n : 0
})

const cargando = ref(false)
const error = ref('')
const seguimiento = ref<ProcesoSeguimiento | null>(null)
const aprobacion = ref<any>(null)
const op = ref<any>(null)
const nombreLugar = ref('')
const nombreDeptoFallback = ref('')

const nombreMunicipio = computed(() => {
  const ev: any = eventoRida.value
  return (seguimiento.value as any)?.nombreMunicipio || op.value?.nombreMunicipio || ev?.nombreMunicipio || ev?.municipio?.nombre || ev?.municipio?.nombreMunicipio || nombreLugar.value || ''
})
const nombreDepartamento = computed(() => {
  const ev: any = eventoRida.value
  return (seguimiento.value as any)?.nombreDepartamento || op.value?.nombreDepartamento || ev?.nombreDepartamento || ev?.departamento?.nombre || ev?.departamento?.nombreDepartamento || nombreDeptoFallback.value || ''
})

const totalLocalidadesEvento = computed(() => (eventoRida.value as any)?.numLocalidades ?? localidadesEvento.value.length)
const totalFamiliasEvento = computed(() => (eventoRida.value as any)?.nFamilias ?? 0)
const totalIntegrantesEvento = computed(() => (eventoRida.value as any)?.nIntegrantes ?? 0)
const totalNecesidadesEvento = computed(() => (eventoRida.value as any)?.nNecesidades ?? 0)

const actuando = ref(false)
const msgAprob = ref('')
const errAprob = ref('')

const guardandoOp = ref(false)
const msgOp = ref('')
const errOp = ref('')

const requisitos = ref<any[]>([])
const docsTotalRehab = ref(0)
const cargandoReq = ref(false)
const subiendoDoc = ref(false)
const files = ref<Record<string, File | null>>({})
const msgDoc = ref('')
const errDoc = ref('')

const pecosaForm = ref({ numero: '', fecha: '', detalle: '' })
const maqForm = ref({ tipo: '', cantidad: '', detalle: '' })
const entregaForm = ref({ numeroActa: '', fechaEntrega: '', receptor: '', detalle: '' })
const descargoForm = ref({ numero: '', fecha: '', detalle: '' })

const idEventoRida = computed(() => {
  const v = op.value?.idEventoRida ?? op.value?.id_evento_rida ?? (seguimiento.value as any)?.idEventoRida ?? (seguimiento.value as any)?.id_evento_rida
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
})

const niveles = computed<any[]>(() => {
  const raw = aprobacion.value?.niveles ?? seguimiento.value?.niveles ?? []
  return Array.isArray(raw) ? raw : []
})

const puedeEnviar = computed(() => {
  const e = String(seguimiento.value?.estadoGlobal || '').toUpperCase()
  return e.includes('BORRADOR') || e.includes('OBSERV') || e.includes('RECHAZ')
})

function estadoClass(estado: string) {
  const e = (estado || '').toUpperCase()
  if (e.includes('CERR') || e.includes('APROB')) return 'ok'
  if (e.includes('OBSERV') || e.includes('RECHAZ')) return 'warn'
  return 'info'
}
const codigoRida = computed(() => String(op.value?.codigoRida || seguimiento.value?.codigoRida || ''))
const estadoTono = computed(() => {
  const c = estadoClass(seguimiento.value?.estadoGlobal || '')
  return c === 'ok' ? 'success' : c === 'warn' ? 'warning' : 'info'
})

/* ═══════ Flujo de gestión guiado (mismo patrón que UMEE/AH) ═══════ */
const pasosRehab = [
  { key: 'validacion', num: 1, label: 'Validación' },
  { key: 'viceministro', num: 2, label: 'Viceministro' },
  { key: 'dgpr', num: 3, label: 'DGPR' },
  { key: 'revision', num: 4, label: 'Revisión' },
  { key: 'suministro', num: 5, label: 'Suministro' },
  { key: 'despacho', num: 6, label: 'Despacho' },
  { key: 'entrega', num: 7, label: 'Entrega' },
  { key: 'descargo', num: 8, label: 'Descargo' }
] as const

const COLOR_PASO_REHAB: Record<string, string> = {
  validacion: '#2563EB',
  viceministro: '#7C3AED',
  dgpr: '#0F766E',
  revision: '#0891B2',
  suministro: '#D97706',
  despacho: '#4F46E5',
  entrega: '#16A34A',
  descargo: '#DC2626'
}
function colorPasoRehab(key: string): string { return COLOR_PASO_REHAB[key] ?? '#6B7280' }

function normalizarPasoRehab(nivel: string | null | undefined): string {
  const key = String(nivel || '').toLowerCase()
  return pasosRehab.some((p) => p.key === key) ? key : ''
}

const pasoRehabActual = computed(() => {
  const g = String(seguimiento.value?.estadoGlobal || '').toUpperCase()
  if (g === 'CERRADA') return 'descargo'
  const directo = normalizarPasoRehab(seguimiento.value?.nivelActual || seguimiento.value?.proximoPaso)
  if (directo) return directo
  const pendiente = (seguimiento.value?.niveles || []).find((n) => String(n.estado || '').toLowerCase() !== 'aprobado')
  const porNivel = normalizarPasoRehab((pendiente as any)?.nivel)
  if (porNivel) return porNivel
  const etapa = g
  if (etapa.includes('BORRADOR') || etapa.includes('OBSERV') || etapa.includes('RECHAZ')) return 'validacion'
  return 'validacion'
})

const pasoRehabIndex = computed(() => Math.max(0, pasosRehab.findIndex((p) => p.key === pasoRehabActual.value)))
function estadoPasoRehab(key: string): 'done' | 'active' | 'todo' {
  const g = String(seguimiento.value?.estadoGlobal || '').toUpperCase()
  if (g === 'CERRADA') return 'done'
  const idx = pasosRehab.findIndex((p) => p.key === key)
  const cur = pasoRehabIndex.value
  if (idx < cur) return 'done'
  if (idx === cur) return 'active'
  return 'todo'
}
function estadoPasoTextoRehab(key: string): string {
  const e = estadoPasoRehab(key)
  return e === 'done' ? 'Completado' : e === 'active' ? 'Activo' : 'Pendiente'
}
const pasoRehabAbierto = ref('')
const pasoRehabVisible = computed(() => pasoRehabAbierto.value || pasoRehabActual.value)
function togglePasoRehab(key: string) { pasoRehabAbierto.value = pasoRehabVisible.value === key ? '' : key }

const mostrarManualRehab = ref(false)
const pasoManualRehab = ref<string | null>(null)
function seleccionarPasoRehab(key: string) {
  pasoRehabAbierto.value = key
  const paso = pasosRehab.find((p) => p.key === key)
  if (paso) pasoManualRehab.value = `paso-${paso.num}`
  requestAnimationFrame(() => {
    const el = document.getElementById(`rh-panel-${key}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}
function nivelPorClave(key: string): any | null {
  const list = niveles.value || []
  return list.find((n: any) => String(n?.nivel || '').toLowerCase() === key) || null
}

async function accionarMotor(nivel: string, observacion: string | null) {
  if (!idSolicitud.value) return
  actuando.value = true
  msgAprob.value = ''
  errAprob.value = ''
  try {
    await rehabilitacionService.aprobarNivel(idSolicitud.value, nivel, { aprobado: observacion == null, observacion })
    msgAprob.value = observacion == null ? `Nivel ${nivel} aprobado.` : `Nivel ${nivel} devuelto con observación.`
    await cargarTodo()
  } catch (e: any) {
    const d = e?.response?.data?.detail
    errAprob.value = Array.isArray(d) ? d.map((x: any) => x?.msg || JSON.stringify(x)).join(' · ') : (d || e?.message || 'No se pudo registrar la decisión.')
  } finally {
    actuando.value = false
  }
}

const rolNombre = computed(() => {
  const fromAuth = String(auth.rol ?? '').trim()
  if (fromAuth) return fromAuth
  const map: Record<number, string> = {
    1: 'Superadmin', 2: 'Admin', 3: 'VIDECI Regional', 6: 'UGR Municipio',
    7: 'Responsable Local', 8: 'Alcalde', 9: 'VIDECI Departamental', 14: 'Encargado de Almacén'
  }
  const idRol = Number(auth.idRol)
  return Number.isFinite(idRol) && map[idRol] ? map[idRol] : 'Usuario'
})
function fmtFechaHora(v: any) {
  if (!v) return '—'
  const d = new Date(String(v))
  return isNaN(d.getTime()) ? String(v) : d.toLocaleString('es-BO')
}
function pretty(v: any) {
  try { return JSON.stringify(v, null, 2) } catch { return String(v) }
}
function getReqKey(r: any) { return String(r?.idRequisito ?? r?.codigo ?? r?.nombre ?? Math.random()) }

async function cargarTodo() {
  if (!idSolicitud.value) { error.value = 'Solicitud inválida.'; return }
  cargando.value = true
  error.value = ''
  try {
    const [seg, apr, oper] = await Promise.all([
      procesosService.seguimiento(idSolicitud.value),
      rehabilitacionService.aprobacion(idSolicitud.value).catch(() => null),
      rehabilitacionService.operacion(idSolicitud.value).catch(() => null),
    ])
    seguimiento.value = seg
    aprobacion.value = apr
    op.value = oper
    if (!idEventoRida.value) {
      try {
        const intentos: Array<Record<string, any>> = [
          { motor: 'REHABILITACION_INSUMOS', todos: true, limit: 200 },
          { todos: true, limit: 200 }
        ]
        let row: any = null
        for (const filtro of intentos) {
          const lista = await procesosService.listar(filtro as any)
          row = (lista.rows || []).find((x: any) => Number(x.idSolicitud) === Number(idSolicitud.value)) || null
          if (row) break
        }
        if (row?.nombreMunicipio) nombreLugar.value = row.nombreMunicipio
        if (row?.nombreDepartamento) nombreDeptoFallback.value = row.nombreDepartamento
        if (row?.idEventoRida && !op.value?.idEventoRida) op.value = { ...(op.value || {}), idEventoRida: row.idEventoRida }
      } catch {}
    }
    await cargarRequisitos()
    await cargarFotograma()
  } catch (e: any) {
    const d = e?.response?.data?.detail
    error.value = Array.isArray(d) ? d.map((x: any) => x?.msg || JSON.stringify(x)).join(' · ') : (d || e?.message || 'No se pudo cargar el expediente.')
  } finally {
    cargando.value = false
  }
}

async function cargarRequisitos() {
  if (!idSolicitud.value) return
  cargandoReq.value = true
  try {
    const req = await solicitudesService.checklist(idSolicitud.value).catch(() => [])
    requisitos.value = Array.isArray(req) ? req : []
  } finally {
    cargandoReq.value = false
  }
}

async function iniciarMotor() {
  if (!idSolicitud.value) return
  actuando.value = true
  msgAprob.value = ''
  errAprob.value = ''
  try {
    await rehabilitacionService.iniciar(idSolicitud.value)
    msgAprob.value = 'Motor iniciado/actualizado correctamente.'
    await cargarTodo()
  } catch (e: any) {
    errAprob.value = e?.response?.data?.detail || e?.message || 'No se pudo iniciar el motor.'
  } finally {
    actuando.value = false
  }
}

async function enviarSolicitud() {
  if (!idSolicitud.value) return
  actuando.value = true
  msgAprob.value = ''
  errAprob.value = ''
  try {
    await solicitudesService.transicion(idSolicitud.value, 'enviar')
    msgAprob.value = 'Solicitud enviada a revisión.'
    await cargarTodo()
  } catch (e: any) {
    errAprob.value = e?.response?.data?.detail || e?.message || 'No se pudo enviar la solicitud.'
  } finally {
    actuando.value = false
  }
}

function onFileChange(r: any, ev: Event) {
  const input = ev.target as HTMLInputElement
  files.value[getReqKey(r)] = input.files?.[0] || null
}

async function subirReq(r: any) {
  const key = getReqKey(r)
  const file = files.value[key]
  if (!idSolicitud.value || !file) return
  subiendoDoc.value = true
  msgDoc.value = ''
  errDoc.value = ''
  try {
    await solicitudesService.subirDocumento(idSolicitud.value, {
      file,
      id_requisito: r.idRequisito ?? r.id_requisito,
      nombre: r.nombre || file.name,
    } as any)
    files.value[key] = null
    msgDoc.value = 'Documento subido correctamente.'
    await cargarTodo()
  } catch (e: any) {
    const d = e?.response?.data?.detail
    errDoc.value = Array.isArray(d) ? d.map((x: any) => x?.msg || JSON.stringify(x)).join(' · ') : (d || e?.message || 'No se pudo subir el documento.')
  } finally {
    subiendoDoc.value = false
  }
}

async function guardarPecosa() {
  if (!idSolicitud.value) return
  guardandoOp.value = true; msgOp.value = ''; errOp.value = ''
  try {
    await rehabilitacionService.pecosa(idSolicitud.value, {
      numero: pecosaForm.value.numero || null,
      numero_pecosa: pecosaForm.value.numero || null,
      fecha: pecosaForm.value.fecha || null,
      fecha_pecosa: pecosaForm.value.fecha || null,
      detalle: pecosaForm.value.detalle || null,
      observacion: pecosaForm.value.detalle || null,
    } as any)
    msgOp.value = 'PECOSA registrada.'
    await cargarTodo()
  } catch (e: any) {
    errOp.value = e?.response?.data?.detail || e?.message || 'No se pudo guardar PECOSA.'
  } finally { guardandoOp.value = false }
}

async function guardarMaquinaria() {
  if (!idSolicitud.value) return
  guardandoOp.value = true; msgOp.value = ''; errOp.value = ''
  try {
    await rehabilitacionService.maquinaria(idSolicitud.value, {
      tipo: maqForm.value.tipo || null,
      tipo_maquinaria: maqForm.value.tipo || null,
      cantidad: maqForm.value.cantidad || null,
      horas: maqForm.value.cantidad || null,
      detalle: maqForm.value.detalle || null,
      observacion: maqForm.value.detalle || null,
    } as any)
    msgOp.value = 'Maquinaria registrada.'
    await cargarTodo()
  } catch (e: any) {
    errOp.value = e?.response?.data?.detail || e?.message || 'No se pudo guardar maquinaria.'
  } finally { guardandoOp.value = false }
}

async function guardarEntrega() {
  if (!idSolicitud.value) return
  guardandoOp.value = true; msgOp.value = ''; errOp.value = ''
  try {
    await rehabilitacionService.entregaMunicipio(idSolicitud.value, {
      numero_acta: entregaForm.value.numeroActa || null,
      acta: entregaForm.value.numeroActa || null,
      fecha_entrega: entregaForm.value.fechaEntrega || null,
      fecha: entregaForm.value.fechaEntrega || null,
      receptor: entregaForm.value.receptor || null,
      responsable_receptor: entregaForm.value.receptor || null,
      detalle: entregaForm.value.detalle || null,
      observacion: entregaForm.value.detalle || null,
    } as any)
    msgOp.value = 'Entrega municipal registrada.'
    await cargarTodo()
  } catch (e: any) {
    errOp.value = e?.response?.data?.detail || e?.message || 'No se pudo guardar la entrega.'
  } finally { guardandoOp.value = false }
}

async function guardarDescargo() {
  if (!idSolicitud.value) return
  guardandoOp.value = true; msgOp.value = ''; errOp.value = ''
  try {
    await rehabilitacionService.descargo(idSolicitud.value, {
      numero: descargoForm.value.numero || null,
      numero_descargo: descargoForm.value.numero || null,
      fecha: descargoForm.value.fecha || null,
      fecha_descargo: descargoForm.value.fecha || null,
      detalle: descargoForm.value.detalle || null,
      observacion: descargoForm.value.detalle || null,
    } as any)
    msgOp.value = 'Descargo registrado.'
    await cargarTodo()
  } catch (e: any) {
    errOp.value = e?.response?.data?.detail || e?.message || 'No se pudo guardar el descargo.'
  } finally { guardandoOp.value = false }
}

/* ═══════ Evento RIDA vinculado y fotograma del EDAN ═══════ */
const eventoRida = ref<EventoRida | null>(null)
const localidadesEvento = ref<LocalidadEvento[]>([])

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

async function cargarFotograma() {
  const idEv = Number(idEventoRida.value)
  if (!Number.isFinite(idEv) || idEv <= 0) {
    fotos.value = []
    fotosError.value = 'El expediente no está vinculado a un evento RIDA.'
    return
  }
  fotosCargando.value = true
  fotosError.value = ''
  fotos.value = []
  try {
    eventoRida.value = await ridaEventosService.obtener(idEv)
    const locs = await ridaEventosService.listarLocalidades(idEv)
    localidadesEvento.value = locs
    const conEdan = locs.filter((l) => l.idEdanLocalidad != null)
    if (!conEdan.length) {
      fotosError.value = 'El evento no está vinculado a ninguna localidad del EDAN.'
      return
    }
    const pares: Array<{ nombreLocalidad: string; f: any }> = []
    await Promise.all(
      conEdan.map(async (loc) => {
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

/* ═══════ Manual tipo libro (componente reutilizable compartido) ═══════ */
const manualPalette = ['#C81E45', '#B45309', '#0F766E', '#1D4ED8', '#7C3AED', '#BE123C', '#475569', '#15803D']

type PerfilRehab = 'ugr' | 'videci3' | 'videci9' | 'almacen' | 'vmdc' | 'dgpr' | 'general'
const perfilRehab = computed<PerfilRehab>(() => {
  const id = Number(auth.idRol)
  if (id === 6 || id === 7 || id === 8) return 'ugr'
  if (id === 3) return 'videci3'
  if (id === 9) return 'videci9'
  if (id === 14 || id === 17) return 'almacen'
  if (id === 15) return 'vmdc'
  if (id === 19) return 'dgpr'
  return 'general'
})

/** Qué te corresponde según tu rol en el flujo de Rehabilitación e Insumos. */
const rhTuyoPorPerfil: Record<PerfilRehab, string[]> = {
  ugr: [
    'Paso 1 (Validación): tu municipio registró la solicitud; VIDECI Departamental valida. Prepara el respaldo: solicitud, EDAN, totales y documentos.',
    'Paso 7 (Entrega): te corresponde — recepciona los insumos en territorio, registra el responsable receptor y gestiona/firma el acta.',
    'Paso 8 (Descargo/Cierre): aporta la evidencia de recepción y custodia la trazabilidad para auditoría; el cierre lo conduce VIDECI.',
    'Si un documento es devuelto: corrígelo y vuelve a enviarlo; no intentes aprobar niveles que no te corresponden.'
  ],
  videci3: [
    'Te corresponde la verificación final: revisa descargos y trazabilidad en el Paso 8 (Descargo/Cierre).',
    'Antes de aprobar cada nivel que te toque en la cadena, verifica su gate: documentos, PECOSA, despacho y acta.',
    'Si falta información, devuelve con observación concreta (mínimo 10 caracteres); no cierres el caso.',
    'Tu alcance es regional: coordina con VIDECI Departamental cuando el nivel exige alcance departamental.'
  ],
  videci9: [
    'Paso 1 (Validación): te corresponde — valida la solicitud municipal y los documentos iniciales antes de habilitar la cadena.',
    'Paso 6 (Despacho): coordina la logística del despacho con la unidad de suministro.',
    'Paso 8 (Descargo/Cierre): verifica el descargo con trazabilidad completa.',
    'Aprueba solo cuando el gate del nivel esté cumplido en los paneles y documentos.'
  ],
  almacen: [
    'Paso 5 (Suministro): te corresponde — registra la solicitud de salida, la PECOSA, los insumos/maquinaria y el descuento de stock.',
    'Antes de registrar: verifica cantidades autorizadas, lotes disponibles y vencimientos.',
    'Coordinación con el Paso 6: despachar la PECOSA para habilitar la entrega en territorio.',
    'Conserva el respaldo logístico (salida, entrega, recepción y descargo) para la trazabilidad final.'
  ],
  vmdc: [
    'Paso 2 (Viceministro): te corresponde — autoriza o devuelve el nivel tras la validación departamental.',
    'Paso 4 (Revisión): participa la instancia de control definida por el flujo; verifica que la autorización tenga sustento completo.',
    'Antes de autorizar: revisa el sustento documental, la PECOSA proyectada y la coherencia con el evento.',
    'Devuelve con observación concreta cuando falte evidencia; el expediente regresará al paso observado.'
  ],
  dgpr: [
    'Paso 3 (DGPR): te corresponde — visado técnico/administrativo posterior al viceministro.',
    'Verifica el sustento presupuestario y normativo antes de visar.',
    'Si hay observaciones, devuélvelas con motivo claro para su corrección en el paso de origen.',
    'Tras tu visado continúa la revisión y la ejecución logística; conserva la trazabilidad de tu aprobación.'
  ],
  general: [
    'Este manual muestra el flujo real con el responsable de cada paso.',
    'Los responsables pueden variar según la cadena configurada en el motor (workflow).',
    'Si tu rol no aparece como responsable en un paso, tu acción es dar seguimiento y verificar el gate.'
  ]
}

/** Perfiles que actúan (ejecución o verificación/aprobación) en cada uno de los 8 pasos. */
const rhActoresPaso: PerfilRehab[][] = [
  ['videci9', 'ugr'],        // 1 Validación
  ['vmdc'],                  // 2 Viceministro
  ['dgpr'],                  // 3 DGPR
  ['vmdc'],                  // 4 Revisión (instancia de control)
  ['almacen'],               // 5 Suministro
  ['videci9', 'almacen'],    // 6 Despacho
  ['ugr'],                   // 7 Entrega
  ['videci3', 'videci9']     // 8 Descargo/Cierre
]

const rehabManualSteps = [
  {
    title: 'Validación',
    rol: 'VIDECI Departamental / técnico designado',
    when: 'la solicitud municipal está registrada y los documentos iniciales fueron cargados',
    prereq: 'Expediente creado desde el evento RIDA y documentos iniciales en el repositorio (Formulario RIDA, EDAN, informe técnico, informe financiero, declaratoria, solicitud MAE municipal).',
    hacer: [
      'Revisar el expediente municipal y confirmar que la solicitud esté sustentada por el evento RIDA/EDAN.',
      'Verificar que los documentos iniciales obligatorios estén completos y legibles en el repositorio.',
      'Comprobar coherencia básica: municipio, evento, tipo de apoyo solicitado y fechas.',
      'Si falta información, devolver con observación concreta; si está completo, validar para habilitar el siguiente nivel.'
    ],
    registro: 'Revisión en el expediente; aprobación/devolución en el motor de aprobación de la cabecera; documentos en la sección “Documentos y evidencia”.',
    resultado: 'El expediente queda validado y pasa a revisión del Viceministro.',
    gate: 'Documentos iniciales completos y solicitud sustentada.',
    errores: ['Validar sin revisar el EDAN/RIDA vinculado.', 'Aprobar con documentos faltantes o ilegibles.', 'Devolver sin una observación específica.']
  },
  {
    title: 'Viceministro',
    rol: 'Viceministro (autoridad competente)',
    when: 'la validación técnica/departamental fue aprobada',
    prereq: 'Nivel de validación aprobado y expediente con sustento documental.',
    hacer: [
      'Revisar la pertinencia y el sustento de la solicitud de rehabilitación/insumos.',
      'Confirmar que la solicitud corresponde a la afectación reportada.',
      'Aprobar o devolver con una observación concreta y verificable.'
    ],
    registro: 'Decisión en el motor de aprobación (Aprobar / Devolver con observación).',
    resultado: 'Se habilita la revisión de la DGPR.',
    gate: 'Aprobación de autoridad registrada en el motor.',
    errores: ['Aprobar sin sustento suficiente.', 'Devolver sin indicar qué debe corregirse.']
  },
  {
    title: 'DGPR',
    rol: 'DGPR',
    when: 'la aprobación del Viceministro fue registrada',
    prereq: 'Aprobación del Viceministro en el motor.',
    hacer: [
      'Verificar el respaldo técnico y administrativo del requerimiento.',
      'Confirmar la pertinencia del apoyo solicitado (insumos/maquinaria/rehabilitación).',
      'Aprobar o devolver con observación técnica/administrativa.'
    ],
    registro: 'Decisión en el motor de aprobación.',
    resultado: 'Se habilita la revisión operativa previa al suministro.',
    gate: 'Visación técnica/administrativa registrada.',
    errores: ['Omitir la verificación administrativa.', 'No dejar constancia de la observación al devolver.']
  },
  {
    title: 'Revisión',
    rol: 'Viceministro / instancia de control definida por flujo',
    when: 'la DGPR concluyó su visación',
    prereq: 'Visación DGPR aprobada.',
    hacer: [
      'Confirmar que la operación de rehabilitación puede ejecutarse.',
      'Revisar que no falte respaldo documental ni observaciones pendientes.',
      'Aprobar para habilitar el suministro o devolver para corrección.'
    ],
    registro: 'Decisión en el motor de aprobación.',
    resultado: 'Se habilita el suministro (PECOSA/maquinaria).',
    gate: 'Control previo a la operación concluido.',
    errores: ['Pasar a suministro con observaciones abiertas.', 'No revisar la consistencia del expediente.']
  },
  {
    title: 'Suministro',
    rol: 'Unidad de suministro / almacén / logística',
    when: 'la revisión operativa fue aprobada',
    prereq: 'Nivel de revisión aprobado en el motor.',
    hacer: [
      'Registrar la PECOSA y/o los insumos requeridos (número, fecha, detalle).',
      'Registrar la maquinaria necesaria para la rehabilitación cuando corresponda.',
      'Verificar cantidades y detalle antes de confirmar el registro.'
    ],
    registro: 'Panel “Suministro” del flujo: formulario PECOSA/insumos y formulario de maquinaria.',
    resultado: 'El expediente queda listo para despacho.',
    gate: 'PECOSA e insumos registrados (y maquinaria si aplica).',
    errores: ['Registrar PECOSA sin detalle de insumos.', 'No registrar maquinaria requerida para la intervención.', 'Guardar datos incompletos (sin número/fecha).']
  },
  {
    title: 'Despacho',
    rol: 'VIDECI Departamental / logística',
    when: 'el suministro fue registrado',
    prereq: 'PECOSA/insumos registrados en el paso de Suministro.',
    hacer: [
      'Coordinar la salida y el despacho de insumos y maquinaria al municipio.',
      'Verificar la orden de despacho y el transporte.',
      'Confirmar en el motor cuando el despacho esté efectivamente realizado.'
    ],
    registro: 'Aprobación/confirmación en el motor de aprobación; referencia a PECOSA y maquinaria registradas en Suministro.',
    resultado: 'El apoyo queda en tránsito o listo para entrega municipal.',
    gate: 'Orden/registro de despacho emitido y confirmado.',
    errores: ['Confirmar despacho sin PECOSA registrada.', 'No coordinar transporte/recepción con el municipio.']
  },
  {
    title: 'Entrega',
    rol: 'UGR Municipio / responsable receptor',
    when: 'el despacho fue realizado',
    prereq: 'Despacho aprobado/confirmado.',
    hacer: [
      'Registrar la entrega en territorio y el responsable receptor.',
      'Registrar número de acta, fecha y detalle de lo entregado.',
      'Adjuntar/respaldar el acta o constancia de recepción cuando corresponda.'
    ],
    registro: 'Panel “Entrega municipal” del flujo: formulario de acta/entrega.',
    resultado: 'Se habilita el descargo y cierre.',
    gate: 'Acta de entrega registrada.',
    errores: ['Cerrar entrega sin receptor identificado.', 'No registrar fecha o número de acta.', 'No respaldar la constancia de recepción.']
  },
  {
    title: 'Descargo / cierre',
    rol: 'VIDECI Regional / Departamental / responsable de cierre',
    when: 'la entrega municipal fue confirmada',
    prereq: 'Entrega registrada y documentación de respaldo disponible.',
    hacer: [
      'Registrar la carpeta de descargo (número, fecha, detalle).',
      'Verificar que la bitácora y los documentos de respaldo estén completos.',
      'Cerrar el expediente con la trazabilidad completa.'
    ],
    registro: 'Panel “Descargo / cierre”: formulario de descargo y revisión de bitácora.',
    resultado: 'Caso cerrado con trazabilidad.',
    gate: 'Carpeta de descargo registrada y expediente trazable.',
    errores: ['Cerrar sin descargo documental.', 'Dejar bitácora incompleta o sin evidencia de entrega.']
  }
]

/* Ficha operativa por paso: reutiliza el contenido del manual (rehabManualSteps)
 * para que cada panel muestre responsable/acciones/gate/resultado en vez de un
 * aviso genérico. La clave se normaliza desde el título del paso. */
const normalizarTitulo = (t: string) =>
  String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '')

const rhFichas: Record<string, { rol: string; hacer: string[]; gate: string; resultado: string }> = Object.fromEntries(
  rehabManualSteps.map((s) => [
    normalizarTitulo(s.title).startsWith('descargo') ? 'descargo' : normalizarTitulo(s.title),
    { rol: s.rol, hacer: s.hacer, gate: s.gate, resultado: s.resultado }
  ])
)
function fichaRehab(key: string) {
  const f = rhFichas[key] || null
  if (!f) return null
  return { ...f, color: colorPasoRehab(key) }
}

const manualPages = computed<ManualPagina[]>(() => {
  const pages: ManualPagina[] = [
    {
      kicker: 'Antes de empezar',
      title: 'Marco normativo y reglas',
      lead: `Guía para ${rolNombre.value}. Este manual explica el flujo real de rehabilitación e insumos (RIDA) y lo que corresponde a cada responsable.`,
      blocks: [
        {
          title: 'Marco normativo',
          items: [
            'Ley N° 602 de Gestión de Riesgos: rehabilitación y recuperación para restituir las condiciones afectadas por emergencias/desastres.',
            'DS N° 2342 (Reglamento de la Ley 602): sustento procedimental y documental; el Art. 63 respalda la solicitud y atención.',
            'Normativa operativa VIDECI/SINAGER: coordinación, validación, autorización, suministro y descargo con trazabilidad.'
          ]
        },
        {
          title: 'Reglas generales',
          items: [
            'El proceso es secuencial: un nivel habilita al siguiente.',
            'No aprobar sin la evidencia o gate del nivel (documentos, PECOSA, despacho, acta, descargo).',
            'Si falta información, devolver con una observación concreta y verificable.',
            'Toda la operación logística debe quedar respaldada: salida, entrega, recepción y descargo.'
          ]
        },
        {
          title: 'Cómo usar este manual',
          text: 'Usa los botones Anterior y Siguiente o las flechas laterales. Cada paso indica cuándo inicia, qué hacer, dónde se registra, el resultado y el gate que debes verificar.'
        }
      ]
    },
    {
      kicker: 'Tu rol',
      title: 'Qué te corresponde',
      lead: `Personalizado según tu rol: ${rolNombre.value}. La cadena tiene 8 niveles y tu participación se marca además en cada paso.`,
      blocks: [{ title: 'Acciones y aprobaciones según tu rol', items: rhTuyoPorPerfil[perfilRehab.value] }],
      hint: 'Si un paso no te corresponde, da seguimiento y verifica su gate antes de la siguiente aprobación.',
      accent: '#475569',
    },
    {
      kicker: 'Mapa del flujo',
      title: 'Secuencia de 8 pasos',
      lead: 'El flujo de Rehabilitación e Insumos tiene 8 niveles. La aprobación/devolución se realiza en el motor de la cabecera; los formularios operativos se registran en los pasos de Suministro, Entrega y Descargo.',
      blocks: [
        {
          title: 'Pasos',
          items: rehabManualSteps.map((s, i) => `${i + 1}. ${s.title} — ${s.gate}`)
        }
      ]
    }
  ]

  rehabManualSteps.forEach((step, i) => {
    pages.push({
      kicker: `Paso ${i + 1} de ${rehabManualSteps.length}`,
      title: step.title,
      when: step.when,
      stepKey: `paso-${i + 1}`,
      isStepStart: true,
      accent: manualPalette[i % manualPalette.length],
      blocks: [
        { title: 'Responsable', text: step.rol },
        ...(rhActoresPaso[i]?.includes(perfilRehab.value) ? [{ title: 'Te corresponde', kind: 'rule' as const, text: 'Tu rol participa en este paso (ejecución o verificación/aprobación): revisa sus acciones y su gate.' }] : []),
        { title: 'Prerrequisito', text: step.prereq },
        { title: 'Qué hacer', items: step.hacer },
        { title: 'Dónde se registra', text: step.registro },
        { title: 'Resultado esperado', text: step.resultado },
        { title: 'Gate / verificación', text: step.gate },
        { title: 'Errores comunes', items: step.errores }
      ]
    })
  })

  pages.push({
    kicker: 'Cierre',
    title: 'Roles y trazabilidad',
    lead: 'Cada acción del flujo tiene un responsable. Si tu rol no aparece en un paso, tu tarea es dar seguimiento y verificar que el gate se cumpla.',
    blocks: [
      {
        title: 'Roles en el flujo de rehabilitación',
        items: [
          'UGR Municipio / Alcalde: registra la solicitud y sustenta el requerimiento con documentos.',
          'VIDECI Departamental: valida el expediente y coordina la operación logística.',
          'Viceministro / DGPR: autorización y visación técnica/administrativa según corresponda.',
          'Suministro / Almacén: registra PECOSA, insumos y maquinaria.',
          'UGR Municipio: recepciona la entrega y firma/gestiona el acta.',
          'VIDECI Regional / Departamental: verifica descargo y cierre con trazabilidad.'
        ]
      },
      {
        title: 'Trazabilidad mínima',
        items: [
          'Solicitud y evento RIDA vinculados.',
          'Documentos iniciales en repositorio (EDAN/RIDA).',
          'Decisiones del motor por nivel (quién, cuándo, observación).',
          'PECOSA/insumos y maquinaria registrados.',
          'Acta de entrega y carpeta de descargo.'
        ]
      },
      {
        title: 'Recomendación',
        text: 'Antes de aprobar un nivel, revisa la bitácora, los documentos del expediente y los datos operativos. Si algo no coincide, devuelve con observación en lugar de cerrar el caso.'
      }
    ]
  })

  return pages
})

function irAlManual() {
  mostrarManualRehab.value = true
}

function irADocumentos() {
  const det = document.getElementById('rh-docs') as HTMLDetailsElement | null
  if (det) det.open = true
  requestAnimationFrame(() => {
    const el = document.getElementById('rh-docs')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

onMounted(() => { if (idSolicitud.value) void cargarTodo() })
</script>

<style scoped>
/* Botón Manual: mismo color de acento que el modal del manual de rehabilitación (#B45309) */
.ahx-btn-manual { background:#B45309; color:#fff; border:1px solid #B45309; font-weight:700; }
.ahx-btn-manual:hover { background:#8F420A; border-color:#8F420A; color:#fff; }
.rida-page { display:flex; flex-direction:column; gap:16px; width:100%; }

.estado-pill { font-size:10px; font-weight:800; padding:3px 9px; border-radius:999px; text-transform:uppercase; }
.estado-pill.info { background:#e0f2fe; color:#075985; }
.estado-pill.ok { background:#dcfce7; color:#166534; }
.estado-pill.warn { background:#fef3c7; color:#92400e; }
.msg { padding:10px 12px; border-radius:8px; font-size:12.5px; }
.msg-ok { background:#dcfce7; color:#166534; }
.msg-error { background:#fee2e2; color:#b91c1c; }
.muted { color: var(--gray-500); font-size: 13px; margin: 0; }
.oktxt { color:#166534; font-weight:700; }
.warntxt { color:#92400e; font-weight:700; }

.req-block { margin-top:12px; }
.req-list { display:flex; flex-direction:column; gap:10px; }
.req-row { display:flex; gap:12px; justify-content:space-between; align-items:center; padding:10px 12px; border:1px solid var(--gray-200); border-radius:10px; background: var(--white); flex-wrap:wrap; }
.req-main { display:flex; flex-direction:column; gap:4px; min-width:220px; }
.req-name { font-size:13px; font-weight:700; color:var(--gray-800); }
.req-meta { display:flex; gap:10px; font-size:11px; color:var(--gray-500); flex-wrap:wrap; }
.req-actions { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
.file { max-width:260px; }

.nivel-resumen { font-size: 13px; color: var(--gray-700); display:flex; flex-direction:column; gap:6px; }
.nivel-resumen p { margin: 0; }

.acciones-head { display:flex; gap:8px; align-items:center; }
.loading-area { display:flex; justify-content:center; padding:28px; }
.loading-spinner { border:4px solid #e5e7eb; border-top-color: var(--primary); border-radius:50%; animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.op-grid { display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:12px; }
.op-card { border:1px solid var(--gray-200); border-radius:10px; background:var(--gray-50); padding:12px; display:flex; flex-direction:column; gap:8px; }
.op-card h3 { margin:0; font-size:14px; font-weight:800; color:var(--gray-800); }
.field { display:flex; flex-direction:column; gap:4px; }
.field span { font-size:11px; font-weight:700; color:var(--gray-600); }
.input { border:1px solid var(--gray-300); border-radius:8px; padding:8px 10px; font-size:13px; background:var(--white); color:var(--gray-800); }
.input:focus { outline:none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-100, #dbeafe); }
.json-box { margin:0; padding:8px; background:#0f172a; color:#e2e8f0; border-radius:8px; font-size:10px; max-height:180px; overflow:auto; white-space:pre-wrap; }

.bitacora { display:flex; flex-direction:column; gap:10px; }
.bit-item { display:flex; gap:10px; }
.bit-dot { width:10px; height:10px; border-radius:999px; background: var(--primary); margin-top:6px; flex-shrink:0; }
.bit-body { flex:1; padding-bottom:10px; border-bottom:1px dashed var(--gray-200); }
.bit-top { display:flex; justify-content:space-between; gap:10px; font-size:13px; color:var(--gray-800); flex-wrap:wrap; }
.bit-date { font-size:11px; color:var(--gray-500); font-weight:600; }
.bit-meta { display:flex; gap:10px; flex-wrap:wrap; font-size:11px; color:var(--gray-500); margin-top:4px; }
.bit-obs { margin:6px 0 0; font-size:12px; color:var(--gray-700); background:#f8fafc; border:1px solid var(--gray-200); padding:8px; border-radius:8px; }
.subttl { margin: 4px 0 10px; font-size: 13px; font-weight: 800; color: var(--gray-800); }

.btn { border: none; border-radius: 8px; cursor: pointer; font-weight: 700; }
.btn-primary { background: var(--primary); color: #fff; }
.btn-primary:hover:not(:disabled) { filter: brightness(1.05); }
.btn-ghost { background: transparent; border: 1px solid var(--gray-200); color: var(--gray-600); }
.btn-sm { padding: 5px 10px; font-size: 11.5px; }
.btn:disabled { opacity: 0.6; cursor: wait; }
@media (max-width: 700px) { .hero-top { flex-direction: column; align-items: flex-start; } .req-row { flex-direction: column; align-items: flex-start; } .file { max-width: 100%; width: 100%; } }
</style>
