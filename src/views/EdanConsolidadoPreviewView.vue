<template>
  <div class="preview-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Vista previa del EDAN consolidado</h1>
        <p class="page-subtitle">Revise los datos antes de consolidar</p>
      </div>
    </div>

    <div class="detail-layout">
      <div class="detail-main">
        <div class="detail-document">

          <div class="doc-header">
            <div class="doc-header-top">
              <div>
                <h2>EDAN CONSOLIDADO</h2>
                <p>SINAGER SAT</p>
              </div>
              <span class="badge">{{ estadoNombre }}</span>
            </div>
            <div class="doc-header-meta">
              <span class="pill">#Previa</span>
              <span v-if="nombreTipoEvento" class="meta-txt">{{ nombreTipoEvento }}</span>
            </div>
          </div>

          <!-- 01. Datos generales -->
          <div class="doc-section">
            <h3><span class="section-num">01</span> Datos generales</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Código EDAN</label><span>Pendiente de asignación</span></div>
              <div class="doc-field"><label>Tipo de evento</label><span>{{ nombreTipoEvento || '-' }}</span></div>
              <div class="doc-field"><label>Departamento</label><span>{{ geoDepto }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ geoProvincia }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ geoMunicipio }}</span></div>
              <div class="doc-field"><label>Fecha llenado</label><span>{{ formatDate(verFechaLlenado) }}</span></div>
              <div class="doc-field"><label>Fecha evento</label><span>{{ formatDate(verFechaEvento) }}</span></div>
              <div class="doc-field"><label>Hora evento</label><span>{{ formatHora(verHoraEvento) }}</span></div>
              <div class="doc-field"><label>Localidades afectadas</label><span>{{ n(localidades.length) }}</span></div>
              <div class="doc-field"><label>Responsable</label><span>{{ respNombre }}</span></div>
              <div class="doc-field"><label>Fono</label><span>{{ respFono }}</span></div>
            </div>
            <p class="doc-sub">Localidades a consolidar</p>
            <div class="locs-table">
              <div class="locs-table-row locs-table-head">
                <span>Localidad</span><span>Tipo</span><span>Estado</span>
              </div>
              <div v-for="(l, i) in localidades" :key="'tbl-' + i" class="locs-table-row">
                <span>{{ etiqueta(l) || 'Localidad ' + inc1(i) }}</span>
                <span>{{ tipoLocalidadNombre(l) }}</span>
                <span>{{ localidadEstado(l) }}</span>
              </div>
            </div>
          </div>

          <!-- 02. Totales -->
          <div class="doc-section" v-if="localidades.length">
            <h3><span class="section-num">02</span> Información total población afectada y damnificada</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Población afectada</label><span>{{ n(totalPoblacion) }}</span></div>
              <div class="doc-field"><label>Familias afectadas</label><span>{{ n(totalFamilias) }}</span></div>
              <div class="doc-field"><label>Familias damnificadas</label><span>{{ n(totalDamnificadas) }}</span></div>
            </div>
          </div>

          <!-- 03. Impacto en la población -->
          <div class="doc-section" v-if="flags.s03 && locsPoblacion.length">
            <h3><span class="section-num">03</span> Impacto en la población</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Fallecidos</label><span class="danger">{{ n(total.fallecidos) }}</span></div>
              <div class="doc-field"><label>Heridos</label><span>{{ n(total.heridos) }}</span></div>
              <div class="doc-field"><label>Desaparecidos</label><span class="danger">{{ n(total.desaparecidos) }}</span></div>
            </div>
            <p class="doc-sub">Necesidades de primera respuesta</p>
            <div class="impact-tags">
              <span v-if="anyPrimeraRespuesta('busqueda')" class="tag">Búsqueda</span>
              <span v-if="anyPrimeraRespuesta('salvamento')" class="tag">Salvamento</span>
              <span v-if="anyPrimeraRespuesta('evacuacion')" class="tag">Evacuación</span>
              <span v-if="!anyPrimeraRespuesta('busqueda') && !anyPrimeraRespuesta('salvamento') && !anyPrimeraRespuesta('evacuacion')" class="tag tag-empty">Ninguna seleccionada</span>
            </div>
            <div v-for="(l, li) in locsPoblacion" :key="'pob-' + li" class="bloque-localidad">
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
                <p class="doc-sub" style="margin-top:10px">Necesidades de primera respuesta (esta localidad)</p>
                <div class="impact-tags">
                  <span v-if="l.necesidadPrimeraRespuesta.busqueda" class="tag">Búsqueda</span>
                  <span v-if="l.necesidadPrimeraRespuesta.salvamento" class="tag">Salvamento</span>
                  <span v-if="l.necesidadPrimeraRespuesta.evacuacion" class="tag">Evacuación</span>
                  <span v-if="!l.necesidadPrimeraRespuesta.busqueda && !l.necesidadPrimeraRespuesta.salvamento && !l.necesidadPrimeraRespuesta.evacuacion" class="tag tag-empty">Ninguna seleccionada</span>
                </div>
                <div v-if="l.necesidadPrimeraRespuesta.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ l.necesidadPrimeraRespuesta.observaciones }}</span></div>
              </template>
            </div>
          </div>

          <!-- 04. Impacto en la salud -->
          <div class="doc-section" v-if="flags.s04 && locsSalud.length">
            <h3><span class="section-num">04</span> Impacto en la salud</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Establecimientos</label><span>{{ n(total.salud) }}</span></div>
              <div class="doc-field"><label>Médicos</label><span>{{ n(total.medicos) }}</span></div>
              <div class="doc-field"><label>Enfermeras</label><span>{{ n(total.enfermeras) }}</span></div>
              <div class="doc-field"><label>Otros</label><span>{{ n(total.otros) }}</span></div>
            </div>
            <div v-for="(l, li) in locsSalud" :key="'sal-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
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
                <div class="item-fotos" v-if="fotoDe(l, 'establecimientosSalud', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'establecimientosSalud', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'establecimientosSalud', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
              </div>
              <template v-if="aplicaNecesidadesSalud">
                <p class="doc-sub">Necesidades en salud</p>
                <template v-if="l.necesidadSalud">
                  <div class="impact-tags">
                    <span v-if="l.necesidadSalud.botiquines" class="tag">Botiquín</span>
                  </div>
                  <div v-if="l.necesidadSalud.numeroPersonas > 0" class="card-row" style="margin-top:8px"><span class="card-label">Personas (atención inmediata)</span><span>{{ n(l.necesidadSalud.numeroPersonas) }}</span></div>
                  <div v-if="l.necesidadSalud.otrasNecesidades" class="card-row"><span class="card-label">Otras necesidades</span><span>{{ l.necesidadSalud.otrasNecesidades }}</span></div>
                  <div v-if="l.necesidadSalud.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ l.necesidadSalud.observaciones }}</span></div>
                </template>
                <p v-else class="sin-registros">Sin registros.</p>
              </template>
            </div>
          </div>

          <!-- 05. Impacto en infraestructuras -->
          <div class="doc-section" v-if="flags.s05 && locsInfra.length">
            <h3><span class="section-num">05</span> Impacto en infraestructuras</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Vías y puentes</label><span>{{ n(total.vias) }}</span></div>
              <div class="doc-field"><label>Km dañados</label><span>{{ formatoKm(total.kmDanio) }}</span></div>
              <div class="doc-field"><label>Infraestructura pública</label><span>{{ n(total.infraPublica) }}</span></div>
            </div>
            <div v-for="(l, li) in locsInfra" :key="'inf-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p class="doc-sub">Vías y puentes ({{ l.danosViales?.length || 0 }})</p>
              <p v-if="!l.danosViales?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(d, i) in l.danosViales" :key="'vial-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Vía</span><span>{{ d.viaPuente || d.tipo || (d.puente ? 'Puente' : (d.via ? 'Vía' : '-')) }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Tramo</label><span>{{ d.tramo || '-' }}</span></div>
                  <div class="doc-field"><label>Km dañados</label><span>{{ formatoKm(d.kmDanio) }}</span></div>
                </div>
                <div class="impact-tags" style="margin-top:6px">
                  <span v-if="d.danoParcial" class="tag">Parcial</span>
                  <span v-if="d.danoTotal" class="tag tag-danger">Total</span>
                </div>
                <div v-if="d.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ d.observaciones }}</span></div>
                <div class="item-fotos" v-if="fotoDe(l, 'danosViales', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosViales', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosViales', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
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
                <div class="item-fotos" v-if="fotoDe(l, 'danosInfraPublica', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosInfraPublica', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosInfraPublica', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 06. Impacto en servicios básicos -->
          <div class="doc-section" v-if="flags.s06 && locsServicios.length">
            <h3><span class="section-num">06</span> Impacto en servicios básicos</h3>
            <div class="doc-grid" v-if="total.servicios > 0">
              <div class="doc-field"><label>Servicios con daños</label><span>{{ n(total.servicios) }}</span></div>
            </div>
            <div v-for="(l, li) in locsServicios" :key="'serv-' + li" class="bloque-localidad">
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
                  <div class="item-fotos" v-if="fotoDe(l, 'serviciosBasicos', i).length">
                    <div v-for="(f, fi) in fotoDe(l, 'serviciosBasicos', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'serviciosBasicos', i, fi)">
                      <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                      <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                    </div>
                  </div>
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

          <!-- 07. Impacto en educación -->
          <div class="doc-section" v-if="flags.s07 && locsEducacion.length">
            <h3><span class="section-num">07</span> Impacto en educación</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Unidades educativas</label><span>{{ n(total.educacion) }}</span></div>
              <div class="doc-field"><label>Estudiantes</label><span>{{ n(total.estudiantes) }}</span></div>
              <div class="doc-field"><label>Profesores</label><span>{{ n(total.profesores) }}</span></div>
              <div class="doc-field"><label>Administrativos</label><span>{{ n(total.administrativos) }}</span></div>
            </div>
            <div v-for="(l, li) in locsEducacion" :key="'edu-' + li" class="bloque-localidad">
              <p class="lugar-tag">Lugar {{ inc1(li) }}<template v-if="etiqueta(l)"> · {{ etiqueta(l) }}</template></p>
              <p v-if="!l.unidadesEducativas?.length" class="sin-registros">Sin registros.</p>
              <div v-for="(u, i) in l.unidadesEducativas" :key="'ed-' + i" class="detail-card">
                <div class="card-row"><span class="card-label">Unidad</span><span>{{ u.nombreEstablecimiento || '-' }}</span></div>
                <div class="doc-grid">
                  <div class="doc-field"><label>Comunidad</label><span>{{ u.comunidad || '-' }}</span></div>
                  <div class="doc-field"><label>Estudiantes</label><span>{{ n(u.estudiantes) }}</span></div>
                  <div class="doc-field"><label>Profesores</label><span>{{ n(u.profesores) }}</span></div>
                  <div class="doc-field"><label>Administrativos</label><span>{{ n(u.administrativos) }}</span></div>
                  <div class="doc-field"><label>Total afectados</label><span>{{ n(u.totalAfectados ?? (na(u.estudiantes) + na(u.profesores) + na(u.administrativos))) }}</span></div>
                </div>
                <div class="impact-tags" style="margin-top:6px">
                  <span v-if="u.danoParcial" class="tag">Daño parcial</span>
                  <span v-if="u.danoTotal" class="tag tag-danger">Daño total</span>
                  <span v-if="u.suspensionClases" class="tag">Suspensión de clases</span>
                  <span v-if="u.perdidaMaterial" class="tag">Pérdida de material educativo</span>
                  <span v-if="u.funcionaAlbergue" class="tag">Funciona como albergue</span>
                </div>
                <div v-if="u.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ u.observaciones }}</span></div>
                <div class="item-fotos" v-if="fotoDe(l, 'unidadesEducativas', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'unidadesEducativas', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'unidadesEducativas', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 08. Impacto en viviendas -->
          <div class="doc-section" v-if="flags.s08 && locsVivienda.length">
            <h3><span class="section-num">08</span> Impacto en viviendas</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Viviendas con daño parcial</label><span>{{ n(total.vivParcial) }}</span></div>
              <div class="doc-field"><label>Viviendas con daño total</label><span class="danger">{{ n(total.vivTotal) }}</span></div>
            </div>
            <div v-for="(l, li) in locsVivienda" :key="'viv-' + li" class="bloque-localidad">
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
                <div class="item-fotos" v-if="fotoDe(l, 'danosVivienda', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosVivienda', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosVivienda', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 09. Impacto agropecuario -->
          <div class="doc-section" v-if="flags.s09 && locsAgro.length">
            <h3><span class="section-num">09</span> Impacto agropecuario</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Cultivos dañados</label><span>{{ n(total.cultivos) }}</span></div>
              <div class="doc-field"><label>Animales afectados</label><span>{{ n(total.animalesAfectados) }}</span></div>
              <div class="doc-field"><label>Animales muertos</label><span class="danger">{{ n(total.animalesMuertos) }}</span></div>
              <div class="doc-field"><label>Infraestructura productiva</label><span>{{ n(total.infraProductiva) }}</span></div>
            </div>
            <div v-for="(l, li) in locsAgro" :key="'agr-' + li" class="bloque-localidad">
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
                <div class="item-fotos" v-if="fotoDe(l, 'danosAgricultura', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosAgricultura', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosAgricultura', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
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
                <div class="item-fotos" v-if="fotoDe(l, 'danosPecuarios', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'danosPecuarios', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'danosPecuarios', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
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
                <div class="item-fotos" v-if="fotoDe(l, 'infraProductiva', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'infraProductiva', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'infraProductiva', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 10. Impacto en protección -->
          <div class="doc-section" v-if="flags.s10 && locsProteccion.length">
            <h3><span class="section-num">10</span> Impacto en protección</h3>
            <div v-for="(l, li) in locsProteccion" :key="'prot-' + li" class="bloque-localidad">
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
          <div class="doc-section" v-if="flags.s11 && locsHumanitarias.length">
            <h3><span class="section-num">11</span> Necesidades humanitarias</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Localidades</label><span>{{ n(total.huLocalidades) }}</span></div>
              <div class="doc-field"><label>Con alimentos</label><span>{{ n(total.huAlimentos) }}</span></div>
              <div class="doc-field"><label>Con refugio/vivienda</label><span>{{ n(total.huRefugio) }}</span></div>
              <div class="doc-field"><label>Con ropa de cama</label><span>{{ n(total.huRopaCama) }}</span></div>
              <div class="doc-field"><label>Almacenamiento agua</label><span>{{ n(total.huAgua) }}</span></div>
              <div class="doc-field"><label>Baños</label><span>{{ n(total.huBanos) }}</span></div>
            </div>
            <div v-for="(l, li) in locsHumanitarias" :key="'hu-' + li" class="bloque-localidad">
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

          <!-- 12. Responsable -->
          <div class="doc-section">
            <h3><span class="section-num">12</span> Responsable</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Nombre</label><span>{{ respNombre }}</span></div>
              <div class="doc-field"><label>Cargo</label><span>{{ respCargo }}</span></div>
              <div class="doc-field"><label>Fono</label><span>{{ respFono }}</span></div>
              <div class="doc-field"><label>Correo</label><span>{{ respCorreo }}</span></div>
              <div class="doc-field"><label>Carnet</label><span>{{ auth.carnet || '-' }}</span></div>
              <div class="doc-field"><label>Comunidad</label><span>{{ auth.comunidad || '-' }}</span></div>
              <div class="doc-field"><label>Departamento</label><span>{{ geoDepto }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ geoProvincia }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ geoMunicipio }}</span></div>
            </div>
          </div>

          <!-- Localidades -->
          <div class="panel">
            <div class="panel-header" @click="localidadesExpanded = !localidadesExpanded">
              <span class="panel-icon-box">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
              </span>
              <span class="panel-title">Localidades ({{ localidades.length }})</span>
              <svg class="chevron" width="18" height="18" :style="{ transform: localidadesExpanded ? 'rotate(180deg)' : '' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
            <template v-if="localidadesExpanded">
              <p v-if="!localidades.length" class="sin-registros">Sin localidades seleccionadas.</p>
              <div v-for="(l, i) in localidades" :key="'loc-' + i" class="localidad-row" @click="toggleLocalidad(l)">
                <span class="localidad-dot" :style="{ background: localidadEstadoColor(localidadEstado(l)) }"></span>
                <span class="localidad-nombre">{{ etiqueta(l) || 'Localidad ' + inc1(i) }}</span>
                <span class="localidad-estado" :style="{ color: localidadEstadoColor(localidadEstado(l)) }">{{ localidadEstado(l) }}</span>
                <svg class="chevron" width="18" height="18" :style="{ transform: expandedLocales.has(claveLocalidad(l)) ? 'rotate(90deg)' : '' }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
              </div>
              <div v-if="localidadSeleccionada" class="localidad-preview">
                <p class="doc-sub">{{ etiqueta(localidadSeleccionada) || 'Localidad' }}</p>
                <div class="doc-grid">
                  <div class="doc-field"><label>Tipo localidad</label><span>{{ tipoLocalidadNombre(localidadSeleccionada) }}</span></div>
                  <div class="doc-field"><label>Estado</label><span>{{ localidadEstado(localidadSeleccionada) }}</span></div>
                  <div class="doc-field"><label>Fecha llenado</label><span>{{ formatDate(localidadSeleccionada.fechaLlenado || localidadSeleccionada.fecha_llenado) }}</span></div>
                  <div class="doc-field"><label>Fecha evento</label><span>{{ formatDate(localidadSeleccionada.fechaEvento || localidadSeleccionada.fecha_evento) }}</span></div>
                  <div class="doc-field"><label>Hora evento</label><span>{{ formatHora(localidadSeleccionada.horaEvento || localidadSeleccionada.hora_evento) }}</span></div>
                  <div class="doc-field"><label>Responsable</label><span>{{ localidadSeleccionada.responsable?.nombre || localidadSeleccionada.nombreAlcalde || '-' }}</span></div>
                </div>
                <p class="doc-sub">Impactos</p>
                <div class="impact-tags">
                  <span v-if="localidadSeleccionada.impPoblacion" class="tag tag-orange">Población</span>
                  <span v-if="localidadSeleccionada.impSalud" class="tag tag-red">Salud</span>
                  <span v-if="localidadSeleccionada.impInfraestructura" class="tag tag-blue">Infraestructura</span>
                  <span v-if="localidadSeleccionada.impServicios" class="tag tag-yellow">Servicios</span>
                  <span v-if="localidadSeleccionada.impEducacion" class="tag tag-green">Educación</span>
                  <span v-if="localidadSeleccionada.impVivienda" class="tag tag-purple">Vivienda</span>
                  <span v-if="localidadSeleccionada.impAgropecuario" class="tag tag-orange">Agropecuario</span>
                  <span v-if="localidadSeleccionada.impProteccion" class="tag tag-red">Protección</span>
                  <span v-if="localidadSeleccionada.impNecesidades || localidadSeleccionada.impNecesidadHumanitaria" class="tag tag-yellow">Necesidades</span>
                </div>
              </div>
            </template>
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

        <p v-if="!puedeConsolidar" class="sin-tipo-aviso">Para consolidar se requiere un tipo de evento válido en las localidades seleccionadas.</p>

        <div class="doc-footer-actions">
          <button type="button" class="btn btn-ghost" @click="salirPreview">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            Salir
          </button>
          <button type="button" class="btn btn-success" :disabled="consolidando || !puedeConsolidar" @click="consolidar">
            {{ consolidando ? 'Consolidando...' : 'Confirmar consolidación' }}
          </button>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="detail-sidebar">
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;color:var(--gray-800)">Resumen</h3>
            <div class="info-rows">
              <div class="info-row"><span class="info-label">Previa</span><span class="info-value">#Previa</span></div>
              <div class="info-row"><span class="info-label">Estado</span><span class="badge">{{ estadoNombre }}</span></div>
              <div class="info-row"><span class="info-label">Localidades</span><span class="info-value">{{ localidades.length }}</span></div>
              <div class="info-row"><span class="info-label">Población</span><span class="info-value">{{ n(totalPoblacion) }}</span></div>
              <div class="info-row"><span class="info-label">Familias</span><span class="info-value">{{ n(totalFamilias) }}</span></div>
              <div class="info-row"><span class="info-label">Damnificadas</span><span class="info-value">{{ n(totalDamnificadas) }}</span></div>
              <div class="info-row"><span class="info-label">Fecha evento</span><span class="info-value">{{ formatDate(verFechaEvento) }}</span></div>
            </div>
          </div>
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
  </div>

  <!-- ═══════ MODAL CONFIRMAR CONSOLIDACIÓN ═══════ -->
  <div v-if="showConfirmModal" class="modal-overlay" @click.self="showConfirmModal = false">
    <div class="confirm-modal">
      <div class="confirm-icon">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
      </div>
      <h3 class="confirm-title">Consolidar EDAN</h3>
      <p class="confirm-text">
        Se consolidará un EDAN municipal con <b>{{ localidades.length }} localidad{{ localidades.length === 1 ? '' : 'es' }}</b> del evento
        <b>{{ nombreTipoEvento }}</b>.
      </p>
      <p class="confirm-subtext">Esta acción creará un documento EDAN consolidado que podrá ser revisado y descargado desde la lista de EDANs.</p>
      <div class="confirm-actions">
        <button type="button" class="btn btn-ghost" @click="showConfirmModal = false">Cancelar</button>
        <button type="button" class="btn btn-success" :disabled="consolidando" @click="confirmarConsolidacion">
          <svg v-if="!consolidando" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          <div v-else class="loading-spinner" style="width:14px;height:14px;border-width:2px"></div>
          {{ consolidando ? 'Consolidando...' : 'Confirmar' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useUgrStore } from '../stores/ugr'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { edanV2Service } from '../api/edanV2'
import { listarFotos, urlDescargaFoto, descargarFotoBlob, limpiarFotoCache } from '../api/fotosEdan'
import { filtrarFotosDeItem, coordsDeFoto } from '../utils/fotoItems'
import { toCamelCase } from '../utils/camelCase'
import { parseFechaLocal } from '../utils/fechas'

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

const router = useRouter()
const auth = useAuthStore()
const ugr = useUgrStore()
const catalogos = useCatalogosStore()

const localidades = ref<any[]>([])
const consolidando = ref(false)

/** Fotos por localidad: metadata v2 (`GET /edan/fotografias` o `completo.fotos`). */
const fotosPorLocalidad = ref<Record<string, any[]>>({})
/** objectURL por uuid de fotografía (descarga v2 con Bearer + caché). */
const fotoUrlPorUuid = ref<Record<string, string>>({})
const activa = ref<VisorState | null>(null)

const localidadesExpanded = ref(false)
const expandedLocales = ref<Set<string>>(new Set())
const localidadSeleccionada = ref<any>(null)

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

const estadoNombre = 'Aprobado UGR'

const primera = computed(() => localidades.value[0] || null)

const nombreTipoEvento = computed(() =>
  String(primera.value?.tipoEvento?.nombre || primera.value?.tipoEventoNombre || ''))

const idTipoEvento = computed(() => {
  for (const l of localidades.value) {
    const v = l?.idTipoEvento ?? l?.id_tipo_evento
    if (v != null) return Number(v)
  }
  return null
})

const verFechaLlenado = computed(() => primera.value?.fechaLlenado || primera.value?.fecha_llenado || '')
const verFechaEvento = computed(() => primera.value?.fechaEvento || primera.value?.fecha_evento || '')
const verHoraEvento = computed(() => primera.value?.horaEvento || primera.value?.hora_evento || '')

const totalPoblacion = computed(() =>
  localidades.value.reduce((acc, l: any) => acc + (Number(l.totalPoblacionAfectada ?? l.total_poblacion_afectada) || 0), 0))
const totalFamilias = computed(() =>
  localidades.value.reduce((acc, l: any) => acc + (Number(l.totalFamiliasAfectadas ?? l.total_familias_afectadas) || 0), 0))
const totalDamnificadas = computed(() =>
  localidades.value.reduce((acc, l: any) => acc + (Number(l.totalFamiliasDamnificadas ?? l.total_familias_damnificadas) || 0), 0))

const puedeConsolidar = computed(() => localidades.value.length > 0 && idTipoEvento.value != null)

function nombreGeo(v: any): string {
  if (v && typeof v === 'object') return String(v.nombre || v.name || '').trim()
  const s = String(v ?? '').trim()
  if (!s || s === '0' || s === 'null' || s === 'undefined') return ''
  return s
}
function resolverGeo(list: any[], id: any, ...keys: string[]): string {
  const n = Number(id)
  if (!n) return ''
  const item = (list || []).find((x: any) => keys.some(k => Number(x?.[k]) === n))
  return nombreGeo(item?.nombre)
}
const geoNombres = ref<{dep:string;prov:string;muni:string}>({dep:'',prov:'',muni:''})
async function cargarGeoNombres() {
  const l: any = primera.value || {}
  const idDep = Number(l.idDepartamento ?? l.id_departamento ?? 0)
  const idProv = Number(l.idProvincia ?? l.id_provincia ?? 0)
  const idMun = Number(l.idMunicipio ?? l.id_municipio ?? 0)
  try {
    if (idDep && !geoNombres.value.dep) {
      const deps = catalogos.departamentos?.length ? catalogos.departamentos : await catalogosService.getDepartamentos().catch(()=>[])
      const d: any = (deps as any[]).find((x:any)=>Number(x.id_departamento ?? x.idDepartamento ?? x.id)===idDep)
      geoNombres.value.dep = nombreGeo(d?.nombre)
    }
    if (idDep && idProv && !geoNombres.value.prov) {
      const provs = await catalogosService.getProvincias(idDep).catch(()=>[])
      const p: any = (provs as any[]).find((x:any)=>Number(x.id_provincia ?? x.idProvincia ?? x.id)===idProv)
      geoNombres.value.prov = nombreGeo(p?.nombre)
    }
    if (idDep && idProv && idMun && !geoNombres.value.muni) {
      const munis = await catalogosService.getMunicipios(idProv, idDep).catch(()=>[])
      const m: any = (munis as any[]).find((x:any)=>Number(x.id_municipio ?? x.idMunicipio ?? x.id)===idMun)
      geoNombres.value.muni = nombreGeo(m?.nombre)
    }
  } catch { /* fallback a auth */ }
}

const geoDepto = computed(() => {
  const l: any = primera.value || {}
  const directo = nombreGeo(l.departamentoNombre || l.departamento_nombre || l.nombreDepartamento || l.nombre_departamento || (typeof l.departamento === 'string' ? l.departamento : l.departamento?.nombre))
  if (directo) return directo
  const id = l.idDepartamento ?? l.id_departamento ?? l.departamento?.id ?? l.departamento?.id_departamento
  return resolverGeo(catalogos.departamentos, id, 'id', 'id_departamento') || nombreGeo(geoNombres.value.dep) || nombreGeo(auth.departamentoNombre) || '-'
})
const geoProvincia = computed(() => {
  const l: any = primera.value || {}
  const directo = nombreGeo(l.provinciaNombre || l.provincia_nombre || l.nombreProvincia || l.nombre_provincia || (typeof l.provincia === 'string' ? l.provincia : l.provincia?.nombre))
  if (directo) return directo
  const id = l.idProvincia ?? l.id_provincia ?? l.provincia?.id ?? l.provincia?.id_provincia
  return resolverGeo(catalogos.provincias, id, 'id', 'id_provincia') || nombreGeo(geoNombres.value.prov) || nombreGeo(auth.provinciaNombre) || '-'
})
const geoMunicipio = computed(() => {
  const l: any = primera.value || {}
  const directo = nombreGeo(l.municipioNombre || l.municipio_nombre || l.nombreMunicipio || l.nombre_municipio || (typeof l.municipio === 'string' ? l.municipio : l.municipio?.nombre))
  if (directo) return directo
  const id = l.idMunicipio ?? l.id_municipio ?? l.municipio?.id ?? l.municipio?.id_municipio
  return resolverGeo(catalogos.municipios, id, 'id', 'id_municipio') || nombreGeo(geoNombres.value.muni) || nombreGeo(auth.municipioNombre) || '-'
})

const respNombre = computed(() => String(auth.nombre || '') || '-')
const respCargo = computed(() => String(auth.cargo || '') || '-')
const respFono = computed(() => String(auth.celular || '') || '-')
const respCorreo = computed(() => String(auth.correo || '') || '-')

/* Mapeo wizard/pageview -> flags (espejo de SECCION_FLAGS en edanDocumento.ts).
   Se usan los 9 `grup_*` (grupo sectorial revisado) Y los 14 `imp_*`
   (impacto detallado) de la cabecera: una localidad pertenece a la sección
   si cualquiera de estos flags está en true. */
const FLAGS_POR_SECCION: Record<string, string[]> = {
  s03: ['grupPoblacion', 'impPoblacion', 'impImpactoPoblacion', 'impPrimeraRespuesta'],
  s04: ['grupSalud', 'impSalud', 'impSaludEstablecimientos', 'impNecesidadSalud'],
  s05: ['grupInfraestructura', 'impInfraestructura', 'impDanosViales', 'impDanosInfraPublica'],
  s06: ['grupServicios', 'impServicios', 'impServiciosBasicos'],
  s07: ['grupEducacion', 'impEducacion', 'impUnidadesEducativas'],
  s08: ['grupVivienda', 'impVivienda', 'impDanosVivienda'],
  s09: ['grupAgropecuario', 'impAgropecuario', 'impDanosAgricultura', 'impDanosPecuarios', 'impInfraProductiva'],
  s10: ['grupProteccion', 'impProteccion'],
  s11: ['grupNecesidades', 'impNecesidadHumanitaria', 'impNecesidades']
}

function tieneFlagSeccion(l: any, keys: string[]): boolean {
  return keys.some(k => !!l[k])
}

const flags = computed(() => {
  const locs = localidades.value
  const out: Record<string, boolean> = {}
  for (const [sec, keys] of Object.entries(FLAGS_POR_SECCION)) {
    out[sec] = locs.some((l: any) => tieneFlagSeccion(l, keys))
  }
  return out
})

const locsPoblacion = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s03)))
const locsSalud = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s04)))
const locsInfra = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s05)))
const locsServicios = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s06)))
const locsEducacion = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s07)))
const locsVivienda = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s08)))
const locsAgro = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s09)))
const locsProteccion = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s10)))
const locsHumanitarias = computed(() => localidades.value.filter((l: any) => tieneFlagSeccion(l, FLAGS_POR_SECCION.s11)))

