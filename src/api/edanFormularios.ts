import { apiV2 } from './edanV2'

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  CONTRATO V2 DE LOCALIDAD EDAN — espejo de la app Flutter (temp-apprea)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * La app de referencia (`lib/services/api/edan_api_v2.dart`) NO usa
 * `/edan/localidades/documento`. Todo el ciclo crear → editar → enviar pasa por
 * la familia `/edan/formularios`, con identidad **uuid** en cada nivel:
 *
 *   uuid_edan_localidad  → la localidad (la genera el cliente ANTES de crear)
 *   uuid_registro        → cada fila de sección (la genera el cliente)
 *   uuid_fotografia      → cada foto (la genera el cliente antes de copiar/subir)
 *
 * Reglas del servidor que este cliente debe cumplir (verificadas en vivo y en
 * `edan_api_v2.dart:279-312` + `edan_sync_engine_v2.dart:2237-2276`):
 *
 *   * `POST /formularios/completo` es **solo creación**; si el uuid ya existe
 *     responde **409** y hay que reintentar con `PUT`.
 *   * `PUT /formularios/completo` **no crea**; si el uuid no existe responde
 *     **404** y hay que reintentar con `POST`.
 *   * `POST /completo` **no borra** filas ausentes: los borrados van por
 *     `DELETE` de la sección (`eliminarFila`).
 *   * Cada `imp_*` en `true` exige filas; `true` sin filas → **400 atómico**.
 *   * `version` nunca se envía (el servidor fija `fecha_modificacion`).
 */

/** Envolucro estándar `{ success, message, data }`. */
function unwrap<T>(raw: any): T {
  return (raw?.data ?? raw) as T
}

/** `detail` legible de un error HTTP, para mostrarlo tal cual al usuario. */
export function detalleError(e: any): string {
  const d = e?.response?.data?.detail ?? e?.response?.data?.message ?? e?.message
  if (d == null) return 'Error desconocido'
  if (typeof d === 'string') return d
  try {
    return JSON.stringify(d)
  } catch {
    return String(d)
  }
}

/** Resultado del todo-en-uno (`hubo_cambios`, `cambios`, `resultados`, `errores`). */
export interface ResultadoCompleto {
  huboCambios: boolean
  cambios: any[]
  resultados: any[]
  aplicados: any
  conflictos: any[]
  errores: any[]
  /** Documento espejo que el servidor devuelve en el 200. */
  formulario: any
  idEdanLocalidad: number | null
}

function parseResultadoCompleto(body: any): ResultadoCompleto {
  const d = body?.data ?? body ?? {}
  return {
    huboCambios: !!d.hubo_cambios,
    cambios: Array.isArray(d.cambios) ? d.cambios : [],
    resultados: Array.isArray(d.resultados) ? d.resultados : [],
    aplicados: d.aplicados ?? null,
    conflictos: Array.isArray(d.conflictos) ? d.conflictos : [],
    errores: Array.isArray(d.errores) ? d.errores : [],
    formulario: d.formulario ?? null,
    idEdanLocalidad: d.id_edan_localidad ?? d.formulario?.cabecera?.id_edan_localidad ?? null
  }
}

/**
 * `tipo_entidad` canónico para `POST /edan/fotografias`.
 *
 * Es el **nombre de tabla** del registro de secciones de la app
 * (`EdanSeccionesRegistry.tabla`), NO la clave JSON del payload. Difieren en
 * dos casos y mandar la clave equivocada viola el CHECK de `edan.fotografias`
 * (el servidor rechaza la foto):
 *
 *   salud-establecimientos → tabla `salud_establecimientos` / clave `establecimientos_salud`
 *   primera-respuesta      → tabla `primera_respuesta`       / clave `necesidad_primera_respuesta`
 */
export const TIPO_ENTIDAD: Record<string, string> = {
  impactoPoblacion: 'impacto_poblacion',
  establecimientosSalud: 'salud_establecimientos',
  danosViales: 'danos_viales',
  danosInfraPublica: 'danos_infra_publica',
  serviciosBasicos: 'servicios_basicos',
  unidadesEducativas: 'unidades_educativas',
  danosVivienda: 'danos_vivienda',
  danosAgricultura: 'danos_agricultura',
  danosPecuarios: 'danos_pecuario',
  infraProductiva: 'infra_productiva',
  proteccion: 'proteccion',
  necesidadPrimeraRespuesta: 'primera_respuesta',
  necesidadSalud: 'salud_necesidades',
  necesidadHumanitaria: 'necesidades_humanitarias',
  /** Hija de `danos_vivienda`: el CHECK usa el nombre corto `vivienda`. */
  vivienda: 'vivienda'
}

