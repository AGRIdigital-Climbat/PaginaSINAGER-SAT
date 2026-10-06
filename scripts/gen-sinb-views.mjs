import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const root = join(process.cwd(), 'src', 'sinb', 'views')

/** [ruta relativa, titulo, subtitulo, filtros[], segmentos[], sinFiltros, enlaces?, soloContenido?] */
const vistas = [
  ['PanelView.vue', 'Panel', 'KPIs, series, gráficas interactivas y mapa resumen', ['Desde', 'Hasta'], ['Resumen', 'Tendencias', 'Mapa'], false],
  ['observaciones/ListaView.vue', 'Observaciones', 'Registro y consulta de observaciones bioculturales', ['Estado', 'Comunidad', 'Desde', 'Hasta'], ['Todas', 'Validadas', 'Pendientes'], false],
  ['observaciones/NuevaView.vue', 'Nueva observación', 'Asistente por pasos — cadena biocultural', [], [], true],
  ['observaciones/DetalleView.vue', 'Detalle de observación', 'Registros, evidencias y validación', [], [], true],
  ['predicciones/ResumenView.vue', 'Resumen de predicciones', 'Las 5 salidas del sistema (§1.3) por estado y vigencia', ['Tipo de salida', 'Estado'], ['Todas', 'Avisos', 'Corto plazo', 'Largo plazo', 'Digitales'], false],
  ['predicciones/EstacionalesView.vue', 'Pronóstico de largo plazo', 'Pronósticos estacionales con escenarios y observadores', ['Estado', 'Confianza', 'Desde', 'Hasta'], ['Todos', 'Emitidos', 'Por validar'], false, undefined, true],
  ['predicciones/EstacionalFormView.vue', 'Pronóstico estacional', 'Escenarios, probabilidad y observadores mencionados', [], [], true],
  ['predicciones/TemporalesView.vue', 'Pronóstico de corto plazo', 'Pronósticos temporales de corto plazo', ['Estado', 'Confianza', 'Desde', 'Hasta'], ['Todos', 'Emitidos', 'Por validar'], false, undefined, true],
  ['predicciones/TemporalesFormView.vue', 'Pronóstico de corto plazo', 'Emisión de pronóstico temporal', [], [], true],
  ['predicciones/AvisosView.vue', 'Avisos 24-48 h', 'Avisos de corto plazo con vigencia', ['Estado', 'Confianza', 'Desde', 'Hasta'], ['Todos', 'Activos', 'Vencidos', 'Verificados'], false],
  ['predicciones/AvisoFormView.vue', 'Aviso 24-48 h', 'Emisión de aviso con vigencia', [], [], true],
  ['predicciones/DigitalesView.vue', 'Pronósticos digitales', 'Consulta Open-Meteo — solo lectura, etiquetada aparte', ['Variable', 'Horizonte'], ['Diario', 'Por hora'], false],
  ['validacion/PendientesView.vue', 'Validación de predicciones', 'Pendientes por vencer → calificar → acertó/no acertó', ['Tipo', 'Calificación', 'Se verifica desde', 'Se verifica hasta'], ['Pendientes', 'En verificación', 'Usable', 'Revisar'], false, undefined, true],
  ['validacion/ObservadoresView.vue', 'Índice de observadores', 'n_emitidos, n_cumplidos, acertividad e índice', ['Tipo de pronóstico', 'Período'], ['Largo plazo', 'Corto plazo'], false, undefined, true],
  ['catalogos/CadenaView.vue', 'Catálogos', 'Cadena biocultural de 5 niveles y catálogos auxiliares, en un solo lugar', ['Grupo', 'Estado'], ['Grupo', 'Indicador', 'Característica', 'Comportamiento', 'Significado'], false, [{ to: '/sinb/catalogos/otros', label: 'Otros catálogos' }], true],
  ['catalogos/OtrosView.vue', 'Otros catálogos', 'Zonas, campos de pronóstico, escenarios, dimensiones y categorías', ['Estado'], ['Zona geográfica', 'Campo pronóstico', 'Escenario', 'Dimensión', 'Categoría'], false, [{ to: '/sinb/catalogos', label: 'Cadena biocultural' }], true],
  ['MapaView.vue', 'Mapa', '5 capas GeoJSON + heat NDVI', ['Fecha'], ['Observaciones', 'Pronósticos', 'Avisos', 'Comunidades', 'NDVI'], false],
  ['ndvi/NdviView.vue', 'Satélite NDVI', 'Resumen/alertas, series por comunidad y escenas', ['Comunidad', 'Desde', 'Hasta'], ['Resumen', 'Series', 'Escenas'], false],
  ['reportes/ReportesView.vue', 'Reportes enriquecidos', '3 reportes oficiales + vista previa con gráfica y export', ['Desde', 'Hasta'], ['Observaciones', 'Pronósticos', 'Calendario siembra'], false],
  ['recomendaciones/RecomendacionesView.vue', 'Recomendaciones', 'CRUD de recomendaciones locales por dimensión', ['Dimensión', 'Desde', 'Hasta'], ['Todas'], false],
  ['recomendaciones/RecomendacionFormView.vue', 'Recomendación', 'Texto, dimensión y vinculación a predicción validada', [], [], true],
  ['bioindicadores/GaleriaView.vue', 'Galería de bioindicadores', 'Buscador full-text + facetas sobre la cadena biocultural', ['Grupo', 'Severidad', 'Fotografía'], ['Todos', 'Destacados', 'Más observados'], false],
  ['bioindicadores/MapaBioindicadoresView.vue', 'Mapa de bioindicadores', 'Comunidades y observaciones por indicador + overlay NDVI', ['Indicador'], ['Observaciones', 'Comunidades', 'NDVI'], false],
  ['bioindicadores/FichaIndicadorView.vue', 'Ficha de bioindicador', 'Galería de evidencias 1:N y vista en mapa', [], [], true],
  ['PerfilView.vue', 'Mi perfil', 'Datos de cuenta y alcance geográfico', [], [], true]
]

function vue(ruta, titulo, subtitulo, filtros, segmentos, sinFiltros, enlaces, soloContenido) {
  const partes = ruta.split('/')
  const base = partes.length === 1 ? '..' : '../..'
  const f = JSON.stringify(filtros)
  const s = JSON.stringify(segmentos)
  const flag = sinFiltros ? '\n    sin-filtros' : ''
  const e = enlaces ? `\n    :enlaces='${JSON.stringify(enlaces)}'` : ''
  const sc = soloContenido ? '\n    solo-contenido' : ''
  return `<template>
  <SinbPlaceholderView
    titulo="${titulo}"
    subtitulo="${subtitulo}"
    :filtros='${f}'
    :segmentos='${s}'${flag}${e}${sc}
  />
</template>

<script setup lang="ts">
import SinbPlaceholderView from '${base}/components/common/SinbPlaceholderView.vue'
</script>
`
}

let creados = 0
for (const [ruta, titulo, subtitulo, filtros, segmentos, sinFiltros, enlaces, soloContenido] of vistas) {
  const abs = join(root, ruta)
  mkdirSync(dirname(abs), { recursive: true })
  writeFileSync(abs, vue(ruta, titulo, subtitulo, filtros, segmentos, sinFiltros, enlaces, soloContenido), 'utf8')
  creados++
}
console.log('vistas escritas:', creados)
