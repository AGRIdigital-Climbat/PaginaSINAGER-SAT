import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import './landing-metricas.css'

/* ═══════════════════════════════════════════════════════════════
   Núcleo compartido por las secciones de métricas del landing:
   · ECharts se importa UNA sola vez para todas las secciones, y
     solo cuando la primera de ellas entra en el viewport.
   · Cada sección declara sus contenedores; `mk` crea instancias
     que se redimensionan y destruyen con la vista.
   ═══════════════════════════════════════════════════════════════ */

export const nf = (n: number) => Math.round(n).toLocaleString('es-BO')

export const MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export const reduced =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

let echarts: any = null

/** Solo carga Bar/Pie/Línea + Grid/Tooltip/Legend (mínimos módulos necesarios). */
export async function ensureEcharts(): Promise<void> {
  if (echarts) return
  const core = await import('echarts/core')
  const { BarChart, PieChart, LineChart } = await import('echarts/charts')
  const { GridComponent, TooltipComponent, LegendComponent } = await import('echarts/components')
  const { CanvasRenderer } = await import('echarts/renderers')
  core.use([BarChart, PieChart, LineChart, GridComponent, TooltipComponent, LegendComponent, CanvasRenderer])
  echarts = core
}

export const baseGrid = { left: 8, right: 12, top: 30, bottom: 4, containLabel: true }

export const eixoClaro = {
  axisLine: { lineStyle: { color: '#CBD5E1' } },
  axisTick: { show: false },
  axisLabel: { color: '#64748B', fontSize: 11 },
  splitLine: { lineStyle: { color: '#EEF2F7' } }
}

export const tipComun = {
  backgroundColor: '#fff',
  borderColor: '#E2E8F0',
  textStyle: { color: '#1A365D', fontSize: 12 },
  extraCssText: 'box-shadow:0 8px 24px rgba(15,23,42,.12);border-radius:10px;'
}

/** Paleta institucional: respeta global.css y las identidades de módulo del landing. */
export const PAL = {
  azul: '#2563EB',   // EDAN (mismo azul que los badges EDAN del repositorio)
  navy: '#1A365D',   // primario del landing
  teal: '#16A085',   // Repositorio Nacional (btn-repo)
  tealOsc: '#0D9488',
  violeta: '#6D28D9',// RIDA / MotorIA
  ambar: '#D97706',  // Censo
  verde: '#15803D',
  rojo: '#DC2626',
  gris: '#94A3B8'
}

/**
 * Ciclo de vida de una sección de métricas: carga perezosa al entrar en
 * viewport (160 px de margen para adelantarse al scroll) + resize + limpieza.
 */
export function usarSeccionMetricas(
  raiz: Ref<HTMLElement | null>,
  cargar: () => Promise<void>
) {
  const charts: any[] = []
  let io: IntersectionObserver | null = null
  let ro: ResizeObserver | null = null
  let started = false

  function mk(el: HTMLElement | null, option: any) {
    if (!el || !echarts) return
    /* Animación suave estilo dashboard: duración larga + desaceleración fuerte
       (quinticOut, sin rebote), cada elemento entra escalonado. Evita el
       "de golpe" del cubicInOut por defecto de ECharts. */
    const opt: any = {
      animation: !reduced,
      animationDuration: 1700,
      animationEasing: 'quinticOut',
      animationDurationUpdate: 600,
      animationEasingUpdate: 'cubicOut',
      ...option
    }
    if (!reduced && Array.isArray(opt.series)) {
      opt.series.forEach((s: any, si: number) => {
        if (s && s.animationDelay == null) {
          /* Las barras suben una tras otra, despacio (80 ms de por medio). */
          s.animationDelay = (idx: number) => 150 + si * 120 + idx * 80
        }
      })
    }
    const inst = echarts.init(el)
    inst.setOption(opt)
    charts.push(inst)
    ro?.observe(el)
  }

  onMounted(() => {
    ro = new ResizeObserver(() => { for (const c of charts) c.resize() })
    const lanzar = () => {
      if (started) return
      started = true
      /* Efecto visible de "subida" para toda la sección al entrar en viewport:
         las tarjetas aparecen escalonadas, y justo entonces se montan las
         gráficas con su animación de crecimiento. */
      raiz.value?.classList.add('in-view')
      cargar().catch(() => { /* la sección simplemente no pinta */ })
    }
    if (!raiz.value) { lanzar(); return }
    /* Con umbral 20 % la animación se dispara cuando la sección ya se ve,
       no antes (con los viejos 160 px de margen el usuario se la perdía). */
    io = new IntersectionObserver((entradas) => {
      if (entradas.some((x) => x.isIntersecting)) {
        lanzar()
        io?.disconnect()
        io = null
      }
    }, { threshold: 0.2, rootMargin: '40px' })
    io.observe(raiz.value)
  })

  onBeforeUnmount(() => {
    io?.disconnect()
    ro?.disconnect()
    for (const c of charts) c.dispose()
    charts.length = 0
  })

  return { mk }
}
