<template>
  <div class="edan-form-page edan-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">Evaluacion EDAN</h1>
        <p class="page-subtitle">Evaluacion de Danos y Analisis de Necesidades</p>
      </div>
      <div class="header-right">
        <div class="edan-counter">
          <span class="counter-label">EDAN No.</span>
          <span class="counter-value">{{ siguienteNumero }}</span>
          <span class="counter-year">/ {{ currentYear }}</span>
        </div>
        <button type="button" class="btn btn-secondary" @click="sincronizar" :disabled="isSyncing">
          <svg v-if="!isSyncing" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0115.36-6.36L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 01-15.36 6.36L3 16"/></svg>
          <span v-if="isSyncing" class="loading-spinner" style="width:14px;height:14px;border-width:2px"></span>
          {{ isSyncing ? 'Sincronizando...' : syncLabel }}
        </button>
        <router-link to="/sinagersat/edanmunicipal/consolidar" class="btn btn-secondary">Cancelar</router-link>
      </div>
    </div>

    <form @submit.prevent="goToPreview" class="form-layout">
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
                <select v-model="selectedMun" class="input" :disabled="!selectedProv">
                  <option :value="0">Seleccione municipio...</option>
                  <option v-for="m in municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Tipo de Evento</label>
                <select v-model="form.idTipoEvento" class="input">
                  <option :value="0">Seleccione un tipo...</option>
                  <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Tipo de Localidad</label>
                <select v-model="form.idTipoLocalidad" class="input">
                  <option :value="0">Seleccione tipo...</option>
                  <option v-for="tl in tiposLocalidad" :key="tl.id" :value="tl.id">{{ tl.nombre }}</option>
                </select>
              </div>
              <div class="input-group">
                <label class="required">Nombre de la localidad</label>
                <input v-model="form.localidad" type="text" class="input" placeholder="Nombre de la localidad" />
              </div>
              <div class="input-group">
                <label class="required">Fecha del evento</label>
                <input v-model="form.fechaEvento" type="date" class="input" :max="today" />
              </div>
              <div class="input-group">
                <label class="required">Hora del evento</label>
                <div class="time-input-group">
                  <select v-model="hour12" class="input time-select">
                    <option v-for="h in hours12" :key="h" :value="h">{{ h }}</option>
                  </select>
                  <div class="btn-toggle">
                    <button type="button" class="btn-toggle-btn" :class="{ active: ampm === 'AM' }" @click="ampm = 'AM'">AM</button>
                    <button type="button" class="btn-toggle-btn" :class="{ active: ampm === 'PM' }" @click="ampm = 'PM'">PM</button>
                  </div>
                </div>
              </div>
              <div class="input-group">
                <label class="required">Fecha de llenado</label>
                <input v-model="form.fechaLlenado" type="date" class="input" :max="today" />
              </div>
            </div>
          </div>
        </details>

        <!-- 02. IMPACTOS -->
        <details class="form-section" open>
          <summary class="section-header">
            <span class="section-num">02</span> Impactos identificados
          </summary>
          <div class="section-body">
            <label style="font-size:11px;font-weight:700;color:var(--gray-500);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px;display:block">Secciones a evaluar</label>
            <div class="impact-grid">
              <label class="impact-check" :class="{ active: form.impPoblacion }"><input type="checkbox" v-model="form.impPoblacion" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg></span><span class="impact-label">Poblacion</span></label>
              <label class="impact-check" :class="{ active: form.impSalud }"><input type="checkbox" v-model="form.impSalud" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg></span><span class="impact-label">Salud</span></label>
              <label class="impact-check" :class="{ active: form.impInfraestructura }"><input type="checkbox" v-model="form.impInfraestructura" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg></span><span class="impact-label">Infraestructura</span></label>
              <label class="impact-check" :class="{ active: form.impServicios }"><input type="checkbox" v-model="form.impServicios" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg></span><span class="impact-label">Servicios</span></label>
              <label class="impact-check" :class="{ active: form.impEducacion }"><input type="checkbox" v-model="form.impEducacion" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg></span><span class="impact-label">Educacion</span></label>
              <label class="impact-check" :class="{ active: form.impVivienda }"><input type="checkbox" v-model="form.impVivienda" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg></span><span class="impact-label">Vivienda</span></label>
              <label class="impact-check" :class="{ active: form.impAgropecuario }"><input type="checkbox" v-model="form.impAgropecuario" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22c4-4 8-7.5 8-12a8 8 0 10-16 0c0 4.5 4 8 8 12z"/><circle cx="12" cy="10" r="3"/></svg></span><span class="impact-label">Agropecuario</span></label>
              <label class="impact-check" :class="{ active: form.impProteccion }"><input type="checkbox" v-model="form.impProteccion" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span><span class="impact-label">Proteccion</span></label>
              <label class="impact-check" :class="{ active: form.impNecesidades }"><input type="checkbox" v-model="form.impNecesidades" class="hidden-check" /><span class="impact-check-box"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="impact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg></span><span class="impact-label">Necesidades</span></label>
            </div>
          </div>
        </details>

        <!-- 03. POBLACION AFECTADA -->
        <details class="form-section" open v-if="form.impPoblacion">
          <summary class="section-header">
            <span class="section-num">03</span> Informacion de Poblacion Afectada y Damnificada
            <span class="section-badge" :class="seccionCompletada.poblacion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.poblacion ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="form-grid grid-3">
              <div class="input-group"><label>Total de poblacion afectada</label><input v-model.number="form.totalPoblacionAfectada" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Total de familias afectadas</label><input v-model.number="form.totalFamiliasAfectadas" type="number" min="0" class="input" placeholder="0" /></div>
              <div class="input-group"><label>Total de familias damnificadas</label><input v-model.number="form.totalFamiliasDamnificadas" type="number" min="0" class="input" placeholder="0" /></div>
            </div>
          </div>
        </details>

        <!-- 04. MUNICIPIO AFECTADO / IMPACTO POBLACION -->
        <details class="form-section" open v-if="form.impPoblacion">
          <summary class="section-header">
            <span class="section-num">04</span> Informacion del Municipio Afectado
            <span class="section-badge" :class="seccionCompletada.municipio ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.municipio ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">Impacto en la poblacion</h4>
            <div v-for="(imp, i) in form.impactoPoblacion" :key="'imp-'+i" class="table-card">
              <div class="table-card-header">
                <span>{{ imp.grupoEtario }}</span>
              </div>
              <div class="form-grid grid-3">
                <div class="input-group"><label>Fallecidos</label><input v-model.number="imp.fallecidos" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Heridos</label><input v-model.number="imp.heridos" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Desaparecidos</label><input v-model.number="imp.desaparecidos" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Observaciones</label><textarea v-model="imp.observaciones" class="input" rows="2"></textarea></div>
              <ItemFotoSection :item="imp" :prefix="'imp'" :index="i" />
            </div>

            <h4 class="subsection-title">Necesidades en primera respuesta</h4>
            <div class="checkbox-inline">
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.busqueda" /><span>Busqueda</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.salvamento" /><span>Salvamento / Rescate</span></label>
              <label class="check-inline"><input type="checkbox" v-model="form.necesidadPrimeraRespuesta.evacuacion" /><span>Evacuacion</span></label>
            </div>
            <div class="input-group full-width"><label>Observaciones</label><textarea v-model="form.necesidadPrimeraRespuesta.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 05. SALUD -->
        <details class="form-section" v-if="form.impSalud">
          <summary class="section-header">
            <span class="section-num">05</span> Salud
            <span class="section-badge" :class="seccionCompletada.salud ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.salud ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">Danos en servicios de salud</h4>
            <div v-for="(e, i) in form.establecimientosSalud" :key="'sal-'+i" class="table-card">
              <div class="table-card-header">
                <span>Establecimiento {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeEstablecimiento(i)" v-if="form.establecimientosSalud.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Nombre del establecimiento</label><input v-model="e.nombreEstablecimiento" type="text" class="input" /></div>
                <div class="input-group"><label>Comunidad</label><input v-model="e.comunidad" type="text" class="input" /></div>
                <div class="input-group"><label>Nivel de atencion</label>
                  <select v-model="e.nivelAtencion" class="input"><option value="">Seleccione...</option><option value="1er Nivel">1er Nivel</option><option value="2do Nivel">2do Nivel</option><option value="3er Nivel">3er Nivel</option></select>
                </div>
                <div class="input-group"><label>Medicos afectados</label><input v-model.number="e.medicosAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Enfermeras afectadas</label><input v-model.number="e.enfermerasAfectados" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Otros afectados</label><input v-model.number="e.otrosAfectados" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="e.danoParcial" @change="toggleParcialTotal(e, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="e.danoTotal" @change="toggleParcialTotal(e, 'total')" /><span>Dano total</span></label>
              </div>
              <ItemFotoSection :item="e" :prefix="'sal'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addEstablecimiento">+ Agregar establecimiento</button>

            <h4 class="subsection-title">Necesidades en salud</h4>
            <div class="form-grid grid-2">
              <div class="input-group"><label>Personas que requieren atencion inmediata</label><input v-model.number="form.necesidadSalud.numeroPersonas" type="number" min="0" class="input" placeholder="0" /></div>
            </div>
            <div class="input-group full-width"><label>Otras necesidades</label><textarea v-model="form.necesidadSalud.otrasNecesidades" class="input" rows="2"></textarea></div>
            <div class="input-group full-width"><label>Observaciones</label><textarea v-model="form.necesidadSalud.observaciones" class="input" rows="2"></textarea></div>
          </div>
        </details>

        <!-- 06. INFRAESTRUCTURA -->
        <details class="form-section" v-if="form.impInfraestructura">
          <summary class="section-header">
            <span class="section-num">06</span> Impacto en Infraestructuras
            <span class="section-badge" :class="seccionCompletada.infraestructura ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.infraestructura ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">Danos en infraestructura vial</h4>
            <div v-for="(d, i) in form.danosViales" :key="'vial-'+i" class="table-card">
              <div class="table-card-header">
                <span>Dano vial {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeDanoVial(i)" v-if="form.danosViales.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-2">
                <div class="input-group">
                  <label>Tipo de dano</label>
                  <div class="checkbox-inline">
                    <label class="check-inline"><input type="radio" :checked="d.via" @change="setVialType(d, 'via')" :name="'vialtype-'+i" /><span>Via</span></label>
                    <label class="check-inline"><input type="radio" :checked="d.puente" @change="setVialType(d, 'puente')" :name="'vialtype-'+i" /><span>Puente</span></label>
                  </div>
                </div>
                <div class="input-group"><label>Tramo</label><input v-model="d.tramo" type="text" class="input" /></div>
                <div class="input-group"><label>Km de dano</label><input v-model.number="d.kmDano" type="number" min="0" step="0.1" class="input" placeholder="0" /></div>
              </div>
              <div class="checkbox-inline">
                <label class="check-inline"><input type="checkbox" v-model="d.danoParcial" @change="toggleParcialTotal(d, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="d.danoTotal" @change="toggleParcialTotal(d, 'total')" /><span>Dano total</span></label>
              </div>
              <div class="input-group"><label>Necesidades inmediatas</label><input v-model="d.necesidadesInmediatas" type="text" class="input" /></div>
              <div class="input-group"><label>Observaciones</label><input v-model="d.observaciones" type="text" class="input" /></div>
              <ItemFotoSection :item="d" :prefix="'dv'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoVial">+ Agregar dano vial</button>

            <h4 class="subsection-title">Danos en infraestructura publica</h4>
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
              <div class="input-group"><label>Observaciones</label><input v-model="d.observaciones" type="text" class="input" /></div>
              <ItemFotoSection :item="d" :prefix="'di'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoInfra">+ Agregar infraestructura</button>
          </div>
        </details>

        <!-- 07. SERVICIOS BASICOS -->
        <details class="form-section" v-if="form.impServicios">
          <summary class="section-header">
            <span class="section-num">07</span> Impacto en Servicios Basicos
            <span class="section-badge" :class="seccionCompletada.serviciosBasicos ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.serviciosBasicos ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div v-for="(sb, i) in form.serviciosBasicos" :key="'sb-'+i" class="table-card" style="margin-bottom:8px">
              <div class="table-card-header"><span>{{ servicioBasicoLabel(sb.tipo) }}</span></div>
              <div class="checkbox-inline">
                <label class="check-inline"><input type="checkbox" v-model="sb.danoParcial" @change="toggleParcialTotal(sb, 'parcial')" /><span>Dano parcial</span></label>
                <label class="check-inline"><input type="checkbox" v-model="sb.danoTotal" @change="toggleParcialTotal(sb, 'total')" /><span>Dano total</span></label>
              </div>
              <div class="form-grid grid-2" style="margin-top:8px">
                <div class="input-group"><label>Necesidades inmediatas</label><input v-model="sb.necesidadesInmediatas" type="text" class="input" /></div>
                <div class="input-group"><label>Observaciones</label><input v-model="sb.observaciones" type="text" class="input" /></div>
              </div>
            </div>
          </div>
        </details>

        <!-- 08. EDUCACION -->
        <details class="form-section" v-if="form.impEducacion">
          <summary class="section-header">
            <span class="section-num">08</span> Impacto en Educacion
            <span class="section-badge" :class="seccionCompletada.educacion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.educacion ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">Danos en unidades educativas</h4>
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
                <label class="check-inline"><input type="checkbox" v-model="u.perdidaMaterial" /><span>Perdida de material</span></label>
                <label class="check-inline"><input type="checkbox" v-model="u.funcionaAlbergue" /><span>Funciona como albergue</span></label>
              </div>
              <div class="form-grid grid-3" style="margin-top:8px">
                <div class="input-group"><label>Estudiantes</label><input v-model.number="u.estudiantes" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Profesores</label><input v-model.number="u.profesores" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Administrativos</label><input v-model.number="u.administrativos" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Observaciones</label><textarea v-model="u.observaciones" class="input" rows="2"></textarea></div>
              <ItemFotoSection :item="u" :prefix="'ue'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addUnidadEducativa">+ Agregar unidad educativa</button>
          </div>
        </details>

        <!-- 09. VIVIENDA -->
        <details class="form-section" v-if="form.impVivienda">
          <summary class="section-header">
            <span class="section-num">09</span> Impacto en Vivienda
            <span class="section-badge" :class="seccionCompletada.vivienda ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.vivienda ? 'Completado' : 'Pendiente' }}</span>
          </summary>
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
              <ItemFotoSection :item="v" :prefix="'vv'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoVivienda">+ Agregar comunidad</button>
          </div>
        </details>

        <!-- 10. AGROPECUARIO -->
        <details class="form-section" v-if="form.impAgropecuario">
          <summary class="section-header">
            <span class="section-num">10</span> Impacto Agropecuario
            <span class="section-badge" :class="seccionCompletada.agropecuario ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.agropecuario ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">Danos en agricultura</h4>
            <div v-for="(a, i) in form.danosAgricultura" :key="'agri-'+i" class="table-card">
              <div class="table-card-header">
                <span>Cultivo {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeDanoAgricultura(i)" v-if="form.danosAgricultura.length > 1">&times;</button>
              </div>
              <div class="form-grid grid-3">
                <div class="input-group"><label>Tipo de cultivo</label><input v-model="a.tipoCultivo" type="text" class="input" /></div>
                <div class="input-group"><label>Hectareas afectadas</label><input v-model.number="a.hectareasAfectadas" type="number" min="0" step="0.1" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Hectareas perdidas</label><input v-model.number="a.hectareasPerdidas" type="number" min="0" step="0.1" class="input" placeholder="0" /></div>
              </div>
              <div class="input-group"><label>Necesidades inmediatas</label><input v-model="a.necesidadesInmediatas" type="text" class="input" /></div>
              <div class="input-group"><label>Observaciones</label><input v-model="a.observaciones" type="text" class="input" /></div>
              <ItemFotoSection :item="a" :prefix="'da'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoAgricultura">+ Agregar cultivo</button>

            <h4 class="subsection-title">Danos pecuarios</h4>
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
              <ItemFotoSection :item="p" :prefix="'dp'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addDanoPecuario">+ Agregar animal</button>

            <h4 class="subsection-title">Danos en infraestructura productiva</h4>
            <div v-for="(ip, i) in form.infraProductiva" :key="'iprod-'+i" class="table-card">
              <div class="table-card-header">
                <span>Infra. productiva {{ i + 1 }}</span>
                <button type="button" class="btn-remove" @click="removeInfraProductiva(i)" v-if="form.infraProductiva.length > 1">&times;</button>
              </div>
              <div class="input-group"><label>Tipo</label><input v-model="ip.tipo" type="text" class="input" /></div>
              <div class="form-grid grid-2">
                <div class="input-group"><label>Dano parcial (cantidad)</label><input v-model.number="ip.danoParcial" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Dano total (cantidad)</label><input v-model.number="ip.danoTotal" type="number" min="0" class="input" placeholder="0" /></div>
              </div>
              <ItemFotoSection :item="ip" :prefix="'ip'" :index="i" />
            </div>
            <button type="button" class="btn btn-sm btn-secondary" @click="addInfraProductiva">+ Agregar infra. productiva</button>
          </div>
        </details>

        <!-- 11. PROTECCION -->
        <details class="form-section" v-if="form.impProteccion">
          <summary class="section-header">
            <span class="section-num">11</span> Impacto en Proteccion
            <span class="section-badge" :class="seccionCompletada.proteccion ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.proteccion ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <h4 class="subsection-title">Poblacion en situacion de mayor vulnerabilidad</h4>
            <div v-for="(gv, i) in form.proteccion" :key="'gv-'+i" class="table-card">
              <div class="table-card-header"><span>{{ gv.nombreGrupo }}</span></div>
              <div class="form-grid grid-3">
                <div class="input-group"><label>Mujeres</label><input v-model.number="gv.mujeres" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Hombres</label><input v-model.number="gv.hombres" type="number" min="0" class="input" placeholder="0" /></div>
                <div class="input-group"><label>Total</label><input :value="gv.mujeres + gv.hombres" type="number" class="input" readonly /></div>
              </div>
              <div class="checkbox-inline" style="margin-top:8px">
                <label class="check-inline"><input type="checkbox" v-model="gv.apoyoPsicologico" /><span>Apoyo psicologico</span></label>
                <label class="check-inline"><input type="checkbox" v-model="gv.reposicionDocumentos" /><span>Reposicion de documentos</span></label>
              </div>
              <div class="input-group"><label>Observaciones</label><textarea v-model="gv.observaciones" class="input" rows="2"></textarea></div>
            </div>
          </div>
        </details>

        <!-- 12. NECESIDADES HUMANITARIAS -->
        <details class="form-section" v-if="form.impNecesidades">
          <summary class="section-header">
            <span class="section-num">12</span> Necesidades Humanitarias
            <span class="section-badge" :class="seccionCompletada.necesidadesHumanitarias ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.necesidadesHumanitarias ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div v-for="(item, key) in necesidadesHumanitariasList" :key="key" class="nh-item">
              <label class="check-inline" style="flex:0 0 auto">
                <input type="checkbox" v-model="item.afectado" />
                <span style="font-weight:600">{{ item.label }}</span>
              </label>
              <input v-if="item.afectado" v-model="item.observaciones" type="text" class="input" :placeholder="'Observaciones de ' + item.label" style="margin-left:12px;flex:1" />
            </div>
          </div>
        </details>

        <!-- DECLARACION JURADA -->
        <div class="declaracion" style="margin-bottom:12px">
          <div style="display:flex;align-items:flex-start;gap:10px">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2" style="flex-shrink:0;margin-top:2px"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <span style="font-size:12px;color:var(--gray-500);line-height:1.5">
              Declaracion jurada: El presente formulario tiene caracter de declaracion jurada.
              La informacion proporcionada debe ser correcta y sera verificada por las autoridades correspondientes.
            </span>
          </div>
        </div>

        <!-- 13. RESPONSABLE -->
        <details class="form-section" open>
          <summary class="section-header">
            <span class="section-num">13</span> Responsable del Formulario
            <span class="section-badge" :class="seccionCompletada.responsable ? 'badge-completado' : 'badge-pendiente'">{{ seccionCompletada.responsable ? 'Completado' : 'Pendiente' }}</span>
          </summary>
          <div class="section-body">
            <div class="form-grid grid-2">
              <div class="input-group"><label class="required">Nombre y apellido</label><input v-model="form.responsable.nombre" type="text" class="input" required /></div>
              <div class="input-group"><label class="required">Cargo</label><input v-model="form.responsable.cargo" type="text" class="input" required /></div>
              <div class="input-group"><label>Fono / Celular</label><input v-model="form.responsable.fono" type="text" class="input" /></div>
              <div class="input-group"><label>Correo electronico</label><input v-model="form.responsable.correo" type="email" class="input" /></div>
            </div>
          </div>
        </details>

      </div>

      <div class="form-sidebar">
        <div class="card card-sticky">
          <div class="card-body">
            <div class="verify-banner">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <span>Verifique que todos los datos sean correctos antes de enviar.</span>
            </div>
            <button type="submit" class="btn btn-primary btn-lg btn-block" style="margin-top:12px" :disabled="!puedeGuardarEdan" :title="!puedeGuardarEdan ? 'No tiene permiso para guardar borrador ni enviar' : ''">
              Revisar y Enviar
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </button>
            <p v-if="!puedeGuardarEdan" class="hint-readonly" style="margin-top:8px; color:#b91c1c; font-size:0.85rem;">Puede ver y practicar, pero no guardar borrador ni enviar. Solo roles 1, 6 y 7 (y admin/superadmin) pueden registrar.</p>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { catalogosService } from '../api/catalogos'
import { edanV2Service } from '../api/edanV2'
import { edanLocalidadesService } from '../api/edanLocalidades'
import type {
  EdanEstablecimientoSalud, EdanDanoVial, EdanDanoInfraPublica,
  EdanDanoUnidadEducativa, EdanDanoVivienda, EdanDanoAgricultura,
  EdanDanoPecuario, EdanInfraProductiva,
  EdanImpactoPoblacion, EdanServicioBasicoDetalle, EdanGrupoVulnerable,
  EdanItemFoto
} from '../types'

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const router = useRouter()

const hours12 = ['01','02','03','04','05','06','07','08','09','10','11','12']
const hour12 = ref('08')
const ampm = ref('AM')
const siguienteNumero = ref(1)
const currentYear = new Date().getFullYear()
const isSyncing = ref(false)
const syncCount = ref(0)

const selectedDepto = ref<number>(0)
const selectedProv = ref<number>(0)
const selectedMun = ref<number>(0)
const provincias = ref<any[]>([])
const municipios = ref<any[]>([])

const syncLabel = computed(() => syncCount.value > 0 ? `Pendientes: ${syncCount.value}` : 'Sincronizado')

const tiposLocalidad = ref<Array<{id: number, nombre: string}>>([])

async function loadTiposLocalidad() {
  try {
    const data = await catalogosService.getTiposLocalidad()
    tiposLocalidad.value = data.map((t: any) => ({ id: t.id_tipo_localidad ?? t.id, nombre: t.nombre }))
  } catch { /* fallback */ }
}

const nombresNecesidades = [
  { key: 'alimentos', label: 'Alimentos' },
  { key: 'refugioVivienda', label: 'Refugio y vivienda' },
  { key: 'ropaCama', label: 'Ropa de cama' },
  { key: 'articulosHigiene', label: 'Articulos de higiene' },
  { key: 'articulosCocina', label: 'Articulos de cocina' },
  { key: 'prendasVestir', label: 'Prendas de vestir' },
  { key: 'herramientas', label: 'Herramientas y accesorios' },
  { key: 'almacenamientoAgua', label: 'Almacenamiento de agua' },
  { key: 'banos', label: 'Banos' }
]

async function onDeptoChange() {
  selectedProv.value = 0; selectedMun.value = 0; provincias.value = []; municipios.value = []
  if (selectedDepto.value) {
    await catalogos.fetchProvincias(selectedDepto.value)
    provincias.value = catalogos.provincias
  }
}

async function onProvChange() {
  selectedMun.value = 0; municipios.value = []
  if (selectedProv.value && selectedDepto.value) {
    await catalogos.fetchMunicipios(selectedProv.value, selectedDepto.value)
    municipios.value = catalogos.municipios
  }
}

const today = computed(() => new Date().toISOString().split('T')[0])
const horaEvento = computed(() => {
  let h = parseInt(hour12.value)
  if (ampm.value === 'PM' && h !== 12) h += 12
  if (ampm.value === 'AM' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:00`
})

function crearFoto(): EdanItemFoto {
  return { coordenadaLat: null, coordenadaLon: null, fotoFile: null, fotoPreview: null }
}

function crearImpactoPoblacion(grupoEtario: string): EdanImpactoPoblacion {
  return { ...crearFoto(), grupoEtario, fallecidos: 0, heridos: 0, desaparecidos: 0, observaciones: '' }
}

function crearEstablecimiento(): EdanEstablecimientoSalud {
  return { ...crearFoto(), nombreEstablecimiento: '', comunidad: '', nivelAtencion: '', danoParcial: false, danoTotal: false, medicosAfectados: 0, enfermerasAfectados: 0, otrosAfectados: 0 }
}

function crearDanoVial(): EdanDanoVial {
  return { ...crearFoto(), via: false, puente: false, tramo: '', kmDano: 0, danoParcial: false, danoTotal: false, necesidadesInmediatas: '', observaciones: '' }
}

function crearDanoInfra(): EdanDanoInfraPublica {
  return { ...crearFoto(), comunidad: '', tipoEstructura: '', danoParcial: false, danoTotal: false, observaciones: '' }
}

function crearUnidadEducativa(): EdanDanoUnidadEducativa {
  return { ...crearFoto(), nombreEstablecimiento: '', comunidad: '', danoParcial: false, danoTotal: false, suspensionClases: false, perdidaMaterial: false, funcionaAlbergue: false, estudiantes: 0, profesores: 0, administrativos: 0, observaciones: '' }
}

function crearDanoVivienda(): EdanDanoVivienda {
  return { ...crearFoto(), comunidad: '', danoParcial: 0, danoTotal: 0, necesidadesInmediatas: '', observaciones: '' }
}

function crearDanoAgricultura(): EdanDanoAgricultura {
  return { ...crearFoto(), tipoCultivo: '', hectareasAfectadas: 0, hectareasPerdidas: 0, necesidadesInmediatas: '', observaciones: '' }
}

function crearDanoPecuario(): EdanDanoPecuario {
  return { ...crearFoto(), especie: '', raza: '', animalesAfectados: 0, animalesMuertos: 0, necesidadesInmediatas: '' }
}

function crearInfraProductiva(): EdanInfraProductiva {
  return { ...crearFoto(), tipo: '', danoParcial: 0, danoTotal: 0 }
}

function crearServicioBasico(tipo: string): EdanServicioBasicoDetalle {
  return { ...crearFoto(), tipo, danoParcial: false, danoTotal: false, necesidadesInmediatas: '', observaciones: '' }
}

function crearGrupoVulnerable(nombre: string, id?: number): EdanGrupoVulnerable {
  return { idGrupoVulnerableCatalogo: id ?? null, nombreGrupo: nombre, mujeres: 0, hombres: 0, total: 0, apoyoPsicologico: null, reposicionDocumentos: null, observaciones: '' }
}

function servicioBasicoLabel(tipo: string): string {
  const labels: Record<string, string> = {
    energia_electrica: 'Energia electrica',
    agua_potable: 'Agua potable',
    alcantarillado: 'Alcantarillado',
    gas_domiciliario: 'Gas domiciliario',
    telecomunicaciones: 'Telecomunicaciones'
  }
  return labels[tipo] || tipo
}

const form = reactive({
  idTipoLocalidad: 0,
  tipoLocalidad: '',
  localidad: '',
  fechaLlenado: today.value,
  fechaEvento: today.value,
  horaEvento: '',
  totalPoblacionAfectada: 0,
  totalFamiliasAfectadas: 0,
  totalFamiliasDamnificadas: 0,
  idTipoEvento: 0,
  tipoEventoNombre: '',
  impPoblacion: false,
  impSalud: false,
  impInfraestructura: false,
  impServicios: false,
  impEducacion: false,
  impVivienda: false,
  impAgropecuario: false,
  impProteccion: false,
  impNecesidades: false,
  impactoPoblacion: [
    crearImpactoPoblacion('Ninos (a) 0-5 anios'),
    crearImpactoPoblacion('Escolar de 6-18 anios'),
    crearImpactoPoblacion('Adulto de 19-60 anios'),
    crearImpactoPoblacion('Adulto mayor de 60 anios adelante')
  ] as EdanImpactoPoblacion[],
  necesidadPrimeraRespuesta: { busqueda: false, salvamento: false, evacuacion: false, observaciones: '' },
  establecimientosSalud: [crearEstablecimiento()] as EdanEstablecimientoSalud[],
  necesidadSalud: { numeroPersonas: 0, otrasNecesidades: '', observaciones: '' },
  danosViales: [crearDanoVial()] as EdanDanoVial[],
  danosInfraPublica: [crearDanoInfra()] as EdanDanoInfraPublica[],
  serviciosBasicos: [
    crearServicioBasico('energia_electrica'),
    crearServicioBasico('agua_potable'),
    crearServicioBasico('alcantarillado'),
    crearServicioBasico('gas_domiciliario'),
    crearServicioBasico('telecomunicaciones')
  ] as EdanServicioBasicoDetalle[],
  unidadesEducativas: [crearUnidadEducativa()] as EdanDanoUnidadEducativa[],
  danosVivienda: [crearDanoVivienda()] as EdanDanoVivienda[],
  danosAgricultura: [crearDanoAgricultura()] as EdanDanoAgricultura[],
  danosPecuarios: [crearDanoPecuario()] as EdanDanoPecuario[],
  infraProductiva: [crearInfraProductiva()] as EdanInfraProductiva[],
  proteccion: [
    crearGrupoVulnerable('Ninas y ninos 0-5 anios', 1),
    crearGrupoVulnerable('Ninas y ninos 6-12 anios', 2),
    crearGrupoVulnerable('Adolescentes', 3),
    crearGrupoVulnerable('Mujeres lactantes', 4),
    crearGrupoVulnerable('Mujeres embarazadas', 5),
    crearGrupoVulnerable('Adultos mayores', 6),
    crearGrupoVulnerable('Personas con discapacidad', 7),
    crearGrupoVulnerable('Personas con enfermedad cronica', 8)
  ] as EdanGrupoVulnerable[],
  necesidadHumanitaria: {
    alimentos: false,
    refugioVivienda: false,
    ropaCama: false,
    articulosHigiene: false,
    articulosCocina: false,
    prendasVestir: false,
    herramientas: false,
    almacenamientoAgua: false,
    banos: false,
    obsAlimentos: '',
    obsRefugioVivienda: '',
    obsRopaCama: '',
    obsArticulosHigiene: '',
    obsArticulosCocina: '',
    obsPrendasVestir: '',
    obsHerramientas: '',
    obsAlmacenamientoAgua: '',
    obsBanos: ''
  },
  responsable: { nombre: '', cargo: '', fono: '', correo: '' }
})

watch(() => form.idTipoEvento, (val) => {
  form.tipoEventoNombre = catalogos.tiposEvento.find(t => t.id_tipo_evento === val)?.nombre || ''
})

watch(() => form.idTipoLocalidad, (val) => {
  form.tipoLocalidad = tiposLocalidad.value.find(t => t.id === val)?.nombre || ''
})

const gruposVulnerablesCatalogo = ref<Array<{id_grupo_vulnerable: number, nombre: string}>>([])

async function loadGruposVulnerables() {
  try {
    const { data } = await (await import('../api/config')).default.get('/edan/grupo-vulnerable')
    gruposVulnerablesCatalogo.value = (data.data || data).map((g: any) => ({
      id_grupo_vulnerable: g.id_grupo_vulnerable,
      nombre: g.nombre
    }))
    if (gruposVulnerablesCatalogo.value.length > 0 && form.proteccion.length === 0) {
      form.proteccion = gruposVulnerablesCatalogo.value.map(g =>
        crearGrupoVulnerable(g.nombre, g.id_grupo_vulnerable)
      )
    }
  } catch { /* fallback */ }
}

const nhObsMap: Record<string, string> = {
  alimentos: 'obsAlimentos',
  refugioVivienda: 'obsRefugioVivienda',
  ropaCama: 'obsRopaCama',
  articulosHigiene: 'obsArticulosHigiene',
  articulosCocina: 'obsArticulosCocina',
  prendasVestir: 'obsPrendasVestir',
  herramientas: 'obsHerramientas',
  almacenamientoAgua: 'obsAlmacenamientoAgua',
  banos: 'obsBanos'
}

const necesidadesHumanitariasList = computed(() =>
  nombresNecesidades.map(n => ({
    ...n,
    get afectado() { return (form.necesidadHumanitaria as any)[n.key] as boolean },
    set afectado(v: boolean) { (form.necesidadHumanitaria as any)[n.key] = v },
    get observaciones() { return (form.necesidadHumanitaria as any)[nhObsMap[n.key]] as string },
    set observaciones(v: string) { (form.necesidadHumanitaria as any)[nhObsMap[n.key]] = v }
  }))
)

const addDanoVial = () => form.danosViales.push(crearDanoVial())
const removeDanoVial = (i: number) => form.danosViales.splice(i, 1)
const addDanoInfra = () => form.danosInfraPublica.push(crearDanoInfra())
const removeDanoInfra = (i: number) => form.danosInfraPublica.splice(i, 1)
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
const addEstablecimiento = () => form.establecimientosSalud.push(crearEstablecimiento())
const removeEstablecimiento = (i: number) => form.establecimientosSalud.splice(i, 1)

function toggleParcialTotal(item: any, field: string) {
  if (field === 'parcial' && item.danoParcial) item.danoTotal = false
  if (field === 'total' && item.danoTotal) item.danoParcial = false
}

function setVialType(d: any, tipo: string) {
  d.via = tipo === 'via'
  d.puente = tipo === 'puente'
}

const nhKeys = ['alimentos','refugioVivienda','ropaCama','articulosHigiene','articulosCocina','prendasVestir','herramientas','almacenamientoAgua','banos']

const seccionCompletada = computed(() => ({
  datosGenerales: !!(form.idTipoEvento && form.idTipoLocalidad && form.localidad.trim() && selectedDepto.value && selectedProv.value && selectedMun.value),
  poblacion: !!(form.totalPoblacionAfectada || form.totalFamiliasAfectadas || form.totalFamiliasDamnificadas),
  municipio: form.impactoPoblacion.some(imp => imp.fallecidos > 0 || imp.heridos > 0 || imp.desaparecidos > 0),
  salud: form.establecimientosSalud.some(e => e.nombreEstablecimiento.trim()),
  infraestructura: form.danosViales.some(d => (d.via || d.puente)) || form.danosInfraPublica.some(d => d.tipoEstructura.trim()),
  serviciosBasicos: form.serviciosBasicos.some(sb => sb.danoParcial || sb.danoTotal || sb.necesidadesInmediatas.trim()),
  educacion: form.unidadesEducativas.some(u => u.nombreEstablecimiento.trim()),
  vivienda: form.danosVivienda.some(v => v.comunidad.trim()),
  agropecuario: form.danosAgricultura.some(a => a.tipoCultivo.trim()) || form.danosPecuarios.some(p => p.especie.trim()) || form.infraProductiva.some(ip => ip.tipo.trim()),
  proteccion: form.proteccion.some(gv => gv.mujeres > 0 || gv.hombres > 0),
  necesidadesHumanitarias: nhKeys.some(k => (form.necesidadHumanitaria as any)[k]),
  responsable: !!(form.responsable.nombre.trim() && form.responsable.cargo.trim())
}))

async function sincronizar() {
  isSyncing.value = true
  try {
    const pending = await edanLocalidadesService.syncPull(auth.userId!)
    syncCount.value = Array.isArray(pending) ? pending.length : 0
  } catch { /* ignore */ }
  isSyncing.value = false
}

onMounted(async () => {
  catalogos.fetchCatalogs()
  loadTiposLocalidad()
  loadGruposVulnerables()
  await catalogos.fetchDepartamentos()

  form.responsable.nombre = auth.nombre || ''
  form.responsable.cargo = auth.cargo || ''
  form.responsable.fono = auth.celular || ''
  form.responsable.correo = auth.correo || ''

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
      }
    }
  }

  if (auth.idMunicipio) {
    try {
      const municipioEval = await edanV2Service.misReportes()
      const delAnio = municipioEval.filter(e => e.fechaEvento && new Date(e.fechaEvento).getFullYear() === currentYear)
      siguienteNumero.value = delAnio.length + 1
    } catch { siguienteNumero.value = 1 }
  }

  if (auth.userId) sincronizar()
})

const puedeGuardarEdan = computed(() => [1, 2, 6, 7, 18].includes(auth.idRol ?? -1))

async function goToPreview() {
  if (!puedeGuardarEdan.value) return alert('No tiene permiso para guardar borrador ni enviar. Solo los roles 1, 6 y 7 (y admin/superadmin) pueden registrar.')
  if (!form.idTipoEvento) return alert('Seleccione un tipo de evento')
  if (!form.idTipoLocalidad) return alert('Seleccione el tipo de localidad')
  if (!form.localidad.trim()) return alert('Ingrese el nombre de la localidad')
  if (!form.responsable.nombre.trim()) return alert('Ingrese el nombre del responsable')

  const previewData = {
    ...JSON.parse(JSON.stringify(form)),
    horaEvento: horaEvento.value,
    id_departamento: selectedDepto.value || auth.idDepartamento || 0,
    id_provincia: selectedProv.value || auth.idProvincia || 0,
    id_municipio: selectedMun.value || auth.idMunicipio || 0,
    departamentoNombre: catalogos.departamentos.find(d => d.id === selectedDepto.value)?.nombre || auth.departamentoNombre || '',
    provinciaNombre: provincias.value.find((p: any) => p.id === selectedProv.value)?.nombre || auth.provinciaNombre || '',
    municipioNombre: municipios.value.find((m: any) => m.id === selectedMun.value)?.nombre || auth.municipioNombre || '',
    tipoEventoNombre: form.tipoEventoNombre || catalogos.getTipoEventoNombre(form.idTipoEvento),
    conteo: siguienteNumero.value,
    nombresNecesidades
  }
  sessionStorage.setItem('edan_preview', JSON.stringify(previewData))
  router.push({ name: 'edanmunicipal-preview' })
}
</script>

<script lang="ts">
import { h, defineComponent, type PropType } from 'vue'

const ItemFotoSection = defineComponent({
  name: 'ItemFotoSection',
  props: {
    item: { type: Object as PropType<any>, required: true },
    prefix: { type: String, required: true },
    index: { type: Number, required: true }
  },
  setup(props) {
    const inputId = `${props.prefix}-foto-${props.index}`

    function onFileChange(e: Event) {
      const input = e.target as HTMLInputElement
      if (!input.files?.length) return
      const file = input.files[0]
      props.item.fotoFile = file
      if (props.item.fotoPreview) URL.revokeObjectURL(props.item.fotoPreview)
      props.item.fotoPreview = URL.createObjectURL(file)
    }

    function removeFoto() {
      if (props.item.fotoPreview) URL.revokeObjectURL(props.item.fotoPreview)
      props.item.fotoFile = null
      props.item.fotoPreview = null
    }

    function getGPS() {
      if (!navigator.geolocation) return alert('Geolocalizacion no disponible')
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          props.item.coordenadaLat = pos.coords.latitude
          props.item.coordenadaLon = pos.coords.longitude
        },
        () => alert('No se pudo obtener la ubicacion'),
        { enableHighAccuracy: true, timeout: 15000 }
      )
    }

    return () => h('div', { style: 'margin-top:10px;padding-top:10px;border-top:1px solid var(--gray-100)' }, [
      h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, [
        h('label', { for: inputId, class: 'btn btn-sm btn-secondary', style: 'cursor:pointer;margin:0' }, [
          h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, style: 'margin-right:4px' }, [
            h('path', { d: 'M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z' }),
            h('circle', { cx: 12, cy: 13, r: 4 })
          ]),
          'Foto'
        ]),
        h('input', { id: inputId, type: 'file', accept: 'image/*', style: 'display:none', onChange: onFileChange }),
        h('button', { type: 'button', class: 'btn btn-sm btn-secondary', onClick: getGPS }, [
          h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, style: 'margin-right:4px' }, [
            h('circle', { cx: 12, cy: 12, r: 10 }),
            h('line', { x1: 2, y1: 12, x2: 22, y2: 12 }),
            h('path', { d: 'M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z' })
          ]),
          'GPS'
        ]),
        props.item.coordenadaLat !== null
          ? h('span', { style: 'font-size:11px;color:var(--success);font-family:monospace' }, `${props.item.coordenadaLat?.toFixed(6)}, ${props.item.coordenadaLon?.toFixed(6)}`)
          : null
      ]),
      props.item.fotoPreview
        ? h('div', { style: 'margin-top:8px;display:flex;align-items:center;gap:8px' }, [
            h('img', { src: props.item.fotoPreview, style: 'width:80px;height:60px;object-fit:cover;border-radius:6px;border:1px solid var(--gray-200)' }),
            h('button', { type: 'button', onClick: removeFoto, style: 'background:none;border:none;color:var(--danger);cursor:pointer;font-size:18px' }, '\u00d7')
          ])
        : null
    ])
  }
})

export { ItemFotoSection }
</script>

<style scoped>
.edan-form-page {
  display: flex;
  flex-direction: column;
  width: 100%;
}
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
details[open] .section-header::before { content: '\2212'; }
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
.impact-check-box {
  width: 16px; height: 16px;
  border: 2px solid var(--gray-300);
  border-radius: 4px;
  display: inline-flex; align-items: center; justify-content: center;
  color: transparent;
  transition: var(--transition);
  background: var(--white);
}
.impact-check-box svg { width: 11px; height: 11px; }
.impact-check.active .impact-check-box { background: var(--primary); border-color: var(--primary); color: var(--white); }
.impact-icon { color: var(--gray-400); transition: color 0.15s; }
.impact-check.active .impact-icon { color: var(--primary); }
.impact-label { font-size: 10px; font-weight: 600; color: var(--gray-600); }
.impact-check.active .impact-label { color: var(--primary); }
.hidden-check { display: none; }

.section-badge { margin-left: auto; padding: 2px 10px; border-radius: 10px; font-size: 10px; font-weight: 700; }
.badge-completado { background: var(--success-light); color: var(--success); }
.badge-pendiente { background: var(--warning-light); color: var(--warning); }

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
.time-input-group { display: flex; gap: 8px; }
.time-select { flex: 1; }

.nh-item {
  display: flex; align-items: center; gap: 8px; padding: 8px 12px;
  border: 1px solid var(--gray-200); border-radius: var(--radius); margin-bottom: 6px; background: var(--white);
}

.declaracion {
  padding: 16px 20px; border-left: 4px solid var(--warning);
  background: var(--warning-light); border-radius: var(--radius);
}
.declaracion-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: 13px; color: var(--gray-800); }

.form-sidebar { position: sticky; top: 20px; }
.card-sticky { position: sticky; top: 20px; }
.verify-banner {
  display: flex; align-items: flex-start; gap: 8px; padding: 12px;
  background: var(--warning-light); border-radius: var(--radius);
  font-size: 12px; color: var(--warning); line-height: 1.5;
}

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
  .header-right { flex-wrap: wrap; }
}
.edan-theme { }
</style>
