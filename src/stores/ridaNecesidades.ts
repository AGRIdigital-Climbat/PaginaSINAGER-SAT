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

/**
 * Mensaje legible para el usuario. Los 422 de FastAPI traen `detail` como
 * **lista** de errores de validación (`{type, loc, msg, input}`); se aplana a
 * "el backend exige campos que el formulario ya no envía" cuando aplica.
 */
function errMsg(e: any): string {
  const detail = e.response?.data?.detail
  if (Array.isArray(detail)) {
    const faltantes = detail
      .filter((d: any) => d?.type === 'missing')
      .map((d: any) => (d.loc ?? []).filter((p: any) => p !== 'body').join('.'))
      .filter(Boolean)
    if (faltantes.length) {
      return `El backend rechazó la solicitud: exige ${faltantes.join(', ')} en el cuerpo, campos que este formulario ya no envía.`
    }
    const campos = detail
      .map((d: any) => `${(d.loc ?? []).filter((p: any) => p !== 'body').join('.') || 'cuerpo'}: ${d?.msg ?? 'inválido'}`)
      .join(' · ')
    return `El backend rechazó la solicitud: ${campos || 'datos inválidos'}.`
  }
  return (
    detail ||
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
    // Identidad dual (v2.68): `uuid_necesidad` es la clave de sync y se genera
    // UNA sola vez con el alta (nunca en un reintento); `id_necesidad_off`
    // sigue siendo el código visible que muestra la UI.
    const uuidNecesidad = resolverIdOffline(payload.uuidNecesidad)
    const idNecesidadOff = resolverIdOffline(payload.idNecesidadOff)
    try {
      const creada = await ridaNecesidadesService.crearParaFamilia(idFamilia, {
        ...payload,
        uuidNecesidad,
        idNecesidadOff
      })
      creada.uuidNecesidad = creada.uuidNecesidad ?? uuidNecesidad
      creada.idNecesidadOff = creada.idNecesidadOff ?? idNecesidadOff
      necesidades.value = [...necesidades.value, creada]
      return creada
    } catch (e) {
      error.value = errMsg(e)
      return null
    }
  }

  async function actualizarNecesidad(idNecesidad: number, payload: NecesidadUpdate): Promise<Necesidad | null> {
    // La identidad (`uuid_necesidad` e `id_necesidad_off`) es estable: se crea
    // una vez en el alta y NUNCA se envía en una edición.
    const { uuidNecesidad: _un, idNecesidadOff: _of, ...datos } = payload as NecesidadUpdate & {
      uuidNecesidad?: string | null
      idNecesidadOff?: string | null
    }
    const anterior = necesidades.value.find((n) => n.idNecesidad === idNecesidad)
    try {
      const actualizada = await ridaNecesidadesService.actualizar(idNecesidad, datos)
      actualizada.uuidNecesidad = actualizada.uuidNecesidad ?? anterior?.uuidNecesidad ?? null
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
