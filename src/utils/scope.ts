import { useAuthStore } from '../stores/auth'

/**
 * Parámetros de alcance geográfico según el rol del usuario.
 * Como el backend no restringe estos GET, el frontend fuerza el alcance:
 * - Roles 1/2 (nacional): sin restricción, { }.
 * - Roles 3/4/5 (departamento): id_departamento del usuario.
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
  if (rol === 3 || rol === 4 || rol === 5) {
    if (auth.idDepartamento) p.id_departamento = auth.idDepartamento
    return p
  }
  return {}
}