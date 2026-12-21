<template>
  <div class="rea-form-page rea-theme">
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isEditing ? 'Editar EDAN Localidad' : 'Nuevo registro EDAN' }}</h1>
        <p class="page-subtitle">Formulario de Evaluación de Daños y Análisis de Necesidades</p>
      </div>
      <div class="page-header-actions">
        <span class="autosave" :class="saveState">
          <span v-if="saveState === 'saving'" class="autosave-spinner"></span>
          <template v-if="saveState === 'saving' && progresoFotos.fase === 'fotos'">
            Subiendo fotos {{ progresoFotos.done }}/{{ progresoFotos.total }}...
          </template>
          <template v-else-if="saveState === 'saving'">Guardando datos...</template>
          <template v-else-if="saveState === 'saved'">Guardado {{ lastSaveTime ? lastSaveTime.toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }) : '' }}</template>
          <template v-else-if="saveState === 'error'">Error al guardar</template>
        </span>
        <button type="button" class="btn btn-ghost" :disabled="saving" @click="onCancelar">Salir</button>
        <button type="button" class="btn manual-btn" @click="mostrarManual = true" title="Ver manual del formulario EDAN">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
        <button type="button" class="btn btn-secondary" :disabled="saving || !puedeEditar || !puedeLlenarPorRol" @click="guardarBorrador">Guardar borrador</button>
        <button type="button" class="btn btn-success" :disabled="!formularioCompleto || saving || !puedeLlenarPorRol || !puedeEditar" :title="tooltipEnviar" @click="abrirEnviar">Enviar</button>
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
        <div v-if="!puedeLlenarPorRol" class="rol-aviso-no-edicion">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
          <div>
            <strong>Acceso de solo consulta</strong>
            <p>Tu rol puede ver y practicar este formulario, pero no puede guardar borrador ni enviar. Solo los roles 1, 6 y 7 pueden registrar.</p>
          </div>
        </div>

        <div v-if="saveState === 'saving'" class="upload-progress-card" aria-live="polite">
          <div class="upload-progress-head">
            <span class="autosave-spinner"></span>
            <strong>{{ progresoFotos.fase === 'fotos' ? 'Subiendo fotos…' : 'Guardando datos del formulario…' }}</strong>
          </div>
          <p class="upload-progress-text">
            {{ progresoFotos.fase === 'fotos'
              ? `Datos guardados. Subiendo foto ${Math.min(progresoFotos.done + 1, progresoFotos.total)} de ${progresoFotos.total}${progresoFotos.nombre ? ` (${progresoFotos.nombre})` : ''}.`
              : 'Primero se guarda la información del EDAN. Las fotos se suben después, cuando la fila ya existe en el servidor.' }}
          </p>
          <div v-if="progresoFotos.fase === 'fotos' && progresoFotos.total > 0" class="upload-progress-bar">
            <div class="upload-progress-fill" :style="{ width: `${Math.round((progresoFotos.done / progresoFotos.total) * 100)}%` }"></div>
          </div>
        </div>

        <div v-if="saveState !== 'saving' && fotosPendientesVisibles.length > 0" class="upload-progress-card upload-progress-card--warn">
          <div class="upload-progress-head">
            <strong>Fotos pendientes de subida ({{ fotosPendientesVisibles.length }})</strong>
          </div>
          <p class="upload-progress-text">
            Las fotos se subirán después de guardar los datos del formulario (al usar Guardar borrador o Enviar).
          </p>
          <ul class="upload-progress-list">
            <li v-for="f in fotosPendientesVisibles.slice(0, 4)" :key="f.token">
              {{ nombreFotoPendiente(f) }}<span v-if="f.ultimoError"> — {{ f.ultimoError }}</span>
            </li>
            <li v-if="fotosPendientesVisibles.length > 4">… y {{ fotosPendientesVisibles.length - 4 }} más.</li>
          </ul>
        </div>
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
                  Complete cada sección según corresponda al evento. Presione "SIGUIENTE" para
                  avanzar entre secciones; presione el botón de guardar en la parte superior para
                  salvar la información.
                </p>
                <div class="intro-caja">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                  <span>Si crea el EDAN y no lo completa, guárdelo presionando el ícono de guardar en la parte superior.</span>
                </div>
                <div class="intro-aviso">
                  Para enviar, complete todas las secciones y presione "Enviar" desde el resumen final.
                </div>
              </div>
            </template>

            <!-- ═══════════ 01 DATOS GENERALES ═══════════ -->
            <template v-else-if="currentKey === 'datos'">
              <WizardSectionInstruction pagina="datos" :icono="ICONO_PASO.datos" titulo="Datos generales" instruccion="Registre la localidad afectada y marque los impactos. Los impactos marcados determinan las secciones del formulario." :completada="esCompleta('datos')" />

              <div class="fl-section-title">Ubicación:</div>
              <!-- Rol 1 (superadmin): elige la ubicación a nivel nacional. -->
              <div v-if="esSuperadmin" class="geo-box">
                <div class="geo-row geo-row-select">
                  <span class="geo-label">Departamento</span>
                  <select
                    v-model="form.id_departamento"
                    class="input geo-select"
                    :disabled="cargandoGeo || !geoDepartamentos.length"
                    @change="onCambioDepartamento"
                  >
                    <option :value="null" disabled>Seleccione departamento</option>
                    <option v-for="d in geoDepartamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
                  </select>
                </div>
                <div class="geo-row geo-row-select">
                  <span class="geo-label">Provincia</span>
                  <select
                    v-model="form.id_provincia"
                    class="input geo-select"
                    :disabled="!form.id_departamento || !geoProvincias.length"
                    @change="onCambioProvincia"
                  >
                    <option :value="null" disabled>Seleccione provincia</option>
                    <option v-for="p in geoProvincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
                  </select>
                </div>
                <div class="geo-row geo-row-select">
                  <span class="geo-label">Municipio</span>
                  <select
                    v-model="form.id_municipio"
                    class="input geo-select"
                    :disabled="!form.id_provincia || !geoMunicipios.length"
                    @change="onCambioMunicipio"
                  >
                    <option :value="null" disabled>Seleccione municipio</option>
                    <option v-for="m in geoMunicipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
                  </select>
                </div>
                <p v-if="fallaGeo" class="geo-falla">{{ fallaGeo }}</p>
              </div>
              <!-- Roles 6/7: ubicación heredada del usuario (informativa). -->
              <div v-else class="geo-box">
                <div v-for="fila in geoFilas" :key="fila.label" class="geo-row">
                  <span class="geo-label">{{ fila.label }}</span>
                  <span class="geo-value">{{ fila.value || '—' }}</span>
                </div>
              </div>

              <div class="fl-divider"></div>

              <div class="fl-section-title">Afectación:</div>

              <!-- OT: la app filtra por departamento y ofrece el toggle -->
              <div v-if="!esSuperadmin" class="ot-toggle-row">
                <button type="button" class="ot-toggle" @click="mostrarTodosTipos = !mostrarTodosTipos">
                  {{ mostrarTodosTipos ? 'Mostrar solo los de mi departamento' : 'Mostrar todos los tipos' }}
                </button>
              </div>
              <div class="fl-field">
                <label class="fl-label required">Organización territorial *</label>
                <CatalogoAviso
                  clave="tiposLocalidad"
                  titulo="Organización territorial"
                  :lista="tiposLocalidadVisibles"
                />
                <select v-model="form.idTipoLocalidad" class="input">
                  <option :value="0" disabled>Seleccione</option>
                  <option v-for="t in tiposLocalidadVisibles" :key="t.id_tipo_localidad" :value="t.id_tipo_localidad">{{ t.nombre }}</option>
                </select>
              </div>

              <!-- Ámbito + buscador de lugares del municipio -->
              <div class="fl-field">
                <div class="ambito-row">
                  <span class="ambito-label">Ámbito:</span>
                  <button type="button" class="ambito-chip" :class="{ active: form.ambitoLugar === 'urbano' }" @click="cambiarAmbito('urbano')">Urbano</button>
                  <button type="button" class="ambito-chip" :class="{ active: form.ambitoLugar === 'rural' }" @click="cambiarAmbito('rural')">Rural</button>
                </div>
                <label class="fl-label required">Nombre de lugar *</label>
                <div class="lugar-box">
                  <input
                    v-model="form.localidad.nombre"
                    type="text"
                    class="input"
                    :placeholder="form.ambitoLugar === 'urbano'
                      ? 'Buscar manzano o seleccionar de la lista'
                      : 'Buscar comunidad o seleccionar de la lista'"
                    @focus="alEnfocarLugar"
                    @input="onNombreEditado"
                  />
                  <button type="button" class="lugar-caret" :aria-expanded="mostrarLugares" @click="toggleLugares">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path :d="mostrarLugares ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6'" /></svg>
                  </button>
                </div>
                <div v-if="mostrarLugares" class="lugar-panel">
                  <div v-if="cargandoLugares && lugaresVisibles.length === 0" class="lugar-loading"><span class="loading-spinner sm"></span></div>
                  <button v-for="l in lugaresVisibles" :key="String(l.codigo_ine ?? l.nombre)" type="button" class="lugar-item" @click="seleccionarLugar(l)">
                    {{ l.nombre }}
                  </button>
                  <p v-if="totalFiltrados > lugaresVisibles.length" class="lugar-hint">
                    Mostrando {{ lugaresVisibles.length }} de {{ totalFiltrados }}. Escribe para filtrar…
                  </p>
                  <!--
                    `razonLugaresVacios` solo es no-vacío cuando el listado
                    completo está vacío, así que siempre gana a "Sin
                    coincidencias" (que es el texto de la app para el caso de
                    escribir un filtro que no matchea nada).
                  -->
                  <p v-else-if="razonLugaresVacios" class="lugar-hint">{{ razonLugaresVacios }}</p>
                  <p v-else-if="totalFiltrados === 0" class="lugar-hint">
                    Sin coincidencias: usa «Otro» abajo para confirmar.
                  </p>
                  <button type="button" class="lugar-item lugar-otro" @click="confirmarOtro">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                    {{ form.localidad.nombre.trim()
                      ? `Otro: usar «${form.localidad.nombre.trim()}»`
                      : 'Otro (escribe el nombre en el campo)' }}
                  </button>
                </div>
                <p v-if="resumenCensoLugar" class="lugar-censo">{{ resumenCensoLugar }}</p>
              </div>

              <!-- Evento extremo: con grupo "MÁS FRECUENTES" cuando hay historial de uso -->
              <div class="fl-field">
                <label class="fl-label required">Evento extremo *</label>
                <CatalogoAviso
                  clave="tiposEvento"
                  titulo="Tipos de evento"
                  :lista="eventosAlfabetico"
                />
                <select class="input" :value="form.id_tipo_evento || ''" @change="onEventoChange">
                  <option value="" disabled>Seleccione el tipo de evento</option>
                  <template v-if="eventosTop.length">
                    <option disabled>──── MÁS FRECUENTES ────</option>
                    <option v-for="e in eventosTop" :key="'f' + e.id_tipo_evento" :value="e.id_tipo_evento">{{ e.nombre }}</option>
                    <option disabled>──── OTROS EVENTOS ────</option>
                    <option v-for="e in eventosOtros" :key="'o' + e.id_tipo_evento" :value="e.id_tipo_evento">{{ e.nombre }}</option>
                  </template>
                  <template v-else>
                    <option v-for="e in eventosAlfabetico" :key="e.id_tipo_evento" :value="e.id_tipo_evento">{{ e.nombre }}</option>
                  </template>
                  <!--
                    Borrador reabierto con un id que ya no está en el catálogo:
                    la app agrega el item para que el dropdown no quede roto
                    (`edan_page01.dart:1017-1022`).
                  -->
                  <option v-if="eventoHuerfano" :value="eventoHuerfano.id">{{ eventoHuerfano.nombre }}</option>
                </select>
              </div>

              <div class="fl-field">
                <label class="fl-label required">Fecha de ocurrencia *</label>
                <input v-model="form.fecha_evento" type="date" class="input" :min="fechaMin" :max="today" />
              </div>

              <div class="fl-field">
                <label class="fl-label required">Hora de ocurrencia *</label>
                <div class="fl-hora">
                  <select v-model="hour12" class="input fl-hora-select">
                    <option value="" disabled>Seleccione</option>
                    <option v-for="h in hours12" :key="h" :value="h">{{ h }}:00</option>
                  </select>
                  <button type="button" class="ampm-btn" :class="{ active: ampm === 'AM' }" @click="ampm = 'AM'">AM</button>
                  <button type="button" class="ampm-btn" :class="{ active: ampm === 'PM' }" @click="ampm = 'PM'">PM</button>
                </div>
                <div v-if="!ampm" class="aviso-amber">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
                  <span>Seleccione si es AM o PM</span>
                </div>
              </div>

              <div class="fl-divider"></div>

              <div class="fl-section-title">Afectaciones y necesidades:</div>
              <EdanAviso texto="Marca las casillas de las categorías afectadas por el evento. Más adelante completa los detalles." />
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

            <!--
              ═══ 02 POBLACIÓN ═══
              Orden de `edan_page02.dart`: Población → Familias afectadas →
              Damnificadas. Familias afectadas se autocalcula con
              ⌈población ÷ pph⌉ (pph del sector > del municipio > nacional 5) y
              se anota la fuente debajo. Si la población supera el censo 2024
              del lugar elegido, el campo se pinta en rojo (NO bloquea).
            -->
            <template v-else-if="currentKey === 'poblacion'">
              <WizardSectionInstruction pagina="poblacion" :icono="ICONO_PASO.poblacion" titulo="Población damnificada y afectada" instruccion="Ingrese los totales estimados de población afectada y familias damnificadas." :completada="esCompleta('poblacion')" />

              <div class="fl-field">
                <label class="fl-label required">N° Población total afectada *</label>
                <input
                  type="text" inputmode="numeric" class="input" placeholder="Ej: 75"
                  :class="{ 'is-error': superaCenso }"
                  :value="form.totalPoblacionAfectada || ''"
                  @input="onPoblacionInput"
                />
                <p v-if="superaCenso" class="field-error">{{ avisoSuperaCenso }}</p>
              </div>

              <div class="fl-field">
                <label class="fl-label required">N° Total de familias afectadas *</label>
                <input
                  type="text" inputmode="numeric" class="input" placeholder="Ej: 15"
                  :value="form.totalFamiliasAfectadas || ''"
                  @input="onFamiliasInput"
                />
                <p v-if="textoFuentePph" class="pph-fuente">{{ textoFuentePph }}</p>
              </div>

              <div class="fl-field">
                <label class="fl-label required">N° Total de familias damnificadas *</label>
                <input
                  type="text" inputmode="numeric" class="input" placeholder="Ej: 10"
                  :class="{ 'is-error': !!avisoDamnificadas }"
                  :value="form.totalFamiliasDamnificadas || ''"
                  @input="onDamnificadasInput"
                />
                <p v-if="avisoDamnificadas" class="field-error">{{ avisoDamnificadas }}</p>
                <p v-else-if="ayudaDamnificadas" class="pph-fuente">{{ ayudaDamnificadas }}</p>
              </div>

              <div class="def-expander">
                <button type="button" class="def-head" @click="defAbiertas = !defAbiertas">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
                  <span>Haz click para conocer las definiciones</span>
                  <span class="def-caret">{{ defAbiertas ? '—' : '+' }}</span>
                </button>
                <div v-if="defAbiertas" class="def-body">
                  <!-- `_DefinicionFila`: concepto en negrita + cuerpo (edan_page02.dart:293-298) -->
                  <div v-for="d in DEFINICIONES_PAGE02" :key="d.titulo" class="def-row">
                    <strong>{{ d.titulo }}: </strong>{{ d.texto }}
                  </div>
                </div>
              </div>
            </template>

            <!--
              ═══ 03 IMPACTO EN LA POBLACIÓN ═══
              Orden de la app: Heridos, Fallecidos, Desaparecidos
              (`edan_page03.dart:318-354`), y desmarcar un grupo **limpia sus
              números y su observación** (`aplicarToggleGrupoEtario`). La caja
              de totales no se pinta aquí: vive en el resumen.
            -->
            <template v-else-if="currentKey === 'impacto-poblacion'">
              <WizardSectionInstruction pagina="impacto-poblacion" :icono="ICONO_PASO['impacto-poblacion']" titulo="Impacto en la población" instruccion="Registre el impacto por grupo etario y las necesidades de primera respuesta. Cada grupo tiene su propio ID." :completada="esCompleta('impacto-poblacion')" />

              <!--
                ═══ PAGE03 PARTE 1 — grupos etarios (edan_page03.dart:144-161) ═══
                Cada grupo es una Card (#F8FAFC, borde #E2E8F0, radio 10) con el
                nombre en 13/w700; al desmarcar se limpian números y observación
                (`:293-303`). Los 3 campos numéricos llevan icono y color propios.
              -->
              <div class="fl-block-titulo">Impacto en la población por grupo etario</div>
              <p class="fl-block-desc p03-desc">Marque los grupos etarios afectados y registre el número de individuos según las categorías.</p>

              <div v-for="(g, i) in form.impactoPoblacion" :key="g.id_seccion || i" class="ge-card" :class="{ active: g.marcado }">
                <label class="fl-check-row">
                  <input
                    type="checkbox"
                    class="hidden-check"
                    :checked="!!g.marcado"
                    @change="aplicarToggleGrupoEtario(g, ($event.target as HTMLInputElement).checked)"
                  />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="fl-check-icon" v-html="ICONOS.users"></span>
                  <span class="fl-check-label">{{ g.grupoEtario || 'Grupo etario' }}</span>
                </label>
                <div v-if="g.marcado" class="fl-expand">
                  <div v-for="c in CAMPOS_GRUPO_ETARIO" :key="c.key" class="fl-field">
                    <span class="p03-label" :style="{ color: c.color }">
                      <span class="p03-label-icon" v-html="c.icon"></span>
                      <span>{{ c.label }}</span>
                    </span>
                    <input
                      type="text" inputmode="numeric" class="input" :placeholder="c.hint"
                      :value="g[c.key] || ''"
                      @input="onEnteroInput(g, c.key, $event)"
                    />
                  </div>
                  <div class="fl-field">
                    <span class="p03-label" style="color:#334155"><span>Observaciones</span></span>
                    <p v-if="(Number(g.heridos) > 0 || Number(g.fallecidos) > 0 || Number(g.desaparecidos) > 0)" class="p03-causa-nota">
                      Indique la causa o motivo de los heridos, fallecidos o desaparecidos.
                    </p>
                    <textarea
                      v-model="g.observaciones"
                      class="input"
                      rows="2"
                      :placeholder="(Number(g.heridos) > 0 || Number(g.fallecidos) > 0 || Number(g.desaparecidos) > 0)
                        ? 'Ej: Causa/motivo: deslizamiento por lluvias'
                        : 'Ej: Menores trasladados'"
                    ></textarea>
                  </div>
                </div>
              </div>

              <!--
                El aviso de suma va DESPUÉS de las tarjetas y antes del título de
                la parte 2, igual que en la app (`edan_page03.dart:161-166`).
                Texto idéntico al literal de `:397-398`.
              -->
              <p v-if="avisoCoherenciaGrupos" class="aviso-amber">{{ avisoCoherenciaGrupos }}</p>

              <!--
                ═══ PAGE03 PARTE 2 — primera respuesta (edan_page03.dart:168-205) ═══
                Encabezado plano 15/w700 SIN dos puntos (la web decía
                "Necesidades en primera respuesta:" con barra azul) y casillas con
                color e icono propios, sin tarjeta contenedora (la app no la usa).
              -->
              <div class="fl-block-titulo">Necesidades de primera respuesta</div>
              <div class="fl-checks">
                <label
                  v-for="pr in PRIMERA_RESPUESTA"
                  :key="pr.key"
                  class="fl-check is-tinted"
                  :class="{ active: form.necesidadPrimeraRespuesta[pr.key] }"
                  :style="{ '--chk-color': pr.color }"
                >
                  <input type="checkbox" class="hidden-check" :checked="form.necesidadPrimeraRespuesta[pr.key]" @change="form.necesidadPrimeraRespuesta[pr.key] = ($event.target as HTMLInputElement).checked" />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="fl-check-icon" v-html="pr.icon"></span>
                  <span class="fl-check-label">{{ pr.label }}</span>
                </label>
              </div>
              <div class="fl-field">
                <span class="p03-label" style="color:#334155"><span>Observaciones</span></span>
                <textarea v-model="form.necesidadPrimeraRespuesta.observaciones" class="input" rows="2" placeholder="Ej: Recursos solicitados a la UGR"></textarea>
              </div>
            </template>

            <!-- ═══════════ 04 SALUD ═══════════ -->
            <template v-else-if="currentKey === 'salud'">
              <WizardSectionInstruction pagina="salud" :icono="ICONO_PASO.salud" titulo="Impacto en la salud" instruccion="Registre los establecimientos de salud afectados y las necesidades de salud. Puede agregar varios establecimientos." :completada="esCompleta('salud')" />
              <EdanAviso texto="Presiona en agregar para registrar la afectación en un establecimiento de salud. Puedes agregar más de uno." />
              <p v-if="avisoCoherenciaSalud" class="aviso-amber">{{ avisoCoherenciaSalud }}</p>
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

              <!--
                ═══ 04 parte 2 — necesidad de salud (1:1) ═══
                La app pinta estos elementos SUELTO en la columna de la página
                (`edan_page04.dart:358-467`), sin tarjeta contenedora; antes la
                web los metía en un `.fl-block` gris.
                `Botiquín` no es una casilla: es un rótulo. El valor real se
                deriva de N° Personas (`ns.botiquines = n > 0`, `:65`), regla que
                aquí mantiene el watch de `numeroPersonas`.
              -->
              <div class="fl-block-titulo">Necesidad de salud</div>
              <div class="fl-block-sub">Botiquín</div>
              <p class="fl-block-desc">Número de personas que requieren atención inmediata</p>
              <div class="fl-field">
                <label class="fl-label p04-label">N° Personas</label>
                <input
                  :value="form.necesidadSalud.numeroPersonas || ''"
                  type="text" inputmode="numeric" class="input" placeholder="0"
                  @input="onEnteroInput(form.necesidadSalud, 'numeroPersonas', $event)"
                />
              </div>
              <div class="fl-field">
                <label class="fl-label p04-label">Otras necesidades</label>
                <textarea v-model="form.necesidadSalud.otrasNecesidades" class="input" rows="2" placeholder="Escribe otras necesidades"></textarea>
              </div>
              <div class="fl-field">
                <label class="fl-label p04-label">Observaciones</label>
                <textarea v-model="form.necesidadSalud.observaciones" class="input" rows="2" placeholder="Escribe observaciones"></textarea>
              </div>
            </template>

            <!-- ═══════════ 05 INFRAESTRUCTURA ═══════════ -->
            <template v-else-if="currentKey === 'infraestructura'">
              <WizardSectionInstruction pagina="infraestructura" :icono="ICONO_PASO.infraestructura" titulo="Impacto en infraestructuras" instruccion="Registre daños en vías, puentes e infraestructura pública." :completada="esCompleta('infraestructura')" />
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
              <WizardSectionInstruction pagina="servicios" :icono="ICONO_PASO.servicios" titulo="Impacto en servicios básicos" instruccion="Indique el estado de los servicios básicos (agua, luz, alcantarillado, gas, telecomunicaciones)." :completada="esCompleta('servicios')" />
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
              <WizardSectionInstruction pagina="educacion" :icono="ICONO_PASO.educacion" titulo="Impacto en educación" instruccion="Registre unidades educativas afectadas, suspensión de clases y personal." :completada="esCompleta('educacion')" />
              <EdanAviso texto="Presiona en agregar para registrar una unidad educativa afectada. Puedes agregar más de una." />
              <p v-if="avisoCoherenciaEducacion" class="aviso-amber">{{ avisoCoherenciaEducacion }}</p>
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

            <!--
              ═══ 08 VIVIENDAS ═══
              Modelo de la app (`edan_page08.dart:14-23`): UN único padre por
              localidad (comunidad, necesidades, observaciones) y el detalle 1:N
              de viviendas HIJAS, cada una con tipo de daño TOTAL/PARCIAL,
              coordenadas y FOTO propia (`tipo_entidad='vivienda'`).
              Los contadores son DERIVADOS y de solo lectura, y el bloqueo del
              "Siguiente" exige al menos una hija (no los contadores legacy).
            -->
            <template v-else-if="currentKey === 'vivienda'">
              <WizardSectionInstruction pagina="vivienda" :icono="ICONO_PASO.vivienda" titulo="Impacto en viviendas" instruccion="Registre viviendas con daño parcial y total." :completada="esCompleta('vivienda')" />

              <div class="viv-head">
                <span class="viv-head-icon" v-html="ICONOS.vivienda"></span>
                <span class="viv-head-titulo">Daños en viviendas</span>
              </div>

              <div class="viv-card">
                <div class="fl-field">
                  <label class="fl-label">Localidad</label>
                  <input type="text" class="input" :value="vivPadre ? vivPadre.comunidad : form.localidad.nombre" :placeholder="form.localidad.nombre" @input="onVivCampo('comunidad', $event)" />
                </div>
                <div class="fl-field">
                  <label class="fl-label">Necesidades inmediatas</label>
                  <textarea class="input" rows="2" :value="vivPadre?.necesidadesInmediatas ?? ''" @input="onVivCampo('necesidadesInmediatas', $event)"></textarea>
                </div>
                <div class="fl-field">
                  <label class="fl-label">Observaciones</label>
                  <textarea class="input" rows="2" :value="vivPadre?.observaciones ?? ''" @input="onVivCampo('observaciones', $event)"></textarea>
                </div>

                <div class="viv-contadores">
                  <div class="viv-contador is-total">
                    <span class="viv-contador-label">Total viviendas con daño total</span>
                    <span class="viv-contador-valor">{{ contadoresVivienda.total }}</span>
                  </div>
                  <div class="viv-contador is-parcial">
                    <span class="viv-contador-label">Total viviendas con daño parcial</span>
                    <span class="viv-contador-valor">{{ contadoresVivienda.parcial }}</span>
                  </div>
                </div>

                <p v-if="!viviendasLista.length" class="viv-vacio">Sin viviendas registradas. Agrega una para registrar su daño.</p>
                <div v-for="(h, i) in viviendasLista" :key="h.uuid_registro || h.id_seccion || i" class="viv-hija">
                  <span class="viv-mini" :class="{ 'sin-foto': !tieneFotoVivienda(h) }">
                    <img v-if="fotoUrl(h.fotografia)" :src="fotoUrl(h.fotografia)" alt="Vivienda" class="viv-mini-img-click" title="Ver foto" @click="fotoGrandeUrl = fotoUrl(h.fotografia) || null" />
                    <span v-else class="viv-mini-icon" v-html="ICONOS.vivienda"></span>
                  </span>
                  <span class="viv-hija-cuerpo">
                    <strong class="viv-hija-tipo" :class="h.tipoDano === 'total' ? 'is-total' : 'is-parcial'">{{ String(h.tipoDano || 'parcial').toUpperCase() }}</strong>
                    <span class="viv-hija-coords">{{ coordsVivienda(h) }}</span>
                    <span v-if="!tieneFotoVivienda(h)" class="viv-hija-sinfoto">{{ h.fotografia ? 'Foto seleccionada — se subirá al guardar' : 'Sin foto — tocar para capturar' }}</span>
                  </span>
                  <span class="viv-hija-acciones">
                    <button type="button" class="el-btn" @click="abrirVivienda(i)">Editar</button>
                    <button type="button" class="el-btn is-danger" @click="pedirEliminarVivienda(i)">Eliminar</button>
                  </span>
                </div>

                <EdanAviso texto="Presiona en agregar para registrar la afectación en una vivienda. Puedes agregar más de una." />
                <button type="button" class="btn btn-success viv-agregar" @click="abrirVivienda(-1)">+ Agregar vivienda</button>
              </div>
            </template>

            <!-- ═══════════ 09 AGROPECUARIO ═══════════ -->
            <template v-else-if="currentKey === 'agropecuario'">
              <WizardSectionInstruction pagina="agropecuario" :icono="ICONO_PASO.agropecuario" titulo="Impacto agropecuario" instruccion="Registre daños en cultivos, pecuarios e infraestructura productiva. Cada ítem tiene su propio ID." :completada="esCompleta('agropecuario')" />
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

            <!--
              ═══ 10 PROTECCIÓN ═══
              La app usa 8 slots FIJOS que se expanden al marcar y se VACÍAN al
              desmarcar (`edan_page10.dart:145-156`), con `Total` de solo lectura
              y radios en tri-estado (null / Sí / No).
            -->
            <template v-else-if="currentKey === 'proteccion'">
              <WizardSectionInstruction pagina="proteccion" :icono="ICONO_PASO.proteccion" titulo="Necesidades de protección" instruccion="Registre la población vulnerable por sexo y la necesidad de apoyo psicológico." :completada="esCompleta('proteccion')" />

              <div class="fl-block-titulo">Población vulnerable por grupo y sexo</div>
              <p class="fl-block-desc">Marque los grupos vulnerables afectados y registre el número de personas según las categorías.</p>

              <p v-if="avisoCoherenciaProteccion" class="aviso-amber">{{ avisoCoherenciaProteccion }}</p>

              <div v-for="v in form.proteccion.vulnerables" :key="v.id_seccion" class="vul-card" :class="{ active: vulnerableVisible(v) }">
                <label class="fl-check-row vul-check">
                  <input
                    type="checkbox"
                    class="hidden-check"
                    :checked="vulnerableVisible(v)"
                    @change="aplicarToggleVulnerable(v, ($event.target as HTMLInputElement).checked); v._expandido = ($event.target as HTMLInputElement).checked"
                  />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="fl-check-label">{{ v.nombre || 'Grupo vulnerable' }}</span>
                </label>

                <div v-if="vulnerableVisible(v)" class="fl-expand">
                  <div class="fl-grid fl-grid-2">
                    <div class="fl-field"><label class="fl-label">N° Mujeres</label><input v-model.number="v.mujeres" type="number" min="0" class="input" placeholder="Ej: 15" /></div>
                    <!-- La app oculta Hombres solo si el nombre contiene "mujeres" -->
                    <div v-if="!esGrupoSoloMujeres(v.nombre)" class="fl-field"><label class="fl-label">N° Hombres</label><input v-model.number="v.hombres" type="number" min="0" class="input" placeholder="Ej: 10" /></div>
                  </div>
                  <div class="fl-field">
                    <label class="fl-label">Total</label>
                    <input :value="(v.mujeres || 0) + (v.hombres || 0)" type="text" class="input" readonly placeholder="Ej: 25" />
                  </div>
                  <div class="vul-radio">
                    <span class="vul-radio-titulo">¿Requiere apoyo psicosocial?</span>
                    <WizardRadioGroup :name="'apo-' + v.id_seccion" direction="row" :model-value="v.apoyoPsicologico" :options="OPCIONES_SINO" @update:model-value="v.apoyoPsicologico = $event" />
                  </div>
                  <div class="vul-radio">
                    <span class="vul-radio-titulo">¿Requiere reposición de documento de identidad?</span>
                    <WizardRadioGroup :name="'rep-' + v.id_seccion" direction="row" :model-value="v.reposicionDocumentos" :options="OPCIONES_SINO" @update:model-value="v.reposicionDocumentos = $event" />
                  </div>
                  <div class="fl-field"><label class="fl-label">Observaciones</label><textarea v-model="v.observaciones" class="input" rows="2" placeholder="Ej: Necesita acompañamiento"></textarea></div>
                </div>
              </div>
            </template>

            <!--
              ═══ 11 NECESIDADES HUMANITARIAS ═══
              Cada necesidad lleva SU observación inline, que se limpia al
              desmarcar (`edan_page11.dart:76-82`).
            -->
            <template v-else-if="currentKey === 'necesidades'">
              <WizardSectionInstruction pagina="necesidades" :icono="ICONO_PASO.necesidades" titulo="Necesidades humanitarias" instruccion="Marque las necesidades humanitarias de la localidad." :completada="esCompleta('necesidades')" />
              <div class="fl-block-titulo">Ayuda humanitaria requerida</div>
              <p class="fl-block-desc">Marque las necesidades de ayuda humanitaria que requiere la población afectada.</p>

              <div
                v-for="n in NECESIDADES_HUMANITARIAS"
                :key="n.key"
                class="hu-card"
                :class="{ active: form.necesidadHumanitaria[n.key] }"
              >
                <label class="fl-check-row">
                  <input
                    type="checkbox"
                    class="hidden-check"
                    :checked="form.necesidadHumanitaria[n.key]"
                    @change="aplicarToggleHumanitario(form.necesidadHumanitaria, n.key, n.obs, ($event.target as HTMLInputElement).checked)"
                  />
                  <span class="fl-check-indicator"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span>
                  <span class="fl-check-icon" v-html="n.icon"></span>
                  <span class="fl-check-label">{{ n.label }}</span>
                </label>
                <div v-if="form.necesidadHumanitaria[n.key]" class="fl-expand">
                  <label class="hu-obs-titulo">Observaciones</label>
                  <textarea v-model="form.necesidadHumanitaria[n.obs]" class="input" rows="2" :placeholder="HINT_HU[n.key]"></textarea>
                </div>
              </div>
            </template>

            <!-- ═══════════ 13 RESPONSABLE ═══════════ -->
            <template v-else-if="currentKey === 'responsable'">
              <WizardSectionInstruction pagina="responsable" :icono="ICONO_PASO.responsable" titulo="Responsable del formulario" instruccion="Datos del responsable. Se completan automáticamente con los datos del usuario." :completada="esCompleta('responsable')" />
              <div class="resp-card">
                <div class="resp-titulo">Datos del usuario registrado</div>
                <div class="resp-rows">
                  <!-- Como en la app: las filas vacías NO se pintan (`edan_page13.dart:28`). -->
                  <div v-for="fila in responsableFilas.filter((f: any) => String(f.value || '').trim())" :key="fila.label" class="resp-row">
                    <span class="resp-label">{{ fila.label }}</span>
                    <span class="resp-value">{{ fila.value }}</span>
                  </div>
                </div>
              </div>
              <p class="resp-nota">La información del responsable se completa automáticamente con los datos del usuario que registra el formulario.</p>
            </template>

            <!-- ═══════════ RESUMEN ═══════════ -->
            <template v-else-if="esResumen">
              <!--
                Flutter pinta la tarjeta de instrucción en TODAS las páginas
                menos en `intro` (`edan_form_wizard.dart:1382`), así que el
                resumen también lleva su botón `Ayuda` (3 consejos,
                `edan_form_wizard.dart:543-548`). Sin esto, esa guía era
                inalcanzable en la web.
              -->
              <WizardSectionInstruction
                pagina="resumen"
                :icono="ICONO_PASO.resumen"
                titulo="Resumen y envío"
                :instruccion="esExcepcionFuerzaMayorRol1 ? 'Revise el resumen de la información. Al enviar se guardarán los cambios manteniendo el estado actual del formulario.' : 'Revise el resumen de la información. Solo aquí puede enviar el formulario a &quot;Enviado UGR&quot;.'"
                :completada="formularioCompleto"
              />
              <div class="resumen-titulo-block">
                <h2 class="resumen-titulo">Vista previa de la evaluación</h2>
                <p class="resumen-sub">Solo lectura. Revise la información antes de enviar; puede volver a las secciones para modificar.</p>
              </div>
              <!--
                Restricciones del envío, visibles (no solo en el tooltip): el
                usuario ve qué campo de qué sección falta o está mal llenado.
              -->
              <div v-if="!formularioCompleto" class="resumen-bloqueo">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <div>
                  <strong>«Enviar» está bloqueado</strong>
                  <p v-if="restriccionesEnvio.length">Complete estas restricciones para habilitar el envío:</p>
                  <ul v-if="restriccionesEnvio.length">
                    <li v-for="(r, ri) in restriccionesEnvio" :key="ri">
                      <strong>{{ r.titulo }}:</strong> {{ r.detalle }}
                    </li>
                  </ul>
                  <p v-else>Revise que todas las secciones estén completas y que el formulario siga en borrador o devuelto. Si solo necesita guardar cambios, use «Guardar borrador».</p>
                </div>
              </div>
              <div v-for="sec in resumenSections" :key="sec.id" class="resumen-card" :style="{ borderLeftColor: sec.color }">
                <button type="button" class="resumen-head" @click="toggleResumen(sec.id)">
                  <span class="resumen-icon" :style="{ background: sec.color + '1A', color: sec.color }" v-html="ICONO_PASO[sec.id] || ''"></span>
                  <span class="resumen-num" :style="{ color: sec.color }">{{ sec.numero }}</span>
                  <span class="resumen-titulo-text">{{ sec.titulo }}</span>
                  <span class="ws-badge" :class="sec.completada ? 'is-done' : 'is-pending'">{{ sec.completada ? 'Sección completada' : 'Sección pendiente' }}</span>
                  <span class="resumen-chevrone">{{ resumenAbiertas.includes(sec.id) ? '—' : '+' }}</span>
                </button>
                <!-- El motivo del "pendiente" se muestra sin tener que desplegar. -->
                <div v-if="!sec.completada && sec.motivos.length" class="resumen-motivos">
                  <p class="resumen-motivos-titulo">Falta completar:</p>
                  <ul>
                    <li v-for="(m, mi) in sec.motivos" :key="mi">{{ m }}</li>
                  </ul>
                </div>
                <div v-if="resumenAbiertas.includes(sec.id)" class="resumen-body">
                  <div v-for="(l, li) in sec.lineas" :key="li" class="resumen-linea">
                    <div v-if="l.html" v-html="l.html"></div>
                    <div v-if="l.fotos && l.fotos.length" class="resumen-fotos">
                      <button
                        v-for="(f, fi) in l.fotos"
                        :key="fi"
                        type="button"
                        class="resumen-foto"
                        :title="`Ver foto · ${f.alt}`"
                        @click="fotoGrandeUrl = f.src"
                      >
                        <img :src="f.src" :alt="f.alt" loading="lazy" />
                      </button>
                    </div>
                  </div>
                  <div v-if="!sec.lineas.length" class="resumen-vacio">Sección no marcada, actualmente sin datos, solo marque si es necesario.</div>
                </div>
              </div>
              <p v-if="formularioCompleto" class="resumen-pie">{{ esExcepcionFuerzaMayorRol1 ? 'Al presionar "Enviar", se guardarán los cambios manteniendo el estado actual del formulario.' : 'Al presionar "Enviar", el formulario cambiará a estado "Enviado UGR".' }}</p>
            </template>

          </div>
        </Transition>
      </div>

      <div v-else class="wizard-loading"><div class="loading-spinner"></div><span>Cargando formulario...</span></div>

      <!--
        La app Flutter muestra la barra también en la intro: allí solo oculta
        "Anterior" (`showBack` = índice > 0) y deja visible "Siguiente".
      -->
      <div v-if="!loading" class="wizard-nav">
        <button
          v-if="!esIntro"
          type="button"
          class="btn btn-ghost"
          :disabled="currentStep === 0"
          @click="anterior"
        >← Anterior</button>

        <!--
          GATE DE LA APP (`edan_form_wizard.dart:1409-1414`): con bloqueos el
          boton "Siguiente" se APAGA y su tooltip dice el motivo (el unico
          mensaje, o 'Faltan datos por completar en esta pagina' si son varios).
          Anadido propio de la web: el motivo tambien se pinta como linea, porque
          en pantallas tacticas el tooltip no se ve.
        -->
        <button
          v-if="currentKey !== 'resumen'"
          type="button"
          class="btn btn-primary"
          :class="{ 'is-blocked': bloqueosPasoActual.length > 0 }"
          :disabled="bloqueosPasoActual.length > 0 || saving"
          :title="tooltipSiguiente || ''"
          @click="siguiente"
        >Siguiente →</button>
        <button
          v-else
          type="button"
          class="btn btn-success"
          :disabled="!formularioCompleto || saving || !puedeEditar"
          :title="tooltipEnviar"
          @click="abrirEnviar"
        >Enviar formulario</button>
      </div>

      <p v-if="!loading && bloqueosPasoActual.length" class="nav-bloqueo">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
        <span>{{ bloqueosPasoActual[0] }}<template v-if="bloqueosPasoActual.length > 1"> · faltan {{ bloqueosPasoActual.length - 1 }} dato(s) más en esta página</template></span>
      </p>

      <!-- Aviso de incoherencia (ambar, NO bloqueante) + motivo de devolucion -->
      <p v-if="!loading && avisoPaso" class="nav-aviso">{{ avisoPaso }}</p>
      <div v-if="!loading && motivoDevolucion" class="motivo-devolucion">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6M9 9l6 6" /></svg>
        <span><strong>Motivo de la devolución:</strong> {{ motivoDevolucion }}</span>
      </div>
      <div v-if="!loading && !puedeEditar" class="solo-lectura">
        {{ TEXTOS.soloLectura }}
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
        <div class="fl-field"><label class="fl-label">Localidad</label><input v-model="editor.item.comunidad" type="text" class="input" placeholder="Ej: Las Lomas" /></div>
        <div class="fl-field"><label class="fl-label">Nombre del establecimiento</label><input v-model="editor.item.nombreEstablecimiento" type="text" class="input" /></div>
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
            <div class="fl-field"><label class="fl-label">N° Médicos afectados</label><input :value="editor.item.medicosAfectados || ''" type="text" inputmode="numeric" class="input" @input="onEnteroInput(editor.item, 'medicosAfectados', $event)" /></div>
            <div class="fl-field"><label class="fl-label">N° Enfermeras afectadas</label><input :value="editor.item.enfermerasAfectados || ''" type="text" inputmode="numeric" class="input" @input="onEnteroInput(editor.item, 'enfermerasAfectados', $event)" /></div>
          </div>
          <div class="fl-field"><label class="fl-label">N° Otros afectados</label><input :value="editor.item.otrosAfectados || ''" type="text" inputmode="numeric" class="input" @input="onEnteroInput(editor.item, 'otrosAfectados', $event)" /></div>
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

      <!-- vivienda ya no se edita aquí: pasó al modal de hijas (page08) -->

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

    <!--
      ═══ MODAL VIVIENDA HIJA ═══
      Equivalente web de `EdanViviendaSheet` (bottom sheet de la app): tipo de
      daño SIN preselección al crear, coordenadas manuales (la app usa GPS en
      móvil y campos manuales en escritorio; la web es escritorio) y foto
      obligatoria. Los textos de validación son literales:
      'Completá latitud y longitud válidas.' y 'Completá: <faltantes>.'
    -->
    <WizardModal
      :visible="vivEditor.open"
      titulo="Vivienda"
      submit-label="Guardar"
      @close="cerrarVivienda"
      @submit="guardarVivienda"
    >
      <template v-if="vivEditor.item">
        <div class="fl-field">
          <label class="fl-label required">Tipo de daño</label>
          <WizardRadioGroup
            :model-value="vivEditor.item.tipoDano"
            name="viv-tipo-dano"
            direction="col"
            :options="OPCIONES_TIPO_VIVIENDA"
            @update:model-value="vivEditor.item.tipoDano = $event"
          />
        </div>
        <div class="fl-grid fl-grid-2">
          <div class="fl-field">
            <label class="fl-label required">Latitud</label>
            <input v-model="vivEditor.item.coordenadaLat" type="number" step="any" class="input" placeholder="-16.500000" />
          </div>
          <div class="fl-field">
            <label class="fl-label required">Longitud</label>
            <input v-model="vivEditor.item.coordenadaLon" type="number" step="any" class="input" placeholder="-68.120000" />
          </div>
        </div>
        <p class="viv-hint-coords">Rango: latitud −90 a 90 · longitud −180 a 180</p>
        <WizardFotoItem
          :path="vivEditor.item.fotografia"
          :lat="vivEditor.item.coordenadaLat"
          :lon="vivEditor.item.coordenadaLon"
          seccion="Vivienda"
          :id-edan-localidad="form.id_edan_localidad"
          @update:path="vivEditor.item.fotografia = $event"
          @update:lat="vivEditor.item.coordenadaLat = $event"
          @update:lon="vivEditor.item.coordenadaLon = $event"
        />
        <p v-if="vivEditor.error" class="field-error">{{ vivEditor.error }}</p>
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

    <!-- Modal de subida de fotos / reintentos -->
    <div v-if="fotosModal.open" class="modal-overlay" @click.self="cerrarModalFotos">
      <div class="modal-card" style="max-width:720px;width:min(720px,96vw);">
        <h3 class="modal-title">Subida de fotos</h3>
        <p class="modal-mensaje" style="margin-bottom:10px;">
          Las fotos se suben después de guardar los datos del formulario. Si alguna falla, puedes reintentar sin volver a capturarla.
        </p>
        <div v-if="progresoFotos.fase === 'fotos'" class="upload-progress-card" style="margin-bottom:12px;">
          <div class="upload-progress-head">
            <span class="autosave-spinner"></span>
            <strong>Subiendo foto {{ Math.min(progresoFotos.done + 1, progresoFotos.total) }} de {{ progresoFotos.total }}</strong>
          </div>
          <p class="upload-progress-text">{{ progresoFotos.nombre || 'Procesando…' }}</p>
          <div v-if="progresoFotos.total > 0" class="upload-progress-bar">
            <div class="upload-progress-fill" :style="{ width: `${Math.round((progresoFotos.done / Math.max(progresoFotos.total,1)) * 100)}%` }"></div>
          </div>
        </div>

        <div v-if="fotosModalItems.length === 0 && progresoFotos.fase !== 'fotos'" class="upload-progress-card" style="margin-bottom:12px;">
          <strong>No hay fotos pendientes para este formulario.</strong>
        </div>

        <div v-else class="foto-modal-lista">
          <div v-for="f in fotosModalItems" :key="f.token" class="foto-modal-item">
            <div class="foto-modal-item-main">
              <strong class="foto-modal-nombre">{{ f.nombre }}</strong>
              <span class="foto-modal-estado" :class="'is-' + f.estado">{{ estadoFotoLabel(f.estado) }}</span>
            </div>
            <div class="foto-modal-meta">
              <span v-if="f.intentos > 0">Intentos: {{ f.intentos }}</span>
              <span v-if="f.ultimoError" class="foto-modal-error">{{ f.ultimoError }}</span>
            </div>
          </div>
        </div>

        <div class="modal-actions" style="margin-top:14px;">
          <button type="button" class="btn btn-outline" :disabled="progresoFotos.fase === 'fotos'" @click="cerrarModalFotos">Cerrar</button>
          <button type="button" class="btn btn-secondary" :disabled="saving || !puedeEditar || progresoFotos.fase === 'fotos'" @click="reintentarFotosPendientes">Reintentar pendientes</button>
        </div>
      </div>
    </div>

    <Transition name="toast-fade">
      <div v-if="toast.visible" class="toast" :class="{ 'is-error': toast.error }">{{ toast.message }}</div>
    </Transition>

    <div v-if="fotoGrandeUrl" class="foto-lightbox" @click.self="fotoGrandeUrl = null">
      <div class="foto-lightbox-card">
        <img :src="fotoGrandeUrl" alt="Foto" class="foto-lightbox-img" />
        <button type="button" class="foto-lightbox-close" @click="fotoGrandeUrl = null">x</button>
      </div>
    </div>
    <!-- Manual del formulario EDAN (modal libro reutilizable) -->
    <!-- cspell:ignore ManualModal -->
    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="Evaluación de Daños y Análisis de Necesidades"
      :perfil="manualPerfil"
      badge="EDAN"
      portada-sub="Guía operativa para el llenado en campo"
      accent="#2563EB"
      anchor-id="manual-edan-local"
      titulo="Manual del formulario EDAN"
      titulo-line1="Manual del"
      titulo-line2="formulario EDAN"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useCatalogosStore } from '../stores/catalogos'
