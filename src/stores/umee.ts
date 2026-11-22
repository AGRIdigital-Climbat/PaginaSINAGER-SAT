import { defineStore } from 'pinia'
import { ref } from 'vue'
import { umeeService } from '../api/umee'

export const useUmeeStore = defineStore('umee', () => {
  const expedientes = ref<any[]>([])
  const total = ref(0)
  const cargando = ref(false)
  const error = ref('')

  const expedienteActivo = ref<any | null>(null)
  const cargandoDetalle = ref(false)

  const checklist = ref<any[]>([])
  const comandos = ref<any[]>([])
  const requerimientos = ref<any[]>([])
  const solicitudesSalida = ref<any[]>([])
  const entregas = ref<any[]>([])

  async function listar(filtro: Record<string, any> = {}) {
    cargando.value = true
    error.value = ''
    try {
      const r = await umeeService.listar(filtro)
      expedientes.value = r.rows
      total.value = r.total
    } catch (e: any) {
      error.value = e?.message || 'No se pudieron cargar los expedientes UMEE.'
      expedientes.value = []
      total.value = 0
    } finally {
      cargando.value = false
    }
  }

  async function obtener(idSolicitud: number) {
    cargandoDetalle.value = true
    error.value = ''
    try {
      expedienteActivo.value = await umeeService.obtener(idSolicitud)
      await cargarChecklist(idSolicitud)
      await cargarComandos(idSolicitud)
      await cargarRequerimientos(idSolicitud)
      await cargarSolicitudesSalida(idSolicitud)
      await cargarEntregas(idSolicitud)
    } catch (e: any) {
      error.value = e?.message || 'No se pudo cargar el expediente UMEE.'
      expedienteActivo.value = null
    } finally {
      cargandoDetalle.value = false
    }
  }

  async function crear(payload: Record<string, any>) {
    return await umeeService.crear(payload)
  }

  async function cargarChecklist(idSolicitud: number) {
    try {
      checklist.value = await umeeService.checklist(idSolicitud)
    } catch {
      checklist.value = []
    }
  }

  async function cargarComandos(idSolicitud: number) {
    try {
      const r = await umeeService.comandos(idSolicitud, { todos: true })
      comandos.value = r.rows
    } catch {
      comandos.value = []
    }
  }

  async function cargarRequerimientos(idSolicitud: number) {
    try {
      const r = await umeeService.requerimientos(idSolicitud, { todos: true })
      requerimientos.value = r.rows
    } catch {
      requerimientos.value = []
    }
  }

  async function cargarSolicitudesSalida(idSolicitud: number) {
    try {
      const r = await umeeService.solicitudesSalida(idSolicitud, { todos: true })
      solicitudesSalida.value = r.rows
    } catch {
      solicitudesSalida.value = []
    }
  }

  async function cargarEntregas(idSolicitud: number) {
    try {
      const r = await umeeService.entregas(idSolicitud, { todos: true })
      entregas.value = r.rows
    } catch {
      entregas.value = []
    }
  }

  function limpiarDetalle() {
    expedienteActivo.value = null
    checklist.value = []
    comandos.value = []
    requerimientos.value = []
    solicitudesSalida.value = []
    entregas.value = []
  }

  return {
    expedientes,
    total,
    cargando,
    error,
    expedienteActivo,
    cargandoDetalle,
    checklist,
    comandos,
    requerimientos,
    solicitudesSalida,
    entregas,
    listar,
    obtener,
    crear,
    cargarChecklist,
    cargarComandos,
    cargarRequerimientos,
    cargarSolicitudesSalida,
    cargarEntregas,
    limpiarDetalle
  }
})