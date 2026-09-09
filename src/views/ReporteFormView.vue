<template>
  <div class="rea-form-page rea-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isEditing ? 'Editar EDAN Localidad' : 'Nuevo Reporte EDAN' }}</h1>
        <p class="page-subtitle">Formulario de Evaluación de Daños y Análisis de Necesidades</p>
      </div>
      <div class="page-header-actions">
        <span class="autosave" :class="saveState">
          <span v-if="saveState === 'saving'" class="autosave-spinner"></span>
          <template v-if="saveState === 'saving'">Guardando...</template>
          <template v-else-if="saveState === 'saved'">Guardado {{ lastSaveTime ? lastSaveTime.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) : '' }}</template>
          <template v-else-if="saveState === 'error'">Error al guardar</template>
        </span>
        <button type="button" class="btn btn-ghost" :disabled="saving" @click="onCancelar">Salir</button>
        <button type="button" class="btn btn-secondary" :disabled="saving" @click="guardarBorrador">Guardar borrador</button>
        <button type="button" class="btn btn-success" :disabled="!formularioCompleto || saving" @click="abrirEnviar">Enviar</button>
      </div>
    </div>

    <div class="wizard-card">
      <WizardStepIndicator
        :titulos="stepTitulos"
        :completada="stepCompletada"
        :current-index="currentStep"
        :total="steps.length"
        :iconos="stepIconos"
        @select="irA"
      />

      <div class="wizard-body" v-if="!loading">
        <Transition name="wizard-fade" mode="out-in">
          <div :key="currentKey" class="wizard-page">

            <!-- ═══════════ INTRO ═══════════ -->
            <template v-if="esIntro">
              <div class="intro-card">
                <div class="intro-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="1.6"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h6"/></svg>
                </div>
                <h2 class="intro-title">Formulario EDAN</h2>
                <p class="intro-text">
                  El EDAN (Evaluación de Daños y Análisis de Necesidades) es una herramienta
                  oficial utilizada para registrar directamente en el lugar de un desastre la
                  gravedad, ubicación y extensión de los daños provocados por un evento adverso.
                </p>
                <p class="intro-text">
                  Complete cada sección según corresponda al evento. Presione "Siguiente" para
                  avanzar entre secciones.
                </p>
                <div class="intro-aviso">
                  Para enviar, complete todas las secciones y presione "Enviar" desde el resumen final.
                </div>
              </div>
            </template>

            <!-- ═══════════ 01 DATOS GENERALES ═══════════ -->
            <template v-else-if="currentKey === 'datos'">
              <WizardSectionInstruction numero="01" titulo="Datos generales" instruccion="Registre la localidad afectada y marque los impactos. Los impactos marcados determinan las secciones del formulario." :completada="esCompleta('datos')" estado-etiqueta="Completada" />
              <EdanAviso texto="Marca las casillas de las categorías afectadas por el evento. Más adelante completa los detalles." />

              <div class="fl-section-title">Ubicación:</div>
              <div class="geo-box">
                <div v-for="fila in geoFilas" :key="fila.label" class="geo-row">
                  <span class="geo-label">{{ fila.label }}</span>
                  <span class="geo-value">{{ fila.value || '—' }}</span>
                </div>
              </div>

              <div class="fl-divider"></div>

              <div class="fl-section-title">Afectación:</div>
              <div class="fl-field">
                <label class="fl-label required">Organización territorial *</label>
                <select v-model="form.idTipoLocalidad" class="input">
                  <option :value="0">Seleccione</option>
                  <option v-for="t in catalogos.tiposLocalidad" :key="t.id_tipo_localidad" :value="t.id_tipo_localidad">{{ t.nombre }}</option>
                </select>
              </div>
              <div class="fl-field">
                <label class="fl-label required">Nombre de lugar *</label>
                <input v-model="form.localidad.nombre" type="text" class="input" placeholder="Ej: Las Lomas, San Bernardo" />
              </div>
              <div class="fl-field">
                <label class="fl-label required">Evento extremo *</label>
                <select v-model="form.id_tipo_evento" class="input">
                  <option :value="0">Seleccione el tipo de evento</option>
                  <option v-for="t in catalogos.tiposEvento" :key="t.id_tipo_evento" :value="t.id_tipo_evento">{{ t.nombre }}</option>
                </select>
              </div>
              <div class="fl-field">
                <label class="fl-label required">Fecha de ocurrencia *</label>
                <input v-model="form.fecha_evento" type="date" class="input" :max="today" />
              </div>
              <div class="fl-field">
                <label class="fl-label required">Hora de ocurrencia *</label>
                <div class="fl-hora">
                  <select v-model="hour12" class="input fl-hora-select">
                    <option v-for="h in hours12" :key="h" :value="h">{{ h }}:00</option>
                  </select>
                  <button type="button" class="ampm-btn" :class="{ active: ampm === 'AM' }" @click="ampm = 'AM'">AM</button>
                  <button type="button" class="ampm-btn" :class="{ active: ampm === 'PM' }" @click="ampm = 'PM'">PM</button>
                </div>
              </div>

              <div class="fl-divider"></div>

              <div class="fl-section-title">Afectaciones y necesidades:</div>
              <div class="fl-checks">
                <label
                  v-for="imp in IMPACTOS"
                  :key="imp.key"
                  class="fl-check"
                  :class="{ active: form.localidad.impactos[imp.key] }"
                >
                  <input
                    type="checkbox"
                    class="hidden-check"
                    :checked="form.localidad.impactos[imp.key]"
                    @change="onToggleImpacto(imp.key, ($event.target as HTMLInputElement).checked)"
                  />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="fl-check-icon" v-html="imp.icon"></span>
                  <span class="fl-check-label">{{ imp.label }}</span>
                </label>
              </div>
            </template>

            <!-- ═══════════ 02 POBLACIÓN ═══════════ -->
            <template v-else-if="currentKey === 'poblacion'">
              <WizardSectionInstruction numero="02" titulo="Población damnificada y afectada" instruccion="Ingrese los totales estimados de población afectada y familias damnificadas." :completada="esCompleta('poblacion')" estado-etiqueta="Completada" />
              <div class="fl-grid fl-grid-3">
                <div class="fl-field">
                  <label class="fl-label required">N° Total de familias damnificadas *</label>
                  <input v-model.number="form.totalFamiliasDamnificadas" type="number" min="0" class="input" placeholder="0" />
                </div>
                <div class="fl-field">
                  <label class="fl-label required">N° Total de familias afectadas *</label>
                  <input v-model.number="form.totalFamiliasAfectadas" type="number" min="0" class="input" placeholder="0" />
                </div>
                <div class="fl-field">
                  <label class="fl-label required">N° Población total afectada *</label>
                  <input v-model.number="form.totalPoblacionAfectada" type="number" min="0" class="input" placeholder="0" />
                </div>
              </div>
            </template>

            <!-- ═══════════ 03 IMPACTO EN LA POBLACIÓN ═══════════ -->
            <template v-else-if="currentKey === 'impacto-poblacion'">
              <WizardSectionInstruction numero="03" titulo="Impacto en la población" instruccion="Registre el impacto por grupo etario y las necesidades de primera respuesta." :completada="esCompleta('impacto-poblacion')" estado-etiqueta="Completada" />

              <div class="fl-section-title">Impacto en la población por grupo etario:</div>
              <div v-for="(g, i) in form.impactoPoblacion" :key="g.id_seccion || i" class="fl-check" :class="{ active: g.marcado }">
                <label class="fl-check-row">
                  <input type="checkbox" class="hidden-check" v-model="g.marcado" />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="fl-check-icon" v-html="ICONOS.users"></span>
                  <span class="fl-check-label">{{ g.grupoEtario }}</span>
                </label>
                <div v-if="g.marcado" class="fl-expand">
                  <div class="fl-grid fl-grid-3">
                    <div class="fl-field"><label class="fl-label">Fallecidos</label><input v-model.number="g.fallecidos" type="number" min="0" class="input" placeholder="0" /></div>
                    <div class="fl-field"><label class="fl-label">Heridos</label><input v-model.number="g.heridos" type="number" min="0" class="input" placeholder="0" /></div>
                    <div class="fl-field"><label class="fl-label">Desaparecidos</label><input v-model.number="g.desaparecidos" type="number" min="0" class="input" placeholder="0" /></div>
                  </div>
                  <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="g.observaciones" class="input" rows="2"></textarea></div>
                </div>
              </div>

              <div class="totales-caja">
                <div class="total-item"><div class="total-label">Fallecidos</div><div class="total-value" style="color:var(--danger)">{{ totalFallecidos }}</div></div>
                <div class="total-divider"></div>
                <div class="total-item"><div class="total-label">Heridos</div><div class="total-value" style="color:var(--warning)">{{ totalHeridos }}</div></div>
                <div class="total-divider"></div>
                <div class="total-item"><div class="total-label">Desaparecidos</div><div class="total-value" style="color:var(--primary)">{{ totalDesaparecidos }}</div></div>
              </div>

              <div class="fl-block">
                <div class="fl-section-title">Necesidades en primera respuesta:</div>
                <div class="fl-checks">
                  <label v-for="pr in PRIMERA_RESPUESTA" :key="pr.key" class="fl-check" :class="{ active: form.necesidadPrimeraRespuesta[pr.key] }">
                    <input type="checkbox" class="hidden-check" :checked="form.necesidadPrimeraRespuesta[pr.key]" @change="form.necesidadPrimeraRespuesta[pr.key] = ($event.target as HTMLInputElement).checked" />
                    <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                    <span class="fl-check-icon" v-html="pr.icon"></span>
                    <span class="fl-check-label">{{ pr.label }}</span>
                  </label>
                </div>
                <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="form.necesidadPrimeraRespuesta.observaciones" class="input" rows="2" placeholder="Observaciones sobre necesidades de primera respuesta..."></textarea></div>
              </div>
            </template>

            <!-- ═══════════ 04 SALUD ═══════════ -->
            <template v-else-if="currentKey === 'salud'">
              <WizardSectionInstruction numero="04" titulo="Impacto en la salud" instruccion="Registre los establecimientos de salud afectados y las necesidades de salud." :completada="esCompleta('salud')" estado-etiqueta="Completada" />
              <EdanAviso texto="Presiona en agregar para registrar la afectación en un establecimiento de salud. Puedes agregar más de uno." />
              <WizardSectionHeader titulo="Establecimientos de salud" :icono="ICONOS.hospital" :item-count="form.establecimientosSalud.length" @agregar="abrirEditor('salud', -1)" />
              <div v-for="(s, i) in (form.establecimientosSalud as any[])" :key="s.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.hospital"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ s.nombreEstablecimiento || 'Sin nombre' }}</div>
                  <div class="el-sub">{{ cardSubSalud(s) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('salud', i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('salud', i)">Eliminar</button>
                    <WizardFotoItem :path="s.fotografia" :lat="s.coordenadaLat" :lon="s.coordenadaLon" seccion="Salud" :id-edan-localidad="form.id_edan_localidad" @update:path="s.fotografia = $event" @update:lat="s.coordenadaLat = $event" @update:lon="s.coordenadaLon = $event" />
                  </div>
                </div>
              </div>

              <div class="fl-block">
                <div class="fl-block-titulo">Necesidad de salud</div>
                <div class="fl-block-sub">Botiquín</div>
                <p class="fl-block-desc">Número de personas que requieren atención inmediata</p>
                <div class="fl-field">
                  <label class="fl-label">N° Personas</label>
                  <input v-model.number="form.necesidadSalud.numeroPersonas" type="number" min="0" class="input" placeholder="0" />
                </div>
                <div class="fl-field">
                  <label class="fl-label">Otras necesidades</label>
                  <textarea v-model="form.necesidadSalud.otrasNecesidades" class="input" rows="2" placeholder="Escribe otras necesidades"></textarea>
                </div>
                <div class="fl-field">
                  <label class="fl-label">Observaciones</label>
                  <textarea v-model="form.necesidadSalud.observaciones" class="input" rows="2" placeholder="Escribe observaciones"></textarea>
                </div>
              </div>
            </template>

            <!-- ═══════════ 05 INFRAESTRUCTURA ═══════════ -->
            <template v-else-if="currentKey === 'infraestructura'">
              <WizardSectionInstruction numero="05" titulo="Impacto en infraestructuras" instruccion="Registre daños en vías, puentes e infraestructura pública." :completada="esCompleta('infraestructura')" estado-etiqueta="Completada" />
              <WizardSectionHeader titulo="Vías y puentes" :icono="ICONOS.via" :item-count="form.danosViales.length" @agregar="abrirEditor('via', -1)" />
              <div v-for="(d, i) in (form.danosViales as any[])" :key="d.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.via"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ d.viaPuente || 'Vía o puente' }}</div>
                  <div class="el-sub">{{ cardSubVia(d) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('via', i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('via', i)">Eliminar</button>
                    <WizardFotoItem :path="d.fotografia" :lat="d.coordenadaLat" :lon="d.coordenadaLon" seccion="Vías" :id-edan-localidad="form.id_edan_localidad" @update:path="d.fotografia = $event" @update:lat="d.coordenadaLat = $event" @update:lon="d.coordenadaLon = $event" />
                  </div>
                </div>
              </div>

              <div class="fl-divider"></div>

              <WizardSectionHeader titulo="Infraestructura pública" :icono="ICONOS.infra" :item-count="form.danosInfraPublica.length" @agregar="abrirEditor('infra', -1)" />
              <div v-for="(d, i) in (form.danosInfraPublica as any[])" :key="d.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.infra"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ d.tipoEstructura || 'Infraestructura' }}</div>
                  <div class="el-sub">{{ cardSubInfra(d) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('infra', i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('infra', i)">Eliminar</button>
                    <WizardFotoItem :path="d.fotografia" :lat="d.coordenadaLat" :lon="d.coordenadaLon" seccion="Infraestructura" :id-edan-localidad="form.id_edan_localidad" @update:path="d.fotografia = $event" @update:lat="d.coordenadaLat = $event" @update:lon="d.coordenadaLon = $event" />
                  </div>
                </div>
              </div>
            </template>

            <!-- ═══════════ 06 SERVICIOS BÁSICOS ═══════════ -->
            <template v-else-if="currentKey === 'servicios'">
              <WizardSectionInstruction numero="06" titulo="Impacto en servicios básicos" instruccion="Marca el servicio afectado y completa la magnitud del daño, necesidades y respaldo." :completada="esCompleta('servicios')" estado-etiqueta="Completada" />
              <div v-for="s in form.serviciosBasicos" :key="s.id_seccion" class="sv-card">
                <label class="sv-row" :class="{ active: s.afectado }">
                  <input type="checkbox" class="hidden-check" :checked="s.afectado" @change="onToggleServicio(s, ($event.target as HTMLInputElement).checked)" />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="sv-icon" v-html="servicioIcon(s.tipo)"></span>
                  <span class="sv-label">{{ servicioEtiqueta(s.tipo) }}</span>
                </label>
                <div v-if="s.afectado" class="sv-expand">
                  <div class="fl-block-sub">Magnitud de daño</div>
                  <WizardRadioGroup :model-value="magnitudServicio(s)" :options="OPCIONES_MAGNITUD" direction="col" :name="'mag-' + s.id_seccion" @update:model-value="setMagnitudServicio(s, $event)" />
                  <div class="fl-field"><label class="fl-label">Necesidades inmediatas</label><textarea v-model="s.necesidadesInmediatas" class="input" rows="2" placeholder="Ej: Abastecimiento de agua"></textarea></div>
                  <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="s.observaciones" class="input" rows="2" placeholder="Ej: Fugas visibles"></textarea></div>
                  <WizardFotoItem :path="s.fotografia" :lat="s.coordenadaLat" :lon="s.coordenadaLon" seccion="Servicios básicos" :id-edan-localidad="form.id_edan_localidad" @update:path="s.fotografia = $event" @update:lat="s.coordenadaLat = $event" @update:lon="s.coordenadaLon = $event" />
                </div>
              </div>
            </template>

            <!-- ═══════════ 07 EDUCACIÓN ═══════════ -->
            <template v-else-if="currentKey === 'educacion'">
              <WizardSectionInstruction numero="07" titulo="Impacto en educación" instruccion="Registre unidades educativas afectadas, suspensión de clases y personal." :completada="esCompleta('educacion')" estado-etiqueta="Completada" />
              <EdanAviso texto="Presiona en agregar para registrar una unidad educativa afectada. Puedes agregar más de una." />
              <WizardSectionHeader titulo="Unidades educativas" :icono="ICONOS.educacion" :item-count="form.unidadesEducativas.length" @agregar="abrirEditor('unidad', -1)" />
              <div v-for="(u, i) in (form.unidadesEducativas as any[])" :key="u.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.educacion"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ u.nombreEstablecimiento || 'Sin nombre' }}</div>
                  <div class="el-sub">{{ cardSubUnidad(u) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('unidad', i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('unidad', i)">Eliminar</button>
                    <WizardFotoItem :path="u.fotografia" :lat="u.coordenadaLat" :lon="u.coordenadaLon" seccion="Educación" :id-edan-localidad="form.id_edan_localidad" @update:path="u.fotografia = $event" @update:lat="u.coordenadaLat = $event" @update:lon="u.coordenadaLon = $event" />
                  </div>
                </div>
              </div>
            </template>

            <!-- ═══════════ 08 VIVIENDAS ═══════════ -->
            <template v-else-if="currentKey === 'vivienda'">
              <WizardSectionInstruction numero="08" titulo="Impacto en viviendas" instruccion="Registre el número de viviendas dañadas por comunidad." :completada="esCompleta('vivienda')" estado-etiqueta="Completada" />
              <WizardSectionHeader titulo="Viviendas afectadas" :icono="ICONOS.vivienda" :item-count="form.danosVivienda.length" @agregar="abrirEditor('vivienda', -1)" />
              <div v-for="(v, i) in (form.danosVivienda as any[])" :key="v.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.vivienda"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ v.comunidad || 'Vivienda' }}</div>
                  <div class="el-sub">{{ cardSubVivienda(v) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('vivienda', i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('vivienda', i)">Eliminar</button>
                    <WizardFotoItem :path="v.fotografia" :lat="v.coordenadaLat" :lon="v.coordenadaLon" seccion="Viviendas" :id-edan-localidad="form.id_edan_localidad" @update:path="v.fotografia = $event" @update:lat="v.coordenadaLat = $event" @update:lon="v.coordenadaLon = $event" />
                  </div>
                </div>
              </div>
            </template>

            <!-- ═══════════ 09 AGROPECUARIO ═══════════ -->
            <template v-else-if="currentKey === 'agropecuario'">
              <WizardSectionInstruction numero="09" titulo="Impacto agropecuario" instruccion="Registre cultivos, especies pecuarias e infraestructura productiva afectados." :completada="esCompleta('agropecuario')" estado-etiqueta="Completada" />
              <WizardSectionHeader titulo="Cultivos afectados" :icono="ICONOS.agro" :item-count="form.danosAgricultura.length" @agregar="abrirEditor('agro', -1)" />
              <div v-for="(a, i) in (form.danosAgricultura as any[])" :key="a.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.agro"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ a.tipoCultivo || 'Cultivo' }}</div>
                  <div class="el-sub">{{ cardSubAgro(a) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('agro', i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('agro', i)">Eliminar</button>
                    <WizardFotoItem :path="a.fotografia" :lat="a.coordenadaLat" :lon="a.coordenadaLon" seccion="Cultivos" :id-edan-localidad="form.id_edan_localidad" @update:path="a.fotografia = $event" @update:lat="a.coordenadaLat = $event" @update:lon="a.coordenadaLon = $event" />
                  </div>
                </div>
              </div>

              <div class="fl-divider"></div>

              <WizardSectionHeader titulo="Especies pecuarias afectadas" :icono="ICONOS.pecuario" :item-count="form.danosPecuarios.length" @agregar="abrirEditor('pecuario', -1)" />
              <div v-for="(p, i) in (form.danosPecuarios as any[])" :key="p.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.pecuario"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ p.especie || p.raza || 'Especie' }}</div>
                  <div class="el-sub">{{ cardSubPecuario(p) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('pecuario', i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('pecuario', i)">Eliminar</button>
                    <WizardFotoItem :path="p.fotografia" :lat="p.coordenadaLat" :lon="p.coordenadaLon" seccion="Pecuario" :id-edan-localidad="form.id_edan_localidad" @update:path="p.fotografia = $event" @update:lat="p.coordenadaLat = $event" @update:lon="p.coordenadaLon = $event" />
                  </div>
                </div>
              </div>

              <div class="fl-divider"></div>

              <WizardSectionHeader titulo="Infraestructura productiva" :icono="ICONOS.appel" :item-count="form.infraProductiva.length" @agregar="abrirEditor('iprodu', -1)" />
              <div v-for="(i, idx) in (form.infraProductiva as any[])" :key="i.id_seccion" class="el-card">
                <div class="el-icon" v-html="ICONOS.appel"></div>
                <div class="el-body">
                  <div class="el-titulo">{{ i.tipo || 'Infraestructura productiva' }}</div>
                  <div class="el-sub">{{ cardSubIprodu(i) }}</div>
                  <div class="el-acciones">
                    <button type="button" class="el-btn" @click="abrirEditor('iprodu', idx)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminar('iprodu', idx)">Eliminar</button>
                    <WizardFotoItem :path="i.fotografia" :lat="i.coordenadaLat" :lon="i.coordenadaLon" seccion="Infra productiva" :id-edan-localidad="form.id_edan_localidad" @update:path="i.fotografia = $event" @update:lat="i.coordenadaLat = $event" @update:lon="i.coordenadaLon = $event" />
                  </div>
                </div>
              </div>
            </template>

            <!-- ═══════════ 10 PROTECCIÓN ═══════════ -->
            <template v-else-if="currentKey === 'proteccion'">
              <WizardSectionInstruction numero="10" titulo="Necesidades de protección" instruccion="Registre la población vulnerable afectada por grupo." :completada="esCompleta('proteccion')" estado-etiqueta="Completada" />
              <div v-for="v in form.proteccion.vulnerables" :key="v.id_seccion" class="vul-card">
                <div class="vul-titulo">{{ v.nombre }}</div>
                <div class="fl-grid fl-grid-2">
                  <div class="fl-field"><label class="fl-label">Mujeres</label><input v-model.number="v.mujeres" type="number" min="0" class="input" placeholder="0" /></div>
                  <div v-if="!esGrupoSoloMujeres(v.nombre)" class="fl-field"><label class="fl-label">Hombres</label><input v-model.number="v.hombres" type="number" min="0" class="input" placeholder="0" /></div>
                </div>
                <div class="vul-radio">
                  <span class="vul-radio-titulo">Apoyo psicológico</span>
                  <WizardRadioGroup :name="'apo-' + v.id_seccion" direction="row" :model-value="v.apoyoPsicologico" :options="OPCIONES_SINO" @update:model-value="v.apoyoPsicologico = $event" />
                </div>
                <div class="vul-radio">
                  <span class="vul-radio-titulo">Reposición de documentos</span>
                  <WizardRadioGroup :name="'rep-' + v.id_seccion" direction="row" :model-value="v.reposicionDocumentos" :options="OPCIONES_SINO" @update:model-value="v.reposicionDocumentos = $event" />
                </div>
                <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="v.observaciones" class="input" rows="2"></textarea></div>
              </div>
            </template>

            <!-- ═══════════ 11 NECESIDADES HUMANITARIAS ═══════════ -->
            <template v-else-if="currentKey === 'necesidades'">
              <WizardSectionInstruction numero="11" titulo="Necesidades humanitarias" instruccion="Marque las necesidades de ayuda humanitaria que requiere la población afectada." :completada="esCompleta('necesidades')" estado-etiqueta="Completada" />
              <div class="fl-block-titulo">Ayuda humanitaria requerida</div>
              <p class="fl-block-desc">Marque las necesidades de ayuda humanitaria que requiere la población afectada.</p>
              <div class="fl-checks">
                <label v-for="n in NECESIDADES_HUMANITARIAS" :key="n.key" class="fl-check" :class="{ active: form.necesidadHumanitaria[n.key] }">
                  <input type="checkbox" class="hidden-check" :checked="form.necesidadHumanitaria[n.key]" @change="form.necesidadHumanitaria[n.key] = ($event.target as HTMLInputElement).checked" />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="fl-check-icon" v-html="n.icon"></span>
                  <span class="fl-check-label">{{ n.label }}</span>
                </label>
              </div>
              <div class="fl-divider"></div>
              <div class="fl-section-title">Observaciones por necesidad:</div>
              <div class="fl-grid fl-grid-2">
                <div v-for="n in NECESIDADES_HUMANITARIAS" :key="n.key" class="fl-field">
                  <label class="fl-label">{{ n.label }}</label>
                  <textarea v-model="form.necesidadHumanitaria[n.obs]" class="input" rows="2"></textarea>
                </div>
              </div>
            </template>

            <!-- ═══════════ 13 RESPONSABLE ═══════════ -->
            <template v-else-if="currentKey === 'responsable'">
              <WizardSectionInstruction numero="13" titulo="Responsable del formulario" instruccion="Datos de la persona responsable que registra la información." :completada="esCompleta('responsable')" estado-etiqueta="Completada" />
              <div class="resp-card">
                <div class="resp-head">
                  <span class="resp-icon" v-html="ICONOS.user"></span>
                  <div>
                    <div class="resp-nombre">{{ auth.nombre || '—' }}</div>
                    <div class="resp-cargo">{{ auth.cargo || auth.rol || '' }}</div>
                  </div>
                </div>
                <div class="resp-rows">
                  <div v-for="fila in responsableFilas" :key="fila.label" class="resp-row">
                    <span class="resp-label">{{ fila.label }}</span>
                    <span class="resp-value">{{ fila.value || '—' }}</span>
                  </div>
                </div>
              </div>
              <EdanAviso texto="Los datos del responsable se toman del usuario autenticado y se guardan junto al envío." />
            </template>

            <!-- ═══════════ RESUMEN ═══════════ -->
            <template v-else-if="esResumen">
              <div class="resumen-titulo-block">
                <h2 class="resumen-titulo">Resumen y envío</h2>
                <p class="resumen-sub">Revise la información antes de enviar el formulario.</p>
              </div>
              <div v-for="sec in resumenSections" :key="sec.id" class="resumen-card" :style="{ borderLeftColor: sec.color }">
                <button type="button" class="resumen-head" @click="toggleResumen(sec.id)">
                  <span class="resumen-icon" :style="{ background: sec.color + '1A', color: sec.color }" v-html="ICONOS[sec.id === 'responsable' ? 'user' : sec.id]"></span>
                  <span class="resumen-num" :style="{ color: sec.color }">{{ sec.numero }}</span>
                  <span class="resumen-titulo-text">{{ sec.titulo }}</span>
                  <span class="ws-badge" :class="sec.completada ? 'is-done' : 'is-pending'">{{ sec.completada ? 'Sección completada' : 'Sección pendiente' }}</span>
                  <span class="resumen-chevrone">{{ resumenAbiertas.includes(sec.id) ? '—' : '+' }}</span>
                </button>
                <div v-if="resumenAbiertas.includes(sec.id)" class="resumen-body">
                  <div v-for="(l, li) in sec.lineas" :key="li" class="resumen-linea" v-html="l"></div>
                  <div v-if="!sec.lineas.length" class="resumen-vacio">Sin datos registrados.</div>
                </div>
              </div>
            </template>

          </div>
        </Transition>
      </div>

      <div v-else class="wizard-loading"><div class="loading-spinner"></div><span>Cargando formulario...</span></div>

      <div v-if="!loading && !esIntro" class="wizard-nav">
        <button type="button" class="btn btn-ghost" :disabled="currentStep === 0" @click="anterior">← Anterior</button>
        <span class="spacer"></span>
        <button v-if="currentKey !== 'resumen'" type="button" class="btn btn-primary" @click="siguiente">Siguiente →</button>
        <button v-else type="button" class="btn btn-success" :disabled="!formularioCompleto || saving" @click="abrirEnviar">Enviar formulario</button>
      </div>
    </div>

    <!-- ═══════════ MODAL EDITOR (1:N) ═══════════ -->
    <WizardModal
      :visible="editor.open"
      :titulo="editorTitulo"
      :submit-label="editor.esNuevo ? 'Agregar' : 'Guardar'"
      :submit-disabled="!editorValido"
      @close="cerrarEditor"
      @submit="commitEditor"
    >
      <!-- salud -->
      <template v-if="editor.tipo === 'salud'">
        <div class="fl-field"><label class="fl-label required">Localidad</label><input v-model="editor.item.comunidad" type="text" class="input" placeholder="Ej: Las Lomas" /></div>
        <div class="fl-field"><label class="fl-label required">Nombre del establecimiento</label><input v-model="editor.item.nombreEstablecimiento" type="text" class="input" /></div>
        <div class="fl-field"><label class="fl-label">Nivel de atención</label><WizardRadioGroup v-model="editor.item.nivelAtencion" :name="'nivel-' + editor.item.id_seccion" :options="NIVELES" /></div>
        <div class="fl-field">
          <label class="fl-label">Nivel de daño en la infraestructura</label>
          <WizardRadioGroup :model-value="editorMagnitud" :name="'dano-' + editor.item.id_seccion" :options="OPCIONES_MAGNITUD" @update:model-value="setEditorMagnitud" />
        </div>
        <label class="fl-check inner" :class="{ active: editor.item.personal }">
          <input type="checkbox" class="hidden-check" v-model="editor.item.personal" />
          <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
          <span class="fl-check-icon" v-html="ICONOS.salud"></span>
          <span class="fl-check-label">¿Existe personal de salud afectada?</span>
        </label>
        <template v-if="editor.item.personal">
          <div class="fl-grid fl-grid-2">
            <div class="fl-field"><label class="fl-label">N° Médicos afectados</label><input v-model.number="editor.item.medicosAfectados" type="number" min="0" class="input" /></div>
            <div class="fl-field"><label class="fl-label">N° Enfermeras afectadas</label><input v-model.number="editor.item.enfermerasAfectados" type="number" min="0" class="input" /></div>
          </div>
          <div class="fl-field"><label class="fl-label">N° Otros afectados</label><input v-model.number="editor.item.otrosAfectados" type="number" min="0" class="input" /></div>
        </template>
      </template>

      <!-- vía / puente -->
      <template v-else-if="editor.tipo === 'via'">
        <div class="fl-field"><label class="fl-label required">Tipo de daño</label><WizardRadioGroup v-model="editor.item.viaPuente" :name="'tp-' + editor.item.id_seccion" :options="OPCIONES_VIA" /></div>
        <div class="fl-field"><label class="fl-label required">Tramo</label><input v-model="editor.item.tramo" type="text" class="input" placeholder="Ej: Carretera a ..." /></div>
        <div class="fl-field"><label class="fl-label">Km de daño</label><input v-model.number="editor.item.kmDanio" type="number" min="0" step="0.01" class="input" placeholder="0" /></div>
        <div class="fl-field">
          <label class="fl-label">Nivel de daño</label>
          <WizardRadioGroup :model-value="editorMagnitud" :name="'dano-' + editor.item.id_seccion" :options="OPCIONES_MAGNITUD" @update:model-value="setEditorMagnitud" />
        </div>
        <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="editor.item.observaciones" class="input" rows="2"></textarea></div>
      </template>

      <!-- infraestructura pública -->
      <template v-else-if="editor.tipo === 'infra'">
        <div class="fl-field"><label class="fl-label required">Comunidad</label><input v-model="editor.item.comunidad" type="text" class="input" placeholder="Ej: Central" /></div>
        <div class="fl-field">
          <label class="fl-label required">Tipo de estructura</label>
          <WizardRadioGroup :model-value="editor.item.tipoEstructura" :name="'estr-' + editor.item.id_seccion" :options="tiposEstructuraOptions" @update:model-value="editor.item.tipoEstructura = $event" />
        </div>
        <div v-if="editor.item.tipoEstructura === 'Otros'" class="fl-field"><label class="fl-label required">Especifique</label><input v-model="editor.item.tipoOtros" type="text" class="input" placeholder="Tipo de estructura" /></div>
        <div class="fl-field">
          <label class="fl-label">Nivel de daño</label>
          <WizardRadioGroup :model-value="editorMagnitud" :name="'dano-' + editor.item.id_seccion" :options="OPCIONES_MAGNITUD" @update:model-value="setEditorMagnitud" />
        </div>
        <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="editor.item.observaciones" class="input" rows="2"></textarea></div>
      </template>

      <!-- unidad educativa -->
      <template v-else-if="editor.tipo === 'unidad'">
        <div class="fl-field"><label class="fl-label required">Nombre del establecimiento</label><input v-model="editor.item.nombreEstablecimiento" type="text" class="input" /></div>
        <div class="fl-field"><label class="fl-label required">Comunidad</label><input v-model="editor.item.comunidad" type="text" class="input" placeholder="Ej: Las Lomas" /></div>
        <div class="fl-checks">
          <label class="fl-check" :class="{ active: editor.item.suspensionClases }"><input type="checkbox" class="hidden-check" v-model="editor.item.suspensionClases" /><span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="fl-check-label">Suspensión de clases</span></label>
          <label class="fl-check" :class="{ active: editor.item.perdidaMaterial }"><input type="checkbox" class="hidden-check" v-model="editor.item.perdidaMaterial" /><span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="fl-check-label">Pérdida de material didáctico</span></label>
          <label class="fl-check" :class="{ active: editor.item.funcionaAlbergue }"><input type="checkbox" class="hidden-check" v-model="editor.item.funcionaAlbergue" /><span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="fl-check-label">Funciona como albergue</span></label>
        </div>
        <div class="fl-field">
          <label class="fl-label">Nivel de daño</label>
          <WizardRadioGroup :model-value="editorMagnitud" :name="'dano-' + editor.item.id_seccion" :options="OPCIONES_MAGNITUD" @update:model-value="setEditorMagnitud" />
        </div>
        <div class="fl-grid fl-grid-3">
          <div class="fl-field"><label class="fl-label">N° Estudiantes</label><input v-model.number="editor.item.estudiantes" type="number" min="0" class="input" /></div>
          <div class="fl-field"><label class="fl-label">N° Profesores</label><input v-model.number="editor.item.profesores" type="number" min="0" class="input" /></div>
          <div class="fl-field"><label class="fl-label">N° Administrativos</label><input v-model.number="editor.item.administrativos" type="number" min="0" class="input" /></div>
        </div>
        <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="editor.item.observaciones" class="input" rows="2"></textarea></div>
      </template>

      <!-- vivienda -->
      <template v-else-if="editor.tipo === 'vivienda'">
        <div class="fl-field"><label class="fl-label required">Comunidad</label><input v-model="editor.item.comunidad" type="text" class="input" placeholder="Ej: Las Lomas" /></div>
        <div class="fl-grid fl-grid-2">
          <div class="fl-field"><label class="fl-label">Viviendas con daño parcial</label><input v-model.number="editor.item.danoParcial" type="number" min="0" class="input" /></div>
          <div class="fl-field"><label class="fl-label">Viviendas con daño total</label><input v-model.number="editor.item.danoTotal" type="number" min="0" class="input" /></div>
        </div>
        <div class="fl-field"><label class="fl-label">Necesidades inmediatas</label><textarea v-model="editor.item.necesidadesInmediatas" class="input" rows="2"></textarea></div>
        <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="editor.item.observaciones" class="input" rows="2"></textarea></div>
      </template>

      <!-- cultivo -->
      <template v-else-if="editor.tipo === 'agro'">
        <div class="fl-field">
          <label class="fl-label required">Tipo de cultivo</label>
          <select class="input" :value="editor.item.idCultivo ?? ''" @change="onCultivoChange">
            <option value="" disabled>Seleccione un cultivo</option>
            <option v-for="c in cultivosTodos" :key="String(c.value)" :value="c.value">{{ c.label }}</option>
          </select>
        </div>
        <div class="fl-grid fl-grid-2">
          <div class="fl-field"><label class="fl-label">Hectáreas afectadas</label><input v-model.number="editor.item.hectareasAfectadas" type="number" min="0" step="0.01" class="input" /></div>
          <div class="fl-field"><label class="fl-label">Hectáreas perdidas</label><input v-model.number="editor.item.hectareasPerdidas" type="number" min="0" step="0.01" class="input" /></div>
        </div>
        <div class="fl-field"><label class="fl-label">Necesidades inmediatas</label><textarea v-model="editor.item.necesidadesInmediatas" class="input" rows="2"></textarea></div>
        <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="editor.item.observaciones" class="input" rows="2"></textarea></div>
      </template>

      <!-- pecuario -->
      <template v-else-if="editor.tipo === 'pecuario'">
        <div class="fl-field">
          <label class="fl-label required">Especie</label>
          <select class="input" :value="editor.item.idEspecie ?? ''" @change="onPecuarioChange">
            <option value="" disabled>Seleccione una especie</option>
            <option v-for="p in pecuarioTodas" :key="String(p.value)" :value="p.value">{{ p.label }}</option>
          </select>
        </div>
        <div class="fl-field"><label class="fl-label">Raza</label><input v-model="editor.item.raza" type="text" class="input" /></div>
        <div class="fl-grid fl-grid-2">
          <div class="fl-field"><label class="fl-label">Animales afectados</label><input v-model.number="editor.item.animalesAfectados" type="number" min="0" class="input" /></div>
          <div class="fl-field"><label class="fl-label">Animales muertos</label><input v-model.number="editor.item.animalesMuertos" type="number" min="0" class="input" /></div>
        </div>
        <div class="fl-field"><label class="fl-label">Necesidades inmediatas</label><textarea v-model="editor.item.necesidadesInmediatas" class="input" rows="2"></textarea></div>
      </template>

      <!-- infraestructura productiva -->
      <template v-else-if="editor.tipo === 'iprodu'">
        <div class="fl-field"><label class="fl-label required">Tipo</label><input v-model="editor.item.tipo" type="text" class="input" placeholder="Ej: Almacén, silo, galpón" /></div>
        <div class="fl-grid fl-grid-2">
          <div class="fl-field"><label class="fl-label">N° Daño parcial</label><input v-model.number="editor.item.danoParcial" type="number" min="0" class="input" /></div>
          <div class="fl-field"><label class="fl-label">N° Daño total</label><input v-model.number="editor.item.danoTotal" type="number" min="0" class="input" /></div>
        </div>
      </template>
    </WizardModal>

    <!-- ═══════════ MODAL CONFIRMACIÓN ═══════════ -->
    <div v-if="confirm.open" class="modal-overlay" @click.self="confirm.open = false">
      <div class="modal-card">
        <h3 class="modal-title">{{ confirm.titulo }}</h3>
        <p class="modal-mensaje">{{ confirm.mensaje }}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-outline" @click="confirm.open = false">Cancelar</button>
          <button
            type="button"
            class="btn btn-secondary"
            @click="salirSinGuardar"
          >Salir sin guardar</button>
          <button
            type="button"
            class="btn"
            :class="confirm.accion === 'eliminar' ? 'btn-danger' : 'btn-primary'"
            @click="confirmarModal"
          >{{ confirmText }}</button>
        </div>
      </div>
    </div>

    <Transition name="toast-fade">
      <div v-if="toast.visible" class="toast" :class="{ 'is-error': toast.error }">{{ toast.message }}</div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { useReportesStore } from '../stores/reportes'
import { edanV2Service } from '../api/edanV2'
import {
  construirDocumento,
  parseDocumento,
  generarUUID,
  hoyLocalISO,
  nuevaSeccion,
  seccionTieneDatos
} from '../utils/edanDocumento'
import WizardStepIndicator from '../components/wizard/WizardStepIndicator.vue'
import WizardSectionInstruction from '../components/wizard/WizardSectionInstruction.vue'
import WizardSectionHeader from '../components/wizard/WizardSectionHeader.vue'
import WizardRadioGroup from '../components/wizard/WizardRadioGroup.vue'
import WizardModal from '../components/wizard/WizardModal.vue'
import WizardFotoItem from '../components/wizard/WizardFotoItem.vue'
import EdanAviso from '../components/wizard/EdanAviso.vue'

/* ══════════════ ESTADO BASE ══════════════ */

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const reportesStore = useReportesStore()
const router = useRouter()
const route = useRoute()

const isEditing = computed(() => !!route.query.editar)
const today = hoyLocalISO()
const hours12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
const hour12 = ref('08')
const ampm = ref('AM')

const loading = ref(true)
const currentStep = ref(0)
const saveState = ref<'idle' | 'saving' | 'saved' | 'error'>('idle')
const lastSaveTime = ref<Date | null>(null)
const saving = ref(false)
const errorMsg = ref('')

const confirm = reactive<{ open: boolean; titulo: string; mensaje: string; accion: 'enviar' | 'salir' | 'eliminar' | null; tipo: string; index: number }>({
  open: false,
  titulo: '',
  mensaje: '',
  accion: null,
  tipo: '',
  index: -1
})
const toast = reactive<{ message: string; error: boolean; visible: boolean }>({
  message: '',
  error: false,
  visible: false
})
let toastTimer: ReturnType<typeof setTimeout> | undefined

function toastShow(message: string, error = false) {
  toast.message = message
  toast.error = error
  toast.visible = true
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.visible = false }, 4000)
}

/* ══════════════ ICONOS ══════════════ */

const S = (path: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`

const ICONOS: Record<string, string> = {
  users: S('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
  salud: S('<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'),
  infra: S('<path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/>'),
  servicios: S('<circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  educacion: S('<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>'),
  vivienda: S('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),
  agro: S('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'),
  proteccion: S('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  necesidades: S('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'),
  hospital: S('<path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M9 7h1M14 7h1M10 11h4M12 9v4"/>'),
  via: S('<path d="M2 21 4 3h16l2 18"/><path d="M6 16h12M7 12h10M8 8h8"/>'),
  pecuario: S('<path d="M8 11V7a4 4 0 0 1 8 0v4"/><path d="M2 13h20v2a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4z"/><path d="M8 9h.01M16 9h.01"/>'),
  appel: S('<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M3 22h18M10 7h4M10 11h4M10 15h4"/>'),
  user: S('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>')
}

const IMPACTOS = [
  { key: 'poblacion', label: 'En población', icon: ICONOS.users },
  { key: 'salud', label: 'En salud', icon: ICONOS.salud },
  { key: 'infraestructura', label: 'En infraestructuras', icon: ICONOS.infra },
  { key: 'servicios', label: 'En servicios básicos', icon: ICONOS.servicios },
  { key: 'educacion', label: 'En educación', icon: ICONOS.educacion },
  { key: 'vivienda', label: 'En viviendas', icon: ICONOS.vivienda },
  { key: 'agropecuario', label: 'En agropecuaria', icon: ICONOS.agro },
  { key: 'proteccion', label: 'Necesidades en protección', icon: ICONOS.proteccion },
  { key: 'necesidades', label: 'Necesidades humanitarias', icon: ICONOS.necesidades }
]

const PRIMERA_RESPUESTA = [
  { key: 'busqueda', label: 'Búsqueda y rescate', icon: S('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>') },
  { key: 'salvamento', label: 'Salvamento', icon: ICONOS.necesidades },
  { key: 'evacuacion', label: 'Evacuación', icon: S('<path d="M9 20H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8"/><polyline points="9 20 9 12 15 12 15 20"/><line x1="12" y1="4" x2="12" y2="12"/>') }
]

const NECESIDADES_HUMANITARIAS = [
  { key: 'alimentos', label: 'Alimentos', obs: 'obsAlimentos', icon: S('<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>') },
  { key: 'refugioVivienda', label: 'Refugio y vivienda', obs: 'obsRefugioVivienda', icon: ICONOS.vivienda },
  { key: 'ropaCama', label: 'Ropa de cama', obs: 'obsRopaCama', icon: S('<path d="M2 8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5H2Z"/><path d="M2 13h20v3a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/><path d="M7 6v3M12 6v3M17 6v3"/>') },
  { key: 'articulosHigiene', label: 'Artículos de higiene', obs: 'obsArticulosHigiene', icon: S('<path d="M5 2h14v2H5z"/><path d="M6 6l1 15a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-15"/><path d="M9 11h6M10 16h4"/>') },
  { key: 'articulosCocina', label: 'Artículos de cocina', obs: 'obsArticulosCocina', icon: S('<path d="M10 3v10a4 4 0 0 1-8 0V3"/><path d="M6 3v7"/><path d="M14 3v14c0 2 2 4 4 4s4-2 4-4V3"/>') },
  { key: 'prendasVestir', label: 'Prendas de vestir', obs: 'obsPrendasVestir', icon: S('<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>') },
  { key: 'herramientas', label: 'Herramientas', obs: 'obsHerramientas', icon: S('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>') },
  { key: 'almacenamientoAgua', label: 'Almacenamiento de agua', obs: 'obsAlmacenamientoAgua', icon: S('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>') },
  { key: 'banos', label: 'Baños', obs: 'obsBanos', icon: S('<path d="M7 13h10"/><path d="M5 17h14"/><path d="M10 3a2 2 0 1 1-2 3l2 3a4 4 0 1 0 4-6h-4z"/>') }
]

const RESPUESTA_ICON: Record<string, string> = { busqueda: PRIMERA_RESPUESTA[0].icon, salvamento: PRIMERA_RESPUESTA[1].icon, evacuacion: PRIMERA_RESPUESTA[2].icon }
PRIMERA_RESPUESTA.forEach((p) => { RESPUESTA_ICON[p.key] = p.icon })

const NIVELES = [
  { label: '1er Nivel', value: '1er Nivel' },
  { label: '2do Nivel', value: '2do Nivel' },
  { label: '3er Nivel', value: '3er Nivel' }
]
const OPCIONES_MAGNITUD = [
  { label: 'Daño parcial', value: 'parcial' },
  { label: 'Daño total', value: 'total' }
]
const OPCIONES_VIA = [
  { label: 'Vía', value: 'vía' },
  { label: 'Puente', value: 'puente' }
]
const OPCIONES_SINO = [
  { label: 'Sí', value: true },
  { label: 'No', value: false }
]
const TIPOS_ESTRUCTURA = ['Oficinas públicas', 'Mercados', 'Coliseo abierto', 'Coliseo cerrado', 'Estadio', 'Plaza', 'Parque', 'Cancha de futbol', 'Poli-deportivo']

const tiposEstructuraOptions = computed(() => [
  ...TIPOS_ESTRUCTURA.map((t) => ({ label: t, value: t })),
  { label: 'Otros', value: 'Otros' }
])

const SERVICIOS_DEF = ['energia_electrica', 'agua_potable', 'alcantarillado', 'gas_domiciliario', 'telecomunicaciones']
const SERVICIOS_INFO: Record<string, { etiqueta: string; icon: string }> = {
  energia_electrica: { etiqueta: 'Energía eléctrica', icon: S('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>') },
  agua_potable: { etiqueta: 'Agua potable', icon: S('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>') },
  alcantarillado: { etiqueta: 'Alcantarillado', icon: S('<path d="M2 6h20"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12"/><path d="M2 18h20"/>') },
  gas_domiciliario: { etiqueta: 'Gas domiciliario', icon: S('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>') },
  telecomunicaciones: { etiqueta: 'Telecomunicaciones', icon: S('<path d="M5 13a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 20 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>') }
}

/* ══════════════ FORM ══════════════ */

const form = reactive<any>({
  id_local: generarUUID(),
  id_edan_localidad: null,
  id_edan_localidad_estado: 1,
  id_usuario: auth.userId,
  id_tipo_evento: 0,
  idTipoLocalidad: 0,
  tipo_localidad: '',
  fecha_evento: today,
  fecha_llenado: today,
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
  impactoPoblacion: [] as any[],
  necesidadPrimeraRespuesta: { ...nuevaSeccion(), busqueda: false, salvamento: false, evacuacion: false, observaciones: '' },
  establecimientosSalud: [] as any[],
  necesidadSalud: { ...nuevaSeccion(), numeroPersonas: 0, botiquines: 0, otrasNecesidades: '', observaciones: '' },
  danosViales: [] as any[],
  danosInfraPublica: [] as any[],
  serviciosBasicos: [] as any[],
  unidadesEducativas: [] as any[],
  danosVivienda: [] as any[],
  danosAgricultura: [] as any[],
  danosPecuarios: [] as any[],
  infraProductiva: [] as any[],
  proteccion: { vulnerables: [] as any[] },
  necesidadHumanitaria: {
    ...nuevaSeccion(),
    alimentos: false, refugioVivienda: false, ropaCama: false, articulosHigiene: false,
    articulosCocina: false, prendasVestir: false, herramientas: false,
    almacenamientoAgua: false, banos: false,
    obsAlimentos: '', obsRefugioVivienda: '', obsRopaCama: '', obsArticulosHigiene: '',
    obsArticulosCocina: '', obsPrendasVestir: '', obsHerramientas: '',
    obsAlmacenamientoAgua: '', obsBanos: ''
  },
  responsable: { nombre: '', cargo: '', fono: '', correo: '' }
})

function crearItem(tipo: string): any {
  const base = {
    ...nuevaSeccion(),
    danoParcial: false,
    danoTotal: false,
    observaciones: '',
    coordenadaLat: null,
    coordenadaLon: null
  }
  switch (tipo) {
    case 'salud':
      return { ...base, nombreEstablecimiento: '', comunidad: form.localidad.nombre, nivelAtencion: null, personal: false, medicosAfectados: 0, enfermerasAfectados: 0, otrosAfectados: 0 }
    case 'via':
      return { ...base, viaPuente: null, tramo: '', kmDanio: 0 }
    case 'infra':
      return { ...base, comunidad: form.localidad.nombre, tipoEstructura: null, tipoOtros: '' }
    case 'unidad':
      return { ...base, nombreEstablecimiento: '', comunidad: form.localidad.nombre, suspensionClases: false, perdidaMaterial: false, funcionaAlbergue: false, estudiantes: 0, profesores: 0, administrativos: 0 }
    case 'vivienda':
      return { ...base, comunidad: form.localidad.nombre, danoParcial: 0, danoTotal: 0, necesidadesInmediatas: '' }
    case 'agro':
      return { ...base, idCultivo: null, tipoCultivo: '', hectareasAfectadas: 0, hectareasPerdidas: 0, necesidadesInmediatas: '' }
    case 'pecuario':
      return { ...base, idEspecie: null, especie: '', raza: '', animalesAfectados: 0, animalesMuertos: 0, necesidadesInmediatas: '' }
    case 'iprodu':
      return { ...base, tipo: '', danoParcial: 0, danoTotal: 0 }
    default:
      return { ...base }
  }
}

const totalFallecidos = computed(() => form.impactoPoblacion.reduce((sum: number, g: any) => sum + (g.fallecidos || 0), 0))
const totalHeridos = computed(() => form.impactoPoblacion.reduce((sum: number, g: any) => sum + (g.heridos || 0), 0))
const totalDesaparecidos = computed(() => form.impactoPoblacion.reduce((sum: number, g: any) => sum + (g.desaparecidos || 0), 0))

const horaEvento = computed(() => {
  let h = parseInt(hour12.value)
  if (ampm.value === 'PM' && h !== 12) h += 12
  if (ampm.value === 'AM' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:00`
})

const geoFilas = computed(() => [
  { label: 'Departamento', value: auth.departamentoNombre || '' },
  { label: 'Provincia', value: auth.provinciaNombre || '' },
  { label: 'Municipio', value: auth.municipioNombre || '' }
])

const responsableFilas = computed(() => [
  { label: 'Nombre', value: auth.nombre || '' },
  { label: 'Cargo', value: auth.cargo || auth.rol || '' },
  { label: 'Teléfono', value: auth.celular || '' },
  { label: 'Carnet', value: auth.carnet || '' },
  { label: 'Correo', value: auth.correo || '' },
  { label: 'Departamento', value: auth.departamentoNombre || '' },
  { label: 'Provincia', value: auth.provinciaNombre || '' },
  { label: 'Municipio', value: auth.municipioNombre || '' }
])

/* ══════════════ SINCRONIZACIÓN DE CATÁLOGOS ══════════════ */

function syncGruposEtarios() {
  const cat = catalogos.gruposEtarios
  if (!cat.length) return
  const rows = form.impactoPoblacion
  const nuevo: any[] = []
  for (const c of cat) {
    const hit = rows.find((r: any) => r.id_grupo_etario === c.id_grupo_etario || (r.grupoEtario && r.grupoEtario === c.nombre))
    nuevo.push(hit
      ? { ...hit, id_grupo_etario: c.id_grupo_etario, grupoEtario: c.nombre }
      : { ...nuevaSeccion(), id_grupo_etario: c.id_grupo_etario, grupoEtario: c.nombre, marcado: false, fallecidos: 0, heridos: 0, desaparecidos: 0, observaciones: '' })
  }
  for (const r of rows) {
    if (!nuevo.some((n) => n.id_grupo_etario === r.id_grupo_etario)) nuevo.push(r)
  }
  form.impactoPoblacion = nuevo
}

function syncVulnerables() {
  const cat = catalogos.gruposVulnerables
  if (!cat.length) return
  const rows = form.proteccion.vulnerables
  const nuevo: any[] = []
  for (const c of cat) {
    const hit = rows.find((r: any) => r.idGrupoVulnerableCatalogo === c.id_grupo_vulnerable || (r.nombre && r.nombre === c.nombre))
    nuevo.push(hit
      ? { ...hit, idGrupoVulnerableCatalogo: c.id_grupo_vulnerable, nombre: c.nombre }
      : { ...nuevaSeccion(), idGrupoVulnerableCatalogo: c.id_grupo_vulnerable, nombre: c.nombre, mujeres: 0, hombres: 0, apoyoPsicologico: null, reposicionDocumentos: null, observaciones: '' })
  }
  for (const r of rows) {
    if (!nuevo.some((n) => n.idGrupoVulnerableCatalogo === r.idGrupoVulnerableCatalogo)) nuevo.push(r)
  }
  form.proteccion.vulnerables = nuevo
}

function asegurarServicios() {
  if (form.localidad.impactos.servicios && !form.serviciosBasicos.length) {
    form.serviciosBasicos = SERVICIOS_DEF.map((t) => ({
      ...nuevaSeccion(),
      tipo: t,
      afectado: false,
      danoParcial: false,
      danoTotal: false,
      necesidadesInmediatas: '',
      observaciones: '',
      coordenadaLat: null,
      coordenadaLon: null
    }))
  }
}

function onToggleImpacto(key: string, value: boolean) {
  form.localidad.impactos[key] = value
  if (key === 'servicios' && value) asegurarServicios()
  if (key === 'poblacion' && value) {
    form.localidad.impactos.proteccion = true
    syncGruposEtarios()
    syncVulnerables()
  } else if (key === 'proteccion' && value) {
    form.localidad.impactos.poblacion = true
    syncGruposEtarios()
    syncVulnerables()
  } else if ((key === 'poblacion' || key === 'proteccion') && !value) {
    form.localidad.impactos.proteccion = false
    form.localidad.impactos.poblacion = false
  }
}

/* ══════════════ SERVICIOS ══════════════ */

function servicioEtiqueta(tipo: string): string {
  return SERVICIOS_INFO[tipo]?.etiqueta || tipo
}
function servicioIcon(tipo: string): string {
  return SERVICIOS_INFO[tipo]?.icon || ICONOS.servicios
}
function magnitudServicio(s: any): string | null {
  if (s.danoParcial) return 'parcial'
  if (s.danoTotal) return 'total'
  return null
}
function setMagnitudServicio(s: any, v: any) {
  s.danoParcial = v === 'parcial'
  s.danoTotal = v === 'total'
}
function onToggleServicio(s: any, v: boolean) {
  s.afectado = v
  if (!v) {
    s.danoParcial = false
    s.danoTotal = false
    s.necesidadesInmediatas = ''
    s.observaciones = ''
  }
}

/* ══════════════ EDITOR (MODAL 1:N) ══════════════ */

const editor = reactive<any>({ open: false, tipo: '', index: -1, item: null, esNuevo: false })

const EDITOR_TITULOS: Record<string, string> = {
  salud: 'Establecimiento de salud',
  via: 'Vía o puente',
  infra: 'Infraestructura pública',
  unidad: 'Unidad educativa',
  vivienda: 'Vivienda afectada',
  agro: 'Cultivo afectado',
  pecuario: 'Especie pecuaria afectada',
  iprodu: 'Infraestructura productiva'
}

const editorTitulo = computed(() => EDITOR_TITULOS[editor.tipo] || 'Agregar')

function editorArray(): any[] {
  const map: Record<string, () => any[]> = {
    salud: () => form.establecimientosSalud,
    via: () => form.danosViales,
    infra: () => form.danosInfraPublica,
    unidad: () => form.unidadesEducativas,
    vivienda: () => form.danosVivienda,
    agro: () => form.danosAgricultura,
    pecuario: () => form.danosPecuarios,
    iprodu: () => form.infraProductiva
  }
  return map[editor.tipo]()
}

function abrirEditor(tipo: string, index: number) {
  const item = index < 0 ? crearItem(tipo) : JSON.parse(JSON.stringify(editorArray()[index]))
  editor.tipo = tipo
  editor.index = index
  editor.esNuevo = index < 0
  editor.item = item
  editor.open = true
}

function cerrarEditor() {
  editor.open = false
  editor.item = null
}

const editorMagnitud = computed(() => {
  if (!editor.item) return null
  return editor.item.danoParcial ? 'parcial' : editor.item.danoTotal ? 'total' : null
})

function setEditorMagnitud(v: any) {
  editor.item.danoParcial = v === 'parcial'
  editor.item.danoTotal = v === 'total'
}

const editorValido = computed(() => {
  const it = editor.item
  if (!it) return false
  switch (editor.tipo) {
    case 'salud': return !!(it.nombreEstablecimiento?.trim())
    case 'via': return !!it.viaPuente || !!it.tramo?.trim()
    case 'infra': return !!(it.tipoEstructura?.trim())
    case 'unidad': return !!(it.nombreEstablecimiento?.trim())
    case 'vivienda': return !!(it.comunidad?.trim())
    case 'agro': return it.idCultivo != null
    case 'pecuario': return it.idEspecie != null
    case 'iprodu': return !!(it.tipo?.trim())
    default: return false
  }
})

function commitEditor() {
  const arr = editorArray()
  const item = { ...editor.item }
  if (editor.tipo === 'infra' && item.tipoEstructura === 'Otros') {
    item.tipoEstructura = (editor.item.tipoOtros || '').trim() || 'Otros'
  }
  if (editor.tipo === 'agro') {
    const c = catalogos.cultivos.find((x: any) => x.id_cultivo === item.idCultivo)
    item.tipoCultivo = c?.nombre || item.tipoCultivo || ''
  }
  if (editor.tipo === 'pecuario') {
    const p = catalogos.pecuario.find((x: any) => x.id_pecuario_grupo === item.idEspecie)
    item.especie = p?.nombre || item.especie || ''
  }
  delete item.personal
  delete item.tipoOtros
  if (editor.esNuevo) arr.push(item)
  else arr[editor.index] = item
  cerrarEditor()
}

function pedirEliminar(tipo: string, index: number) {
  confirm.tipo = tipo
  confirm.index = index
  confirm.accion = 'eliminar'
  const detalle = editorArray()[index]
  const nombre = detalle?.nombreEstablecimiento || detalle?.comunidad || detalle?.tramo || detalle?.tipoEstructura || detalle?.tipoCultivo || detalle?.especie || detalle?.tipo || 'el registro'
  confirm.titulo = '¿Eliminar registro?'
  confirm.mensaje = `Se eliminará ${nombre}.`
  confirm.open = true
}

/* ══════════════ CATÁLOGOS AGROPECUARIOS ══════════════ */

const cultivosTodos = computed(() =>
  catalogos.cultivos.map((c) => ({ label: c.nombre, value: c.id_cultivo }))
)
const pecuarioTodas = computed(() =>
  catalogos.pecuario.map((p) => ({ label: p.nombre, value: p.id_pecuario_grupo }))
)
function onCultivoChange(e: Event) {
  onCultivoSelect((e.target as HTMLSelectElement).value)
}
function onCultivoSelect(id: any) {
  const num = id === '' || id == null ? null : Number(id)
  editor.item.idCultivo = num
  const c = catalogos.cultivos.find((x: any) => x.id_cultivo === num)
  editor.item.tipoCultivo = c?.nombre || ''
}
function onPecuarioChange(e: Event) {
  onPecuarioSelect((e.target as HTMLSelectElement).value)
}
function onPecuarioSelect(id: any) {
  const num = id === '' || id == null ? null : Number(id)
  editor.item.idEspecie = num
  const p = catalogos.pecuario.find((x: any) => x.id_pecuario_grupo === num)
  editor.item.especie = p?.nombre || ''
}

/* ══════════════ SUBTÍTULOS DE TARJETAS ══════════════ */

function cardSubSalud(s: any): string {
  return [s.comunidad, s.nivelAtencion, s.danoParcial ? 'Daño parcial' : '', s.danoTotal ? 'Daño total' : ''].filter(Boolean).join(' · ') || '—'
}
function cardSubVia(d: any): string {
  return [d.viaPuente, d.tramo, d.kmDanio ? `${d.kmDanio} km` : '', d.danoParcial ? 'Daño parcial' : '', d.danoTotal ? 'Daño total' : ''].filter(Boolean).join(' · ') || '—'
}
function cardSubInfra(d: any): string {
  return [d.comunidad, d.danoParcial ? 'Daño parcial' : '', d.danoTotal ? 'Daño total' : ''].filter(Boolean).join(' · ') || '—'
}
function cardSubUnidad(u: any): string {
  const flags = [u.suspensionClases ? 'Suspensión de clases' : '', u.perdidaMaterial ? 'Pérdida de material' : '', u.funcionaAlbergue ? 'Albergue' : ''].filter(Boolean)
  return [u.comunidad, ...flags, u.danoParcial ? 'Daño parcial' : '', u.danoTotal ? 'Daño total' : ''].filter(Boolean).join(' · ') || '—'
}
function cardSubVivienda(v: any): string {
  const partes: string[] = []
  if ((v.danoParcial || 0) > 0) partes.push(`${v.danoParcial} daño parcial`)
  if ((v.danoTotal || 0) > 0) partes.push(`${v.danoTotal} daño total`)
  return partes.join(' · ') || '—'
}
function cardSubAgro(a: any): string {
  return [(a.hectareasAfectadas || 0) > 0 ? `${a.hectareasAfectadas} ha afectadas` : '', (a.hectareasPerdidas || 0) > 0 ? `${a.hectareasPerdidas} ha perdidas` : ''].filter(Boolean).join(' · ') || '—'
}
function cardSubPecuario(p: any): string {
  return [p.raza, (p.animalesAfectados || 0) > 0 ? `${p.animalesAfectados} afectados` : '', (p.animalesMuertos || 0) > 0 ? `${p.animalesMuertos} muertos` : ''].filter(Boolean).join(' · ') || '—'
}
function cardSubIprodu(i: any): string {
  const partes: string[] = []
  if ((i.danoParcial || 0) > 0) partes.push(`${i.danoParcial} daño parcial`)
  if ((i.danoTotal || 0) > 0) partes.push(`${i.danoTotal} daño total`)
  return partes.join(' · ') || '—'
}

function esGrupoSoloMujeres(nombre: string): boolean {
  const n = (nombre || '').toLowerCase()
  return n.includes('mujeres') || n.includes('embarazada')
}

/* ══════════════ PASOS ══════════════ */

const steps = computed<Array<{ id: string; numero: string; titulo: string }>>(() => {
  const imp = form.localidad.impactos
  const list: Array<{ id: string; numero: string; titulo: string }> = [
    { id: 'intro', numero: '', titulo: 'Introducción' },
    { id: 'datos', numero: '01', titulo: 'Datos generales' },
    { id: 'poblacion', numero: '02', titulo: 'Población damnificada y afectada' }
  ]
  if (imp.poblacion) list.push({ id: 'impacto-poblacion', numero: '03', titulo: 'Impacto en la población' })
  if (imp.salud) list.push({ id: 'salud', numero: '04', titulo: 'Impacto en la salud' })
  if (imp.infraestructura) list.push({ id: 'infraestructura', numero: '05', titulo: 'Impacto en infraestructuras' })
  if (imp.servicios) list.push({ id: 'servicios', numero: '06', titulo: 'Impacto en servicios básicos' })
  if (imp.educacion) list.push({ id: 'educacion', numero: '07', titulo: 'Impacto en educación' })
  if (imp.vivienda) list.push({ id: 'vivienda', numero: '08', titulo: 'Impacto en viviendas' })
  if (imp.agropecuario) list.push({ id: 'agropecuario', numero: '09', titulo: 'Impacto agropecuario' })
  if (imp.proteccion) list.push({ id: 'proteccion', numero: '10', titulo: 'Necesidades de protección' })
  if (imp.necesidades) list.push({ id: 'necesidades', numero: '11', titulo: 'Necesidades humanitarias' })
  list.push({ id: 'responsable', numero: '13', titulo: 'Responsable del formulario' })
  list.push({ id: 'resumen', numero: '', titulo: 'Resumen y envío' })
  return list
})

const currentKey = computed(() => steps.value[currentStep.value]?.id || 'intro')
const esIntro = computed(() => currentKey.value === 'intro')
const esResumen = computed(() => currentKey.value === 'resumen')
const stepTitulos = computed(() => steps.value.map((s) => s.titulo))
const stepCompletada = computed(() => steps.value.map((s) => esCompleta(s.id)))

const ICONO_PASO: Record<string, string> = {
  intro: S('<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>'),
  datos: S('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>'),
  poblacion: ICONOS.users,
  'impacto-poblacion': ICONOS.users,
  salud: ICONOS.salud,
  infraestructura: ICONOS.infra,
  servicios: ICONOS.servicios,
  educacion: ICONOS.educacion,
  vivienda: ICONOS.vivienda,
  agropecuario: ICONOS.agro,
  proteccion: ICONOS.proteccion,
  necesidades: ICONOS.necesidades,
  responsable: ICONOS.user,
  resumen: S('<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>')
}

const stepIconos = computed(() => steps.value.map((s) => ICONO_PASO[s.id] || ''))

const formularioCompleto = computed(() =>
  steps.value.every((s) => s.id === 'intro' || s.id === 'resumen' || esCompleta(s.id))
)

function esCompleta(id: string): boolean {
  switch (id) {
    case 'datos':
      return !!(form.localidad.nombre.trim()) && form.idTipoLocalidad > 0
    case 'poblacion':
      return form.totalPoblacionAfectada > 0 || form.totalFamiliasAfectadas > 0 || form.totalFamiliasDamnificadas > 0
    case 'impacto-poblacion':
      return seccionTieneDatos(form, 'impacto_poblacion') || seccionTieneDatos(form, 'primera_respuesta')
    case 'salud':
      return seccionTieneDatos(form, 'salud_establecimientos') || seccionTieneDatos(form, 'necesidad_salud')
    case 'infraestructura':
      return seccionTieneDatos(form, 'danos_viales') || seccionTieneDatos(form, 'danos_infra_publica')
    case 'servicios':
      return seccionTieneDatos(form, 'servicios_basicos')
    case 'educacion':
      return seccionTieneDatos(form, 'unidades_educativas')
    case 'vivienda':
      return seccionTieneDatos(form, 'danos_vivienda')
    case 'agropecuario':
      return seccionTieneDatos(form, 'danos_agricultura') || seccionTieneDatos(form, 'danos_pecuarios') || seccionTieneDatos(form, 'infra_productiva')
    case 'proteccion':
      return (form.proteccion?.vulnerables || []).some((g: any) =>
        (g.mujeres || 0) > 0 || (g.hombres || 0) > 0 ||
        g.apoyoPsicologico === true || g.reposicionDocumentos === true ||
        !!(g.observaciones?.trim()))
    case 'necesidades':
      return seccionTieneDatos(form, 'necesidad_humanitaria')
    case 'responsable':
      return true
    default:
      return false
  }
}

function irA(i: number) {
  if (i < 0 || i >= steps.value.length) return
  currentStep.value = i
}
function siguiente() {
  irA(currentStep.value + 1)
}
function anterior() {
  irA(currentStep.value - 1)
}

watch(
  () => steps.value.length,
  (len) => {
    if (currentStep.value >= len) currentStep.value = len - 1
  }
)

/* ══════════════ RESUMEN ══════════════ */

const resumenAbiertas = ref<string[]>(['datos', 'poblacion', 'impacto-poblacion', 'salud', 'infraestructura', 'servicios', 'educacion', 'vivienda', 'agropecuario', 'proteccion', 'necesidades', 'responsable'])

function toggleResumen(id: string) {
  if (resumenAbiertas.value.includes(id)) resumenAbiertas.value = resumenAbiertas.value.filter((x) => x !== id)
  else resumenAbiertas.value = [...resumenAbiertas.value, id]
}

const RESUMEN_COLORS: Record<string, string> = {
  datos: '#0D47A1', poblacion: '#6D4C41', 'impacto-poblacion': '#2563EB', salud: '#C0392B',
  infraestructura: '#7F1D1D', servicios: '#0E7490', educacion: '#7C3AED', vivienda: '#B45309',
  agropecuario: '#15803D', proteccion: '#9D174D', necesidades: '#4338CA', responsable: '#334155'
}

function numeroConPunto(n: number | null | undefined): string {
  const v = Number(n || 0)
  return v.toLocaleString('es-BO')
}

const resumenSections = computed(() => {
  const imp = form.localidad.impactos
  const secs: Array<{ id: string; numero: string; titulo: string; color: string; completada: boolean; lineas: string[] }> = []
  const push = (id: string, numero: string, titulo: string, lineas: string[]) => {
    secs.push({ id, numero, titulo, color: RESUMEN_COLORS[id] || '#334155', completada: esCompleta(id), lineas: lineas.filter(Boolean) })
  }

  const tipoEvento = catalogos.getTipoEventoNombre(form.id_tipo_evento) || form.tipo_localidad || ''
  const tipoLocalidad = catalogos.tiposLocalidad.find((t) => t.id_tipo_localidad === form.idTipoLocalidad)?.nombre || ''

  push('datos', '01', 'Datos generales', [
    resumenLinea('Localidad', form.localidad.nombre),
    resumenLinea('Tipo de localidad', tipoLocalidad),
    resumenLinea('Tipo de evento', tipoEvento),
    resumenLinea('Fecha del evento', form.fecha_evento),
    resumenLinea('Hora del evento', horaEvento.value),
    resumenLinea('Ubicación', [auth.departamentoNombre, auth.provinciaNombre, auth.municipioNombre].filter(Boolean).join(' - '))
  ])
  push('poblacion', '02', 'Población damnificada y afectada', [
    resumenLinea('Familias damnificadas', numeroConPunto(form.totalFamiliasDamnificadas)),
    resumenLinea('Familias afectadas', numeroConPunto(form.totalFamiliasAfectadas)),
    resumenLinea('Población total afectada', numeroConPunto(form.totalPoblacionAfectada))
  ])
  if (imp.poblacion) {
    const lineas = [
      resumenLinea('Fallecidos', numeroConPunto(totalFallecidos.value)),
      resumenLinea('Heridos', numeroConPunto(totalHeridos.value)),
      resumenLinea('Desaparecidos', numeroConPunto(totalDesaparecidos.value)),
      resumenLinea('Primera respuesta', [
        form.necesidadPrimeraRespuesta.busqueda ? 'Búsqueda y rescate' : '',
        form.necesidadPrimeraRespuesta.salvamento ? 'Salvamento' : '',
        form.necesidadPrimeraRespuesta.evacuacion ? 'Evacuación' : ''
      ].filter(Boolean).join(', '))
    ]
    for (const g of form.impactoPoblacion) {
      if (g.marcado) {
        lineas.push(`<strong>${escapeHtml(g.grupoEtario)}</strong>: fallecidos ${(g.fallecidos || 0)}, heridos ${(g.heridos || 0)}, desaparecidos ${(g.desaparecidos || 0)}`)
      }
    }
    push('impacto-poblacion', '03', 'Impacto en la población', lineas)
  }
  if (imp.salud) {
    const lineas: string[] = []
    for (const s of form.establecimientosSalud) {
      if (s.nombreEstablecimiento) lineas.push(`<strong>${escapeHtml(s.nombreEstablecimiento)}</strong>${s.comunidad ? ` · ${escapeHtml(s.comunidad)}` : ''}${s.danoParcial ? ' · daño parcial' : ''}${s.danoTotal ? ' · daño total' : ''}`)
    }
    lineas.push(resumenLinea('Personas que requieren atención', numeroConPunto(form.necesidadSalud.numeroPersonas)))
    push('salud', '04', 'Impacto en la salud', lineas)
  }
  if (imp.infraestructura) {
    const lineas: string[] = []
    for (const d of form.danosViales) {
      if (d.viaPuente || d.tramo) lineas.push(`<strong>${escapeHtml(d.viaPuente || 'Vía')}</strong>${d.tramo ? ` · ${escapeHtml(d.tramo)}` : ''}${d.danoParcial ? ' · daño parcial' : ''}${d.danoTotal ? ' · daño total' : ''}`)
    }
    lineas.push(`Infraestructura pública: ${form.danosInfraPublica.filter((d: any) => d.tipoEstructura || d.comunidad).length} registro(s)`)
    push('infraestructura', '05', 'Impacto en infraestructuras', lineas)
  }
  if (imp.servicios) {
    const afectados = form.serviciosBasicos.filter((s: any) => s.afectado).map((s: any) => servicioEtiqueta(s.tipo))
    push('servicios', '06', 'Servicios básicos', [
      resumenLinea('Servicios afectados', afectados.join(', ')),
      ...form.serviciosBasicos
        .filter((s: any) => s.afectado)
        .map((s: any) => `<strong>${escapeHtml(servicioEtiqueta(s.tipo))}</strong>${s.danoParcial ? ' · daño parcial' : ''}${s.danoTotal ? ' · daño total' : ''}`)
    ])
  }
  if (imp.educacion) {
    const lineas: string[] = []
    for (const u of form.unidadesEducativas) {
      if (u.nombreEstablecimiento) lineas.push(`<strong>${escapeHtml(u.nombreEstablecimiento)}</strong>${u.comunidad ? ` · ${escapeHtml(u.comunidad)}` : ''}${u.suspensionClases ? ' · suspensión de clases' : ''}${u.danoParcial ? ' · daño parcial' : ''}${u.danoTotal ? ' · daño total' : ''}`)
    }
    push('educacion', '07', 'Impacto en educación', lineas)
  }
  if (imp.vivienda) {
    const parcial = form.danosVivienda.reduce((s: number, v: any) => s + (v.danoParcial || 0), 0)
    const total = form.danosVivienda.reduce((s: number, v: any) => s + (v.danoTotal || 0), 0)
    push('vivienda', '08', 'Impacto en viviendas', [
      resumenLinea('Viviendas con daño parcial', numeroConPunto(parcial)),
      resumenLinea('Viviendas con daño total', numeroConPunto(total)),
      resumenLinea('Comunidades registradas', `${form.danosVivienda.filter((v: any) => v.comunidad).length}`)
    ])
  }
  if (imp.agropecuario) {
    const lineas: string[] = []
    for (const a of form.danosAgricultura) {
      if (a.tipoCultivo) lineas.push(`<strong>${escapeHtml(a.tipoCultivo)}</strong>${(a.hectareasAfectadas || 0) > 0 ? ` · ${a.hectareasAfectadas} ha afectadas` : ''}${(a.hectareasPerdidas || 0) > 0 ? ` · ${a.hectareasPerdidas} ha perdidas` : ''}`)
    }
    for (const p of form.danosPecuarios) {
      if (p.especie) lineas.push(`<strong>${escapeHtml(p.especie)}</strong>${p.raza ? ` · ${escapeHtml(p.raza)}` : ''}${(p.animalesAfectados || 0) > 0 ? ` · ${p.animalesAfectados} afectados` : ''}${(p.animalesMuertos || 0) > 0 ? ` · ${p.animalesMuertos} muertos` : ''}`)
    }
    const iprod = form.infraProductiva.reduce((s: number, i: any) => s + (i.danoParcial || 0) + (i.danoTotal || 0), 0)
    if (iprod > 0) lineas.push(`Infraestructura productiva: ${iprod} afectada(s)`)
    push('agropecuario', '09', 'Impacto agropecuario', lineas)
  }
  if (imp.proteccion) {
    const lineas: string[] = []
    let totalM = 0
    let totalH = 0
    for (const v of form.proteccion.vulnerables) {
      if ((v.mujeres || 0) > 0 || (v.hombres || 0) > 0 || v.apoyoPsicologico === true || v.reposicionDocumentos === true) {
        const partes = [
          (v.mujeres || 0) > 0 ? `${v.mujeres} mujeres` : '',
          (v.hombres || 0) > 0 ? `${v.hombres} hombres` : '',
          v.apoyoPsicologico === true ? 'apoyo psicológico' : '',
          v.reposicionDocumentos === true ? 'reposición de documentos' : ''
        ].filter(Boolean)
        lineas.push(`<strong>${escapeHtml(v.nombre)}</strong>${partes.length ? ` · ${partes.join(', ')}` : ''}`)
        totalM += v.mujeres || 0
        totalH += v.hombres || 0
      }
    }
    lineas.unshift(resumenLinea('Total población vulnerable', numeroConPunto(totalM + totalH)))
    push('proteccion', '10', 'Necesidades de protección', lineas)
  }
  if (imp.necesidades) {
    const marcadas = NECESIDADES_HUMANITARIAS.filter((n) => form.necesidadHumanitaria[n.key]).map((n) => n.label)
    push('necesidades', '11', 'Necesidades humanitarias', [
      resumenLinea('Necesidades', marcadas.join(', ')),
      ...NECESIDADES_HUMANITARIAS
        .filter((n) => form.necesidadHumanitaria[n.obs]?.trim())
        .map((n) => `${escapeHtml(n.label)}: ${escapeHtml(form.necesidadHumanitaria[n.obs])}`)
    ])
  }
  push('responsable', '13', 'Responsable del formulario', [
    resumenLinea('Nombre', auth.nombre),
    resumenLinea('Cargo', auth.cargo || auth.rol),
    resumenLinea('Teléfono', auth.celular),
    resumenLinea('Correo', auth.correo)
  ])
  return secs
})

function resumenLinea(label: string, value: any): string {
  const v = value ?? ''
  return v ? `<strong>${escapeHtml(label)}:</strong> ${escapeHtml(String(v))}` : ''
}

function escapeHtml(s: any): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/* ══════════════ GUARDADO ══════════════ */

function ctx() {
  return {
    idUsuario: auth.userId,
    idDepartamento: auth.idDepartamento,
    idProvincia: auth.idProvincia,
    idMunicipio: auth.idMunicipio,
    horaEvento: horaEvento.value,
    tipoLocalidadNombre: tipoLocalidadNombre.value
  }
}

const tipoLocalidadNombre = computed(() =>
  catalogos.tiposLocalidad.find((t) => t.id_tipo_localidad === form.idTipoLocalidad)?.nombre || ''
)

function formTieneDatos(): boolean {
  if (form.localidad.nombre.trim()) return true
  if (Object.values(form.localidad.impactos).some(Boolean)) return true
  if (form.totalPoblacionAfectada || form.totalFamiliasAfectadas || form.totalFamiliasDamnificadas) return true
  const secciones = [
    'impacto_poblacion', 'primera_respuesta', 'salud_establecimientos', 'necesidad_salud',
    'danos_viales', 'danos_infra_publica', 'servicios_basicos', 'unidades_educativas',
    'danos_vivienda', 'danos_agricultura', 'danos_pecuarios', 'infra_productiva',
    'necesidad_humanitaria'
  ]
  if (secciones.some((k) => seccionTieneDatos(form, k))) return true
  return (form.proteccion?.vulnerables || []).some((g: any) =>
    (g.mujeres || 0) > 0 || (g.hombres || 0) > 0 || g.apoyoPsicologico === true || g.reposicionDocumentos === true)
}

async function guardarDraft(estadoOverride?: number): Promise<boolean> {
  if (saving.value) return false
  saving.value = true
  saveState.value = 'saving'
  if (estadoOverride !== undefined) form.id_edan_localidad_estado = estadoOverride
  try {
    const doc = construirDocumento(form, ctx())
    const res = await edanV2Service.crearDocumento(doc)
    const id = Number(res?.id_edan_localidad ?? res?.idEdanLocalidad ?? form.id_edan_localidad)
    if (id) form.id_edan_localidad = id
    saveState.value = 'saved'
    lastSaveTime.value = new Date()
    errorMsg.value = ''
    return true
  } catch (e: any) {
    saveState.value = 'error'
    errorMsg.value = e?.response?.data?.detail || e?.message || 'Error al guardar'
    return false
  } finally {
    saving.value = false
  }
}

async function guardarBorrador() {
  const ok = await guardarDraft()
  toastShow(ok ? 'Borrador guardado' : 'Error al guardar el borrador. Intente nuevamente.', !ok)
}

async function salirPagina() {
  if (formTieneDatos()) {
    const ok = await guardarDraft()
    if (!ok) {
      toastShow('No se pudo guardar el borrador. Verifique su conexión.', true)
      return
    }
  }
  await router.push({ name: 'edanlocal-historial' })
}

function onCancelar() {
  if (formTieneDatos()) {
    confirm.titulo = 'Salir del formulario'
    confirm.mensaje = 'Tiene cambios sin guardar. ¿Desea salir?'
  } else {
    confirm.titulo = 'Salir del formulario'
    confirm.mensaje = 'No hay datos guardados. Salir sin guardar?'
  }
  confirm.accion = 'salir'
  confirm.open = true
}

function salirSinGuardar() {
  confirm.open = false
  void router.push({ name: 'edanlocal-historial' })
}

function abrirEnviar() {
  confirm.titulo = 'Confirmar envío'
  confirm.mensaje = 'La información será revisada para análisis. Corresponde hacer el documento legal del EDAN municipal por parte del UGR. Es información con declaración jurada.'
  confirm.accion = 'enviar'
  confirm.open = true
}

const confirmText = computed(() => {
  if (confirm.accion === 'eliminar') return 'Eliminar'
  if (confirm.accion === 'salir') return 'Guardar y salir'
  if (confirm.accion === 'enviar') return 'Enviar'
  return 'Aceptar'
})

async function confirmarModal() {
  const accion = confirm.accion
  confirm.open = false
  if (accion === 'eliminar') {
    editorArray().splice(confirm.index, 1)
  } else if (accion === 'salir') {
    await salirPagina()
  } else if (accion === 'enviar') {
    await enviarFormulario()
  }
}

async function enviarFormulario() {
  const ok = await guardarDraft(2)
  if (!ok) {
    toastShow('Error al enviar. Intente nuevamente.', true)
    return
  }
  toastShow('Formulario enviado a UGR')
  try {
    await reportesStore.loadReportes()
  } catch {
    /* el historial se refrescará al entrar */
  }
  await router.push({ name: 'edanlocal-historial' })
}

/* ══════════════ CARGA / EDICIÓN ══════════════ */

function applyParsedForm(parsed: any, idEdanLocalidad: number | null) {
  Object.assign(form, parsed)
  if (idEdanLocalidad) form.id_edan_localidad = idEdanLocalidad
  form.id_usuario = auth.userId
  form.fecha_llenado = parsed.fecha_llenado || hoyLocalISO()
  if (parsed.hora_evento) {
    const [hh] = String(parsed.hora_evento).split(':')
    const h = parseInt(hh, 10)
    hour12.value = String(((h % 12) || 12)).padStart(2, '0')
    ampm.value = h >= 12 ? 'PM' : 'AM'
  }
  syncGruposEtarios()
  syncVulnerables()
  asegurarServicios()
}

watch(
  () => form.necesidadSalud.numeroPersonas,
  (n) => {
    form.necesidadSalud.botiquines = Number(n || 0) > 0 ? 1 : 0
  }
)

watch(() => catalogos.gruposEtarios.length, () => {
  if (form.impactoPoblacion.length) syncGruposEtarios()
  else if (form.localidad.impactos.poblacion || form.localidad.impactos.proteccion) syncGruposEtarios()
})
watch(() => catalogos.gruposVulnerables.length, () => {
  if (form.localidad.impactos.poblacion || form.localidad.impactos.proteccion || form.proteccion.vulnerables.length) syncVulnerables()
})

onMounted(async () => {
  catalogos.fetchCatalogs()
  await Promise.all([
    catalogos.fetchTiposLocalidad(),
    catalogos.fetchCultivos(),
    catalogos.fetchPecuario(),
    catalogos.fetchGruposEtarios(),
    catalogos.fetchGruposVulnerables()
  ])

  form.responsable = { nombre: auth.nombre || '', cargo: auth.cargo || '', fono: auth.celular || '', correo: auth.correo || '' }

  const editData = sessionStorage.getItem('localidad_edit')
  if (route.query.editar && editData) {
    try {
      const item = JSON.parse(editData)
      const idBusqueda = item?.idLocal || item?.idEdanLocalidad || item?.id_reporte
      if (idBusqueda) {
        await edanV2Service
          .obtenerDocumento(idBusqueda)
          .then((doc) => {
            const parsed = parseDocumento(doc)
            applyParsedForm(parsed.form, parsed.idEdanLocalidad)
          })
          .catch(() => {
            sessionStorage.removeItem('localidad_edit')
          })
      }
    } catch {
      sessionStorage.removeItem('localidad_edit')
    }
  }

  if (form.localidad.impactos.poblacion || form.localidad.impactos.proteccion) {
    syncGruposEtarios()
    syncVulnerables()
  }
  asegurarServicios()

  loading.value = false
})
</script>

<style scoped>
.rea-form-page {
  max-width: 1100px;
  margin: 0 auto;
}
.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}
.page-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.page-header-actions .btn { padding: 8px 14px; font-size: 13px; }
.autosave {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12px; font-weight: 600; color: var(--gray-500); white-space: nowrap;
}
.autosave.saving { color: var(--primary); }
.autosave.saved { color: var(--success); }
.autosave.error { color: var(--danger); }
.autosave-spinner {
  width: 12px; height: 12px;
  border: 2px solid var(--primary-100); border-top-color: var(--primary);
  border-radius: 50%; animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.wizard-card {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}
.wizard-body { padding: 20px; min-height: 380px; }
.wizard-page { display: flex; flex-direction: column; gap: 14px; }
.wizard-loading {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  padding: 60px; color: var(--gray-500); font-size: 13px;
}
.wizard-fade-enter-active, .wizard-fade-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.wizard-fade-enter-from { opacity: 0; transform: translateX(16px); }
.wizard-fade-leave-to { opacity: 0; transform: translateX(-16px); }

.wizard-nav {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 12px 16px 16px; border-top: 1px solid var(--gray-100);
  background: var(--white); box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.06);
  position: sticky; bottom: 0; z-index: 5;
}
.wizard-nav .spacer { flex: 1; }

/* Encabezados de sección (estilo Flutter) */
.fl-section-title {
  width: 100%;
  padding: 10px 12px;
  background: var(--primary-50);
  border-radius: 8px;
  border-left: 4px solid var(--primary);
  font-size: 16px;
  font-weight: 800;
  color: var(--primary);
  letter-spacing: 0.3px;
}
.fl-divider { height: 1px; background: var(--gray-200); margin: 4px 0; }

/* Caja geográfica informativa */
.geo-box {
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  background: var(--gray-50);
  overflow: hidden;
}
.geo-row {
  display: flex; align-items: flex-start; gap: 8px;
  padding: 10px 14px;
}
.geo-row + .geo-row { border-top: 1px solid var(--gray-200); }
.geo-label {
  flex-shrink: 0; width: 110px;
  font-size: 13px; font-weight: 600; color: var(--gray-500);
}
.geo-value {
  font-size: 14px; font-weight: 600; color: var(--gray-700);
  overflow-wrap: anywhere;
}

/* Campos */
.fl-field { display: flex; flex-direction: column; gap: 6px; }
.fl-grid { display: grid; gap: 14px; }
.fl-grid-2 { grid-template-columns: 1fr 1fr; }
.fl-grid-3 { grid-template-columns: 1fr 1fr 1fr; }
.fl-label { font-size: 13px; font-weight: 500; color: var(--gray-700); }
.fl-label.required::after { content: ' *'; color: var(--danger); }

.fl-hora { display: flex; gap: 8px; }
.fl-hora-select { flex: 1; }
.ampm-btn {
  padding: 0 16px;
  border: 1.5px solid var(--gray-200);
  border-radius: 8px;
  background: var(--white);
  font-size: 13px; font-weight: 600; color: var(--gray-500);
  cursor: pointer;
}
.ampm-btn.active {
  background: var(--primary);
  border-color: var(--primary);
  color: #fff;
}

/* Check vertical (estilo Flutter CheckboxListTile) */
.fl-checks { display: flex; flex-direction: column; gap: 10px; }
.fl-check {
  display: flex; align-items: center; gap: 12px;
  padding: 6px 10px;
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  background: var(--white);
  cursor: pointer;
  transition: var(--transition);
}
.fl-check:hover { border-color: var(--primary-200); }
.fl-check.active { border-color: var(--primary); border-width: 1.5px; background: var(--primary-50); }
.fl-check.inner { align-self: flex-start; }
.fl-check-row { display: contents; cursor: pointer; }
.fl-check-indicator {
  width: 20px; height: 20px;
  border: 2px solid var(--gray-300);
  border-radius: 4px;
  display: inline-flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  color: transparent;
  transition: var(--transition);
  background: var(--white);
}
.fl-check-indicator :deep(svg) { width: 14px; height: 14px; }
.fl-check.active .fl-check-indicator,
.fl-check-indicator.activo {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--white);
}
.fl-check-icon { display: inline-flex; color: var(--gray-400); flex-shrink: 0; }
.fl-check-icon :deep(svg) { width: 20px; height: 20px; }
.fl-check.active .fl-check-icon { color: var(--primary); }
.fl-check-label { flex: 1; font-size: 13px; font-weight: 500; color: #1E293B; }

.fl-expand {
  padding: 12px 14px 14px 52px;
  display: flex; flex-direction: column; gap: 10px;
  background: var(--gray-50);
  border-top: 1px dashed var(--gray-200);
}
@media (max-width: 640px) {
  .fl-expand { padding-left: 12px; }
}

.fl-block {
  margin-top: 8px;
  padding: 16px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
  display: flex; flex-direction: column; gap: 10px;
}
.fl-block .fl-section-title { margin-bottom: 2px; }
.fl-block-titulo { font-size: 15px; font-weight: 700; color: var(--gray-800); }
.fl-block-sub { font-size: 13px; font-weight: 600; color: var(--gray-700); }
.fl-block-desc { font-size: 11px; color: var(--gray-500); }

/* Grupos de opciones (cultivos/pecuario) */
.fl-grupo-opciones { margin: 6px 0 10px; }
.fl-grupo-titulo {
  font-size: 11px; font-weight: 700; color: var(--gray-500);
  text-transform: uppercase; letter-spacing: 0.04em;
  margin-bottom: 6px;
}

/* Tarjetas de ítems (estilo Flutter EdanItemCard) */
.el-card {
  display: flex; gap: 12px; align-items: flex-start;
  padding: 12px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
}
.el-icon {
  flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  width: 38px; height: 38px; border-radius: 10px;
  background: var(--primary-50); color: var(--primary);
}
.el-icon :deep(svg) { width: 20px; height: 20px; }
.el-body { flex: 1; min-width: 0; }
.el-titulo { font-size: 13px; font-weight: 700; color: var(--gray-800); }
.el-sub { font-size: 12px; color: var(--gray-500); margin-top: 2px; }
.el-acciones {
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px;
  margin-top: 8px;
}
.el-btn {
  padding: 5px 10px;
  border: 1px solid var(--gray-200);
  border-radius: 6px;
  background: var(--white);
  font-size: 12px; font-weight: 600; color: var(--gray-600);
  cursor: pointer;
}
.el-btn:hover { border-color: var(--primary-200); color: var(--primary); }
.el-btn.is-danger:hover { border-color: var(--danger); color: var(--danger); }

/* Servicios */
.sv-card {
  border: 1px solid var(--gray-200);
  border-radius: 12px;
  background: var(--white);
  overflow: hidden;
}
.sv-row {
  display: flex; align-items: center; gap: 12px;
  padding: 8px 10px;
  cursor: pointer;
}
.sv-row.active { background: var(--primary-50); }
.sv-row.active .fl-check-indicator { background: var(--primary); border-color: var(--primary); color: var(--white); }
.sv-icon { display: inline-flex; color: var(--gray-500); flex-shrink: 0; }
.sv-icon :deep(svg) { width: 20px; height: 20px; }
.sv-row.active .sv-icon { color: var(--primary); }
.sv-label { font-size: 13px; font-weight: 700; color: var(--gray-800); }
.sv-expand {
  padding: 0 12px 12px;
  display: flex; flex-direction: column; gap: 10px;
  border-top: 1px dashed var(--gray-200);
  background: var(--gray-50);
}

/* Protección */
.vul-card {
  padding: 14px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
  display: flex; flex-direction: column; gap: 10px;
}
.vul-titulo {
  font-size: 14px; font-weight: 700; color: var(--gray-800);
  padding-bottom: 8px; border-bottom: 1px solid var(--gray-100);
}
.vul-radio {
  padding: 10px 12px;
  border: 1px solid var(--gray-200);
  border-radius: 10px;
  background: var(--gray-50);
  display: flex; flex-direction: column; gap: 6px;
}
.vul-radio-titulo { font-size: 13px; font-weight: 600; color: var(--gray-700); }

/* Responsable */
.resp-card {
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--white);
  overflow: hidden;
}
.resp-head {
  display: flex; align-items: center; gap: 12px;
  padding: 16px;
  background: var(--primary-50);
  border-bottom: 1px solid var(--gray-200);
}
.resp-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 44px; height: 44px; border-radius: 12px;
  background: var(--primary); color: #fff;
}
.resp-icon :deep(svg) { width: 24px; height: 24px; }
.resp-nombre { font-size: 15px; font-weight: 800; color: var(--gray-800); }
.resp-cargo { font-size: 12px; color: var(--gray-500); }
.resp-rows { padding: 4px 16px; }
.resp-row {
  display: flex; align-items: flex-start; gap: 8px;
  padding: 10px 0;
}
.resp-row + .resp-row { border-top: 1px solid var(--gray-100); }
.resp-label { flex-shrink: 0; width: 110px; font-size: 13px; font-weight: 600; color: var(--gray-500); }
.resp-value { font-size: 14px; font-weight: 600; color: var(--gray-700); overflow-wrap: anywhere; }

/* Resumen */
.resumen-titulo-block { padding: 4px 2px 2px; }
.resumen-titulo { font-size: 22px; font-weight: 800; color: var(--gray-800); }
.resumen-sub { font-size: 12px; color: var(--gray-500); margin-top: 2px; }
.resumen-card {
  border: 1px solid var(--gray-200);
  border-left: 4px solid var(--gray-400);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--white);
}
.resumen-head {
  width: 100%;
  display: flex; align-items: center; gap: 10px;
  padding: 12px 14px;
  border: none; background: var(--white);
  cursor: pointer; text-align: left;
}
.resumen-icon {
  flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  width: 34px; height: 34px; border-radius: 10px;
}
.resumen-icon :deep(svg) { width: 18px; height: 18px; }
.resumen-num {
  flex-shrink: 0;
  width: 28px; height: 28px; border-radius: 50%;
  background: var(--gray-50);
  font-size: 11px; font-weight: 800;
  display: inline-flex; align-items: center; justify-content: center;
}
.resumen-titulo-text { flex: 1; font-size: 13px; font-weight: 700; color: var(--gray-800); }
.resumen-chevrone { font-size: 16px; color: var(--gray-400); font-weight: 700; }
.resumen-body {
  padding: 12px 16px;
  border-top: 1px solid var(--gray-100);
  background: var(--gray-50);
  display: flex; flex-direction: column; gap: 4px;
}
.resumen-linea { font-size: 12px; color: var(--gray-700); line-height: 1.5; }
.resumen-vacio { font-size: 12px; color: var(--gray-400); font-style: italic; }

.totales-caja {
  display: flex; gap: 16px; justify-content: center; align-items: center;
  padding: 16px; background: var(--gray-50); border-radius: var(--radius);
  margin: 4px 0;
}
.total-item { text-align: center; }
.total-label { font-size: 11px; font-weight: 600; color: var(--gray-500); text-transform: uppercase; }
.total-value { font-size: 20px; font-weight: 800; }
.total-divider { width: 1px; background: var(--gray-200); align-self: stretch; }

.ws-badge {
  flex-shrink: 0; padding: 3px 10px; border-radius: 20px;
  font-size: 10px; font-weight: 700; color: #fff;
}
.ws-badge.is-done { background: var(--success); }
.ws-badge.is-pending { background: var(--primary); }

/* Intro */
.intro-card { padding: 8px 8px 16px; }
.intro-icon { margin-bottom: 12px; }
.intro-title { font-size: 22px; font-weight: 800; color: var(--gray-800); margin-bottom: 10px; }
.intro-text { font-size: 14px; color: var(--gray-500); line-height: 1.55; margin-bottom: 10px; }
.intro-aviso {
  padding: 14px; background: var(--primary-50); border: 1px solid var(--primary-100);
  border-radius: var(--radius-md); font-size: 12px; color: var(--gray-600); margin-top: 8px;
}

/* Modal confirmación */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5);
  display: flex; align-items: center; justify-content: center;
  z-index: 1100; padding: 16px;
}
.modal-card {
  width: 100%; max-width: 420px;
  background: var(--white); border-radius: var(--radius-lg);
  padding: 24px; box-shadow: var(--shadow-xl);
}
.modal-title { font-size: 16px; font-weight: 800; color: var(--gray-800); margin-bottom: 8px; }
.modal-mensaje { font-size: 13px; color: var(--gray-500); line-height: 1.5; margin-bottom: 20px; white-space: pre-line; }
.modal-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; }
.modal-actions .btn { padding: 8px 14px; font-size: 13px; }

/* Toast */
.toast {
  position: fixed; bottom: 24px; right: 24px; z-index: 1200;
  padding: 12px 20px; border-radius: var(--radius);
  background: var(--success); color: #fff;
  font-size: 13px; font-weight: 600; box-shadow: var(--shadow-lg);
}
.toast.is-error { background: var(--danger); }
.toast-fade-enter-active, .toast-fade-leave-active { transition: all 0.25s ease; }
.toast-fade-enter-from { opacity: 0; transform: translateY(12px); }
.toast-fade-leave-to { opacity: 0; transform: translateY(12px); }

.hidden-check { display: none; }

@media (max-width: 1024px) {
  .fl-grid-2, .fl-grid-3 { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 640px) {
  .fl-grid-2, .fl-grid-3 { grid-template-columns: 1fr; }
  .page-header-actions { width: 100%; justify-content: stretch; }
  .page-header-actions .btn { flex: 1; }
  .wizard-nav { flex-direction: column-reverse; }
  .wizard-nav .btn { width: 100%; }
  .resumen-card .ws-badge { display: none; }
}
</style>