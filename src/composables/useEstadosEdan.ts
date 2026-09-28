import { ref, computed } from 'vue'
import { edanV2Service } from '../api/edanV2'

interface EstadoEdan {
  idEstado: number
  nombre: string
  descripcion?: string
  orden?: number
}

const estados = ref<EstadoEdan[]>([])
const loaded = ref(false)
const loading = ref(false)

const colorMap: Record<string, string> = {
  'pending': '#D97706',
  'pendiente': '#D97706',
  'pendiente aprobacion': '#D97706',
  'pendiente_aprobacion': '#D97706',
  'pendiente aprobaciones': '#D97706',
  'pendiente_aprobaciones': '#D97706',
  'borrador': '#607D8B',
  'enviado': '#2196F3',
  'enviado ugr': '#1E88E5',
  'enviado_ugr': '#1E88E5',
  'en revisión': '#D97706',
  'en revision': '#D97706',
  'en_revision': '#D97706',
  'aprobado': '#2E7D32',
  'aprobado ugr': '#2E7D32',
  'aprobado_ugr': '#2E7D32',
  'aprobado con ajustes': '#4CAF50',
  'aprobado_con_ajustes': '#4CAF50',
  'aprobado ajuste': '#4CAF50',
  'aprobado_ajuste': '#4CAF50',
  'aprobado_ajuste_ugr': '#4CAF50',
  'rechazado': '#F44336',
  'rechazado ugr': '#D32F2F',
  'rechazado_ugr': '#D32F2F',
  'observado': '#F44336',
  'cerrado': '#607D8B',
  'espera': '#D97706',
  'en espera': '#D97706',
  'sin estado': '#9E9E9E'
}

const badgeClassMap: Record<string, string> = {
  'pending': 'badge-review',
  'pendiente': 'badge-review',
  'pendiente aprobacion': 'badge-review',
  'pendiente_aprobacion': 'badge-review',
  'pendiente aprobaciones': 'badge-review',
  'pendiente_aprobaciones': 'badge-review',
  'borrador': 'badge-gray',
  'enviado': 'badge-sent',
  'enviado ugr': 'badge-sent',
  'enviado_ugr': 'badge-sent',
  'en revisión': 'badge-review',
  'en revision': 'badge-review',
  'en_revision': 'badge-review',
  'aprobado': 'badge-success',
  'aprobado ugr': 'badge-success',
  'aprobado_ugr': 'badge-success',
  'aprobado con ajustes': 'badge-success',
  'aprobado_con_ajustes': 'badge-success',
  'aprobado ajuste': 'badge-success',
  'aprobado_ajuste': 'badge-success',
  'aprobado_ajuste_ugr': 'badge-success',
  'rechazado': 'badge-danger',
  'rechazado ugr': 'badge-danger',
  'rechazado_ugr': 'badge-danger',
  'observado': 'badge-danger',
  'cerrado': 'badge-gray',
  'espera': 'badge-review',
  'en espera': 'badge-review',
  'sin estado': 'badge-gray'
}

const PALETA_FALLBACK = ['#64748b', '#6B7280', '#757575', '#78909C', '#7A8B99', '#646E7B', '#6E7B8B', '#708090', '#6C7A89', '#607D8B']

function colorDeId(id: number, nombre: string): string {
  return colorMap[nombre.toLowerCase()] || PALETA_FALLBACK[Math.abs(id) % PALETA_FALLBACK.length] || '#64748b'
}

export function useEstadosEdan() {
  async function cargar() {
    if (loaded.value || loading.value) return
    loading.value = true
    try {
      const data = await edanV2Service.getEstadosEdan()
      estados.value = data.map((e: any) => ({
        idEstado: e.id_estado ?? e.idEstado,
        nombre: e.nombre || '',
        descripcion: e.descripcion || '',
        orden: e.orden ?? 0
      }))
      loaded.value = true
    } catch {
      // Fallback a valores por defecto si falla la API
      estados.value = [
        { idEstado: 1, nombre: 'Borrador' },
        { idEstado: 2, nombre: 'Enviado' },
        { idEstado: 3, nombre: 'Aprobado' },
        { idEstado: 4, nombre: 'Rechazado' },
        { idEstado: 5, nombre: 'Aprobado ajuste' },
        { idEstado: 6, nombre: 'En revisión' }
      ]
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  function nombrePorId(id: number): string {
    return estados.value.find(e => e.idEstado === id)?.nombre || 'Sin estado'
  }

  function idPorNombre(nombre: string): number {
    const n = nombre.toLowerCase()
    return estados.value.find(e => e.nombre.toLowerCase() === n)?.idEstado || 0
  }

  function color(nombreOId: string | number): string {
    if (typeof nombreOId === 'number') {
      return colorDeId(nombreOId, nombrePorId(nombreOId))
    }
    return colorMap[nombreOId.toLowerCase()] || '#64748b'
  }

  function badgeClass(nombreOId: string | number): string {
    if (typeof nombreOId === 'number') {
      return badgeClassMap[nombrePorId(nombreOId).toLowerCase()] || 'badge-gray'
    }
    return badgeClassMap[nombreOId.toLowerCase()] || 'badge-gray'
  }

  return {
    estados: computed(() => estados.value),
    loading: computed(() => loading.value),
    cargar,
    nombrePorId,
    idPorNombre,
    color,
    badgeClass
  }
}
