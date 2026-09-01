<template>
  <div class="landing">
    <header class="landing-header">
      <div class="header-container">
        <div class="header-brand">
          <div class="header-logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4M12 16h.01"/></svg>
          </div>
          <div>
            <div class="header-institution">Estado Plurinacional de Bolivia</div>
            <div class="header-title">SINAGER-SAT</div>
          </div>
        </div>
        <nav class="header-nav">
          <a href="#inicio" class="nav-link">Inicio</a>
          <a href="#herramientas" class="nav-link">Herramientas</a>
          <a href="#repositorio" class="nav-link">Repositorio</a>
          <router-link to="/motor-ia" class="nav-link nav-link-ia">Motor IA</router-link>
          <a href="#contacto" class="nav-link">Contacto</a>
          <router-link to="/login" class="btn btn-primary btn-sm">Acceder al Sistema</router-link>
        </nav>
        <button class="mobile-menu-btn" @click="mobileOpen = !mobileOpen">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
      <div v-if="mobileOpen" class="mobile-nav">
        <a href="#inicio" @click="mobileOpen=false">Inicio</a>
        <a href="#herramientas" @click="mobileOpen=false">Herramientas</a>
        <a href="#repositorio" @click="mobileOpen=false">Repositorio</a>
        <router-link to="/motor-ia" @click="mobileOpen=false">Motor IA</router-link>
        <a href="#contacto" @click="mobileOpen=false">Contacto</a>
        <router-link to="/login" class="btn btn-primary" style="width:100%;margin-top:8px">Acceder al Sistema</router-link>
      </div>
    </header>

    <section id="inicio" class="hero">
      <div class="hero-bg"></div>
      <div class="hero-content">
        <div class="hero-text">
          <span class="hero-badge">
            <span class="pulse-dot"></span> Sistema Integrado de Alerta y Respuesta
          </span>
          <h2>Plataforma oficial de gestión de riesgos y desastres</h2>
          <p>Digitalización de los procesos operativos para la mitigación, reporte oportuno y evaluación territorial de emergencias en el Estado Plurinacional de Bolivia.</p>
          <div class="hero-actions">
            <router-link to="/login" class="btn btn-cta">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              Acceder al Sistema
            </router-link>
            <a href="#herramientas" class="btn btn-outline">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
              Explorar Herramientas
            </a>
          </div>
        </div>
        <div class="hero-card">
          <div class="alert-card-header">
            <div class="alert-card-title">
              <span class="alert-dot"></span> Estado de alertas nacionales
            </div>
            <span class="alert-badge">Activo</span>
          </div>
          <div class="alert-list">
            <div class="alert-item alert-orange">
              <div class="alert-item-title">Alerta Naranja por Crecida de Cuencas</div>
              <div class="alert-item-desc">Cuenca alta y media del rio Pilcomayo y Bermejo. Reporte de Eventos Adversos obligatorio para municipios adheridos.</div>
            </div>
            <div class="alert-item alert-yellow">
              <div class="alert-item-title">Monitoreo Climatico Largo Plazo (SIN-B)</div>
              <div class="alert-item-desc">Indicadores naturales sugieren estiaje prolongado en el Chaco boliviano.</div>
            </div>
          </div>
          <div class="alert-card-footer">
            <span>Actualizado: 2026</span>
            <a href="#repositorio">Ver boletines completos &rarr;</a>
          </div>
        </div>
      </div>
    </section>

    <section id="herramientas" class="section">
      <div class="section-header">
        <span class="section-label">Subsistemas de Gestion</span>
        <h2>Herramientas Operativas y de Evaluacion</h2>
        <p>Seleccione una herramienta para conocer su definicion oficial o acceder a su repositorio de manuales y cartillas.</p>
      </div>
      <div class="tools-grid">
        <div v-for="tool in tools" :key="tool.key" class="tool-card" :style="{ '--tool-color': tool.color, '--tool-bg': tool.bg }">
          <div class="tool-icon" :style="{ background: tool.bg, color: tool.color }">
            <span v-html="tool.icon"></span>
          </div>
          <span class="tool-level" :style="{ background: tool.bg, color: tool.color }">{{ tool.level }}</span>
          <h3>{{ tool.name }}</h3>
          <h4>{{ tool.full }}</h4>
          <p>{{ tool.desc }}</p>
          <div class="tool-footer">
            <router-link v-if="tool.key === 'motoria'" to="/motor-ia" class="tool-link" :style="{ color: tool.color }">Abrir Motor IA &rarr;</router-link>
            <button v-else class="tool-link" :style="{ color: tool.color }" @click="openModal(tool)">Detalles y Guias &rarr;</button>
            <span class="tool-tag">{{ tool.tag }}</span>
          </div>
        </div>
      </div>
    </section>

    <section id="repositorio" class="section section-alt">
      <div class="section-header-row">
        <div>
          <span class="section-label">Centro de Documentacion</span>
          <h2>Repositorio de Manuales, Guias y Cartillas</h2>
          <p>Acceda a todo el material oficial de capacitacion, normativas y formularios descargables.</p>
        </div>
        <div class="filter-btns">
          <button v-for="f in filters" :key="f.value" class="filter-btn" :class="{ active: activeFilter === f.value }" @click="activeFilter = f.value">{{ f.label }}</button>
        </div>
      </div>
      <div class="repo-grid">
        <div v-for="doc in filteredDocs" :key="doc.title" class="repo-card">
          <div class="repo-card-top">
            <span class="repo-badge" :style="{ background: doc.bg, color: doc.color }">{{ doc.category }}</span>
            <span class="repo-size">{{ doc.size }}</span>
          </div>
          <h4>{{ doc.title }}</h4>
          <p>{{ doc.desc }}</p>
          <div class="repo-card-footer">
            <span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> {{ doc.version }}</span>
            <div class="repo-actions">
              <button class="btn-icon btn-icon-light" @click="showToast('Previsualizando: ' + doc.title)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </button>
              <button class="btn-icon btn-icon-primary" @click="showToast('Descargando: ' + doc.filename)">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="simulador" class="section">
      <div class="simulador-grid">
        <div class="simulador-info">
          <span class="section-label">Simulador Interactivo</span>
          <h2>Prueba de Envio Rapido de Eventos Adversos / EDAN</h2>
          <p>Utilice este modulo interactivo para simular el reporte comunitario inicial de Eventos Adversos o la posterior evaluacion tecnica municipal (EDAN).</p>
          <div class="steps">
            <div class="step"><span class="step-num">1</span><div><h4>Seleccione el Tipo de Formulario</h4><p>Elija entre Eventos Adversos (comunitario) o EDAN (municipal).</p></div></div>
            <div class="step"><span class="step-num">2</span><div><h4>Complete los Datos Basicos del Evento</h4><p>Municipio, comunidad, tipo de amenaza y familias afectadas.</p></div></div>
            <div class="step"><span class="step-num">3</span><div><h4>Generacion de Codigo de Seguimiento</h4><p>El sistema emite un codigo unico vinculado al repositorio de validacion.</p></div></div>
          </div>
        </div>
        <div class="simulador-form">
          <form @submit.prevent="handleSimSubmit">
            <div class="form-row-radio">
              <label class="radio-item"><input type="radio" v-model="simType" value="REA" /> Eventos Adversos (Comunitario)</label>
              <label class="radio-item"><input type="radio" v-model="simType" value="EDAN" /> EDAN (Municipal)</label>
            </div>
            <div class="form-row-2">
              <div class="input-group"><label>Departamento</label><select v-model="simDepto" class="input"><option v-for="d in departamentos" :key="d" :value="d">{{ d }}</option></select></div>
              <div class="input-group"><label>Municipio / Localidad</label><input v-model="simMunicipio" type="text" class="input" placeholder="Ej. Viacha / Comunidad San Juan" required /></div>
            </div>
            <div class="form-row-2">
              <div class="input-group"><label>Tipo de Evento Adverso</label><select v-model="simEvento" class="input"><option v-for="e in eventos" :key="e" :value="e">{{ e }}</option></select></div>
              <div class="input-group"><label>Familias Afectadas</label><input v-model.number="simFamilias" type="number" min="1" class="input" placeholder="15" /></div>
            </div>
            <div class="input-group"><label>Descripcion Breve de Danos</label><textarea v-model="simDesc" class="input" rows="3" placeholder="Detalle los danos preliminares observados..."></textarea></div>
            <button type="submit" class="btn btn-cta" style="width:100%">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              Enviar Reporte de Prueba
            </button>
          </form>
        </div>
      </div>
    </section>

    <footer id="contacto" class="landing-footer">
      <div class="footer-container">
        <div class="footer-grid">
          <div class="footer-brand">
            <div class="footer-logo">
              <div class="footer-logo-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4M12 16h.01"/></svg></div>
              <span class="footer-logo-text">SINAGER-SAT</span>
            </div>
            <p>Secretaria Nacional de Gestion de Riesgos. Organo rector del Sistema Nacional de Reduccion de Riesgos y Atencion de Desastres.</p>
          </div>
          <div>
            <h4>Herramientas SINAGER</h4>
            <ul><li><a href="#herramientas">Eventos Adversos</a></li><li><a href="#herramientas">EDAN: Evaluacion de Danos</a></li><li><a href="#herramientas">RIDA: Registro de Intervencion</a></li><li><a href="#herramientas">SIN-B: Pronostico Largo Plazo</a></li><li><router-link to="/motor-ia">Motor IA: Asistente Juridico</router-link></li></ul>
          </div>
          <div>
            <h4>Repositorio y Enlaces</h4>
            <ul><li><a href="#repositorio">Manuales Tecnicos</a></li><li><a href="#repositorio">Cartillas Educativas</a></li><li><a href="#repositorio">Normativa Legal</a></li><li><a href="#simulador">Simulador de Reportes</a></li></ul>
          </div>
          <div>
            <h4>Linea de Emergencia 24/7</h4>
            <div class="emergency-box">
              <div class="emergency-label">Centro de Operaciones (COEN):</div>
              <div class="emergency-number"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg> 800-10-0112</div>
              <div class="emergency-note">Atencion gratuita nacional para emergencias y desastres.</div>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <p>&copy; 2026 Secretaria Nacional de Gestion de Riesgos. Todos los derechos reservados.</p>
          <div class="footer-links">
            <a href="#">Politica de Privacidad</a>
            <a href="#">Terminos de Uso</a>
            <a href="#">Portal Gob.bo</a>
          </div>
        </div>
      </div>
    </footer>

    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-box">
        <button class="modal-close" @click="showModal = false">&times;</button>
        <div class="modal-header-row">
          <div class="modal-icon" :style="{ background: selectedTool?.bg, color: selectedTool?.color }"><span v-html="selectedTool?.icon"></span></div>
          <div>
            <span class="modal-level" :style="{ background: selectedTool?.bg, color: selectedTool?.color }">{{ selectedTool?.level }}</span>
            <h3>{{ selectedTool?.name }}</h3>
          </div>
        </div>
        <p>{{ selectedTool?.longDesc }}</p>
        <div class="modal-resources">
          <h4>Recursos Vinculados en el Repositorio:</h4>
          <div class="modal-resource-row"><span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Manual operativo y fichas tecnicas</span><button class="tool-link" :style="{ color: selectedTool?.color }" @click="goToRepositorio">Ver en Repositorio &rarr;</button></div>
        </div>
        <button class="btn btn-secondary" @click="showModal = false" style="float:right">Cerrar</button>
      </div>
    </div>

    <div v-if="toastVisible" class="toast">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      <div><strong>{{ toastTitle }}</strong><p>{{ toastMsg }}</p></div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