const total = computed(() => {
  let fallecidos = 0, heridos = 0, desaparecidos = 0
  let salud = 0, medicos = 0, enfermeras = 0, otros = 0
  let vias = 0, kmDanio = 0, infraPublica = 0, educacion = 0
  let estudiantes = 0, profesores = 0, administrativos = 0
  let vivParcial = 0, vivTotal = 0
  let cultivos = 0, animalesAfectados = 0, animalesMuertos = 0, infraProductiva = 0
  let servicios = 0
  localidades.value.forEach((l: any) => {
    ;(l.impactoPoblacion || []).forEach((i: any) => {
      fallecidos += n(i.fallecidos); heridos += n(i.heridos); desaparecidos += n(i.desaparecidos)
    })
    ;(l.establecimientosSalud || []).forEach((s: any) => {
      medicos += n(s.medicosAfectados); enfermeras += n(s.enfermerasAfectados ?? s.enfermerasAfectadas); otros += n(s.otrosAfectados)
    })
    salud += (l.establecimientosSalud || []).length
    vias += (l.danosViales || []).length
    ;(l.danosViales || []).forEach((d: any) => { kmDanio += n(d.kmDanio) })
    infraPublica += (l.danosInfraPublica || []).length
    educacion += (l.unidadesEducativas || []).length
    ;(l.unidadesEducativas || []).forEach((u: any) => {
      estudiantes += n(u.estudiantes); profesores += n(u.profesores); administrativos += n(u.administrativos)
    })
    if (Array.isArray(l.serviciosBasicos)) servicios += l.serviciosBasicos.length
    else if (l.serviciosBasicos) {
      servicios += ['luzElectrica', 'aguaPotable', 'alcantarillado', 'gasDomiciliario', 'telecomunicaciones']
        .filter((k: string) => l.serviciosBasicos[k]).length
    }
    ;(l.danosVivienda || []).forEach((v: any) => { vivParcial += n(v.danoParcial); vivTotal += n(v.danoTotal) })
    cultivos += (l.danosAgricultura || []).length
    ;(l.danosPecuarios || []).forEach((p: any) => { animalesAfectados += n(p.animalesAfectados); animalesMuertos += n(p.animalesMuertos) })
    infraProductiva += (l.infraProductiva || []).length
  })
  return {
    fallecidos, heridos, desaparecidos,
    salud, medicos, enfermeras, otros, vias, kmDanio, infraPublica, educacion,
    estudiantes, profesores, administrativos,
    vivParcial, vivTotal,
    cultivos, animalesAfectados, animalesMuertos, infraProductiva, servicios,
    huLocalidades: locsHumanitarias.value.length,
    huAlimentos: locsHumanitarias.value.filter((l: any) => l.necesidadHumanitaria?.alimentos).length,
    huRefugio: locsHumanitarias.value.filter((l: any) => l.necesidadHumanitaria?.refugioVivienda).length,
    huRopaCama: locsHumanitarias.value.filter((l: any) => l.necesidadHumanitaria?.ropaCama).length,
    huAgua: locsHumanitarias.value.filter((l: any) => l.necesidadHumanitaria?.almacenamientoAgua).length,
    huBanos: locsHumanitarias.value.filter((l: any) => l.necesidadHumanitaria?.banos).length
  }
})

