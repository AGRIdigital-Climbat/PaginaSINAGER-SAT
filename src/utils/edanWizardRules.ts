/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  Reglas del wizard EDAN — espejo de `edan_secciones_registry.dart`
 *  (`bloqueosCamposPagina` :477-525, `bloqueosSiguiente` :339-362,
 *   `bloqueoHijas` :408-461) y de `edan_resumen_page.calcularSeccionesCompletas`
 *  (:30-60).
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Dos niveles que en la app son DISTINTOS y hay que respetar por separado:
 *
 *  1. **Bloqueo del "Siguiente"** (`bloqueosPaso`): apaga el botón y muestra el
 *     mensaje literal. No incluye las incoherencias numéricas.
 *  2. **Completitud** (`seccionCompleta`): pinta el paso de verde y habilita
 *     **Enviar**. Aquí SÍ entra `suma ≤ totalPoblacionAfectada` y el
 *     responsable con nombre + cargo.
 *
 * Mensajes textuales copiados literalmente del fuente (con sus tildes).
 */

/** Estados de localidad que permiten editar/enviar (dueño se chequea aparte). */
import type { FilaConocida } from './edanPayloadV2'

export const ESTADOS_EDITABLES = [1, 4]
export const ESTADO_ENVIADO_UGR = 2

/**
 * Regla ÚNICA de edición de un formulario EDAN, aplicada en los tres puntos
 * donde la app ofrece "Editar": historial, detalle y wizard.
 *
 *   editable  ⇔  es el dueño  Y  el estado está en ESTADOS_EDITABLES (1, 4)
 *   excepción ⇔  rol 1 (superadmin) puede editar excepcionalmente cualquier EDAN
 *
 * Se centraliza aquí para que ningún listado ofrezca un botón que el wizard
 * luego abriría en modo solo-lectura (`puedeEditar` de ReporteFormView).
 * `idUsuario`/`idUsuarioActual`/`estado` llegan crudos: se normalizan a
 * número y se toleran las variantes camel/snake que trae cada endpoint.
 */
export function esFormularioEditable(
  idUsuario: unknown,
  estado: unknown,
  idUsuarioActual: unknown,
  idRolActual?: unknown
): boolean {
  // Excepción: rol 1 (superadmin) puede editar excepcionalmente cualquier formulario.
  if (Number(idRolActual) === 1) return true

  const dueno = Number(idUsuario)
  const actual = Number(idUsuarioActual)
  // Sin dato de dueño no se asume propiedad (fail-closed en listados).
  if (!Number.isFinite(dueno) || dueno <= 0) return false
  if (dueno !== actual) return false
  return ESTADOS_EDITABLES.includes(Number(estado))
}

/** Por qué NO se puede editar: literal para el tooltip/banner de solo lectura. */
export function motivoNoEditable(
  idUsuario: unknown,
  estado: unknown,
  idUsuarioActual: unknown,
  idRolActual?: unknown
): string | null {
  if (esFormularioEditable(idUsuario, estado, idUsuarioActual, idRolActual)) return null
  const dueno = Number(idUsuario)
  const actual = Number(idUsuarioActual)
  if (!Number.isFinite(dueno) || dueno <= 0 || dueno !== actual) {
    return 'Solo puede editar este formulario el usuario que lo registró.'
  }
  return Number(estado) === ESTADO_ENVIADO_UGR
    ? 'Enviado a UGR: pendiente de revisión, no admite cambios.'
    : 'Ya fue revisado por la UGR: no admite cambios.'
}

export const TEXTOS = {
  faltanVarios: 'Faltan datos por completar en esta página',
  faltanSecciones: 'Faltan secciones por completar',
  edanVacio:
    'No se puede guardar un EDAN vacío. Complete al menos el nombre de la localidad y el tipo de evento.',
  borradorGuardado: 'Borrador guardado',
  enviado: 'Formulario enviado a UGR',
  noGuardoNoEnvio: 'No se pudo guardar el formulario. No se envió.',
  /** Banner y bloqueo cuando el formulario no es editable (dueño + estado 1/4). */
  soloLectura:
    'Este EDAN no te pertenece o ya salió de borrador/devuelto: queda en solo lectura.',
  confirmacionTitulo: 'Confirmar envío',
  confirmacionCuerpo:
    'La información será revisada para análisis. Corresponde hacer el documento legal del EDAN municipal por parte del UGR.\n\nEs información con declaración jurada.'
} as const

