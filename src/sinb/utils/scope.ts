import { useSinbAuthStore } from '../stores/auth'

/**
 * Parámetros de alcance geográfico según el rol del usuario (SIN-B).
 * Espejo de `src/utils/scope.ts` (EDAN) — el backend no restringe los GET,
 * así que el frontend FUERZA el alcance en cada query:
 * - Roles 1/2/3/4 (**rol 1 = nacional**): sin restricción, `{}`.
 * - Roles 5/9 (departamento): `id_departamento` del usuario.
 * - Roles 6/7/8 (municipio): `id_municipio` (+ provincia/departamento) del usuario.
 */
export function scopeParamsPorRol(): Record<string, any> {
  const auth = useSinbAuthStore()
  auth.asegurarCargado()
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
 * Combina los filtros del componente con el alcance del rol sin que puedan
 * ampliarlo: una geo-key del componente solo gana si trae valor; si viene
 * `null`/`undefined` se conserva (o se descarta) la del alcance, nunca lo borra.
 * El resto de parámetros (estado, fechas, tipo, etc.) pasan tal cual.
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
