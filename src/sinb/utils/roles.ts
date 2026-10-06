/* ═══════════════════════════════════════════════════════════════════
   Matriz de menú del SIN-B por rol (TAREAS_SINB §4).
   La autorización real está en el servidor (permiso del endpoint + RLS);
   esto solo decide QUÉ se muestra en el sidebar y qué altas se ocultan.
   Refinable con GET /auth/mis-permisos cuando el backend lo exponga.
   ═══════════════════════════════════════════════════════════════════ */

export type SeccionSinb =
  | 'inicio'
  | 'pronostico'
  | 'validacion'
  | 'catalogos'
  | 'mapa'
  | 'ndvi'
  | 'recomendaciones'
  | 'bioindicadores'
  | 'configuracion'

export const SECCIONES: SeccionSinb[] = [
  'inicio', 'pronostico', 'validacion', 'catalogos',
  'mapa', 'ndvi', 'recomendaciones', 'bioindicadores', 'configuracion'
]

/** Escrituras /sinb/* en backend: solo superadmin (1) y admin (2). */
export function puedeEscribir(idRol: number | null | undefined): boolean {
  return idRol === 1 || idRol === 2
}

/** Validación de pronóstico y recomendaciones: ámbito municipal+. */
export function puedeValidar(idRol: number | null | undefined): boolean {
  return idRol === 1 || idRol === 2 || idRol === 4 || idRol === 6 || idRol === 8 || idRol === 9
}

/** Ámbito geográfico del rol — MISMO mapeo que EDAN (`getAlcanceGeo` de src/utils/roles.ts):
 *  rol 1 → **nacional** (vista geográfica completa) · 1/2/3/4 → nacional · 5/9 → departamento · 6/7/8 → municipio. */
export function alcance(idRol: number | null | undefined): 'nacional' | 'departamento' | 'municipio' {
  if (idRol === 1) return 'nacional' // superadmin: siempre vista nacional
  if (idRol === 6 || idRol === 7 || idRol === 8) return 'municipio'
  if (idRol === 5 || idRol === 9) return 'departamento'
  return 'nacional' // 1/2/3/4 y desconocidos → nacional
}

/** Idéntico a `getAlcanceGeo` de EDAN (alias legible). */
export type AlcanceGeo = 'nacional' | 'departamento' | 'municipio'

export function getAlcanceGeo(idRol: number | null | undefined): AlcanceGeo {
  return alcance(idRol)
}

/**
 * Secciones visibles para el rol (9 claves internas; el sidebar agrupa
 * los catálogos dentro de **Configuración** — ver §4 de TAREAS_SINB):
 * - **1 (superadmin): SIEMPRE todas — ve todo, sin excepción.**
 * - 2 (admin): las 9 + CRUD completo.
 * - 4,6,8 (UGR/municipal): las 9 (captura + validación, alcance a su municipio).
 * - 3,5,7,9: sin Validación ni Recomendaciones (lectura/captura).
 * - resto: Inicio, Pronóstico, Catálogos, Bioindicadores, Configuración.
 */
export function seccionesVisibles(idRol: number | null | undefined): SeccionSinb[] {
  // Superadmin: acceso total garantizado (cualquier cambio futuro de la matriz no lo afecta).
  if (idRol === 1) return [...SECCIONES]

  if (idRol == null) return ['inicio', 'pronostico', 'catalogos', 'bioindicadores', 'configuracion']

  const admin = puedeEscribir(idRol)
  const municipal = puedeValidar(idRol)

  if (admin || municipal) return [...SECCIONES]

  if ([3, 5, 7, 9].includes(idRol)) {
    return [
      'inicio', 'pronostico', 'catalogos',
      'mapa', 'ndvi', 'bioindicadores', 'configuracion'
    ]
  }

  return ['inicio', 'pronostico', 'catalogos', 'bioindicadores', 'configuracion']
}

export function puedeVer(idRol: number | null | undefined, seccion: SeccionSinb): boolean {
  return seccionesVisibles(idRol).includes(seccion)
}

/** Ruta inicial tras el login SIN-B. */
export function rutaInicio(): string {
  return '/sinb/panel'
}
