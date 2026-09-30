import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import { resolverIdOffline } from '../utils/offlineId'
import type {
  Necesidad,
  NecesidadCreate,
  NecesidadUpdate,
  RidaArticulo,
  RidaCategoriaAyuda
} from '../types/rida'

function errMsg(e: any): string {
  return (
    e.response?.data?.detail ||
    e.response?.data?.message ||
    (e.code === 'ERR_NETWORK' || e.message?.includes('Network Error')
      ? 'Sin conexión al servidor.'
      : e.message) ||
    'Ocurrió un error'
  )
}

export const useRidaNecesidadesStore = defineStore('ridaNecesidades', () => {
  const categorias = ref<RidaCategoriaAyuda[]>([])
  const articulos = ref<RidaArticulo[]>([])
  const necesidades = ref<Necesidad[]>([])
  const catalogosCargados = ref(false)
  const cargando = ref(false)
  const guardando = ref(false)
  const error = ref('')

  const categoriasActivas = computed(() => categorias.value.filter((c) => c.activo !== false))
  const articulosActivos = computed(() => articulos.value.filter((a) => a.activo !== false))

  function articulosDeCategoria(idCategoria: number | null): RidaArticulo[] {
    if (!idCategoria) return []
    return articulosActivos.value.filter((a) => a.idCategoriaAyuda === idCategoria)
  }

  function nombreCategoria(id: number | null): string {
    if (!id) return '—'
    return categorias.value.find((c) => c.idCategoriaAyuda === id)?.nombre || `#${id}`
  }

  async function cargarCatalogos(forzar = false): Promise<void> {
    if (catalogosCargados.value && !forzar) return
    try {
      const [cats, arts] = await Promise.all([
        ridaNecesidadesService.categorias(true),
        ridaNecesidadesService.articulos({ activo: true })
      ])
      categorias.value = cats
      articulos.value = arts
      catalogosCargados.value = true
    } catch (e: any) {
      error.value = errMsg(e)
    }
  }

  async function cargarNecesidadesFamilia(idFamilia: number): Promise<void> {
    cargando.value = true
    error.value = ''
    try {
      necesidades.value = await ridaNecesidadesService.listarPorFamilia(idFamilia)
    } catch (e: any) {
      error.value = errMsg(e)
      necesidades.value = []
    } finally {
      cargando.value = false
    }
  }

  async function crearNecesidad(idFamilia: number, payload: NecesidadCreate): Promise<Necesidad | null> {
    const idNecesidadOff = resolverIdOffline(payload.idNecesidadOff)
    try {
      const creada = await ridaNecesidadesService.crearParaFamilia(idFamilia, {
        ...payload,
        idNecesidadOff
      })
      creada.idNecesidadOff = creada.idNecesidadOff ?? idNecesidadOff
      necesidades.value = [...necesidades.value, creada]
      return creada
    } catch (e) {
      error.value = errMsg(e)
      return null
    }
  }

  async function actualizarNecesidad(idNecesidad: number, payload: NecesidadUpdate): Promise<Necesidad | null> {
    // NecesidadUpdate no incluye idNecesidadOff: en la edición nunca se envía,
    // el id offline del alta original se conserva.
    const anterior = necesidades.value.find((n) => n.idNecesidad === idNecesidad)
    try {
      const actualizada = await ridaNecesidadesService.actualizar(idNecesidad, payload)
      actualizada.idNecesidadOff = actualizada.idNecesidadOff ?? anterior?.idNecesidadOff ?? null
      necesidades.value = necesidades.value.map((n) =>
        n.idNecesidad === idNecesidad ? actualizada : n
      )
      return actualizada
    } catch (e) {
      error.value = errMsg(e)
      return null
    }
  }

  async function eliminarNecesidad(idNecesidad: number): Promise<boolean> {
    try {
      await ridaNecesidadesService.eliminar(idNecesidad)
      necesidades.value = necesidades.value.filter((n) => n.idNecesidad !== idNecesidad)
      return true
    } catch (e: any) {
      error.value = errMsg(e)
      return false
    }
  }

  function limpiar() {
    necesidades.value = []
    error.value = ''
  }

  return {
    categorias,
    articulos,
    necesidades,
    catalogosCargados,
    cargando,
    guardando,
    error,
    categoriasActivas,
    articulosActivos,
    articulosDeCategoria,
    nombreCategoria,
    cargarCatalogos,
    cargarNecesidadesFamilia,
    crearNecesidad,
    actualizarNecesidad,
    eliminarNecesidad,
    limpiar
  }
})