/* ───────────────────────── predcados "tiene datos" ───────────────────────── */

const txt = (v: any) => String(v ?? '').trim()

/** `EdanGrupoEtario.tieneDatos` — números reales, no el checkbox. */
function grupoEtarioConDatos(g: any): boolean {
  return (
    (Number(g?.fallecidos) || 0) > 0 ||
    (Number(g?.heridos) || 0) > 0 ||
    (Number(g?.desaparecidos) || 0) > 0 ||
    !!txt(g?.observaciones)
  )
}

/** `EdanNecesidadPrimeraRespuesta.tieneDatos` (:453-458). */
function primeraRespuestaConDatos(pr: any): boolean {
  return !!(pr?.busqueda || pr?.salvamento || pr?.evacuacion || txt(pr?.observaciones))
}

/** `EdanNecesidadSalud.tieneDatos` (:693-698). `botiquines` no viaja pero cuenta. */
function necesidadSaludConDatos(ns: any): boolean {
  return !!(
    Number(ns?.botiquines) > 0 ||
    Number(ns?.numeroPersonas) > 0 ||
    txt(ns?.otrasNecesidades) ||
    txt(ns?.observaciones)
  )
}

/** `EdanNecesidadHumanitaria.tieneDatos` (:2022-2032): cualquier check u obs. */
const HU_KEYS = [
  'alimentos', 'refugioVivienda', 'ropaCama', 'articulosHigiene', 'articulosCocina',
  'prendasVestir', 'herramientas', 'almacenamientoAgua', 'banos'
] as const
const HU_OBS = [
  'obsAlimentos', 'obsRefugioVivienda', 'obsRopaCama', 'obsArticulosHigiene',
  'obsArticulosCocina', 'obsPrendasVestir', 'obsHerramientas', 'obsAlmacenamientoAgua', 'obsBanos'
] as const

function humanitariaConDatos(nh: any): boolean {
  if (!nh) return false
  return HU_KEYS.some((k) => !!nh[k]) || HU_OBS.some((o) => !!txt(nh[o]))
}

/** `EdanServicioBasicoDetalle.tieneDatos` (:1051-1059): incluye foto y coords. */
function servicioConDatos(s: any): boolean {
  return !!(
    s?.afectado ||
    s?.danoParcial ||
    s?.danoTotal ||
    txt(s?.necesidadesInmediatas) ||
    txt(s?.observaciones) ||
    txt(s?.fotografia) ||
    Number(s?.coordenadaLat) !== 0 ||
    Number(s?.coordenadaLon) !== 0
  )
}

/** `EdanGrupoVulnerable.tieneDatos` (:1686-1691). */
function vulnerableConDatos(g: any): boolean {
  return !!(
    (Number(g?.mujeres) || 0) > 0 ||
    (Number(g?.hombres) || 0) > 0 ||
    g?.apoyoPsicologico === true ||
    g?.reposicionDocumentos === true ||
    txt(g?.observaciones)
  )
}

/** Fila válida de la sección 1:N, con el mismo criterio del registry. */
function viaConDatos(d: any): boolean {
  return !!txt(d?.viaPuente ?? (d?.via ? 'vía' : d?.puente ? 'puente' : ''))
}
function infraPublicaConDatos(d: any): boolean {
  return !!txt(d?.tipoEstructura)
}
function unidadConDatos(u: any): boolean {
  return (
    !!txt(u?.nombreEstablecimiento) ||
    (Number(u?.estudiantes) || 0) > 0 ||
    (Number(u?.profesores) || 0) > 0 ||
    (Number(u?.administrativos) || 0) > 0
  )
}
function establecimientoConDatos(s: any): boolean {
  return !!txt(s?.nombreEstablecimiento)
}

/** `EdanVivienda` válida: el bloqueo 08 se decide por HIJAS (bug 2026-11-02). */
function viviendasHijas(f: any): any[] {
  return Array.isArray(f?.viviendas) ? f.viviendas : []
}

/* ───────────────────────────── sumas ───────────────────────────── */

export function sumaGruposEtarios(form: any): number {
  return (form.impactoPoblacion || []).reduce(
    (a: number, g: any) =>
      a + (Number(g?.fallecidos) || 0) + (Number(g?.heridos) || 0) + (Number(g?.desaparecidos) || 0),
    0
  )
}

