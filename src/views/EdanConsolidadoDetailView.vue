<template>
  <div class="detail-page edan-theme" v-if="edan">
    <div class="page-header">
      <div>
        <h1 class="page-title">EDAN consolidado #{{ edan.idEdan }}</h1>
        <p class="page-subtitle">{{ nombreTipoEvento || 'Sin tipo de evento' }} - {{ formatDate(verFechaEvento) }}</p>
      </div>
      <div class="page-header-actions">
        <button v-if="puedeDeshacer" class="btn btn-danger" :disabled="deshaciendo" @click="onDeshacer">
          <span v-if="deshaciendo" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
          <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          {{ deshaciendo ? 'Deshaciendo...' : 'Deshacer consolidación' }}
        </button>
        <button type="button" class="btn edan-btn-manual" @click="mostrarManual = true" title="Ver manual del EDAN consolidado">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
          Manual
        </button>
        <button class="btn btn-success" :disabled="pdfGenerando" @click="exportarPdf">
          <div v-if="pdfGenerando" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
          <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>
          {{ pdfGenerando ? 'Generando...' : 'Exportar PDF' }}
        </button>
      </div>
    </div>

    <AprobacionTimeline
      v-if="edan?.idEdan"
      :id-edan="Number(edan.idEdan)"
      :edan-id-departamento="edanDepartamentoId"
      :edan-id-municipio="edanMunicipioId"
    />

    <!-- ═══ Documentos del EDAN (tira horizontal — diseño original de la franja RIDA) ═══ -->
    <section class="edan-docs-franja">
      <div class="edan-docs-franja-head">
        <div class="edan-docs-franja-titulos">
          <h2>Documentación del EDAN para verificación y respaldo</h2>
        </div>
        <div class="edan-docs-head-acc">
          <button v-if="puedeSubir" type="button" class="btn btn-primary btn-sm" @click="abrirSubir">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" style="margin-right:4px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Subir PDF
          </button>
          <span class="edan-count-badge">{{ documentos.length }}</span>
        </div>
      </div>
      <div v-if="cargandoDocumentos" class="edan-docs-cargando">
        <div class="loading-spinner" style="width:24px;height:24px"></div>
        <span>Cargando documentos…</span>
      </div>
      <div v-else-if="!documentos.length" class="edan-docs-vacia">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <p>Este EDAN todavía no tiene documentos en el repositorio.</p>
        <p class="edan-docs-vacia-sub">Aquí aparecerán en un carrusel horizontal.</p>
      </div>
      <div v-else class="edan-docs-scroll">
        <article v-for="doc in documentos" :key="docId(doc)" class="edan-doc-card">
          <div class="edan-doc-top">
            <span class="edan-doc-nombre" :title="docNombre(doc)">{{ docNombre(doc) }}</span>
            <span class="edan-doc-origen es-edan" title="Documento del EDAN">EDAN</span>
          </div>
          <span class="edan-doc-tipo" :title="docTipoNombre(doc)">{{ docTipoNombre(doc) }}</span>
          <div class="edan-doc-row">
            <span v-if="docFecha(doc)" class="edan-doc-meta" :title="docFecha(doc)">{{ docFecha(doc) }}</span>
            <span class="edan-doc-firma" :class="docFirmaBadge(doc).clase" :title="docFirmaBadge(doc).tooltip">
              <svg v-if="docFirmaBadge(doc).clase === 'sig-ok'" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
              <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <em>{{ docFirmaBadge(doc).label }}</em>
            </span>
          </div>
          <div class="edan-doc-acciones">
            <button type="button" class="btn btn-sm btn-primary edan-doc-btn" :disabled="docsAbriendo === docId(doc)" title="Ver documento" @click="verDocumento(doc)">
              <svg v-if="docsAbriendo === docId(doc)" class="edan-spin" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M21 12a9 9 0 11-6.219-8.56"/></svg>
              <svg v-else width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>Ver documento</span>
            </button>
            <div class="edan-doc-iconos">
              <button v-if="docFirmaBadge(doc).clase === 'sig-ok'" class="doc-action btn-firma" title="Ver firmas" @click="verFirmaDocumento(doc)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button class="doc-action btn-descargar" title="Descargar" @click="descargarDocumento(doc)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              </button>
              <button class="doc-action btn-eliminar" title="Eliminar" @click="eliminarDocumento(doc)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
              </button>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- ═══ Fotograma del EDAN (tira de evidencia fotográfica — componente compartido con RIDA) ═══ -->
    <FotogramaEvidencia
      :fotos="fotosFotograma"
      :cargando="isLoading"
      titulo="Fotograma del EDAN para verificación y respaldo"
      subtitulo="Evidencia fotográfica de las localidades consolidadas."
    />

    <div class="detail-layout">
      <div class="detail-main">
        <div class="detail-document">

          <!-- Cabecera gradiente -->
          <div class="doc-header">
            <div class="doc-header-top">
              <div>
                <h2>EDAN MUNICIPAL</h2>
              </div>
              <span class="badge edan-estado-badge" :style="{ color: estadoBadgeColor, borderColor: estadoBadgeColor }">{{ estadoNombre }}</span>
            </div>
            <div class="doc-header-codigo" v-if="codigoEdan && codigoEdan !== 'Sin código'">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              <span>{{ codigoEdan }}</span>
            </div>
            <div class="doc-header-meta">
              <span class="pill">#{{ edan.idEdan }}</span>
              <span v-if="nombreTipoEvento" class="badge-tipo-evento">{{ nombreTipoEvento }}</span>
              <span class="meta-txt">{{ ubicacion }}</span>
            </div>
            <div class="doc-header-stats">
              <span class="doc-stat"><strong>{{ n(edan.totalPoblacionAfectada) }}</strong> Afectados</span>
              <span class="doc-stat"><strong>{{ n(edan.totalFamiliasAfectadas) }}</strong> Familias</span>
              <span class="doc-stat"><strong>{{ n(edan.totalFamiliasDamnificadas) }}</strong> Damnificadas</span>
            </div>
          </div>

          <!-- 01. Datos generales -->
          <div class="doc-section">
            <h3><span class="section-num">01</span> Datos generales</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Código EDAN</label><span>{{ codigoEdan }}</span></div>
              <div class="doc-field"><label>Tipo de evento</label><span>{{ nombreTipoEvento || '-' }}</span></div>
              <div class="doc-field"><label>Departamento</label><span>{{ edan.departamento?.nombre || edan.departamentoNombre || '-' }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ edan.provincia?.nombre || edan.provinciaNombre || '-' }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ edan.municipio?.nombre || edan.municipioNombre || '-' }}</span></div>
              <div class="doc-field"><label>Fecha llenado</label><span>{{ formatDate(edan.fechaLlenado || edan.fecha_llenado) }}</span></div>
              <div class="doc-field"><label>Fecha evento</label><span>{{ formatDate(verFechaEvento) }}</span></div>
              <div class="doc-field"><label>Hora evento</label><span>{{ formatHora(edan.horaEvento || edan.hora_evento) }}</span></div>
              <div class="doc-field"><label>Localidades afectadas</label><span>{{ n(localidades.length) }}</span></div>
            </div>
            <div style="margin-top:12px">
              <AlcaldeAsignatura
                :edan-id="edan.idEdan"
                :id-municipio="Number(edan.idMunicipio ?? edan.id_municipio)"
                :id-usuario-actual="edan.idUsuarioAlcalde"
                :nombre-actual="edan.usuarioAlcalde?.nombre || edan.nombreAlcalde || ''"
                :fono-actual="edan.usuarioAlcalde?.celular || edan.fonoAlcalde || ''"
                @asignado="onAlcaldeAsignado"
              />
            </div>
            <p class="doc-sub" style="margin-top:16px">Localidades incluidas</p>
            <div v-if="localidades.length" class="tabla-localidades">
              <div class="tabla-header">
                <span>Nombre</span><span>Tipo</span><span>Municipio</span>
              </div>
              <div v-for="(l, i) in localidades" :key="'lt-' + i" class="tabla-row">
                <span>{{ etiqueta(l) || 'Localidad ' + inc1(i) }}</span>
                <span>{{ tipoLocalidadNombre(l) }}</span>
                <span>{{ l.municipio?.nombre || edan.municipio?.nombre || '-' }}</span>
              </div>
            </div>
            <p v-else class="sin-registros">Sin localidades registradas.</p>
          </div>

          <!-- 02. Totales población -->
          <div class="doc-section">
            <h3><span class="section-num">02</span> Información total población afectada y damnificada</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Población afectada</label><span>{{ n(edan.totalPoblacionAfectada) }}</span></div>
              <div class="doc-field"><label>Familias afectadas</label><span>{{ n(edan.totalFamiliasAfectadas) }}</span></div>
              <div class="doc-field"><label>Familias damnificadas</label><span>{{ n(edan.totalFamiliasDamnificadas) }}</span></div>
            </div>
          </div>

          <!-- 03. Impacto población -->
          <div class="doc-section" v-if="grupoTieneDatos('poblacion')">
            <h3><span class="section-num">03</span> Impacto en la población</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Fallecidos</label><span class="danger">{{ n(totales.fallecidos) }}</span></div>
              <div class="doc-field"><label>Heridos</label><span>{{ n(totales.heridos) }}</span></div>
              <div class="doc-field"><label>Desaparecidos</label><span class="danger">{{ n(totales.desaparecidos) }}</span></div>
            </div>
            <p class="doc-sub">Necesidades de primera respuesta</p>
            <div class="impact-tags">
              <span v-if="anyPrimeraRespuesta('busqueda')" class="tag">Búsqueda</span>
              <span v-if="anyPrimeraRespuesta('salvamento')" class="tag">Salvamento</span>
              <span v-if="anyPrimeraRespuesta('evacuacion')" class="tag">Evacuación</span>
              <span v-if="!anyPrimeraRespuesta('busqueda') && !anyPrimeraRespuesta('salvamento') && !anyPrimeraRespuesta('evacuacion')" class="tag tag-empty">Ninguna seleccionada</span>
            </div>
            <div v-for="(l, li) in locsPorGrupo.poblacion" :key="'pob-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p v-if="!l.impactoPoblacion?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(imp, i) in l.impactoPoblacion" :key="'imp-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Grupo etario</span><span>{{ imp.rango || imp.grupoEtario || 'Grupo ' + inc1(i) }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Fallecidos</label><span class="danger">{{ n(imp.fallecidos) }}</span></div>
                  <div class="doc-field"><label>Heridos</label><span>{{ n(imp.heridos) }}</span></div>
                  <div class="doc-field"><label>Desaparecidos</label><span>{{ n(imp.desaparecidos) }}</span></div>
                </div>
                <div v-if="imp.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ imp.observaciones }}</span></div>
              </div>
              <template v-if="l.necesidadPrimeraRespuesta">
                <p class="doc-sub">Necesidad de primera respuesta</p>
                <div class="impact-tags">
                  <span v-if="l.necesidadPrimeraRespuesta.busqueda" class="tag">Búsqueda</span>
                  <span v-if="l.necesidadPrimeraRespuesta.salvamento" class="tag">Salvamento</span>
                  <span v-if="l.necesidadPrimeraRespuesta.evacuacion" class="tag">Evacuación</span>
                </div>
                <div v-if="l.necesidadPrimeraRespuesta.observaciones" class="card-row" style="margin-top:8px"><span class="card-label">Observaciones</span><span>{{ l.necesidadPrimeraRespuesta.observaciones }}</span></div>
              </template>
            </div>
          </div>

          <!-- 04. Impacto salud -->
          <div class="doc-section" v-if="grupoTieneDatos('salud')">
            <h3><span class="section-num">04</span> Impacto en la salud</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Establecimientos</label><span>{{ n(totales.salud) }}</span></div>
              <div class="doc-field"><label>Médicos afectados</label><span>{{ n(totales.medicos) }}</span></div>
              <div class="doc-field"><label>Enfermeras afectadas</label><span>{{ n(totales.enfermeras) }}</span></div>
              <div class="doc-field"><label>Otros afectados</label><span>{{ n(totales.saludOtros) }}</span></div>
            </div>
            <div v-for="(l, li) in locsPorGrupo.salud" :key="'sal-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p class="doc-sub">Establecimientos de salud ({{ l.establecimientosSalud?.length || 0 }})</p>
              <p v-if="!l.establecimientosSalud?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(s, i) in l.establecimientosSalud" :key="'salud-' + i" class="detail-card">
                <div class="card-header"><span>Establecimiento {{ inc1(i) }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Nombre</label><span>{{ s.nombreEstablecimiento || '-' }}</span></div>
                  <div class="doc-field"><label>Comunidad</label><span>{{ s.comunidad || '-' }}</span></div>
                  <div class="doc-field"><label>Nivel</label><span>{{ s.nivelAtencion || '-' }}</span></div>
                  <div class="doc-field"><label>Médicos</label><span>{{ n(s.medicosAfectados) }}</span></div>
                  <div class="doc-field"><label>Enfermeras</label><span>{{ n(s.enfermerasAfectados ?? s.enfermerasAfectadas) }}</span></div>
                  <div class="doc-field"><label>Otros</label><span>{{ n(s.otrosAfectados) }}</span></div>
                </div>
                <div class="impact-tags" style="margin-top:6px">
                  <span v-if="s.danoParcial" class="tag">Daño parcial</span>
                  <span v-if="s.danoTotal" class="tag tag-danger">Daño total</span>
                </div>
                <div v-if="s.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades inmediatas</span><span>{{ s.necesidadesInmediatas }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'establecimientosSalud', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'establecimientosSalud', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'establecimientosSalud', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
              <template v-if="aplicaNecesidadesSalud && l.necesidadSalud">
                <p class="doc-sub">Necesidades en salud</p>
                <div class="impact-tags">
                  <span v-if="l.necesidadSalud.botiquines" class="tag">Botiquín</span>
                </div>
                <div v-if="l.necesidadSalud.numeroPersonas > 0" class="card-row" style="margin-top:8px"><span class="card-label">Personas (atención inmediata)</span><span>{{ n(l.necesidadSalud.numeroPersonas) }}</span></div>
                <div v-if="l.necesidadSalud.otrasNecesidades" class="card-row"><span class="card-label">Otras necesidades</span><span>{{ l.necesidadSalud.otrasNecesidades }}</span></div>
                <div v-if="l.necesidadSalud.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ l.necesidadSalud.observaciones }}</span></div>
              </template>
            </div>
          </div>

          <!-- 05. Impacto infraestructuras -->
          <div class="doc-section" v-if="grupoTieneDatos('infraestructura')">
            <h3><span class="section-num">05</span> Impacto en infraestructuras</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Vías y puentes</label><span>{{ n(totales.vias) }}</span></div>
              <div class="doc-field"><label>Km dañados</label><span>{{ formatoKm(totales.kmDanio) }}</span></div>
              <div class="doc-field"><label>Infraestructura pública</label><span>{{ n(totales.infraPublica) }}</span></div>
            </div>
            <div v-for="(l, li) in locsPorGrupo.infraestructura" :key="'inf-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p class="doc-sub">Vías y puentes ({{ l.danosViales?.length || 0 }})</p>
              <p v-if="!l.danosViales?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(d, i) in l.danosViales" :key="'vial-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Vía</span><span>{{ d.viaPuente || d.tipo || '-' }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Tramo</label><span>{{ d.tramo || '-' }}</span></div>
                  <div class="doc-field"><label>Km dañados</label><span>{{ formatoKm(d.kmDanio) }}</span></div>
                </div>
                <div class="impact-tags" style="margin-top:6px">
                  <span v-if="d.danoParcial" class="tag">Parcial</span>
                  <span v-if="d.danoTotal" class="tag tag-danger">Total</span>
                </div>
                <div v-if="d.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades</span><span>{{ d.necesidadesInmediatas }}</span></div>
                <div v-if="d.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ d.observaciones }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'danosViales', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosViales', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosViales', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
              <p class="doc-sub">Infraestructura pública ({{ l.danosInfraPublica?.length || 0 }})</p>
              <p v-if="!l.danosInfraPublica?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(d, i) in l.danosInfraPublica" :key="'infra-' + i" class="detail-card">
                <div class="doc-grid">
                  <div class="doc-field"><label>Comunidad</label><span>{{ d.comunidad || '-' }}</span></div>
                  <div class="doc-field"><label>Tipo</label><span>{{ d.tipoEstructura || '-' }}</span></div>
                </div>
                <div class="impact-tags" style="margin-top:6px">
                  <span v-if="d.danoParcial" class="tag">Parcial</span>
                  <span v-if="d.danoTotal" class="tag tag-danger">Total</span>
                </div>
                <div v-if="d.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ d.observaciones }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'danosInfraPublica', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosInfraPublica', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosInfraPublica', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
            </div>
          </div>

          <!-- 06. Impacto servicios básicos -->
          <div class="doc-section" v-if="grupoTieneDatos('servicios')">
            <h3><span class="section-num">06</span> Impacto en servicios básicos</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Servicios con datos</label><span>{{ n(totales.servicios) }}</span></div>
            </div>
            <div v-for="(l, li) in locsPorGrupo.servicios" :key="'serv-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <template v-if="Array.isArray(l.serviciosBasicos) && l.serviciosBasicos.length">
                <div v-for="(s, i) in l.serviciosBasicos" :key="'srv-' + i" class="detail-card">
                  <div class="card-row"><span class="card-label">Servicio</span><span>{{ s.etiqueta || s.tipo || '-' }}</span></div>
                  <div class="impact-tags">
                    <span v-if="s.danoParcial" class="tag">Parcial</span>
                    <span v-if="s.danoTotal" class="tag tag-danger">Total</span>
                  </div>
                  <div v-if="s.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades</span><span>{{ s.necesidadesInmediatas }}</span></div>
                  <div v-if="s.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ s.observaciones }}</span></div>
                </div>
              </template>
              <template v-else-if="l.serviciosBasicos">
                <div class="impact-tags">
                  <span v-if="l.serviciosBasicos.luzElectrica" class="tag">Luz</span>
                  <span v-if="l.serviciosBasicos.aguaPotable" class="tag">Agua</span>
                  <span v-if="l.serviciosBasicos.alcantarillado" class="tag">Alcantarillado</span>
                  <span v-if="l.serviciosBasicos.gasDomiciliario" class="tag">Gas</span>
                  <span v-if="l.serviciosBasicos.telecomunicaciones" class="tag">Telecomunicaciones</span>
                </div>
              </template>
              <p v-else class="sin-registros">Sin registros.</p>
            </div>
          </div>

          <!-- 07. Impacto educación -->
          <div class="doc-section" v-if="grupoTieneDatos('educacion')">
            <h3><span class="section-num">07</span> Impacto en educación</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Unidades educativas</label><span>{{ n(totales.educacion) }}</span></div>
              <div class="doc-field"><label>Estudiantes</label><span>{{ n(totales.estudiantes) }}</span></div>
              <div class="doc-field"><label>Profesores</label><span>{{ n(totales.profesores) }}</span></div>
              <div class="doc-field"><label>Administrativos</label><span>{{ n(totales.administrativos) }}</span></div>
            </div>
            <div v-for="(l, li) in locsPorGrupo.educacion" :key="'edu-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p v-if="!l.unidadesEducativas?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(u, i) in l.unidadesEducativas" :key="'ed-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Unidad</span><span>{{ u.nombreEstablecimiento || '-' }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Comunidad</label><span>{{ u.comunidad || '-' }}</span></div>
                  <div class="doc-field"><label>Estudiantes</label><span>{{ n(u.estudiantes) }}</span></div>
                  <div class="doc-field"><label>Profesores</label><span>{{ n(u.profesores) }}</span></div>
                  <div class="doc-field"><label>Administrativos</label><span>{{ n(u.administrativos) }}</span></div>
                </div>
                <div class="impact-tags" style="margin-top:6px">
                  <span v-if="u.danoParcial" class="tag">Daño parcial</span>
                  <span v-if="u.danoTotal" class="tag tag-danger">Daño total</span>
                  <span v-if="u.suspensionClases" class="tag">Suspensión de clases</span>
                  <span v-if="u.perdidaMaterial" class="tag">Pérdida de material</span>
                  <span v-if="u.funcionaAlbergue" class="tag">Funciona como albergue</span>
                </div>
                <div v-if="u.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ u.observaciones }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'unidadesEducativas', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'unidadesEducativas', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'unidadesEducativas', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
            </div>
          </div>

          <!-- 08. Impacto viviendas -->
          <div class="doc-section" v-if="grupoTieneDatos('vivienda')">
            <h3><span class="section-num">08</span> Impacto en viviendas</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Viviendas dañadas parcial</label><span>{{ n(totales.vivParcial) }}</span></div>
              <div class="doc-field"><label>Viviendas dañadas total</label><span class="danger">{{ n(totales.vivTotal) }}</span></div>
            </div>
            <div v-for="(l, li) in locsPorGrupo.vivienda" :key="'viv-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p v-if="!l.danosVivienda?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(v, i) in l.danosVivienda" :key="'vivi-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Comunidad</span><span>{{ v.comunidad || '-' }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Daño parcial</label><span>{{ n(v.danoParcial) }} viviendas</span></div>
                  <div class="doc-field"><label>Daño total</label><span class="danger">{{ n(v.danoTotal) }} viviendas</span></div>
                </div>
                <div v-if="v.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades</span><span>{{ v.necesidadesInmediatas }}</span></div>
                <div v-if="v.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ v.observaciones }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'danosVivienda', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosVivienda', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosVivienda', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
            </div>
          </div>

          <!-- 09. Impacto agropecuario -->
          <div class="doc-section" v-if="grupoTieneDatos('agropecuario')">
            <h3><span class="section-num">09</span> Impacto agropecuario</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Cultivos dañados</label><span>{{ n(totales.cultivos) }}</span></div>
              <div class="doc-field"><label>Animales afectados</label><span>{{ n(totales.animalesAfectados) }}</span></div>
              <div class="doc-field"><label>Animales muertos</label><span class="danger">{{ n(totales.animalesMuertos) }}</span></div>
              <div class="doc-field"><label>Infraestructura productiva</label><span>{{ n(totales.infraProductiva) }}</span></div>
            </div>
            <div v-for="(l, li) in locsPorGrupo.agropecuario" :key="'agr-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p class="doc-sub">Daños en agricultura</p>
              <p v-if="!l.danosAgricultura?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(a, i) in l.danosAgricultura" :key="'agri-' + i" class="detail-card">
                <div class="doc-grid">
                  <div class="doc-field"><label>Cultivo</label><span>{{ a.tipoCultivo || '-' }}</span></div>
                  <div class="doc-field"><label>Has afectadas</label><span>{{ n(a.hectareasAfectadas) }}</span></div>
                  <div class="doc-field"><label>Has perdidas</label><span class="danger">{{ n(a.hectareasPerdidas) }}</span></div>
                </div>
                <div v-if="a.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades</span><span>{{ a.necesidadesInmediatas }}</span></div>
                <div v-if="a.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ a.observaciones }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'danosAgricultura', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosAgricultura', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosAgricultura', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
              <p class="doc-sub">Daños pecuarios</p>
              <p v-if="!l.danosPecuarios?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(p, i) in l.danosPecuarios" :key="'pec-' + i" class="detail-card">
                <div class="doc-grid">
                  <div class="doc-field"><label>Especie</label><span>{{ p.especie || '-' }}</span></div>
                  <div class="doc-field"><label>Raza</label><span>{{ p.raza || '-' }}</span></div>
                  <div class="doc-field"><label>Afectados</label><span>{{ n(p.animalesAfectados) }}</span></div>
                  <div class="doc-field"><label>Muertos</label><span class="danger">{{ n(p.animalesMuertos) }}</span></div>
                </div>
                <div v-if="p.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades</span><span>{{ p.necesidadesInmediatas }}</span></div>
                <div v-if="p.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ p.observaciones }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'danosPecuarios', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosPecuarios', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosPecuarios', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
              <p class="doc-sub">Infraestructura productiva</p>
              <p v-if="!l.infraProductiva?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(ip, i) in l.infraProductiva" :key="'iprod-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Tipo</span><span>{{ ip.tipo || '-' }}</span></div>
                <div class="impact-tags">
                  <span v-if="ip.danoParcial" class="tag">Parcial</span>
                  <span v-if="ip.danoTotal" class="tag tag-danger">Total</span>
                </div>
                <div v-if="ip.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ ip.observaciones }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'infraProductiva', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'infraProductiva', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'infraProductiva', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
            </div>
          </div>

          <!-- 10. Impacto protección -->
          <div class="doc-section" v-if="grupoTieneDatos('proteccion')">
            <h3><span class="section-num">10</span> Impacto en protección</h3>
            <div v-for="(l, li) in locsPorGrupo.proteccion" :key="'prot-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p v-if="!gruposFiltrados(l).length" class="sin-registros">Sin registros.</p>
              <div v-for="(g, i) in gruposFiltrados(l)" :key="'pro-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Grupo</span><span>{{ g.grupo || g.nombreGrupo || g.grupoVulnerable || 'Grupo ' + inc1(i) }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Mujeres</label><span>{{ n(g.mujeres) }}</span></div>
                  <div class="doc-field"><label>Hombres</label><span>{{ n(g.hombres) }}</span></div>
                  <div class="doc-field"><label>Total</label><span>{{ n(g.total) }}</span></div>
                </div>
                <div class="impact-tags" style="margin-top:6px">
                  <span v-if="g.apoyoPsicologico" class="tag">Apoyo psicológico</span>
                  <span v-if="g.reposicionDocumentos" class="tag">Reposición de documentos</span>
                </div>
                <div v-if="g.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ g.observaciones }}</span></div>
              </div>
            </div>
          </div>

          <!-- 11. Necesidades humanitarias -->
          <div class="doc-section" v-if="grupoTieneDatos('necesidades')">
            <h3><span class="section-num">11</span> Necesidades humanitarias</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Localidades</label><span>{{ n(totales.huLocalidades) }}</span></div>
              <div class="doc-field"><label>Con alimentos</label><span>{{ n(totales.huAlimentos) }}</span></div>
              <div class="doc-field"><label>Con refugio/vivienda</label><span>{{ n(totales.huRefugio) }}</span></div>
              <div class="doc-field"><label>Con ropa de cama</label><span>{{ n(totales.huRopaCama) }}</span></div>
              <div class="doc-field"><label>Almacenamiento agua</label><span>{{ n(totales.huAgua) }}</span></div>
              <div class="doc-field"><label>Baños</label><span>{{ n(totales.huBanos) }}</span></div>
            </div>
            <div v-for="(l, li) in locsPorGrupo.necesidades" :key="'hu-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <div v-if="l.necesidadHumanitaria" class="detail-card">
                <div class="impact-tags">
                  <span v-if="l.necesidadHumanitaria.alimentos" class="tag">Alimentos</span>
                  <span v-if="l.necesidadHumanitaria.refugioVivienda" class="tag">Refugio / vivienda</span>
                  <span v-if="l.necesidadHumanitaria.ropaCama" class="tag">Ropa de cama</span>
                  <span v-if="l.necesidadHumanitaria.articulosHigiene" class="tag">Artículos de higiene</span>
                  <span v-if="l.necesidadHumanitaria.articulosCocina" class="tag">Artículos de cocina</span>
                  <span v-if="l.necesidadHumanitaria.prendasVestir" class="tag">Prendas de vestir</span>
                  <span v-if="l.necesidadHumanitaria.herramientas" class="tag">Herramientas</span>
                  <span v-if="l.necesidadHumanitaria.almacenamientoAgua" class="tag">Almacenamiento de agua</span>
                  <span v-if="l.necesidadHumanitaria.banos" class="tag">Baños</span>
                </div>
                <template v-for="obs in huObservaciones(l)" :key="obs.label">
                  <div class="card-row" style="margin-top:8px"><span class="card-label">Obs · {{ obs.label }}</span><span>{{ obs.value }}</span></div>
                </template>
              </div>
              <p v-else class="sin-registros">Sin registros.</p>
            </div>
          </div>

          <!-- 13. Responsable -->
          <div class="doc-section">
            <h3><span class="section-num">13</span> Responsable</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Nombre</label><span>{{ ugrNombre }}</span></div>
              <div class="doc-field"><label>Cargo</label><span>{{ ugrCargo }}</span></div>
              <div class="doc-field"><label>Fono</label><span>{{ ugrFono }}</span></div>
              <div class="doc-field"><label>Correo</label><span>{{ ugrCorreo }}</span></div>
              <div class="doc-field"><label>Carnet</label><span>{{ ugrCarnet }}</span></div>
              <div class="doc-field"><label>Departamento</label><span>{{ edan.departamento?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ edan.provincia?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ edan.municipio?.nombre || '-' }}</span></div>
            </div>
          </div>

          <!-- Declaración jurada -->
          <div class="decl-banner">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0; margin-top:1px"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
            <div>
              Declaración jurada: La información presentada en este formulario EDAN tiene
              carácter de declaración jurada. La información proporcionada debe ser correcta
              y será verificada por las autoridades correspondientes.
            </div>
          </div>

        </div>
      </div>

      <!-- Sidebar -->
      <div class="detail-sidebar">
        <!-- EDANs del lugar -->
        <div class="panel">
          <div class="panel-header" @click="localidadesExpanded = !localidadesExpanded">
            <span class="panel-icon-box">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            </span>
            <span class="panel-title">EDANs del lugar ({{ localidades.length }})</span>
            <svg class="chevron" width="18" height="18" :style="{ transform: localidadesExpanded ? 'rotate(180deg)' : '' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
          <template v-if="localidadesExpanded">
            <p v-if="!localidades.length" class="sin-registros">Sin localidades registradas.</p>
            <div v-for="(l, i) in localidades" :key="'loc-' + i" class="localidad-row" @click="irALocalidad(l)" style="cursor:pointer">
              <span class="localidad-dot" :style="{ background: localidadEstadoColor(localidadEstado(l)) }"></span>
              <div class="localidad-info">
                <span class="localidad-nombre">{{ etiqueta(l) || 'Localidad ' + inc1(i) }}</span>
                <span class="localidad-estado" :style="{ color: localidadEstadoColor(localidadEstado(l)) }">{{ localidadEstado(l) }}</span>
              </div>
              <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- Visor fullscreen de fotos -->
    <div v-if="activa !== null && activaFoto" class="visor" @click.self="cerrarVisor">
      <span class="visor-chip">Respaldo · {{ seccionLabelRel(activa.section) }}</span>
      <button class="visor-close" @click="cerrarVisor" aria-label="Cerrar">&times;</button>
      <button v-if="activaFotos.length > 1" class="visor-nav visor-prev" @click="prevFoto" aria-label="Anterior">&#8249;</button>
      <img :src="activaFoto.url" :alt="'Foto ' + (activa.pIdx + 1)" />
      <button v-if="activaFotos.length > 1" class="visor-nav visor-next" @click="nextFoto" aria-label="Siguiente">&#8250;</button>
      <div v-if="activaFoto.lat || activaFoto.lon" class="visor-coords">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
        {{ fmtCoord(activaFoto.lat) }}, {{ fmtCoord(activaFoto.lon) }}
        <span v-if="activaFoto.precision > 0"> ±{{ Math.round(activaFoto.precision) }}m</span>
      </div>
      <span v-if="activaFotos.length > 1" class="visor-count">{{ activa.pIdx + 1 }} / {{ activaFotos.length }}</span>
    </div>

    <!-- Modal subir documento -->
    <div v-if="modalSubir" class="modal-overlay" @click.self="cerrarSubir">
      <div class="modal">
        <div class="modal-header">
          <h3>Subir documento al EDAN</h3>
          <button class="btn-close" @click="cerrarSubir" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-body">
          <div class="input-group">
            <label class="required">Archivo (PDF)</label>
            <input type="file" class="form-input" accept=".pdf,application/pdf" ref="fileInput" @change="onFileChange" required />
          </div>
          <div class="input-group">
            <label class="required">Nombre del documento</label>
            <input v-model="uploadForm.nombre" type="text" class="form-input" placeholder="Ej. Acta de consolidación" required />
          </div>
          <div class="input-group">
            <label class="required">Tipo de documento</label>
            <select v-model="uploadForm.idTipo" class="form-input" required>
              <option value="">Seleccionar tipo</option>
              <option v-for="t in tipos" :key="tVal(t)" :value="tVal(t)">{{ tLabel(t) }}</option>
            </select>
          </div>
          <div class="input-group">
            <label class="required">Fecha</label>
            <input v-model="uploadForm.fecha" type="date" class="form-input" required />
          </div>
          <div class="input-group">
            <label class="required">Observaciones</label>
            <textarea v-model="uploadForm.observaciones" class="form-input form-input-italic" rows="2" placeholder="Ej. Documento firmado por el responsable municipal, contiene el acta de consolidación del EDAN..." required></textarea>
          </div>
          <p v-if="uploadError" class="upload-error">{{ uploadError }}</p>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="cerrarSubir">Cancelar</button>
          <button class="btn btn-primary" :disabled="!uploadFile || !uploadForm.nombre || !uploadForm.idTipo || !uploadForm.fecha || !uploadForm.observaciones || validando" @click="validarAntesDeSubir">
            <span v-if="validando" class="loading-spinner" style="width:14px;height:14px;border-width:2px; margin-right:6px"></span>
            {{ validando ? 'Validando firma...' : 'Subir' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal validación de firma antes de subir -->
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
          <button type="button" class="btn btn-secondary" @click="cerrarValidacion" :disabled="subiendo">Cancelar</button>
          <button type="button" class="btn" :class="validacion?.tipo === 'con' ? 'btn-success' : 'btn-primary'" :disabled="subiendo" @click="subirDocumento">
            <span v-if="subiendo" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ subiendo ? 'Subiendo...' : (validacion?.tipo === 'error' ? 'Subir de todos modos' : 'Subir') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal confirmación eliminar documento -->
    <div v-if="eliminar.open" class="modal-overlay" @click.self="eliminar.open = false">
      <div class="confirm-modal">
        <div class="confirm-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
        </div>
        <h3 class="confirm-title">¿Eliminar documento?</h3>
        <p class="confirm-text">Se eliminará <strong>{{ eliminar.nombre }}</strong>.</p>
        <p class="confirm-subtext">El archivo se eliminará permanentemente. Esta acción no se puede deshacer.</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-secondary" @click="eliminar.open = false">Cancelar</button>
          <button type="button" class="btn btn-danger" :disabled="eliminandoDoc" @click="confirmarEliminarDocumento">
            <span v-if="eliminandoDoc" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ eliminandoDoc ? 'Eliminando...' : 'Eliminar' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ═══════ Visor PDF de documentos del repositorio (compartido con RIDA) ═══════ -->
    <RidaPdfVerModal
      :show="pdfVerVisible"
      :url="pdfVerUrl"
      :nombre="pdfVerNombre"
      origen="edan"
      :tipo="pdfVerDoc ? docTipoNombre(pdfVerDoc) : ''"
      :meta="pdfVerDoc ? docFecha(pdfVerDoc) : ''"
      :firma="pdfVerDoc ? docFirmaBadge(pdfVerDoc) : null"
      @close="cerrarPdfVer"
      @ver-firma="pdfVerDoc && verFirmaDocumento(pdfVerDoc)"
    />

    <!-- Modal información de la firma digital -->
    <div v-if="firmaDocInfo" class="modal-overlay" @click.self="firmaDocInfo = null">
      <div class="modal-firma">
        <div class="modal-firma-header">
          <h3>Información de la firma digital</h3>
          <button class="modal-close" @click="firmaDocInfo = null" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-firma-body">
          <p class="firma-doc-name">{{ firmaDocNombre }}</p>
          <div class="firma-resumen">
            <span class="firma-chip" :class="firmaDocOk ? 'ok' : 'bad'">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path v-if="firmaDocOk" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path v-if="firmaDocOk" d="m9 12 2 2 4-4"/><circle v-if="!firmaDocOk" cx="12" cy="12" r="10"/><line v-if="!firmaDocOk" x1="12" y1="8" x2="12" y2="12"/><line v-if="!firmaDocOk" x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {{ firmaDocOk ? 'Firma válida' : 'Revisar firma' }}
            </span>
            <span class="firma-meta">Firmas detectadas: {{ firmaDocCantidad }}</span>
            <span v-if="firmaDocFechaValidacion" class="firma-meta">Validado: {{ firmaDocFechaValidacion }}</span>
          </div>
          <p v-if="firmaDocMensaje" class="firma-mensaje">{{ firmaDocMensaje }}</p>
          <div v-if="firmaDocHash" class="firma-hash">
            <span class="fl">Hash del documento</span>
            <code>{{ firmaDocHash }}</code>
          </div>

          <div v-if="!firmaDocDetalle.length" class="firma-sin-firmas">No hay información detallada de firmas registrada.</div>
          <div v-for="(f, i) in firmaDocDetalle" :key="i" class="firma-card">
            <div class="firma-card-head">
              <span class="firma-idx">Firma {{ i + 1 }}</span>
              <span class="firma-estado" :class="firmaDocValida(f) ? 'ok' : 'bad'">{{ firmaDocValida(f) ? 'Válida' : 'Rechazada' }}</span>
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
              <span :class="checkFirmaClase(f.noModificado)">No modificado</span>
              <span :class="checkFirmaClase(f.cadenaConfianza)">Cadena de confianza</span>
              <span :class="checkFirmaClase(f.firmadoDuranteVigencia)">Firmado en vigencia</span>
              <span :class="checkFirmaClase(f.timeStamp)">Sello de tiempo</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal aviso: PDFs pendientes antes de deshacer -->
    <div v-if="deshacerAviso" class="modal-overlay" @click.self="deshacerAviso = false">
      <div class="confirm-modal">
        <div class="confirm-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        </div>
        <h3 class="confirm-title">Primero elimina los PDFs</h3>
        <p class="confirm-text">Este EDAN tiene <strong>{{ documentos.length }} documento(s) vinculado(s)</strong>.</p>
        <p class="confirm-subtext">Para deshacer la consolidación debes eliminar primero los documentos PDF desde el panel "Documentos vinculados" (botón de papelera).</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-primary" @click="deshacerAviso = false">Entendido</button>
        </div>
      </div>
    </div>

    <!-- Modal confirmar deshacer consolidación -->
    <div v-if="deshacerConfirm" class="modal-overlay" @click.self="deshacerConfirm = false">
      <div class="confirm-modal">
        <div class="confirm-icon">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
        </div>
        <h3 class="confirm-title">¿Deshacer consolidación?</h3>
        <p class="confirm-text">Se eliminará el EDAN consolidado <strong>#{{ edan.idEdan }}</strong>.</p>
        <p class="confirm-subtext">Las {{ localidades.length }} localidades volverán a quedar disponibles para re-consolidarse. Esta acción no se puede deshacer.</p>
        <div class="confirm-actions">
          <button type="button" class="btn btn-secondary" @click="deshacerConfirm = false">Cancelar</button>
          <button type="button" class="btn btn-danger" :disabled="deshaciendo" @click="confirmarDeshacer">
            <span v-if="deshaciendo" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
            {{ deshaciendo ? 'Deshaciendo...' : 'Deshacer consolidación' }}
          </button>
        </div>
      </div>
    </div>

    <EdanPdfPreview
      :visible="showPdfModal"
      :html="pdfHtml"
      :nombre-archivo="pdfNombre"
      :modo-prueba="pdfModoPrueba"
      @cerrar="cerrarPdf"
      @modo-prueba-cambio="cambiarModoPrueba"
    />

  </div>
  <div v-else-if="isLoading" class="loading-page">
    <div class="loading-spinner" style="width:40px;height:40px"></div>
  </div>
  <div v-else class="empty-page">
    <p>{{ loadError || 'EDAN no encontrado' }}</p>
  </div>

  <!-- Manual del EDAN consolidado (modal libro estándar) -->
  <ManualModal
    v-model="mostrarManual"
    :pages="manualPages"
    sistema="Consolidado, firmas y aprobaciones"
    :perfil="manualPerfil"
    badge="MUNICIPAL"
    portada-sub="Guía del documento oficial y su cadena de aprobación"
    accent="#0891B2"
    anchor-id="edan-consol-manual"
    titulo="Manual del EDAN consolidado"
    titulo-line1="Manual del EDAN"
    titulo-line2="consolidado"
  />
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { edanV2Service } from '../api/edanV2'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { repositorioService, parseResultadoFirma, soloEdan } from '../api/repositorio'
import { firmaDigitalService } from '../api/firmaDigital'
import { formatearFechaFirma } from '../api/firmaDigital'
import { downloadUrl } from '../api/config'
import { useEstadosEdan } from '../composables/useEstadosEdan'
import { GRUPO_LIST, gruposActivosDeDocumento, normalizarLocalidadDocumento } from '../utils/edanGrupos'
import { toCamelCase } from '../utils/camelCase'
import { parseFechaLocal } from '../utils/fechas'
import { generarHtmlFormularioEdan } from '../services/edanFormularioHtml'
import { catalogosService } from '../api/catalogos'
import AlcaldeAsignatura from '../components/AlcaldeAsignatura.vue'
import EdanPdfPreview from '../components/edan/EdanPdfPreview.vue'
import AprobacionTimeline from '../components/edan/AprobacionTimeline.vue'
import ManualModal from '../components/rida/ManualModal.vue'
import type { ManualPagina } from '../types/manual'
import RidaPdfVerModal from '../components/rida/RidaPdfVerModal.vue'
import FotogramaEvidencia from '../components/fotograma/FotogramaEvidencia.vue'
import type { FotoEvidencia } from '../components/fotograma/FotogramaEvidencia.vue'
import { listarFotos, urlDescargaFoto, descargarFotoBlob } from '../api/fotosEdan'
import { referenciaFoto, filtrarFotosDeItem, coordsDeFoto } from '../utils/fotoItems'

interface PhotoEntry {
  url: string
  lat: number
  lon: number
  precision: number
}

interface VisorState {
  loc: any
  section: string
  index: number
  pIdx: number
}

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const puedeSubir = computed(() => [5, 6, 7, 8, 9].includes(auth.idRol ?? -1))

/* ═══════ MANUAL DEL EDAN CONSOLIDADO (modal libro) ═══════ */

const mostrarManual = ref(false)

const manualPerfil = computed(() => {
  const from = String(auth.rol ?? '').trim()
  if (from) return from
  const map: Record<number, string> = {
    1: 'Superadministrador', 2: 'Admin', 4: 'UGR', 5: 'DGR', 6: 'UGR Municipio',
    7: 'Responsable Local', 8: 'Alcalde', 9: 'VIDECI Departamental'
  }
  return map[Number(auth.idRol)] || 'Usuario'
})

type NivelAprob = 'ugr' | 'videci' | 'alcalde' | 'dgr' | 'otros'
const nivelAprob = computed<NivelAprob>(() => {
  const id = Number(auth.idRol)
  if (id === 4 || id === 6) return 'ugr'
  if (id === 1 || id === 2) return 'videci'
  if (id === 8) return 'alcalde'
  if (id === 5) return 'dgr'
  return 'otros'
})

const consolTuyoPorNivel: Record<NivelAprob, string[]> = {
  ugr: [
    'Tu nodo (UGR) es el PRIMERO de la cadena: sin tu aprobación nadie más puede actuar en este consolidado.',
    'Verifica contra los EDAN locales: totales de la sección 02, coherencia damnificados/viviendas, fotograma con coordenadas por impacto.',
    'Devuelve con motivo específico ante cualquier duda: el motivo viaja al nivel que debe corregir y queda visible para todos.',
    'Si el evento se consolidó mal: usa "Deshacer consolidación" (solo con estado "Borrador" y sin PDFs subidos) y vuelve a consolidar.',
    'Cuando exista el PDF firmado, súbelo con "Subir PDF" y confirma que la tarjeta quede marcada "Firmado".'
  ],
  videci: [
    'Tu turno llega SEGUNDO (Superadmin/Admin ejercen VIDECI a nivel nacional): revisa el estándar: tipo de evento correcto, sumas lógicas, secciones obligatorias completas.',
    'En emergencias multi-municipio, compara este consolidado con los de otros municipios antes de aprobar.',
    'No necesitas coincidir por territorio: tu alcance es nacional; tu peso es técnico-normativo.',
    'Devuelve con motivo cuando el documento no sea defendible ante el nivel central: una devolución tuya frena toda la cadena.'
  ],
  alcalde: [
    'Tu aprobación es la validación política del municipio; antes de aprobar, asegúrate de estar ASIGNADO al EDAN (banner "Alcalde" en la sección 01; si aparece "Sin alcalde asignado", asígnate desde ahí).',
    'Pide el flujo completo de firma: "Exportar PDF" → firma digital con Jacobitus (certificado tuyo) → "Subir PDF" del archivo firmado → badge "Firmado".',
    'El PDF firmado y subido es el papel legal del municipio: revísalo antes de aprobar el nodo, no después.',
    'Si no compartes el contenido, devuelve con motivo: aprobar "para que siga el trámite" traslada la responsabilidad a tu firma.'
  ],
  dgr: [
    'Cierras la cadena como nivel departamental (DGR/Gobernación): tu nodo exige coincidencia de departamento con el EDAN.',
    'Verifica coherencia con otras UGR del departamento y que exista el PDF firmado (badge verde "Firmado") en la franja de documentos.',
    'Cuando apruebas, el chip global pasa a "Completado": el consolidado queda habilitado para su uso en RIDA y gestión de ayuda.',
    'Devuelve con motivo si la documentación firmada falta o los números no se sostienen frente a los reportes municipales.'
  ],
  otros: [
    'No tienes nivel en la cadena de este EDAN: los botones Aprobar/Devolver no te aparecerán (verás "Espera: …").',
    'Sí puedes verificar como apoyo: recorrer el documento, abrir la franja de documentos, ver firmas y descargar PDFs, y revisar el fotograma.',
    'Si detectas un problema, repórtalo al nivel en turno con evidencia concreta: sección, "Lugar" (localidad) y foto o documento involucrado.',
    'Los responsables de subir documentos (roles 5-9) suben el PDF firmado y las actas que respaldan la decisión del nivel en turno.'
  ]
}

const manualPages = computed<ManualPagina[]>(() => [
  {
    kicker: 'La pantalla',
    title: 'Qué es el EDAN consolidado y qué contiene',
    lead: 'Aquí los EDAN de las localidades se fundieron en el EDAN Municipal: el documento oficial del municipio para el evento, con código propio y efecto de declaración jurada. Esta pantalla es el tribunal donde se verifica y aprueba en cadena.',
    blocks: [
      {
        title: 'Qué vas a encontrar',
        items: [
          'Motor de aprobaciones (arriba): cadena UGR → VIDECI → Alcalde → DGR con estado, turnos, motivos y quién aprobó.',
          'Franja "Documentación del EDAN": carrusel de PDFs del repositorio (el consolidado, actas, informes) con estado de firma.',
          'Fotograma: evidencia fotográfica de todas las localidades consolidadas, con coordenadas.',
          'Documento completo: cabecera con código y estado, totales y secciones 01-14 detalladas por "Lugar" (localidad de origen).',
          'Sidebar: "EDANs del lugar" para abrir cada EDAN Local que origina los datos.',
          '"Exportar PDF": genera el PDF digital del consolidado para firmarlo; "Deshacer consolidación": solo UGR, solo en estado "Borrador".'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'EDAN consolidado #79 "Inundación", código 070101/2026/003, 3 localidades, 100 afectados, 25 familias. La UGR verifica totales y fotograma y aprueba su nodo; luego VIDECI valida el estándar nacional; el Alcalde firma el PDF y aprueba; DGR cierra la cadena con "Completado".'
      }
    ],
    hint: 'Lo que se apruebe aquí será la base legal de la ayuda del municipio (PECOSAs, kits, declaratorias).',
    accent: '#0891B2'
  },
  {
    kicker: 'Motor',
    title: 'El motor de aprobaciones: cómo leerlo',
    lead: 'Cuatro nodos en cadena. Un nivel NO puede actuar antes de que el anterior apruebe: el orden es fijo UGR → VIDECI → Alcalde → DGR.',
    blocks: [
      {
        title: 'Los 4 niveles y su rol',
        items: [
          'UGR (alcance municipal; roles 4/6): filtro técnico: ¿el consolidado reproduce fielmente los EDAN verificados del lugar?',
          'VIDECI (alcance nacional; lo ejercen Superadmin/Admin, roles 1/2): verificación de estándar y normativa nacional.',
          'Alcalde (municipal; rol 8): validación política del municipio; debe estar ASIGNADO al EDAN.',
          'DGR (departamental; rol 5, también "gobernación"): cierre departamental antes del uso en nivel central.'
        ]
      },
      {
        title: 'Cómo leer cada nodo',
        items: [
          'Palomita verde = aprobado (debajo: quién y cuándo, p. ej. "María Pérez · 12/06 10:24").',
          'Punto pulsante = EN TURNO: le toca a ese nivel actuar.',
          'Triángulo ámbar = OBSERVADO: hay devolución activa; la franja muestra el motivo para todos.',
          'Gris = Pendiente: aún no le toca.',
          'Chip global (derecha): "Espera: VIDECI", "Observado: Alcalde", "Corrección: UGR", "3/4" o "Completado".'
        ]
      },
      {
        title: 'Geografía + rol = turno',
        kind: 'rule',
        text: 'Para que el botón te aparezca deben coincidir DOS cosas: que tu rol esté en el nivel (el servidor manda "rol_aprobador"; si falta, se usa el catálogo: UGR 4/6, VIDECI 1/2, Alcalde 8, DGR 5) Y que tu territorio coincida: UGR y Alcalde deben ser del municipio del EDAN; DGR del departamento; VIDECI es nacional (sin verificación territorial).'
      },
      {
        title: 'Ejemplo de lectura',
        kind: 'example',
        text: 'Chip "Espera: Alcalde", nodo UGR y VIDECI con palomita (quién + fecha), nodo Alcalde pulsando: si eres el Alcalde de ese municipio verás "Aprobar / Devolver"; si eres Alcalde de OTRO municipio, verás la cadena sin botones: tu territorio no coincide.'
      }
    ],
    hint: 'Reaprobar un nivel ya aprobado INVALIDA los niveles siguientes: vuelven a "Pendiente" aunque hubieran aprobado.',
    accent: '#2563EB'
  },
  {
    kicker: 'Decidir',
    title: 'Aprobar o devolver: así se hace',
    blocks: [
      {
        title: 'Con tu turno activo',
        items: [
          '"Aprobar" → modal de confirmación: advierte que los niveles siguientes quedarán invalidados → confirmar.',
          '"Devolver" → el MOTIVO ES OBLIGATORIO: sin texto el sistema no deja enviar ("El motivo es obligatorio para devolver").',
          'El motivo queda visible para toda la cadena (franja ámbar) y en el detalle del nodo.',
          'El servidor manda los errores si algo cambió (otro usuario aprobó antes): lee el mensaje y recarga.'
        ]
      },
      {
        title: 'Ejemplo de buen motivo de devolución',
        kind: 'example',
        text: '"La sección 08 (viviendas) no coincide con el conteo del Lugar 2: el EDAN Local reporta 36 dañadas, el consolidado muestra 45. Verificar origen y reenviar."'
      },
      {
        title: '¿Y si los datos del lugar están mal?',
        kind: 'rule',
        items: [
          'Las correcciones de fondo se trabajan sobre los EDAN Locales (pantalla de localidades del municipio).',
          'Si el consolidado ya no los refleja: la UGR puede "Deshacer consolidación" SOLO si el estado es "Borrador" y no hay PDFs subidos (el sistema avisa "Primero elimina los PDFs").',
          'Con la cadena avanzada, desacer no es opción: coordina devoluciones con motivos hasta que el dato quede correcto.'
        ]
      }
    ],
    accent: '#0F766E'
  },
  {
    kicker: 'Responsabilidad',
    title: 'El sistema muestra; tú verificas',
    lead: 'Punto crítico: este EDAN se aprueba con firma institucional. La plataforma pone TODA la información en pantalla — sumas, detalle por localidad, fotos con coordenadas — pero NO juzga: esa parte recae en ti.',
    blocks: [
      {
        title: 'Lo que esto significa',
        kind: 'rule',
        items: [
          'Tu "Aprobar" declara que VERIFICASTE la información y la encuentras verdadera, coherente y completa.',
          'Un error que atraviesa los 4 niveles deja de ser del que llenó el EDAN Local: pasa a ser responsabilidad de cada nivel que aprobó sin verificar.',
          'El consolidado alimenta decisiones reales: ayuda humanitaria, PECOSAs y declaratorias de emergencia. Los números que firmas se convierten en compromisos.',
          'Ante la duda, DEVOLVER siempre es la opción segura: una devolución se corrige; una aprobación equivocada contamina toda la gestión.'
        ]
      },
      {
        title: 'Ejemplo real típico',
        kind: 'example',
        text: 'El consolidado muestra 220 damnificados, pero la sección 08 suma 18 viviendas con daño total. Un aprobador atento nota la contradicción (≈ más de 12 damnificados por vivienda destruida) y devuelve con motivo. Quien aprueba sin comparar… compromete al municipio ante VIDECI con un dato insostenible.'
      },
      {
        title: 'Tu kit de verificación rápida',
        items: [
          'Sección 02 vs secciones de impacto: las sumas deben sostenerse entre sí.',
          'Fotograma: toda foto debe tener coordenadas y corresponder al "Lugar" declarado.',
          'Franja de documentos: actas y certificados respaldan lo numérico.',
          'EDANs del lugar (sidebar): abre el local de donde viene el dato sospechoso.'
        ]
      }
    ],
    hint: 'Cada aprobación registra tu usuario y la fecha/hora en el nodo: la trazabilidad es completa y permanente.',
    accent: '#B91C1C'
  },
  {
    kicker: 'Firma',
    title: 'Del PDF digital a la firma: la ruta completa',
    lead: 'El documento legal del municipio se produce en 4 pasos: se genera, se firma, se sube y se marca.',
    blocks: [
      {
        title: '1) Exportar el PDF',
        items: [
          '"Exportar PDF" abre la vista previa del formulario EDAN con TODAS las secciones del consolidado.',
          'Casilla "Mostrar solo secciones con datos": OFF (por defecto) = documento oficial con todas las secciones; ON = PDF compacto que omite secciones sin datos (no usar para firmar).',
          '"Descargar PDF" guarda el archivo: nómbralo con el código, p. ej. "EDAN_070101-2026-003.pdf".'
        ]
      },
      {
        title: '2) Firmar fuera de la plataforma',
        items: [
          'El PDF se firma digitalmente con Jacobitus (certificado personal) — normalmente Alcalde y/o responsable autorizado.',
          'La firma va sobre el PDF exportado SIN firma previa; un PDF ya firmado no se re-firma encima sin validar.'
        ]
      },
      {
        title: '3) Subir el PDF firmado',
        items: [
          'Botón "Subir PDF" (visible para roles 5,6,7,8,9): archivo PDF, nombre, tipo de documento, fecha y observaciones — todo obligatorio.',
          'Antes de guardar, la plataforma ANALIZA el archivo: "Firmas detectadas: N" (verde) o "Sin firmas digitales detectadas" (puedes subirlo igual, pero la tarjeta quedará marcada "Revisar firma").'
        ]
      },
      {
        title: '4) Verificar la firma subida',
        items: [
          'Tarjeta con badge verde "Firmado": el icono del escudo abre "Información de la firma digital": firmantes (nombre, CI/NIT, cargo, organización, correo, fecha) + 4 chequeos: no modificado, cadena de confianza, vigencia y sello de tiempo + hash del documento.',
          '"Ver documento" abre el visor PDF; "Descargar" baja el original; "Eliminar" lo borra permanentemente.'
        ]
      },
      {
        title: 'Ejemplo del ciclo completo',
        kind: 'example',
        text: 'La UGR exporta el PDF del #79 → el Alcalde lo firma con su certificado desde Jacobitus → la UGR lo sube como tipo "EDAN firmado" con observación "Firmado por Alcalde J. Pérez, 12/06/2026" → la tarjeta muestra sello verde y al abrir "Ver firmas" aparecen 2 firmas válidas con sello de tiempo. Recién entonces el Alcalde aprueba su nodo.'
      }
    ],
    hint: 'La plataforma NO firma por ti: genera el documento y VALIDA la firma; firmar es responsabilidad del titular del certificado.',
    accent: '#7C3AED'
  },
  {
    kicker: 'Documentos',
    title: 'La franja de documentación',
    blocks: [
      {
        title: 'Qué puedes subir',
        items: [
          'Lo esencial: el PDF del EDAN ya firmado por el municipio (badge verde "Firmado").',
          'Además, puedes subir cualquier otro documento PDF que respalde el caso: actas, informes, certificados, lo que cada nivel considere necesario.',
          'Tipo de documento: del catálogo del repositorio (se carga al abrir "Subir PDF").',
          'Cada tarjeta muestra: nombre, tipo, fecha y badge "EDAN" (vinculado a este consolidado).'
        ]
      },
      {
        title: 'Acciones por documento',
        items: [
          '"Ver documento": visor a pantalla completa con metadatos; si tiene firma, botón "Ver firma" dentro.',
          'Icono escudo: ficha de firmas (solo en documentos con firma detectada).',
          'Icono flecha: descarga el archivo original.',
          'Icono papelera: ELIMINACIÓN PERMANENTE con confirmación: piénsalo antes de borrar respaldos de un consolidado en cadena.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'En un consolidado con la cadena avanzada, lo esencial es que el EDAN firmado esté subido y con sello verde "Firmado". Si nunca se subió, el DGR devuelve el documento por eso.'
      }
    ],
    hint: 'Regla del sistema: con PDFs subidos NO se puede "Deshacer consolidación"; primero hay que eliminarlos.',
    accent: '#B45309'
  },
  {
    kicker: 'Fotograma',
    title: 'El fotograma: evidencia a simple vista',
    blocks: [
      {
        title: 'Qué muestra y cómo se usa',
        items: [
          'Cinta horizontal con TODAS las fotos de las localidades consolidadas (salud, vías, infraestructura, educación, viviendas, agro, servicios…).',
          'Cada foto indica la sección de origen; el carrusel se desliza con scroll horizontal.',
          'Clic en una foto: visor a pantalla completa; navega con las flechas y cierra con la × o Esc.',
          'Bajo la foto: coordenadas GPS donde se tomó con precisión (± metros): es tu ancla territorial.'
        ]
      },
      {
        title: 'Ejemplo de verificación con fotograma',
        kind: 'example',
        text: 'El consolidado declara "daño total de vivienda" en el Lugar 4: busca las fotos de "Viviendas" del carrusel; la foto muestra la vivienda colapsada y las coordenadas caen en el barrio declarado → sostén para aprobar. Si la foto falta o es de otra zona: devolución con motivo.'
      }
    ],
    hint: 'Antes de aprobar cualquier nodo, recorre el fotograma una vez completo: 2 minutos que evitan firmas a ciegas.',
    accent: '#0E7490'
  },
  {
    kicker: 'Tu rol',
    title: 'Qué te corresponde en este EDAN',
    lead: `Perfil detectado: ${manualPerfil.value}. La cadena es UGR → VIDECI → Alcalde → DGR; tu participación depende de tu nivel en ella.`,
    blocks: [{ title: 'Según tu nivel en el motor de aprobaciones', items: consolTuyoPorNivel[nivelAprob.value] }],
    hint: 'Recuerda: territorio + rol = turno. Sin ambos, verás la cadena sin botones.',
    accent: '#475569'
  },
  {
    kicker: 'Cierre',
    title: 'Buenas prácticas y casos límite',
    blocks: [
      {
        title: 'Rutina sana del consolidado',
        items: [
          'Aprueba en turno, no en lote: 02 sumas ↔ 08 viviendas ↔ fotograma, en ese orden.',
          'El flujo firma-sube-verifica ANTES del nodo del Alcalde: aprobar sin PDF firmado es aprobar un borrador.',
          'No firmes PDFs del "modo secciones con datos" (compacto): el oficial es el de secciones completas.',
          'Observaciones de subida detalladas ("Firmado el 12/06 por Alcalde, CI …") valen oro en auditoría.',
          'Al cerrar con "Completado", avisa a quien gestione el RIDA: el consolidado ya es base legal.'
        ]
      },
      {
        title: 'Casos límite',
        kind: 'rule',
        items: [
          'Reaprobación que reinicia: si la UGR vuelve a aprobar (tras devolución), VIDECI/Alcalde/DGR quedan Pendientes aunque hubieran aprobado: la cadena se reconstruye desde el nivel reaprobado.',
          'Otro usuario te "ganó el turno": si el servidor rechaza tu aprobación porque ya cambió el estado, recarga y revisa el nodo.',
          'Alcalde sin asignar: el banner rojo de la sección 01 ("Debe seleccionar o asignar un alcalde") te indica que asignes al Alcalde antes de su nodo.',
          'Consolidado "Completado" con error posterior: no lo toques a la ligera — coordina la corrección con VIDECI/DGR documentando el hallazgo.'
        ]
      },
      {
        title: 'Ejemplo final',
        kind: 'example',
        text: 'Situación: Alcalde aprobó ayer; hoy la UGR detecta 5 damnificados de más, corrige el EDAN Local y reaprueba el nodo UGR → el chip pasa a "Corrección/Espera: VIDECI" y VIDECI/Alcalde/DGR vuelven a Pendiente. Todos revalidan sobre el dato corregido: la cadena garantiza que nadie apruebe un número que otro cambió después.'
      }
    ],
    hint: 'Para volver a la pantalla de verificación de localidades usa el menú EDAN Municipal → Localidades.',
    accent: '#15803D',
    end: true
  }
])

/* ═══════ /MANUAL ═══════ */

const edan = ref<any>(null)
const isLoading = ref(true)
const loadError = ref('')

const estadosEdan = useEstadosEdan()

const bySection = ref<Record<string, any[]>>({})
const blobCache = new Map<string, string>()
const activa = ref<VisorState | null>(null)

const localidadesExpanded = ref(false)

const documentos = ref<any[]>([])
const cargandoDocumentos = ref(false)
/* Tira de documentos: spinner por card y visor PDF compartido (RidaPdfVerModal) */
const docsAbriendo = ref('')
const pdfVerVisible = ref(false)
const pdfVerUrl = ref('')
const pdfVerNombre = ref('')
const pdfVerDoc = ref<any | null>(null)
const modalSubir = ref(false)
const subiendo = ref(false)
const uploadError = ref('')
const tipos = ref<any[]>([])
const uploadFile = ref<File | null>(null)
const uploadForm = ref({ nombre: '', idTipo: '', fecha: todayISO(), observaciones: '' })
const validando = ref(false)
const modalValidacion = ref(false)
const validacion = ref<{ tipo: 'con' | 'sin' | 'error'; detalle: string; mensaje: string } | null>(null)

const eliminar = ref({ open: false, nombre: '', id: 0 })
const eliminandoDoc = ref(false)

const deshacerAviso = ref(false)
const deshacerConfirm = ref(false)
const deshaciendo = ref(false)

const showPdfModal = ref(false)
const pdfHtml = ref('')
const pdfNombre = ref('EDAN.pdf')
const pdfGenerando = ref(false)
const pdfModoPrueba = ref(false)
const pdfRaw = ref<Record<string, any> | null>(null)
const pdfTiposEvento = ref<any[] | undefined>(undefined)
const PENDIENTE_PREVIEW_KEY = 'edan_preview_pendiente'

const SECTION_SLUGS: Record<string, string> = {
  establecimientosSalud: 'salud-establecimientos',
  danosViales: 'danos-viales',
  danosInfraPublica: 'danos-infra-publica',
  serviciosBasicos: 'servicios-basicos',
  unidadesEducativas: 'unidades-educativas',
  danosVivienda: 'danos-vivienda',
  danosAgricultura: 'danos-agricultura',
  danosPecuarios: 'danos-pecuarios',
  infraProductiva: 'infra-productiva'
}

const SECTION_LABELS: Record<string, string> = {
  establecimientosSalud: 'Salud',
  danosViales: 'Vías y puentes',
  danosInfraPublica: 'Infraestructura pública',
  serviciosBasicos: 'Servicios básicos',
  unidadesEducativas: 'Educación',
  danosVivienda: 'Viviendas',
  danosAgricultura: 'Agricultura',
  danosPecuarios: 'Pecuarios',
  infraProductiva: 'Infraestructura productiva'
}

const localidades = computed(() => Array.isArray(edan.value?.localidades) ? edan.value.localidades : [])

const edanMunicipioId = computed(() => {
  const v = edan.value?.idMunicipio ?? edan.value?.id_municipio
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
})
const edanDepartamentoId = computed(() => {
  const v =
    edan.value?.idDepartamento ??
    edan.value?.id_departamento ??
    edan.value?.municipio?.idDepartamento ??
    edan.value?.municipio?.id_departamento ??
    edan.value?.departamento?.id
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : null
})

const estadoId = computed(() => {
  const v = edan.value?.estado
  if (typeof v === 'number' && v > 0) return v
  const id = edan.value?.idEstado ?? edan.value?.id_estado ?? v?.idEstado ?? v?.id_estado ?? v?.id
  return Number.isFinite(Number(id)) && Number(id) > 0 ? Number(id) : 0
})

const estadoNombre = computed(() => {
  const id = estadoId.value
  if (id) return estadosEdan.nombrePorId(id)
  const s = edan.value?.estado
  if (s == null) return 'Sin estado'
  if (typeof s === 'string') return s
  return String(s.nombre ?? s.label ?? 'Sin estado')
})

const estadoBadgeColor = computed(() => {
  const id = estadoId.value
  if (id) return estadosEdan.color(id)
  return estadosEdan.color(estadoNombre.value)
})

const puedeDeshacer = computed(() =>
  auth.idRol === 6 && (estadoNombre.value || '').trim().toLowerCase() === 'borrador')

const nombreTipoEvento = computed(() =>
  (edan.value?.tipoEvento?.nombre || edan.value?.tipoEventoNombre || edan.value?.tipo_evento?.nombre || ''))

const codigoEdan = computed(() => edan.value?.codigoEdan || edan.value?.codigo_edan || 'Sin código')
const verFechaEvento = computed(() => edan.value?.fechaEvento || edan.value?.fecha_evento || '')

const ubicacion = computed(() => {
  const d = edan.value?.departamento?.nombre || edan.value?.departamentoNombre || ''
  const p = edan.value?.provincia?.nombre || edan.value?.provinciaNombre || ''
  const m = edan.value?.municipio?.nombre || edan.value?.municipioNombre || ''
  return [d, p, m].filter(s => s).join(' / ') || '-'
})

/* ── Grupos activos: deserialización por localidad (gruposActivosDeDocumento) ── */

function gruposActivosDeLocalidad(l: any): string[] {
  return gruposActivosDeDocumento(l as Record<string, unknown>)
    .filter((g) => g.activo)
    .map((g) => g.clave)
}

const gruposActivos = computed(() => {
  const set = new Set<string>()
  localidades.value.forEach((l: any) => {
    gruposActivosDeLocalidad(l).forEach((clave) => set.add(clave))
  })
  return set
})

function grupoTieneDatos(grupoKey: string): boolean {
  return gruposActivos.value.has(grupoKey)
}

const locsPorGrupo = computed(() => {
  const map: Record<string, any[]> = {}
  for (const g of GRUPO_LIST) {
    map[g.clave] = localidades.value.filter((l: any) => gruposActivosDeLocalidad(l).includes(g.clave))
  }
  return map
})

const totales = computed(() => {
  let fallecidos = 0, heridos = 0, desaparecidos = 0
  let salud = 0, medicos = 0, enfermeras = 0, saludOtros = 0
  let vias = 0, kmDanio = 0, infraPublica = 0
  let servicios = 0
  let educacion = 0, estudiantes = 0, profesores = 0, administrativos = 0
  let vivParcial = 0, vivTotal = 0
  let cultivos = 0, animalesAfectados = 0, animalesMuertos = 0, infraProductiva = 0
  let huLocalidades = 0, huAlimentos = 0, huRefugio = 0, huRopaCama = 0, huAgua = 0, huBanos = 0

  localidades.value.forEach((l: any) => {
    (l.impactoPoblacion || []).forEach((i: any) => {
      fallecidos += n(i.fallecidos); heridos += n(i.heridos); desaparecidos += n(i.desaparecidos)
    })
    salud += (l.establecimientosSalud || []).length
    ;(l.establecimientosSalud || []).forEach((s: any) => {
      medicos += n(s.medicosAfectados); enfermeras += n(s.enfermerasAfectados ?? s.enfermerasAfectadas); saludOtros += n(s.otrosAfectados)
    })
    vias += (l.danosViales || []).length
    ;(l.danosViales || []).forEach((d: any) => { kmDanio += Number(d.kmDanio) || 0 })
    infraPublica += (l.danosInfraPublica || []).length
    servicios += (l.serviciosBasicos || []).length
    educacion += (l.unidadesEducativas || []).length
    ;(l.unidadesEducativas || []).forEach((u: any) => {
      estudiantes += n(u.estudiantes); profesores += n(u.profesores); administrativos += n(u.administrativos)
    })
    ;(l.danosVivienda || []).forEach((v: any) => { vivParcial += n(v.danoParcial); vivTotal += n(v.danoTotal) })
    cultivos += (l.danosAgricultura || []).length
    ;(l.danosPecuarios || []).forEach((p: any) => { animalesAfectados += n(p.animalesAfectados); animalesMuertos += n(p.animalesMuertos) })
    infraProductiva += (l.infraProductiva || []).length

    if (l.necesidadHumanitaria) {
      huLocalidades++
      if (l.necesidadHumanitaria.alimentos) huAlimentos++
      if (l.necesidadHumanitaria.refugioVivienda) huRefugio++
      if (l.necesidadHumanitaria.ropaCama) huRopaCama++
      if (l.necesidadHumanitaria.almacenamientoAgua) huAgua++
      if (l.necesidadHumanitaria.banos) huBanos++
    }
  })

  return {
    fallecidos, heridos, desaparecidos,
    salud, medicos, enfermeras, saludOtros,
    vias, kmDanio, infraPublica,
    servicios,
    educacion, estudiantes, profesores, administrativos,
    vivParcial, vivTotal,
    cultivos, animalesAfectados, animalesMuertos, infraProductiva,
    huLocalidades, huAlimentos, huRefugio, huRopaCama, huAgua, huBanos
  }
})

function anyPrimeraRespuesta(key: string): boolean {
  return locsPorGrupo.value.poblacion?.some((l: any) => !!l.necesidadPrimeraRespuesta?.[key]) ?? false
}

function gruposFiltrados(l: any): any[] {
  const grupos = Array.isArray(l.proteccion) ? l.proteccion : []
  return grupos.filter((g: any) =>
    n(g.mujeres) > 0 || n(g.hombres) > 0 || n(g.total) > 0 ||
    !!g.apoyoPsicologico || !!g.reposicionDocumentos)
}

const HU_OBS: Array<[string, string]> = [
  ['obsAlimentos', 'Alimentos'], ['obsRefugioVivienda', 'Refugio / vivienda'],
  ['obsRopaCama', 'Ropa de cama'], ['obsArticulosHigiene', 'Artículos de higiene'],
  ['obsArticulosCocina', 'Artículos de cocina'], ['obsPrendasVestir', 'Prendas de vestir'],
  ['obsHerramientas', 'Herramientas'], ['obsAlmacenamientoAgua', 'Almacenamiento de agua'],
  ['obsBanos', 'Baños']
]

function huObservaciones(l: any): Array<{ label: string; value: string }> {
  const nh = l?.necesidadHumanitaria || {}
  return HU_OBS.filter(([key]) => nh[key]).map(([key, label]) => ({ label, value: String(nh[key]) }))
}

const aplicaNecesidadesSalud = computed(() => {
  const t = nombreTipoEvento.value.trim().toLowerCase()
    .replace(/[á]/g, 'a').replace(/[é]/g, 'e').replace(/[í]/g, 'i')
    .replace(/[ó]/g, 'o').replace(/[ú]/g, 'u')
  return t.includes('incendio') || t.includes('inundacion') || t.includes('sequia')
})

const ugrNombre = computed(() => edan.value?.usuarioUgr?.nombre || '-')
const ugrCargo = computed(() => edan.value?.usuarioUgr?.cargo || '-')
const ugrFono = computed(() => edan.value?.usuarioUgr?.celular || '-')
const ugrCorreo = computed(() => edan.value?.usuarioUgr?.correo || '-')
const ugrCarnet = computed(() => edan.value?.usuarioUgr?.carnet || '-')

async function onAlcaldeAsignado(payload: { idUsuario: number; nombre: string; fono: string }) {
  if (!edan.value) return
  try {
    const refreshed = await edanV2Service.getEdan(edan.value.idEdan, 'detallado')
    const normalized = toCamelCase(refreshed ?? {}) as Record<string, any>
    if (Array.isArray(normalized.localidades)) {
      normalized.localidades = normalized.localidades.map((l: any) => normalizarLocalidadDocumento(l ?? {}))
    }
    edan.value = normalized
  } catch {
    edan.value.idUsuarioAlcalde = payload.idUsuario
    edan.value.usuarioAlcalde = {
      id_usuario: payload.idUsuario,
      nombre: payload.nombre,
      celular: payload.fono,
      cargo: 'Alcalde'
    }
  }
}

/* ── Fotos ── */

function locId(l: any): number | null {
  const v = l?.idLocalidad ?? l?.id ?? l?.id_localidad ?? l?.id_reporte ?? l?.id_reporte_localidad
  const num = Number(v)
  return (v != null && !isNaN(num) && isFinite(num)) ? num : null
}

function collectPaths(item: any, set: Set<string>) {
  if (!item) return
  if (item.fotografia && typeof item.fotografia === 'string') set.add(item.fotografia)
  if (Array.isArray(item.fotos)) {
    item.fotos.forEach((f: any) => {
      const path = typeof f === 'string' ? f : (f?.ruta || '')
      if (path && !path.startsWith('data:')) set.add(path)
    })
  }
}

async function loadRutaBlob(ruta: string) {
  if (blobCache.has(ruta) || /^(data:|http)/i.test(ruta)) return
  try {
    const resp = await edanApiGetBlob(ruta)
    blobCache.set(ruta, URL.createObjectURL(resp))
  } catch {
    blobCache.set(ruta, ruta)
  }
}

async function ensureSection(l: any, section: string) {
  const idLoc = locId(l)
  const key = `${idLoc}|${section}`
  if (bySection.value[key] || !idLoc) return
  try {
    const items = await edanLocalidadesService.getSection(idLoc, SECTION_SLUGS[section])
    bySection.value[key] = items
    const rutaSet = new Set<string>()
    items.forEach((it: any) => collectPaths(it, rutaSet))
    await Promise.all(Array.from(rutaSet).map(loadRutaBlob))
  } catch {
    bySection.value[key] = []
  }
}

async function loadFotos() {
  const tasks: Promise<any>[] = []
  const rutaSet = new Set<string>()
  localidades.value.forEach((l: any) => {
    Object.keys(SECTION_SLUGS).forEach(section => {
      const arr = l[section]
      if (!Array.isArray(arr) || arr.length === 0) return
      const hasEmbedded = arr.some((it: any) =>
        (Array.isArray(it?.fotos) && it.fotos.length > 0) || typeof it?.fotografia === 'string')
      if (hasEmbedded) {
        arr.forEach((it: any) => collectPaths(it, rutaSet))
      } else {
        tasks.push(ensureSection(l, section))
      }
    })
  })
  await Promise.all(tasks)
  await Promise.all(Array.from(rutaSet).map(loadRutaBlob))
}

function fotoDe(l: any, section: string, index: unknown): PhotoEntry[] {
  const idx = Number(index) || 0
  const idLoc = locId(l)
  const meta = idLoc ? bySection.value[`${idLoc}|${section}`] : undefined
  const arr = (meta && meta.length) ? meta : (l?.[section] || [])
  const item = arr[idx]
  if (!item) return []

  /* Fuente v2 (uuid-first): las filas de `edan.fotografias` de la localidad se
   * enlazan al ítem por uuid_registro propio o de sus HIJOS (p. ej. viviendas[])
   * o por la ruta espejada en `fotografia`. Resuelve la miniatura con la misma
   * descarga ya hecha por el fotograma (fotoUrlPorUuid). */
  const filas = fotosPorLoc.value[claveFotos(l)] || []
  if (filas.length) {
    const enlazadas = filtrarFotosDeItem(item, filas).map((f: any) => {
      const uuid = String(f?.uuidFotografia ?? f?.uuid_fotografia ?? '')
      const ruta = String(f?.rutaArchivo ?? f?.ruta_archivo ?? '')
      const url = (uuid && fotoUrlPorUuid.value[uuid]) || (ruta && blobCache.get(ruta)) || ''
      const c = coordsDeFoto(item, f)
      return { url, lat: c.lat, lon: c.lon, precision: 0 } as PhotoEntry
    }).filter((p: PhotoEntry) => p.url)
    if (enlazadas.length) return enlazadas
  }

  /* Respaldo (payloads viejos con `fotos`/`fotografia` embebidos en el ítem). */
  const paths: string[] = []
  const seen = new Set<string>()
  if (Array.isArray(item.fotos)) {
    item.fotos.forEach((f: any) => {
      const path = typeof f === 'string' ? f : (f?.ruta || '')
      if (path && !seen.has(path)) { seen.add(path); paths.push(path) }
    })
  }
  if (item.fotografia && typeof item.fotografia === 'string' && !seen.has(item.fotografia)) {
    paths.push(item.fotografia)
  }
  const latBase = coordsToNum(item.coordenadaLat ?? item.coordenada_lat)
  const lonBase = coordsToNum(item.coordenadaLon ?? item.coordenada_lon)
  return paths.map(path => ({
    url: /^(data:|http)/i.test(path) ? path : (blobCache.get(path) || downloadUrl(path, 2)),
    lat: latBase, lon: lonBase, precision: 0
  }))
}

function seccionLabelRel(section: string): string {
  return SECTION_LABELS[section] || section
}

/* ═══ Fotograma del EDAN (componente compartido con RIDA) ═══
 * Fuente: la API v2 uuid-first de fotos (`GET /edan/fotografias`,
 * filtro id|uuid de localidad). Un request por localidad devuelve todas
 * las filas de `edan.fotografias` (uuid, tipo_entidad, url de descarga);
 * los bytes bajan con la cola/caché de api/fotosEdan. Cada foto
 * referencia su LOCALIDAD (edan local) y el GRUPO · SECCIÓN derivados
 * de su `tipo_entidad` (utils/fotoItems → referenciaFoto). */
 const fotosFotograma = ref<FotoEvidencia[]>([])
const fotogramaCargando = ref(false)

/* Mapa compartido uuid→objectURL y filas de foto por localidad. Lo alimenta
 * cargarFotosFotograma() (una sola pasada) y lo consume fotoDe() para colgar
 * las miniaturas por ítem. Así el fotograma y las secciones usan la MISMA
 * fuente v2 (edan.fotografias), no solo `item.fotografia` del padre. */
const fotoUrlPorUuid = ref<Record<string, string>>({})
const fotosPorLoc = ref<Record<string, any[]>>({})

/** Clave de la localidad para `GET /edan/fotografias` (id|uuid, uuid-first).
 *  En el consolidado el id/uuid vive en `cabecera`, no en el top-level. */
function claveFotos(l: any): string {
  const cab = (l?.cabecera || {}) as Record<string, any>
  const uuid = l?.uuidEdanLocalidad ?? l?.uuid_edan_localidad ?? cab.uuidEdanLocalidad ?? cab.uuid_edan_localidad
  if (uuid) return String(uuid)
  const id = locId(l) ?? cab.idEdanLocalidad ?? cab.id_edan_localidad
  return id != null ? String(id) : ''
}

async function cargarFotosFotograma() {
  const locs = localidades.value
  if (!locs.length) { fotosFotograma.value = []; fotoUrlPorUuid.value = {}; fotosPorLoc.value = {}; return }
  fotogramaCargando.value = true
  try {
    const pares: Array<{ l: any; f: any }> = []
    const porLoc: Record<string, any[]> = {}
    await Promise.all(locs.map(async (l: any) => {
      const clave = claveFotos(l)
      if (!clave) return
      try {
        const { items } = await listarFotos({ id_edan_localidad: clave })
        const filas = items || []
        // Respaldo: localidades cuyo payload ya trae el arreglo `fotos` embebido.
        const fuente = filas.length ? filas : (Array.isArray(l.fotos) ? l.fotos : [])
        if (!fuente.length) return
        porLoc[clave] = fuente
        fuente.forEach((f: any) => pares.push({ l, f }))
      } catch { /* localidad sin acceso a fotos: continuar */ }
    }))
    fotosPorLoc.value = porLoc
    const vistos = new Set<string>()
    const resueltas = await Promise.all(pares.map(async ({ l, f }) => {
      const uuid = String(f.uuidFotografia ?? f.uuid_fotografia ?? '')
      const key = uuid || String(f.urlDescarga ?? '') || String(f.rutaArchivo ?? '')
      if (!key || vistos.has(key)) return null
      vistos.add(key)
      const url = await descargarFotoBlob(urlDescargaFoto(f))
      if (!url) return null
      if (uuid) fotoUrlPorUuid.value = { ...fotoUrlPorUuid.value, [uuid]: url }
      const ref = referenciaFoto(f.tipoEntidad ?? f.tipo_entidad)
      return {
        id: key,
        url,
        seccion: ref.seccion,
        grupo: ref.grupo,
        localidad: etiqueta(l) || 'Localidad sin nombre',
        detalle: String(f.descripcion ?? f.observaciones ?? '')
      } as FotoEvidencia
    }))
    fotosFotograma.value = resueltas.filter((f): f is FotoEvidencia => !!f)
  } finally {
    fotogramaCargando.value = false
  }
}

const activaFotos = computed<PhotoEntry[]>(() =>
  activa.value ? fotoDe(activa.value.loc, activa.value.section, activa.value.index) : [])

const activaFoto = computed<PhotoEntry | null>(() =>
  activa.value && activaFotos.value[activa.value.pIdx] ? activaFotos.value[activa.value.pIdx] : null)

function abrirVisor(l: any, section: string, index: unknown, pIdx: unknown) {
  if (!fotoDe(l, section, index).length) return
  activa.value = { loc: l, section, index: Number(index) || 0, pIdx: Number(pIdx) || 0 }
}
function cerrarVisor() { activa.value = null }
function prevFoto() {
  if (!activa.value || activaFotos.value.length < 2) return
  activa.value = { ...activa.value, pIdx: (activa.value.pIdx - 1 + activaFotos.value.length) % activaFotos.value.length }
}
function nextFoto() {
  if (!activa.value || activaFotos.value.length < 2) return
  activa.value = { ...activa.value, pIdx: (activa.value.pIdx + 1) % activaFotos.value.length }
}

/* ── Localidades panel ── */

function irALocalidad(l: any) {
  const id = l?.idEdanLocalidad ?? l?.id_edan_localidad
  if (id) router.push(`/sinagersat/edanlocal/${id}`)
}

function localidadEstado(l: any): string {
  const s = l?.estadoLocalidad ?? l?.estado
  if (s == null) return 'Sin estado'
  if (typeof s === 'string') return s
  return String(s.label ?? s.nombre ?? 'Sin estado')
}

function localidadEstadoColor(s: string): string {
  const norm = s.toLowerCase()
  if (norm.includes('aprobado')) return '#22c55e'
  if (norm.includes('rechazado')) return '#ef4444'
  if (norm.includes('enviado')) return '#3b82f6'
  if (norm.includes('revis')) return '#f59e0b'
  return '#64748b'
}

function etiqueta(l: any): string {
  const cab = (l?.cabecera || {}) as Record<string, any>
  return String(
    l?.etiquetaLugar ?? l?.etiqueta_lugar ?? l?.nombre ?? l?.localidad ?? l?.comunidad
    ?? cab.localidad ?? cab.nombre ?? cab.comunidad ?? ''
  )
}

function tipoLocalidadNombre(l: any): string {
  const t = l?.tipoLocalidad ?? l?.tipo_localidad
  if (t && typeof t === 'object') return String(t.nombre ?? t.tipo_localidad_nombre ?? '')
  return String(t || '-')
}

/* ── Documentos ── */

function docNombre(doc: any): string {
  return String(doc.nombre_documento ?? doc.nombreDocumento ?? 'documento.pdf')
}

/** Nombre del tipo: el listado del repositorio ya trae `tipo_nombre` plano;
 *  se conservan los respaldos por objeto/string y el id contra el catálogo. */
function docTipoNombre(doc: any): string {
  if (doc.tipo_nombre ?? doc.tipoNombre) return String(doc.tipo_nombre ?? doc.tipoNombre)
  const t = doc.tipo_documento ?? doc.tipoDocumento ?? doc.tipo
  if (t && typeof t === 'object') return String(t.nombre || 'Documento')
  if (typeof t === 'string' && t) return t
  const idTipo = Number(doc.id_tipo_documento ?? doc.idTipoDocumento)
  if (idTipo) {
    const m = (tipos.value || []).find((x: any) => Number(x.id_tipo ?? x.id) === idTipo)
    if (m && m.nombre) return String(m.nombre)
  }
  return 'Documento'
}

function docFecha(doc: any): string {
  return String(doc.fecha_documento ?? doc.fechaDocumento ?? '')
}

function docId(doc: any): string {
  return String(doc.id_documento ?? doc.idDocumento ?? '')
}

function docFirmaBadge(doc: any): { clase: string; label: string; tooltip: string } {
  const rf = parseResultadoFirma(doc.resultado_firma ?? doc.resultadoFirma)
  const n = Number(doc.cantidad_firmas ?? doc.cantidadFirmas ?? rf?.cantidad_firmas ?? (Array.isArray(rf?.firmas) ? rf.firmas.length : 0))
  const tiene = doc.tiene_firma_digital === true || doc.tieneFirmaDigital === true || n > 0
  if (tiene) {
    const total = Math.max(n, 1)
    return {
      clase: 'sig-ok',
      label: `Firmado · ${total} ${total === 1 ? 'firma' : 'firmas'}`,
      tooltip: rf?.mensaje || 'Documento con firma digital válida',
    }
  }
  return {
    clase: 'sig-none',
    label: 'Sin firma',
    tooltip: rf?.mensaje || 'Sin registro de validación de firma',
  }
}

async function cargarDocumentos() {
  if (!edan.value?.idEdan) return
  cargandoDocumentos.value = true
  try {
    documentos.value = (await repositorioService.listarDocumentosEdan(edan.value.idEdan)).filter(soloEdan)
  } catch {
    documentos.value = []
  } finally {
    cargandoDocumentos.value = false
  }
}

async function verDocumento(doc: any) {
  const id = Number(doc.id_documento ?? doc.idDocumento)
  if (!id) return
  docsAbriendo.value = docId(doc)
  try {
    const blob = await repositorioService.descargarDocumento(id)
    if (pdfVerUrl.value) URL.revokeObjectURL(pdfVerUrl.value)
    pdfVerUrl.value = URL.createObjectURL(blob)
    pdfVerNombre.value = docNombre(doc)
    pdfVerDoc.value = doc
    pdfVerVisible.value = true
  } catch {
    window.alert('No se pudo abrir el documento.')
  } finally {
    docsAbriendo.value = ''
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

/* ── Modal de información de la firma digital ── */

const firmaDocInfo = ref<any | null>(null)

function verFirmaDocumento(doc: any) {
  firmaDocInfo.value = doc
  return
}

const firmaDocResumen = computed(() => {
  const d = firmaDocInfo.value
  if (!d) return null
  return parseResultadoFirma(d.resultado_firma ?? d.resultadoFirma)
})
const firmaDocOk = computed(() => {
  const rf = firmaDocResumen.value
  if (!rf) return false
  return rf.finalizado !== false && rf.tipoRespuesta === 'Exito'
})
const firmaDocCantidad = computed(() => {
  const d = firmaDocInfo.value
  if (!d) return 0
  const n = Number(d.cantidad_firmas ?? d.cantidadFirmas ?? firmaDocResumen.value?.cantidad_firmas)
  if (Number.isFinite(n) && n > 0) return n
  return Array.isArray(firmaDocResumen.value?.firmas) ? firmaDocResumen.value.firmas.length : 0
})
const firmaDocMensaje = computed(() => firmaDocResumen.value?.mensaje || '')
const firmaDocHash = computed(() => firmaDocResumen.value?.codigoHash || '')
const firmaDocFechaValidacion = computed(() => {
  const d = firmaDocInfo.value
  const f = d?.fecha_validacion_firma ?? d?.fechaValidacionFirma
  return f ? String(new Date(f).toLocaleString('es-BO')) : ''
})
const firmaDocNombre = computed(() => {
  const d = firmaDocInfo.value
  return d ? (d.nombre_documento || d.nombreDocumento || 'Documento') : ''
})
const firmaDocDetalle = computed<any[]>(() => {
  const rf = firmaDocResumen.value
  return Array.isArray(rf?.firmas) ? rf.firmas : []
})

function firmaDocValida(f: any): boolean {
  return Boolean(f?.noModificado && f?.cadenaConfianza)
}

function checkFirmaClase(valor: boolean | undefined): string {
  if (valor === undefined) return 'na'
  return valor ? 'ok' : 'bad'
}

async function descargarDocumento(doc: any) {
  const id = Number(doc.id_documento ?? doc.idDocumento)
  if (!id) return
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = docNombre(doc)
    document.body.appendChild(a); a.click(); a.remove()
  } catch {
    window.alert('No se pudo descargar el documento.')
  }
}

async function eliminarDocumento(doc: any) {
  const id = Number(doc.id_documento ?? doc.idDocumento)
  if (!id) return
  eliminar.value = { open: true, nombre: docNombre(doc), id }
}

async function confirmarEliminarDocumento() {
  if (!eliminar.value.id || eliminandoDoc.value) return
  eliminandoDoc.value = true
  try {
    await repositorioService.eliminarDocumentoHard(eliminar.value.id)
    eliminar.value.open = false
    await cargarDocumentos()
  } catch {
    window.alert('No se pudo eliminar el documento.')
  } finally {
    eliminandoDoc.value = false
  }
}

function onDeshacer() {
  if (!edan.value?.idEdan || deshaciendo.value) return
  if (documentos.value.length) {
    deshacerAviso.value = true
    return
  }
  deshacerConfirm.value = true
}

async function confirmarDeshacer() {
  if (!edan.value?.idEdan || deshaciendo.value) return
  deshaciendo.value = true
  try {
    await edanV2Service.deshacerConsolidacion(Number(edan.value.idEdan))
    deshacerConfirm.value = false
    router.push('/sinagersat/edanmunicipal/consolidado')
  } catch (e: any) {
    deshacerConfirm.value = false
    window.alert(e.response?.data?.detail || e.message || 'No se pudo deshacer la consolidación.')
  } finally {
    deshaciendo.value = false
  }
}

async function abrirSubir() {
  if (!puedeSubir.value) return
  uploadForm.value = { nombre: '', idTipo: '', fecha: todayISO(), observaciones: '' }
  uploadFile.value = null; uploadError.value = ''
  if (!tipos.value.length) {
    try { tipos.value = (await repositorioService.listarTipos()).sort((a: any, b: any) => (a.nombre || '').localeCompare(b.nombre || '')) } catch { tipos.value = [] }
  }
  modalSubir.value = true
}
function cerrarSubir() { modalSubir.value = false }

async function exportarPdf() {
  if (!edan.value?.idEdan || pdfGenerando.value) return
  try {
    sessionStorage.setItem(PENDIENTE_PREVIEW_KEY, JSON.stringify({ idEdan: edan.value.idEdan, modoPrueba: pdfModoPrueba.value }))
  } catch { /* storage no disponible */ }
  window.location.reload()
}

async function abrirPreviewPdf() {
  if (!edan.value?.idEdan || pdfGenerando.value) return
  pdfGenerando.value = true
  try {
    const raw = await edanV2Service.getEdan(Number(edan.value.idEdan), 'detallado')
    let tiposEvento: any[] | undefined
    try {
      tiposEvento = await catalogosService.getTiposEvento()
    } catch {
      tiposEvento = undefined
    }
    pdfRaw.value = raw
    pdfTiposEvento.value = tiposEvento
    const resultado = generarHtmlFormularioEdan({ ...raw, modoPrueba: !pdfModoPrueba.value }, tiposEvento)
    pdfHtml.value = resultado.html
    pdfNombre.value = resultado.nombreArchivo + '.pdf'
    showPdfModal.value = true
  } catch (e: any) {
    window.alert(e.response?.data?.detail || e.message || 'Error al generar el PDF.')
  } finally {
    pdfGenerando.value = false
  }
}

function cerrarPdf() {
  showPdfModal.value = false
  pdfHtml.value = ''
}

async function cambiarModoPrueba(valor: boolean) {
  pdfModoPrueba.value = valor
  if (!pdfRaw.value) return
  try {
    const resultado = generarHtmlFormularioEdan({ ...pdfRaw.value, modoPrueba: !valor }, pdfTiposEvento.value)
    pdfHtml.value = resultado.html
    pdfNombre.value = resultado.nombreArchivo + '.pdf'
  } catch (error: any) {
    window.alert(error?.message || 'No se pudo regenerar la vista previa.')
  }
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  uploadFile.value = input.files?.[0] || null
  if (uploadFile.value && !uploadForm.value.nombre) {
    uploadForm.value.nombre = uploadFile.value.name.replace(/\.[^.]+$/, '')
  }
}

function tVal(t: any): string { return String(t?.id ?? t?.id_tipo_documento ?? '') }
function tLabel(t: any): string { return String(t?.nombre ?? t?.tipo_documento ?? t?.descripcion ?? 'Tipo') }

async function subirDocumento() {
  if (!uploadFile.value || !uploadForm.value.nombre || !uploadForm.value.idTipo || !uploadForm.value.fecha || !uploadForm.value.observaciones || !edan.value?.idEdan) return
  subiendo.value = true; uploadError.value = ''
  try {
    await repositorioService.subirDocumento({
      idEdan: edan.value.idEdan, file: uploadFile.value,
      idTipoDocumento: Number(uploadForm.value.idTipo),
      nombreDocumento: uploadForm.value.nombre,
      fechaDocumento: uploadForm.value.fecha,
      idDepartamento: auth.idDepartamento, idProvincia: auth.idProvincia,
      idMunicipio: auth.idMunicipio, observaciones: uploadForm.value.observaciones
    })
    modalSubir.value = false
    modalValidacion.value = false
    validacion.value = null
    await cargarDocumentos()
  } catch (e: any) {
    uploadError.value = e.response?.data?.detail || e.message || 'Error al subir el documento.'
    modalValidacion.value = false
    validacion.value = null
  } finally { subiendo.value = false }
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

async function validarAntesDeSubir() {
  if (!uploadFile.value || !uploadForm.value.nombre || !uploadForm.value.idTipo || !uploadForm.value.fecha || !uploadForm.value.observaciones || !edan.value?.idEdan) return
  const file = uploadFile.value
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    modalValidacion.value = true
    validacion.value = { tipo: 'error', detalle: 'Solo se permiten archivos PDF firmados.', mensaje: 'Archivo: ' + file.name }
    return
  }
  validando.value = true
  uploadError.value = ''
  try {
    const resultado = await firmaDigitalService.validarPdf(await fileToBase64(file))
    const n = Number(resultado?.cantidad_firmas ?? resultado?.firmas?.length ?? 0)
    const tipo: 'con' | 'sin' = n > 0 ? 'con' : 'sin'
    validacion.value = {
      tipo,
      detalle: tipo === 'con' ? `Firmas detectadas: ${n}` : 'Sin firmas digitales detectadas.',
      mensaje: resultado?.mensaje || '',
    }
  } catch (e: any) {
    validacion.value = {
      tipo: 'error',
      detalle: 'No se pudo validar la firma del documento.',
      mensaje: e?.message || 'Servicio de validación no disponible.',
    }
  } finally {
    validando.value = false
    modalValidacion.value = true
  }
}

function cerrarValidacion() {
  if (subiendo.value) return
  modalValidacion.value = false
  validacion.value = null
}

function validacionTitulo() {
  if (validacion.value?.tipo === 'con') return 'El documento sí tiene firma digital'
  if (validacion.value?.tipo === 'sin') return 'El documento no tiene firma digital'
  return 'No se pudo validar la firma'
}

function validacionIconoClase() {
  if (validacion.value?.tipo === 'con') return 'val-con'
  if (validacion.value?.tipo === 'sin') return 'val-sin'
  return 'val-err'
}

/* ── Helpers ── */

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function coordsToNum(v: any): number { const num = Number(v); return (!isNaN(num) && isFinite(num)) ? num : 0 }
function inc1(v: unknown): number { return (Number(v) || 0) + 1 }
function fmtCoord(v: number): string { return v ? v.toFixed(6) : '' }
function n(v: any): number { return Number(v) || 0 }
function formatoKm(v: any) { const num = Number(v) || 0; return num ? (num === Math.round(num) ? String(num) : num.toFixed(2)) : '0' }
function formatDate(d?: string) {
  if (!d) return '-'
  try { const dt = parseFechaLocal(d); return isNaN(dt.getTime()) ? '-' : dt.toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' }) } catch { return '-' }
}
function formatHora(h?: string) { if (!h) return '-'; const t = String(h).trim(); return /^\d{1,2}:\d{2}(:\d{2})?$/.test(t) ? t.slice(0,5) : t }
function imgFallback(e: Event) { const img = e.target as HTMLImageElement; img.style.display = 'none'; img.onerror = null }

function onKeydown(e: KeyboardEvent) {
  if (!activa.value) return
  if (e.key === 'Escape') cerrarVisor()
  else if (e.key === 'ArrowLeft') prevFoto()
  else if (e.key === 'ArrowRight') nextFoto()
}

function edanApiGetBlob(ruta: string): Promise<Blob> {
  return import('../api/config').then(m => {
    const api = m.default
    return api.get(`/upload/descargar/${encodeURIComponent(ruta)}`, { responseType: 'blob' }).then(r => r.data)
  })
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  estadosEdan.cargar()
  const id = Number(route.params.id)
  if (!id) { loadError.value = 'ID inválido'; isLoading.value = false; return }
  try {
    const raw = await edanV2Service.getEdan(id, 'detallado')
    const normalized = toCamelCase(raw ?? {}) as Record<string, any>
    if (Array.isArray(normalized.localidades)) {
      normalized.localidades = normalized.localidades.map((l: any) => normalizarLocalidadDocumento(l ?? {}))
    }
    edan.value = normalized
    await Promise.all([loadFotos(), cargarDocumentos(), cargarFotosFotograma()])
    const pendienteRaw = sessionStorage.getItem(PENDIENTE_PREVIEW_KEY)
    if (pendienteRaw && !loadError.value) {
      sessionStorage.removeItem(PENDIENTE_PREVIEW_KEY)
      try {
        const pendiente = JSON.parse(pendienteRaw)
        if (Number(pendiente?.idEdan) === Number(id)) {
          pdfModoPrueba.value = !!pendiente.modoPrueba
          await abrirPreviewPdf()
        }
      } catch { /* estado inválido: ignorar */ }
    }
  } catch (e: any) {
    loadError.value = e.response?.data?.detail || e.message || 'Error al cargar el EDAN.'
  } finally {
    isLoading.value = false
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  blobCache.forEach(url => URL.revokeObjectURL(url))
})
</script>

<style scoped>
/* Botón Manual: mismo color de acento que el modal del manual del consolidado (#0891B2) */
.edan-btn-manual { background:#0891B2; color:#fff; border:1px solid #0891B2; font-weight:700; }
.edan-btn-manual:hover { background:#0E7490; border-color:#0E7490; color:#fff; }
.detail-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.edan-estado-badge {
  background: #fff;
  color: var(--gray-700);
  border: 1.5px solid;
  font-size: 11px;
  font-weight: 700;
  text-transform: capitalize;
  white-space: nowrap;
}
.page-header-actions { display: flex; align-items: center; gap: 10px; }
.page-header-actions .btn { white-space: nowrap; }
.detail-layout { display: grid; grid-template-columns: 1fr 300px; gap: 24px; align-items: start; }
.detail-main { min-width: 0; }
.detail-sidebar { position: sticky; top: 20px; align-self: start; }
.detail-document { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-md); overflow: hidden; }

.doc-header { background: linear-gradient(135deg, #C24A22, #E67E22); color: white; padding: 20px 24px; }
.doc-header-top { display: flex; justify-content: space-between; align-items: center; }
.doc-header h2 { font-size: 16px; font-weight: 800; }
.doc-header p { font-size: 11px; opacity: 0.8; margin-top: 2px; letter-spacing: 2px; }
.doc-header-meta { display: flex; align-items: center; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
.doc-header-meta .pill { background: rgba(255,255,255,0.15); padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 700; }
.badge-tipo-evento { background: rgba(255,255,255,0.22); padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; letter-spacing: 0.3px; }
.doc-header-codigo { display: inline-flex; align-items: center; gap: 6px; background: rgba(255,255,255,0.18); padding: 5px 14px; border-radius: 6px; font-size: 13px; font-weight: 700; letter-spacing: 0.5px; margin-bottom: 10px; backdrop-filter: blur(4px); }
.doc-header-codigo svg { opacity: 0.8; flex-shrink: 0; }
.doc-header-meta .meta-txt { font-size: 12px; opacity: 0.85; }
.doc-header-stats { display: flex; gap: 18px; margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.2); }
.doc-stat { font-size: 12px; opacity: 0.9; }
.doc-stat strong { font-size: 16px; font-weight: 800; margin-right: 4px; }

.doc-section { padding: 16px 24px; border-bottom: 1px solid var(--gray-100); }
.doc-section h3 { font-size: 13px; font-weight: 700; color: var(--gray-600); text-transform: uppercase; margin-bottom: 12px; display: flex; gap: 8px; align-items: center; }
.doc-sub { font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; margin: 12px 0 8px; }
.section-num { display: inline-flex; width: 22px; height: 22px; background: #FBEAD9; color: #C24A22; border-radius: 50%; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; }

.doc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.doc-field label { display: block; font-size: 11px; color: var(--gray-400); text-transform: uppercase; }
.doc-field span { font-size: 13px; color: var(--gray-800); font-weight: 600; }

.detail-card { background: var(--gray-50); border: 1px solid var(--gray-100); border-radius: var(--radius-md); padding: 12px; margin-bottom: 10px; }
.card-header { font-size: 12px; font-weight: 800; color: var(--gray-700); margin-bottom: 6px; }
.card-row { display: flex; gap: 8px; font-size: 13px; margin: 4px 0; }
.card-label { flex-shrink: 0; width: 150px; font-size: 11px; color: var(--gray-500); }
.card-subtitle { font-size: 13px; font-weight: 700; color: var(--gray-800); margin-bottom: 8px; }
.danger { color: var(--danger) !important; }
.sin-registros { font-size: 12px; color: var(--gray-400); font-style: italic; padding: 2px 0 6px; }

.bloque-localidad { background: var(--white); border: 1px solid var(--gray-200); border-radius: var(--radius-md); padding: 12px; margin-bottom: 10px; }
.lugar-tag { font-size: 12px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }

.impact-tags { display: flex; flex-wrap: wrap; gap: 6px; }

.tabla-localidades { border: 1px solid var(--gray-100); border-radius: var(--radius-md); overflow: hidden; margin-top: 8px; }
.tabla-header { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; padding: 8px 12px; background: var(--gray-50); font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; }
.tabla-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; padding: 8px 12px; border-top: 1px solid var(--gray-100); font-size: 13px; color: var(--gray-800); }

.panel { background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-md); box-shadow: var(--shadow-md); padding: 16px; margin-bottom: 16px; }
.panel-header { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.panel-icon-box { width: 28px; height: 28px; border-radius: 50%; background: var(--accent-orange); color: white; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
.panel-title { font-size: 14px; font-weight: 800; color: var(--gray-800); flex: 1; }
.panel .chevron { color: var(--gray-400); transition: transform 0.2s; }

.localidad-row { display: flex; align-items: center; gap: 10px; padding: 8px 6px; border-bottom: 1px solid var(--gray-100); cursor: pointer; border-radius: var(--radius-sm); }
.localidad-row:hover { background: var(--gray-50); }
.localidad-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.localidad-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.localidad-nombre { font-size: 12.5px; font-weight: 600; color: var(--gray-800); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.localidad-estado { font-size: 11px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.localidad-preview { background: var(--gray-50); border: 1px solid var(--gray-100); border-radius: var(--radius-md); padding: 12px; margin-top: 10px; }

/* ── Tira horizontal de documentos (diseño original de la franja RIDA) ── */
.edan-docs-franja {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 10px 14px 4px;
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.edan-docs-franja-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}
.edan-docs-franja-titulos h2 {
  font-size: 15px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.edan-docs-head-acc { display: flex; align-items: center; gap: 8px; }
.edan-count-badge {
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-700);
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: 999px;
  padding: 5px 12px;
  white-space: nowrap;
}
.edan-docs-cargando {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px 8px;
  font-size: 13px;
  color: var(--gray-500);
}
.edan-docs-vacia {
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
.edan-docs-vacia p { margin: 0; }
.edan-docs-vacia-sub { font-size: 11.5px; color: var(--gray-400); }
.edan-docs-scroll {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 6px 2px 12px;
  scrollbar-width: thin;
}
.edan-docs-scroll::-webkit-scrollbar { height: 8px; }
.edan-docs-scroll::-webkit-scrollbar-thumb {
  background: var(--gray-300, #CBD5E1);
  border-radius: 999px;
}
.edan-doc-card {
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
.edan-doc-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.edan-doc-origen {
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
.edan-doc-origen.es-edan {
  background: #FFF3E9;
  color: #E67E22;
  border-color: #F6CFA9;
}
.edan-doc-firma {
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
.edan-doc-firma em {
  font-style: normal;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.edan-doc-firma.sig-ok { background: rgba(22, 163, 74, 0.12); color: #15803D; }
.edan-doc-firma.sig-none { background: var(--gray-100); color: var(--gray-500); }
.edan-doc-nombre {
  min-width: 0;
  flex: 1;
  min-height: 32px; /* reserva 2 líneas para que todas las cards midan como el diseño original */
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
.edan-doc-tipo {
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
.edan-doc-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.edan-doc-meta {
  font-size: 10.5px;
  color: var(--gray-500);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  min-width: 0;
}
.edan-doc-acciones {
  display: flex;
  gap: 6px;
  margin-top: auto;
  padding-top: 3px;
}
.edan-doc-btn {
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
.edan-doc-btn > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.edan-doc-btn > svg { flex-shrink: 0; }
.edan-doc-iconos { display: flex; gap: 6px; flex-shrink: 0; }
.edan-doc-iconos .doc-action { width: 28px; height: 28px; }
.edan-spin { animation: edan-spin 0.9s linear infinite; }
@keyframes edan-spin { to { transform: rotate(360deg); } }
.val-con { background: rgba(22, 163, 74, 0.12); color: #16a34a; }
.val-sin { background: rgba(234, 88, 12, 0.12); color: #ea580c; }
.val-err { background: var(--danger-light); color: var(--danger); }
.doc-action { width: 26px; height: 26px; padding: 0; border: none; border-radius: 7px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: transform 0.15s, filter 0.15s; flex-shrink: 0; }
.doc-action:hover { transform: translateY(-1px); }
.btn-descargar { background: #EFF6FF; color: var(--primary-light); }
.btn-descargar:hover { filter: brightness(0.95); }
.btn-eliminar { background: var(--danger-light); color: var(--danger); }
.btn-eliminar:hover { filter: brightness(0.95); }
.btn-firma { background: var(--warning-light, #FEF3C7); color: var(--warning, #B45309); }
.btn-firma:hover { filter: brightness(0.95); }

.btn-outline { background: transparent; border: 1.5px solid var(--primary); color: var(--primary); border-radius: var(--radius-md); padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.btn-outline:hover { background: var(--primary-50); }

.decl-banner { display: flex; gap: 10px; background: var(--warning-light); border: 1px solid var(--warning); border-radius: var(--radius-md); padding: 14px; margin: 16px 24px; font-size: 12px; color: var(--gray-600); line-height: 1.5; }

.item-fotos { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
.foto-thumb { position: relative; width: 96px; height: 96px; border-radius: var(--radius-sm); overflow: hidden; cursor: zoom-in; background: var(--gray-100); }
.foto-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.foto-coords { position: absolute; left: 0; right: 0; bottom: 0; font-size: 9px; color: white; background: rgba(0,0,0,0.55); padding: 2px 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.visor { position: fixed; inset: 0; z-index: 1000; background: rgba(0,0,0,0.92); display: flex; align-items: center; justify-content: center; }
.visor img { max-width: 90vw; max-height: 90vh; border-radius: var(--radius); }
.visor-chip { position: absolute; top: 16px; left: 16px; background: rgba(0,0,0,0.6); color: white; font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 8px; }
.visor-close { position: absolute; top: 12px; right: 16px; background: none; border: none; color: white; font-size: 30px; cursor: pointer; line-height: 1; }
.visor-nav { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(0,0,0,0.5); color: white; border: none; width: 46px; height: 46px; border-radius: 50%; font-size: 26px; cursor: pointer; }
.visor-prev { left: 16px; }
.visor-next { right: 16px; }
.visor-count { position: absolute; bottom: 16px; right: 16px; background: rgba(0,0,0,0.6); color: white; font-size: 12px; padding: 4px 10px; border-radius: 8px; }
.visor-coords { position: absolute; bottom: 16px; left: 16px; display: flex; align-items: center; gap: 6px; background: rgba(0,0,0,0.6); color: white; font-size: 12px; padding: 6px 12px; border-radius: 8px; }

.modal-overlay { position: fixed; inset: 0; z-index: 1000; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; padding: 16px; }

.modal-firma { background: #fff; border-radius: 14px; width: 100%; max-width: 560px; max-height: 90vh; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); overflow: hidden; }
.modal-firma-header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--gray-200); }
.modal-firma-header h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); }
.modal-close { background: none; border: none; font-size: 24px; line-height: 1; color: var(--gray-400); cursor: pointer; }
.modal-firma-body { padding: 18px 20px; overflow: auto; }
.firma-doc-name { font-size: 13px; font-weight: 700; color: var(--gray-800); margin: 0 0 12px; }
.firma-resumen { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 10px; }
.firma-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
.firma-chip.ok { background: #dcfce7; color: #15803d; }
.firma-chip.bad { background: var(--danger-light); color: var(--danger); }
.firma-meta { font-size: 11.5px; color: var(--gray-500); font-weight: 600; }
.firma-mensaje { font-size: 12.5px; color: var(--gray-600); margin: 6px 0 10px; }
.firma-hash { margin-bottom: 12px; }
.firma-hash .fl { display: block; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--gray-400); margin-bottom: 4px; }
.firma-hash code { font-size: 11px; color: var(--gray-600); word-break: break-all; background: var(--gray-100); padding: 6px 8px; border-radius: 6px; display: block; }
.firma-sin-firmas { font-size: 12.5px; color: var(--gray-400); padding: 14px; background: var(--gray-50); border-radius: 8px; text-align: center; }
.firma-card { border: 1px solid var(--gray-200); border-radius: 10px; padding: 12px; margin-bottom: 10px; }
.firma-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.firma-idx { font-size: 12px; font-weight: 700; color: var(--gray-700); }
.firma-estado { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 999px; }
.firma-estado.ok { background: #dcfce7; color: #15803d; }
.firma-estado.bad { background: var(--danger-light); color: var(--danger); }
.firma-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
.firma-item { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.firma-item .fl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gray-400); }
.firma-item .fv { font-size: 12px; color: var(--gray-800); word-break: break-word; }
.firma-checks { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.firma-checks > span { font-size: 10.5px; font-weight: 700; padding: 3px 8px; border-radius: 999px; }
.firma-checks .ok { background: #dcfce7; color: #15803d; }
.firma-checks .bad { background: var(--danger-light); color: var(--danger); }
.firma-checks .na { background: var(--gray-100); color: var(--gray-500); }

.confirm-modal { background: var(--white); border-radius: 16px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25); max-width: 420px; width: 100%; padding: 32px; text-align: center; }
.confirm-icon { width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; background: var(--danger-light); color: var(--danger); border-radius: 14px; }
.confirm-title { font-size: 18px; font-weight: 800; color: var(--gray-900); margin: 0 0 8px; }
.confirm-text { font-size: 14px; color: var(--gray-600); margin: 0 0 4px; line-height: 1.5; }
.confirm-subtext { font-size: 12px; color: var(--gray-400); margin: 0 0 24px; line-height: 1.5; }
.confirm-actions { display: flex; gap: 10px; justify-content: center; }
.confirm-actions .btn { min-width: 120px; justify-content: center; }
.modal { background: var(--white); border-radius: var(--radius-lg); width: 100%; max-width: 460px; max-height: 90vh; overflow: auto; box-shadow: var(--shadow-md); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 18px 20px; border-bottom: 1px solid var(--gray-200); }
.modal-header h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); }
.modal-body { padding: 18px 20px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--gray-200); }
.input-group { margin-bottom: 12px; }
.input-group label { display: block; font-size: 12px; font-weight: 600; color: var(--gray-500); margin-bottom: 5px; }
.input-group label.required::after { content: ' *'; color: var(--danger); font-weight: 700; }
.form-input-italic::placeholder { font-style: italic; color: var(--gray-400); }
.form-input { width: 100%; padding: 9px 12px; border: 1.5px solid var(--gray-200); border-radius: var(--radius); font-size: 13px; font-family: inherit; color: var(--gray-900); background: var(--white); outline: none; }
.form-input:focus { border-color: #C24A22; }
.upload-error { color: var(--danger); font-size: 12px; margin-top: 8px; }

.info-rows { display: flex; flex-direction: column; gap: 10px; }
.info-row { display: flex; justify-content: space-between; align-items: center; font-size: 13px; }
.info-label { color: var(--gray-500); font-size: 12px; }
.info-value { color: var(--gray-800); font-weight: 600; }

.loading-page, .empty-page { text-align: center; padding: 80px 16px; }
.empty-page p { color: var(--gray-500); margin-bottom: 16px; }

@media (max-width: 900px) {
  .detail-layout { grid-template-columns: 1fr; }
  .doc-grid { grid-template-columns: 1fr; }
  .tabla-header, .tabla-row { grid-template-columns: 1fr; }
}
</style>
