<template>
  <div class="import-page">
    <div class="flow card">
      <div class="flow-head">
        <div>
          <p class="eyebrow">Importación de datos OND</p>
          <h1 class="flow-title">Importación de Excel EDAN</h1>
          <p class="flow-sub">Dos caminos: subir un Excel ya preparado o llenar los datos en esta página. En ambos casos se verifica antes de importar.</p>
        </div>
        <a class="btn btn-plantilla" :href="plantillaUrl" download="FormatoBD_EDAN_plantilla.xlsx">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span class="btn-plantilla-text"><strong>Descargar plantilla</strong><small>FormatoBD_EDAN (.xlsx)</small></span>
        </a>
      </div>
      <div class="modos modos-single">
        <button type="button" class="modo" :class="{ active: modo === 'archivo' }" @click="modo='archivo'">
          <span class="modo-n">1</span>
          <span class="modo-t"><strong>Verificar y subir</strong><small>Tengo el Excel listo</small></span>
        </button>
        <button v-if="false" type="button" class="modo" :class="{ active: modo === 'generar' }" @click="modo='generar'">
          <span class="modo-n">2</span>
          <span class="modo-t"><strong>Generar, completar y subir</strong><small>Lleno los datos aquí</small></span>
        </button>
      </div>
    </div>

    <!-- Camino 1: archivo propio -->
    <div v-if="modo==='archivo'" class="stage">
      <section class="card pad panel-ancha">
        <h2 class="title">Verificar y subir</h2>
        <p class="sub">Al pulsar, se revisa la estructura y las relaciones del archivo en tu navegador; si todo es consistente, se importa automáticamente.</p>

        <div v-if="archivo" class="file-card">
          <div class="file-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>
          <div class="file-info"><strong>{{ archivo.name }}</strong><span>{{ formatBytes(archivo.size) }}</span></div>
          <button type="button" class="link-danger" :disabled="cargando" @click="limpiarArchivo">Quitar</button>
        </div>
        <label v-else class="drop" @dragover.prevent @drop.prevent="onDrop">
          <input ref="fileInput" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="file-input" @change="onFileChange" />
          <div class="drop-ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/></svg></div>
          <div class="drop-tx"><strong>Arrastra el Excel o haz clic para elegirlo</strong><span>FormatoBD_EDAN.xlsx · 13 hojas</span></div>
        </label>

        <div class="actions">
          <button type="button" class="btn btn-import" :disabled="!archivo || cargando" @click="verificarYSubir">
            <span v-if="cargando" class="spinner"></span>{{ cargando ? 'Procesando…' : 'Verificar y subir' }}
          </button>
          <button v-if="archivo || error || verif" type="button" class="btn btn-ghost" :disabled="cargando" @click="limpiarTodo">Limpiar</button>
        </div>
        <div v-if="error" class="alert alert-error"><strong>No se pudo procesar.</strong><span>{{ error }}</span></div>
      </section>
    </div>

    <!-- Camino 2: generar en la web -->
    <div v-if="modo==='generar'" class="stage gen-form">
      <div v-if="errorGen" class="alert alert-error"><strong>Falta completar:</strong><span>{{ errorGen }}</span></div>

      <section class="card pad" id="sec-cabezal">
        <div class="title-row"><span class="paso-badge">Hoja 1 · EDAN principal</span><h2 class="title">Cabezal EDAN</h2></div>
        <p class="sub">Datos generales del evento. Genera la hoja “EDAN principal” (encabezados en fila 2, igual al FormatoBD).</p>
        <div class="form-grid">
          <label class="field"><span>Código EDAN *</span><input v-model="gen.codigo_edan" class="input" placeholder="070101/2026/001" /></label>
          <label class="field"><span>Departamento *</span>
            <select v-model="depSel" class="input">
              <option value="">Seleccionar…</option>
              <option v-for="d in departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </label>
          <label class="field"><span>Provincia *</span>
            <select v-model="provSel" class="input" :disabled="!depSel">
              <option value="">{{ depSel ? 'Seleccionar…' : 'Elige departamento' }}</option>
              <option v-for="p in provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </label>
          <label class="field"><span>Municipio *</span>
            <select v-model="munSel" class="input" :disabled="!provSel">
              <option value="">{{ provSel ? 'Seleccionar…' : 'Elige provincia' }}</option>
              <option v-for="m in municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </label>
          <label class="field"><span>Tipo de evento *</span>
            <select v-model="tipoSel" class="input">
              <option value="">Seleccionar…</option>
              <option v-for="te in tiposEvento" :key="(te as any).id_tipo_evento ?? (te as any).id" :value="(te as any).id_tipo_evento ?? (te as any).id">{{ te.nombre }}</option>
            </select>
          </label>
          <label class="field"><span>Fecha evento *</span><input v-model="gen.fecha_evento" class="input" type="date" /></label>
          <label class="field"><span>Fecha llenado</span><input v-model="gen.fecha_llenado" class="input" type="date" /></label>
          <label class="field"><span>Hora evento</span><input v-model="gen.hora_evento" class="input" type="time" /></label>
          <label class="field"><span>Nombre alcalde</span><input v-model="gen.nombre_alcalde" class="input" /></label>
          <label class="field"><span>Celular alcalde</span><input v-model="gen.celular_alcalde" class="input" /></label>
          <label class="field"><span>Población afectada <small class="calc-note">(suma de comunidades)</small></span><input :value="totales.poblacion_afectada" class="input input-calc" type="number" readonly tabindex="-1" /></label>
          <label class="field"><span>Familias afectadas <small class="calc-note">(suma de comunidades)</small></span><input :value="totales.familias_afectadas" class="input input-calc" type="number" readonly tabindex="-1" /></label>
          <label class="field"><span>Familias damnificadas <small class="calc-note">(suma de comunidades)</small></span><input :value="totales.familias_damnificadas" class="input input-calc" type="number" readonly tabindex="-1" /></label>
        </div>
        <p v-if="cargandoCatalogos" class="muted" style="margin-top:8px;font-size:12px">Cargando catálogos…</p>
      </section>

      <section class="card pad" id="sec-principal-resumen">
        <div class="block-head" style="margin-bottom:6px">
          <div>
            <span class="paso-badge">Hoja 1 · resumen por secciones</span>
            <h3 class="h4" style="font-size:15px">Resumen del EDAN principal <span class="muted" style="font-weight:600">— opcional</span></h3>
            <p class="sub" style="margin:4px 0 0;font-size:12.5px">Campos de las secciones 3.2 a 11 en la hoja principal. Llena solo lo que aplique; lo demás queda en 0/No.</p>
          </div>
        </div>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">3.2</span> Impacto en la población <span class="sec-sin">opcional</span></summary>
          <div class="psec-body">
            <div class="mini-grid">
              <label class="field"><span>Fallecidos 0-5</span><input v-model.number="gen.fallec_0_5" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Heridos 0-5</span><input v-model.number="gen.heridos_0_5" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Desap. 0-5</span><input v-model.number="gen.desap_0_5" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Obs. 0-5</span><input v-model="gen.obs_0_5" class="input input-sm" /></label>
              <label class="field"><span>Fallecidos 6-18</span><input v-model.number="gen.fallec_6_18" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Heridos 6-18</span><input v-model.number="gen.heridos_6_18" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Desap. 6-18</span><input v-model.number="gen.desap_6_18" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Obs. 6-18</span><input v-model="gen.obs_6_18" class="input input-sm" /></label>
              <label class="field"><span>Fallecidos 19-60</span><input v-model.number="gen.fallec_19_60" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Heridos 19-60</span><input v-model.number="gen.heridos_19_60" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Desap. 19-60</span><input v-model.number="gen.desap_19_60" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Obs. 19-60</span><input v-model="gen.obs_19_60" class="input input-sm" /></label>
              <label class="field"><span>Fallecidos 60+</span><input v-model.number="gen.fallec_60" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Heridos 60+</span><input v-model.number="gen.heridos_60" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Desap. 60+</span><input v-model.number="gen.desap_60" class="input input-sm" type="number" min="0" /></label>
              <label class="field"><span>Obs. 60+</span><input v-model="gen.obs_60" class="input input-sm" /></label>
            </div>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">3.3</span> Primera respuesta <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>Búsqueda</span><select v-model="gen.busqueda" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Salvamento/Rescate</span><select v-model="gen.salvamento" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Evacuación</span><select v-model="gen.evacuacion" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field" style="grid-column:span 2"><span>Obs. primera respuesta</span><input v-model="gen.obs_primera" class="input input-sm" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">4</span> Salud (resumen) <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>N° Establecimientos</span><input v-model.number="gen.salud_est" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Daño parcial</span><input v-model.number="gen.salud_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Daño total</span><input v-model.number="gen.salud_total" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Médicos af.</span><input v-model.number="gen.medicos_af" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Enfermeras af.</span><input v-model.number="gen.enfermeras_af" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Otros af.</span><input v-model.number="gen.otros_af" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Botiquines (nro personas)</span><input v-model.number="gen.botiquines" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Otras necesidades</span><input v-model="gen.salud_necesidades" class="input input-sm" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">5.1</span> Infraestructura vial <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>N° Tramos</span><input v-model.number="gen.viales_tramos" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Daño parcial (Km)</span><input v-model.number="gen.viales_parcial_km" class="input input-sm" type="number" min="0" step="any" /></label>
            <label class="field"><span>Daño total (Km)</span><input v-model.number="gen.viales_total_km" class="input input-sm" type="number" min="0" step="any" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">5.2</span> Infraestructura pública <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>N° Estructuras</span><input v-model.number="gen.infra_n" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Daño parcial</span><input v-model.number="gen.infra_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Daño total</span><input v-model.number="gen.infra_total" class="input input-sm" type="number" min="0" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">6</span> Servicios básicos <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>Luz parcial</span><input v-model.number="gen.luz_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Luz total</span><input v-model.number="gen.luz_total" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Agua parcial</span><input v-model.number="gen.agua_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Agua total</span><input v-model.number="gen.agua_total" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Alcantarillado parcial</span><input v-model.number="gen.alc_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Alcantarillado total</span><input v-model.number="gen.alc_total" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Gas parcial</span><input v-model.number="gen.gas_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Gas total</span><input v-model.number="gen.gas_total" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Telecom. parcial</span><input v-model.number="gen.telec_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Telecom. total</span><input v-model.number="gen.telec_total" class="input input-sm" type="number" min="0" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">7</span> Educación <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>N° U.E.</span><input v-model.number="gen.ue_n" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Daño parcial</span><input v-model.number="gen.edu_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Daño total</span><input v-model.number="gen.edu_total" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Suspensión de clases</span><select v-model="gen.edu_suspension" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Pérdida material educativo</span><select v-model="gen.edu_perdida_material" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Funciona como albergue</span><select v-model="gen.edu_albergue" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>N° Estudiantes afectados</span><input v-model.number="gen.edu_estudiantes" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>N° Profesores afectados</span><input v-model.number="gen.edu_profesores" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>N° Administrativos afectados</span><input v-model.number="gen.edu_admin" class="input input-sm" type="number" min="0" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">8</span> Vivienda <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>N° de viviendas</span><input v-model.number="gen.viv_n" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Viviendas parcial</span><input v-model.number="gen.viv_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Viviendas total</span><input v-model.number="gen.viv_total" class="input input-sm" type="number" min="0" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">9</span> Agropecuario <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>Has. afectadas</span><input v-model.number="gen.has_afectadas" class="input input-sm" type="number" min="0" step="any" /></label>
            <label class="field"><span>Has. perdidas</span><input v-model.number="gen.has_perdidas" class="input input-sm" type="number" min="0" step="any" /></label>
            <label class="field"><span>Animales afectados</span><input v-model.number="gen.animales_afectados" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Animales muertos</span><input v-model.number="gen.animales_muertos" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Infra prod. parcial</span><input v-model.number="gen.infra_prod_parcial" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Infra prod. total</span><input v-model.number="gen.infra_prod_total" class="input input-sm" type="number" min="0" /></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">10</span> Protección (resumen) <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>Niñas/Niños 0-5 M</span><input v-model.number="gen.ninos05_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Niñas/Niños 0-5 H</span><input v-model.number="gen.ninos05_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Niñas/Niños 6-12 M</span><input v-model.number="gen.ninos612_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Niñas/Niños 6-12 H</span><input v-model.number="gen.ninos612_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Adolescentes M</span><input v-model.number="gen.adoles_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Adolescentes H</span><input v-model.number="gen.adoles_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Muj. lactantes M</span><input v-model.number="gen.lactantes_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Muj. lactantes H</span><input v-model.number="gen.lactantes_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Muj. embarazadas M</span><input v-model.number="gen.embarazadas_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Muj. embarazadas H</span><input v-model.number="gen.embarazadas_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Adultos mayores M</span><input v-model.number="gen.mayores_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Adultos mayores H</span><input v-model.number="gen.mayores_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Discapacidad M</span><input v-model.number="gen.disc_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Discapacidad H</span><input v-model.number="gen.disc_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Enf. inhabilitante M</span><input v-model.number="gen.enf_m" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Enf. inhabilitante H</span><input v-model.number="gen.enf_h" class="input input-sm" type="number" min="0" /></label>
            <label class="field"><span>Apoyo psicológico</span><select v-model="gen.apoyo_psico" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Reposición documentos</span><select v-model="gen.repos_docs" class="input input-sm"><option>No</option><option>Sí</option></select></label>
          </div>
        </details>

        <details class="psec"><summary class="psec-sum"><span class="sec-n">11</span> Necesidades humanitarias <span class="sec-sin">opcional</span></summary>
          <div class="psec-body mini-grid">
            <label class="field"><span>Alimentos</span><select v-model="gen.nh_alimentos" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Refugio/Vivienda</span><select v-model="gen.nh_refugio" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Ropa de cama</span><select v-model="gen.nh_ropa_cama" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Art. higiene</span><select v-model="gen.nh_higiene" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Art. cocina</span><select v-model="gen.nh_cocina" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Prendas de vestir</span><select v-model="gen.nh_vestir" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Herramientas</span><select v-model="gen.nh_herramientas" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Alm. agua</span><select v-model="gen.nh_alm_agua" class="input input-sm"><option>No</option><option>Sí</option></select></label>
            <label class="field"><span>Baños</span><select v-model="gen.nh_banos" class="input input-sm"><option>No</option><option>Sí</option></select></label>
          </div>
        </details>
      </section>

      <section class="card pad" id="sec-comunidades">
        <div class="block-head"><div><span class="paso-badge">Hoja 12 · Comunidades</span><span class="link-chip">{{ cabecalChip }}</span><h3 class="h4" style="margin:0">Comunidades del EDAN</h3></div><button type="button" class="btn btn-ghost btn-sm" @click="agregarComunidad">+ Agregar comunidad</button></div>
        <p class="sub" style="margin:2px 0 10px;font-size:12.5px">Cada comunidad recibe un <b>ID</b> que vincula las hojas de detalle (4–11) con este EDAN.</p>
        <div class="table-wrap">
          <table class="tabla">
            <thead><tr><th class="num">ID</th><th>Localidad/Comunidad</th><th>Fecha evento</th><th>Población afectada</th><th>Familias afectadas</th><th>Familias damnificadas</th><th class="num">Reg. detalle</th><th></th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in comunidades" :key="i">
                <td class="num"><span class="id-badge">#{{ i + 1 }}</span></td>
                <td><input v-model="c.localidad" class="input input-sm" placeholder="Nombre de la localidad" /></td>
                <td><input v-model="c.fecha_evento" class="input input-sm" type="date" /></td>
                <td><input v-model.number="c.poblacion_afectada" class="input input-sm" type="number" min="0" /></td>
                <td><input v-model.number="c.familias_afectadas" class="input input-sm" type="number" min="0" /></td>
                <td><input v-model.number="c.familias_damnificadas" class="input input-sm" type="number" min="0" /></td>
                <td class="num"><span v-if="totalEnlaces(i)" class="link-badge">{{ totalEnlaces(i) }}</span><span v-else class="muted">0</span></td>
                <td><button type="button" class="link-danger" @click="comunidades.splice(i,1)">Quitar</button></td>
              </tr>
              <tr v-if="!comunidades.length"><td colspan="8" class="muted" style="padding:14px">Agrega al menos una comunidad.</td></tr>
            </tbody>
          </table>
        </div>
        <p v-if="!comOk" class="wz-hint" style="margin-top:10px">Agrega al menos una comunidad con nombre (base para las hojas de detalle).</p>
      </section>

      <section v-if="comOk" class="card pad">
        <div class="block-head"><div><span class="paso-badge">Rastreo</span><h3 class="h4" style="margin:0">Mapa de vínculos · {{ gen.codigo_edan || 'EDAN sin código' }}</h3></div></div>
        <p class="sub" style="margin:2px 0 10px;font-size:12.5px">Así queda el archivo: cada hoja de detalle apunta a una comunidad por <b>Código EDAN + ID</b>.</p>
        <div class="table-wrap">
          <table class="tabla mapa">
            <thead><tr><th>Comunidad (ID)</th><th v-for="s in Object.keys(SHEETS_DEF)" :key="s">{{ s }}</th></tr></thead>
            <tbody>
              <tr v-for="c in locRows" :key="c.idx">
                <td><b>{{ c.localidad }}</b> <span class="id-badge">#{{ c.idx + 1 }}</span></td>
                <td v-for="s in Object.keys(SHEETS_DEF)" :key="s" class="num"><span v-if="enlacesDe(c.idx)[s]" class="mapa-dot">{{ enlacesDe(c.idx)[s] }}</span><span v-else class="muted">·</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="filasSinComunidad" class="alert alert-warnx">Las filas de detalle sin comunidad asignada no se incluirán en el Excel.</div>
      </section>

      <div class="card pad sec-intro" id="sec-detalle">
        <div class="block-head" style="margin-bottom:0">
          <div>
            <span class="paso-badge">Hojas 4 a 11 · incisos</span><span class="link-chip">{{ cabecalChip }} + ID de comunidad</span>
            <h3 class="h4" style="font-size:15px">Secciones del EDAN <span class="muted" style="font-weight:600">— cada una es opcional</span></h3>
            <p class="sub" style="margin:4px 0 0;font-size:12.5px">Llena solo las secciones afectadas por el evento; las que queden vacías se generan en el Excel con encabezados (sin filas).</p>
          </div>
        </div>
      </div>

      <section v-for="sec in Object.keys(SHEETS_DEF)" :key="sec" class="card pad sec-card" :class="{ abierta: secAbierta === sec, llena: enlacesPorSeccion(sec) > 0 }">
        <button type="button" class="sec-head sec-head-card" @click="secAbierta = secAbierta === sec ? null : sec">
          <span class="sec-n">{{ secNum(sec) }}</span>
          <div class="sec-head-main">
            <span class="sec-name">{{ secTit(sec) }}</span>
            <span class="sec-sheet">Hoja {{ sec }}</span>
          </div>
          <span class="sec-count" v-if="enlacesPorSeccion(sec)">{{ enlacesPorSeccion(sec) }} registro(s)</span>
          <span class="sec-sin" v-else>sin datos · opcional</span>
          <span class="sec-agg" @click.stop="aggSec(sec)">+ Agregar registro</span>
          <svg class="sec-chev" :class="{ open: secAbierta === sec }" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div v-if="secAbierta === sec" class="sec-body">
          <div v-for="(row, ri) in detalle[sec]" :key="sec + ri" class="sec-row">
            <div class="sec-fields">
              <label v-for="f in uiFields(sec)" :key="f.h" class="field">
                <span>{{ f.h }}<em v-if="f.ui === 'localidad'"> *</em></span>
                <select v-if="f.ui === 'localidad'" v-model="row.__locIdx" class="input input-sm">
                  <option value="">— comunidad —</option>
                  <option v-for="c in comunidades.filter(x => String(x.localidad).trim())" :value="String(comunidades.indexOf(c))">{{ c.localidad }} · ID {{ comunidades.indexOf(c) + 1 }}</option>
                </select>
                <select v-else-if="f.ui === 'yn'" v-model="row[f.h]" class="input input-sm">
                  <option value="">—</option><option>Sí</option><option>No</option>
                </select>
                <input v-else-if="f.ui === 'num'" v-model="row[f.h]" class="input input-sm" type="number" min="0" />
                <input v-else v-model="row[f.h]" class="input input-sm" />
              </label>
            </div>
            <button type="button" class="link-danger" @click="delSec(sec, ri)">Quitar</button>
          </div>
          <div v-if="!detalle[sec].length" class="sec-empty">Sin registros en esta hoja. Usa “+ Agregar registro” si esta sección fue afectada.</div>
        </div>
      </section>

      <div class="card pad">
        <div v-if="errorGen" class="alert alert-error" style="margin-bottom:10px"><strong>Falta completar:</strong><span>{{ errorGen }}</span></div>
        <div class="form-actions">
          <button type="button" class="btn btn-import" :disabled="cargando" @click="generarYSubir">
            <span v-if="cargando" class="spinner"></span>{{ cargando ? 'Procesando…' : 'Generar, completar y subir' }}
          </button>
          <button type="button" class="btn btn-ghost" :disabled="cargando" @click="guardarLocal">Solo descargar Excel</button>
          <span class="wz-summary">El Excel tendrá las 13 hojas: cabezal + {{ locRows.length }} comunidad(es){{ totalDetalle ? ' y ' + totalDetalle + ' registro(s) en ' + secsConDatos + ' secciones' : '' }}. Las secciones sin datos se generan solo con encabezados.</span>
        </div>
      </div>
    </div>

    <!-- progreso -->
    <div v-if="cargando" class="card pad progress-wrap">
      <div class="progress-top">
        <span class="progress-label">{{ fase === 'procesando' ? 'Archivo enviado · el servidor está procesando e importando…' : 'Verificando y subiendo el archivo…' }}</span>
        <b class="progress-pct">{{ fase === 'procesando' ? '' : progreso + '%' }}</b>
      </div>
      <div class="progress-track"><div class="progress-fill" :class="{ indeterminate: fase === 'procesando' }" :style="{ width: fase === 'procesando' ? '35%' : progreso + '%' }"></div></div>
      <small class="progress-hint">No cierres la página. Los archivos grandes pueden tardar unos minutos.</small>
    </div>

    <!-- errores de verificación local -->
    <section v-if="verif && verif.errores.length && !cargando" class="card pad">
      <div class="result-head">
        <div><h3 class="result-title">La verificación detectó problemas — no se subió nada</h3><p class="result-sub">Corrige el archivo y vuelve a intentarlo.</p></div>
        <span class="badge is-err">{{ verif.errores.length }} error(es)</span>
      </div>
      <div class="two-tables">
        <div>
          <div class="block-head"><h4 class="h4">Errores</h4><span class="count err">{{ verif.errores.length }}</span></div>
          <div class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Detalle</th></tr></thead><tbody><tr v-for="(e,i) in verif.errores.slice(0,200)" :key="'e'+i"><td>{{ e.hoja }}</td><td class="num">{{ e.fila || '-' }}</td><td>{{ e.detalle }}</td></tr></tbody></table></div>
        </div>
        <div>
          <div class="block-head"><h4 class="h4">Advertencias</h4><span class="count warn">{{ verif.advertencias.length }}</span></div>
          <div v-if="!verif.advertencias.length" class="empty ok">Sin advertencias.</div>
          <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Detalle</th></tr></thead><tbody><tr v-for="(e,i) in verif.advertencias.slice(0,200)" :key="'a'+i"><td>{{ e.hoja }}</td><td class="num">{{ e.fila || '-' }}</td><td>{{ e.detalle }}</td></tr></tbody></table></div>
        </div>
      </div>
    </section>

    <!-- resultado importación -->
    <section v-if="resultado && !cargando" class="card pad">
      <div class="result-head">
        <div><h3 class="result-title">Resultado de la importación</h3><p class="result-sub">{{ nombreSubido }} · {{ resultado.procedencia || '-' }}<span v-if="resultado.id_importacion"> · importación #{{ resultado.id_importacion }}</span></p></div>
        <span class="badge" :class="estadoClase">{{ estadoTexto }}</span>
      </div>
      <div class="metrics-row">
        <div class="metric"><span class="metric-label">EDAN procesadas</span><span class="metric-value">{{ n(resultado.edanes?.procesados) }}</span></div>
        <div class="metric ok"><span class="metric-label">Insertadas</span><span class="metric-value">{{ n(resultado.edanes?.insertados) }}</span></div>
        <div class="metric warn"><span class="metric-label">Omitidas</span><span class="metric-value">{{ n(resultado.edanes?.omitidos) }}</span></div>
        <div class="metric err"><span class="metric-label">Errores</span><span class="metric-value">{{ n(resultado.edanes?.errores) }}</span></div>
        <div class="metric"><span class="metric-label">Localidades insertadas</span><span class="metric-value">{{ n(resultado.localidades?.insertadas) }}</span></div>
      </div>
      <div class="detail-layout">
        <section class="tabs-card">
          <div class="tabs">
            <button v-for="tb in tabs" :key="tb.id" type="button" class="tab" :class="{ active: tabActiva === tb.id }" @click="tabActiva = tb.id">{{ tb.label }} <span class="tab-n" :class="tb.tone">{{ tb.count }}</span></button>
          </div>
          <div class="tab-panel">
            <div v-if="tabActiva === 'motivos'">
              <div v-if="!motivos.length" class="empty ok">Sin motivos reportados.</div>
              <div v-else class="motivos"><div v-for="m in motivos" :key="m.motivo" class="motivo"><span class="motivo-n">{{ m.cantidad }}</span><span class="motivo-t">{{ m.motivo }}</span></div></div>
            </div>
            <div v-else-if="tabActiva === 'no_exitosos'">
              <div v-if="!(resultado.no_exitosos || []).length" class="empty ok">Ningún registro no exitoso.</div>
              <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Código EDAN</th><th>Motivo</th></tr></thead><tbody><tr v-for="(r,i) in (resultado.no_exitosos||[]).slice(0,100)" :key="'ne'+i"><td>{{ r.hoja || '-' }}</td><td class="num">{{ r.fila ?? '-' }}</td><td class="mono">{{ r.codigo_edan || '-' }}</td><td>{{ r.motivo || '-' }}</td></tr></tbody></table></div>
            </div>
            <div v-else-if="tabActiva === 'exitosos'">
              <div v-if="!(resultado.exitosos || []).length" class="empty">No hay registros exitosos.</div>
              <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Código EDAN</th><th>Origen</th><th>Acción</th></tr></thead><tbody><tr v-for="(r,i) in (resultado.exitosos||[]).slice(0,100)" :key="'ok'+i"><td class="mono">{{ r.codigo_edan || '-' }}</td><td class="mono muted">{{ r.origen_id || '-' }}</td><td><span class="pill-ok">{{ r.accion || 'ok' }}</span></td></tr></tbody></table></div>
            </div>
            <div v-else>
              <div v-if="!(resultado.advertencias || []).length" class="empty ok">Sin advertencias.</div>
              <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Código</th><th>Detalle</th></tr></thead><tbody><tr v-for="(r,i) in (resultado.advertencias||[]).slice(0,100)" :key="'ad'+i"><td>{{ r.hoja || '-' }}</td><td class="num">{{ r.fila ?? '-' }}</td><td class="mono">{{ r.codigo_edan || '-' }}</td><td>{{ r.detalle || '-' }}</td></tr></tbody></table></div>
            </div>
          </div>
        </section>
        <aside class="card side-metrics">
          <h4 class="h4">Secciones del archivo</h4>
          <div class="metric-rows"><div v-for="s in seccionesLista" :key="s.key" class="metric-row"><span>{{ s.label }}</span><b>{{ s.value }}</b></div><div v-if="!seccionesLista.length" class="metric-row"><span class="muted">Sin datos de secciones</span><b>-</b></div></div>
        </aside>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { apiV2 } from '../../api/config'
