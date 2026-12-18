import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ondApi, type Qafectacion } from '../api/ond'
import { catalogosService } from '../../api/catalogos'
import { rangoUltimoAnio } from '../../utils/fechas'
import { toCamelCase } from '../../utils/camelCase'
import type {
  OndFilaDepto, OndFilaEvento, OndFilaMunicipio, OndFilaDinamica,
  OndIndicadores, OndInconsistente, OndProyeccion, OndSituacion,
  OndSolicitudPendiente, OndTrazabilidad, OndDeclaratoriaTipoCatalogo,
  OndModuloReporte, OndReporteAfectacionData
} from '../types'

export type OndTabId =
  | 'situacion' | 'deptamento' | 'evento' | 'municipio'
  | 'declaratorias' | 'atenciones' | 'proyeccion' | 'calidad' | 'edan' | 'reporte'

const VACIO = () => ({ cargando: false, error: '' as string })

/**
 * Estado por sección (lazy: cada pestaña pide SOLO sus endpoints al
 * activarse o al cambiar filtros — nada de 13 llamadas en cascada).
 */
export const useOndStore = defineStore('ond', () => {
  /* ── Filtros comunes (barra estilo repositorio_nacional) ──────── */
  const idDepartamento = ref<number | null>(null)
  const idProvincia = ref<number | null>(null)
  const idMunicipio = ref<number | null>(null)
  const idTipoEvento = ref<number | null>(null)
  const procedencia = ref<string | null>(null)
  /* Regla de negocio (igual que EDAN/Repositorio): al abrir, el rango
     visible es 1 de enero del año actual → hoy. "Limpiar" lo restaura. */
  const rangoDefecto = rangoUltimoAnio()
  const desde = ref(rangoDefecto.desde)
  const hasta = ref(rangoDefecto.hasta)
  /* Filtros propios de pestañas */
  const nivelDeclaratoria = ref<string | null>(null)
  const tipoDeclaratoria = ref<string | null>(null)

  /* Modo de aprobación: `true` = histórico completo (Todos),
     `false` = sólo EDAN aprobados 3/5 (Aprobados). Default: Todos.
     Se combina en AND con el resto de filtros (evento, geo, fechas…). */
  const incluirHistorico = ref(true)

  /* IDs de municipios de la provincia elegida (la API OND no acepta
     id_provincia: con ese filtro se recorta client-side el detalle). */
  const provMunicipioIds = ref<number[] | null>(null)

  const tab = ref<OndTabId>('edan')

  /* ── Datos ─────────────────────────────────────────────────────── */
  const indicadores = ref<OndIndicadores | null>(null)
  const porDepto = ref<OndFilaDepto[]>([])
  const porEvento = ref<OndFilaEvento[]>([])
  const porMunicipio = ref<OndFilaMunicipio[]>([])
  const declaratorias = ref<OndFilaDinamica[]>([])
  const declaratoriasCatalogo = ref<OndDeclaratoriaTipoCatalogo[]>([])
  const atencionesResumen = ref<OndFilaDinamica[]>([])
  const entregas = ref<OndFilaDinamica[]>([])
  const solicitudes = ref<{ summary: any; items: OndSolicitudPendiente[]; total: number }>({ summary: {}, items: [], total: 0 })
  const trazabilidad = ref<OndTrazabilidad[]>([])
  const situacion = ref<OndSituacion | null>(null)
  const proyeccion = ref<OndProyeccion[]>([])
  const inconsistentes = ref<OndInconsistente[]>([])
  const cortes = ref<OndFilaDinamica[]>([])
  /* EDANs consolidados (GET /ond/edanes/detallado, camelificado) para la
     pestaña "EDAN consolidado" — la tabla compartida los consume crudos. */
  const edanes = ref<any[]>([])

  /* Reporte de afectación (MD OND) */
  const catalogoModulos = ref<OndModuloReporte[]>([])
  const reporteAfectacion = ref<OndReporteAfectacionData | null>(null)
  const reporteAgrupacion = ref<'tipo_evento' | 'categoria'>('tipo_evento')
  /* Sin selección = todas las secciones del orquestador (los módulos se
     usarán en el Paso 2/PDF; en la web no hay filtro oculto de módulos). */
  const reporteModulosSel = ref<string[]>([])
  const reportePeriodos = ref<Record<string, { desde: string; hasta: string }>>({})
  const reporteSoloConDatos = ref(false)
  const reporteTiposEventoSel = ref<number[]>([])
  const reporteCategoriasSel = ref<string[]>([])
  const categoriaSeleccionada = ref<string | null>(null)
  const categoriasFiltro = ref<string[]>([])
  /* Catálogo público `catalogos.tipo_evento` del orquestador: permite
     expandir una categoría a sus tipos de evento para filtrar TODAS las
     secciones (los endpoints clásicos sólo entienden `id_tipo_evento`). */
  const catalogoTiposEvento = ref<Array<{ id: number; nombre: string; categoria: string; grupo?: string }>>([])

  const estados = ref<Record<string, { cargando: boolean; error: string }>>({
    indicadores: VACIO(), porDepto: VACIO(), porEvento: VACIO(), porMunicipio: VACIO(),
    declaratorias: VACIO(), atencionesResumen: VACIO(), entregas: VACIO(),
    solicitudes: VACIO(), trazabilidad: VACIO(), situacion: VACIO(),
    proyeccion: VACIO(), inconsistentes: VACIO(), cortes: VACIO(), edanes: VACIO(),
    catalogoModulos: VACIO(), reporteAfectacion: VACIO()
  })

  /* Opciones del select Evento: se extraen de por-evento (catálogo
     /edan/tipo-evento exige token; OND es público). */
  const eventosFiltro = ref<Array<{ id: number; nombre: string }>>([])

  const cargando = computed(() => Object.values(estados.value).some(e => e.cargando))
  /* Alcance territorial actual de la barra de filtros: lo consumen los
     mapas (OndMapa) para recortar y encuadrar sus polígonos. */
  const geoScope = computed(() => ({
    idDepartamento: idDepartamento.value,
    idProvincia: idProvincia.value,
    idMunicipio: idMunicipio.value
  }))
  const fechaCorte = computed(() => indicadores.value?.fecha_corte || situacion.value?.fecha_corte || '')
  const fuente = computed(() => indicadores.value?.fuente || situacion.value?.fuente || 'EDAN + Repositorio (OND)')

  function setEst(clave: string, patch: Partial<{ cargando: boolean; error: string }>) {
    estados.value[clave] = { ...estados.value[clave], ...patch }
  }

  /* ── Criterio de evento estandar de la barra ───────────────────────
     "Agrupar por" elige el criterio, no sólo la agrupación del reporte:
     - Tipo de evento -> el ID elegido en "Evento adverso".
     - Categoría de evento -> todos los tipos de evento de esa categoría.
     Así el mismo filtro se aplica a TODAS las pestañas, porque los
     endpoints clásicos filtran por `id_tipo_evento`. */
  function idsEventosDeCategoria(categoria: string | null): number[] {
    if (!categoria) return []
    const nombre = String(categoria).trim()
    const ids = (catalogoTiposEvento.value || [])
      .filter((x: any) => String(x?.categoria ?? x?.nombre_categoria ?? '').trim() === nombre)
      .map((x: any) => Number(x?.id ?? x?.id_tipo_evento))
      .filter((v: number) => Number.isFinite(v) && v > 0)
    return [...new Set(ids)]
  }

  function idEventoActivo(): number | number[] | null {
    if (reporteAgrupacion.value === 'categoria') {
      if (!categoriaSeleccionada.value) return null
      const ids = idsEventosDeCategoria(categoriaSeleccionada.value)
      return ids.length ? ids : null
    }
    return idTipoEvento.value
  }

  /* ── Query común desde los filtros ──────────────────────────────── */
  function qafectacion(): Qafectacion {
    const q: Qafectacion = {
      desde: desde.value || null,
      hasta: hasta.value || null,
      id_departamento: idDepartamento.value,
      id_municipio: idMunicipio.value,
      procedencia: procedencia.value,
      incluir_historico: incluirHistorico.value || undefined
    }
    const idEvento = idEventoActivo()
    if (idEvento != null) q.id_tipo_evento = idEvento
    /* La categoría también se envía a los endpoints que la entienden
       (orquestador y por-categoria); en el resto se ignoró y ya se
       tradujo a `id_tipo_evento`. */
    if (reporteAgrupacion.value === 'categoria' && categoriaSeleccionada.value) {
      q.categoria = categoriaSeleccionada.value
    }
    return q
  }

  /** ¿Hay provincia elegida sin municipio? → aplicar recorte client-side. */
  const provinciaActiva = computed(() => idProvincia.value != null && idMunicipio.value == null && !!provMunicipioIds.value?.length)

  function recortarPorProvincia<T extends Record<string, any>>(rows: T[]): T[] {
    if (!provinciaActiva.value) return rows
    const ids = new Set(provMunicipioIds.value as number[])
    return rows.filter(r => {
      const id = r.id_municipio ?? r.municipio?.id ?? null
      return id == null ? true : ids.has(Number(id))
    })
  }

  async function cargarProvMunicipios(idProv: number | null, idDepto: number | null) {
    if (idProv == null || idDepto == null) { provMunicipioIds.value = null; return }
    try {
      const m = await catalogosService.getMunicipios(idProv, idDepto)
      provMunicipioIds.value = m.map(x => Number(x.id)).filter(Boolean)
    } catch { provMunicipioIds.value = null }
  }

  /* ── Carga por sección ─────────────────────────────────────────── */
  async function cargarIndicadores() {
    setEst('indicadores', { cargando: true, error: '' })
    try { indicadores.value = (await ondApi.indicadores(qafectacion())).data }
    catch (e: any) { setEst('indicadores', { error: e?.message || 'Error' }) }
    finally { setEst('indicadores', { cargando: false }) }
  }

  async function cargarSituacion() {
    setEst('situacion', { cargando: true, error: '' })
    try {
      /* Corte por defecto: la fecha de la última actualización de la base. */
      situacion.value = (await ondApi.situacionNacional({ incluir_historico: incluirHistorico.value || undefined })).data
    } catch (e: any) { setEst('situacion', { error: e?.message || 'Error' }) }
    finally { setEst('situacion', { cargando: false }) }
  }

  async function cargarPorDepto() {
    setEst('porDepto', { cargando: true, error: '' })
    try { porDepto.value = (await ondApi.porDepartamento(qafectacion())).data || [] }
    catch (e: any) { setEst('porDepto', { error: e?.message || 'Error' }) }
    finally { setEst('porDepto', { cargando: false }) }
  }

  async function cargarPorEvento() {
    setEst('porEvento', { cargando: true, error: '' })
    try { porEvento.value = (await ondApi.porEvento(qafectacion())).data || [] }
    catch (e: any) { setEst('porEvento', { error: e?.message || 'Error' }) }
    finally { setEst('porEvento', { cargando: false }) }
  }

  async function cargarPorMunicipio() {
    setEst('porMunicipio', { cargando: true, error: '' })
    try { porMunicipio.value = filtrarGeoClient((await ondApi.porMunicipio(qafectacion())).data || []) }
    catch (e: any) { setEst('porMunicipio', { error: e?.message || 'Error' }) }
    finally { setEst('porMunicipio', { cargando: false }) }
  }

  /* ── Filtro territorial en CLIENTE ────────────────────────────────
     Varios endpoints OND no aceptan id_municipio/id_provincia
     (trazabilidad, proyeccion; solicitudes solo departamento; resumen
     sin municipio). Para que "todo se ajuste" cuando el filtro llega a
     municipio, se recorta también del lado del navegador. Con `estricto`
     se eliminan las filas sin id geo (datasets que sí lo traen:
     trazabilidad, proyeccion, solicitudes); sin él se conservan por si
     acaso (filas dinámicas sin esquema). */
  function geoMuniId(r: any): number | null {
    const n = Number(r?.id_municipio ?? r?.municipio?.id)
    return Number.isFinite(n) && n > 0 ? n : null
  }
  function geoDeptoId(r: any): number | null {
    const n = Number(r?.id_departamento ?? r?.departamento?.id)
    return Number.isFinite(n) && n > 0 ? n : null
  }

  function filtrarGeoClient<T extends Record<string, any>>(rows: T[], estricto = false): T[] {
    let out = rows
    if (idDepartamento.value != null) {
      const d = Number(idDepartamento.value)
      out = out.filter(r => { const id = geoDeptoId(r); return id == null ? !estricto : id === d })
    }
    if (idMunicipio.value != null) {
      const m = Number(idMunicipio.value)
      out = out.filter(r => { const id = geoMuniId(r); return id == null ? !estricto : id === m })
    } else if (provinciaActiva.value) {
      out = recortarPorProvincia(out)
    }
    return out
  }

  async function cargarDeclaratorias() {
    setEst('declaratorias', { cargando: true, error: '' })
    try {
      const resp = await ondApi.declaratorias({ ...qafectacion(), nivel: nivelDeclaratoria.value, tipo: tipoDeclaratoria.value })
      declaratorias.value = filtrarGeoClient(resp.data || [])
      declaratoriasCatalogo.value = (resp.catalogo_tipos || []) as OndDeclaratoriaTipoCatalogo[]
    } catch (e: any) { setEst('declaratorias', { error: e?.message || 'Error' }) }
    finally { setEst('declaratorias', { cargando: false }) }
  }

  async function cargarAtenciones() {
    for (const k of ['atencionesResumen', 'entregas', 'solicitudes', 'trazabilidad']) setEst(k, { cargando: true, error: '' })
    const p = { desde: desde.value || null, hasta: hasta.value || null, id_departamento: idDepartamento.value, id_municipio: idMunicipio.value, id_tipo_evento: idEventoActivo(), incluir_historico: incluirHistorico.value || undefined }
    try { atencionesResumen.value = filtrarGeoClient((await ondApi.atencionesResumen(p)).data || []) }
    catch (e: any) { setEst('atencionesResumen', { error: e?.message || 'Error' }) }
    finally { setEst('atencionesResumen', { cargando: false }) }
    try { entregas.value = filtrarGeoClient((await ondApi.atencionesEntregas(p)).data || []) }
    catch (e: any) { setEst('entregas', { error: e?.message || 'Error' }) }
    finally { setEst('entregas', { cargando: false }) }
    try {
      /* El server de solicitudes solo entiende hasta / id_departamento:
         municipio y provincia se recortan aquí y el summary se recalcula
         sobre las filas visibles (coherente con la tabla y el mapa). */
      const resp = (await ondApi.solicitudesPendientes({ hasta: hasta.value || null, id_departamento: idDepartamento.value, incluir_historico: incluirHistorico.value || undefined })).data
      const items = filtrarGeoClient(resp?.items || [], true)
      const municipios = new Set(items.map(x => geoMuniId(x)).filter(Boolean) as number[])
      solicitudes.value = {
        summary: {
          municipios: municipios.size,
          familias_damnificadas: items.reduce((s, x) => s + Number(x.familias_damnificadas || 0), 0),
          comunidades: items.reduce((s, x) => s + Number(x.comunidades || 0), 0)
        },
        items,
        total: items.length
      }
    }
    catch (e: any) { setEst('solicitudes', { error: e?.message || 'Error' }) }
    finally { setEst('solicitudes', { cargando: false }) }
    try {
      trazabilidad.value = filtrarGeoClient(
        (await ondApi.trazabilidad({ id_tipo_evento: idEventoActivo(), desde: desde.value || null, hasta: hasta.value || null, incluir_historico: incluirHistorico.value || undefined })).data || [],
        true
      )
    } catch (e: any) { setEst('trazabilidad', { error: e?.message || 'Error' }) }
    finally { setEst('trazabilidad', { cargando: false }) }
  }

  async function cargarProyeccion() {
    setEst('proyeccion', { cargando: true, error: '' })
    try {
      proyeccion.value = filtrarGeoClient(
        (await ondApi.proyeccionRiesgo({ id_tipo_evento: idEventoActivo(), incluir_historico: incluirHistorico.value || undefined })).data || [],
        true
      )
    } catch (e: any) { setEst('proyeccion', { error: e?.message || 'Error' }) }
    finally { setEst('proyeccion', { cargando: false }) }
  }

  async function cargarCalidad() {
    for (const k of ['inconsistentes', 'cortes']) setEst(k, { cargando: true, error: '' })
    try { inconsistentes.value = (await ondApi.inconsistentes(qafectacion())).data || [] }
    catch (e: any) { setEst('inconsistentes', { error: e?.message || 'Error' }) }
    finally { setEst('inconsistentes', { cargando: false }) }
    try { cortes.value = (await ondApi.cortes(qafectacion())).data || [] }
    catch (e: any) { setEst('cortes', { error: e?.message || 'Error' }) }
    finally { setEst('cortes', { cargando: false }) }
  }

  /** EDAN consolidado (pestaña 'edan'): espejo público de /edan/detallado.
      Camelifica la respuesta para que la tabla compartida la consuma igual
      que en la ruta autenticada, y recorta por provincia (el endpoint solo
      conoce departamento/municipio). */
  async function cargarEdanes() {
    setEst('edanes', { cargando: true, error: '' })
    try {
      const r = await ondApi.edanesDetallado(qafectacion())
      edanes.value = recortarPorProvincia(((r as any).data || []).map(toCamelCase))
    } catch (e: any) { setEst('edanes', { error: e?.message || 'Error' }) }
    finally { setEst('edanes', { cargando: false }) }
  }

  /** Carga (o recarga) TODAS las secciones de la pestaña activa. */
  function qReporteAfectacion(extra: Record<string, any> = {}) {
    /* Hereda el criterio estandar de la barra (tipo de evento o categoría
       expandida a sus tipos) más territorio/fechas/procedencia/modo. */
    const q: Record<string, any> = { ...qafectacion() }
    // módulos/períodos: se configuran en Paso 2 (PDF). Sin módulo = todos.
    if (reporteModulosSel.value.length) q.modulo = [...reporteModulosSel.value]
    const periodos = Object.entries(reportePeriodos.value)
      .filter(([, p]) => p && (p.desde || p.hasta))
      .map(([codigo, p]) => `${codigo}:${p.desde || ''}:${p.hasta || ''}`)
    if (periodos.length) q.periodo = periodos
    if (reporteSoloConDatos.value) q.solo_con_datos = true
    q.incluir_catalogos = true
    q.incluir_alertas = true
    return { ...q, ...extra }
  }

  async function cargarCatalogoModulos(forzar = false) {
    if (catalogoModulos.value.length && !forzar) return
    setEst('catalogoModulos', { cargando: true, error: '' })
    try {
      const r = await ondApi.catalogoModulosReporte()
      catalogoModulos.value = (r.data || []).slice().sort((a: any, b: any) => Number(a.orden || 0) - Number(b.orden || 0))
    } catch (e: any) {
      setEst('catalogoModulos', { error: e?.message || 'Error al cargar catálogo de módulos' })
    } finally {
      setEst('catalogoModulos', { cargando: false })
    }
  }

  /** Catálogo `tipo_evento` del orquestador: una sola carga, reutilizable
      para listar categorías y expandirlas a IDs en cualquier pestaña. */
  async function cargarCatalogoTiposEvento(forzar = false) {
    if (catalogoTiposEvento.value.length && !forzar) return
    try {
      const r = await ondApi.reporteAfectacion({ incluir_catalogos: true, incluir_alertas: false })
      const tipos = ((r.data as any)?.catalogos?.tipo_evento || []) as Array<{ id: number; nombre: string; categoria: string; grupo?: string }>
      catalogoTiposEvento.value = tipos
        .filter((x: any) => x?.categoria && (x?.id != null || x?.id_tipo_evento != null))
        .map((x: any) => ({
          id: Number(x.id ?? x.id_tipo_evento),
          nombre: String(x.nombre ?? ''),
          categoria: String(x.categoria),
          grupo: x.grupo ? String(x.grupo) : undefined
        }))
    } catch {
      // sin catálogo, se intenta el listado público de por-categoria
    }
  }

  async function cargarCategoriasFiltro(forzar = false) {
    if (categoriasFiltro.value.length && !forzar) return
    await cargarCatalogoTiposEvento(forzar)
    if (catalogoTiposEvento.value.length) {
      const names = [...new Set(catalogoTiposEvento.value.map(x => String(x.categoria).trim()).filter(Boolean))]
      categoriasFiltro.value = names.sort((a, b) => a.localeCompare(b, 'es'))
      return
    }
    try {
      const r = await ondApi.afectacionPorCategoria({ todos: true, incluir_historico: incluirHistorico.value || undefined })
      const names = [...new Set((r.data || []).map((x: any) => String(x?.categoria || x?.nombre || '').trim()).filter(Boolean))]
      categoriasFiltro.value = names.sort((a, b) => a.localeCompare(b, 'es'))
    } catch {
      // sin catálogo de categorías, el selector queda vacío
    }
  }

  async function cargarReporteAfectacion() {
    setEst('reporteAfectacion', { cargando: true, error: '' })
    try {
      const r = await ondApi.reporteAfectacion(qReporteAfectacion())
      reporteAfectacion.value = (r.data || null) as any
      const tipos = (reporteAfectacion.value as any)?.catalogos?.tipo_evento
      /* Nunca sobrescribir el catálogo completo con uno filtrado: sólo se
         aprovecha la respuesta cuando aún no tenemos el mapeo. */
      if (!catalogoTiposEvento.value.length && Array.isArray(tipos) && tipos.length) {
        catalogoTiposEvento.value = tipos
          .filter((x: any) => x?.categoria && (x?.id != null || x?.id_tipo_evento != null))
          .map((x: any) => ({
            id: Number(x.id ?? x.id_tipo_evento),
            nombre: String(x.nombre ?? ''),
            categoria: String(x.categoria),
            grupo: x.grupo ? String(x.grupo) : undefined
          }))
        if (!categoriasFiltro.value.length) {
          categoriasFiltro.value = [...new Set(catalogoTiposEvento.value.map(x => x.categoria))]
            .sort((a, b) => a.localeCompare(b, 'es'))
        }
      }
    } catch (e: any) {
      setEst('reporteAfectacion', { error: e?.message || 'Error al generar reporte de afectación' })
      reporteAfectacion.value = null
    } finally {
      setEst('reporteAfectacion', { cargando: false })
    }
  }

  async function cargarTab(t: OndTabId = tab.value) {
    switch (t) {
      case 'situacion': return Promise.all([cargarIndicadores(), cargarSituacion(), cargarPorEvento(), cargarPorMunicipio()])
      case 'deptamento': return Promise.all([cargarIndicadores(), cargarPorDepto()])
      case 'evento': return Promise.all([cargarIndicadores(), cargarPorEvento(), cargarPorMunicipio()])
      case 'municipio': return Promise.all([cargarIndicadores(), cargarPorMunicipio()])
      case 'declaratorias': return Promise.all([cargarIndicadores(), cargarDeclaratorias()])
      case 'atenciones': return Promise.all([cargarIndicadores(), cargarAtenciones()])
      case 'proyeccion': return Promise.all([cargarIndicadores(), cargarProyeccion()])
      case 'calidad': return Promise.all([cargarIndicadores(), cargarCalidad()])
      case 'edan': return Promise.all([cargarIndicadores(), cargarEdanes()])
      case 'reporte': return Promise.all([cargarIndicadores(), cargarCatalogoModulos(), cargarCategoriasFiltro(), cargarReporteAfectacion()])
    }
  }

  /** Catálogo público de eventos para el filtro. Respeta el modo
      Aprobados/Todos (los filtros se combinan en AND): en «Aprobados»
      sólo se listan eventos con EDAN aprobado. `forzar` recarga tras
      cambiar de modo o limpiar filtros. */
  let eventosCargados = false
  async function cargarEventosFiltro(forzar = false) {
    if (eventosCargados && !forzar) return
    eventosCargados = true
    try {
      const rows = (await ondApi.porEvento({
        todos: true,
        incluir_historico: incluirHistorico.value || undefined
      })).data || []
      eventosFiltro.value = rows
        .filter(r => r.id_tipo_evento != null)
        .map(r => ({ id: Number(r.id_tipo_evento), nombre: String(r.evento?.nombre || r.id_tipo_evento) }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
      /* Si el evento elegido deja de existir con el nuevo modo, vuelve a "Todos". */
      if (idTipoEvento.value != null && !eventosFiltro.value.some(e => e.id === idTipoEvento.value)) {
        idTipoEvento.value = null
      }
    } catch { /* el select queda solo con "Todos" */ }
  }

  /** Vacía los datasets cacheados (tablas, KPIs y "Excel completo") para
      no mezclar cifras de modos o filtros distintos. */
  function limpiarDatos() {
    indicadores.value = null
    porDepto.value = []
    porEvento.value = []
    porMunicipio.value = []
    declaratorias.value = []
    declaratoriasCatalogo.value = []
    atencionesResumen.value = []
    entregas.value = []
    solicitudes.value = { summary: {}, items: [], total: 0 }
    trazabilidad.value = []
    situacion.value = null
    proyeccion.value = []
    inconsistentes.value = []
    cortes.value = []
    edanes.value = []
    reporteAfectacion.value = null
  }

  function limpiarFiltros() {
    const r = rangoUltimoAnio()
    idDepartamento.value = null
    idProvincia.value = null
    idMunicipio.value = null
    idTipoEvento.value = null
    procedencia.value = null
    desde.value = r.desde
    hasta.value = r.hasta
    nivelDeclaratoria.value = null
    tipoDeclaratoria.value = null
    provMunicipioIds.value = null
    /* Default del módulo: histórico completo (Todos). */
    incluirHistorico.value = true
    reportePeriodos.value = {}
    reporteSoloConDatos.value = false
    reporteModulosSel.value = []
    reporteAgrupacion.value = 'tipo_evento'
    reporteTiposEventoSel.value = []
    reporteCategoriasSel.value = []
    categoriaSeleccionada.value = null
    limpiarDatos()
  }

  /** Cambia el modo Aprobados/Todos. Limpia los datasets cargados para
      que tablas, KPIs y "Excel completo" no mezclen cifras de ambos
      modos; recarga el catálogo de eventos y la pestaña activa. */
  async function setIncluirHistorico(v: boolean) {
    if (incluirHistorico.value === v) return
    incluirHistorico.value = v
    limpiarDatos()
    await cargarEventosFiltro(true)
    await cargarTab()
  }

  return {
    /* filtros */
    idDepartamento, idProvincia, idMunicipio, idTipoEvento, procedencia, desde, hasta,
    nivelDeclaratoria, tipoDeclaratoria, incluirHistorico, setIncluirHistorico,
    provMunicipioIds, cargarProvMunicipios, limpiarFiltros, qafectacion, qReporteAfectacion,
    /* estado */
    tab, estados, cargando, geoScope, fechaCorte, fuente, eventosFiltro, cargarEventosFiltro,
    /* datos */
    indicadores, porDepto, porEvento, porMunicipio, declaratorias, declaratoriasCatalogo, atencionesResumen,
    entregas, solicitudes, trazabilidad, situacion, proyeccion, inconsistentes, cortes, edanes,
    catalogoModulos, reporteAfectacion, reporteAgrupacion, reporteModulosSel, reportePeriodos, reporteSoloConDatos,
    reporteTiposEventoSel, reporteCategoriasSel, categoriaSeleccionada, categoriasFiltro,
    catalogoTiposEvento, idEventoActivo, idsEventosDeCategoria,
    /* acciones */
    cargarTab, cargarIndicadores, cargarSituacion, cargarPorDepto, cargarPorEvento,
    cargarPorMunicipio, cargarDeclaratorias, cargarAtenciones, cargarProyeccion, cargarCalidad,
    cargarEdanes, cargarCatalogoModulos, cargarReporteAfectacion, cargarCatalogoTiposEvento,
    cargarCategoriasFiltro
  }
})
