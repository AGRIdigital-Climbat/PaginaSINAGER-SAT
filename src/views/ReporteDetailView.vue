<template>
  <div class="detail-page rea-theme" v-if="reporte">
    <div class="detail-layout">
      <div class="detail-main">
        <div class="detail-document">

          <!-- Cabezal ejecutivo -->
          <div class="doc-header">
            <div class="doc-header-row">
              <div class="doc-header-left">
                <div class="doc-header-eyebrow">
                  <span class="doc-header-id">#{{ reporte.idEdan || reporte.id_reporte }}</span>
                  <span class="doc-header-sep">·</span>
                  <span>{{ nombreTipoEvento }}</span>
                </div>
                <h2>{{ reporte.comunidad || reporte.nombre || 'Sin ubicación' }}</h2>
                <p class="doc-header-sub">{{ formatDate(verFechaEvento) }} {{ formatHora(reporte.horaEvento || reporte.hora_evento) }}</p>
              </div>
              <span class="badge badge-lg" :class="getEstadoBadgeClass(reporte.estado?.nombre)">{{ reporte.estado?.nombre || 'Borrador' }}</span>
            </div>
            <div class="doc-header-tags">
              <span v-for="g in gruposImpacto" :key="g.clave" class="htag" :class="tagClaseGrupo(g.clave)">{{ g.etiqueta }}</span>
            </div>
            <div class="doc-header-actions">
              <button v-if="puedeEditarReporte" class="btn-h" @click="handleEdit">Editar</button>
              <span v-else-if="motivoNoEditar" class="doc-solo-lectura" role="note">{{ motivoNoEditar }}</span>
            </div>
          </div>

          <!-- ── Motivo del rechazo UGR (estado 4) ── -->
          <div v-if="esRechazado && motivoRechazo" class="doc-rechazo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <div class="doc-rechazo-cuerpo">
              <strong>Rechazado por la UGR</strong>
              <p>{{ motivoRechazo }}</p>
            </div>
          </div>

          <!-- ── Tira horizontal de evidencia fotográfica (diseño de franja de documentos) ── -->
          <div class="foto-franja">
            <div class="foto-franja-head">
              <h3 class="foto-franja-titulo">Evidencia fotográfica de la localidad</h3>
              <span class="foto-franja-count">{{ tiraFotos.length }}</span>
            </div>
            <div v-if="tiraFotos.length" class="foto-scroll">
              <div
                v-for="t in tiraFotos"
                :key="t.seccion + '-' + t.index + '-' + t.fi"
                class="foto-card"
                @click="abrirVisor(t.seccion, t.index, t.fi)"
              >
                <div class="foto-thumb foto-card-img">
                  <img :src="t.src" :alt="t.etiqueta" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                </div>
                <span class="foto-card-seccion">{{ t.etiqueta }}</span>
              </div>
            </div>
            <div v-else-if="fotosLista" class="foto-franja-vacia">Esta localidad aún no tiene fotografías registradas.</div>
          </div>

          <!-- 01. Datos Generales -->
          <div class="doc-section">
            <h3><span class="section-num">01</span> Datos generales</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Tipo de evento</label><span>{{ nombreTipoEvento || '-' }}</span></div>
              <div class="doc-field"><label>Tipo localidad</label><span>{{ tipoLocalidadNombre(reporte) || '-' }}</span></div>
              <div class="doc-field"><label>Localidad</label><span>{{ reporte.comunidad || reporte.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Departamento</label><span>{{ reporte.departamento?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Provincia</label><span>{{ reporte.provincia?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Municipio</label><span>{{ reporte.municipio?.nombre || '-' }}</span></div>
              <div class="doc-field"><label>Fecha llenado</label><span>{{ formatDate(reporte.fechaLlenado || reporte.fecha_llenado) }}</span></div>
              <div class="doc-field"><label>Fecha evento</label><span>{{ formatDate(verFechaEvento) }}</span></div>
              <div class="doc-field"><label>Hora evento</label><span>{{ formatHora(reporte.horaEvento || reporte.hora_evento) }}</span></div>
            </div>
          </div>

          <!-- 02. Totales -->
          <div class="doc-section">
            <h3><span class="section-num">02</span> Información total población afectada y damnificada</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Población afectada</label><span>{{ n(reporte.totalPoblacionAfectada) }}</span></div>
              <div class="doc-field"><label>Familias afectadas</label><span>{{ n(reporte.totalFamiliasAfectadas) }}</span></div>
              <div class="doc-field"><label>Familias damnificadas</label><span>{{ n(reporte.totalFamiliasDamnificadas) }}</span></div>
            </div>
          </div>

          <!-- 03. Impacto en la población -->
          <div class="doc-section" v-if="flags.s03">
            <h3><span class="section-num">03</span> Impacto en la población</h3>
            <p v-if="!reporte.impactoPoblacion?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(imp, i) in reporte.impactoPoblacion" :key="'imp-'+i" class="detail-card">
              <div class="card-row">
                <span class="card-label">Grupo etario</span>
                <span>{{ imp.rango || imp.grupoEtario || 'Grupo ' + inc1(i) }}</span>
              </div>
              <div class="doc-grid">
                <div class="doc-field"><label>Fallecidos</label><span class="danger">{{ n(imp.fallecidos) }}</span></div>
                <div class="doc-field"><label>Heridos</label><span>{{ n(imp.heridos) }}</span></div>
                <div class="doc-field"><label>Desaparecidos</label><span>{{ n(imp.desaparecidos) }}</span></div>
              </div>
              <div v-if="imp.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ imp.observaciones }}</span></div>
            </div>

            <p class="doc-sub">Necesidades primera respuesta</p>
            <div v-if="reporte.necesidadPrimeraRespuesta">
              <div class="card-row" v-if="reporte.necesidadPrimeraRespuesta.busqueda"><span class="card-label">Búsqueda</span><span>Sí</span></div>
              <div class="card-row" v-if="reporte.necesidadPrimeraRespuesta.salvamento"><span class="card-label">Salvamento</span><span>Sí</span></div>
              <div class="card-row" v-if="reporte.necesidadPrimeraRespuesta.evacuacion"><span class="card-label">Evacuación</span><span>Sí</span></div>
              <div v-if="reporte.necesidadPrimeraRespuesta.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ reporte.necesidadPrimeraRespuesta.observaciones }}</span></div>
            </div>
            <p v-else class="sin-registros">Sin registros.</p>
          </div>

          <!-- 04. Impacto en la salud -->
          <div class="doc-section" v-if="flags.s04">
            <h3><span class="section-num">04</span> Impacto en la salud</h3>
            <p class="doc-sub">Establecimientos de salud ({{ reporte.establecimientosSalud?.length || 0 }})</p>
            <p v-if="!reporte.establecimientosSalud?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(s, i) in reporte.establecimientosSalud" :key="'salud-'+i" class="detail-card">
              <div class="card-header"><span>Establecimiento {{ inc1(i) }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Nombre del establecimiento</label><span>{{ s.nombreEstablecimiento || '-' }}</span></div>
                <div class="doc-field"><label>Localidad</label><span>{{ s.comunidad || '-' }}</span></div>
                <div class="doc-field"><label>Nivel de atención</label><span>{{ s.nivelAtencion || '-' }}</span></div>
                <div class="doc-field"><label>No. Médicos afectados</label><span>{{ n(s.medicosAfectados) }}</span></div>
                <div class="doc-field"><label>No. Enfermeras afectadas</label><span>{{ n(s.enfermerasAfectados ?? s.enfermerasAfectadas) }}</span></div>
                <div class="doc-field"><label>No. Otros afectados</label><span>{{ n(s.otrosAfectados) }}</span></div>
              </div>
              <div class="card-row" v-if="s.danoParcial || s.danoTotal"><span class="card-label">Nivel de daño</span><span :class="s.danoTotal ? 'danger' : ''">{{ s.danoTotal ? 'Daño total' : 'Daño parcial' }}</span></div>
              <div v-if="itemCoords('establecimientosSalud', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('establecimientosSalud', i)!.lat) }}, {{ fmtCoord(itemCoords('establecimientosSalud', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('establecimientosSalud', i).length">
                <div v-for="(f, fi) in fotoDe('establecimientosSalud', i)" :key="fi" class="foto-thumb" @click="abrirVisor('establecimientosSalud', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>

            <template v-if="aplicaNecesidadesSalud">
              <p class="doc-sub">Necesidades en salud</p>
              <div v-if="reporte.necesidadSalud">
                <div class="card-row" v-if="reporte.necesidadSalud.botiquines"><span class="card-label">Botiquín</span><span>Sí</span></div>
                <div v-if="reporte.necesidadSalud.numeroPersonas > 0" class="card-row"><span class="card-label">No. Personas que requieren atención inmediata</span><span>{{ n(reporte.necesidadSalud.numeroPersonas) }}</span></div>
                <div v-if="reporte.necesidadSalud.otrasNecesidades" class="card-row"><span class="card-label">Otras necesidades</span><span>{{ reporte.necesidadSalud.otrasNecesidades }}</span></div>
                <div v-if="reporte.necesidadSalud.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ reporte.necesidadSalud.observaciones }}</span></div>
              </div>
              <p v-else class="sin-registros">Sin registros.</p>
            </template>
          </div>

          <!-- 05. Impacto en infraestructuras -->
          <div class="doc-section" v-if="flags.s05">
            <h3><span class="section-num">05</span> Impacto en infraestructuras</h3>

            <p class="doc-sub">Daños de vías y/o puentes ({{ reporte.danosViales?.length || 0 }})</p>
            <p v-if="!reporte.danosViales?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(d, i) in reporte.danosViales" :key="'vial-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Tipo de vía o puente</span><span>{{ viaLabel(d) }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Tramo</label><span>{{ d.tramo || '-' }}</span></div>
                <div class="doc-field"><label>No. Km de daño</label><span>{{ formatoKm(d.kmDanio) }}</span></div>
              </div>
              <div class="card-row" v-if="d.danoParcial || d.danoTotal"><span class="card-label">Tipo de daño</span><span :class="d.danoTotal ? 'danger' : ''">{{ d.danoTotal ? 'Daño total' : 'Daño parcial' }}</span></div>
              <div v-if="d.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ d.observaciones }}</span></div>
              <div v-if="itemCoords('danosViales', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('danosViales', i)!.lat) }}, {{ fmtCoord(itemCoords('danosViales', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('danosViales', i).length">
                <div v-for="(f, fi) in fotoDe('danosViales', i)" :key="fi" class="foto-thumb" @click="abrirVisor('danosViales', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>

            <p class="doc-sub">Infraestructura pública ({{ reporte.danosInfraPublica?.length || 0 }})</p>
            <p v-if="!reporte.danosInfraPublica?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(d, i) in reporte.danosInfraPublica" :key="'infra-'+i" class="detail-card">
              <div class="doc-grid">
                <div class="doc-field"><label>Localidad</label><span>{{ d.comunidad || '-' }}</span></div>
                <div class="doc-field"><label>Tipo de estructura</label><span>{{ label(d.tipoEstructura) }}</span></div>
              </div>
              <div class="card-row" v-if="d.danoParcial || d.danoTotal"><span class="card-label">Magnitud de daño</span><span :class="d.danoTotal ? 'danger' : ''">{{ d.danoTotal ? 'Daño total' : 'Daño parcial' }}</span></div>
              <div v-if="d.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ d.observaciones }}</span></div>
              <div v-if="itemCoords('danosInfraPublica', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('danosInfraPublica', i)!.lat) }}, {{ fmtCoord(itemCoords('danosInfraPublica', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('danosInfraPublica', i).length">
                <div v-for="(f, fi) in fotoDe('danosInfraPublica', i)" :key="fi" class="foto-thumb" @click="abrirVisor('danosInfraPublica', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>
          </div>

          <!-- 06. Impacto en servicios básicos -->
          <div class="doc-section" v-if="flags.s06">
            <h3><span class="section-num">06</span> Impacto en servicios básicos</h3>
            <div v-if="Array.isArray(reporte.serviciosBasicos)">
              <p v-if="!reporte.serviciosBasicos.filter((s: any) => s?.danoParcial || s?.danoTotal || s?.necesidadesInmediatas || s?.observaciones || s?.afectado).length" class="sin-registros">Sin registros.</p>
              <div v-for="(s, i) in reporte.serviciosBasicos" :key="'serv-'+i" class="detail-card">
                <div class="card-row"><span class="card-label">Servicio</span><span>{{ s.etiqueta || s.tipo || '-' }}</span></div>
                <div class="card-row" v-if="s.danoParcial || s.danoTotal"><span class="card-label">Magnitud de daño</span><span :class="s.danoTotal ? 'danger' : ''">{{ s.danoTotal ? 'Daño total' : 'Daño parcial' }}</span></div>
                <div v-if="s.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades inmediatas</span><span>{{ s.necesidadesInmediatas }}</span></div>
                <div v-if="s.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ s.observaciones }}</span></div>
                <div v-if="itemCoords('serviciosBasicos', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('serviciosBasicos', i)!.lat) }}, {{ fmtCoord(itemCoords('serviciosBasicos', i)!.lon) }}</span></div>
                <component :is="'div'" class="item-fotos" v-if="fotoDe('serviciosBasicos', i).length">
                  <div v-for="(f, fi) in fotoDe('serviciosBasicos', i)" :key="fi" class="foto-thumb" @click="abrirVisor('serviciosBasicos', i, fi)">
                    <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                    <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                  </div>
                </component>
              </div>
            </div>
            <div v-else>
              <div class="card-row" v-if="reporte.serviciosBasicos?.luzElectrica"><span class="card-label">Luz</span><span>Sí</span></div>
              <div class="card-row" v-if="reporte.serviciosBasicos?.aguaPotable"><span class="card-label">Agua</span><span>Sí</span></div>
              <div class="card-row" v-if="reporte.serviciosBasicos?.alcantarillado"><span class="card-label">Alcantarillado</span><span>Sí</span></div>
              <div class="card-row" v-if="reporte.serviciosBasicos?.gasDomiciliario"><span class="card-label">Gas</span><span>Sí</span></div>
              <div class="card-row" v-if="reporte.serviciosBasicos?.telecomunicaciones"><span class="card-label">Telecomunicaciones</span><span>Sí</span></div>
            </div>
          </div>

          <!-- 07. Impacto en educación -->
          <div class="doc-section" v-if="flags.s07">
            <h3><span class="section-num">07</span> Impacto en educación</h3>
            <p class="doc-sub">Unidades educativas afectadas ({{ reporte.unidadesEducativas?.length || 0 }})</p>
            <p v-if="!reporte.unidadesEducativas?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(u, i) in reporte.unidadesEducativas" :key="'edu-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Nombre del establecimiento</span><span>{{ u.nombreEstablecimiento || '-' }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>Localidad</label><span>{{ u.comunidad || '-' }}</span></div>
                <div class="doc-field"><label>No. Estudiantes</label><span>{{ n(u.estudiantes) }}</span></div>
                <div class="doc-field"><label>No. Profesores</label><span>{{ n(u.profesores) }}</span></div>
                <div class="doc-field"><label>No. Administrativos</label><span>{{ n(u.administrativos) }}</span></div>
                <div class="doc-field"><label>Total</label><span>{{ n(u.totalAfectados ?? (na(u.estudiantes) + na(u.profesores) + na(u.administrativos))) }}</span></div>
              </div>
              <div class="card-row" v-if="u.danoParcial || u.danoTotal"><span class="card-label">Nivel de daño</span><span :class="u.danoTotal ? 'danger' : ''">{{ u.danoTotal ? 'Daño total' : 'Daño parcial' }}</span></div>
              <div class="card-row" v-if="u.suspensionClases"><span class="card-label">¿Se presentó suspensión de clases?</span><span>Sí</span></div>
              <div class="card-row" v-if="u.perdidaMaterial"><span class="card-label">¿Se presentó pérdida de material educativo?</span><span>Sí</span></div>
              <div class="card-row" v-if="u.funcionaAlbergue"><span class="card-label">¿Funciona como albergue?</span><span>Sí</span></div>
              <div v-if="u.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ u.observaciones }}</span></div>
              <div v-if="itemCoords('unidadesEducativas', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('unidadesEducativas', i)!.lat) }}, {{ fmtCoord(itemCoords('unidadesEducativas', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('unidadesEducativas', i).length">
                <div v-for="(f, fi) in fotoDe('unidadesEducativas', i)" :key="fi" class="foto-thumb" @click="abrirVisor('unidadesEducativas', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>
          </div>

          <!-- 08. Impacto en viviendas -->
          <div class="doc-section" v-if="flags.s08">
            <h3><span class="section-num">08</span> Impacto en viviendas</h3>
            <p v-if="!reporte.danosVivienda?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(v, i) in reporte.danosVivienda" :key="'viv-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Localidad</span><span>{{ v.comunidad || '-' }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>No. Viviendas con daño parcial</label><span>{{ n(v.danoParcial) }} viviendas</span></div>
                <div class="doc-field"><label>No. Viviendas con daño total</label><span class="danger">{{ n(v.danoTotal) }} viviendas</span></div>
              </div>
              <div v-if="v.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades inmediatas</span><span>{{ v.necesidadesInmediatas }}</span></div>
              <div v-if="v.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ v.observaciones }}</span></div>
              <div v-if="itemCoords('danosVivienda', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('danosVivienda', i)!.lat) }}, {{ fmtCoord(itemCoords('danosVivienda', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('danosVivienda', i).length">
                <div v-for="(f, fi) in fotoDe('danosVivienda', i)" :key="fi" class="foto-thumb" @click="abrirVisor('danosVivienda', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>
          </div>

          <!-- 09. Impacto agropecuario -->
          <div class="doc-section" v-if="flags.s09">
            <h3><span class="section-num">09</span> Impacto agropecuario</h3>

            <p class="doc-sub">Daños en agricultura ({{ reporte.danosAgricultura?.length || 0 }})</p>
            <p v-if="!reporte.danosAgricultura?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(a, i) in reporte.danosAgricultura" :key="'agri-'+i" class="detail-card">
              <div class="doc-grid">
                <div class="doc-field"><label>Tipo de cultivo</label><span>{{ label(a.tipoCultivo) }}</span></div>
                <div class="doc-field"><label>No. Hectáreas afectadas</label><span>{{ n(a.hectareasAfectadas) }}</span></div>
                <div class="doc-field"><label>No. Hectáreas perdidas</label><span class="danger">{{ n(a.hectareasPerdidas) }}</span></div>
              </div>
              <div v-if="a.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades inmediatas</span><span>{{ a.necesidadesInmediatas }}</span></div>
              <div v-if="a.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ a.observaciones }}</span></div>
              <div v-if="itemCoords('danosAgricultura', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('danosAgricultura', i)!.lat) }}, {{ fmtCoord(itemCoords('danosAgricultura', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('danosAgricultura', i).length">
                <div v-for="(f, fi) in fotoDe('danosAgricultura', i)" :key="fi" class="foto-thumb" @click="abrirVisor('danosAgricultura', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>

            <p class="doc-sub">Daños en pecuarios ({{ reporte.danosPecuarios?.length || 0 }})</p>
            <p v-if="!reporte.danosPecuarios?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(p, i) in reporte.danosPecuarios" :key="'pec-'+i" class="detail-card">
              <div class="doc-grid">
                <div class="doc-field"><label>Especie</label><span>{{ label(p.especie) }}</span></div>
                <div class="doc-field"><label>Raza</label><span>{{ label(p.raza) }}</span></div>
                <div class="doc-field"><label>No. Animales afectados</label><span>{{ n(p.animalesAfectados) }}</span></div>
                <div class="doc-field"><label>No. Animales muertos</label><span class="danger">{{ n(p.animalesMuertos) }}</span></div>
              </div>
              <div v-if="p.necesidadesInmediatas" class="card-row"><span class="card-label">Necesidades inmediatas</span><span>{{ p.necesidadesInmediatas }}</span></div>
              <div v-if="itemCoords('danosPecuarios', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('danosPecuarios', i)!.lat) }}, {{ fmtCoord(itemCoords('danosPecuarios', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('danosPecuarios', i).length">
                <div v-for="(f, fi) in fotoDe('danosPecuarios', i)" :key="fi" class="foto-thumb" @click="abrirVisor('danosPecuarios', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>

            <p class="doc-sub">Infraestructura productiva ({{ reporte.infraProductiva?.length || 0 }})</p>
            <p v-if="!reporte.infraProductiva?.length" class="sin-registros">Sin registros.</p>
            <div v-for="(ip, i) in reporte.infraProductiva" :key="'iprod-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Tipo</span><span>{{ ip.tipo || '-' }}</span></div>
              <div class="card-row" v-if="ip.danoParcial || ip.danoTotal"><span class="card-label">Nivel de daño</span><span :class="ip.danoTotal ? 'danger' : ''">{{ ip.danoTotal ? 'Daño total' : 'Daño parcial' }}</span></div>
              <div v-if="ip.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ ip.observaciones }}</span></div>
              <div v-if="itemCoords('infraProductiva', i)" class="card-row item-coords"><span class="card-label">Coordenadas</span><span>{{ fmtCoord(itemCoords('infraProductiva', i)!.lat) }}, {{ fmtCoord(itemCoords('infraProductiva', i)!.lon) }}</span></div>
              <component :is="'div'" class="item-fotos" v-if="fotoDe('infraProductiva', i).length">
                <div v-for="(f, fi) in fotoDe('infraProductiva', i)" :key="fi" class="foto-thumb" @click="abrirVisor('infraProductiva', i, fi)">
                  <img v-if="f.url" :src="f.url" :alt="'Foto ' + inc1(fi)" loading="lazy" @load="onFotoLoad" @error="imgFallback" />
                  <span v-if="!f.url" class="foto-loading"></span>
                  <span v-if="f.lat || f.lon" class="foto-coords">{{ fmtCoord(f.lat) }}, {{ fmtCoord(f.lon) }}</span>
                </div>
              </component>
            </div>
          </div>

          <!-- 10. Impacto en protección -->
          <div class="doc-section" v-if="flags.s10">
            <h3><span class="section-num">10</span> Impacto en protección</h3>
            <p v-if="!gruposProteccion.length" class="sin-registros">Sin registros.</p>
            <div v-for="(g, i) in gruposProteccion" :key="'prot-'+i" class="detail-card">
              <div class="card-row"><span class="card-label">Grupo vulnerable</span><span>{{ grupoLabel(g) || 'Grupo ' + inc1(i) }}</span></div>
              <div class="doc-grid">
                <div class="doc-field"><label>No. Mujeres</label><span>{{ n(g.mujeres) }}</span></div>
                <div class="doc-field"><label>No. Hombres</label><span>{{ n(g.hombres) }}</span></div>
                <div class="doc-field"><label>Total</label><span>{{ n(g.total) }}</span></div>
              </div>
              <div class="card-row" v-if="g.apoyoPsicologico"><span class="card-label">¿Requiere apoyo psicosocial?</span><span>Sí</span></div>
              <div class="card-row" v-if="g.reposicionDocumentos"><span class="card-label">¿Requiere reposición de documento de identidad?</span><span>Sí</span></div>
              <div v-if="g.observaciones" class="card-row"><span class="card-label">Observaciones</span><span>{{ g.observaciones }}</span></div>
            </div>
          </div>

          <!-- 11. Necesidades humanitarias -->
          <div class="doc-section" v-if="flags.s11">
            <h3><span class="section-num">11</span> Necesidades humanitarias</h3>
            <div v-if="reporte.necesidadHumanitaria">
              <div class="detail-card">
                <div v-for="nece in huItems" :key="nece.key" class="card-row">
                  <span class="card-label">{{ nece.label }}</span>
                  <span>Sí<span v-if="nece.obs">: {{ nece.obs }}</span></span>
                </div>
              </div>
            </div>
            <p v-else class="sin-registros">Sin registros.</p>
          </div>

          <!-- 12. Responsable -->
          <div class="doc-section">
            <h3><span class="section-num">12</span> Responsable</h3>
            <div class="doc-grid">
              <div class="doc-field"><label>Nombre</label><span>{{ responsable.nombre }}</span></div>
              <div class="doc-field"><label>Usuario (CI)</label><span>{{ responsable.usuario || '-' }}</span></div>
              <div class="doc-field"><label>Cargo / Rol</label><span>{{ responsable.cargo }}</span></div>
              <div class="doc-field"><label>Fono</label><span>{{ responsable.fono }}</span></div>
              <div class="doc-field"><label>Correo</label><span>{{ responsable.correo }}</span></div>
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
        <div class="card">
          <div class="card-body">
            <h3 style="font-size:14px;font-weight:700;margin-bottom:16px;color:var(--gray-800)">Resumen</h3>
            <div class="info-rows">
              <div class="info-row"><span class="info-label">ID</span><span class="info-value">#{{ reporte.id_reporte }}</span></div>
              <div class="info-row"><span class="info-label">Estado</span><span class="badge" :class="getEstadoBadgeClass(reporte.estado?.nombre)">{{ reporte.estado?.nombre || 'Borrador' }}</span></div>
              <div class="info-row" v-if="reporte.usuario"><span class="info-label">Creado por</span><span class="info-value">{{ reporte.usuario?.nombre }}</span></div>
              <div class="info-row"><span class="info-label">Poblacion</span><span class="info-value">{{ n(reporte.totalPoblacionAfectada) }}</span></div>
              <div class="info-row"><span class="info-label">Familias</span><span class="info-value">{{ n(reporte.totalFamiliasAfectadas) }}</span></div>
              <div class="info-row"><span class="info-label">Damnificadas</span><span class="info-value">{{ n(reporte.totalFamiliasDamnificadas) }}</span></div>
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

  <div v-else-if="isLoading" class="loading-page">
    <div class="loading-spinner" style="width:40px;height:40px"></div>
  </div>
  <div v-else class="empty-page">
    <p>{{ loadError || 'Reporte no encontrado' }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useReportesStore } from '../stores/reportes'
import { useAuthStore } from '../stores/auth'
import { getEstadoBadgeClass } from '../utils/estados'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { edanV2Service } from '../api/edanV2'
import { parseFechaLocal } from '../utils/fechas'
import { usuariosService } from '../api/usuarios'
import { gruposActivosDeDocumento, seccionActivaEnDocumento } from '../utils/edanGrupos'
import { listarFotos, urlDescargaFoto, descargarFotoBlob, limpiarFotoCache } from '../api/fotosEdan'
import { filtrarFotosDeItem, coordsDeFoto, coordsDeItem } from '../utils/fotoItems'
import { esFormularioEditable, motivoNoEditable } from '../utils/edanWizardRules'

interface PhotoEntry {
  url: string
  lat: number
  lon: number
  precision: number
}

interface VisorState {
  section: string
  index: number
  pIdx: number
}

const route = useRoute()
const router = useRouter()
const reportes = useReportesStore()
const auth = useAuthStore()

const reporte = ref<any>(null)
const loadError = ref('')
const isLoading = ref(true)
/** Filas de `edan.fotografias` de la localidad (metadata v2, uuid-first). */
const fotosLocalidad = ref<any[]>([])
/** uuid de la foto → objectURL descargado (cola/caché de api/fotosEdan). */
const fotoUrlPorUuid = ref<Record<string, string>>({})
/**
 * Ficha del usuario dueño del formulario (`GET /usuarios/{id}`, v2): la
 * `cabecera` solo empotra id/usuario/nombre/rol, el celular, correo y cargo
 * viven aquí.
 */
const fichaUsuario = ref<any>(null)
const activa = ref<VisorState | null>(null)

/**
 * Rótulos de las secciones con evidencia fotográfica (los usa el visor
 * fullscreen). El enlace de las fotos no depende de estos nombres: se resuelve
 * contra `edan.fotografias` por el uuid de la fila dueña (`utils/fotoItems.ts`).
 */
const SECTION_FOTOS: Array<[string, string]> = [
  ['establecimientosSalud', 'Salud'],
  ['danosViales', 'Vías y puentes'],
  ['danosInfraPublica', 'Infraestructura pública'],
  ['serviciosBasicos', 'Servicios básicos'],
  ['unidadesEducativas', 'Educación'],
  ['danosVivienda', 'Viviendas'],
  ['danosAgricultura', 'Agricultura'],
  ['danosPecuarios', 'Pecuarios'],
  ['infraProductiva', 'Infraestructura productiva']
]

const nombreTipoEvento = computed(() =>
  (reporte.value?.tipo_evento?.nombre || reporte.value?.tipoEventoNombre || reporte.value?.tipoEvento?.nombre || ''))

const verFechaEvento = computed(() => reporte.value?.fechaEvento || reporte.value?.fecha_evento || '')

/** Rechazo UGR: banner con el motivo (`observacion_estado`, llega en el GET del formulario). */
const esRechazado = computed(() => {
  const id = Number(reporte.value?.idEdanLocalidadEstado ?? reporte.value?.id_edan_localidad_estado ?? 0)
  if (id === 4) return true
  if (id) return false
  return /rechazado/i.test(String(reporte.value?.estado?.nombre || reporte.value?.estadoNombre || ''))
})
const motivoRechazo = computed(() => String(reporte.value?.observacionEstado ?? reporte.value?.observacion_estado ?? '').trim())

/**
 * Misma regla de edición que el historial y el wizard: dueño + estado
 * 1 (borrador) / 4 (rechazado). Antes alcanzaba con `id_usuario ===
 * auth.userId`, así que un EDAN ya enviado abría el wizard en solo-lectura
 * sin ninguna señal. `motivoNoEditable` explica por qué no se puede.
 */
const estadoNumReporte = computed(() => {
  const id = Number(
    reporte.value?.idEdanLocalidadEstado ??
      reporte.value?.id_edan_localidad_estado ??
      reporte.value?.estado?.id_estado ??
      0
  )
  // Sin estado legible se asume borrador, **igual que el historial**
  // (`estadoNum`: `Number(id) || 1`) y que el wizard
  // (`Number(parsed.form.id_edan_localidad_estado) || 1`). Hay filas cuyo
  // `id_edan_localidad_estado` llega vacío en el listado (verificado: 4 de 39),
  // y sin esto el detalle las trataría como no-editables mientras el
  // historial ofrece "Editar".
  if (id) return id
  const n = String(reporte.value?.estado?.nombre || reporte.value?.estadoNombre || '').toLowerCase()
  if (n.includes('rechazado')) return 4
  if (n.includes('borrador')) return 1
  return 1
})
const puedeEditarReporte = computed(() =>
  esFormularioEditable(reporte.value?.id_usuario, estadoNumReporte.value, auth.userId, auth.idRol)
)
const motivoNoEditar = computed(() =>
  reporte.value
    ? motivoNoEditable(reporte.value.id_usuario, estadoNumReporte.value, auth.userId, auth.idRol)
    : null
)

/**
 * Qué páginas del documento se muestran. Se deriva de `seccionActivaEnDocumento`,
 * que lee la bandera fina v2 de cada sección (`imp_danos_vivienda`,
 * `imp_danos_viales`, `imp_impacto_poblacion`, … de la `cabecera` del
 * completo §20.13) y, como respaldo, la presencia real de filas.
 * Es la misma regla que usa el sidebar (`gruposActivosDeDocumento`), así que
 * el documento se recorta igual en los dos sitios.
 */
const flags = computed(() => {
  const r = reporte.value || {}
  const activa = (seccion: string) => seccionActivaEnDocumento(r, seccion)
  return {
    s03: activa('impacto_poblacion') || activa('primera_respuesta'),
    s04: activa('establecimientos_salud') || activa('necesidad_salud'),
    s05: activa('danos_viales') || activa('danos_infra_publica'),
    s06: activa('servicios_basicos'),
    s07: activa('unidades_educativas'),
    s08: activa('danos_vivienda'),
    s09: activa('danos_agricultura') || activa('danos_pecuarios') || activa('infra_productiva'),
    s10: activa('proteccion'),
    s11: activa('necesidad_humanitaria')
  }
})

const gruposImpacto = computed(() =>
  gruposActivosDeDocumento(reporte.value || {}).filter((g) => g.activo)
)

function tagClaseGrupo(clave: string): string {
  const mapa: Record<string, string> = {
    poblacion: 'tag-orange',
    salud: 'tag-red',
    infraestructura: 'tag-blue',
    servicios: 'tag-yellow',
    educacion: 'tag-green',
    vivienda: 'tag-purple',
    agropecuario: 'tag-orange',
    proteccion: 'tag-red',
    necesidades: 'tag-yellow'
  }
  return mapa[clave] ?? ''
}

const gruposProteccion = computed(() => Array.isArray(reporte.value?.proteccion) ? reporte.value.proteccion : [])

const HU_ITEMS: Array<[string, string, string]> = [
  ['alimentos', 'Alimentos', 'obsAlimentos'],
  ['refugioVivienda', 'Refugio / vivienda', 'obsRefugioVivienda'],
  ['ropaCama', 'Ropa de cama', 'obsRopaCama'],
  ['articulosHigiene', 'Artículos de higiene', 'obsArticulosHigiene'],
  ['articulosCocina', 'Artículos de cocina', 'obsArticulosCocina'],
  ['prendasVestir', 'Prendas de vestir', 'obsPrendasVestir'],
  ['herramientas', 'Herramientas', 'obsHerramientas'],
  ['almacenamientoAgua', 'Almacenamiento de agua', 'obsAlmacenamientoAgua'],
  ['banos', 'Baños', 'obsBanos']
]

const huItems = computed(() => {
  const nh = reporte.value?.necesidadHumanitaria || {}
  return HU_ITEMS
    .filter(([flag]) => !!nh[flag])
    .map(([flag, label, obsKey]) => ({
      key: flag,
      label,
      obs: nh[obsKey] ? String(nh[obsKey]) : ''
    }))
})

/**
 * Responsable del formulario. La `cabecera` del completo (§20.13) empotra al
 * usuario dueño (`usuario` = CI, nombre, `rol.nombre`) y `GET /usuarios/{id}`
 * agrega lo que la cabecera no expone: `cargo`, `celular` y `correo`.
 */
const responsable = computed(() => {
  const r = reporte.value?.responsable || {}
  const u: any = reporte.value?.usuario && typeof reporte.value.usuario === 'object'
    ? reporte.value.usuario
    : {}
  const f: any = fichaUsuario.value || {}
  const nombre = r.nombre || u.nombre || f.nombre || reporte.value?.nombreAlcalde || '-'
  const usuario = String(u.usuario ?? f.usuario ?? f.carnet ?? '')
  const rolNombre = u?.rol && typeof u.rol === 'object' ? String(u.rol.nombre ?? '') : ''
  const cargo = r.cargo || f.cargo || rolNombre || '-'
  const fono = r.fono || String(u.celular ?? '') || f.celular || reporte.value?.fonoAlcalde || '-'
  const correo = r.correo || String(u.correo ?? '') || f.correo || '-'
  return { nombre, usuario, cargo, fono, correo }
})

const aplicaNecesidadesSalud = computed(() => {
  const t = nombreTipoEvento.value.trim().toLowerCase()
    .replace(/[á]/g, 'a').replace(/[é]/g, 'e').replace(/[í]/g, 'i')
    .replace(/[ó]/g, 'o').replace(/[ú]/g, 'u')
  return t.includes('incendio') || t.includes('inundacion') || t.includes('sequia')
})

const activaFotos = computed<PhotoEntry[]>(() =>
  activa.value ? fotoDe(activa.value.section, activa.value.index) : [])

const activaFoto = computed<PhotoEntry | null>(() =>
  activa.value && activaFotos.value[activa.value.pIdx] ? activaFotos.value[activa.value.pIdx] : null)

/**
 * El detalle lee SOLO `GET /edan/formularios/{ref}/completo` (§20.13), la
 * respuesta canónica del documento: `cabecera` (9 `grup_*` + 14 `imp_*`),
 * las 14 secciones con sus filas hijas 1:N (p. ej. `danos_vivienda[].viviendas[]`)
 * y el arreglo `fotos[]`. Se funde `cabecera` a la raíz antes de normalizar,
 * que es la forma que espera `normalizarLocalidadDocumento`.
 */
onMounted(async () => {
  const id = Number(route.params.id)
  try {
    const full = await edanV2Service.getFormularioCompleto(id)
    if (!full || typeof full !== 'object') throw new Error('documento vacio')
    const { cabecera, ...secciones } = full as Record<string, any>
    reporte.value = reportes.localidadToReporte({ ...(cabecera || {}), ...secciones })
    isLoading.value = false
    void loadFichaUsuario()
    await loadFotos()
    autoTransicionRevision()
  } catch {
    loadError.value = `Reporte #${id} no encontrado`
    isLoading.value = false
  }
})

async function autoTransicionRevision() {
  if (auth.idRol !== 6) return
  const estadoId = reporte.value?.idEdanLocalidadEstado || reporte.value?.id_edan_localidad_estado
  if (estadoId !== 2) return
  try {
    await edanLocalidadesService.updateState(reporte.value.id_reporte, 6)
    if (reporte.value.estado) reporte.value.estado.nombre = 'En revision'
  } catch { /* silencioso */ }
}

/**
 * Evidencia fotográfica de la localidad (v2): primero el arreglo `fotos[]`
 * del documento; si no viene, `GET /edan/fotografias` filtrando por la
 * localidad. Los bytes se bajan por uuid con la cola/caché de api/fotosEdan.
 */
/**
 * Ficha del dueño del formulario para completar Cargo/Fono/Correo. Es un
 * extra de presentación: si `GET /usuarios/{id}` falla o no hay id, la
 * tarjeta se queda con lo que ya aporta la `cabecera`.
 */
async function loadFichaUsuario() {
  const idUsuario = Number(reporte.value?.idUsuario ?? reporte.value?.id_usuario ?? 0)
  if (!idUsuario) return
  try {
    fichaUsuario.value = await usuariosService.getUsuario(idUsuario)
  } catch { fichaUsuario.value = null }
}

async function loadFotos() {
  const idLocalidad = reporte.value?.id_reporte
  const uuidLocalidad = String(
    reporte.value?.uuidEdanLocalidad || reporte.value?.uuid_edan_localidad || ''
  )

  /* Fuente principal: la API v2 uuid-first GET /edan/fotografias (id|uuid).
     El arreglo embebido fotos[] queda solo como respaldo (payloads viejos). */
  let filas: any[] = []
  if (idLocalidad || uuidLocalidad) {
    try {
      const { items } = await listarFotos({ id_edan_localidad: uuidLocalidad || idLocalidad })
      filas = items
    } catch { filas = [] }
  }
  if (!filas.length && Array.isArray(reporte.value?.fotos)) filas = reporte.value.fotos
  fotosLocalidad.value = filas

  const unicas = new Map<string, any>()
  filas.forEach((f: any) => {
    const uuid = String(f?.uuidFotografia ?? f?.uuid_fotografia ?? '')
    if (uuid && !unicas.has(uuid)) unicas.set(uuid, f)
  })
  await Promise.all(Array.from(unicas.entries()).map(async ([uuid, f]) => {
    const url = await descargarFotoBlob(urlDescargaFoto(f))
    if (url) fotoUrlPorUuid.value = { ...fotoUrlPorUuid.value, [uuid]: url }
  }))
  fotosLista.value = true
}

/**
 * Coordenadas de un ítem: las de su fila propia o, si el padre no las trae
 * (en viviendas el padre solo lleva los conteos derivados), las de su
 * primera fila hija (`viviendas[]`).
 */
function itemCoords(section: string, index: unknown): { lat: number; lon: number } | null {
  const idx = Number(index) || 0
  const arr = reporte.value?.[section]
  const item = Array.isArray(arr) ? arr[idx] : undefined
  return coordsDeItem(item)
}

/**
 * Fotos del ítem: se enlazan por el uuid de su fila DUEÑA, que puede ser una
 * hija 1:N (la foto de una vivienda se registra con `tipo_entidad='vivienda'`
 * y el uuid de `viviendas[j]`, no del padre) o por la ruta espejada. Las
 * miniaturas se cuelgan del ítem padre, que es lo que esta vista renderiza.
 */
function fotoDe(section: string, index: unknown): PhotoEntry[] {
  const idx = Number(index) || 0
  const arr = reporte.value?.[section]
  const item = Array.isArray(arr) ? arr[idx] : undefined
  if (!item) return []
  const out: PhotoEntry[] = []
  for (const f of filtrarFotosDeItem(item, fotosLocalidad.value)) {
    const uuid = String(f?.uuidFotografia ?? f?.uuid_fotografia ?? '')
    const url = uuid ? (fotoUrlPorUuid.value[uuid] || '') : ''
    if (!url) continue
    const c = coordsDeFoto(item, f)
    out.push({ url, lat: c.lat, lon: c.lon, precision: 0 })
  }
  return out
}

function seccionLabelRel(section: string): string {
  return SECTION_FOTOS.find(([key]) => key === section)?.[1] || section
}

function abrirVisor(section: string, index: unknown, pIdx: unknown) {
  if (!fotoDe(section, index).length) return
  activa.value = { section, index: Number(index) || 0, pIdx: Number(pIdx) || 0 }
}

function cerrarVisor() {
  activa.value = null
}

/* ═══════ TIRA DE EVIDENCIA FOTOGRÁFICA ═══════
 * Mismo lenguaje visual que la franja de documentos del RIDA (carrusel
 * horizontal), pero con contenido propio de la localidad: sus fotos de
 * evidencia, aplanadas desde las secciones de impacto. El clic reabre el
 * visor fullscreen existente con el contexto (sección, ítem, foto). */
const fotosLista = ref(false)

const tiraFotos = computed(() => {
  const out: Array<{ src: string; seccion: string; index: number; fi: number; etiqueta: string }> = []
  const r = reporte.value as any
  if (!r) return out
  for (const [section, label] of SECTION_FOTOS) {
    const arr = Array.isArray(r[section]) ? r[section] : []
    for (let i = 0; i < arr.length; i++) {
      const fotos = fotoDe(section, i)
      if (!fotos.length) continue
      fotos.forEach((f, fi) => out.push({ src: f.url, seccion: section, index: i, fi, etiqueta: label }))
    }
  }
  return out
})

function prevFoto() {
  if (!activa.value || activaFotos.value.length < 2) return
  activa.value = { ...activa.value, pIdx: (activa.value.pIdx - 1 + activaFotos.value.length) % activaFotos.value.length }
}

function nextFoto() {
  if (!activa.value || activaFotos.value.length < 2) return
  activa.value = { ...activa.value, pIdx: (activa.value.pIdx + 1) % activaFotos.value.length }
}

function inc1(v: unknown): number {
  return (Number(v) || 0) + 1
}

function fmtCoord(v: number): string {
  return v ? v.toFixed(6) : ''
}

function formatDate(d?: string) {
  if (!d) return '-'
  try { return parseFechaLocal(d).toLocaleDateString('es-BO', { day: '2-digit', month: 'long', year: 'numeric' }) } catch { return d }
}

function formatHora(h?: string) {
  if (!h) return '-'
  const t = String(h).trim()
  return /^\d{1,2}:\d{2}(:\d{2})?$/.test(t) ? t.slice(0, 5) : t
}

function formatoKm(v: any) {
  const num = Number(v) || 0
  return num ? (num === Math.round(num) ? String(num) : num.toFixed(2)) : '0'
}

function n(v: any) {
  const num = Number(v) || 0
  return num || 0
}

function na(v: any) {
  return Number(v) || 0
}

function label(v: unknown): string {
  if (v === null || v === undefined) return '-'
  if (typeof v === 'string') return v.trim() || '-'
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (typeof v === 'object' && !Array.isArray(v)) {
    const o = v as Record<string, unknown>
    const n = o.nombre ?? o.nombre_grupo ?? o.nombre_establecimiento ?? o.nombre_grupo_vulnerable ?? ''
    if (typeof n === 'string' && n.trim()) return n.trim()
  }
  return '-'
}

/** `danos_viales` (v2): la fila trae el tipo como booleanos `via` / `puente`. */
function viaLabel(d: any): string {
  const partes: string[] = []
  if (d?.via === true) partes.push('Vía')
  if (d?.puente === true) partes.push('Puente')
  return partes.length ? partes.join(' y ') : '-'
}

/** `proteccion.grupo` (v2): catálogo que el normalizador aplana a su `nombre`. */
function grupoLabel(g: any): string {
  const v = g?.grupo
  if (v && typeof v === 'object') return String(v.nombre ?? '')
  return String(v ?? '')
}

function tipoLocalidadNombre(r: any): string {
  const t = r.tipoLocalidad ?? r.tipo_localidad
  if (t && typeof t === 'object') return String(t.nombre ?? t.tipo_localidad_nombre ?? '')
  return String(t || '')
}

function onFotoLoad(e: Event) {
  const img = e.target as HTMLImageElement
  img.closest('.foto-thumb')?.classList.add('foto-loaded')
}

function imgFallback(e: Event) {
  const img = e.target as HTMLImageElement
  img.style.display = 'none'
  img.onerror = null
  const thumb = img.closest('.foto-thumb')
  if (thumb) thumb.classList.add('foto-no-img')
}

function handleEdit() {
  if (!reporte.value?.id_reporte) return
  sessionStorage.setItem('localidad_edit', JSON.stringify(reporte.value))
  router.push({ name: 'edanlocal-nuevo', query: { editar: String(reporte.value.id_reporte) } })
}

function onKeydown(e: KeyboardEvent) {
  if (!activa.value) return
  if (e.key === 'Escape') cerrarVisor()
  else if (e.key === 'ArrowLeft') prevFoto()
  else if (e.key === 'ArrowRight') nextFoto()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  limpiarFotoCache()
})
</script>

<style scoped>
.detail-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}
.detail-layout { display: grid; grid-template-columns: 1fr 300px; gap: 24px; align-items: start; }
.detail-main { min-width: 0; }
.detail-document { background: var(--white); border-radius: var(--radius-md); box-shadow: var(--shadow-md); overflow: hidden; }

.doc-header {
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  color: white;
  padding: 28px 32px 24px;
}
.doc-header-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.doc-header-left { min-width: 0; }
.doc-header-eyebrow { display: flex; align-items: center; gap: 6px; font-size: 12px; opacity: 0.6; font-weight: 500; margin-bottom: 6px; }
.doc-header-id { font-family: monospace; font-weight: 700; opacity: 0.8; }
.doc-header-sep { opacity: 0.4; }
.doc-header h2 { font-size: 26px; font-weight: 800; margin: 0; letter-spacing: -0.5px; line-height: 1.2; }
.doc-header-sub { font-size: 13px; opacity: 0.55; margin-top: 6px; font-weight: 400; }

.badge-lg { padding: 6px 14px; font-size: 12px; font-weight: 700; border-radius: 8px; text-transform: uppercase; letter-spacing: 0.5px; flex-shrink: 0; }

.doc-header-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 16px; }
.htag { padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.85); }
.htag.tag-orange { background: rgba(251,146,60,0.25); color: #fb923c; }
.htag.tag-red { background: rgba(248,113,113,0.25); color: #f87171; }
.htag.tag-blue { background: rgba(96,165,250,0.25); color: #60a5fa; }
.htag.tag-yellow { background: rgba(251,191,36,0.25); color: #fbbf24; }
.htag.tag-green { background: rgba(74,222,128,0.25); color: #4ade80; }
.htag.tag-purple { background: rgba(192,132,252,0.25); color: #c084fc; }

.doc-header-actions { display: flex; align-items: center; gap: 8px; margin-top: 16px; }
/* Nota cuando el formulario no es editable (dueño + estado 1/4). */
.doc-solo-lectura {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 6px;
  padding: 6px 12px;
}
.btn-h {
  padding: 7px 16px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  text-decoration: none;
  transition: all 0.15s;
  border: none;
  background: rgba(255,255,255,0.12);
  color: white;
}
.btn-h:hover { background: rgba(255,255,255,0.22); }
.btn-h-outline { background: transparent; border: 1px solid rgba(255,255,255,0.2); }
.btn-h-outline:hover { background: rgba(255,255,255,0.08); }

.doc-section { padding: 16px 24px; border-bottom: 1px solid var(--gray-100); }
.doc-section h3 { font-size: 13px; font-weight: 700; color: var(--gray-600); text-transform: uppercase; margin-bottom: 12px; display: flex; gap: 8px; align-items: center; }
.section-num { display: inline-flex; width: 22px; height: 22px; background: var(--primary-100); color: var(--primary); border-radius: 50%; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; }

.doc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.doc-field label { display: block; font-size: 11px; color: var(--gray-400); text-transform: uppercase; }
.doc-field span { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.full-width { grid-column: 1 / -1; }

.detail-card { background: var(--gray-50); border: 1px solid var(--gray-100); border-radius: var(--radius); padding: 12px; margin-bottom: 8px; }
.detail-card .card-header { font-size: 12px; font-weight: 700; color: var(--primary); margin-bottom: 8px; }
.card-row { display: flex; gap: 8px; font-size: 12px; padding: 3px 0; }
.card-label { color: var(--gray-400); font-weight: 600; min-width: 90px; }

.doc-sub { font-size: 12px; font-weight: 800; color: var(--primary); text-transform: uppercase; margin: 12px 0 6px; }
.sin-registros { font-size: 12px; color: var(--gray-400); padding: 2px 0 6px; }

.impact-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.tag { padding: 3px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; background: var(--primary-50); color: var(--primary); }
.tag-danger { background: var(--danger-light); color: var(--danger); }
.tag-orange { background: var(--primary-50); color: var(--primary-dark); }
.tag-red { background: var(--danger-light); color: var(--danger); }
.tag-blue { background: var(--primary-100); color: var(--primary-light); }
.tag-yellow { background: var(--warning-light); color: var(--warning); }
.tag-green { background: var(--success-light); color: var(--success); }
.tag-purple { background: var(--purple-light); color: var(--purple); }
.danger { color: var(--danger); font-weight: 700; }

.item-fotos { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
.foto-thumb { width: 96px; height: 96px; border-radius: 8px; overflow: hidden; border: 1px solid var(--gray-200); cursor: pointer; background: var(--gray-100); position: relative; }
.foto-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; filter: blur(8px); transform: scale(1.05); transition: filter 0.4s ease, transform 0.4s ease; }
.foto-thumb.foto-loaded img { filter: none; transform: scale(1); }
.foto-thumb.foto-no-img { background: var(--gray-100); display: flex; align-items: center; justify-content: center; }
.foto-thumb.foto-no-img::before { content: ""; width: 28px; height: 28px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23999' stroke-width='1.5'%3E%3Crect x='3' y='3' width='18' height='18' rx='2'/%3E%3Ccircle cx='8.5' cy='8.5' r='1.5'/%3E%3Cpolyline points='21 15 16 10 5 21'/%3E%3C/svg%3E") center/contain no-repeat; }
.foto-thumb.foto-no-img img { display: none; }
/* ── Banner de motivo de rechazo UGR ── */
.doc-rechazo {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin: 16px 24px 0;
  padding: 12px 14px;
  background: #FEF2F2;
  border-left: 4px solid #B91C1C;
  border-radius: 0 8px 8px 0;
  color: #7F1D1D;
}
.doc-rechazo svg { flex: none; margin-top: 1px; }
.doc-rechazo-cuerpo strong { display: block; font-size: 12.5px; font-weight: 800; margin-bottom: 3px; }
.doc-rechazo-cuerpo p { margin: 0; font-size: 13px; line-height: 1.45; white-space: pre-line; }

/* ── Tira de evidencia fotográfica: una sección del documento, no una tarjeta ──
   misma geometría que .doc-section (padding + divisor) para que no quede
   pegada al cabezal ni al siguiente bloque. */
.foto-franja {
  padding: 18px 24px 10px;
  border-bottom: 1px solid var(--gray-100);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.foto-franja-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.foto-franja-titulo { font-size: 14px; font-weight: 800; color: var(--gray-800); margin: 0; }
.foto-franja-count { font-size: 11px; font-weight: 700; background: var(--gray-100); color: var(--gray-600); border-radius: 999px; padding: 2px 9px; }
.foto-scroll { display: flex; gap: 10px; overflow-x: auto; overflow-y: hidden; padding: 8px 2px 12px; scrollbar-width: thin; }
.foto-scroll::-webkit-scrollbar { height: 8px; }
.foto-scroll::-webkit-scrollbar-thumb { background: var(--gray-300, #CBD5E1); border-radius: 999px; }
.foto-card {
  flex: 0 0 auto;
  width: 196px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  cursor: pointer;
  transition: box-shadow 0.15s ease, transform 0.15s ease;
}
.foto-card:hover { box-shadow: 0 6px 18px rgba(15, 23, 42, 0.10); transform: translateY(-1px); }
.foto-card-img { width: 100%; height: 120px; border-radius: 8px; }
.foto-card-seccion { font-size: 10.5px; font-weight: 700; color: var(--primary, #0E7490); text-transform: uppercase; letter-spacing: 0.04em; }
.foto-franja-vacia {
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 8px 0 10px;
  padding: 18px;
  border: 2px dashed var(--gray-200);
  border-radius: 10px;
  background: var(--gray-50);
  color: var(--gray-400);
  font-size: 12.5px;
}
.foto-loading { width: 100%; height: 100%; display: block; background: linear-gradient(110deg, var(--gray-200) 30%, var(--gray-100) 50%, var(--gray-200) 70%); background-size: 200% 100%; animation: shimmer 1.4s ease-in-out infinite; border-radius: 8px; }
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
.foto-coords { display: block; margin-top: 4px; font-size: 9px; color: var(--gray-400); font-family: monospace; text-align: center; word-break: break-all; }

.decl-banner { display: flex; gap: 10px; align-items: flex-start; margin: 16px 24px 24px; padding: 14px; background: var(--warning-light); border: 1px solid var(--warning); border-radius: 12px; font-size: 12px; color: var(--gray-600); line-height: 1.5; }

.visor { position: fixed; inset: 0; background: rgba(0,0,0,0.92); z-index: 999; display: flex; align-items: center; justify-content: center; }
.visor img { max-width: 90vw; max-height: 80vh; object-fit: contain; border-radius: 6px; }
.visor-chip { position: absolute; top: 16px; left: 16px; background: rgba(255,255,255,0.12); color: #fff; font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 8px; }
.visor-coords { position: absolute; bottom: 18px; left: 50%; transform: translateX(-50%); background: rgba(255,255,255,0.12); color: #fff; font-size: 12px; padding: 8px 12px; border-radius: 10px; display: flex; gap: 6px; align-items: center; font-family: monospace; }
.visor-count { position: absolute; bottom: 18px; right: 18px; background: rgba(255,255,255,0.12); color: #fff; font-size: 12px; padding: 6px 10px; border-radius: 8px; }
.visor-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.15); color: #fff; border: none; font-size: 20px; cursor: pointer; line-height: 1; }
.visor-prev { left: 16px; }
.visor-next { right: 16px; }
.visor-close { position: absolute; top: 16px; right: 16px; width: 36px; height: 36px; border-radius: 50%; background: rgba(255,255,255,0.15); color: #fff; border: none; font-size: 18px; cursor: pointer; line-height: 1; }

.detail-sidebar { position: sticky; top: 20px; }
.info-rows { display: flex; flex-direction: column; gap: 8px; }
.info-row { display: flex; justify-content: space-between; align-items: center; padding: 4px 0; }
.info-label { font-size: 12px; color: var(--gray-400); }
.info-value { font-size: 13px; font-weight: 600; color: var(--gray-800); }
.badge { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.badge-gray { background: var(--gray-100); color: var(--gray-600); }
.badge-success { background: var(--success-light); color: var(--success); }
.badge-warning { background: var(--warning-light); color: var(--warning); }
.badge-danger { background: var(--danger-light); color: var(--danger); }
.loading-page, .empty-page { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; gap: 16px; }

@media (max-width: 900px) {
  .detail-layout { grid-template-columns: 1fr; }
  .doc-header-row { flex-direction: column; gap: 10px; }
}
@media (max-width: 480px) {
  .doc-header { padding: 20px 18px; }
  .doc-header h2 { font-size: 20px; }
}
</style>