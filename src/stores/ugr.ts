import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { edanV2Service } from '../api/edanV2'
import { edanLocalidadesService } from '../api/edanLocalidades'
import { mergeScopeParams } from '../utils/scope'
import { fechaEdanTS } from '../utils/fechas'
import { useAuthStore } from './auth'

export const ESTADOS_LOCALIDAD: Record<number, { key: string; label: string; color: string }> = {
  1: { key: 'borrador', label: 'Borrador', color: '#B45309' },
  2: { key: 'enviadoUgr', label: 'Enviado UGR', color: '#475569' },
  6: { key: 'enRevisionUgr', label: 'En revisión UGR', color: '#D97706' },
  3: { key: 'aprobadoUgr', label: 'Aprobado UGR', color: '#047857' },
  4: { key: 'rechazadoUgr', label: 'Rechazado UGR', color: '#B91C1C' },
  5: { key: 'aprobadoAjuste', label: 'Aprobado con ajuste', color: '#047857' }
}

interface UgrLocalidad {
  [key: string]: any
}

function estadoId(l: UgrLocalidad): number {
  const id = Number(l.idEdanLocalidadEstado ?? l.id_edan_localidad_estado)
  if (Number.isFinite(id) && id > 0) return id
  const n = String(l.estadoLocalidad?.nombre || l.estado?.nombre || '').toLowerCase()
  if (n.includes('borrador')) return 1
  if (n.includes('revisi')) return 6
  if (n.includes('rechazado')) return 4
  if (n.includes('aprobado')) return 3
  if (n.includes('enviado')) return 2
  return 1
}

function nombreLocalidad(l: UgrLocalidad): string {
  return l.localidad || l.comunidad || l.nombre || 'Sin nombre'
}

function tipoEventoNombre(l: UgrLocalidad): string {
  return l.tipoEvento?.nombre || l.tipoEventoNombre || 'Sin evento'
}