const mobileOpen = ref(false)
const showModal = ref(false)
const selectedTool = ref<any>(null)
const toastVisible = ref(false)
const toastTitle = ref('')
const toastMsg = ref('')
const activeFilter = ref('all')

const simType = ref('REA')
const simDepto = ref('La Paz')
const simMunicipio = ref('')
const simEvento = ref('Inundacion / Desborde')
const simFamilias = ref(15)
const simDesc = ref('')
const departamentos = ['Beni', 'Chuquisaca', 'Cochabamba', 'La Paz', 'Oruro', 'Pando', 'Potosi', 'Santa Cruz', 'Tarija']
const eventos = ['Deslizamiento', 'Helada / Granizada', 'Incendio Forestal', 'Inundacion / Desborde', 'Sequia Prolongada']

const tools = [
  { key: 'rea', name: 'Eventos Adversos', full: 'Reporte de Eventos Adversos', level: 'Nivel 1 - Comunitario', tag: 'Comunitario', color: '#C0392B', bg: '#FEF2F2', desc: 'Reporte rapido donde un responsable de comunidad informa de forma inmediata un evento adverso (inundacion, granizada, helada, sequia).', longDesc: 'Es el reporte inicial que nace a nivel comunitario. Un responsable comunal, corregidor o dirigente informa de forma inmediata la ocurrencia de un evento adverso. Permite activar los protocolos de respuesta rapida y alertar al municipio.', icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/></svg>' },
  { key: 'edan', name: 'EDAN', full: 'Evaluacion de Danos y Analisis de Necesidades', level: 'Nivel 2 - Municipal', tag: 'Municipal', color: '#C24100', bg: '#FFF7ED', desc: 'Reporte oficial que nace a nivel municipio con catastros de afectados y cuantificacion de perdidas en viviendas, agricultura y vias.', longDesc: 'Es el instrumento tecnico oficial consolidado a nivel municipal. Contiene los respaldos de campo, catastro de familias afectadas, valorizacion de perdidas en la agricultura, infraestructura vial y viviendas.', icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>' },
  { key: 'rida', name: 'RIDA', full: 'Registro de Intervencion en la Zona Afectada', level: 'Nivel 3 - Operativo', tag: 'Operativo', color: '#0284C7', bg: '#F0F9FF', desc: 'Registro de ayuda humanitaria entregada, brigadas medicas desplegadas, horas de maquinaria pesada y acciones de rescate.', longDesc: 'Formulario detallado de control y seguimiento de las operaciones de respuesta. Registra la cantidad de ayuda humanitaria entregada, horas de maquinaria pesada, brigadas medicas y acciones de salvamento.', icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M9 14l2 2 4-4"/></svg>' },
  { key: 'sinb', name: 'SIN-B', full: 'Sistema de Indicadores Naturales de Bolivia', level: 'Nivel Analitico', tag: 'Pronostico', color: '#15803D', bg: '#F0FDF4', desc: 'Sistema analitico de pronostico a largo plazo basado en indicadores naturales, flora/fauna, caudales historicos y variables bioclimaticas.', longDesc: 'Plataforma analitica basada en indicadores naturales, comportamiento de flora y fauna, regimenes hidricos y variables bioclimaticas para proyectar escenarios de sequia, escasez o crecidas estacionales a largo plazo.', icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>' },
  { key: 'motoria', name: 'Motor IA', full: 'Asistente Juridico con Inteligencia Artificial', level: 'Nivel IA', tag: 'IA', color: '#6366f1', bg: '#eef2ff', desc: 'Sistema RAG que responde consultas juridicas citando leyes, decretos y normativas de Bolivia. Busqueda semantica y chat inteligente.', longDesc: 'Asistente juridico basado en IA que busca en la normativa boliviana y responde preguntas citando fuentes. Incluye chat con respuestas en tiempo real, busqueda semantica, biblioteca de PDFs y evaluacion de calidad del sistema.', icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>' }
]

const filters = [
  { value: 'all', label: 'Todos' },
  { value: 'rea', label: 'Eventos Adversos' },
  { value: 'edan', label: 'EDAN' },
  { value: 'rida', label: 'RIDA' },
  { value: 'sinb', label: 'SIN-B' },
  { value: 'motoria', label: 'Motor IA' }
]

const docs = [
  { category: 'Eventos Adversos - Manual', tool: 'rea', title: 'Guia Rapida para el Reporte de Eventos Adversos en Comunidades', desc: 'Manual paso a paso para autoridades comunales y corregidores para el llenado del formulario de Eventos Adversos.', size: 'PDF - 3.4 MB', version: 'Version 2026.1', filename: 'Guia_Rapida_REA_2026.pdf', color: '#C0392B', bg: '#FEF2F2' },
  { category: 'EDAN - Guia Tecnica', tool: 'edan', title: 'Cartilla Oficial de Evaluacion de Danos y Analisis de Necesidades', desc: 'Estandares metodologicos municipales para el levantamiento de informacion en sectores agropecuarios e infraestructura.', size: 'PDF - 8.1 MB', version: 'Municipios y COE', filename: 'Cartilla_EDAN_Municipal.pdf', color: '#C24100', bg: '#FFF7ED' },
  { category: 'RIDA - Formulario', tool: 'rida', title: 'Instructivo de Registro de Intervencion en Zona Afectada', desc: 'Protocolo para registrar ayuda humanitaria entregada, brigadas de salud y maquinaria desplegada en terreno.', size: 'PDF - 1.8 MB', version: 'Operativo', filename: 'Instructivo_RIDA.pdf', color: '#0284C7', bg: '#F0F9FF' },
  { category: 'SIN-B - Metodologia', tool: 'sinb', title: 'Manual de Indicadores Naturales para Pronosticos a Largo Plazo', desc: 'Guia sobre interpretacion de senales de biodiversidad, floracion de especies nativas y comportamiento hidrico.', size: 'PDF - 5.6 MB', version: 'Cientifico / Tecnico', filename: 'Manual_SINB.pdf', color: '#15803D', bg: '#F0FDF4' },
  { category: 'Cartilla Educativa', tool: 'edan', title: 'Cartilla de Primeros Auxilios y Respuesta Comunitaria', desc: 'Material ilustrativo para escuelas y juntas vecinales sobre organizacion ante emergencias climaticas.', size: 'PDF - 4.2 MB', version: 'Comunitario', filename: 'Cartilla_Primeros_Auxilios.pdf', color: '#C24100', bg: '#FFF7ED' },
  { category: 'Normativa', tool: 'rea', title: 'Protocolos de Activacion del Sistema SINAGER-SAT', desc: 'Marco legal que regula el flujo obligatorio de informacion desde la comunidad hasta el nivel nacional.', size: 'PDF - 2.1 MB', version: 'Legal', filename: 'Protocolo_SINAGER.pdf', color: '#16A085', bg: '#F0FDFA' }
]

const filteredDocs = computed(() => activeFilter.value === 'all' ? docs : docs.filter(d => d.tool === activeFilter.value))

function openModal(tool: any) { selectedTool.value = tool; showModal.value = true }
function goToRepositorio() { activeFilter.value = selectedTool.value?.key || 'all'; showModal.value = false; setTimeout(() => document.getElementById('repositorio')?.scrollIntoView({ behavior: 'smooth' }), 100) }
function showToast(msg: string) { toastTitle.value = 'Operacion Exitosa'; toastMsg.value = msg; toastVisible.value = true; setTimeout(() => toastVisible.value = false, 3000) }
function handleSimSubmit() {
  const code = simType.value + '-' + Math.floor(100000 + Math.random() * 900000)
  showToast(`Codigo [${code}] generado para ${simMunicipio.value || 'localidad'} (${simDepto.value}). Tipo: ${simType.value}`)
  simMunicipio.value = ''; simDesc.value = ''
}
</script>

<style scoped>
* { box-sizing: border-box; }
.landing { font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; color: var(--secondary); min-height: 100vh; display: flex; flex-direction: column; }
.landing-header { position: sticky; top: 0; z-index: 100; background: rgba(255,255,255,0.95); backdrop-filter: blur(12px); border-bottom: 1px solid var(--gray-200); }
.header-container { max-width: 1200px; margin: 0 auto; padding: 0 24px; height: 64px; display: flex; align-items: center; justify-content: space-between; }
.header-brand { display: flex; align-items: center; gap: 10px; }
.header-logo { width: 40px; height: 40px; border-radius: 10px; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; }
.header-institution { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--primary-light); font-weight: 700; }
.header-title { font-size: 16px; font-weight: 800; color: var(--primary); }
.header-nav { display: flex; align-items: center; gap: 24px; }
.nav-link { font-size: 13px; font-weight: 500; color: var(--gray-600); text-decoration: none; transition: color 0.15s; }
.nav-link:hover { color: var(--primary); }
.nav-link-ia { color: var(--primary-light); font-weight: 600; }
.nav-link-ia:hover { color: var(--primary); }
.mobile-menu-btn { display: none; background: none; border: none; cursor: pointer; color: var(--gray-600); padding: 8px; }
.mobile-nav { display: none; flex-direction: column; gap: 8px; padding: 12px 24px 16px; border-top: 1px solid var(--gray-200); background: white; }
.mobile-nav a { font-size: 14px; padding: 8px 0; color: var(--gray-600); text-decoration: none; }

.hero { position: relative; overflow: hidden; background: var(--primary); color: white; padding: 80px 0 96px; }
.hero-bg { position: absolute; inset: 0; background-image: radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px); background-size: 24px 24px; }
.hero-content { position: relative; z-index: 1; max-width: 1200px; margin: 0 auto; padding: 0 24px; display: grid; grid-template-columns: 7fr 5fr; gap: 48px; align-items: center; }
.hero-text { display: flex; flex-direction: column; gap: 20px; }
.hero-badge { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; padding: 4px 12px; border-radius: 20px; background: rgba(59,130,246,0.15); color: var(--primary-200); border: 1px solid rgba(59,130,246,0.25); width: fit-content; }
.pulse-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--primary-light); animation: pulse 2s infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
.hero h2 { font-size: 36px; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; }
.hero p { font-size: 16px; color: var(--gray-400); line-height: 1.6; max-width: 540px; }
.hero-actions { display: flex; gap: 12px; flex-wrap: wrap; padding-top: 8px; }
.btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; border: 1px solid transparent; text-decoration: none; transition: all 0.15s; }
.btn-sm { padding: 8px 16px; }
.btn-primary { background: var(--primary-light); color: white; }
.btn-primary:hover { background: var(--primary); }
.btn-cta { background: var(--accent); color: var(--secondary); font-weight: 700; padding: 12px 24px; font-size: 14px; border-radius: 10px; }
.btn-cta:hover { background: var(--warning); color: white; }
.btn-outline { background: rgba(255,255,255,0.1); color: white; border: 1px solid rgba(255,255,255,0.25); padding: 12px 24px; font-size: 14px; border-radius: 10px; }
.btn-outline:hover { background: rgba(255,255,255,0.2); }
.btn-secondary { background: var(--white); color: var(--gray-600); border: 1px solid var(--gray-300); }
.btn-secondary:hover { background: var(--gray-50); border-color: var(--gray-400); }

.hero-card { background: rgba(255,255,255,0.95); backdrop-filter: blur(12px); border: 1px solid var(--gray-200); border-radius: 16px; padding: 24px; color: var(--secondary); box-shadow: 0 20px 40px rgba(0,0,0,0.15); }
.alert-card-header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; margin-bottom: 16px; border-bottom: 1px solid var(--gray-200); }
.alert-card-title { font-size: 14px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.alert-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--danger); animation: pulse 1.5s infinite; }
.alert-badge { font-size: 10px; font-weight: 700; padding: 2px 10px; border-radius: 10px; background: var(--danger-light); color: var(--danger); }
.alert-list { display: flex; flex-direction: column; gap: 12px; }
.alert-item { padding: 12px; border-radius: 8px; border-left: 4px solid; }
.alert-orange { background: var(--primary-50); border-color: var(--accent); }
.alert-yellow { background: var(--warning-light); border-color: var(--accent); }
.alert-item-title { font-size: 13px; font-weight: 700; color: var(--secondary); }
.alert-item-desc { font-size: 11px; color: var(--gray-500); margin-top: 4px; line-height: 1.4; }
.alert-card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 12px; margin-top: 16px; border-top: 1px solid var(--gray-200); font-size: 11px; color: var(--gray-400); }
.alert-card-footer a { color: var(--primary-light); font-weight: 600; text-decoration: none; }