function anyPrimeraRespuesta(key: string): boolean {
  return locsPoblacion.value.some((l: any) => !!l.necesidadPrimeraRespuesta?.[key])
}

function gruposFiltrados(l: any): any[] {
  const grupos = Array.isArray(l.proteccion) ? l.proteccion : []
  return grupos.filter((g: any) =>
    n(g.mujeres) > 0 || n(g.hombres) > 0 || n(g.total) > 0 ||
    !!g.apoyoPsicologico || !!g.reposicionDocumentos)
}

const HU_OBS: Array<[string, string]> = [
  ['obsAlimentos', 'Alimentos'],
  ['obsRefugioVivienda', 'Refugio / vivienda'],
  ['obsRopaCama', 'Ropa de cama'],
  ['obsArticulosHigiene', 'Artículos de higiene'],
  ['obsArticulosCocina', 'Artículos de cocina'],
  ['obsPrendasVestir', 'Prendas de vestir'],
  ['obsHerramientas', 'Herramientas'],
  ['obsAlmacenamientoAgua', 'Almacenamiento de agua'],
  ['obsBanos', 'Baños']
]

function huObservaciones(l: any): Array<{ label: string; value: string }> {
  const nh = l?.necesidadHumanitaria || {}
  return HU_OBS
    .filter(([key]) => nh[key])
    .map(([key, label]) => ({ label, value: String(nh[key]) }))
}

