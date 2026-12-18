import type { ManualPagina } from '../types/manual'

/**
 * Manuales tipo libro para el módulo SIN-B.
 * Contenido basado en la funcionalidad real implementada en las vistas SIN-B
 * (rutas /sinb/registrar, /sinb/pronostico/* y /sinb/bioindicadores/*).
 * Escritura UTF-8 directa (sin mojibake).
 */

export const manualSinbRegistroPages: ManualPagina[] = [
  {
    kicker: 'Manual SIN-B',
    title: '¿Qué es «Registrar»?',
    lead: 'Es el punto de entrada para levantar información en el SIN-B. Aquí no se llena un formulario único: primero eliges qué tipo de pronóstico vas a reportar y luego se abre el formulario correspondiente.',
    blocks: [
      {
        title: '¿Para qué sirve?',
        items: [
          'Orientarte para elegir el formulario correcto según el tiempo que cubre lo que observaste.',
          'Abrir el formulario adecuado con un clic en la tarjeta «Llenar formulario».',
          'Separar claramente los tres tipos de salida de pronóstico: aviso, corto plazo y largo plazo.'
        ]
      },
      {
        title: 'Quién puede registrar',
        kind: 'rule',
        items: [
          'Esta pantalla está pensada para roles con permiso de escritura. Si tu rol no tiene permiso de registro, el sistema te redirige al pronóstico digital.',
          'La información que registres quedará visible en las listas, mapas y gráficos según tu alcance territorial.'
        ]
      },
      {
        title: 'Regla de temporalidad (lo más importante)',
        text: 'Antes de elegir, define cuánto tiempo cubre lo observado: horas (máx. 72 h) = Aviso; días a semanas = Corto plazo; meses o temporada = Largo plazo. La nota al pie de la pantalla resume esta misma regla.'
      },
      {
        title: 'Base en bioindicadores (cuando aplica)',
        text: 'En el SIN-B, los bioindicadores son señales de la naturaleza (plantas, animales, insectos, astros, etc.) que las comunidades observan para anticipar el clima y decidir acciones. La observación se registra como cadena biocultural (grupo → indicador → característica → comportamiento) y su significado se traduce en un pronóstico (categoría/escenario, confianza y período). Esto aplica sobre todo al pronóstico de largo plazo.'
      }
    ],
    hint: 'Regla rápida: horas → Aviso; días/semanas → Corto plazo; meses/temporadas → Largo plazo.',
    accent: '#0F766E',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Opción 1: Aviso (horas · máx. 3 días)',
    lead: 'Usa esta opción para una alerta inmediata dirigida a una comunidad. El aviso se emite en horas y vence a más tardar a los 3 días.',
    blocks: [
      {
        title: 'Cuándo usarlo',
        items: [
          'Cuando la señal observada indica un evento cercano (en horas o pocos días).',
          'Cuando necesitas comunicar un mensaje urgente a una comunidad específica.',
          'Cuando la vigencia no supera las 72 horas (1 a 72 h).'
        ]
      },
      {
        title: 'Campos que pide el formulario',
        items: [
          'Ubicación: departamento, provincia, municipio y comunidad.',
          'Categoría de pronóstico.',
          'Mensaje del aviso (texto claro y breve para la comunidad).',
          'Vigencia en horas (1 a 72; máximo 3 días). Se puede elegir con botones rápidos (1 h, 2 h, 3 h, 6 h, 12 h, 24 h, 36 h, 48 h, 60 h, 72 h) o escribir el número.'
        ]
      },
      {
        title: 'Ejemplo práctico',
        kind: 'example',
        items: [
          'Situación: el observador nota señales de granizo para esta tarde en una comunidad.',
          'Registro: departamento/provincia/municipio = (los de la comunidad), comunidad = «El Carmen», categoría = (la que corresponda), mensaje = «Se alerta sobre granizo para la comunidad El Carmen durante las próximas 6 horas», vigencia = 6 horas.',
          'Resultado: el aviso aparece como Activo y se verá en el mapa/tabla de Avisos hasta que cumpla la vigencia (72 h como máximo).'
        ]
      },
      {
        title: 'Cuándo NO usar aviso',
        kind: 'rule',
        text: 'No uses aviso si el fenómeno durará más de 72 horas o si es una tendencia de semanas/temporada. En ese caso usa pronóstico de corto o largo plazo.'
      }
    ],
    accent: '#EA580C',
    stepKey: 'aviso',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Opción 2: Pronóstico de corto plazo',
    lead: 'Se usa para lo que el observador espera que ocurra en los próximos días hasta varias semanas.',
    blocks: [
      {
        title: 'Cuándo usarlo',
        items: [
          'Cuando el horizonte del pronóstico es de días a semanas.',
          'Cuando puedes indicar una categoría y una ventana de vigencia (desde/hasta).',
          'Cuando ya no es una alerta de horas, pero tampoco es una temporada completa.'
        ]
      },
      {
        title: 'Campos que pide el formulario',
        items: [
          'Texto del observador (obligatorio, va primero): lo que el observador dice, con sus palabras.',
          'Categoría de pronóstico (obligatoria).',
          'Vigencia desde y vigencia hasta (obligatorias; período de días a semanas).',
          'Confianza (opcional).'
        ]
      },
      {
        title: 'Ejemplo práctico',
        kind: 'example',
        items: [
          'Situación: por el comportamiento de plantas/animales, el observador prevé dos semanas de tiempo seco.',
          'Registro: texto del observador = «Se observa comportamiento de sequía y ausencia de lluvias; se espera tiempo seco en la zona», categoría = (la que corresponda), vigencia desde = 10/12/2026, vigencia hasta = 24/12/2026, confianza = Media.',
          'Resultado: el pronóstico se lista en Temporales y puede revisarse por mapa, tabla y gráficos.'
        ]
      },
      {
        title: 'Nota',
        kind: 'rule',
        text: 'El texto del observador es lo más importante: describe con claridad qué se observó y qué se espera que ocurra. La confianza es opcional, pero ayuda a interpretar el pronóstico.'
      }
    ],
    accent: '#2563EB',
    stepKey: 'temporal',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Opción 3: Pronóstico de largo plazo',
    lead: 'Se usa para pronósticos de meses o temporadas (estacional). Incluye escenarios y su confianza (ALTA / MEDIA / BAJA) y observadores.',
    blocks: [
      {
        title: 'Cuándo usarlo',
        items: [
          'Cuando el pronóstico cubre meses o una temporada completa.',
          'Cuando se basa en la lectura de indicadores naturales (cadena biocultural) y requiere escenarios.',
          'Cuando participan observadores y se quiere registrar el escenario esperado.'
        ]
      },
      {
        title: 'Campos que pide el formulario',
        items: [
          'Ubicación: departamento, provincia, municipio y comunidad.',
          'Texto del observador (opcional) y notas de contexto (opcional).',
          'Cadena biocultural (4 niveles: grupo, indicador, característica, comportamiento/lectura).',
          'Período inicio / fin (meses o temporada).',
          'Bloques de pronóstico: categoría + escenarios + confianza (ALTA / MEDIA / BAJA).',
          'Observadores (mínimo 1; se buscan y seleccionan).'
        ]
      },
      {
        title: 'Ejemplo práctico',
        kind: 'example',
        items: [
          'Situación: el indicador natural observado anticipa una temporada de lluvias irregular.',
          'Registro: ubicación = departamento/provincia/municipio/comunidad; texto del observador = «Se observa floración temprana y comportamiento inusual»; cadena biocultural = grupo/indicador/característica/comportamiento; período = 01/11/2026 al 28/02/2027; categoría = LLUVIA, escenario = (el que corresponda) con confianza MEDIA; observador = al menos 1.',
          'Resultado: el pronóstico queda en Estacionales, vinculado al indicador y visible en mapa/tabla/gráficos.'
        ]
      },
      {
        title: 'Lógica: del indicador natural al pronóstico',
        items: [
          'Se observa un indicador natural (planta, animal, insecto, astro u otro signo del entorno) en un lugar y momento.',
          'Se registra qué se vio (característica) y cómo se comportó (comportamiento/lectura): por ejemplo, floración temprana, canto inusual, nido más alto, presencia/ausencia.',
          'La comunidad interpreta ese comportamiento según su conocimiento local (significado): esa señal se asocia a una condición esperada (lluvia, sequía, helada, buen año, etc.).',
          'Esa interpretación se traduce en el pronóstico: se elige la categoría, se define el escenario y se asigna una confianza (ALTA / MEDIA / BAJA) para el período/temporada.'
        ]
      },
      {
        title: '¿Por qué se categoriza así?',
        kind: 'rule',
        text: 'La categoría y el escenario no se inventan: resumen la condición esperada según la señal observada. La confianza indica qué tan segura es la lectura (por ejemplo, si varios observadores coinciden o si la señal fue muy clara). Por eso el formulario pide cadena biocultural + período + escenarios/confianza + observadores.'
      },
      {
        title: 'Relación con bioindicadores',
        kind: 'rule',
        text: 'El registro de campo y la evidencia fotográfica del indicador se cargan en la sección Bioindicadores. El pronóstico de largo plazo toma esa lectura para construir el escenario.'
      }
    ],
    accent: '#4D7C0F',
    stepKey: 'estacional',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Cómo usar la pantalla (paso a paso)',
    lead: 'El flujo es corto: eliges la tarjeta correcta y completas el modal.',
    blocks: [
      {
        title: 'Pasos',
        items: [
          '1) Lee el título, la descripción y los «campos» listados en cada tarjeta.',
          '2) Define la temporalidad (horas / días-semanas / meses-temporada).',
          '3) Haz clic en «Llenar formulario» de la tarjeta que corresponda.',
          '4) Completa el modal que se abre y guarda el registro.',
          '5) Verifica el resultado en Pronóstico > Avisos, Temporales o Estacionales (según el tipo).'
        ]
      },
      {
        title: 'Ejemplo de elección rápida',
        kind: 'example',
        items: [
          '«Habrá granizada esta tarde en la comunidad» → Aviso (horas, vigencia 6–24 h).',
          '«Se esperan lluvias durante las próximas 2 semanas» → Pronóstico de corto plazo (días a semanas).',
          '«La temporada de siembra vendrá con lluvias normales a abundantes» → Pronóstico de largo plazo (meses/temporada).'
        ]
      }
    ],
    accent: '#0F766E',
    stepKey: 'uso',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Errores comunes y recomendaciones',
    lead: 'Estas recomendaciones evitan registros mal clasificados.',
    blocks: [
      {
        title: 'Errores comunes',
        kind: 'rule',
        items: [
          'Registrar como aviso algo que durará más de 72 horas (debe ser corto o largo plazo).',
          'Registrar como largo plazo una alerta inmediata de horas (debe ser aviso).',
          'No indicar comunidad/municipio o dejar el mensaje/texto del observador poco claro.',
          'Olvidar que el aviso tiene vigencia máxima de 72 horas.'
        ]
      },
      {
        title: 'Recomendaciones',
        items: [
          'Escribe mensajes claros y concretos (qué se espera, dónde y en qué plazo).',
          'Si el pronóstico se basa en un indicador natural, asegúrate de que el indicador tenga ficha y, si es posible, foto en Bioindicadores.',
          'Después de guardar, revisa la lista correspondiente para confirmar que el registro se creó correctamente.'
        ]
      }
    ],
    hint: 'La nota al pie de la pantalla resume la regla: Aviso (horas, máx. 72 h) · Corto plazo (días a semanas) · Largo plazo (meses o temporada).',
    accent: '#0F766E',
    stepKey: 'tips',
    isStepStart: true,
    end: true
  }
]

