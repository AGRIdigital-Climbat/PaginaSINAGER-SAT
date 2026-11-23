/* ═══════════════════════════════════════════════════════════════════
   FOTOS POR ÍTEM (v2 uuid-first).
   Una fila de `edan.fotografias` se enlaza con `tipo_entidad` +
   `uuid_registro` de su fila DUEÑA. En las secciones con detalle 1:N
   la dueña es la HIJA, no el padre: la foto de una vivienda vive en
   `danos_vivienda[i].viviendas[j]` con `tipo_entidad = 'vivienda'` y
   `uuid_registro` = uuid de esa hija (§v2.53.0 del plan de APIs).
   Por eso el match tiene que recorrer el subárbol completo del ítem
   en vez de mirar solo `item.fotografia` / `item.fotos`.
   Los documentos ya vienen camelCase (`normalizarLocalidadDocumento`),
   pero se leen también las variantes snake_case para tolerar payloads
   crudos de `/edan/formularios/{ref}/completo`.
   ═══════════════════════════════════════════════════════════════════ */

/* Mapa tipo_entidad → sección de impacto + grupo EDAN. Sirve para dar
   contexto (grupo · sección) a las fotos del fotograma cuando solo se
   tiene la fila de `edan.fotografias` (consolidado / RIDA). */
export const SECCION_POR_TIPO_ENTIDAD: Record<string, { seccion: string; grupo: string }> = {
  salud_establecimientos: { seccion: 'Salud', grupo: 'Salud' },
  establecimiento_salud: { seccion: 'Salud', grupo: 'Salud' },
  establecimientos_salud: { seccion: 'Salud', grupo: 'Salud' },
  via: { seccion: 'Vías y puentes', grupo: 'Infraestructura' },
  vias: { seccion: 'Vías y puentes', grupo: 'Infraestructura' },
  puente: { seccion: 'Vías y puentes', grupo: 'Infraestructura' },
  danos_viales: { seccion: 'Vías y puentes', grupo: 'Infraestructura' },
  infra_publica: { seccion: 'Infraestructura pública', grupo: 'Infraestructura' },
  danos_infra_publica: { seccion: 'Infraestructura pública', grupo: 'Infraestructura' },
  servicio_basico: { seccion: 'Servicios básicos', grupo: 'Servicios básicos' },
  servicios_basicos: { seccion: 'Servicios básicos', grupo: 'Servicios básicos' },
  unidad_educativa: { seccion: 'Educación', grupo: 'Educación' },
  unidades_educativas: { seccion: 'Educación', grupo: 'Educación' },
  colegio: { seccion: 'Educación', grupo: 'Educación' },
  escuela: { seccion: 'Educación', grupo: 'Educación' },
  vivienda: { seccion: 'Viviendas', grupo: 'Vivienda' },
  viviendas: { seccion: 'Viviendas', grupo: 'Vivienda' },
  danos_vivienda: { seccion: 'Viviendas', grupo: 'Vivienda' },
  cultivo: { seccion: 'Agricultura', grupo: 'Agropecuario' },
  cultivos: { seccion: 'Agricultura', grupo: 'Agropecuario' },
  danos_agricultura: { seccion: 'Agricultura', grupo: 'Agropecuario' },
  pecuario: { seccion: 'Pecuarios', grupo: 'Agropecuario' },
  animales: { seccion: 'Pecuarios', grupo: 'Agropecuario' },
  danos_pecuarios: { seccion: 'Pecuarios', grupo: 'Agropecuario' },
  infra_productiva: { seccion: 'Infraestructura productiva', grupo: 'Agropecuario' },
  productiva: { seccion: 'Infraestructura productiva', grupo: 'Agropecuario' },
  poblacion: { seccion: 'Impacto en la población', grupo: 'Población' },
  impacto_poblacion: { seccion: 'Impacto en la población', grupo: 'Población' },
  primera_respuesta: { seccion: 'Primera respuesta', grupo: 'Población' },
  proteccion: { seccion: 'Protección', grupo: 'Protección' },
  necesidad_humanitaria: { seccion: 'Necesidades humanitarias', grupo: 'Necesidades' }
}

/** Referencia legible (grupo · sección) del `tipo_entidad` de una foto. */
export function referenciaFoto(tipoEntidad: unknown): { seccion: string; grupo: string } {
  const k = String(tipoEntidad ?? '').toLowerCase().trim()
  if (k && SECCION_POR_TIPO_ENTIDAD[k]) return SECCION_POR_TIPO_ENTIDAD[k]
  return { seccion: k ? k.replace(/_/g, ' ') : 'Fotografía', grupo: '' }
}

