/**
 * Contenido compartido de las guías RIDA por motor (MOTOR_APROBACION_RIDA.md v2.80).
 * Lo consumen GuiaModalidad.vue (iniciar, desde el evento) y GuiaInline.vue
 * (seguimiento, en las pantallas de lista). Roles por NOMBRE, no por número.
 */
import { repositorioService, soloEdan, type RepositorioDoc } from '../api/repositorio'

export type MotorGuia = 'AYUDA_HUMANITARIA' | 'RESPUESTA_INMEDIATA' | 'REHABILITACION_INSUMOS'

export interface GuiaPaso { texto: string; rol?: string; corto?: string }
export interface GuiaConfig {
  nombre: string
  resumen: string
  color: string
  colorSoft: string
  icono: string
  idModalidad: number
  pasos: GuiaPaso[]
  roles: { label: string; fa: string }[]
}

export const GUIAS: Record<MotorGuia, GuiaConfig> = {
  AYUDA_HUMANITARIA: {
    nombre: 'Ayuda Humanitaria',
    resumen: 'Entrega de kits de asistencia a familias damnificadas desde los almacenes de VIDECI (fase de Respuesta, Ley 602).',
    color: '#2563eb', colorSoft: '#EFF6FF',
    icono: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
    idModalidad: 1,
    pasos: [
      { texto: 'Sube los documentos iniciales (instancia 1): EDAN, lista de familias, fotograma, informes técnico/legal/financiero, certificación, declaratoria y solicitud al VIDECI', rol: 'UGR Municipio · Alcalde', corto: 'Documentos' },
      { texto: 'Envía la solicitud a revisión', rol: 'UGR Municipio · Alcalde', corto: 'Envío' },
      { texto: 'Revisión departamental: validan u observan la solicitud', rol: 'VIDECI Regional · VIDECI Departamental', corto: 'Revisión' },
      { texto: 'Se inicia el motor de aprobación → EN_APROBACIÓN', rol: 'VIDECI Departamental', corto: 'Inicio motor' },
      { texto: 'Aprueban 7 niveles: evaluación → determinación → autorización → almacén → despacho → entrega → cierre', rol: 'VIDECI · Almacén · Suministro', corto: 'Aprobación ×7' },
      { texto: 'Operación: PECOSA → Despacho → Entregas por familia con foto → Cierre', rol: 'Almacén · Suministro', corto: 'Operación' }
    ],
    roles: [
      { label: 'UGR Municipio', fa: 'crea, sube documentos y envía' },
      { label: 'Alcalde', fa: 'gestión municipal de la solicitud' },
      { label: 'VIDECI Regional', fa: 'revisa y valida a nivel regional' },
      { label: 'VIDECI Departamental', fa: 'inicia el motor y aprueba niveles' },
      { label: 'Almacén · Suministro', fa: 'PECOSA, despacho y entregas' }
    ]
  },
  RESPUESTA_INMEDIATA: {
    nombre: 'Respuesta Inmediata (UMEE)',
    resumen: 'Equipamiento y logística para la respuesta inmediata ante eventos adversos (fase de Respuesta, Ley 602 / DS 2342; operación coordinada por VIDECI/SINAGER).',
    color: '#d97706', colorSoft: '#FFFBEB',
    icono: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
    idModalidad: 2,
    pasos: [
      { texto: 'Crea el expediente UMEE y registra el evento adverso/comando inicial (checklist de instancia 1)', rol: 'UGR Municipio · Alcalde', corto: 'Expediente' },
      { texto: 'Registra requerimientos, disponibilidad y documentación de soporte (instancia 2) según corresponda', rol: 'UGR Municipio · Almacén', corto: 'Requerimientos' },
      { texto: 'Envía al motor de aprobación (gate: checklist instancia 1 completo) → EN_APROBACIÓN', rol: 'VIDECI Departamental', corto: 'Envío a motor' },
      { texto: 'Aprobación por 8 niveles: validación → conformación → requerimiento → factibilidad → autorización → suministro → entrega → cierre', rol: 'VIDECI · Viceministro · DGEA · Suministro', corto: 'Aprobación ×8' },
      { texto: 'Operación logística: solicitud de salida/PECOSA → despacho → entrega/acta → cierre', rol: 'Almacén · Suministro · UGR', corto: 'Operación' }
    ],
    roles: [
      { label: 'UGR Municipio', fa: 'crea el expediente y registra la operación UMEE' },
      { label: 'VIDECI Departamental', fa: 'valida y gestiona el envío/aprobación inicial' },
      { label: 'Viceministro · DGEA', fa: 'autorización según nivel' },
      { label: 'Almacén · Suministro', fa: 'salidas, PECOSA, despacho y entrega' }
    ]
  },
  REHABILITACION_INSUMOS: {
    nombre: 'Rehabilitación e Insumos',
    resumen: 'Insumos y maquinaria para restituir servicios básicos, acceso vial y medios de vida (fase de Rehabilitación, Ley 602 / DS 2342; operación coordinada por VIDECI/SINAGER).',
    color: '#15803d', colorSoft: '#F0FDF4',
    icono: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14.7 6.3a4 4 0 00-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 005.4-5.4l-2.6 2.6-2.1-2.1 2.7-2.5z"/></svg>',
    idModalidad: 3,
    pasos: [
      { texto: 'Sube los documentos iniciales (instancia 1): documentación municipal (EDAN, técnico, legal, financiero, certificación) y social (fotograma, familias, solicitud MAE)', rol: 'UGR Municipio · Alcalde', corto: 'Documentos' },
      { texto: 'Envía la solicitud a revisión', rol: 'UGR Municipio · Alcalde', corto: 'Envío' },
      { texto: 'Revisión departamental: validan u observan la solicitud', rol: 'VIDECI Regional · VIDECI Departamental', corto: 'Revisión' },
      { texto: 'Se inicia el motor de aprobación (si corresponde) → EN_APROBACIÓN', rol: 'VIDECI Departamental', corto: 'Inicio motor' },
      { texto: 'Aprobación por 8 niveles: validación → viceministro → DGPR → revisión → suministro → despacho → entrega → descargo', rol: 'VIDECI · Viceministro · DGPR · Suministro · Alcalde', corto: 'Aprobación ×8' },
      { texto: 'Operación: PECOSA (insumos) → maquinaria → despacho → acta de entrega → descargo → cierre', rol: 'Almacén · Suministro · Alcalde · VIDECI Regional', corto: 'Operación' }
    ],
    roles: [
      { label: 'UGR Municipio', fa: 'crea, sube documentos y envía' },
      { label: 'Alcalde', fa: 'firma el acta de entrega municipal' },
      { label: 'VIDECI Regional', fa: 'revisa, valida y hace el descargo' },
      { label: 'VIDECI Departamental', fa: 'motor, validación y despacho' },
      { label: 'Viceministro · DGPR', fa: 'aprobación y visación' },
      { label: 'Suministro', fa: 'PECOSA, maquinaria y entrega física' }
    ]
  }
}