const aplicaNecesidadesSalud = computed(() => {
  const t = nombreTipoEvento.value.trim().toLowerCase()
    .replace(/[á]/g, 'a').replace(/[é]/g, 'e').replace(/[í]/g, 'i')
    .replace(/[ó]/g, 'o').replace(/[ú]/g, 'u')
  return t.includes('incendio') || t.includes('inundacion') || t.includes('sequia')
})

/* ── Fotos ── */

function claveLocalidad(l: any): string {
  return String(l?.idEdanLocalidad ?? l?.id_edan_localidad ?? l?.idLocalidad ?? l?.id ?? l?.id_localidad ?? l?.idLocal ?? '')
}

/* ── Fotos (v2 por uuid: metadata + /edan/fotografias/{uuid}/descargar) ── */

function fotosDeLocalidad(l: any): any[] {
  return fotosPorLocalidad.value[claveLocalidad(l)] || []
}

/**
 * Fotos de un ítem: se enlazan por el uuid de su fila DUEÑA, que puede ser
 * una hija 1:N del ítem (la foto de una vivienda se registra con
 * `tipo_entidad='vivienda'` y el uuid de `viviendas[j]`, nunca el del padre)
 * o por la `ruta_archivo` espejada en esa fila.
 */
function fotoDe(l: any, section: string, index: unknown): PhotoEntry[] {
  const idx = Number(index) || 0
  const arr = l?.[section]
  const item = Array.isArray(arr) ? arr[idx] : undefined
  if (!item) return []
  const out: PhotoEntry[] = []
  for (const f of filtrarFotosDeItem(item, fotosDeLocalidad(l))) {
    const uuid = String(f?.uuidFotografia ?? f?.uuid_fotografia ?? '')
    const url = uuid ? (fotoUrlPorUuid.value[uuid] || '') : ''
    if (!url) continue
    const c = coordsDeFoto(item, f)
    out.push({ url, lat: c.lat, lon: c.lon, precision: 0 })
  }
  return out
}

