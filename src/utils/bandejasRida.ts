/**
 * Configuración de las bandejas de trabajo del RIDA por rol.
 *
 * Cada rol involucrado en el flujo de solicitudes de ayuda humanitaria tiene
 * una bandeja que muestra **sólo lo que le toca hacer**:
 *
 * - `gestion`   → roles municipales (6/7/8): crear, corregir y enviar.
 * - `revision`  → VIDECI (3/9): revisar, observar, validar, iniciar aprobaciones.
 * - `visacion`  → quien visa un nivel de la cadena (3/4/5/6/8/9).
 * - `consulta`  → administración (1/2): supervisión de sólo lectura.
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
    descripcion: 'Revisa, valida e inicia aprobaciones; visa el nivel final de la cadena.',
    capacidades: ['revision', 'visacion'],
    responsabilidades: [
      'Iniciar la revisión de las solicitudes enviadas por el municipio.',
      'Validar el expediente o devolverlo con observaciones.',
      'Iniciar las aprobaciones al validar y visar el nivel que le corresponde.'
    ]
  },
  4: {
    rol: 4,
    slug: 'ugr-sectores',
    nombre: 'UGR Sectores',
    titulo: 'Visación de mi nivel',
    descripcion: 'Visa el nivel de la cadena de visaciones que le corresponde.',
    capacidades: ['visacion'],
    responsabilidades: [
      'Aprobar o devolver su nivel cuando el expediente entra en aprobación.'
    ]
  },
  5: {
    rol: 5,
    slug: 'dgr',
    nombre: 'DGR Gobernación',
    titulo: 'Visación de mi nivel',
    descripcion: 'Visa el nivel de la cadena que le corresponde en su departamento.',
    capacidades: ['visacion'],
    responsabilidades: [
      'Aprobar o devolver su nivel en las solicitudes de su departamento.'
    ]
  },
  6: {
    rol: 6,
    slug: 'ugr-municipio',
    nombre: 'UGR Municipio',
    titulo: 'Gestión municipal y visación',
    descripcion: 'Crea y envía solicitudes del municipio y visa el nivel que le corresponde.',
    capacidades: ['gestion', 'visacion'],
    responsabilidades: [
      'Enviar a revisión los borradores del municipio.',
      'Corregir y reenviar las solicitudes observadas.',
      'Visar su nivel cuando el expediente entra en aprobación.'
    ]
  },
  7: {
    rol: 7,
    slug: 'responsable-local',
    nombre: 'Responsable local',
    titulo: 'Gestión municipal',
    descripcion: 'Crea, corrige y envía las solicitudes de ayuda de su municipio.',
    capacidades: ['gestion'],
    responsabilidades: [
      'Preparar y enviar a revisión las solicitudes del municipio.',
      'Corregir y reenviar lo observado por la instancia revisora.'
    ]
  },
  8: {
    rol: 8,
    slug: 'alcalde',
    nombre: 'Alcalde',
    titulo: 'Gestión y visación municipal',
    descripcion: 'Gestiona las solicitudes del municipio y visa el nivel que le corresponde.',
    capacidades: ['gestion', 'visacion'],
    responsabilidades: [
      'Enviar a revisión los borradores y corregir los observados.',
      'Visar su nivel cuando el expediente entra en aprobación.'
    ]
  },
  9: {
    rol: 9,
    slug: 'videci-departamental',
    nombre: 'VIDECI Departamental',
    titulo: 'Revisión y visación departamental',
    descripcion: 'Revisa, valida e inicia aprobaciones y visa el nivel que le corresponde.',
    capacidades: ['revision', 'visacion'],
    responsabilidades: [
      'Revisar, validar u observar las solicitudes de su departamento.',
      'Iniciar las aprobaciones al validar.',
      'Visar su nivel de la cadena de visaciones.'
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
