<template>
  <div class="rida-page" style="--manual-accent:#C8102E">
    <!-- ═══════ CABECERA (hero guiado, igual que ayuda humanitaria) ═══════ -->
    <section class="ahx-hero">
      <div class="ahx-hero-top">
        <div>
          <p class="ahx-kicker">Expediente de respuesta inmediata (UMEE)</p>
          <h1 class="ahx-title">
            <span class="ahx-title-main">Expediente UMEE #{{ id }}</span>
            <span v-if="exp?.eventoCodigo" class="ahx-title-rida">RIDA {{ exp.eventoCodigo }}</span>
          </h1>
          <p class="ahx-sub">
            <span class="ahx-sub-place">{{ exp?.nombreMunicipio || '—' }}</span>
            <span class="ahx-sub-sep">·</span>
            <span class="ahx-sub-event">{{ exp?.nombreDepartamento || 'Sin departamento' }}</span>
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
          <span class="ahx-estado" :class="'is-' + estadoUmeeTono">{{ estadoUmeeTexto }}</span>
          <button type="button" class="btn btn-sm manual-btn ahx-btn-manual" style="--manual-accent:#C8102E" @click="irAlManualUmee" title="Ver manual del expediente">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            Manual
          </button>
          <button type="button" class="btn btn-primary btn-sm" @click="irAChecklist">Agregar documento</button>
          <router-link v-if="exp?.idEventoRida" class="btn btn-ghost btn-sm" :to="`/sinagersat/rida/evento/${exp.idEventoRida}`">Ver evento RIDA</router-link>
          <button v-if="puedeEnviar" type="button" class="btn btn-primary btn-sm" :disabled="enviando" @click="enviarAlMotor">
            {{ enviando ? 'Enviando…' : 'Enviar a aprobación' }}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="cargandoMotor" @click="recargarTodo">Actualizar</button>
        </div>
      </div>

      <div class="ahx-meta">
        <div class="ahx-meta-item"><span class="ahx-meta-k">Modalidad</span><span class="ahx-meta-v">{{ exp?.nombreModalidad || 'Respuesta Rápida UMEE' }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Evento RIDA</span><span class="ahx-meta-v">#{{ exp?.idEventoRida ?? '—' }} ({{ exp?.eventoCodigo || '—' }})</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Departamento</span><span class="ahx-meta-v">{{ exp?.nombreDepartamento || '—' }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Inicio</span><span class="ahx-meta-v">{{ fechaHora(exp?.fechaInicio) }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Días en estado</span><span class="ahx-meta-v">{{ seguimientoMotor?.diasEnEstado ?? '—' }}</span></div>
        <div class="ahx-meta-item"><span class="ahx-meta-k">Nivel actual</span><span class="ahx-meta-v">{{ pasoUmeeIndex + 1 }} de {{ pasosUmee.length }} · {{ pasosUmee[pasoUmeeIndex]?.label }}</span></div>
      </div>

      <div class="ahx-cta ahx-cta-timeline" id="um-hero-timeline">
        <div class="ahx-inline-timeline ahx-inline-timeline-hero">
          <div v-if="motorError" class="ahx-note ahx-note-warn" style="margin-bottom:.65rem;">{{ motorError }}</div>
          <ProcesoTimeline
            :seguimiento="seguimientoMotor"
            :loading="cargandoMotor"
            @aprobar="accionarMotor"
          />
        </div>
      </div>
    </section>

    <div v-if="store.cargandoDetalle" class="rida-panel-nota">Cargando expediente…</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>
    <div v-if="msg" class="rida-ok-franja">{{ msg }}</div>
    <div v-if="errorLocal" class="rida-alert">{{ errorLocal }}</div>

    <!-- ═══════ DOCUMENTOS Y EVIDENCIA (expandible, igual que ayuda humanitaria) ═══════ -->
    <details class="ahx-context-details" id="um-docs">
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
          <span class="ahx-context-pill">{{ docsTotal }} documento(s)</span>
        </div>
      </summary>
      <div class="ahx-context-body">
        <DocumentosExpediente
          :id-evento-rida="idEventoRidaExp"
          :id-edan="eventoRida?.idEdan ?? null"
          titulo="Documentación de respaldo de la respuesta inmediata"
          subtitulo="Se muestran los documentos del EDAN y del evento RIDA vinculados al expediente."
          :extra="documentos"
          origen-extra="UMEE"
          :ver-extra="verDocumentoUmee"
          @total="docsTotal = $event"
        >
          <template #actions>
            <button type="button" class="btn btn-primary btn-sm" @click="irAChecklist">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right:4px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Agregar documento
            </button>
          </template>
        </DocumentosExpediente>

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

    <!-- ═══════ FLUJO DE GESTIÓN GUIADO (mismo layout que ayuda humanitaria) ═══════ -->
    <div class="ahx-layout">
      <div class="ahx-main">
        <section class="ahx-card" id="um-flujo">
          <div class="ahx-card-head">
            <div>
              <h2 class="ahx-card-title">Flujo de gestión</h2>
              <p class="ahx-card-sub">Pasos operativos del expediente UMEE. Selecciona un paso para ver su detalle.</p>
            </div>
          </div>

          <div class="ahx-flow-top">
            <div class="ahx-flow-steps" style="grid-column:1 / -1;">
              <p class="ahx-steps-label">Pasos de gestión</p>
              <div class="ahx-stepper">
                <button
                  v-for="p in pasosUmee"
                  :key="p.key"
                  type="button"
                  class="ahx-step"
                  :class="['is-' + estadoPasoUmee(p.key), { open: pasoUmeeVisible === p.key }]"
                  :style="{ '--step-accent': colorPasoUmee(p.key) } as any"
                  @click="seleccionarPasoUmee(p.key)"
                >
                  <span class="ahx-step-num">{{ p.num }}</span>
                  <span class="ahx-step-label">{{ p.label }}</span>
                </button>
              </div>
            </div>
          </div>

          <div class="ahx-panels">
            <!-- Paso 1 · Validación -->
            <div id="um-panel-validacion" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'validacion' }" :style="{ '--step-accent': colorPasoUmee('validacion') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('validacion')">
                <div>
                  <span class="ahx-panel-kicker">Paso 1</span>
                  <h3 class="ahx-panel-title">Validación (inicio)</h3>
                  <p class="ahx-panel-desc">Completa el checklist de instancia 1 y valida el expediente.</p>
                </div>
                <div style="display:flex;align-items:center;gap:.4rem;flex-shrink:0;">
                  <span class="umee-chip" :class="checklistCompletado === store.checklist.length ? 'is-ok' : 'is-turn'">{{ checklistCompletado }}/{{ store.checklist.length }}</span>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('validacion')">{{ estadoPasoTextoUmee('validacion') }}</span>
                </div>
              </button>
              <div v-show="pasoUmeeVisible === 'validacion'" class="ahx-panel-body" id="um-checklist">
                <FichaPaso v-if="fichaUmee('validacion')" :rol="fichaUmee('validacion')!.rol" :items="fichaUmee('validacion')!.hacer" :gate="fichaUmee('validacion')!.gate" :resultado="fichaUmee('validacion')!.resultado" :accent="fichaUmee('validacion')!.color" />
                <table class="umee-tabla">
                  <thead>
                    <tr><th>Orden</th><th>Requisito</th><th>Instancia</th><th>Documento</th><th>Fecha</th><th>Válido</th><th>Observaciones</th><th>Acciones</th></tr>
                  </thead>
                  <tbody>
                    <tr v-for="r in store.checklist" :key="r.idRequisito" :class="{ 'is-pendiente': !r.completado }">
                      <td>{{ r.orden }}</td>
                      <td>{{ r.nombrePaso }} <span v-if="r.esHitoAprobacion" class="umee-chip is-turn">hito</span></td>
                      <td>{{ r.instancia }}</td>
                      <td><span v-if="r.idDocumento" class="umee-doc-ok">Doc #{{ r.idDocumento }}</span><span v-else>—</span></td>
                      <td>{{ r.fechaSubida ? String(r.fechaSubida).slice(0, 10) : '—' }}</td>
                      <td>{{ r.valido === null || r.valido === undefined ? '—' : (r.valido ? '✓' : '✕') }}</td>
                      <td>{{ r.observacionesDoc || '—' }}</td>
                      <td>
                        <template v-if="r.esDocumento">
                          <input type="file" accept=".pdf,application/pdf" class="umee-file" @change="onFile(r, $event)" />
                          <button type="button" class="btn btn-sm btn-primary" :disabled="!files[r.idRequisito] || subiendo" @click="subir(r)">Subir</button>
                        </template>
                        <span v-else class="umee-meta">{{ r.completado ? 'completado' : '—' }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p v-if="!store.checklist.length" class="umee-vacio">Sin requisitos.</p>
              </div>
            </div>

            <!-- Paso 2 · Conformación -->
            <div id="um-panel-conformacion" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'conformacion' }" :style="{ '--step-accent': colorPasoUmee('conformacion') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('conformacion')">
                <div>
                  <span class="ahx-panel-kicker">Paso 2</span>
                  <h3 class="ahx-panel-title">Conformación del comando</h3>
                  <p class="ahx-panel-desc">Conforma el comando de incidente y designa responsables de la respuesta.</p>
                </div>
                <div style="display:flex;align-items:center;gap:.4rem;flex-shrink:0;">
                  <span class="umee-chip" :class="store.comandos.length ? 'is-ok' : 'is-turn'">{{ store.comandos.length }}</span>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('conformacion')">{{ estadoPasoTextoUmee('conformacion') }}</span>
                </div>
              </button>
              <div v-show="pasoUmeeVisible === 'conformacion'" class="ahx-panel-body">
                <FichaPaso v-if="fichaUmee('conformacion')" :rol="fichaUmee('conformacion')!.rol" :items="fichaUmee('conformacion')!.hacer" :gate="fichaUmee('conformacion')!.gate" :resultado="fichaUmee('conformacion')!.resultado" :accent="fichaUmee('conformacion')!.color" />
                <table v-if="store.comandos.length" class="umee-tabla">
                  <thead><tr><th>ID</th><th>Responsable</th><th>Fecha conformación</th><th>Estado</th></tr></thead>
                  <tbody>
                    <tr v-for="c in store.comandos" :key="c.idComando || c.id">
                      <td>{{ c.idComando || c.id }}</td>
                      <td>{{ c.responsable || c.nombre || '—' }}</td>
                      <td>{{ fechaHora(c.fechaConformacion || c.fecha) }}</td>
                      <td><span class="umee-chip" :class="c.estado === 'conformado' ? 'is-ok' : 'is-turn'">{{ c.estado || '—' }}</span></td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="umee-vacio">Sin comandos registrados.</p>
                <form class="umee-form" @submit.prevent="crearComando">
                  <div class="umee-form-row">
                    <div class="input-group grow"><label>Responsable</label><input v-model="fComando.responsable" class="input" placeholder="Comando de incidente" required /></div>
                    <div class="input-group"><label>Fecha y hora</label><input v-model="fComando.fechaConformacion" type="datetime-local" class="input" required /></div>
                    <div class="input-group"><label>Estado</label>
                      <select v-model="fComando.estado" class="input"><option value="conformado">Conformado</option><option value="disuelto">Disuelto</option></select>
                    </div>
                    <button type="submit" class="btn btn-primary" :disabled="guardando">Registrar comando</button>
                  </div>
                </form>
              </div>
            </div>

            <!-- Paso 3 · Requerimiento -->
            <div id="um-panel-requerimiento" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'requerimiento' }" :style="{ '--step-accent': colorPasoUmee('requerimiento') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('requerimiento')">
                <div>
                  <span class="ahx-panel-kicker">Paso 3</span>
                  <h3 class="ahx-panel-title">Requerimiento</h3>
                  <p class="ahx-panel-desc">Registra y prioriza el informe de necesidades para la respuesta inmediata.</p>
                </div>
                <div style="display:flex;align-items:center;gap:.4rem;flex-shrink:0;">
                  <span class="umee-chip" :class="store.requerimientos.length ? 'is-ok' : 'is-turn'">{{ store.requerimientos.length }}</span>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('requerimiento')">{{ estadoPasoTextoUmee('requerimiento') }}</span>
                </div>
              </button>
              <div v-show="pasoUmeeVisible === 'requerimiento'" class="ahx-panel-body">
                <FichaPaso v-if="fichaUmee('requerimiento')" :rol="fichaUmee('requerimiento')!.rol" :items="fichaUmee('requerimiento')!.hacer" :gate="fichaUmee('requerimiento')!.gate" :resultado="fichaUmee('requerimiento')!.resultado" :accent="fichaUmee('requerimiento')!.color" />
                <table v-if="store.requerimientos.length" class="umee-tabla">
                  <thead><tr><th>ID</th><th>Prioridad</th><th>Informe de necesidades</th><th>Fecha</th><th>Estado</th></tr></thead>
                  <tbody>
                    <tr v-for="r in store.requerimientos" :key="r.idRequerimiento || r.id">
                      <td>{{ r.idRequerimiento || r.id }}</td>
                      <td>{{ r.prioridad ?? '—' }}</td>
                      <td>{{ r.informeNecesidades || r.descripcion || '—' }}</td>
                      <td>{{ String(r.fecha || '—').slice(0, 10) }}</td>
                      <td><span class="umee-chip is-turn">{{ r.estado || 'registrado' }}</span></td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="umee-vacio">Sin requerimientos.</p>
                <form class="umee-form" @submit.prevent="crearRequerimiento">
                  <div class="umee-form-row">
                    <div class="input-group grow"><label>Informe de necesidades</label><input v-model="fReq.informeNecesidades" class="input" placeholder="Equipamiento inicial para atención" required /></div>
                    <div class="input-group"><label>Prioridad (1-5)</label><input v-model.number="fReq.prioridad" type="number" min="1" max="5" class="input" /></div>
                    <div class="input-group"><label>Fecha</label><input v-model="fReq.fecha" type="date" class="input" required /></div>
                    <button type="submit" class="btn btn-primary" :disabled="guardando">Registrar</button>
                  </div>
                </form>
              </div>
            </div>

            <!-- Paso 4 · Factibilidad -->
            <div id="um-panel-factibilidad" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'factibilidad' }" :style="{ '--step-accent': colorPasoUmee('factibilidad') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('factibilidad')">
                <div>
                  <span class="ahx-panel-kicker">Paso 4</span>
                  <h3 class="ahx-panel-title">Factibilidad</h3>
                  <p class="ahx-panel-desc">Verifica la disponibilidad de stock y la factibilidad operativa.</p>
                </div>
                <div style="display:flex;align-items:center;gap:.4rem;flex-shrink:0;">
                  <span class="umee-chip" :class="disponibilidad.length ? 'is-ok' : 'is-turn'">{{ disponibilidad.length }}</span>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('factibilidad')">{{ estadoPasoTextoUmee('factibilidad') }}</span>
                </div>
              </button>
              <div v-show="pasoUmeeVisible === 'factibilidad'" class="ahx-panel-body">
                <FichaPaso v-if="fichaUmee('factibilidad')" :rol="fichaUmee('factibilidad')!.rol" :items="fichaUmee('factibilidad')!.hacer" :gate="fichaUmee('factibilidad')!.gate" :resultado="fichaUmee('factibilidad')!.resultado" :accent="fichaUmee('factibilidad')!.color" />
                <table v-if="disponibilidad.length" class="umee-tabla">
                  <thead><tr><th>Almacén</th><th>Artículo</th><th>Unidad</th><th>Lote</th><th>Vencimiento</th><th>Disponible</th><th>Actualizado</th></tr></thead>
                  <tbody>
                    <tr v-for="d in disponibilidad" :key="d.idStock">
                      <td>{{ d.nombreAlmacen || `#${d.idAlmacen}` }}</td>
                      <td>{{ d.nombreArticulo || `#${d.idArticulo}` }}</td>
                      <td>{{ d.unidadDeMedida || '—' }}</td>
                      <td>{{ d.lote || '—' }}</td>
                      <td>{{ d.fechaVencimiento ? String(d.fechaVencimiento).slice(0, 10) : '—' }}</td>
                      <td class="is-num">{{ d.cantidadDisponible }}</td>
                      <td>{{ fechaHora(d.ultimaActualizacion) }}</td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="umee-vacio">Sin stock disponible reportado.</p>
              </div>
            </div>

            <!-- Paso 5 · Autorización (el motor se gestiona en la cabecera) -->
            <div id="um-panel-autorizacion" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'autorizacion' }" :style="{ '--step-accent': colorPasoUmee('autorizacion') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('autorizacion')">
                <div>
                  <span class="ahx-panel-kicker">Paso 5</span>
                  <h3 class="ahx-panel-title">Autorización</h3>
                  <p class="ahx-panel-desc">La autoridad competente autoriza o devuelve la solicitud desde el motor de aprobación.</p>
                </div>
                <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('autorizacion')">{{ estadoPasoTextoUmee('autorizacion') }}</span>
              </button>
              <div v-show="pasoUmeeVisible === 'autorizacion'" class="ahx-panel-body">
                <FichaPaso v-if="fichaUmee('autorizacion')" :rol="fichaUmee('autorizacion')!.rol" :items="fichaUmee('autorizacion')!.hacer" :gate="fichaUmee('autorizacion')!.gate" :resultado="fichaUmee('autorizacion')!.resultado" :accent="fichaUmee('autorizacion')!.color" />
                <table v-if="seguimientoMotor?.niveles?.length" class="umee-tabla">
                  <thead><tr><th>Orden</th><th>Nivel</th><th>Estado</th><th>Observación</th></tr></thead>
                  <tbody>
                    <tr v-for="n in seguimientoMotor.niveles" :key="n.nivel" :class="{ 'is-pendiente': n.estado === 'pendiente' }">
                      <td>{{ n.orden }}</td>
                      <td>{{ nombreNivelUmee(n.nivel) }} <span v-if="n.nivel === seguimientoMotor.nivelActual" class="umee-chip is-turn">actual</span></td>
                      <td><span class="umee-chip" :class="n.estado === 'aprobado' ? 'is-ok' : (n.estado === 'observado' ? 'is-obs' : 'is-turn')">{{ n.estado }}</span></td>
                      <td>{{ n.observacion || '—' }}</td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="umee-vacio">El motor aún no tiene una cadena de niveles iniciada.</p>
              </div>
            </div>

            <!-- Paso 6 · Suministro -->
            <div id="um-panel-suministro" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'suministro' }" :style="{ '--step-accent': colorPasoUmee('suministro') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('suministro')">
                <div>
                  <span class="ahx-panel-kicker">Paso 6</span>
                  <h3 class="ahx-panel-title">Suministro y despacho</h3>
                  <p class="ahx-panel-desc">Genera solicitudes de salida, PECOSAs y la orden de despacho.</p>
                </div>
                <div style="display:flex;align-items:center;gap:.4rem;flex-shrink:0;">
                  <span class="umee-chip" :class="(store.solicitudesSalida.length || pecosas.length) ? 'is-ok' : 'is-turn'">{{ store.solicitudesSalida.length }} / {{ pecosas.length }}</span>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('suministro')">{{ estadoPasoTextoUmee('suministro') }}</span>
                </div>
              </button>
              <div v-show="pasoUmeeVisible === 'suministro'" class="ahx-panel-body">
                <FichaPaso v-if="fichaUmee('suministro')" :rol="fichaUmee('suministro')!.rol" :items="fichaUmee('suministro')!.hacer" :gate="fichaUmee('suministro')!.gate" :resultado="fichaUmee('suministro')!.resultado" :accent="fichaUmee('suministro')!.color" />
                <table v-if="store.solicitudesSalida.length" class="umee-tabla">
                  <thead><tr><th>ID</th><th>Tipo</th><th>Motivo</th><th>Almacén</th><th>Estado</th></tr></thead>
                  <tbody>
                    <tr v-for="s in store.solicitudesSalida" :key="s.idSolicitudSalida || s.id">
                      <td>{{ s.idSolicitudSalida || s.id }}</td>
                      <td>{{ s.tipo || 'DESPACHO' }}</td>
                      <td>{{ s.motivo || '—' }}</td>
                      <td>{{ s.nombreAlmacen || s.idAlmacen || '—' }}</td>
                      <td><span class="umee-chip is-turn">{{ s.estado || '—' }}</span></td>
                    </tr>
                  </tbody>
                </table>
                <table v-if="pecosas.length" class="umee-tabla" style="margin-top:10px">
                  <thead><tr><th>Orden</th><th>Tipo</th><th>Estado despacho</th><th class="th-num">Acción</th></tr></thead>
                  <tbody>
                    <tr v-for="p in pecosas" :key="p.idEntrega">
                      <td>{{ p.nroOrden || `#${p.idEntrega}` }}</td>
                      <td>{{ p.tipo || 'EQUIPAMIENTO_UMEE' }}</td>
                      <td><span class="umee-chip" :class="estadoPecosaClase(p)">{{ p.estadoDespacho || p.estado || '—' }}</span></td>
                      <td class="th-num">
                        <button v-if="(p.estadoDespacho || p.estado) === 'GENERADA'" type="button" class="btn btn-sm btn-primary" @click="despacharPecosa(p)">Despachar</button>
                        <span v-else class="umee-meta">—</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p v-if="!store.solicitudesSalida.length && !pecosas.length" class="umee-vacio">Sin salidas ni PECOSAs. El nivel <strong>entrega</strong> exige PECOSA despachada.</p>
                <form class="umee-form" @submit.prevent="crearSalida">
                  <div class="umee-form-row">
                    <div class="input-group"><label>Almacén (ID)</label><input v-model.number="fSalida.idAlmacen" type="number" class="input" placeholder="2" required /></div>
                    <div class="input-group"><label>Tipo</label><select v-model="fSalida.tipo" class="input"><option value="DESPACHO">DESPACHO</option><option value="PRESTAMO">PRESTAMO</option></select></div>
                    <div class="input-group grow"><label>Motivo</label><input v-model="fSalida.motivo" class="input" placeholder="Equipamiento respuesta rápida" required /></div>
                    <div class="input-group"><label>Artículo (ID)</label><input v-model.number="fSalida.idArticulo" type="number" class="input" /></div>
                    <div class="input-group"><label>Cantidad</label><input v-model.number="fSalida.cantidad" type="number" min="1" class="input" /></div>
                    <button type="submit" class="btn btn-primary" :disabled="guardando">Crear salida</button>
                  </div>
                </form>
              </div>
            </div>

            <!-- Paso 7 · Entrega -->
            <div id="um-panel-entrega" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'entrega' }" :style="{ '--step-accent': colorPasoUmee('entrega') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('entrega')">
                <div>
                  <span class="ahx-panel-kicker">Paso 7</span>
                  <h3 class="ahx-panel-title">Entrega</h3>
                  <p class="ahx-panel-desc">Registra la entrega, el receptor y la evidencia de recepción.</p>
                </div>
                <div style="display:flex;align-items:center;gap:.4rem;flex-shrink:0;">
                  <span class="umee-chip" :class="store.entregas.length ? 'is-ok' : 'is-turn'">{{ store.entregas.length }}</span>
                  <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('entrega')">{{ estadoPasoTextoUmee('entrega') }}</span>
                </div>
              </button>
              <div v-show="pasoUmeeVisible === 'entrega'" class="ahx-panel-body">
                <FichaPaso v-if="fichaUmee('entrega')" :rol="fichaUmee('entrega')!.rol" :items="fichaUmee('entrega')!.hacer" :gate="fichaUmee('entrega')!.gate" :resultado="fichaUmee('entrega')!.resultado" :accent="fichaUmee('entrega')!.color" />
                <table v-if="store.entregas.length" class="umee-tabla">
                  <thead><tr><th>ID</th><th>Quien recibe</th><th>Estado</th><th>Fecha</th></tr></thead>
                  <tbody>
                    <tr v-for="e in store.entregas" :key="e.idEntrega || e.id">
                      <td>{{ e.idEntrega || e.id }}</td>
                      <td>{{ e.nombreQuienRecibe || e.quienRecibe || '—' }}</td>
                      <td><span class="umee-chip" :class="e.estado === 'ENTREGADO' ? 'is-ok' : 'is-turn'">{{ e.estado || '—' }}</span></td>
                      <td>{{ fechaHora(e.fechaEntrega || e.fecha) }}</td>
                    </tr>
                  </tbody>
                </table>
                <p v-else class="umee-vacio">Sin entregas registradas.</p>
              </div>
            </div>

            <!-- Paso 8 · Cierre -->
            <div id="um-panel-cierre" class="ahx-panel" :class="{ open: pasoUmeeVisible === 'cierre' }" :style="{ '--step-accent': colorPasoUmee('cierre') } as any">
              <button type="button" class="ahx-panel-head" @click="togglePasoUmee('cierre')">
                <div>
                  <span class="ahx-panel-kicker">Paso 8</span>
                  <h3 class="ahx-panel-title">Cierre y trazabilidad</h3>
                  <p class="ahx-panel-desc">Verifica la cadena completa y cierra el expediente con su bitácora.</p>
                </div>
                <span class="ahx-panel-state" :class="'is-' + estadoPasoUmee('cierre')">{{ estadoPasoTextoUmee('cierre') }}</span>
              </button>
              <div v-show="pasoUmeeVisible === 'cierre'" class="ahx-panel-body">
                <FichaPaso v-if="fichaUmee('cierre')" :rol="fichaUmee('cierre')!.rol" :items="fichaUmee('cierre')!.hacer" :gate="fichaUmee('cierre')!.gate" :resultado="fichaUmee('cierre')!.resultado" :accent="fichaUmee('cierre')!.color" />
                <ProcesoBitacora :eventos="seguimientoMotor?.timeline ?? []" :loading="cargandoMotor" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

        <!-- MANUAL DEL EXPEDIENTE (modal libro reutilizable) -->
    <ManualModal
      v-model="mostrarManualUmee"
      :pages="manualPages"
      sistema="Respuesta Inmediata"
      :perfil="rolUmeeNombre"
      badge="UMEE"
      portada-sub="Guía operativa del flujo de gestión"
      anchor-id="um-manual-libro"
      accent="#C8102E"
      :step-key="pasoManualUmee"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import ProcesoTimeline from '../components/procesos/ProcesoTimeline.vue'
import ProcesoBitacora from '../components/procesos/ProcesoBitacora.vue'
import { procesosService } from '../api/procesos'
import type { ProcesoSeguimiento } from '../api/procesos'
import { respuestaInmediataService, umeePuenteService } from '../api/respuestaInmediata'
import { almacenesService } from '../api/almacenes'
import { useUmeeStore } from '../stores/umee'
import { umeeService } from '../api/umee'
import { useAuthStore } from '../stores/auth'
import ManualModal from '../components/rida/ManualModal.vue'
import DocumentosExpediente from '../components/expediente/DocumentosExpediente.vue'
import FichaPaso from '../components/expediente/FichaPaso.vue'
import FotogramaEvidencia from '../components/fotograma/FotogramaEvidencia.vue'
import { ridaEventosService } from '../api/ridaEventos'
import type { EventoRida, LocalidadEvento } from '../types/rida'
import type { ManualPagina } from '../types/manual'
import { listarFotos, urlDescargaFoto, descargarFotoBlob } from '../api/fotosEdan'
import { referenciaFoto } from '../utils/fotoItems'

const route = useRoute()
const store = useUmeeStore()
const auth = useAuthStore()

const id = computed(() => Number(route.params.id))
const exp = computed(() => store.expedienteActivo)
const idEventoRidaExp = computed(() => {
  const n = Number(exp.value?.idEventoRida ?? 0)
  return Number.isFinite(n) && n > 0 ? n : null
})

const msg = ref('')
const errorLocal = ref('')
const guardando = ref(false)
const subiendo = ref(false)
const enviando = ref(false)

/* motor */
const cargandoMotor = ref(false)
const seguimientoMotor = ref<ProcesoSeguimiento | null>(null)
const motorError = ref('')

/* datos extra */
const disponibilidad = ref<any[]>([])
const pecosas = ref<any[]>([])
const documentos = ref<any[]>([])
const docsCargando = ref(false)
const docsTotal = ref(0)

const etapaNorm = computed(() => (exp.value?.etapa || '').toUpperCase())
const gNorm = computed(() => (seguimientoMotor.value?.estadoGlobal || etapaNorm.value).toUpperCase())
const rechazada = computed(() => gNorm.value === 'RECHAZADA')
const cerrada = computed(() => gNorm.value === 'CERRADA')
const puedeEnviar = computed(() => ['BORRADOR', 'ENVIADA'].includes(etapaNorm.value))
const checklistCompletado = computed(() => store.checklist.filter((r: any) => r.completado).length)
const estadoUmeeTexto = computed(() => {
  const raw = exp.value?.etapaNombre || exp.value?.etapa || seguimientoMotor.value?.estadoGlobal || 'En proceso'
  return String(raw).replace(/_/g, ' ')
})
const estadoUmeeTono = computed(() => {
  if (rechazada.value) return 'danger'
  if (cerrada.value) return 'success'
  if (etapaNorm.value === 'EN_APROBACION') return 'warning'
  return 'info'
})

function estadoPecosaClase(p: any): string {
  const e = (p.estadoDespacho || p.estado || '').toUpperCase()
  if (e === 'DESPACHADA') return 'is-ok'
  if (e === 'GENERADA') return 'is-turn'
  return ''
}

/* ═══════ Flujo de gestión guiado (mismo patrón que ayuda humanitaria) ═══════ */
const pasosUmee = [
  { key: 'validacion', num: 1, label: 'Validación' },
  { key: 'conformacion', num: 2, label: 'Conformación' },
  { key: 'requerimiento', num: 3, label: 'Requerimiento' },
  { key: 'factibilidad', num: 4, label: 'Factibilidad' },
  { key: 'autorizacion', num: 5, label: 'Autorización' },
  { key: 'suministro', num: 6, label: 'Suministro' },
  { key: 'entrega', num: 7, label: 'Entrega' },
  { key: 'cierre', num: 8, label: 'Cierre' }
] as const

const COLOR_PASO_UMEE: Record<string, string> = {
  validacion: '#2563EB',
  conformacion: '#7C3AED',
  requerimiento: '#0F766E',
  factibilidad: '#0891B2',
  autorizacion: '#D97706',
  suministro: '#4F46E5',
  entrega: '#16A34A',
  cierre: '#DC2626'
}

function colorPasoUmee(key: string): string {
  return COLOR_PASO_UMEE[key] ?? '#6B7280'
}

/* Ficha operativa del paso: reutiliza umManualSteps (orden == pasosUmee) para
 * que cada panel muestre responsable/acciones/gate/resultado en lugar del aviso
 * "este paso se habilitará cuando…". Es solo informativo. */
function fichaUmee(key: string) {
  const i = pasosUmee.findIndex((p) => p.key === key)
  const s = i >= 0 ? umManualSteps[i] : undefined
  if (!s) return null
  return { rol: s.rol, hacer: s.hacer, gate: s.gate, resultado: s.resultado, color: colorPasoUmee(key) }
}

const NOMBRES_NIVEL_UMEE: Record<string, string> = {
  validacion: 'Validación',
  conformacion: 'Conformación',
  requerimiento: 'Requerimiento',
  factibilidad: 'Factibilidad',
  autorizacion: 'Autorización',
  suministro: 'Suministro',
  entrega: 'Entrega',
  descargo: 'Descargo',
  cierre: 'Cierre'
}

function nombreNivelUmee(nivel: string | null | undefined): string {
  const key = String(nivel || '').toLowerCase()
  return NOMBRES_NIVEL_UMEE[key] ?? (nivel || '—')
}

function normalizarPasoUmee(nivel: string | null | undefined): string {
  const key = String(nivel || '').toLowerCase()
  const mapped = key === 'descargo' ? 'cierre' : key
  return pasosUmee.some((p) => p.key === mapped) ? mapped : ''
}

const pasoUmeeActual = computed(() => {
  const g = String(seguimientoMotor.value?.estadoGlobal || '').toUpperCase()
  if (g === 'CERRADA') return 'cierre'

  const directo = normalizarPasoUmee(seguimientoMotor.value?.nivelActual || seguimientoMotor.value?.proximoPaso)
  if (directo) return directo

  const pendiente = (seguimientoMotor.value?.niveles || []).find(
    (n) => String(n.estado || '').toLowerCase() !== 'aprobado'
  )
  const porNivel = normalizarPasoUmee(pendiente?.nivel)
  if (porNivel) return porNivel

  const etapa = etapaNorm.value
  if (etapa.includes('BORRADOR') || etapa.includes('ENVIADA')) return 'validacion'
  if (etapa.includes('EN_APROBACION')) return 'requerimiento'
  return 'validacion'
})

const pasoUmeeIndex = computed(() => Math.max(0, pasosUmee.findIndex((p) => p.key === pasoUmeeActual.value)))

function estadoPasoUmee(key: string): 'done' | 'active' | 'todo' {
  const g = String(seguimientoMotor.value?.estadoGlobal || '').toUpperCase()
  if (g === 'CERRADA') return 'done'
  const idx = pasosUmee.findIndex((p) => p.key === key)
  const cur = pasoUmeeIndex.value
  if (idx < cur) return 'done'
  if (idx === cur) return 'active'
  return 'todo'
}

function estadoPasoTextoUmee(key: string): string {
  const estado = estadoPasoUmee(key)
  return estado === 'done' ? 'Completado' : estado === 'active' ? 'Activo' : 'Pendiente'
}

const pasoUmeeAbierto = ref('')
const pasoUmeeVisible = computed(() => pasoUmeeAbierto.value || pasoUmeeActual.value)

function togglePasoUmee(key: string) {
  pasoUmeeAbierto.value = pasoUmeeVisible.value === key ? '' : key
}

const mostrarManualUmee = ref(false)
const pasoManualUmee = ref<string | null>(null)

function seleccionarPasoUmee(key: string) {
  pasoUmeeAbierto.value = key
  const paso = pasosUmee.find((p) => p.key === key)
  if (paso) pasoManualUmee.value = `paso-${paso.num}`
  requestAnimationFrame(() => {
    const el = document.getElementById(`um-panel-${key}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

function fechaHora(v: any): string {
  if (!v) return '—'
  const d = new Date(String(v))
  if (isNaN(d.getTime())) return String(v)
  return d.toLocaleString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

async function cargarMotor() {
  cargandoMotor.value = true
  motorError.value = ''
  try {
    seguimientoMotor.value = await procesosService.seguimiento(id.value)
  } catch (e: any) {
    seguimientoMotor.value = null
    motorError.value = e?.response?.data?.detail || 'No se pudo cargar el motor.'
  } finally {
    cargandoMotor.value = false
  }
}

async function cargarExtras() {
  docsCargando.value = true
  try {
    const [disp, pec, docs] = await Promise.allSettled([
      umeeService.disponibilidad(id.value, { todos: true }),
      almacenesService.pecosasPorSolicitud(id.value),
      umeeService.documentos(id.value, { todos: true })
    ])
    disponibilidad.value = disp.status === 'fulfilled' ? disp.value.rows : []
    pecosas.value = pec.status === 'fulfilled' ? pec.value : []
    documentos.value = docs.status === 'fulfilled' ? docs.value.rows : []
  } finally {
    docsCargando.value = false
  }
}

async function recargarTodo() {
  await Promise.all([store.obtener(id.value), cargarMotor(), cargarExtras()])
  await cargarFotograma()
}

async function verDocumentoUmee(d: any) {
  const idDoc = Number(d?.idSolicitudDocumento ?? d?.idDocumento)
  if (!Number.isFinite(idDoc) || idDoc <= 0) return
  errorLocal.value = ''
  try {
    const r = await umeeService.descargarDocumento(id.value, idDoc)
    const url = typeof r === 'string'
      ? r
      : (r?.urlDescarga || r?.url || r?.rutaArchivo || r?.data?.urlDescarga || r?.data?.url || '')
    if (url) window.open(String(url), '_blank', 'noopener')
    else errorLocal.value = 'El documento no tiene una URL de descarga disponible.'
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    errorLocal.value = typeof detail === 'string' ? detail : 'No se pudo abrir el documento.'
  }
}

function irAChecklist() {
  pasoUmeeAbierto.value = 'validacion'
  requestAnimationFrame(() => {
    const el = document.getElementById('um-panel-validacion')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

async function accionarMotor(nivel: string, observacion: string | null) {
  cargandoMotor.value = true
  motorError.value = ''
  try {
    await respuestaInmediataService.aprobarNivel(id.value, nivel, { aprobado: observacion == null, observacion })
    await recargarTodo()
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    motorError.value = typeof detail === 'string' ? detail : (e?.message || 'No se pudo actualizar el nivel.')
    await cargarMotor()
  } finally {
    cargandoMotor.value = false
  }
}

async function enviarAlMotor() {
  enviando.value = true
  msg.value = ''
  errorLocal.value = ''
  try {
    await umeePuenteService.enviar(id.value, { observaciones: 'Enviado desde la web al motor de respuesta inmediata' })
    msg.value = 'Expediente enviado al motor (EN_APROBACION).'
    await recargarTodo()
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    errorLocal.value = typeof detail === 'string' ? detail : (e?.message || 'No se pudo enviar (revisa el checklist de instancia 1).')
  } finally {
    enviando.value = false
  }
}

/* checklist upload */
const files = ref<Record<number, File | null>>({})
function onFile(r: any, e: Event) {
  const input = e.target as HTMLInputElement
  files.value[r.idRequisito] = input.files?.[0] || null
}
async function subir(r: any) {
  const file = files.value[r.idRequisito]
  if (!file) return
  subiendo.value = true
  errorLocal.value = ''
  try {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('id_requisito', String(r.idRequisito))
    fd.append('id_tipo_documento', String(r.idTipoDocumento ?? ''))
    await umeeService.subirDocumento(id.value, fd)
    await store.cargarChecklist(id.value)
    await cargarExtras()
    files.value[r.idRequisito] = null
  } catch (e: any) {
    errorLocal.value = e?.response?.data?.detail || 'No se pudo subir el documento.'
  } finally { subiendo.value = false }
}

/* comandos */
const fComando = reactive({ responsable: '', fechaConformacion: '', estado: 'conformado' })
async function crearComando() {
  guardando.value = true
  errorLocal.value = ''
  try {
    await umeeService.crearComando(id.value, {
      responsable: fComando.responsable,
      fechaConformacion: fComando.fechaConformacion ? new Date(fComando.fechaConformacion).toISOString() : null,
      estado: fComando.estado
    })
    await store.cargarComandos(id.value)
    fComando.responsable = ''
    fComando.fechaConformacion = ''
  } catch (e: any) {
    errorLocal.value = e?.response?.data?.detail || 'No se pudo registrar el comando.'
  } finally { guardando.value = false }
}

/* requerimientos */
const fReq = reactive({ informeNecesidades: '', prioridad: 1, fecha: new Date().toISOString().slice(0, 10) })
async function crearRequerimiento() {
  guardando.value = true
  errorLocal.value = ''
  try {
    await umeeService.crearRequerimiento(id.value, {
      informeNecesidades: fReq.informeNecesidades,
      prioridad: fReq.prioridad,
      fecha: fReq.fecha,
      estado: 'registrado'
    })
    await store.cargarRequerimientos(id.value)
    fReq.informeNecesidades = ''
  } catch (e: any) {
    errorLocal.value = e?.response?.data?.detail || 'No se pudo registrar el requerimiento.'
  } finally { guardando.value = false }
}

/* salidas */
const fSalida = reactive({ idAlmacen: null as number | null, tipo: 'DESPACHO', motivo: '', idArticulo: null as number | null, cantidad: 1 })
async function crearSalida() {
  if (!fSalida.idAlmacen) { errorLocal.value = 'Indica el almacén.'; return }
  guardando.value = true
  errorLocal.value = ''
  try {
    await umeeService.crearSolicitudSalida(id.value, {
      idAlmacen: fSalida.idAlmacen,
      tipo: fSalida.tipo,
      motivo: fSalida.motivo,
      detalle: fSalida.idArticulo ? [{ idArticulo: fSalida.idArticulo, cantidadSolicitada: fSalida.cantidad }] : []
    })
    await store.cargarSolicitudesSalida(id.value)
    fSalida.motivo = ''
  } catch (e: any) {
    errorLocal.value = e?.response?.data?.detail || 'No se pudo crear la solicitud de salida.'
  } finally { guardando.value = false }
}

async function despacharPecosa(p: any) {
  errorLocal.value = ''
  try {
    await almacenesService.despachar(p.idEntrega, { transporte: 'Volqueta', placa: 'S/N' })
    pecosas.value = await almacenesService.pecosasPorSolicitud(id.value)
    await cargarMotor()
  } catch (e: any) {
    const detail = e?.response?.data?.detail
    errorLocal.value = typeof detail === 'string' ? detail : 'No se pudo despachar.'
  }
}

/* ═══════ Evento RIDA vinculado y fotograma del EDAN ═══════ */
const eventoRida = ref<EventoRida | null>(null)
const localidadesEvento = ref<LocalidadEvento[]>([])
const totalLocalidadesEvento = computed(() => eventoRida.value?.numLocalidades ?? localidadesEvento.value.length)
const totalFamiliasEvento = computed(() => eventoRida.value?.nFamilias ?? 0)
const totalIntegrantesEvento = computed(() => eventoRida.value?.nIntegrantes ?? 0)
const totalNecesidadesEvento = computed(() => eventoRida.value?.nNecesidades ?? 0)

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
  const idEv = Number(exp.value?.idEventoRida)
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
const rolUmeeNombre = computed(() => {
  const fromAuth = String(auth.rol ?? '').trim()
  if (fromAuth) return fromAuth
  const map: Record<number, string> = {
    1: 'Superadmin', 2: 'Admin', 3: 'VIDECI Regional', 6: 'UGR Municipio',
    7: 'Responsable Local', 8: 'Alcalde', 9: 'VIDECI Departamental', 14: 'Encargado de Almacén'
  }
  const idRol = Number(auth.idRol)
  return Number.isFinite(idRol) && map[idRol] ? map[idRol] : 'Usuario'
})

type PerfilUmee = 'ugr' | 'videci3' | 'videci9' | 'almacen' | 'general'
const perfilUmee = computed<PerfilUmee>(() => {
  const id = Number(auth.idRol)
  if (id === 6) return 'ugr'
  if (id === 3) return 'videci3'
  if (id === 9) return 'videci9'
  if (id === 14) return 'almacen'
  return 'general'
})

/** Qué te corresponde según tu rol en el flujo UMEE (motor BD, 8 niveles). */
const umTuyoPorPerfil: Record<PerfilUmee, string[]> = {
  ugr: [
    'Pasos 1-4 (Validación, Conformación, Requerimiento, Factibilidad): preparas y sustentas ? completa el checklist de instancia 1, sube documentos válidos, envía a aprobación, registra el comando de incidente, prioriza necesidades y apoya la verificación de stock.',
    'Paso 5 (Autorización): decide la autoridad configurada en el motor; tu tarea es atender observaciones y corregir lo devuelto.',
    'Paso 6 (Suministro): da seguimiento a la salida/PECOSA; la ejecución corresponde a Almacén.',
    'Paso 7 (Entrega): te corresponde ? confirma la recepción en territorio, registra receptor y acta con evidencia.',
    'Paso 8 (Cierre): conserva evidencia y bitácora; el cierre lo hace VIDECI.'
  ],
  videci3: [
    'Te corresponde validar y aprobar niveles en la cadena del motor: revisa checklist, comando, requerimiento, factibilidad, PECOSA, entrega y acta antes de aprobar.',
    'Paso 4 (Factibilidad): verifica stock real, lotes y faltantes antes de aprobar.',
    'Paso 7 (Entrega): valida la recepción y su respaldo documental.',
    'Paso 8 (Cierre): revisa la bitácora completa y cierra el expediente.',
    'Si falta algo: devuelve con observación concreta (mínimo 10 caracteres); no cierres el caso.'
  ],
  videci9: [
    'Te corresponde validar y aprobar niveles (igual que Regional) con alcance departamental.',
    'Paso 1 (Validación): revisa que el checklist de instancia 1 ? completo y válido antes de habilitar el envado.',
    'Paso 6 (Suministro): verifica que lo despachado coincida con lo autorizado (PECOSA DESPACHADA + salida).',
    'Paso 8 (Cierre): aprueba el cierre con trazabilidad completa.',
    'Cada aprobación exige revisar el gate del paso en los paneles y documentos.'
  ],
  almacen: [
    'Te corresponde el Paso 6 (Suministro y despacho): crea la solicitud de salida (almacén, tipo, motivo, artículo/cantidad), genera/verifica la PECOSA EQUIPAMIENTO_UMEE y despacha cuando ? GENERADA.',
    'Antes de despachar: confirma stock disponible, lotes sin vencer y cantidades autorizadas.',
    'Verifica que el stock se descuente y la PECOSA quede DESPACHADA; es el gate del Paso 7 (Entrega).',
    'Entrega y cierre corresponden a UGR Municipio y VIDECI: tu acción es asegurar el respaldo logístico.'
  ],
  general: [
    'Este manual muestra el flujo real con el responsable de cada paso.',
    'Los responsables pueden variar según la cadena configurada en el motor (workflow).',
    'Si tu rol no aparece como responsable en un paso, tu acción es dar seguimiento y verificar el gate.'
  ]
}

/** Perfiles que actúan (responsable o verificación/aprobación) en cada uno de los 8 pasos. */
const umActoresPaso: PerfilUmee[][] = [
  ['ugr', 'videci3', 'videci9'],
  ['ugr', 'videci3', 'videci9'],
  ['ugr', 'videci3', 'videci9'],
  ['ugr', 'almacen', 'videci3', 'videci9'],
  ['videci3', 'videci9'],
  ['almacen', 'videci3', 'videci9'],
  ['ugr', 'videci3', 'videci9'],
  ['videci3', 'videci9']
]
const manualPalette = ['#C81E45', '#B45309', '#0F766E', '#1D4ED8', '#7C3AED', '#BE123C', '#475569', '#15803D']

interface PasoManualUmee {
  title: string
  when: string
  rol: string
  prereq?: string
  hacer: string[]
  pantallas: string[]
  resultado: string
  gate: string
  errores: string
}

const umManualSteps: PasoManualUmee[] = [
  {
    title: 'Validación (inicio)',
    when: 'el expediente está en BORRADOR o ENVIADA y el evento RIDA ya tiene localidades y necesidades registradas',
    rol: 'UGR Municipio (Alcalde o responsable local) prepara el expediente y completa el checklist. VIDECI Regional o Departamental valida el nivel y habilita el envío al motor.',
    prereq: 'Evento RIDA vinculado y con EDAN, totales de localidades/familias/integrantes/necesidades cargados y checklist de instancia 1 generado.',
    hacer: [
      'Revisa la cabecera: evento RIDA, municipio, departamento, fecha de inicio y totales del evento.',
      'Abre "Documentos y evidencia del expediente" y confirma el fotograma del EDAN y los documentos del EDAN/RIDA.',
      'Completa cada requisito del checklist de instancia 1: selecciona el PDF, súbelo y verifica que quede como válido.',
      'Si un requisito fue observado, reemplaza el archivo por la versión corregida y revisa la observación.',
      'Con el checklist completo, usa "Enviar a aprobación". El envío es idempotente: solo avanza si el servicio responde correctamente.',
      'Si el envío falla, corrige el requisito pendiente y vuelve a intentarlo; no continúes con los pasos siguientes.'
    ],
    pantallas: [
      'Cabecera: estado del expediente y botón "Enviar a aprobación" (visible en BORRADOR/ENVIADA).',
      'Panel Validación: tabla orden, requisito, instancia, documento, fecha, válido y observaciones.',
      'Botón "Agregar documento": abre este panel y el checklist de instancia 1.',
      'Documentos y evidencia: fotograma del EDAN, documentos del EDAN (naranja) y del RIDA (azul), con Ver/Descargar.'
    ],
    resultado: 'checklist de instancia 1 completo y expediente ENVIADA, listo para que el motor inicie la cadena de aprobación.',
    gate: 'todos los requisitos documentales tienen archivo y están válidos; no quedan observaciones sin corregir.',
    errores: 'Subir un PDF que no corresponde al requisito, dejar un documento observado o enviar con el checklist incompleto: el motor rechaza el envío o devuelve el nivel.'
  },
  {
    title: 'Conformación del comando',
    when: 'el nivel de Validación fue aprobado',
    rol: 'UGR Municipio o el responsable local registra el comando de incidente. VIDECI Regional/Departamental revisa que el comando esté conformado y vigente.',
    prereq: 'Expediente en EN_APROBACION y nivel Validación aprobado en el motor.',
    hacer: [
      'Registra el comando de incidente con el nombre del responsable y la fecha/hora de conformación.',
      'Deja el estado en "conformado" cuando el comando esté vigente; usa "disuelto" solo si se reemplaza o termina.',
      'Verifica que exista al menos un comando conformado antes de aprobar el nivel.',
      'Si el comando cambia, registra el nuevo registro y conserva el anterior para la trazabilidad.'
    ],
    pantallas: [
      'Panel Conformación: tabla de comandos con ID, responsable, fecha de conformación y estado.',
      'Formulario: responsable, fecha y hora, estado (conformado/disuelto) y botón "Registrar comando".'
    ],
    resultado: 'comando de incidente conformado y vigente; se habilita el Requerimiento.',
    gate: 'existe al menos un comando en estado "conformado" y la fecha es coherente con el evento.',
    errores: 'Registrar el comando con fecha futura, dejar el estado en "disuelto" sin un reemplazo o aprobar el nivel sin comando vigente.'
  },
  {
    title: 'Requerimiento',
    when: 'la Conformación fue aprobada',
    rol: 'UGR Municipio o el comando de incidente registra el informe de necesidades. VIDECI Regional/Departamental verifica que el requerimiento sea coherente con el evento y sus localidades.',
    prereq: 'Comando de incidente conformado y nivel Conformación aprobado.',
    hacer: [
      'Describe la necesidad de forma concreta y cuantificable (qué artículo, cuánta cantidad y para qué localidad).',
      'Asigna una prioridad de 1 a 5 según urgencia y justifica la decisión.',
      'Registra la fecha del requerimiento y revisa que coincida con la atención del evento.',
      'Contrasta el requerimiento con los totales de familias, integrantes y necesidades del evento RIDA.',
      'Adjunta o referencia el respaldo documental que sustente la necesidad.'
    ],
    pantallas: [
      'Panel Requerimiento: tabla con ID, prioridad, informe de necesidades, fecha y estado.',
      'Formulario: informe de necesidades, prioridad (1-5), fecha y botón "Registrar".'
    ],
    resultado: 'requerimientos registrados y priorizados; se habilita la Factibilidad.',
    gate: 'al menos un requerimiento con informe, prioridad y fecha; sin duplicados ni textos genéricos.',
    errores: 'Escribir "se requiere apoyo" sin artículo ni cantidad, priorizar todo con el mismo valor o registrar el requerimiento sin respaldo.'
  },
  {
    title: 'Factibilidad',
    when: 'el Requerimiento fue aprobado',
    rol: 'Almacén y VIDECI verifican la disponibilidad real de stock. UGR Municipio da seguimiento a los faltantes y alternativas.',
    prereq: 'Requerimientos registrados y priorizados; almacenes con stock actualizado.',
    hacer: [
      'Revisa la disponibilidad por almacén, artículo, unidad, lote y fecha de vencimiento.',
      'Compara la cantidad disponible con la cantidad requerida y determina si la atención es total o parcial.',
      'Descarta lotes vencidos o próximos a vencer y registra las alternativas si no hay stock suficiente.',
      'Deja constancia de los faltantes para que la autorización y el suministro se decidan con información real.'
    ],
    pantallas: [
      'Panel Factibilidad: tabla almacén, artículo, unidad, lote, vencimiento, disponible y última actualización.',
      'El stock se consulta al abrir el panel; no se edita desde aquí.'
    ],
    resultado: 'factibilidad total o parcial determinada con base en stock real.',
    gate: 'disponibilidad verificada, sin lotes vencidos y con faltantes identificados y justificados.',
    errores: 'Aprobar con stock insuficiente, ignorar la fecha de vencimiento o confundir cantidad disponible con cantidad requerida.'
  },
  {
    title: 'Autorización',
    when: 'la Factibilidad fue aprobada',
    rol: 'La autoridad competente del motor (según la cadena configurada) autoriza o devuelve. UGR Municipio y VIDECI dan seguimiento al nivel actual.',
    prereq: 'Niveles anteriores aprobados y nivel Autorización activo en el motor de aprobación.',
    hacer: [
      'Revisa el motor de aprobación de la cabecera: nivel actual, estado de cada nivel, observaciones y bitácora.',
      'Contrasta la autorización con los requerimientos, la factibilidad y los documentos del expediente.',
      'Aprueba solo si la información está completa y es coherente.',
      'Si falta algo, devuelve con una observación clara y concreta (mínimo 10 caracteres) indicando qué corregir.'
    ],
    pantallas: [
      'Motor de aprobación: línea de niveles con orden, nivel, estado, observación y chip de nivel actual.',
      'Acciones "Aprobar" y "Devolver" del nivel activo; la observación es obligatoria al devolver.',
      'Estado global del expediente en la cabecera (EN_APROBACION, APROBADA, RECHAZADA).'
    ],
    resultado: 'expediente APROBADA y habilitado para suministro; si se devuelve, regresa al paso observado.',
    gate: 'nivel Autorización aprobado, sin observaciones pendientes y con la cadena anterior completa.',
    errores: 'Aprobar sin revisar la factibilidad, devolver sin explicar el motivo o intentar aprobar un nivel que no está activo.'
  },
  {
    title: 'Suministro y despacho',
    when: 'la Autorización fue aprobada',
    rol: 'Almacén/Suministro registra la salida y la PECOSA, y ejecuta el despacho. UGR Municipio y VIDECI supervisan que lo despachado coincida con lo autorizado.',
    prereq: 'Expediente APROBADA, stock verificado y PECOSA disponible para la solicitud.',
    hacer: [
      'Crea la solicitud de salida indicando almacén, tipo (DESPACHO o PRESTAMO), motivo y detalle de artículo/cantidad.',
      'Genera o verifica la PECOSA de la solicitud con el tipo EQUIPAMIENTO_UMEE.',
      'Despacha la PECOSA cuando esté en estado GENERADA; registra transporte y placa.',
      'Confirma que el stock se descuente y que la PECOSA quede en estado DESPACHADA.',
      'No avances a Entrega si la PECOSA sigue GENERADA o la salida no está registrada.'
    ],
    pantallas: [
      'Panel Suministro: tabla de solicitudes de salida (ID, tipo, motivo, almacén, estado).',
      'Tabla de PECOSAs: número de orden, tipo, estado de despacho y botón "Despachar" cuando está GENERADA.',
      'Formulario: almacén (ID), tipo, motivo, artículo (ID), cantidad y botón "Crear salida".'
    ],
    resultado: 'insumos y equipamiento despachados, listos para la entrega en territorio.',
    gate: 'PECOSA en estado DESPACHADA y solicitud de salida registrada; el nivel Entrega exige PECOSA despachada.',
    errores: 'Crear una salida sin detalle de artículo/cantidad, despachar sin verificar la PECOSA o intentar entregar con la PECOSA en GENERADA.'
  },
  {
    title: 'Entrega',
    when: 'el Suministro o despacho fue realizado',
    rol: 'UGR Municipio confirma la recepción en territorio y registra quién recibe. VIDECI Regional/Departamental valida la entrega y su respaldo.',
    prereq: 'PECOSA despachada y salida registrada en almacén.',
    hacer: [
      'Confirma el nombre y cargo de quien recibe, la fecha y el estado ENTREGADO.',
      'Compara los artículos y cantidades recibidas con la PECOSA despachada.',
      'Adjunta el acta o constancia de recepción y la evidencia fotográfica cuando corresponda.',
      'Registra observaciones si hay diferencias, faltantes o daños; no cierres el paso sin dejarlas documentadas.'
    ],
    pantallas: [
      'Panel Entrega: tabla ID, quién recibe, estado y fecha de entrega.',
      'Documentos y evidencia del expediente: acta, constancia y fotografías de respaldo.'
    ],
    resultado: 'expediente ENTREGADA con receptor, acta y evidencia registrados.',
    gate: 'entrega registrada con receptor y respaldo documental; cantidades conciliadas con la PECOSA.',
    errores: 'Registrar la entrega sin receptor o sin acta, no contrastar cantidades o dar por recibido algo que sigue en almacén.'
  },
  {
    title: 'Cierre y trazabilidad',
    when: 'la Entrega fue confirmada',
    rol: 'VIDECI Regional o Departamental cierra el expediente. UGR Municipio y Almacén conservan la evidencia y la bitácora para auditoría.',
    prereq: 'Entrega ENTREGADA y todos los niveles del motor aprobados.',
    hacer: [
      'Revisa la bitácora completa: quién aprobó cada nivel, cuándo y con qué observación.',
      'Verifica la cadena completa: checklist, comando, requerimientos, factibilidad, autorización, salida/PECOSA y entrega/acta.',
      'Confirma que no queden niveles pendientes, observaciones abiertas ni documentos faltantes.',
      'Cierra el expediente y conserva la trazabilidad para futuras auditorías o reportes.'
    ],
    pantallas: [
      'Panel Cierre: bitácora del expediente con el historial de niveles y observaciones.',
      'Cabecera: estado global CERRADA y días en estado.',
      'Documentos y evidencia: respaldo final del expediente.'
    ],
    resultado: 'expediente CERRADA con trazabilidad completa y respaldo documental.',
    gate: 'todos los niveles aprobados, entrega confirmada y bitácora sin observaciones pendientes.',
    errores: 'Cerrar con una PECOSA sin despachar, con una entrega sin acta o con un nivel devuelto que no fue corregido.'
  }
]

const manualPages = computed<ManualPagina[]>(() => {
  const pages: ManualPagina[] = [
    {
      kicker: 'Antes de empezar',
      title: 'Cómo funciona la respuesta inmediata',
      lead: `Guía para ${rolUmeeNombre.value}. Este manual explica el flujo real de Respuesta Inmediata (UMEE) y lo que corresponde a cada responsable, usando las pantallas y datos que ya existen en el expediente.`,
      blocks: [
        {
          title: 'Marco normativo',
          items: [
            'Ley N° 602 de Gestión de Riesgos: respuesta oportuna ante eventos adversos y emergencias (fase de Respuesta).',
            'DS N° 2342 (Reglamento de la Ley 602): respaldo documental y procedimental; Art. 63 como sustento de la solicitud y atención.',
            'Normativa operativa VIDECI/SINAGER: coordinación institucional, cadena de aprobación, roles y operación logística (UMEE).'
          ]
        },
        {
          title: 'Qué contiene este expediente',
          items: [
            'Datos del evento RIDA vinculado: código, municipio, departamento, localidades, familias, integrantes y necesidades.',
            'Documentos y evidencia: checklist de instancia 1, repositorio EDAN/RIDA, fotograma y fotografías del EDAN.',
            'Motor de aprobación: 8 niveles con estado, observaciones y bitácora.',
            'Operación logística: comandos, requerimientos, disponibilidad, salidas, PECOSAs y entregas.'
          ]
        },
        {
          title: 'Reglas generales',
          items: [
            'El proceso es secuencial: un nivel habilita al siguiente.',
            'Si falta información, devuelve con una observación clara y concreta (mínimo 10 caracteres).',
            'Antes de aprobar, verifica los gates: checklist, documentos, factibilidad, PECOSA, entrega o acta según el nivel.',
            'Toda la operación logística debe quedar respaldada: salida, despacho, entrega y recepción.',
            `Tu rol: ${rolUmeeNombre.value}. Si un paso no te corresponde, da seguimiento y verifica que el gate se cumpla.`
          ]
        },
        {
          title: 'Cómo usar este manual',
          text: 'Usa Anterior/Siguiente o las flechas laterales del libro. Cada paso indica cuándo inicia, qué debes hacer, dónde se registra, el resultado esperado, el gate de verificación y los errores frecuentes.'
        }
      ]
    },
    {
      kicker: 'Tu rol',
      title: 'Qué te corresponde',
      lead: `Personalizado según tu rol: ${rolUmeeNombre.value}.`,
      blocks: [{ title: 'Acciones y aprobaciones según tu rol', items: umTuyoPorPerfil[perfilUmee.value] }],
      hint: 'Si un paso no te corresponde, da seguimiento y verifica su gate antes de la siguiente aprobación.',
      accent: '#475569',
    },
    {
      kicker: 'Mapa del proceso',
      title: 'Ruta completa en 8 pasos',
      lead: 'La cadena avanza de Validación a Cierre. Cada paso tiene un responsable y un gate que debes verificar antes de aprobar.',
      blocks: [
        {
          title: 'Cadena de gestión',
          items: [
            '1. Validación: checklist de instancia 1 completo y envío al motor.',
            '2. Conformación: comando de incidente registrado y vigente.',
            '3. Requerimiento: informe de necesidades priorizado.',
            '4. Factibilidad: stock real por almacén, lote y vencimiento.',
            '5. Autorización: aprobación de la autoridad competente.',
            '6. Suministro: salida, PECOSA y despacho efectivo.',
            '7. Entrega: recepción en territorio con acta y evidencia.',
            '8. Cierre: bitácora completa y expediente cerrado.'
          ]
        },
        {
          title: 'Estados del expediente',
          kind: 'rule',
          text: 'BORRADOR → ENVIADA → EN_APROBACION → APROBADA → ENTREGADA → CERRADA. Si un nivel se devuelve, el expediente vuelve al paso observado para corregir; RECHAZADA indica que no continuó la cadena.'
        },
        {
          title: 'Qué revisa cada nivel',
          items: [
            'Validación: documentos del checklist y envío al motor.',
            'Conformación: comando de incidente.',
            'Requerimiento: coherencia entre necesidad, prioridad y evento.',
            'Factibilidad: stock disponible y faltantes.',
            'Autorización: sustento completo y decisión de la autoridad.',
            'Suministro: PECOSA despachada y salida registrada.',
            'Entrega: receptor, cantidades y acta/evidencia.',
            'Cierre: bitácora y cadena completa.'
          ]
        }
      ]
    },
    {
      kicker: 'Documentos y evidencia',
      title: 'Respaldo documental del expediente',
      lead: 'El expediente combina el checklist de instancia 1 con los documentos del EDAN y del evento RIDA. Ambos respaldan la atención y la trazabilidad.',
      blocks: [
        {
          title: 'Checklist de instancia 1',
          items: [
            'Cada requisito ya viene definido por la infraestructura; no agregues requisitos por tu cuenta.',
            'Sube un PDF por requisito y confirma que quede marcado como válido.',
            'Revisa fecha, observaciones y tipo de documento antes de enviar a aprobación.',
            'Si un requisito es hito de aprobación, se completa cuando el nivel correspondiente sea aprobado.'
          ]
        },
        {
          title: 'Documentos del EDAN y del RIDA',
          items: [
            'El bloque desplegable muestra los documentos del EDAN (naranja) y del evento RIDA (azul), sin duplicados.',
            'Cada tarjeta indica nombre, origen, tipo, fecha y estado de firma digital.',
            'Usa "Ver documento" para abrirlo y el ícono de descarga para guardarlo.',
            'Estos documentos complementan el checklist, no lo reemplazan.'
          ]
        },
        {
          title: 'Fotograma y evidencia',
          items: [
            'El fotograma organiza las fotografías del EDAN por localidad, sección y grupo.',
            'Úsalo para verificar que la evidencia corresponda al evento y a las localidades atendidas.',
            'La evidencia fotográfica respalda la entrega y el cierre del expediente.'
          ]
        },
        {
          title: 'Control de calidad documental',
          kind: 'rule',
          text: 'Antes de aprobar un nivel, revisa que el documento corresponda al requisito, que la fecha sea coherente y que no existan observaciones abiertas. Un documento observado debe reemplazarse antes de continuar.'
        }
      ]
    }
  ]

  umManualSteps.forEach((step, i) => {
    const blocks: ManualPagina['blocks'] = [
      { title: 'Responsable y rol', kind: 'role', text: step.rol }
    ]
    if (umActoresPaso[i]?.includes(perfilUmee.value)) blocks.push({ title: 'Te corresponde', kind: 'rule', text: 'Tu rol participa en este paso (ejecución o verificación/aprobación): revisa sus acciones y su gate.' })
    if (step.prereq) blocks.push({ title: 'Prerrequisito', kind: 'rule', text: step.prereq })
    blocks.push({ title: 'Qué debes hacer', items: step.hacer })
    blocks.push({ title: 'Dónde se registra', items: step.pantallas })
    blocks.push({ title: 'Resultado esperado', text: step.resultado })
    blocks.push({ title: 'Gate / verificación', kind: 'rule', text: step.gate })
    blocks.push({ title: 'Errores frecuentes', kind: 'example', text: step.errores })

    pages.push({
      kicker: `Paso ${i + 1} de ${umManualSteps.length}`,
      title: step.title,
      lead: `Etapa ${i + 1} de ${umManualSteps.length} del flujo UMEE.`,
      when: step.when,
      stepKey: `paso-${i + 1}`,
      isStepStart: true,
      accent: manualPalette[i % manualPalette.length],
      blocks
    })
  })

  pages.push({
    kicker: 'Cierre',
    title: 'Roles, buenas prácticas y trazabilidad',
    lead: 'Cada acción del flujo tiene un responsable. Si tu rol no aparece en un paso, tu tarea es dar seguimiento y verificar que el gate se cumpla.',
    blocks: [
      {
        title: 'Roles en el flujo UMEE',
        items: [
          'UGR Municipio · Alcalde: crea el expediente, registra el evento, completa el checklist, conforma el comando, sustenta el requerimiento y confirma la entrega.',
          'VIDECI Regional · VIDECI Departamental: revisa, valida y aprueba los niveles del motor; verifica factibilidad, PECOSA y entrega.',
          'Viceministro · DGEA: autorización según el nivel que corresponda y la cadena configurada.',
          'Almacén · Suministro: solicitud de salida, PECOSA, despacho, descuento de stock y respaldo de la operación.'
        ]
      },
      {
        title: 'Antes de aprobar cualquier nivel',
        items: [
          'Lee el nivel actual y la observación del paso anterior.',
          'Verifica el gate del paso en los paneles y en los documentos.',
          'Confirma que las cantidades y fechas coincidan con el evento y la PECOSA.',
          'Si algo no coincide, devuelve con una observación concreta en lugar de cerrar el caso.'
        ]
      },
      {
        title: 'Trazabilidad',
        kind: 'rule',
        text: 'La bitácora conserva quién actuó, cuándo y con qué observación. No borres ni reemplaces respaldos aprobados: si necesitas corregir, registra la nueva versión y deja el historial.'
      }
    ],
    end: true
  })

  return pages
})

function irAlManualUmee() {
  mostrarManualUmee.value = true
}

onMounted(() => {
  if (Number.isFinite(id.value) && id.value > 0) recargarTodo()
})
</script>

<style scoped>
/* Botón Manual: mismo color de acento que el modal del manual UMEE (#C8102E) */
.ahx-btn-manual { background:#C8102E; color:#fff; border:1px solid #C8102E; font-weight:700; }
.ahx-btn-manual:hover { background:#9D0C24; border-color:#9D0C24; color:#fff; }
/* ═══════ vocabulario visual de RidaEventoDetailView (modo ayuda) ═══════ */
.rida-page { display: flex; flex-direction: column; gap: 16px; width: 100%; }

.rida-hero { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); padding: 20px 22px; }
.hero-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px 28px; flex-wrap: wrap; }
.hero-eyebrow { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; color: var(--rida); }
.hero-title { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: var(--gray-800); margin: 4px 0 0; }
.hero-sub { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; color: var(--gray-500); margin-top: 6px; }
.hero-acciones { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hero-chip { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; background: var(--rida-light); color: var(--rida-dark); border: 1px solid #BAE6FD; font-size: 12px; font-weight: 700; font-family: monospace; }
.hero-chip-edan { background: var(--gray-100); color: var(--gray-600); border-color: var(--gray-200); }

.hero-meta { display: flex; flex-wrap: wrap; align-items: stretch; gap: 10px 28px; margin: 14px 0 0; padding: 12px 0 0; border: none; border-top: 1px solid var(--gray-100); }
.hero-meta-item { padding-left: 14px; border-left: 2px solid var(--gray-200); }
.hero-meta-item dt { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--gray-400); }
.hero-meta-item dd { font-size: 13px; font-weight: 600; color: var(--gray-700); margin: 2px 0 0; white-space: nowrap; }

.hero-flujo { margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--gray-200); display: flex; flex-direction: column; gap: 8px; }
.hero-flujo-barra { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.hero-flujo-label { font-size: 12px; font-weight: 800; color: var(--gray-700); text-transform: uppercase; letter-spacing: 0.4px; }

.umee-etapa { font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.umee-etapa.is-ok { background: var(--success-light, #dcfce7); color: var(--success, #15803D); }
.umee-etapa.is-warn { background: var(--warning-light, #fef3c7); color: var(--warning, #b45309); }
.umee-etapa.is-bad { background: var(--danger-light, #fee2e2); color: var(--danger, #b91c1c); }

.rida-alert { padding: 10px 12px; font-size: 12.5px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }
.rida-ok-franja { padding: 10px 12px; font-size: 12.5px; color: #15803D; background: #dcfce7; border-radius: 8px; }
.rida-panel-nota { padding: 12px; text-align: center; font-size: 13px; color: var(--gray-500); }

/* franja de documentos */
.rida-docs-franja { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-lg); box-shadow: var(--shadow-sm); padding: 10px 14px 4px; display: flex; flex-direction: column; gap: 8px; }
.rida-docs-franja-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.rida-docs-franja-titulos h2 { font-size: 15px; font-weight: 800; color: var(--gray-800); margin: 0; }
.rida-count-badge { font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.rida-docs-cargando { padding: 18px; font-size: 13px; color: var(--gray-500); }
.rida-docs-vacia { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 26px 16px; border: 2px dashed var(--gray-200); border-radius: var(--radius-md); background: var(--gray-50); color: var(--gray-400); text-align: center; font-size: 13px; }
.rida-docs-vacia p { margin: 0; }
.rida-docs-vacia-sub { font-size: 11.5px; }
.rida-docs-scroll { display: flex; gap: 10px; overflow-x: auto; padding: 6px 2px 12px; scrollbar-width: thin; }
.rida-doc-card { flex: 0 0 auto; width: 240px; display: flex; flex-direction: column; gap: 5px; padding: 10px 11px; background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); }
.rida-doc-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
.rida-doc-nombre { flex: 1; min-width: 0; font-size: 12px; font-weight: 600; color: var(--gray-800); line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }
.rida-doc-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.rida-doc-meta { font-size: 10.5px; color: var(--gray-500); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rida-doc-origen { flex-shrink: 0; display: inline-flex; padding: 2px 6px; border-radius: 999px; border: 1px solid; font-size: 9px; font-weight: 700; letter-spacing: 0.4px; }
.rida-doc-origen.es-rida { background: #EFF6FF; color: #1D4ED8; border-color: #BFDBFE; }
.rida-docs-franja-actions { display: flex; align-items: center; gap: 8px; }
.rida-doc-actions { display: flex; align-items: center; gap: 6px; margin-top: 4px; padding-top: 6px; border-top: 1px dashed var(--gray-100); }
.rida-doc-btn { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 5px; background: #C81E45; border: 1px solid #C81E45; color: #fff; font-weight: 700; }
.rida-doc-btn:hover { background: #B0193D; border-color: #B0193D; }
.rida-doc-action { width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--gray-200); background: var(--white); color: var(--gray-500); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.rida-doc-action:hover { background: var(--gray-50); color: var(--gray-700); }
.ahx-guide { margin-bottom: .1rem; }

/* tablas y formularios (mismo lenguaje) */
.ahx-panel-body { overflow-x: auto; }
.umee-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 680px; }
.umee-tabla th { text-align: left; padding: 8px 10px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--gray-500); border-bottom: 1px solid var(--gray-200); }
.umee-tabla td { padding: 8px 10px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
.umee-tabla tr.is-pendiente td { color: var(--gray-400); }
.umee-tabla .is-num, .umee-tabla .th-num { text-align: right; }
.umee-doc-ok { color: var(--success, #15803D); font-weight: 600; }
.umee-chip { display: inline-block; font-size: 10px; font-weight: 700; padding: 1px 8px; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); margin-left: 6px; }
.umee-chip.is-ok { background: var(--success-light, #dcfce7); color: var(--success, #15803D); }
.umee-chip.is-turn { background: var(--warning-light, #fef3c7); color: var(--warning, #b45309); }
.umee-chip.is-obs { background: var(--danger-light, #fee2e2); color: var(--danger, #b91c1c); }
.umee-vacio { padding: 14px; text-align: center; font-size: 12.5px; color: var(--gray-500); background: var(--gray-50); border-radius: 8px; }
.umee-meta { font-size: 11px; color: var(--gray-500); }

.umee-form { margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--gray-200); }
.umee-form-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; }
.input-group { display: flex; flex-direction: column; gap: 4px; }
.input-group.grow { flex: 1; min-width: 220px; }
.input-group label { font-size: 11px; font-weight: 700; color: var(--gray-500); }
.input { padding: 7px 10px; border: 1px solid var(--gray-200); border-radius: var(--radius, 8px); font-size: 13px; background: var(--white); color: var(--gray-800); }
.input:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-100, #dbeafe); }
.umee-file { font-size: 11px; max-width: 150px; }

.btn { border: none; border-radius: var(--radius-md, 8px); cursor: pointer; font-weight: 700; padding: 8px 14px; font-size: 12.5px; transition: all 0.15s; }
.btn-primary { background: var(--primary, #2563eb); color: #fff; }
.btn-primary:hover:not(:disabled) { filter: brightness(1.05); }
.btn-ghost { background: transparent; border: 1px solid var(--gray-200); color: var(--gray-600); }
.btn-ghost:hover { color: var(--primary); border-color: var(--primary); }
.btn-sm { padding: 5px 10px; font-size: 11.5px; }
.btn:disabled { opacity: 0.6; cursor: wait; }
.hero-btn { flex-shrink: 0; }

</style>