/**
 * Carga la metadata de fotos por localidad (`completo.fotos`; si no trae,
 * fallback `GET /edan/fotografias?id_edan_localidad={uuid|id}`) y descarga
 * los blobs por uuid con la cola/caché de `api/fotosEdan.ts`.
 */
async function loadFotos() {
  await Promise.all(localidades.value.map(async (l: any) => {
    const clave = claveLocalidad(l)
    let filas = Array.isArray(l?.fotos) ? l.fotos : []
    if (!filas.length) {
      const uuidLoc = String(l?.uuidEdanLocalidad || l?.uuid_edan_localidad || '')
      const idLoc = Number(l?.idEdanLocalidad || l?.id_edan_localidad) || undefined
      if (uuidLoc || idLoc) {
        try {
          const { items } = await listarFotos({ id_edan_localidad: uuidLoc || idLoc })
          filas = items
        } catch {
          filas = []
        }
      }
    }
    fotosPorLocalidad.value = { ...fotosPorLocalidad.value, [clave]: filas }
  }))
  const filasUnicas = new Map<string, any>()
  Object.values(fotosPorLocalidad.value).forEach((filas) => {
    for (const f of filas || []) {
      const u = String(f?.uuidFotografia || f?.uuid_fotografia || '')
      if (u && !filasUnicas.has(u)) filasUnicas.set(u, f)
    }
  })
  await Promise.all(Array.from(filasUnicas.values()).map(async (f) => {
    const uuid = String(f.uuidFotografia || f.uuid_fotografia)
    const url = await descargarFotoBlob(urlDescargaFoto(f))
    if (url) fotoUrlPorUuid.value = { ...fotoUrlPorUuid.value, [uuid]: url }
  }))
}