export function sumaSaludPersonal(form: any): number {
  return (form.establecimientosSalud || []).reduce(
    (a: number, s: any) =>
      a + (Number(s?.medicosAfectados) || 0) +
          (Number(s?.enfermerasAfectados ?? s?.enfermeras_afectadas) || 0) +
          (Number(s?.otrosAfectados) || 0),
    0
  )
}

export function sumaUnidadesEducativas(form: any): number {
  return (form.unidadesEducativas || []).reduce(
    (a: number, u: any) =>
      a + (Number(u?.estudiantes) || 0) + (Number(u?.profesores) || 0) + (Number(u?.administrativos) || 0),
    0
  )
}

export function sumaProteccion(form: any): number {
  return (form.proteccion?.vulnerables || []).reduce(
    (a: number, g: any) => a + (Number(g?.mujeres) || 0) + (Number(g?.hombres) || 0),
    0
  )
}

export function totalPoblacion(form: any): number {
  return Number(form.totalPoblacionAfectada) || 0
}

/* ──────────────────── 1. Bloqueo del "Siguiente" ──────────────────── */

export interface OptsBloqueo {
  /** La app solo escribe `hora_evento` con hora Y AM/PM elegidos. */
  horaValida: boolean
}

/**
 * Devuelve la lista de bloqueos del paso (vacía = se puede avanzar).
 * El orden replica el de la app: campos de cabecera primero, sección después.
 */
export function bloqueosPaso(id: string, form: any, opts: OptsBloqueo): string[] {
  const fuera = [] as string[]
  const imp = form.localidad?.impactos || {}

  switch (id) {
    case 'intro':
    case 'resumen':
    case 'responsable':
      return []

    case 'datos': {
      if (!(Number(form.idTipoLocalidad) > 0))
        fuera.push('Página 1: seleccione la organización territorial')
      if (!txt(form.localidad?.nombre)) fuera.push('Página 1: escriba el nombre del lugar')
      if (!(Number(form.id_tipo_evento) > 0))
        fuera.push('Página 1: seleccione el evento extremo')
      if (!txt(form.fecha_evento)) fuera.push('Página 1: indique la fecha de ocurrencia')
      if (!opts.horaValida)
        fuera.push('Página 1: indique la hora de ocurrencia (hora y AM/PM)')
      if (!Object.values(imp).some(Boolean))
        fuera.push('Página 1: marque al menos una categoría de afectación')
      return fuera
    }

    case 'poblacion': {
      // Ref (edan_secciones_registry.dart bloqueosCamposPagina '02'):
      // damnificadas se permite en 0 (solo se bloquea si < 0); afectadas y poblacion total si deben ser > 0.
      if (Number(form.totalFamiliasDamnificadas) < 0)
        fuera.push('Página 2: ingrese las familias damnificadas')
      if (!(Number(form.totalFamiliasAfectadas) > 0))
        fuera.push('Página 2: ingrese las familias afectadas')
      if (!(Number(form.totalPoblacionAfectada) > 0))
        fuera.push('Página 2: ingrese la población total afectada')

      // Control: damnificadas no puede superar afectadas ni los hogares/familias del lugar (Censo).
      const damn = Math.max(0, Math.trunc(Number(form.totalFamiliasDamnificadas) || 0))
      const afec = Math.max(0, Math.trunc(Number(form.totalFamiliasAfectadas) || 0))
      if (afec > 0 && damn > afec) {
        fuera.push(`Página 2: las familias damnificadas (${damn}) no pueden superar a las familias afectadas (${afec})`)
      }
      const hogaresCenso = Math.max(0, Math.trunc(Number(form.hogaresCenso) || 0))
      const pobCenso = Math.max(0, Math.trunc(Number(form.poblacionCenso) || 0))
      const { pph } = resolverPph(
        form.personasPorHogarCenso,
        form.pphMunicipioCenso,
        String(form.localidad?.nombre || ''),
        form.ambitoLugar === 'urbano' ? 'urbano' : 'rural',
        form.pphMunicipioNombre
      )
      const maxCenso = hogaresCenso > 0
        ? hogaresCenso
        : (pobCenso > 0 && pph > 0 ? Math.ceil(pobCenso / pph) : 0)
      if (maxCenso > 0 && damn > maxCenso) {
        fuera.push(`Página 2: las familias damnificadas (${damn}) no pueden superar los hogares/familias del lugar según Censo 2024 (${maxCenso})`)
      }
      return fuera
    }

    case 'impacto-poblacion': {
      if (!(form.impactoPoblacion || []).some(grupoEtarioConDatos))
        fuera.push('Población: agregue datos en al menos un grupo etario')
      if (!primeraRespuestaConDatos(form.necesidadPrimeraRespuesta))
        fuera.push('Población: complete el registro de primera respuesta')
      return fuera
    }

    case 'salud': {
      if (!(form.establecimientosSalud || []).some(establecimientoConDatos))
        fuera.push('Salud: agregue al menos un establecimiento')
      if (!necesidadSaludConDatos(form.necesidadSalud))
        fuera.push('Salud: complete el registro de necesidad de salud')
      return fuera
    }

    // Un solo mensaje para las dos listas (es la misma página, el gate es OR).
    case 'infraestructura': {
      const ok = (form.danosViales || []).some(viaConDatos) ||
                 (form.danosInfraPublica || []).some(infraPublicaConDatos)
      if (!ok) fuera.push('Infraestructura: agregue un tramo vial o una estructura')
      return fuera
    }

    case 'servicios': {
      if (!(form.serviciosBasicos || []).some(servicioConDatos))
        fuera.push('Servicios básicos: agregue al menos un servicio')
      return fuera
    }

    case 'educacion': {
      if (!(form.unidadesEducativas || []).some(unidadConDatos))
        fuera.push('Educación: agregue al menos una unidad educativa')
      return fuera
    }

    case 'vivienda': {
      const alMenosUnaHija = (form.danosVivienda || []).some(
        (f: any) => viviendasHijas(f).length > 0
      )
      if (!alMenosUnaHija) fuera.push('Vivienda: agregue al menos una vivienda con daño')
      return fuera
    }

    case 'agropecuario': {
      const ok = (form.danosAgricultura || []).some((a: any) => !!txt(a?.tipoCultivo)) ||
                 (form.danosPecuarios || []).some((p: any) => !!txt(p?.especie)) ||
                 (form.infraProductiva || []).some((i: any) => !!txt(i?.tipo))
      if (!ok)
        fuera.push('Agropecuario: agregue al menos una fila en agricultura, pecuarios o infra productiva')
      return fuera
    }

    case 'proteccion': {
      if (!(form.proteccion?.vulnerables || []).some(vulnerableConDatos))
        fuera.push('Protección: agregue datos en al menos un grupo')
      return fuera
    }

    case 'necesidades': {
      if (!humanitariaConDatos(form.necesidadHumanitaria))
        fuera.push('Necesidades: complete el registro de necesidades humanitarias')
      return fuera
    }

    default:
      return []
  }
}