import { useReportesStore } from '../stores/reportes'
import { censoService, type UnidadCenso } from '../api/censo'
import { edanFormulariosService, detalleError } from '../api/edanFormularios'
import { catalogosService } from '../api/catalogos'
import { apiV2 } from '../api/config'
import type { Departamento, Municipio, Provincia } from '../types'
import {
  construirPayloadV2,
  parsearCompleto,
  sanearPor400,
  type FilaConocida
} from '../utils/edanPayloadV2'
import {
  bloqueosPaso,
  seccionCompleta,
  tooltipBloqueo,
  avisoCoherencia,
  puedeEnviar,
  limpiarSeccionesDeGrupo,
  aplicarToggleGrupoEtario,
  aplicarToggleVulnerable,
  aplicarToggleServicio,
  aplicarToggleHumanitario,
  esGrupoSoloMujeres,
  resolverPph,
  calcularFamiliasAfectadas,
  DEFINICIONES_PAGE02,
  SERVICIOS_CANONICOS,
  TEXTOS,
  ESTADOS_EDITABLES,
  motivoNoEditable
} from '../utils/edanWizardRules'
import {
  generarUUID,
  hoyLocalISO,
  nuevaSeccion,
  seccionTieneDatos
} from '../utils/edanDocumento'
import {
  optimizarFoto,
  sha256Blob,
  obtenerFotoPendiente,
  descartarFotoPendiente,
  esFotoPendiente,
  hidratarFotosPendientes,
  vincularFotoPendiente,
  marcarFotoPendiente,
  listarFotosPendientes,
  backoffFoto,
  type FotoPendiente
} from '../utils/fotoV2'
import WizardStepIndicator from '../components/wizard/WizardStepIndicator.vue'
import WizardSectionInstruction from '../components/wizard/WizardSectionInstruction.vue'
import WizardSectionHeader from '../components/wizard/WizardSectionHeader.vue'
import WizardRadioGroup from '../components/wizard/WizardRadioGroup.vue'
import WizardModal from '../components/wizard/WizardModal.vue'
import WizardFotoItem from '../components/wizard/WizardFotoItem.vue'
import EdanAviso from '../components/wizard/EdanAviso.vue'
import CatalogoAviso from '../components/wizard/CatalogoAviso.vue'
import ManualModal from '../components/rida/ManualModal.vue'
import { manualEdanLocalPages } from '../utils/manualEdanLocal'
import {
  cargarFrecuenciaEventos,
  guardarFrecuenciaEventos,
  eventosFrecuentes as topFrecuentes,
  type FrecuenciaEventos
} from '../utils/eventoFrecuencia'
import { mensajeError } from '../utils/solicitudes'
import { getCensoMunicipio } from '../utils/censoMunicipioCache'

