import { ref, watch, onBeforeUnmount } from 'vue'

/**
 * Descarga un PDF desde una URL (autenticada vía header) y lo expone como
 * ObjectURL para usarlo en <iframe>/<embed>. Libera el blob previo y al cierre.
 */
export function usePdfBlob() {
  const blobUrl = ref('')
  const cargando = ref(false)
  const error = ref('')

  watch((() => null), () => {}, { immediate: false })

  async function cargar(url: string) {
    cargando.value = true
    error.value = ''
    try {
      const r = await fetch(url)
      if (!r.ok) throw new Error(`Error ${r.status}`)
      const b = await r.blob()
      if (blobUrl.value) URL.revokeObjectURL(blobUrl.value)
      blobUrl.value = URL.createObjectURL(b)
    } catch (e: any) {
      error.value = 'No se pudo cargar el PDF: ' + (e?.message || '')
    } finally {
      cargando.value = false
    }
  }

  function limpiar() {
    if (blobUrl.value) { URL.revokeObjectURL(blobUrl.value); blobUrl.value = '' }
    cargando.value = false
    error.value = ''
  }

  onBeforeUnmount(limpiar)

  return { blobUrl, cargando, error, cargar, limpiar }
}
