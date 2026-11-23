import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth'
import { dashboardEdanService } from '../api/dashboardEdan'
import type {
  DashboardFilters,
  DashboardResumen,
  GeograficoRow,
  AgriculturaRow,
  PecuarioRow,
  LocalidadDocumento,
  SeccionRow,
  LocalidadPlana
} from '../types/dashboardEdan'
import { alcanceResumen } from '../utils/scope'
import { rangoUltimoAnio, parseFechaLocal } from '../utils/fechas'
import { contadoresFormularios, graficasFormularios } from '../api/resumenEdan'
import type { ContadoresFormularios, GraficaServidor } from '../api/resumenEdan'

export type DashboardTab = 'resumen' | 'impactos' | 'datos'

/** Tarjetas de resumen → tablas que responden al número mostrado. */
export type KpiKey = 'evaluaciones' | 'items' | 'poblacion' | 'familiasAfectadas' | 'familiasDamnificadas' | 'fotos'

export interface ItemRow {
  doc: LocalidadDocumento
  it: any
  idx: number
  pillId: string
  pillLabel: string
  seccionLabel: string
  detalle: string
  fotos: number
}

export interface SeccionMetrica {
  field: string
  label: string
}

/** Grano mínimo de impacto: una sección del documento (array o objeto único). */
export interface Granule {
  key: string
  label: string
  metricas: SeccionMetrica[]
  /** Campo que describe el ítem en la tabla de detalle. */
  detalleField: string
  /** true si la sección es un objeto único (no array). */
  objeto?: boolean
  /** Flag `imp_*` (camelCase) que confirma su existencia en el documento. */
  flag?: string
}

/** Píldora (grupo) = página 03–11 del wizard EDAN. Contiene 1–3 sub-secciones. */
export interface SeccionImpacto {
  id: string
  label: string
  color: string
  secciones: Granule[]
}

export const SECCIONES_IMPACTO: SeccionImpacto[] = [
  {
    id: 'poblacion', label: 'Impacto en la población', color: '#0ea5e9',
    secciones: [
      {
        key: 'impactoPoblacion', label: 'Impacto en la población',
        metricas: [
          { field: 'fallecidos', label: 'Fallecidos' },
          { field: 'heridos', label: 'Heridos' },
          { field: 'desaparecidos', label: 'Desaparecidos' }
        ],
        detalleField: 'rango'
      },
      {
        key: 'necesidadPrimeraRespuesta', label: 'Primera respuesta',
        metricas: [],
        detalleField: 'observaciones',
        objeto: true,
        flag: 'impPrimeraRespuesta'
      }
    ]
  },
  {
    id: 'salud', label: 'Impacto en la salud', color: '#ef4444',
    secciones: [
      {
        key: 'establecimientosSalud', label: 'Establecimientos de salud',
        metricas: [
          { field: 'medicosAfectados', label: 'Médicos afectados' },
          { field: 'enfermerasAfectados', label: 'Enfermeras afectadas' },
          { field: 'otrosAfectados', label: 'Otros afectados' }
        ],
        detalleField: 'nombreEstablecimiento'
      },
      {
        key: 'necesidadSalud', label: 'Necesidades de salud',
        metricas: [{ field: 'numeroPersonas', label: 'Personas' }],
        detalleField: 'otrasNecesidades',
        objeto: true,
        flag: 'impNecesidadSalud'
      }
    ]
  },
  {
    id: 'infraestructura', label: 'Impacto en infraestructuras', color: '#3b82f6',
    secciones: [
      {
        key: 'danosViales', label: 'Vías y puentes',
        metricas: [{ field: 'kmDanio', label: 'Km dañados' }],
        detalleField: 'tramo'
      },
      {
        key: 'danosInfraPublica', label: 'Infraestructura pública',
        metricas: [],
        detalleField: 'tipoEstructura'
      }
    ]
  },
  {
    id: 'servicios', label: 'Impacto en servicios básicos', color: '#f97316',
    secciones: [
      {
        key: 'serviciosBasicos', label: 'Servicios básicos',
        metricas: [],
        detalleField: 'tipo'
      }
    ]
  },
  {
    id: 'educacion', label: 'Impacto en educación', color: '#8b5cf6',
    secciones: [
      {
        key: 'unidadesEducativas', label: 'Unidades educativas',
        metricas: [
          { field: 'estudiantes', label: 'Estudiantes' },
          { field: 'profesores', label: 'Profesores' },
          { field: 'administrativos', label: 'Administrativos' }
        ],
        detalleField: 'nombreEstablecimiento'
      }
    ]
  },
  {
    id: 'vivienda', label: 'Impacto en viviendas', color: '#22c55e',
    secciones: [
      {
        key: 'danosVivienda', label: 'Viviendas',
        metricas: [
          { field: 'danoParcial', label: 'Daño parcial' },
          { field: 'danoTotal', label: 'Daño total' }
        ],
        detalleField: 'comunidad'
      }
    ]
  },
  {
    id: 'agropecuario', label: 'Impacto agropecuario', color: '#eab308',
    secciones: [
      {
        key: 'danosAgricultura', label: 'Agricultura',
        metricas: [
          { field: 'hectareasAfectadas', label: 'Ha afectadas' },
          { field: 'hectareasPerdidas', label: 'Ha perdidas' }
        ],
        detalleField: 'tipoCultivo'
      },
      {
        key: 'danosPecuarios', label: 'Pecuario',
        metricas: [
          { field: 'animalesAfectados', label: 'Animales afectados' },
          { field: 'animalesMuertos', label: 'Animales muertos' }
        ],
        detalleField: 'especie'
      },
      {
        key: 'infraProductiva', label: 'Infraestructura productiva',
        metricas: [
          { field: 'danoParcial', label: 'Daño parcial' },
          { field: 'danoTotal', label: 'Daño total' }
        ],
        detalleField: 'tipo'
      }
    ]
  },
  {
    id: 'proteccion', label: 'Necesidades de protección', color: '#ec4899',
    secciones: [
      {
        key: 'proteccion', label: 'Protección',
        metricas: [
          { field: 'mujeres', label: 'Mujeres' },
          { field: 'hombres', label: 'Hombres' },
          { field: 'total', label: 'Total' }
        ],
        detalleField: 'grupo'
      }
    ]
  },
  {
    id: 'necesidades', label: 'Necesidades humanitarias', color: '#64748b',
    secciones: [
      {
        key: 'necesidadHumanitaria', label: 'Necesidades humanitarias',
        metricas: [],
        detalleField: '',
        objeto: true,
        flag: 'impNecesidadHumanitaria'
      }
    ]
  }
]

