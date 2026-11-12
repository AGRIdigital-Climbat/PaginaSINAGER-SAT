/**
 * Configuración de las bandejas de trabajo del RIDA por rol.
 *
 * Cada rol involucrado en el flujo de solicitudes de ayuda humanitaria tiene
 * una bandeja que muestra **sólo lo que le toca hacer**:
 *
 * - `gestion`   → roles municipales (6/7/8): crear y dar seguimiento.
 * - `revision`  → VIDECI (3/9): validar (con informe PDF) y rechazar.
 * - `visacion`  → quien visa un nivel de la cadena (3/6/9/15/16/17).
 * - `consulta`  → administración y roles sin nivel (1/2/4/5/7): sólo lectura.
 *
 * Las acciones concretas se resuelven con `accionesDisponibles()` y
 * `esMiTurno()` de `utils/solicitudes.ts`; este archivo sólo describe el rol.
 */

export type CapacidadRida = 'gestion' | 'revision' | 'visacion' | 'consulta'

export interface PerfilBandeja {
  rol: number
  /** Fragmento estable de URL de la bandeja del rol (`/rida/bandeja/<slug>`). */
  slug: string
  /** Nombre institucional del rol, para el encabezado. */
  nombre: string
  /** Título corto de la bandeja. */
  titulo: string
  /** Qué debe hacer este rol, en una línea. */
  descripcion: string
  capacidades: CapacidadRida[]
  /** Puntos concretos de responsabilidad, mostrados como guía. */
  responsabilidades: string[]
}

