import type { useOndStore } from '../stores/ond'

/* Query pública EXACTA de cada endpoint con los filtros actuales:
   se usa para el botón «Copiar URL API» de cada tabla/gráfica, de modo
   que lo que se pega en Excel/Power BI/R/Python devuelve los mismos
   números que la pantalla. Las queries salen de la MISMA función de la
   store que usa la carga, para que no puedan divergir. */

type Ond = ReturnType<typeof useOndStore>

function comunes(o: Ond): Record<string, any> {
  return { ...o.qafectacion() }
}

function sinProcedencia(o: Ond): Record<string, any> {
  const q = comunes(o)
  delete q.procedencia
  return q
}

export const ondQueries = {
  indicadores: (o: Ond) => comunes(o),

  porDepartamento: (o: Ond) => ({ ...comunes(o), todos: true }),

  porProvincia: (o: Ond) => ({ ...comunes(o), todos: true }),

  /* MD §6: el agrupamiento de este endpoint sigue a «Agrupar por». */
  porEvento: (o: Ond) => ({ ...comunes(o), todos: true, agrupar_por: o.reporteAgrupacion }),

  porMunicipio: (o: Ond) => ({ ...comunes(o), todos: true }),

  declaratorias: (o: Ond) => ({
    ...comunes(o),
    ...(o.nivelDeclaratoria ? { nivel: o.nivelDeclaratoria } : {}),
    ...(o.tipoDeclaratoria ? { tipo: o.tipoDeclaratoria } : {})
  }),

  atencionesResumen: (o: Ond) => sinProcedencia(o),

  entregas: (o: Ond) => sinProcedencia(o),

  solicitudes: (o: Ond) => ({
    todos: true,
    hasta: o.hasta || null,
    id_departamento: o.idDepartamento,
    id_provincia: o.idProvincia,
    registros: o.incluirHistorico ? 'todos' : 'aprobados',
    incluir_historico: o.incluirHistorico
  }),

  trazabilidad: (o: Ond) => {
    const q = sinProcedencia(o)
    return {
      id_tipo_evento: q.id_tipo_evento,
      categoria: q.categoria,
      desde: q.desde,
      hasta: q.hasta,
      id_departamento: q.id_departamento,
      id_provincia: q.id_provincia,
      registros: q.registros,
      incluir_historico: q.incluir_historico
    }
  },

  proyeccion: (o: Ond) => {
    const q = sinProcedencia(o)
    return {
      todos: true,
      id_tipo_evento: q.id_tipo_evento,
      categoria: q.categoria,
      id_departamento: q.id_departamento,
      id_provincia: q.id_provincia,
      registros: q.registros,
      incluir_historico: q.incluir_historico
    }
  },

  inconsistentes: (o: Ond) => comunes(o),

  cortes: (o: Ond) => comunes(o),

  afectacionPorCategoria: (o: Ond, extra: Record<string, any> = {}) => ({
    ...comunes(o),
    todos: true,
    ...extra
  }),

  reporteAfectacion: (o: Ond, extra: Record<string, any> = {}) => o.qReporteAfectacion(extra)
}
