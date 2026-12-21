<template>
  <div class="landing">
    <header class="navbar">
      <div class="navbar-inner">
        <a href="#inicio" class="brand">
          <img src="/images/LOGO_VIDECI-2026.png" alt="Viceministerio de Defensa Civil" class="brand-logo" />
          <span class="brand-text">
            <span class="brand-institution">Viceministerio de Defensa Civil</span>
            <span class="brand-name">SINAGER-SAT</span>
          </span>
        </a>

        <nav class="menu">
          <a href="#inicio" class="menu-link">Inicio</a>
          <div class="dropdown">
            <a href="#componentes" class="menu-link dropdown-toggle">Componentes</a>
            <div class="dropdown-menu">
              <a href="#snatd">SNATD</a>
              <a href="#ond">OND</a>
              <a href="#geosinager">GeoSINAGER</a>
              <a href="#bivapad">BIVAPAD</a>
              <a href="#dewetra">DEWETRA</a>
            </div>
          </div>
          <a href="#contacto" class="menu-link">Contacto</a>
          <router-link :to="isAuthed ? '/sinagersat' : '/login'" class="btn btn-primary btn-sm">{{ 'EDAN-RIDA' }}</router-link>
          <router-link :to="isSinbAuthed ? '/sinb' : '/sinb/login'" class="btn btn-sinb btn-sm">{{ 'SIN-B' }}</router-link>
          <router-link :to="isRepoAuthed ? '/repositorio_nacional' : '/repositorio_nacional/login'" class="btn btn-repo btn-sm">{{ 'REPOSITORIO NACIONAL' }}</router-link>
          <router-link to="/ond" class="btn btn-ond btn-sm">OND</router-link>
        </nav>

        <button class="btn btn-ghost btn-sm burger" @click="mobileOpen = !mobileOpen">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>

      <div v-if="mobileOpen" class="mobile-menu">
        <a href="#inicio" @click="mobileOpen=false">Inicio</a>
        <a href="#componentes" @click="mobileOpen=false">Componentes</a>
        <a href="#snatd" @click="mobileOpen=false">· SNATD</a>
        <a href="#ond" @click="mobileOpen=false">· OND</a>
        <a href="#geosinager" @click="mobileOpen=false">· GeoSINAGER</a>
        <a href="#bivapad" @click="mobileOpen=false">· BIVAPAD</a>
        <a href="#dewetra" @click="mobileOpen=false">· DEWETRA</a>
        <a href="#contacto" @click="mobileOpen=false">Contacto</a>
        <router-link :to="isAuthed ? '/sinagersat' : '/login'" class="btn btn-primary" style="margin-top:8px">{{ 'EDAN-RIDA' }}</router-link>
        <router-link :to="isSinbAuthed ? '/sinb' : '/sinb/login'" class="btn btn-sinb" style="margin-top:8px">{{ 'SIN-B' }}</router-link>
        <router-link :to="isRepoAuthed ? '/repositorio_nacional' : '/repositorio_nacional/login'" class="btn btn-repo" style="margin-top:8px">{{ 'Repositorio Nacional' }}</router-link>
        <router-link to="/ond" class="btn btn-ond" style="margin-top:8px">Dashboard OND</router-link>
      </div>
    </header>

    <section id="inicio" class="hero">
      <div class="hero-inner">
        <img src="/images/LOGO_VIDECI-2026.png" alt="Viceministerio de Defensa Civil" class="hero-logo" />
        <h1>Sistema Integrado de Información y Alerta para la Gestión de Riesgo de Desastres</h1>
        <p class="lead">SINAGER-SAT — a cargo del <strong>Viceministerio de Defensa Civil</strong>: la base de información de amenazas, vulnerabilidades y escenarios de riesgo, de vigilancia, observación y alerta y capacidad de respuesta, al servicio del SISRADE para la toma de decisiones y la gestión de riesgo.</p>
        <div class="hero-actions">
          <router-link :to="isAuthed ? '/sinagersat' : '/login'" class="btn btn-primary">{{ 'EDAN-RIDA' }}</router-link>
          <router-link :to="isSinbAuthed ? '/sinb' : '/sinb/login'" class="btn btn-sinb">{{ 'SIN-B' }}</router-link>
          <router-link :to="isRepoAuthed ? '/repositorio_nacional' : '/repositorio_nacional/login'" class="btn btn-repo">{{ 'Repositorio Nacional' }}</router-link>
          <router-link to="/ond" class="btn btn-ond">Dashboard OND</router-link>
          <a href="#componentes" class="btn btn-ghost">Ver componentes</a>
        </div>

        <div class="app-cta" aria-label="Descargar aplicación móvil EDAN">
          <div class="app-cta-left">
            <span class="app-cta-kicker">Disponible en móvil</span>
            <div class="app-cta-title">Lleva el EDAN en campo</div>
            <p class="app-cta-sub">Registra EDAN, gestiona RIDA y consulta el OND desde tu teléfono, incluso en territorio.</p>
          </div>
          <div class="app-cta-actions">
            <a class="app-btn app-btn-play" href="https://play.google.com/store/apps/details?id=net.climbat.rea" target="_blank" rel="noopener noreferrer">
              <svg class="app-btn-ico" viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.5 2.7c-.2.2-.3.6-.3 1v16.6c0 .4.1.8.3 1l.1.1L13 12v-.2L3.6 2.6l-.1.1z"/><path d="m16.1 15.1-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.8 2z" opacity=".9"/><path d="m16.2 15-3.2-3.1L3.5 21.3c.4.4 1 .4 1.7.1L16.2 15" opacity=".75"/><path d="M16.2 8.8 5.2 2.6c-.7-.4-1.3-.3-1.7.1L13 12.1l3.2-3.3z" opacity=".85"/></svg>
              <span class="app-btn-txt"><small>Disponible en</small><strong>Google Play</strong></span>
            </a>
            <a class="app-btn app-btn-apk" href="/android/app/edan.apk" download>
              <svg class="app-btn-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span class="app-btn-txt"><small>Android</small><strong>Descargar APK</strong></span>
            </a>
            <a class="app-btn app-btn-ios" href="/ios/app/edan.ipa" download>
              <svg class="app-btn-ico" viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M16.37 12.05c-.01-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.63-1.71-3.19-1.73-1.34-.14-2.64.8-3.32.8-.7 0-1.74-.79-2.87-.77-1.45.02-2.81.87-3.56 2.17-1.54 2.67-.39 6.59 1.08 8.74.74 1.05 1.6 2.22 2.73 2.18 1.1-.05 1.51-.7 2.84-.7 1.31 0 1.7.7 2.85.67 1.18-.02 1.92-1.05 2.61-2.11.84-1.2 1.18-2.38 1.19-2.44-.03-.01-2.27-.86-2.29-3.5zM14.2 5.58c.6-.75 1.01-1.76.89-2.8-.86.04-1.94.6-2.56 1.33-.55.65-1.04 1.71-.91 2.71.97.06 1.96-.49 2.58-1.24z"/></svg>
              <span class="app-btn-txt"><small>iPhone / iPad</small><strong>Descargar IPA</strong></span>
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- Banda de KPIs globales (flota sobre el borde del hero) -->
    <CifrasBand />

    <SeccionEdan />
    <SeccionCenso />
    <SeccionDocumentos />
    <SeccionMotoria />

    <section id="componentes" class="section">
      <div class="section-head">
        <span class="label">Componentes del SINAGER-SAT</span>
        <h2>Componentes</h2>
        <p>Amplíe cada tarjeta para ver su definición oficial y documentos.</p>
      </div>
      <div class="grid">
        <article v-for="c in cards" :id="c.id" :key="c.id" class="card">
          <div class="card-head">
            <span class="icon" v-html="c.icon"></span>
            <h3>{{ c.sigla }}</h3>
          </div>
          <p class="tag">{{ c.tag }}</p>
          <p class="desc">{{ c.desc }}</p>
          <details>
            <summary>Ver más</summary>
            <p class="full">{{ c.full }}</p>
            <ul v-if="c.links.length" class="links">
              <li v-for="l in c.links" :key="l.label">
                <a :href="l.href" target="_blank" rel="noopener">{{ l.label }} &rarr;</a>
              </li>
            </ul>
          </details>
        </article>
      </div>
    </section>

    <footer id="contacto" class="footer">
      <div class="footer-inner">
        <div class="footer-grid">
          <div class="footer-brand">
            <span class="footer-logo-box"><img src="/images/LOGO_VIDECI-2026.png" alt="Viceministerio de Defensa Civil" class="footer-videci" /></span>
            <p>Viceministerio de Defensa Civil — Portal oficial Defensa Civil Bolivia.</p>
          </div>
          <div>
            <h4>Contacto</h4>
            <p>Teléfono: <strong>22610422</strong></p>
            <a href="https://defensacivil.gob.bo/index.php/lista-direcciones-page/" target="_blank" rel="noopener">Ver todas las direcciones</a>
          </div>
          <div>
            <h4>Enlaces</h4>
            <a href="https://defensacivil.gob.bo" target="_blank" rel="noopener">Defensa Civil Bolivia</a>
            <a href="https://www.gob.bo" target="_blank" rel="noopener">Portal Gob.bo</a>
            <a href="https://defensacivil.gob.bo/index.php/sinager-sat/" target="_blank" rel="noopener">SINAGER-SAT oficial</a>
            <router-link to="/login">EDAN-RIDA</router-link><br />
            <router-link to="/sinb/login">SIN-B</router-link><br />
            <router-link to="/repositorio_nacional/login">Repositorio Nacional</router-link>
            <router-link to="/ond">Dashboard OND (sin login)</router-link>
          </div>
          <div>
            <h4>Redes</h4>
            <a href="https://www.facebook.com/defensacivil.bo/" target="_blank" rel="noopener">Facebook</a>
            <a href="https://www.tiktok.com/@mindefensabolivia" target="_blank" rel="noopener">TikTok</a>
            <a href="https://x.com/mindefbolivia" target="_blank" rel="noopener">X</a>
          </div>
        </div>
        <div class="footer-bottom">&copy; 2026 Viceministerio de Defensa Civil · Estado Plurinacional de Bolivia</div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useSinbAuthStore } from '../sinb/stores/auth'