import { catalogosService } from '../../api/catalogos'
import type { Departamento, Municipio, Provincia, TipoEvento } from '../../types'
import * as XLSX from 'xlsx'

const modo = ref<'archivo' | 'generar'>('archivo')

const archivo = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const cargando = ref(false)
const progreso = ref(0)
const fase = ref<'subiendo' | 'procesando' | ''>('')
const error = ref('')
const errorGen = ref('')
const resultado = ref<any>(null)
const verif = ref<any>(null)
const nombreSubido = ref('')
const tabActiva = ref<'motivos' | 'no_exitosos' | 'exitosos' | 'advertencias'>('no_exitosos')

const HOJAS_REQ = ['EDAN principal','4. Salud','5.1 Viales','5.2 Infra Públ.','6. Servicios','7. Educación','8. Vivienda','9.1 Agricultura','9.2 Pecuario','9.3 Infra Prod.','10. Protección','11. Necesidades Hum.','12. Comunidades']
const plantillaUrl = import.meta.env.BASE_URL + 'plantillas/FormatoBD_EDAN_plantilla.xlsx'

const n = (v: any) => { const x = Number(v); return Number.isFinite(x) ? x : 0 }
const formatBytes = (bytes: number) => { if (!bytes) return '0 B'; const k = 1024, s = ['B','KB','MB','GB']; const i = Math.min(Math.floor(Math.log(bytes)/Math.log(k)), s.length-1); return (bytes/Math.pow(k,i)).toFixed(i?1:0) + ' ' + s[i] }
const norm = (s: any) => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')