/** Tooltip del botón: un bloqueo muestra su mensaje; varios, el genérico. */
export function tooltipBloqueo(bloqueos: string[]): string | null {
  if (!bloqueos.length) return null
  return bloqueos.length === 1 ? bloqueos[0]! : TEXTOS.faltanVarios
}

/* ──────────────────── 2. Completitud (para Enviar) ──────────────────── */

/**
 * Espejo de `calcularSeccionesCompletas`: datos REALES (los flags de page01 no
 * bastan) más las incoherencias `suma ≤ total` y el responsable.
 */
export function seccionCompleta(id: string, form: any): boolean {
  const total = totalPoblacion(form)
  switch (id) {
    case 'intro':
    case 'datos':
      return !!txt(form.localidad?.nombre) && Number(form.id_tipo_evento) > 0
    case 'poblacion':
      return (
        Number(form.totalPoblacionAfectada) > 0 ||
        Number(form.totalFamiliasAfectadas) > 0 ||
        Number(form.totalFamiliasDamnificadas) > 0
      )
    case 'impacto-poblacion':
      return (
        (form.impactoPoblacion || []).some(grupoEtarioConDatos) ||
        primeraRespuestaConDatos(form.necesidadPrimeraRespuesta)
      ) && sumaGruposEtarios(form) <= total
    case 'salud':
      return (
        (form.establecimientosSalud || []).length > 0 ||
        necesidadSaludConDatos(form.necesidadSalud)
      ) &&
        sumaSaludPersonal(form) + (Number(form.necesidadSalud?.numeroPersonas) || 0) <= total
    case 'infraestructura':
      return (form.danosViales || []).length > 0 || (form.danosInfraPublica || []).length > 0
    case 'servicios':
      return (form.serviciosBasicos || []).some(servicioConDatos)
    case 'educacion':
      return (form.unidadesEducativas || []).length > 0 && sumaUnidadesEducativas(form) <= total
    case 'vivienda':
      return (form.danosVivienda || []).length > 0
    case 'agropecuario':
      return (
        (form.danosAgricultura || []).length > 0 ||
        (form.danosPecuarios || []).length > 0 ||
        (form.infraProductiva || []).length > 0
      )
    case 'proteccion':
      return (form.proteccion?.vulnerables || []).some(vulnerableConDatos) && sumaProteccion(form) <= total
    case 'necesidades':
      return humanitariaConDatos(form.necesidadHumanitaria)
    case 'responsable':
      return !!txt(form.responsable?.nombre) && !!txt(form.responsable?.cargo)
    default:
      return false
  }
}

