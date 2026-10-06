<template>
  <div class="sinb-registro">
    <div class="reg-hero">
      <div class="reg-hero-texto">
        <p class="reg-hero-kicker">Levantamiento de información · SIN-B</p>
        <h1 class="reg-hero-titulo">¿Qué desea reportar?</h1>
        <p class="reg-hero-sub">
          Elija el tipo de registro antes de llenar el formulario. Cada opción abre su propio
          formulario con los campos que necesita.
        </p>
      </div>
    </div>

    <div class="reg-grid">
      <button
        v-for="(o, i) in OPCIONES"
        :key="o.to"
        type="button"
        class="reg-card"
        :style="{ '--c': o.color, '--c-osc': o.colorOsc, '--c-suave': o.suave, '--c-borde': o.borde }"
        @click="abrirModal(o.to)"
      >
        <div class="reg-top">
          <span class="reg-num">{{ i + 1 }}</span>
          <span class="reg-chip">{{ o.chip }}</span>
        </div>

        <div class="reg-cuerpo">
          <div class="reg-cabecera">
            <span class="reg-icono" v-html="o.icono"></span>
            <h2 class="reg-titulo">{{ o.titulo }}</h2>
          </div>
          <p class="reg-desc">{{ o.desc }}</p>

          <ul class="reg-campos">
            <li v-for="c in o.campos" :key="c">{{ c }}</li>
          </ul>

          <span class="reg-cta">
            Llenar formulario
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
          </span>
        </div>
      </button>
    </div>

    <div class="reg-nota">
      <span class="reg-nota-icono">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      </span>
      <p>
        <strong>¿Cuál elijo?</strong> — Reglas claras de temporalidad:<br />
        <em class="em-aviso">Aviso</em> = en horas, <strong>máximo 3 días (72 h)</strong>;
        <em class="em-corto">Pron. de corto plazo</em> = de días a <strong>semanas</strong>;
        <em class="em-largo">Pron. de largo plazo</em> = <strong>meses o temporadas</strong>
        (con escenarios y probabilidad).
      </p>
    </div>

    <!-- Los 3 modales de registro (uno por salida de pronóstico) -->
    <SinbAvisoModal :visible="modal === 'aviso'" @close="cerrarModal" />
    <SinbTemporalModal :visible="modal === 'temporal'" @close="cerrarModal" />
    <SinbEstacionalModal :visible="modal === 'estacional'" @close="cerrarModal" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSinbAuthStore } from '../stores/auth'
import { puedeEscribir } from '../utils/roles'
import SinbAvisoModal from '../components/modales/SinbAvisoModal.vue'
import SinbTemporalModal from '../components/modales/SinbTemporalModal.vue'
import SinbEstacionalModal from '../components/modales/SinbEstacionalModal.vue'

/* ═══ Selector de tipo de registro (spec v2 1.4.0, 03/10/2026): las 3 salidas
   de pronóstico. El registro de campo se hace con la EVIDENCIA FOTOGRÁFICA de los
   bioindicadores (sección Bioindicadores) y las recomendaciones se crean desde
   su propia sección, no desde aquí. ═══ */

const OPCIONES = [
  {
    titulo: 'Aviso (horas — máx. 3 días)',
    desc: 'Alerta inmediata para una comunidad: se emite en horas y vence a más tardar a los 3 días (1 a 72 horas).',
    campos: ['Comunidad y municipio', 'Mensaje del aviso', 'Vigencia en horas (1 a 72 = máx. 3 días)', 'Categoría de pronóstico'],
    to: '/sinb/pronostico/avisos',
    chip: 'Horas · máx. 3 días',
    color: '#EA580C',
    colorOsc: '#9A3412',
    suave: '#FFF7ED',
    borde: '#FED7AA',
    icono:
      '<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
  },
  {
    titulo: 'Pron. de corto plazo',
    desc: 'Lo que el observador espera que ocurra en los próximos días hasta varias semanas.',
    campos: ['Texto del observador (primero)', 'Categoría y campo', 'Vigencia desde / hasta (días a semanas)', 'Confianza (opcional)'],
    to: '/sinb/pronostico/temporales',
    chip: 'Días · semanas',
    color: '#0284C7',
    colorOsc: '#075985',
    suave: '#F0F9FF',
    borde: '#BAE6FD',
    icono:
      '<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M13 2L3 14h9l-1 8 10-12h-9l-1-8z"/></svg>'
  },
  {
    titulo: 'Pron. de largo plazo',
    desc: 'Pronóstico de meses o temporadas (estacional) con escenarios y su probabilidad.',
    campos: ['Cadena biocultural (4 niveles)', 'Periodo inicio / fin', 'Categorías con escenarios y %', 'Observadores (mínimo 1, §1.2)'],
    to: '/sinb/pronostico/estacionales',
    chip: 'Meses · temporada',
    color: '#4D7C0F',
    colorOsc: '#365314',
    suave: '#F7FEE7',
    borde: '#D9F99D',
    icono:
      '<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
  }
] as {
  titulo: string; desc: string; campos: string[]; to: string
  chip: string; color: string; colorOsc: string; suave: string; borde: string; icono: string
}[]

const router = useRouter()
const auth = useSinbAuthStore()

/** Modal abierto: 'aviso' | 'temporal' | 'estacional' | '' (las rutas /nuevo ya no existen). */
const modal = ref('')

function abrirModal(to: string) {
  if (to.includes('avisos')) modal.value = 'aviso'
  else if (to.includes('temporales')) modal.value = 'temporal'
  else if (to.includes('estacionales')) modal.value = 'estacional'
}