import { useRepoAuthStore } from '../repositorio_nacional/stores/auth'
import CifrasBand from '../components/landing/CifrasBand.vue'
import SeccionEdan from '../components/landing/SeccionEdan.vue'
import SeccionCenso from '../components/landing/SeccionCenso.vue'
import SeccionDocumentos from '../components/landing/SeccionDocumentos.vue'
import SeccionMotoria from '../components/landing/SeccionMotoria.vue'

const auth = useAuthStore()
const isAuthed = computed(() => auth.isAuthenticated)

/* Sesión SIN-B independiente (claves sinb_token/sinb_user) — carga perezosa segura. */
const sinbAuth = useSinbAuthStore()
sinbAuth.asegurarCargado()
const isSinbAuthed = computed(() => sinbAuth.isAuthenticated)

/* Sesión Repositorio Nacional independiente (repo_token/repo_user). */
const repoAuth = useRepoAuthStore()
repoAuth.asegurarCargado()
const isRepoAuthed = computed(() => repoAuth.isAuthenticated)

const mobileOpen = ref(false)

const cards = [
  {
    id: 'snatd',
    sigla: 'SNATD',
    tag: 'Sistema Nacional de Alerta Temprana de Desastres',
    desc: 'Vigilancia y monitoreo de amenazas probables frente a las vulnerabilidades existentes, para activar protocolos de prevención y preparación.',
    full: 'Es el sistema de vigilancia y monitoreo de amenazas probables frente a las condiciones de vulnerabilidades existentes, anteriores a la ocurrencia de desastres y/o emergencias, con la finalidad de proporcionar información sobre el nivel o escenario de riesgos, para activar protocolos de prevención y preparación de transmisión rápida. Sus componentes son: Conocimiento del Riesgo, Difusión y Comunicación, Servicio de Seguimiento, Monitoreo y Alerta, y Capacidad de Respuesta.',
    links: [
      { label: 'Página oficial SNATD', href: 'https://defensacivil.gob.bo/index.php/snatd/' },
      { label: 'Conocimiento del Riesgo', href: 'https://defensacivil.gob.bo/index.php/conocimiento-del-riesgo/' }
    ],
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>'
  },
  {
    id: 'ond',
    sigla: 'OND',
    tag: 'Observatorio de eventos adversos',
    desc: 'Registra y consolida la información de los eventos adversos ocurridos en el territorio nacional.',
    full: 'Es la instancia que registra y consolida la información de los eventos adversos sucedidos en el territorio nacional, mediante la evaluación de daños y necesidades con componentes interconectados. Este observatorio brindará información para la toma de decisiones.',
    links: [
      { label: 'Página oficial OND', href: 'https://defensacivil.gob.bo/index.php/ond/' },
      { label: 'Formulario EDAN (PDF)', href: 'https://defensacivil.gob.bo/wp-content/uploads/2025/12/edan-1.pdf' }
    ],
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
  },
  {
    id: 'geosinager',
    sigla: 'GeoSINAGER',
    tag: 'Datos espaciales (IDEEPB – GeoBolivia)',
    desc: 'Nodo institucional de la Infraestructura de Datos Espaciales del Estado Plurinacional de Bolivia.',
    full: 'El GeoSINAGER es un nodo institucional de la Infraestructura de Datos Espaciales del Estado Plurinacional de Bolivia – IDEEPB (GeoBolivia). Según la Ley 602 de Gestión de Riesgos, se define como «un sistema de datos espaciales que aplica tecnologías y estándares para adquirir, procesar, almacenar, distribuir, publicar y mejorar la utilización de la información geográfica, facilitando la gestión de información geoespacial, contribuyendo al desarrollo de gestión de riesgos en el territorio».',
    links: [
      { label: 'Abrir GeoSINAGER', href: 'https://geosinager.defensacivil.gob.bo/#/' },
      { label: 'Página oficial GeoSINAGER', href: 'https://defensacivil.gob.bo/index.php/geosinager/' }
    ],
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>'
  },
  {
    id: 'bivapad',
    sigla: 'BIVAPAD',
    tag: 'Monitoreo de información de eventos adversos',
    desc: 'Sistematiza la información de eventos adversos de prensa, televisión y redes sociales.',
    full: 'El componente BIVAPAD realiza el monitoreo de la información de eventos adversos de medios de prensa, televisión, redes sociales y otros para la sistematización de la información sobre gestión de riesgos y pone a disposición de múltiples usuarios que la requieren para investigar, planificar y tomar decisiones, en el ámbito de esta materia. Amparados en el artículo 46 de la Ley 602 de Gestión de Riesgos, como también en el artículo 40 de su Decreto Supremo 2342.',
    links: [
      { label: 'Página oficial BIVAPAD', href: 'https://defensacivil.gob.bo/index.php/bivapad/' },
      { label: 'Ley No. 602 (PDF)', href: 'https://defensacivil.gob.bo/wp-content/uploads/2025/12/ley602-1.pdf' },
      { label: 'Decreto Supremo 2342 (PDF)', href: 'https://defensacivil.gob.bo/wp-content/uploads/2025/12/ds_2342-2.pdf' }
    ],
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 019-9 9.75 9.75 0 016.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 01-9 9 9.75 9.75 0 01-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>'
  },
  {
    id: 'dewetra',
    sigla: 'DEWETRA',
    tag: 'Plataforma de pronóstico y monitoreo',
    desc: 'Plataforma «multi-riesgo» que integra observaciones y modelos de previsión para escenarios de riesgo en tiempo real.',
    full: 'DEWETRA es una plataforma de pronóstico y monitoreo «multi-riesgo» que recolecta y sistematiza los datos registrados de forma automática o manual y produce elaboraciones con valor agregado: las observaciones terrestres y modelos de previsión se integran con datos de vulnerabilidad y exposición para producir escenarios de riesgo en tiempo real. Es utilizada a nivel nacional por las autoridades de protección civil. Sus componentes: Amenaza Hidrometeorológica, Vulnerabilidad y Monitoreo del Riesgo.',
    links: [
      { label: 'Página oficial DEWETRA', href: 'https://defensacivil.gob.bo/index.php/plataforma-dewetra/' }
    ],
    icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19H9a7 7 0 116.71-9h1.79a4.5 4.5 0 110 9Z"/></svg>'
  }
]
</script>