.section { padding: 80px 0; max-width: 1200px; margin: 0 auto; width: 100%; padding-left: 24px; padding-right: 24px; }
.section-alt { max-width: none; background: var(--gray-50); border-top: 1px solid var(--gray-200); border-bottom: 1px solid var(--gray-200); }
.section-header { text-align: center; max-width: 640px; margin: 0 auto 48px; }
.section-header-row { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 40px; gap: 24px; flex-wrap: wrap; max-width: 1200px; margin-left: auto; margin-right: auto; }
.section-header-row div:first-child { max-width: 560px; }
.section-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--primary-light); }
.section h2 { font-size: 28px; font-weight: 800; color: var(--primary-dark); margin-top: 8px; letter-spacing: -0.02em; }
.section p { font-size: 14px; color: var(--gray-500); margin-top: 8px; line-height: 1.6; }
.section-header p { margin-left: auto; margin-right: auto; }

.tools-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 24px; }
.tool-card { background: white; border: 1px solid var(--gray-200); border-radius: 16px; padding: 24px; display: flex; flex-direction: column; transition: box-shadow 0.2s, transform 0.2s; }
.tool-card:hover { box-shadow: 0 12px 32px rgba(0,0,0,0.08); transform: translateY(-2px); }
.tool-icon { width: 56px; height: 56px; border-radius: 14px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; }
.tool-level { display: inline-block; font-size: 10px; font-weight: 700; padding: 2px 10px; border-radius: 6px; margin-bottom: 12px; width: fit-content; }
.tool-card h3 { font-size: 20px; font-weight: 800; color: var(--primary-dark); }
.tool-card h4 { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; color: var(--gray-400); margin-top: 2px; }
.tool-card p { font-size: 13px; color: var(--gray-500); line-height: 1.5; margin-top: 12px; flex: 1; }
.tool-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 16px; margin-top: auto; border-top: 1px solid var(--gray-100); }
.tool-link { background: none; border: none; font-size: 12px; font-weight: 700; cursor: pointer; }
.tool-link:hover { text-decoration: underline; }
.tool-tag { font-size: 10px; padding: 2px 8px; border-radius: 4px; background: var(--gray-100); color: var(--gray-500); font-weight: 600; }

