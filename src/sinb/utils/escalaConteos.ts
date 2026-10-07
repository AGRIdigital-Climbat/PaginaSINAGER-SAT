/* Escala de conteos por municipio (avisos / pronósticos) — compartida por los
   mapas de Avisos, Temporales y Estacionales para que coropleta y leyenda
   usen SIEMPRE los mismos tramos: bloques de 10 hasta 50 y un tramo final
   "Más de 50" (los datos reales llegan a 66 en un municipio).

   Paleta cálida secuencial (YlOrRd): amarillo pálido → burdeos. Sin azules,
   morados ni violetas para que nunca compita con el índigo #4F46E5 de los
   marcadores circulares de comunidad. */
export const SIN_CONTEO = '#E5E7EB'

/** Colores de los 6 tramos, del más claro (1 – 10) al más oscuro (Más de 50). */
export const COLORES_CONTEO = [
  '#FFFFB2', // 1 – 10
  '#FED976', // 11 – 20
  '#FD8D3C', // 21 – 30
  '#F03B20', // 31 – 40
  '#BD0026', // 41 – 50
  '#800026' // Más de 50
]

/** Etiquetas de los tramos (para la leyenda); misma longitud que COLORES_CONTEO. */
export const RANGOS_CONTEO = [
  '1 – 10', '11 – 20', '21 – 30', '31 – 40', '41 – 50', 'Más de 50'
]

/** Color de coropleta para un conteo n (0 o inválido → sin dato). */
export function colorConteo(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return SIN_CONTEO
  if (n <= 10) return COLORES_CONTEO[0]
  if (n <= 20) return COLORES_CONTEO[1]
  if (n <= 30) return COLORES_CONTEO[2]
  if (n <= 40) return COLORES_CONTEO[3]
  if (n <= 50) return COLORES_CONTEO[4]
  return COLORES_CONTEO[5]
}
