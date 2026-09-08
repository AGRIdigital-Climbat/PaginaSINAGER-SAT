<template>
  <div class="detail-page edan-theme" v-if="edan">
    <div class="page-header">
      <div>
        <h1 class="page-title">EDAN consolidado #{{ edan.idEdan }}</h1>
        <p class="page-subtitle">{{ nombreTipoEvento || 'Sin tipo de evento' }} - {{ formatDate(verFechaEvento) }}</p>
      </div>
      <div style="display:flex; gap:8px; align-items:center">
        <router-link to="/edan/consolidado" class="btn btn-secondary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          Volver
        </router-link>
      </div>
    </div>

    <div class="detail-header-card">
      <div class="header-info">
        <div class="header-badge" :class="getEstadoBadgeClass(estadoNombre)">
          <span v-html="getEstadoIcon(estadoNombre)"></span>
          {{ estadoNombre }}
        </div>
        <div class="header-meta">
          <span v-if="nombreTipoEvento">{{ nombreTipoEvento }}</span>
          <span>{{ codigoEdan }}</span>
          <span>{{ verFechaEvento }} {{ formatHora(edan.horaEvento || edan.hora_evento) }}</span>
          <span>{{ ubicacion }}</span>
        </div>
      </div>
      <div class="header-stats">
        <div class="stat"><span class="stat-value">{{ n(edan.totalPoblacionAfectada) }}</span><span class="stat-label">Afectados</span></div>
        <div class="stat"><span class="stat-value">{{ n(edan.totalFamiliasAfectadas) }}</span><span class="stat-label">Familias</span></div>
        <div class="stat"><span class="stat-value">{{ n(edan.totalFamiliasDamnificadas) }}</span><span class="stat-label">Damnificadas</span></div>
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
              <span class="badge" :class="getEstadoBadgeClass(estadoNombre)">{{ estadoNombre }}</span>
            </div>
            <div class="doc-header-meta">
              <span class="pill">#{{ edan.idEdan }}</span>
              <span v-if="nombreTipoEvento" class="meta-txt">{{ nombreTipoEvento }}</span>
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
              <div class="doc-field"><label>Localidades afectadas</label><span>{{ n(edan.localidadesAfectadas ?? localidades.length) }}</span></div>
              <div class="doc-field"><label>Alcalde</label><span>{{ respNombre }}</span></div>
              <div class="doc-field"><label>Fono</label><span>{{ respFono }}</span></div>
            </div>
          </div>

          <!-- 02. Totales -->
          <div class="doc-section">
            <h3><span class="section-num">02</span> Información total población afectada y damnificada</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Población afectada</label><span>{{ n(edan.totalPoblacionAfectada) }}</span></div>
              <div class="doc-field"><label>Familias afectadas</label><span>{{ n(edan.totalFamiliasAfectadas) }}</span></div>
              <div class="doc-field"><label>Familias damnificadas</label><span>{{ n(edan.totalFamiliasDamnificadas) }}</span></div>
            </div>
          </div>

          <!-- Alcaldes del municipio -->
          <div class="doc-section" v-if="alcaldes.length">
            <h3><span class="section-num">★</span> Alcaldes del municipio</h3>
            <div v-for="(a, i) in alcaldes" :key="'alc-' + i" class="detail-card">
              <p class="card-subtitle">{{ a.nombre || 'Alcalde ' + inc1(i) }}</p>
              <div class="doc-grid">
                <div class="doc-field"><label>Cargo</label><span>{{ a.cargo || '-' }}</span></div>
                <div class="doc-field"><label>Celular</label><span>{{ a.celular || '-' }}</span></div>
                <div class="doc-field"><label>Correo</label><span>{{ a.correo || '-' }}</span></div>
                <div class="doc-field"><label>Carnet</label><span>{{ a.carnet || '-' }}</span></div>
              </div>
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
            </div>
          </div>

          <!-- 04. Impacto en la salud -->
          <div class="doc-section" v-if="flags.s04 && locsSalud.length">
            <h3><span class="section-num">04</span> Impacto en la salud</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Servicios de salud</label><span>{{ n(total.salud) }}</span></div>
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
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'establecimientosSalud', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'establecimientosSalud', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'establecimientosSalud', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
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

          <!-- 06. Impacto en servicios básicos -->
          <div class="doc-section" v-if="flags.s06 && locsServicios.length">
            <h3><span class="section-num">06</span> Impacto en servicios básicos</h3>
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
                  <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'serviciosBasicos', i).length">
                    <div v-for="(f, fi) in fotoDe(l, 'serviciosBasicos', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'serviciosBasicos', i, fi)">
                      <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                      <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                    </div>
                  </component>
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
                <component :is="'div'" class="item-fotos" v-if="fotoDe(l, 'unidadesEducativas', i).length">
                  <div v-for="(f, fi) in fotoDe(l, 'unidadesEducativas', i)" :key="fi" class="foto-thumb" @click="abrirVisor(l, 'unidadesEducativas', i, fi)">
                    <img :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @error="imgFallback" />
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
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
              <div class="doc-field"><label>Departamento</label><span>{{ auth.departamentoNombre || '-' }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ auth.provinciaNombre || '-' }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ auth.municipioNombre || '-' }}</span></div>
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
              <p v-if="!localidades.length" class="sin-registros">Sin localidades registradas.</p>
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

          <!-- Documentos vinculados -->
          <div class="panel">
            <div class="panel-header">
              <span class="panel-icon-box">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
              </span>
              <span class="panel-title">Documentos vinculados ({{ documentos.length }})</span>
            </div>
            <div v-if="cargandoDocumentos" class="loading-area" style="padding: 16px 0">
              <div class="loading-spinner" style="width: 24px; height: 24px"></div>
            </div>
            <template v-else>
              <p v-if="!documentos.length" class="sin-registros">Sin documentos vinculados.</p>
              <div v-for="(doc, i) in documentos" :key="'doc-' + i" class="doc-row">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2" style="flex-shrink:0"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <div class="doc-info">
                  <p class="doc-nombre">{{ docNombre(doc) }}</p>
                  <p class="doc-meta">{{ docMeta(doc) }}</p>
                </div>
                <button class="btn-icon-sm" title="Ver" @click="verDocumento(doc)">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
                <button class="btn-icon-sm" title="Descargar" @click="descargarDocumento(doc)">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                </button>
                <button class="btn-icon-sm" title="Eliminar" style="color: var(--danger)" @click="eliminarDocumento(doc)">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </div>
              <button class="btn btn-outline btn-block" style="margin-top: 10px" @click="abrirSubir">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right:6px"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                {{ documentos.length ? 'Subir PDF' : 'Subir primer documento' }}
              </button>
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
      </div>

      <!-- Sidebar -->
      <div class="detail-sidebar">
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;color:var(--gray-800)">Resumen</h3>
            <div class="info-rows">
              <div class="info-row"><span class="info-label">ID</span><span class="info-value">#{{ edan.idEdan }}</span></div>
              <div class="info-row"><span class="info-label">Estado</span><span class="badge" :class="getEstadoBadgeClass(estadoNombre)">{{ estadoNombre }}</span></div>
              <div class="info-row"><span class="info-label">Localidades</span><span class="info-value">{{ localidades.length }}</span></div>
              <div class="info-row"><span class="info-label">Población</span><span class="info-value">{{ n(edan.totalPoblacionAfectada) }}</span></div>
              <div class="info-row"><span class="info-label">Familias</span><span class="info-value">{{ n(edan.totalFamiliasAfectadas) }}</span></div>
              <div class="info-row"><span class="info-label">Damnificadas</span><span class="info-value">{{ n(edan.totalFamiliasDamnificadas) }}</span></div>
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

    <!-- Modal subir documento -->
    <div v-if="modalSubir" class="modal-overlay" @click.self="cerrarSubir">
      <div class="modal">
        <div class="modal-header">
          <h3>Subir documento al EDAN</h3>
          <button class="btn-close" @click="cerrarSubir" aria-label="Cerrar">&times;</button>
        </div>
        <div class="modal-body">
          <div class="input-group">
            <label>Archivo (PDF, DOC, DOCX)</label>
            <input type="file" class="form-input" accept=".pdf,.doc,.docx,application/pdf" ref="fileInput" @change="onFileChange" />
          </div>
          <div class="input-group">
            <label>Nombre del documento</label>
            <input v-model="uploadForm.nombre" type="text" class="form-input" placeholder="Ej. Acta de consolidación" />
          </div>
          <div class="input-group">
            <label>Tipo de documento</label>
            <select v-model="uploadForm.idTipo" class="form-input">
              <option value="">Seleccione...</option>
              <option v-for="(t, ti) in tipos" :key="'tipo-' + ti" :value="tVal(t)">{{ tLabel(t) }}</option>
            </select>
          </div>
          <div class="input-group">
            <label>Fecha del documento</label>
            <input v-model="uploadForm.fecha" type="date" class="form-input" />
          </div>
          <div class="input-group">
            <label>Observaciones (opcional)</label>
            <textarea v-model="uploadForm.observaciones" class="form-input" rows="2"></textarea>
          </div>
          <p v-if="uploadError" class="upload-error">{{ uploadError }}</p>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="cerrarSubir">Cancelar</button>
          <button class="btn btn-primary" :disabled="subiendo || !uploadForm.nombre || !uploadForm.idTipo || !uploadFile" @click="subirDocumento">
            {{ subiendo ? 'Subiendo...' : 'Subir documento' }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="isLoading" class="loading-page">
    <div class="loading-spinner" style="width:40px;height:40px"></div>
  </div>
  <div v-else class="empty-page">
    <p>{{ loadError || 'EDAN no encontrado' }}</p>
    <router-link to="/edan/consolidado" class="btn btn-secondary">Volver a la lista</router-link>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { getEstadoBadgeClass } from '../utils/estados'
import { edanService } from '../api/edan'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { usuariosService } from '../api/usuarios'
import { repositorioService } from '../api/repositorio'
import { downloadUrl } from '../api/config'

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
const auth = useAuthStore()

const edan = ref<any>(null)
const isLoading = ref(true)
const loadError = ref('')

const bySection = ref<Record<string, any[]>>({})
const blobCache = new Map<string, string>()
const activa = ref<VisorState | null>(null)

const localidadesExpanded = ref(false)
const expandedLocales = ref<Set<string>>(new Set())
const localidadSeleccionada = ref<any>(null)

const alcaldes = ref<any[]>([])

const documentos = ref<any[]>([])
const cargandoDocumentos = ref(false)
const modalSubir = ref(false)
const subiendo = ref(false)
const uploadError = ref('')
const tipos = ref<any[]>([])
const uploadFile = ref<File | null>(null)
const uploadForm = ref({ nombre: '', idTipo: '', fecha: todayISO(), observaciones: '' })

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

const estadoNombre = computed(() => {
  const s = edan.value?.estado
  if (s == null) return 'Sin estado'
  if (typeof s === 'string') return s
  return String(s.nombre ?? s.label ?? 'Sin estado')
})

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

/* Mapeo wizard/pageview -> flags imp_* (espejo de SECCION_FLAGS en edanDocumento.ts).
   Una localidad pertenece a la sección si cualquiera de estos flags está en true. */
const FLAGS_POR_SECCION: Record<string, string[]> = {
  s03: ['impPoblacion', 'impImpactoPoblacion', 'impPrimeraRespuesta'],
  s04: ['impSalud', 'impSaludEstablecimientos', 'impNecesidadSalud'],
  s05: ['impInfraestructura', 'impDanosViales', 'impDanosInfraPublica'],
  s06: ['impServicios', 'impServiciosBasicos'],
  s07: ['impEducacion', 'impUnidadesEducativas'],
  s08: ['impVivienda', 'impDanosVivienda'],
  s09: ['impAgropecuario', 'impDanosAgricultura', 'impDanosPecuarios', 'impInfraProductiva'],
  s10: ['impProteccion'],
  s11: ['impNecesidadHumanitaria', 'impNecesidades']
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
  let salud = 0, vias = 0, infraPublica = 0, educacion = 0
  let vivParcial = 0, vivTotal = 0
  let cultivos = 0, animalesAfectados = 0, animalesMuertos = 0, infraProductiva = 0
  localidades.value.forEach((l: any) => {
    (l.impactoPoblacion || []).forEach((i: any) => {
      fallecidos += n(i.fallecidos); heridos += n(i.heridos); desaparecidos += n(i.desaparecidos)
    })
    salud += (l.establecimientosSalud || []).length
    vias += (l.danosViales || []).length
    infraPublica += (l.danosInfraPublica || []).length
    educacion += (l.unidadesEducativas || []).length
    ;(l.danosVivienda || []).forEach((v: any) => { vivParcial += n(v.danoParcial); vivTotal += n(v.danoTotal) })
    cultivos += (l.danosAgricultura || []).length
    ;(l.danosPecuarios || []).forEach((p: any) => { animalesAfectados += n(p.animalesAfectados); animalesMuertos += n(p.animalesMuertos) })
    infraProductiva += (l.infraProductiva || []).length
  })
  return {
    fallecidos, heridos, desaparecidos,
    salud, vias, infraPublica, educacion,
    vivParcial, vivTotal,
    cultivos, animalesAfectados, animalesMuertos, infraProductiva,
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

const respNombre = computed(() => edan.value?.responsable?.nombre || edan.value?.nombreAlcalde || '-')
const respCargo = computed(() => edan.value?.responsable?.cargo || '-')
const respFono = computed(() => edan.value?.responsable?.fono || edan.value?.fonoAlcalde || '-')
const respCorreo = computed(() => edan.value?.responsable?.correo || '-')

/* ── Fotos ── */

function claveLocalidad(l: any): string {
  return String(l?.idLocalidad ?? l?.id ?? l?.id_localidad ?? l?.idLocal ?? '')
}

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
    lat: latBase,
    lon: lonBase,
    precision: 0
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
  return String(l?.etiquetaLugar ?? l?.etiqueta_lugar ?? l?.nombre ?? '')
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

function docMeta(doc: any): string {
  const tipoRaw = doc.tipo_documento ?? doc.tipoDocumento ?? doc.tipo
  const tipo = tipoRaw && typeof tipoRaw === 'object' ? (tipoRaw.nombre ?? '') : (tipoRaw ?? '')
  const fecha = String(doc.fecha_documento ?? doc.fechaDocumento ?? '')
  return [String(tipo), fecha].filter(s => s).join(' · ')
}

async function cargarDocumentos() {
  if (!edan.value?.idEdan) return
  cargandoDocumentos.value = true
  try {
    documentos.value = await repositorioService.listarDocumentosEdan(edan.value.idEdan)
  } catch {
    documentos.value = []
  } finally {
    cargandoDocumentos.value = false
  }
}

async function verDocumento(doc: any) {
  const id = Number(doc.id_documento ?? doc.idDocumento)
  if (!id) return
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
  } catch {
    window.alert('No se pudo abrir el documento.')
  }
}

async function descargarDocumento(doc: any) {
  const id = Number(doc.id_documento ?? doc.idDocumento)
  if (!id) return
  try {
    const blob = await repositorioService.descargarDocumento(id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = docNombre(doc)
    document.body.appendChild(a)
    a.click()
    a.remove()
  } catch {
    window.alert('No se pudo descargar el documento.')
  }
}

async function eliminarDocumento(doc: any) {
  const id = Number(doc.id_documento ?? doc.idDocumento)
  if (!id) return
  const ok = window.confirm(`¿Eliminar "${docNombre(doc)}"?\n\nEl archivo se eliminará permanentemente.`)
  if (!ok) return
  try {
    await repositorioService.eliminarDocumentoHard(id)
    await cargarDocumentos()
  } catch {
    window.alert('No se pudo eliminar el documento.')
  }
}

async function abrirSubir() {
  uploadForm.value = { nombre: '', idTipo: '', fecha: todayISO(), observaciones: '' }
  uploadFile.value = null
  uploadError.value = ''
  if (!tipos.value.length) {
    try {
      tipos.value = await repositorioService.listarTipos()
    } catch {
      tipos.value = []
    }
  }
  modalSubir.value = true
}

function cerrarSubir() {
  modalSubir.value = false
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  uploadFile.value = input.files?.[0] || null
  if (uploadFile.value && !uploadForm.value.nombre) {
    uploadForm.value.nombre = uploadFile.value.name.replace(/\.[^.]+$/, '')
  }
}

function tVal(t: any): string {
  return String(t?.id ?? t?.id_tipo_documento ?? '')
}
function tLabel(t: any): string {
  return String(t?.nombre ?? t?.tipo_documento ?? t?.descripcion ?? 'Tipo')
}

async function subirDocumento() {
  if (!uploadFile.value || !edan.value?.idEdan) return
  subiendo.value = true
  uploadError.value = ''
  try {
    await repositorioService.subirDocumento({
      idEdan: edan.value.idEdan,
      file: uploadFile.value,
      idTipoDocumento: Number(uploadForm.value.idTipo),
      nombreDocumento: uploadForm.value.nombre,
      fechaDocumento: uploadForm.value.fecha,
      idDepartamento: auth.idDepartamento,
      idProvincia: auth.idProvincia,
      idMunicipio: auth.idMunicipio,
      observaciones: uploadForm.value.observaciones
    })
    modalSubir.value = false
    await cargarDocumentos()
  } catch (e: any) {
    uploadError.value = e.response?.data?.detail || e.message || 'Error al subir el documento.'
  } finally {
    subiendo.value = false
  }
}

/* ── Helpers ── */

function todayISO(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function coordsToNum(v: any): number {
  const num = Number(v)
  return (!isNaN(num) && isFinite(num)) ? num : 0
}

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
    const dt = new Date(d)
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

function getEstadoIcon(nombre?: string) {
  const n2 = (nombre || '').toLowerCase()
  if (n2.includes('aprob')) {
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>'
  }
  if (n2.includes('rechaz')) {
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
  }
  if (n2.includes('revis') || n2.includes('ajuste')) {
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><circle cx="12" cy="12" r="8"/><polyline points="12 8 12 12 15 14"/></svg>'
  }
  if (n2.includes('envi') || n2.includes('pendiente') || n2.includes('borrador')) {
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>'
  }
  return ''
}

function onKeydown(e: KeyboardEvent) {
  if (!activa.value) return
  if (e.key === 'Escape') cerrarVisor()
  else if (e.key === 'ArrowLeft') prevFoto()
  else if (e.key === 'ArrowRight') nextFoto()
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  const id = Number(route.params.id)
  try {
    edan.value = await edanService.getById(id)
    await Promise.all([
      loadFotos(),
      cargarAlcaldes(),
      cargarDocumentos()
    ])
  } catch (e: any) {
    loadError.value = e.response?.data?.detail || e.message || 'Error al cargar el EDAN.'
  } finally {
    isLoading.value = false
  }
})

async function cargarAlcaldes() {
  const idMunicipio = edan.value?.idMunicipio ?? edan.value?.id_municipio
  if (!idMunicipio) return
  try {
    const users = await usuariosService.getUsuarios({ id_municipio: Number(idMunicipio) })
    alcaldes.value = users.filter((u: any) => {
      const r = u?.id_rol ?? u?.idRol ?? u?.rol?.id
      return Number(r) === 8
    })
  } catch {
    alcaldes.value = []
  }
}

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  blobCache.forEach(url => URL.revokeObjectURL(url))
})

function edanApiGetBlob(ruta: string): Promise<Blob> {
  return import('../api/config').then(m => {
    const api = m.default
    return api.get(`/upload/descargar/${encodeURIComponent(ruta)}`, { responseType: 'blob' }).then(r => r.data)
  })
}
</script>

<style scoped>
.detail-page { max-width: 1200px; margin: 0 auto; }
.detail-layout { display: grid; grid-template-columns: 1fr 300px; gap: 24px; align-items: start; }
.detail-main { min-width: 0; }
.detail-document { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-md); overflow: hidden; }

