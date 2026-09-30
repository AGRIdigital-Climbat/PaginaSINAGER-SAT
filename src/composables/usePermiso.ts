import { reactive } from 'vue'

interface PermisoState {
  show: boolean
  titulo: string
  mensaje: string
}

const state = reactive<PermisoState>({
  show: false,
  titulo: 'Sin permiso',
  mensaje: ''
})

let timer: ReturnType<typeof setTimeout> | null = null

export function usePermiso() {
  function mostrar(opts: { titulo?: string; mensaje: string }) {
    state.titulo = opts.titulo || 'Sin permiso'
    state.mensaje = opts.mensaje
    state.show = true
    if (timer) clearTimeout(timer)
  }

  function cerrar() {
    state.show = false
    if (timer) clearTimeout(timer)
  }

  return { state, mostrar, cerrar }
}