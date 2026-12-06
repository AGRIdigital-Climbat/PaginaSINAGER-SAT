import { ref, computed } from 'vue'
import { motoriaApi } from '../api/motoria'
import { badgeClass } from '../utils/motoria'

const tipos = ref<any[]>([])
const loaded = ref(false)

export function useTipos() {
  async function loadTipos() {
    try {
      const r = await motoriaApi.tipos()
      const d = await r.json()
      tipos.value = d.data || d.tipos || []
      loaded.value = true
    } catch {
      loaded.value = true
    }
  }

  const activos = computed(() => tipos.value.filter((t: any) => t.activo !== false))

  function claseDe(prioridad: number) {
    return badgeClass(prioridad)
  }

  function nombreDe(tipoId: number) {
    const t = tipos.value.find((x: any) => x.id === tipoId)
    return t ? t.nombre : ''
  }

  return { tipos, activos, loaded, loadTipos, claseDe, nombreDe }
}
