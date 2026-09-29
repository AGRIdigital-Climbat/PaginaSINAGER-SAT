import { ref, watch, nextTick } from 'vue'
import { chatStream } from '../api/motoria'
import { ahora } from '../utils/motoria'

export interface FuenteChatDoc {
  chunk_id?: number
  titulo: string
  numeros?: string
  tipo?: string
  tipo_id?: number
  similitud?: number
}

export interface MensajeDocChat {
  rol: 'user' | 'assistant'
  texto: string
  fuentes: FuenteChatDoc[]
  fuentesAbiertas: boolean
  tiempo: string
  loading: boolean
  transcrito?: string
  error?: boolean
  errorNota?: string
  interrumpido?: boolean
}

const SUGERENCIAS_DOC = [
  'Que establece este documento?',
  'Cuales son los requisitos o plazos que define?',
  'Que obligaciones impone?',
  'Resume las disposiciones principales'
]

function keyHistorial(docId: number) { return `motoria_docchat_${docId}` }

export function useDocChat(docId: number | null) {
  const mensajes = ref<MensajeDocChat[]>([])
  const input = ref('')
  const enviando = ref(false)
  const avisoLento = ref(false)
  const chatScroll = ref<HTMLDivElement>()
  let ctrl: AbortController | null = null
  let avisoTimer: ReturnType<typeof setTimeout> | null = null

  function guardar() {
    try {
      if (!docId) return
      localStorage.setItem(keyHistorial(docId), JSON.stringify(mensajes.value.map(m => ({
        rol: m.rol, texto: m.texto, fuentes: m.fuentes, tiempo: m.tiempo,
        transcrito: m.transcrito || '', error: m.error || false, errorNota: m.errorNota || ''
      }))))
    } catch {}
  }

  function cargar() {
    try {
      if (!docId) return
      const raw = localStorage.getItem(keyHistorial(docId))
      if (!raw) return
      const data = JSON.parse(raw)
      if (Array.isArray(data) && data.length) {
        mensajes.value = data.map((m: any) => ({
          ...m, fuentesAbiertas: false, loading: false, texto: m.texto || ''
        }))
      }
    } catch {}
  }

  async function enviar() {
    const pregunta = input.value.trim()
    if (!pregunta || enviando.value || !docId) return
    enviando.value = true
    avisoLento.value = false
    if (avisoTimer) clearTimeout(avisoTimer)

    if (mensajes.value.length === 1 && mensajes.value[0].rol === 'assistant' && !mensajes.value[0].tiempo) {
      mensajes.value = []
    }

    mensajes.value.push({ rol: 'user', texto: pregunta, fuentes: [], fuentesAbiertas: false, tiempo: ahora(), loading: false })
    input.value = ''
    const idx = mensajes.value.push({
      rol: 'assistant', texto: '', fuentes: [], fuentesAbiertas: false,
      tiempo: ahora(), loading: true, error: false, errorNota: ''
    }) - 1
    scrollAbajo()

    avisoTimer = setTimeout(() => { if (enviando.value) avisoLento.value = true }, 20000)

    ctrl?.abort()
    ctrl = new AbortController()

    const body: any = { pregunta, documento_id: docId, limite: 10 }

    await chatStream(body,
      (token: string) => {
        mensajes.value[idx].texto += token
        if (token) { mensajes.value[idx].loading = false; avisoLento.value = false; if (avisoTimer) clearTimeout(avisoTimer) }
        guardar(); scrollAbajo()
      },
      (done: any) => {
        mensajes.value[idx].fuentes = done.fuentes || []
        mensajes.value[idx].loading = false
        enviando.value = false
        avisoLento.value = false
        if (avisoTimer) clearTimeout(avisoTimer)
        guardar(); scrollAbajo()
      },
      (err: string) => {
        const m = mensajes.value[idx]
        if (m) {
          if (m.texto) { m.error = true; m.errorNota = err; m.loading = false }
          else { mensajes.value[idx] = { rol: 'assistant', texto: err, fuentes: [], fuentesAbiertas: false, tiempo: ahora(), loading: false, error: true } }
        }
        enviando.value = false
        avisoLento.value = false
        if (avisoTimer) clearTimeout(avisoTimer)
        guardar()
      },
      ctrl.signal
    )
  }

  function usarSugerencia(s: string) { input.value = s; enviar() }

function limpiar() {
  if (!docId) return
  mensajes.value = []
  try { localStorage.removeItem(keyHistorial(docId)) } catch {}
}

  function scrollAbajo() {
    nextTick(() => { if (chatScroll.value) chatScroll.value.scrollTop = chatScroll.value.scrollHeight })
  }

  watch(mensajes, () => scrollAbajo(), { deep: true })

  return {
    mensajes, input, enviando, avisoLento, chatScroll, SUGERENCIAS_DOC,
    enviar, usarSugerencia, limpiar, guardar, cargar
  }
}