/** `formularioCompleto` de la app: todas las secciones existentes completas. */
export function formularioCompletoV2(
  idsPasos: string[],
  form: any
): boolean {
  return idsPasos.every((id) =>
    id === 'intro' || id === 'resumen' ? true : seccionCompleta(id, form)
  )
}

/** Enviar solo con estado borrador(1) o rechazado(4). Rol 1 (superadmin) puede enviar excepcionalmente. */
export function puedeEnviar(estado: number, idsPasos: string[], form: any, idRolActual?: unknown): boolean {
  const estadoOk = Number(idRolActual) === 1 || ESTADOS_EDITABLES.includes(Number(estado))
  return estadoOk && formularioCompletoV2(idsPasos, form)
}

/* ─────────────── 3. Avisos de incoherencia (ámbar, no bloquean) ─────────────── */

/**
 * Textos literales de la app. Son SOLO advertencia en la página; la
 * completitud del Enviar sí los exige (`suma ≤ total`).
 */
export function avisoCoherencia(id: string, form: any): string {
  const total = totalPoblacion(form)

  const superado = (suma: number): boolean => suma > 0 && total > 0 && suma > total

  switch (id) {
    case 'impacto-poblacion': {
      const suma = sumaGruposEtarios(form)
      if (!superado(suma)) return ''
      return `La suma de grupos etarios (${suma}) supera el total de población afectada (${total}). Verifica los datos antes de continuar.`
    }
    case 'salud': {
      const suma = sumaSaludPersonal(form) + (Number(form.necesidadSalud?.numeroPersonas) || 0)
      if (!superado(suma)) return ''
      return `La suma de personas (${suma}) supera el total de población afectada (${total}). Verifica los datos antes de continuar.`
    }
    case 'educacion': {
      const suma = sumaUnidadesEducativas(form)
      if (!superado(suma)) return ''
      return `La suma de personas afectadas (${suma}) supera el total de población afectada (${total}). Verifica los datos antes de continuar.`
    }
    case 'proteccion': {
      const suma = sumaProteccion(form)
      if (!superado(suma)) return ''
      return `La suma de personas vulnerables (${suma}) supera el total de población afectada (${total}). Verifica los datos antes de continuar.`
    }
    default:
      return ''
  }
}

/* ─────────────── 4. Limpieza al destildar un grupo (page01) ─────────────── */

/** Checkbox de page01 → secciones que destruye al desmarcar (`vaciarSecciones`). */
const SECCIONES_DEL_GRUPO: Record<string, string[]> = {
  poblacion: ['impactoPoblacion', 'necesidadPrimeraRespuesta'],
  salud: ['establecimientosSalud', 'necesidadSalud'],
  infraestructura: ['danosViales', 'danosInfraPublica'],
  servicios: ['serviciosBasicos'],
  educacion: ['unidadesEducativas'],
  vivienda: ['danosVivienda'],
  agropecuario: ['danosAgricultura', 'danosPecuarios', 'infraProductiva'],
  proteccion: ['proteccionVulnerables'],
  necesidades: ['necesidadHumanitaria']
}

/**
 * Destildar un grupo DESTRUYE sus datos, como hace la app (`vaciarSecciones` +
 * `purgarSecciones`). Devuelve las filas que existían en el servidor para que
 * el llamador encole su `DELETE`.
 */
