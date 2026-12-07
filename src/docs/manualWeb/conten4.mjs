// PARTE 4 — Hogar, Resumen municipal, SINB, OND, Repositorio Nacional, Configuración y mapa completo.
import { S, P, UL, OL, H, H3, T, EJ, NOTA, ADVERTENCIA } from './h.mjs'

export const parte4 = [
  S('28. Tu Hogar: la pantalla de bienvenida',
    P('Al iniciar sesión en SINAGER-SAT llegas a tu Hogar: un tablero personal según tu rol. Sirve como punto de partida: desde aquí decides a dónde ir y qué revisar primero.'),
    T(['Zona', 'Qué te da y qué puedes hacer'], [
      ['"Bienvenido, [tu nombre]"', 'Confirmación de quién eres y con qué rol entras. Si el nombre o el rol no son los tuyos, cierra sesión y avisa: estás entrando con la sesión equivocada.'],
      ['Reportes recientes', 'Tus últimos EDAN con estado: retoma un borrador o revisa un enviado con un clic.'],
      ['Distribución por estado', 'Gráfico de tus reportes por ciclo (borrador, enviado, aprobado…). Un vistazo para saber si algo está esperando.'],
      ['Accesos rápidos', 'Botones directos a lo que más usas según tu rol: Nuevo Reporte, Historial, Localidades, Mapa, Gráficos, Galería.'],
      ['Todos los reportes del sistema', 'Vista consolidada cuando tu rol lo permite. Botón de sincronizar para refrescar cifras.']
    ], [110, 'auto']),
    EJ('La responsable de comunidad entra, ve 3 borradores "recientes" y retoma justo donde lo dejó tras el corte de luz. La UGR municipal entra y usa el acceso rápido "Localidades": 4 tarjetas piden revisión.')
  ),

  S('29. RIDA: Resumen por municipio (la misma información, por tipo de evento)',
    P('Si necesitas ver TODA la actividad RIDA de un municipio sin abrir evento por evento, existe una pantalla de resumen municipal (llegas desde Eventos o desde el mapa/cuando abres un municipio). Es lectura rápida con saltos directos.'),
    T(['Elemento', 'Qué muestra o qué haces'], [
      ['Tarjetas de totales', 'RIDAs habilitados, comunidades empadronadas, familias, integrantes y necesidades acumuladas del municipio.']
      , ['Agrupación por tipo de evento', '"La misma información, por tipo de evento": bloques por evento (inundación, sequía…) con sus RIDA y cifras.']
      , ['Botón de PDF', 'Abre/crea el reporte PDF del evento (el formulario consolidado) sin salir del resumen.']
      , ['Abrir evento', 'Salta directo a la ficha de ese RIDA (capítulo 14).']
    ], [110, 'auto']),
    EJ('Para el informe trimestral, la UGR abre el resumen municipal: 4 RIDA activos (2 inundación, 1 sequía, 1 deslizamiento), 612 familias y 2.408 integrantes en total. Exporta el PDF de cada inundación desde ahí mismo.')
  ),

  S('30. SINB: Sistema de Información para las Necesidades Básicas',
    P('El SINB es la plataforma hermana dentro del mismo sitio: recoge la voz de la naturaleza para anticipar emergencias. Observadoras y observadores comunitarios reportan lo que ven (ríos, lluvias, cultivos, animales, plantas); el sistema lo organiza en pronósticos, avisos e indicadores. Entras desde la página de inicio con su propio botón de acceso (INAB/SINB) usando tus credenciales del programa.'),
    H('Registrar: reportar lo que observas'),
    UL([
      'La pantalla "¿Qué desea reportar?" te guía por tipos de reporte (agua, clima, suelo, flora/fauna, cultivos…).',
      'Eliges el tipo, describes la observación (comunidad, coordenadas si las tienes, qué viste y desde cuándo) y confirmas: tu aporte entra al sistema.',
      'Completa antes tu perfil (comunidad, actividad, experiencia): hace que tus reportes sean útiles para quien analiza.'
    ]),
    H('Pronósticos'),
    T(['Pantalla', 'Qué contiene y qué haces'], [
      ['Pronóstico (resumen)', 'Vista general con accesos a cada tipo de pronóstico; botón actualizar.'],
      ['Largo plazo (estacional)', 'Escenarios estacionales elaborados con la red. En "Detalle y edición": descripción esperada, observaciones de respaldo, confianza del escenario y observadores que lo sustentan; puedes agregar/quitar escenarios u observadores, guardar cambios y exportar el informe PDF.'],
      ['Corto plazo (temporales)', 'Pronósticos a pocos días; buscador por valor esperado, comunidad, municipio o código; detalle con edición y exportar PDF.'],
      ['Avisos (hasta 3 días)', 'Alertas de corto plazo: buscador por mensaje/comunidad/municipio, cambiar estado, eliminar según permiso, detalle del aviso.'],
      ['Pronóstico digital', 'Modelos numéricos: mapa nacional, consulta por coordenadas (ej. -17.78, -63.18), pestañas por variable y modal de riesgo por evento.']
    ], [110, 'auto']),
    H('Bioindicadores e indicadores naturales'),
    UL([
      'Fichas técnicas de indicadores: buscar por código, nombre científico o común, filtro por grupo; la ficha muestra umbrales y relación con el clima, y los reportes de observadores que lo mencionan ("Reportes del indicador").',
      'Galería de fotos: evidencias con buscador (indicador, descripción, persona, grupo), visor con zoom (acercar/alejar/restablecer) y navegación anterior/siguiente.',
      'Subir foto (con permiso): desde la ficha del indicador, con descripción obligatoria ("¿Qué muestra la foto?"); puedes editar o quitar descripciones.',
      'Red de observadores e índice: ranking por actividad y buscador por observador o rol.'
    ]),
    H('Catálogos del SINB'),
    P('"Catálogos de la cadena biocultural" y "Otros catálogos": listas que alimentan los formularios (recursos, actividades, grupos), con crear/editar/eliminar/buscar cuando tienes permiso.'),
    NOTA('Tu menú SINB puede mostrar: Pronóstico (resumen, corto plazo, largo plazo, digital, avisos), Registrar, Bioindicadores, Observadores, Catálogos/Configuración y Mi Perfil, según tu rol en el programa.'),
    EJ('Doña Faustina, observadora de Sapecho, nota peces turbios antes de lo normal: SINB → Registrar → tipo "agua" → describe y envía. En "Largo plazo", el escenario "año húmedo en la zona alta" muestra que 7 observadores, incluida ella, lo sustentan; el nivel de confianza aparece en la ficha del escenario.')
  ),

  S('31. OND: Observatorio Nacional de Datos',
    P('El OND (enlace "OND" desde la página de inicio) es el tablero nacional de gestión de riesgos: lee la misma información de EDAN, RIDA y almacenes, pero consolidada para análisis por territorio, evento o período. Es consulta y exportación: aquí no se aprueba nada.'),
    T(['Pestaña', 'Qué responde'], [
      ['Dashboard — Afectaciones y atenciones', 'Cifras nacionales de personas y familias afectadas y atenciones en curso.'],
      ['Registro EDAN', 'Listado de EDAN con buscador (código, municipio, departamento o evento).'],
      ['Situación nacional', 'Panorama general del período.'],
      ['Por departamento / Por municipio', 'Rankings y comparaciones territoriales.'],
      ['Por evento', 'Comparación por tipo de evento adverso.'],
      ['Declaratorias', 'Declaratorias de emergencia/desastre registradas.'],
      ['Atenciones', 'Intervenciones de ayuda en curso y cerradas.'],
      ['Proyección de riesgo', 'Vista prospectiva.'],
      ['Calidad de datos', 'Inconsistencias por motivo: qué registros necesitan corrección.']
    ], [130, 'auto']),
    P('Arriba cambias de pestaña; "Actualizar" recarga y "Excel completo" descarga el consolidado nacional en Excel.'),
    EJ('Antes de la reunión intermedia, el equipo departamental abre OND → "Por municipio": San Alberto reporta 272 afectados y la pestaña Calidad marca inconsistencias por "fotogramas sin coordenadas". Baja al municipio con esa observación concreta y verificable.')
  ),

  S('32. Repositorio Nacional de Documentos',
    P('El Repositorio Nacional (botón "REPOSITORIO NACIONAL" en la página de inicio, con su propio acceso de sesión) centraliza la prueba documental entre niveles: EDAN precedente y documentos de expediente de todo el país, con verificación de firma digital.'),
    T(['Elemento', 'Qué hace'], [
      ['Filtro por origen', 'Chips para ver documentos por origen; "Ver todos los orígenes (sin filtro)" y "Limpiar filtros".'],
      ['Vistas', '"Cambiar vista de la galería": agrupado (una fila por expediente con sus documentos en carrusel) o tabla plana; orden por columnas (Departamento, Provincia, Municipio, título) y paginación.'],
      ['Buscar por nombre de documento…', 'Localiza rápido entre miles de archivos.'],
      ['Ver / Firmas', 'Abre el PDF y la ficha de la firma digital (firmantes, validez, sello de tiempo).'],
      ['Descargar', 'Guarda el original.'],
      ['Subir documento (EDAN PRECEDENTE)', 'Alta del documento precedente exigido (con tus permisos): tipo, expediente y metadatos.'],
      ['Editar / Eliminar', 'Corrige metadatos o retira documentos (con confirmación), según rol y propiedad.'],
      ['Compartir', 'Marca el expediente para compartirlo entre niveles; el indicador muestra el alcance.']
    ], [110, 'auto']),
    ADVERTENCIA('Lo que aquí ves es prueba institucional: sube documentos completos, con el tipo correcto y firmados cuando corresponda. Un documento mal tipado o sin firmar genera observaciones en cadenas reales de ayuda.'),
    EJ('VIDECI nacional necesita el EDAN precedente de un municipio: lo busca por municipio en el Repositorio, abre "Ver firmas" (firma del Alcalde vigente con sello de tiempo) y marca el expediente como compartido para el nivel departamental.')
  ),

  S('33. Configuración (si tu usuario la tiene: orientación de uso)',
    P('Algunos usuarios ven el menú Configuración y herramientas de sincronización. Este capítulo es orientación: qué son y qué prudencia requieren. Si no las ves, es correcto: no forman parte de tu operación diaria.'),
    T(['Pantalla', 'Qué contiene (visión de usuario)'], [
      ['Catálogos', 'Listas maestras del sistema por grupo, con buscador, orden y paginación. Crear/Editar abre un modal con los campos; Eliminar pide confirmación. Cambiar un catálogo afecta formularios y reportes de toda la plataforma: hazlo coordinado.'],
      ['Usuarios', 'Alta con tres bloques (Datos de acceso —el usuario es el CI—, Datos Personales, Ubicación Geográfica), botón "Cambiar contraseña" y activar/desactivar con confirmación. Buscador, filtros, orden y exportar CSV. Un usuario desactivado no puede ingresar.'],
      ['Sincronización', 'Panel con secciones (Usuarios y Permisos, Catálogos del Sistema, Reportes Nacionales, EDAN Consolidado, Sincronización de Datos) y botón "Sincronizar todo".'],
      ['Plataforma de aprendizaje', 'Biblioteca de normas, Tipos de norma, Modo IA, Proveedores de IA y Métricas de uso: para quien administra el asistente normativo.']
    ], [95, 'auto']),
    ADVERTENCIA('No compartas accesos de configuración. Antes de cambiar un catálogo o un usuario, responde dos preguntas: qué pantallas usan ese dato y quién lo necesita saber. Si la acción es borrar, piénsalo dos veces: aquí los errores pesan más.'),
    NOTA('Los catálogos que alimentan tu operación (categorías de ayuda para las necesidades, unidades de medida, tipos de documento, zonas geográficas, tipos de albergue y parentesco) se administran aquí. Si el expediente te dice "No hay categorías de ayuda configuradas", la corrección es de esta pantalla, no tuya.')
  ),

  S('34. Anexo D — Mapa completo de la web (todas las pantallas visibles)',
    P('Tabla única de navegación: qué pantalla existe, cómo llegas y en qué capítulo de este manual se explica.'),
    H('Aplicación SINAGER-SAT'),
    T(['Pantalla', 'Cómo llegas', 'Cap.'], [
      ['Hogar / bienvenida', 'Al iniciar sesión', '28'],
      ['Nuevo Reporte EDAN (asistente)', 'Menú EDAN Localidad → Nuevo Reporte', '4'],
      ['Historial de EDAN', 'EDAN Localidad → Historial', '5'],
      ['Vista previa y envío del reporte', 'Desde Historial o resumen del asistente', '5'],
      ['Mapa de eventos EDAN', 'EDAN Localidad → Mapa', '6'],
      ['Gráficos y tablas EDAN', 'EDAN Localidad → Gráficos y tablas', '6'],
      ['Galería de evidencias', 'EDAN Localidad → Galería', '6'],
      ['Localidades: verificar/consolidar', 'EDAN Municipal → Revisar y consolidar', '7–8'],
      ['Vista previa del consolidado', 'Botón "Consolidar EDAN" → Vista previa EDAN', '8'],
      ['EDANs consolidados del municipio (lista)', 'EDAN Municipal → EDAN municipal', '9'],
      ['Detalle de EDAN consolidado', 'Clic sobre el registro', '9–10'],
      ['Documentos del municipio', 'EDAN Municipal → Documentos', '11'],
      ['Validar firma digital', 'EDAN Municipal → Validar firma digital', '11'],
      ['Gestión de RIDA habilitados (lista)', 'RIDA → RIDA', '13'],
      ['Ficha del evento (RIDA)', 'Eventos → Abrir', '14'],
      ['Formulario de empadronamiento', 'Ficha del evento → acción de la localidad', '15'],
      ['Ayuda Humanitaria (lista)', 'RIDA → Ayuda humanitaria', '16'],
      ['Expediente de Ayuda Humanitaria', 'Guía de la fase o desde la lista', '16'],
      ['Kits de ayuda', 'RIDA → Kits de ayuda', '17'],
      ['Respuesta inmediata / UMEE (lista y expediente)', 'RIDA → Respuesta inmediata', '18 y 20'],
      ['Rehabilitación e Insumos (lista y expediente)', 'RIDA → Rehabilitación e insumos', '18 y 21'],
      ['Solicitudes de ayuda (mi turno)', 'Menú operativo según rol', '19'],
      ['Consolidado nacional de solicitudes', 'Menú de niveles nacionales', '19'],
      ['Detalle de solicitud (expediente)', 'Lista de solicitudes o bandeja', '16–19'],
      ['Buscar Personas', 'RIDA → Buscar Personas', '19'],
      ['Resumen por municipio', 'Eventos / vista de municipio', '29'],
      ['Bandeja de tareas pendientes', 'RIDA → Bandeja de tareas pendientes', '12'],
      ['Almacenes (lista)', 'Menú Almacenes', '22'],
      ['Workspace de almacén', 'Almacenes → Abrir', '22'],
      ['Reportes de almacenes', 'Almacenes → Reportes', '23'],
      ['Censo 2024', 'Menú Censo → Datos Censo 2024', '24'],
      ['Mi Perfil', 'Chip superior → Mi Perfil', '2']
    ], [150, 'auto', 40]),
    H('Plataformas hermanas y configuración'),
    T(['Módulo', 'Cómo llegas', 'Cap.'], [
      ['SINB (pronósticos y bioindicadores)', 'Página de inicio → acceso INAB/SINB', '30'],
      ['OND (observatorio nacional)', 'Página de inicio → OND', '31'],
      ['Repositorio Nacional', 'Página de inicio → REPOSITORIO NACIONAL', '32'],
      ['Catálogos y Usuarios', 'Menú Configuración (si tu rol lo tiene)', '33'],
      ['Sincronización', 'Menú Configuración / herramienta de estado', '33'],
      ['Plataforma de aprendizaje (biblioteca, normas, modo, proveedores, métricas)', 'Menú Plataforma de aprendizaje (según tu rol)', '33'],
      ['GeoSINAGER · BIVAPAD · DEWETRA', 'Página de inicio → herramientas aliadas', '2']
    ], [150, 'auto', 40]),
    NOTA('Si una pantalla de esta tabla no aparece en tu menú, tu rol no la tiene habilitada: es comportamiento normal de la plataforma, no un error.')
  ),

  S('35. Anexo E — Diccionario de mensajes de la plataforma',
    P('Cuando la plataforma te frena, casi siempre lo hace con una frase concreta. Aquí está el diccionario: qué significa cada mensaje, por qué aparece y qué acción lo resuelve.'),
    T(['Mensaje que verás', 'Por qué aparece', 'Qué hacer'], [
      ['"Aprueba un EDAN consolidado para poder habilitar RIDA"', 'El RIDA nace de un EDAN Municipal ya aprobado por toda su cadena.', 'Completa primero el motor del consolidado (UGR→VIDECI→Alcalde→DGR) o verifica que el EDAN correcto esté aprobado.'],
      ['"Solo puede consolidar localidades del mismo tipo de evento"', 'Intentaste marcar localidades de tipos distintos en una sola consolidación.', 'Deselecciona la del otro tipo y consolida por separado para cada evento.'],
      ['"Selección limitada: solo puede consolidar un tipo de evento a la vez"', '"Seleccionar todos" de un grupo distinto reemplazó la selección anterior.', 'Confirma de qué tipo quieres consolidar y continúa con ese grupo.'],
      ['"Mínimo 10 caracteres — lleva N"', 'La observación del rechazo de una localidad es demasiado corta.', 'Describe el problema concreto: sección, lugar y qué falta o está mal.'],
      ['"El motivo es obligatorio para devolver"', 'Un nivel del motor intentó devolver sin escribir la razón.', 'Redacta el motivo: es la guía del que corrige y queda en la bitácora.'],
      ['"Sube primero los documentos obligatorios"', 'El botón crear/enviar de una guía está bloqueado hasta subir los PDFs exigidos (con "ya registrada" ✓).', 'Sube los faltantes desde la misma guía; usa "Abrir sin subir" solo si prefieres dejarlo para después en el expediente.'],
      ['"Tu rol no puede enviar la solicitud; debe hacerlo el municipio (6/7/8)"', 'Un rol revisor intentó enviar la solicitud de ayuda.', 'Quien debe enviar es el municipio (UGR/Responsable/Alcalde); coordina con ellos.'],
      ['"El expediente ya estaba en el motor."', 'El expediente ya existía y solo faltaba el envío, que ya se había hecho.', 'Nada que hacer: entra al expediente a continuar (no duplica).'],
      ['"El motor de cálculo solo corre desde EN APROBACIÓN"', 'El expediente está en otra etapa (todavía ENVIADA o cerrada).', 'Primero se envía la solicitud; luego corre el cálculo desde la etapa correcta.'],
      ['"Sin firmas digitales detectadas" (al subir un PDF)', 'El PDF analizado no trae firma digital.', 'Si es un respaldo, súbelo (quedará marcado "Revisar firma"); para valor legal, firma el PDF y vuelve a subirlo.'],
      ['"Firma válida / Revisar firma" con sellos rojos en "Ver firmas"', 'Algún chequeo de la firma falló (documento modificado, cadena, vigencia o sello de tiempo).', 'No lo des por válido: pide a la otra parte reexportar, re-firmar y re-subir el documento.'],
      ['"Primero elimina los PDFs"', '"Deshacer consolidación" está protegido: el consolidado ya tiene documentos cargados.', 'Si de verdad necesitas deshacer, elimina primero los documentos (con su confirmación) desde la franja.'],
      ['"No se encontró el almacén" (en workspace)', 'El almacén no existe o no está en tu alcance geográfico.', 'Verifica el ID y tu alcance; para almacenes de otros territorios usa tu bandeja o lista de almacenes.'],
      ['"Tu rol tiene acceso de solo lectura a almacenes"', 'Estás viendo un workspace sin permisos de gestión.', 'Consulta y exporta lo que necesites; la operación la hace la UGR del municipio o quien corresponda.'],
      ['"No se puede eliminar: la familia tiene integrantes…"', 'Intentaste borrar una familia con personas registradas.', 'Abre la familia y elimina primero cada integrante; revisa si no bastaba corregir un dato.'],
      ['"Ya existe un jefe/a registrado en esta familia"', 'Una familia solo admite un jefe/a.', 'Edita al jefe actual o marca la nueva persona con otro parentesco.'],
      ['"Filtro aplicado localmente (el servidor no aceptó los parámetros)"', 'El filtro de fechas/tipo del kardex se resolvió en tu navegador.', 'El resultado es correcto para lo cargado; si necesitas histórico más amplio, amplía el rango o exporta.'],
      ['"Se consultó la cobertura… el endpoint aún no acepta…" / "El endpoint devuelve la cobertura mezclada…"', 'Nota técnica del bloque de cobertura por RIDA.', 'Lee las cifras como total de tu alcance, no por archivo individual.'],
      ['"No hay solicitud asociada. Crea la solicitud desde el evento RIDA"', 'Abriste Respuesta inmediata sin expediente UMEE.', 'Ve a la ficha del evento → fase Respuesta inmediata → crea el expediente.'],
      ['"Este RIDA fue anulado y ya no admite registros"', 'El evento está anulado con motivo.', 'Nada se registra sobre un anulado; consulta con el área responsable el motivo y la reactivación del trámite.'],
      ['"No hay categorías de ayuda configuradas"', 'El catálogo de categorías de ayuda está vacío en el sistema.', 'Solicita a quien administra habilitar las categorías (Catálogos RIDA).'],
      ['"Solo la UGR puede consolidar EDANs, luego de verificar y revisar la información"', 'Un rol de supervisión pulsó "Consolidar EDAN".', 'La consolidación pertenece a la UGR del municipio: ella verifica y consolida; tú acompanas desde bandejas y reportes.'],
      ['"¿Deshabilitar RIDA #…?" / "¿Eliminar el kit …?"', 'Confirmaciones de acciones sensibles (deshabilitar evento, eliminar kit).', 'Lee el alcance del aviso; confirma solo si es definitivo (los kits usados pueden jubilarse con "Kit activo" desmarcado en lugar de eliminar).']
    ], [170, 'auto', 130]),
    EJ('Caso típico del diccionario: quisiste enviar la solicitud AH pero el botón seguía gris; la fila "Formulario RIDA" mostraba el PDF sin subir. Subido desde la guía, el botón se habilitó, enviaste y el chip pasó a "en trámite".')
  ),

  S('36. Anexo F — Documentos imprimibles que la plataforma genera',
    P('Además de lo que tú subes, la web GENERA documentos descargables. Saber cuál pedir en cada momento ahorra correos y PDFs desordenados.'),
    T(['Documento', 'Dónde se genera', 'Para qué sirve'], [
      ['Formulario EDAN Municipal (PDF)', 'Detalle del EDAN consolidado → "Exportar PDF"', 'El papel oficial del municipio: se firma y se re-sube como "EDAN firmado".'],
      ['Formulario RIDA (PDF)', 'Ficha del evento → "Exportar RIDA"', 'Consolidado del evento: datos, resumen, grupos etarios, capacidades y necesidades; exigido como documento del expediente AH.'],
      ['Cálculo del motor (PDF/Excel)', 'Expediente AH, panel de determinación (consolidado por localidad)', 'La base cuantitada de la ayuda; se adjunta a autorizaciones y a la PECOSA.'],
      ['Acta de entrega / descargo (PDF firmado)', 'PECOSA → acciones de actas (workspace de almacén y expediente)', 'Prueba de la entrega por familia y del cierre con el municipio.'],
      ['Inventario y kardex (Excel)', 'Workspace de almacén → pestañas "Exportar Excel"', 'Estado del stock y su historia para conciliación y auditoría.'],
      ['Comparativo de almacenes (Excel)', 'Reportes de almacenes → "Exportar Excel"', 'Semáforos y totales de todos tus almacenes.'],
      ['Informe de escenario estacional (PDF)', 'SINB → Pronóstico de largo plazo → detalle → "exportar PDF"', 'Respaldo técnico de los pronósticos para avisos y planificación.'],
      ['Consolidado nacional (Excel)', 'OND → "Excel completo"', 'La foto nacional de EDAN/RIDA/atenciones para informes.' ]
    ], [150, 180, 'auto']),
    NOTA('Nomenclatura recomendada para subir cualquier PDF firmado: CÓDIGO + documento + fecha, ej. "EDAN_070101-2026-003_firmado_2026-06-12.pdf".')
  ),

  S('37. Anexo G — De dónde sale cada número (cadena del dato)',
    P('Cuando dos cifras no coinciden, el secreto es saber quién alimenta a quién. Esta es la cadena oficial del dato en la plataforma:'),
    OL([
      'OBSERVACIÓN EN TERRENO (responsable local) → EDAN de la localidad: personas/familias damnificadas y afectadas, impactos, fotos con coordenadas.',
      'VERIFICACIÓN UGR (aprueba/rechaza) → CONSOLIDACIÓN: el EDAN Municipal hereda y SUMA los totales de las localidades aprobadas de un mismo evento.',
      'MOTOR DEL CONSOLIDADO (UGR→VIDECI→Alcalde→DGR) → HABILITA EL RIDA: el evento nace con esas cifras.',
      'EMPADRONAMIENTO POR LOCALIDAD: familias e integrantes NOMINALES (con CI/CERT, edades, condiciones); sus totales alimentan los contadores de la ficha del evento.',
      'KIT DEL TERRITORIO (receta por persona/familia con condiciones) × EMPADRONAMIENTO = NECESIDADES CALCULADAS (motor E1): cantidades por artículo y por localidad.',
      'STOCK REAL DE ALMACÉN = DISPONIBILIDAD (motor E2): lo que se puede atender ahora; lo que falta es el pendiente.',
      'PECOSA/DESPACHO (descuenta stock) → ENTREGAS POR FAMILIA (con foto) → % DE COBERTURA (cubiertos/requeridos) que ves en Reportes de almacenes.',
      'ACTAS Y DESCARGOS = cierre con prueba; todo el rastro queda en kardex, bitácoras y repositorios para auditoría.'
    ]),
    EJ('Descubrir la fuente de una diferencia: en el EDAN de la localidad figuran 22 familias pero el empadronamiento muestra 18. No "cuadrés" a mano: el padrón manda para el cálculo; visita, completa las 4 familias que faltan (o corrige el EDAN al rechazar) y el E1 cambiará solo.')
  )
]