.detail-header-card {
  background: var(--white);
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-lg);
  padding: 18px 20px;
  margin-bottom: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.header-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: var(--radius);
  font-size: 12px;
  font-weight: 600;
}
.header-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--gray-500);
}
.header-stats { display: flex; gap: 20px; }
.stat { text-align: center; }
.stat-value { display: block; font-size: 18px; font-weight: 800; color: var(--primary); }
.stat-label { font-size: 11px; color: var(--gray-400); text-transform: uppercase; }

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
.card-subtitle { font-size: 13px; font-weight: 700; color: var(--gray-800); margin-bottom: 8px; }
.danger { color: var(--danger) !important; }

.bloque-localidad {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 12px;
  margin-bottom: 10px;
}
.lugar-tag { font-size: 12px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }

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

.doc-row {
  display: flex; align-items: center; gap: 10px;
  padding: 10px; border: 1px solid var(--gray-100);
  border-radius: var(--radius-md); margin-bottom: 8px; background: var(--gray-50);
}
.doc-info { flex: 1; min-width: 0; }
.doc-nombre { font-size: 13px; font-weight: 600; color: var(--gray-800); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.doc-meta { font-size: 11px; color: var(--gray-500); }

.btn-outline {
  background: transparent; border: 1.5px solid var(--primary); color: var(--primary);
  border-radius: var(--radius-md); padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
}
.btn-outline:hover { background: var(--primary-50); }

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

.modal-overlay {
  position: fixed; inset: 0; z-index: 1000;
  background: rgba(15,23,42,0.5);
  display: flex; align-items: center; justify-content: center; padding: 16px;
}
.modal {
  background: var(--white); border-radius: var(--radius-lg);
  width: 100%; max-width: 460px; max-height: 90vh; overflow: auto;
  box-shadow: var(--shadow-md);
}
.modal-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 18px 20px; border-bottom: 1px solid var(--gray-200);
}
.modal-header h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); }
.modal-body { padding: 18px 20px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--gray-200); }
.input-group { margin-bottom: 12px; }
.input-group label { display: block; font-size: 12px; font-weight: 600; color: var(--gray-500); margin-bottom: 5px; }
.form-input {
  width: 100%; padding: 9px 12px; border: 1.5px solid var(--gray-200);
  border-radius: var(--radius); font-size: 13px; font-family: inherit; color: var(--gray-900);
  background: var(--white); outline: none;
}
.form-input:focus { border-color: var(--primary); }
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
}
</style>