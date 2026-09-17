export const ROLES: Record<number, string> = {
  1: 'Superadmin',
  2: 'Admin',
  3: 'VIDECI Regional',
  4: 'UGR Sectores',
  5: 'UGR Gobernacion',
  6: 'UGR Municipio',
  7: 'Responsable Local',
  8: 'Alcalde'
}

export type Alcance = 'nacional' | 'departamento' | 'municipio' | 'propio'

export function getAlcance(idRol: number | null): Alcance {
  switch (idRol) {
    case 5: return 'departamento'
    case 6: return 'municipio'
    case 8: return 'municipio'
    case 7: return 'propio'
    default: return 'nacional'
  }
}

export function getHomeRoute(idRol: number | null): string {
  if (idRol === 1 || idRol === 2) return '/sinagersat/ajustes/usuarios'
  return '/sinagersat/edanlocal/graficos'
}

export function getNombreRol(idRol: number | null): string {
  return (idRol && ROLES[idRol]) || 'Operador'
}

export interface AlcanceFiltro {
  idRol: number | null
  idMunicipio?: number | null
  idDepartamento?: number | null
  userId?: number | null
}

export function filterByAlcance<T extends Record<string, any>>(
  items: T[],
  { idRol, idMunicipio, idDepartamento, userId }: AlcanceFiltro
): T[] {
  const a = getAlcance(idRol)
  if (a === 'municipio') {
    return items.filter((e) => e.municipio?.id === idMunicipio)
  }
  if (a === 'departamento') {
    return items.filter(
      (e) => (e.municipio?.id_departamento ?? e.municipio?.idDepartamento) === idDepartamento
    )
  }
  if (a === 'propio') {
    return items.filter(
      (e) => (e.idUsuario ?? e.id_usuario) === userId
    )
  }
  return items
}
