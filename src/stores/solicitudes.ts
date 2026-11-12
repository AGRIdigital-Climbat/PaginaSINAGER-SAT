import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { solicitudesService } from '../api/solicitudes'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import type { AccionSolicitud, SubirRequisitoPayload } from '../api/solicitudes'
import { useAuthStore } from './auth'
import type { Necesidad } from '../types/rida'
import type {
  AprobacionRequest,
  AprobacionSolicitud,
  CadenasAprobacion,
  NivelAprobacionSolicitud,
  Solicitud,
  SolicitudBitacora,
  SolicitudCreate,
  SolicitudDocumento,
  SolicitudEtapa,
  SolicitudModalidad,
  SolicitudRequisitoEstado,
  SolicitudUpdate
} from '../types/solicitud'
import type { ConsolidadoArticulo, ConsolidadoFiltro, ConsolidadoResumen, SolicitudesFiltro } from '../types/solicitud'
import { CADENA_POR_DEFECTO, mensajeError, normalizarCadena, setCatalogoNiveles, type CadenaAprobacion } from '../utils/solicitudes'

const PAGE_SIZE = 20

/** Tamaño máximo del lote de `EN_APROBACION` usado para contar el turno. */
const TURNO_MAX = 500

/** Resultado del lote de solicitudes en `EN_APROBACION` del alcance. */
export interface TurnoBatch {
  rows: Solicitud[]
  /** Total real de solicitudes en `EN_APROBACION` del alcance. */
  total: number
  /** El lote cubrió la totalidad de `rows`: apto para contar el turno. */
  completo: boolean
}

