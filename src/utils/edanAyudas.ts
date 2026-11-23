/**
 * Guía interactiva del wizard — equivalente web de `consejosAyuda` /
 * `tituloAyuda` de `_construirPaginas()` (`edan_form_wizard.dart:259-554`).
 *
 * Los textos están copiados **verbatim** del fuente Flutter: no se traducen,
 * no se "mejoran" y no se corrigen sus tildes, porque el objetivo es paridad
 * exacta con la app. Si se cambia uno, se cambia también en Flutter.
 *
 * `instruccion` de la página NO se pinta en la tarjeta (tampoco en Flutter:
 * `EdanSeccionInstruction` no la usa en su `build`), pero sirve de **fallback**
 * de consejos cuando una página no define los suyos
 * (`edan_form_wizard.dart:1461`: `setConsejos(p.consejosAyuda ?? [p.instruccion])`).
 */

/** Switch maestro: en `false` se oculta el botón `Ayuda` de todas las páginas.
 *  Espejo de `kAyudasHabilitadas` (`edan_form_wizard.dart:94`). */
export const AYUDAS_HABILITADAS = true

export interface AyudaPagina {
  /** `tituloAyuda`; si falta, la UI usa `¿Cómo llenar "<titulo>"?`. */
  tituloAyuda: string
  consejos: string[]
}

export const AYUDAS: Record<string, AyudaPagina> = {
  datos: {
    tituloAyuda: 'Datos generales',
    consejos: [
      'Revise cuidadosamente el tipo de evento',
      'Revise la hora de ocurrencia del evento y revise si es AM o PM.',
      'Es muy importante que marque las casillas si existe afectación y/o necesidades y revise cuidadosamente los campos'
    ]
  },
  poblacion: {
    tituloAyuda: 'Población damnificada',
    consejos: [
      'Escribe los totales estimados de familias damnificadas, familias afectadas y población total afectada.',
      'Ingresa solo números; al menos un total debe ser mayor a cero.'
    ]
  },
  'impacto-poblacion': {
    tituloAyuda: 'Impacto en la población',
    consejos: [
      'Marca los grupos etarios afectados y registra heridos, fallecidos y desaparecidos por grupo. Los totales se calculan solos.',
      'Marca las necesidades de primera respuesta: búsqueda y rescate, salvamento y evacuación.',
      'Agrega observaciones cuando sea necesario.'
    ]
  },
  salud: {
    tituloAyuda: 'Impacto en la salud',
    consejos: [
      'Presiona "Agregar" para registrar cada establecimiento de salud afectado; puedes agregar varios.',
      'Indica el nivel de atención y el nivel de daño en la infraestructura.',
      'Marca si existe personal de salud afectado e ingresa los números.',
      'Registra la necesidad de salud (botiquín / personas con atención inmediata) y otras necesidades.',
      'Saca una foto de respaldo de cada establecimiento.'
    ]
  },
  infraestructura: {
    tituloAyuda: 'Impacto en infraestructuras',
    consejos: [
      'Registra los daños de vías y/o puentes: tipo, tramo, tipo de daño y kilómetros de daño.',
      'Registra la infraestructura pública afectada (oficinas, mercados, estadios, etc.) y su magnitud de daño.',
      'Indica las necesidades inmediatas y observaciones de cada ítem.',
      'Saca una foto de respaldo de cada daño.'
    ]
  },
  servicios: {
    tituloAyuda: 'Servicios básicos',
    consejos: [
      'Marca los servicios afectados: energía eléctrica, agua potable, alcantarillado, gas domiciliario y telecomunicaciones.',
      'Al marcar un servicio se expanden los detalles: magnitud de daño, necesidades y observaciones.',
      'Saca una foto de respaldo de cada servicio afectado.'
    ]
  },
  educacion: {
    tituloAyuda: 'Impacto en educación',
    consejos: [
      'Presiona "Agregar" para registrar cada unidad educativa afectada.',
      'Ingresa el número de estudiantes, profesores y administrativos.',
      'Marca el tipo de daño (parcial o total) y si hubo suspensión de clases.',
      'Saca una foto de respaldo de cada unidad educativa.'
    ]
  },
  vivienda: {
    tituloAyuda: 'Impacto en viviendas',
    consejos: [
      'Presiona "Agregar" para registrar los daños por localidad.',
      'Ingresa el número de viviendas con daño parcial y con daño total.',
      'Indica las necesidades inmediatas de las viviendas afectadas.',
      'Saca una foto de respaldo de los daños.'
    ]
  },
  agropecuario: {
    tituloAyuda: 'Impacto agropecuario',
    consejos: [
      'Registra los daños en cultivos: tipo de cultivo y hectáreas afectadas y perdidas.',
      'Registra los daños en especies pecuarias: especie, raza y animales afectados y muertos.',
      'Registra los daños en la infraestructura productiva (almacenes, silos, etc.).',
      'Agrega necesidades inmediatas y observaciones en cada ítem.'
    ]
  },
  proteccion: {
    tituloAyuda: 'Necesidades de protección',
    consejos: [
      'Marca los grupos vulnerables afectados y registra el número de mujeres y hombres.',
      'Indica si requieren apoyo psicosocial y/o reposición de documento de identidad.',
      'El total se calcula automáticamente.'
    ]
  },
  necesidades: {
    tituloAyuda: 'Necesidades humanitarias',
    consejos: [
      'Marca las necesidades humanitarias de la localidad (alimentos, refugio, higiene, etc.).',
      'Al marcar cada necesidad puedes agregar sus observaciones específicas.'
    ]
  },
  responsable: {
    tituloAyuda: 'Responsable',
    consejos: [
      'Los datos del responsable se completan automáticamente con tu usuario.',
      'Verifica que nombre y cargo estén correctos; si faltan, complétalos para poder enviar el formulario.'
    ]
  },
  resumen: {
    tituloAyuda: 'Resumen y envío',
    consejos: [
      'Revisa el resumen por secciones: las completadas se ven en verde y las pendientes se señalan.',
      'Puedes volver a cualquier sección desde el indicador superior para modificar datos.',
      'Solo aquí puedes enviar el formulario. Al presionar "Enviar", pasa a estado "Enviado UGR".'
    ]
  }
}

/**
 * Personajes de la guía: se elige uno **al azar** en cada apertura, igual que
 * `kPersonajeImagenes` (`edan_form_wizard.dart:98-102`). Los PNG viven en
 * `public/personajes/` (copiados de `temp-apprea/assets/images/`).
 */
export const PERSONAJES = [
  '/personajes/imagen1.png',
  '/personajes/imagen2.png',
  '/personajes/imagen3.png'
]

/** Consejos de una página: los suyos o, si no tiene, la instrucción. */
export function consejosDePagina(pagina: string, instruccion: string): string[] {
  const propio = AYUDAS[pagina]?.consejos
  return propio && propio.length ? propio : [instruccion]
}

/** Título de la guía: `tituloAyuda` o el fallback literal de la app. */
export function tituloAyudaDePagina(pagina: string, titulo: string): string {
  return AYUDAS[pagina]?.tituloAyuda || `¿Cómo llenar "${titulo}"?`
}
