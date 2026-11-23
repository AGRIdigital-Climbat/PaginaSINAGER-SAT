import type { GrupoEtarioCatalogo, GrupoVulnerableCatalogo, TipoLocalidad } from '../types'

/* ═══════════════════════════════════════════════════════════════════════════
   RESPALDOS DUROS DE CATÁLOGO (page01)
   ───────────────────────────────────────────────────────────────────────────
   Copia fiel de lo que la app Flutter usa cuando el catálogo no está, para
   que la web NUNCA muestre un select vacío por culpa de la red:

   • Tipos de localidad ..... `kTiposLocalidadId`  (models/edan.dart:3802-3824)
     page01 los aplica así:
       `catalogo.isNotEmpty ? catalogo.map((t) => t.nombre) : kTiposLocalidadId.keys`
       (edan_page01.dart:394-396)
   • Grupos etarios ......... `EdanImpactoPoblacion().gruposEtarios`
                              (models/edan.dart:330-333), usados por
       `gruposDesdeCatalogo([])` cuando el catálogo viene vacío.
   • Grupos vulnerables ..... `_kNombresGrupoVulnerable`
                              (models/edan.dart, ids 1-8), usados por
       `proteccionDesdeCatalogo([])` en el mismo caso.

   Los IDs son los que exige el servidor: el payload V2 valida el set exacto
   1-4 en `impacto_poblacion` y 1-8 en `proteccion` (padding obligatorio).
   ═══════════════════════════════════════════════════════════════════════════ */

/** `kTiposLocalidadId` de la app, en el mismo orden. */
export const TIPOS_LOCALIDAD_ID: Record<string, number> = {
  Localidad: 1,
  Comunidad: 2,
  'Comunidad indígena': 3,
  'Comunidad campesina': 4,
  Ayllu: 5,
  Marka: 6,
  TIOC: 7,
  TCO: 8,
  OTB: 9,
  'Distrito municipal': 10,
  'Distrito indígena originario campesino': 11,
  Barrio: 12,
  Zona: 13,
  'Centro poblado': 14,
  'Pueblo indígena': 15,
  Capitanía: 16,
  Cabildo: 17,
  'Sindicato agrario': 18,
  Subcentral: 19,
  'Central agraria': 20,
  'Territorio indígena': 21
}

/** Filas equivalentes a `GET /edan/tipo-localidad` para el selector de page01. */
export const TIPOS_LOCALIDAD_RESPALDO: TipoLocalidad[] = Object.entries(
  TIPOS_LOCALIDAD_ID
).map(([nombre, id]) => ({
  id_tipo_localidad: id,
  nombre,
  orden: id
}))

/** Los 4 grupos etarios por defecto (edan.dart:330-333), con su id real 1-4. */
export const GRUPOS_ETARIOS_RESPALDO: GrupoEtarioCatalogo[] = [
  { id_grupo_etario: 1, nombre: 'Niño (a) 0-5 años', orden: 1 },
  { id_grupo_etario: 2, nombre: 'Escolar de 6-18 años', orden: 2 },
  { id_grupo_etario: 3, nombre: 'Adulto de 19-60 años', orden: 3 },
  { id_grupo_etario: 4, nombre: 'Adulto mayor de 60 años adelante', orden: 4 }
]

/** Los 8 grupos vulnerables por defecto (`_kNombresGrupoVulnerable`), ids 1-8. */
export const GRUPOS_VULNERABLES_RESPALDO: GrupoVulnerableCatalogo[] = [
  { id_grupo_vulnerable: 1, nombre: 'Niñas y niños 0-5 años', orden: 1 },
  { id_grupo_vulnerable: 2, nombre: 'Niñas y niños 6-12 años', orden: 2 },
  { id_grupo_vulnerable: 3, nombre: 'Adolescentes', orden: 3 },
  { id_grupo_vulnerable: 4, nombre: 'Mujeres lactantes', orden: 4 },
  { id_grupo_vulnerable: 5, nombre: 'Mujeres embarazadas', orden: 5 },
  { id_grupo_vulnerable: 6, nombre: 'Adultos mayores', orden: 6 },
  { id_grupo_vulnerable: 7, nombre: 'Personas con discapacidad', orden: 7 },
  { id_grupo_vulnerable: 8, nombre: 'Personas con enfermedad crónica', orden: 8 }
]

/* ─────────────── Resolución nombre ↔ id (page01) ─────────────── */

/** `_normalizarTipoLocalidad` de la app: minúsculas sin tildes, ñ → n. */
export function normalizarTipoLocalidad(s: string): string {
  return String(s ?? '')
    .toLowerCase()
    .replaceAll('á', 'a')
    .replaceAll('é', 'e')
    .replaceAll('í', 'i')
    .replaceAll('ó', 'o')
    .replaceAll('ú', 'u')
    .replaceAll('ñ', 'n')
}

/**
 * `tipoLocalidadIdPorNombre` (edan.dart:3837). Resuelve_insensible a acentos.
 * Devuelve `null` si el nombre no está en el catálogo, igual que la app.
 */
export function tipoLocalidadIdPorNombre(
  nombre: string | null | undefined,
  catalogo: TipoLocalidad[] = []
): number | null {
  const s = normalizarTipoLocalidad(String(nombre ?? ''))
  if (!s) return null
  // Primero el catálogo del servidor (puede traer tipos nuevos), luego el respaldo.
  const delCatalogo = catalogo.find((t) => normalizarTipoLocalidad(t.nombre) === s)
  if (delCatalogo) return delCatalogo.id_tipo_localidad
  for (const [clave, id] of Object.entries(TIPOS_LOCALIDAD_ID)) {
    if (normalizarTipoLocalidad(clave) === s) return id
  }
  return null
}

/**
 * `tipoLocalidadNombreCanonico` (edan.dart:3849): el nombre del catálogo que
 * coincide sin acentos/mayúsculas, o el mismo texto si no hay coincidencia.
 */
export function tipoLocalidadNombreCanonico(
  nombre: string | null | undefined,
  catalogo: TipoLocalidad[] = []
): string {
  const s = normalizarTipoLocalidad(String(nombre ?? ''))
  if (!s) return ''
  const delCatalogo = catalogo.find((t) => normalizarTipoLocalidad(t.nombre) === s)
  if (delCatalogo) return delCatalogo.nombre
  for (const clave of Object.keys(TIPOS_LOCALIDAD_ID)) {
    if (normalizarTipoLocalidad(clave) === s) return clave
  }
  return String(nombre ?? '')
}
