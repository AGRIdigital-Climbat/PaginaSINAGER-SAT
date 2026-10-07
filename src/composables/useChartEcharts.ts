import { ref, onMounted, onBeforeUnmount, type Ref, shallowRef } from 'vue'

type EChartsInstance = any

export function useChartEcharts(
  containerRef: Ref<HTMLElement | null>,
  optionGetter: () => any
) {
  const chart = shallowRef<EChartsInstance | null>(null)
  const isReady = ref(false)

  let resizeObserver: ResizeObserver | null = null

  async function initChart() {
    if (!containerRef.value) return
    const echarts = await import('echarts/core')
    const { BarChart } = await import('echarts/charts')
    const { PieChart, LineChart, HeatmapChart } = await import('echarts/charts')
    const {
      GridComponent,
      TooltipComponent,
      LegendComponent,
      TitleComponent,
      DataZoomComponent,
      VisualMapComponent
    } = await import('echarts/components')
    const { CanvasRenderer } = await import('echarts/renderers')

    echarts.use([
      BarChart, PieChart, LineChart, HeatmapChart,
      GridComponent, TooltipComponent, LegendComponent, TitleComponent, DataZoomComponent,
      VisualMapComponent, CanvasRenderer
    ])

    chart.value = echarts.init(containerRef.value, undefined, { renderer: 'canvas' })
    chart.value.setOption(optionGetter())
    isReady.value = true

    resizeObserver = new ResizeObserver(() => {
      chart.value?.resize()
    })
    resizeObserver.observe(containerRef.value)
  }

  function updateOption() {
    if (chart.value) {
      chart.value.setOption(optionGetter(), { notMerge: true })
    }
  }

  function dispose() {
    resizeObserver?.disconnect()
    resizeObserver = null
    chart.value?.dispose()
    chart.value = null
    isReady.value = false
  }

  onMounted(() => {
    initChart()
  })

  onBeforeUnmount(() => {
    dispose()
  })

  return { chart, isReady, updateOption, dispose }
}