export const manualSinbAvisosPages: ManualPagina[] = [
  {
    kicker: 'Manual SIN-B',
    title: 'Avisos (hasta 3 días)',
    lead: 'Esta pantalla muestra las alertas inmediatas por comunidad. Un aviso se emite en horas y vence como máximo a los 3 días (72 horas). La ventana se organiza en 3 pestañas para que sea fácil de usar.',
    blocks: [
      {
        title: '¿Qué es un aviso?',
        items: [
          'Es una alerta temprana de corto alcance temporal (1 a 72 horas).',
          'Está asociado a una comunidad y municipio, con un mensaje y una categoría de pronóstico.',
          'Tiene estado según su vigencia: Activo mientras no vence; Vencido cuando ya pasó su tiempo.'
        ]
      },
      {
        title: 'La ventana tiene 3 pestañas (misma información, distinta forma)',
        items: [
          'Mapa: para ubicar rápido dónde hay avisos (vista geográfica).',
          'Tabla de datos: para leer el detalle completo fila por fila.',
          'Gráficos: para ver totales y comparaciones visuales.',
          'Puedes cambiar de pestaña cuando quieras; los filtros de Estado y Tiempo se mantienen para la consulta.'
        ]
      }
    ],
    hint: 'El aviso sirve para comunicar algo urgente; no reemplaza a un pronóstico de días/semanas o de temporada.',
    accent: '#EA580C',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Cómo usar las 3 pestañas',
    lead: 'Elige la pestaña según lo que necesites: ubicar, revisar detalle o analizar.',
    blocks: [
      {
        title: 'Pestaña Mapa',
        items: [
          'Muestra mapa nacional con coropleta por municipio y marcadores por comunidad.',
          'Sobre el mapa verás los controles de Estado y Tiempo.',
          'Ejemplo: si eliges Estado «Activos» + Tiempo «Últimos 7 días», el mapa mostrará solo avisos activos emitidos en esos 7 días.',
          'Al hacer clic en un marcador/lugar, se puede ver la información del aviso en el mapa.'
        ]
      },
      {
        title: 'Leyenda del mapa (rangos y colores)',
        items: [
          'La coropleta colorea municipios por cantidad de avisos. Rangos (igual en Avisos/Temporales/Estacionales):',
          '1–10: #FFFFB2 (amarillo pálido).',
          '11–20: #FED976.',
          '21–30: #FD8D3C.',
          '31–40: #F03B20.',
          '41–50: #BD0026.',
          'Más de 50: #800026 (burdeos oscuro).',
          'Sin datos / 0: #E5E7EB (gris).',
          'Los marcadores circulares de comunidad usan un color índigo distinto (#4F46E5) para no confundirse con la coropleta.'
        ]
      },
      {
        title: 'Pestaña Tabla de datos',
        items: [
          'Muestra el listado con paginación, búsqueda y filtros geográficos.',
          'Úsala cuando quieras leer el mensaje completo, la vigencia y el estado.',
          'Ejemplo: buscar «granizo» mostrará los avisos cuyo texto/registro coincida con esa palabra; el resultado esperado es una lista filtrada (o “sin resultados” si no hay coincidencias).'
        ]
      },
      {
        title: 'Pestaña Gráficos',
        items: [
          'Muestra tarjetas KPI (p. ej. comunidades y vigencia promedio) y gráficos.',
          'Gráficos incluidos: avisos emitidos por día, avisos por categoría, vigencia (horas), top 10 municipios y avisos por departamento.',
          'Ejemplo: si filtras por Estado «Vencidos», los gráficos resumirán solo avisos vencidos del período elegido.'
        ]
      },
      {
        title: 'Cómo interpretar los gráficos (ejemplos)',
        items: [
          'Avisos emitidos por día (línea/serie): muestra tendencia. Ejemplo: picos en ciertos días = más avisos emitidos; sirve para ver momentos de mayor actividad.',
          'Avisos por categoría: compara qué tipo de aviso predomina. Ejemplo: si una categoría domina, indica la amenaza más frecuente en el filtro actual.',
          'Vigencia (horas): muestra cómo se distribuyen las horas de vigencia. Ejemplo: concentración en 24 h o 72 h indica avisos de vigencia media o máxima.',
          'Top 10 municipios: identifica dónde se concentran más avisos. Ejemplo: el primer municipio es el que más avisos tiene según filtros.',
          'Avisos por departamento: comparación territorial amplia. Ejemplo: permite ver qué departamento concentra más avisos en el período.',
          'KPIs: “Comunidades” = cuántas comunidades distintas tienen avisos; “Vigencia promedio” = promedio de horas de vigencia (si no hay datos aparece “—”).'
        ]
      }
    ],
    accent: '#EA580C',
    stepKey: 'tabs',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Filtros: qué significa cada uno y ejemplos',
    lead: 'Los filtros acotan la consulta. Estado y Tiempo aplican a todas las pestañas; en la tabla además hay filtros geográficos y búsqueda.',
    blocks: [
      {
        title: 'Estado (común a Mapa, Tabla y Gráficos)',
        items: [
          'Activos: avisos que todavía están dentro de su vigencia (1 a 72 h). Ejemplo: un aviso emitido hace 2 horas con vigencia 24 h aparecerá aquí.',
          'Vencidos: avisos cuya vigencia ya terminó. Ejemplo: un aviso emitido hace 5 días ya no estará activo.',
          'Todas: muestra activos y vencidos juntos (útil para revisar historial).'
        ]
      },
      {
        title: 'Tiempo (por fecha de emisión)',
        items: [
          'Filtra según cuándo se emitió el aviso (ventana de tiempo).',
          'Ejemplo: elegir «Últimos 7 días» mostrará avisos emitidos en esa ventana; si eliges un rango más amplio verás más resultados.',
          'Si no ves datos, prueba ampliando el tiempo.'
        ]
      },
      {
        title: 'Filtros geográficos y búsqueda (pestaña Tabla)',
        items: [
          'Geografía (departamento/provincia/municipio/comunidad, según disponibilidad): limita la lista al territorio elegido. Ejemplo: municipio = Quime mostrará solo avisos de ese municipio.',
          'Búsqueda por texto: escribe una palabra del mensaje o dato. Ejemplo: «helada» o «granizo»; el resultado esperado es la lista de avisos que coinciden.',
          'Combinación: Estado «Activos» + municipio + búsqueda «lluvia» = avisos activos de ese municipio que mencionen lluvia.'
        ]
      }
    ],
    accent: '#EA580C',
    stepKey: 'filtros',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Columnas y resultados esperados',
    lead: 'Así se lee la tabla y qué esperar cuando aplicas filtros.',
    blocks: [
      {
        title: 'Columnas de la tabla',
        items: [
          'Emisión (fecha/hora).',
          'Comunidad y código de comunidad.',
          'Municipio y código INE.',
          'Categoría.',
          'Mensaje.',
          'Vigencia (h).',
          'Estado y acciones.'
        ]
      },
      {
        title: 'Qué esperar (ejemplos)',
        kind: 'example',
        items: [
          'Filtro Estado=Activos, Tiempo=Últimos 7 días: verás avisos recientes que aún no vencen; la columna Estado mostrará activo.',
          'Filtro Estado=Vencidos: verás avisos históricos; útil para reportes o seguimiento.',
          'Búsqueda “granizo” + municipio seleccionado: verás solo coincidencias dentro de ese municipio (o vacío si no hay).',
          'Si un filtro no devuelve resultados, no es error: significa que no hay avisos que cumplan esa combinación.'
        ]
      }
    ],
    hint: 'La vigencia máxima de un aviso es de 72 horas (3 días).',
    accent: '#EA580C',
    stepKey: 'tips',
    isStepStart: true,
    end: true
  }
]