export const useUgrStore = defineStore('ugr', () => {
  const localidades = ref<UgrLocalidad[]>([])
  const loading = ref(false)
  const procesando = ref(false)
  const error = ref('')
  const mensaje = ref('')
  const mensajeTipo = ref<'ok' | 'error'>('ok')

  const vista = ref<'todas' | 'sinConsolidar' | 'consolidadas'>('todas')
  const busqueda = ref('')
  const modoConsolidacion = ref(false)
  const idsSeleccionados = ref(new Set<number>())

  let extraActual: Record<string, any> | undefined

  async function cargar(params: Record<string, any> = {}) {
    extraActual = params
    loading.value = true
    error.value = ''
    try {
      localidades.value = await edanLocalidadesService.getFiltradasPaginado(mergeScopeParams(params))
    } catch (e: any) {
      error.value = e.response?.data?.detail || e.response?.data?.message || 'Error al cargar localidades'
      if (e.response?.status === 401) error.value = 'Sesión expirada. Inicia sesión nuevamente.'
      if (e.code === 'ERR_NETWORK' || e.message?.includes('Network Error')) error.value = 'Sin conexión al servidor. Verifica tu red.'
    } finally {
      loading.value = false
    }
  }

  function salir() {
    modoConsolidacion.value = false
    idsSeleccionados.value = new Set()
    busqueda.value = ''
    vista.value = 'todas'
    mensaje.value = ''
  }

  const sinConsolidar = computed(() => localidades.value.filter(l => !(Number(l.idEdan || l.id_edan) > 0)))
  const consolidadas = computed(() => localidades.value.filter(l => Number(l.idEdan || l.id_edan) > 0))

  const resumen = computed(() => ({
    total: localidades.value.length,
    sinConsolidar: sinConsolidar.value.length,
    consolidadas: consolidadas.value.length
  }))

  const filtradas = computed(() => {
    let lista = [...localidades.value]
    if (vista.value === 'sinConsolidar') lista = lista.filter(l => !(Number(l.idEdan || l.id_edan) > 0))
    else if (vista.value === 'consolidadas') lista = lista.filter(l => Number(l.idEdan || l.id_edan) > 0)

    const q = busqueda.value.trim().toLowerCase()
    if (q) {
      lista = lista.filter(l =>
        nombreLocalidad(l).toLowerCase().includes(q) ||
        tipoEventoNombre(l).toLowerCase().includes(q) ||
        (l.usuario?.nombre || l.usuarioNombre || '').toLowerCase().includes(q)
      )
    }

    return lista.sort((a, b) => fechaEdanTS(b) - fechaEdanTS(a))
  })

  interface GrupoLocalidad {
    nombreEvento: string
    localidades: UgrLocalidad[]
  }

  const grupos = computed(() => {
    const sin: GrupoLocalidad[] = []
    const con: GrupoLocalidad[] = []
    const mapSin = new Map<string, UgrLocalidad[]>()
    const mapCon = new Map<string, UgrLocalidad[]>()

    filtradas.value.forEach(l => {
      const key = tipoEventoNombre(l)
      if (Number(l.idEdan || l.id_edan) > 0) {
        if (!mapCon.has(key)) mapCon.set(key, [])
        mapCon.get(key)!.push(l)
      } else {
        if (!mapSin.has(key)) mapSin.set(key, [])
        mapSin.get(key)!.push(l)
      }
    })

    mapSin.forEach((lista, key) => sin.push({ nombreEvento: key, localidades: lista }))
    mapCon.forEach((lista, key) => con.push({ nombreEvento: key, localidades: lista }))
    sin.sort((a, b) => a.nombreEvento.localeCompare(b.nombreEvento))
    con.sort((a, b) => a.nombreEvento.localeCompare(b.nombreEvento))
    return { sin, con }
  })

  const aprobadasSinConsolidar = computed(() =>
    localidades.value.filter(l => estadoId(l) === 3 && !(Number(l.idEdan || l.id_edan) > 0))
  )

  function estado(l: UgrLocalidad) {
    return ESTADOS_LOCALIDAD[estadoId(l)] || ESTADOS_LOCALIDAD[1]
  }

  function esRevisable(l: UgrLocalidad): boolean {
    const id = estadoId(l)
    return id === 2 || id === 6
  }

  function esSeleccionable(l: UgrLocalidad): boolean {
    return estadoId(l) === 3 && !(Number(l.idEdan || l.id_edan) > 0)
  }

  function tipoLocalidadNombre(l: UgrLocalidad): string {
    const t = l.tipoLocalidad ?? l.tipoLocalidadNombre
    if (t && typeof t === 'object') return t.nombre || ''
    return String(t || '')
  }

  function impactosActivos(l: UgrLocalidad): string[] {
    const labels: Array<[string, string]> = [
      ['impPoblacion', 'Población'],
      ['impSalud', 'Salud'],
      ['impInfraestructura', 'Infraestructura'],
      ['impServicios', 'Servicios'],
      ['impEducacion', 'Educación'],
      ['impVivienda', 'Vivienda'],
      ['impAgropecuario', 'Agropecuario'],
      ['impProteccion', 'Protección'],
      ['impNecesidades', 'Necesidades']
    ]
    return labels.filter(([flag]) => l[flag]).map(([, label]) => label)
  }

  async function pasarARevision(l: UgrLocalidad): Promise<boolean> {
    if (estadoId(l) !== 2) return true
    const id = l.idEdanLocalidad || l.id_edan_localidad
    if (!id) return true
    try {
      await edanV2Service.cambiarEstadoLocalidad(id, 6)
      l.idEdanLocalidadEstado = 6
      return true
    } catch {
      return false
    }
  }

  /** Cambia estado de la localidad. `observacionEstado` es obligatoria para
   *  'Rechazado UGR' (422 si falta); omitida, el backend conserva la anterior. */
  async function cambiarEstado(l: UgrLocalidad, nuevoEstado: number, observacionEstado?: string): Promise<boolean> {
    procesando.value = true
    mensaje.value = ''
    try {
      const id = l.idEdanLocalidad || l.id_edan_localidad
      if (!id) throw new Error('Localidad sin identificador')
      await edanV2Service.cambiarEstadoLocalidad(id, nuevoEstado, observacionEstado)
      const estadoFinal = ESTADOS_LOCALIDAD[nuevoEstado] || ESTADOS_LOCALIDAD[1]
      mensaje.value = `Localidad "${nombreLocalidad(l)}" quedó como ${estadoFinal.label.toLowerCase()}`
      mensajeTipo.value = 'ok'
      await cargar(extraActual)
      return true
    } catch (e: any) {
      mensaje.value = e.response?.data?.detail || 'Error al cambiar el estado'
      mensajeTipo.value = 'error'
      return false
    } finally {
      procesando.value = false
    }
  }

  function puedeConsolidarRol(): boolean {
    const auth = useAuthStore()
    // v2.92: rol 6 consolida cualquier aprobada (no tocar); rol 1/2 solo sus propios registros.
    return [1, 2, 6].includes(auth.idRol ?? -1)
  }

  function esLocalidadPropia(l: UgrLocalidad): boolean {
    const auth = useAuthStore()
    const rol = auth.idRol ?? -1
    if (rol === 6) return true // UGR: sin cambios
    if (rol !== 1 && rol !== 2) return false
    const uid = Number(l?.idUsuario ?? l?.id_usuario ?? l?.id_usuario_creo ?? 0)
    const myId = Number(auth.userId ?? 0)
    return uid > 0 && myId > 0 && uid === myId
  }

  function activarConsolidacion(): boolean {
    if (!puedeConsolidarRol()) {
      mensaje.value = 'No tiene permiso para consolidar EDANs. Solo la UGR (rol 6) puede consolidar; el rol 1 solo puede consolidar sus propios registros.'
      mensajeTipo.value = 'error'
      return false
    }
    if (aprobadasSinConsolidar.value.length === 0) {
      mensaje.value = 'No hay localidades aprobadas sin consolidar para consolidar'
      mensajeTipo.value = 'error'
      return false
    }
    modoConsolidacion.value = true
    idsSeleccionados.value = new Set()
    return true
  }

  function toggleSeleccion(l: UgrLocalidad): string | null {
    if (!modoConsolidacion.value || !esSeleccionable(l)) return null
    if (!esLocalidadPropia(l)) {
      return 'Solo puede consolidar sus propias localidades'
    }
    const id = Number(l.idEdanLocalidad || l.id_edan_localidad)
    if (!id) return null
    const sel = idsSeleccionados.value
    if (sel.has(id)) {
      sel.delete(id)
      return null
    }
    if (sel.size === 0) {
      sel.add(id)
      return null
    }
    const tipoActual = tipoEventoSeleccionado()
    if (tipoActual === null || tipoActual === l.idTipoEvento) {
      sel.add(id)
      return null
    }
    return 'Solo puede consolidar localidades del mismo tipo de evento'
  }

  function tipoEventoSeleccionado(): number | null {
    for (const l of localidades.value) {
      const id = Number(l.idEdanLocalidad || l.id_edan_localidad)
      if (idsSeleccionados.value.has(id) && l.idTipoEvento != null) return Number(l.idTipoEvento)
    }
    return null
  }

  const seleccionadas = computed(() =>
    localidades.value.filter(l => idsSeleccionados.value.has(Number(l.idEdanLocalidad || l.id_edan_localidad)))
  )

  async function consolidarSeleccion(): Promise<{ idEdan: number } | null> {
    const lista = seleccionadas.value
    if (lista.length === 0) return null
    const idTipoEvento = tipoEventoSeleccionado()
    if (idTipoEvento === null) return null
    procesando.value = true
    mensaje.value = ''
    try {
      const items = lista.map((l) => ({
        id: Number(l.idEdanLocalidad || l.id_edan_localidad) || undefined,
        uuid: String(l.uuidEdanLocalidad || l.uuid_edan_localidad || '') || undefined,
      }))
      const ref0: any = lista[0]
      const edanCreado = await edanV2Service.consolidar(items, {
        idMunicipio: Number(ref0?.idMunicipio || ref0?.id_municipio) || undefined,
        idTipoEvento: idTipoEvento ?? undefined,
      })
      const idEdan = Number(edanCreado?.idEdan || edanCreado?.id_edan)
      mensaje.value = 'EDAN consolidado correctamente'
      mensajeTipo.value = 'ok'
      modoConsolidacion.value = false
      idsSeleccionados.value = new Set()
      await cargar(extraActual)
      return { idEdan }
    } catch (e: any) {
      mensaje.value = e.response?.data?.detail || 'Error al consolidar'
      mensajeTipo.value = 'error'
      return null
    } finally {
      procesando.value = false
    }
  }

  return {
    localidades, loading, procesando, error, mensaje, mensajeTipo,
    vista, busqueda, modoConsolidacion, idsSeleccionados,
    resumen, filtradas, grupos, aprobadasSinConsolidar, seleccionadas,
    estado, esRevisable, esSeleccionable, tipoLocalidadNombre, impactosActivos,
    cargar, salir, pasarARevision, cambiarEstado,
    activarConsolidacion, toggleSeleccion, consolidarSeleccion
  }
})