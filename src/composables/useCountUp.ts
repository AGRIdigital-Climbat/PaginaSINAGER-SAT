import { ref, watch, type Ref } from 'vue'

/** Anima el conteo de un número cuando cambia la fuente. */
export function useCountUp(source: Ref<number>, duration = 650) {
  const display = ref(0)
  let raf = 0

  watch(
    source,
    (to) => {
      cancelAnimationFrame(raf)
      const from = display.value
      const start = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        display.value = Math.round(from + (to - from) * eased)
        if (t < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    },
    { immediate: true }
  )

  return display
}
