<template>
  <div class="edan-form-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Evaluacion EDAN</h1>
        <p class="page-subtitle">Evaluacion de Danos y Analisis de Necesidades</p>
      </div>
      <div class="header-right">
        <div class="edan-counter">
          <span class="counter-label">EDAN N°</span>
          <span class="counter-value">{{ siguienteNumero }}</span>
          <span class="counter-year">/ {{ currentYear }}</span>
        </div>
        <router-link to="/app/edan" class="btn btn-secondary">Cancelar</router-link>
      </div>
    </div>

    <div v-if="fromReporte" class="alert alert-info" style="margin-bottom:16px">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      Datos provenientes del reporte — no pueden modificarse
    </div>

    <form @submit.prevent="goToPreview" class="form-layout">
      <div class="form-main">

        <!-- 1. DATOS GENERALES -->
        <details class="form-section" open>
          <summary class="section-header">
            <span class="section-num">01</span> Datos Generales <span class="section-badge" :class="seccionCompletada.datosGenerales ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.datosGenerales ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="form-grid grid-2">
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
              <div class="input-group">
                <label class="required">Alcalde Municipal</label>
                <select v-model="selectedAlcaldeId" class="input" @change="onAlcaldeSelect" :disabled="!selectedMun">
                  <option :value="0">Seleccione alcalde...</option>
                  <option v-for="a in alcaldes" :key="a.id_usuario" :value="a.id_usuario">{{ a.nombre }}</option>
                  <option value="nuevo" class="option-nuevo">+ Nuevo Alcalde</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Fono / Celular</label>
                <input v-model="form.fonoAlcalde" type="text" class="input" placeholder="Numero de contacto" required />
              </div>
              <div class="input-group">
                <label class="required">Fecha de llenado</label>
                <input v-model="form.fechaLlenado" type="date" class="input" :max="today" :disabled="fromReporte" required />
              </div>
              <div class="input-group">
                <label class="required">Fecha del evento adverso</label>
                <input v-model="form.fechaEvento" type="date" class="input" :max="today" :disabled="fromReporte" required />
              </div>
              <div class="input-group">
                <label class="required">Hora del evento</label>
                <div class="time-input-group">
                  <select v-model="hour12" class="input time-select" :disabled="fromReporte">
                    <option v-for="h in hours12" :key="h" :value="h">{{ h }}</option>
                  </select>
                  <div class="ampm-toggle" :class="{ disabled: fromReporte }">
                    <button type="button" class="ampm-btn" :class="{ active: ampm === 'AM' }" @click="ampm = 'AM'" :disabled="fromReporte">AM</button>
                    <button type="button" class="ampm-btn" :class="{ active: ampm === 'PM' }" @click="ampm = 'PM'" :disabled="fromReporte">PM</button>
                  </div>
                </div>
              </div>
              <div class="input-group">
                <label class="required">Numero de localidades afectadas</label>
                <input v-model.number="form.localidadesAfectadas" type="number" min="0" class="input" placeholder="0" required />
              </div>
            </div>
          </div>
        </details>

        <!-- 2. COMUNIDADES AFECTADAS -->
        <details class="form-section" open>
          <summary class="section-header"><span class="section-num">02</span> Comunidades / Localidades / Barrios Afectados <span class="section-badge" :class="seccionCompletada.comunidades ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.comunidades ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <div v-for="(c, i) in form.comunidadesAfectadas" :key="'com-'+i" class="table-card">
              <div class="table-card-header">
                <span>{{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeComunidad(i)" v-if="form.comunidadesAfectadas.length > 1">&times;</button>
              </div>
              <div class="input-group"><label>Nombre de la comunidad / localidad / barrio</label><input v-model="c.nombreComunidad" type="text" class="input" /></div>
              <div style="margin-top:12px">
                <label style="font-size:11px;font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;display:block">Impactos identificados</label>
                <div class="impact-grid">
                  <label class="impact-check" :class="{ active: c.impactos.poblacion }"><input type="checkbox" v-model="c.impactos.poblacion" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span><span class="impact-label">Poblacion</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.salud }"><input type="checkbox" v-model="c.impactos.salud" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></span><span class="impact-label">Salud</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.infraestructura }"><input type="checkbox" v-model="c.impactos.infraestructura" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg></span><span class="impact-label">Infraestructura</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.servicios }"><input type="checkbox" v-model="c.impactos.servicios" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg></span><span class="impact-label">Servicios</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.educacion }"><input type="checkbox" v-model="c.impactos.educacion" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg></span><span class="impact-label">Educacion</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.vivienda }"><input type="checkbox" v-model="c.impactos.vivienda" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></span><span class="impact-label">Vivienda</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.agropecuario }"><input type="checkbox" v-model="c.impactos.agropecuario" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22c4-4 8-7.5 8-12a8 8 0 10-16 0c0 4.5 4 8 8 12z"/><circle cx="12" cy="10" r="3"/></svg></span><span class="impact-label">Agropecuario</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.proteccion }"><input type="checkbox" v-model="c.impactos.proteccion" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span><span class="impact-label">Proteccion</span></label>
                  <label class="impact-check" :class="{ active: c.impactos.necesidades }"><input type="checkbox" v-model="c.impactos.necesidades" class="hidden-check" /><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg></span><span class="impact-label">Necesidades</span></label>
                </div>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addComunidad">+ Agregar comunidad</button>
          </div>
        </details>

        <!-- 3. INFORMACION DE POBLACION AFECTADA -->
        <details class="form-section" open v-if="impactosGlobales.poblacion">
          <summary class="section-header">            <span class="section-num">04</span> Informacion de Poblacion Afectada y Damnificada <span class="section-badge" :class="seccionCompletada.poblacion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.poblacion ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <div class="form-grid grid-3">
              <div class="input-group">
                <label class="required">Total de poblacion afectada</label>
                <input v-model.number="form.totalPoblacionAfectada" type="number" min="0" class="input" placeholder="0" required />
              </div>
              <div class="input-group">
                <label class="required">Total de familias afectadas</label>
                <input v-model.number="form.totalFamiliasAfectadas" type="number" min="0" class="input" placeholder="0" required />
              </div>
              <div class="input-group">
                <label class="required">Total de familias damnificadas</label>
                <input v-model.number="form.totalFamiliasDamnificadas" type="number" min="0" class="input" placeholder="0" required />
              </div>
            </div>
          </div>
        </details>

        <!-- 5. INFORMACION DEL MUNICIPIO AFECTADO -->
        <details class="form-section" open v-if="impactosGlobales.poblacion">
          <summary class="section-header"><span class="section-num">05</span> Informacion del Municipio Afectado <span class="section-badge" :class="seccionCompletada.municipio ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.municipio ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <div class="form-grid grid-2">
              <div class="input-group">
                <label class="required">Tipo de evento adverso</label>
                <select v-model="form.idTipoEvento" class="input" :disabled="fromReporte" required>
                  <option :value="0">Seleccione un tipo...</option>
                  <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
                </select>
              </div>
            </div>

            <h4 class="subsection-title">3.2 Impacto en la poblacion</h4>
            <div class="form-grid grid-3">
              <div class="input-group">
                <label>Grupo etario</label>
                <input v-model="form.impactoPoblacion.grupoEtario" type="text" class="input" placeholder="Ej: ninos, adultos..." />
              </div>
              <div class="input-group">
                <label>Nro. de fallecidos</label>
                <input v-model.number="form.impactoPoblacion.fallecidos" type="number" min="0" class="input" placeholder="0" />
              </div>
              <div class="input-group">
                <label>Nro. de heridos</label>
                <input v-model.number="form.impactoPoblacion.heridos" type="number" min="0" class="input" placeholder="0" />
              </div>
              <div class="input-group">
                <label>Nro. de desaparecidos</label>
                <input v-model.number="form.impactoPoblacion.desaparecidos" type="number" min="0" class="input" placeholder="0" />
              </div>
            </div>
            <div class="input-group full-width">
              <label>Observaciones</label>
              <textarea v-model="form.impactoPoblacion.observaciones" class="input" rows="2" placeholder="Observaciones..."></textarea>
            </div>

            <h4 class="subsection-title">3.3 Necesidades en primera respuesta</h4>
            <div class="checkbox-inline">
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.busqueda" /><span>Busqueda</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.salvamento" /><span>Salvamento / Rescate</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.evacuacion" /><span>Evacuacion</span></label>
            </div>
            <div class="input-group full-width">
              <label>Observaciones</label>
              <textarea v-model="form.necesidadPrimeraRespuesta.observaciones" class="input" rows="2" placeholder="Observaciones..."></textarea>
            </div>
          </div>
        </details>

        <!-- 6. SALUD -->
        <details class="form-section" v-if="impactosGlobales.salud">
          <summary class="section-header"><span class="section-num">06</span> Salud <span class="section-badge" :class="seccionCompletada.salud ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.salud ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <h4 class="subsection-title">4.1 Danos en servicios de salud ({{ form.localidadesAfectadas || 0 }} localidades)</h4>
            <div v-for="(e, i) in form.establecimientosSalud.slice(0, form.localidadesAfectadas || 1)" :key="i" class="table-card">
              <div class="table-card-header">
                <span>Establecimiento {{ i + 1 }}</span>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Nombre del establecimiento</label><input v-model="e.nombreEstablecimiento" type="text" class="input" /></div>
                <div class="input-group"><label>Comunidad</label><input v-model="e.comunidad" type="text" class="input" /></div>
                <div class="input-group">
                  <label>Nivel de atencion</label>
                  <select v-model="e.nivelAtencion" class="input">
                    <option value="">Seleccione...</option>
                    <option value="Primer nivel">Primer nivel</option>
                    <option value="Segundo nivel">Segundo nivel</option>
                    <option value="Tercer nivel">Tercer nivel</option>
                  </select>
                </div>
                <div class="input-group"><label>Nro. medicos afectados</label><input v-model.number="e.medicosAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Nro. enfermeras afectados</label><input v-model.number="e.enfermerasAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Nro. otros afectados</label><input v-model.number="e.otrosAfectados" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="e.danoParcial" @change="toggleParcialTotal(e, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="e.danoTotal" @change="toggleParcialTotal(e, 'total')" /><span>Dano total</span></label>
              </div>
            </div>

            <h4 class="subsection-title">4.2 Necesidades en salud</h4>
            <div class="form-grid grid-2">
              <div class="checkbox-inline">
                <label class="check-inline"><input type="checkbox" v-model="form.necesidadSalud.botiquines" /><span>Botiquines</span></label>
              </div>
              <div class="input-group">
                <label>Personas que requieren atencion inmediata</label>
                <input v-model.number="form.necesidadSalud.atencionInmediata" type="number" min="0" class="input" placeholder="0" />
              </div>
            </div>
            <div class="input-group full-width"><label>Otras necesidades</label><textarea v-model="form.necesidadSalud.otrasNecesidades" class="input" rows="2"></textarea></div>
            <div class="input-group full-width"><label>Observaciones</label><textarea v-model="form.necesidadSalud.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 7. INFRAESTRUCTURA -->
        <details class="form-section" v-if="impactosGlobales.infraestructura">
          <summary class="section-header"><span class="section-num">07</span> Impacto en Infraestructuras <span class="section-badge" :class="seccionCompletada.infraestructura ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.infraestructura ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <h4 class="subsection-title">5.1 Danos en infraestructura vial</h4>
            <div v-for="(d, i) in form.danosViales" :key="'vial-'+i" class="table-card">
              <div class="table-card-header">
                <span>Dano vial {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeDanoVial(i)" v-if="form.danosViales.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Via de acceso / Puente</label><input v-model="d.viaPuente" type="text" class="input" /></div>
                <div class="input-group"><label>Tramo</label><input v-model="d.tramo" type="text" class="input" /></div>
              </div>
              <div class="checkbox-inline">
                <label class="check-inline"><input type="checkbox" v-model="d.danoParcial" @change="toggleParcialTotal(d, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="d.danoTotal" @change="toggleParcialTotal(d, 'total')" /><span>Dano total</span></label>
              </div>
              <div class="input-group"><label>Observaciones</label><input v-model="d.observaciones" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoVial">+ Agregar dano vial</button>

            <h4 class="subsection-title">5.2 Danos en infraestructura publica</h4>
            <div v-for="(d, i) in form.danosInfraPublica" :key="'infra-'+i" class="table-card">
              <div class="table-card-header">
                <span>Infraestructura {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeDanoInfra(i)" v-if="form.danosInfraPublica.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Comunidad</label><input v-model="d.comunidad" type="text" class="input" /></div>
                <div class="input-group"><label>Tipo de estructura</label><input v-model="d.tipoEstructura" type="text" class="input" /></div>
              </div>
              <div class="checkbox-inline">
                <label class="check-inline"><input type="checkbox" v-model="d.danoParcial" @change="toggleParcialTotal(d, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="d.danoTotal" @change="toggleParcialTotal(d, 'total')" /><span>Dano total</span></label>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoInfra">+ Agregar infraestructura</button>
          </div>
        </details>

        <!-- 8. SERVICIOS BASICOS -->
        <details class="form-section" v-if="impactosGlobales.servicios">
          <summary class="section-header"><span class="section-num">08</span> Impacto en Servicios Basicos <span class="section-badge" :class="seccionCompletada.serviciosBasicos ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.serviciosBasicos ? 'Completado' : 'Pendiente' }}</span></summary>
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
            <div class="input-group"><label>Necesidades inmediatas</label><input v-model="form.serviciosBasicos.necesidadesInmediatas" type="text" class="input" /></div>
            <div class="input-group"><label>Observaciones</label><textarea v-model="form.serviciosBasicos.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 9. EDUCACION -->
        <details class="form-section" v-if="impactosGlobales.educacion">
          <summary class="section-header"><span class="section-num">09</span> Impacto en Educacion <span class="section-badge" :class="seccionCompletada.educacion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.educacion ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <h4 class="subsection-title">7.1 Danos en unidades educativas</h4>
            <div v-for="(u, i) in form.unidadesEducativas" :key="'edu-'+i" class="table-card">
              <div class="table-card-header">
                <span>Unidad educativa {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeUnidadEducativa(i)" v-if="form.unidadesEducativas.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Nombre del establecimiento</label><input v-model="u.nombreEstablecimiento" type="text" class="input" /></div>
                <div class="input-group"><label>Comunidad</label><input v-model="u.comunidad" type="text" class="input" /></div>
              </div>
              <div class="checkbox-inline">
                <label class="check-inline"><input type="checkbox" v-model="u.danoParcial" @change="toggleParcialTotal(u, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.danoTotal" @change="toggleParcialTotal(u, 'total')" /><span>Dano total</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.suspensionClases" /><span>Suspension de clases</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.perdidaMaterial" /><span>Perdida de material educativo</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.funcionaAlbergue" /><span>Funciona como albergue</span></label>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addUnidadEducativa">+ Agregar unidad educativa</button>

            <h4 class="subsection-title">7.2 Afectacion a alumnos, profesores y administrativos</h4>
            <div class="form-grid grid-3">
              <div class="input-group"><label>Nro. estudiantes</label><input v-model.number="form.afectacionEducativa.estudiantes" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Nro. profesores</label><input v-model.number="form.afectacionEducativa.profesores" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Nro. administrativos</label><input v-model.number="form.afectacionEducativa.administrativos" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Total afectados</label><input v-model.number="form.afectacionEducativa.totalAfectados" type="number" min="0" class="input" placeholder="0" /></div>
            </div>
            <div class="input-group"><label>Observaciones</label><textarea v-model="form.afectacionEducativa.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 10. VIVIENDA -->
        <details class="form-section" v-if="impactosGlobales.vivienda">
          <summary class="section-header"><span class="section-num">10</span> Impacto en Vivienda <span class="section-badge" :class="seccionCompletada.vivienda ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.vivienda ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <div v-for="(v, i) in form.danosVivienda" :key="'viv-'+i" class="table-card">
              <div class="table-card-header">
                <span>Comunidad {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeDanoVivienda(i)" v-if="form.danosVivienda.length > 1">&times;</button>
              </div>
              <div class="input-group"><label>Comunidad</label><input v-model="v.comunidad" type="text" class="input" /></div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Viviendas con dano parcial</label><input v-model.number="v.danoParcial" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Viviendas con dano total</label><input v-model.number="v.danoTotal" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Necesidades inmediatas</label><input v-model="v.necesidadesInmediatas" type="text" class="input" /></div>
              <div class="input-group"><label>Observaciones</label><input v-model="v.observaciones" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoVivienda">+ Agregar comunidad</button>
          </div>
        </details>

        <!-- 11. AGROPECUARIO -->
        <details class="form-section" v-if="impactosGlobales.agropecuario">
          <summary class="section-header"><span class="section-num">11</span> Impacto Agropecuario <span class="section-badge" :class="seccionCompletada.agropecuario ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.agropecuario ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <h4 class="subsection-title">9.1 Danos en agricultura</h4>
            <div v-for="(a, i) in form.danosAgricultura" :key="'agri-'+i" class="table-card">
              <div class="table-card-header">
                <span>Cultivo {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeDanoAgricultura(i)" v-if="form.danosAgricultura.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-3">
                <div class="input-group"><label>Tipo de cultivo</label><input v-model="a.tipoCultivo" type="text" class="input" /></div>
                <div class="input-group"><label>Hectareas afectadas</label><input v-model.number="a.hectareasAfectadas" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Hectareas perdidas</label><input v-model.number="a.hectareasPerdidas" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Necesidades inmediatas</label><input v-model="a.necesidadesInmediatas" type="text" class="input" /></div>
              <div class="input-group"><label>Observaciones</label><input v-model="a.observaciones" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoAgricultura">+ Agregar cultivo</button>

            <h4 class="subsection-title">9.2 Danos pecuarios</h4>
            <div v-for="(p, i) in form.danosPecuarios" :key="'pec-'+i" class="table-card">
              <div class="table-card-header">
                <span>Animal {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeDanoPecuario(i)" v-if="form.danosPecuarios.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Especie</label><input v-model="p.especie" type="text" class="input" /></div>
                <div class="input-group"><label>Raza</label><input v-model="p.raza" type="text" class="input" /></div>
                <div class="input-group"><label>Animales afectados</label><input v-model.number="p.animalesAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Animales muertos</label><input v-model.number="p.animalesMuertos" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Necesidades inmediatas</label><input v-model="p.necesidadesInmediatas" type="text" class="input" /></div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoPecuario">+ Agregar animal</button>

            <h4 class="subsection-title">9.3 Danos en infraestructura productiva</h4>
            <div v-for="(ip, i) in form.infraProductiva" :key="'iprod-'+i" class="table-card">
              <div class="table-card-header">
                <span>Infra. productiva {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeInfraProductiva(i)" v-if="form.infraProductiva.length > 1">&times;</button>
              </div>
              <div class="input-group"><label>Tipo</label><input v-model="ip.tipo" type="text" class="input" /></div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="ip.danoParcial" @change="toggleParcialTotal(ip, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="ip.danoTotal" @change="toggleParcialTotal(ip, 'total')" /><span>Dano total</span></label>
              </div>
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addInfraProductiva">+ Agregar infra. productiva</button>
          </div>
        </details>

        <!-- 12. PROTECCION -->
        <details class="form-section" v-if="impactosGlobales.proteccion">
          <summary class="section-header"><span class="section-num">12</span> Impacto en Proteccion <span class="section-badge" :class="seccionCompletada.proteccion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.proteccion ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <h4 class="subsection-title">10.1 Poblacion en situacion de mayor vulnerabilidad</h4>
            <div class="form-grid grid-3">
              <div class="input-group"><label>Ninas y ninos</label><input v-model.number="form.proteccion.vulnerables.ninos" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Adolescentes</label><input v-model.number="form.proteccion.vulnerables.adolescentes" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Mujeres lactantes</label><input v-model.number="form.proteccion.vulnerables.mujeresLactantes" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Mujeres embarazadas</label><input v-model.number="form.proteccion.vulnerables.mujeresEmbarazadas" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Adultos mayores</label><input v-model.number="form.proteccion.vulnerables.adultosMayores" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Personas con discapacidad</label><input v-model.number="form.proteccion.vulnerables.personasDiscapacidad" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Personas con enfermedad inhabilitante</label><input v-model.number="form.proteccion.vulnerables.personasEnfermedad" type="number" min="0" class="input" placeholder="0" /></div>
            </div>
            <div class="form-grid grid-3" style="margin-top:14px">
              <div class="input-group"><label>Mujeres</label><input v-model.number="form.proteccion.mujeres" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Hombres</label><input v-model.number="form.proteccion.hombres" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Total</label><input v-model.number="form.proteccion.total" type="number" min="0" class="input" placeholder="0" /></div>
            </div>
            <div class="input-group"><label>Necesidades</label><textarea v-model="form.proteccion.necesidades" class="input" rows="2"></textarea></div>
            <div class="input-group"><label>Apoyo psicosocial</label><textarea v-model="form.proteccion.apoyoPsicosocial" class="input" rows="2"></textarea></div>
            <div class="checkbox-inline" style="margin-top:8px">
              <label class="check-inline"><input type="checkbox" v-model="form.proteccion.reposicionDocumentos" /><span>Reposicion de documentos de identidad</span></label>
            </div>
            <div class="input-group"><label>Observaciones</label><textarea v-model="form.proteccion.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 13. NECESIDADES HUMANITARIAS -->
        <details class="form-section" v-if="impactosGlobales.necesidades">
          <summary class="section-header"><span class="section-num">13</span> Necesidades Humanitarias <span class="section-badge" :class="seccionCompletada.necesidadesHumanitarias ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.necesidadesHumanitarias ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <div class="checkbox-inline">
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.alimentos" /><span>Alimentos</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.refugioVivienda" /><span>Refugio y vivienda</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.ropaCama" /><span>Ropa de cama</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.articulosHigiene" /><span>Articulos de higiene</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.articulosCocina" /><span>Articulos de cocina</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.prendasVestir" /><span>Prendas de vestir</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.herramientas" /><span>Herramientas y accesorios</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.almacenamientoAgua" /><span>Almacenamiento de agua</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadHumanitaria.banos" /><span>Banos</span></label>
            </div>
            <div class="input-group" style="margin-top:12px"><label>Observaciones</label><textarea v-model="form.necesidadHumanitaria.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 14. RESPONSABLE -->
        <details class="form-section">
          <summary class="section-header"><span class="section-num">14</span> Responsable del Formulario <span class="section-badge" :class="seccionCompletada.responsable ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.responsable ? 'Completado' : 'Pendiente' }}</span></summary>
          <div class="section-body">
            <div class="form-grid grid-2">
              <div class="input-group"><label class="required">Nombre y apellido</label><input v-model="form.responsable.nombre" type="text" class="input" required /></div>
              <div class="input-group"><label class="required">Cargo</label><input v-model="form.responsable.cargo" type="text" class="input" required /></div>
              <div class="input-group"><label class="required">Fono / Celular</label><input v-model="form.responsable.fono" type="text" class="input" required /></div>
              <div class="input-group"><label>Correo electronico</label><input v-model="form.responsable.correo" type="email" class="input" /></div>
            </div>
          </div>
        </details>

        <!-- 14. DECLARACION JURADA -->
        <div class="card declaracion">
          <div class="declaracion-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <strong>Declaracion Jurada</strong>
          </div>
          <p>El presente documento tiene caracter de declaracion jurada, siendo de exclusiva responsabilidad del responsable del llenado la autenticidad y veracidad de la informacion incluida en el mismo.</p>
        </div>

      </div>

      <div class="form-sidebar">
        <div class="card card-sticky">
          <div class="card-body">
            <div class="verify-banner">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span>Verifique que todos los datos sean correctos antes de enviar.</span>
            </div>
            <button type="submit" class="btn btn-primary btn-lg" style="width:100%;margin-top:12px">
              Revisar y Enviar
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
          </div>
        </div>
      </div>
    </form>

    <div v-if="showAlcaldeModal" class="modal-overlay" @click.self="showAlcaldeModal = false">
      <div class="modal">
        <div class="modal-header">
          <h2>Nuevo Alcalde Municipal</h2>
          <button class="btn-close" @click="showAlcaldeModal = false">&times;</button>
        </div>
        <form @submit.prevent="crearAlcalde" class="modal-body">
          <div v-if="alcaldeError" class="alert alert-error">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            {{ alcaldeError }}
          </div>
          <div class="form-section">
            <h3>Datos de Acceso</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Usuario (Carnet)</label>
                <input v-model="alcaldeForm.usuario" type="text" class="input" placeholder="CI como usuario" required />
              </div>
              <div class="input-group">
                <label class="required">Contrasena</label>
                <input v-model="alcaldeForm.contrasena" type="password" class="input" placeholder="Minimo 6 caracteres" required minlength="6" />
              </div>
            </div>
          </div>
          <div class="form-section">
            <h3>Datos Personales</h3>
            <div class="form-grid">
              <div class="input-group">
                <label class="required">Nombre Completo</label>
                <input v-model="alcaldeForm.nombre" type="text" class="input" placeholder="Nombre y apellidos" required />
              </div>
              <div class="input-group">
                <label>Carnet de Identidad</label>
                <input v-model="alcaldeForm.carnet" type="text" class="input" placeholder="Numero de CI" />
              </div>
              <div class="input-group">
                <label>Celular</label>
                <input v-model="alcaldeForm.celular" type="tel" class="input" placeholder="Numero de celular" />
              </div>
              <div class="input-group">
                <label>Correo electronico</label>
                <input v-model="alcaldeForm.correo" type="email" class="input" placeholder="correo@ejemplo.com" />
              </div>
              <div class="input-group">
                <label>Cargo</label>
                <input v-model="alcaldeForm.cargo" type="text" class="input" placeholder="Cargo o funcion" />
              </div>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" @click="showAlcaldeModal = false">Cancelar</button>
            <button type="submit" class="btn btn-primary" :disabled="creandoAlcalde">
              <span v-if="creandoAlcalde" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
              {{ creandoAlcalde ? 'Creando...' : 'Crear Alcalde' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { edanService } from '../api/edan'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { usuariosService } from '../api/usuarios'
import type {
  EdanEstablecimientoSalud, EdanDanoVial, EdanDanoInfraPublica,
  EdanDanoUnidadEducativa, EdanDanoVivienda, EdanDanoAgricultura,
  EdanDanoPecuario, EdanInfraProductiva, EdanComunidadAfectada
} from '../types'

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const router = useRouter()
const route = useRoute()

const hours12 = ['01','02','03','04','05','06','07','08','09','10','11','12']
const hour12 = ref('08')
const ampm = ref('AM')
const siguienteNumero = ref(1)
const currentYear = new Date().getFullYear()

const selectedDepto = ref<number>(0)
const selectedProv = ref<number>(0)
const selectedMun = ref<number>(0)
const provincias = ref<any[]>([])
const municipios = ref<any[]>([])
const alcaldes = ref<any[]>([])
const selectedAlcaldeId = ref<number | string>(0)
const showAlcaldeModal = ref(false)
const creandoAlcalde = ref(false)
const alcaldeError = ref('')
const ALCLADE_ROLE_ID = 8

const alcaldeForm = reactive({
  usuario: '',
  contrasena: '',
  nombre: '',
  carnet: '',
  celular: '',
  correo: '',
  cargo: ''
})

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
  alcaldes.value = []
  selectedAlcaldeId.value = 0
  form.nombreAlcalde = ''
  form.fonoAlcalde = ''
  if (selectedProv.value && selectedDepto.value) {
    await catalogos.fetchMunicipios(selectedProv.value, selectedDepto.value)
    municipios.value = catalogos.municipios
  }
}

async function onMunicipioChange() {
  alcaldes.value = []
  selectedAlcaldeId.value = 0
  form.nombreAlcalde = ''
  form.fonoAlcalde = ''
  if (selectedMun.value) {
    await loadAlcaldes()
  }
}

async function loadAlcaldes() {
  try {
    const allUsers = await usuariosService.getUsuarios({ id_municipio: selectedMun.value })
    alcaldes.value = allUsers.filter(u => u.id_rol === ALCLADE_ROLE_ID && u.activo !== false)
  } catch { alcaldes.value = [] }
}

function onAlcaldeSelect() {
  if (selectedAlcaldeId.value === 'nuevo') {
    selectedAlcaldeId.value = 0
    alcaldeError.value = ''
    alcaldeForm.usuario = ''
    alcaldeForm.contrasena = ''
    alcaldeForm.nombre = ''
    alcaldeForm.carnet = ''
    alcaldeForm.celular = ''
    alcaldeForm.correo = ''
    alcaldeForm.cargo = ''
    showAlcaldeModal.value = true
    return
  }
  const alcalde = alcaldes.value.find(a => a.id_usuario === selectedAlcaldeId.value)
  if (alcalde) {
    form.nombreAlcalde = alcalde.nombre || ''
    form.fonoAlcalde = alcalde.celular || ''
  }
}

async function crearAlcalde() {
  alcaldeError.value = ''
  creandoAlcalde.value = true
  try {
    const nuevo = await usuariosService.createUsuario({
      usuario: alcaldeForm.usuario.trim(),
      contrasena: alcaldeForm.contrasena,
      nombre: alcaldeForm.nombre.trim(),
      id_rol: ALCLADE_ROLE_ID,
      carnet: alcaldeForm.carnet || undefined,
      celular: alcaldeForm.celular || undefined,
      correo: alcaldeForm.correo || undefined,
      cargo: alcaldeForm.cargo || undefined,
      id_departamento: selectedDepto.value,
      id_provincia: selectedProv.value,
      id_municipio: selectedMun.value,
      activo: true
    })
    showAlcaldeModal.value = false
    await loadAlcaldes()
    selectedAlcaldeId.value = nuevo.id_usuario
    form.nombreAlcalde = nuevo.nombre || alcaldeForm.nombre.trim()
    form.fonoAlcalde = nuevo.celular || alcaldeForm.celular || ''
  } catch (e: any) {
    alcaldeError.value = e.response?.data?.detail || e.response?.data?.message || 'Error al crear alcalde'
  } finally {
    creandoAlcalde.value = false
  }
}

const today = computed(() => new Date().toISOString().split('T')[0])
const fromReporte = computed(() => route.query.from === 'reporte')

const horaEvento = computed(() => {
  let h = parseInt(hour12.value)
  if (ampm.value === 'PM' && h !== 12) h += 12
  if (ampm.value === 'AM' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:00`
})

function crearEstablecimiento(): EdanEstablecimientoSalud {
  return { nombreEstablecimiento:'', comunidad:'', nivelAtencion:'', danoParcial:false, danoTotal:false, medicosAfectados:0, enfermerasAfectados:0, otrosAfectados:0 }
}
function crearDanoVial(): EdanDanoVial {
  return { viaPuente:'', tramo:'', danoParcial:false, danoTotal:false, necesidadesInmediatas:'', observaciones:'' }
}
function crearDanoInfra(): EdanDanoInfraPublica {
  return { comunidad:'', tipoEstructura:'', danoParcial:false, danoTotal:false, observaciones:'' }
}
function crearUnidadEducativa(): EdanDanoUnidadEducativa {
  return { nombreEstablecimiento:'', comunidad:'', danoParcial:false, danoTotal:false, suspensionClases:false, perdidaMaterial:false, funcionaAlbergue:false }
}
function crearDanoVivienda(): EdanDanoVivienda {
  return { comunidad:'', danoParcial:0, danoTotal:0, necesidadesInmediatas:'', observaciones:'' }
}
function crearDanoAgricultura(): EdanDanoAgricultura {
  return { tipoCultivo:'', hectareasAfectadas:0, hectareasPerdidas:0, necesidadesInmediatas:'', observaciones:'' }
}
function crearDanoPecuario(): EdanDanoPecuario {
  return { especie:'', raza:'', animalesAfectados:0, animalesMuertos:0, necesidadesInmediatas:'' }
}
function crearInfraProductiva(): EdanInfraProductiva {
  return { tipo:'', danoParcial:false, danoTotal:false }
}
function crearComunidad() {
  return {
    nombreComunidad: '',
    impactos: {
      poblacion: false, salud: false, infraestructura: false,
      servicios: false, educacion: false, vivienda: false,
      agropecuario: false, proteccion: false, necesidades: false
    }
  }
}

const form = reactive({
  nombreAlcalde: '',
  fonoAlcalde: '',
  fechaLlenado: today.value,
  fechaEvento: today.value,
  localidadesAfectadas: 0,
  totalPoblacionAfectada: 0,
  totalFamiliasAfectadas: 0,
  totalFamiliasDamnificadas: 0,
  idTipoEvento: 0,
  impactoPoblacion: { grupoEtario:'', fallecidos:0, heridos:0, desaparecidos:0, observaciones:'' },
  necesidadPrimeraRespuesta: { busqueda:false, salvamento:false, evacuacion:false, observaciones:'' },
  establecimientosSalud: [crearEstablecimiento()] as EdanEstablecimientoSalud[],
  necesidadSalud: { botiquines:false, atencionInmediata:0, otrasNecesidades:'', observaciones:'' },
  danosViales: [crearDanoVial()] as EdanDanoVial[],
  danosInfraPublica: [crearDanoInfra()] as EdanDanoInfraPublica[],
  serviciosBasicos: { luzElectrica:false, aguaPotable:false, alcantarillado:false, gasDomiciliario:false, telecomunicaciones:false, danoParcial:false, danoTotal:false, necesidadesInmediatas:'', observaciones:'' },
  unidadesEducativas: [crearUnidadEducativa()] as EdanDanoUnidadEducativa[],
  afectacionEducativa: { estudiantes:0, profesores:0, administrativos:0, totalAfectados:0, observaciones:'' },
  danosVivienda: [crearDanoVivienda()] as EdanDanoVivienda[],
  danosAgricultura: [crearDanoAgricultura()] as EdanDanoAgricultura[],
  danosPecuarios: [crearDanoPecuario()] as EdanDanoPecuario[],
  infraProductiva: [crearInfraProductiva()] as EdanInfraProductiva[],
  proteccion: {
    vulnerables: { ninos:0, adolescentes:0, mujeresLactantes:0, mujeresEmbarazadas:0, adultosMayores:0, personasDiscapacidad:0, personasEnfermedad:0 },
    mujeres:0, hombres:0, total:0, necesidades:'', apoyoPsicosocial:'', reposicionDocumentos:false, observaciones:''
  },
  necesidadHumanitaria: { alimentos:false, refugioVivienda:false, ropaCama:false, articulosHigiene:false, articulosCocina:false, prendasVestir:false, herramientas:false, almacenamientoAgua:false, banos:false, observaciones:'' },
  comunidadesAfectadas: [crearComunidad()] as EdanComunidadAfectada[],
  responsable: { nombre:'', cargo:'', fono:'', correo:'' }
})

const addDanoVial = () => form.danosViales.push(crearDanoVial())
const removeDanoVial = (i: number) => form.danosViales.splice(i, 1)
const addDanoInfra = () => form.danosInfraPublica.push(crearDanoInfra())
const removeDanoInfra = (i: number) => form.danosInfraPublica.splice(i, 1)

function toggleParcialTotal(item: any, field: string) {
  if (field === 'parcial' && item.danoParcial) item.danoTotal = false
  if (field === 'total' && item.danoTotal) item.danoParcial = false
}

function toggleServiciosParcialTotal() {
  if (form.serviciosBasicos.danoParcial) form.serviciosBasicos.danoTotal = false
  else if (form.serviciosBasicos.danoTotal) form.serviciosBasicos.danoParcial = false
}
const addUnidadEducativa = () => form.unidadesEducativas.push(crearUnidadEducativa())
const removeUnidadEducativa = (i: number) => form.unidadesEducativas.splice(i, 1)
const addDanoVivienda = () => form.danosVivienda.push(crearDanoVivienda())
const removeDanoVivienda = (i: number) => form.danosVivienda.splice(i, 1)
const addDanoAgricultura = () => form.danosAgricultura.push(crearDanoAgricultura())
const removeDanoAgricultura = (i: number) => form.danosAgricultura.splice(i, 1)
const addDanoPecuario = () => form.danosPecuarios.push(crearDanoPecuario())
const removeDanoPecuario = (i: number) => form.danosPecuarios.splice(i, 1)
const addInfraProductiva = () => form.infraProductiva.push(crearInfraProductiva())
const removeInfraProductiva = (i: number) => form.infraProductiva.splice(i, 1)
const addComunidad = () => form.comunidadesAfectadas.push(crearComunidad())
const removeComunidad = (i: number) => form.comunidadesAfectadas.splice(i, 1)

const impactosGlobales = computed(() => {
  const result = { poblacion:false, salud:false, infraestructura:false, servicios:false, educacion:false, vivienda:false, agropecuario:false, proteccion:false, necesidades:false }
  for (const c of form.comunidadesAfectadas) {
    if (!c.impactos) continue
    for (const key of Object.keys(result) as (keyof typeof result)[]) {
      if ((c.impactos as any)[key]) result[key] = true
    }
  }
  return result
})

const seccionCompletada = computed(() => ({
  datosGenerales: !!(form.nombreAlcalde.trim() && form.fonoAlcalde.trim() && form.fechaLlenado && form.fechaEvento && selectedDepto.value && selectedProv.value && selectedMun.value),
  poblacion: !!(form.totalPoblacionAfectada || form.totalFamiliasAfectadas || form.totalFamiliasDamnificadas),
  municipio: !!(form.idTipoEvento),
  salud: form.establecimientosSalud.some(e => e.nombreEstablecimiento.trim()),
  infraestructura: form.danosViales.some(d => d.viaPuente.trim()) || form.danosInfraPublica.some(d => d.tipoEstructura.trim()),
  serviciosBasicos: !!(form.serviciosBasicos.luzElectrica || form.serviciosBasicos.aguaPotable || form.serviciosBasicos.alcantarillado || form.serviciosBasicos.gasDomiciliario || form.serviciosBasicos.telecomunicaciones),
  educacion: form.unidadesEducativas.some(u => u.nombreEstablecimiento.trim()),
  vivienda: form.danosVivienda.some(v => v.comunidad.trim()),
  agropecuario: form.danosAgricultura.some(a => a.tipoCultivo.trim()) || form.danosPecuarios.some(p => p.especie.trim()) || form.infraProductiva.some(ip => ip.tipo.trim()),
  proteccion: Object.values(form.proteccion.vulnerables).some((v: number) => v > 0) || form.proteccion.mujeres > 0 || form.proteccion.hombres > 0,
  necesidadesHumanitarias: !!(form.necesidadHumanitaria.alimentos || form.necesidadHumanitaria.refugioVivienda || form.necesidadHumanitaria.ropaCama || form.necesidadHumanitaria.articulosHigiene || form.necesidadHumanitaria.articulosCocina || form.necesidadHumanitaria.prendasVestir || form.necesidadHumanitaria.herramientas || form.necesidadHumanitaria.almacenamientoAgua || form.necesidadHumanitaria.banos),
  comunidades: form.comunidadesAfectadas.some(c => c.nombreComunidad.trim()),
  responsable: !!(form.responsable.nombre.trim() && form.responsable.cargo.trim())
}))

onMounted(async () => {
  catalogos.fetchCatalogs()
  await catalogos.fetchDepartamentos()

  if (auth.idDepartamento) {
    selectedDepto.value = auth.idDepartamento
    await catalogos.fetchProvincias(auth.idDepartamento)
    provincias.value = catalogos.provincias
    if (auth.idProvincia) {
      selectedProv.value = auth.idProvincia
      await catalogos.fetchMunicipios(auth.idProvincia, auth.idDepartamento)
      municipios.value = catalogos.municipios
      if (auth.idMunicipio) {
        selectedMun.value = auth.idMunicipio
        await loadAlcaldes()
      }
    }
  }

  if (auth.idMunicipio) {
    try {
      const municipioEval = await edanService.getByMunicipio(auth.idMunicipio)
      const delAnio = municipioEval.filter(e =>
        e.fechaEvento && new Date(e.fechaEvento).getFullYear() === currentYear
      )
      siguienteNumero.value = delAnio.length + 1
    } catch { siguienteNumero.value = 1 }
  }

  if (route.query.tipo_evento) form.idTipoEvento = Number(route.query.tipo_evento)
  if (route.query.fecha) { form.fechaEvento = String(route.query.fecha); form.fechaLlenado = String(route.query.fecha) }
  if (route.query.hora) {
    const parts = String(route.query.hora).split(':')
    const h = parseInt(parts[0])
    if (!isNaN(h)) {
      if (h === 0) { hour12.value = '12'; ampm.value = 'AM' }
      else if (h < 12) { hour12.value = String(h).padStart(2, '0'); ampm.value = 'AM' }
      else if (h === 12) { hour12.value = '12'; ampm.value = 'PM' }
      else { hour12.value = String(h - 12).padStart(2, '0'); ampm.value = 'PM' }
    }
  }

  // Consolidation mode
  if (route.query.consolidar === 'true') {
    const raw = sessionStorage.getItem('consolidar_data')
    if (raw) {
      try {
        const consolidateData = JSON.parse(raw)
        loadConsolidationData(consolidateData)
      } catch { /* ignore malformed data */ }
    }
  }
})

watch(() => form.localidadesAfectadas, (nuevo) => {
  const total = Math.max(1, Number(nuevo) || 1)
  while (form.establecimientosSalud.length < total) form.establecimientosSalud.push(crearEstablecimiento())
  while (form.establecimientosSalud.length > total) form.establecimientosSalud.pop()
})

watch(() => form.localidadesAfectadas, (nuevo) => {
  const total = Math.max(1, Number(nuevo) || 1)
  while (form.establecimientosSalud.length < total) form.establecimientosSalud.push(crearEstablecimiento())
  while (form.establecimientosSalud.length > total) form.establecimientosSalud.pop()
})

async function goToPreview() {
  if (!form.idTipoEvento) return alert('Seleccione un tipo de evento')
  if (!form.nombreAlcalde.trim()) return alert('Ingrese el nombre del alcalde')
  if (!form.responsable.nombre.trim()) return alert('Ingrese el nombre del responsable')
  const previewData = {
    ...form,
    horaEvento: horaEvento.value,
    id_departamento: selectedDepto.value || auth.idDepartamento || 0,
    id_provincia: selectedProv.value || auth.idProvincia || 0,
    id_municipio: selectedMun.value || auth.idMunicipio || 0,
    departamentoNombre: catalogos.departamentos.find(d => d.id === selectedDepto.value)?.nombre || auth.departamentoNombre || '',
    provinciaNombre: provincias.value.find((p: any) => p.id === selectedProv.value)?.nombre || auth.provinciaNombre || '',
    municipioNombre: municipios.value.find((m: any) => m.id === selectedMun.value)?.nombre || auth.municipioNombre || '',
    tipoEventoNombre: catalogos.getTipoEventoNombre(form.idTipoEvento),
    conteo: siguienteNumero.value,
    modoConsolidar: isConsolidationMode.value,
    localidad_ids: consolidationIds.value
  }
  sessionStorage.setItem('edan_preview', JSON.stringify(previewData))
  router.push({ name: 'edan-preview' })
}

const isConsolidationMode = ref(false)
const consolidationIds = ref<number[]>([])

function loadConsolidationData(data: any) {
  isConsolidationMode.value = true
  consolidationIds.value = data.localidad_ids || []
  if (data.id_tipo_evento) form.idTipoEvento = data.id_tipo_evento

  edanLocalidadesService.getByIds(data.localidad_ids || []).then((localidades: any[]) => {
    if (!localidades.length) return
    form.localidadesAfectadas = localidades.length
    form.totalPoblacionAfectada = localidades.reduce((s, l) => s + (l.totalPoblacionAfectada || 0), 0)
    form.totalFamiliasAfectadas = localidades.reduce((s, l) => s + (l.totalFamiliasAfectadas || 0), 0)
    form.totalFamiliasDamnificadas = localidades.reduce((s, l) => s + (l.totalFamiliasDamnificadas || 0), 0)

    form.comunidadesAfectadas = localidades.map((l: any) => ({
      nombreComunidad: l.localidad || '',
      impactos: {
        poblacion: !!l.impPoblacion,
        salud: !!l.impSalud,
        infraestructura: !!l.impInfraestructura,
        servicios: !!l.impServicios,
        educacion: !!l.impEducacion,
        vivienda: !!l.impVivienda,
        agropecuario: !!l.impAgropecuario,
        proteccion: !!l.impProteccion,
        necesidades: !!l.impNecesidades
      }
    }))

    const allEst: any[] = []
    const allViales: any[] = []
    const allInfra: any[] = []
    const allEdu: any[] = []
    const allViv: any[] = []
    const allAgri: any[] = []
    const allPec: any[] = []
    const allIp: any[] = []
    const allProteccion: any[] = []
    for (const l of localidades) {
      if (l.establecimientosSalud?.length) allEst.push(...l.establecimientosSalud)
      if (l.danosViales?.length) allViales.push(...l.danosViales)
      if (l.danosInfraPublica?.length) allInfra.push(...l.danosInfraPublica)
      if (l.unidadesEducativas?.length) allEdu.push(...l.unidadesEducativas)
      if (l.danosVivienda?.length) allViv.push(...l.danosVivienda)
      if (l.danosAgricultura?.length) allAgri.push(...l.danosAgricultura)
      if (l.danosPecuarios?.length) allPec.push(...l.danosPecuarios)
      if (l.infraProductiva?.length) allIp.push(...l.infraProductiva)
      if (l.proteccion?.length) allProteccion.push(...l.proteccion)
    }
    if (allEst.length) form.establecimientosSalud = allEst
    if (allViales.length) form.danosViales = allViales
    if (allInfra.length) form.danosInfraPublica = allInfra
    if (allEdu.length) form.unidadesEducativas = allEdu
    if (allViv.length) form.danosVivienda = allViv
    if (allAgri.length) form.danosAgricultura = allAgri
    if (allPec.length) form.danosPecuarios = allPec
    if (allIp.length) form.infraProductiva = allIp
    if (allProteccion.length) {
      form.proteccion.mujeres = allProteccion.reduce((s, g) => s + (g.mujeres || 0), 0)
      form.proteccion.hombres = allProteccion.reduce((s, g) => s + (g.hombres || 0), 0)
    }
  })
}
</script>

<style scoped>
.edan-form-page { max-width: 1100px; margin: 0 auto; }
.form-layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
.form-main { display: flex; flex-direction: column; gap: 12px; }

.form-section { border: 1px solid var(--gray-200); border-radius: var(--radius-md); background: var(--white); overflow: hidden; }
.form-section[open] .section-header { border-bottom: 1px solid var(--gray-100); }
.section-header {
  display: flex; align-items: center; gap: 10px; padding: 14px 20px;
  font-size: 14px; font-weight: 700; color: var(--gray-800); cursor: pointer;
  user-select: none; list-style: none;
}
.section-header::-webkit-details-marker { display: none; }
.section-header::before { content: '+'; margin-right: 6px; font-size: 16px; color: var(--gray-400); width: 16px; }
details[open] .section-header::before { content: '−'; }
.section-num {
  display: inline-flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border-radius: 50%;
  background: var(--primary-100); color: var(--primary);
  font-size: 12px; font-weight: 800; flex-shrink: 0;
}
.section-body { padding: 16px 20px 20px; }

.impact-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.impact-check {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 8px 6px; border: 1.5px solid var(--gray-200); border-radius: var(--radius);
  cursor: pointer; transition: all 0.15s; text-align: center; background: var(--white);
}
.impact-check:hover { border-color: var(--primary-200); background: var(--primary-50); }
.impact-check.active { border-color: var(--primary); background: var(--primary-50); }
.impact-icon { color: var(--gray-400); transition: color 0.15s; }
.impact-check.active .impact-icon { color: var(--primary); }
.impact-label { font-size: 10px; font-weight: 600; color: var(--gray-600); }
.impact-check.active .impact-label { color: var(--primary); }
.hidden-check { display: none; }

.section-badge { margin-left: auto; padding: 2px 10px; border-radius: 10px; font-size: 10px; font-weight: 700; }
.badge-completado { background: #dcfce7; color: #16a34a; }
.badge-pendiente { background: #fef3c7; color: #d97706; }

.form-grid { display: grid; gap: 14px; }
.grid-2 { grid-template-columns: 1fr 1fr; }
.grid-3 { grid-template-columns: 1fr 1fr 1fr; }
.full-width { grid-column: 1 / -1; }

.subsection-title {
  font-size: 13px; font-weight: 700; color: var(--gray-600); margin: 18px 0 10px;
  padding-bottom: 6px; border-bottom: 1px solid var(--gray-100);
}

.checkbox-inline { display: flex; flex-wrap: wrap; gap: 12px; }
.check-inline {
  display: flex; align-items: center; gap: 6px; font-size: 13px;
  color: var(--gray-600); cursor: pointer; padding: 4px 8px; border-radius: var(--radius);
}
.check-inline:hover { background: var(--gray-50); }

.table-card {
  border: 1px solid var(--gray-200); border-radius: var(--radius);
  padding: 12px; margin-bottom: 10px; background: var(--gray-50);
}
.table-card-header {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 13px; font-weight: 700; color: var(--gray-600); margin-bottom: 10px;
}
.btn-remove {
  width: 24px; height: 24px; border: none; background: var(--gray-200);
  border-radius: 50%; font-size: 16px; cursor: pointer; color: var(--gray-500);
  display: flex; align-items: center; justify-content: center; line-height: 1;
}
.btn-remove:hover { background: var(--danger); color: white; }

.time-input-group { display: flex; gap: 8px; }
.time-select { flex: 1; }
.ampm-toggle { display: flex; border-radius: var(--radius); overflow: hidden; border: 1.5px solid var(--gray-200); }
.ampm-toggle.disabled { opacity: 0.5; pointer-events: none; }
.ampm-btn { padding: 8px 14px; border: none; background: var(--white); font-size: 12px; font-weight: 700; cursor: pointer; color: var(--gray-400); transition: var(--transition); }
.ampm-btn.active { background: var(--primary); color: var(--white); }
.ampm-btn:disabled { cursor: not-allowed; }

.declaracion {
  padding: 16px 20px; border-left: 4px solid var(--warning);
  background: var(--warning-light); border-radius: var(--radius);
}
.declaracion-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 13px; color: var(--gray-800); }
.declaracion p { font-size: 12px; color: var(--gray-500); line-height: 1.5; }

.form-sidebar { position: sticky; top: 20px; }
.card-sticky { position: sticky; top: 20px; }
.verify-banner {
  display: flex; align-items: flex-start; gap: 8px; padding: 12px;
  background: var(--warning-light); border-radius: var(--radius);
  font-size: 12px; color: var(--warning); line-height: 1.5;
}

.alert { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-radius: var(--radius); font-size: 13px; font-weight: 500; }
.alert-info { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; }
.alert-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center; padding: 20px; }
.modal { background: var(--white); border-radius: var(--radius-md); width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-lg); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; border-bottom: 1px solid var(--gray-100); }
.modal-header h2 { font-size: 18px; font-weight: 700; color: var(--gray-900); }
.btn-close { width: 32px; height: 32px; border: none; background: var(--gray-100); border-radius: 50%; font-size: 18px; cursor: pointer; color: var(--gray-500); display: flex; align-items: center; justify-content: center; }
.modal-body { padding: 24px; }
.form-section { margin-bottom: 20px; }
.form-section h3 { font-size: 13px; font-weight: 700; color: var(--gray-600); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1px solid var(--gray-100); }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid var(--gray-100); }

.option-nuevo { font-weight: 700; color: var(--primary); }

.header-right { display: flex; align-items: center; gap: 12px; }
.edan-counter {
  display: flex; align-items: center; gap: 6px;
  padding: 8px 16px; background: var(--primary);
  color: white; border-radius: var(--radius);
  font-family: monospace; white-space: nowrap;
}
.counter-label { font-size: 11px; font-weight: 600; text-transform: uppercase; opacity: 0.8; }
.counter-value { font-size: 22px; font-weight: 800; }
.counter-year { font-size: 13px; font-weight: 600; opacity: 0.9; }

@media (max-width: 1024px) {
  .form-layout { grid-template-columns: 1fr; }
  .grid-2, .grid-3 { grid-template-columns: 1fr 1fr; }
  .form-sidebar { position: static; }
}
@media (max-width: 640px) {
  .grid-2, .grid-3 { grid-template-columns: 1fr; }
}
.edan-theme { --primary: #E67E22; --primary-light: #F0A04B; --primary-dark: #C24100; --primary-50: #FFF7ED; --primary-100: #FFEDD5; --primary-200: #FED7AA; }
</style>