function cerrarModal() { modal.value = '' }

onMounted(() => {
  auth.asegurarCargado()
  if (!puedeEscribir(auth.idRol)) router.replace('/sinb/panel')
})
</script>

<style scoped>
.sinb-registro { display: flex; flex-direction: column; gap: 18px; }

/* ── Cabecera: fondo blanco con acento verde ── */
.reg-hero {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 22px;
  padding: 22px 24px; border-radius: 14px;
  background: var(--white, #fff); border: 1px solid var(--gray-200, #E5E7EB);
  box-shadow: 0 1px 6px rgba(15, 23, 42, .04);
}
.reg-hero-texto { max-width: 720px; }
.reg-hero-kicker {
  margin: 0; font-size: 11px; font-weight: 800; letter-spacing: .09em;
  text-transform: uppercase; color: var(--sinb-accent, #15803D);
}
.reg-hero-titulo { margin: 7px 0 8px; font-size: 24px; font-weight: 900; color: var(--gray-900, #111827); letter-spacing: -.01em; line-height: 1.25; }
.reg-hero-sub { margin: 0; font-size: 13.5px; line-height: 1.65; color: var(--gray-500, #6B7280); }

/* ── Rejilla de opciones ── */
.reg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(272px, 1fr)); gap: 18px; }

.reg-card {
  --c: #0284C7; --c-osc: #075985; --c-suave: #F0F9FF; --c-borde: #BAE6FD;
  position: relative; display: flex; flex-direction: column; overflow: hidden;
  background: var(--white, #fff); border: 1px solid var(--c-borde); border-radius: 18px;
  text-decoration: none; color: inherit;
  text-align: left; font-family: inherit; cursor: pointer; width: 100%;
  box-shadow: 0 4px 16px rgba(15, 23, 42, .07);
  transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
}
.reg-card:hover { transform: translateY(-5px); box-shadow: 0 18px 38px rgba(15, 23, 42, .15); border-color: var(--c); }

.reg-top {
  display: flex; align-items: center; justify-content: space-between;
  padding: 13px 16px; color: #fff;
  background: linear-gradient(115deg, var(--c), var(--c-osc));
}
.reg-num {
  width: 27px; height: 27px; border-radius: 9px;
  background: rgba(255, 255, 255, .22); border: 1px solid rgba(255, 255, 255, .38);
  display: grid; place-items: center; font-size: 13px; font-weight: 900;
}
.reg-chip {
  background: rgba(255, 255, 255, .20); border: 1px solid rgba(255, 255, 255, .40);
  padding: 4px 11px; border-radius: 999px;
  font-size: 11px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase;
}

.reg-cuerpo { display: flex; flex-direction: column; flex: 1; padding: 16px 18px 18px; }
.reg-cabecera { display: flex; align-items: center; gap: 12px; }
.reg-icono {
  flex: 0 0 auto; width: 46px; height: 46px; border-radius: 13px;
  display: grid; place-items: center;
  background: var(--c-suave); color: var(--c); border: 1px solid var(--c-borde);
}
.reg-titulo { margin: 0; font-size: 16.5px; font-weight: 900; color: var(--c-osc); line-height: 1.3; }
.reg-desc { margin: 10px 0 0; font-size: 13px; line-height: 1.55; color: var(--gray-500, #64748B); }

.reg-campos {
  list-style: none; margin: 14px 0 0; padding: 13px 0 0;
  border-top: 1px dashed var(--c-borde);
  display: flex; flex-direction: column; gap: 7px; flex: 1;
}
.reg-campos li {
  position: relative; padding-left: 23px;
  font-size: 12.5px; color: var(--gray-600, #475569); line-height: 1.45;
}
.reg-campos li::before {
  content: '✓'; position: absolute; left: 0; top: 1px;
  width: 15px; height: 15px; border-radius: 50%;
  background: var(--c-suave); border: 1px solid var(--c-borde);
  color: var(--c-osc); font-size: 9.5px; font-weight: 900; line-height: 13px; text-align: center;
}

.reg-cta {
  margin-top: 16px; padding: 11px 15px; border-radius: 13px;
  display: flex; align-items: center; justify-content: space-between;
  background: var(--c-suave); border: 1px solid var(--c-borde); color: var(--c-osc);
  font-size: 13.5px; font-weight: 900;
  transition: background .15s, color .15s, border-color .15s;
}
.reg-card:hover .reg-cta { background: var(--c); border-color: var(--c); color: #fff; }

/* ── Nota inferior: fondo claro ── */
.reg-nota {
  display: flex; align-items: flex-start; gap: 13px;
  padding: 15px 18px; border-radius: 14px;
  background: #F9FAFB; border: 1px solid var(--gray-200, #E5E7EB);
  border-left: 4px solid var(--sinb, #2ECC71);
}
.reg-nota p { margin: 0; font-size: 13.5px; line-height: 1.7; color: var(--gray-600, #4B5563); }
.reg-nota strong { color: var(--gray-900, #111827); }
.reg-nota-icono {
  flex: 0 0 auto; width: 30px; height: 30px; border-radius: 9px;
  display: grid; place-items: center;
  background: var(--sinb-50, #F0FDF4); border: 1px solid #BBF7D0; color: var(--sinb-accent, #15803D);
}
.reg-nota em { font-style: normal; font-weight: 800; }
.em-aviso { color: #9A3412; }
.em-corto { color: #075985; }
.em-largo { color: #365314; }

@media (max-width: 720px) {
  .reg-hero { flex-direction: column; padding: 18px; }
  .reg-hero-titulo { font-size: 21px; }
}
</style>