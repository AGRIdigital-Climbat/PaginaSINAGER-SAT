export const ROLES: Record<number, string> = {
  1: 'Superadmin',
  2: 'Admin',
  3: 'VIDECI Regional',
  4: 'UGR Sectores',
  5: 'DGR Gobernacion',
  6: 'UGR Municipio',
  7: 'Responsable Local',
  8: 'Alcalde',
  9: 'VIDECI Departamental',
  14: 'Encargado de Almacén',
  18: 'Sistemas'
}

/**
 * Roles sin acceso a SINAGERSAT: Usuario recolector y Observador local (SIN-B).
 * En el catalogo live son id 12 y 13; se incluyen 10 y 11 por si la base los
 * reenumero. Tambien se comparan por nombre (esRolNombreBloqueado) para que el
 * bloqueo no dependa de la numeracion.
 */
export const ROLES_BLOQUEADOS: readonly number[] = [10, 11, 12, 13]

const NOMBRES_ROLES_BLOQUEADOS = ['usuario recolector', 'recolector', 'observador local']

export function esRolBloqueado(idRol: number | null | undefined): boolean {
  if (idRol === null || idRol === undefined || (idRol as unknown) === '') return false
  return ROLES_BLOQUEADOS.includes(Number(idRol))
}

/** Cotejo por nombre: cubre cambios de id en el catalogo /usuarios/roles. */
export function esRolNombreBloqueado(nombre: string | null | undefined): boolean {
  const n = String(nombre ?? '').toLowerCase().trim()
  if (!n) return false
  return NOMBRES_ROLES_BLOQUEADOS.some((b) => n.includes(b))
}

export type Alcance = 'nacional' | 'departamento' | 'municipio' | 'propio'

export function getAlcance(idRol: number | null): Alcance {
  switch (idRol) {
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

export const ROLES_RIDA: readonly number[] = [1, 2, 3, 4, 5, 6, 8, 9, 14, 15, 16, 17, 18, 19]

/** Roles que participan en RIDA / motores de aprobaci\u00f3n (excluye rol 7 Responsable Local). */
export function puedeAccederRida(idRol: number | null | undefined): boolean {
  if (idRol === null || idRol === undefined) return false
  return ROLES_RIDA.includes(Number(idRol))
}

export function getHomeRoute(idRol: number | null): string {
  if (idRol === 1 || idRol === 2 || idRol === 3 || idRol === 4 || idRol === 9 || idRol === 18) return '/sinagersat/ajustes/usuarios'
  // El 5 (DGR Gobernaci\u00f3n) no entra a 'EDAN Localidad' ni a 'ajustes': su
  // bandeja es la de solicitudes de ayuda del RIDA.
  if (idRol === 5) return '/sinagersat/solicitudes'
  // Rol 7 (Responsable Local) no participa en RIDA: aterriza en EDAN Localidad.
  return '/sinagersat/edanlocal/graficos'
}

export function isAdminGlobal(idRol: number | null): boolean {
  return idRol === 1 || idRol === 2 || idRol === 3 || idRol === 4 || idRol === 9 || idRol === 18
}

export function getNombreRol(idRol: number | null): string {
  return (idRol && ROLES[idRol]) || 'Operador'
}

/**
 * Alcance geográfico para las vistas con filtros (departamento/provincia/municipio).
 * Los roles de alcance 'propio' se tratan como 'municipio'.
 * Roles 1/2/3/4 → nacional · 5/9 → departamento · 6/7/8 → municipio.
 */
export type AlcanceGeo = 'nacional' | 'departamento' | 'municipio'

export function getAlcanceGeo(idRol: number | null): AlcanceGeo {
  const a = getAlcance(idRol)
  return a === 'propio' ? 'municipio' : a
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
  const num = (v: any): number | null => {
    const n = Number(v)
    return v == null || v === '' || Number.isNaN(n) ? null : n
  }
  // Extrae el id del municipio aunque venga anidado o con nombre alterno.
  const deptoDe = (e: any): number | null =>
    num(e.id_departamento ?? e.idDepartamento) ??
    num(e.municipio?.id_departamento ?? e.municipio?.idDepartamento) ??
    num(e.municipio?.departamento?.id) ??
    num(e.departamento?.id)
  const munDe = (e: any): number | null =>
    num(e.id_municipio ?? e.idMunicipio) ?? num(e.municipio?.id) ?? num(e.municipio?.id_municipio)

  if (a === 'municipio') {
    const objetivo = num(idMunicipio)
    if (objetivo == null) return []
    return items.filter((e) => munDe(e) === objetivo)
  }
  if (a === 'departamento') {
    const objetivo = num(idDepartamento)
    if (objetivo == null) return []
    return items.filter((e) => deptoDe(e) === objetivo)
  }
  if (a === 'propio') {
    const objetivo = num(userId)
    if (objetivo == null) return []
    return items.filter(
      (e) => num(e.idUsuario ?? e.id_usuario ?? e.id_edan_localidad_usuario) === objetivo
    )
  }
  return items
}