export const manualSinbTemporalesPages: ManualPagina[] = [
  {
    kicker: 'Manual SIN-B',
    title: 'Pronóstico de corto plazo',
    lead: 'Muestra pronósticos temporales que cubren días a semanas. La ventana se organiza en 3 pestañas (Mapa, Tabla de datos y Gráficos) para consultar de forma intuitiva.',
    blocks: [
      {
        title: '¿Qué es un pronóstico de corto plazo?',
        items: [
          'Es un pronóstico con horizonte de días a semanas (no horas, no meses).',
          'Se registra con texto del observador, categoría, vigencia desde/hasta y confianza (opcional).',
          'Puede revisarse por ubicación, categoría, estado y período.'
        ]
      },
      {
        title: 'La ventana tiene 3 pestañas',
        items: [
          'Mapa: ubicación de pronósticos por municipio/comunidad.',
          'Tabla de datos: detalle completo y filtros.',
          'Gráficos: KPIs y comparaciones visuales.',
          'Cambia de pestaña según lo que necesites; la consulta se adapta con los filtros.'
        ]
      }
    ],
    hint: 'Úsalo para seguir pronósticos de vigencia intermedia (días a semanas).',
    accent: '#2563EB',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Cómo usar las 3 pestañas',
    lead: 'Cada pestaña responde a una pregunta distinta.',
    blocks: [
      {
        title: 'Pestaña Mapa',
        items: [
          'Mapa nacional con coropleta por municipio y marcadores por comunidad.',
          'Controles sobre el mapa: categoría, estado y tiempo.',
          'Ejemplo: categoría «LLUVIA» + estado «Todos» + tiempo «Último mes» mostrará dónde se reportaron pronósticos de lluvia en ese período.',
          'Resultado esperado: se resaltan municipios/comunidades con registros que cumplen los filtros.'
        ]
      },
      {
        title: 'Leyenda del mapa (rangos y colores)',
        items: [
          'Coropleta por cantidad de pronósticos por municipio (misma escala que Avisos):',
          '1–10: #FFFFB2 · 11–20: #FED976 · 21–30: #FD8D3C · 31–40: #F03B20 · 41–50: #BD0026 · Más de 50: #800026.',
          'Sin datos / 0: #E5E7EB (gris).',
          'Marcadores de comunidad: índigo #4F46E5 (se distinguen de la coropleta).'
        ]
      },
      {
        title: 'Pestaña Tabla de datos',
        items: [
          'Listado detallado con filtros geográficos y de contenido.',
          'Botón «Limpiar» reinicia todos los filtros (geográficos y de contenido).',
          'Ejemplo: filtrar por municipio y categoría para ver solo los pronósticos de esa zona y tipo.'
        ]
      },
      {
        title: 'Pestaña Gráficos',
        items: [
          'Tarjetas KPI (totales, comunidades, municipios y confianza promedio, entre otros).',
          'Gráficos: emisiones por día, pronósticos por categoría, estado del pronóstico, confianza informada, top 10 municipios y pronósticos por departamento.',
          'Ejemplo: si seleccionas una categoría específica, verás cómo se distribuyen sus registros en el tiempo y por territorio.'
        ]
      },
      {
        title: 'Cómo interpretar los gráficos (ejemplos)',
        items: [
          'Emisiones por día: tendencia temporal. Ejemplo: picos = días con más pronósticos emitidos.',
          'Pronósticos por categoría: qué tipo de pronóstico predomina. Ejemplo: una categoría alta indica mayor frecuencia en el filtro actual.',
          'Estado del pronóstico: distribución por estado. Ejemplo: permite ver cuántos están en cada estado.',
          'Confianza informada: nivel de certeza reportado. Ejemplo: más registros en “Alta” indican mayor seguridad reportada.',
          'Top 10 municipios / por departamento: dónde se concentran los pronósticos. Útil para priorizar territorios.'
        ]
      }
    ],
    accent: '#2563EB',
    stepKey: 'tabs',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Filtros: qué esperar (con ejemplos)',
    lead: 'Usa filtros para acotar la consulta. Si no hay coincidencias, la tabla/gráfico quedará vacío (no es un error).',
    blocks: [
      {
        title: 'Filtros de contenido',
        items: [
          'Categoría: «Todas» o una categoría específica. Ejemplo: elegir una categoría mostrará solo pronósticos de ese tipo.',
          'Estado: «Todos» o un estado específico. Ejemplo: filtrar por estado ayuda a ver solo registros en ese estado.',
          'Emisión desde: fecha mínima de emisión. Ejemplo: desde 01/12/2026 mostrará pronósticos emitidos desde esa fecha en adelante (según el tiempo elegido).',
          'Tiempo: ventana por fecha de emisión. Ejemplo: «Últimos 30 días» limita al último mes.'
        ]
      },
      {
        title: 'Filtros geográficos (Tabla)',
        items: [
          'Departamento/provincia/municipio/comunidad: limita el territorio.',
          'Ejemplo: departamento = La Paz, municipio = Quime → la tabla mostrará solo pronósticos de ese municipio.',
          'Puedes combinar geografía + categoría + estado para una consulta precisa.'
        ]
      },
      {
        title: 'Qué datos esperar en la tabla',
        items: [
          'Código, emisión, inicio y fin.',
          'Comunidad, código de comunidad, municipio y código INE.',
          'Categoría, valor esperado y confianza.',
          'Estado y observadores.',
          'Identificadores/auditoría (ID, ID PT, ID municipio, ID categoría, creado en) y acciones.'
        ]
      }
    ],
    accent: '#2563EB',
    stepKey: 'datos',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Ejemplos rápidos y consejos',
    lead: 'Ejemplos de interacción para interpretar los resultados.',
    blocks: [
      {
        title: 'Ejemplos',
        kind: 'example',
        items: [
          '«Quiero ver pronósticos recientes de mi municipio»: selecciona municipio + Tiempo «Últimos 7/30 días». Esperado: lista solo de ese municipio en ese período.',
          '«Quiero comparar categorías»: ve a Gráficos y revisa “Pronósticos por categoría”. Esperado: barras/segmentos por categoría con conteos.',
          '«No encuentro un registro»: pulsa «Limpiar», pon Estado/Categoría en «Todos» y amplía el Tiempo. Esperado: vuelve a cargar el listado completo según tu alcance.'
        ]
      },
      {
        title: 'Consejos',
        kind: 'rule',
        items: [
          'Revisa valor esperado junto con confianza para interpretar mejor el pronóstico.',
          'Usa mapa para ubicación y tabla para detalle.',
          'Si el fenómeno es de meses/temporada, usa Largo plazo (estacionales).'
        ]
      }
    ],
    hint: 'El subtítulo de la página recuerda el horizonte: días a semanas.',
    accent: '#2563EB',
    stepKey: 'tips',
    isStepStart: true,
    end: true
  }
]

