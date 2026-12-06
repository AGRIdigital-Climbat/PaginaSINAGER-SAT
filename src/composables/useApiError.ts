import { ref } from 'vue'

export function useApiError() {
  const error = ref<string | null>(null)

  function setError(e: any, fallback = 'Ocurrió un error') {
    const detail = e?.response?.data?.detail || e?.response?.data?.message || e?.message
    error.value = typeof detail === 'string' ? detail : fallback
  }

  function clear() {
    error.value = null
  }

  return { error, setError, clear }
}

export function mensajeError(e: any, fallback = 'Ocurrió un error'): string {
  const detail = e?.response?.data?.detail || e?.response?.data?.message || e?.message
  return typeof detail === 'string' ? detail : fallback
}