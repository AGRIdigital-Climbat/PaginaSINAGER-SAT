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
import { scopeParamsPorRol } from '../utils/scope'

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

  let controllerSecciones: AbortController | null = null

  const isLockedByRole = computed(() => auth.idRol === 5 || auth.idRol === 6 || auth.idRol === 8 || auth.idRol === 9)

  /** Parámetros de alcance según el rol (frontend decide la geografía). */
  function scopeParams(): Record<string, any> {
    return scopeParamsPorRol()
  }

  function initFilters() {
    const p = scopeParams()
    filters.value = {
      id_departamento: p.id_departamento ?? null,
      id_provincia: p.id_provincia ?? null,
      id_municipio: p.id_municipio ?? null
    }
  }

  function clearFilters() {
    initFilters()
  }

  function abortPrevious(controller: AbortController | null): AbortController {
    controller?.abort()
    return new AbortController()
  }

  /**
   * Única fuente del dashboard: `GET /api/v2/edan/localidades/filtrar`.
   * El alcance (usuario/municipio/departamento/nacional) lo decide el rol.
   */
  async function fetchSecciones(force = false) {
    if (localidadDocs.value.length && !force) return
    controllerSecciones = abortPrevious(controllerSecciones)
    isLoadingSecciones.value = true
    error.value = null
    try {
      const params: Record<string, any> = {}
      Object.entries({ ...filters.value, ...scopeParams() }).forEach(([k, v]) => {
        if (k.startsWith('fecha_')) return
        if (v != null && v !== '') params[k] = v
      })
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

  // ─── Filtros client-side sobre localidadDocs ─────────────────────────────
  const ESTADO_ID_MATCH: Record<string, number[]> = {
    borrador: [1],
    enviado: [2],
    enviado_ugr: [2],
    aprobado: [3],
    aprobado_con_ajustes: [3],
    aprobado_ajuste_ugr: [3],
    rechazado: [4],
    rechazado_ugr: [4],
    cerrado: [5]
  }

  function estadoNombreDe(doc: LocalidadDocumento): string {
    const s = doc.estadoLocalidad ?? doc.estado
    return typeof s === 'object' ? s?.nombre || '' : String(s || '')
  }

  function matchEstado(doc: LocalidadDocumento, idEstado: number): boolean {
    const nombre = estadoNombreDe(doc).toLowerCase()
    if (!nombre) return false
    return (ESTADO_ID_MATCH[nombre] || []).includes(idEstado)
  }

  function filtrarDocumentos(docs: LocalidadDocumento[], f: DashboardFilters): LocalidadDocumento[] {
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
        if (!matchEstado(doc, f.id_estado)) return false
      }
      if (f.fecha_evento_desde) {
        const fe = doc.fechaEvento ? new Date(doc.fechaEvento).getTime() : 0
        if (!fe || fe < new Date(f.fecha_evento_desde).getTime()) return false
      }
      if (f.fecha_evento_hasta) {
        const fe = doc.fechaEvento ? new Date(doc.fechaEvento).getTime() : 0
        if (fe && fe > new Date(`${f.fecha_evento_hasta}T23:59:59`).getTime()) return false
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
          gi.forEach(it => { fotos += fotosDeItem(it) })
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
          gi.forEach(it => { fotos += fotosDeItem(it) })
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
      let fotos = 0
      SECCIONES_IMPACTO.forEach(p => {
        p.secciones.forEach(g => {
          granuleItems(doc, g).forEach(it => { fotos += fotosDeItem(it) })
        })
      })
      const nec1 = doc.necesidadPrimeraRespuesta
      const nec2 = doc.necesidadSalud
      const nec3 = doc.necesidadHumanitaria
      return {
        id: doc.idEdanLocalidad ?? doc.idLocalidad ?? '',
        idEdan: doc.idEdan ?? '',
        idLocal: doc.idLocal ?? '',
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
              fotos: fotosDeItem(it)
            })
          })
        })
      })
    })
    return out
  })

  async function fetchTabData() {
    await fetchSecciones()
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

  async function refreshAll() {
    await fetchSecciones(true)
  }

  function $reset() {
    localidadDocs.value = []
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
    isLockedByRole,
    error,
    initFilters,
    clearFilters,
    fetchSecciones,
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