const motivos = computed(() => {
  const pm = resultado.value?.por_motivo || {}
  return Object.entries(pm).map(([motivo, cantidad]: [string, any]) => ({ motivo, cantidad: Number(cantidad) || 0 })).sort((a, b) => b.cantidad - a.cantidad)
})
const seccionesLista = computed(() => {
  const sec = resultado.value?.secciones || {}
  return Object.entries(sec).map(([key, value]: [string, any]) => ({ key, label: String(key).replace(/_/g, ' '), value: Number(value) || 0 }))
})
const tabs = computed(() => [
  { id: 'motivos' as const, label: 'Por motivo', count: motivos.value.length, tone: '' },
  { id: 'no_exitosos' as const, label: 'No exitosos', count: (resultado.value?.no_exitosos || []).length, tone: 'err' },
  { id: 'exitosos' as const, label: 'Exitosos', count: (resultado.value?.exitosos || []).length, tone: 'ok' },
  { id: 'advertencias' as const, label: 'Advertencias', count: (resultado.value?.advertencias || []).length, tone: 'warn' },
])
const estadoTexto = computed(() => {
  if (!resultado.value) return '-'
  const err = n(resultado.value?.edanes?.errores)
  const omit = n(resultado.value?.edanes?.omitidos)
  if (err > 0) return 'Con errores'
  if (omit > 0) return 'Con omisiones'
  return 'Completada'
})
const estadoClase = computed(() => {
  const err = n(resultado.value?.edanes?.errores)
  const omit = n(resultado.value?.edanes?.omitidos)
  if (err > 0) return 'is-err'
  if (omit > 0) return 'is-warn'
  return 'is-ok'
})