.filter-btns { display: flex; gap: 8px; flex-wrap: wrap; }
.filter-btn { padding: 8px 16px; font-size: 11px; font-weight: 700; border-radius: 8px; border: 1px solid var(--gray-200); cursor: pointer; background: white; color: var(--gray-600); box-shadow: 0 1px 3px rgba(0,0,0,0.06); transition: all 0.15s; }
.filter-btn:hover { background: var(--success-light); }
.filter-btn.active { background: var(--primary-light); color: white; }
.repo-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; max-width: 1200px; margin: 0 auto; }
.repo-card { background: white; border: 1px solid var(--gray-200); border-radius: 12px; padding: 20px; display: flex; flex-direction: column; transition: box-shadow 0.2s; }
.repo-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.06); }
.repo-card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.repo-badge { font-size: 10px; font-weight: 800; padding: 3px 10px; border-radius: 6px; }
.repo-size { font-size: 10px; color: var(--gray-400); font-family: monospace; }
.repo-card h4 { font-size: 14px; font-weight: 700; color: var(--primary-dark); line-height: 1.3; }
.repo-card p { font-size: 12px; color: var(--gray-500); line-height: 1.4; margin-top: 8px; flex: 1; }
.repo-card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 14px; margin-top: auto; border-top: 1px solid var(--gray-100); font-size: 11px; color: var(--gray-400); }
.repo-card-footer span { display: flex; align-items: center; gap: 4px; }
.repo-actions { display: flex; gap: 6px; }
.btn-icon { width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--gray-200); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.15s; }
.btn-icon-light { background: var(--success-light); color: var(--success); border: 1px solid var(--success); }
.btn-icon-light:hover { background: var(--success); color: white; }
.btn-icon-primary { background: var(--primary-light); color: white; border: 1px solid var(--primary-light); }
.btn-icon-primary:hover { background: var(--primary); }

