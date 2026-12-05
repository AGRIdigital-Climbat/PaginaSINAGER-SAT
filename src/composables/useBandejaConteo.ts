import { onMounted, onUnmounted, ref } from 'vue'
import { procesosService } from '../api/procesos'

/**
 * Conteo de NOVEDADES en la bandeja (solo "Mi bandeja").
 * Se considera "nuevo" un expediente pendiente cuya firma no fue vista antes
 * por este rol en este navegador (firma = id + último evento + categoría +
 * nivel + estado). No cuenta historial total.
 */
const conteo = ref(0)
const cargando = ref(false)
const firmasPendientes = ref<string[]>([])
let timer: ReturnType<typeof setInterval> | null = null
let consumidores = 0
let rolActual = 0

function storageKey(rol: number) {
  return `rida_bandeja_seen_v1_${rol}`
}

function leerVistas(rol: number): Set<string> {
  try {
    const raw = localStorage.getItem(storageKey(rol))
    const arr = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(arr) ? arr : [])
  } catch {
    return new Set()
  }
}

function guardarVistas(rol: number, firmas: string[]) {
  try {
    localStorage.setItem(storageKey(rol), JSON.stringify(firmas.slice(-600)))
  } catch {
    /* storage no disponible: el badge queda solo en memoria */
  }
}

export function firmaProceso(p: any): string {
  return [
    p?.idSolicitud ?? '',
    p?.fechaUltimoEvento ?? '',
    p?.categoria ?? '',
    p?.nivelActual ?? '',
    p?.estadoGlobal ?? ''
  ].join('|')
}

function recalcular(rol: number) {
  const vistas = leerVistas(rol)
  conteo.value = firmasPendientes.value.filter((f) => !vistas.has(f)).length
}

export async function actualizarBandejaConteo(rol?: number) {
  const rolNum = Number(rol ?? rolActual ?? 0)
  if (!rolNum) {
    conteo.value = 0
    firmasPendientes.value = []
    return
  }
  rolActual = rolNum
  cargando.value = true
  try {
    const r = await procesosService.listar({ vista: 'pendientes', todos: true })
    const filas = Array.isArray(r?.rows) ? r.rows : []
    firmasPendientes.value = filas.map(firmaProceso)
    recalcular(rolNum)
  } catch {
    /* silencioso: el badge no es crítico */
  } finally {
    cargando.value = false
  }
}

export function marcarBandejaVista(rol?: number, firmas?: string[]) {
  const rolNum = Number(rol ?? rolActual ?? 0)
  if (!rolNum) return
  rolActual = rolNum
  const actuales = firmas && firmas.length ? firmas : firmasPendientes.value
  const vistas = leerVistas(rolNum)
  for (const f of actuales) vistas.add(f)
  guardarVistas(rolNum, Array.from(vistas))
  recalcular(rolNum)
}

export function useBandejaConteo(rol?: () => number | null | undefined) {
  onMounted(() => {
    consumidores += 1
    const rolNum = Number(rol?.() ?? rolActual ?? 0)
    if (rolNum) rolActual = rolNum
    void actualizarBandejaConteo(rolActual || undefined)
    if (!timer) {
      timer = setInterval(() => {
        if (document.visibilityState === 'visible') void actualizarBandejaConteo(rolActual || undefined)
      }, 60000)
    }
  })

  onUnmounted(() => {
    consumidores = Math.max(0, consumidores - 1)
    if (consumidores === 0 && timer) {
      clearInterval(timer)
      timer = null
    }
  })

  return {
    conteo,
    cargando,
    actualizar: () => actualizarBandejaConteo((rol?.() ?? rolActual) || undefined),
    marcarVistas: (firmas?: string[]) => marcarBandejaVista((rol?.() ?? rolActual) || undefined, firmas)
  }
}