function onFileChange(e: Event) { const input = e.target as HTMLInputElement; archivo.value = input.files?.[0] || null; error.value = ''; verif.value = null }
function onDrop(e: DragEvent) { const f = e.dataTransfer?.files?.[0]; if (f) { archivo.value = f; error.value = ''; verif.value = null } }
function limpiarArchivo() { archivo.value = null; if (fileInput.value) fileInput.value.value = '' }
function limpiarTodo() { limpiarArchivo(); resultado.value = null; verif.value = null; error.value = ''; tabActiva.value = 'no_exitosos' }

/* ───────── verificación local (misma lógica que probamos contra la API) ───────── */
async function analizar(file: File) {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  const errores: any[] = []
  const advertencias: any[] = []
  const names: string[] = wb.SheetNames || []
  for (const req of HOJAS_REQ) {
    if (!names.some(x => norm(x) === norm(req))) errores.push({ hoja: req, fila: '', detalle: 'Falta la hoja obligatoria (debe existir aunque esté vacía).' })
  }
  const sheetBy = (req: string) => names.find(x => norm(x) === norm(req))
  const getRows = (sn: string | undefined) => { if (!sn) return []; const ws = (wb.Sheets as any)[sn]; if (!ws) return []; return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as any[][] }
  const headerRowIndex = (rows: any[][]) => { for (let i = 0; i < Math.min(rows.length, 10); i++) { if ((rows[i] || []).map(norm).some((c: string) => c.includes('codigo edan'))) return i } return -1 }

  const codigos = new Set<string>()
  let filasPrincipal = 0
  const principal = getRows(sheetBy('EDAN principal'))
  if (principal.length) {
    const hIdx = headerRowIndex(principal)
    if (hIdx < 0) errores.push({ hoja: 'EDAN principal', fila: '', detalle: 'No se encontró la fila de encabezados (Código EDAN…).' })
    else {
      const headers = (principal[hIdx] || []).map(norm)
      const ix = (k: string) => headers.findIndex((h: string) => h.includes(k))
      const idxCodigo = ix('codigo edan'), idxDep = ix('departamento'), idxProv = ix('provincia'), idxMun = ix('municipio'), idxTipo = ix('tipo evento'), idxFecha = ix('fecha evento')
      for (const [cond, nombre] of [[idxCodigo < 0, 'Código EDAN'], [idxDep < 0, 'Departamento'], [idxProv < 0, 'Provincia'], [idxMun < 0, 'Municipio'], [idxTipo < 0, 'Tipo Evento'], [idxFecha < 0, 'Fecha Evento']] as [boolean, string][]) {
        if (cond) errores.push({ hoja: 'EDAN principal', fila: hIdx + 1, detalle: 'Falta columna: ' + nombre + '.' })
      }
      if (idxCodigo >= 0) {
        for (let i = hIdx + 1; i < principal.length; i++) {
          const row = principal[i] || []
          if (!row.filter((c: any) => String(c ?? '').trim() !== '').length) continue
          filasPrincipal++
          const filaExcel = i + 1
          const codigo = String(row[idxCodigo] ?? '').trim()
          if (!codigo) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Código EDAN vacío.' })
          else { if (codigos.has(codigo)) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Código EDAN duplicado: ' + codigo + '.' }); codigos.add(codigo) }
          if (idxDep >= 0 && !String(row[idxDep] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Departamento vacío.' })
          if (idxProv >= 0 && !String(row[idxProv] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Provincia vacía.' })
          if (idxMun >= 0 && !String(row[idxMun] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Municipio vacío.' })
          if (idxTipo >= 0 && !String(row[idxTipo] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Tipo de evento vacío.' })
          if (idxFecha >= 0 && (row[idxFecha] === '' || row[idxFecha] == null)) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Fecha de evento vacía.' })
        }
        if (filasPrincipal === 0) errores.push({ hoja: 'EDAN principal', fila: '', detalle: 'No hay filas de datos en EDAN principal.' })
      }
    }
  } else if (names.length) {
    errores.push({ hoja: 'EDAN principal', fila: '', detalle: 'La hoja está vacía.' })
  }

  let filasComunidades = 0
  const paresComunidad = new Set<string>()
  const com = getRows(sheetBy('12. Comunidades'))
  if (com.length) {
    const hIdx = headerRowIndex(com)
    if (hIdx >= 0) {
      const headers = (com[hIdx] || []).map(norm)
      const cCod = headers.findIndex((h: string) => h.includes('codigo edan'))
      const cId = headers.findIndex((h: string) => h === 'id')
      const cLoc = headers.findIndex((h: string) => h.includes('localidad'))
      if (cCod < 0) errores.push({ hoja: '12. Comunidades', fila: hIdx + 1, detalle: 'Falta columna: Código EDAN.' })
      for (let i = hIdx + 1; i < com.length; i++) {
        const row = com[i] || []
        if (!row.filter((c: any) => String(c ?? '').trim() !== '').length) continue
        filasComunidades++
        const cod = String(row[cCod] ?? '').trim()
        const id = cId >= 0 ? String(row[cId] ?? '').trim() : ''
        if (cLoc >= 0 && !String(row[cLoc] ?? '').trim()) errores.push({ hoja: '12. Comunidades', fila: i + 1, detalle: 'Localidad vacía.' })
        if (cod) { if (id) paresComunidad.add(cod + '|' + id); if (codigos.size && !codigos.has(cod)) errores.push({ hoja: '12. Comunidades', fila: i + 1, detalle: 'Código EDAN no existe en EDAN principal: ' + cod + '.' }) }
      }
    }
  }

  for (const name of names) {
    if (norm(name) === norm('EDAN principal') || norm(name) === norm('12. Comunidades')) continue
    const rows = getRows(name)
    const hi = headerRowIndex(rows)
    if (hi < 0) continue
    const hs = (rows[hi] || []).map(norm)
    const ci = hs.findIndex((h: string) => h.includes('codigo edan'))
    const ii = hs.findIndex((h: string) => h === 'id')
    if (ci < 0) continue
    for (let i = hi + 1; i < rows.length; i++) {
      const row = rows[i] || []
      if (!row.filter((c: any) => String(c ?? '').trim() !== '').length) continue
      const cod = String(row[ci] ?? '').trim()
      if (cod && codigos.size && !codigos.has(cod)) errores.push({ hoja: name, fila: i + 1, detalle: 'Código EDAN no existe en EDAN principal: ' + cod + '.' })
      if (ii >= 0 && paresComunidad.size) {
        const id = String(row[ii] ?? '').trim()
        if (cod && id && !paresComunidad.has(cod + '|' + id)) errores.push({ hoja: name, fila: i + 1, detalle: 'La comunidad (ID ' + id + ') del EDAN ' + cod + ' no está en 12. Comunidades.' })
      }
    }
  }

  return { errores, advertencias, hojasEncontradas: HOJAS_REQ.filter(h => names.some(x => norm(x) === norm(h))).length, filasPrincipal, filasComunidades }
}

/* ───────── subir a la API ───────── */
async function subir(file: File) {
  nombreSubido.value = file.name
  cargando.value = true
  progreso.value = 0
  fase.value = 'subiendo'
  error.value = ''
  try {
    const fd = new FormData()
    fd.append('archivo', file)
    const { data } = await apiV2.post('/edan/importar-excel-formato', fd, {
      params: { modo: 'importar' },
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 0,
      onUploadProgress: (e: any) => {
        if (e.total) {
          progreso.value = Math.min(99, Math.round((e.loaded / e.total) * 100))
          if (progreso.value >= 99) fase.value = 'procesando'
        }
      }
    })
    fase.value = 'procesando'
    progreso.value = 100
    resultado.value = (data as any)?.data ?? data
    tabActiva.value = (resultado.value?.no_exitosos?.length ? 'no_exitosos' : (resultado.value?.advertencias?.length ? 'advertencias' : 'exitosos'))
  } catch (e: any) {
    const msg = e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Error al procesar el archivo'
    error.value = typeof msg === 'string' ? msg : JSON.stringify(msg)
  } finally {
    cargando.value = false
    fase.value = ''
  }
}

async function verificarYSubir() {
  if (!archivo.value || cargando.value) return
  error.value = ''
  verif.value = null
  resultado.value = null
  cargando.value = true
  try {
    verif.value = await analizar(archivo.value)
  } catch (e: any) {
    error.value = e?.message || 'No se pudo leer el archivo'
    verif.value = null
    cargando.value = false
    return
  }
  cargando.value = false
  if (verif.value && verif.value.errores.length) return
  await subir(archivo.value)
}

/* ───────── generar en la web ───────── */
/* esquema de las hojas de detalle (orden exacto de columnas del FormatoBD) */
type FieldDef = { h: string; ui?: 'localidad' | 'yn' | 'num' | 'text' }
const SHEETS_DEF: Record<string, FieldDef[]> = {
  '4. Salud': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' },
    { h: 'Nombre Centro de Salud', ui: 'text' }, { h: 'Localidad/Comunidad', ui: 'localidad' },
    { h: 'Nivel de Atención', ui: 'text' }, { h: 'Daño Parcial', ui: 'yn' }, { h: 'Daño Total', ui: 'yn' },
    { h: 'N° Médicos', ui: 'num' }, { h: 'N° Enfermeras', ui: 'num' }, { h: 'N° Otros', ui: 'num' },
    { h: 'Personas con atención inmediata (4.2)', ui: 'num' }, { h: 'Otras necesidades (4.2)', ui: 'text' }, { h: 'Observaciones (4.2)', ui: 'text' },
  ],
  '5.1 Viales': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Tipo', ui: 'text' }, { h: 'Tramo', ui: 'text' }, { h: 'Daño Parcial (Km)', ui: 'num' }, { h: 'Daño Total (Km)', ui: 'num' },
    { h: 'Necesidades Inmediatas', ui: 'text' }, { h: 'Observaciones', ui: 'text' },
  ],
  '5.2 Infra Públ.': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' }, { h: 'Comunidad' },
    { h: 'Tipo de Estructura', ui: 'text' }, { h: 'Daño Parcial', ui: 'yn' }, { h: 'Daño Total', ui: 'yn' }, { h: 'Observaciones', ui: 'text' },
  ],
  '6. Servicios': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Servicio', ui: 'text' }, { h: 'Daño Parcial', ui: 'yn' }, { h: 'Daño Total', ui: 'yn' },
    { h: 'Necesidades Inmediatas', ui: 'text' }, { h: 'Observaciones', ui: 'text' },
  ],
  '7. Educación': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Establecimiento', ui: 'text' }, { h: 'Comunidad' }, { h: 'Daño Parcial', ui: 'yn' }, { h: 'Daño Total', ui: 'yn' },
    { h: 'Suspensión de Clases', ui: 'yn' }, { h: 'Pérdida de Material', ui: 'yn' }, { h: 'Funciona como Albergue', ui: 'yn' },
    { h: 'N° Estudiantes', ui: 'num' }, { h: 'N° Profesores', ui: 'num' }, { h: 'N° Administrativos', ui: 'num' }, { h: 'Observaciones', ui: 'text' },
  ],
  '8. Vivienda': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' }, { h: 'Comunidad' },
    { h: 'N° de Viviendas', ui: 'num' }, { h: 'Viviendas Parcial', ui: 'num' }, { h: 'Viviendas Total', ui: 'num' },
    { h: 'Necesidades', ui: 'text' }, { h: 'Observaciones', ui: 'text' },
  ],
  '9.1 Agricultura': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Tipo de Cultivo', ui: 'text' }, { h: 'Has. Afectadas', ui: 'num' }, { h: 'Has. Perdidas', ui: 'num' },
    { h: 'Necesidades', ui: 'text' }, { h: 'Observaciones', ui: 'text' },
  ],
  '9.2 Pecuario': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Especie', ui: 'text' }, { h: 'Raza', ui: 'text' }, { h: 'Animales Afectados', ui: 'num' }, { h: 'Animales Muertos', ui: 'num' },
    { h: 'Necesidades', ui: 'text' }, { h: 'Observaciones', ui: 'text' },
  ],
  '9.3 Infra Prod.': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Tipo', ui: 'text' }, { h: 'Parcial (N°)', ui: 'num' }, { h: 'Total (N°)', ui: 'num' },
  ],
  '10. Protección': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Grupo vulnerable', ui: 'text' }, { h: 'Mujeres', ui: 'num' }, { h: 'Hombres', ui: 'num' }, { h: 'Total', ui: 'num' },
    { h: 'Apoyo psicosocial', ui: 'yn' }, { h: 'Reposición Documentos', ui: 'yn' }, { h: 'Observaciones', ui: 'text' },
  ],
  '11. Necesidades Hum.': [
    { h: 'Código EDAN' }, { h: 'ID' }, { h: 'Municipio' }, { h: 'Localidad', ui: 'localidad' },
    { h: 'Ayuda Humanitaria', ui: 'text' }, { h: 'Observación', ui: 'text' },
  ],
}
const detalle = ref<Record<string, any[]>>(Object.fromEntries(Object.keys(SHEETS_DEF).map(k => [k, []])))
const secAbierta = ref<string | null>(null)
const comOk = computed(() => comunidades.value.some(c => String(c.localidad).trim()))
const cabecalChip = computed(() => gen.value.codigo_edan ? 'Vinculado a: ' + gen.value.codigo_edan : 'Define el Código EDAN en el Paso A')
const locRows = computed(() => comunidades.value.map((c: any, i: number) => ({ ...c, idx: i })).filter(c => String(c.localidad).trim()))
const enlacesDe = (idx: number) => {
  const out: Record<string, number> = {}
  for (const [s, rows] of Object.entries(detalle.value)) {
    const c = (rows as any[]).filter(r => String(r.__locIdx) === String(idx) && String(r.__locIdx) !== '').length
    if (c) out[s] = c
  }
  return out
}
const totalEnlaces = (idx: number) => Object.values(enlacesDe(idx)).reduce((a, b) => a + b, 0)
const enlacesPorSeccion = (s: string) => (detalle.value[s] || []).filter((r: any) => String(r.__locIdx) !== '').length
const filasSinComunidad = computed(() => Object.values(detalle.value).flat().filter((r: any) => String(r.__locIdx ?? '') === '' && Object.entries(r).some(([k, v]) => k !== '__locIdx' && String(v ?? '').trim() !== '')).length)
function aggSec(s: string) {
  if (!comOk.value) { errorGen.value = 'Primero agrega al menos una comunidad (hoja 12. Comunidades)'; return }
  errorGen.value = ''
  detalle.value[s].push({ __locIdx: '' })
  secAbierta.value = s
}
function delSec(s: string, i: number) { detalle.value[s].splice(i, 1) }
function uiFields(s: string) { return (SHEETS_DEF[s] || []).filter(f => f.ui) }

