import type { ManualPagina } from '../types/manual'

/**
 * Manual tipo libro para el formulario EDAN (/sinagersat/edanlocal/nuevo).
 * Insumo base: Guia_EDAN_Estructurada_y_Optimizada.pdf (VIDECI/CONARADE).
 * Adaptado al EDAN ELECTRÓNICO (wizard web): mismos conceptos, con orientación de llenado por pantalla.
 *
 * NOTA: No incluir portada/contraportada aqu?. ManualExpediente agrega automáticamente:
 * tapa frontal (?ndice 0), contraportada interior blank (?ndice 1) y tapa trasera blank (?ltima).
 * El contenido de este arreglo NUNCA debe renderizarse en tapas.
 */
export const manualEdanLocalPages: ManualPagina[] = [
  {
    kicker: 'Manual EDAN',
    title: '¿Qué es el EDAN?',
    lead: 'El EDAN (Evaluación de Daños y Análisis de Necesidades) es el formulario oficial para registrar, de forma rápida y ordenada, los efectos de un evento adverso. La información se recolecta desde el lugar afectado.',
    blocks: [
      {
        title: 'Para qué sirve',
        items: [
          'Conocer la magnitud del daño y las necesidades inmediatas de la población.',
          'Respaldar acciones de respuesta del municipio y, si corresponde, la declaratoria de desastre/emergencia.',
          'Generar registro para la coordinación municipal, la verificación por la UGR y la articulación con el nivel departamental/central (SINAGER-SAT / VIDECI).'
        ]
      },
      {
        title: 'Importante (marco)',
        kind: 'rule',
        items: [
          'El EDAN tiene carácter de declaración jurada: la información debe ser verdadera y verificable (Ley N° 602, DS 2342).',
          'Se llena por cada evento adverso ocurrido (un evento = un formulario).',
          'Las casillas obligatorias deben completarse. Se recomienda encarecidamente adjuntar fotografías con coordenadas como evidencia.'
        ]
      }
    ],
    hint: 'Esta guía está adaptada al EDAN electrónico: indica qué llenar en cada pantalla del formulario.',
    accent: '#0D47A1',
    stepKey: 'intro',
    isStepStart: true
  },
  {
    kicker: 'Manual EDAN',
    title: 'Cómo usar el formulario electrónico',
    lead: 'El EDAN electrónico es un asistente por pasos. Guarda tu avance y envía solo cuando esté completo.',
    blocks: [
      {
        title: 'Navegación',
        items: [
          'Usa “Siguiente/Anterior” o la barra de pasos para moverte entre páginas.',
          '“Siguiente” se habilita cuando la página actual cumple lo mínimo requerido.',
          'Al reabrir un borrador, el sistema te lleva a la primera página incompleta. Si la UGR rechaza el formulario, podrás editarlo, corregir la información y enviarlo nuevamente.'
        ]
      },
      {
        title: 'Guardar borrador vs Enviar',
        items: [
          '“Guardar borrador”: guarda el avance (no envía). Puedes seguir editando.',
          '“Enviar”: solo si el formulario está completo; lo registra como Enviado a UGR (con confirmación). Luego la UGR realizará la verificación correspondiente.'
        ],
        kind: 'rule'
      },
      {
        title: 'Fotos y coordenadas (evidencia)',
        text: 'En los registros que lo permiten, adjunta fotografía con coordenadas del punto (recomendado encarecidamente). La foto se selecciona/toma en el ítem y se guarda al guardar el formulario (no antes). Puedes usar “Usar mi ubicación” o ingresar latitud/longitud.'
      }
    ],
    hint: 'Si no puedes avanzar, lee el mensaje de validación: indica exactamente qué falta. Si la UGR rechaza el formulario, podrás editarlo, corregir la información y enviarlo nuevamente.',
    accent: '#0D47A1',
    stepKey: 'uso',
    isStepStart: true
  },
  {
    kicker: 'Paso 1',
    title: 'Datos generales',
    lead: 'Identifica dónde y cuándo ocurrió el evento. Lo que marques aquí define qué secciones se mostrarán.',
    blocks: [
      {
        title: 'Qué llenar',
        items: [
          'Ubicación/organización territorial y nombre del lugar (comunidad/localidad/barrio).',
          'Evento extremo (el que causó mayor impacto). Si hubo varios, registra el principal.',
          'Fecha y hora de ocurrencia del evento (hora + AM/PM) y fecha de llenado.',
          'Responsable/contacto y categorías de afectación/necesidad (marcar al menos una).'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Evento: Inundación. Ocurrencia: 01/02/2026 10:00 AM. Lugar: Comunidad X, Municipio Y. Categorías marcadas: Población, Viviendas, Servicios básicos.'
      },
      {
        title: 'Clave',
        kind: 'rule',
        text: 'La fecha/hora del evento es distinta a la del llenado. Desmarcar una categoría elimina los datos de esa sección: revisa antes de desmarcar.'
      }
    ],
    accent: '#2563EB',
    stepKey: 'datos',
    isStepStart: true
  },
  {
    kicker: 'Paso 2',
    title: 'Población afectada y damnificada',
    lead: 'Cuantifica cuántas personas y familias fueron impactadas. Estos totales sirven para dimensionar la ayuda.',
    blocks: [
      {
        title: 'Definiciones (importantes)',
        items: [
          'Afectado: sufre daños/pérdidas indirectas (salud, bienes, medios de vida) pero puede recuperarse.',
          'Damnificado: sufre daños/pérdidas directas; su vivienda/medio de vida queda inhabitable o no puede recuperarse por sí mismo.'
        ]
      },
      {
        title: 'Qué llenar',
        items: [
          'N° Población total afectada (obligatorio).',
          'N° Total de familias afectadas (obligatorio; si no hay dato, puede estimarse: población / 5).',
          'N° Total de familias damnificadas (puede ser 0 si no aplica).'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Población afectada: 100. Familias afectadas: 20. Familias damnificadas: 5. (Respalda con listado nominal cuando sea posible).'
      }
    ],
    hint: 'Los totales de población se usan como referencia para validar datos de personas en otras secciones.',
    accent: '#2563EB',
    stepKey: 'poblacion',
    isStepStart: true
  },
  {
    kicker: 'Paso 3',
    title: 'Impacto en la población y primera respuesta',
    lead: 'Registra personas fallecidas, heridas o desaparecidas por grupo etario y las necesidades de primera respuesta.',
    blocks: [
      {
        title: 'Impacto por grupo etario',
        items: [
          'Marca el grupo afectado (niños 0-5, escolar 6-18, adulto 19-59, adulto mayor 60+).',
          'Ingresa N° de fallecidos, heridos y/o desaparecidos (al menos un dato numérico u observación para contar).',
          'Usa observaciones para detalles relevantes (ej. “adulto mayor con tratamiento especial”).'
        ]
      },
      {
        title: 'Necesidades de primera respuesta',
        items: [
          'Búsqueda: localizar personas vivas o recuperar cuerpos.',
          'Salvamento/Rescate: sacar personas de la zona de peligro.',
          'Evacuación: traslado seguro a un sitio seguro/preestablecido.',
          'Marca la(s) opción(es) que aplique o escribe una observación.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Adulto mayor: 5 heridos (tratamiento especial). Evacuación: “se estima aumento de caudal, 30 familias requieren evacuar”.'
      }
    ],
    accent: '#7C3AED',
    stepKey: 'impacto',
    isStepStart: true
  },
  {
    kicker: 'Paso 4',
    title: 'Salud',
    lead: 'Registra el daño en establecimientos de salud y las necesidades sanitarias.',
    blocks: [
      {
        title: 'Daños en servicio de salud (por establecimiento)',
        items: [
          'Nombre del establecimiento y nivel de atención (1er, 2do o 3er nivel).',
          'Marca daño parcial (reparable, puede funcionar) o total (inhabilitado).',
          'Registra personal afectado: médicos, enfermeras, otro personal (número).',
          'Adjunta fotografía con coordenadas del establecimiento (recomendado encarecidamente).'
        ]
      },
      {
        title: 'Necesidades en salud',
        text: 'Indica personas que requieren atención y observaciones (medicamentos críticos: insulina, antirretrovirales, vacunas; botiquines según evento: incendio/inundación/sequía).'
      },
      {
        title: 'Clave',
        kind: 'rule',
        text: 'Registra un registro por cada establecimiento afectado. Daño parcial = funciona con refacciones; daño total = no puede funcionar.'
      }
    ],
    accent: '#0F766E',
    stepKey: 'salud',
    isStepStart: true
  },
  {
    kicker: 'Paso 5',
    title: 'Infraestructura y servicios básicos',
    lead: 'Reporta daños en vías/obras públicas y la afectación de servicios esenciales para la comunidad.',
    blocks: [
      {
        title: 'Infraestructura (vías y pública)',
        items: [
          'Vías/puentes: tipo, nombre, si hay vía alterna, daño parcial/total, longitud afectada y observaciones (maquinaria necesaria, etc.).',
          'Infraestructura pública: oficinas, mercados, coliseos, plazas, etc., con daño parcial/total.',
          'Agrega una fila por cada elemento afectado; incluye fotografía con coordenadas.'
        ]
      },
      {
        title: 'Servicios básicos',
        items: [
          'Marca los servicios interrumpidos: agua potable, alcantarillado/drenaje, energía/alumbrado, gas, telecomunicaciones, residuos sólidos, otros.',
          'Describe el daño y el alcance (parcial por sector o total para toda la comunidad) en observaciones.',
          'Para “otro”, especifica el nombre del servicio.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Vía vecinal “A-B”: daño total, 2 km, sin vía alterna, requiere retroexcavadora. Agua potable: daño total, sin servicio en toda la comunidad.'
      }
    ],
    accent: '#B45309',
    stepKey: 'infra-servicios',
    isStepStart: true
  },
  {
    kicker: 'Paso 6',
    title: 'Educación y viviendas',
    lead: 'Evalúa el impacto en unidades educativas y en las viviendas de las familias.',
    blocks: [
      {
        title: 'Educación',
        items: [
          'Por unidad educativa: nombre, nivel, daño parcial/total.',
          'Registra alumnos afectados y si hubo suspensión de clases.',
          'Marca si se usa como albergue temporal (aunque no tenga daño estructural) y si hubo pérdida de equipamiento/mobiliario.',
          'Adjunta fotografía con coordenadas.'
        ]
      },
      {
        title: 'Viviendas',
        items: [
          'Registra cada vivienda afectada: daño PARCIAL (habitable con reparación) o TOTAL (inhabitable/destruida).',
          'Completa los datos de la vivienda (material, condiciones) y agrega fotografía con coordenadas.',
          'El sistema lleva el conteo de viviendas con daño parcial y total.'
        ]
      },
      {
        title: 'Clave',
        kind: 'rule',
        text: 'Vivienda parcial = recuperable; total = destruida/inhabitable. En observaciones puedes anotar material (adobe, ladrillo, madera) para valorar vulnerabilidad.'
      }
    ],
    accent: '#9333EA',
    stepKey: 'edu-vivienda',
    isStepStart: true
  },
  {
    kicker: 'Paso 7',
    title: 'Agropecuario (medios de vida)',
    lead: 'Registra pérdidas productivas: agricultura, ganado e infraestructura productiva.',
    blocks: [
      {
        title: 'Agricultura',
        items: [
          'Por cultivo: superficie afectada (ha) y superficie perdida (ha), con descripción del daño.',
          'Afectada = recuperable con manejo/insumos; perdida = pérdida total de cosecha.',
          'Incluye fotografía con coordenadas cuando aplique.'
        ]
      },
      {
        title: 'Pecuario',
        items: [
          'Por especie/raza: N° animales afectados y N° muertos, con descripción.',
          'Afectado = estrés sanitario/nutricional; muerto = mortandad directa por el evento.'
        ]
      },
      {
        title: 'Infraestructura productiva',
        text: 'Registra daños en bocatomas, canales de riego, atajados, establos, silos, cobertizos, galpones, etc. (parcial/total) con fotografía y coordenadas.'
      }
    ],
    accent: '#65A30D',
    stepKey: 'agro',
    isStepStart: true
  },
  {
    kicker: 'Paso 8',
    title: 'Protección y necesidades humanitarias',
    lead: 'Identifica grupos vulnerables y las necesidades inmediatas de asistencia humanitaria.',
    blocks: [
      {
        title: 'Impacto en protección',
        items: [
          'Registra grupos vulnerables: niñez/adolescencia, gestantes, adultos mayores, personas con discapacidad, enfermedades crónicas, otros.',
          'Indica cantidad de personas y necesidades específicas (apoyo psicosocial, reposición de documentos, protección en albergues).',
          'Considera enfoque de género y riesgos en albergues.'
        ]
      },
      {
        title: 'Necesidades humanitarias',
        items: [
          'Marca lo requerido y detalla en observaciones: alimentos, refugio/vivienda, ropa de cama, higiene, cocina, vestimenta, herramientas, almacenamiento de agua, baños/saneamiento.',
          'Sé específico (cantidad, tipo, urgencia) para facilitar la respuesta.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Alimentos: raciones para 20 familias (3 días). Refugio: 5 carpas + frazadas. Agua: tanques y pastillas potabilizadoras.'
      }
    ],
    accent: '#DC2626',
    stepKey: 'proteccion-nec',
    isStepStart: true
  },
  {
    kicker: 'Paso final',
    title: 'Responsable, resumen y envío',
    lead: 'Verifica la información y envía el formulario. El envío formaliza el reporte.',
    blocks: [
      {
        title: 'Responsable del formulario',
        items: [
          'Confirma nombre, cargo y contacto del responsable (datos del usuario).',
          'El responsable respalda que la información registrada es verdadera y fue recolectada en el lugar afectado.'
        ]
      },
      {
        title: 'Resumen y verificación',
        items: [
          'Revisa el resumen: secciones completas y pendientes.',
          'Vuelve a la sección pendiente si falta algo; corrige antes de enviar.'
        ]
      },
      {
        title: 'Envío y verificación UGR',
        kind: 'rule',
        text: 'Al enviar, el formulario queda como Enviado a UGR y pasa a verificación por la UGR. Solo se habilita si está completo. Si la UGR rechaza el formulario, podrás volver a editarlo, corregir la información y enviarlo nuevamente. Guarda borrador si aún falta información.'
      }
    ],
    hint: 'Recomendación: registra datos reales del territorio, adjunta siempre fotografías con coordenadas y usa observaciones para aclarar casos especiales. La UGR verificará la información reportada.',
    accent: '#C81E45',
    stepKey: 'cierre',
    isStepStart: true,
    end: true
  },
  {
    kicker: 'Anexo',
    title: 'Términos clave (referencia rápida)',
    lead: 'Definiciones útiles para llenar el EDAN con criterio uniforme.',
    blocks: [
      {
        title: 'Términos',
        items: [
          'Emergencia: puede atenderse con recursos locales disponibles.',
          'Desastre: supera la capacidad local; requiere apoyo externo.',
          'Afectado: daño/pérdida indirecta. Damnificado: daño/pérdida directa, inhabitable/irrecuperable por sí mismo.',
          'Amenaza: posible ocurrencia de un evento (natural/antrópico). Vulnerabilidad: susceptibilidad a sufrir daño.',
          'Líneas vitales: servicios esenciales (agua, energía, comunicaciones, transporte).'
        ]
      },
      {
        title: 'Daño parcial vs total',
        text: 'Parcial: funciona o es recuperable con reparación/refacción. Total: destruido/inhabilitado (no cumple su función).'
      }
    ],
    accent: '#334155',
    stepKey: 'glosario',
    isStepStart: true
  }
]