export const PERFILES_BANDEJA: Record<number, PerfilBandeja> = {
  1: {
    rol: 1,
    slug: 'admin',
    nombre: 'Administrador del sistema',
    titulo: 'Supervisión nacional',
    descripcion: 'Monitorea todas las solicitudes de ayuda del país en cada etapa.',
    capacidades: ['consulta'],
    responsabilidades: [
      'Ver el universo completo de solicitudes, sin filtro territorial.',
      'Seguir el avance por etapa y detectar expedientes detenidos.'
    ]
  },
  2: {
    rol: 2,
    slug: 'supervisor',
    nombre: 'Administrador supervisor',
    titulo: 'Supervisión nacional',
    descripcion: 'Consulta de sólo lectura sobre todas las solicitudes.',
    capacidades: ['consulta'],
    responsabilidades: [
      'Ver el universo completo de solicitudes, sin filtro territorial.',
      'Seguir el avance por etapa y detectar expedientes detenidos.'
    ]
  },
  3: {
    rol: 3,
    slug: 'videci-regional',
    nombre: 'VIDECI Regional',
    titulo: 'Revisión y visación nacional',
    descripcion: 'Valida expedientes, rechaza y visa los niveles de ayuda humanitaria.',
    capacidades: ['revision', 'visacion'],
    responsabilidades: [
      'Validar las solicitudes enviadas por el municipio con el informe PDF.',
      'Rechazar de forma terminal los expedientes que no correspondan.',
      'Visar los niveles de la cadena de ayuda humanitaria.'
    ]
  },
  4: {
    rol: 4,
    slug: 'ugr-sectores',
    nombre: 'UGR Sectores',
    titulo: 'Consulta institucional',
    descripcion: 'Consulta las solicitudes de su alcance; el flujo v2.60.0 no le asigna visación.',
    capacidades: ['consulta'],
    responsabilidades: [
      'Seguir el avance de las solicitudes de su alcance.',
      'Coordinar con los roles que sí tienen visación en la cadena.'
    ]
  },
  5: {
    rol: 5,
    slug: 'dgr',
    nombre: 'DGR Gobernación',
    titulo: 'Consulta departamental',
    descripcion: 'Consulta las solicitudes de su departamento; el flujo v2.60.0 no le asigna visación.',
    capacidades: ['consulta'],
    responsabilidades: [
      'Seguir el avance de las solicitudes de su departamento.',
      'Coordinar con VIDECI Departamental (rol 9) para la validación.'
    ]
  },
  6: {
    rol: 6,
    slug: 'ugr-municipio',
    nombre: 'UGR Municipio',
    titulo: 'Gestión municipal y visación de entrega',
    descripcion: 'Crea solicitudes del municipio y visa el nivel de entrega.',
    capacidades: ['gestion', 'visacion'],
    responsabilidades: [
      'Crear las solicitudes de ayuda de su municipio (nacen ENVIADAS).',
      'Visar el nivel de entrega cuando el expediente llega a DESPACHADA.'
    ]
  },
  7: {
    rol: 7,
    slug: 'responsable-local',
    nombre: 'Responsable local',
    titulo: 'Gestión municipal',
    descripcion: 'Crea y da seguimiento a las solicitudes de ayuda de su municipio.',
    capacidades: ['gestion'],
    responsabilidades: [
      'Preparar las solicitudes del municipio.',
      'Seguir el avance de la cadena de aprobación.'
    ]
  },
  8: {
    rol: 8,
    slug: 'alcalde',
    nombre: 'Alcalde',
    titulo: 'Gestión municipal',
    descripcion: 'Crea y da seguimiento a las solicitudes de ayuda de su municipio.',
    capacidades: ['gestion'],
    responsabilidades: [
      'Preparar las solicitudes del municipio.',
      'Seguir el avance de la cadena de aprobación.'
    ]
  },
  9: {
    rol: 9,
    slug: 'videci-departamental',
    nombre: 'VIDECI Departamental',
    titulo: 'Revisión y visación departamental',
    descripcion: 'Valida con informe PDF y visa validación, despacho y niveles de ayuda humanitaria.',
    capacidades: ['revision', 'visacion'],
    responsabilidades: [
      'Validar las solicitudes de su departamento adjuntando el informe PDF.',
      'Visar el nivel de validación y el de despacho.',
      'Visar los niveles de la cadena de ayuda humanitaria.'
    ]
  },
  15: {
    rol: 15,
    slug: 'viceministro',
    nombre: 'Viceministro',
    titulo: 'Visación nacional',
    descripcion: 'Visa los niveles de Viceministro y Revisión de artículos.',
    capacidades: ['visacion'],
    responsabilidades: [
      'Aprobar o devolver el nivel de Viceministro.',
      'Aprobar o devolver la Revisión de artículos.'
    ]
  },
  16: {
    rol: 16,
    slug: 'dgea',
    nombre: 'DGEA',
    titulo: 'Visación nacional',
    descripcion: 'Visa el nivel de la Dirección General de Emergencia y Auxilio.',
    capacidades: ['visacion'],
    responsabilidades: [
      'Aprobar o devolver el nivel de DGEA.'
    ]
  },
  17: {
    rol: 17,
    slug: 'suministro',
    nombre: 'Gestión de suministro',
    titulo: 'Visación nacional de suministro',
    descripcion: 'Visa el nivel de suministro antes del despacho.',
    capacidades: ['visacion'],
    responsabilidades: [
      'Aprobar o devolver el nivel de suministro.'
    ]
  }
}

/** Perfil de bandeja del rol, o `null` si el rol no participa en RIDA. */
export function perfilBandeja(rol: number | null | undefined): PerfilBandeja | null {
  if (rol == null) return null
  return PERFILES_BANDEJA[rol] ?? null
}

/** Prefijo común de todas las bandejas por rol. */
export const PREFIJO_BANDEJA = '/sinagersat/rida/bandeja'

/** Ruta de la bandeja del rol. Sin perfil cae al listado de eventos RIDA. */
export function rutaBandeja(rol: number | null | undefined): string {
  const p = perfilBandeja(rol)
  return p ? `${PREFIJO_BANDEJA}/${p.slug}` : '/sinagersat/rida/eventos'
}

/** Rol dueño del `slug`, o `null` si no corresponde a ninguna bandeja. */
export function rolPorSlug(slug: string | null | undefined): number | null {
  if (!slug) return null
  const hit = Object.values(PERFILES_BANDEJA).find((p) => p.slug === slug)
  return hit ? hit.rol : null
}
