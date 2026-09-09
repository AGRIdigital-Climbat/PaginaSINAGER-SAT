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
    case 1: return '/sinagersat/ajustes/usuarios'
    case 2: return '/sinagersat/ajustes/usuarios'
    case 6: return '/sinagersat/edanmunicipal/firma'
    case 3:
    case 5:
    case 8: return '/sinagersat/edanmunicipal/consolidar'
    case 4: return '/sinagersat/edanlocal/historial'
    case 7: return '/sinagersat/edanlocal/historial'
    default: return '/sinagersat/edanlocal/graficos'
  }
}

export function getNombreRol(idRol: number | null): string {
  return (idRol && ROLES[idRol]) || 'Operador'
}
