<template>
  <section v-if="cifras.length" id="cifras" ref="raiz" class="cifras" aria-label="SINAGER-SAT en cifras">
    <div class="cifras-card">
      <div v-for="c in cifras" :key="c.key" class="cifra">
        <span class="cifra-ico" :style="{ background: c.soft, color: c.color }" v-html="c.icon" aria-hidden="true"></span>
        <div class="cifra-txt">
          <strong class="cifra-num" :style="{ color: c.color }">{{ c.display }}</strong>
          <span class="cifra-lbl">{{ c.label }}</span>
          <span v-if="c.sub" class="cifra-sub">{{ c.sub }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { obtenerKpis, type PublicoKpis } from '../../api/publico'

interface Cifra {
  key: string
  label: string
  sub: string
  target: number
  display: string
  color: string
  soft: string
  icon: string
}

const cifras = ref<Cifra[]>([])
const raiz = ref<HTMLElement | null>(null)

const nf = (n: number) => Math.round(n).toLocaleString('es-BO')
const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null

/* Iconos SVG estáticos (mismo trazo que los del navbar/heroes del landing). */
const ICO = {
  personas: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>',
  edan: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
  mapa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  usuario: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  municipio: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>',
  censo: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
}

function armar(k: PublicoKpis): Cifra[] {
  const locales = num(k.edan_local_total)
  const conso = num(k.edan_consolidado_total)
  const totalEdan = locales != null || conso != null ? (locales ?? 0) + (conso ?? 0) : null

  const defs: Array<Omit<Cifra, 'display'> | false> = [
    num(k.edan_poblacion_afectada) != null && {
      key: 'poblacion', target: k.edan_poblacion_afectada!,
      label: 'Personas afectadas relevadas', sub: 'en formularios EDAN 2026',
      color: '#2563EB', soft: '#EFF6FF', icon: ICO.personas
    },
    totalEdan != null && {
      key: 'edan', target: totalEdan,
      label: 'Formularios EDAN', sub: `${nf(locales ?? 0)} locales · ${nf(conso ?? 0)} consolidados`,
      color: '#1A365D', soft: '#E8EDF7', icon: ICO.edan
    },
    num(k.usuarios_activos) != null && {
      key: 'usuarios', target: k.usuarios_activos!,
      label: 'Usuarios activos', sub: 'equipos VIDECI, UGR y municipales',
      color: '#15803D', soft: '#F0FDF4', icon: ICO.usuario
    },
    num(k.censo_poblacion) != null && {
      key: 'censo', target: k.censo_poblacion!,
      label: 'Población censada', sub: 'Censo 2024 — base territorial del sistema',
      color: '#D97706', soft: '#FFF7ED', icon: ICO.censo
    }
  ]
  return defs.filter(Boolean) as Cifra[]
}

/* ── Count-up suave (rAF), solo cuando la banda entra en viewport ── */
const reduced = typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

let rafId = 0
let animado = false

function animar() {
  if (animado) return
  animado = true
  const targets = cifras.value
  if (reduced) {
    targets.forEach((c) => { c.display = nf(c.target) })
    return
  }
  targets.forEach((c) => { c.display = '0' })
  const dur = 1200
  const t0 = performance.now()
  const paso = (t: number) => {
    const p = Math.min(1, (t - t0) / dur)
    const e = 1 - Math.pow(1 - p, 3) /* easeOutCubic */
    for (const c of targets) c.display = nf(c.target * e)
    if (p < 1) rafId = requestAnimationFrame(paso)
  }
  rafId = requestAnimationFrame(paso)
}

let io: IntersectionObserver | null = null

onMounted(async () => {
  let k: PublicoKpis
  try {
    k = await obtenerKpis()
  } catch {
    return /* API caída u offline: el landing sigue igual, sin banda rota */
  }
  const lista = armar(k)
  if (!lista.length) return
  cifras.value = lista.map((c) => ({ ...c, display: reduced ? nf(c.target) : '0' }))

  if (reduced) { animado = true; return }
  if (!raiz.value) { animar(); return }
  io = new IntersectionObserver((entradas) => {
    if (entradas.some((x) => x.isIntersecting)) {
      animar()
      io?.disconnect()
      io = null
    }
  }, { threshold: 0.35 })
  io.observe(raiz.value)
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  io?.disconnect()
})
</script>

<style scoped>
/* Banda que flota sobre el borde inferior del hero (impacto sin tocar el hero). */
.cifras {
  position: relative;
  z-index: 5;
  max-width: 1100px;
  margin: -44px auto 0;
  padding: 0 24px;
  /* SIN content-visibility aquí: la contención de pintado recortaba la
     sombra de la tarjeta contra el borde inferior del contenedor. */
}
.cifras-card {
  background: #fff;
  border: 1px solid var(--gray-200, #E2E8F0);
  border-radius: 16px;
  box-shadow: 0 18px 44px rgba(26, 54, 93, 0.14);
  display: grid;
  /* SIEMPRE una fila horizontal de 6 en escritorio (antes auto-fit podía apilar). */
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.cifra {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 18px 16px;
  min-width: 0;
}
.cifra + .cifra { border-left: 1px solid var(--gray-100, #F1F5F9); }
.cifra-ico {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.cifra-ico :deep(svg) { display: block; }
.cifra-txt { display: flex; flex-direction: column; min-width: 0; }
.cifra-num { font-size: 21px; font-weight: 800; line-height: 1.15; letter-spacing: -0.01em; font-variant-numeric: tabular-nums; }
.cifra-lbl { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--gray-600, #475569); margin-top: 1px; }
.cifra-sub { font-size: 10.5px; color: var(--gray-400, #94A3B8); margin-top: 2px; line-height: 1.3; }

@media (max-width: 900px) {
  .cifras { margin-top: -30px; }
  .cifras-card { grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); }
}
@media (max-width: 560px) {
  .cifras-card { grid-template-columns: 1fr 1fr; }
  .cifra { padding: 12px 10px; }
  .cifra + .cifra { border-left: none; }
  .cifra:nth-child(even) { border-left: 1px solid var(--gray-100, #F1F5F9); }
  .cifra-num { font-size: 17px; }
}
</style>