const gen = ref<any>({
  codigo_edan: '', departamento: '', provincia: '', municipio: '', tipo_evento: '', fecha_evento: '', fecha_llenado: '', hora_evento: '', nombre_alcalde: '', celular_alcalde: '',
  // 3.2 impacto población
  fallec_0_5:0, heridos_0_5:0, desap_0_5:0, obs_0_5:'',
  fallec_6_18:0, heridos_6_18:0, desap_6_18:0, obs_6_18:'',
  fallec_19_60:0, heridos_19_60:0, desap_19_60:0, obs_19_60:'',
  fallec_60:0, heridos_60:0, desap_60:0, obs_60:'',
  // 3.3 primera respuesta
  busqueda:'No', salvamento:'No', evacuacion:'No', obs_primera:'',
  // 4 salud
  salud_est:0, salud_parcial:0, salud_total:0, medicos_af:0, enfermeras_af:0, otros_af:0, botiquines:0, salud_necesidades:'',
  // 5.1 viales
  viales_tramos:0, viales_parcial_km:0, viales_total_km:0,
  // 5.2 infra publica
  infra_n:0, infra_parcial:0, infra_total:0,
  // 6 servicios basicos
  luz_parcial:0, luz_total:0, agua_parcial:0, agua_total:0, alc_parcial:0, alc_total:0, gas_parcial:0, gas_total:0, telec_parcial:0, telec_total:0,
  // 7 educacion
  ue_n:0, edu_parcial:0, edu_total:0, edu_suspension:'No', edu_perdida_material:'No', edu_albergue:'No', edu_estudiantes:0, edu_profesores:0, edu_admin:0,
  // 8 vivienda
  viv_n:0, viv_parcial:0, viv_total:0,
  // 9 agropecuario
  has_afectadas:0, has_perdidas:0, animales_afectados:0, animales_muertos:0, infra_prod_parcial:0, infra_prod_total:0,
  // 10 proteccion
  ninos05_m:0, ninos05_h:0, ninos612_m:0, ninos612_h:0, adoles_m:0, adoles_h:0, lactantes_m:0, lactantes_h:0, embarazadas_m:0, embarazadas_h:0, mayores_m:0, mayores_h:0, disc_m:0, disc_h:0, enf_m:0, enf_h:0, apoyo_psico:'No', repos_docs:'No',
  // 11 necesidades humanitarias
  nh_alimentos:'No', nh_refugio:'No', nh_ropa_cama:'No', nh_higiene:'No', nh_cocina:'No', nh_vestir:'No', nh_herramientas:'No', nh_alm_agua:'No', nh_banos:'No',
})
const comunidades = ref<any[]>([{ localidad: '', fecha_evento: '', poblacion_afectada: 0, familias_afectadas: 0, familias_damnificadas: 0 }])
function agregarComunidad() { comunidades.value.push({ localidad: '', fecha_evento: '', poblacion_afectada: 0, familias_afectadas: 0, familias_damnificadas: 0 }) }
const secNum = (s: string) => { const m = s.match(/^([\d.]+)/); return m ? m[1].replace(/\.$/, '') : '' }
const secTit = (s: string) => s.replace(/^[\d.]+\s*/, '')

/* ───────── catálogos ───────── */
const departamentos = ref<Departamento[]>([])
const provincias = ref<Provincia[]>([])
const municipios = ref<Municipio[]>([])
const tiposEvento = ref<TipoEvento[]>([])
const cargandoCatalogos = ref(false)
const depSel = ref<number | ''>('')
const provSel = ref<number | ''>('')
const munSel = ref<number | ''>('')
const tipoSel = ref<number | ''>('')