/**
 * Orden de las gráficas del tab Resumen (`GET /edan/resumen/formularios/graficas`).
 * Las 6 clásicas primero; después todas las afines que ofrece la API.
 * Si el server agrega gráficas nuevas, aparecen automáticamente al final
 * (ver `graficasResumen`).
 */
export const GRAFICAS_RESUMEN: string[] = [
  // Clásicas del resumen
  'estado_localidad', 'tipo_evento', 'localidades_por_departamento',
  'serie_llenado', 'localidades_por_municipio', 'vivienda_danos',
  // Estados y sincronización
  'estado_por_departamento', 'estado_por_municipio', 'estado_localidad_poblacion',
  'huerfanas_vs_consolidadas', 'sincronizacion', 'procedencia',
  // Eventos
  'grupo_evento', 'categoria_evento', 'tipo_localidad', 'tipo_evento_por_departamento',
  // Geografía y población
  'localidades_por_provincia', 'poblacion_afectada_por_departamento', 'poblacion_por_provincia',
  'familias_afectadas_por_municipio', 'familias_damnificadas_por_municipio',
  'top_localidades_poblacion', 'top_localidades_familias',
  // Serie temporal
  'serie_evento', 'serie_modificacion', 'mes_llenado', 'mes_evento',
  // Secciones y fotos
  'grupos_activos', 'secciones_activas',
  'fotos_cobertura', 'serie_fotos', 'fotos_por_municipio',
  // Usuarios
  'formularios_por_usuario'
]

/**
 * Gráficas server por píldora del tab Impactos (subset `incluir=…`).
 * La mayoría ya viene cacheada del fetch inicial de resumen; `fetchGraficas`
 * solo pide las que falten.
 */
export const GRAFICAS_POR_PILL: Record<string, string[]> = {
  poblacion: ['impacto_poblacion_total', 'impacto_por_grupo_etario', 'top_localidades_poblacion', 'apoyo_psicologico', 'reposicion_documentos'],
  salud: ['salud_por_nivel', 'salud_personal_afectado', 'salud_necesidades'],
  infraestructura: ['danos_viales_km', 'danos_viales_estado', 'infra_publica_por_tipo'],
  servicios: ['servicios_basicos'],
  educacion: ['unidades_educativas_dano', 'unidades_educativas_personas', 'unidades_educativas_impacto'],
  vivienda: ['vivienda_danos', 'vivienda_por_municipio', 'viviendas_por_tipo', 'viviendas_con_coordenadas', 'top_localidades_viviendas'],
  agropecuario: ['agricultura_totales', 'agricultura_por_cultivo', 'agricultura_por_grupo', 'pecuario_totales', 'pecuario_por_especie', 'pecuario_por_grupo', 'infra_productiva_por_tipo'],
  proteccion: ['proteccion_por_grupo_vulnerable'],
  necesidades: ['necesidades_humanitarias', 'primera_respuesta']
}

/** Números de las 6 tarjetas del dashboard (server con respaldo local). */
export interface KpisDashboard {
  evaluaciones: number
  items: number
  poblacion: number
  familiasAfectadas: number
  familiasDamnificadas: number
  fotos: number
}