export function descPara(nombre: string): string {
  const n = nombre.toLowerCase()
  if (/documentaci[oó]n inicial|municipio.*documentaci[oó]n/i.test(n)) return 'PDF consolidado con: EDAN (daños a infraestructura/vías), informe técnico, informe legal, informe financiero, certificación presupuestaria y declaratoria de desastre (Art. 63 a-d DS 2342).'
  if (/documentaci[oó]n social/i.test(n)) return 'PDF consolidado con: fotograma del evento, lista de familias damnificadas y solicitud MAE (Art. 63 c-d, i DS 2342).'
  if (/mae/.test(n)) return 'Solicitud MAE municipal para la atención del evento (Art. 63 i DS 2342).'
  if (/fotograma|foto/.test(n)) return 'Fotograma/fotografías del evento que evidencian los daños (Art. 63 c-d DS 2342).'
  if (/lista.*famil|familias.*damnific/.test(n)) return 'Lista de familias damnificadas/afectadas con datos de identificación y afectación (Art. 63 c-d DS 2342).'
  if (/certificaci[oó]n presupuest/.test(n)) return 'Certificación presupuestaria del municipio que respalda la capacidad de cofinanciamiento (Art. 63 DS 2342).'
  if (/informe legal|legal/.test(n)) return 'Informe legal del municipio con el fundamento jurídico de la solicitud (Art. 63 a-d DS 2342).'
  if (/solicitud/.test(n)) return 'Formato oficial de solicitud firmado por la autoridad municipal (Art. 63 a-b DS 2342).'
  if (/t[eé]cnico.?financ|financier/.test(n)) return 'Informe técnico-financiero con costos estimados de la rehabilitación/atención (Art. 63 DS 2342).'
  if (/informe t[eé]cnico|t[eé]cnico del municipio/.test(n)) return 'Informe técnico municipal con descripción y cuantificación de daños (Art. 63 c-d DS 2342).'
  if (/informe|validaci/.test(n)) return 'Validación técnica de daños y análisis de necesidades — EDAN (Art. 63 c-d DS 2342).'
  if (/declaratoria.*desastre|desastre/.test(n)) return 'Declaratoria municipal de desastre/emergencia que formaliza el evento (Art. 63 DS 2342).'
  if (/acta/.test(n)) return 'Acta suscrita con la comunidad/municipio que cuantifica daños y acuerda la atención.'
  if (/evento|adverso/.test(n)) return 'Registro oficial del evento adverso que originó la emergencia.'
  if (/comando|incidente/.test(n)) return 'Conformación del comando de incidentes de la respuesta.'
  if (/necesidades|requerimiento/.test(n)) return 'Cuantificación de necesidades y requerimientos de atención.'
  if (/formulario|edan/.test(n)) return 'Formulario EDAN de familias afectadas y damnificadas.'
  return 'Documento de respaldo exigido por la normativa para esta modalidad.'
}