/** Enriquece `impactoPoblacion` con `rango` desde el catálogo `GET /edan/grupo-etario`. */
function enriquecerGruposEtarios() {
  const mapa = new Map<string, string>()
  for (const c of catalogos.gruposEtarios as any[]) {
    mapa.set(String(c?.idGrupoEtario ?? c?.id_grupo_etario), String(c?.nombre ?? ''))
  }
  localidades.value = localidades.value.map((l: any) => ({
    ...l,
    impactoPoblacion: Array.isArray(l?.impactoPoblacion)
      ? l.impactoPoblacion.map((it: any) => ({
          ...it,
          rango: it?.rango || it?.grupoEtario || mapa.get(String(it?.idGrupoEtario ?? it?.id_grupo_etario)) || ''
        }))
      : l?.impactoPoblacion
  }))
}

function seccionLabelRel(section: string): string {
  return SECTION_LABELS[section] || section
}

const activaFotos = computed<PhotoEntry[]>(() =>
  activa.value ? fotoDe(activa.value.loc, activa.value.section, activa.value.index) : [])

const activaFoto = computed<PhotoEntry | null>(() =>
  activa.value && activaFotos.value[activa.value.pIdx] ? activaFotos.value[activa.value.pIdx] : null)

function abrirVisor(l: any, section: string, index: unknown, pIdx: unknown) {
  if (!fotoDe(l, section, index).length) return
  activa.value = { loc: l, section, index: Number(index) || 0, pIdx: Number(pIdx) || 0 }
}

function cerrarVisor() {
  activa.value = null
}

function prevFoto() {
  if (!activa.value || activaFotos.value.length < 2) return
  activa.value = { ...activa.value, pIdx: (activa.value.pIdx - 1 + activaFotos.value.length) % activaFotos.value.length }
}

function nextFoto() {
  if (!activa.value || activaFotos.value.length < 2) return
  activa.value = { ...activa.value, pIdx: (activa.value.pIdx + 1) % activaFotos.value.length }
}

/* ── Localidades panel ── */

function toggleLocalidad(l: any) {
  const key = claveLocalidad(l)
  const set = new Set(expandedLocales.value)
  if (set.has(key)) set.delete(key)
  else set.add(key)
  expandedLocales.value = set
  localidadSeleccionada.value = set.has(key) ? l : null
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
  return String(
    l?.localidad ?? l?.nombre_localidad ?? l?.comunidad ?? l?.nombre ??
    l?.etiquetaLugar ?? l?.etiqueta_lugar ?? ''
  )
}