export const manualSinbEstacionalesPages: ManualPagina[] = [
  {
    kicker: 'Manual SIN-B',
    title: 'Pronóstico de largo plazo',
    lead: 'Muestra pronósticos de meses o temporadas (estacionales). Se basan en la lectura de indicadores naturales e incluyen escenarios, confianza y observadores. La ventana usa 3 pestañas para consulta intuitiva.',
    blocks: [
      {
        title: '¿Qué es un pronóstico estacional?',
        items: [
          'Es un pronóstico de horizonte largo: meses o temporada completa.',
          'Relaciona la observación biocultural (grupo/indicador/característica/comportamiento) con escenarios de pronóstico.',
          'Incluye categorías, escenarios, nivel de confianza y observadores.'
        ]
      },
      {
        title: 'Lógica del bioindicador (por qué se categoriza así)',
        items: [
          '1) Observación: la comunidad observa un indicador natural (planta, animal, insecto, astro u otro signo).',
          '2) Lectura: se registra la característica y el comportamiento observado (qué se vio y cómo).',
          '3) Significado local: ese comportamiento se interpreta como señal de una condición esperada (por ejemplo lluvia, sequía, helada o buen año).',
          '4) Pronóstico: la señal se traduce a categoría + escenario + confianza (ALTA/MEDIA/BAJA) para un período de meses/temporada, con el respaldo de observadores.'
        ]
      },
      {
        title: 'Las 3 pestañas',
        items: [
          'Mapa: distribución territorial y filtro por indicador natural (con fotos de referencia).',
          'Tabla de datos: detalle completo de observación y pronóstico.',
          'Gráficos: comparación visual por categoría, confianza, territorio e indicadores.'
        ]
      }
    ],
    hint: 'Este módulo conecta el conocimiento biocultural (bioindicadores) con el pronóstico de temporada.',
    accent: '#7C3AED',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Cómo usar las 3 pestañas',
    lead: 'Cambia de pestaña según lo que necesites consultar.',
    blocks: [
      {
        title: 'Pestaña Mapa',
        items: [
          'Coropleta por municipio y marcadores por comunidad.',
          'Controles sobre el mapa: categoría, estado, indicador natural y tiempo.',
          'Ejemplo: seleccionar un indicador natural mostrará solo pronósticos ligados a ese indicador y, si hay, una tira de fotos de referencia.',
          'Resultado esperado: el mapa se enfoca en los registros que coinciden; si no hay, queda sin marcadores/capas resaltadas.'
        ]
      },
      {
        title: 'Leyenda del mapa (rangos y colores)',
        items: [
          'Coropleta por cantidad de pronósticos por municipio (misma escala):',
          '1–10: #FFFFB2 · 11–20: #FED976 · 21–30: #FD8D3C · 31–40: #F03B20 · 41–50: #BD0026 · Más de 50: #800026.',
          'Sin datos / 0: #E5E7EB (gris).',
          'Marcadores de comunidad: índigo #4F46E5. El color por categoría se usa en el detalle/popup (paleta de categorías).'
        ]
      },
      {
        title: 'Pestaña Tabla de datos',
        items: [
          'Detalle completo con filtros geográficos y de contenido; «Limpiar» reinicia todo.',
          'Ejemplo: categoría + rango de emisión (desde/hasta) + municipio = tabla filtrada con esos criterios.',
          'Útil para revisar texto del observador, escenario, confianza y observadores.'
        ]
      },
      {
        title: 'Pestaña Gráficos',
        items: [
          'Gráficos: confianza de los escenarios, pronósticos por categoría, top 10 municipios, pronósticos por departamento e indicadores naturales reportados.',
          'Ejemplo: al filtrar por departamento o período, los gráficos muestran la distribución resultante de ese filtro.'
        ]
      },
      {
        title: 'Cómo interpretar los gráficos (ejemplos)',
        items: [
          'Confianza de los escenarios: muestra cuántos escenarios están en ALTA/MEDIA/BAJA. Ejemplo: predominio de “Alta” indica mayor certeza reportada.',
          'Pronósticos por categoría: qué categorías se reportan más (ej. lluvia/sequía/helada según catálogo).',
          'Top 10 municipios / por departamento: concentración territorial de pronósticos estacionales.',
          'Indicadores naturales reportados: qué indicadores sustentan más pronósticos. Ejemplo: un indicador frecuente es una señal muy usada en la zona/filtro.'
        ]
      }
    ],
    accent: '#7C3AED',
    stepKey: 'tabs',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Filtros: qué esperar (con ejemplos)',
    lead: 'Los filtros combinan territorio, tiempo y cadena biocultural.',
    blocks: [
      {
        title: 'Filtros principales',
        items: [
          'Categoría de pronóstico: limita el tipo de pronóstico. Ejemplo: seleccionar una categoría mostrará solo sus escenarios/registros.',
          'Estado: filtra por estado del pronóstico.',
          'Indicador natural (mapa): filtra por el bioindicador observado. Ejemplo: al elegir un indicador verás sus pronósticos y sus fotos de referencia.',
          'Emisión desde / hasta: rango de fechas de emisión. Ejemplo: desde 01/09/2026 hasta 31/12/2026 mostrará pronósticos emitidos en ese rango.',
          'Tiempo: ventana rápida por emisión (complementa el análisis).'
        ]
      },
      {
        title: 'Filtros geográficos (Tabla)',
        items: [
          'Departamento/provincia/municipio/comunidad según tu alcance.',
          'Ejemplo: municipio + indicador natural = solo pronósticos de ese indicador en ese municipio.',
          '«Limpiar» quita filtros geográficos y de contenido.'
        ]
      }
    ],
    accent: '#7C3AED',
    stepKey: 'filtros',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Datos de la tabla y ejemplo práctico',
    lead: 'La tabla reúne la observación biocultural y el pronóstico en una sola fila.',
    blocks: [
      {
        title: 'Qué columnas verás',
        items: [
          'Identificación/ubicación: código, emisión, inicio, fin, estado, tipo de registro, comunidad/municipio/códigos, coordenadas y notas.',
          'Lectura biocultural: grupo, indicador, característica, comportamiento y texto del observador.',
          'Pronóstico: categorías, escenarios, confianza, método de validación, regla pronóstica, fuente, recomendaciones y observadores.'
        ]
      },
      {
        title: 'Ejemplo práctico',
        kind: 'example',
        items: [
          'Observación: indicador natural con comportamiento inusual asociado a sequía.',
          'Registro esperado en tabla: cadena biocultural completa + texto del observador + período (inicio/fin) + escenario «Lluvias escasas» + confianza MEDIA/ALTA + observadores.',
          'Al filtrar por ese indicador en el mapa: se muestran solo los registros de ese indicador y su tira de fotos (si existen).'
        ]
      }
    ],
    hint: 'Desplázate horizontalmente en la tabla: tiene muchas columnas porque reúne observación y pronóstico.',
    accent: '#7C3AED',
    stepKey: 'datos',
    isStepStart: true,
    end: true
  }
]

