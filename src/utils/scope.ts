import { useAuthStore } from '../stores/auth'

/**
 * Parámetros de alcance geográfico según el rol del usuario.
 * Como el backend no restringe estos GET, el frontend fuerza el alcance:
 * - Roles 1/2/3/4 (nacional): sin restricción, { }.
 * - Roles 5/9 (departamento): id_departamento del usuario.
 * - Roles 6/7/8 (municipio): id_municipio (+ provincia/departamento) del usuario.
 */
export function scopeParamsPorRol(): Record<string, any> {
  const auth = useAuthStore()
  const rol = Number(auth.idRol)
  const p: Record<string, any> = {}
  if (rol === 6 || rol === 7 || rol === 8) {
    if (auth.idMunicipio) p.id_municipio = auth.idMunicipio
    if (auth.idProvincia) p.id_provincia = auth.idProvincia
    if (auth.idDepartamento) p.id_departamento = auth.idDepartamento
    return p
  }
  if (rol === 5 || rol === 9) {
    if (auth.idDepartamento) p.id_departamento = auth.idDepartamento
    return p
  }
  return {}
}

const GEO_KEYS = ['id_departamento', 'id_provincia', 'id_municipio'] as const

/**
 * Alcance para los endpoints de resumen (`/edan/resumen/formularios/*`) y
 * fotos, que NO aplican scope server-side: la web lo manda SIEMPRE.
 * - 1-4 (nacional): `{}`.
 * - 5/9 (departamento): `id_departamento`.
 * - 6/8 (municipio): municipio + provincia + departamento.
 * - 7 (Responsable local): **nivel municipal** (mismo criterio que el mapa:
 *   TODO su municipio, no solo lo suyo) — decisión 2026-10-21. Si el auth no
 *   trae municipio, se estrecha a `id_usuario` (solo sus datos) para no
 *   abrir alcance nacional por dato faltante.
 */
export function alcanceResumen(): Record<string, any> {
  const auth = useAuthStore()
  const rol = Number(auth.idRol)
  if (rol === 7) {
    if (auth.idMunicipio) {
      const p: Record<string, any> = { id_municipio: auth.idMunicipio }
      if (auth.idProvincia) p.id_provincia = auth.idProvincia
      if (auth.idDepartamento) p.id_departamento = auth.idDepartamento
      return p
    }
    return auth.userId ? { id_usuario: auth.userId } : {}
  }
  if (rol === 6 || rol === 8) {
    const p: Record<string, any> = {}
    if (auth.idMunicipio) p.id_municipio = auth.idMunicipio
    if (auth.idProvincia) p.id_provincia = auth.idProvincia
    if (auth.idDepartamento) p.id_departamento = auth.idDepartamento
    return p
  }
  if (rol === 5 || rol === 9) {
    return auth.idDepartamento ? { id_departamento: auth.idDepartamento } : {}
  }
  return {}
}

/**
 * Refuerzo de "solo sus datos" para los roles de alcance propio (7 —
 * Responsable local) en historial/gráficos/galería: aunque el server ya
 * estrecha en algunos GETs, la web manda SIEMPRE `id_usuario` para que el
 * rol 7 nunca vea datos ajenos (filtros AND: el server intersecta).
 * Roles 6/8 → municipio (lo aplica el server o `scopeParamsPorRol`).
 */
export function alcancePropioParams(): Record<string, any> {
  const auth = useAuthStore()
  if (Number(auth.idRol) === 7 && auth.userId) return { id_usuario: auth.userId }
  return {}
}

/**
 * Combina los filtros del componente con el alcance del rol sin que puedan
 * ampliarlo: una geo-key del componente solo wins si trae valor; si viene
 * `null`/`undefined` se conserva (o se descarta) la del alcance, nunca lo borra.
 * El resto de parámetros (tipo de evento, fechas, etc.) pasan tal cual.
 */
export function mergeScopeParams(params: Record<string, any> = {}): Record<string, any> {
  const scope = scopeParamsPorRol()
  const query: Record<string, any> = { ...params }
  for (const k of GEO_KEYS) {
    if (query[k] == null) {
      if (scope[k] != null) query[k] = scope[k]
      else delete query[k]
    }
  }
  return query
}