.simulador-grid { display: grid; grid-template-columns: 5fr 7fr; gap: 48px; align-items: start; }
.simulador-info { display: flex; flex-direction: column; gap: 16px; }
.steps { display: flex; flex-direction: column; gap: 16px; padding-top: 8px; }
.step { display: flex; gap: 12px; }
.step-num { width: 32px; height: 32px; border-radius: 8px; background: var(--primary-50); color: var(--primary-light); display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; flex-shrink: 0; }
.step h4 { font-size: 13px; font-weight: 700; color: var(--primary-dark); }
.step p { font-size: 12px; color: var(--gray-400); margin-top: 2px; }
.simulador-form { background: white; border: 1px solid var(--gray-200); border-radius: 16px; padding: 28px; box-shadow: 0 8px 32px rgba(0,0,0,0.06); }
.form-row-radio { display: flex; gap: 20px; padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--gray-200); }
.radio-item { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }
.form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
.input-group { display: flex; flex-direction: column; gap: 4px; }
.input-group label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--gray-500); letter-spacing: 0.04em; }
.input { padding: 8px 12px; border: 1px solid var(--gray-300); border-radius: 8px; font-size: 13px; font-family: inherit; background: var(--gray-50); transition: border-color 0.15s; }
.input:focus { outline: none; border-color: var(--primary-light); box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
textarea.input { resize: vertical; }

.landing-footer { background: var(--primary-dark); color: var(--gray-400); padding: 64px 0 40px; margin-top: auto; }
.footer-container { max-width: 1200px; margin: 0 auto; padding: 0 24px; }
.footer-grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1fr; gap: 40px; margin-bottom: 48px; }
.footer-brand { display: flex; flex-direction: column; gap: 12px; }
.footer-logo { display: flex; align-items: center; gap: 10px; }
.footer-logo-icon { width: 36px; height: 36px; border-radius: 8px; background: var(--primary-light); color: white; display: flex; align-items: center; justify-content: center; }
.footer-logo-text { font-size: 18px; font-weight: 800; color: white; }
.footer-brand p { font-size: 12px; line-height: 1.5; }
.landing-footer h4 { font-size: 12px; font-weight: 700; color: white; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 16px; }
.landing-footer ul { list-style: none; padding: 0; }
.landing-footer li { margin-bottom: 8px; }
.landing-footer a { font-size: 12px; color: var(--gray-400); text-decoration: none; transition: color 0.15s; }
.landing-footer a:hover { color: var(--primary-light); }
.emergency-box { background: var(--secondary); border: 1px solid var(--secondary-light); border-radius: 12px; padding: 16px; }
.emergency-label { font-size: 10px; color: var(--gray-400); margin-bottom: 6px; }
.emergency-number { font-size: 20px; font-weight: 900; color: var(--accent); display: flex; align-items: center; gap: 8px; }
.emergency-note { font-size: 10px; color: var(--gray-500); margin-top: 6px; }
.footer-bottom { display: flex; justify-content: space-between; align-items: center; padding-top: 24px; border-top: 1px solid var(--secondary); font-size: 11px; }
.footer-links { display: flex; gap: 24px; }
.footer-links a { color: var(--gray-500); text-decoration: none; }
.footer-links a:hover { color: var(--gray-400); }