async function cargarCatalogos() {
  if (departamentos.value.length) return
  cargandoCatalogos.value = true
  try {
    const [d, te] = await Promise.all([catalogosService.getDepartamentos(), catalogosService.getTiposEvento()])
    departamentos.value = d
    tiposEvento.value = te
  } catch { /* silencioso: se puede escribir manual si falla */ }
  finally { cargandoCatalogos.value = false }
}
watch(depSel, async (id) => {
  provSel.value = ''; munSel.value = ''; provincias.value = []; municipios.value = []
  gen.value.departamento = departamentos.value.find(x => String(x.id) === String(id))?.nombre || ''
  gen.value.provincia = ''; gen.value.municipio = ''
  if (id !== '' && id != null) { try { provincias.value = await catalogosService.getProvincias(Number(id)) } catch { provincias.value = [] } }
})
watch(provSel, async (id) => {
  munSel.value = ''; municipios.value = []
  gen.value.provincia = provincias.value.find(x => String(x.id) === String(id))?.nombre || ''
  gen.value.municipio = ''
  if (id !== '' && id != null && depSel.value !== '' && depSel.value != null) { try { municipios.value = await catalogosService.getMunicipios(Number(id), Number(depSel.value)) } catch { municipios.value = [] } }
})
watch(munSel, (id) => { gen.value.municipio = municipios.value.find(x => String(x.id) === String(id))?.nombre || '' })
watch(tipoSel, (id) => { gen.value.tipo_evento = tiposEvento.value.find(x => String((x as any).id_tipo_evento ?? (x as any).id) === String(id))?.nombre || '' })
onMounted(() => { if (modo.value === 'generar') cargarCatalogos() })
watch(modo, (m) => { if (m === 'generar') cargarCatalogos() })
const secsConDatos = computed(() => Object.keys(SHEETS_DEF).filter(s => enlacesPorSeccion(s) > 0).length)
const totalDetalle = computed(() => Object.keys(SHEETS_DEF).reduce((a, s) => a + enlacesPorSeccion(s), 0))
const totales = computed(() => ({
  poblacion_afectada: comunidades.value.reduce((a, c) => a + n(c.poblacion_afectada), 0),
  familias_afectadas: comunidades.value.reduce((a, c) => a + n(c.familias_afectadas), 0),
  familias_damnificadas: comunidades.value.reduce((a, c) => a + n(c.familias_damnificadas), 0),
}))