export const useSolicitudesStore = defineStore('solicitudes', () => {
  const auth = useAuthStore()

  /* â•â•â•â•â•â•â• Listado â•â•â•â•â•â•â• */
  const solicitudes = ref<Solicitud[]>([])
  const total = ref(0)
  const skip = ref(0)
  const cargando = ref(false)

  /* â•â•â•â•â•â•â• Detalle â•â•â•â•â•â•â• */
  const solicitud = ref<Solicitud | null>(null)
  const checklist = ref<SolicitudRequisitoEstado[]>([])
  const documentos = ref<SolicitudDocumento[]>([])
  const bitacora = ref<SolicitudBitacora[]>([])
  const detalleCargando = ref(false)
  const transicionando = ref(false)
  const subiendo = ref(false)

  /* ═ Catálogos ═ */
  const modalidades = ref<SolicitudModalidad[]>([])
  const etapas = ref<SolicitudEtapa[]>([])
  const catalogosCargados = ref(false)

  const error = ref('')
  const mensaje = ref('')
  const mensajeTipo = ref<'ok' | 'error'>('ok')

  function avisar(texto: string, tipo: 'ok' | 'error' = 'ok') {
    mensaje.value = texto
    mensajeTipo.value = tipo
  }

  function limpiarAvisos() {
    mensaje.value = ''
    error.value = ''
  }

  /* ═ Alcance geográfico por rol ═ */
  /**
   * El endpoint acepta `id_departamento` e `id_municipio`. Los roles
   * municipales se limitan a su municipio, los departamentales a su
   * departamento y los nacionales (1/2/3) no se restringen.
   */
  function alcance(): Pick<SolicitudesFiltro, 'idDepartamento' | 'idMunicipio'> {
    const rol = Number(auth.idRol)
    if (rol === 6 || rol === 7 || rol === 8) {
      return { idMunicipio: auth.idMunicipio ?? undefined, idDepartamento: auth.idDepartamento ?? undefined }
    }
    if (rol === 5 || rol === 9) {
      return { idDepartamento: auth.idDepartamento ?? undefined }
    }
    return {}
  }

  /**
   * Fail-closed: si el rol es territorial y el login no trajo la unidad
   * geográfica principal, el endpoint se pediría SIN filtro y devolvería el
   * país entero. En ese caso no se consulta nada y se avisa.
   *
   * Solo se exige la unidad que define el alcance del rol (municipio para
   * 6/7/8, departamento para 5/9); la secundaria sigue siendo opcional como
   * hasta ahora. Mismo criterio que `filterByAlcance` (utils/roles.ts).
   */
  function errorAlcance(): string {
    const rol = Number(auth.idRol)
    if (rol === 5 || rol === 9) {
      return auth.idDepartamento == null
        ? 'Tu usuario no tiene departamento asignado: no se pueden mostrar las solicitudes.'
        : ''
    }
    if (rol === 6 || rol === 7 || rol === 8) {
      return auth.idMunicipio == null
        ? 'Tu usuario no tiene municipio asignado: no se pueden mostrar las solicitudes.'
        : ''
    }
    return ''
  }

  /* ═ Catálogos ═ */
  async function cargarCatalogos(forzar = false): Promise<void> {
    if (catalogosCargados.value && !forzar) return
    try {
      const [mods, ets] = await Promise.all([solicitudesService.modalidades(), solicitudesService.etapas()])
      modalidades.value = mods.filter((m) => m.activo !== false)
      etapas.value = ets.filter((e) => e.activo !== false).sort((a, b) => a.orden - b.orden)
      catalogosCargados.value = true
    } catch (e: any) {
      error.value = mensajeError(e)
    }
  }

  const modalidadesActivas = computed(() => modalidades.value.filter((m) => m.activo !== false))
  const etapasActivas = computed(() => etapas.value.filter((e) => e.activo !== false))

  /* ═ Cadenas de aprobación (configuradas por modalidad de ayuda) ═
   * `GET /rida/solicitudes/cat-cadena-aprobacion` es nuevo (`APROBACIONES_RIDA.md` §2.1): si
   * aún no existe o no trae nada, `cadenas` queda a `null` y `cadenaDe`
   * devuelve la semilla de 5 niveles, con lo que el módulo se comporta igual
   * que antes. Se carga en silencio, sin pintar errores en pantalla. */
  const cadenas = ref<CadenasAprobacion | null>(null)
  const cadenasCargadas = ref(false)

  async function cargarCadenas(forzar = false): Promise<void> {
    if (cadenasCargadas.value && !forzar) return
    cadenasCargadas.value = true
    try {
      const cfg = await solicitudesService.cadenas()
      setCatalogoNiveles(cfg.niveles)
      const tieneCfg =
        cfg.niveles.length > 0 || cfg.defecto.length > 0 || Object.keys(cfg.porModalidad).length > 0
      cadenas.value = tieneCfg ? cfg : null
    } catch {
      setCatalogoNiveles(null)
      cadenas.value = null
    }
  }

  /**
   * Cadena que rige una modalidad concreta. Sin `idModalidad` devuelve la
   * por defecto; sin configuración, la semilla. El resultado siempre está
   * normalizado (sólo códigos conocidos, sin duplicados, orden del backend).
   */
  function cadenaDe(idModalidad?: number | null): CadenaAprobacion {
    const cfg = cadenas.value
    if (!cfg) return [...CADENA_POR_DEFECTO]
    const propia = idModalidad != null ? cfg.porModalidad?.[String(idModalidad)] : null
    return normalizarCadena(Array.isArray(propia) && propia.length ? propia : cfg.defecto)
  }

  /* â•â•â•â•â•â•â• Listado â•â•â•â•â•â•â• */
  async function listar(filtro: SolicitudesFiltro = {}): Promise<void> {
    cargando.value = true
    error.value = ''
    const bloqueo = errorAlcance()
    if (bloqueo) {
      solicitudes.value = []
      total.value = 0
      error.value = bloqueo
      cargando.value = false
      return
    }
    try {
      const { rows, total: t } = await solicitudesService.listar({
        ...alcance(),
        ...filtro,
        skip: filtro.skip ?? skip.value,
        limit: filtro.limit ?? PAGE_SIZE
      })
      solicitudes.value = rows
      total.value = t
    } catch (e: any) {
      error.value = mensajeError(e)
      solicitudes.value = []
      total.value = 0
    } finally {
      cargando.value = false
    }
  }

  /**
   * Solicitudes en `EN_APROBACION` del alcance, traídas en bloque para poder
   * contar las que esperan la visación del rol actual.
   *
   * `completo: false` significa que el lote no cubrió el total (o falló la
   * petición): en ese caso `rows` no sirve para contar el turno y la vista
   * debe mostrar el dato como desconocido en vez de dar un número falso.
   */
  async function listarParaTurno(): Promise<TurnoBatch> {
    const vacio: TurnoBatch = { rows: [], total: 0, completo: false }
    if (errorAlcance()) return vacio
    try {
      const { rows, total: t } = await solicitudesService.listar({
        ...alcance(),
        etapa: 'EN_APROBACION',
        skip: 0,
        limit: TURNO_MAX
      })
      return { rows, total: t, completo: rows.length === t }
    } catch {
      return vacio
    }
  }

  /**
   * Lista las solicitudes del alcance **sin tocar el estado compartido** del
   * store. Pensada para las bandejas por rol, que agrupan varias etapas en una
   * sola pantalla y no deben pisar `solicitudes`/`total` del listado general.
   *
   * `completo: false` significa que el lote no cubrió el total (o falló): en
   * ese caso las cuentas por etapa deben mostrarse como aproximadas.
   */
  async function listarFilas(
    filtro: SolicitudesFiltro = {}
  ): Promise<TurnoBatch & { bloqueo: string }> {
    const bloqueo = errorAlcance()
    if (bloqueo) return { rows: [], total: 0, completo: false, bloqueo }
    try {
      const { rows, total: t } = await solicitudesService.listar({ ...alcance(), ...filtro })
      return { rows, total: t, completo: rows.length === t, bloqueo: '' }
    } catch (e: any) {
      return { rows: [], total: 0, completo: false, bloqueo: mensajeError(e) }
    }
  }

  function setPaginacion(offset: number) {
    skip.value = Math.max(0, offset)
  }

  function paginaActual(): number {
    return Math.floor(skip.value / PAGE_SIZE) + 1
  }

  function totalPaginas(): number {
    return Math.max(1, Math.ceil(total.value / PAGE_SIZE))
  }

  /* â•â•â•â•â•â•â• Detalle â•â•â•â•â•â•â• */
  async function cargarDetalle(idSolicitud: number): Promise<void> {
    detalleCargando.value = true
    error.value = ''
    try {
      solicitud.value = await solicitudesService.obtener(idSolicitud)
      const [chk, docs, bit] = await Promise.all([
        solicitudesService.checklist(idSolicitud),
        solicitudesService.documentos(idSolicitud),
        solicitudesService.bitacora(idSolicitud)
      ])
      checklist.value = chk.sort((a, b) => a.orden - b.orden)
      documentos.value = docs
      bitacora.value = bit.sort((a, b) => b.pasoOrden - a.pasoOrden || String(b.fecha).localeCompare(String(a.fecha)))
    } catch (e: any) {
      error.value = mensajeError(e)
    } finally {
      detalleCargando.value = false
    }
  }

  /** Refresca cabecera, checklist y bitácora sin volver a cargar todo. */
  async function recargarDetalle(): Promise<void> {
    const id = solicitud.value?.idSolicitud
    if (id) await cargarDetalle(id)
  }

  /* â•â•â•â•â•â•â• Crear / actualizar / eliminar â•â•â•â•â•â•â• */
  async function crear(payload: SolicitudCreate): Promise<Solicitud | null> {
    cargando.value = true
    limpiarAvisos()
    try {
      const nueva = await solicitudesService.crear(payload)
      avisar('Solicitud creada. Carga los requisitos y envíala a revisión.')
      return nueva
    } catch (e: any) {
      error.value = mensajeError(e)
      return null
    } finally {
      cargando.value = false
    }
  }

  async function actualizar(idSolicitud: number, payload: SolicitudUpdate): Promise<boolean> {
    cargando.value = true
    limpiarAvisos()
    try {
      solicitud.value = await solicitudesService.actualizar(idSolicitud, payload)
      avisar('Solicitud actualizada.')
      return true
    } catch (e: any) {
      error.value = mensajeError(e)
      return false
    } finally {
      cargando.value = false
    }
  }

  async function eliminar(idSolicitud: number): Promise<boolean> {
    cargando.value = true
    limpiarAvisos()
    try {
      await solicitudesService.eliminar(idSolicitud)
      solicitudes.value = solicitudes.value.filter((s) => s.idSolicitud !== idSolicitud)
      avisar('Solicitud eliminada.')
      return true
    } catch (e: any) {
      error.value = mensajeError(e)
      return false
    } finally {
      cargando.value = false
    }
  }

  /* â•â•â•â•â•â•â• Documentos de requisitos â•â•â•â•â•â•â• */
  async function subirDocumento(idSolicitud: number, payload: SubirRequisitoPayload): Promise<boolean> {
    subiendo.value = true
    limpiarAvisos()
    try {
      await solicitudesService.subirDocumento(idSolicitud, payload)
      await recargarDetalle()
      avisar('Documento cargado al requisito.')
      return true
    } catch (e: any) {
      error.value = mensajeError(e)
      return false
    } finally {
      subiendo.value = false
    }
  }

  async function eliminarDocumento(idSolicitud: number, idSolicitudDocumento: number): Promise<boolean> {
    limpiarAvisos()
    try {
      await solicitudesService.eliminarDocumento(idSolicitud, idSolicitudDocumento)
      await recargarDetalle()
      avisar('Documento quitado del requisito.')
      return true
    } catch (e: any) {
      error.value = mensajeError(e)
      return false
    }
  }

  /* â•â•â•â•â•â•â• Transiciones â•â•â•â•â•â•â• */
  async function transicionar(
    idSolicitud: number,
    accion: AccionSolicitud,
    observaciones?: string | null,
    archivo?: File | null
  ): Promise<boolean> {
    transicionando.value = true
    limpiarAvisos()
    try {
      await solicitudesService.transicion(
        idSolicitud,
        accion,
        { observaciones: observaciones ?? null, motivo: observaciones ?? null },
        archivo
      )
      await recargarDetalle()
      avisar('Acción registrada correctamente.')
      return true
    } catch (e: any) {
      const msg = mensajeError(e)
      try {
        await recargarDetalle()
      } finally {
        error.value = msg
      }
      return false
    } finally {
      transicionando.value = false
    }
  }

  /**
   * `PUT …/aprobacion/{nivel}` con el cuerpo canónico (`APROBACIONES_RIDA.md`
   * §6). Devuelve la máquina completa posterior a las reglas (`null` si
   * falló), para que la vista pinte los estados reales sin otra petición.
   */
  async function aprobarNivel(
    idSolicitud: number,
    nivel: NivelAprobacionSolicitud,
    payload: AprobacionRequest
  ): Promise<AprobacionSolicitud | null> {
    transicionando.value = true
    limpiarAvisos()
    try {
      const maquina = await solicitudesService.aprobarNivel(idSolicitud, nivel, payload)
      await recargarDetalle()
      avisar(payload.aprobado ? 'Nivel aprobado.' : 'Nivel observado.')
      return maquina
    } catch (e: any) {
      const msg = mensajeError(e)
      try {
        await recargarDetalle()
      } finally {
        error.value = msg
      }
      return null
    } finally {
      transicionando.value = false
    }
  }

  /**
   * `POST …/ayuda-humanitaria/expedientes/{id}/iniciar` — Regla 0 del motor AH.
   * Solo aplica a solicitudes de modalidad 1 en etapa ENVIADA.
   */
  async function iniciarAprobacionAyuda(idSolicitud: number): Promise<boolean> {
    transicionando.value = true
    limpiarAvisos()
    try {
      await ayudaHumanitariaService.iniciar(idSolicitud)
      await recargarDetalle()
      avisar('Flujo de aprobación de ayuda humanitaria iniciado.')
      return true
    } catch (e: any) {
      const msg = mensajeError(e)
      try {
        await recargarDetalle()
      } finally {
        error.value = msg
      }
      return false
    } finally {
      transicionando.value = false
    }
  }

  /**
   * `PUT …/ayuda-humanitaria/expedientes/{id}/aprobacion/{nivel}` (JSON, no
   * multipart). Se separa de `aprobarNivel` porque la cadena AH tiene sus
   * propios niveles y roles.
   */
  async function aprobarNivelAyuda(
    idSolicitud: number,
    nivel: string,
    payload: { aprobado: boolean; observacion?: string | null }
  ): Promise<unknown | null> {
    transicionando.value = true
    limpiarAvisos()
    try {
      const maquina = await ayudaHumanitariaService.aprobarNivel(idSolicitud, nivel as any, payload)
      await recargarDetalle()
      avisar(payload.aprobado ? 'Nivel de ayuda humanitaria aprobado.' : 'Nivel devuelto.')
      return maquina
    } catch (e: any) {
      const msg = mensajeError(e)
      try {
        await recargarDetalle()
      } finally {
        error.value = msg
      }
      return null
    } finally {
      transicionando.value = false
    }
  }

  /* â•â•â•â•â•â•â• Necesidades y consolidado nacional â•â•â•â•â•â•â•
   * El backend no expone `GET /rida/solicitudes/consolidado`, así que la vista
   * nacional recorre las solicitudes del alcance y suma las necesidades de cada
   * formulario por artículo. Cuando exista ese endpoint, `cargarConsolidado`
   * es el único punto a cambiar.
   */
  const necesidadesFormulario = ref<Necesidad[]>([])
  const necesidadesCargando = ref(false)

  const consolidado = ref<ConsolidadoArticulo[]>([])
  const consolidadoResumen = ref<ConsolidadoResumen>({
    articulos: 0,
    familias: 0,
    solicitudes: 0,
    municipios: 0,
    unidades: []
  })
  const consolidadoCargando = ref(false)
  const consolidadoParcial = ref(false)

  async function cargarNecesidades(idFormulario: number | null | undefined): Promise<void> {
    if (!idFormulario) {
      necesidadesFormulario.value = []
      return
    }
    necesidadesCargando.value = true
    try {
      const { rows } = await ridaNecesidadesService.listarPorFormularioPaginado(idFormulario, {
        limit: 200,
        todos: true
      })
      necesidadesFormulario.value = rows
    } catch (e: any) {
      error.value = mensajeError(e)
      necesidadesFormulario.value = []
    } finally {
      necesidadesCargando.value = false
    }
  }

  /** El componente ValidacionNecesidades ya trae las filas: se reutilizan para la cabecera. */
  function setNecesidadesFormulario(rows: Necesidad[]): void {
    necesidadesFormulario.value = rows
  }

  /** Lotes pequeños: el endpoint no soporta consulta consolidada todavía. */
  async function enLotes<T, R>(items: T[], tamanho: number, fn: (lote: T[]) => Promise<R[]>): Promise<R[]> {
    const salida: R[] = []
    for (let i = 0; i < items.length; i += tamanho) {
      const lote = items.slice(i, i + tamanho)
      const res = await fn(lote)
      for (const r of res) salida.push(r)
    }
    return salida
  }

  async function cargarConsolidado(filtro: ConsolidadoFiltro = {}): Promise<void> {
    consolidadoCargando.value = true
    error.value = ''
    consolidadoParcial.value = false
    try {
      const maxSolicitudes = filtro.maxSolicitudes ?? 60
      const { rows: sols } = await solicitudesService.listar({
        ...alcance(),
        idModalidad: filtro.idModalidad ?? undefined,
        etapa: filtro.etapa ?? undefined,
        idDepartamento: filtro.idDepartamento ?? undefined,
        idMunicipio: filtro.idMunicipio ?? undefined,
        skip: 0,
        limit: maxSolicitudes
      })

      if (sols.length >= maxSolicitudes) consolidadoParcial.value = true

      const porArticulo = new Map<
        number,
        {
          codigo: string | null
          articulo: string
          unidadDeMedida: string | null
          categoria: string | null
          cantidadTotal: number
          familias: Set<number>
          solicitudes: Set<number>
          porUnidad: Map<string, number>
        }
      >()
      const familiasTotales = new Set<string>()
      const solicitudesOk = new Set<number>()
      const municipios = new Set<number>()

      await enLotes(sols, 4, async (lote) => {
        const resultados = await Promise.allSettled(
          lote.map((s) =>
            s.idFormulario != null
              ? ridaNecesidadesService.listarPorFormularioPaginado(s.idFormulario, { limit: 200, todos: true })
              : Promise.resolve({ rows: [] as Necesidad[], total: 0 })
          )
        )
        return resultados.map((r, i) => {
          const sol = lote[i]
          if (r.status !== 'fulfilled') {
            console.warn(`[solicitudes] sin necesidades de la solicitud ${sol.idSolicitud}`)
            return []
          }
          solicitudesOk.add(sol.idSolicitud)
          if (sol.idMunicipio != null) municipios.add(sol.idMunicipio)
          const { rows: filas } = r.value
          for (const n of filas) {
            if (n.idFamilia != null) familiasTotales.add(`${sol.idSolicitud}:${n.idFamilia}`)
            const cant = Number(n.cantidad)
            const cantidad = Number.isFinite(cant) ? cant : 0
            const actual = porArticulo.get(n.idArticulo) ?? {
              codigo: n.articuloCodigo ?? null,
              articulo: n.articuloNombre || `Artículo #${n.idArticulo}`,
              unidadDeMedida: n.unidadDeMedida ?? null,
              categoria: n.categoriaNombre ?? null,
              cantidadTotal: 0,
              familias: new Set<number>(),
              solicitudes: new Set<number>(),
              porUnidad: new Map<string, number>()
            }
            actual.cantidadTotal += cantidad
            if (n.idFamilia != null) actual.familias.add(n.idFamilia)
            actual.solicitudes.add(sol.idSolicitud)
            const unidad = n.unidadDeMedida || '—'
            actual.porUnidad.set(unidad, (actual.porUnidad.get(unidad) ?? 0) + cantidad)
            porArticulo.set(n.idArticulo, actual)
          }
          return filas
        })
      })

      consolidado.value = [...porArticulo.entries()]
        .map(([idArticulo, v]) => ({
          idArticulo,
          codigo: v.codigo,
          articulo: v.articulo,
          unidadDeMedida: v.unidadDeMedida,
          categoria: v.categoria,
          familias: v.familias.size,
          cantidadTotal: v.cantidadTotal,
          solicitudes: v.solicitudes.size,
          porUnidad: [...v.porUnidad.entries()]
            .map(([unidad, cantidad]) => ({ unidad, cantidad }))
            .sort((a, b) => b.cantidad - a.cantidad)
        }))
        .sort((a, b) => b.cantidadTotal - a.cantidadTotal)

      const unidades = new Set<string>()
      consolidado.value.forEach((a) => a.porUnidad.forEach((u) => unidades.add(u.unidad)))
      consolidadoResumen.value = {
        articulos: consolidado.value.length,
        familias: familiasTotales.size,
        solicitudes: solicitudesOk.size,
        municipios: municipios.size,
        unidades: [...unidades].sort()
      }
    } catch (e: any) {
      error.value = mensajeError(e)
      consolidado.value = []
    } finally {
      consolidadoCargando.value = false
    }
  }

  function limpiarConsolidado() {
    consolidado.value = []
    consolidadoResumen.value = { articulos: 0, familias: 0, solicitudes: 0, municipios: 0, unidades: [] }
    consolidadoParcial.value = false
  }

  /* â•â•â•â•â•â•â• Estado derivado del detalle â•â•â•â•â•â•â• */
  const esBorrador = computed(() => String(solicitud.value?.etapa ?? '').toUpperCase() === 'BORRADOR')
  const esEditable = computed(() => esBorrador.value)

  /** Requisitos de tipo documento pendientes, para el contador del checklist. */
  const requisitosPendientes = computed(() => checklist.value.filter((r) => r.esDocumento !== false && !r.completado))

  const puedeCargarDocumentos = computed(() => esBorrador.value && [6, 7, 8].includes(Number(auth.idRol)))

  function limpiar() {
    solicitud.value = null
    checklist.value = []
    documentos.value = []
    bitacora.value = []
    limpiarAvisos()
  }

  function limpiarListado() {
    solicitudes.value = []
    total.value = 0
    skip.value = 0
    limpiarAvisos()
  }

  return {
    solicitudes,
    total,
    skip,
    cargando,
    solicitud,
    checklist,
    documentos,
    bitacora,
    detalleCargando,
    transicionando,
    subiendo,
    modalidades,
    etapas,
    modalidadesActivas,
    etapasActivas,
    catalogosCargados,
    cadenas,
    cadenasCargadas,
    cargarCadenas,
    cadenaDe,
    error,
    mensaje,
    mensajeTipo,
    esBorrador,
    esEditable,
    requisitosPendientes,
    puedeCargarDocumentos,
    cargarCatalogos,
    listar,
    listarParaTurno,
    listarFilas,
    setPaginacion,
    paginaActual,
    totalPaginas,
    cargarDetalle,
    recargarDetalle,
    crear,
    actualizar,
    eliminar,
    subirDocumento,
    eliminarDocumento,
    transicionar,
    aprobarNivel,
    iniciarAprobacionAyuda,
    aprobarNivelAyuda,
    necesidadesFormulario,
    necesidadesCargando,
    cargarNecesidades,
    setNecesidadesFormulario,
    consolidado,
    consolidadoResumen,
    consolidadoCargando,
    consolidadoParcial,
    cargarConsolidado,
    limpiarConsolidado,
    limpiar,
    limpiarListado,
    avisar,
    limpiarAvisos
  }
})