/* ══════════════ ESTADO BASE ══════════════ */

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const reportesStore = useReportesStore()
const router = useRouter()
const route = useRoute()

const isEditing = computed(() => !!route.query.editar)
const today = hoyLocalISO()
const hours12 = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
/*
 * La app arranca SIN hora y SIN AM/PM, y solo escribe `hora_evento` cuando el
 * usuario eligió ambos (`edan_page01.dart:544-557`). Con defaults '08'/'AM' el
 * bloqueo "Página 1: indique la hora…" no podría existir nunca.
 */
const hour12 = ref('')
const ampm = ref('')

const loading = ref(true)
const currentStep = ref(0)
const saveState = ref<'idle' | 'saving' | 'saved' | 'error'>('idle')
const lastSaveTime = ref<Date | null>(null)
const saving = ref(false)
const errorMsg = ref('')

/* ══════════════ ESTADO DE LA MIGRACIÓN V2 (uuid) ══════════════ */

/** Identidad V2 de la localidad: la genera el cliente antes de crear. */
const uuidLocalidad = ref<string>(generarUUID())
/**
 * Estado real en el servidor. `puedeEditar` = dueño + borrador(1)/rechazado(4),
 * la regla de la app (`edan_form_wizard.dart:1415-1422`).
 */
const estadoServidor = ref<number>(1)
const esDueno = ref(true)
/** `id_usuario` del documento (dueño real según el server) para el mensaje de bloqueo. */
const duenoId = ref<number | null>(null)
/** Motivo de devolución (`observacion_estado`), solo legible. */
const motivoDevolucion = ref('')
/** Filas que existen en el servidor: base para encolar DELETE. */
let filasServidor: FilaConocida[] = []
/** Borrar: hay que decirlo al server porque `/completo` no borra. */
const pendientesEliminar: FilaConocida[] = []
/* Fotos pendientes: el binario vive en el registro de `fotoV2` y la fila guarda
   el token `pend:<uuid_fotografia>`. Se materializan aquí, DESPUÉS de confirmar
   el documento (la app solo sube fotos cuya fila dueña está confirmada). */
/** uuid_registro → uuid_fotografia ya subido (para el DELETE al quitar). */
const fotosConocidas = new Map<string, string>()
/** Fotos que fallaron al subir en el último guardado (se reintentan después). */
const fotosFallidas = ref(0)
const fotosFallidasDetalle = ref<string[]>([])
const subiendoFotos = ref(false)
const progresoFotos = reactive<{ total: number; done: number; nombre: string; fase: 'idle' | 'datos' | 'fotos' }>({
  total: 0,
  done: 0,
  nombre: '',
  fase: 'idle'
})
const fotosModal = reactive({ open: false })
const colaFotosTick = ref(0)
function refrescarColaFotos() { colaFotosTick.value++ }

const puedeLlenarPorRol = computed(() => [1, 6, 7].includes(Number(auth.idRol)))
// Excepción: rol 1 (superadmin) puede editar excepcionalmente cualquier EDAN.
// Rol 6/7 mantienen la regla original: dueño + estado borrador(1)/rechazado(4).
const puedeEditar = computed(() => esSuperadmin.value || (esDueno.value && ESTADOS_EDITABLES.includes(estadoServidor.value)))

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
const fotoGrandeUrl = ref<string | null>(null)
const mostrarManual = ref(false)
const manualPerfil = computed(() => auth.rol || auth.nombre || 'Usuario')
const manualPaginas = manualEdanLocalPages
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
  /* Colores e iconos por ítem, como `_checkPrimeraRespuesta` de la app
     (edan_page03.dart:177-197): cada casilla tiene SU color y SU icono. */
  {
    key: 'busqueda',
    label: 'Búsqueda y rescate',
    color: '#2563EB',
    icon: S('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>')
  },
  {
    key: 'salvamento',
    label: 'Salvamento',
    color: '#059669',
    icon: S('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v6M9 11h6"/>')
  },
  {
    key: 'evacuacion',
    label: 'Evacuación',
    color: '#EA580C',
    icon: S('<circle cx="15" cy="4" r="2"/><path d="m13.5 8-2.5 3 3 2 1 7"/><path d="m11 11-4 2-1 5"/><path d="M14 13h4"/>')
  }
]

/**
 * Campos numéricos de un grupo etario (page03, parte 1). En la app cada label
 * lleva SU icono (16) y SU color (`_camposGrupo`, `edan_page03.dart:322-338`):
 * heridos azul, fallecidos rojo, desaparecidos violeta; `Observaciones` usa el
 * color por defecto `#334155` y va sin icono (`_campoTitulo`, `:426`).
 */
const CAMPOS_GRUPO_ETARIO = [
  {
    key: 'heridos',
    label: 'N° Heridos',
    hint: 'Ej: 18',
    color: '#2563EB',
    icon: S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M12 11v5M9.5 13.5h5"/>')
  },
  {
    key: 'fallecidos',
    label: 'N° Fallecidos',
    hint: 'Ej: 6',
    color: '#C0392B',
    icon: S('<circle cx="10" cy="7" r="4"/><path d="M4 21v-2a4 4 0 0 1 4-4h2.5"/><path d="m16 16 5 5M21 16l-5 5"/>')
  },
  {
    key: 'desaparecidos',
    label: 'N° Desaparecidos',
    hint: 'Ej: 2',
    color: '#8B5CF6',
    icon: S('<circle cx="10" cy="7" r="4"/><path d="M4 21v-2a4 4 0 0 1 4-4h2"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="m20 20 1.5 1.5"/>')
  }
] as const

/* Hints textuales de page11, copiados de `edan_page11.dart` (cada checkbox
   despliega SU observación con este placeholder). */
const HINT_HU: Record<string, string> = {
  alimentos: 'Ej: víveres, agua potable',
  refugioVivienda: 'Ej: carpas, techo provisional',
  ropaCama: 'Ej: colchones, frazadas',
  articulosHigiene: 'Ej: jabón, papel, pasta dental',
  articulosCocina: 'Ej: ollas, vajilla, garrafa',
  prendasVestir: 'Ej: ropa por talla y edad',
  herramientas: 'Ej: palas, picos, carretillas',
  almacenamientoAgua: 'Ej: tanques, bidones',
  banos: 'Ej: baños portátiles, letrinas'
}

