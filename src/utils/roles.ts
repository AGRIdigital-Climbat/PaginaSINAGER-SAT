export const ROLES: Record<number, string> = {
  1: 'Superadmin',
  2: 'Admin',
  3: 'VIDECI Regional',
  4: 'UGR Sectores',
  5: 'DGR Gobernacion',
  6: 'UGR Municipio',
  7: 'Responsable Local',
  8: 'Alcalde',
  9: 'VIDECI Departamental'
}

export type Alcance = 'nacional' | 'departamento' | 'municipio' | 'propio'

export function getAlcance(idRol: number | null): Alcance {
  switch (idRol) {
    case 4:
    case 6:
    case 8:
      return 'municipio'
    case 5:
    case 9:
      return 'departamento'
    case 7:
      return 'propio'
    default:
      return 'nacional'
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
