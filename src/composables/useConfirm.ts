import { reactive } from 'vue'

interface ConfirmState {
  show: boolean
  titulo: string
  mensaje: string
  confirmText: string
  danger: boolean
  cargando: boolean
}

const state = reactive<ConfirmState>({
  show: false,
  titulo: 'Confirmar',
  mensaje: '',
  confirmText: 'Confirmar',
  danger: true,
  cargando: false
})

let resolver: ((ok: boolean) => void) | null = null

export function useConfirm() {
  function confirmar(opts: {
    titulo?: string
    mensaje: string
    confirmText?: string
    danger?: boolean
  }): Promise<boolean> {
    state.titulo = opts.titulo || 'Confirmar'
    state.mensaje = opts.mensaje
    state.confirmText = opts.confirmText || 'Confirmar'
    state.danger = opts.danger !== false
    state.show = true
    state.cargando = false
    return new Promise<boolean>((resolve) => { resolver = resolve })
  }

  function confirmarOk() {
    state.cargando = true
    setTimeout(() => {
      state.show = false
      state.cargando = false
      resolver?.(true)
      resolver = null
    }, 200)
  }

  function cancelar() {
    state.show = false
    state.cargando = false
    resolver?.(false)
    resolver = null
  }

  return { state, confirmar, confirmarOk, cancelar }
}