const NECESIDADES_HUMANITARIAS = [
  { key: 'alimentos', label: 'Alimentos', obs: 'obsAlimentos', icon: S('<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>') },
  { key: 'refugioVivienda', label: 'Refugio / vivienda', obs: 'obsRefugioVivienda', icon: ICONOS.vivienda },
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

/* La lista canónica de servicios vive en edanWizardRules (SERVICIOS_CANONICOS),
   que es la que respeta el orden y la re-siembra de la app. */
const SERVICIOS_INFO: Record<string, { etiqueta: string; icon: string }> = {
  energia_electrica: { etiqueta: 'Energía eléctrica', icon: S('<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>') },
  agua_potable: { etiqueta: 'Agua potable', icon: S('<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>') },
  alcantarillado: { etiqueta: 'Alcantarillado', icon: S('<path d="M2 6h20"/><path d="M6 6v12M10 6v12M14 6v12M18 6v12"/><path d="M2 18h20"/>') },
  gas_domiciliario: { etiqueta: 'Gas domiciliario', icon: S('<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>') },
  telecomunicaciones: { etiqueta: 'Telecomunicaciones', icon: S('<path d="M5 13a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 20 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>') }
}

/* ══════════════ FORM ══════════════ */

const form = reactive<any>({
  /* Identidad V2: `uuid_edan_localidad` la genera el cliente ANTES de crear
     (igual que la app). `id_local` queda solo como legado de lectura. */
  uuid_edan_localidad: uuidLocalidad.value,
  id_local: generarUUID(),
  id_edan_localidad: null,
  id_edan_localidad_estado: 1,
  id_usuario: auth.userId,
  /*
   * Ubicación del EDAN. Para los roles 6/7 se toma del token al enviar; el rol
   * 1 (superadmin) la elige en el formulario porque opera a nivel nacional.
   */
  id_departamento: null as number | null,
  id_provincia: null as number | null,
  id_municipio: null as number | null,
  id_tipo_evento: 0,
  /*
   * Nombre legible del evento elegido. Es LOCAL (el payload manda
   * `id_tipo_evento`): sirve para el grupo "MÁS FRECUENTES" y para los
   * borradores reabiertos cuyo id ya no está en el catálogo, igual que
   * `tipoEventoNombre` en la app (`edan_page01.dart:1042`).
   */
  tipo_evento_nombre: '',
  idTipoLocalidad: 0,
  tipo_localidad: '',
  /* La app arranca sin fecha y la exige en el bloqueo de página 1. */
  fecha_evento: '',
  fecha_llenado: today,
  /*
   * Ámbito y censo del lugar: son SOLO control local (en la app están en
   * `EdanLocalidad` como transitorios y NUNCA viajan al payload).
   */
  ambitoLugar: 'rural',
  viviendasCenso: 0,
  poblacionCenso: 0,
  hogaresCenso: 0,
  personasPorHogarCenso: null as number | null,
  codigoIneCenso: null as string | null,
  pphMunicipioCenso: null as number | null,
  pphMunicipioNombre: null as string | null,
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
      return { ...base, comunidad: form.localidad.nombre, danoParcial: 0, danoTotal: 0, necesidadesInmediatas: '', viviendas: [] as any[] }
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

/*
 * Como en la app: solo con hora Y AM/PM elegidos se produce `hora_evento`
 * (`edan_page01.dart:544-557`). Mientras falte alguno, el bloqueo
 * 'Página 1: indique la hora de ocurrencia (hora y AM/PM)' sigue activo.
 */
const horaValida = computed(() => !!hour12.value && !!ampm.value)

const horaEvento = computed(() => {
  if (!horaValida.value) return ''
  let h = parseInt(hour12.value, 10)
  if (ampm.value === 'PM' && h !== 12) h += 12
  if (ampm.value === 'AM' && h === 12) h = 0
  return `${String(h).padStart(2, '0')}:00`
})

/** Rol 1 (superadmin) opera a nivel nacional: elige la ubicación del EDAN. */
const esSuperadmin = computed(() => Number(auth.idRol) === 1)

/* Catálogos de la cascada nacional (solo se usan para rol 1). */
const geoDepartamentos = ref<Departamento[]>([])
const geoProvincias = ref<Provincia[]>([])
const geoMunicipios = ref<Municipio[]>([])
const cargandoGeo = ref(false)
const fallaGeo = ref('')

const nombreGeo = (lista: { id: number; nombre: string }[], id: any): string =>
  lista.find((x) => Number(x.id) === Number(id))?.nombre || ''

/** Ubicación que se muestra y se envía: elegida (rol 1) o del token (resto). */
const ubicacionFilas = computed(() => esSuperadmin.value
  ? [
      { label: 'Departamento', value: nombreGeo(geoDepartamentos.value, form.id_departamento) || form.departamento_nombre || '' },
      { label: 'Provincia', value: nombreGeo(geoProvincias.value, form.id_provincia) || form.provincia_nombre || '' },
      { label: 'Municipio', value: nombreGeo(geoMunicipios.value, form.id_municipio) || form.municipio_nombre || '' }
    ]
  : [
      { label: 'Departamento', value: auth.departamentoNombre || '' },
      { label: 'Provincia', value: auth.provinciaNombre || '' },
      { label: 'Municipio', value: auth.municipioNombre || '' }
    ])

/** Caja informativa de los roles 6/7 (el rol 1 usa selects en su lugar). */
const geoFilas = ubicacionFilas

const responsableFilas = computed(() => {
  // Se lee `form.responsable` (lo que viaja en el payload), con el token como
  // respaldo: así la tarjeta y la validación de "Sección completada" coinciden.
  const r = form.responsable
  const filas = [
    { label: 'Nombre', value: r?.nombre || auth.nombre || '' },
    { label: 'Cargo', value: r?.cargo || auth.cargo || auth.rol || '' },
    { label: 'Teléfono', value: r?.fono || auth.celular || '' },
    { label: 'Carnet', value: auth.carnet || '' },
    { label: 'Correo', value: r?.correo || auth.correo || '' }
  ]
  /*
   * Geografía del responsable. En la app (page13) salen Departamento/Provincia/
   * Municipio del token; para el superadmin (rol 1) el token no trae geografía,
   * así que como excepción se repite la ubicación elegida del EDAN.
   */
  filas.push(...ubicacionFilas.value)
  return filas
})

/**
 * Page13 de la app (`edan_page13.dart:22-25`): los campos VACÍOS del
 * responsable se rellenan desde el token antes de validar/enviar. La tarjeta
 * del paso lee `auth`, pero `seccionCompleta` valida `form.responsable`; sin
 * este espejo, al editar un EDAN de otro usuario el paso quedaba "Pendiente"
 * aunque mostrara Nombre y Cargo.
 */
function asegurarResponsable() {
  const r = form.responsable
  if (!r) return
  if (!String(r.nombre || '').trim()) r.nombre = auth.nombre || ''
  if (!String(r.cargo || '').trim()) r.cargo = auth.cargo || auth.rol || ''
  if (!String(r.fono || '').trim()) r.fono = auth.celular || ''
  if (!String(r.correo || '').trim()) r.correo = auth.correo || ''
}

/* ══════════════ LUGAR DEL EDAN (ámbito + censo) ══════════════
 *
 * Réplica de `edan_page01.dart` (rama feat/ajustes-finales-2026-11-15):
 *  - Ámbito Urbano/Rural, default RURAL, transitorio (no viaja al payload).
 *  - Urbana → `censo/manzanos/por-nombr?_municipio` (clave `poblacion`)
 *    Rural → `comunidades?_municipio&limit=500` (clave `personas`)
 *    La app lee `personas ?? poblacion`; aquí igual, porque los dos listados
 *    difieren en ese nombre (verificado en vivo el 2026-11-15).
 *  - Se baja el municipio COMPLETO una vez y la búsqueda es local (tope de
 *    pintado 50, `_kMaxItemsLista`).
 *  - Elegir un lugar guarda su censo; editar el texto lo limpia.
 *  - "Otro" no abre diálogo: el texto del campo es el nombre final.
 */

/** Tope SOLO de lo que se pinta (no de búsqueda) — `_kMaxItemsLista` de la app. */
const MAX_LUGARES_PINTADOS = 50

const mostrarLugares = ref(false)
const cargandoLugares = ref(false)
const lugares = ref<any[]>([])
const nombreSeleccionado = ref<string | null>(null)
const mostrarTodosTipos = ref(false)
/** Motivo visible de un listado de lugares vacío (red / sin municipio). */
const fallaLugares = ref('')
const sinMunicipio = ref(false)
/** Secuencia: invalida respuestas tardías al cambiar de ámbito (mezcla rural/urbano). */
let cargaLugaresSeq = 0

/** Tipos prioritarios por departamento (mapa literal de `edan_page01.dart:49-59`). */
const TIPOS_PRIORITARIOS: Record<string, string[]> = {
  'la paz': ['Ayllu', 'Comunidad', 'OTB', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  oruro: ['Ayllu', 'Comunidad', 'OTB', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  'potosí': ['Ayllu', 'Comunidad', 'OTB', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  cochabamba: ['Comunidad', 'OTB', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  chuquisaca: ['Comunidad', 'OTB', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  tarija: ['Comunidad', 'Capitanía', 'Territorio indígena', 'TIOC/TCO', 'OTB', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  'santa cruz': ['Capitanía', 'Territorio indígena', 'TIOC/TCO', 'Comunidad', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  beni: ['Capitanía', 'Territorio indígena', 'TIOC/TCO', 'Comunidad', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria'],
  pando: ['Capitanía', 'Territorio indígena', 'TIOC/TCO', 'Comunidad', 'Barrio', 'Zona', 'Distrito', 'Localidad', 'Central agraria']
}

const tiposLocalidadVisibles = computed(() => {
  const todos = catalogos.tiposLocalidad
  // El superadmin opera a nivel nacional: siempre ve el catálogo completo.
  if (esSuperadmin.value || mostrarTodosTipos.value) return todos
  const dep = String(auth.departamentoNombre || '').toLowerCase()
  const prioritarios = TIPOS_PRIORITARIOS[dep]
  if (!prioritarios) return todos
  const set = new Set(prioritarios.map((p) => p.toLowerCase()))
  const filtrados = todos.filter((t) => set.has(String(t.nombre).toLowerCase()))
  // La app solo aplica el filtro si queda algo (`filtrados.isNotEmpty`).
  return filtrados.length ? filtrados : todos
})

/** Búsqueda local, idéntica a la app: minúsculas, `contains`, sin quitar tildes. */
const lugaresFiltrados = computed(() => {
  const texto = String(form.localidad.nombre || '').trim().toLowerCase()
  if (!texto) return lugares.value
  return lugares.value.filter(
    (e) => String(e.nombre ?? '').toLowerCase().includes(texto)
  )
})
const lugaresVisibles = computed(() => lugaresFiltrados.value.slice(0, MAX_LUGARES_PINTADOS))
const totalFiltrados = computed(() => lugaresFiltrados.value.length)
/** Resumen compacto bajo el campo: solo con selección real del listado. */
const resumenCensoLugar = computed(() => {
  if (!nombreSeleccionado.value) return ''
  const partes: string[] = []
  if ((form.poblacionCenso || 0) > 0) partes.push(`Población: ${form.poblacionCenso}`)
  if ((form.hogaresCenso || 0) > 0) partes.push(`Hogares: ${form.hogaresCenso}`)
  if ((form.personasPorHogarCenso || 0) > 0) partes.push(`Integrantes/hogar: ${form.personasPorHogarCenso}`)
  return partes.join('  ·  ')
})

function limpiarCensoLugar() {
  form.viviendasCenso = 0
  form.poblacionCenso = 0
  form.hogaresCenso = 0
  form.personasPorHogarCenso = null
  form.codigoIneCenso = null
}

/* ══════════════ UBICACIÓN NACIONAL (rol 1) ══════════════
 *
 * Los roles 6/7 heredan departamento/provincia/municipio del token; el
 * superadmin no tiene geografía fija, así que la elige aquí y ese valor es el
 * que viaja en el payload. El resto de roles conserva el comportamiento
 * anterior sin cambios.
 */

async function cargarDepartamentosGeo() {
  if (!esSuperadmin.value || geoDepartamentos.value.length) return
  cargandoGeo.value = true
  fallaGeo.value = ''
  try {
    geoDepartamentos.value = await catalogosService.getDepartamentos()
  } catch (e: any) {
    fallaGeo.value = `No se pudieron cargar los departamentos. ${mensajeError(e)}`
  } finally {
    cargandoGeo.value = false
  }
}

async function cargarProvinciasGeo(idDepartamento: number) {
  geoProvincias.value = []
  geoMunicipios.value = []
  if (!idDepartamento) return
  cargandoGeo.value = true
  fallaGeo.value = ''
  try {
    geoProvincias.value = await catalogosService.getProvincias(idDepartamento)
  } catch (e: any) {
    fallaGeo.value = `No se pudieron cargar las provincias. ${mensajeError(e)}`
  } finally {
    cargandoGeo.value = false
  }
}

async function cargarMunicipiosGeo(idProvincia: number, idDepartamento: number) {
  geoMunicipios.value = []
  if (!idProvincia || !idDepartamento) return
  cargandoGeo.value = true
  fallaGeo.value = ''
  try {
    geoMunicipios.value = await catalogosService.getMunicipios(idProvincia, idDepartamento)
  } catch (e: any) {
    fallaGeo.value = `No se pudieron cargar los municipios. ${mensajeError(e)}`
  } finally {
    cargandoGeo.value = false
  }
}

/*
 * Cambiar de departamento/provincia/municipio invalida el lugar elegido: no
 * puede quedar una comunidad de un municipio distinto en el formulario. Se
 * limpia el nombre y el censo, y se descarta cualquier carga en vuelo.
 */
function reiniciarLugar() {
  cargaLugaresSeq += 1
  nombreSeleccionado.value = null
  limpiarCensoLugar()
  lugares.value = []
  mostrarLugares.value = false
  fallaLugares.value = ''
  sinMunicipio.value = false
  form.pphMunicipioCenso = null
  form.pphMunicipioNombre = null
  form.localidad.nombre = ''
}

async function onCambioDepartamento() {
  form.id_provincia = null
  form.id_municipio = null
  reiniciarLugar()
  await cargarProvinciasGeo(Number(form.id_departamento) || 0)
}

async function onCambioProvincia() {
  form.id_municipio = null
  reiniciarLugar()
  await cargarMunicipiosGeo(Number(form.id_provincia) || 0, Number(form.id_departamento) || 0)
}

function onCambioMunicipio() {
  reiniciarLugar()
  if (municipioLugar()) void cargarLugares()
}

/**
 * Reabrir un EDAN como superadmin: preselecciona la geografía que trae el
 * documento. Si es un registro viejo sin provincia/departamento, se derivan del
 * municipio con el catálogo nacional (el servidor hace lo mismo al guardar).
 */
async function sincronizarGeoDesdeDocumento() {
  if (form.id_municipio && (!form.id_departamento || !form.id_provincia)) {
    try {
      const todos = await catalogosService.getTodosMunicipios()
      const mun = todos.find((m) => Number(m.id) === Number(form.id_municipio))
      if (mun) {
        form.id_departamento = form.id_departamento ?? mun.id_departamento
        form.id_provincia = form.id_provincia ?? mun.id_provincia
      }
    } catch {
      /* Sin catálogo nacional: el usuario elige la ubicación a mano. */
    }
  }
  if (!form.id_departamento) return
  await cargarProvinciasGeo(Number(form.id_departamento))
  if (!form.id_provincia) return
  await cargarMunicipiosGeo(Number(form.id_provincia), Number(form.id_departamento))
  if (form.id_municipio && !geoMunicipios.value.some((m) => Number(m.id) === Number(form.id_municipio))) {
    // Municipio fuera de la provincia guardada: se corrige con el catálogo.
    try {
      const todos = await catalogosService.getTodosMunicipios()
      const mun = todos.find((m) => Number(m.id) === Number(form.id_municipio))
      if (mun) {
        form.id_departamento = mun.id_departamento
        form.id_provincia = mun.id_provincia
        await cargarProvinciasGeo(Number(mun.id_departamento))
        await cargarMunicipiosGeo(Number(mun.id_provincia), Number(mun.id_departamento))
      }
    } catch {
      /* Se deja la selección tal como vino del documento. */
    }
  }
}

/**
 * El municipio de trabajo: el elegido por el superadmin o, para los roles
 * 6/7, el del token (`edan_page01.dart:118-125` usa el token cuando falta).
 */
function municipioLugar(): number | null {
  if (esSuperadmin.value) return Number(form.id_municipio) || null
  return Number(auth.idMunicipio) || null
}

async function cargarLugares() {
  const idMun = municipioLugar()
  if (!idMun) {
    /*
     * Sin municipio no hay nada que consultar. La app tampoco puede (toma el
     * municipio del token, `edan_page01.dart:118-125`), pero aquí eso se DECÍA
     * con un `return` mudo y el panel quedaba vacío sin explicación.
     */
    lugares.value = []
    fallaLugares.value = ''
    sinMunicipio.value = true
    return
  }
  sinMunicipio.value = false
  const seq = ++cargaLugaresSeq
  const urbano = form.ambitoLugar === 'urbano'
  cargandoLugares.value = true
  try {
    const data: UnidadCenso[] = urbano
      ? await censoService.manzanosPorMunicipio(idMun)
      : await censoService.comunidadesPorMunicipio(idMun)
    if (seq !== cargaLugaresSeq) return
    lugares.value = [...(data || [])].sort((a, b) =>
      String(a?.nombre ?? '').localeCompare(String(b?.nombre ?? ''))
    )
    fallaLugares.value = ''
  } catch (e: any) {
    /*
     * Sin red: el panel queda con "Sin coincidencias" + Otro, como en la app,
     * pero ahora con el motivo a la vista (antes se tragaba en silencio).
     */
    if (seq === cargaLugaresSeq) {
      lugares.value = []
      fallaLugares.value = mensajeError(e)
    }
  } finally {
    if (seq === cargaLugaresSeq) {
      cargandoLugares.value = false
      restaurarCensoDesdeCatalogo()
    }
  }
}

/** Por qué el panel de lugares está vacío (texto visible, no consola). */
const razonLugaresVacios = computed(() => {
  if (cargandoLugares.value || lugares.value.length) return ''
  if (sinMunicipio.value)
    return esSuperadmin.value
      ? 'Seleccione el municipio para cargar los lugares, o escriba el nombre y presione «Otro».'
      : 'Su usuario no tiene municipio asignado: escriba el nombre del lugar y presione «Otro».'
  if (fallaLugares.value)
    return `No se pudo cargar el listado del municipio. ${fallaLugares.value}`
  return 'El municipio no trae lugares en el censo: escriba el nombre y presione «Otro».'
})

/**
 * Al cambiar de ámbito: limpia selección y censo, conserva el TEXTO (queda como
 * "Otro") y recarga la lista (`_onAmbitoCambiado`).
 */
function cambiarAmbito(ambito: 'urbano' | 'rural') {
  if (form.ambitoLugar === ambito) return
  form.ambitoLugar = ambito
  nombreSeleccionado.value = null
  limpiarCensoLugar()
  lugares.value = []
  mostrarLugares.value = true
  void cargarLugares()
}

/**
 * La app abre el listado al tocar el campo (`onTap`, `edan_page01.dart:614`) y
 * la lista ya viene descargada desde `initState`. Acá, además, si por cualquier
 * motivo llega vacía se baja en ese momento: el usuario nunca debe ver un panel
 * sin opciones sin saber por qué.
 */
function alEnfocarLugar() {
  mostrarLugares.value = true
  if (!lugares.value.length && !cargandoLugares.value) void cargarLugares()
}

/** Flecha del campo: abre/cierra el panel y, si está vacío, baja el listado. */
function toggleLugares() {
  mostrarLugares.value = !mostrarLugares.value
  if (mostrarLugares.value && !lugares.value.length && !cargandoLugares.value) void cargarLugares()
}

function seleccionarLugar(item: any) {
  const nombre = String(item?.nombre ?? '')
  mostrarLugares.value = false
  nombreSeleccionado.value = nombre
  form.localidad.nombre = nombre
  form.ambitoLugar = form.ambitoLugar === 'urbano' ? 'urbano' : 'rural'
  form.viviendasCenso = Number(item?.viviendas) || 0
  // MANZANOS: `poblacion` · COMUNIDADES: `personas` (la app hace lo mismo).
  form.poblacionCenso = Number(item?.personas ?? item?.poblacion) || 0
  form.hogaresCenso = Number(item?.hogares) || 0
  // La app guarda el promedio como ENTERO (`?.toInt()`, edan_page01.dart:849-850):
  // con 4.4 calcula familias sobre 4, y ese redondeo cambia el número que ve el
  // usuario. Se trunca igual para no desviarse del cálculo de la app.
  form.personasPorHogarCenso =
    item?.personas_por_hogar == null ? null : Math.trunc(Number(item.personas_por_hogar)) || null
  form.codigoIneCenso = form.ambitoLugar === 'rural' ? (item?.codigo_ine ? String(item.codigo_ine) : null) : null

  // Rural con código INE: refinar el censo con el endpoint específico.
  if (form.ambitoLugar === 'rural' && form.codigoIneCenso) void refrescarComunidad(form.codigoIneCenso)
  // Sector sin promedio propio: dejar listo el del municipio para page02.
  if ((form.personasPorHogarCenso || 0) <= 0) void asegurarPphMunicipio()
}

/** "Otro" sin diálogo: el texto del campo ES el nombre final. */
function confirmarOtro() {
  const texto = String(form.localidad.nombre || '').trim()
  mostrarLugares.value = false
  nombreSeleccionado.value = null
  limpiarCensoLugar()
  if (texto) form.localidad.nombre = texto
  void asegurarPphMunicipio()
}

/** Editar el nombre tras seleccionar un lugar invalida el censo de ese lugar. */
function onNombreEditado() {  mostrarLugares.value = true
  const v = String(form.localidad.nombre || '')
  if (nombreSeleccionado.value !== null && v !== nombreSeleccionado.value) {
    nombreSeleccionado.value = null
    limpiarCensoLugar()
  }
}

async function refrescarComunidad(codigoIne: string) {
  try {
    const data: any = await censoService.poblacionComunidad(codigoIne)
    if (!data) return
    if (data.viviendas != null) form.viviendasCenso = Number(data.viviendas) || 0
    if (data.poblacion != null) form.poblacionCenso = Number(data.poblacion) || 0
    if (data.hogares != null) form.hogaresCenso = Number(data.hogares) || 0
    // Entero, como `(data['personas_por_hogar'] as num?)?.toInt()` de la app.
    if (data.personas_por_hogar != null) {
      form.personasPorHogarCenso = Math.trunc(Number(data.personas_por_hogar)) || null
    }
  } catch { /* silencioso, como la app */ }
}

/**
 * Promedio de personas por hogar del MUNICIPIO (respaldo de page02).
 * Antes llamaba directo a la red sin caché, así que al recargar se perdía el
 * promedio real y el cálculo caía al nacional (5). Ahora usa la misma cascada
 * de la app: RAM → localStorage → API (`getCensoMunicipio`).
 */
async function asegurarPphMunicipio() {
  const idMun = municipioLugar()
  if (!idMun) return
  if ((form.pphMunicipioCenso || 0) > 0) return
  const m = await getCensoMunicipio(idMun)
  if (!m) return
  // Entero, como `(m['personas_por_hogar'] as num?)?.toInt()` (edan_page02.dart:86).
  form.pphMunicipioCenso = m.personas_por_hogar != null ? Math.trunc(m.personas_por_hogar) : null
  form.pphMunicipioNombre = m.nombre
}

/**
 * Reabriendo un borrador el censo es transitorio y se perdió: se restaura por
 * igualdad exacta de nombre contra la lista ya cargada (`_restaurarCensoDesdeCatalogo`).
 */
function restaurarCensoDesdeCatalogo() {
  const nombre = String(form.localidad.nombre || '').trim()
  if (!nombre || nombreSeleccionado.value !== null) return
  const yaTieneCenso =
    (form.viviendasCenso || 0) > 0 || (form.poblacionCenso || 0) > 0 ||
    (form.hogaresCenso || 0) > 0 || (form.personasPorHogarCenso || 0) > 0
  if (yaTieneCenso) return
  const n = nombre.toLowerCase()
  const hit = lugares.value.find((e) => String(e?.nombre ?? '').trim().toLowerCase() === n)
  if (hit) seleccionarLugar(hit)
}

/**
 * Inferencia de ámbito al reabrir (`_inferirAmbitoDesdeNombreGuardado`):
 * urbano solo si el nombre está en manzanos y NO en comunidades. Sin catálogo
 * local (aquí, sin lista cargada) no se toca nada → default rural.
 */
async function inferirAmbitoDesdeNombre() {
  const nombre = String(form.localidad.nombre || '').trim().toLowerCase()
  const idMun = municipioLugar()
  if (!nombre || !idMun) return
  try {
    const manz = await censoService.manzanosPorMunicipio(idMun)
    const esManzana = (manz || []).some((e) => String(e?.nombre ?? '').trim().toLowerCase() === nombre)
    if (!esManzana) return
    const com = await censoService.comunidadesPorMunicipio(idMun)
    const esComunidad = (com || []).some((e) => String(e?.nombre ?? '').trim().toLowerCase() === nombre)
    if (esComunidad) return // ambiguo: queda el default rural
    form.ambitoLugar = 'urbano'
    lugares.value = [...(manz || [])].sort((a, b) =>
      String(a?.nombre ?? '').localeCompare(String(b?.nombre ?? ''))
    )
  } catch { /* silencioso */ }
}

/* ══════════════ EVENTO EXTREMO (recurrencia por usuario) ══════════════
 *
 * La app guarda la recurrencia en SharedPreferences por usuario
 * (`_claveFrecuencia`, edan_page01.dart:882-915) y la recarga al entrar a la
 * página (`_cargarFrecuenciaEventos`, línea 157). Acá vive en localStorage,
 * clave `edan:evento_frecuencia:<userId>`, así que "MÁS FRECUENTES" sobrevive
 * a recargar la pestaña.
 */
const freqEventos = ref<FrecuenciaEventos>({})

/** `_cargarFrecuenciaEventos()` de la app. */
function cargarFrecuencia() {
  freqEventos.value = cargarFrecuenciaEventos(auth.userId)
}

const eventosAlfabetico = computed(() =>
  [...catalogos.tiposEvento].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)))
)
/** Top 5 por cantidad con desempate alfabético (`edan_page01.dart:993-1001`). */
const eventosTop = computed(() => topFrecuentes(eventosAlfabetico.value, freqEventos.value))
const eventosOtros = computed(() => {
  if (!eventosTop.value.length) return []
  const top = new Set(eventosTop.value.map((e) => e.id_tipo_evento))
  return eventosAlfabetico.value.filter((e) => !top.has(e.id_tipo_evento))
})

/**
 * Valor huérfano: un borrador reabierto puede traer un `id_tipo_evento` que ya
 * no está en el catálogo. La app agrega el item para que el dropdown no
 * explote (`edan_page01.dart:1017-1022`); acá se pinta como option aparte.
 */
const eventoHuerfano = computed(() => {
  const id = Number(form.id_tipo_evento)
  if (!id) return null
  if (catalogos.tiposEvento.some((e) => e.id_tipo_evento === id)) return null
  return { id, nombre: form.tipo_evento_nombre || `Evento #${id}` }
})

function onEventoChange(e: Event) {
  const id = Number((e.target as HTMLSelectElement).value)
  if (!id) return
  const hit = catalogos.tiposEvento.find((x) => x.id_tipo_evento === id)
  if (!hit) return
  form.id_tipo_evento = id
  form.tipo_evento_nombre = hit.nombre
  // Recurrencia local: esta elección sube al grupo "Más frecuentes"
  // (edan_page01.dart:1036-1040).
  freqEventos.value[id] = (freqEventos.value[id] || 0) + 1
  guardarFrecuenciaEventos(auth.userId, freqEventos.value)
}

/** Rango mínimo de fecha: 2 años hacia atrás (`firstDate = now.year - 2`). */
const fechaMin = computed(() => {
  const d = new Date()
  d.setFullYear(d.getFullYear() - 2)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
})

/* ══════════════ PAGE02: aviso de censo y familias automáticas ══════════════
 *
 * Réplica de `edan_page02.dart`:
 *  - `superaCenso = censo>0 && poblacion>censo` → rojo **no bloqueante**
 *    ('La cantidad es mayor a la registrada en el censo 2024 (N)').
 *  - Familias afectadas = ⌈población ÷ pph⌉, con pph sector > municipio > 5.
 *  - Solo un valor DISTINTO del calculado pasa a manual (el mismo número
 *    reescrito no desactiva el automático).
 */

const defAbiertas = ref(false)
const familiasManual = ref(false)
const textoFuentePph = ref('')
let ultimoAutoFamilias = ''

const pphActual = computed(() =>
  resolverPph(
    form.personasPorHogarCenso,
    form.pphMunicipioCenso,
    form.localidad?.nombre || '',
    form.ambitoLugar === 'urbano' ? 'urbano' : 'rural',
    form.pphMunicipioNombre
  )
)

const superaCenso = computed(
  () => (form.poblacionCenso || 0) > 0 && Number(form.totalPoblacionAfectada) > Number(form.poblacionCenso)
)
const avisoSuperaCenso = computed(
  () => `La cantidad es mayor a la registrada en el censo 2024 (${form.poblacionCenso})`
)

const refHogaresLugar = computed(() => {
  const hogares = Math.max(0, Math.trunc(Number(form.hogaresCenso) || 0))
  const pobCenso = Math.max(0, Math.trunc(Number(form.poblacionCenso) || 0))
  const { pph } = pphActual.value
  if (hogares > 0) return { max: hogares, fuente: 'hogares del lugar (Censo 2024)' }
  if (pobCenso > 0 && pph > 0) return { max: Math.ceil(pobCenso / pph), fuente: `estimado por población del lugar (Censo 2024) ÷ ${pph}` }
  return { max: 0, fuente: '' }
})

const avisoDamnificadas = computed(() => {
  const damn = Math.max(0, Math.trunc(Number(form.totalFamiliasDamnificadas) || 0))
  const { max } = refHogaresLugar.value
  if (max > 0 && damn > max) return `No puede superar los hogares/familias del lugar según Censo 2024 (${max}).`
  return ''
})

const ayudaDamnificadas = computed(() => {
  const { max, fuente } = refHogaresLugar.value
  if (max > 0) return `Referencia Censo 2024: máximo ${max} hogares/familias (${fuente}).`
  // Sin referencia confiable: advertencia suave, no bloqueo.
  const damn = Math.max(0, Math.trunc(Number(form.totalFamiliasDamnificadas) || 0))
  if (damn > 0) return 'Sin referencia de hogares del Censo 2024 para este lugar. Verifique que no supere los hogares reales.'
  return ''
})

/**
 * `FilteringTextInputFormatter.digitsOnly` de los tres campos de page02
 * (`edan_page02.dart:186,197,222`): el formateador de la app **elimina** el
 * carácter no dígito, así que "1.5" termina siendo 15. Se replica igual.
 */
function soloDigitos(v: string): string {
  return String(v ?? '').replace(/\D/g, '')
}

/**
 * Entrada numérica entera para cualquier campo (page02 y page03): limpia el
 * input y escribe en el modelo, igual que `digitsOnly` + `int.tryParse` de la
 * app (`edan_page02.dart:186,197,222`; `edan_page03.dart:416,324`).
 */
function onEnteroInput(destino: Record<string, any>, clave: string, e: Event) {
  const input = e.target as HTMLInputElement
  const limpio = soloDigitos(input.value)
  if (limpio !== input.value) input.value = limpio
  destino[clave] = Number(limpio) || 0
}

function autosugerirFamilias(poblacion: number) {
  if (familiasManual.value) return
  const { pph, texto } = pphActual.value
  const auto = calcularFamiliasAfectadas(poblacion, pph)
  ultimoAutoFamilias = auto ? String(auto) : ''
  textoFuentePph.value = poblacion > 0 ? texto : ''
  /*
   * `texto = poblacion <= 0 ? '' : …` y luego se escribe en el campo
   * (`edan_page02.dart:141-145`), o sea: borrar la población LIMPIA las
   * familias calculadas. Acá se hacía `if (poblacion > 0)` y el valor viejo
   * se quedaba pegado.
   */
  form.totalFamiliasAfectadas = auto
}

function onPoblacionInput(e: Event) {
  const input = e.target as HTMLInputElement
  const limpio = soloDigitos(input.value)
  if (limpio !== input.value) input.value = limpio
  const v = Number(limpio) || 0
  form.totalPoblacionAfectada = v
  autosugerirFamilias(v)
}

function onFamiliasInput(e: Event) {
  const input = e.target as HTMLInputElement
  const limpio = soloDigitos(input.value)
  if (limpio !== input.value) input.value = limpio
  form.totalFamiliasAfectadas = Number(limpio) || 0
  // "manual" solo si el número difiere del último cálculo automático.
  familiasManual.value = limpio.trim() !== '' && limpio.trim() !== ultimoAutoFamilias
  if (familiasManual.value) textoFuentePph.value = ''
}

/** Familias damnificadas: mismo control de entrada, sin autocálculo. */
function onDamnificadasInput(e: Event) {
  const input = e.target as HTMLInputElement
  const limpio = soloDigitos(input.value)
  if (limpio !== input.value) input.value = limpio
  form.totalFamiliasDamnificadas = Number(limpio) || 0
}

/**
 * Al entrar en page02 (`_asegurarYAutocalcular`, `edan_page02.dart:74-97`):
 *  - traer el promedio del municipio si el sector no trajo el suyo;
 *  - autocalcular **solo si el campo está vacío**: en un borrador reabierto con
 *    familias ya guardadas la app NO lo pisa (`:92 _familiasAfectadas.text.isEmpty`);
 *  - aun sin cálculo, pintar la fuente si ya había texto.
 */
watch(
  () => currentKey.value,
  (k) => {
    if (k !== 'poblacion') return
    const poblacion = Number(form.totalPoblacionAfectada) || 0
    const necesitaMunicipio =
      (form.personasPorHogarCenso || 0) <= 0 && (form.pphMunicipioCenso || 0) <= 0

    /*
     * `familiasVacias` se evalúa DESPUÉS de la espera, igual que la app
     * (`_familiasAfectadas.text.isEmpty` se mira en `:91-93`, tras el `await`
     * de `getCensoMunicipio`): así no se pisa un valor que el usuario escribió
     * mientras bajaba el promedio.
     */
    const despues = () => {
      const familiasVacias = !String(form.totalFamiliasAfectadas ?? '').trim() || Number(form.totalFamiliasAfectadas) <= 0
      if (!familiasManual.value && poblacion > 0 && familiasVacias) {
        autosugerirFamilias(poblacion)
      }
    }

    if (necesitaMunicipio) void asegurarPphMunicipio().then(despues)
    else despues()
  }
)

/* ══════════════ Avisos de coherencia (ámbar, no bloqueantes) ══════════════ */

const avisoCoherenciaGrupos = computed(() => avisoCoherencia('impacto-poblacion', form))
const avisoCoherenciaSalud = computed(() => avisoCoherencia('salud', form))
const avisoCoherenciaEducacion = computed(() => avisoCoherencia('educacion', form))
const avisoCoherenciaProteccion = computed(() => avisoCoherencia('proteccion', form))

/** Un grupo vulnerable se muestra abierto si está marcado o ya tiene datos. */
function vulnerableVisible(v: any): boolean {
  if (v?._expandido) return true
  return !!v?.marcado || (Number(v?.mujeres) || 0) > 0 || (Number(v?.hombres) || 0) > 0 ||
    v?.apoyoPsicologico === true || v?.reposicionDocumentos === true ||
    !!String(v?.observaciones || '').trim()
}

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

/**
 * Los 5 servicios canónicos SIEMPRE presentes y en orden, como re-siembra la
 * app al abrir page06 (`edan_page06.dart:52-77`): se conservan las filas ya
 * creadas (uuid / foto / coordenadas) y solo se generan las que falten.
 */
function asegurarServicios() {
  const porTipo = new Map<string, any>(
    (form.serviciosBasicos || []).map((s: any) => [String(s.tipo), s])
  )
  const nuevo: any[] = []
  for (const tipo of SERVICIOS_CANONICOS) {
    const hit = porTipo.get(tipo)
    if (hit) {
      nuevo.push(hit)
      porTipo.delete(tipo)
      continue
    }
    nuevo.push({
      ...nuevaSeccion(),
      tipo,
      afectado: false,
      danoParcial: false,
      danoTotal: false,
      necesidadesInmediatas: '',
      observaciones: '',
      coordenadaLat: null,
      coordenadaLon: null
    })
  }
  // Tipos fuera del catálogo (documentos importados): al final, como en la app.
  for (const extra of porTipo.values()) nuevo.push(extra)
  form.serviciosBasicos = nuevo
}

function onToggleImpacto(key: string, value: boolean) {
  const demografico = key === 'poblacion' || key === 'proteccion'

  form.localidad.impactos[key] = value
  // «En población» y «Necesidades en protección» se marcan/desmarcan JUNTOS
  // (`_toggleDemograficos` de la app, page01:1166-1181).
  if (demografico) {
    form.localidad.impactos.poblacion = value
    form.localidad.impactos.proteccion = value
  }

  if (value) {
    if (key === 'servicios') asegurarServicios()
    if (demografico) {
      syncGruposEtarios()
      syncVulnerables()
    }
    return
  }

  /*
   * Destildar DESTRUYE los datos del grupo: la app hace `vaciarSecciones` +
   * `purgarSecciones`, porque el grupo manda (`grup_* false ⇒ sus filas no
   * viajan`). Aquí se limpia el modelo y se encola el DELETE de lo que ya
   * estaba sincronizado en el servidor.
   */
  const claves = demografico ? ['poblacion', 'proteccion'] : [key]
  for (const k of claves) {
    for (const borrada of limpiarSeccionesDeGrupo(form, k, filasServidor)) {
      pendientesEliminar.push(borrada)
      filasServidor = filasServidor.filter((f) => f.uuidRegistro !== borrada.uuidRegistro)
    }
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
  // Espejo de `edan_page06.dart:177-186`: limpia daño/necesidades/observaciones
  // y NO toca foto ni coordenadas (una fila desmarcada con foto sigue contando).
  aplicarToggleServicio(s, v)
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
  /*
   * `_personal = medicos>0 || enfermeras>0 || otros>0` (`edan_page04.dart:102-104`).
   * La marca NO viaja al server (es solo control del diálogo), así que al
   * reabrir un establecimiento guardado hay que deducirla otra vez: sin esto el
   * switch aparecía apagado con los números cargados, y el cero de
   * `commitEditor` (`.dart:200-203`) se los habría borrado al pulsar Guardar.
   */
  if (tipo === 'salud') {
    item.personal =
      Number(item.medicosAfectados) > 0 ||
      Number(item.enfermerasAfectados) > 0 ||
      Number(item.otrosAfectados) > 0
  }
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
    /*
     * Salud: el "Guardar" de la app nunca está apagado; la validación se hace al
     * pulsar y avisa `No hay datos para guardar` cerrando el diálogo
     * (`edan_page04.dart:175-188`). Ese camino está en `commitEditor`.
     */
    case 'salud': return true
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

  /*
   * Salud, igual que el `onPressed` del diálogo (`edan_page04.dart:176-188`):
   *  - sin nombre Y sin localidad → aviso `No hay datos para guardar` y el
   *    diálogo se CIERRA sin guardar (`Navigator.pop(ctx, false)`);
   *  - si `¿Existe personal de salud afectada?` está apagado, los tres conteos
   *    se van a cero (`:200-203`) para que no queden números huérfanos.
   */
  if (editor.tipo === 'salud') {
    const sinNombre = !String(item.nombreEstablecimiento || '').trim()
    const sinLocalidad = !String(item.comunidad || '').trim()
    if (sinNombre && sinLocalidad) {
      toastShow('No hay datos para guardar', true)
      cerrarEditor()
      return
    }
    if (!item.personal) {
      item.medicosAfectados = 0
      item.enfermerasAfectados = 0
      item.otrosAfectados = 0
    }
  }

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

/**
 * El "Siguiente" de esta página se bloquea con al menos una HIJA registrada,
 * no con los contadores legacy (`edan_secciones_registry.dart:439-448`, el
 * bug 2026-11-02). `bloqueosPaso` ya lo aplica.
 */
/* ══════════════════════════════════════════════════════════════════
   PAGE08 — UN padre + N viviendas HIJAS (`edan_page08.dart` / `edan_vivienda_sheet.dart`)

   El modelo del server es 1:1 en la cabecera (`danos_vivienda` objeto) con las
   viviendas anidadas en `viviendas[]`, cada hija con su propio `uuid_registro`
   y su foto (`tipo_entidad = 'vivienda'`). Los contadores parcial/total son
   DERIVADOS de las hijas y de solo lectura; sin hijas se conservan los números
   legacy del borrador viejo.
   ══════════════════════════════════════════════════════════════════ */

const OPCIONES_TIPO_VIVIENDA = [
  { label: 'TOTAL', value: 'total' },
  { label: 'PARCIAL', value: 'parcial' }
]

/** El padre es perezoso: no existe hasta que el usuario captura algo (`_fila = null`). */
function asegurarFilaVivienda(): any {
  if (!Array.isArray(form.danosVivienda) || !form.danosVivienda.length) {
    form.danosVivienda = [crearItem('vivienda')]
  }
  return form.danosVivienda[0]
}

const vivPadre = computed<any | null>(() =>
  Array.isArray(form.danosVivienda) && form.danosVivienda.length ? form.danosVivienda[0] : null
)
const viviendasLista = computed<any[]>(() => vivPadre.value?.viviendas || [])

/** Contadores derivados de las hijas; sin hijas, los valores legacy manuales. */
const contadoresVivienda = computed(() => {
  const hijas = viviendasLista.value
  if (hijas.length) {
    return {
      total: hijas.filter((h: any) => String(h.tipoDano) === 'total').length,
      parcial: hijas.filter((h: any) => String(h.tipoDano) === 'parcial').length
    }
  }
  return {
    total: Number(vivPadre.value?.danoTotal) || 0,
    parcial: Number(vivPadre.value?.danoParcial) || 0
  }
})

/** El primer carácter materializa el padre (app: `onChanged: _asegurarFila().comunidad = v`). */
function onVivCampo(campo: string, e: Event) {
  const padre = asegurarFilaVivienda()
  padre[campo] = (e.target as HTMLInputElement).value
}

const vivEditor = reactive<{ open: boolean; index: number; esNuevo: boolean; item: any; error: string }>({
  open: false, index: -1, esNuevo: false, item: null, error: ''
})

function abrirVivienda(i: number) {
  let item: any
  if (i < 0) {
    // `uuid_registro` nace ANTES de la foto, como en `_agregarVivienda`
    // (el registro de la foto se asocia a ese uuid).
    item = {
      uuid_registro: generarUUID(),
      id_seccion: '',
      tipoDano: null,          // la hoja abre SIN tipo elegido (app: `_tipo = null`)
      coordenadaLat: null,
      coordenadaLon: null,
      fotografia: null,
      uuidFotografia: null
    }
  } else {
    item = JSON.parse(JSON.stringify(viviendasLista.value[i] ?? {}))
  }
  vivEditor.item = item
  vivEditor.index = i
  vivEditor.esNuevo = i < 0
  vivEditor.error = ''
  vivEditor.open = true
}

function cerrarVivienda() {
  // Cancelar descarta una foto que nunca llegó a guardarse.
  const token = String(vivEditor.item?.fotografia ?? '')
  if (esFotoPendiente(token)) descartarFotoPendiente(token)
  vivEditor.open = false
  vivEditor.item = null
}

function coordDentro(v: any, min: number, max: number): boolean {
  const s = String(v ?? '').trim()
  if (!s) return false
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) && n >= min && n <= max
}

/** Validación con los textos literales de la hoja de la app (:319-346). */
function guardarVivienda() {
  const it = vivEditor.item
  if (!it) return

  const latOk = coordDentro(it.coordenadaLat, -90, 90)
  const lonOk = coordDentro(it.coordenadaLon, -180, 180)
  if (!latOk || !lonOk) {
    vivEditor.error = 'Completá latitud y longitud válidas.'
    return
  }

  const faltantes: string[] = []
  if (!it.tipoDano) faltantes.push('tipo de daño')
  if (!latOk || !lonOk) faltantes.push('coordenadas')
  if (!String(it.fotografia ?? '').trim()) faltantes.push('foto')
  if (faltantes.length) {
    vivEditor.error = `Completá: ${faltantes.join(', ')}.`
    return
  }

  const padre = asegurarFilaVivienda()
  if (!Array.isArray(padre.viviendas)) padre.viviendas = []
  it.coordenadaLat = Number(String(it.coordenadaLat).replace(',', '.'))
  it.coordenadaLon = Number(String(it.coordenadaLon).replace(',', '.'))
  it.id_seccion = it.uuid_registro

  if (vivEditor.esNuevo) padre.viviendas.push(it)
  else padre.viviendas[vivEditor.index] = it

  vivEditor.open = false
  vivEditor.item = null
}

function pedirEliminarVivienda(i: number) {
  confirm.titulo = '¿Eliminar vivienda?'
  confirm.mensaje = 'Se quitará esta vivienda del detalle.'
  confirm.accion = 'eliminar'
  confirm.tipo = 'vivienda-hija'
  confirm.index = i
  confirm.open = true
}

/** Tile: coordenadas con 5 decimales o 'Sin coordenadas' (app :399-405). */
function coordsVivienda(h: any): string {
  const lat = Number(h?.coordenadaLat)
  const lon = Number(h?.coordenadaLon)
  if (Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)) {
    return `${lat.toFixed(5)}, ${lon.toFixed(5)}`
  }
  return 'Sin coordenadas'
}

/** Una foto pendiente (token) aún no es evidencia visible. */
function tieneFotoVivienda(h: any): boolean {
  const v = String(h?.fotografia ?? '').trim()
  return !!v && !esFotoPendiente(v)
}

/** URL de una foto ya en el servidor (ruta relativa o absoluta). */
function fotoUrl(v: any): string | undefined {
  const p = String(v ?? '').trim()
  if (!p || esFotoPendiente(p)) return undefined
  if (p.startsWith('data:') || p.startsWith('blob:') || p.startsWith('http')) return p
  // Ruta del servidor: se carga por fetch autenticado (el <img> no envia Bearer).
  const cache = previewsServidor.get(p)
  if (cache) return cache
  void cargarFotoServidor(p)
  return undefined
}

/**
 * Fotos capturadas y aun no subidas (pend:<uuid>): el blob vive solo en
 * memoria, asi que se crea UN object URL por token y se reutiliza.
 */
const previewsPendientes = new Map<string, string>()
const previewsServidor = reactive(new Map<string, string>())
const cargandoServidor = new Set<string>()

async function cargarFotoServidor(p: string) {
  if (cargandoServidor.has(p) || previewsServidor.has(p)) return
  cargandoServidor.add(p)
  try {
    const resp = await apiV2.get('/upload/descargar/' + encodeURIComponent(p), { responseType: 'blob' })
    const blob = resp.data as Blob
    if (blob && blob.size > 0) previewsServidor.set(p, URL.createObjectURL(blob))
  } catch { /* no mostrar */ }
  finally { cargandoServidor.delete(p) }
}

function srcFoto(v: any): string | undefined {
  const p = String(v ?? '').trim()
  if (!p || p === 'null') return undefined
  if (!esFotoPendiente(p)) return fotoUrl(p)
  const cache = previewsPendientes.get(p)
  if (cache) return cache
  const pend = obtenerFotoPendiente(p)
  if (!pend) return undefined
  const url = URL.createObjectURL(pend.file)
  previewsPendientes.set(p, url)
  return url
}

onBeforeUnmount(() => {
  for (const url of previewsPendientes.values()) URL.revokeObjectURL(url)
  previewsPendientes.clear()
  for (const url of previewsServidor.values()) URL.revokeObjectURL(url)
  previewsServidor.clear()
})

function pedirEliminar(tipo: string, index: number) {
  confirm.tipo = tipo
  confirm.index = index
  confirm.accion = 'eliminar'
  const detalle = editorArray()[index]
  /*
   * Títulos y mensajes por tipo, copiados de los `confirmarEliminacion` de la
   * app: page04:215, page05:343/360, page07:229, page09:640/657/674. Antes la
   * web usaba un genérico "¿Eliminar registro?", que no dice QUÉ se borra.
   */
  const nombreEstab = String(detalle?.nombreEstablecimiento || '').trim()
  switch (tipo) {
    case 'salud':
      confirm.titulo = '¿Eliminar establecimiento?'
      confirm.mensaje = `Se eliminará el registro de salud "${nombreEstab}".`
      break
    case 'via':
      confirm.titulo = '¿Eliminar vía o puente?'
      confirm.mensaje = `Se eliminará el registro "${detalle?.viaPuente || detalle?.tramo || ''}".`
      break
    case 'infra':
      confirm.titulo = '¿Eliminar infraestructura?'
      confirm.mensaje = 'Se eliminará el registro de daño a infraestructura pública.'
      break
    case 'unidad':
      confirm.titulo = '¿Eliminar unidad educativa?'
      confirm.mensaje = `Se eliminará el registro "${nombreEstab}".`
      break
    case 'vivienda':
      confirm.titulo = '¿Eliminar vivienda?'
      confirm.mensaje = 'Se quitará esta vivienda del detalle.'
      break
    case 'agro':
      confirm.titulo = '¿Eliminar cultivo?'
      confirm.mensaje = `Se eliminará el registro de "${detalle?.tipoCultivo || ''}".`
      break
    case 'pecuario':
      confirm.titulo = '¿Eliminar especie?'
      confirm.mensaje = `Se eliminará el registro de "${detalle?.especie || ''}".`
      break
    case 'iprodu':
      confirm.titulo = '¿Eliminar infraestructura?'
      confirm.mensaje = `Se eliminará el registro de "${detalle?.tipo || ''}" infraestructura productiva.`
      break
    default: {
      const nombre =
        nombreEstab ||
        detalle?.comunidad ||
        detalle?.tramo ||
        detalle?.tipoEstructura ||
        detalle?.tipoCultivo ||
        detalle?.especie ||
        detalle?.tipo ||
        'el registro'
      confirm.titulo = '¿Eliminar registro?'
      confirm.mensaje = `Se eliminará ${nombre}.`
      break
    }
  }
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
/* page08 ya no usa subtítulo de tarjeta: el detalle vive en los tiles de
   viviendas hijas (`coordsVivienda`, `contadoresVivienda`). */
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

/* `esGrupoSoloMujeres` viene de edanWizardRules (regla de la app: el nombre
   contiene "mujeres", que cubre lactantes y embarazadas). */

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

/*
 * Enviar exige, como en la app, estado editable (dueño + borrador/rechazado)
 * Y completitud real de todas las secciones activas
 * (`edan_form_wizard.dart:1415-1422`). Para el superadmin, además, la
 * ubicación nacional es obligatoria: el EDAN no puede quedar sin municipio.
 */
const UBICACION_NACIONAL_MSG = 'Página 1: seleccione departamento, provincia y municipio'

const tieneUbicacionNacional = computed(() =>
  !esSuperadmin.value ||
  (Number(form.id_departamento) > 0 &&
    Number(form.id_provincia) > 0 &&
    Number(form.id_municipio) > 0)
)

const formularioCompleto = computed(() =>
  tieneUbicacionNacional.value &&
  puedeEnviar(estadoServidor.value, steps.value.map((s) => s.id), form, auth.idRol)
)

/** Bloqueos del paso actual: apagan "Siguiente" y alimentan su tooltip. */
const bloqueosPasoActual = computed(() => {
  const bloqueos = bloqueosPaso(currentKey.value, form, { horaValida: horaValida.value })
  if (currentKey.value === 'datos' && !tieneUbicacionNacional.value) {
    bloqueos.unshift(UBICACION_NACIONAL_MSG)
  }
  return bloqueos
})
const tooltipSiguiente = computed(() => tooltipBloqueo(bloqueosPasoActual.value))
const avisoPaso = computed(() => avisoCoherencia(currentKey.value, form))

/** Espejo de `EdanResumenPage.calcularSeccionesCompletas`. */
function esCompleta(id: string): boolean {
  if (id === 'datos' && !tieneUbicacionNacional.value) return false
  return seccionCompleta(id, form)
}

function irA(i: number) {
  if (i < 0 || i >= steps.value.length) return
  currentStep.value = i
  // Igual que el wizard de referencia al cambiar de pǭgina: volver arriba para
  // que el usuario vea el inicio de la secci��n (evita quedar "perdido" abajo).
  if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
}

/** Reapertura/edici��n: saltar a la primera pǭgina aǧn incompleta (ref. wizard). */
function irAPrimeraIncompleta() {
  const ids = steps.value.map((s) => s.id)
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i]
    if (id === 'intro' || id === 'resumen') continue
    if (!seccionCompleta(id, form)) {
      irA(i)
      return
    }
  }
}
function siguiente() {
  // Con bloqueos el avance no ocurre (en la app el botón está apagado y el
  // swipe cerrado); el indicador superior conserva el salto libre.
  if (bloqueosPasoActual.value.length) return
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

interface FotoResumen {
  src: string
  alt: string
}

/**
 * Una línea del resumen. `html` pinta el texto (como antes) y `fotos` agrega
 * la evidencia de la fila: la app (`_fotoLineas`/`_Linea.fotos`) muestra la
 * miniatura en el resumen y la web solo pintaba texto.
 */
interface LineaResumen {
  html: string
  fotos?: FotoResumen[]
}

/** Línea con la foto de su fila, o '' si la fila no tiene texto ni foto.
 *  La app pinta la miniatura dentro de la sub-línea del registro (`_fotoLineas`),
 *  por eso cada ítem del resumen usa esta función y no un bloque de fotos. */
function lineaResumen(html: string, item: any, alt: string): LineaResumen | '' {
  const src = srcFoto(item?.fotografia)
  if (!html && !src) return ''
  return { html, fotos: src ? [{ src, alt }] : undefined }
}

/**
 * Restricciones de una sección: qué campo falta o está mal llenado.
 *
 * `bloqueosPaso` es el MISMO literal del gate del wizard, así que el resumen
 * repite exactamente lo que el usuario vio al intentar avanzar; `avisoCoherencia`
 * agrega el caso de sumas mayores al total, que también apaga "Enviar" aunque
 * el paso se haya podido completar.
 */
function motivosSeccion(id: string): string[] {
  if (id === 'intro' || id === 'resumen' || esCompleta(id)) return []
  const motivos: string[] = []
  /*
   * Rol 1 (excepción de la web): la ubicación nacional no existe en la app ni
   * en `bloqueosPaso`. Sin este aviso el botón quedaba apagado sin decir qué
   * selector faltaba.
   */
  if (id === 'datos' && esSuperadmin.value && !tieneUbicacionNacional.value) {
    const faltan = [
      Number(form.id_departamento) > 0 ? '' : 'departamento',
      Number(form.id_provincia) > 0 ? '' : 'provincia',
      Number(form.id_municipio) > 0 ? '' : 'municipio'
    ].filter(Boolean)
    if (faltan.length) motivos.push(`Seleccione ${faltan.join(', ')} (obligatorio para el rol 1).`)
  }
  for (const m of bloqueosPaso(id, form, { horaValida: horaValida.value })) {
    if (!motivos.includes(m)) motivos.push(m)
  }
  const aviso = avisoCoherencia(id, form)
  if (aviso && !motivos.includes(aviso)) motivos.push(aviso)
  if (!motivos.length) motivos.push(TEXTOS.faltanSecciones)
  return motivos
}

const resumenSections = computed(() => {
  const imp = form.localidad.impactos
  const secs: Array<{ id: string; numero: string; titulo: string; color: string; completada: boolean; lineas: LineaResumen[]; motivos: string[] }> = []
  const push = (id: string, numero: string, titulo: string, lineas: Array<string | LineaResumen>) => {
    const normalizadas = lineas
      .filter(Boolean)
      .map((l) => (typeof l === 'string' ? { html: l } : l))
      .filter((l) => l.html || (l.fotos && l.fotos.length))
    secs.push({ id, numero, titulo, color: RESUMEN_COLORS[id] || '#334155', completada: esCompleta(id), lineas: normalizadas, motivos: motivosSeccion(id) })
  }

  /*
   * Nombre del evento para la vista previa. `getTipoEventoNombre` devuelve
   * 'Desconocido' cuando el id no está en el catálogo, y eso se colaba como
   * texto del reporte; además el respaldo apuntaba a `tipo_localidad` (otro
   * campo), así que nunca actuaba. Se resuelve con el catálogo y, si el id
   * quedó huérfano, con el nombre guardado en el borrador.
   */
  const tipoEvento =
    catalogos.tiposEvento.find((e) => e.id_tipo_evento === Number(form.id_tipo_evento))?.nombre ||
    form.tipo_evento_nombre ||
    ''
  const tipoLocalidad = catalogos.tiposLocalidad.find((t) => t.id_tipo_localidad === form.idTipoLocalidad)?.nombre || ''

  push('datos', '01', 'Datos generales', [
    resumenLinea('Localidad', form.localidad.nombre),
    resumenLinea('Tipo de localidad', tipoLocalidad),
    resumenLinea('Tipo de evento', tipoEvento),
    resumenLinea('Fecha del evento', form.fecha_evento),
    resumenLinea('Hora del evento', horaEvento.value),
    resumenLinea('Ubicación', ubicacionFilas.value
      .map((f) => String(f.value || '').trim())
      .filter(Boolean)
      .join(' - '))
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
    const lineas: Array<string | LineaResumen> = []
    for (const s of form.establecimientosSalud) {
      const html = s.nombreEstablecimiento
        ? `<strong>${escapeHtml(s.nombreEstablecimiento)}</strong>${s.comunidad ? ` · ${escapeHtml(s.comunidad)}` : ''}${s.danoParcial ? ' · daño parcial' : ''}${s.danoTotal ? ' · daño total' : ''}`
        : ''
      lineas.push(lineaResumen(html, s, 'Establecimiento'))
    }
    lineas.push(resumenLinea('Personas que requieren atención', numeroConPunto(form.necesidadSalud.numeroPersonas)))
    push('salud', '04', 'Impacto en la salud', lineas)
  }
  if (imp.infraestructura) {
    /*
     * Paridad con `_infra()` (`edan_resumen_page.dart:551-622`): sub-línea por
     * registro (vía y estructura pública) con su foto, y bloque de totales.
     * Antes la infraestructura pública iba en una sola línea de conteo con
     * todas las miniaturas juntas.
     */
    const lineas: Array<string | LineaResumen> = []
    for (const d of form.danosViales) {
      const html = `<strong>${escapeHtml(d.viaPuente || 'Sin especificar')}</strong>${d.tramo ? ` · ${escapeHtml(d.tramo)}` : ''}${d.danoParcial ? ' · daño parcial' : ''}${d.danoTotal ? ' · daño total' : ''}${Number(d.kmDanio) > 0 ? ` · ${d.kmDanio} km` : ''}`
      lineas.push(lineaResumen(html, d, 'Vía/puente'))
    }
    for (const d of form.danosInfraPublica) {
      const html = `<strong>${escapeHtml(d.tipoEstructura || 'Sin especificar')}</strong>${d.comunidad ? ` · ${escapeHtml(d.comunidad)}` : ''}${d.danoParcial ? ' · daño parcial' : ''}${d.danoTotal ? ' · daño total' : ''}`
      lineas.push(lineaResumen(html, d, 'Infraestructura'))
    }
    const vialesTotal = form.danosViales.filter((d: any) => d.danoTotal).length
    const vialesParcial = form.danosViales.filter((d: any) => d.danoParcial).length
    const vialesKm = form.danosViales.reduce((s: number, d: any) => s + Number(d.kmDanio || 0), 0)
    const publicaTotal = form.danosInfraPublica.filter((d: any) => d.danoTotal).length
    const publicaParcial = form.danosInfraPublica.filter((d: any) => d.danoParcial).length
    lineas.push(
      resumenLinea('Vías/puentes afectados', numeroConPunto(form.danosViales.length)),
      resumenLinea('Daño total', numeroConPunto(vialesTotal + publicaTotal)),
      resumenLinea('Daño parcial', numeroConPunto(vialesParcial + publicaParcial)),
      resumenLinea('Km de daño', vialesKm > 0 ? vialesKm.toFixed(1) : ''),
      resumenLinea('Infraestructura pública', numeroConPunto(form.danosInfraPublica.length))
    )
    push('infraestructura', '05', 'Impacto en infraestructuras', lineas)
  }
  if (imp.servicios) {
    const afectados = form.serviciosBasicos.filter((s: any) => s.afectado).map((s: any) => servicioEtiqueta(s.tipo))
    const lineas: Array<string | LineaResumen> = [resumenLinea('Servicios afectados', afectados.join(', '))]
    for (const s of form.serviciosBasicos) {
      if (!s.afectado) continue
      const etiqueta = servicioEtiqueta(s.tipo)
      lineas.push(lineaResumen(
        `<strong>${escapeHtml(etiqueta)}</strong>${s.danoParcial ? ' · daño parcial' : ''}${s.danoTotal ? ' · daño total' : ''}`,
        s,
        etiqueta
      ))
    }
    push('servicios', '06', 'Servicios básicos', lineas)
  }
  if (imp.educacion) {
    const lineas: Array<string | LineaResumen> = []
    for (const u of form.unidadesEducativas) {
      const html = u.nombreEstablecimiento
        ? `<strong>${escapeHtml(u.nombreEstablecimiento)}</strong>${u.comunidad ? ` · ${escapeHtml(u.comunidad)}` : ''}${u.suspensionClases ? ' · suspensión de clases' : ''}${u.danoParcial ? ' · daño parcial' : ''}${u.danoTotal ? ' · daño total' : ''}`
        : ''
      lineas.push(lineaResumen(html, u, 'Educación'))
    }
    push('educacion', '07', 'Impacto en educación', lineas)
  }
  if (imp.vivienda) {
    // Contadores DERIVADOS de las hijas (si las hay), como `parcialDe/totalDe`
    // del resumen de la app (`edan_resumen_page.dart:702-705`).
    const { parcial, total } = contadoresVivienda.value
    const lineas: Array<string | LineaResumen> = [
      resumenLinea('Viviendas con daño parcial', numeroConPunto(parcial)),
      resumenLinea('Viviendas con daño total', numeroConPunto(total)),
      resumenLinea('Total viviendas afectadas', numeroConPunto(parcial + total))
    ]
    // Foto legacy del padre (registros viejos sin hijas, p. ej. 342607): la
    // app la pinta con `_fotoLineas(v, 'Vivienda')` y la web la ocultaba.
    if (vivPadre.value?.fotografia) {
      lineas.push(lineaResumen('', vivPadre.value, 'Vivienda'))
    }
    // Detalle por vivienda: tipo + coordenadas (la app pinta sub-cards por hija).
    viviendasLista.value.forEach((h: any, i: number) => {
      const tipo = String(h.tipoDano || '').toUpperCase()
      lineas.push(lineaResumen(
        `<strong>VIVIENDA ${i + 1}</strong> · ${escapeHtml(tipo)} · ${escapeHtml(coordsVivienda(h))}`,
        h,
        `Vivienda ${i + 1}`
      ))
    })
    push('vivienda', '08', 'Impacto en viviendas', lineas)
  }
  if (imp.agropecuario) {
    const lineas: Array<string | LineaResumen> = []
    for (const a of form.danosAgricultura) {
      const html = a.tipoCultivo
        ? `<strong>${escapeHtml(a.tipoCultivo)}</strong>${(a.hectareasAfectadas || 0) > 0 ? ` · ${a.hectareasAfectadas} ha afectadas` : ''}${(a.hectareasPerdidas || 0) > 0 ? ` · ${a.hectareasPerdidas} ha perdidas` : ''}`
        : ''
      lineas.push(lineaResumen(html, a, 'Cultivos'))
    }
    for (const p of form.danosPecuarios) {
      const html = p.especie
        ? `<strong>${escapeHtml(p.especie)}</strong>${p.raza ? ` · ${escapeHtml(p.raza)}` : ''}${(p.animalesAfectados || 0) > 0 ? ` · ${p.animalesAfectados} afectados` : ''}${(p.animalesMuertos || 0) > 0 ? ` · ${p.animalesMuertos} muertos` : ''}`
        : ''
      lineas.push(lineaResumen(html, p, 'Pecuario'))
    }
    for (const i of form.infraProductiva) {
      const parcial = Number(i.danoParcial || 0)
      const total = Number(i.danoTotal || 0)
      const html = `<strong>${escapeHtml(i.tipo || 'Sin especificar')}</strong>${parcial > 0 ? ` · daño parcial ${parcial}` : ''}${total > 0 ? ` · daño total ${total}` : ''}`
      lineas.push(lineaResumen(html, i, 'Infra productiva'))
    }
    const iprod = form.infraProductiva.reduce((s: number, i: any) => s + Number(i.danoParcial || 0) + Number(i.danoTotal || 0), 0)
    lineas.push(resumenLinea('Infraestructura productiva afectada', iprod > 0 ? numeroConPunto(iprod) : ''))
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
    resumenLinea('Nombre', form.responsable?.nombre || auth.nombre),
    resumenLinea('Cargo', form.responsable?.cargo || auth.cargo || auth.rol),
    resumenLinea('Teléfono', form.responsable?.fono || auth.celular),
    resumenLinea('Correo', form.responsable?.correo || auth.correo),
    // Geografía del responsable (para el rol 1, la ubicación elegida del EDAN):
    // la tarjeta del paso la muestra y la vista previa también debe hacerlo.
    ...ubicacionFilas.value.map((f) => resumenLinea(f.label, f.value))
  ])
  return secs
})

/**
 * Todo lo que impide enviar, en texto visible. Además de las secciones
 * pendientes incluye los motivos que NO son de sección: rol sin permiso y
 * formulario en solo lectura (estado/dueño), porque el botón también los mira.
 */
const restriccionesEnvio = computed<Array<{ titulo: string; detalle: string }>>(() => {
  const out: Array<{ titulo: string; detalle: string }> = []
  if (!puedeLlenarPorRol.value) {
    out.push({ titulo: 'Permisos', detalle: 'Solo los roles 1, 6 y 7 pueden registrar y enviar un EDAN Local.' })
  }
  if (!puedeEditar.value) {
    out.push({
      titulo: 'Solo lectura',
      detalle: motivoNoEditable(duenoId.value, estadoServidor.value, auth.userId, auth.idRol) ?? TEXTOS.soloLectura
    })
  }
  for (const sec of resumenSections.value) {
    for (const m of sec.motivos) {
      out.push({ titulo: `${sec.numero} ${sec.titulo}`.trim(), detalle: m })
    }
  }
  return out
})

const tooltipEnviar = computed(() => {
  if (formularioCompleto.value) return ''
  const r = restriccionesEnvio.value
  if (!r.length) return TEXTOS.faltanSecciones
  return r.length === 1 ? `${r[0]!.titulo}: ${r[0]!.detalle}` : TEXTOS.faltanSecciones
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

/**
 * `/completo` NO borra las filas ausentes: lo que el usuario quita hay que
 * eliminarlo con `DELETE` por `uuid_registro` (espejo de `eliminarItemSeccion`
 * de la app). Solo se encolan filas que ya existen en el servidor.
 */
function encolarBorrado(item: any) {
  if (!item || !uuidLocalidad.value) return
  const uuid = String(item.uuid_registro || item.id_seccion || '').trim().toLowerCase()
  if (!uuid) return
  const conocida = filasServidor.find((f) => String(f.uuidRegistro).toLowerCase() === uuid)
  // Nunca llegó al servidor (fila recién creada): no hay nada que borrar.
  if (!conocida) return
  pendientesEliminar.push(conocida)
  filasServidor = filasServidor.filter((f) => f !== conocida)
  if (esFotoPendiente(String(item.fotografia ?? ''))) descartarFotoPendiente(String(item.fotografia))
}

function ctx() {
  const nacional = esSuperadmin.value
  return {
    idUsuario: auth.userId,
    // Rol 1: la ubicación la elige el usuario. Roles 6/7: la heredan del token.
    idDepartamento: nacional ? (Number(form.id_departamento) || null) : auth.idDepartamento,
    idProvincia: nacional ? (Number(form.id_provincia) || null) : auth.idProvincia,
    idMunicipio: nacional ? (Number(form.id_municipio) || null) : auth.idMunicipio,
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

/**
 * POST/PUT `/edan/formularios/completo` con las reglas del motor de la app:
 *  - POST solo crea (409 → PUT); PUT solo edita (404 → POST).
 *  - 400 "flag true sin filas" → se autocompone la bandera y se reintenta 1×.
 *  - 200 con `errores > 0` NO es confirmación (push parcial).
 *  - Sin confirmación el estado visible NO cambia ("no se miente").
 * Después: DELETE de filas quitadas (`/completo` no borra) y subida de fotos.
 */
async function guardarDraft(
  estadoDestino?: number,
  opts: { forceFotos?: boolean } = {}
): Promise<boolean> {
  if (saving.value) return false

  /*
   * Regla única de edición (dueño + estado 1/4). Sin este guardado, abrir un
   * EDAN ya enviado (o de otro usuario) desde el historial y tocar "Guardar
   * borrador" haría PUT sobre el documento del server y lo sacaría de su
   * estado real. El wizard ya muestra el banner de solo-lectura; acá se
   * garantiza que tampoco escriba.
   */
  if (!puedeEditar.value) {
    const motivo =
      motivoNoEditable(duenoId.value, estadoServidor.value, auth.userId, auth.idRol) ??
      TEXTOS.soloLectura
    saveState.value = 'error'
    errorMsg.value = motivo
    toastShow(motivo, true)
    return false
  }

  // EDAN de superadmin sin ubicación: no se guarda a ciegas (quedaría sin municipio).
  if (!tieneUbicacionNacional.value) {
    saveState.value = 'error'
    errorMsg.value = UBICACION_NACIONAL_MSG
    toastShow(UBICACION_NACIONAL_MSG, true)
    return false
  }

  // Rechazo del EDAN vacío, con el texto literal de la app (wizard:1018-1023).
  if (!String(form.localidad.nombre || '').trim() || !(Number(form.id_tipo_evento) > 0)) {
    saveState.value = 'error'
    errorMsg.value = TEXTOS.edanVacio
    toastShow(TEXTOS.edanVacio, true)
    return false
  }

  saving.value = true
  saveState.value = 'saving'
  progresoFotos.fase = 'datos'
  progresoFotos.total = 0
  progresoFotos.done = 0
  progresoFotos.nombre = ''
  fotosFallidasDetalle.value = []
  const destino = Number(estadoDestino ?? form.id_edan_localidad_estado) || 1

  try {
    const { payload, filas } = await construirPayloadV2(form, ctx(), {
      uuidLocalidad: uuidLocalidad.value,
      estadoDestino: destino
    })
    const esNuevo = !Number(form.id_edan_localidad)

    let res
    try {
      res = await edanFormulariosService.guardarCompleto(payload, esNuevo)
    } catch (e: any) {
      if (e?.response?.status !== 400) throw e
      const f = sanearPor400(payload, detalleError(e))
      if (!f.corregido) throw e
      res = await edanFormulariosService.guardarCompleto(f.payload, esNuevo)
    }

    if (res.errores.length) {
      const motivo = res.errores
        .map((x: any) => (typeof x === 'string' ? x : x?.detail || x?.error || JSON.stringify(x)))
        .slice(0, 2)
        .join(' · ')
      throw new Error(`Guardado parcial: ${motivo}`)
    }

    // Reconciliar el espejo del servidor (id servido, uuid, estado real).
    const cab: any = res.formulario?.cabecera ?? res.formulario ?? {}
    const idServido = Number(cab.id_edan_localidad ?? res.idEdanLocalidad ?? 0)
    if (idServido) form.id_edan_localidad = idServido
    const uuidEcho = String(cab.uuid_edan_localidad ?? '').trim()
    if (uuidEcho) uuidLocalidad.value = uuidEcho
    const estadoReal = Number(
      cab.id_edan_localidad_estado ?? cab.estado_localidad?.id_edan_localidad_estado ?? destino
    )
    estadoServidor.value = estadoReal
    form.id_edan_localidad_estado = estadoReal

    saveState.value = 'saved'
    lastSaveTime.value = new Date()
    errorMsg.value = ''
    filasServidor = filas

    await vaciarBorrados()
    fotosFallidas.value = await vaciarFotos(filas, { force: opts.forceFotos === true })
    return true
  } catch (e: any) {
    saveState.value = 'error'
    errorMsg.value = e?.response?.data?.detail ? detalleError(e) : e?.message || 'Error al guardar'
    return false
  } finally {
    saving.value = false
    subiendoFotos.value = false
    progresoFotos.fase = 'idle'
  }
}

/** Borrar filas que el usuario quitó: `/completo` no borra las ausentes. */
async function vaciarBorrados() {
  if (!pendientesEliminar.length || !uuidLocalidad.value) return
  const cola = [...pendientesEliminar]
  pendientesEliminar.length = 0
  for (const f of cola) {
    try {
      if (f.rutaV2 === 'vivienda' && f.padreUuid) {
        await edanFormulariosService.eliminarVivienda(uuidLocalidad.value, f.padreUuid, f.uuidRegistro)
      } else {
        await edanFormulariosService.eliminarFila(uuidLocalidad.value, f.rutaV2, f.uuidRegistro)
      }
    } catch {
      // Se re-encola: el próximo guardado lo reintenta (como `cola_sincronización`).
      pendientesEliminar.push(f)
    }
  }
}

function nombreSeccionFoto(fila: FilaConocida | undefined, row: any): string {
  const campo = String(fila?.campo || '')
  const nombres: Record<string, string> = {
    establecimientosSalud: 'Salud',
    danosViales: 'Vías y puentes',
    danosInfraPublica: 'Infraestructura pública',
    serviciosBasicos: 'Servicios básicos',
    unidadesEducativas: 'Educación',
    danosVivienda: 'Vivienda',
    danosAgricultura: 'Agricultura',
    danosPecuarios: 'Pecuario',
    infraProductiva: 'Infraestructura productiva',
    viviendas: 'Vivienda (detalle)'
  }
  const base = nombres[campo] || 'Foto'
  const detalle = String(row?.nombreEstablecimiento || row?.nombre || row?.tipoEstructura || row?.tipo || row?.tramo || row?.comunidad || row?.especie || row?.tipoCultivo || '').trim()
  return detalle ? `${base}: ${detalle}` : base
}

function estadoHttp(e: any): number | null {
  return Number(e?.response?.status) || null
}

function mensajeFotoError(e: any): string {
  const status = estadoHttp(e)
  const detail = e?.response?.data?.detail || e?.response?.data?.message || e?.message
  if (status === 401) return 'Sesión expirada. Vuelve a iniciar sesión.'
  if (status === 404) return 'La fila dueña aún no existe en el servidor (se reintentará tras guardar).'
  if (status === 400 || status === 403 || status === 422) return String(detail || `Rechazada por el servidor (${status}).`)
  if (status) return String(detail || `Error ${status} al subir.`)
  return String(detail || 'Error de conexión al subir.')
}

function esRechazoDefinitivoFoto(status: number | null): boolean {
  return status === 400 || status === 403 || status === 404 || status === 422
}

function tokenEstaEnFormulario(token: string): boolean {
  const t = String(token)
  const walk = (v: any): boolean => {
    if (!v) return false
    if (typeof v === 'string') return v === t
    if (Array.isArray(v)) return v.some(walk)
    if (typeof v === 'object') {
      for (const val of Object.values(v)) if (walk(val)) return true
    }
    return false
  }
  return walk(form)
}

const fotosPendientesVisibles = computed(() => {
  colaFotosTick.value
  const loc = String(uuidLocalidad.value || '').toLowerCase()
  return listarFotosPendientes().filter((r) => {
    if (!r || !esFotoPendiente(r.token)) return false
    // Si la foto ya está vinculada a una localidad, solo mostrarla en esa localidad.
    const recLoc = String(r.uuidLocalidad || '').toLowerCase()
    if (recLoc) return !!loc && recLoc === loc
    // Sin vínculo aún (capturada pero no guardada): mostrar solo si pertenece al formulario actual.
    return tokenEstaEnFormulario(r.token)
  })
})

function nombreFotoPendiente(rec: FotoPendiente): string {
  const fila = filasServidor.find((f) => String(f.uuidRegistro).toLowerCase() === String(rec.uuidRegistro || '').toLowerCase())
  return nombreSeccionFoto(fila, fila?.row)
}

const fotosModalItems = computed(() => {
  colaFotosTick.value
  const loc = String(uuidLocalidad.value || '').toLowerCase()
  const items = listarFotosPendientes().filter((r) => {
    if (!r || !esFotoPendiente(r.token)) return false
    const recLoc = String(r.uuidLocalidad || '').toLowerCase()
    if (recLoc) return !!loc && recLoc === loc
    return tokenEstaEnFormulario(r.token)
  }).map((r) => ({
    token: r.token,
    nombre: nombreFotoPendiente(r),
    estado: r.estado,
    intentos: r.intentos || 0,
    ultimoError: r.ultimoError || '',
    proximo: r.fechaProximoIntento || null
  }))
  return items
})

function estadoFotoLabel(estado: string): string {
  switch (estado) {
    case 'subiendo': return 'Subiendo'
    case 'subida': return 'Subida'
    case 'rechazado': return 'Rechazada'
    case 'error': return 'Error'
    default: return 'Pendiente'
  }
}

function cerrarModalFotos() { if (progresoFotos.fase !== 'fotos') fotosModal.open = false }

/**
 * Fotos V2 (`POST /edan/fotografias`): se suben DESPUÉS de confirmar el
 * documento, con `tipo_entidad` = nombre de tabla y `uuid_registro` de la fila
 * dueña. Orden paridad Flutter: datos primero, fotos después.
 *
 * - El binario se comprime igual que la app (1280/q75 → 1024/q65, tope ~300 KB, sin EXIF)
 *   y el `sha256` es del blob final.
 * - Un token `pend:` sin blob (p. ej. captura perdida por recarga antes de la
 *   persistencia) NO se ignora en silencio: se reporta como fallo visible.
 * - 400/403/404/422 => rechazado (no reintento ciego). 401 => sesión expirada.
 *   Red/5xx => pendiente con backoff (reintentar).
 */
async function vaciarFotos(filas: FilaConocida[], opts: { force?: boolean } = {}): Promise<number> {
  if (!uuidLocalidad.value) return 0
  let fallidas = 0
  fotosFallidasDetalle.value = []
  const force = opts.force === true
  const ahora = Date.now()

  const pendientesDeFilas = filas
    .map((fila) => ({ fila, row: fila.row, token: String(fila.row?.fotografia ?? '') }))
    .filter((x) => x.row && esFotoPendiente(x.token))

  subiendoFotos.value = pendientesDeFilas.length > 0
  progresoFotos.fase = pendientesDeFilas.length > 0 ? 'fotos' : 'idle'
  progresoFotos.total = pendientesDeFilas.length
  progresoFotos.done = 0
  progresoFotos.nombre = ''
  if (pendientesDeFilas.length > 0) fotosModal.open = true

  for (const { fila, row, token } of pendientesDeFilas) {
    const nombre = nombreSeccionFoto(fila, row)
    progresoFotos.nombre = nombre

    const rec = obtenerFotoPendiente(token)
    if (!rec) {
      // Antes esto hacía `continue` silencioso: la foto se perdía sin aviso.
      fallidas++
      fotosFallidasDetalle.value.push(`${nombre}: la foto ya no está disponible en este dispositivo; vuelve a capturarla.`)
      progresoFotos.done++
      continue
    }

    vincularFotoPendiente(token, {
      tipoEntidad: fila.tipoEntidad,
      uuidRegistro: fila.uuidRegistro,
      uuidLocalidad: uuidLocalidad.value
    })

    if (!force && rec.estado === 'rechazado') {
      fallidas++
      fotosFallidasDetalle.value.push(`${nombre}: ${rec.ultimoError || 'rechazada por el servidor'}`)
      progresoFotos.done++
      continue
    }
    if (!force && rec.fechaProximoIntento && rec.fechaProximoIntento > ahora && rec.intentos > 0) {
      fallidas++
      fotosFallidasDetalle.value.push(`${nombre}: reintento programado (espera un momento y vuelve a intentar).`)
      progresoFotos.done++
      continue
    }

    marcarFotoPendiente(token, { estado: 'subiendo', ultimoError: null })
    try {
      const opt = rec.optimizada
        ? { blob: rec.file as Blob, mime: rec.mime || rec.file.type || 'image/jpeg', extension: (rec.nombre.split('.').pop() || 'jpg').toLowerCase() }
        : await optimizarFoto(rec.file)
      const sha = await sha256Blob(opt.blob)
      const r = await edanFormulariosService.subirFoto({
        file: opt.blob,
        uuidFotografia: rec.uuidFotografia,
        tipoEntidad: fila.tipoEntidad,
        uuidRegistro: fila.uuidRegistro,
        sha256: sha,
        mime: opt.mime,
        nombreArchivo: `${rec.uuidFotografia}.${opt.extension}`
      })
      // El servidor responde la ruta real; se espeja en la fila dueña.
      if (r.rutaArchivo) {
        row.fotografia = r.rutaArchivo
        row.uuidFotografia = rec.uuidFotografia
        fotosConocidas.set(String(fila.uuidRegistro).toLowerCase(), rec.uuidFotografia)
        descartarFotoPendiente(token)
      } else {
        // Respuesta sin ruta: tratar como pendiente.
        const intentos = (rec.intentos || 0) + 1
        marcarFotoPendiente(token, {
          estado: 'pendiente',
          intentos,
          ultimoError: 'El servidor no devolvió la ruta de la foto.',
          fechaProximoIntento: Date.now() + backoffFoto(intentos)
        })
        fallidas++
        fotosFallidasDetalle.value.push(`${nombre}: el servidor no devolvió la ruta de la foto.`)
      }
    } catch (e: any) {
      const status = estadoHttp(e)
      const intentos = (rec.intentos || 0) + 1
      const definitivo = esRechazoDefinitivoFoto(status)
      marcarFotoPendiente(token, {
        estado: status === 401 ? 'error' : (definitivo ? 'rechazado' : 'pendiente'),
        intentos,
        ultimoError: mensajeFotoError(e),
        fechaProximoIntento: definitivo || status === 401 ? null : Date.now() + backoffFoto(intentos)
      })
      fallidas++
      fotosFallidasDetalle.value.push(`${nombre}: ${mensajeFotoError(e)}`)
      if (status === 401) {
        progresoFotos.done++
        break
      }
    }
    progresoFotos.done++
  }

  // Fotos quitadas: borrado lógico en el servidor.
  for (const [uuidReg, uuidFoto] of [...fotosConocidas.entries()]) {
    const fila = filas.find((f) => String(f.uuidRegistro).toLowerCase() === uuidReg)
    if (fila && !String(fila.row?.fotografia ?? '')) {
      try {
        await edanFormulariosService.eliminarFoto(uuidFoto)
        fotosConocidas.delete(uuidReg)
      } catch { /* reintento en el próximo guardado */ }
    }
  }

  subiendoFotos.value = false
  progresoFotos.fase = 'idle'
  progresoFotos.nombre = ''
  refrescarColaFotos()
  if (fallidas > 0 || fotosModalItems.value.length > 0) {
    fotosModal.open = true
  }
  return fallidas
}

async function guardarBorrador() {
  if (!puedeLlenarPorRol.value) { toastShow('Tu rol no puede guardar ni enviar información en el EDAN Local.', true); return }
  const ok = await guardarDraft()
  // `guardarDraft` ya explica el motivo (ubicación, solo lectura, sección vacía);
  // no se reemplaza por un mensaje genérico que lo oculte.
  // Si el documento se guardó pero alguna foto no subió, se avisa (antes el
  // `catch` silencioso la perdía sin que el usuario lo supiera).
  const detalle = fotosFallidasDetalle.value[0] ? ` ${fotosFallidasDetalle.value[0]}` : ''
  const msg = ok
    ? (fotosFallidas.value > 0
        ? `Borrador guardado, pero ${fotosFallidas.value} foto(s) no se pudieron subir.${detalle}`
        : 'Borrador guardado')
    : (errorMsg.value || 'Error al guardar el borrador. Intente nuevamente.')
  toastShow(msg, !ok || fotosFallidas.value > 0)
}

async function reintentarFotosPendientes() {
  if (!puedeLlenarPorRol.value) { toastShow('Tu rol no puede guardar ni enviar información en el EDAN Local.', true); return }
  // Igual que Flutter: primero se guardan/confirmarían datos y luego se suben fotos.
  // guardarDraft() ya sube fotos pendientes al final; forzamos el intento aunque
  // hubiera backoff previo.
  const ok = await guardarDraft(undefined, { forceFotos: true })
  if (!ok) {
    toastShow(errorMsg.value || 'No se pudo guardar antes de reintentar las fotos.', true)
    return
  }
  const detalle = fotosFallidasDetalle.value[0] ? ` ${fotosFallidasDetalle.value[0]}` : ''
  toastShow(
    fotosFallidas.value > 0
      ? `${fotosFallidas.value} foto(s) siguen pendientes.${detalle}`
      : 'Fotos subidas correctamente.',
    fotosFallidas.value > 0
  )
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
  // Título y mensaje de `_confirmarSalir` (`edan_form_wizard.dart:1075-1122`).
  if (formTieneDatos()) {
    confirm.titulo = '¿Salir del formulario?'
    confirm.mensaje = 'Tiene cambios sin guardar.'
  } else {
    confirm.titulo = '¿Salir del formulario?'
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
  if (!puedeLlenarPorRol.value) { toastShow('Tu rol no puede guardar ni enviar información en el EDAN Local.', true); return }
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
    if (confirm.tipo === 'vivienda-hija') {
      const padre = vivPadre.value
      const hija = padre?.viviendas?.[confirm.index]
      if (padre && hija) {
        padre.viviendas.splice(confirm.index, 1)
        // `/completo` no borra: hay que decirlo al server (sub-recurso viviendas).
        encolarBorrado(hija)
      }
      confirm.tipo = ''
      confirm.index = -1
      return
    }
    const arr = editorArray()
    // Se captura ANTES de quitarla: hay que saber su uuid para encolar DELETE.
    const itemQuitado = arr[confirm.index]
    arr.splice(confirm.index, 1)
    encolarBorrado(itemQuitado)
  } else if (accion === 'salir') {
    await salirPagina()
  } else if (accion === 'enviar') {
    await enviarFormulario()
  }
}

const esExcepcionFuerzaMayorRol1 = computed(() =>
  Number(auth.idRol) === 1 && isEditing.value && ![1, 4].includes(Number(estadoServidor.value) || 0)
)

async function enviarFormulario() {
  const destino = esExcepcionFuerzaMayorRol1.value ? (Number(estadoServidor.value) || 2) : 2
  const ok = await guardarDraft(destino)
  if (!ok) {
    toastShow('Error al enviar. Intente nuevamente.', true)
    return
  }
  const detalle = fotosFallidasDetalle.value[0] ? ` ${fotosFallidasDetalle.value[0]}` : ''
  const msgOk = esExcepcionFuerzaMayorRol1.value
    ? 'Cambios guardados (se mantuvo el estado actual del formulario).'
    : 'Formulario enviado a UGR'
  const msgWarn = esExcepcionFuerzaMayorRol1.value
    ? `Cambios guardados (se mantuvo el estado actual). ${fotosFallidas.value} foto(s) quedaron pendientes de subida.${detalle}`
    : `Formulario enviado a UGR. ${fotosFallidas.value} foto(s) quedaron pendientes de subida.${detalle}`
  toastShow(fotosFallidas.value > 0 ? msgWarn : msgOk, fotosFallidas.value > 0)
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
  /*
   * Secuencia de `initState` de la app (`edan_page01.dart:147-168`):
   *   1) recurrencia de eventos por usuario  → `_cargarFrecuenciaEventos()`
   *   2) catálogos si faltan                 → `fetchAndCacheCatalogs()`
   *   3) LISTA DE LUGARES del municipio      → `_cargarLista()`  (SIEMPRE)
   *   4) pph del municipio si hace falta
   * El paso 3 estaba atado solo a la rama de edición, así que en `/nuevo`
   * "Nombre de lugar" no tenía opciones hasta que se tocaba Ámbito.
   */
  cargarFrecuencia()
  // Recupera fotos pendientes persistidas (IndexedDB) para poder reintentar/subir
  // después de una recarga. Sin esto el token `pend:` quedaba sin blob y se perdía.
  try { await hidratarFotosPendientes(); refrescarColaFotos() } catch { /* no bloquea la carga */ }
  // El superadmin elige la ubicación: sin municipio no hay listado que bajar aún.
  if (esSuperadmin.value) await cargarDepartamentosGeo()
  if (!route.query.editar && !esSuperadmin.value) void cargarLugares()

  catalogos.fetchCatalogs()
  await Promise.all([
    catalogos.fetchTiposLocalidad(),
    catalogos.fetchCultivos(),
    catalogos.fetchPecuario(),
    catalogos.fetchGruposEtarios(),
    catalogos.fetchGruposVulnerables()
  ])

  form.responsable = { nombre: auth.nombre || '', cargo: auth.cargo || '', fono: auth.celular || '', correo: auth.correo || '' }
  asegurarResponsable()

  const editData = sessionStorage.getItem('localidad_edit')
  if (route.query.editar && editData) {
    try {
      const item = JSON.parse(editData)
      /*
       * Identidad V2: se prefiere `uuid_edan_localidad`; el listado histórico a
       * veces solo trae `id_local` o el id numérico, y
       * `GET /edan/formularios/{ref}/completo` acepta uuid o id.
       * Ya NO se usa `GET /localidades/{ref}/documento`: ese endpoint no
       * devuelve `fotos`, así que editar por ahí perdía la evidencia.
       */
      const ref =
        item?.uuidEdanLocalidad || item?.uuid_edan_localidad ||
        item?.idEdanLocalidad || item?.id_edan_localidad ||
        item?.idLocal || item?.id_reporte
      if (ref) {
        const doc = await edanFormulariosService.obtenerCompleto(ref)
        const parsed = parsearCompleto(doc)

        uuidLocalidad.value = parsed.uuidEdanLocalidad || generarUUID()
        form.uuid_edan_localidad = uuidLocalidad.value
        estadoServidor.value = Number(parsed.form.id_edan_localidad_estado) || 1
        esDueno.value =
          !parsed.form.id_usuario ||
          Number(parsed.form.id_usuario) === Number(auth.userId)
        duenoId.value = Number(parsed.form.id_usuario) || null
        motivoDevolucion.value = parsed.observacionEstado
        filasServidor = parsed.filasServidor
        for (const [uid, f] of parsed.fotosPorRegistro.entries()) {
          const uuidFoto = String(f?.uuid_fotografia || '')
          if (uuidFoto) fotosConocidas.set(uid, uuidFoto)
        }

        applyParsedForm(parsed.form, parsed.idEdanLocalidad)
        // page13: completar los campos vacíos del responsable desde el token.
        asegurarResponsable()

        // Rol 1: recuperar la geografía real del documento antes de buscar el lugar.
        if (esSuperadmin.value) await sincronizarGeoDesdeDocumento()

        // El censo del lugar es transitorio: recuperar lista, ámbito y respaldo.
        await inferirAmbitoDesdeNombre()
        await cargarLugares()
        if ((form.personasPorHogarCenso || 0) <= 0) await asegurarPphMunicipio()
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

  // Reapertura de borrador: saltar a la primera pǭgina incompleta (comportamiento ref.).
  if (route.query.editar) irAPrimeraIncompleta()

  loading.value = false
})
</script>

<style scoped>
.rea-form-page {
  display: flex;
  flex-direction: column;
  width: 100%;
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
.wizard-page { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.wizard-card, .wizard-body, .wizard-page { max-width: 100%; }
.wizard-page img, .wizard-page video, .wizard-page canvas { max-width: 100%; height: auto; }
.wizard-loading {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  padding: 60px; color: var(--gray-500); font-size: 13px;
}
.wizard-fade-enter-active, .wizard-fade-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.wizard-fade-enter-from { opacity: 0; transform: translateX(16px); }
.wizard-fade-leave-to { opacity: 0; transform: translateX(-16px); }

.wizard-nav {
  display: flex; align-items: center; justify-content: center; gap: 12px;
  padding: 12px 16px 16px; border-top: 1px solid var(--gray-100);
  background: var(--white); box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.06);
  position: sticky; bottom: 0; z-index: 5;
}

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
  min-width: 0;
  flex: 1;
}
/* Cascada departamento → provincia → municipio (rol 1). */
.geo-row-select { align-items: center; }
.geo-select { flex: 1; min-width: 0; }
.geo-falla {
  margin: 0;
  padding: 4px 14px 12px;
  font-size: 12px;
  color: var(--danger);
}

/* Campos */
.fl-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.fl-grid { display: grid; gap: 14px; }
.fl-grid-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.fl-grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.fl-label { font-size: 13px; font-weight: 500; color: var(--gray-700); }
.fl-label.required::after { content: ' *'; color: var(--danger); }
/* Controles: nunca desbordar el contenedor */
.fl-field .input,
.fl-field select,
.fl-field textarea,
.fl-field .select {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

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
/* Título de la tarjeta (Flutter `edan_page13.dart:70`: 14/w700 textPrimary). */
.resp-titulo {
  padding: 14px 16px 4px;
  font-size: 14px;
  font-weight: 700;
  color: var(--gray-800);
}
.resp-rows { padding: 4px 16px; }
.resp-row {
  display: flex; align-items: flex-start; gap: 8px;
  padding: 10px 0;
}
.resp-row + .resp-row { border-top: 1px solid var(--gray-100); }
.resp-label { flex-shrink: 0; width: 110px; font-size: 13px; font-weight: 600; color: var(--gray-500); }
.resp-value { font-size: 14px; font-weight: 600; color: var(--gray-700); overflow-wrap: anywhere; min-width: 0; flex: 1; }

/* Resumen */
.resumen-titulo-block { padding: 4px 2px 2px; }
.resumen-titulo { font-size: 22px; font-weight: 800; color: var(--gray-800); }
.resumen-sub { font-size: 12px; color: var(--gray-500); margin-top: 2px; }
/*
 * Restricciones del envío visibles (además del tooltip): bloqueo global y
 * motivo debajo de cada tarjeta pendiente.
 */
.resumen-bloqueo {
  display: flex; gap: 10px;
  margin: 10px 0 4px;
  padding: 12px 14px;
  border: 1px solid #FCD34D;
  border-left: 4px solid #D97706;
  border-radius: var(--radius-md);
  background: #FFFBEB;
  color: #78350F;
  font-size: 12px;
}
.resumen-bloqueo svg { flex-shrink: 0; margin-top: 1px; color: #B45309; }
.resumen-bloqueo strong { font-size: 13px; }
.resumen-bloqueo p { margin: 2px 0 6px; }
.resumen-bloqueo ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 2px; }
.resumen-motivos {
  padding: 8px 14px 10px 16px;
  background: #FFFBEB;
  border-top: 1px solid #FDE68A;
  font-size: 12px;
  color: #78350F;
}
.resumen-motivos-titulo { font-weight: 700; margin-bottom: 2px; }
.resumen-motivos ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 1px; }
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
/* Evidencia del resumen: miniaturas por fila, igual que `_Linea.fotos` de la app. */
.resumen-fotos { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.resumen-foto {
  width: 64px; height: 64px; padding: 0;
  border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px;
  overflow: hidden; background: #fff; cursor: zoom-in;
}
.resumen-foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
.resumen-foto:hover { border-color: var(--primary, #2563eb); }
.resumen-vacio { font-size: 12px; color: var(--gray-400); font-style: italic; }

/* Nota de envío: solo aparece cuando el formulario ya se puede enviar
 * (`edan_resumen_page.dart:192`, `if (_puedeEnviar())`). */
.resumen-pie {
  margin: 12px 0 0 28px;
  font-size: 12px;
  color: var(--gray-500);
}

/* Label "Observaciones" sobre el textarea de cada necesidad (page11) */
.hu-obs-titulo {
  display: block;
  margin-bottom: 6px;
  font-size: 13px;
  font-weight: 500;
  color: var(--gray-800);
}

/* Nota bajo la tarjeta de responsable (page13) */
.resp-nota {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--gray-500);
}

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
/* Caja 1 de la intro (app: `edan_form_wizard.dart:635`), con icono de guardar. */
.intro-caja {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 14px; margin-top: 8px;
  background: rgba(37, 99, 235, 0.08);
  border: 1px solid rgba(37, 99, 235, 0.35);
  border-radius: 12px;
  font-size: 13px; color: var(--gray-600);
}
.intro-caja svg { flex-shrink: 0; color: var(--primary); }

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
/*
 * FIX: el indicador se rellena solo por `.fl-check.active`, así que en las
 * tarjetas cuyo label NO lleva `fl-check` (`.ge-card`, `.vul-card`, `.hu-card`,
 * que usan `.fl-check-row { display: contents }`) la casilla quedaba VACÍA
 * aunque el registro estuviera marcado: solo cambiaba el borde de la tarjeta.
 * Con este selector el relleno sigue al estado real del <input>, en cualquier
 * variante de casilla. `--chk-color` permite el color por ítem de la app.
 */
.hidden-check:checked + .fl-check-indicator {
  background: var(--chk-color, var(--primary));
  border-color: var(--chk-color, var(--primary));
  color: var(--white);
}

@media (max-width: 1024px) {
  .fl-grid-2, .fl-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
  .fl-grid-2, .fl-grid-3 { grid-template-columns: minmax(0, 1fr); }
  .wizard-body { padding: 14px; }
  .page-header-actions { width: 100%; justify-content: stretch; }
  .page-header-actions .btn { flex: 1 1 140px; min-width: 0; }
  .page-header-actions .autosave { width: 100%; justify-content: flex-start; white-space: normal; }
  .wizard-nav { flex-direction: column-reverse; align-items: stretch; }
  .wizard-nav .btn { width: 100%; }
  .geo-row, .resp-fila { flex-direction: column; gap: 4px; }
  .geo-label, .resp-label { width: auto; flex-shrink: 1; }
  .resumen-head { align-items: flex-start; }
  .resumen-head > div:nth-child(2) { min-width: 0; flex: 1; }
  .toast { left: 16px; right: 16px; bottom: 16px; max-width: none; }
}

/* ══════════════════════════════════════════════════════════════════
   PAGE01 / PAGE02 — estilos del wizard adaptado de la app Flutter
   (colores tomados de `edan_page01.dart`: ámbar #FFF8E1/#FFB300/#6B4A00,
   panel de lugares maxHeight 220, texto secundario #757575)
   ══════════════════════════════════════════════════════════════════ */

/* Toggle "Mostrar todos los tipos" (TextButton alineado a la derecha) */
.ot-toggle-row { display: flex; justify-content: flex-end; margin-bottom: 4px; }
.ot-toggle {
  background: none; border: none; cursor: pointer;
  font-size: 12px; color: var(--primary); padding: 4px 6px;
  text-decoration: underline; text-underline-offset: 2px;
}
.ot-toggle:hover { color: var(--primary-100, #2C5282); }

/* Ámbito Urbano/Rural (ChoiceChip de la app) */
.ambito-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.ambito-label { font-size: 14px; font-weight: 600; color: var(--gray-700); }
.ambito-chip {
  padding: 6px 14px; font-size: 13px; font-weight: 600; cursor: pointer;
  border-radius: 8px; border: 1px solid var(--gray-300, #CBD5E1);
  background: var(--white); color: var(--gray-500);
  transition: var(--transition, all .18s ease);
}
.ambito-chip.active { background: var(--primary); border-color: var(--primary); color: #fff; }

/* Buscador de lugares del municipio */
.lugar-box { position: relative; display: flex; align-items: center; }
.lugar-box .input { padding-right: 38px; }
.lugar-caret {
  position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border: none; border-radius: 6px;
  background: transparent; color: var(--gray-500); cursor: pointer;
}
.lugar-caret:hover { background: var(--gray-100); }
.lugar-panel {
  margin-top: 6px; max-height: 220px; overflow-y: auto;
  background: var(--white); border: 1px solid var(--gray-300, #CBD5E1);
  border-radius: 10px; box-shadow: var(--shadow-md, 0 6px 18px rgba(15,23,42,.10));
}
.lugar-loading { display: flex; justify-content: center; padding: 16px; }
.lugar-item {
  display: flex; align-items: center; gap: 8px; width: 100%;
  padding: 8px 12px; font-size: 13px; text-align: left; cursor: pointer;
  background: none; border: none; border-bottom: 1px solid var(--gray-100);
  color: var(--gray-800);
}
.lugar-item:hover { background: var(--primary-50); }
.lugar-otro { color: var(--primary); font-weight: 600; border-bottom: none; }
.lugar-hint {
  margin: 0; padding: 8px 12px;
  font-size: 11px; font-style: italic; color: var(--gray-500);
}
.lugar-censo {
  margin: 6px 0 0 2px; font-size: 11px; color: var(--gray-500);
}

/* Aviso ámbar no bloqueante (equivale a EdanAvisoAfectaciones de la app) */
.aviso-amber {
  display: flex; align-items: flex-start; gap: 8px;
  margin: 8px 0; padding: 10px;
  font-size: 12px; line-height: 1.35; color: #6B4A00;
  background: #FFF8E1; border: 1px solid #FFB300; border-radius: 8px;
}
.aviso-amber svg { flex: none; color: #B26A00; margin-top: 1px; }
.p03-causa-nota {
  margin: 4px 0 6px;
  padding: 7px 9px;
  font-size: 11px;
  line-height: 1.35;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 6px;
}

/* Error de campo (solo visual, no bloquea: como errorText en la app) */
.input.is-error { border-color: var(--danger); box-shadow: 0 0 0 2px rgba(220,38,38,.12); }
.field-error { margin: 4px 0 0; font-size: 11px; color: var(--danger); }

/* Línea itálica con la fuente del promedio (page02) */
/* ══ PAGE08: padre + viviendas hijas (colores del fuente de la app) ══ */
.viv-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.viv-head-icon { display: inline-flex; width: 20px; height: 20px; color: var(--primary); }
.viv-head-icon svg { width: 20px; height: 20px; }
.viv-head-titulo { font-size: 15px; font-weight: 700; color: var(--gray-800); }

.viv-card {
  padding: 14px;
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: 12px;
}

/* Contadores derivados, solo lectura (edan_page08.dart:281-308) */
.viv-contadores { display: flex; gap: 12px; margin: 16px 0; }
.viv-contador {
  flex: 1; padding: 10px 12px; border-radius: 10px;
  display: flex; flex-direction: column; gap: 4px;
}
.viv-contador.is-total { background: rgba(185,28,28,.08); border: 1px solid rgba(185,28,28,.45); }
.viv-contador.is-total .viv-contador-valor { color: #B91C1C; }
.viv-contador.is-parcial { background: rgba(178,106,0,.08); border: 1px solid rgba(178,106,0,.45); }
.viv-contador.is-parcial .viv-contador-valor { color: #B26A00; }
.viv-contador-label { font-size: 12px; color: var(--gray-500); }
.viv-contador-valor { font-size: 20px; font-weight: 700; }

.viv-vacio { margin: 4px 0; font-size: 12px; color: var(--gray-500); }

.viv-hija {
  display: flex; align-items: center; gap: 10px;
  margin-bottom: 6px; padding: 8px 10px;
  background: var(--white);
  border: 1px solid var(--gray-200); border-radius: 8px;
}
.viv-mini {
  flex: none; width: 40px; height: 40px; overflow: hidden;
  border-radius: 8px; border: 1px solid var(--gray-200);
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--gray-100);
}
.viv-mini img { width: 100%; height: 100%; object-fit: cover; }
.viv-mini.sin-foto { background: #FFF8E1; border-color: #FFB300; }
.viv-mini-icon { display: inline-flex; width: 18px; height: 18px; color: var(--gray-500); }
.viv-mini-icon svg { width: 18px; height: 18px; }

.viv-hija-cuerpo { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.viv-hija-tipo { font-size: 13px; font-weight: 700; }
.viv-hija-tipo.is-total { color: #B91C1C; }
.viv-hija-tipo.is-parcial { color: #B26A00; }
.viv-hija-coords { font-size: 12px; color: var(--gray-500); }
.viv-hija-sinfoto { font-size: 11px; color: #B26A00; }
.viv-hija-acciones { display: flex; flex-direction: column; gap: 4px; }

.viv-agregar { width: 100%; justify-content: center; margin-top: 10px; font-weight: 700; }
.viv-hint-coords { margin: 0 0 10px; font-size: 11px; color: var(--gray-500); }

/* Línea itálica con la fuente del promedio (page02) */
.pph-fuente {
  margin: 4px 0 0; font-size: 11px; font-style: italic; color: var(--gray-500);
}

/* Definiciones desplegables (ExpansionTile de page02) */
.def-expander {
  margin-top: 14px; border: 1px solid var(--gray-200);
  border-radius: 10px; overflow: hidden; background: var(--white);
}
.def-head {
  display: flex; align-items: center; gap: 8px; width: 100%;
  padding: 10px 12px; cursor: pointer; text-align: left;
  border: none; background: none;
  /* `ExpansionTile` de la app: `Colors.blue.shade700` (#1976D2), 12 px. */
  font-size: 12px; font-weight: 600; color: #1976D2;
}
.def-head svg { flex: none; }
.def-caret { margin-left: auto; color: var(--gray-500); font-weight: 700; }
.def-body { padding: 0 12px 12px; display: grid; gap: 8px; }
/* `_DefinicionFila`: 11 px, alto 1.35, secundario; el concepto va en w600. */
.def-row { font-size: 11px; line-height: 1.35; color: var(--gray-500); }
.def-row strong { font-weight: 600; }

/* Tarjetas expandibles de page03 y page11 */
.ge-card, .hu-card, .vul-card {
  margin-bottom: 10px; padding: 8px 10px;
  background: var(--white); border: 1px solid var(--gray-200); border-radius: 10px;
  transition: var(--transition, all .18s ease);
}
.ge-card.active, .hu-card.active, .vul-card.active {
  border-color: var(--primary); box-shadow: 0 0 0 1.5px var(--primary) inset;
}
.vul-check { cursor: pointer; }
.fl-expand { padding: 10px 0 2px 34px; display: grid; gap: 8px; }

/* ── page03 ── */

/*
 * El icono de una casilla va SIEMPRE en el color del ítem, marcado o no: así lo
 * pintan `_checkAfectacion` (page01, `edan_page01.dart:1283`) y
 * `_checkPrimeraRespuesta` (page01/03, `edan_page03.dart:239`). `--chk-color`
 * permite el color propio por ítem (azul/verde/naranja de primera respuesta).
 */
.fl-check-icon { color: var(--chk-color, var(--primary)); }

/* La tarjeta del grupo etario usa #F8FAFC en la app (las hermanas, blanco). */
.ge-card { background: #F8FAFC; border-color: #E2E8F0; }
/* `CheckboxListTile.title` de la app: 13 / w700, a diferencia de los checkboxes
   de page01 que son w500. */
.ge-card .fl-check-label { font-weight: 700; color: #1E293B; }

/* Label con icono y color propios (`_campoTitulo`: Icon 16 + 4 + texto 13/w500). */
.p03-label {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 13px; font-weight: 500;
}
.p03-label-icon { display: inline-flex; flex: none; color: inherit; }
.p03-label-icon :deep(svg) { width: 16px; height: 16px; }

/* Salto entre las dos partes: NO lleva margen, `.wizard-page` ya reparte
   `gap: 14px` entre hermanos (añadir margen lo aflojaría por encima de los
   18 px de la app). */

/* Subtítulo de la parte 1: 12 px en la app (`edan_page03.dart:153-158`); la
   clase compartida `.fl-block-desc` es 11 px y se deja igual para las demás. */
.p03-desc { font-size: 12px; }

/* Page04: `N° Personas`, `Otras necesidades` y `Observaciones` llevan label
   14/w500 en la app (`edan_page04.dart:384-390, 413-419, 441-447`); el resto de
   los labels del wizard usan `.fl-label` (13 px), así que el ajuste es local. */
.p04-label { font-size: 14px; }

/* Casillas de primera respuesta: su color en borde y relleno al marcar. */
.fl-check.is-tinted.active { border-color: var(--chk-color); background: var(--white); }
.fl-check.is-tinted.active .fl-check-indicator {
  background: var(--chk-color);
  border-color: var(--chk-color);
  color: var(--white);
}

/* Motivo de devolución (page01 del wizard al abrir un rechazado) */
.motivo-devolucion {
  display: flex; align-items: flex-start; gap: 8px;
  margin-top: 10px; padding: 10px 12px;
  font-size: 12px; line-height: 1.4; color: var(--danger);
  background: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 8px;
}
.motivo-devolucion svg { flex: none; }

/* Motivo del bloqueo del "Siguiente", bajo la barra de navegación */
.nav-bloqueo {
  display: flex; align-items: center; gap: 6px;
  margin: 8px 0 0; font-size: 12px; color: #B26A00;
}
.nav-bloqueo svg { flex: none; }
.nav-aviso { margin: 8px 0 0; font-size: 11px; font-style: italic; color: var(--gray-500); }

.upload-progress-card {
  border: 1px solid #BFDBFE;
  background: #EFF6FF;
  color: #1E3A5F;
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 14px;
}
.upload-progress-card--warn {
  border-color: #FCD34D;
  background: #FFFBEB;
  color: #78350F;
}
.upload-progress-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; font-size: 13px; }
.upload-progress-text { margin: 0; font-size: 12px; line-height: 1.45; }
.upload-progress-bar { margin-top: 10px; height: 8px; background: rgba(30,58,95,0.12); border-radius: 999px; overflow: hidden; }
.upload-progress-fill { height: 100%; background: #2563EB; border-radius: 999px; transition: width .2s ease; }
.upload-progress-list { margin: 8px 0 10px; padding-left: 18px; font-size: 12px; display: flex; flex-direction: column; gap: 4px; }

.foto-modal-lista { display: flex; flex-direction: column; gap: 8px; max-height: 50vh; overflow: auto; margin-top: 6px; }
.foto-modal-item { border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 10px 12px; background: #fff; }
.foto-modal-item-main { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.foto-modal-nombre { font-size: 13px; color: #1f2937; }
.foto-modal-estado { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; background: #f3f4f6; color: #374151; white-space: nowrap; }
.foto-modal-estado.is-subiendo { background: #dbeafe; color: #1d4ed8; }
.foto-modal-estado.is-subida { background: #dcfce7; color: #166534; }
.foto-modal-estado.is-rechazado, .foto-modal-estado.is-error { background: #fee2e2; color: #b91c1c; }
.foto-modal-estado.is-pendiente { background: #fef3c7; color: #92400e; }
.foto-modal-meta { margin-top: 4px; font-size: 12px; color: #6b7280; display: flex; gap: 10px; flex-wrap: wrap; }
.foto-modal-error { color: #b91c1c; }
.btn-sm { padding: 6px 10px; font-size: 12px; }

/* Botón bloqueado y aviso de solo lectura */
.btn.is-blocked { opacity: .45; cursor: not-allowed; }

.rol-aviso-no-edicion {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  margin: 0 0 16px;
  padding: 14px 16px;
  border-radius: 12px;
  background: #FFFBEB;
  border: 1px solid #FDE68A;
  color: #92400E;
}
.rol-aviso-no-edicion svg { flex-shrink: 0; margin-top: 2px; color: #D97706; }
.rol-aviso-no-edicion strong { display: block; font-size: 14px; color: #78350F; margin-bottom: 2px; }
.rol-aviso-no-edicion p { margin: 0; font-size: 13px; line-height: 1.5; color: #92400E; }
.solo-lectura {
  margin-top: 10px; padding: 10px 12px;
  font-size: 12px; color: var(--gray-700);
  background: var(--gray-100); border: 1px solid var(--gray-300, #CBD5E1);
  border-radius: 8px;
}

.viv-mini-img-click{cursor:zoom-in}
.viv-mini-img-click:hover{opacity:.9}
.foto-lightbox{position:fixed;inset:0;z-index:1200;background:rgba(15,23,42,.72);display:flex;align-items:center;justify-content:center;padding:16px}
.foto-lightbox-card{position:relative;max-width:min(96vw,1200px);max-height:90vh}
.foto-lightbox-img{max-width:min(96vw,1200px);max-height:90vh;object-fit:contain;border-radius:10px;display:block;background:#111827}
.foto-lightbox-close{position:absolute;top:-10px;right:-10px;width:34px;height:34px;border:none;border-radius:999px;background:#fff;color:#111827;font-size:20px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.2)}

.manual-btn{--manual-accent:#2563EB;--manual-accent-contrast:#fff;display:inline-flex;align-items:center;gap:8px;background:var(--manual-accent);color:var(--manual-accent-contrast);border:1px solid var(--manual-accent);font-weight:700;animation:manual-pulse 1.8s ease-in-out infinite;transform-origin:center}
.manual-btn:hover,.manual-btn:focus-visible{background:color-mix(in srgb,var(--manual-accent) 85%, #000);border-color:color-mix(in srgb,var(--manual-accent) 85%, #000);color:var(--manual-accent-contrast);animation:none;transform:translateY(-1px)}
@keyframes manual-pulse{0%,100%{transform:scale(1);box-shadow:0 0 0 0 color-mix(in srgb,var(--manual-accent) 35%, transparent)}50%{transform:scale(1.06);box-shadow:0 0 0 8px color-mix(in srgb,var(--manual-accent) 0%, transparent)}}
@media (prefers-reduced-motion: reduce){.manual-btn{animation:none}}
</style>