const MAX_PROFUNDIDAD = 6

/** ids de registro y rutas de foto del ítem y de todas sus filas hijas. */
export function idsFotosDeSubarbol(nodo: any): { uuids: Set<string>; rutas: Set<string> } {
  const uuids = new Set<string>()
  const rutas = new Set<string>()
  const visitar = (n: any, prof: number) => {
    if (!n || typeof n !== 'object' || prof > MAX_PROFUNDIDAD) return
    if (Array.isArray(n)) {
      n.forEach((x) => visitar(x, prof + 1))
      return
    }
    const u = n.uuidRegistro ?? n.uuid_registro
    if (u) uuids.add(String(u))
    for (const campo of ['fotografia', 'ruta', 'rutaArchivo', 'ruta_archivo']) {
      const v = n[campo]
      if (typeof v === 'string' && v) rutas.add(v)
    }
    if (Array.isArray(n.fotos)) {
      n.fotos.forEach((f: any) => {
        const path = typeof f === 'string' ? f : (f?.ruta ?? f?.rutaArchivo ?? f?.ruta_archivo ?? '')
        if (typeof path === 'string' && path) rutas.add(path)
        const fu = f && typeof f === 'object' ? (f.uuidRegistro ?? f.uuid_registro) : null
        if (fu) uuids.add(String(fu))
      })
    }
    for (const v of Object.values(n)) {
      if (v && typeof v === 'object') visitar(v, prof + 1)
    }
  }
  visitar(nodo, 0)
  return { uuids, rutas }
}

/**
 * Filas de foto que pertenecen a un ítem: por uuid de su fila dueña
 * (propia o de una hija 1:N) o por `ruta_archivo` espejada en la columna
 * `fotografia` de esa fila.
 */
export function filtrarFotosDeItem(item: any, filas: any[]): any[] {
  if (!item || typeof item !== 'object' || !Array.isArray(filas)) return []
  const { uuids, rutas } = idsFotosDeSubarbol(item)
  if (!uuids.size && !rutas.size) return []
  return filas.filter((f: any) => {
    const uuidFila = String(f?.uuidRegistro ?? f?.uuid_registro ?? '')
    const rutaFila = String(f?.rutaArchivo ?? f?.ruta_archivo ?? '')
    return (!!uuidFila && uuids.has(uuidFila)) || (!!rutaFila && rutas.has(rutaFila))
  })
}

function num(v: any): number {
  const n = Number(v)
  return !isNaN(n) && isFinite(n) ? n : 0
}

function buscarPorUuid(nodo: any, uuid: string, prof = 0): any {
  if (!nodo || typeof nodo !== 'object' || prof > MAX_PROFUNDIDAD) return null
  if (Array.isArray(nodo)) {
    for (const x of nodo) {
      const r = buscarPorUuid(x, uuid, prof + 1)
      if (r) return r
    }
    return null
  }
  const u = nodo.uuidRegistro ?? nodo.uuid_registro
  if (u && String(u) === uuid) return nodo
  for (const v of Object.values(nodo)) {
    if (v && typeof v === 'object') {
      const r = buscarPorUuid(v, uuid, prof + 1)
      if (r) return r
    }
  }
  return null
}

/**
 * Coordenadas de un ítem de sección: las de su propia fila o, si el padre
 * no las trae (en `danos_vivienda` el padre solo lleva conteos derivados),
 * las de la primera fila hija que sí tenga.
 */
export function coordsDeItem(item: any): { lat: number; lon: number } | null {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null
  const lat = num(item.coordenadaLat ?? item.coordenada_lat)
  const lon = num(item.coordenadaLon ?? item.coordenada_lon)
  if (lat || lon) return { lat, lon }
  for (const v of Object.values(item)) {
    if (!Array.isArray(v)) continue
    for (const hijo of v) {
      const c = coordsDeItem(hijo)
      if (c) return c
    }
  }
  return null
}

/** Coordenadas de una foto: las de su fila dueña (puede ser una hija), luego las del ítem. */
export function coordsDeFoto(item: any, fila: any): { lat: number; lon: number } {
  const uuid = String(fila?.uuidRegistro ?? fila?.uuid_registro ?? '')
  const duena = uuid ? buscarPorUuid(item, uuid) : null
  const lat = num(duena?.coordenadaLat ?? duena?.coordenada_lat)
  const lon = num(duena?.coordenadaLon ?? duena?.coordenada_lon)
  if (lat || lon) return { lat, lon }
  return coordsDeItem(item) || { lat: 0, lon: 0 }
}
