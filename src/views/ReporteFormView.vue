<template>
  <div class="rea-form-page rea-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Nuevo Reporte de Eventos Adversos</h1>
        <p class="page-subtitle">Reporte de Eventos Adversos</p>
      </div>
      <router-link to="/app" class="btn btn-secondary">Cancelar</router-link>
    </div>

    <form @submit.prevent="goToPreview" novalidate class="form-layout">
      <div class="form-main">

        <!-- 01. DATOS GENERALES -->
        <details class="form-section" open>
          <summary class="section-header">
            <span class="section-num">01</span> Datos Generales
            <span class="section-badge" :class="seccionCompletada.datosGenerales ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.datosGenerales ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="form-grid grid-2">
              <div class="input-group">
                <label class="required">Tipo de Evento</label>
                <select v-model="form.id_tipo_evento" class="input" :class="{ error: errors.id_tipo_evento }">
                  <option :value="0">Seleccione un tipo...</option>
                  <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
                </select>
                <span v-if="errors.id_tipo_evento" class="error-text">{{ errors.id_tipo_evento }}</span>
              </div>
              <div class="input-group">
                <label class="required">Fecha del Evento</label>
                <input v-model="form.fecha_evento" type="date" class="input" :class="{ error: errors.fecha_evento }" :max="today" />
                <span v-if="errors.fecha_evento" class="error-text">{{ errors.fecha_evento }}</span>
              </div>
              <div class="input-group">
                <label class="required">Hora del Evento</label>
                <div class="time-input-group">
                  <select v-model="hour12" class="input time-select">
                    <option v-for="h in hours12" :key="h" :value="h">{{ h }}</option>
                  </select>
                  <div class="ampm-toggle">
                    <button type="button" class="ampm-btn" :class="{ active: ampm === 'AM' }" @click="ampm = 'AM'">AM</button>
                    <button type="button" class="ampm-btn" :class="{ active: ampm === 'PM' }" @click="ampm = 'PM'">PM</button>
                  </div>
                </div>
              </div>
              <div class="input-group">
                <label class="required">Departamento</label>
                <select v-model="selectedDepto" class="input" @change="onDeptoChange">
                  <option :value="0">Seleccione departamento...</option>
                  <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Provincia</label>
                <select v-model="selectedProv" class="input" @change="onProvChange" :disabled="!selectedDepto">
                  <option :value="0">Seleccione provincia...</option>
                  <option v-for="p in provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Municipio</label>
                <select v-model="selectedMun" class="input" @change="onMunicipioChange" :disabled="!selectedProv">
                  <option :value="0">Seleccione municipio...</option>
                  <option v-for="m in municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                </select>
              </div>
            </div>
            <div class="input-group full-width" style="margin-top:12px">
              <label class="required">Descripcion del Evento</label>
              <textarea v-model="form.descripcion" class="input" :class="{ error: errors.descripcion }" rows="3" placeholder="Describa el evento adverso..." required></textarea>
              <span v-if="errors.descripcion" class="error-text">{{ errors.descripcion }}</span>
            </div>
            <div class="gps-section" style="margin-top:16px">
              <div class="gps-header">
                <label class="required">Coordenadas GPS</label>
                <button type="button" class="btn btn-sm" :class="gpsMode === 'auto' ? 'btn-primary' : 'btn-secondary'" @click="gpsMode = 'auto'">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>
                  GPS Automatico
                </button>
                <button type="button" class="btn btn-sm" :class="gpsMode === 'manual' ? 'btn-primary' : 'btn-secondary'" @click="gpsMode = 'manual'">Ingreso Manual</button>
              </div>
              <div v-if="gpsMode === 'auto'" class="gps-auto">
                <button type="button" class="btn btn-primary" @click="getGPS" :disabled="geoLoading">
                  <span v-if="geoLoading" class="loading-spinner"></span>
                  <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  {{ geoLoading ? 'Obteniendo...' : 'Obtener Coordenadas' }}
                </button>
                <span v-if="accuracy" class="gps-accuracy">Precision: {{ Math.round(accuracy) }}m</span>
              </div>
              <div v-else class="gps-manual grid-2">
                <div class="input-group">
                  <label>Latitud</label>
                  <input v-model.number="form.coordenada_lat" type="number" step="any" class="input" placeholder="-16.5000" />
                </div>
                <div class="input-group">
                  <label>Longitud</label>
                  <input v-model.number="form.coordenada_lon" type="number" step="any" class="input" placeholder="-68.1500" />
                </div>
              </div>
              <span v-if="errors.coordenadas" class="error-text" style="margin-top:8px;display:block">{{ errors.coordenadas }}</span>
              <div v-if="form.coordenada_lat && form.coordenada_lon" class="gps-preview">
                <span class="gps-coords">Lat: {{ Number(form.coordenada_lat).toFixed(6) }} | Lon: {{ Number(form.coordenada_lon).toFixed(6) }}</span>
              </div>
            </div>
          </div>
        </details>

        <!-- 02. LOCALIDAD -->
        <details class="form-section" open>
          <summary class="section-header">
            <span class="section-num">02</span> Localidad Afectada
            <span class="section-badge" :class="seccionCompletada.localidad ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.localidad ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="input-group">
              <label class="required">Tipo de localidad</label>
              <select v-model="form.idTipoLocalidad" class="input">
                <option :value="0">Seleccione un tipo...</option>
                <option v-for="tipo in tiposLocalidad" :key="tipo.idTipoLocalidad || tipo.id" :value="tipo.idTipoLocalidad || tipo.id">{{ tipo.nombre }}</option>
              </select>
            </div>
            <div class="input-group">
              <label class="required">Nombre de la comunidad / localidad / barrio</label>
              <input v-model="form.localidad.nombre" type="text" class="input" placeholder="Nombre de la localidad" />
            </div>
            <div style="margin-top:12px">
              <label style="font-size:11px;font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;display:block">Impactos identificados</label>
              <div class="impact-grid">
                <label class="impact-check" :class="{ active: form.localidad.impactos.poblacion }"><input type="checkbox" v-model="form.localidad.impactos.poblacion" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span><span class="impact-label">Poblacion</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.salud }"><input type="checkbox" v-model="form.localidad.impactos.salud" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></span><span class="impact-label">Salud</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.infraestructura }"><input type="checkbox" v-model="form.localidad.impactos.infraestructura" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg></span><span class="impact-label">Infraestructura</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.servicios }"><input type="checkbox" v-model="form.localidad.impactos.servicios" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg></span><span class="impact-label">Servicios</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.educacion }"><input type="checkbox" v-model="form.localidad.impactos.educacion" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg></span><span class="impact-label">Educacion</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.vivienda }"><input type="checkbox" v-model="form.localidad.impactos.vivienda" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></span><span class="impact-label">Vivienda</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.agropecuario }"><input type="checkbox" v-model="form.localidad.impactos.agropecuario" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22c4-4 8-7.5 8-12a8 8 0 10-16 0c0 4.5 4 8 8 12z"/><circle cx="12" cy="10" r="3"/></svg></span><span class="impact-label">Agropecuario</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.proteccion }"><input type="checkbox" v-model="form.localidad.impactos.proteccion" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span><span class="impact-label">Proteccion</span></label>
                <label class="impact-check" :class="{ active: form.localidad.impactos.necesidades }"><input type="checkbox" v-model="form.localidad.impactos.necesidades" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg></span><span class="impact-label">Necesidades</span></label>
              </div>
            </div>
          </div>
        </details>

        <!-- 03. POBLACION AFECTADA -->
        <details class="form-section" open v-if="form.localidad.impactos.poblacion">
          <summary class="section-header">
            <span class="section-num">03</span> Poblacion Afectada
            <span class="section-badge" :class="seccionCompletada.poblacion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.poblacion ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="form-grid grid-3">
              <div class="input-group">
                <label>Total poblacion afectada</label>
                <input v-model.number="form.totalPoblacionAfectada" type="number" min="0" class="input" placeholder="0" />
              </div>
              <div class="input-group">
                <label>Total familias afectadas</label>
                <input v-model.number="form.totalFamiliasAfectadas" type="number" min="0" class="input" placeholder="0" />
              </div>
              <div class="input-group">
                <label>Total familias damnificadas</label>
                <input v-model.number="form.totalFamiliasDamnificadas" type="number" min="0" class="input" placeholder="0" />
              </div>
            </div>
          </div>
        </details>

        <!-- 04. IMPACTO EN POBLACION -->
        <details class="form-section" v-if="form.localidad.impactos.poblacion">
          <summary class="section-header">
            <span class="section-num">04</span> Impacto en Poblacion
            <span class="section-badge" :class="seccionCompletada.impactoPoblacion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.impactoPoblacion ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div v-for="(impacto, i) in form.impactoPoblacion" :key="'impacto-'+i" class="table-card">
              <div class="table-card-header">
                <span>Grupo etario {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeImpactoPoblacion(i)" v-if="form.impactoPoblacion.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group">
                  <label>Grupo etario</label>
                  <select v-model="impacto.grupoEtario" class="input">
                    <option value="">Seleccione un grupo...</option>
                    <option v-for="grupo in gruposEtariosDisponibles(i)" :key="grupo" :value="grupo">{{ grupo }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Fallecidos</label>
                  <input v-model.number="impacto.fallecidos" type="number" min="0" class="input" placeholder="0" />
                </div>
                <div class="input-group">
                  <label>Heridos</label>
                  <input v-model.number="impacto.heridos" type="number" min="0" class="input" placeholder="0" />
                </div>
                <div class="input-group">
                  <label>Desaparecidos</label>
                  <input v-model.number="impacto.desaparecidos" type="number" min="0" class="input" placeholder="0" />
                </div>
              </div>
              <div class="input-group full-width">
                <label>Observaciones</label>
                <textarea v-model="impacto.observaciones" class="input" rows="2"></textarea>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addImpactoPoblacion" :disabled="form.impactoPoblacion.length >= gruposEtarios.length">+ Agregar grupo etario</button>
          </div>
        </details>

        <!-- 05. NECESIDADES PRIMERA RESPUESTA -->
        <details class="form-section" v-if="form.localidad.impactos.poblacion">
          <summary class="section-header">
            <span class="section-num">05</span> Necesidades Primera Respuesta
            <span class="section-badge" :class="seccionCompletada.necesidadRespuesta ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.necesidadRespuesta ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="checkbox-inline">
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.busqueda" /><span>Busqueda</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.salvamento" /><span>Salvamento / Rescate</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.evacuacion" /><span>Evacuacion</span></label>
            </div>
            <div class="input-group full-width" style="margin-top:8px">
              <label>Observaciones</label>
              <textarea v-model="form.necesidadPrimeraRespuesta.observaciones" class="input" rows="2"></textarea>
            </div>
          </div>
        </details>

        <!-- 06. SALUD -->
        <details class="form-section" v-if="form.localidad.impactos.salud">
          <summary class="section-header">
            <span class="section-num">06</span> Salud
            <span class="section-badge" :class="seccionCompletada.salud ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.salud ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div v-for="(s, i) in form.establecimientosSalud" :key="'salud-'+i" class="table-card">
              <div class="table-card-header"><span>Establecimiento {{ i + 1 }}</span></div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Nombre</label><input v-model="s.nombreEstablecimiento" type="text" class="input" /></div>
                <div class="input-group"><label>Comunidad</label><input v-model="s.comunidad" type="text" class="input" /></div>
                <div class="input-group">
                  <label>Nivel de atencion</label>
                  <select v-model="s.nivelAtencion" class="input">
                    <option value="">Seleccione...</option>
                    <option value="Primer nivel">Primer nivel</option>
                    <option value="Segundo nivel">Segundo nivel</option>
                    <option value="Tercer nivel">Tercer nivel</option>
                  </select>
                </div>
                <div class="input-group"><label>Medicos afectados</label><input v-model.number="s.medicosAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Enfermeras afectados</label><input v-model.number="s.enfermerasAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Otros afectados</label><input v-model.number="s.otrosAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Latitud</label><input v-model.number="s.coordenadaLat" type="number" step="any" class="input" placeholder="-16.5000" /></div>
                <div class="input-group"><label>Longitud</label><input v-model.number="s.coordenadaLon" type="number" step="any" class="input" placeholder="-68.1500" /></div>
              </div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="s.danoParcial" @change="toggleParcialTotal(s, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="s.danoTotal" @change="toggleParcialTotal(s, 'total')" /><span>Dano total</span></label>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.establecimientosSalud.push(crearEstablecimiento())">+ Agregar establecimiento</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Salud</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.salud = e.target.files[0] || null" />
            </div>
            <div v-if="aplicaNecesidadesSalud" style="margin-top:16px">
              <h4 class="subsection-title">Necesidades en Salud</h4>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Personas que requieren atencion</label><input v-model.number="form.necesidadSalud.numeroPersonas" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Botiquines necesarios</label><input v-model.number="form.necesidadSalud.botiquines" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Otras necesidades</label><input v-model="form.necesidadSalud.otrasNecesidades" type="text" class="input" /></div>
              <div class="input-group"><label>Observaciones</label><textarea v-model="form.necesidadSalud.observaciones" class="input" rows="2"></textarea></div>
            </div>
          </div>
        </details>
        <details class="form-section" v-if="form.localidad.impactos.infraestructura">
          <summary class="section-header">
            <span class="section-num">07</span> Infraestructura
            <span class="section-badge" :class="seccionCompletada.infraestructura ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.infraestructura ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">7.1 Vias y puentes</h4>
            <div v-for="(d, i) in form.danosViales" :key="'vial-'+i" class="table-card">
              <div class="table-card-header"><span>Via {{ i + 1 }}</span><button type="button" class="btn-remove" @click="form.danosViales.splice(i,1)" v-if="form.danosViales.length > 1">&times;</button></div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Tipo</label><select v-model="d.tipo" class="input"><option value="">Seleccione...</option><option value="via">Via</option><option value="puente">Puente</option></select></div>
                <div class="input-group"><label>Tramo</label><input v-model="d.tramo" type="text" class="input" /></div>
                <div class="input-group"><label>Km de daño</label><input v-model.number="d.kmDanio" type="number" min="0" step="0.01" class="input" placeholder="0" /></div>
              </div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="d.danoParcial" @change="toggleParcialTotal(d, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="d.danoTotal" @change="toggleParcialTotal(d, 'total')" /><span>Dano total</span></label>
              </div>
              <div class="input-group"><label>Observaciones</label><input v-model="d.observaciones" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.danosViales.push({tipo:'',tramo:'',kmDanio:0,danoParcial:false,danoTotal:false,observaciones:''})">+ Agregar via</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Vias</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.vias = e.target.files[0] || null" />
            </div>

            <h4 class="subsection-title">7.2 Infraestructura publica</h4>
            <div v-for="(d, i) in form.danosInfraPublica" :key="'infra-'+i" class="table-card">
              <div class="table-card-header"><span>Infraestructura {{ i + 1 }}</span><button type="button" class="btn-remove" @click="form.danosInfraPublica.splice(i,1)" v-if="form.danosInfraPublica.length > 1">&times;</button></div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Comunidad</label><input v-model="d.comunidad" type="text" class="input" /></div>
                <div class="input-group"><label>Tipo de estructura</label><input v-model="d.tipoEstructura" type="text" class="input" /></div>
              </div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="d.danoParcial" @change="toggleParcialTotal(d, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="d.danoTotal" @change="toggleParcialTotal(d, 'total')" /><span>Dano total</span></label>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.danosInfraPublica.push({comunidad:'',tipoEstructura:'',danoParcial:false,danoTotal:false,observaciones:''})">+ Agregar infraestructura</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Infraestructura</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.infra = e.target.files[0] || null" />
            </div>
          </div>
        </details>

        <!-- 08. SERVICIOS BASICOS -->
        <details class="form-section" v-if="form.localidad.impactos.servicios">
          <summary class="section-header">
            <span class="section-num">08</span> Servicios Basicos
            <span class="section-badge" :class="seccionCompletada.serviciosBasicos ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.serviciosBasicos ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="checkbox-inline">
              <label class="check-inline"><input type="checkbox" v-model="form.serviciosBasicos.luzElectrica" /><span>Luz electrica</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.serviciosBasicos.aguaPotable" /><span>Agua potable</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.serviciosBasicos.alcantarillado" /><span>Alcantarillado</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.serviciosBasicos.gasDomiciliario" /><span>Gas domiciliario</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.serviciosBasicos.telecomunicaciones" /><span>Telecomunicaciones</span></label>
            </div>
            <div class="checkbox-inline" style="margin-top:8px">
              <label class="check-inline"><input type="checkbox" v-model="form.serviciosBasicos.danoParcial" @change="toggleServiciosParcialTotal()" /><span>Dano parcial</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.serviciosBasicos.danoTotal" @change="toggleServiciosParcialTotal()" /><span>Dano total</span></label>
            </div>
            <div class="input-group" style="margin-top:8px"><label>Necesidades inmediatas</label><input v-model="form.serviciosBasicos.necesidadesInmediatas" type="text" class="input" /></div>
            <div class="input-group"><label>Observaciones</label><textarea v-model="form.serviciosBasicos.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 09. EDUCACION -->
        <details class="form-section" v-if="form.localidad.impactos.educacion">
          <summary class="section-header">
            <span class="section-num">09</span> Educacion
            <span class="section-badge" :class="seccionCompletada.educacion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.educacion ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div v-for="(u, i) in form.unidadesEducativas" :key="'edu-'+i" class="table-card">
              <div class="table-card-header"><span>Unidad {{ i + 1 }}</span><button type="button" class="btn-remove" @click="form.unidadesEducativas.splice(i,1)" v-if="form.unidadesEducativas.length > 1">&times;</button></div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Nombre establecimiento</label><input v-model="u.nombreEstablecimiento" type="text" class="input" /></div>
                <div class="input-group"><label>Comunidad</label><input v-model="u.comunidad" type="text" class="input" /></div>
                <div class="input-group"><label>Estudiantes</label><input v-model.number="u.estudiantes" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Profesores</label><input v-model.number="u.profesores" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Administrativos</label><input v-model.number="u.administrativos" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="u.danoParcial" @change="toggleParcialTotal(u, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.danoTotal" @change="toggleParcialTotal(u, 'total')" /><span>Dano total</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.suspensionClases" /><span>Suspension clases</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.perdidaMaterial" /><span>Perdida material</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.funcionaAlbergue" /><span>Funciona como albergue</span></label>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.unidadesEducativas.push({nombreEstablecimiento:'',comunidad:'',danoParcial:false,danoTotal:false,suspensionClases:false,perdidaMaterial:false,funcionaAlbergue:false,estudiantes:0,profesores:0,administrativos:0,observaciones:''})">+ Agregar unidad</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Educacion</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.educacion = e.target.files[0] || null" />
            </div>
          </div>
        </details>

        <!-- 10. VIVIENDA -->
        <details class="form-section" v-if="form.localidad.impactos.vivienda">
          <summary class="section-header">
            <span class="section-num">10</span> Vivienda
            <span class="section-badge" :class="seccionCompletada.vivienda ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.vivienda ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div v-for="(v, i) in form.danosVivienda" :key="'viv-'+i" class="table-card">
              <div class="table-card-header"><span>Comunidad {{ i + 1 }}</span><button type="button" class="btn-remove" @click="form.danosVivienda.splice(i,1)" v-if="form.danosVivienda.length > 1">&times;</button></div>
              <div class="input-group"><label>Comunidad</label><input v-model="v.comunidad" type="text" class="input" /></div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Dano parcial</label><input v-model.number="v.danoParcial" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Dano total</label><input v-model.number="v.danoTotal" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Necesidades inmediatas</label><input v-model="v.necesidadesInmediatas" type="text" class="input" /></div>
              <div class="input-group"><label>Observaciones</label><input v-model="v.observaciones" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.danosVivienda.push({comunidad:'',danoParcial:0,danoTotal:0,necesidadesInmediatas:'',observaciones:''})">+ Agregar comunidad</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Vivienda</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.vivienda = e.target.files[0] || null" />
            </div>
          </div>
        </details>

        <!-- 11. AGROPECUARIO -->
        <details class="form-section" v-if="form.localidad.impactos.agropecuario">
          <summary class="section-header">
            <span class="section-num">11</span> Agropecuario
            <span class="section-badge" :class="seccionCompletada.agropecuario ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.agropecuario ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">11.1 Agricultura</h4>
            <div v-for="(a, i) in form.danosAgricultura" :key="'agri-'+i" class="table-card">
              <div class="table-card-header"><span>Cultivo {{ i + 1 }}</span><button type="button" class="btn-remove" @click="form.danosAgricultura.splice(i,1)" v-if="form.danosAgricultura.length > 1">&times;</button></div>
              <div class="form-grid grid-3">
                <div class="input-group">
                  <label>Grupo de cultivo</label>
                  <select v-model="a.grupoCultivo" class="input" @change="onGrupoCultivoChange(a)">
                    <option value="">Seleccione un grupo...</option>
                    <option v-for="grupo in gruposCultivo" :key="grupo.grupo" :value="grupo.grupo">{{ grupo.grupo }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Cultivo</label>
                  <select v-model.number="a.idCultivo" class="input" :disabled="!a.grupoCultivo" @change="onCultivoSelect(a)">
                    <option :value="0">Seleccione un cultivo...</option>
                    <option v-for="cultivo in cultivosDeGrupo(a.grupoCultivo)" :key="cultivo.id" :value="cultivo.id">{{ cultivo.nombre }}</option>
                  </select>
                </div>
                <div class="input-group"><label>Ha afectadas</label><input v-model.number="a.hectareasAfectadas" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Ha perdidas</label><input v-model.number="a.hectareasPerdidas" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Necesidades</label><input v-model="a.necesidadesInmediatas" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.danosAgricultura.push({grupoCultivo:'',idCultivo:0,tipoCultivo:'',hectareasAfectadas:0,hectareasPerdidas:0,necesidadesInmediatas:'',observaciones:''})">+ Agregar cultivo</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Agricultura</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.agricultura = e.target.files[0] || null" />
            </div>

            <h4 class="subsection-title">11.2 Pecuario</h4>
            <div v-for="(p, i) in form.danosPecuarios" :key="'pec-'+i" class="table-card">
              <div class="table-card-header"><span>Animal {{ i + 1 }}</span><button type="button" class="btn-remove" @click="form.danosPecuarios.splice(i,1)" v-if="form.danosPecuarios.length > 1">&times;</button></div>
              <div class="form-grid grid-2">
                <div class="input-group">
                  <label>Grupo pecuario</label>
                  <select v-model="p.grupoPecuario" class="input" @change="onGrupoPecuarioChange(p)">
                    <option value="">Seleccione un grupo...</option>
                    <option v-for="grupo in gruposPecuario" :key="grupo.grupo" :value="grupo.grupo">{{ grupo.grupo }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Especie</label>
                  <select v-model.number="p.idEspecie" class="input" :disabled="!p.grupoPecuario" @change="onPecuarioSelect(p)">
                    <option :value="0">Seleccione una especie...</option>
                    <option v-for="especie in pecuarioDeGrupo(p.grupoPecuario)" :key="especie.id" :value="especie.id">{{ especie.nombre }}</option>
                  </select>
                </div>
                <div class="input-group"><label>Raza</label><input v-model="p.raza" type="text" class="input" /></div>
                <div class="input-group"><label>Afectados</label><input v-model.number="p.animalesAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Muertos</label><input v-model.number="p.animalesMuertos" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Necesidades inmediatas</label><input v-model="p.necesidadesInmediatas" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.danosPecuarios.push({grupoPecuario:'',idEspecie:0,especie:'',raza:'',animalesAfectados:0,animalesMuertos:0,necesidadesInmediatas:''})">+ Agregar animal</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Pecuario</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.pecuario = e.target.files[0] || null" />
            </div>
          </div>
        </details>

        <!-- 12. INFRAESTRUCTURA PRODUCTIVA -->
        <details class="form-section" v-if="form.localidad.impactos.agropecuario">
          <summary class="section-header">
            <span class="section-num">12</span> Infraestructura Productiva
            <span class="section-badge" :class="seccionCompletada.infraProductiva ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.infraProductiva ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div v-for="(item, i) in form.infraProductiva" :key="'iprod-'+i" class="table-card">
              <div class="table-card-header">
                <span>Infraestructura {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="form.infraProductiva.splice(i, 1)" v-if="form.infraProductiva.length > 1">&times;</button>
              </div>
              <div class="input-group"><label>Tipo de infraestructura</label><input v-model="item.tipo" type="text" class="input" /></div>
              <div class="form-grid grid-2" style="margin-top:8px">
                <div class="input-group"><label>Daño parcial</label><input v-model.number="item.danoParcial" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Daño total</label><input v-model.number="item.danoTotal" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Latitud</label><input v-model.number="item.coordenadaLat" type="number" step="any" class="input" placeholder="-16.5000" /></div>
                <div class="input-group"><label>Longitud</label><input v-model.number="item.coordenadaLon" type="number" step="any" class="input" placeholder="-68.1500" /></div>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="form.infraProductiva.push({ tipo: '', danoParcial: 0, danoTotal: 0, coordenadaLat: null, coordenadaLon: null })">+ Agregar infraestructura</button>
            <div class="input-group" style="margin-top:12px">
              <label>Fotografia de Infraestructura Productiva</label>
              <input type="file" accept="image/*" class="input" @change="(e: any) => form.fotos.infraProductiva = e.target.files[0] || null" />
            </div>
          </div>
        </details>

        <!-- 13. PROTECCION -->
        <details class="form-section" v-if="form.localidad.impactos.proteccion">
          <summary class="section-header">
            <span class="section-num">13</span> Proteccion
            <span class="section-badge" :class="seccionCompletada.proteccion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.proteccion ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="form-grid grid-3">
              <div class="input-group"><label>Ninos</label><input v-model.number="form.proteccion.vulnerables.ninos" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Adolescentes</label><input v-model.number="form.proteccion.vulnerables.adolescentes" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Mujeres lactantes</label><input v-model.number="form.proteccion.vulnerables.mujeresLactantes" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Mujeres embarazadas</label><input v-model.number="form.proteccion.vulnerables.mujeresEmbarazadas" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Adultos mayores</label><input v-model.number="form.proteccion.vulnerables.adultosMayores" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Con discapacidad</label><input v-model.number="form.proteccion.vulnerables.personasDiscapacidad" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Con enfermedad inhabilitante</label><input v-model.number="form.proteccion.vulnerables.personasEnfermedad" type="number" min="0" class="input" placeholder="0" /></div>
            </div>
            <div class="form-grid grid-3" style="margin-top:12px">
              <div class="input-group"><label>Mujeres</label><input v-model.number="form.proteccion.mujeres" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Hombres</label><input v-model.number="form.proteccion.hombres" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Total</label><input v-model.number="form.proteccion.total" type="number" min="0" class="input" placeholder="0" /></div>
            </div>
            <div class="input-group" style="margin-top:8px"><label>Necesidades</label><textarea v-model="form.proteccion.necesidades" class="input" rows="2"></textarea></div>
            <div class="checkbox-inline" style="margin-top:8px">
              <label class="check-inline"><input type="checkbox" v-model="form.proteccion.apoyoPsicosocial" /><span>Apoyo psicologico</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.proteccion.reposicionDocumentos" /><span>Reposicion de documentos</span></label>
            </div>
            <div class="input-group" style="margin-top:8px"><label>Observaciones</label><textarea v-model="form.proteccion.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 14. NECESIDADES HUMANITARIAS -->
        <details class="form-section" v-if="form.localidad.impactos.necesidades">
          <summary class="section-header">
            <span class="section-num">14</span> Necesidades Humanitarias
            <span class="section-badge" :class="seccionCompletada.necesidadesHumanitarias ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.necesidadesHumanitarias ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="checkbox-inline">
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.alimentos" /><span>Alimentos</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.refugioVivienda" /><span>Refugio y vivienda</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.ropaCama" /><span>Ropa de cama</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.articulosHigiene" /><span>Articulos de higiene</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.articulosCocina" /><span>Articulos de cocina</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.prendasVestir" /><span>Prendas de vestir</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.herramientas" /><span>Herramientas</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.almacenamientoAgua" /><span>Almacenamiento de agua</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.banos" /><span>Banos</span></label>
            </div>
            <div class="input-group" style="margin-top:12px"><label>Observaciones</label><textarea v-model="form.necesidadHumanitaria.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 15. RESPONSABLE -->
        <details class="form-section">
          <summary class="section-header">
            <span class="section-num">15</span> Responsable del Formulario
            <span class="section-badge" :class="seccionCompletada.responsable ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.responsable ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="form-grid grid-2">
              <div class="input-group"><label class="required">Nombre y apellido</label><input v-model="form.responsable.nombre" type="text" class="input" required /></div>
              <div class="input-group"><label class="required">Cargo</label><input v-model="form.responsable.cargo" type="text" class="input" required /></div>
              <div class="input-group"><label class="required">Fono / Celular</label><input v-model="form.responsable.fono" type="text" class="input" required /></div>
              <div class="input-group"><label>Correo electronico</label><input v-model="form.responsable.correo" type="email" class="input" /></div>
            </div>
          </div>
        </details>

        <!-- 16. DECLARACION JURADA -->
        <div class="card declaracion">
          <div class="declaracion-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <strong>Declaracion Jurada</strong>
          </div>
          <p>El presente documento tiene caracter de declaracion jurada, siendo de exclusiva responsabilidad del responsable del llenado la autenticidad y veracidad de la informacion incluida en el mismo.</p>
        </div>

      </div>

      <!-- SIDEBAR -->
      <div class="form-sidebar">
        <div class="card card-sticky">
          <div class="card-body">
            <div class="verify-banner">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span>Verifique que todos los datos sean correctos antes de enviar.</span>
            </div>
            <div v-if="Object.keys(errors).length" class="alert alert-error" style="margin-top:12px">
              {{ Object.values(errors).join('. ') }}
            </div>
            <button type="submit" class="btn btn-primary btn-lg" style="width:100%;margin-top:12px">
              Revisar y Enviar
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { useGeolocation } from '../composables/useGeolocation'

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const router = useRouter()
const route = useRoute()
const { accuracy, isLoading: geoLoading, getCurrentPosition } = useGeolocation()

const hours12 = ['01','02','03','04','05','06','07','08','09','10','11','12']
const hour12 = ref('08')
const ampm = ref('AM')
const gpsMode = ref<'auto' | 'manual'>('auto')
const today = computed(() => new Date().toISOString().split('T')[0])
const gruposEtarios = [
  'Niño (a) 0-5 años',
  'Escolar de 6 - 18 años',
  'Adulto de 19 - 60 años',
  'Adulto mayor de 60 años adelante'
]

const selectedDepto = ref<number>(0)
const selectedProv = ref<number>(0)
const selectedMun = ref<number>(0)
const provincias = ref<any[]>([])
const municipios = ref<any[]>([])
const gruposCultivo = ref<Array<{ grupo: string }>>([])
const cultivos = ref<any[]>([])
const gruposPecuario = ref<Array<{ grupo: string }>>([])
const pecuarios = ref<any[]>([])
const tiposLocalidad = ref<any[]>([])

async function onDeptoChange() {
  selectedProv.value = 0
  selectedMun.value = 0
  provincias.value = []
  municipios.value = []
  if (selectedDepto.value) {
    await catalogos.fetchProvincias(selectedDepto.value)
    provincias.value = catalogos.provincias
  }
}

async function onProvChange() {
  selectedMun.value = 0
  municipios.value = []
  if (selectedProv.value && selectedDepto.value) {
    await catalogos.fetchMunicipios(selectedProv.value, selectedDepto.value)
    municipios.value = catalogos.municipios
  }
}

function onMunicipioChange() {}

function cultivosDeGrupo(grupo: string) {
  return cultivos.value.filter(cultivo => cultivo.grupo === grupo)
}

function pecuarioDeGrupo(grupo: string) {
  return pecuarios.value.filter(especie => especie.grupo === grupo)
}

function onGrupoCultivoChange(item: any) {
  item.idCultivo = 0
  item.tipoCultivo = ''
}

function onCultivoSelect(item: any) {
  item.tipoCultivo = cultivos.value.find(cultivo => cultivo.id === item.idCultivo)?.nombre || ''
}

function onGrupoPecuarioChange(item: any) {
  item.idEspecie = 0
  item.especie = ''
}

function onPecuarioSelect(item: any) {
  item.especie = pecuarios.value.find(especie => especie.id === item.idEspecie)?.nombre || ''
}

function crearEstablecimiento() {
  return { nombreEstablecimiento:'', comunidad:'', nivelAtencion:'', danoParcial:false, danoTotal:false, medicosAfectados:0, enfermerasAfectados:0, otrosAfectados:0, coordenadaLat:null, coordenadaLon:null }
}

const form = reactive({
  id_tipo_evento: 0,
  idTipoLocalidad: 0,
  fecha_evento: today.value,
  descripcion: '',
  coordenada_lat: null as number | null,
  coordenada_lon: null as number | null,
  localidad: {
    nombre: '',
    impactos: {
      poblacion: false, salud: false, infraestructura: false,
      servicios: false, educacion: false, vivienda: false,
      agropecuario: false, proteccion: false, necesidades: false
    }
  },
  totalPoblacionAfectada: 0,
  totalFamiliasAfectadas: 0,
  totalFamiliasDamnificadas: 0,
  impactoPoblacion: [{ grupoEtario:'', fallecidos:0, heridos:0, desaparecidos:0, observaciones:'' }],
  necesidadPrimeraRespuesta: { busqueda:false, salvamento:false, evacuacion:false, observaciones:'' },
  establecimientosSalud: [{ nombreEstablecimiento:'', comunidad:'', nivelAtencion:'', danoParcial:false, danoTotal:false, medicosAfectados:0, enfermerasAfectados:0, otrosAfectados:0, coordenadaLat:null, coordenadaLon:null }],
  danosViales: [{ tipo:'', tramo:'', kmDanio:0, danoParcial:false, danoTotal:false, observaciones:'' }],
  danosInfraPublica: [{ comunidad:'', tipoEstructura:'', danoParcial:false, danoTotal:false, observaciones:'' }],
  serviciosBasicos: { luzElectrica:false, aguaPotable:false, alcantarillado:false, gasDomiciliario:false, telecomunicaciones:false, danoParcial:false, danoTotal:false, necesidadesInmediatas:'', observaciones:'' },
  unidadesEducativas: [{ nombreEstablecimiento:'', comunidad:'', danoParcial:false, danoTotal:false, suspensionClases:false, perdidaMaterial:false, funcionaAlbergue:false, estudiantes:0, profesores:0, administrativos:0, observaciones:'' }],
  danosVivienda: [{ comunidad:'', danoParcial:0, danoTotal:0, necesidadesInmediatas:'', observaciones:'' }],
  danosAgricultura: [{ grupoCultivo:'', idCultivo:0, tipoCultivo:'', hectareasAfectadas:0, hectareasPerdidas:0, necesidadesInmediatas:'', observaciones:'' }],
  danosPecuarios: [{ grupoPecuario:'', idEspecie:0, especie:'', raza:'', animalesAfectados:0, animalesMuertos:0, necesidadesInmediatas:'' }],
  infraProductiva: [{ tipo:'', danoParcial:0, danoTotal:0, coordenadaLat:null, coordenadaLon:null }],
  proteccion: {
    vulnerables: { ninos:0, adolescentes:0, mujeresLactantes:0, mujeresEmbarazadas:0, adultosMayores:0, personasDiscapacidad:0, personasEnfermedad:0 },
    mujeres:0, hombres:0, total:0, necesidades:'', apoyoPsicosocial:false, reposicionDocumentos:false, observaciones:''
  },
  necesidadHumanitaria: { alimentos:false, refugioVivienda:false, ropaCama:false, articulosHigiene:false, articulosCocina:false, prendasVestir:false, herramientas:false, almacenamientoAgua:false, banos:false, observaciones:'' },
  necesidadSalud: { numeroPersonas:0, botiquines:0, otrasNecesidades:'', observaciones:'' },
  comunidadesAfectadas: [],
  responsable: { nombre:'', cargo:'', fono:'', correo:'' },
  fotos: {} as Record<string, File | null>,
})

const errors = reactive<Record<string, string>>({})
const editingLocalidadId = ref<number | null>(null)

function gruposEtariosDisponibles(index: number) {
  const seleccionados = form.impactoPoblacion
    .map((item, i) => i === index ? '' : item.grupoEtario)
    .filter(Boolean)
  return gruposEtarios.filter(grupo => !seleccionados.includes(grupo))
}

function toggleParcialTotal(item: any, field: string) {
  if (field === 'parcial' && item.danoParcial) item.danoTotal = false
  if (field === 'total' && item.danoTotal) item.danoParcial = false
}

function toggleServiciosParcialTotal() {
  if (form.serviciosBasicos.danoParcial) form.serviciosBasicos.danoTotal = false
  else if (form.serviciosBasicos.danoTotal) form.serviciosBasicos.danoParcial = false
}

function addImpactoPoblacion() {
  if (form.impactoPoblacion.length >= gruposEtarios.length) return
  form.impactoPoblacion.push({ grupoEtario:'', fallecidos:0, heridos:0, desaparecidos:0, observaciones:'' })
}

function removeImpactoPoblacion(index: number) {
  if (form.impactoPoblacion.length > 1) form.impactoPoblacion.splice(index, 1)
}

function loadLocalidadForEdit(item: any) {
  editingLocalidadId.value = item.idEdanLocalidad || item.id_reporte || null
  form.idTipoLocalidad = item.idTipoLocalidad || 0
  form.id_tipo_evento = item.idTipoEvento || 0
  form.fecha_evento = item.fechaEvento || today.value
  form.descripcion = item.descripcion || 'Actualización de localidad'
  form.localidad = {
    nombre: item.localidad || '',
    impactos: {
      poblacion: !!item.impPoblacion, salud: !!item.impSalud,
      infraestructura: !!item.impInfraestructura, servicios: !!item.impServicios,
      educacion: !!item.impEducacion, vivienda: !!item.impVivienda,
      agropecuario: !!item.impAgropecuario, proteccion: !!item.impProteccion,
      necesidades: !!item.impNecesidades
    }
  }
  form.totalPoblacionAfectada = item.totalPoblacionAfectada || 0
  form.totalFamiliasAfectadas = item.totalFamiliasAfectadas || 0
  form.totalFamiliasDamnificadas = item.totalFamiliasDamnificadas || 0
  form.impactoPoblacion = (item.impactoPoblacion || []).map((impacto: any) => ({
    grupoEtario: impacto.rango || '', fallecidos: impacto.fallecidos || 0,
    heridos: impacto.heridos || 0, desaparecidos: impacto.desaparecidos || 0,
    observaciones: impacto.observaciones || ''
  }))
  if (!form.impactoPoblacion.length) addImpactoPoblacion()
  if (item.necesidadPrimeraRespuesta) form.necesidadPrimeraRespuesta = item.necesidadPrimeraRespuesta
  form.establecimientosSalud = item.establecimientosSalud?.length ? item.establecimientosSalud : [crearEstablecimiento()]
  form.danosViales = item.danosViales?.length ? item.danosViales.map((d: any) => ({
    tipo: d.puente ? 'puente' : 'via', tramo: d.tramo || '', kmDanio: d.kmDanio || 0,
    danoParcial: !!d.danoParcial, danoTotal: !!d.danoTotal, observaciones: d.observaciones || ''
  })) : form.danosViales
  if (item.danosInfraPublica?.length) form.danosInfraPublica = item.danosInfraPublica
  if (item.unidadesEducativas?.length) form.unidadesEducativas = item.unidadesEducativas
  if (item.danosVivienda?.length) form.danosVivienda = item.danosVivienda
  if (item.danosAgricultura?.length) form.danosAgricultura = item.danosAgricultura
  if (item.danosPecuarios?.length) form.danosPecuarios = item.danosPecuarios
  if (item.infraProductiva?.length) form.infraProductiva = item.infraProductiva
  if (item.proteccion?.length) {
    form.proteccion.mujeres = item.proteccion.reduce((sum: number, g: any) => sum + (g.mujeres || 0), 0)
    form.proteccion.hombres = item.proteccion.reduce((sum: number, g: any) => sum + (g.hombres || 0), 0)
    form.proteccion.apoyoPsicosocial = item.proteccion.some((g: any) => g.apoyoPsicologico)
  }
  if (item.necesidadHumanitaria) form.necesidadHumanitaria = item.necesidadHumanitaria
}

const horaEvento = computed(() => {
  let h = parseInt(hour12.value)
  if (ampm.value === 'PM' && h !== 12) h += 12
  if (ampm.value === 'AM' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:00`
})

onMounted(() => {
  catalogos.fetchCatalogs()
  catalogos.fetchDepartamentos()
  Promise.all([
    catalogosService.getTiposLocalidad(),
    catalogosService.getGruposCultivo(),
    catalogosService.getCultivos(),
    catalogosService.getGruposPecuario(),
    catalogosService.getPecuario()
  ]).then(([localidadTipos, cultivoGrupos, cultivoItems, pecuarioGrupos, pecuarioItems]) => {
    tiposLocalidad.value = localidadTipos
    gruposCultivo.value = cultivoGrupos
    cultivos.value = cultivoItems
    gruposPecuario.value = pecuarioGrupos
    pecuarios.value = pecuarioItems
  })
  if (auth.idDepartamento) {
    selectedDepto.value = auth.idDepartamento
    catalogos.fetchProvincias(auth.idDepartamento).then(() => {
      provincias.value = catalogos.provincias
      if (auth.idProvincia) {
        selectedProv.value = auth.idProvincia
        catalogos.fetchMunicipios(auth.idProvincia, auth.idDepartamento!).then(() => {
          municipios.value = catalogos.municipios
          if (auth.idMunicipio) selectedMun.value = auth.idMunicipio
        })
      }
    })
  }
  const editData = sessionStorage.getItem('localidad_edit')
  if (route.query.editar && editData) {
    try {
      loadLocalidadForEdit(JSON.parse(editData))
    } catch {
      sessionStorage.removeItem('localidad_edit')
    }
  }
})

async function getGPS() {
  const pos = await getCurrentPosition(30, 15000)
  if (pos) {
    form.coordenada_lat = pos.lat
    form.coordenada_lon = pos.lng
  }
}

const seccionCompletada = computed(() => ({
  datosGenerales: !!(form.id_tipo_evento && form.fecha_evento && form.descripcion?.trim() && selectedDepto.value && selectedProv.value && selectedMun.value && form.coordenada_lat && form.coordenada_lon),
  localidad: !!(form.idTipoLocalidad && form.localidad.nombre.trim()),
  poblacion: !!(form.totalPoblacionAfectada || form.totalFamiliasAfectadas || form.totalFamiliasDamnificadas),
  impactoPoblacion: form.impactoPoblacion.some(i => i.grupoEtario || i.fallecidos || i.heridos || i.desaparecidos),
  necesidadRespuesta: !!(form.necesidadPrimeraRespuesta.busqueda || form.necesidadPrimeraRespuesta.salvamento || form.necesidadPrimeraRespuesta.evacuacion),
  salud: form.establecimientosSalud.some(s => s.nombreEstablecimiento.trim()),
  infraestructura: form.danosViales.some(d => d.tipo || d.tramo) || form.danosInfraPublica.some(d => d.tipoEstructura.trim()),
  serviciosBasicos: !!(form.serviciosBasicos.luzElectrica || form.serviciosBasicos.aguaPotable || form.serviciosBasicos.alcantarillado || form.serviciosBasicos.gasDomiciliario || form.serviciosBasicos.telecomunicaciones),
  educacion: form.unidadesEducativas.some(u => u.nombreEstablecimiento.trim()),
  vivienda: form.danosVivienda.some(v => v.comunidad.trim()),
  agropecuario: form.danosAgricultura.some(a => a.tipoCultivo.trim()) || form.danosPecuarios.some(p => p.especie.trim()),
  infraProductiva: form.infraProductiva.some(i => i.tipo.trim()),
  proteccion: Object.values(form.proteccion.vulnerables).some(v => v > 0) || form.proteccion.mujeres > 0 || form.proteccion.hombres > 0,
  necesidadesHumanitarias: !!(form.necesidadHumanitaria.alimentos || form.necesidadHumanitaria.refugioVivienda || form.necesidadHumanitaria.ropaCama || form.necesidadHumanitaria.articulosHigiene || form.necesidadHumanitaria.articulosCocina || form.necesidadHumanitaria.prendasVestir || form.necesidadHumanitaria.herramientas || form.necesidadHumanitaria.almacenamientoAgua || form.necesidadHumanitaria.banos),
  responsable: !!(form.responsable.nombre.trim() && form.responsable.cargo.trim())
}))

function validate(): boolean {
  const e: Record<string, string> = {}
  if (!form.id_tipo_evento) e.id_tipo_evento = 'Seleccione un tipo de evento'
  if (!form.fecha_evento) e.fecha_evento = 'La fecha es obligatoria'
  if (!form.descripcion?.trim()) e.descripcion = 'La descripcion es obligatoria'
  if (!selectedDepto.value || !selectedProv.value || !selectedMun.value) e.ubicacion = 'Seleccione departamento, provincia y municipio'
  if (!form.idTipoLocalidad) e.tipoLocalidad = 'Seleccione el tipo de localidad'
  if (!form.localidad.nombre.trim()) e.localidad = 'Ingrese la localidad afectada'
  Object.keys(errors).forEach(k => delete errors[k])
  Object.assign(errors, e)
  return Object.keys(e).length === 0
}

function goToPreview() {
  if (!validate()) return
  const previewData = {
    ...form,
    fotos: undefined,
    hora_evento: horaEvento.value,
    id_departamento: selectedDepto.value || auth.idDepartamento || 0,
    id_provincia: selectedProv.value || auth.idProvincia || 0,
    id_municipio: selectedMun.value || auth.idMunicipio || 0,
    departamentoNombre: catalogos.departamentos.find(d => d.id === selectedDepto.value)?.nombre || '',
    provinciaNombre: provincias.value.find((p: any) => p.id === selectedProv.value)?.nombre || '',
    municipioNombre: municipios.value.find((m: any) => m.id === selectedMun.value)?.nombre || '',
    tipoEventoNombre: catalogos.getTipoEventoNombre(form.id_tipo_evento),
    idEdanLocalidad: editingLocalidadId.value
  }
  import('../stores/pendingPhotos').then(({ setPendingPhotos }) => {
    setPendingPhotos(form.fotos || {})
    sessionStorage.setItem('reporte_preview', JSON.stringify(previewData))
    router.push({ name: 'reporte-preview' })
  })
}
</script>

<style scoped>
.rea-form-page { max-width: 1100px; margin: 0 auto; }
.form-layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
.form-main { display: flex; flex-direction: column; gap: 12px; }
.form-section { border: 1px solid var(--gray-200); border-radius: var(--radius-md); background: var(--white); overflow: hidden; }
.form-section[open] .section-header { border-bottom: 1px solid var(--gray-100); }
.section-header { display: flex; align-items: center; gap: 10px; padding: 14px 20px; font-size: 14px; font-weight: 700; color: var(--gray-800); cursor: pointer; user-select: none; list-style: none; }
.section-header::-webkit-details-marker { display: none; }
.section-header::before { content: '+'; margin-right: 6px; font-size: 16px; color: var(--gray-400); width: 16px; }
details[open] .section-header::before { content: '−'; }
.section-num { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: var(--primary-50); color: var(--primary); font-size: 12px; font-weight: 800; flex-shrink: 0; }
.section-body { padding: 16px 20px 20px; }
.section-badge { margin-left: auto; padding: 2px 10px; border-radius: 10px; font-size: 10px; font-weight: 700; }
.badge-completado { background: #dcfce7; color: #16a34a; }
.badge-pendiente { background: #fef3c7; color: #d97706; }
.form-grid { display: grid; gap: 14px; }
.grid-2 { grid-template-columns: 1fr 1fr; }
.grid-3 { grid-template-columns: 1fr 1fr 1fr; }
.full-width { grid-column: 1 / -1; }
.subsection-title { font-size: 13px; font-weight: 700; color: var(--gray-600); margin: 18px 0 10px; padding-bottom: 6px; border-bottom: 1px solid var(--gray-100); }
.checkbox-inline { display: flex; flex-wrap: wrap; gap: 12px; }
.check-inline { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--gray-600); cursor: pointer; padding: 4px 8px; border-radius: var(--radius); }
.check-inline:hover { background: var(--gray-50); }
.impact-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.impact-check { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 6px; border: 1.5px solid var(--gray-200); border-radius: var(--radius); cursor: pointer; transition: all 0.15s; text-align: center; background: var(--white); }
.impact-check:hover { border-color: var(--primary-200); background: var(--primary-50); }
.impact-check.active { border-color: var(--primary); background: var(--primary-50); }
.impact-icon { color: var(--gray-400); transition: color 0.15s; }
.impact-check.active .impact-icon { color: var(--primary); }
.impact-label { font-size: 10px; font-weight: 600; color: var(--gray-600); }
.impact-check.active .impact-label { color: var(--primary); }
.hidden-check { display: none; }
.table-card { border: 1px solid var(--gray-200); border-radius: var(--radius); padding: 12px; margin-bottom: 10px; background: var(--gray-50); }
.table-card-header { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 700; color: var(--gray-600); margin-bottom: 10px; }
.btn-remove { width: 24px; height: 24px; border: none; background: var(--gray-200); border-radius: 50%; font-size: 16px; cursor: pointer; color: var(--gray-500); display: flex; align-items: center; justify-content: center; line-height: 1; }
.btn-remove:hover { background: var(--danger); color: white; }
.gps-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.gps-header label { font-size: 13px; font-weight: 600; color: var(--gray-600); margin-right: auto; }
.gps-auto { display: flex; align-items: center; gap: 12px; }
.gps-accuracy { font-size: 12px; color: var(--gray-400); }
.gps-preview { margin-top: 12px; padding: 8px 12px; background: var(--primary-50); border-radius: var(--radius-sm); }
.gps-coords { font-size: 12px; font-family: monospace; color: var(--primary); }
.time-input-group { display: flex; gap: 8px; }
.time-select { flex: 1; }
.ampm-toggle { display: flex; border-radius: var(--radius); overflow: hidden; border: 1.5px solid var(--gray-200); }
.ampm-btn { padding: 8px 14px; border: none; background: var(--white); font-size: 12px; font-weight: 700; cursor: pointer; color: var(--gray-400); transition: var(--transition); }
.ampm-btn.active { background: var(--primary); color: var(--white); }
.declaracion { padding: 16px 20px; border-left: 4px solid var(--warning); background: var(--warning-light); border-radius: var(--radius); }
.declaracion-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 13px; color: var(--gray-800); }
.declaracion p { font-size: 12px; color: var(--gray-500); line-height: 1.5; }
.form-sidebar { position: sticky; top: 20px; }
.card-sticky { position: sticky; top: 20px; }
.verify-banner { display: flex; align-items: flex-start; gap: 8px; padding: 12px; background: var(--warning-light); border-radius: var(--radius); font-size: 12px; color: var(--warning); line-height: 1.5; }
.rea-theme { --primary: #991B1B; --primary-light: #C0392B; --primary-dark: #7F1D1D; --primary-50: #FEF2F2; --primary-100: #FEE2E2; --primary-200: #FECACA; }
@media (max-width: 1024px) { .form-layout { grid-template-columns: 1fr; } .grid-2, .grid-3 { grid-template-columns: 1fr 1fr; } }
@media (max-width: 640px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
</style>