function construirWorkbook(): File {
  errorGen.value = ''
  const g = gen.value
  const faltan: string[] = []
  if (!g.codigo_edan) faltan.push('Código EDAN')
  if (!g.departamento) faltan.push('Departamento')
  if (!g.provincia) faltan.push('Provincia')
  if (!g.municipio) faltan.push('Municipio')
  if (!g.tipo_evento) faltan.push('Tipo de evento')
  if (!g.fecha_evento) faltan.push('Fecha evento')
  const locs = comunidades.value.filter(c => String(c.localidad).trim())
  if (!locs.length) faltan.push('al menos una comunidad (nombre)')
  if (faltan.length) { errorGen.value = faltan.join(', '); throw new Error('form') }

  const wb = XLSX.utils.book_new()
  const aoa = (rows: any[][]) => XLSX.utils.aoa_to_sheet(rows)
  const isoAfecha = (iso: string) => { if (!iso) return ''; const [y, m, dd] = iso.split('-'); return dd + '/' + m + '/' + y }
  const tf = (m:number,h:number) => n(m)+n(h)
  const totalFallec = n(g.fallec_0_5)+n(g.fallec_6_18)+n(g.fallec_19_60)+n(g.fallec_60)
  const totalHeridos = n(g.heridos_0_5)+n(g.heridos_6_18)+n(g.heridos_19_60)+n(g.heridos_60)
  const totalDesap = n(g.desap_0_5)+n(g.desap_6_18)+n(g.desap_19_60)+n(g.desap_60)
  const sec1 = [
    'Sección 1. Datos Generales','','','','','','','','','','','',
    'Sección 2. Población Afectada/Damnificada','','',
    'Sección 3.2 Impacto en la Población', ...Array(18).fill(''),
    'Sección 3.3 Primera Respuesta','','','',
    'Sección 4. Salud', ...Array(7).fill(''),
    'Sección 5.1 Daños en Infraestructura Vial','','',
    'Sección 5.2 Daños en Infraestructura Pública','','',
    'Sección 6. Servicios Básicos', ...Array(9).fill(''),
    'Sección 7. Impacto en Educación', ...Array(8).fill(''),
    'Sección 8. Impacto en Vivienda','','',
    'Sección 9. Impacto Agropecuario', ...Array(5).fill(''),
    'Sección 10. Impacto en Protección', ...Array(25).fill(''),
    'Sección 11. Necesidades Humanitarias', ...Array(8).fill(''),
    'Sección Gestión', ...Array(4).fill(''),
  ]
  const head1 = [
    'Código EDAN','Estado','Departamento','Provincia','Municipio','N° Localidades','Nombre Alcalde','Celular Alcalde','Fecha Llenado','Fecha Evento','Hora Evento','Tipo Evento',
    'Población Afectada','Familias Afectadas','Familias Damnificadas',
    'Fallec. 0-5','Heridos 0-5','Desap. 0-5','Obs. 0-5','Fallec. 6-18','Heridos 6-18','Desap. 6-18','Obs. 6-18','Fallec. 19-60','Heridos 19-60','Desap. 19-60','Obs. 19-60','Fallec. 60+','Heridos 60+','Desap. 60+','Obs. 60+','TOTAL Fallec.','TOTAL Heridos','TOTAL Desap.',
    'Búsqueda','Salvamento/Rescate','Evacuación','Obs. Primera Respuesta',
    'N° Establecimientos','Daño Parcial','Daño Total','Médicos Af.','Enfermeras Af.','Otros Af.','Botiquines por Nro de personas','Otras Necesidades',
    'N° Tramos','Daño Parcial (Km.)','Daño Total (Km.)',
    'N° Estructuras','Daño Parcial','Daño Total',
    'Luz Parcial','Luz Total','Agua Parcial','Agua Total','Alcantarillado Parcial','Alcantarillado Total','Gas Parcial','Gas Total','Telecom. Parcial','Telecom. Total',
    'N° U.E.','Daño Parcial','Daño Total','Suspensión de Clases','Pérdida de Material Educativo/Equipo','Funciona como Albergue','N° Estudiantes Afectados','N° Profesores Afectados','N° Administrativos Afectados',
    'N° de Viviendas','Viviendas Parcial','Viviendas Total',
    'Has. Afectadas','Has. Perdidas','Animales Afectados','Animales Muertos','Infra Prod. Parcial','Infra Prod. Total',
    'Niñas/Niños 0-5 M','Niñas/Niños 0-5 H','Niñas/Niños 0-5 Total','Niñas/Niños 6-12 M','Niñas/Niños 6-12 H','Niñas/Niños 6-12 Total','Adolescentes M','Adolescentes H','Adolescentes Total','Muj. Lactantes M','Muj. Lactantes H','Muj. Lactantes Total','Muj. Embarazadas M','Muj. Embarazadas H','Muj. Embarazadas Total','Adultos Mayores M','Adultos Mayores H','Adultos Mayores Total','Discapacidad M','Discapacidad H','Discapacidad Total','Enf. Inhabilitante M','Enf. Inhabilitante H','Enf. Inhabilitante Total','Apoyo Psicológico','Reposición Documentos',
    'Alimentos','Refugio/Vivienda','Ropa de Cama','Art. Higiene','Art. Cocina','Prendas Vestir','Herramientas','Alm. Agua','Baños',
    'ID','UUID EDAN','UGR Usuario','UGR Nombre','Documentos (n°)',
  ]
  const row1 = [
    g.codigo_edan,'Aprobado',g.departamento,g.provincia,g.municipio,locs.length,g.nombre_alcalde,g.celular_alcalde,isoAfecha(g.fecha_llenado),isoAfecha(g.fecha_evento),g.hora_evento,g.tipo_evento,
    totales.value.poblacion_afectada,totales.value.familias_afectadas,totales.value.familias_damnificadas,
    n(g.fallec_0_5),n(g.heridos_0_5),n(g.desap_0_5),g.obs_0_5||'', n(g.fallec_6_18),n(g.heridos_6_18),n(g.desap_6_18),g.obs_6_18||'', n(g.fallec_19_60),n(g.heridos_19_60),n(g.desap_19_60),g.obs_19_60||'', n(g.fallec_60),n(g.heridos_60),n(g.desap_60),g.obs_60||'', totalFallec,totalHeridos,totalDesap,
    g.busqueda||'No', g.salvamento||'No', g.evacuacion||'No', g.obs_primera||'',
    n(g.salud_est),n(g.salud_parcial),n(g.salud_total),n(g.medicos_af),n(g.enfermeras_af),n(g.otros_af),n(g.botiquines),g.salud_necesidades||'',
    n(g.viales_tramos),n(g.viales_parcial_km),n(g.viales_total_km),
    n(g.infra_n),n(g.infra_parcial),n(g.infra_total),
    n(g.luz_parcial),n(g.luz_total),n(g.agua_parcial),n(g.agua_total),n(g.alc_parcial),n(g.alc_total),n(g.gas_parcial),n(g.gas_total),n(g.telec_parcial),n(g.telec_total),
    n(g.ue_n),n(g.edu_parcial),n(g.edu_total),g.edu_suspension||'No',g.edu_perdida_material||'No',g.edu_albergue||'No',n(g.edu_estudiantes),n(g.edu_profesores),n(g.edu_admin),
    n(g.viv_n),n(g.viv_parcial),n(g.viv_total),
    n(g.has_afectadas),n(g.has_perdidas),n(g.animales_afectados),n(g.animales_muertos),n(g.infra_prod_parcial),n(g.infra_prod_total),
    n(g.ninos05_m),n(g.ninos05_h),tf(g.ninos05_m,g.ninos05_h), n(g.ninos612_m),n(g.ninos612_h),tf(g.ninos612_m,g.ninos612_h), n(g.adoles_m),n(g.adoles_h),tf(g.adoles_m,g.adoles_h), n(g.lactantes_m),n(g.lactantes_h),tf(g.lactantes_m,g.lactantes_h), n(g.embarazadas_m),n(g.embarazadas_h),tf(g.embarazadas_m,g.embarazadas_h), n(g.mayores_m),n(g.mayores_h),tf(g.mayores_m,g.mayores_h), n(g.disc_m),n(g.disc_h),tf(g.disc_m,g.disc_h), n(g.enf_m),n(g.enf_h),tf(g.enf_m,g.enf_h), g.apoyo_psico||'No',g.repos_docs||'No',
    g.nh_alimentos||'No',g.nh_refugio||'No',g.nh_ropa_cama||'No',g.nh_higiene||'No',g.nh_cocina||'No',g.nh_vestir||'No',g.nh_herramientas||'No',g.nh_alm_agua||'No',g.nh_banos||'No',
    '','','','',0,
  ]
  XLSX.utils.book_append_sheet(wb, aoa([sec1, head1, row1]), 'EDAN principal')
  const comHeaders = ['Código EDAN','ID','Municipio','Localidad','Estado Localidad','Fecha Llenado','Fecha Evento','Población Afectada','Familias Afectadas','Familias Damnificadas']
  const comRows = locs.map((c: any, i: number) => [g.codigo_edan, i + 1, g.municipio, String(c.localidad).trim(), 'Aprobado UGR', isoAfecha(g.fecha_llenado), isoAfecha(c.fecha_evento || g.fecha_evento), n(c.poblacion_afectada), n(c.familias_afectadas), n(c.familias_damnificadas)])
  XLSX.utils.book_append_sheet(wb, aoa([comHeaders, ...comRows]), '12. Comunidades')

  for (const [name, defs] of Object.entries(SHEETS_DEF)) {
    const headers = defs.map(d => d.h)
    const rows = (detalle.value[name] || [])
      .filter((r: any) => String(r.__locIdx ?? '') !== '')
      .map((r: any) => headers.map(h => {
        if (h === 'Código EDAN') return g.codigo_edan
        if (h === 'ID') return Number(r.__locIdx) + 1
        if (h === 'Municipio') return g.municipio
        if (/^(localidad|comunidad)/i.test(norm(h))) { const c = comunidades.value[Number(r.__locIdx)]; return c ? String(c.localidad).trim() : '' }
        return r[h] ?? ''
      }))
    XLSX.utils.book_append_sheet(wb, aoa([headers, ...rows]), name)
  }

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  return new File([out], 'FormatoBD_EDAN_' + String(g.codigo_edan).replace(/[^\w.-]+/g, '_') + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

async function generarYSubir() {
  if (cargando.value) return
  resultado.value = null; verif.value = null; error.value = ''
  let file: File
  try { file = construirWorkbook() } catch { return }
  await subir(file)
}

function guardarLocal() {
  let f: File
  try { f = construirWorkbook() } catch { return }
  const url = URL.createObjectURL(f)
  const a = document.createElement('a')
  a.href = url
  a.download = f.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
</script>
<style scoped>
.import-page { display:flex; flex-direction:column; gap:18px; width:100%; color:#0f172a; }
.card { background:#fff; border:1px solid #e6eaf1; border-radius:16px; box-shadow:0 1px 3px rgba(15,23,42,.05); }
.pad { padding:22px 24px; }
.eyebrow { margin:0 0 4px; font-size:11px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#b45309; }
.title { margin:0; font-size:22px; font-weight:800; letter-spacing:-.01em; }
.sub { margin:6px 0 18px; font-size:13.5px; color:#64748b; line-height:1.6; max-width:780px; }
.h4 { font-size:13.5px; font-weight:800; margin:0; }

.flow { padding:20px 24px; }
.flow-head { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; }
.flow-title { margin:2px 0 0; font-size:24px; font-weight:800; letter-spacing:-.01em; }
.flow-sub { margin:6px 0 16px; font-size:13px; color:#64748b; }
.btn-plantilla { flex:none; background:linear-gradient(180deg,#0f766e,#0b5f59); border:1px solid #0b5f59; color:#fff; padding:12px 18px; gap:12px; border-radius:12px; box-shadow:0 4px 12px rgba(15,118,110,.25); }
.btn-plantilla:hover { background:linear-gradient(180deg,#115e59,#0a4f4a); transform:translateY(-1px); box-shadow:0 6px 16px rgba(15,118,110,.3); }
.btn-plantilla svg { color:#ccfbf1; flex:none; background:rgba(255,255,255,.15); border-radius:8px; padding:6px; width:30px; height:30px; box-sizing:content-box; }
.btn-plantilla-text { display:flex; flex-direction:column; align-items:flex-start; line-height:1.2; }
.btn-plantilla-text strong { font-size:13.5px; color:#fff; letter-spacing:.01em; }
.btn-plantilla-text small { font-size:10.5px; font-weight:600; color:#ccfbf1; margin-top:2px; }
.modos-single { grid-template-columns:1fr; max-width:420px; }

.modos { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.modo { display:flex; align-items:center; gap:14px; text-align:left; border:1.5px solid #e2e8f0; background:#fbfcfe; border-radius:14px; padding:14px 18px; cursor:pointer; transition:.15s; }
.modo:hover { border-color:#b9c6d8; }
.modo.active { border-color:#1e3a5f; background:#f4f7fb; box-shadow:0 0 0 3px rgba(30,58,95,.08); }
.modo-n { width:32px; height:32px; border-radius:10px; background:#eef2f7; color:#475569; font-weight:800; display:inline-flex; align-items:center; justify-content:center; flex:none; }
.modo.active .modo-n { background:#1e3a5f; color:#fff; }
.modo-t strong { display:block; font-size:14.5px; color:#0f172a; }
.modo-t small { display:block; font-size:12px; color:#64748b; margin-top:2px; }

.stage { display:flex; flex-direction:column; gap:16px; }
.panel-ancha { max-width:100%; }

.drop { position:relative; display:flex; align-items:center; gap:16px; padding:24px; border:1.5px dashed #c3cfe0; border-radius:14px; background:linear-gradient(180deg,#fafcfe,#f6f9fc); cursor:pointer; transition:.15s; margin-bottom:16px; }
.drop:hover { border-color:#8aa3c2; background:#f4f8fc; }
.file-input { position:absolute; inset:0; opacity:0; cursor:pointer; }
.drop-ic { width:54px; height:54px; border-radius:14px; background:#fff; border:1px solid #dbe4f0; color:#1e3a5f; display:flex; align-items:center; justify-content:center; flex:none; box-shadow:0 1px 2px rgba(15,23,42,.05); }
.drop-tx { flex:1; min-width:0; }
.drop-tx strong { display:block; font-size:15px; word-break:break-word; }
.drop-tx span { display:block; font-size:12px; color:#64748b; margin-top:4px; }

.file-card { display:flex; align-items:center; gap:14px; padding:16px 18px; border:1px solid #cfe0f4; background:#f5f9ff; border-radius:14px; margin-bottom:16px; }
.file-ic { width:44px; height:44px; border-radius:12px; background:#fff; border:1px solid #e2e8f0; color:#1e3a5f; display:flex; align-items:center; justify-content:center; flex:none; }
.file-info { flex:1; min-width:0; }
.file-info strong { display:block; font-size:14px; word-break:break-word; }
.file-info span { display:block; font-size:12px; color:#64748b; margin-top:3px; }
.link-danger { border:0; background:transparent; color:#dc2626; font-weight:700; font-size:12px; cursor:pointer; padding:6px 8px; border-radius:8px; }
.link-danger:hover { background:#fef2f2; }
.link-danger:disabled { opacity:.5; cursor:not-allowed; }

.actions { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
.btn { display:inline-flex; align-items:center; gap:8px; border:1px solid transparent; border-radius:10px; padding:11px 18px; font-size:13.5px; font-weight:700; cursor:pointer; text-decoration:none; transition:.14s; color:inherit; }
.btn:disabled { opacity:.55; cursor:not-allowed; }
.btn-import { background:#059669; border-color:#059669; color:#fff; font-size:14.5px; padding:13px 26px; box-shadow:0 1px 2px rgba(5,150,105,.3); }
.btn-import:hover:not(:disabled) { background:#047857; }
.btn-ghost { border-color:#d6dee9; color:#334155; background:#fff; }
.btn-ghost:hover { background:#f1f5f9; }
.btn-sm { padding:7px 12px; font-size:12px; }
.spinner { width:14px; height:14px; border:2px solid rgba(255,255,255,.35); border-top-color:#fff; border-radius:50%; animation:spin .7s linear infinite; }
@keyframes spin { to { transform:rotate(360deg); } }

.alert { padding:12px 14px; border-radius:10px; font-size:13px; margin-top:12px; display:flex; gap:8px; }
.alert-error { background:#fef2f2; color:#991b1b; border:1px solid #fecaca; }

.progress-wrap { display:flex; flex-direction:column; gap:8px; }
.progress-top { display:flex; justify-content:space-between; align-items:center; gap:10px; }
.progress-label { font-size:13px; font-weight:700; color:#1e3a5f; }
.progress-track { height:8px; border-radius:999px; background:#e2e8f0; overflow:hidden; }
.progress-fill { height:100%; background:linear-gradient(90deg,#1e3a5f,#3b82f6); border-radius:999px; transition:width .3s; }
.progress-fill.indeterminate { animation:slide 1.3s ease-in-out infinite; }
@keyframes slide { 0% { margin-left:-35%; } 100% { margin-left:100%; } }
.progress-hint { font-size:11.5px; color:#64748b; }

.title-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:2px; }
.paso-badge { display:inline-flex; align-items:center; font-size:10.5px; font-weight:800; letter-spacing:.05em; text-transform:uppercase; color:#1e3a5f; background:#e8f0fa; border:1px solid #c9dcf2; border-radius:999px; padding:3px 10px; }
.alert-warnx { background:#fffbeb; color:#92400e; border:1px solid #fde68a; }
.link-chip { display:inline-flex; align-items:center; font-size:11px; font-weight:700; color:#0f5ea8; background:#eaf3fd; border:1px solid #bfdcf7; border-radius:999px; padding:3px 10px; margin-left:8px; }
.id-badge { display:inline-block; min-width:30px; text-align:center; font-size:11px; font-weight:800; color:#475569; background:#eef2f7; border-radius:8px; padding:2px 7px; }
.link-badge { display:inline-block; min-width:22px; text-align:center; font-size:11px; font-weight:800; color:#047857; background:#ecfdf5; border:1px solid #a7f3d0; border-radius:999px; padding:2px 7px; }
.tabla.mapa th { font-size:9.5px; white-space:nowrap; }
.tabla.mapa td { font-size:12px; }
.mapa-dot { display:inline-flex; align-items:center; justify-content:center; min-width:20px; height:20px; border-radius:999px; background:#eaf3fd; color:#0f5ea8; font-weight:800; font-size:11px; padding:0 5px; }
.wizard-rail { display:flex; align-items:stretch; gap:8px; background:#fff; border:1px solid #e6eaf1; border-radius:14px; padding:10px 12px; }
.wstep { flex:1; display:flex; align-items:center; gap:10px; border:1px solid transparent; background:#f8fafc; border-radius:10px; padding:9px 12px; cursor:pointer; text-align:left; transition:.14s; }
.wstep:hover { border-color:#c9d6e6; }
.wstep.active { border-color:#1e3a5f; background:#f4f7fb; box-shadow:0 0 0 3px rgba(30,58,95,.07); }
.w-n { width:26px; height:26px; border-radius:999px; border:1.5px solid #cbd5e1; background:#fff; color:#475569; font-weight:800; font-size:12.5px; display:inline-flex; align-items:center; justify-content:center; flex:none; }
.wstep.active .w-n { border-color:#1e3a5f; background:#1e3a5f; color:#fff; }
.wstep.done:not(.active) .w-n { border-color:#059669; background:#ecfdf5; color:#047857; }
.w-t strong { display:block; font-size:13px; color:#0f172a; }
.w-t small { display:block; font-size:11px; color:#64748b; }
.w-arrow { align-self:center; color:#cbd5e1; font-weight:700; }
.wz-actions { display:flex; align-items:center; gap:12px; margin-top:16px; flex-wrap:wrap; }
.wz-actions .btn-next { margin-left:auto; }
.wz-hint { font-size:12px; color:#b45309; font-weight:600; }
.btn-next { background:#1e3a5f; border-color:#1e3a5f; color:#fff; display:inline-flex; align-items:center; gap:6px; }
.btn-next:hover:not(:disabled) { background:#16293f; }
.final-actions .btn-import { margin-left:auto; }
.wz-summary { margin:10px 0 0; font-size:12px; color:#64748b; }
.secs { display:flex; flex-direction:column; gap:8px; }
.sec-item { border:1px solid #e6eaf1; border-radius:12px; overflow:hidden; background:#fff; }
.sec-item.llena { border-color:#bfd9f5; }
.sec-item.abierta { border-color:#1e3a5f; box-shadow:0 0 0 3px rgba(30,58,95,.06); }
.sec-card { padding:14px 18px; }
.sec-card.abierta { border-color:#bfd0e6; box-shadow:0 1px 4px rgba(15,23,42,.06); }
.sec-card.llena .sec-n { background:#1e3a5f; color:#fff; }
.sec-head { display:flex; align-items:center; gap:10px; width:100%; border:0; background:#fff; padding:12px 14px; cursor:pointer; font-size:13.5px; font-weight:700; color:#1f2937; }
.sec-head-card { padding:4px 0; background:transparent; }
.sec-head-main { display:flex; flex-direction:column; align-items:flex-start; gap:1px; }
.sec-sheet { font-size:10.5px; font-weight:600; color:#94a3b8; }
.sec-head:hover { background:#f8fafc; }
.sec-n { min-width:30px; height:24px; padding:0 6px; border-radius:8px; background:#eef3f9; color:#1e3a5f; font-weight:800; font-size:12px; display:inline-flex; align-items:center; justify-content:center; flex:none; }
.sec-item.llena .sec-n { background:#1e3a5f; color:#fff; }
.sec-sin { font-size:11px; font-weight:600; color:#94a3b8; }
.sec-dot { width:8px; height:8px; border-radius:999px; background:#e2e8f0; flex:none; }
.sec-item.llena .sec-dot { background:#059669; }
.sec-name { flex:none; }
.sec-count { font-size:11px; font-weight:800; color:#047857; background:#ecfdf5; border-radius:999px; padding:2px 8px; }
.sec-agg { margin-left:auto; font-size:12px; font-weight:700; color:#1e3a5f; background:#eef3f9; border-radius:8px; padding:5px 10px; }
.sec-agg:hover { background:#dfe9f4; }
.sec-chev { color:#94a3b8; transition:.15s; margin-left:8px; }
.sec-chev.open { transform:rotate(180deg); }
.sec-body { padding:6px 14px 14px; border-top:1px solid #eef2f7; background:#fbfcfe; }
.sec-row { display:flex; align-items:flex-start; gap:10px; padding:12px; margin-top:10px; border:1px solid #e6eaf1; border-radius:10px; background:#fff; }
.sec-fields { flex:1; display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:10px; }
.sec-fields .field span { font-size:10.5px; }
.sec-fields .field em { color:#b45309; font-style:normal; }
.sec-empty { padding:10px 4px; font-size:12.5px; color:#94a3b8; }
.form-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:12px; }
.mini-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(170px,1fr)); gap:10px; }
.psec { border:1px solid #e6eaf1; border-radius:10px; margin-top:8px; background:#fff; }
.psec[open] { border-color:#bfd0e6; }
.psec-sum { display:flex; align-items:center; gap:10px; padding:10px 12px; cursor:pointer; font-size:13px; font-weight:700; color:#1f2937; list-style:none; }
.psec-sum::-webkit-details-marker { display:none; }
.psec-body { padding:0 12px 12px; border-top:1px solid #eef2f7; }
.field { display:flex; flex-direction:column; gap:5px; }
.field span { font-size:11.5px; font-weight:700; color:#475569; }
.calc-note { font-weight:600; color:#0f766e; font-size:10.5px; }
.input-calc { background:#f0fdfa; color:#115e59; font-weight:700; border-color:#99f6e4; cursor:default; }
.input { padding:9px 11px; border:1px solid #d6dee9; border-radius:9px; font-size:13px; min-height:38px; background:#fff; width:100%; box-sizing:border-box; }
.input:focus { outline:none; border-color:#1e3a5f; box-shadow:0 0 0 3px rgba(30,58,95,.09); }
.input-sm { min-height:34px; padding:7px 9px; }

.block-head { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
.table-wrap { border:1px solid #e6eaf1; border-radius:12px; overflow:auto; }
.table-wrap.tall { max-height:400px; }
.tabla { width:100%; border-collapse:collapse; font-size:12.5px; }
.tabla th,.tabla td { padding:10px 12px; border-bottom:1px solid #eef2f7; text-align:left; vertical-align:top; }
.tabla th { background:#f8fafc; color:#475569; font-weight:700; font-size:11px; text-transform:uppercase; letter-spacing:.04em; position:sticky; top:0; }
.tabla .num { text-align:right; white-space:nowrap; }
.mono { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11.5px; }
.muted { color:#64748b; }
.empty { padding:22px; text-align:center; color:#64748b; font-size:13px; background:#f8fafc; border:1px dashed #dbe3ec; border-radius:12px; }
.empty.ok { color:#047857; background:#f2fdf7; border-color:#bbf7d0; }
.pill-ok { display:inline-block; padding:2px 9px; border-radius:999px; background:#ecfdf5; color:#047857; font-size:11px; font-weight:700; }

.two-tables { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
.result-head { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; margin-bottom:16px; }
.result-title { margin:0; font-size:18px; font-weight:800; }
.result-sub { margin:4px 0 0; font-size:12px; color:#64748b; }
.badge { padding:7px 12px; border-radius:999px; font-size:12px; font-weight:800; flex:none; }
.badge.is-ok { background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; }
.badge.is-warn { background:#fffbeb; color:#b45309; border:1px solid #fde68a; }
.badge.is-err { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; }
.count { min-width:24px; height:24px; padding:0 8px; border-radius:999px; font-size:11.5px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; }
.count.ok { background:#ecfdf5; color:#047857; } .count.err { background:#fef2f2; color:#dc2626; } .count.warn { background:#fffbeb; color:#b45309; }

.metrics-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin-bottom:16px; }
.metric { border:1px solid #e6eaf1; border-radius:12px; padding:14px 16px; background:#fbfcfe; }
.metric-label { display:block; font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:#64748b; }
.metric-value { display:block; margin-top:6px; font-size:28px; font-weight:800; line-height:1; }
.metric.ok .metric-value { color:#059669; } .metric.warn .metric-value { color:#d97706; } .metric.err .metric-value { color:#dc2626; }

.detail-layout { display:grid; grid-template-columns:minmax(0,2.1fr) minmax(260px,1fr); gap:16px; align-items:start; }
.tabs-card { border:1px solid #e6eaf1; border-radius:14px; overflow:hidden; background:#fff; }
.tabs { display:flex; gap:2px; padding:8px 8px 0; border-bottom:1px solid #e6eaf1; background:#f8fafc; flex-wrap:wrap; }
.tab { border:0; background:transparent; padding:10px 13px; font-size:13px; font-weight:700; color:#64748b; cursor:pointer; border-bottom:2px solid transparent; display:inline-flex; align-items:center; gap:8px; border-radius:8px 8px 0 0; }
.tab:hover { color:#1e3a5f; background:#eef3f9; }
.tab.active { color:#1e3a5f; border-bottom-color:#1e3a5f; background:#fff; }
.tab-n { min-width:20px; height:20px; padding:0 6px; border-radius:999px; background:#eef2f7; color:#475569; font-size:11px; display:inline-flex; align-items:center; justify-content:center; }
.tab-n.ok { background:#ecfdf5; color:#047857; } .tab-n.err { background:#fef2f2; color:#dc2626; } .tab-n.warn { background:#fffbeb; color:#b45309; }
.tab-panel { padding:16px; }
.side-metrics { padding:18px; }
.metric-rows { display:flex; flex-direction:column; gap:4px; }
.metric-row { display:flex; justify-content:space-between; gap:10px; font-size:12.5px; color:#475569; padding:7px 2px; border-bottom:1px dashed #eef2f7; }
.metric-row:last-child { border-bottom:0; }
.metric-row b { color:#0f172a; }
.motivos { display:flex; flex-wrap:wrap; gap:8px; }
.motivo { display:inline-flex; align-items:center; gap:8px; padding:8px 11px; background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; font-size:12.5px; color:#9a3412; }
.motivo-n { font-weight:800; background:#fff; border:1px solid #fed7aa; border-radius:999px; min-width:22px; text-align:center; padding:1px 7px; }

@media (max-width:1100px) { .two-tables { grid-template-columns:1fr; } .detail-layout { grid-template-columns:1fr; } }
@media (max-width:700px) { .wizard-rail { flex-wrap:wrap; } .wstep { min-width:46%; } .w-arrow { display:none; } .modos { grid-template-columns:1fr; } .actions { flex-direction:column; align-items:stretch; } .btn { justify-content:center; } }
</style>