.modal-overlay { position: fixed; inset: 0; z-index: 200; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 24px; }
.modal-box { background: white; border-radius: 16px; padding: 32px; max-width: 560px; width: 100%; position: relative; max-height: 90vh; overflow-y: auto; }
.modal-close { position: absolute; top: 16px; right: 16px; background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 50%; width: 32px; height: 32px; font-size: 16px; cursor: pointer; color: var(--gray-500); display: flex; align-items: center; justify-content: center; transition: all 0.15s; }
.modal-close:hover { background: var(--gray-100); color: var(--gray-700); }
.modal-header-row { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
.modal-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.modal-level { display: inline-block; font-size: 10px; font-weight: 700; padding: 2px 10px; border-radius: 6px; margin-bottom: 4px; }
.modal-box h3 { font-size: 18px; font-weight: 800; color: var(--primary-dark); }
.modal-box p { font-size: 13px; color: var(--gray-500); line-height: 1.6; }
.modal-resources { background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: 10px; padding: 16px; margin: 16px 0; }
.modal-resources h4 { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--gray-400); margin-bottom: 10px; }
.modal-resource-row { display: flex; align-items: center; justify-content: space-between; font-size: 12px; font-weight: 500; }

.toast { position: fixed; bottom: 24px; right: 24px; z-index: 300; background: var(--success); color: white; padding: 16px 20px; border-radius: 12px; display: flex; align-items: center; gap: 12px; box-shadow: 0 12px 32px rgba(0,0,0,0.2); border: 1px solid var(--primary); animation: slideIn 0.3s ease; }
.toast strong { font-size: 13px; display: block; }
.toast p { font-size: 11px; color: var(--success-light); margin-top: 2px; }
@keyframes slideIn { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

@media (max-width: 1024px) {
  .hero-content { grid-template-columns: 1fr; }
  .hero-card { display: none; }
  .tools-grid { grid-template-columns: repeat(2, 1fr); }
  .repo-grid { grid-template-columns: repeat(2, 1fr); }
  .simulador-grid { grid-template-columns: 1fr; }
  .footer-grid { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 640px) {
  .header-nav { display: none; }
  .mobile-menu-btn { display: flex; }
  .mobile-nav.open, .mobile-menu-btn + .mobile-nav { display: flex; }
  .hero h2 { font-size: 26px; }
  .hero-actions { flex-direction: column; }
  .tools-grid { grid-template-columns: 1fr; }
  .repo-grid { grid-template-columns: 1fr; }
  .form-row-2 { grid-template-columns: 1fr; }
  .section-header-row { flex-direction: column; align-items: flex-start; }
  .footer-grid { grid-template-columns: 1fr; }
  .footer-bottom { flex-direction: column; gap: 12px; text-align: center; }
}
</style>
