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
  switch (idRol) {
    case 1: return '/admin-bd'
    case 2: return '/admin/usuarios'
    case 6: return '/edan/localidades'
    case 3:
    case 5:
    case 8: return '/consolidado'
    case 4: return '/reportes'
    case 7: return '/reportes'
    default: return '/reportes'
  }
}

export function getNombreRol(idRol: number | null): string {
  return (idRol && ROLES[idRol]) || 'Operador'
}
