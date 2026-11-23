import { defineStore } from 'pinia'
import { ref } from 'vue'
import type {
  Departamento,
  Provincia,
  Municipio,
  TipoEvento,
  Estado,
  Rol,
  TipoLocalidad,
  CultivoCatalogo,
  PecuarioCatalogo,
  GrupoEtarioCatalogo,
  GrupoVulnerableCatalogo
} from '../types'
import { catalogosService } from '../api/catalogos'
import { mensajeError } from '../utils/solicitudes'
import { guardarCatalogo, leerCatalogo } from '../utils/catalogoCache'
import {
  GRUPOS_ETARIOS_RESPALDO,
  GRUPOS_VULNERABLES_RESPALDO,
  TIPOS_LOCALIDAD_RESPALDO
} from '../utils/catalogosRespaldo'

export const useCatalogosStore = defineStore('catalogos', () => {
  const departamentos = ref<Departamento[]>([])
  const provincias = ref<Provincia[]>([])
  const municipios = ref<Municipio[]>([])
  const tiposEvento = ref<TipoEvento[]>([])
  const tiposLocalidad = ref<TipoLocalidad[]>([])
  const cultivos = ref<CultivoCatalogo[]>([])
  const pecuario = ref<PecuarioCatalogo[]>([])
  const gruposEtarios = ref<GrupoEtarioCatalogo[]>([])
  const gruposVulnerables = ref<GrupoVulnerableCatalogo[]>([])
  const estados = ref<Estado[]>([])
  const roles = ref<Rol[]>([])

  const porNombre = (a: { nombre?: string }, b: { nombre?: string }) =>
    String(a.nombre ?? '').localeCompare(String(b.nombre ?? ''), 'es')

  const isLoadingDepartamentos = ref(false)
  const isLoadingProvincias = ref(false)
  const isLoadingMunicipios = ref(false)
  const isLoadingCatalogs = ref(false)

  /**
   * Fallas de catálogo VISIBLES. Antes cada `fetch*` hacía `catch { x.value = [] }`,
   * así que un 502 del backend (o un envoltorio de respuesta inesperado) se veía
   * exactamente igual que "el catálogo no tiene datos": select vacío y mudo.
   * Clave = nombre en el store; valor = mensaje legible para el usuario.
   */
  const fallas = ref<Record<string, string>>({})

  /**
   * De dónde salió cada catálogo: 'api' | 'cache' | 'respaldo' | 'vacio'.
   * La app Flutter tiene tres escalones reales (API → SQLite → `kTiposLocalidadId`,
   * edan_page01.dart:394-396); aquí el escalón intermedio es localStorage
   * porque en la web no hay SQLite.
   */
  const origen = ref<Record<string, string>>({})

  function setOrigen(clave: string, valor: 'api' | 'cache' | 'respaldo' | 'vacio') {
    if (origen.value[clave] !== valor) origen.value = { ...origen.value, [clave]: valor }
  }

  function marcarFalla(clave: string, e: any) {
    /*
     * `mensajeError` (utils/solicitudes) ya traduce 502/504, 413, 422 con
     * `detail[]` y errores de red. Se reutiliza en vez de inventar otro texto:
     * el usuario ve la causa REAL, no un select vacío.
     */
    const msg = mensajeError(e)
    fallas.value = { ...fallas.value, [clave]: msg }
    console.warn(`[catalogos] ${clave}:`, msg, e)
  }

  function limpiarFalla(clave: string) {
    if (!fallas.value[clave]) return
    const copia = { ...fallas.value }
    delete copia[clave]
    fallas.value = copia
  }

  /**
   * Cascada de catálogos, espejo de la app:
   *   API  →  caché (localStorage)  →  respaldo duro  →  vacío
   *
   * Diferencias con el comportamiento anterior (que dejaba el select mudo):
   *  - El éxito se persiste, así que la próxima caída del gateway no vacía la UI.
   *  - Si la API responde pero sin filas, también se prueba caché/respaldo
   *    (en `edan_page01.dart:394-396` el respaldo se usa justo cuando el
   *    catálogo viene vacío).
   *  - La falla se registra SIEMPRE que la red falló, aunque haya datos: la UI
   *    puede avisar "mostrando caché" y ofrecer Reintentar.
   */
  async function cargar<T>(
    clave: string,
    destino: { value: T[] },
    obtener: () => Promise<T[]>,
    respaldo?: T[],
    /**
     * `sinCache` para listas que dependen de un filtro (provincias por
     * departamento, municipios por provincia): guardarlas con una clave fija
     * haría que tras una caída aparezcan datos del filtro anterior.
     */
    sinCache = false
  ): Promise<void> {
    const leer = () => (sinCache ? null : leerCatalogo<T>(clave))
    const escribir = (items: T[]) => {
      if (!sinCache) guardarCatalogo(clave, items)
    }

    const usarRespaldo = () => {
      if (respaldo && respaldo.length) {
        destino.value = respaldo
        setOrigen(clave, 'respaldo')
        return true
      }
      return false
    }

    let redOkey = false
    try {
      const items = await obtener()
      redOkey = true
      if (items.length) {
        destino.value = items
        escribir(items)
        setOrigen(clave, 'api')
        return
      }
      // Respuesta válida pero vacía: caché y respaldo por detrás.
      const cache = leer()
      if (cache) {
        destino.value = cache
        setOrigen(clave, 'cache')
      } else if (!usarRespaldo()) {
        destino.value = []
        setOrigen(clave, 'vacio')
      }
    } catch (e: any) {
      marcarFalla(clave, e)
      const cache = leer()
      if (cache) {
        destino.value = cache
        setOrigen(clave, 'cache')
      } else if (!usarRespaldo()) {
        destino.value = []
        setOrigen(clave, 'vacio')
      }
    } finally {
      if (redOkey) limpiarFalla(clave)
    }
  }

  async function fetchDepartamentos() {
    isLoadingDepartamentos.value = true
    await cargar('departamentos', departamentos, async () =>
      [...(await catalogosService.getDepartamentos())].sort(porNombre)
    )
    isLoadingDepartamentos.value = false
  }

  async function fetchProvincias(idDepartamento: number) {
    isLoadingProvincias.value = true
    provincias.value = []
    municipios.value = []
    await cargar(
      'provincias',
      provincias,
      async () => [...(await catalogosService.getProvincias(idDepartamento))].sort(porNombre),
      undefined,
      true
    )
    isLoadingProvincias.value = false
  }

  async function fetchMunicipios(idProvincia: number, idDepartamento: number) {
    isLoadingMunicipios.value = true
    municipios.value = []
    await cargar(
      'municipios',
      municipios,
      async () => [...(await catalogosService.getMunicipios(idProvincia, idDepartamento))].sort(porNombre),
      undefined,
      true
    )
    isLoadingMunicipios.value = false
  }

  async function fetchCatalogs() {
    isLoadingCatalogs.value = true
    /*
     * Antes: `Promise.all` + `catch {}` VACÍO. Si un catálogo fallaba (p. ej. un
     * 502 del gateway) se descartaban los TRES y la UI quedaba vacía sin ningún
     * rastro. Ahora cada uno va por su cuenta con la cascada completa.
     * `tiposEvento` no tiene respaldo duro porque la app tampoco lo tiene
     * (`_buildTipoEvento` usa solo `rp.tiposEvento`); su salvavidas es la caché.
     */
    await Promise.all([
      cargar('tiposEvento', tiposEvento, async () =>
        [...(await catalogosService.getTiposEvento())].sort(porNombre)
      ),
      cargar('estados', estados, () => catalogosService.getEstados()),
      cargar('roles', roles, () => catalogosService.getRoles())
    ])
    isLoadingCatalogs.value = false
  }

  async function fetchRoles() {
    await cargar('roles', roles, () => catalogosService.getRoles())
  }

  async function fetchTiposLocalidad() {
    await cargar(
      'tiposLocalidad',
      tiposLocalidad,
      async () => [...(await catalogosService.getTiposLocalidad())].sort(porNombre),
      TIPOS_LOCALIDAD_RESPALDO
    )
  }

  async function fetchCultivos() {
    await cargar('cultivos', cultivos, async () =>
      [...(await catalogosService.getCultivos())].sort(porNombre)
    )
  }

  async function fetchPecuario() {
    await cargar('pecuario', pecuario, async () =>
      [...(await catalogosService.getPecuario())].sort(porNombre)
    )
  }

  async function fetchGruposEtarios() {
    await cargar(
      'gruposEtarios',
      gruposEtarios,
      async () => [...(await catalogosService.getGruposEtarios())].sort(porNombre),
      GRUPOS_ETARIOS_RESPALDO
    )
  }

  async function fetchGruposVulnerables() {
    await cargar(
      'gruposVulnerables',
      gruposVulnerables,
      async () => [...(await catalogosService.getGruposVulnerables())].sort(porNombre),
      GRUPOS_VULNERABLES_RESPALDO
    )
  }

  /**
   * Reintento explícito de un catálogo. Los fetch* ya limpian su falla al
   * tener éxito, así que basta con volver a llamarlos. Solo catálogo SIN
   * argumentos: `provincias`/`municipios` dependen de un id y los recarga su
   * propio filtro (historial/mapa), no el wizard.
   */
  async function reintentar(clave: string) {
    const mapa: Record<string, () => Promise<void>> = {
      departamentos: fetchDepartamentos,
      tiposEvento: fetchCatalogs,
      estados: fetchCatalogs,
      roles: fetchRoles,
      tiposLocalidad: fetchTiposLocalidad,
      cultivos: fetchCultivos,
      pecuario: fetchPecuario,
      gruposEtarios: fetchGruposEtarios,
      gruposVulnerables: fetchGruposVulnerables
    }
    const fn = mapa[clave]
    if (fn) await fn()
  }

  function getEstadoNombre(id: number): string {
    return estados.value.find(e => e.id_estado === id)?.nombre || 'Desconocido'
  }

  function getTipoEventoNombre(id: number): string {
    return tiposEvento.value.find(t => t.id_tipo_evento === id)?.nombre || 'Desconocido'
  }

  return {
    departamentos, provincias, municipios, tiposEvento, tiposLocalidad,
    cultivos, pecuario, gruposEtarios, gruposVulnerables,
    estados, roles,
    isLoadingDepartamentos, isLoadingProvincias, isLoadingMunicipios, isLoadingCatalogs,
    fallas, origen,
    fetchDepartamentos, fetchProvincias, fetchMunicipios, fetchCatalogs, fetchRoles,
    fetchTiposLocalidad, fetchCultivos, fetchPecuario, fetchGruposEtarios, fetchGruposVulnerables,
    reintentar,
    getEstadoNombre, getTipoEventoNombre
  }
})
