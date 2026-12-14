import plantillaHtml from './edanFormulario.html?raw'
import { matrizGruposPorLocalidad } from '../utils/edanGrupos'

const MARCA_DATOS = '__EDAN_DATA_JSON__'

function validarPlantilla(): void {
  if (!plantillaHtml.startsWith('<!DOCTYPE html>')) {
    throw new Error('Plantilla EDAN corrupta: falta <!DOCTYPE html> al inicio')
  }
  if (!plantillaHtml.includes('<html lang="es">')) {
    throw new Error('Plantilla EDAN corrupta: falta <html lang="es">')
  }
  if (!plantillaHtml.includes('<head>')) {
    throw new Error('Plantilla EDAN corrupta: falta <head>')
  }
  if (!plantillaHtml.endsWith('</html>')) {
    throw new Error('Plantilla EDAN corrupta: falta cierre </html>')
  }
}
validarPlantilla()

/** Base absoluta de la app (origen + base de Vite). Necesaria dentro del iframe srcdoc. */
function baseUrl(): string {
  const base = import.meta.env.BASE_URL || '/'
  try {
    return new URL(base, window.location.origin).href
  } catch {
    return window.location.origin + (base.startsWith('/') ? base : '/' + base)
  }
}

export interface ResultadoFormularioHtml {
  html: string
  nombreArchivo: string
}

/* ---------- Catálogos fijos (espejo de edanPdf.ts y la plantilla) ---------- */

const GRUPOS_ETARIO = [
  { id: 1, nombre: 'Niño (a) 0-5 años' },
  { id: 2, nombre: 'Escolar de 6-18 años' },
  { id: 3, nombre: 'Adulto de 19-60 años' },
  { id: 4, nombre: 'Adulto mayor de 60 años adelante' }
]

const PROTECCION_CATALOGO = [
  { id: 1, nombre: 'Niñas y niños 0-5 años' },
  { id: 2, nombre: 'Niñas y niños 6-12 años' },
  { id: 3, nombre: 'Adolescentes' },
  { id: 4, nombre: 'Mujeres lactantes' },
  { id: 5, nombre: 'Mujeres embarazadas' },
  { id: 6, nombre: 'Adultos mayores' },
  { id: 7, nombre: 'Personas con discapacidad' },
  { id: 8, nombre: 'Personas con enfermedad crónica' }
]

const SERVICIOS_BASICOS = [
  { key: 'energia_electrica', name: 'Luz eléctrica' },
  { key: 'agua_potable', name: 'Agua Potable' },
  { key: 'alcantarillado', name: 'Alcantarillado' },
  { key: 'gas_domiciliario', name: 'Gas domiciliario' },
  { key: 'telecomunicaciones', name: 'Telecomunicaciones' }
]

const HU_IZQ: Array<[string, string, string]> = [
  ['alimentos', 'Alimentos', 'obs_alimentos'],
  ['refugio_vivienda', 'Refugio y Vivienda', 'obs_refugio_vivienda'],
  ['ropa_cama', 'Ropa de Cama', 'obs_ropa_cama'],
  ['articulos_higiene', 'Artículos de Higiene', 'obs_articulos_higiene'],
  ['articulos_cocina', 'Artículos de Cocina', 'obs_articulos_cocina']
]

const HU_DER: Array<[string, string, string]> = [
  ['prendas_vestir', 'Prendas de Vestir', 'obs_prendas_vestir'],
  ['herramientas', 'Herramientas y Accesorios', 'obs_herramientas'],
  ['almacenamiento_agua', 'Almacenamiento de Agua', 'obs_almacenamiento_agua'],
  ['banos', 'Baños', 'obs_banos']
]

/* ---------- Helpers ---------- */

function num(v: any): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** Sección que puede venir como array o como objeto único (1:1 envoltura). */
function lista(v: any): any[] {
  if (Array.isArray(v)) return v
  if (v && typeof v === 'object') return [v]
  return []
}

/** Objeto 1:1; desenvuelve arrays de 1 ítem que envía el server. */
function unico(r: any): any {
  if (Array.isArray(r)) return r[0]
  return r
}

function joinUnicos(listas?: string[] | null): string {
  if (!Array.isArray(listas)) return ''
  const set = new Set(listas.map((s) => String(s ?? '').trim()).filter(Boolean))
  return [...set].join('; ')
}

