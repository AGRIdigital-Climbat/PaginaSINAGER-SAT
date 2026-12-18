import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { ondApi, type Qafectacion } from '../api/ond'
import { catalogosService } from '../../api/catalogos'
import { rangoUltimoAnio } from '../../utils/fechas'
import { toCamelCase } from '../../utils/camelCase'
import { numberOrNull } from '../utils/columnas'
import type {
  OndFilaDepto, OndFilaEvento, OndFilaMunicipio, OndFilaDinamica,
  OndIndicadores, OndInconsistente, OndProyeccion, OndSituacion,
  OndSolicitudPendiente, OndTrazabilidad, OndDeclaratoriaTipoCatalogo,
  OndModuloReporte, OndReporteAfectacionData, OndFilaAgrupada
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

  /* La API actual sí acepta `id_provincia` y se envía en la query. Este
     listado sólo respalda los endpoints que aún no lo aceptan
     (trazabilidad, proyección y solicitudes), donde se recorta en cliente. */
  const provMunicipioIds = ref<number[] | null>(null)

  const tab = ref<OndTabId>('edan')

  /* ── Datos ─────────────────────────────────────────────────────── */
  const indicadores = ref<OndIndicadores | null>(null)
  const porDepto = ref<OndFilaDepto[]>([])
  const porProvincia = ref<OndFilaAgrupada[]>([])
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

  const estados = ref<Record<string, { cargando: boolean; error: string }>>({
    indicadores: VACIO(), porDepto: VACIO(), porProvincia: VACIO(), porEvento: VACIO(), porMunicipio: VACIO(),
    declaratorias: VACIO(), atencionesResumen: VACIO(), entregas: VACIO(),
    solicitudes: VACIO(), trazabilidad: VACIO(), situacion: VACIO(),
    proyeccion: VACIO(), inconsistentes: VACIO(), cortes: VACIO(), edanes: VACIO(),
    catalogoModulos: VACIO(), reporteAfectacion: VACIO(),
    catalogoTiposEvento: VACIO(), catalogoCategoriasEvento: VACIO()
  })

  /* Opciones canónicas de los selects: MD §5.2 (endpoints públicos). */
  const eventosFiltro = ref<Array<{ id: number; nombre: string; categoria?: string }>>([])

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

  /* ── Criterio de la barra: `agrupar_por` elige QUÉ filtro se envía ───
     MD §4/§6: el modo «Tipo de evento» manda `id_tipo_evento`; el modo
     «Categoría de evento» manda `categoria` con el nombre canónico, sin
     expandirlo a IDs. `registros` manda siempre el modo Aprobados/Todos
     y `incluir_historico` se conserva como compatibilidad (MD §4.1).
     Así todas las pestañas reciben exactamente el mismo criterio. */
  function qafectacion(): Qafectacion {
    return {
      desde: desde.value || null,
      hasta: hasta.value || null,
      id_departamento: idDepartamento.value,
      id_provincia: idProvincia.value,
      id_municipio: idMunicipio.value,
      procedencia: procedencia.value,
      id_tipo_evento: reporteAgrupacion.value === 'tipo_evento' ? idTipoEvento.value : null,
      categoria: reporteAgrupacion.value === 'categoria' ? categoriaSeleccionada.value : null,
      registros: incluirHistorico.value ? 'todos' : 'aprobados',
      incluir_historico: incluirHistorico.value
    }
  }

  /** Secciones que no aceptan procedencia (atenciones). */
  function qSinProcedencia(): Qafectacion {
    const q = qafectacion()
    delete q.procedencia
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
  /** `/indicadores` puede devolver 0 donde el orquestador registra el campo
   *  como sin datos. Se contrasta con `resumen_nacional.disponibilidad` para
   *  que las tarjetas KPI sean coherentes con el reporte oficial. */
  function aplicarDisponibilidadReporte(base: any, resumen: any) {
    if (!base || !resumen) return base
    const out = { ...base }
    const disp = resumen.disponibilidad || {}
    for (const [campo, info] of Object.entries(disp) as any) {
      const estado = info?.estado
      if (estado === 'sin_registros' || estado === 'no_disponible') out[campo] = null
      else if (estado === 'cero_reportado') out[campo] = 0
      else if (resumen[campo] !== undefined) out[campo] = resumen[campo]
    }
    return out
  }

  async function cargarIndicadores() {
    await asegurarProvincia()
    setEst('indicadores', { cargando: true, error: '' })
    try {
      const q = qafectacion()
      const [base, reporteKpi] = await Promise.allSettled([
        ondApi.indicadores(q),
        ondApi.reporteAfectacion({
          ...q,
          modulo: ['general', 'resumen_nacional'],
          agrupar_por: reporteAgrupacion.value,
          incluir_catalogos: false,
          incluir_alertas: false
        })
      ])
      const b: any = base.status === 'fulfilled' ? base.value.data : null
      const r: any = reporteKpi.status === 'fulfilled' ? reporteKpi.value.data?.resumen_nacional : null
      indicadores.value = aplicarDisponibilidadReporte(b, r)
      if (base.status === 'rejected') setEst('indicadores', { error: String((base.reason as any)?.message || 'Error') })
    }
    catch (e: any) { setEst('indicadores', { error: e?.message || 'Error' }) }
    finally { setEst('indicadores', { cargando: false }) }
  }

  async function cargarSituacion() {
    setEst('situacion', { cargando: true, error: '' })
    try {
      /* Corte por defecto: la fecha de la última actualización de la base. */
      situacion.value = (await ondApi.situacionNacional({
        registros: incluirHistorico.value ? 'todos' : 'aprobados',
        incluir_historico: incluirHistorico.value
      })).data
    } catch (e: any) { setEst('situacion', { error: e?.message || 'Error' }) }
    finally { setEst('situacion', { cargando: false }) }
  }

  async function cargarPorDepto() {
    setEst('porDepto', { cargando: true, error: '' })
    try { porDepto.value = filtrarDatosClient((await ondApi.porDepartamento(qafectacion())).data || [], { geo: true }) }
    catch (e: any) { setEst('porDepto', { error: e?.message || 'Error' }) }
    finally { setEst('porDepto', { cargando: false }) }
  }

  async function cargarPorProvincia() {
    setEst('porProvincia', { cargando: true, error: '' })
    try { porProvincia.value = filtrarDatosClient((await ondApi.porProvincia(qafectacion())).data || [], { geo: true }) }
    catch (e: any) { setEst('porProvincia', { error: e?.message || 'Error' }) }
    finally { setEst('porProvincia', { cargando: false }) }
  }

  async function cargarPorEvento() {
    setEst('porEvento', { cargando: true, error: '' })
    try {
      /* MD §6: `/afectacion/por-evento` cambia su forma según `agrupar_por`. */
      porEvento.value = filtrarDatosClient((await ondApi.porEvento({ ...qafectacion(), agrupar_por: reporteAgrupacion.value })).data || [], { geo: true })
    }
    catch (e: any) { setEst('porEvento', { error: e?.message || 'Error' }) }
    finally { setEst('porEvento', { cargando: false }) }
  }

  async function cargarPorMunicipio() {
    await asegurarProvincia()
    setEst('porMunicipio', { cargando: true, error: '' })
    try { porMunicipio.value = filtrarDatosClient((await ondApi.porMunicipio(qafectacion())).data || [], { geo: true }) }
    catch (e: any) { setEst('porMunicipio', { error: e?.message || 'Error' }) }
    finally { setEst('porMunicipio', { cargando: false }) }
  }

  function eventoIds(r: any): number[] {
    const raw = [
      r?.id_tipo_evento, r?.idTipoEvento,
      r?.tipo_evento?.id, r?.tipoEvento?.id,
      r?.evento?.id, r?.evento_id, r?.eventoId,
      r?.amenaza_id, r?.amenazaId, r?.amenaza?.id,
      r?.id_evento, r?.idEvento, r?.id_evento_rida, r?.idEventoRida
    ]
    return [...new Set(raw.map(Number).filter((n: any) => Number.isFinite(n) && n > 0))]
  }

  /** IDs del criterio activo. Se usa como respaldo en endpoints que todavía
   *  no aceptan `categoria` o no aceptan valores repetidos de `id_tipo_evento`. */
  function idsCriterioEvento(): number[] {
    if (reporteAgrupacion.value === 'tipo_evento') {
      return idTipoEvento.value == null ? [] : [Number(idTipoEvento.value)]
    }
    if (!categoriaSeleccionada.value) return []
    return eventosFiltro.value
      .filter((e: any) => String(e?.categoria || '').trim() === String(categoriaSeleccionada.value).trim())
      .map(e => Number(e.id))
      .filter(id => Number.isFinite(id) && id > 0)
  }

  function filtrarEventoClient<T extends Record<string, any>>(rows: T[], estricto = false): T[] {
    const ids = idsCriterioEvento()
    if (!ids.length) return rows
    const permitidos = new Set(ids)
    return rows.filter(r => {
      const propios = eventoIds(r)
      if (!propios.length) return !estricto
      return propios.some(id => permitidos.has(id))
    })
  }

  async function asegurarProvincia(): Promise<void> {
    if (idProvincia.value != null && idDepartamento.value != null && !provMunicipioIds.value?.length) {
      await cargarProvMunicipios(Number(idProvincia.value), Number(idDepartamento.value))
    }
  }

  /* ── Filtro territorial en CLIENTE (solo respaldo) ────────────────
     La query ya manda `id_departamento`, `id_provincia` e `id_municipio`
     a los endpoints que los aceptan (MD §4.1). Estos endpoints aún no
     los aceptan todos: trazabilidad, proyección y solicitudes. Para que
     «todo se ajuste» también ahí se recorta en el navegador. Con
     `estricto` se eliminan las filas sin identificador geográfico;
     sin él se conservan (filas dinámicas sin esquema). */
  function geoMuniId(r: any): number | null {
    const n = Number(r?.id_municipio ?? r?.idMunicipio ?? r?.municipio?.id)
    return Number.isFinite(n) && n > 0 ? n : null
  }
  function geoProvinciaId(r: any): number | null {
    const n = Number(r?.id_provincia ?? r?.idProvincia ?? r?.provincia?.id)
    return Number.isFinite(n) && n > 0 ? n : null
  }
  function geoDeptoId(r: any): number | null {
    const n = Number(r?.id_departamento ?? r?.idDepartamento ?? r?.departamento?.id)
    return Number.isFinite(n) && n > 0 ? n : null
  }

  function filtrarGeoClient<T extends Record<string, any>>(rows: T[], estricto = false): T[] {
    let out = rows
    if (idDepartamento.value != null) {
      const d = Number(idDepartamento.value)
      out = out.filter(r => { const id = geoDeptoId(r); return id == null ? !estricto : id === d })
    }
    if (idProvincia.value != null && idMunicipio.value == null) {
      const p = Number(idProvincia.value)
      out = out.filter(r => {
        const id = geoProvinciaId(r)
        if (id != null) return id === p
        return provinciaActiva.value ? recortarPorProvincia([r]).length > 0 : !estricto
      })
    }
    if (idMunicipio.value != null) {
      const m = Number(idMunicipio.value)
      out = out.filter(r => { const id = geoMuniId(r); return id == null ? !estricto : id === m })
    } else if (provinciaActiva.value) {
      out = recortarPorProvincia(out)
    }
    return out
  }

  /** Aplica los respaldos locales necesarios para que la pantalla completa
   *  refleje el criterio seleccionado, sin alterar datasets ya agrupados. */
  function filtrarDatosClient<T extends Record<string, any>>(
    rows: T[],
    opt: { geo?: boolean; evento?: boolean; estricto?: boolean } = {}
  ): T[] {
    let out = rows
    if (opt.evento) out = filtrarEventoClient(out, !!opt.estricto)
    if (opt.geo) out = filtrarGeoClient(out, !!opt.estricto)
    return out
  }

  async function cargarDeclaratorias() {
    await asegurarProvincia()
    setEst('declaratorias', { cargando: true, error: '' })
    try {
      const resp = await ondApi.declaratorias({ ...qafectacion(), nivel: nivelDeclaratoria.value, tipo: tipoDeclaratoria.value })
      declaratorias.value = filtrarDatosClient(resp.data || [], { geo: true, evento: true })
      declaratoriasCatalogo.value = (resp.catalogo_tipos || []) as OndDeclaratoriaTipoCatalogo[]
    } catch (e: any) { setEst('declaratorias', { error: e?.message || 'Error' }) }
    finally { setEst('declaratorias', { cargando: false }) }
  }

  async function cargarAtenciones() {
    await asegurarProvincia()
    for (const k of ['atencionesResumen', 'entregas', 'solicitudes', 'trazabilidad']) setEst(k, { cargando: true, error: '' })
    const p = qSinProcedencia()
    try { atencionesResumen.value = filtrarDatosClient((await ondApi.atencionesResumen(p)).data || [], { geo: true, evento: true }) }
    catch (e: any) { setEst('atencionesResumen', { error: e?.message || 'Error' }) }
    finally { setEst('atencionesResumen', { cargando: false }) }
    try { entregas.value = filtrarDatosClient((await ondApi.atencionesEntregas(p)).data || [], { geo: true, evento: true }) }
    catch (e: any) { setEst('entregas', { error: e?.message || 'Error' }) }
    finally { setEst('entregas', { cargando: false }) }
    try {
      /* El endpoint de solicitudes aún no expone el evento asociado. Para no
         mezclar criterios, se limita a municipios afectados por el criterio
         vigente y luego se recorta territorio/fecha en cliente. */
      if (!porMunicipio.value.length) await cargarPorMunicipio()
      const municipiosEvento = new Set(porMunicipio.value.map(x => geoMuniId(x)).filter(Boolean) as number[])
      const criterioActivo = idsCriterioEvento().length > 0
      const resp = (await ondApi.solicitudesPendientes({
        hasta: hasta.value || null,
        id_departamento: idDepartamento.value,
        id_provincia: idProvincia.value,
        registros: incluirHistorico.value ? 'todos' : 'aprobados',
        incluir_historico: incluirHistorico.value
      })).data
      let items = filtrarGeoClient(resp?.items || [], true)
      if (criterioActivo) items = items.filter((x: any) => {
        const id = geoMuniId(x)
        return id !== null && municipiosEvento.has(id)
      })
      const municipios = new Set(items.map(x => geoMuniId(x)).filter(Boolean) as number[])
      const sumaConocida = (campo: string) => {
        let total: number | null = null
        for (const x of items) {
          const v = (x as any)[campo]
          if (v === null || v === undefined || v === '' || v === '-' || v === '—') continue
          const n = Number(v)
          if (Number.isFinite(n)) total = (total ?? 0) + n
        }
        return total
      }
      solicitudes.value = {
        summary: {
          municipios: municipios.size,
          familias_damnificadas: sumaConocida('familias_damnificadas'),
          comunidades: sumaConocida('comunidades')
        },
        items,
        total: items.length
      }
    }
    catch (e: any) { setEst('solicitudes', { error: e?.message || 'Error' }) }
    finally { setEst('solicitudes', { cargando: false }) }
    try {
      /* `/atenciones/trazabilidad` aún no admite categorías ni IDs repetidos:
         se consulta cada evento del criterio y se unifica en cliente. */
      const ids = idsCriterioEvento()
      const llamadas = ids.length
        ? ids.map(id => ondApi.trazabilidad({ ...qSinProcedencia(), id_tipo_evento: id, categoria: null }))
        : [ondApi.trazabilidad(qSinProcedencia())]
      const resultados = await Promise.allSettled(llamadas)
      const trazas: any[] = []
      for (const r of resultados) {
        if (r.status === 'fulfilled' && Array.isArray(r.value.data)) trazas.push(...r.value.data)
        else if (r.status === 'rejected') setEst('trazabilidad', { error: (r.reason as any)?.message || 'Error' })
      }
      const porAmenaza = new Map<string, any>()
      for (const t of trazas) {
        const k = `${t.id_municipio ?? t.municipio?.id ?? ''}:${t.amenaza_id ?? t.amenaza?.id ?? t.amenaza_nombre ?? ''}`
        const prev = porAmenaza.get(k)
        if (!prev) { porAmenaza.set(k, { ...t }); continue }
        for (const campo of ['familias_registradas', 'familias_atendidas']) {
          const a = Number((prev as any)[campo] || 0); const b = Number((t as any)[campo] || 0)
          ;(prev as any)[campo] = a + b
        }
        const reg = Number(prev.familias_registradas || 0)
        prev.porcentaje_cobertura = reg > 0 ? Math.round((Number(prev.familias_atendidas || 0) / reg) * 1000) / 10 : 0
      }
      trazabilidad.value = filtrarDatosClient([...porAmenaza.values()], { geo: true, estricto: true })
    } catch (e: any) { setEst('trazabilidad', { error: e?.message || 'Error' }) }
    finally { setEst('trazabilidad', { cargando: false }) }
  }

  function mayorRiesgo(actual: string | null, nueva: string | null): string | null {
    const orden: Record<string, number> = { bajo: 1, moderado: 2, medio: 2, alto: 3 }
    const a = orden[String(actual || '').toLowerCase()] || 0
    const b = orden[String(nueva || '').toLowerCase()] || 0
    return b > a ? nueva : actual
  }

  async function cargarProyeccion() {
    await asegurarProvincia()
    setEst('proyeccion', { cargando: true, error: '' })
    try {
      /* `/proyeccion-riesgo` todavía no acepta `categoria` ni varios
         `id_tipo_evento`; para una categoría se consulta cada evento del
         catálogo y se unifica la recurrencia por municipio. */
      const ids = idsCriterioEvento()
      const llamadas = ids.length
        ? ids.map(id => ondApi.proyeccionRiesgo({ id_tipo_evento: id, registros: qafectacion().registros, todos: true }))
        : [ondApi.proyeccionRiesgo({ ...qSinProcedencia(), id_tipo_evento: null, categoria: null })]
      const resultados = await Promise.allSettled(llamadas)
      const agrupado = new Map<string, any>()
      let primerError = ''
      for (const r of resultados) {
        if (r.status === 'rejected') { primerError = primerError || String((r.reason as any)?.message || 'Error'); continue }
        for (const row of (r.value.data || []) as any[]) {
          const id = geoMuniId(row) ?? String(row.municipio_nombre || '')
          const k = String(id)
          const prev = agrupado.get(k)
          if (!prev) {
            agrupado.set(k, {
              ...row,
              recurrencia_eventos: numberOrNull(row.recurrencia_eventos) ?? 0,
              nivel_riesgo: row.nivel_riesgo || null,
              senamhi_disponible: !!row.senamhi_disponible
            })
            continue
          }
          prev.recurrencia_eventos += numberOrNull(row.recurrencia_eventos) ?? 0
          prev.nivel_riesgo = mayorRiesgo(prev.nivel_riesgo, row.nivel_riesgo)
          prev.senamhi_disponible = prev.senamhi_disponible || !!row.senamhi_disponible
        }
      }
      if (primerError) setEst('proyeccion', { error: primerError })
      proyeccion.value = filtrarGeoClient([...agrupado.values()], true)
    } catch (e: any) { setEst('proyeccion', { error: e?.message || 'Error' }) }
    finally { setEst('proyeccion', { cargando: false }) }
  }

  async function cargarCalidad() {
    await asegurarProvincia()
    for (const k of ['inconsistentes', 'cortes']) setEst(k, { cargando: true, error: '' })
    try {
      /* El endpoint de auditoría ya aplica rango/categoría, pero puede dejar
         de aplicar evento/provincia. Se contrasta cada localidad con el
         dataset EDAN filtrado por la barra; así la auditoría refleja el
         mismo universo que las tablas y KPIs. */
      if (!porMunicipio.value.length) await cargarPorMunicipio()
      const localidades = new Set(porMunicipio.value.map((x: any) => x.id_edan_localidad).filter((x: any) => x != null))
      const rows = (await ondApi.inconsistentes(qafectacion())).data || []
      inconsistentes.value = filtrarDatosClient(rows.filter((r: any) => localidades.has(r.id_edan_localidad)), { geo: true, evento: true })
    }
    catch (e: any) { setEst('inconsistentes', { error: e?.message || 'Error' }) }
    finally { setEst('inconsistentes', { cargando: false }) }
    try { cortes.value = filtrarDatosClient((await ondApi.cortes(qafectacion())).data || [], { geo: true, evento: true }) }
    catch (e: any) { setEst('cortes', { error: e?.message || 'Error' }) }
    finally { setEst('cortes', { cargando: false }) }
  }

  /** EDAN consolidado (pestaña 'edan'): espejo público de /edan/detallado.
      Camelifica la respuesta para que la tabla compartida la consuma igual
      que en la ruta autenticada, y recorta por provincia (el endpoint solo
      conoce departamento/municipio). */
  async function cargarEdanes() {
    await asegurarProvincia()
    setEst('edanes', { cargando: true, error: '' })
    try {
      /* El espejo de EDAN acepta departamento, municipio y evento único, pero
         todavía no `categoria` ni provincia. Se corrige en cliente para que
         la pestaña no muestre EDAN ajenos al criterio de la barra. */
      const ids = idsCriterioEvento()
      const llamadas = ids.length
        ? ids.map(id => ondApi.edanesDetallado({ ...qafectacion(), id_tipo_evento: id, categoria: null }))
        : [ondApi.edanesDetallado(qafectacion())]
      const resultados = await Promise.allSettled(llamadas)
      const porId = new Map<string, any>()
      let primerError = ''
      for (const r of resultados) {
        if (r.status === 'rejected') { primerError = primerError || String((r.reason as any)?.message || 'Error'); continue }
        for (const row of ((r.value as any)?.data || [])) {
          const e = toCamelCase(row)
          porId.set(String(e.idEdan ?? e.id ?? `${e.codigoEdan}-${e.idTipoEvento}`), e)
        }
      }
      if (primerError) setEst('edanes', { error: primerError })
      edanes.value = filtrarDatosClient([...porId.values()], { geo: true, evento: true, estricto: true })
    } catch (e: any) { setEst('edanes', { error: e?.message || 'Error' }) }
    finally { setEst('edanes', { cargando: false }) }
  }

  /** Carga (o recarga) TODAS las secciones de la pestaña activa. */
  function qReporteAfectacion(extra: Record<string, any> = {}) {
    /* Misma query que usa la carga y la URL copiada: filtros de la barra
       más `agrupar_por` (MD §6). Sin módulo = todas las secciones. */
    const q: Record<string, any> = {
      ...qafectacion(),
      agrupar_por: reporteAgrupacion.value
    }
    if (reporteModulosSel.value.length) q.modulo = [...reporteModulosSel.value]
    const periodos = Object.entries(reportePeriodos.value)
      /* Un período a medias es inválido (HTTP 422, MD §4.3): sólo se envía
         cuando ambas fechas están completas. */
      .filter(([, p]) => p && p.desde && p.hasta)
      .map(([codigo, p]) => `${codigo}:${p.desde}:${p.hasta}`)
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

  /** Catálogo canónico `edan.tipo_evento` (MD §5.2): el select de eventos
      ya no depende de que el evento tenga filas en el rango visible. */
  let eventosPromesa: Promise<void> | null = null
  async function cargarEventosFiltro(forzar = false) {
    if (eventosFiltro.value.length && !forzar) return
    if (eventosPromesa && !forzar) return eventosPromesa
    eventosPromesa = (async () => {
    setEst('catalogoTiposEvento', { cargando: true, error: '' })
    try {
      const r = await ondApi.catalogoTiposEvento()
      eventosFiltro.value = (r.data || [])
        .map((x: any) => ({
          id: Number(x?.id ?? x?.id_tipo_evento),
          nombre: String(x?.nombre ?? '').trim(),
          categoria: String(x?.categoria ?? '').trim() || undefined
        }))
        .filter((x: any) => Number.isFinite(x.id) && x.id > 0 && x.nombre)
        .sort((a: any, b: any) => a.nombre.localeCompare(b.nombre, 'es'))
      /* Si el evento elegido desaparece del catálogo, vuelve a «Todos». */
      if (idTipoEvento.value != null && !eventosFiltro.value.some(e => e.id === idTipoEvento.value)) {
        idTipoEvento.value = null
      }
    } catch (e: any) {
      setEst('catalogoTiposEvento', { error: e?.message || 'No se pudo cargar el catálogo de tipos de evento' })
    } finally {
      setEst('catalogoTiposEvento', { cargando: false })
    }
    })()
    try { await eventosPromesa } finally { eventosPromesa = null }
  }

  /** Catálogo canónico de categorías (MD §5.2), sin derivaciones
      silenciosas desde datos con filtros aplicados. */
  let categoriasPromesa: Promise<void> | null = null
  async function cargarCategoriasFiltro(forzar = false) {
    if (categoriasFiltro.value.length && !forzar) return
    if (categoriasPromesa && !forzar) return categoriasPromesa
    categoriasPromesa = (async () => {
    setEst('catalogoCategoriasEvento', { cargando: true, error: '' })
    try {
      const r = await ondApi.catalogoCategoriasEvento()
      categoriasFiltro.value = [...new Set((r.data || [])
        .map((x: any) => String(x?.nombre ?? '').trim())
        .filter(Boolean))]
        .sort((a: string, b: string) => a.localeCompare(b, 'es'))
      /* Si la categoría elegida ya no está en el catálogo, vuelve a «Todas». */
      if (categoriaSeleccionada.value && !categoriasFiltro.value.includes(categoriaSeleccionada.value)) {
        categoriaSeleccionada.value = null
      }
    } catch (e: any) {
      setEst('catalogoCategoriasEvento', { error: e?.message || 'No se pudo cargar el catálogo de categorías de evento' })
    } finally {
      setEst('catalogoCategoriasEvento', { cargando: false })
    }
    })()
    try { await categoriasPromesa } finally { categoriasPromesa = null }
  }

  let catalogoFiltrosPromesa: Promise<void> | null = null
  async function cargarCatalogosFiltros(forzar = false) {
    if (catalogoFiltrosPromesa && !forzar) return catalogoFiltrosPromesa
    catalogoFiltrosPromesa = (async () => {
      await Promise.all([cargarEventosFiltro(forzar), cargarCategoriasFiltro(forzar)])
    })()
    try { await catalogoFiltrosPromesa } finally { catalogoFiltrosPromesa = null }
  }

  async function cargarReporteAfectacion() {
    setEst('reporteAfectacion', { cargando: true, error: '' })
    try {
      const r = await ondApi.reporteAfectacion(qReporteAfectacion())
      /* Los catálogos de la barra vienen de sus endpoints canónicos; el
         `catalogos` del orquestador es auxiliar del dataset, no la fuente
         de los selects (puede venir filtrado). */
      reporteAfectacion.value = (r.data || null) as any
    } catch (e: any) {
      setEst('reporteAfectacion', { error: e?.message || 'Error al generar reporte de afectación' })
      reporteAfectacion.value = null
    } finally {
      setEst('reporteAfectacion', { cargando: false })
    }
  }

  async function cargarTab(t: OndTabId = tab.value) {
    /* Los catálogos alimentan los respaldos de categoría en endpoints que
       aún no aceptan `categoria` (EDAN, trazabilidad, proyección). */
    await cargarCatalogosFiltros()
    switch (t) {
      case 'situacion': return Promise.all([cargarIndicadores(), cargarSituacion(), cargarPorEvento(), cargarPorMunicipio()])
      case 'deptamento': return Promise.all([cargarIndicadores(), cargarPorDepto(), cargarPorProvincia()])
      case 'evento': return Promise.all([cargarIndicadores(), cargarPorEvento(), cargarPorMunicipio()])
      case 'municipio': return Promise.all([cargarIndicadores(), cargarPorMunicipio()])
      case 'declaratorias': return Promise.all([cargarIndicadores(), cargarDeclaratorias()])
      case 'atenciones': return Promise.all([cargarIndicadores(), cargarAtenciones()])
      case 'proyeccion': return Promise.all([cargarIndicadores(), cargarProyeccion()])
      case 'calidad': return Promise.all([cargarIndicadores(), cargarCalidad()])
      case 'edan': return Promise.all([cargarIndicadores(), cargarEdanes()])
      case 'reporte': return Promise.all([cargarIndicadores(), cargarCatalogoModulos(), cargarCatalogosFiltros(), cargarReporteAfectacion()])
    }
  }

  /** Vacía los datasets cacheados (tablas, KPIs y "Excel completo") para
      no mezclar cifras de modos o filtros distintos. */
  function limpiarDatos() {
    indicadores.value = null
    porDepto.value = []
    porProvincia.value = []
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
      que tablas, KPIs y «Excel completo» no mezclen cifras de ambos modos
      y recarga la pestaña activa. Los catálogos no dependen del modo. */
  async function setIncluirHistorico(v: boolean) {
    if (incluirHistorico.value === v) return
    incluirHistorico.value = v
    limpiarDatos()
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
    indicadores, porDepto, porProvincia, porEvento, porMunicipio, declaratorias, declaratoriasCatalogo, atencionesResumen,
    entregas, solicitudes, trazabilidad, situacion, proyeccion, inconsistentes, cortes, edanes,
    catalogoModulos, reporteAfectacion, reporteAgrupacion, reporteModulosSel, reportePeriodos, reporteSoloConDatos,
    reporteTiposEventoSel, reporteCategoriasSel, categoriaSeleccionada, categoriasFiltro,
    idsCriterioEvento, filtrarDatosClient, asegurarProvincia,
    /* acciones */
    cargarTab, cargarIndicadores, cargarSituacion, cargarPorDepto, cargarPorProvincia, cargarPorEvento,
    cargarPorMunicipio, cargarDeclaratorias, cargarAtenciones, cargarProyeccion, cargarCalidad,
    cargarEdanes, cargarCatalogoModulos, cargarReporteAfectacion,
    cargarCategoriasFiltro, cargarCatalogosFiltros
  }
})