export function limpiarSeccionesDeGrupo(
  form: any,
  claveGrupo: string,
  filasServidor: FilaConocida[]
): FilaConocida[] {
  const campos = SECCIONES_DEL_GRUPO[claveGrupo] || []
  const aBorrar: FilaConocida[] = []

  for (const campo of campos) {
    for (const f of filasServidor) {
      if (rutaPerteneceCampo(f.rutaV2, campo)) aBorrar.push(f)
    }

    if (campo === 'proteccionVulnerables') {
      if (form.proteccion?.vulnerables) form.proteccion.vulnerables = []
      continue
    }
    const v = form[campo]
    if (Array.isArray(v)) form[campo] = []
    else if (v && typeof v === 'object') vaciarObjeto1a1(campo, v)
  }
  return aBorrar
}

const RUTA_POR_CAMPO: Record<string, string[]> = {
  impactoPoblacion: ['impacto-poblacion'],
  necesidadPrimeraRespuesta: ['primera-respuesta'],
  establecimientosSalud: ['salud-establecimientos'],
  necesidadSalud: ['necesidad-salud'],
  danosViales: ['danos-viales'],
  danosInfraPublica: ['danos-infra-publica'],
  serviciosBasicos: ['servicios-basicos'],
  unidadesEducativas: ['unidades-educativas'],
  danosVivienda: ['danos-vivienda', 'vivienda'],
  danosAgricultura: ['danos-agricultura'],
  danosPecuarios: ['danos-pecuarios'],
  infraProductiva: ['infra-productiva'],
  proteccionVulnerables: ['proteccion'],
  necesidadHumanitaria: ['necesidad-humanitaria']
}

function rutaPerteneceCampo(ruta: string, campo: string): boolean {
  return (RUTA_POR_CAMPO[campo] || []).includes(ruta)
}

function vaciarObjeto1a1(campo: string, o: any): void {
  if (campo === 'necesidadPrimeraRespuesta') {
    o.busqueda = false; o.salvamento = false; o.evacuacion = false; o.observaciones = ''
  } else if (campo === 'necesidadSalud') {
    o.numeroPersonas = 0; o.botiquines = 0; o.otrasNecesidades = ''; o.observaciones = ''
  } else if (campo === 'necesidadHumanitaria') {
    for (const k of HU_KEYS) o[k] = false
    for (const k of HU_OBS) o[k] = ''
  }
}

/* ─────────────── 5. Comportamiento de checkboxes (app-fiel) ─────────────── */

/**
 * Desmarcar un grupo etario limpia sus números y su observación
 * (`edan_page03.dart:293-303`); la app también los borra del modelo.
 */
export function aplicarToggleGrupoEtario(g: any, marcado: boolean): void {
  g.marcado = marcado
  if (marcado) return
  g.fallecidos = 0
  g.heridos = 0
  g.desaparecidos = 0
  g.observaciones = ''
}

/** Idem para grupos vulnerables (`edan_page10.dart:145-156`). */
export function aplicarToggleVulnerable(g: any, marcado: boolean): void {
  g.marcado = marcado
  if (marcado) return
  g.mujeres = 0
  g.hombres = 0
  g.apoyoPsicologico = null
  g.reposicionDocumentos = null
  g.observaciones = ''
}

/**
 * Servicio básico: desmarcar limpia daño/necesidades/observaciones pero NO
 * toca foto ni coordenadas (`edan_page06.dart:177-186`) — si tuviera foto, la
 * fila sigue contando como "con datos", igual que en la app.
 */
export function aplicarToggleServicio(s: any, afectado: boolean): void {
  s.afectado = afectado
  if (afectado) return
  s.danoParcial = false
  s.danoTotal = false
  s.necesidadesInmediatas = ''
  s.observaciones = ''
}

/** Necesidad humanitaria: desmarcar limpia SU observación (`edan_page11.dart:76-82`). */
export function aplicarToggleHumanitario(nh: any, key: string, obsKey: string, marcado: boolean): void {
  nh[key] = marcado
  if (marcado) return
  nh[obsKey] = ''
}

/**
 * Los 5 servicios básicos se re-siembran y se reordenan al orden canónico en
 * cada apertura (`edan_page06.dart:59-77`): la web no puede dejar solo las
 * filas que trajo el documento.
 */
export const SERVICIOS_CANONICOS = [
  'energia_electrica', 'agua_potable', 'alcantarillado', 'gas_domiciliario', 'telecomunicaciones'
] as const