function tipoLocalidadNombre(l: any): string {
  const t = l?.tipoLocalidad ?? l?.tipoLocalidadNombre ?? l?.tipo_localidad
  if (t && typeof t === 'object') return String(t.nombre ?? t.tipo_localidad_nombre ?? '')
  return String(t || '-')
}

/* ── Helpers ── */

function inc1(v: unknown): number {
  return (Number(v) || 0) + 1
}

function fmtCoord(v: number): string {
  return v ? v.toFixed(6) : ''
}

function n(v: any): number {
  const num = Number(v) || 0
  return num || 0
}

function na(v: any): number {
  return Number(v) || 0
}

function formatoKm(v: any) {
  const num = Number(v) || 0
  return num ? (num === Math.round(num) ? String(num) : num.toFixed(2)) : '0'
}

function formatDate(d?: string) {
  if (!d) return '-'
  try {
    const dt = parseFechaLocal(d)
    if (isNaN(dt.getTime())) return '-'
    return dt.toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' })
  } catch {
    return '-'
  }
}

function formatHora(h?: string) {
  if (!h) return '-'
  const t = String(h).trim()
  return /^\d{1,2}:\d{2}(:\d{2})?$/.test(t) ? t.slice(0, 5) : t
}

function imgFallback(e: Event) {
  const img = e.target as HTMLImageElement
  img.style.display = 'none'
  img.onerror = null
}

function onKeydown(e: KeyboardEvent) {
  if (!activa.value) return
  if (e.key === 'Escape') cerrarVisor()
  else if (e.key === 'ArrowLeft') prevFoto()
  else if (e.key === 'ArrowRight') nextFoto()
}

function salirPreview() {
  sessionStorage.removeItem('edan_consolidar_preview')
  router.replace('/sinagersat/edanmunicipal/consolidar')
}

const showConfirmModal = ref(false)

function consolidar() {
  if (!puedeConsolidar.value || consolidando.value) return
  // Rol 1/2: puede ver todo, pero solo consolidar sus propios registros.
  if (Number(auth.idRol) === 1 || Number(auth.idRol) === 2) {
    const myId = Number(auth.userId ?? 0)
    const propias = localidades.value.filter((l: any) => {
      const uid = Number(l?.idUsuario ?? l?.id_usuario ?? l?.id_usuario_creo ?? 0)
      return uid > 0 && myId > 0 && uid === myId
    })
    if (propias.length === 0) {
      window.alert('Solo puede consolidar sus propios registros.')
      return
    }
  }
  showConfirmModal.value = true
}

async function confirmarConsolidacion() {
  showConfirmModal.value = false
  consolidando.value = true
  try {
    const items = localidades.value.map(l => ({
      id: Number(l?.idEdanLocalidad ?? l?.id_edan_localidad ?? l?.id) || undefined,
      uuid: String(l?.uuidEdanLocalidad || l?.uuid_edan_localidad || '') || undefined,
    }))
    const ref0: any = localidades.value[0]
    await edanV2Service.consolidar(items, {
      idMunicipio: Number(ref0?.idMunicipio ?? ref0?.id_municipio) || undefined,
      idTipoEvento: idTipoEvento.value ?? undefined,
    })
    sessionStorage.removeItem('edan_consolidar_preview')
    ugr.salir()
    router.replace('/sinagersat/edanmunicipal/consolidado')
  } catch (e: any) {
    window.alert(e.response?.data?.detail || 'Error al consolidar el EDAN.')
  } finally {
    consolidando.value = false
  }
}

/**
 * Normaliza la respuesta de `GET /edan/formularios/{ref}/completo`
 * (estructura nueva: `{ cabecera, secciones snake_case, fotos }`) a la
 * forma plana camelCase que consume esta vista: cabecera camelCase
 * (incluye `uuidEdanLocalidad`, `grup*` e `imp*`) + secciones camelCase.
 */
function normalizarFormulario(doc: any): any {
  const out: any = toCamelCase(doc?.cabecera ?? {})
  for (const [k, v] of Object.entries(doc ?? {})) {
    if (k === 'cabecera' || v == null) continue
    const camel = Object.keys(toCamelCase({ [k]: null }))[0]
    // CamelCase profundo: los items de las secciones y las filas de `fotos`
    // llegan snake_case (`nombre_establecimiento`, `dano_parcial`, …) y el
    // template lee claves camel (`nombreEstablecimiento`, `danoParcial`, …).
    out[camel] = toCamelCase(v)
  }
  return out
}

onMounted(async () => {
  // Catálogo de grupos etarios (para `rango` en impacto de población).
  if (!catalogos.gruposEtarios.length) {
    catalogos.fetchGruposEtarios().catch(() => { /* tolerante */ })
  }
  const raw = sessionStorage.getItem('edan_consolidar_preview')
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length) {
        localidades.value = parsed
      }
    } catch {
      localidades.value = []
    }
  }
  if (!localidades.value.length) {
    const sel = ugr.seleccionadas
    if (sel.length) localidades.value = sel.slice()
  }
  if (!localidades.value.length) {
    router.replace('/sinagersat/edanmunicipal/consolidar')
    return
  }
  const idsLoc = localidades.value
    .map(l => Number(l.idEdanLocalidad || l.id_edan_localidad || l.idLocalidad || l.id_localidad))
    .filter(Boolean)
  if (idsLoc.length) {
    try {
      const docs = await Promise.allSettled(idsLoc.map(id => edanV2Service.getFormularioCompleto(id)))
      const byId = new Map<number, any>()
      docs.forEach((r, i) => {
        if (r.status === 'fulfilled' && r.value) {
          byId.set(idsLoc[i], normalizarFormulario(r.value))
        }
      })
      if (byId.size) {
        localidades.value = localidades.value.map(l => {
          const id = Number(l.idEdanLocalidad || l.id_edan_localidad || l.idLocalidad || l.id_localidad)
          return byId.get(id) || l
        })
      }
    } catch {
      /* conservar los datos ya cargados */
    }
  }
  await cargarGeoNombres()
  enriquecerGruposEtarios()
  window.addEventListener('keydown', onKeydown)
  try {
    await loadFotos()
  } catch {
    /* las fotos se cargan de forma tolerante a fallos */
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  limpiarFotoCache()
})
</script>

<style scoped>
.preview-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.detail-layout { display: grid; grid-template-columns: 1fr 300px; gap: 24px; align-items: start; }
.detail-main { min-width: 0; }
.detail-document { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-md); overflow: hidden; }