/* ---------- Transformaciones por localidad ---------- */

/** Convierte la sección real `establecimientos_salud` al formato que espera la plantilla (`danos_salud`). */
function transformarEstablecimientosSalud(loc: any): any[] {
  const establecimientos = Array.isArray(loc?.establecimientos_salud) ? loc.establecimientos_salud : []
  return establecimientos.map((e: any) => {
    const nivel = String(e?.nivel_atencion || '')
    return {
      nombre: e?.nombre_establecimiento || '',
      localidad: e?.comunidad || loc?.localidad || '',
      nivel1: /1/i.test(nivel),
      nivel2: /2/i.test(nivel),
      nivel3: /3/i.test(nivel),
      dano_parcial: !!e?.dano_parcial,
      dano_total: !!e?.dano_total,
      medicos: e?.medicos_afectados || 0,
      enfermeras: e?.enfermeras_afectadas || 0,
      otros: e?.otros_afectados || 0
    }
  })
}

/** Normaliza `especie` (string u objeto) para la tabla 9.2. */
function normalizarEspecie(item: any): any {
  if (item && typeof item.especie === 'object' && item.especie !== null) return item
  return { ...item, especie: { nombre: item?.especie || item?.tipo || 'Especie' } }
}

function transformarLocalidad(loc: any): any {
  const base = { ...(loc || {}) }
  const cab = base.cabecera || {}
  const localidad = base.localidad || base.localidad_nombre || cab.localidad || cab.nombre_localidad || ''
  const id_edan_localidad = base.id_edan_localidad ?? cab.id_edan_localidad ?? null
  return {
    ...base,
    id_edan_localidad,
    localidad,
    danos_salud: transformarEstablecimientosSalud({ ...base, localidad }),
    danos_pecuarios: lista(base.danos_pecuarios).map(normalizarEspecie)
  }
}

/* ---------- Agregación consolidada ---------- */

/** Necesidades de salud por localidad (tabla 4.2). */
function construirResumenSalud(datos: any): any[] {
  const localidades = Array.isArray(datos?.localidades) ? datos.localidades : []
  const tipo = String(datos?.tipo_evento?.nombre || '').toUpperCase()
  const bucket = tipo.includes('INCENDIO') ? 'incendio'
    : tipo.includes('INUNDACION') ? 'inundacion'
    : tipo.includes('SEQUIA') ? 'sequia'
    : 'otras'

  return localidades
    .map((loc: any) => {
      const cab = loc?.cabecera || {}
      const ns = unico(loc?.necesidad_salud)
      return {
        id_edan_localidad: loc?.id_edan_localidad ?? cab?.id_edan_localidad ?? null,
        localidad: loc?.localidad || cab?.localidad || '',
        bucket,
        personas: Number(ns?.numero_personas || 0),
        otras_necesidades: ns ? String(ns.otras_necesidades || '').trim() : '',
        observaciones: ns ? String(ns.observaciones || '').trim() : ''
      }
    })
    .filter(
      (r: { personas: number; otras_necesidades: string; observaciones: string }) =>
        r.personas > 0 || r.otras_necesidades !== '' || r.observaciones !== ''
    )
}

/**
 * Agrega las secciones de todas las localidades del EDAN consolidado al shape
 * que renderiza la plantilla (`contenido`). Las 1:1 se combinan por OR + concat
 * de observaciones; las 1:N se aplanan y, según sección, se agrupan o suman.
 */
