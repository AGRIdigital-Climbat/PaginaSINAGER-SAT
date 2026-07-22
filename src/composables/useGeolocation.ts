import { ref } from 'vue'

export function useGeolocation() {
  const latitude = ref<number | null>(null)
  const longitude = ref<number | null>(null)
  const accuracy = ref<number | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  async function getCurrentPosition(targetAccuracy = 30, maxWaitMs = 15000): Promise<{ lat: number; lng: number } | null> {
    isLoading.value = true
    error.value = null

    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        error.value = 'Geolocalizacion no disponible'
        isLoading.value = false
        resolve(null)
        return
      }

      let bestLat = 0
      let bestLng = 0
      let bestAccuracy = Infinity
      let resolved = false

      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const acc = pos.coords.accuracy
          if (acc < bestAccuracy) {
            bestAccuracy = acc
            bestLat = pos.coords.latitude
            bestLng = pos.coords.longitude
            latitude.value = bestLat
            longitude.value = bestLng
            accuracy.value = bestAccuracy
          }
          if (acc <= targetAccuracy && !resolved) {
            resolved = true
            navigator.geolocation.clearWatch(watchId)
            isLoading.value = false
            resolve({ lat: bestLat, lng: bestLng })
          }
        },
        (err) => {
          if (!resolved) {
            resolved = true
            error.value = err.message
            isLoading.value = false
            resolve(null)
          }
        },
        { enableHighAccuracy: true, timeout: maxWaitMs, maximumAge: 0 }
      )

      setTimeout(() => {
        if (!resolved) {
          resolved = true
          navigator.geolocation.clearWatch(watchId)
          isLoading.value = false
          if (bestAccuracy < Infinity) {
            resolve({ lat: bestLat, lng: bestLng })
          } else {
            error.value = 'Tiempo de espera agotado'
            resolve(null)
          }
        }
      }, maxWaitMs)
    })
  }

  function reset() {
    latitude.value = null
    longitude.value = null
    accuracy.value = null
    error.value = null
  }

  return { latitude, longitude, accuracy, isLoading, error, getCurrentPosition, reset }
}