/** Documentos de instancia 1 usados si el catálogo no responde. */
export interface DocInicialGuia {
  nombre: string
  desc: string
  idTipoDocumento: number
  /** true = bloquea el botón de crear/subir/enviar en la guía */
  bloqueante: boolean
}

/** Documentos iniciales que la guía muestra para iniciar el proceso (filas planas, como AH). */
export const DOCS_INICIALES_GUIA: Record<MotorGuia, DocInicialGuia[]> = {
  AYUDA_HUMANITARIA: [
    { nombre: 'Formulario EDAN firmado', desc: descPara('Formulario EDAN'), idTipoDocumento: 6, bloqueante: true },
    { nombre: 'Formulario RIDA', desc: descPara('Formulario RIDA'), idTipoDocumento: 74, bloqueante: true },
    { nombre: 'Informe técnico del municipio', desc: descPara('Informe técnico de daños'), idTipoDocumento: 2, bloqueante: true },
    { nombre: 'Informe técnico financiero del municipio', desc: descPara('Informe técnico financiero'), idTipoDocumento: 3, bloqueante: true },
    { nombre: 'Declaratoria de desastre', desc: descPara('Declaratoria de desastre'), idTipoDocumento: 18, bloqueante: true }
  ],
  RESPUESTA_INMEDIATA: [],
  REHABILITACION_INSUMOS: [
    { nombre: 'Formulario EDAN firmado', desc: descPara('Formulario EDAN'), idTipoDocumento: 6, bloqueante: true },
    { nombre: 'Informe técnico del municipio', desc: descPara('Informe técnico de daños'), idTipoDocumento: 2, bloqueante: true },
    { nombre: 'Informe técnico financiero del municipio', desc: descPara('Informe técnico financiero'), idTipoDocumento: 3, bloqueante: true },
    { nombre: 'Declaratoria de desastre', desc: descPara('Declaratoria de desastre'), idTipoDocumento: 18, bloqueante: true },
    { nombre: 'Solicitud MAE municipal', desc: descPara('Solicitud MAE'), idTipoDocumento: 23, bloqueante: true },
    { nombre: 'Formulario RIDA', desc: descPara('Formulario RIDA'), idTipoDocumento: 74, bloqueante: true }
  ]
}

export const FALLBACK_DOCS: Record<MotorGuia, { nombre: string; desc: string }[]> = {
  AYUDA_HUMANITARIA: DOCS_INICIALES_GUIA.AYUDA_HUMANITARIA.map(({ nombre, desc }) => ({ nombre, desc })),
  RESPUESTA_INMEDIATA: [],
  REHABILITACION_INSUMOS: DOCS_INICIALES_GUIA.REHABILITACION_INSUMOS.map(({ nombre, desc }) => ({ nombre, desc }))
}

/**
 * Cadenas de aprobación por motor — MOTOR_APROBACION_RIDA.md §13 (roles según backend dev).
 * Se usan para mostrar el motor de aprobación en las listas (fuera del expediente).
 * Orden = orden de visación.
 */
export interface NivelCadena {
  nivel: string
  label: string
  /** Roles que aprueban este nivel (nombres, no números). */
  rol: string
  /** Gate documental del nivel (MD §13), si aplica. */
  gate?: string
}