export function construirContenidoFormulario(datos: any): any {
  const localidades: any[] = ((Array.isArray(datos?.localidades) ? datos.localidades : []) as any[]).map(transformarLocalidad)

  /* 3.2 Impacto en la población (suma por grupo etario) */
  const impacto_poblacion = GRUPOS_ETARIO.map((g) => ({
    id: g.id, nombre: g.nombre, fallecidos: 0, heridos: 0, desaparecidos: 0, observaciones: ''
  }))
  const obsImpacto: Record<number, string[]> = {}
  localidades.forEach((loc: any) => {
    lista(loc.impacto_poblacion).forEach((it) => {
      const g = impacto_poblacion.find((x) => x.id === Number(it.id_grupo_etario))
      if (!g) return
      g.fallecidos += num(it.fallecidos)
      g.heridos += num(it.heridos)
      g.desaparecidos += num(it.desaparecidos)
      if (String(it.observaciones || '').trim()) (obsImpacto[g.id] ??= []).push(String(it.observaciones).trim())
    })
  })
  impacto_poblacion.forEach((g) => { g.observaciones = joinUnicos(obsImpacto[g.id]) })

  /* 3.3 Primera respuesta (OR + obs) */
  const primera_respuesta = [
    { name: 'Búsqueda', value: false, obs: '' },
    { name: 'Salvamento / Rescate', value: false, obs: '' },
    { name: 'Evacuación', value: false, obs: '' }
  ]
  const obsPrimera: string[] = []
  localidades.forEach((loc) => {
    const pr = unico(loc.necesidad_primera_respuesta)
    if (!pr) return
    if (pr.busqueda) primera_respuesta[0].value = true
    if (pr.salvamento) primera_respuesta[1].value = true
    if (pr.evacuacion) primera_respuesta[2].value = true
    if (String(pr.observaciones || '').trim()) obsPrimera.push(String(pr.observaciones).trim())
  })
  primera_respuesta[0].obs = joinUnicos(obsPrimera)

  /* 4.1 y 4.2 Salud */
  const danos_salud: any[] = []
  localidades.forEach((loc) => { lista(loc.danos_salud).forEach((item) => danos_salud.push(item)) })
  const necesidad_salud = construirResumenSalud({ ...datos, localidades })

  /* 5.1 / 5.2 Infraestructura (flat) */
  const danos_viales: any[] = []
  const danos_infra_publica: any[] = []
  localidades.forEach((loc) => {
    lista(loc.danos_viales).forEach((item) => danos_viales.push(item))
    lista(loc.danos_infra_publica).forEach((item) => danos_infra_publica.push(item))
  })

  /* 6 Servicios básicos (agrupado por tipo: OR + concat) */
  const servicios_basicos = SERVICIOS_BASICOS.map((s) => ({ ...s, dano_parcial: false, dano_total: false, necesidades: '', observaciones: '' }))
  const necServicios: Record<string, string[]> = {}
  const obsServicios: Record<string, string[]> = {}
  localidades.forEach((loc) => {
    lista(loc.servicios_basicos).forEach((sb) => {
      const target = servicios_basicos.find((s) => s.key === sb.tipo)
      if (!target) return
      if (sb.dano_parcial) target.dano_parcial = true
      if (sb.dano_total) target.dano_total = true
      if (String(sb.necesidades_inmediatas || '').trim()) (necServicios[sb.tipo] ??= []).push(String(sb.necesidades_inmediatas).trim())
      if (String(sb.observaciones || '').trim()) (obsServicios[sb.tipo] ??= []).push(String(sb.observaciones).trim())
    })
  })
  servicios_basicos.forEach((s) => {
    s.necesidades = joinUnicos(necServicios[s.key])
    s.observaciones = joinUnicos(obsServicios[s.key])
  })

  /* 7.1 / 7.2 Educación (flat) */
  const unidades_educativas: any[] = []
  const afectacion_educacion: any[] = []
  localidades.forEach((loc) => {
    lista(loc.unidades_educativas).forEach((u) => {
      const nombre = u?.nombre_establecimiento || ''
      unidades_educativas.push({ ...u, nombre, comunidad: u?.comunidad || loc.localidad || '' })
      afectacion_educacion.push({
        nombre,
        estudiantes: num(u?.estudiantes),
        profesores: num(u?.profesores),
        administrativos: num(u?.administrativos),
        observaciones: u?.observaciones || ''
      })
    })
  })

  /* 8 Vivienda (flat) */
  const danos_vivienda: any[] = []
  localidades.forEach((loc) => { lista(loc.danos_vivienda).forEach((item) => danos_vivienda.push(item)) })

  /* 9.1 Agricultura (flat + totales) */
  const danos_agricultura: any[] = []
  localidades.forEach((loc) => { lista(loc.danos_agricultura).forEach((item) => danos_agricultura.push(item)) })
  const totales_agricultura = {
    hectareas_afectadas: danos_agricultura.reduce((acc, a) => acc + num(a.hectareas_afectadas), 0),
    hectareas_perdidas: danos_agricultura.reduce((acc, a) => acc + num(a.hectareas_perdidas), 0)
  }

  /* 9.2 Pecuario (flat, especie normalizada) y 9.3 Infra productiva */
  const danos_pecuarios: any[] = []
  const infra_productiva: any[] = []
  localidades.forEach((loc) => {
    lista(loc.danos_pecuarios).forEach((item) => danos_pecuarios.push(item))
    lista(loc.infra_productiva).forEach((item) => infra_productiva.push(item))
  })

  /* 10 Protección (suma por catálogo + OR + obs) */
  const proteccion = PROTECCION_CATALOGO.map((g) => ({ id: g.id, nombre: g.nombre, mujeres: 0, hombres: 0, total: 0, apoyo: false, reposicion: false, observaciones: '' }))
  const obsProteccion: Record<number, string[]> = {}
  localidades.forEach((loc) => {
    lista(loc.proteccion).forEach((p) => {
      const g = proteccion.find((x) => x.id === Number(p.id_grupo_vulnerable_catalogo ?? p.id_grupo_vulnerable))
      if (!g) return
      g.mujeres += num(p.mujeres)
      g.hombres += num(p.hombres)
      g.total += num(p.total)
      if (p.apoyo_psicologico) g.apoyo = true
      if (p.reposicion_documentos) g.reposicion = true
      if (String(p.observaciones || '').trim()) (obsProteccion[g.id] ??= []).push(String(p.observaciones).trim())
    })
  })
  proteccion.forEach((g) => {
    if (g.total === 0) g.total = g.mujeres + g.hombres
    g.observaciones = joinUnicos(obsProteccion[g.id])
  })

  /* 11 Necesidades humanitarias (OR + obs por ítem) */
  const humanitarias_izq: any[] = HU_IZQ.map(([key, name, obsKey]) => ({ key, name, obsKey, active: false, obs: '' }))
  const humanitarias_der: any[] = HU_DER.map(([key, name, obsKey]) => ({ key, name, obsKey, active: false, obs: '' }))
  const obsHum: Record<string, string[]> = {}
  localidades.forEach((loc) => {
    const nh = unico(loc.necesidad_humanitaria)
    if (!nh) return
    ;[...humanitarias_izq, ...humanitarias_der].forEach((item) => {
      if (nh[item.key]) item.active = true
      if (String(nh[item.obsKey] || '').trim()) (obsHum[item.key] ??= []).push(String(nh[item.obsKey]).trim())
    })
  })
  ;[...humanitarias_izq, ...humanitarias_der].forEach((item) => { item.obs = joinUnicos(obsHum[item.key]) })

  /* 12 Localidades afectadas */
  const localidadesLista = localidades
    .map((l) => ({ nombre: l.localidad || '' }))
    .filter((l) => l.nombre)

  return {
    impacto_poblacion,
    primera_respuesta,
    danos_salud,
    necesidad_salud,
    danos_viales,
    danos_infra_publica,
    servicios_basicos,
    unidades_educativas,
    afectacion_educacion,
    danos_vivienda,
    danos_agricultura,
    totales_agricultura,
    danos_pecuarios,
    infra_productiva,
    proteccion,
    humanitarias_izq,
    humanitarias_der,
    localidades: localidadesLista
  }
}

