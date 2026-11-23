import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ridaService } from '../api/rida'
import { mergeScopeParams } from '../utils/scope'
import { resolverIdOffline } from '../utils/offlineId'
import {
  ALBERGUES_PROVISIONAL,
  DISCAPACIDADES_PROVISIONAL,
  PARENTESCOS_PROVISIONAL
} from '../utils/rida'
import type {
  Familia,
  FamiliaCreate,
  FormularioRida,
  FormularioRidaCreate,
  Integrante,
  IntegranteCreate,
  RidaCatalogoItem,
  RidaFormulariosFiltro,
  UbicacionFamilia,
  UbicacionFamiliaCreate
} from '../types/rida'

function errMsg(e: any): string {
  const status = e.response?.status
  const raw = e.response?.data?.detail ?? e.response?.data?.message ?? ''
  const texto = typeof raw === 'string' ? raw : JSON.stringify(raw ?? '')

  /*
   * Regla de negocio del backend (§3.1 del contrato): el índice
   * `idx_integrante_unico_persona` devuelve 400 cuando es la MISMA persona
   * (tipo+núm. doc, nombre, apellido y fecha de nacimiento) aunque el
   * `uuid_integrante` sea distinto. Es distinto de un fallo de sync: un
   * reintento con el MISMO uuid es idempotente y no duplica.
   */
  if (status === 400 && /persona|unic|duplic|ya\s+(existe|esta|está)|idx_integrante/i.test(texto)) {
    return 'Esa persona ya está empadronada con el mismo documento, nombre y fecha de nacimiento. Edita el registro existente o revisa los datos.'
  }

  // 422 de FastAPI: `detail` es una lista de errores de validación {loc, msg}.
  if (Array.isArray(raw)) {
    const campos = raw
      .map((d: any) => `${(d?.loc ?? []).filter((p: any) => p !== 'body').join('.') || 'cuerpo'}: ${d?.msg ?? 'inválido'}`)
      .join(' · ')
    return campos ? `Datos rechazados: ${campos}.` : 'Datos inválidos.'
  }

  if (typeof raw === 'string' && raw.trim()) return raw
  if (e.code === 'ERR_NETWORK' || e.message?.includes('Network Error')) {
    return 'Sin conexión al servidor. Verifica tu red.'
  }
  return e.message || 'Ocurrió un error'
}

