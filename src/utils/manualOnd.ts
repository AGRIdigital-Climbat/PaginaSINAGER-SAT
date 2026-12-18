import type { ManualPagina } from '../types/manual'

/**
 * Manual tipo libro para el Dashboard OND (/ond).
 * Objetivo: explicar de forma sencilla qué muestra el OND y cómo usarlo.
 */
export const manualOndPages: ManualPagina[] = [
  {
    kicker: 'Manual OND',
    title: '¿Qué es el OND?',
    lead: 'El OND (Observatorio Nacional de Desastres) es un tablero público de consulta del SINAGER-SAT. Reúne información de afectaciones y atenciones para ver, en un solo lugar, la situación de los eventos adversos.',
    blocks: [
      {
        title: '¿Para qué sirve?',
        items: [
          'Consultar indicadores nacionales de afectación (personas, viviendas, agricultura, ganado y declaratorias).',
          'Ver la información por departamento, por evento y por municipio.',
          'Revisar declaratorias y abrir los documentos PDF cuando estén disponibles.',
          'Consultar atenciones, trazabilidad, proyección de riesgo y calidad de datos.'
        ]
      },
      {
        title: 'Importante',
        kind: 'rule',
        items: [
          'Es un módulo público: no requiere iniciar sesión.',
          'Los datos provienen del sistema (EDAN y Repositorio/OND) y se muestran según los filtros seleccionados.',
          'La «fecha de corte» indica hasta cuándo está actualizada la información mostrada.'
        ]
      }
    ],
    hint: 'Usa este manual como guía rápida: cada sección explica qué ves y para qué sirve.',
    accent: '#0F766E',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual OND',
    title: 'Cómo usar el dashboard',
    lead: 'El tablero se controla con filtros. Al cambiar un filtro, las tarjetas, gráficos y tablas se actualizan.',
    blocks: [
      {
        title: 'Filtros principales',
        items: [
          'Agrupar por: elige el criterio de la consulta (`agrupar_por`) y lo aplica a todas las pestañas. Con «Tipo de evento» se envía `id_tipo_evento`; con «Categoría de evento» se envía `categoria`, sin convertirla en IDs en los endpoints EDAN.',
          'Departamento / Provincia / Municipio: limita la consulta a un territorio (`id_departamento`, `id_provincia`, `id_municipio`).',
          'Fechas (desde/hasta): define el período a consultar sobre `fecha_evento`.',
          'Procedencia: afina el resultado por origen del registro (`sistema`, `excel_legacy`, `api_import`).',
          'Aprobados / Todos: siempre envía `registros=aprobados` o `registros=todos` y conserva `incluir_historico=false/true` como compatibilidad.'
        ]
      },
      {
        title: 'Acciones útiles',
        items: [
          '«Excel completo»: descarga un Excel con las secciones del reporte.',
          'Botones/enlaces «API»: muestran la consulta usada (datos abiertos).',
          'Las tarjetas y métricas se pueden usar para navegar rápidamente a una sección relacionada.'
        ]
      }
    ],
    hint: 'Si no ves datos, revisa el rango de fechas o quita filtros para ampliar la búsqueda.',
    accent: '#1A365D',
    stepKey: 'uso',
    isStepStart: true
  },
  {
    kicker: 'Indicadores',
    title: 'Tarjetas KPI (indicadores)',
    lead: 'Las tarjetas superiores resumen la afectación. Ayudan a entender la magnitud del evento de un vistazo.',
    blocks: [
      {
        title: 'Qué significan',
        items: [
          'Municipios afectados / Comunidades: cuántos lugares reportan afectación.',
          'Familias afectadas y familias damnificadas: son categorías distintas (damnificada es más grave).',
          'Viviendas afectadas y viviendas destruidas: «destruida» es un daño mayor.',
          'Hectáreas agrícolas afectadas/perdidas y ganado afectado/perdido: pérdidas productivas.',
          'Fallecidos, evacuados y desaparecidos: impacto humano.',
          'Declaratorias dptales/municipales: cantidad de declaratorias registradas.'
        ]
      },
      {
        title: 'Tip',
        kind: 'rule',
        text: 'Puedes hacer clic en varias tarjetas para ir a la pestaña relacionada (por ejemplo, declaratorias o detalle por municipio).'
      }
    ],
    accent: '#B45309',
    stepKey: 'kpis',
    isStepStart: true
  },
  {
    kicker: 'Pestañas',
    title: 'Registro EDAN y Situación nacional',
    lead: 'Estas pestañas dan la vista general y el consolidado oficial.',
    blocks: [
      {
        title: 'Registro EDAN',
        items: [
          'Muestra el consolidado de EDAN (registros y detalle) según filtros.',
          'Sirve para revisar la base de información que alimenta el observatorio.'
        ]
      },
      {
        title: 'Situación nacional',
        items: [
          'Presenta un resumen nacional consolidado (afectación y contexto general).',
          'Es útil para reportes rápidos y visión de conjunto.'
        ]
      }
    ],
    accent: '#2563EB',
    stepKey: 'tabs1',
    isStepStart: true
  },
  {
    kicker: 'Pestañas',
    title: 'Por departamento, por evento y por municipio',
    lead: 'Estas vistas permiten bajar del total nacional al detalle territorial y por tipo de evento.',
    blocks: [
      {
        title: 'Por departamento',
        text: 'Compara la afectación entre departamentos. Útil para identificar dónde se concentra el impacto.'
      },
      {
        title: 'Por evento',
        text: 'Agrupa la afectación por tipo de evento (lluvias, sequía, granizada, etc.) para ver qué amenaza está causando más daño.'
      },
      {
        title: 'Detalle municipio',
        text: 'Muestra el detalle más fino por municipio (códigos, evento, fechas e indicadores). Ideal para seguimiento operativo y verificación.'
      }
    ],
    hint: 'Combina filtro territorial + evento + fechas para obtener un reporte específico.',
    accent: '#0F766E',
    stepKey: 'tabs2',
    isStepStart: true
  },
  {
    kicker: 'Declaratorias',
    title: 'Declaratorias (4 tipos)',
    lead: 'Aquí se consultan las declaratorias de emergencia y desastre, tanto municipales como departamentales.',
    blocks: [
      {
        title: 'Los 4 tipos',
        items: [
          'Declaratoria de emergencia departamental.',
          'Declaratoria de emergencia municipal.',
          'Declaratoria de desastre departamental.',
          'Declaratoria de desastre municipal.'
        ]
      },
      {
        title: 'Cómo usar esta sección',
        items: [
          'Las 4 tarjetas superiores muestran el conteo por tipo y sirven como filtro rápido.',
          'Puedes filtrar por nivel (departamental/municipal) y por tipo (emergencia/desastre).',
          'Cada registro muestra datos del documento (municipio/departamento, evento, fecha, N.º ley/decreto, código EDAN, origen).',
          'En «Ver documento» se abre el PDF en un visor. «Descargar» baja el archivo.'
        ]
      },
      {
        title: 'Nota',
        kind: 'rule',
        text: 'Solo los documentos de declaratoria (los 4 tipos) se visualizan por enlace público. Si un documento no corresponde a esos tipos, no se mostrará para descarga pública en este módulo.'
      }
    ],
    accent: '#D97706',
    stepKey: 'declaratorias',
    isStepStart: true
  },
  {
    kicker: 'Pestañas',
    title: 'Atenciones, proyección y calidad de datos',
    lead: 'Estas secciones muestran la respuesta y el control de calidad de la información.',
    blocks: [
      {
        title: 'Atenciones',
        items: [
          'Resumen de atenciones, entregas, solicitudes pendientes y trazabilidad.',
          'Permite ver qué se atendió y qué sigue pendiente.'
        ]
      },
      {
        title: 'Proyección de riesgo',
        text: 'Muestra una proyección de riesgo (a 3 meses) para apoyar la planificación y prevención.'
      },
      {
        title: 'Calidad de datos',
        text: 'Lista registros inconsistentes u observaciones de calidad, para corregir información y mejorar la confiabilidad del reporte.'
      }
    ],
    accent: '#7C3AED',
    stepKey: 'tabs3',
    isStepStart: true
  },
  {
    kicker: 'Reporte',
    title: 'Reporte de afectación (tipo de evento o categoría)',
    lead: 'Esta pestaña permite generar un reporte de afectación usando los endpoints oficiales de OND (catálogo de módulos y orquestador de reporte).',
    blocks: [
      {
        title: 'Cómo se usa',
        items: [
          'En la barra de filtros elige «Agrupar por»: Tipo de evento (predeterminado) o Categoría de evento.',
          'Según esa elección, filtra con «Evento adverso» o con «Categoría de evento». El criterio se aplica a todo el contenido, no solo a esta pestaña.',
          'El reporte se actualiza automáticamente con los filtros de la barra; no requiere un botón adicional.',
          'El orquestador usa `agrupar_por`, `registros` e `incluir_historico` de la barra; la URL copiada repite exactamente esa consulta.',
          'Revisa el resumen nacional, la agrupación principal y la tabla complementaria por provincia cuando la API la devuelve.'
        ]
      },
      {
        title: 'Cómo leer los valores',
        kind: 'rule',
        items: [
          '0 = cero reportado (dato existe y vale 0).',
          '- = sin registros o no disponible (según `disponibilidad` de la API).',
          'Las alertas de calidad explican observaciones y campos no disponibles.'
        ]
      }
    ],
    hint: 'Esta vista usa los filtros globales de la barra superior (agrupación por tipo de evento o categoría, territorio, fechas, procedencia e histórico).',
    accent: '#0F766E',
    stepKey: 'reporte',
    isStepStart: true
  },
  {
    kicker: 'Glosario',
    title: 'Términos clave',
    lead: 'Definiciones rápidas para leer correctamente los indicadores.',
    blocks: [
      {
        title: 'Definiciones',
        items: [
          'Afectado: sufrió impacto, pero puede recuperarse con apoyo parcial.',
          'Damnificado: sufrió daño grave; requiere ayuda mayor para recuperarse.',
          'Vivienda afectada: con daño, pero no necesariamente destruida.',
          'Vivienda destruida: quedó inhabitable o perdida.',
          'Hectáreas afectadas/perdidas: daño parcial vs. pérdida total de producción.',
          'Declaratoria de emergencia/desastre: acto formal según la gravedad y el nivel (municipal o departamental).'
        ]
      }
    ],
    hint: 'Si un dato no aparece, prueba quitando filtros o revisando el período seleccionado.',
    accent: '#334155',
    stepKey: 'glosario',
    isStepStart: true,
    end: true
  }
]