/** Regla "solo mujeres" de la app: el nombre contiene `mujeres` en minúsculas. */
export function esGrupoSoloMujeres(nombre: string): boolean {
  return String(nombre || '').toLowerCase().includes('mujeres')
}

/* ─────────────── 6. page02: familias afectadas por promedio de hogar ─────────────── */

export const PPH_NACIONAL = 5

export interface FuentePph {
  pph: number
  texto: string
}

/**
 * Jerarquía del divisor (espejo de `edan_page02.dart:116-140`): sector →
 * municipio → nacional 5. `nombreLugar` puede venir vacío (manzano/comunidad
 * sin nombre) y el texto cambia.
 */
/**
 * Jerarquía del divisor (espejo de `edan_page02.dart:116-140`): sector →
 * municipio → nacional 5. Los tres textos son **literales de la app**, incluso
 * dos detalles que la web perdía:
 *  - el municipio nombra la fuente: `… el del municipio Monte Pata (Censo 2024)`
 *    (`edan_page02.dart:132-135`);
 *  - sin nombre de lugar dice `el manzano` / **`la comunidad`** (`:124`), no
 *    "el comunidad".
 *
 * El divisor se trunca a entero: en la app el modelo es `int?` y el promedio
 * llega con `.toInt()` (`edan_page01.dart:849`, `edan_page02.dart:86`), así que
 * con 4.4 calcula sobre 4. Aquí se garantiza en el propio resolver para que
 * ningún llamante pueda colar un decimal (cambiaría el número de familias).
 */
export function resolverPph(
  personasPorHogarCenso: number | null | undefined,
  pphMunicipio: number | null | undefined,
  nombreLugar: string,
  ambito: string,
  pphMunicipioNombre?: string | null
): FuentePph {
  const entero = (v: number | null | undefined) => {
    const n = Math.trunc(Number(v) || 0)
    return n > 0 ? n : 0
  }
  const sector = entero(personasPorHogarCenso)
  if (sector > 0) {
    const nombre = txt(nombreLugar)
    // `lugarTexto` de la app: «NOMBRE» o el artículo correcto según el tipo.
    const donde = nombre ? `«${nombre}»` : ambito === 'urbano' ? 'el manzano' : 'la comunidad'
    return {
      pph: sector,
      texto: `Automático: población ÷ ${sector} (promedio del Censo 2024 de ${donde}).`
    }
  }
  const muni = entero(pphMunicipio)
  if (muni > 0) {
    const nombreMuni = txt(pphMunicipioNombre)
    return {
      pph: muni,
      texto:
        `Automático: población ÷ ${muni}. Este lugar no tiene promedio propio; ` +
        `se usa el del municipio${nombreMuni ? ` ${nombreMuni}` : ''} (Censo 2024).`
    }
  }
  return {
    pph: PPH_NACIONAL,
    texto: `Automático: población ÷ ${PPH_NACIONAL} (promedio nacional; este lugar aún no tiene dato del Censo 2024).`
  }
}

/** `familias = ⌈población ÷ pph⌉` (`edan_page02.dart:141`). */
export function calcularFamiliasAfectadas(poblacion: number, pph: number): number {
  const p = Number(poblacion) || 0
  if (p <= 0 || !(pph > 0)) return 0
  return Math.ceil(p / pph)
}

/**
 * Definiciones desplegables de page02. La app arma cada fila como
 * `'$concepto: '`, **en negrita**, seguido del cuerpo (`_DefinicionFila`,
 * `edan_page02.dart:293-298`), así que `texto` guarda solo el cuerpo y el
 * prefijo sale de `titulo`: el texto renderizado queda idéntico al de la app.
 */
export const DEFINICIONES_PAGE02 = [
  {
    titulo: 'Población afectada',
    texto:
      'personas con daños o pérdidas indirectas (salud, bienes, medios de vida). Criterio: total de habitantes perjudicados, sin distinción de edad.'
  },
  {
    titulo: 'Familias afectadas',
    texto:
      'células familiares con perjuicios indirectos. Criterio: familias registradas o estimadas (población ÷ 5, promedio nacional; sujeto al promedio de la comunidad, manzano o municipio).'
  },
  {
    titulo: 'Familias damnificadas',
    texto:
      'familias con daños directos que dejaron sus viviendas o medios de vida inhabitables. Criterio: base para definir albergues y raciones de primera necesidad.'
  }
] as const
