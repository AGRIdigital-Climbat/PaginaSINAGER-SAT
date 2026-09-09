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
  'borrador': '#607D8B',
  'enviado': '#2196F3',
  'en revisión': '#FFB300',
  'en revision': '#FFB300',
  'aprobado': '#4CAF50',
  'rechazado': '#F44336',
  'aprobado ajuste': '#FFB300',
  'cerrado': '#607D8B'
}

const badgeClassMap: Record<string, string> = {
  'borrador': 'badge-gray',
  'enviado': 'badge-sent',
  'en revisión': 'badge-review',
  'en revision': 'badge-review',
  'aprobado': 'badge-success',
  'rechazado': 'badge-danger',
  'aprobado ajuste': 'badge-review',
  'cerrado': 'badge-gray'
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
      return colorMap[nombrePorId(nombreOId).toLowerCase()] || '#64748b'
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
