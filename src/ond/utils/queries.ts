import type { useOndStore } from '../stores/ond'

/* Query pública EXACTA de cada endpoint con los filtros actuales:
   se usa para el botón "Copiar URL API" de cada tabla/gráfica, de modo
   que lo que se pega en Excel/Power BI/R/Python devuelve los mismos
   números que la pantalla. */

type Ond = ReturnType<typeof useOndStore>

/** Criterio estandar de la barra: tipo de evento o categoría expandida a
    sus ID de evento. Debe reflejar exactamente lo que consume la store. */
function filtroEvento(o: Ond): Record<string, any> {
  if (o.reporteAgrupacion === 'categoria') {
    if (!o.categoriaSeleccionada) return {}
    const ids = o.idsEventosDeCategoria(o.categoriaSeleccionada)
    return {
      ...(ids.length ? { id_tipo_evento: ids } : {}),
      categoria: o.categoriaSeleccionada
    }
  }
  return o.idTipoEvento != null ? { id_tipo_evento: o.idTipoEvento } : {}
}

function comunes(o: Ond): Record<string, any> {
  const q: Record<string, any> = { todos: true, ...filtroEvento(o) }
  if (o.incluirHistorico) q.incluir_historico = true
  if (o.desde) q.desde = o.desde
  if (o.hasta) q.hasta = o.hasta
  if (o.idDepartamento != null) q.id_departamento = o.idDepartamento
  if (o.idMunicipio != null) q.id_municipio = o.idMunicipio
  if (o.procedencia) q.procedencia = o.procedencia
  return q
}

export const ondQueries = {
  indicadores: (o: Ond) => comunes(o),
  porDepartamento: (o: Ond) => comunes(o),
  porEvento: (o: Ond) => comunes(o),
  porMunicipio: (o: Ond) => comunes(o),
  declaratorias: (o: Ond) => ({
    ...comunes(o),
    ...(o.nivelDeclaratoria ? { nivel: o.nivelDeclaratoria } : {}),
    ...(o.tipoDeclaratoria ? { tipo: o.tipoDeclaratoria } : {})
  }),
  atencionesResumen: (o: Ond) => {
    const q = comunes(o); delete q.procedencia; return q
  },
  entregas: (o: Ond) => {
    const q = comunes(o); delete q.procedencia; return q
  },
  solicitudes: (o: Ond) => {
    const q: Record<string, any> = { todos: true }
    if (o.incluirHistorico) q.incluir_historico = true
    if (o.hasta) q.hasta = o.hasta
    if (o.idDepartamento != null) q.id_departamento = o.idDepartamento
    return q
  },
  trazabilidad: (o: Ond) => {
    const q: Record<string, any> = { ...filtroEvento(o) }
    if (o.incluirHistorico) q.incluir_historico = true
    if (o.desde) q.desde = o.desde
    if (o.hasta) q.hasta = o.hasta
    return q
  },
  proyeccion: (o: Ond) => {
    const q: Record<string, any> = { todos: true, ...filtroEvento(o) }
    if (o.incluirHistorico) q.incluir_historico = true
    return q
  },
  inconsistentes: (o: Ond) => comunes(o),
  cortes: (o: Ond) => comunes(o),

  afectacionPorCategoria: (o: Ond, extra: Record<string, any> = {}) => ({
    ...comunes(o),
    ...extra
  }),

  reporteAfectacion: (o: Ond, extra: Record<string, any> = {}) => {
    const q: Record<string, any> = { ...filtroEvento(o) }
    if (o.incluirHistorico) q.incluir_historico = true
    if (o.desde) q.desde = o.desde
    if (o.hasta) q.hasta = o.hasta
    if (o.idDepartamento != null) q.id_departamento = o.idDepartamento
    if (o.idMunicipio != null) q.id_municipio = o.idMunicipio
    if (o.procedencia) q.procedencia = o.procedencia
    return { ...q, ...extra }
  }
}