<style scoped>
/* Botón de acceso SIN-B (identidad verde Paleta.md) — par del btn-primary EDAN-RIDA. */
.btn-sinb {
  background: var(--sinb, #2ECC71);
  border-color: var(--sinb, #2ECC71);
  color: #fff;
}
.btn-sinb:hover:not(:disabled) {
  background: var(--sinb-accent, #15803D);
  border-color: var(--sinb-accent, #15803D);
  color: #fff;
}

/* Botón de acceso al Repositorio Nacional (identidad teal #16A085/#0D9488). */
.btn-repo {
  background: var(--repo, #16A085);
  border-color: var(--repo, #16A085);
  color: #fff;
}
.btn-repo:hover:not(:disabled) {
  background: var(--repo-dark, #134E4A);
  border-color: var(--repo-dark, #134E4A);
  color: #fff;
}

/* Botón del dashboard OND (sin autenticación): identidad ámbar "afectaciones",
   la línea gráfica de reportes del Viceministerio (naranja tenue). Público:
   nunca cambia de texto según sesión. */
.btn-ond {
  background: #D97706;
  border-color: #D97706;
  color: #fff;
}
.btn-ond:hover:not(:disabled) {
  background: #B45309;
  border-color: #B45309;
  color: #fff;
}

* { box-sizing: border-box; }
.landing { font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; color: var(--secondary); min-height: 100vh; display: flex; flex-direction: column; }

.navbar { position: sticky; top: 0; z-index: 100; background: rgba(255,255,255,0.97); backdrop-filter: blur(12px); border-bottom: 1px solid var(--gray-200); }
.navbar-inner { max-width: 1100px; margin: 0 auto; padding: 0 24px; height: 64px; display: flex; align-items: center; justify-content: space-between; }
.brand { display: flex; align-items: center; gap: 10px; text-decoration: none; }
.brand-logo { width: 40px; height: 40px; object-fit: contain; }
.brand-text { display: flex; flex-direction: column; line-height: 1.25; }
.brand-institution { font-size: 9px; text-transform: uppercase; letter-spacing: 0.07em; color: var(--primary-light); font-weight: 700; }
.brand-name { font-size: 16px; font-weight: 800; color: var(--primary); }

.menu { display: flex; align-items: center; gap: 20px; }
.menu-link { font-size: 13px; font-weight: 500; color: var(--gray-600); text-decoration: none; }
.menu-link:hover { color: var(--primary); }
.dropdown { position: relative; }
.dropdown-toggle::after { content: " ▾"; font-size: 10px; }
.dropdown-menu { position: absolute; top: 100%; left: 0; min-width: 180px; background: white; border: 1px solid var(--gray-200); border-radius: 10px; box-shadow: 0 12px 32px rgba(0,0,0,0.12); padding: 8px; display: none; flex-direction: column; }
.dropdown:hover .dropdown-menu { display: flex; }
.dropdown-menu a { padding: 8px 12px; border-radius: 8px; font-size: 13px; color: var(--gray-600); text-decoration: none; }
.dropdown-menu a:hover { background: var(--primary-50); color: var(--primary); }
.burger { display: none; }

.mobile-menu { display: none; flex-direction: column; gap: 4px; padding: 8px 24px 16px; border-top: 1px solid var(--gray-200); background: white; }
.mobile-menu a { padding: 8px 0; font-size: 14px; color: var(--gray-700); text-decoration: none; }

.hero { background: var(--primary); color: white; padding: 64px 24px 100px; text-align: center; }
.hero-inner { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; }
.hero-logo { width: 96px; height: 96px; object-fit: contain; background: white; border-radius: 20px; padding: 12px; box-shadow: 0 16px 40px rgba(0,0,0,0.25); }
.hero h1 { font-size: 28px; font-weight: 800; line-height: 1.2; letter-spacing: -0.02em; }
.lead { font-size: 15px; color: var(--gray-300); line-height: 1.65; max-width: 700px; margin: 0; }
.lead strong { color: white; }
.hero-actions { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; margin-top: 8px; }

/* App m?vil CTA */
.app-cta {
  margin-top: 28px;
  width: min(980px, 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 22px;
  padding: 18px 22px;
  border-radius: 18px;
  background: linear-gradient(135deg, rgba(255,255,255,.16), rgba(255,255,255,.06));
  border: 1px solid rgba(255,255,255,.28);
  box-shadow: 0 10px 30px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.25);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  text-align: left;
}
.app-cta-left { min-width: 0; }
.app-cta-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: #fde68a;
  margin-bottom: 6px;
}
.app-cta-kicker::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 0 4px rgba(74,222,128,.18); }
.app-cta-title { font-size: 24px; font-weight: 800; color: #fff; line-height: 1.15; letter-spacing: -.01em; }
.app-cta-sub { margin: 6px 0 0; font-size: 13px; color: rgba(255,255,255,.82); max-width: 420px; line-height: 1.5; }
.app-cta-actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: flex-end; }
.app-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-radius: 12px;
  text-decoration: none;
  border: 1px solid transparent;
  transition: transform .14s, box-shadow .14s, background .14s;
  min-width: 160px;
}
.app-btn:hover { transform: translateY(-2px); }
.app-btn-ico { flex: none; }
.app-btn-txt { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.15; }
.app-btn-txt small { font-size: 10px; font-weight: 600; opacity: .9; }
.app-btn-txt strong { font-size: 14px; font-weight: 800; letter-spacing: .01em; }
.app-btn-play {
  background: #1a8f4a;
  color: #fff;
  border-color: #157a3f;
  box-shadow: 0 6px 18px rgba(26,143,74,.35);
}
.app-btn-play:hover { background: #157a3f; box-shadow: 0 8px 22px rgba(26,143,74,.42); }
.app-btn-apk {
  background: rgba(255,255,255,.14);
  color: #fff;
  border-color: rgba(255,255,255,.35);
}
.app-btn-apk:hover { background: rgba(255,255,255,.22); }
.app-btn-ios {
  background: #f8fafc;
  color: #0f172a;
  border-color: #e2e8f0;
  box-shadow: 0 4px 14px rgba(0,0,0,.12);
}
.app-btn-ios:hover { background: #fff; }
@media (max-width: 900px) {
  .app-cta { flex-direction: column; align-items: flex-start; text-align: left; }
  .app-cta-actions { justify-content: flex-start; width: 100%; }
  .app-btn { flex: 1 1 180px; }
}
@media (max-width: 520px) {
  .app-cta-title { font-size: 20px; }
  .app-btn { min-width: 100%; }
}
.hero .btn-primary { background: var(--white); color: var(--primary); box-shadow: 0 8px 24px rgba(0,0,0,0.25); }
.hero .btn-primary:hover { background: var(--primary-200); transform: translateY(-1px); }
.hero .btn-ghost { background: rgba(255,255,255,0.1); color: var(--white); border: 1px solid rgba(255,255,255,0.55); }
.hero .btn-ghost:hover { background: rgba(255,255,255,0.22); border-color: var(--white); }

.section { max-width: 1100px; margin: 0 auto; width: 100%; padding: 64px 24px; }
.section-head { margin-bottom: 32px; }
.label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--primary-light); }
.section h2 { font-size: 26px; font-weight: 800; color: var(--primary-dark); margin-top: 6px; }
.section-head p { font-size: 13px; color: var(--gray-500); margin-top: 6px; }

.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
.card { background: white; border: 1px solid var(--gray-200); border-radius: 14px; padding: 22px; }
.card-head { display: flex; align-items: center; gap: 12px; }
.icon { width: 44px; height: 44px; border-radius: 12px; background: var(--primary-50); color: var(--primary-light); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.card h3 { font-size: 19px; font-weight: 800; color: var(--primary-dark); }
.tag { font-size: 11px; font-weight: 600; color: var(--gray-400); margin-top: 2px; }
.desc { font-size: 13px; color: var(--gray-600); line-height: 1.55; margin-top: 10px; }
details { margin-top: 12px; }
summary { cursor: pointer; font-size: 13px; font-weight: 700; color: var(--primary-light); }
.full { font-size: 13px; color: var(--gray-600); line-height: 1.6; margin-top: 10px; }
.links { list-style: none; padding: 0; margin: 10px 0 0; display: flex; flex-direction: column; gap: 6px; }
.links a { font-size: 13px; font-weight: 600; color: var(--primary-light); text-decoration: none; }
.links a:hover { color: var(--primary); }
.card-action-link { display: inline-block; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--gray-100); font-size: 13px; font-weight: 700; color: #6366f1; text-decoration: none; }
.card-action-link:hover { color: #4f46e5; }

.footer { background: var(--primary-dark); color: var(--gray-400); margin-top: auto; padding: 32px 24px 18px; }
.footer-inner { max-width: 1100px; margin: 0 auto; }
.footer-grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr 1fr; gap: 20px; padding-bottom: 18px; }
.footer-brand { display: flex; align-items: center; gap: 14px; }
.footer-logo-box { width: 72px; height: 72px; flex-shrink: 0; background: #fff; border: 3px solid #fff; border-radius: 12px; box-shadow: 0 6px 18px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; }
.footer-videci { width: 100%; height: 100%; object-fit: contain; }
.footer p { font-size: 12px; line-height: 1.5; }
.footer h4 { font-size: 11px; font-weight: 700; color: white; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 8px; }
.footer a { display: block; font-size: 12px; color: var(--gray-400); text-decoration: none; margin-bottom: 5px; }
.footer a:hover { color: var(--primary-light); }
.footer strong { color: var(--primary-200); }
.footer-bottom { border-top: 1px solid var(--secondary); padding-top: 14px; font-size: 11px; text-align: center; }

/* Con los 4 accesos (EDAN-RIDA, SIN-B, Repositorio y OND) el navbar ya no
   cabe a 900 px: colapsar al menú móvil un poco antes. */
@media (max-width: 980px) {
  .menu { display: none; }
  .burger { display: flex; }
  .mobile-menu { display: flex; }
}

@media (max-width: 640px) {
  .menu { display: none; }
  .burger { display: flex; }
  .mobile-menu { display: flex; }
  .hero h1 { font-size: 22px; }
  .footer-grid { grid-template-columns: 1fr; }
}
</style>