export const useDashboardEdanStore = defineStore('dashboardEdan', () => {
  const auth = useAuthStore()

  const filters = ref<DashboardFilters>({})
  const activeTab = ref<DashboardTab>('resumen')
  const selectedPill = ref<string>('poblacion')
  const selectedGranule = ref<string>('impactoPoblacion')
  const activeKpi = ref<KpiKey | null>(null)

  const localidadDocs = ref<LocalidadDocumento[]>([])

  const isLoadingSecciones = ref(false)
  const error = ref<string | null>(null)

  // ─── Resumen v2: contadores + gráficas del server ───────────────────────
  const contadores = ref<ContadoresFormularios | null>(null)
  const graficas = ref<Record<string, GraficaServidor>>({})
  const isLoadingResumen = ref(false)
  const isLoadingGraficas = ref(false)
  /** true cuando contadores/gráficas fallan → el dashboard usa el cálculo local. */
  const usandoFallback = ref(false)

  let controllerSecciones: AbortController | null = null

  /** Geo bloqueada por rol (niveles con alcance fijo): 5/9 depto · 6/7/8 municipio. */
  const isLockedByRole = computed(() => auth.idRol === 5 || auth.idRol === 6 || auth.idRol === 7 || auth.idRol === 8 || auth.idRol === 9)

  /**
   * Filtros iniciales: alcance geográfico del rol (vacío para nacional;
   * rol 7 = municipio propio desde 2026-10-21) + rango de fechas por defecto
   * (1 de enero del año actual → hoy; regla de negocio acordada).
   */
  function initFilters() {
    const p = alcanceResumen()
    const r = rangoUltimoAnio()
    filters.value = {
      id_departamento: p.id_departamento ?? null,
      id_provincia: p.id_provincia ?? null,
      id_municipio: p.id_municipio ?? null,
      id_tipo_evento: null,
      id_estado: null,
      fecha_evento_desde: r.desde,
      fecha_evento_hasta: r.hasta
    }
  }

  /**
   * Parámetros AND comunes a contadores/gráficas/filtrar:
   * alcance server-offline (1-4 `{}` · 5/9 `id_departamento` · 6/8/7 municipio;
   * rol 7 pasó de `id_usuario` a municipal el 2026-10-21) + filtros UI
   * (narrowing) con fechas `YYYY-MM-DD` puro.
   */
  function paramsFiltros(): Record<string, any> {
    const p: Record<string, any> = { ...alcanceResumen() }
    const f = filters.value
    if (f.id_departamento != null) p.id_departamento = f.id_departamento
    if (f.id_provincia != null) p.id_provincia = f.id_provincia
    if (f.id_municipio != null) p.id_municipio = f.id_municipio
    if (f.id_tipo_evento != null) p.id_tipo_evento = f.id_tipo_evento
    if (f.id_estado != null) p.id_estado = f.id_estado
    if (f.fecha_evento_desde) p.fecha_evento_desde = f.fecha_evento_desde
    if (f.fecha_evento_hasta) p.fecha_evento_hasta = f.fecha_evento_hasta
    return p
  }

  /** `paramsFiltros` adaptados a `/edan/resumen/formularios/*`. */
  function paramsResumen(): Record<string, any> {
    const p = paramsFiltros()
    if (p.id_estado != null) {
      p.id_edan_localidad_estado = p.id_estado
      delete p.id_estado
    }
    const rol = Number(auth.idRol)
    p.nivel = rol === 5 || rol === 9 ? 'departamental' : rol >= 6 ? 'municipal' : 'nacional'
    p.granularidad = 'mes'
    p.rellenar_vacios = true
    p.top = 15
    return p
  }

  function clearFilters() {
    initFilters()
  }

  function abortPrevious(controller: AbortController | null): AbortController {
    controller?.abort()
    return new AbortController()
  }

  /**
   * Documentos completos de `GET /api/v2/edan/localidades/filtrar` (lazy: solo
   * tabs Datos/Impactos y export). Filtros, fechas (`YYYY-MM-DD`) y alcance
   * (rol 7 → `id_usuario`) YA van al server.
   */
  async function fetchSecciones(force = false) {
    if (localidadDocs.value.length && !force) return
    controllerSecciones = abortPrevious(controllerSecciones)
    isLoadingSecciones.value = true
    error.value = null
    try {
      const params = paramsFiltros()
      const docs = await dashboardEdanService.filtrarLocalidades(params, controllerSecciones.signal)
      localidadDocs.value = docs ?? []
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        localidadDocs.value = []
        error.value = 'Error cargando evaluaciones EDAN'
      }
    } finally {
      isLoadingSecciones.value = false
    }
  }

  /**
   * Geo/tipo/estado/fechas YA van al server para lo que el endpoint acepta
   * (`/edan/formularios`: depto/prov/municipio/fechas); `id_tipo_evento` e
   * `id_estado` NO son parámetros de ese endpoint, así que el re-chequeo aquí
   * es el filtro real para esos dos.
   */
  function estadoNombreDe(doc: LocalidadDocumento): string {
    const s = doc.estadoLocalidad ?? doc.estado
    return typeof s === 'object' ? s?.nombre || '' : String(s || '')
  }

  function filtrarDocumentos(docs: LocalidadDocumento[], f: DashboardFilters): LocalidadDocumento[] {
    const d1 = f.fecha_evento_desde ? parseFechaLocal(f.fecha_evento_desde).getTime() : 0
    const d2 = f.fecha_evento_hasta ? parseFechaLocal(f.fecha_evento_hasta).getTime() + 86399999 : 0
    return docs.filter(doc => {
      if (doc.pendienteEliminacion) return false
      if (f.id_municipio != null && f.id_municipio > 0) {
        const m = doc.municipio?.id ?? doc.municipio?.id_municipio
        if (m !== f.id_municipio) return false
      } else if (f.id_provincia != null && f.id_provincia > 0) {
        const p = doc.provincia?.id ?? doc.provincia?.id_provincia
        if (p !== f.id_provincia) return false
      } else if (f.id_departamento != null && f.id_departamento > 0) {
        const d = doc.departamento?.id ?? doc.departamento?.id_departamento ?? doc.municipio?.id_departamento
        if (d !== f.id_departamento) return false
      }
      if (f.id_tipo_evento != null && f.id_tipo_evento > 0) {
        const t = doc.tipoEvento?.id ?? doc.idTipoEvento
        if (t !== f.id_tipo_evento) return false
      }
      if (f.id_estado != null && f.id_estado > 0) {
        const est = doc.estadoLocalidad as any
        const e = est?.idEdanLocalidadEstado ?? est?.id ?? doc.idEdanLocalidadEstado
        if (e !== f.id_estado) return false
      }
      if (d1 || d2) {
        const fe = doc.fechaEvento ? parseFechaLocal(doc.fechaEvento).getTime() : 0
        if (d1 && (!fe || fe < d1)) return false
        if (d2 && fe > d2) return false
      }
      return true
    })
  }

  const docsFiltrados = computed(() => filtrarDocumentos(localidadDocs.value, filters.value))

  // ─── Granulación de secciones ────────────────────────────────────────────
  function granuleItems(doc: LocalidadDocumento, g: Granule): any[] {
    const v = (doc as any)[g.key]
    if (Array.isArray(v)) return v
    if (v && typeof v === 'object') {
      if (g.flag && (doc as any)[g.flag]) return [v]
      const hasValue = Object.entries(v).some(([k, val]) =>
        val !== false && val !== null && val !== '' && val !== undefined && k !== 'id_seccion' && k !== 'fecha_modificacion'
      )
      return hasValue ? [v] : []
    }
    return []
  }

  function sumMetrica(items: any[], field: string): number {
    return items.reduce((acc, it) => acc + (Number(it?.[field]) || 0), 0)
  }

  function detalleTexto(it: any, field: string): string {
    if (!field) return ''
    const v = it?.[field]
    if (typeof v === 'object' && v) return v.nombre ?? v.descripcion ?? ''
    return String(v ?? '')
  }

  function fotosDeItem(it: any): number {
    return (Array.isArray(it?.fotos) ? it.fotos.length : 0) + (it?.fotografia ? 1 : 0)
  }

  function snakeKey(k: string): string {
    return k.replace(/[A-Z]/g, l => `_${l.toLowerCase()}`)
  }

  /**
   * Fotos de una sección. En la familia nueva `GET /formularios` viven en el
   * arreglo top-level `doc.fotos[]` (enlazadas por `tipo_entidad` = nombre
   * snake de la sección); fallback al conteo legacy por ítem (`fotografia`).
   */
  function fotosDeGranule(doc: LocalidadDocumento, g: Granule): number {
    const arr = Array.isArray((doc as any).fotos) ? (doc as any).fotos : []
    const n = arr.filter((f: any) => f?.tipoEntidad === snakeKey(g.key)).length
    if (n) return n
    return granuleItems(doc, g).reduce((s, it) => s + fotosDeItem(it), 0)
  }

  /** Fotos de un ítem: por `uuid_registro` en `doc.fotos[]`; si no, campo legacy. */
  function fotosDeItemEn(doc: LocalidadDocumento, it: any): number {
    const n = fotosDeItem(it)
    if (n) return n
    const arr = Array.isArray((doc as any).fotos) ? (doc as any).fotos : []
    const uuidReg = it?.uuidRegistro
    return uuidReg ? arr.filter((f: any) => f?.uuidRegistro === uuidReg).length : 0
  }

  /** Filas por píldora (agrega todas sus sub-secciones). */
  const secciones = computed<SeccionRow[]>(() => {
    return SECCIONES_IMPACTO.map(pill => {
      let locs = 0
      let items = 0
      let fotos = 0
      docsFiltrados.value.forEach(doc => {
        let pillItems: any[] = []
        pill.secciones.forEach(g => {
          const gi = granuleItems(doc, g)
          items += gi.length
          fotos += fotosDeGranule(doc, g)
          pillItems = pillItems.concat(gi)
        })
        if (pillItems.length) locs += 1
      })
      return { key: pill.id, label: pill.label, color: pill.color, localidades: locs, items, fotos }
    })
  })

  /** Filas por sub-sección (para chips y KPIs). */
  const granuleRows = computed<Array<SeccionRow & { pillId: string }>>(() => {
    const out: Array<SeccionRow & { pillId: string }> = []
    SECCIONES_IMPACTO.forEach(pill => {
      pill.secciones.forEach(g => {
        let locs = 0
        let items = 0
        let fotos = 0
        docsFiltrados.value.forEach(doc => {
          const gi = granuleItems(doc, g)
          if (!gi.length) return
          locs += 1
          items += gi.length
          fotos += fotosDeGranule(doc, g)
        })
        out.push({ pillId: pill.id, key: g.key, label: g.label, color: pill.color, localidades: locs, items, fotos })
      })
    })
    return out
  })

  const fotosTotales = computed(() => granuleRows.value.reduce((s, r) => s + r.fotos, 0))

  /** Totales calculados client-side sobre los mismos documentos que muestra el Historial. */
  const totalesDashboard = computed(() => {
    const docs = docsFiltrados.value
    const num = (v: any) => Number(v) || 0
    return {
      evaluaciones: docs.length,
      poblacion: docs.reduce((a, d) => a + num((d as any).totalPoblacionAfectada), 0),
      familiasAfectadas: docs.reduce((a, d) => a + num((d as any).totalFamiliasAfectadas), 0),
      familiasDamnificadas: docs.reduce((a, d) => a + num((d as any).totalFamiliasDamnificadas), 0),
      items: secciones.value.reduce((s, r) => s + r.items, 0)
    }
  })

  // ─── Resumen v2: contadores + gráficas server ─────────────────────────────
  /** Total de registros del tab Datos (server) con respaldo local. */
  const totalRegistros = computed(() => {
    const t = contadores.value?.totales?.total
    if (!usandoFallback.value && t !== undefined && t !== null) return Number(t) || 0
    return docsFiltrados.value.length
  })

  /** Tarjetas del dashboard: server (contadores + sumas de gráficas KPI). */
  const kpisDashboard = computed<KpisDashboard>(() => {
    const base: KpisDashboard = { ...totalesDashboard.value, fotos: fotosTotales.value }
    const c = contadores.value
    if (!c || usandoFallback.value) return base
    const suma = (id: string): number | null => {
      const g = graficas.value[id]
      if (!g) return null
      if (g.suma != null) return g.suma
      if (g.items?.length) return g.items.reduce((s, i) => s + i.value, 0)
      if (g.series.length) return g.series.reduce((acc, s) => acc + s.datos.reduce((a, b) => a + b, 0), 0)
      return null
    }
    const n = (v: unknown, fb: number): number => {
      if (v === undefined || v === null) return fb
      const x = Number(v)
      return Number.isFinite(x) ? x : fb
    }
    return {
      evaluaciones: n(c.totales.total, base.evaluaciones),
      items: suma('secciones_activas') ?? base.items,
      poblacion: n(c.totales.poblacion_afectada, base.poblacion),
      familiasAfectadas: n(c.totales.familias_afectadas, base.familiasAfectadas),
      familiasDamnificadas: n(c.totales.familias_damnificadas, base.familiasDamnificadas),
      fotos: suma('serie_fotos') ?? base.fotos
    }
  })

  /** Píldoras del tab Impactos: conteo server `por_grupo` con respaldo local. */
  const pilas = computed<SeccionRow[]>(() => {
    const server = new Map<string, number>()
    contadores.value?.por_grupo?.forEach(g => {
      const clave = String(g.label ?? '').replace(/^grup_/, '')
      if (clave) server.set(clave, g.value)
    })
    return SECCIONES_IMPACTO.map(p => ({
      key: p.id,
      label: p.label,
      color: p.color,
      localidades: 0,
      items: server.get(p.id) ?? (secciones.value.find(s => s.key === p.id)?.items ?? 0),
      fotos: 0
    }))
  })

  /** Gráficas del tab Resumen: orden curado + nuevas que agregue el server. */
  const graficasResumen = computed<GraficaServidor[]>(() => {
    const enPills = new Set(Object.values(GRAFICAS_POR_PILL).flat())
    const orden = [...GRAFICAS_RESUMEN]
    Object.keys(graficas.value).forEach(id => {
      if (!orden.includes(id) && !enPills.has(id)) orden.push(id)
    })
    return orden.map(id => graficas.value[id]).filter((g): g is GraficaServidor => !!g)
  })

  function mergeGraficas(lista: GraficaServidor[]) {
    if (!lista.length) return
    const next: Record<string, GraficaServidor> = { ...graficas.value }
    lista.forEach(g => { next[g.id] = g })
    graficas.value = next
  }

  /**
   * `GET /edan/resumen/formularios/contadores` + `.../graficas` (TODAS las que
   * ofrece la API, con `top=15`). Si fallan → `usandoFallback` y el dashboard
   * usa el cálculo local sobre los documentos.
   */
  async function fetchResumen(force = false) {
    if (contadores.value && !force) return
    isLoadingResumen.value = true
    try {
      const base = paramsResumen()
      const [c, g] = await Promise.all([
        contadoresFormularios(base),
        graficasFormularios(base)
      ])
      contadores.value = c
      mergeGraficas(g)
      usandoFallback.value = false
      if (error.value === 'Resumen no disponible; mostrando cálculo local') error.value = null
    } catch (e: any) {
      if (e?.name !== 'AbortError' && e?.code !== 'ERR_CANCELED') {
        usandoFallback.value = true
        error.value = 'Resumen no disponible; mostrando cálculo local'
        await fetchSecciones()
      }
    } finally {
      isLoadingResumen.value = false
    }
  }

  /** Pide solo las gráficas de una píldora que aún no estén cacheadas. */
  async function fetchGraficas(ids: string[]) {
    const faltan = ids.filter(id => !graficas.value[id])
    if (!faltan.length) return
    isLoadingGraficas.value = true
    try {
      const g = await graficasFormularios({ ...paramsResumen(), incluir: faltan.join(',') })
      mergeGraficas(g)
    } catch {
      // se muestra lo disponible en el grid
    } finally {
      isLoadingGraficas.value = false
    }
  }

  /** Carga perezosa de los documentos completos (tabs Datos/Impactos/export). */
  async function ensureDocs() {
    if (!localidadDocs.value.length) await fetchSecciones()
    return localidadDocs.value
  }

  /** Cambio de filtros UI: refresca el resumen y los docs (cargados o si el tab los necesita). */
  async function aplicarFiltrosDashboard() {
    await fetchResumen(true)
    if (localidadDocs.value.length) await fetchSecciones(true)
    else await fetchTabData()
  }

  const seccionActual = computed(() => SECCIONES_IMPACTO.find(s => s.id === selectedPill.value) ?? SECCIONES_IMPACTO[0])
  const granuleActual = computed(() => seccionActual.value.secciones.find(g => g.key === selectedGranule.value) ?? seccionActual.value.secciones[0])

  /** Resumen derivado de los documentos (misma fuente que el Historial). */
  const resumen = computed<DashboardResumen>(() => {
    const docs = docsFiltrados.value
    const num = (v: any) => Number(v) || 0
    const porEstado = new Map<string, number>()
    const porTipo = new Map<string, number>()
    docs.forEach(d => {
      const es = estadoNombreDe(d)
      if (es) porEstado.set(es, (porEstado.get(es) || 0) + 1)
      const te = d.tipoEvento?.nombre || 'Sin tipo'
      porTipo.set(te, (porTipo.get(te) || 0) + 1)
    })
    return {
      totales: {
        total_edans: docs.length,
        total_localidades: docs.length,
        total_poblacion_afectada: docs.reduce((s, d) => s + num((d as any).totalPoblacionAfectada), 0),
        total_familias_afectadas: docs.reduce((s, d) => s + num((d as any).totalFamiliasAfectadas), 0),
        total_familias_damnificadas: docs.reduce((s, d) => s + num((d as any).totalFamiliasDamnificadas), 0)
      },
      por_estado: [...porEstado.entries()].map(([estado, cantidad]) => ({ estado, id_estado: 0, cantidad })),
      por_tipo_evento: [...porTipo.entries()].map(([tipo_evento, cantidad]) => ({ id_tipo_evento: 0, tipo_evento, cantidad }))
    }
  })

  const geografico = computed<GeograficoRow[]>(() => {
    const map = new Map<string, GeograficoRow>()
    docsFiltrados.value.forEach(d => {
      const depto = d.departamento?.nombre || 'Sin departamento'
      const prov = d.provincia?.nombre || 'Sin provincia'
      const mun = d.municipio?.nombre || 'Sin municipio'
      const key = `${d.departamento?.id ?? ''}|${d.provincia?.id ?? ''}|${d.municipio?.id ?? ''}`
      const r = map.get(key) || {
        id_departamento: d.departamento?.id ?? 0,
        departamento: depto,
        id_provincia: d.provincia?.id ?? 0,
        provincia: prov,
        id_municipio: d.municipio?.id ?? 0,
        municipio: mun,
        total_edans: 0,
        total_localidades: 0,
        total_poblacion_afectada: 0,
        total_familias_afectadas: 0,
        total_familias_damnificadas: 0
      }
      r.total_edans += 1
      r.total_localidades += 1
      r.total_poblacion_afectada += Number((d as any).totalPoblacionAfectada) || 0
      r.total_familias_afectadas += Number((d as any).totalFamiliasAfectadas) || 0
      r.total_familias_damnificadas += Number((d as any).totalFamiliasDamnificadas) || 0
      map.set(key, r)
    })
    return [...map.values()]
  })

  const agricultura = computed<AgriculturaRow[]>(() => {
    const map = new Map<string, AgriculturaRow>()
    docsFiltrados.value.forEach(d => {
      const arr = Array.isArray((d as any).danosAgricultura) ? (d as any).danosAgricultura : []
      arr.forEach((it: any) => {
        const nombre = it?.cultivo?.nombre || it?.tipoCultivo || 'Sin cultivo'
        const grupo = it?.cultivo?.grupo || ''
        const key = `${nombre}|${grupo}`
        const r = map.get(key) || { cultivo: String(nombre), grupo: String(grupo || ''), hectareas_afectadas: 0, hectareas_perdidas: 0 }
        r.hectareas_afectadas += Number(it?.hectareasAfectadas) || 0
        r.hectareas_perdidas += Number(it?.hectareasPerdidas) || 0
        map.set(key, r)
      })
    })
    return [...map.values()]
  })

  const pecuario = computed<PecuarioRow[]>(() => {
    const map = new Map<string, PecuarioRow>()
    docsFiltrados.value.forEach(d => {
      const arr = Array.isArray((d as any).danosPecuarios) ? (d as any).danosPecuarios : []
      arr.forEach((it: any) => {
        const nombre = it?.especie?.nombre || 'Sin especie'
        const grupo = it?.especie?.grupo || ''
        const key = `${nombre}|${grupo}`
        const r = map.get(key) || { especie: String(nombre), grupo: String(grupo || ''), animales_afectados: 0, animales_muertos: 0 }
        r.animales_afectados += Number(it?.animalesAfectados) || 0
        r.animales_muertos += Number(it?.animalesMuertos) || 0
        map.set(key, r)
      })
    })
    return [...map.values()]
  })

  // ─── Base de datos aplanada ──────────────────────────────────────────────
  const localidadesPlanas = computed<LocalidadPlana[]>(() => {
    const name = (o: any, fallback?: string) => typeof o === 'object' && o ? (o.nombre ?? '') : (fallback ?? String(o ?? ''))
    const ine = (o: any): string => typeof o === 'object' && o ? String(o.codigoIne ?? o.codigo_ine ?? '') : ''
    const hasItems = (arr: any): boolean => Array.isArray(arr) && arr.length > 0
    return docsFiltrados.value.map(doc => {
      const get = (key: string): any[] => (Array.isArray((doc as any)[key]) ? (doc as any)[key] : [])
      const items = SECCIONES_IMPACTO.reduce((acc, p) => acc + p.secciones.reduce((a, g) => a + granuleItems(doc, g).length, 0), 0)
      const arrFotos = Array.isArray((doc as any).fotos) ? (doc as any).fotos : null
      const fotos = arrFotos
        ? arrFotos.length
        : SECCIONES_IMPACTO.reduce((acc, p) => acc + p.secciones.reduce((a, g) => a + fotosDeGranule(doc, g), 0), 0)
      const nec1 = doc.necesidadPrimeraRespuesta
      const nec2 = doc.necesidadSalud
      const nec3 = doc.necesidadHumanitaria
      const g = (doc.grupos ?? {}) as Record<string, boolean>
      return {
        id: doc.idEdanLocalidad ?? doc.idLocalidad ?? '',
        idEdan: doc.idEdan ?? '',
        uuid: doc.uuidEdanLocalidad ?? doc.idLocal ?? '',
        localidad: doc.localidad ?? '',
        tipoLocalidad: name(doc.tipoLocalidad),
        departamento: name(doc.departamento),
        codigoIneDepartamento: ine(doc.departamento),
        provincia: name(doc.provincia),
        codigoIneProvincia: ine(doc.provincia),
        municipio: name(doc.municipio),
        codigoIneMunicipio: ine(doc.municipio),
        tipoEvento: name(doc.tipoEvento),
        fechaEvento: doc.fechaEvento ?? '',
        fechaLlenado: doc.fechaLlenado ?? '',
        estado: estadoNombreDe(doc),
        usuario: doc.usuario?.nombre || doc.usuario?.usuario || '',
        poblacion: Number((doc as any).totalPoblacionAfectada) || 0,
        familiasAfectadas: Number((doc as any).totalFamiliasAfectadas) || 0,
        familiasDamnificadas: Number((doc as any).totalFamiliasDamnificadas) || 0,
        items,
        fotos,
        saludEstablecimientos: get('establecimientosSalud').length,
        viasKm: sumMetrica(get('danosViales'), 'kmDanio'),
        infraPublica: get('danosInfraPublica').length,
        educacion: get('unidadesEducativas').length,
        serviciosBasicos: get('serviciosBasicos').length,
        viviendasParcial: sumMetrica(get('danosVivienda'), 'danoParcial'),
        viviendasTotal: sumMetrica(get('danosVivienda'), 'danoTotal'),
        hectareasAfectadas: sumMetrica(get('danosAgricultura'), 'hectareasAfectadas'),
        hectareasPerdidas: sumMetrica(get('danosAgricultura'), 'hectareasPerdidas'),
        animalesAfectados: sumMetrica(get('danosPecuarios'), 'animalesAfectados'),
        animalesMuertos: sumMetrica(get('danosPecuarios'), 'animalesMuertos'),
        infraProductiva: get('infraProductiva').length,
        gruposVulnerables: get('proteccion').length,
        grupPoblacion: !!(g.grupPoblacion ?? doc.impPoblacion),
        grupSalud: !!(g.grupSalud ?? doc.impSalud),
        grupInfraestructura: !!(g.grupInfraestructura ?? doc.impInfraestructura),
        grupServicios: !!(g.grupServicios ?? doc.impServicios),
        grupEducacion: !!(g.grupEducacion ?? doc.impEducacion),
        grupVivienda: !!(g.grupVivienda ?? doc.impVivienda),
        grupAgropecuario: !!(g.grupAgropecuario ?? doc.impAgropecuario),
        grupProteccion: !!(g.grupProteccion ?? doc.impProteccion),
        grupNecesidades: !!(g.grupNecesidades ?? doc.impNecesidades),
        impPoblacion: !!doc.impImpactoPoblacion,
        impSalud: !!doc.impSaludEstablecimientos,
        impVias: !!doc.impDanosViales,
        impInfraPublica: !!doc.impDanosInfraPublica,
        impServicios: !!doc.impServiciosBasicos,
        impEducacion: !!doc.impUnidadesEducativas,
        impVivienda: !!doc.impDanosVivienda,
        impAgricultura: !!doc.impDanosAgricultura,
        impPecuario: !!doc.impDanosPecuarios,
        impInfraProductiva: !!doc.impInfraProductiva,
        impProteccion: !!doc.impProteccion,
        impPrimeraRespuesta: !!doc.impPrimeraRespuesta,
        impNecesidadSalud: !!doc.impNecesidadSalud,
        impNecesidadHumanitaria: !!doc.impNecesidadHumanitaria,
        primeraRespuesta: hasItems(nec1) ? 'Sí' : 'No',
        necesidadSalud: hasItems(nec2) ? 'Sí' : 'No',
        necesidadHumanitaria: hasItems(nec3) ? 'Sí' : 'No'
      }
    })
  })

  /** Una fila por ítem de daño en todas las píldoras (total == totalesDashboard.items). */
  const todosItems = computed<ItemRow[]>(() => {
    const out: ItemRow[] = []
    docsFiltrados.value.forEach(doc => {
      SECCIONES_IMPACTO.forEach(pill => {
        pill.secciones.forEach(g => {
          granuleItems(doc, g).forEach((it, idx) => {
            out.push({
              doc, it, idx,
              pillId: pill.id,
              pillLabel: pill.label,
              seccionLabel: g.label,
              detalle: detalleTexto(it, g.detalleField),
              fotos: fotosDeItemEn(doc, it)
            })
          })
        })
      })
    })
    return out
  })

  /** Los docs completos solo se piden si el tab activo (o el fallback) los necesita. */
  async function fetchTabData() {
    const docsNecesarios =
      activeTab.value === 'datos' || activeTab.value === 'impactos' || usandoFallback.value
    if (docsNecesarios || localidadDocs.value.length) await fetchSecciones()
  }

  function setTab(tab: DashboardTab) {
    if (activeTab.value === tab) return
    activeTab.value = tab
    fetchTabData()
  }

  function setSeccion(pillId: string) {
    const pill = SECCIONES_IMPACTO.find(s => s.id === pillId)
    if (!pill) return
    selectedPill.value = pill.id
    selectedGranule.value = pill.secciones[0].key
    const ids = GRAFICAS_POR_PILL[pill.id] ?? []
    if (ids.length && !usandoFallback.value) fetchGraficas(ids)
  }

  function setGranule(key: string) {
    if (seccionActual.value.secciones.some(g => g.key === key)) selectedGranule.value = key
  }

  /** Abre la tabla asociada a una tarjeta de resumen (datos → vista contextual). */
  function abrirKpi(k: KpiKey) {
    activeKpi.value = k
    setTab('datos')
  }

  function clearKpi() {
    activeKpi.value = null
  }

  /** Sincronizar: refresca resumen y documentos completos. */
  async function refreshAll() {
    await Promise.all([fetchResumen(true), fetchSecciones(true)])
  }

  function $reset() {
    localidadDocs.value = []
    contadores.value = null
    graficas.value = {}
    usandoFallback.value = false
    isLoadingResumen.value = false
    isLoadingGraficas.value = false
    error.value = null
    initFilters()
  }

  initFilters()

  return {
    filters,
    activeTab,
    activeKpi,
    selectedPill,
    selectedGranule,
    localidadDocs,
    docsFiltrados,
    secciones,
    granuleRows,
    todosItems,
    fotosTotales,
    totalesDashboard,
    localidadesPlanas,
    seccionActual,
    granuleActual,
    resumen,
    geografico,
    agricultura,
    pecuario,
    isLoadingSecciones,
    isLoadingResumen,
    isLoadingGraficas,
    isLockedByRole,
    usandoFallback,
    contadores,
    graficas,
    graficasResumen,
    kpisDashboard,
    pilas,
    totalRegistros,
    error,
    initFilters,
    clearFilters,
    fetchSecciones,
    fetchResumen,
    fetchGraficas,
    ensureDocs,
    aplicarFiltrosDashboard,
    fetchTabData,
    setTab,
    setSeccion,
    setGranule,
    abrirKpi,
    clearKpi,
    refreshAll,
    $reset
  }
})