export const manualSinbIndicadoresPages: ManualPagina[] = [
  {
    kicker: 'Manual SIN-B',
    title: 'Fichas técnicas de indicadores',
    lead: 'Esta pantalla muestra el catálogo de seres vivos que la comunidad observa como indicadores naturales. Cada indicador se presenta como una ficha técnica resumida.',
    blocks: [
      {
        title: '¿Qué es un indicador natural?',
        items: [
          'Es un ser vivo (u elemento natural observado por la comunidad) cuyo comportamiento se usa como señal para leer el clima/tiempo/temporada.',
          'En el SIN-B se organiza dentro de la cadena biocultural (grupo, indicador, característica, comportamiento, significado).'
        ]
      },
      {
        title: '¿Cómo se usa para pronosticar? (lógica)',
        items: [
          'Se observa el indicador en su entorno (qué hizo, cuándo y dónde).',
          'Se interpreta el comportamiento como señal (significado local) según el conocimiento de la comunidad.',
          'Esa señal se convierte en pronóstico: categoría + escenario + confianza + período (sobre todo en pronóstico de largo plazo).',
          'Ejemplo ilustrativo: si un indicador muestra un comportamiento que la comunidad asocia a sequía, se registra ese comportamiento y se define un escenario de lluvia escasa con la confianza correspondiente.'
        ]
      },
      {
        title: 'Qué muestra esta pantalla',
        items: [
          'Píldoras por grupo biocultural con conteo de indicadores.',
          'Buscador y filtro por estado (Activo/Inactivo).',
          'Fichas con la información principal de cada indicador.'
        ]
      }
    ],
    hint: 'La edición de la descripción y datos del indicador se hace en Catálogos > Indicador natural.',
    accent: '#15803D',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Filtros y búsqueda',
    lead: 'Los filtros permiten ubicar rápido un indicador dentro del catálogo.',
    blocks: [
      {
        title: 'Filtros disponibles',
        items: [
          'Grupo biocultural (píldoras): «Todos» o un grupo específico; cada píldora muestra cuántos indicadores tiene.',
          'Búsqueda por texto: código, nombre científico o nombre común.',
          'Estado: todos, Activo o Inactivo.'
        ]
      },
      {
        title: 'Cómo combinar filtros',
        kind: 'rule',
        items: [
          'Puedes combinar grupo + búsqueda + estado para afinar el resultado.',
          'El contador muestra cuántos indicadores se están viendo sobre el total.',
          'Si no aparece un indicador, prueba con «Todos» y estado «todos».'
        ]
      }
    ],
    accent: '#15803D',
    stepKey: 'filtros',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Cómo leer una ficha',
    lead: 'Cada tarjeta resume la información clave del indicador.',
    blocks: [
      {
        title: 'Contenido de la ficha',
        items: [
          'Encabezado: ícono, código (o S/C si no tiene), grupo y estado.',
          'Nombre científico y nombre común (si está registrado).',
          'Descripción (o «Sin descripción registrada.» si falta).',
          'Conteos: número de características y número de relaciones asociadas.'
        ]
      },
      {
        title: 'Acciones relacionadas',
        items: [
          '«Editar en Catálogos > Indicador natural»: enlace para ir a la gestión del catálogo.',
          'Desde el ecosistema SIN-B, el indicador también se usa en pronósticos estacionales y en la galería de fotos.'
        ]
      }
    ],
    accent: '#15803D',
    stepKey: 'ficha',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Consejos útiles',
    lead: 'Recomendaciones para mantener y consultar el catálogo.',
    blocks: [
      {
        title: 'Buenas prácticas',
        kind: 'rule',
        items: [
          'Verifica que el indicador tenga nombre científico/común y descripción: facilita su identificación en campo.',
          'Si un indicador no debe usarse, revisa su estado (Activo/Inactivo) en lugar de confundirlo con una falta de datos.',
          'Usa la galería para comprobar si el indicador ya cuenta con evidencia fotográfica.'
        ]
      }
    ],
    hint: 'Un catálogo bien mantenido mejora la calidad de los pronósticos de largo plazo.',
    accent: '#15803D',
    stepKey: 'tips',
    isStepStart: true,
    end: true
  }
]