export const CADENAS_RIDA: Record<string, NivelCadena[]> = {
  AYUDA_HUMANITARIA: [
    { nivel: 'evaluacion', label: 'Evaluación', rol: 'UGR Sectores · VIDECI Departamental' },
    { nivel: 'determinacion', label: 'Determinación', rol: 'VIDECI Departamental' },
    { nivel: 'autorizacion', label: 'Autorización', rol: 'VIDECI Regional', gate: 'necesidades persistidas' },
    { nivel: 'almacen', label: 'Almacén', rol: 'Almacén', gate: 'PECOSA creada' },
    { nivel: 'despacho', label: 'Despacho', rol: 'Almacén · VIDECI Departamental', gate: 'orden de despacho' },
    { nivel: 'entrega', label: 'Entrega', rol: 'UGR Municipio · VIDECI Regional · Departamental', gate: 'despacho registrado' },
    { nivel: 'cierre', label: 'Cierre', rol: 'VIDECI Regional · Departamental', gate: 'acta de recepción' }
  ],
  RESPUESTA_INMEDIATA: [
    { nivel: 'validacion', label: 'Validación', rol: 'VIDECI Departamental', gate: 'checklist instancia 1' },
    { nivel: 'conformacion', label: 'Conformación', rol: 'VIDECI Regional · Departamental' },
    { nivel: 'requerimiento', label: 'Requerimiento', rol: 'VIDECI Regional · Departamental' },
    { nivel: 'factibilidad', label: 'Factibilidad', rol: 'VIDECI Regional · Departamental' },
    { nivel: 'autorizacion', label: 'Autorización', rol: 'Viceministro · DGEA' },
    { nivel: 'suministro', label: 'Suministro', rol: 'Suministro', gate: 'PECOSA creada' },
    { nivel: 'entrega', label: 'Entrega', rol: 'UGR Municipio', gate: 'despacho registrado' },
    { nivel: 'cierre', label: 'Cierre', rol: 'VIDECI Regional' }
  ],
  REHABILITACION_INSUMOS: [
    { nivel: 'validacion', label: 'Validación', rol: 'VIDECI Departamental', gate: 'documentos iniciales' },
    { nivel: 'viceministro', label: 'Viceministro', rol: 'Viceministro' },
    { nivel: 'dgpr', label: 'DGPR', rol: 'DGPR' },
    { nivel: 'revision', label: 'Revisión', rol: 'Viceministro' },
    { nivel: 'suministro', label: 'Suministro', rol: 'Suministro', gate: 'PECOSA creada' },
    { nivel: 'despacho', label: 'Despacho', rol: 'VIDECI Departamental', gate: 'orden de despacho' },
    { nivel: 'entrega', label: 'Entrega', rol: 'UGR Municipio', gate: 'acta de entrega' },
    { nivel: 'descargo', label: 'Descargo', rol: 'VIDECI Regional · Departamental', gate: 'carpeta de descargo' }
  ]
}

/* ════════════ Match contra el repositorio (evento + EDAN) ════════════ */

/**
 * Documentos del repositorio que respaldan el RIDA: los ligados al evento y los
 * del EDAN del que nace (origen 'edan'). Dedup por id_documento.
 */
export async function repoDocsDeEvento(
  idEventoRida: number | null | undefined,
  idEdan?: number | null
): Promise<RepositorioDoc[]> {
  const [deRida, deEdan] = await Promise.all([
    idEventoRida && idEventoRida > 0
      ? repositorioService.listarDocumentosEventoRida(Number(idEventoRida)).catch(() => [] as RepositorioDoc[])
      : Promise.resolve([] as RepositorioDoc[]),
    idEdan && idEdan > 0
      ? repositorioService.listarDocumentosEdan(Number(idEdan))
          .then((l) => l.filter(soloEdan))
          .catch(() => [] as RepositorioDoc[])
      : Promise.resolve([] as RepositorioDoc[])
  ])
  const vistos = new Set<string>()
  const out: RepositorioDoc[] = []
  for (const d of [...deRida, ...deEdan]) {
    const k = String(d.id_documento ?? d.idDocumento ?? '')
    if (k && vistos.has(k)) continue
    if (k) vistos.add(k)
    out.push(d)
  }
  return out.filter((d) => d.activo !== false)
}

/** id_tipo_documento normalizado de un doc del repositorio (response viene en snake_case). */
export function idTipoDocDeRepoDoc(doc: RepositorioDoc): number | null {
  const raw: any = doc
  const t = raw.id_tipo_documento ?? raw.idTipoDocumento ?? raw.tipo_documento?.id ?? raw.tipoDocumento?.id ?? null
  const n = Number(t)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Doc del repositorio que satisface un requisito (match por id_tipo_documento). */
export function repoDocParaRequisito(
  requisito: { idTipoDocumento: number | null },
  repoDocs: RepositorioDoc[]
): RepositorioDoc | null {
  if (!requisito.idTipoDocumento) return null
  return repoDocs.find((d) => idTipoDocDeRepoDoc(d) === Number(requisito.idTipoDocumento)) || null
}

/** Usuario que subió un doc del repositorio (para permiso de reemplazo). */
export function uploaderDeRepoDoc(doc: RepositorioDoc): number | null {
  const raw: any = doc
  const n = Number(raw.id_usuario_subio ?? raw.idUsuarioSubio ?? NaN)
  return Number.isFinite(n) ? n : null
}

/** Nombre visible de un doc del repositorio. */
export function nombreDeRepoDoc(doc: RepositorioDoc): string {
  const raw: any = doc
  return String(raw.nombre_documento ?? raw.nombreDocumento ?? raw.nombre_original ?? raw.nombreOriginal ?? 'documento.pdf')
}

/** Fecha de subida (yyyy-mm-dd) de un doc del repositorio. */
export function fechaDeRepoDoc(doc: RepositorioDoc): string {
  const raw: any = doc
  const f = String(raw.fecha_subida ?? raw.fechaSubida ?? raw.fecha_documento ?? raw.fechaDocumento ?? '')
  return f.slice(0, 10)
}