/** Ruta v2 (con guiones) que usa el path `/secciones/{tipo}` de la API. */
export const RUTA_SECCION: Record<string, string> = {
  impactoPoblacion: 'impacto-poblacion',
  establecimientosSalud: 'salud-establecimientos',
  danosViales: 'danos-viales',
  danosInfraPublica: 'danos-infra-publica',
  serviciosBasicos: 'servicios-basicos',
  unidadesEducativas: 'unidades-educativas',
  danosVivienda: 'danos-vivienda',
  danosAgricultura: 'danos-agricultura',
  danosPecuarios: 'danos-pecuarios',
  infraProductiva: 'infra-productiva',
  proteccion: 'proteccion',
  necesidadPrimeraRespuesta: 'primera-respuesta',
  necesidadSalud: 'necesidad-salud',
  necesidadHumanitaria: 'necesidad-humanitaria'
}

export const edanFormulariosService = {
  /* ─────────────── TODO-EN-UNO ─────────────── */

  /** POST /edan/formularios/completo — solo creación (409 si el uuid existe). */
  async crearCompleto(documento: Record<string, any>): Promise<ResultadoCompleto> {
    const { data } = await apiV2.post('/edan/formularios/completo', documento, {
      timeout: 90000,
      headers: documento.uuid_edan_localidad
        ? { 'Idempotency-Key': documento.uuid_edan_localidad }
        : undefined
    })
    return parseResultadoCompleto(data)
  },

  /** PUT /edan/formularios/completo — edición (404 si el uuid no existe). */
  async editarCompleto(documento: Record<string, any>): Promise<ResultadoCompleto> {
    const { data } = await apiV2.put('/edan/formularios/completo', documento, {
      timeout: 90000,
      headers: documento.uuid_edan_localidad
        ? { 'Idempotency-Key': documento.uuid_edan_localidad }
        : undefined
    })
    return parseResultadoCompleto(data)
  },

  /**
   * UPSERT con la conversión que hace el motor de la app:
   * `POST` 409 → `PUT`; `PUT` 404 → `POST`. Un solo rebote por sentido.
   *
   * `esNuevo` = la localidad aún no fue creada en el servidor.
   */
  async guardarCompleto(
    documento: Record<string, any>,
    esNuevo: boolean
  ): Promise<ResultadoCompleto> {
    try {
      return esNuevo
        ? await this.crearCompleto(documento)
        : await this.editarCompleto(documento)
    } catch (e: any) {
      const status = e?.response?.status
      // Creamos y ya existía (uuid conocido por el servidor, o doble guardado):
      if (esNuevo && status === 409) return this.editarCompleto(documento)
      // Editamos algo que el servidor no tiene: crear.
      if (!esNuevo && status === 404) return this.crearCompleto(documento)
      throw e
    }
  },

  /**
   * GET /edan/formularios/{ref}/completo — `{ cabecera, 14 secciones, fotos }`.
   * `ref` = uuid_edan_localidad (preferido) o id numérico.
   */
  async obtenerCompleto(ref: number | string, comprimido = false): Promise<any> {
    const { data } = await apiV2.get(`/edan/formularios/${ref}/completo`, {
      params: comprimido ? { comprimido: true } : undefined,
      timeout: 60000
    })
    return data?.data ?? data
  },

  /** DELETE /edan/formularios/{uuid} — borrado en cascada de la localidad. */
  async eliminarFormulario(ref: number | string): Promise<void> {
    await apiV2.delete(`/edan/formularios/${ref}`)
  },

  /* ─────────────── BORRADO POR FILA ─────────────── */

  /**
   * DELETE /edan/formularios/{uuid_loc}/secciones/{tipo}/{uuid_fila}
   *
   * Necesario porque `/completo` **no borra** las filas ausentes: si el usuario
   * quita un registro de una sección ya sincronizada, hay que eliminarlo aquí.
   * `404` se considera éxito (la fila ya no existe en el servidor).
   */
  async eliminarFila(
    uuidLocalidad: string,
    tipoRuta: string,
    uuidRegistro: string
  ): Promise<'borrada' | 'ya-no-existe'> {
    try {
      await apiV2.delete(
        `/edan/formularios/${uuidLocalidad}/secciones/${tipoRuta}/${uuidRegistro}`
      )
      return 'borrada'
    } catch (e: any) {
      if (e?.response?.status === 404) return 'ya-no-existe'
      throw e
    }
  },

  /** DELETE de una vivienda hija (`danos-vivienda/{uuid_dano}/viviendas/{uuid_v}`). */
  async eliminarVivienda(
    uuidLocalidad: string,
    uuidDanoVivienda: string,
    uuidVivienda: string
  ): Promise<'borrada' | 'ya-no-existe'> {
    try {
      await apiV2.delete(
        `/edan/formularios/${uuidLocalidad}/secciones/danos-vivienda/${uuidDanoVivienda}/viviendas/${uuidVivienda}`
      )
      return 'borrada'
    } catch (e: any) {
      if (e?.response?.status === 404) return 'ya-no-existe'
      throw e
    }
  },

  /* ─────────────── FOTOS (§20.7) ─────────────── */

  /**
   * POST /edan/fotografias (multipart) — único canal vigente para fotos.
   *
   * Partes exactas (espejo de `edan_api_v2.dart:535-548`):
   *   field  uuid_fotografia  uuid generado por el cliente
   *   field  tipo_entidad     nombre de TABLA (`TIPO_ENTIDAD`), nunca la clave JSON
   *   field  uuid_registro    fila dueña
   *   field  sha256           del binario final que se sube (opcional)
   *   file   archivo         con Content-Type según extensión
   *
   * Las coordenadas NO van aquí: viajan en la fila dueña. El servidor espeja
   * `fotografia` (ruta) en la fila al confirmar la subida.
   */
  async subirFoto(opts: {
    file: Blob
    uuidFotografia: string
    tipoEntidad: string
    uuidRegistro: string
    sha256?: string | null
    nombreArchivo?: string
    mime?: string
  }): Promise<{ rutaArchivo: string | null; uuidFotografia: string; raw: any }> {
    const fd = new FormData()
    fd.append('uuid_fotografia', opts.uuidFotografia)
    fd.append('tipo_entidad', opts.tipoEntidad)
    fd.append('uuid_registro', opts.uuidRegistro)
    if (opts.sha256) fd.append('sha256', opts.sha256)

    const mime = opts.mime || 'image/jpeg'
    const nombre = opts.nombreArchivo || `${opts.uuidFotografia}.${mime.split('/')[1] || 'jpg'}`
    // MultipartFile con nombre + tipo explícito (igual que la app).
    fd.append('archivo', new File([opts.file], nombre, { type: mime }))

    const { data } = await apiV2.post('/edan/fotografias', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 90000
    })
    const body = unwrap<Record<string, any>>(data)
    return {
      rutaArchivo: body?.ruta_archivo ?? null,
      uuidFotografia: opts.uuidFotografia,
      raw: body
    }
  },

  /** DELETE /edan/fotografias/{uuid} — borrado lógico en el servidor. */
  async eliminarFoto(uuidFotografia: string): Promise<void> {
    await apiV2.delete(`/edan/fotografias/${uuidFotografia}`)
  },

  /* ─────────────── LISTADOS LIGEROS / ESTADOS ─────────────── */

  /**
   * GET /edan/formularios/estados — fila ligera por localidad con
   * `uuid_edan_localidad`, estado, 9 `grup_*`, `tiene_cambios`, `es_huerfana`
   * y **`observacion_estado`** (motivo de rechazo, que `/localidades/filtrar`
   * no siempre expone).
   */
  async listarEstados(opts: {
    skip?: number
    limit?: number
    todos?: boolean
    idDepartamento?: number | null
    idProvincia?: number | null
    idMunicipio?: number | null
    idEdanLocalidadEstado?: number | null
    localidad?: string | null
    fechaModificacionDesde?: string | null
  } = {}): Promise<{ items: any[]; resumen: any; total: number }> {
    const params: Record<string, any> = {
      skip: opts.skip ?? 0,
      limit: opts.limit ?? 200
    }
    if (opts.todos) params.todos = true
    if (opts.idDepartamento) params.id_departamento = opts.idDepartamento
    if (opts.idProvincia) params.id_provincia = opts.idProvincia
    if (opts.idMunicipio) params.id_municipio = opts.idMunicipio
    if (opts.idEdanLocalidadEstado) params.id_edan_localidad_estado = opts.idEdanLocalidadEstado
    if (opts.localidad) params.localidad = opts.localidad
    if (opts.fechaModificacionDesde) params.fecha_modificacion_desde = opts.fechaModificacionDesde
    const { data } = await apiV2.get('/edan/formularios/estados', { params })
    const body = data?.data ?? {}
    const items = Array.isArray(body.items) ? body.items : Array.isArray(body) ? body : []
    return { items, resumen: body.resumen ?? null, total: Number(body.total ?? items.length) }
  },

  /**
   * GET /edan/localidades/{id} — fila completa de UNA localidad. La app la usa
   * para retro-traer `observacion_estado` cuando el listado ligero no lo trajo
   * (`edan_motivo_backfill.dart`).
   */
  async obtenerLocalidad(idLocalidad: number): Promise<any> {
    const { data } = await apiV2.get(`/edan/localidades/${idLocalidad}`)
    const body = data?.data ?? data ?? {}
    return body?.cabecera ? { ...body.cabecera, ...body } : body
  },

  /* ─────────────── CAMBIO DE ESTADO (UGR) ─────────────── */

  /**
   * PUT /edan/localidades/{id}/estado.
   *
   * `observacion_estado` es **obligatoria para Rechazado UGR (4)**: si falta el
   * servidor responde **422** (alta en `LocalidadEstadoUpdate`, vigente desde
   * la sesión 2026-11-15 de la app). Para cualquier otro estado la clave se
   * **omite** (no se manda `null`): el servidor conserva la observación previa.
   */
  async cambiarEstado(idLocalidad: number, idEstado: number, observacionEstado?: string | null) {
    const body: Record<string, unknown> = { id_edan_localidad_estado: idEstado }
    const motivo = (observacionEstado ?? '').trim()
    if (motivo.length) body.observacion_estado = motivo
    const { data } = await apiV2.put(`/edan/localidades/${idLocalidad}/estado`, body)
    return unwrap<any>(data)
  }
}