/* Catálogo de tipos de evento de respaldo (espejo de GET /api/v2/edan/tipo-evento). */
const TIPOS_EVENTO_FALLBACK = [
  { id_tipo_evento: 1, nombre: 'Inundación', descripcion: 'Inundación por desborde de ríos o lluvias' },
  { id_tipo_evento: 2, nombre: 'Riada', descripcion: 'Crecida repentina de un cauce' },
  { id_tipo_evento: 3, nombre: 'Deslizamiento', descripcion: 'Deslizamiento de laderas y taludes' },
  { id_tipo_evento: 4, nombre: 'Helada', descripcion: 'Helada y bajas temperaturas' },
  { id_tipo_evento: 5, nombre: 'Granizada', descripcion: 'Granizada' },
  { id_tipo_evento: 6, nombre: 'Sequía', descripcion: 'Sequía y déficit hídrico' },
  { id_tipo_evento: 7, nombre: 'Incendios', descripcion: 'Incendios (forestales, pastizales)' },
  { id_tipo_evento: 8, nombre: 'Tormenta', descripcion: 'Fenómeno atmosférico con lluvia, actividad eléctrica y/o vientos fuertes que puede causar daños y afectaciones.' },
  { id_tipo_evento: 10, nombre: 'Temperaturas extremas', descripcion: 'Temperaturas inusualmente altas o bajas que pueden afectar la salud, cultivos, ganado y servicios.' },
  { id_tipo_evento: 11, nombre: 'Temporales de viento', descripcion: 'Vientos fuertes o persistentes que pueden causar daños a viviendas, infraestructura, cultivos y servicios.' },
  { id_tipo_evento: 12, nombre: 'Nevada', descripcion: 'Precipitación de nieve que puede afectar la transitabilidad, población, ganado e infraestructura.' },
  { id_tipo_evento: 13, nombre: 'Derretimiento de glaciares', descripcion: 'Pérdida progresiva de hielo glaciar que afecta los recursos hídricos y puede generar nuevos riesgos.' },
  { id_tipo_evento: 14, nombre: 'Terremotos', descripcion: 'Movimiento brusco de la tierra que puede causar daños, pérdidas humanas y afectaciones a infraestructura.' },
  { id_tipo_evento: 15, nombre: 'Erupcion volcanica', descripcion: 'Emisión de lava, ceniza y gases desde un volcán que puede afectar población, infraestructura y ambiente.' },
  { id_tipo_evento: 16, nombre: 'Plagas', descripcion: 'Propagación de organismos que afectan cultivos, ganado, ecosistemas, infraestructura o salud.' },
  { id_tipo_evento: 17, nombre: 'Contaminación', descripcion: 'Presencia de agentes nocivos en el ambiente que pueden afectar la salud, ecosistemas y recursos naturales.' },
  { id_tipo_evento: 18, nombre: 'Degradación', descripcion: 'Deterioro progresivo de los recursos naturales o del ambiente por causas naturales o actividades humanas.' },
  { id_tipo_evento: 19, nombre: 'Explosion', descripcion: 'Liberación súbita de energía que puede causar daños a personas, bienes, infraestructura y ambiente.' },
  { id_tipo_evento: 20, nombre: 'Disturbios sociales', descripcion: 'Alteraciones del orden público que pueden afectar la seguridad, movilidad y funcionamiento de servicios.' },
  { id_tipo_evento: 21, nombre: 'Accidentes', descripcion: 'Sucesos no intencionales que pueden causar lesiones, pérdidas humanas, daños materiales o ambientales.' },
  { id_tipo_evento: 22, nombre: 'Fallas estructurales', descripcion: 'Daños o colapsos en estructuras que pueden afectar personas, infraestructura y servicios.' },
  { id_tipo_evento: 23, nombre: 'Radiacion', descripcion: 'Exposición a radiación que puede generar riesgos para la salud, el ambiente y los materiales.' }
]

/**
 * Genera el HTML completo del formulario EDAN oficial (plantilla con todas las
 * librerías locales) con los datos reales del EDAN inyectados mediante `srcdoc`.
 * La plantilla renderiza `data.contenido`, ya agregado/sumado por esta función.
 */
export function generarHtmlFormularioEdan(datos: any, catalogoEventos?: any[]): ResultadoFormularioHtml {
  const data = { ...(datos || {}) }
  data.contenido = construirContenidoFormulario(data)
  data.matriz = matrizGruposPorLocalidad(Array.isArray(data?.localidades) ? data.localidades : [])
  data.catalogo_eventos = (catalogoEventos && catalogoEventos.length) ? catalogoEventos : TIPOS_EVENTO_FALLBACK

  const envuelto = {
    success: true,
    message: 'EDAN obtenido correctamente',
    data,
    total: null
  }

  const html = plantillaHtml
    .replace(/__BASE_URL__/g, baseUrl())
    .replace(MARCA_DATOS, JSON.stringify(envuelto, null, 2).replace(/<\//g, '<\\/'))
  const codigo = String(data?.codigo_edan || 'Bolivia').replace(/\//g, '-')
  return { html, nombreArchivo: `EDAN_${codigo}` }
}