let pendingPhotos: Record<string, File | null> = {}

export function setPendingPhotos(photos: Record<string, File | null>) {
  pendingPhotos = { ...photos }
}

export function getPendingPhotos(): Record<string, File | null> {
  return { ...pendingPhotos }
}

export function clearPendingPhotos() {
  pendingPhotos = {}
}
