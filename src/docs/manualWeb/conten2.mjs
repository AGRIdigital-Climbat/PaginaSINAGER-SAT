// PARTE 2 — RIDA: bandejas, eventos, ficha del evento, empadronamiento,
// expedientes (ayuda humanitaria, respuesta inmediata, rehabilitación) y kits.
import { S, P, UL, OL, H, H3, T, EJ, NOTA, ADVERTENCIA } from './h.mjs'

export const parte2 = [
  S('12. RIDA: Bandeja de tareas pendientes (tu mesa de trabajo por rol)',
    P('Pantalla: menú RIDA → Bandeja de tareas pendientes. Te permite consultar tus procesos RIDA por modalidad y su estado en el motor de aprobación, para saber qué requiere tu atención y entrar directo al trámite correspondiente. Cada rol ve su propia bandeja (administrador, supervisor, VIDECI regional, UGR sectores, DGR, UGR municipio, alcalde, VIDECI departamental).'),
    H('Qué contiene'),
    T(['Zona', 'Qué muestra y qué puedes hacer'], [
      ['"Hoy te toca"', 'Tarjetas agrupadas por tipo de trámite que depende de TI (aprobar, revisar, despachar, firmar…). Cada tarjeta tiene botón "Tomar acción": te lleva a la pantalla exacta donde resolver (normalmente al expediente o al nivel del motor).'],
      ['Contadores por categoría', 'Sumillas con contador por estado de tu bandeja: "Para actuar", "Por iniciar", "Seguimiento", "Historial" y "Bloqueados"; filtros rápidos: Todas, Accionable, Observado, Cerrado, Rechazado; y cambio de vista y de motor (modalidad) cuando aplica.'],
      ['RIDA en mi alcance', 'Lista de eventos con código, municipio y estado de tu alcance geográfico; buscador por código RIDA o municipio; botones "Abrir" (a la ficha del evento) y vista alterna.'],
      ['Marcar como visto /Actualizar', 'Refresca la bandeja; "marcar como visto" oculta el resaltado de novedad.']
    ], [90, 'auto']),
    NOTA('Si la bandeja dice "Hoy no tienes acciones pendientes", todo lo que depende de ti está al día; revisa los eventos del alcance para verificar igual.'),
    EJ('El alcalde Ricardo entra a su bandeja: 2 tarjetas en "Hoy te toca — Revisar EDAN consolidado" y 1 en "Firmar EDAN Municipal". Toca "Tomar acción" en la primera; la pantalla salta al EDAN #81 con el motor en su nivel, lee las observaciones del técnico y aprueba.')
  ),

  S('13. RIDA: Gestión de RIDA habilitados (lista) y habilitación',
    P('Pantalla: menú RIDA → RIDA. Lista los RIDA (Registro de Intervenciones y Ayuda Humanitaria) de tu alcance: el expediente de atención que se habilita a partir de un EDAN Municipal aprobado. Permite buscar, habilitar y abrir cada RIDA para gestionar sus modalidades.'),
    H('Conceptos que verás'),
    T(['Término', 'Qué significa'], [
      ['RIDA habilitado', 'El evento ya fue reconocido como emergencia atendida por el municipio y tiene su ficha operativa; puede recibir empadronamiento y solicitudes.'],
      ['Mensaje "Aprueba un EDAN consolidado para poder habilitar RIDA"', 'El RIDA nace del EDAN Municipal: primero debe existir un consolidado APROBADO por la cadena. La habilitación se hace en la ficha del EDAN consolidado; desde la lista de eventos se gestiona su disponibilidad ("Habilitar RIDA" / "Deshabilitar RIDA" con aviso de impacto).'],
      ['Deshabilitar', 'Deja el RIDA inactivo (no admite nuevos registros); la plataforma pide confirmación y explica el motivo.']
    ], [120, 'auto']),
    T(['Botón', 'Qué hace'], [
      ['Actualizar', 'Recarga la lista.'],
      ['Filtros + Limpiar', 'Estado y tipo de evento; "Limpiar" vacía.'],
      ['Abrir (en la fila)', 'Entra a la FICHA DEL EVENTO (capítulo siguiente): es el centro donde está todo.'],
      ['Habilitar / Deshabilitar', 'Cambio de disponibilidad del RIDA (según rol); deshabilitar abre cuadro con "Deshabilitar RIDA #…" y su confirmación.']
    ], [90, 'auto']),
    EJ('El EDAN "070101/2026/005" (inundación) completó su cadena de aprobación; la UGR abre su detalle y habilita el RIDA asociado. En "Eventos" aparece ahora "RIDA 070101-2026/005-R" habilitado, con enlace a la ficha.')
  ),

  S('14. RIDA: la Ficha del Evento (RIDA como tal: todo en una pantalla)',
    P('Pantalla: menú RIDA → RIDA → Abrir (o la ruta del evento). La ficha es el centro de atención del evento; desde aquí se crean las solicitudes de las 3 modalidades, se empadrona por localidad, se gestiona la documentación y se exporta el formulario RIDA oficial en PDF. El botón "Manual" (verde oliva) abre el libro "Manual del RIDA" con una guía ampliada de esta misma pantalla.'),
    H('Cabecera: la identidad del evento'),
    UL([
      'Título con los chips: "RIDA <código>" y "EDAN <código>" (el EDAN Municipal que originó el evento).',
      'Totales vivos: localidades, familias, integrantes y necesidades (las cifras del empadronamiento; suben cuando registras familias).',
      'Metadatos: tipo de evento, fecha, hora, ubicación y "Habilitado" (fecha de habilitación).',
      '"Exportar RIDA": genera el formulario oficial en PDF (abajo, sección 14.4).',
      'Si el RIDA fue ANULADO: franja roja de bloqueo arriba — el evento ya no admite registros ni solicitudes.'
    ]),
    H('La barra de FASES: "Crear solicitud a:"',
    P('Tres modalidades de atención, cada una con su puntito de estado (sin solicitudes / en trámite / observada requiere corrección / cerrada / rechazada) y su contador. Al pulsar una fase se abre la GUÍA DE LA MODALIDAD en un modal — es la fuente oficial de lo que esa modalidad exige:'),
    T(['Guía-modal de cada fase', 'Información vital que contiene'], [
      ['Ayuda Humanitaria (entrega de kits a familias damnificadas desde almacenes de VIDECI, fase de Respuesta, Ley 602)', 'Sus 6 pasos con responsable (subir documentos instancia 1 → enviar → revisión departamental → inicio del motor → APROBACIÓN POR 7 NIVELES → operación PECOSA→entrega con foto→cierre); los 5 documentos exigidos con su base legal y carga directa (Formulario EDAN firmado, Formulario RIDA, informe técnico del municipio, informe técnico financiero, declaratoria de desastre — todos bloqueantes: sin ellos no se crea); los roles que intervienen; y el botón final (crear/iniciar → enviar → "Abrir expediente #N" → si ya cerrado no se modifica nada). La guía DETECTA si un documento ya existe en el repositorio (evento o EDAN) y lo marca como subido: no duplicarlo.'],
      ['Respuesta Inmediata (UMEE: equipamiento y logística para respuesta inmediata, Ley 602 / DS 2342)', 'Sus 5 pasos (crear expediente con evento adverso y conformación del comando → requerimientos y disponibilidad → envío al motor → APROBACIÓN POR 8 NIVELES: validación, conformación, requerimiento, factibilidad, autorización (viceministro/DGEA), suministro, entrega, cierre → operación con PECOSA). Ojo: la instancia 1 de UMEE NO exige PDFs en la guía: se cumple registrando el evento adverso y la conformación del comando desde el propio expediente.'],
      ['Rehabilitación e Insumos (insumos y maquinaria para restituir servicios básicos, acceso vial y medios de vida)', 'Sus 6 pasos (documentos instancia 1 → envío → revisión → motor → APROBACIÓN POR 8 NIVELES: validación, viceministro, DGPR, revisión, suministro, despacho, entrega, DESCARGO → operación PECOSA/maquinaria, acta de entrega, descargo y cierre). Documentos bloqueantes típicos: EDAN firmado, informes técnico y financiero, declaratoria, SOLICITUD MAE (maquinaria) y Formulario RIDA.']
    ], [120, 'auto']),
    NOTA('Si al pulsar el botón de la guía ves "Sube primero los documentos obligatorios", falta alguno de los exigidos por esa modalidad. "Abrir sin subir" permite entrar al expediente con documentos pendientes (la guía lo advierte); la cadena los exigirá más tarde.'),
    H('Empadronamiento RIDA por localidad (el corazón operativo)'),
    UL([
      'El EDAN Municipal se conformó por N comunidades; EN CADA UNA SE LLEVA SU PROPIO REGISTRO DE FAMILIAS: ese es el empadronamiento.',
      'La ficha lo muestra como lista de localidades con estado (pendiente / en proceso / cerradas con contador), buscador por comunidad o localidad y contador "N de M".',
      'Botón por localidad según su estado: "Registrar familias" (pendiente), "Continuar empadronamiento" (en proceso) o "Ver registro" (cerrado, lectura): abre el FORMULARIO DE EMPADRONAMIENTO de esa comunidad (capítulo 15).',
      'En la fase "respuesta-inmediata" este bloque se oculta (UMEE no empadrona familias); vuelve con otra fase activa.'
    ]),
    H('"Exportar RIDA": el formulario oficial en PDF'),
    UL([
      'Con progreso en tres pasos: reporte consolidado del evento (datos, resumen, grupos etarios, capacidades y necesidades), padrón de integrantes empadronados (si falla, el PDF se genera sin esa sección y la plataforma lo avisa) y composición del formulario.',
      'Vista previa en pantalla con botón "Descargar PDF" (nombre de archivo con el código del RIDA).',
      'Este PDF es el mismo tipo de documento que exige la guía de Ayuda Humanitaria en su slot "Formulario RIDA": exporta, archiva y úsalo como respaldo del evento.'
    ]),
    H('Franja de documentos y fotograma de la ficha'),
    UL([
      'Franja "Documentación del EDAN y RIDA para verificación y respaldo": carrusel con badge de origen (RIDA o EDAN), tipo, fecha, sello de firma (Ver firmas), acciones Ver / Descargar, y para documentos RIDA subidos por tu usuario: Reemplazar (nueva versión) y Eliminar.',
      'Fotograma del evento: evidencia fotográfica capturada en el EDAN del municipio, con visor y coordenadas.'
    ]),
    EJ('Recorrido tipo del evento #15 "Inundación": la UGR abre la fase Ayuda Humanitaria, la guía le pide 5 PDFs — 3 ya estaban en el repositorio y salen marcados ✓; sube los 2 que faltan y el botón pasa a "Enviar": nace el expediente, la fase queda con puntito azul en trámite y el bloque de localidades muestra 3 comunidades con su botón "Continuar empadronamiento". Exporta el RIDA y guarda el PDF para el archivo municipal.')
  ),

  S('15. RIDA: el Formulario de Empadronamiento por localidad',
    P('Pantalla: ficha del evento → localidad → botón de acción (o menú de empadronamiento directo). Es el registro NOMINAL de la comunidad: familias, integrantes (con documento, edad y condiciones) y necesidades por familia. Es el multiplicador del motor: kit × padrón = ayuda calculada; un padrón realista = ayuda justa.'),
    H('La pantalla'),
    T(['Elemento', 'Qué hace / qué muestra'], [
      ['Cabecera', 'Localidad; chips EDAN / RIDA / "Formulario local #N"; metadatos del evento y "Creado".'],
      ['6 KPIs', 'Familias, Integrantes, Jefes/as de hogar (debe tender a 1 por familia), Con discapacidad, Gestantes/lactantes, Necesidades. Son el termómetro de consistencia del padrón.'],
      ['Buscador de personas', 'Por NÚMERO de documento (mínimo 3 caracteres). Resultados con avatar, badge Jefe/a, CI/CERT, parentesco, localidad, "Familia #N" y municipio. Elegir un resultado: si la persona es de ESTE formulario, abre su familia y avisa "Nombre → Familia #N"; si está empadronada en OTRA localidad, la plataforma lo advierte en rojo para que no la dupliques. También funciona como filtro de la lista ("N de M").'],
      ['Botón "Nueva familia" (y "Registrar primera familia" si el padrón está vacío)', 'Abre el modal de alta de familia.'],
      ['Tarjeta por familia', 'Nº de familia y Jefe/a (o "Sin jefe asignado", a corregir); nº de integrantes y badge de necesidades; chips de vulnerabilidad; observaciones; botones "Integrantes" (composición) y "Necesidad"; papelera para eliminar — BLOQUEADA mientras la familia tenga integrantes.'],
      ['Botón "Manual"', 'Libro "Manual del empadronamiento" con guía paso a paso.']
    ], [100, 'auto']),
    H('Registrar una familia (modal)'),
    OL([
      'Bloque 1 "Datos de la familia": el identificador se genera solo; tipo de albergue/vivienda (catálogo); opcionales: latitud/longitud y observaciones.',
      'Bloque 2 "Jefe/a de familia": formulario de persona con el ROL de jefe/a ya fijado (el parentesco no se elige manualmente). Botón "Registrar familia" crea familia + jefe/a juntos.',
      'Luego el modal cambia a "Composición familiar": avatares, chips de vulnerabilidad, tabla de integrantes con "editar / eliminar" por fila, botón "+ Agregar integrante" y "Finalizar registro" — se habilita SOLO con al menos un integrante.'
    ]),
    H('Registrar integrantes (el mismo formulario de persona)'),
    UL([
      'Zona anti-duplicados: "Buscar persona ya registrada" SOLO por número de documento; si aparece, "Usar" rellena los datos — esa persona ya existe en el sistema (si es de otra familia, regístrela donde corresponde; no la dupliques). Sin coincidencias: alta nueva con libertad.',
      'Datos personales: Nombre y Apellido obligatorios; tipo de documento CI —Carné de Identidad— o CERT —Certificado de Nacimiento— (para recién nacidos sin CI); número 4–20 caracteres (admite letras, / y -, ej. "1234567 LP", "0012345"); sexo; fecha de nacimiento (la edad se calcula sola; se rechazan fechas absurdas >120 años); teléfono opcional.',
      'Información familiar: parentesco (catálogo: cónyuge, hijo/a, nieto/a…) — "Jefe/a de hogar" se deriva del rol, no se elige; UN solo jefe/a por familia (el toggle avisa si ya existe).',
      'Condiciones particulares (marca solo si aplica): GESTANTE solo con sexo femenino (semanas 0–45); LACTANTE (meses 0–36); DISCAPACIDAD (tipo del catálogo). Estas banderas alimentan los KPIs y la priorización de la respuesta: no se marcan "por si acaso".'
    ]),
    H('Necesidades por familia (modal)'),
    UL([
      'Cada tarjeta de familia tiene botón "Necesidad": la cabecera del modal muestra Ficha (familia Nº, jefe/a, localidad) — verifica que estás en el hogar correcto.',
      'Una necesidad por CATEGORÍA de ayuda (alimentos, alojamiento, higiene…); las ya usadas aparecen "(ya registrada)" y bloqueadas. Editar/eliminar con confirmación.',
      'La necesidad modela QUÉ hace falta; el motor decide CUÁNTO con el kit del territorio × el padrón.',
      'Si no hay categorías activas, la pantalla lo indica: pide a la administración habilitarlas en Catálogos RIDA.'
    ]),
    ADVERTENCIA('El empadronamiento es registro VERIDICO con trazabilidad completa (cada persona queda con documento, edad, parentesco y condiciones, y quién y cuándo la registró). Cada persona debe poder demostrarse: no inventes familias ni personas, no completes condiciones que no viste, y si un dato no aplica (una persona aún no accede a su documento), anótalo en observaciones para completarlo después — nunca lo dejes al azar.'),
    EJ('Familia de la señora Julia (CI 4321098): jefe de hogar 41 años; hijo Pedro (19); dos hijas NNA (6 y 2); la suegra con discapacidad motora. Julia: "Nueva familia" → tipo vivienda → jefe/a Julia. "Agregar integrante" ×4 (Pedro hijo; las niñas hijas con condición NNA; abuela con discapacidad). Necesidades: alimentos, alojamiento, higiene. KPIs: +1 familia, +5 integrantes, +1 discapacidad; el municipio queda listo para que E1 calcule carpas, agua y raciones sobre la población REAL.')
  ),

  S('16. RIDA: Expediente de Ayuda Humanitaria',
    P('Pantalla: menú RIDA → Ayuda Humanitaria (lista de expedientes) o "Abrir expediente" desde la guía de la fase. El expediente AH es la solicitud formal de ayuda para las familias del evento, con su propio motor de 7 niveles y su operación (cálculo, PECOSA, entregas con foto, actas).'),
    H('La lista "Gestión de Ayuda Humanitaria"'),
    UL([
      'Expedientes del alcance (código RIDA, solicitud, municipio, tipo de evento), buscador y filtros rápidos por etapa/turno, botones "Abrir" a cada expediente.',
      'El chip de estado indica la etapa: EN APROBACIÓN (motor corriendo), en operación, observada, cerrada.'
    ]),
    H('El expediente (pantalla de detalle)'),
    T(['Zona', 'Qué contiene y qué hace'], [
      ['Cabecera "Ahx-hero"', 'Etapa actual, tu rol, KPIs de familias/kit, botón "Manual del expediente" (libro rojo carmesí con páginas personalizadas por rol) y botones de documentos/actualizar.'],
      ['Checklist de instancia 1', 'Revisa los documentos exigidos por la fase (EDAN firmado, RIDA, informes, declaratoria); sube los pendientes desde aquí.'],
      ['Paneles por paso del flujo', 'Qué se necesita (E1: necesidades calculadas kit × padrón; botón calcular/guardar cálculo), Autorización, Almacén (PECOSA y despacho), Entrega (acta, entregas por familia), Cierre (descargo). Cada panel se expande y muestra lo propio.'],
      ['Fotograma', 'Evidencia fotográfica del evento.'],
      ['Franja de documentos', 'Subida y verificación de firmas como en el EDAN consolidado.'],
      ['Kits y necesidades', 'Referencia al kit usado (con enlace "Configurar kits" a la pantalla de kits); la etiqueta del kit usado aparece en E1.']
    ], [95, 'auto']),
    H('Motor de aprobación del expediente: 7 niveles en cadena'),
    T(['Nivel', 'Qué se decide ahí'], [
      ['1 Evaluación', 'Revisión general del evento y la solicitud; confirma que el problema y la cobertura están bien descritos.'],
      ['2 Determinación', 'Se fija el CÁLCULO OPERATIVO de necesidades (E1 guardado: "gate" necesidades persistidas). Es donde se aprueba QUÉ y CUÁNTO hace falta.'],
      ['3 Autorización', 'VIDECI Regional autoriza (gate: necesidades persistidas).'],
      ['4 Almacén', 'Reserva/registra la disponibilidad (gate: PECOSA creada).'],
      ['5 Despacho', 'Orden de despacho preparada (gate: orden de despacho).'],
      ['6 Entrega', 'Entregas registradas por familia (gate: despacho registrado; evidencia por familia).'],
      ['7 Cierre', 'Acta de recepción y descargo (gate: acta de recepción); el expediente queda CERRADO.']
    ], [70, 'auto']),
    UL([
      'Solo ves botones de APROBAR/DEVOLVER si el nivel en turno es el tuyo por rol y territorio; el chip resume "Espera: X / Observado: X / Corrección: X / n/7 / Completado".',
      'DEVOLVER siempre con motivo obligatorio (visible para todos).',
      'Reaprobar un nivel invalida los siguientes (la cadena se reconstruye).'
    ]),
    H('Operación: PECOSA y entregas'),
    UL([
      'PECOSA: la solicitud de salida/kits hacia el destino; estados POR DESPACHAR → EN REPARTO → CERRADA. Botones rápidos: "Despachar" (descuenta stock con confirmación) y "Gestionar reparto".',
      'En el reparto: "+ Registrar entrega a familia" (formulario con evidencia fotográfica y estado ENTREGADO por familia; barras Solicitado vs Entregado); "Acta de descargo" y "Acta al municipio" (firma con nombre y cargo); "Cerrar orden" cuando el reparto terminó (no admite más entregas; pendientes se devuelven como ingreso).'
    ]),
    H('Botones típicos dentro de cada panel del expediente'),
    T(['Panel', 'Qué harás ahí'], [
      ['Qué se necesita (determinación)', 'Ejecutar/recalcular el cálculo E1 (kit × empadronamiento), revisar el consolidado por localidad (artículo, cantidad, peso, volumen por comunidad) y GUARDAR el cálculo operativo para que quede persistido y el nivel pueda aprobarse.'],
      ['Autorización', 'Revisar el resumen de la determinación y aprobar o devolver con motivo (según tu nivel en turno).'],
      ['Almacén / Suministro', 'Crear o actualizar la PECOSA (solicitud de salida con artículos y lotes), verificar disponibilidad contra stock real (E2) y dejar la orden lista para despacho.'],
      ['Entrega', 'Despachar la orden (descuenta stock, con confirmación), gestionar el reparto, registrar entrega por familia con foto, firmar actas y cerrar la orden.'],
      ['Cierre', 'Confirmar el acta de recepción y aprobar el último nivel; el expediente pasa a Completado/Cerrado.']
    ], [110, 'auto']),
    EJ('Expediente AH del evento inundación: la determinación (nivel 2) calcula sobre el padrón: 24 carpas, 356 L de agua/día, 267 raciones. Autorizado y en almacén (PECOSA creada). La UGR despacha, marca las entregas de las 24 familias con foto, firma actas con la juntas y cierra la orden; el nivel 7 aprueba con el acta de recepción → expediente "Completado".')
  ),

  S('17. RIDA: Kits de ayuda humanitaria (la receta de cálculo)'),
    P('Pantalla: menú RIDA → Kits de ayuda. Define qué artículos y cantidades corresponden por persona o por familia según el territorio. El motor E1 multiplica el kit activo del territorio por el empadronamiento para obtener las necesidades. El botón "Manual" (verde esmeralda) abre el libro "Manual de kits".'),
    H('La pantalla'),
    UL([
      'Tabla de kits: código, nombre (con su base normativa bajo el nombre), alcance, territorio, nº de artículos del BOM, estado (Activo/Inactivo) y acciones "Editar/Eliminar" según tu permiso (administradores: todo; UGR municipio: solo el kit MUNICIPAL de su municipio, con alcance y municipio FIJOS en el formulario; otros roles: solo lectura).',
      'Buscador (código o nombre), filtro por alcance y botón Actualizar (recarga también catálogos: municipios, zonas, artículos).'
    ]),
    H('Armar un kit (modal "Nuevo kit")'),
    T(['Campo', 'Qué llenar'], [
      ['Código y Nombre (obligatorios)', 'Recomendado: "KIT-<DPTO>-<NN>" y nombre que describa el uso, ej. "Kit inundación Santa Cruz".'],
      ['Alcance (obligatorio)', 'Municipal (elige municipio), Departamental (departamento), Zona (zona geográfica) o Nacional (todo el país, sin selector). El motor usa el kit ACTIVO aplicable al territorio del evento.'],
      ['Objetivo de referencia', 'Por persona o por familia como orientación general (cada artículo define su propia unidad).'],
      ['Base normativa', 'Ej.: Ley 602 art. 5; DS 2342 art. 61. Se muestra como subtítulo en la tabla.'],
      ['Casilla "Kit activo"', 'Solo los activos participan del cálculo; desmárcalo para jubilar un kit sin borrarlo.']
    ], [110, 'auto']),
    H('Artículos del kit (BOM): fila por fila'),
    UL([
      '"Agregar artículo": Artículo (catálogo de ayuda, con su unidad), Cantidad base (>0, admite decimales), Unidad base (por persona o por familia) y Condición (a quién aplica).',
      'Condición: Todos, Gestante, Lactante, NNA 0-5, NNA 6-12, Adulto mayor, Discapacidad, Sexo F, Sexo M — así el motor solo suma las personas del grupo marcado en el padrón.',
      'Regla FEFO para despachar: primero los lotes que vencen antes (se aplica en almacén).'
    ]),
    EJ('Kit familiar de inundación KIT-SCZ-01 (Municipal, por familia): lona 1/familia (Todos); agua 4 L por persona (Todos); kit de higiene 1/familia (Todos) más kit femenino 1 por persona (Sexo F); leche fortificada 2 por familia (NNA 0-5); mantas 2/familia (Adulto mayor). Con 10 familias y 45 personas (22 mujeres, 6 menores de 5), E1 calculará: 10 lonas, 180 L, 10 kits de higiene, 22 kits femeninos, 12 leches, y mantas solo para los hogares con adulto mayor.')
  ),

  S('18. RIDA: Respuesta Inmediata (UMEE) y Rehabilitación e Insumos',
    H('Respuesta inmediata (menú RIDA → Respuesta inmediata)'),
    P('Vista de seguimiento UMEE: si aún no hay solicitud asociada, la pantalla lo dice ("Crea la solicitud desde el evento RIDA" — ve a la ficha del evento, fase Respuesta inmediata). Con solicitud: línea de tiempo del proceso (niveles, quién aprobó/devolvió) con acción de aprobar si es tu turno, y la bitácora del expediente con observaciones.'),
    H('Gestión de Respuesta Inmediata (UMEE) — lista y expediente'),
    UL([
      'Lista de expedientes UMEE del alcance (código RIDA, solicitud, municipio, departamento) con filtros por etapa/turno; cada uno abre el EXPEDIENTE UMEE.',
      'El expediente (botón "Manual" rojo UMEE abre su libro): cabecera con etapa, checklist de instancia 1 (evento adverso + conformación del comando: se registran en el propio expediente, sin PDF), requerimientos, disponibilidad y documentación de soporte (instancia 2), documentos de respaldo y su estado de firma, y fotos.',
      'Su motor tiene 8 niveles: validación (gate: checklist instancia 1 completo) → conformación → requerimiento → factibilidad → autorización (viceministro/DGEA) → suministro (gate: PECOSA creada) → entrega (UGR municipio; gate: despacho registrado) → cierre (VIDECI regional).'
    ]),
    H('Rehabilitación e insumos (menú RIDA → Rehabilitación e insumos): lista y expediente'),
    UL([
      'Lista de expedientes de rehabilitación del alcance con buscador y filtros de etapa; cada fila abre el EXPEDIENTE (botón "Manual" ámbar abre su libro).',
      'El expediente muestra: checklist de documentos iniciales (documentación municipal y social con su base legal, incluye Solicitud MAE cuando aplica), panel operativo con SOLICITUDES DE SALIDA (almacén, tipo, motivo, artículo/cantidad), PECOSAs, MAQUINARIA (con placa/operador/cantidades), ACTAS (entrega/descargo con firma) y bitácora por paso, cada paso con su responsable.',
      'Su motor tiene 8 niveles: validación (gate: documentos iniciales) → viceministro → DGPR (visación nacional) → revisión → suministro (gate: PECOSA) → despacho (gate: orden de despacho) → entrega (gate: acta de entrega firmada por el municipio) → DESCARGO (carpeta de descargo, VIDECI regional/departamental).',
      'Botones "Ver" por ítem, formularios de salida/entrega, y "Actualizar"; aprobar/devolver con motivo obligatorio igual que en los otros motores.'
    ]),
    EJ('Camino cortado por deslizamiento: la UGR crea desde la ficha del evento la solicitud de Rehabilitación e Insumos con SOLICITUD MAE para retroexcavadora. La cadena pasa por viceministro y visación DGPR; Suministro prepara la maquinaria, se despacha con orden, la UGR registra la entrega con ACTA firmada por el Alcalde y VIDECI Regional cierra dejando la CARPETA DE DESCARGO.')
  ),

  S('19. RIDA: Solicitudes (vista transversal) y Personas',
    H('Solicitudes de ayuda (menú de tu rol → Solicitudes)'),
    P('Vista unificada de solicitudes/expedientes de tu rol en las distintas modalidades, con filtro "Mi turno" para ver solo lo que te toca: Aprobar desde la lista (confirmación rápida), "Devolver" con motivo obligatorio (placeholder "Qué debe corregirse en el nivel anterior") y paginación/buscador (observaciones). Sirve para desatorar trámites propios sin entrar expediente por expediente.'),
    H('Buscar Personas (menú RIDA → Buscar Personas)'),
    P('Consulta nominal en TODA la base de empadronamientos de tu alcance: por nombre, apellido o documento (con filtros tipo de documento Carné/Certificado). Útil cuando dudas si una persona ya existe o necesitas encontrar su familia/localidad para coordinar correcciones. Solo lectura: registra o corrige desde el formulario de empadronamiento de la localidad.'),
    H('Proceso del expediente (al abrir desde la guía o bandeja)'),
    P('Pantalla de proceso (Proceso): "Expediente #N" con timeline de niveles (paso actual, aprobados, observados con motivo), documentos del expediente (subida y firma), y, según la modalidad, panel operativo de rehabilitación (PECOSAs, maquinaria, actas con botón "Despachar" con confirmación). Bitácora visible.'),
    EJ('La VIDECI departamental usa "Solicitudes" con filtro "Mi turno": 3 expedientes por validar. Abre uno, lee el checklist de la instancia y APRUEBA; el segundo tiene vacíos: DEVUELVE con motivo "fotograma de viviendas sin coordenadas". Sale a "Buscar Personas" para verificar si la familia reportada duplicada existe en otra localidad.')
  ),

  S('20. UMEE paso a paso: el expediente de Respuesta Inmediata',
    P('Si tu evento necesita EQUIPAMIENTO y logística urgente (maquinaria ligera, cisternas, bombas, apoyo operativo) más que kits familiares, la modalidad es Respuesta Inmediata (UMEE). Llegas por: ficha del evento → fase "Respuesta inmediata" → guía → crear expediente; o por el menú RIDA → Respuesta inmediata / Gestión UMEE. El botón "Manual del expediente" (rojo) abre el libro de la modalidad; este capítulo es la versión larga.'),
    H('Qué verás al abrir el expediente'),
    UL([
      'Cabecera con la ETAPA actual del motor y tu rol; si aún no existe solicitud: "No hay solicitud asociada. Crea la solicitud desde el evento RIDA".',
      'Línea de tiempo del motor con 8 niveles; si el nivel en turno es el tuyo, desde aquí puedes aprobar o devolver (con motivo).',
      'Paneles desplegables por paso — "Flujo de gestión" —: cada uno dice quién es el responsable, qué debe hacer y qué resultado espera.',
      'Bitácora del expediente: todo lo ocurrido, con autor y fecha.',
      'Botones generales: "Actualizar", "Ir al checklist", "Enviar al motor", y por paso: "Subir", "Despachar".'
    ]),
    H('Los 8 niveles, qué se hace en cada uno'),
    T(['Nivel', 'Quién actúa', 'Qué ocurre y qué se ve'], [
      ['1 · Validación (inicio)', 'UGR/Alcalde preparan; VIDECI Departamental valida', 'Checklist de instancia 1: registrar el EVENTO ADVERSO y la CONFORMACIÓN DEL COMANDO en el propio expediente. El botón "Enviar al motor" solo funciona con el checklist completo: ese es el gate del nivel.'],
      ['2 · Conformación del comando', 'VIDECI Regional / Departamental', 'Se revisa y confirma la cadena de mando de la respuesta (quiénes dirigen la atención).'],
      ['3 · Requerimiento', 'VIDECI Regional/Departamental (con apoyo del municipio/almacén)', 'Se registran los REQUERIMIENTOS: equipamiento inicial para la atención (ej. "2 cisternas de 5.000 L, 1 motobomba"), su disponibilidad y la documentación de soporte (instancia 2, con subida de PDF).'],
      ['4 · Factibilidad', 'VIDECI Regional / Departamental', 'Se evalúa si lo pedido corresponde, existe y es viable antes de autorizar gasto.'],
      ['5 · Autorización', 'Viceministro / DGEA', 'Se autoriza o devuelve con motivo.'],
      ['6 · Suministro', 'Suministro / Almacén', 'Se prepara la salida: solicitud de salida y/o PECOSA de equipamiento (gate: PECOSA creada).'],
      ['7 · Entrega', 'UGR Municipio', 'Recepción en terreno con acta; "Despachar" primero si la orden sigue por despachar (gate: despacho registrado).'],
      ['8 · Cierre', 'VIDECI Regional', 'Cierre y trazabilidad final del expediente.']
    ], [95, 130, 'auto']),
    H('Ejemplo realista, paso a paso'),
    EJ('Acueducto comunal dañado: la UGR abre la guía de "Respuesta inmediata" desde la ficha del evento, crea el expediente, registra evento adverso y comando en el checklist y pulsa "Enviar al motor" (gate cumplido). VIDECI Departamental valida; en Requerimiento se carga "2 cisternas + 1 motobomba" con su disponibilidad y soportes; pasa Factibilidad y el Viceministro/DGEA autoriza; Suministro arma la PECOSA y el almacén la despacha; la UGR recibe en terreno con acta de entrega; VIDECI Regional cierra. Todo el rastro queda en la bitácora, consultable ante cualquier auditoría.'),
    NOTA('¿UMEE o Ayuda Humanitaria? Familias con necesidad de kits (alimentos, alojamiento, higiene): AH. Bienes y equipos para RESTABLECER servicios o atender la emergencia operativa: UMEE. Un mismo evento puede tener las dos, cada una con su expediente y su cadena.')
  ),

  S('21. Rehabilitación e Insumos paso a paso: restituir servicios, vías y medios de vida',
    P('Cuando toca REPARAR lo que el evento dañó (caminos, canales, escuelas, salud, equipos productivos) con insumos y maquinaria, la modalidad es Rehabilitación e Insumos. Acceso: ficha del evento → fase "Rehabilitación e insumos" → guía (documentos bloqueantes incluida la Solicitud MAE) → expediente; o menú RIDA → Rehabilitación e insumos. El libro "Manual de Rehabilitación" (ámbar) cubre lo mismo; este capítulo es la versión larga con sus formularios.'),
    H('Los 8 niveles de la cadena'),
    T(['Nivel', 'Quién actúa', 'Qué ocurre'], [
      ['1 · Validación', 'UGR/Alcalde preparan; VIDECI Departamental valida', 'Gate: DOCUMENTOS INICIALES subidos (documentación municipal y social de la guía; con Solicitud MAE cuando aplica).'],
      ['2 · Viceministro', 'Viceministro', 'Primera autorización política/técnica nacional.'],
      ['3 · DGPR', 'DGPR', 'Visación nacional del gasto/inversión.'],
      ['4 · Revisión', 'Viceministro', 'Revisión posterior a la visación (doble control).'],
      ['5 · Suministro', 'Suministro / Almacén', 'Gate: PECOSA creada (insumos) y registro de maquinaria si aplica.'],
      ['6 · Despacho', 'VIDECI Departamental', 'Gate: orden de despacho preparada.'],
      ['7 · Entrega', 'UGR Municipio', 'Gate: ACTA DE ENTREGA firmada por el municipio.'],
      ['8 · Descargo', 'VIDECI Regional / Departamental', 'Gate: carpeta de descargo completa; cierre definitivo de la intervención.']
    ], [90, 140, 'auto']),
    H('Paneles operativos del expediente (dónde se captura todo)'),
    T(['Panel', 'Qué contiene', 'Botones'], [
      ['Requisitos / carga de documentos', 'La documentación de instancia 1 con su carga real', '"Subir" (PDF, tipo, fecha, observaciones; verificación de firma al subir)'],
      ['PECOSA / Insumos', 'La orden de insumos con su código (ej. "PECOSA-001") y detalle (insumos, cantidades, observaciones)', '"Guardar" la PECOSA'],
      ['Maquinaria', 'El equipo asignado (ej. "Retroexcavadora"), uso (ej. "1 equipo / 8 horas"), operador y lugar', '"Guardar" el registro'],
      ['Despacho / Entrega municipal', 'Confirmación de salida y recepción en terreno con acta', '"Despachar" y guardar la entrega'],
      ['Descargo', 'La carpeta final que cierra la trazabilidad', '"Guardar" el descargo']
    ], [120, 'auto', 130]),
    H('Errores típicos de esta modalidad'),
    UL([
      '"No hay categorías de ayuda configuradas" o checklist incompleto en Validación: faltan documentos de instancia 1 (o los catálogos que debe crear configuración).',
      'Entrega sin acta capturada: el gate del nivel 7 no se libera.',
      'Cerrar sin descargo: el nivel 8 queda observado; la auditoría lo pedirá.',
      'Duplicar maquinaria ya asignada en otra PECOSA del mismo evento: revisa primero las órdenes existentes.'
    ]),
    EJ('Camino a tres comunidades cortado por deslizamiento: la UGR crea desde la guía el expediente con EDAN firmado, informes, declaratoria y SOLICITUD MAE. Validado, pasa Viceministro → visación DGPR → Revisión; Suministro registra la PECOSA de insumos (geotextil, gravilla) y la MAQUINARIA ("Retroexcavadora, 1 equipo / 8 horas, operador Juan Pérez, sector Quebrada Larga"); VIDECI Departamental despacha; la UGR recibe con acta firmada por el Alcalde (nivel 7) y VIDECI Regional arma la carpeta de descargo (nivel 8): intervención cerrada con todo el rastro público.'),
    NOTA('La cara de aprobación/descargo es este expediente; la salida física real (stock, PECOSA, despacho, entregas por familia) también vive en el workspace del almacén (capítulo 22): ambas vistas hablan del mismo documento.')
  )
]