export const manualSinbGaleriaPages: ManualPagina[] = [
  {
    kicker: 'Manual SIN-B',
    title: 'Galería de fotos',
    lead: 'La galería muestra las fotografías documentadas de los indicadores naturales. Es la evidencia visual que apoya la identificación y el registro biocultural.',
    blocks: [
      {
        title: '¿Qué es esta galería?',
        items: [
          'Es una colección de fotos asociadas a indicadores naturales.',
          'Cada foto puede incluir descripción, fecha, formato y la persona que la subió.',
          'Se muestra según tu alcance territorial (nacional/departamental/municipal, indicado en pantalla).'
        ]
      },
      {
        title: 'Qué muestra la pantalla',
        items: [
          'Contador de fotos y estado de carga (progreso al consultar indicadores).',
          'Filtros de búsqueda, grupo e indicador.',
          'Grilla tipo mosaico (masonry) que se adapta a fotos horizontales y verticales.'
        ]
      }
    ],
    hint: 'La galería ayuda a reconocer visualmente el indicador antes de usarlo en un pronóstico.',
    accent: '#0891B2',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Filtros y búsqueda',
    lead: 'Puedes acotar la galería para encontrar fotos de un indicador o grupo específico.',
    blocks: [
      {
        title: 'Filtros disponibles',
        items: [
          'Búsqueda por texto: indicador, descripción, persona o grupo.',
          'Grupo: filtra por grupo biocultural.',
          'Indicador: filtra por un indicador natural específico.',
          '«Limpiar»: quita todos los filtros.'
        ]
      },
      {
        title: 'Comportamiento',
        kind: 'rule',
        items: [
          'Los filtros se pueden combinar (por ejemplo, grupo + búsqueda).',
          'El contador indica cuántas fotos cumplen los filtros actuales.',
          'Si no hay resultados, verás un mensaje de «Sin fotos para los filtros» con opción para limpiar.'
        ]
      }
    ],
    accent: '#0891B2',
    stepKey: 'filtros',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Ver una foto (visor)',
    lead: 'La galería incluye un visor a pantalla completa para revisar el detalle.',
    blocks: [
      {
        title: 'En la grilla',
        items: [
          'Pasa el cursor (o enfoca) sobre una foto para ver su información: título, descripción, fecha, formato y quién la subió.',
          'Cada foto muestra una etiqueta con el grupo biocultural.'
        ]
      },
      {
        title: 'En el visor a pantalla completa',
        items: [
          'Haz clic en una foto para abrirla en grande.',
          'Navega con siguiente/anterior entre las fotos filtradas.',
          'Usa el zoom para ver detalles.',
          'Cierra el visor para volver a la grilla.'
        ]
      }
    ],
    accent: '#0891B2',
    stepKey: 'visor',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Consejos útiles',
    lead: 'Si no encuentras una foto, casi siempre es por los filtros o por el alcance.',
    blocks: [
      {
        title: 'Si no ves fotos',
        kind: 'rule',
        items: [
          'Limpia los filtros y prueba de nuevo.',
          'Cambia el grupo o el indicador seleccionado.',
          'Es posible que el indicador aún no tenga fotografías cargadas o que no haya fotos dentro de tu alcance.'
        ]
      },
      {
        title: 'Buenas prácticas',
        items: [
          'Usa la búsqueda por nombre del indicador para encontrar rápido su evidencia.',
          'Contrasta la foto con la ficha técnica del indicador (Bioindicadores > Indicadores).',
          'Las fotos con descripción y fecha clara son más útiles para validar la observación.'
        ]
      }
    ],
    hint: 'La evidencia fotográfica respalda la lectura del indicador usada en los pronósticos estacionales.',
    accent: '#0891B2',
    stepKey: 'tips',
    isStepStart: true,
    end: true
  }
]
export const manualSinbFichaIndicadorPages: ManualPagina[] = [
  {
    kicker: 'Manual SIN-B',
    title: '¿Qué es esta ficha?',
    lead: 'Esta pantalla muestra toda la información de un solo indicador natural (un ser vivo o señal de la naturaleza que la comunidad observa). Es como una “hoja de vida” del indicador.',
    blocks: [
      {
        title: '¿Para qué sirve?',
        items: [
          'Ver en un solo lugar los datos del indicador: nombre, código, grupo, estado y descripción.',
          'Ver cuántas fotos tiene, quiénes las subieron y cuándo se subió la última.',
          'Ver en un mapa dónde se ha reportado este indicador.',
          'Ver y subir fotos del indicador.'
        ]
      },
      {
        title: 'Si eres nuevo, empieza por aquí',
        kind: 'rule',
        items: [
          'Arriba verás el nombre del indicador y unas etiquetas (grupo y estado).',
          'Luego verás 4 tarjetas con números (resumen rápido).',
          'Más abajo está la ficha técnica (datos), el mapa y la galería de fotos.',
          'No hace falta entender todo de una vez: cada sección tiene un propósito simple.'
        ]
      }
    ],
    hint: 'Un indicador natural es una señal de la naturaleza que ayuda a anticipar el clima o la temporada.',
    accent: '#15803D',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Botones y acciones',
    lead: 'En la parte superior hay botones. Cada uno hace algo concreto.',
    blocks: [
      {
        title: 'Botones que puedes ver',
        items: [
          '«Manual»: abre esta guía.',
          '«Ver en galería»: te lleva a la galería general para ver fotos (incluyendo las de este indicador).',
          '«Editar en catálogos» (solo si tu rol tiene permiso): abre el catálogo para cambiar datos del indicador (nombre, descripción, etc.).',
          '«Subir foto» (en la sección Galería): permite agregar una foto nueva del indicador.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        items: [
          'Si quieres corregir el nombre o la descripción del indicador: pulsa «Editar en catálogos».',
          'Si solo quieres ver fotos: baja a la sección “Galería de fotos” o pulsa «Ver en galería».',
          'Si tomaste una foto nueva en campo: pulsa «Subir foto».'
        ]
      }
    ],
    accent: '#15803D',
    stepKey: 'acciones',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Las 4 tarjetas de resumen (KPIs)',
    lead: 'Son números rápidos para entender la actividad del indicador sin leer toda la página.',
    blocks: [
      {
        title: 'Qué significa cada tarjeta',
        items: [
          'Fotos en galería: cuántas fotos tiene este indicador. Ejemplo: “3” significa que hay 3 fotos cargadas.',
          'Personas que subieron: cuántas personas diferentes subieron fotos. Ejemplo: “2” significa que 2 usuarios distintos aportaron fotos.',
          'Última fecha de carga: cuándo se subió la foto más reciente. Ejemplo: “18/12/2026”. Si no hay fotos, puede mostrar “—”.',
          'Reportes que lo mencionan: en cuántos pronósticos/reportes aparece este indicador. Ejemplo: “5” significa que fue mencionado 5 veces.'
        ]
      },
      {
        title: 'Cómo usarlo',
        kind: 'rule',
        text: 'Si “Fotos en galería” es 0, este indicador aún no tiene evidencia fotográfica. Si “Reportes que lo mencionan” es alto, es un indicador usado con frecuencia.'
      }
    ],
    accent: '#15803D',
    stepKey: 'kpis',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Ficha técnica (datos del indicador)',
    lead: 'Aquí están los datos básicos del indicador. Es la información “de identificación”.',
    blocks: [
      {
        title: 'Campos que verás',
        items: [
          'Código: identificador corto del indicador (ej. AV-001). Si no tiene, puede aparecer S/C.',
          'Nombre científico: nombre en latín (se muestra en cursiva).',
          'Nombre común: cómo lo conoce la comunidad.',
          'Grupo biocultural: a qué grupo pertenece (aves, plantas, mamíferos, etc.).',
          'Estado: ACTIVO o INACTIVO (si se está usando o no).',
          'Identificador: código interno del sistema (sirve para soporte/técnico).',
          'Descripción: explicación del indicador. Si falta, verás “Sin descripción registrada”.'
        ]
      },
      {
        title: 'Consentimiento',
        items: [
          'Algunas fichas muestran “Requiere consentimiento” o “Sin consentimiento requerido”.',
          'Esto indica si para observar ese indicador se debe pedir autorización previa.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Ejemplo: Código AV-001, nombre científico “Turdus fuscater”, nombre común “Chiguanco”, grupo “Aves”, estado “ACTIVO”, descripción “Ave de plumaje negro…”'
      }
    ],
    accent: '#15803D',
    stepKey: 'tecnica',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Distribución geográfica (mapa)',
    lead: 'El mapa muestra dónde se ha reportado este indicador. No es un mapa de decoración: resume ubicaciones de reportes.',
    blocks: [
      {
        title: 'Qué muestra el mapa',
        items: [
          'Puntos o marcas de reportes que mencionan este indicador.',
          'La capa/leyenda indica “Reportes que mencionan el indicador”.',
          'Si el mapa está cargando, verás un mensaje de carga; si hay error, verás un mensaje de error.'
        ]
      },
      {
        title: 'Cómo leerlo (simple)',
        items: [
          'Si ves marcas en una zona, significa que ahí hay reportes relacionados con este indicador.',
          'Si no ves marcas, puede que aún no haya reportes con ubicación para este indicador.',
          'Puedes acercar/alejar el mapa para explorar.'
        ]
      }
    ],
    hint: 'La ubicación depende de los reportes/pronósticos que mencionan el indicador.',
    accent: '#15803D',
    stepKey: 'mapa',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Galería de fotos (evidencia)',
    lead: 'Aquí se ven las fotos del indicador. Las fotos ayudan a reconocerlo en campo.',
    blocks: [
      {
        title: 'Qué puedes hacer',
        items: [
          'Ver las fotos existentes (haz clic para abrir en grande).',
          'Leer la descripción de la foto y quién la subió.',
          'Subir una foto nueva con el botón «Subir foto» (si tienes permiso).'
        ]
      },
      {
        title: 'Al subir una foto',
        items: [
          'El sistema pide un archivo de imagen y datos básicos (como descripción).',
          'La foto se guarda asociada a este indicador.',
          'Si algo falta o el archivo no es válido, el sistema mostrará un mensaje.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Ejemplo: subes una foto tomada en la comunidad, escribes “Ave observada cerca del río al amanecer” y la guardas. La foto quedará en la galería del indicador.'
      }
    ],
    accent: '#15803D',
    stepKey: 'galeria',
    isStepStart: true
  },
  {
    kicker: 'Manual SIN-B',
    title: 'Problemas comunes',
    lead: 'Si algo no aparece, normalmente es por una de estas razones.',
    blocks: [
      {
        title: 'Qué puede pasar',
        kind: 'rule',
        items: [
          'No hay fotos: el indicador aún no tiene imágenes cargadas.',
          'No hay marcas en el mapa: no hay reportes con ubicación para este indicador (o no se cargaron).',
          'No ves “Editar/Subir”: tu rol no tiene permiso de escritura.',
          'Descripción vacía: falta completar la ficha en Catálogos.'
        ]
      },
      {
        title: 'Qué hacer',
        items: [
          'Revisa los KPIs para entender el estado general (fotos/reportes).',
          'Si tienes permiso, completa descripción y sube una foto clara.',
          'Usa «Volver al listado» para elegir otro indicador.'
        ]
      }
    ],
    hint: 'Mientras más completa esté la ficha (descripción + foto + reportes), más útil será para la comunidad.',
    accent: '#15803D',
    stepKey: 'tips',
    isStepStart: true,
    end: true
  }
]
