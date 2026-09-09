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