export const useRidaStore = defineStore('rida', () => {
  const formularios = ref<FormularioRida[]>([])
  const formularioActivo = ref<FormularioRida | null>(null)
  const familiaActiva = ref<Familia | null>(null)

  const loading = ref(false)
  const guardando = ref(false)
  const error = ref('')
  const mensaje = ref('')
  const mensajeTipo = ref<'ok' | 'error'>('ok')

  const parentescos = ref<RidaCatalogoItem[]>([...PARENTESCOS_PROVISIONAL])
  const discapacidades = ref<RidaCatalogoItem[]>([...DISCAPACIDADES_PROVISIONAL])
  const albergues = ref<RidaCatalogoItem[]>([...ALBERGUES_PROVISIONAL])
  const estadosFormulario = ref<RidaCatalogoItem[]>([])
  const catalogosCargados = ref(false)

  const familias = computed<Familia[]>(() => formularioActivo.value?.familias ?? [])
  const integrantes = computed<Integrante[]>(() => familiaActiva.value?.integrantes ?? [])
  const ubicaciones = computed<UbicacionFamilia[]>(() => familiaActiva.value?.ubicaciones ?? [])

  function notificar(texto: string, tipo: 'ok' | 'error' = 'ok') {
    mensaje.value = texto
    mensajeTipo.value = tipo
    setTimeout(() => {
      if (mensaje.value === texto) mensaje.value = ''
    }, 4000)
  }

  function parentescoNombre(id: number | null): string {
    if (!id) return '—'
    return parentescos.value.find((p) => p.id === id)?.nombre || `#${id}`
  }

  function discapacidadNombre(id: number | null): string {
    if (!id) return '—'
    return discapacidades.value.find((p) => p.id === id)?.nombre || `#${id}`
  }

  function albergueNombre(id: number | null): string {
    if (!id) return '—'
    return albergues.value.find((p) => p.id === id)?.nombre || `#${id}`
  }

  async function cargarCatalogos(): Promise<void> {
    if (catalogosCargados.value) return
    const [par, dis, alb, est] = await Promise.allSettled([
      ridaService.catalogoParentesco(),
      ridaService.catalogoTipoDiscapacidad(),
      ridaService.catalogoTipoAlbergue(),
      ridaService.catalogoEstadoFormulario()
    ])
    if (par.status === 'fulfilled' && par.value.length) parentescos.value = par.value
    if (dis.status === 'fulfilled' && dis.value.length) discapacidades.value = dis.value
    if (alb.status === 'fulfilled' && alb.value.length) albergues.value = alb.value
    if (est.status === 'fulfilled' && est.value.length) estadosFormulario.value = est.value
    catalogosCargados.value = true
  }

  /* ═══════ Formularios ═══════ */
  async function cargarFormularios(filtros: RidaFormulariosFiltro = {}): Promise<void> {
    loading.value = true
    error.value = ''
    try {
      formularios.value = await ridaService.listarFormularios(mergeScopeParams(filtros))
    } catch (e: any) {
      error.value = errMsg(e)
      formularios.value = []
    } finally {
      loading.value = false
    }
  }

  async function cargarMisFormularios(filtros: RidaFormulariosFiltro = {}): Promise<void> {
    loading.value = true
    error.value = ''
    try {
      formularios.value = await ridaService.misFormularios(mergeScopeParams(filtros))
    } catch (e: any) {
      error.value = errMsg(e)
      formularios.value = []
    } finally {
      loading.value = false
    }
  }

  async function crearFormulario(payload: FormularioRidaCreate): Promise<FormularioRida | null> {
    guardando.value = true
    try {
      const creado = await ridaService.crearFormulario(payload)
      formularioActivo.value = creado
      notificar('Formulario RIDA creado correctamente')
      return creado
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return null
    } finally {
      guardando.value = false
    }
  }

  async function abrirFormulario(idFormulario: number): Promise<FormularioRida | null> {
    loading.value = true
    error.value = ''
    try {
      formularioActivo.value = await ridaService.obtenerFormulario(idFormulario)
      return formularioActivo.value
    } catch (e: any) {
      error.value = errMsg(e)
      return null
    } finally {
      loading.value = false
    }
  }

  function cerrarFormulario() {
    formularioActivo.value = null
    familiaActiva.value = null
  }

  /* ═══════ Familias ═══════ */
  async function crearFamilia(idFormulario: number, payload: FamiliaCreate): Promise<Familia | null> {
    guardando.value = true
    // Identidad dual (v2.68): `uuid_familia` es la clave de sync y se genera
    // UNA sola vez con el alta (nunca en un reintento); `id_familia_off` sigue
    // siendo el código visible que muestra la UI.
    const uuidFamilia = resolverIdOffline(payload.uuidFamilia)
    const idFamiliaOff = resolverIdOffline(payload.idFamiliaOff)
    try {
      const creada = await ridaService.crearFamilia(idFormulario, {
        ...payload,
        uuidFamilia,
        idFamiliaOff
      })
      creada.uuidFamilia = creada.uuidFamilia ?? uuidFamilia
      creada.idFamiliaOff = creada.idFamiliaOff ?? idFamiliaOff
      if (formularioActivo.value) {
        formularioActivo.value.familias = [...formularioActivo.value.familias, creada]
      }
      notificar('Familia registrada correctamente')
      return creada
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return null
    } finally {
      guardando.value = false
    }
  }

  async function abrirFamilia(idFamilia: number): Promise<Familia | null> {
    loading.value = true
    error.value = ''
    try {
      familiaActiva.value = await ridaService.obtenerFamilia(idFamilia)
      return familiaActiva.value
    } catch (e: any) {
      error.value = errMsg(e)
      return null
    } finally {
      loading.value = false
    }
  }

  function cerrarFamilia() {
    familiaActiva.value = null
  }

  async function eliminarFamilia(idFamilia: number): Promise<boolean> {
    try {
      await ridaService.eliminarFamilia(idFamilia)
      if (formularioActivo.value) {
        formularioActivo.value.familias = formularioActivo.value.familias.filter(
          (f) => f.idFamilia !== idFamilia
        )
      }
      notificar('Familia eliminada')
      return true
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return false
    }
  }

  /* ═══════ Integrantes ═══════ */
  async function crearIntegrante(idFamilia: number, payload: IntegranteCreate): Promise<Integrante | null> {
    guardando.value = true
    // Identidad dual (v2.68): uuid de sync generado una sola vez + código
    // visible `*_off` para la UI. El backend puede rechazar igual con 400 si
    // es la MISMA persona ya empadronada (idx_integrante_unico_persona).
    const uuidIntegrante = resolverIdOffline(payload.uuidIntegrante)
    const idIntegranteOff = resolverIdOffline(payload.idIntegranteOff)
    try {
      const creado = await ridaService.crearIntegrante(idFamilia, {
        ...payload,
        uuidIntegrante,
        idIntegranteOff
      })
      creado.uuidIntegrante = creado.uuidIntegrante ?? uuidIntegrante
      creado.idIntegranteOff = creado.idIntegranteOff ?? idIntegranteOff
      if (familiaActiva.value && familiaActiva.value.idFamilia === idFamilia) {
        familiaActiva.value.integrantes = [...familiaActiva.value.integrantes, creado]
      }
      notificar('Integrante registrado')
      return creado
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return null
    } finally {
      guardando.value = false
    }
  }

  async function actualizarIntegrante(
    idIntegrante: number,
    payload: Partial<IntegranteCreate>
  ): Promise<Integrante | null> {
    guardando.value = true
    // La identidad (`uuid_integrante` e `id_integrante_off`) es estable: se
    // crea una vez en el alta y NUNCA se envía en una edición.
    const { uuidIntegrante: _ui, idIntegranteOff: _of, ...datos } = payload
    const anterior = familiaActiva.value?.integrantes.find((i) => i.idIntegrante === idIntegrante)
    try {
      const actualizado = await ridaService.actualizarIntegrante(idIntegrante, datos)
      actualizado.uuidIntegrante = actualizado.uuidIntegrante ?? anterior?.uuidIntegrante ?? null
      actualizado.idIntegranteOff = actualizado.idIntegranteOff ?? anterior?.idIntegranteOff ?? null
      if (familiaActiva.value) {
        familiaActiva.value.integrantes = familiaActiva.value.integrantes.map((i) =>
          i.idIntegrante === idIntegrante ? actualizado : i
        )
      }
      notificar('Integrante actualizado')
      return actualizado
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return null
    } finally {
      guardando.value = false
    }
  }

  async function eliminarIntegrante(idIntegrante: number): Promise<boolean> {
    try {
      await ridaService.eliminarIntegrante(idIntegrante)
      if (familiaActiva.value) {
        familiaActiva.value.integrantes = familiaActiva.value.integrantes.filter(
          (i) => i.idIntegrante !== idIntegrante
        )
      }
      notificar('Integrante eliminado')
      return true
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return false
    }
  }

  /* ═══════ Ubicaciones ═══════ */
  async function crearUbicacion(idFamilia: number, payload: UbicacionFamiliaCreate): Promise<UbicacionFamilia | null> {
    // Identidad dual (v2.68): uuid de sync generado una sola vez + `*_off`.
    const uuidUbicacion = resolverIdOffline(payload.uuidUbicacion)
    const idUbicacionOff = resolverIdOffline(payload.idUbicacionOff)
    try {
      const creada = await ridaService.crearUbicacion(idFamilia, {
        ...payload,
        uuidUbicacion,
        idUbicacionOff
      })
      creada.uuidUbicacion = creada.uuidUbicacion ?? uuidUbicacion
      creada.idUbicacionOff = creada.idUbicacionOff ?? idUbicacionOff
      if (familiaActiva.value && familiaActiva.value.idFamilia === idFamilia) {
        familiaActiva.value.ubicaciones = [...familiaActiva.value.ubicaciones, creada]
      }
      notificar('Ubicación agregada')
      return creada
    } catch (e: any) {
      notificar(errMsg(e), 'error')
      return null
    }
  }

  return {
    formularios,
    formularioActivo,
    familiaActiva,
    loading,
    guardando,
    error,
    mensaje,
    mensajeTipo,
    parentescos,
    discapacidades,
    albergues,
    estadosFormulario,
    familias,
    integrantes,
    ubicaciones,
    parentescoNombre,
    discapacidadNombre,
    albergueNombre,
    notificar,
    cargarCatalogos,
    cargarFormularios,
    cargarMisFormularios,
    crearFormulario,
    abrirFormulario,
    cerrarFormulario,
    crearFamilia,
    abrirFamilia,
    cerrarFamilia,
    eliminarFamilia,
    crearIntegrante,
    actualizarIntegrante,
    eliminarIntegrante,
    crearUbicacion
  }
})