.doc-header { background: linear-gradient(135deg, var(--primary-dark), var(--primary)); color: white; padding: 20px 24px; }
.doc-header-top { display: flex; justify-content: space-between; align-items: center; }
.doc-header h2 { font-size: 16px; font-weight: 800; }
.doc-header p { font-size: 11px; opacity: 0.8; margin-top: 2px; letter-spacing: 2px; }
.doc-header-meta { display: flex; align-items: center; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
.doc-header-meta .pill { background: rgba(255,255,255,0.15); padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 700; }
.doc-header-meta .meta-txt { font-size: 12px; opacity: 0.85; }

.doc-section { padding: 16px 24px; border-bottom: 1px solid var(--gray-100); }
.doc-section h3 { font-size: 13px; font-weight: 700; color: var(--gray-600); text-transform: uppercase; margin-bottom: 12px; display: flex; gap: 8px; align-items: center; }
.doc-sub { font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; margin: 12px 0 8px; }
.section-num { display: inline-flex; width: 22px; height: 22px; background: var(--primary-100); color: var(--primary); border-radius: 50%; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; }

.doc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.doc-field label { display: block; font-size: 11px; color: var(--gray-400); text-transform: uppercase; }
.doc-field span { font-size: 13px; color: var(--gray-800); font-weight: 600; }

.locs-table { border: 1px solid var(--gray-200); border-radius: var(--radius); overflow: hidden; margin-top: 4px; }
.locs-table-row { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; padding: 8px 12px; font-size: 12px; border-bottom: 1px solid var(--gray-100); }
.locs-table-row:last-child { border-bottom: none; }
.locs-table-head { background: var(--gray-50); font-weight: 700; color: var(--gray-500); text-transform: uppercase; font-size: 11px; }

.detail-card {
  background: var(--gray-50);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
  padding: 12px;
  margin-bottom: 10px;
}
.card-header { font-size: 12px; font-weight: 800; color: var(--gray-700); margin-bottom: 6px; }
.card-row { display: flex; gap: 8px; font-size: 13px; margin: 4px 0; }
.card-label { flex-shrink: 0; width: 150px; font-size: 11px; color: var(--gray-500); }
.danger { color: var(--danger) !important; }

.bloque-localidad {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 12px;
  margin-bottom: 10px;
}
.lugar-tag { font-size: 12px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }
.sin-registros { font-size: 12px; color: var(--gray-400); font-style: italic; padding: 2px 0 6px; }

.impact-tags { display: flex; flex-wrap: wrap; gap: 6px; }

.panel {
  background: var(--white);
  border-bottom: 1px solid var(--gray-100);
  padding: 16px 24px;
}
.panel-header { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.panel-icon-box {
  width: 28px; height: 28px; border-radius: 50%;
  background: var(--primary); color: white;
  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
}
.panel-title { font-size: 14px; font-weight: 800; color: var(--gray-800); flex: 1; }
.panel .chevron { color: var(--gray-400); transition: transform 0.2s; }

.localidad-row {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 6px; border-bottom: 1px solid var(--gray-100);
  cursor: pointer; border-radius: var(--radius-sm);
}
.localidad-row:hover { background: var(--gray-50); }
.localidad-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.localidad-nombre { flex: 1; font-size: 13px; font-weight: 600; color: var(--gray-800); }
.localidad-estado { font-size: 11px; font-weight: 500; }
.localidad-preview {
  background: var(--gray-50); border: 1px solid var(--gray-100);
  border-radius: var(--radius-md); padding: 12px; margin-top: 10px;
}

.decl-banner {
  display: flex; gap: 10px;
  background: var(--warning-light); border: 1px solid var(--warning);
  border-radius: var(--radius-md); padding: 14px; margin: 16px 24px;
  font-size: 12px; color: var(--gray-600); line-height: 1.5;
}

.item-fotos { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
.foto-thumb {
  position: relative; width: 96px; height: 96px; border-radius: var(--radius-sm);
  overflow: hidden; cursor: zoom-in; background: var(--gray-100);
}
.foto-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.foto-coords {
  position: absolute; left: 0; right: 0; bottom: 0;
  font-size: 9px; color: white; background: rgba(0,0,0,0.55);
  padding: 2px 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.visor {
  position: fixed; inset: 0; z-index: 1000;
  background: rgba(0,0,0,0.92);
  display: flex; align-items: center; justify-content: center;
}
.visor img { max-width: 90vw; max-height: 90vh; border-radius: var(--radius); }
.visor-chip {
  position: absolute; top: 16px; left: 16px;
  background: rgba(0,0,0,0.6); color: white; font-size: 13px; font-weight: 600;
  padding: 6px 12px; border-radius: 8px;
}
.visor-close {
  position: absolute; top: 12px; right: 16px;
  background: none; border: none; color: white; font-size: 30px; cursor: pointer; line-height: 1;
}
.visor-nav {
  position: absolute; top: 50%; transform: translateY(-50%);
  background: rgba(0,0,0,0.5); color: white; border: none;
  width: 46px; height: 46px; border-radius: 50%; font-size: 26px; cursor: pointer;
}
.visor-prev { left: 16px; }
.visor-next { right: 16px; }
.visor-count {
  position: absolute; bottom: 16px; right: 16px;
  background: rgba(0,0,0,0.6); color: white; font-size: 12px; padding: 4px 10px; border-radius: 8px;
}
.visor-coords {
  position: absolute; bottom: 16px; left: 16px;
  display: flex; align-items: center; gap: 6px;
  background: rgba(0,0,0,0.6); color: white; font-size: 12px;
  padding: 6px 12px; border-radius: 8px;
}

.doc-footer-actions {
  display: flex; justify-content: flex-end; gap: 10px;
  padding: 14px 24px;
  background: var(--gray-50);
  border: 1px solid var(--gray-100);
  border-top: none;
  border-radius: 0 0 var(--radius-md) var(--radius-md);
  position: sticky; bottom: 16px; z-index: 10;
  box-shadow: var(--shadow-md);
}
.sin-tipo-aviso {
  font-size: 12px; color: var(--danger);
  padding: 8px 24px 0;
}

.info-rows { display: flex; flex-direction: column; gap: 10px; }
.info-row { display: flex; justify-content: space-between; align-items: center; font-size: 13px; }
.info-label { color: var(--gray-500); font-size: 12px; }
.info-value { color: var(--gray-800); font-weight: 600; }

/* ═══════ MODAL CONFIRMAR ═══════ */

.modal-overlay {
  position: fixed; inset: 0; z-index: 200;
  background: rgba(15, 23, 42, 0.5); backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center;
  padding: 24px;
}

.confirm-modal {
  background: var(--white);
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  max-width: 420px; width: 100%;
  padding: 32px;
  text-align: center;
}

.confirm-icon {
  width: 56px; height: 56px;
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto 16px;
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border-radius: 14px;
  color: white;
}

.confirm-title {
  font-size: 18px; font-weight: 800; color: var(--gray-900);
  margin: 0 0 8px;
}

.confirm-text {
  font-size: 14px; color: var(--gray-600);
  margin: 0 0 4px; line-height: 1.5;
}

.confirm-subtext {
  font-size: 12px; color: var(--gray-400);
  margin: 0 0 24px; line-height: 1.5;
}

.confirm-actions {
  display: flex; gap: 10px; justify-content: center;
}

.confirm-actions .btn {
  min-width: 120px; justify-content: center;
}

@media (max-width: 900px) {
  .detail-layout { grid-template-columns: 1fr; }
  .doc-grid { grid-template-columns: 1fr; }
  .locs-table-row { grid-template-columns: 1fr 1fr; }
}
</style>