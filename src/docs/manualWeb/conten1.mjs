// PARTE 1 — General, acceso, navegación, EDAN de la localidad y EDAN Municipal.
import { S, P, UL, OL, H, H3, T, EJ, NOTA, ADVERTENCIA } from './h.mjs'

export const parte1 = [
  S('1. Cómo usar este manual',
    P('Este es el Manual de Usuario de la plataforma web SINAGER-SAT, la herramienta con la que los equipos de Gestión de Riesgos registran emergencias (EDAN), consolidan la información municipal (EDAN Municipal), habilitan intervenciones (RIDA) y gestionan la ayuda humanitaria, la respuesta inmediata, la rehabilitación y los almacenes.'),
    H('Para qué sirve este documento'),
    UL([
      'Guiarte cuando tengas una duda concreta: "¿qué hace este botón?", "¿qué modal se abre?", "¿a qué pantalla voy para hacer X?".',
      'Explicar pantalla por pantalla qué contiene, qué botones tiene y qué ocurre al pulsar cada uno.',
      'Acompañar cada explicación con un ejemplo realista de uso, con nombres y cifras ficticios.'
    ]),
    H('Cómo está organizado'),
    P('Cada capítulo está escrito PARA TI, no para la máquina, y responde siempre tres preguntas: "¿Qué quiero hacer aquí?" (la meta de la pantalla en lenguaje humano), "Qué toca y en qué orden" (botones y modales con los nombres EXACTOS que verás en pantalla) y "Así se ve en la vida real" (un ejemplo con nombres y cifras ficticios que replica tu operación). Los ejemplos usan municipios, personas y números INVENTADOS: ninguna cifra de este manual es información real.'),
    P('Si tu duda es rápida: ve al capítulo correspondiente o abre el mini-manual dentro de la pantalla (botón "Manual") y busca la sección del botón que tienes enfrente. Si necesitas el flujo completo —de la comunidad a la ayuda entregada—, el anexo A lo cuenta de punta a punta.'),
    H('Cómo leer la interfaz: iconos y colores'),
    T(['Elemento', 'Qué significa'], [
      ['Botón azul o verde (botón principal)', 'Es la acción destacada de la pantalla: crear, guardar, enviar, exportar, descargar. Suele ser el paso que sigue después de completar lo obligatorio.'],
      ['Botón gris con borde (secundario)', 'Acciones complementarias: actualizar, filtrar, limpiar, cancelar.'],
      ['Botón de texto o fantasma', 'Acciones suaves: abrir vista, volver, opciones.'],
      ['Botón rojo (peligro)', 'Acción destructiva o negativa: rechazar, devolver, deshabilitar, deshacer, eliminar. Casi siempre pide confirmación.'],
      ['Etiquetas de color (chips/badges)', 'Estado de un registro: Borrador (ámbar), Enviado UGR (gris azulado), En revisión (naranja), Aprobado (verde), Rechazado (rojo), Observado (rojo/ámbar), Consolidada (verde con tilde), Cerrada (gris).'],
      ['Mensaje flotante (toast)', 'Confirmación o error temporal arriba de la pantalla: verde "correcto", rojo "falló". Desaparece solo o con la X.'],
      ['Cuadro de confirmación', 'Pregunta de seguridad antes de una acción delicada (eliminar, cerrar, despachar). Confirma o cancela.'],
      ['Puntito de semáforo', 'Resumen de urgencia: rojo requiere atención inmediata, ámbar está pendiente, verde está al día.'],
      ['Botón "Manual" o "Ayuda" con forma de libro', 'Abre un manual en pantalla con formato de libro para hojear, con audio ("Escuchar"), botones Anterior/Siguiente y flechas laterales.']
    ], [110, 'auto']),
    NOTA('Cada pantalla importante tiene su propio mini-manual dentro de la web (botón "Manual"). Este documento es el manual completo de toda la parte operativa; se complementan.'),
    H('Regla de oro de la plataforma'),
    P('Toda la información registrada tiene carácter de DECLARACIÓN JURADA: debe ser verdadera y verificable. La plataforma muestra los datos con mucho detalle (sumas, fotos, mapas, gráficos), pero no juzga: la responsabilidad de VERIFICAR antes de aprobar o enviar es siempre de la persona que pulsa el botón de aprobación. Si dudas, devuelve u observa con un motivo claro; una devolución se corrige, una aprobación equivocada compromete decisiones reales de ayuda.'),
    EJ('Doña María, UGR de un municipio, revisa un EDAN que reporta 220 damnificados pero solo 18 viviendas destruidas. Antes de aprobar, contrasta las fotos con coordenadas del formulario y el conteo comunitario: detecta el error, rechaza con motivo escrito y la comunidad corrige. Si hubiera aprobado sin verificar, el municipio habría pedido ayuda sobredimensionada ante la gobernación.')
  ),

  S('2. Entrar a la plataforma: acceso, registro y perfil',
    H('Pantalla de inicio (landing)'),
    P('Es la página pública de la plataforma. Muestra la identidad de SINAGER-SAT y ofrece los accesos. Desde aquí se entra al "Ingreso" (login) o al registro de usuarios.'),
    T(['Botón', 'Qué hace'], [
      ['Ingresar / Acceder', 'Abre la pantalla de Login con tus credenciales.'],
      ['Registro', 'Abre el formulario para crear un usuario nuevo (acceso solicitado por tu institución).'],
      ['Registro UGR', 'Formulario de registro específico para equipos municipales/UGR: Datos de acceso (usuario y clave), Datos personales (nombres, apellidos, carnet, correo, celular) y Ubicación geográfica (departamento, provincia, municipio). Al terminar muestra "Registro Exitoso" y quedas pendiente del rol asignado por un administrador.']
    ], [90, 'auto']),
    H('Pantalla de acceso (Login)'),
    P('Te identifica en el sistema. Tu usuario suele ser tu Carnet de Identidad. Tras ingresar, la plataforma te lleva a la pantalla principal según tu rol: los responsables locales van al asistente EDAN de la localidad; los municipios/UGR al área municipal; los equipos departamentales y nacionales a sus bandejas y módulos RIDA.'),
    T(['Elemento', 'Qué hace'], [
      ['Campo Usuario (Carnet de Identidad o usuario)', 'Escribe tu documento o nombre de usuario.'],
      ['Campo Contraseña', 'Tecla oculta; "mostrar" (ojito) la revela mientras escribes.'],
      ['Botón Ingresar', 'Valida tus datos y te deja entrar. Si falla, muestra el motivo en rojo.'],
      ['Enlaces de registro', 'Llevan a "Registro" o "Registro UGR" para solicitar acceso.']
    ], [140, 'auto']),
    ADVERTENCIA('Tu usuario y contraseña son personales e intransferibles. No los compartas ni registres datos con la sesión de otra persona: toda acción queda asignada a quien inició sesión y es responsable de ella. Si crees que alguien conoce tu clave, cámbiala desde "Mi Perfil" y avisa a tu equipo.'),
    EJ('Pedro, responsable de comunidad, ingresa con su carnet. La plataforma lo lleva directo al asistente "Nuevo Reporte" del EDAN de su localidad: es lo único que su rol necesita.'),
    H('Mi Perfil'),
    P('Pantalla accesible desde el menú "Mi Perfil" (o el chip de usuario arriba a la derecha). Muestra tus datos registrados (nombre, documento, contacto, ubicación, rol) y permite actualizar los editables y cambiar tu contraseña. Los datos que definen tu rol y tu alcance geográfico los ajusta un administrador; si ves uno incorrecto, solicítalo por tu canal institucional.'),
    T(['Acción', 'Qué hace'], [
      ['Editar datos personales', 'Guarda cambios de contacto o datos tuyos en la plataforma.'],
      ['Cambiar contraseña', 'Pide la actual y la nueva; confirma con mensaje verde.']
    ], [110, 'auto']),
    H('Dudas frecuentes de acceso'),
    T(['Síntoma', 'Qué hacer'], [
      ['"Credenciales inválidas"', 'Revisa el usuario (sin espacios) y la clave; mayúsculas importan. Si insistes, usa "olvidé mi clave" si existe, o pide reestablecimiento al administrador de tu unidad.'],
      ['Entras pero no ves el módulo que esperas', 'Es normal: el menú cambia según tu rol. Pide a tu coordinador confirmar el rol asignado a tu usuario.'],
      ['La sesión caducó', 'La plataforma avisa y te devuelve al acceso; vuelve a ingresar. Tu trabajo no se pierde si estabas en un formulario con borradores.']
    ], [110, 'auto'])
  ),

  S('3. La pantalla principal y el menú (qué ventana va con qué)',
    P('Tras ingresar, verás un marco común: arriba, una barra con el título de la sección, el botón "Volver" (regresa un paso), migas de navegación, el botón a la pantalla principal, la salida de sesión y tu chip de usuario con iniciales. A la izquierda (o plegado en pantallas pequeñas) está el MENÚ, que cambia según tu rol.'),
    H('Grupos del menú (parte operativa)'),
    T(['Grupo del menú', 'Opciones que contiene'], [
      ['EDAN Localidad', 'Nuevo Reporte; Historial; Mapa; Gráficos y tablas; Galería.'],
      ['EDAN Municipal', 'Revisar y consolidar (pantalla "Localidades"); EDAN consolidado; Documentos; Mapa de calor; Validar firma digital.'],
      ['RIDA', 'Mi bandeja; Ayuda humanitaria; Respuesta inmediata; Rehabilitación e insumos; Kits de ayuda; Eventos; Buscar Personas.'],
      ['Almacenes', 'Almacenes (lista y workspace) y Reportes de almacenes.'],
      ['Censo', 'Datos Censo 2024 (población, viviendas y hogares).'],
      ['Cuenta', 'Mi Perfil.']
    ], [110, 'auto']),
    NOTA('No verás todas las opciones: el menú se ajusta a tu trabajo. Responsable de comunidad: EDAN Localidad. UGR/Alcalde municipal: EDAN Localidad + EDAN Municipal + Kits + Bandeja. Equipos departamentales y nacionales (VIDECI, DGR, Gobernación): Bandeja, Eventos, Ayuda humanitaria, Respuesta inmediata, Rehabilitación e insumos, Reportes y Repositorio. Encargados de almacén: Almacenes, Reportes de almacenes y Kits.'),
    H('Los manuales dentro de la web'),
    UL([
      'En varias pantallas hay un botón "Manual" (o "Manual del expediente", o "Ayuda" con figura de libro): abre un libro en pantalla que explica ESA pantalla paso a paso, con saltos rápidos y audio.',
      'Si te pierdes en una pantalla nueva, busca primero su botón "Manual" antes que nada: es la guía corta; este documento es la guía completa.'
    ]),
    EJ('La UGR municipal Elena entra a "Revisar y consolidar" y ve el botón azul "Manual": lo abre, va a la hoja "Aprobar o rechazar" y lee el procedimiento completo sin salir de la pantalla.')
  ),

  S('4. EDAN de la localidad: "Nuevo Reporte" (asistente por pasos)',
    P('Pantalla: menú EDAN Localidad → Nuevo Reporte. Es un asistente (wizard) de varios pasos para levantar el EDAN —Evaluación de Daños y Análisis de Necesidades— de TU LOCALIDAD justo después del evento, con la información recolectada en el lugar afectado. Es la base de toda la cadena de ayuda.'),
    H('Cómo se comporta'),
    UL([
      'Avanzas por pasos con "Anterior"/"Siguiente" o tocando el indicador de pasos superior. El botón "Siguiente" solo se habilita cuando el paso actual cumple lo mínimo obligatorio.',
      'Puedes "Guardar borrador" en cualquier momento: no envía nada, solo preserva el avance.',
      'Cada paso muestra una tarjeta guía con el nombre de la sección, el estado (Pendiente/Completada) y un botón "Ayuda" que abre una tarjeta con consejos y un personaje ilustrado; se cierra sola o con "Entendido".',
      'El botón "Manual" abre el libro "Manual del formulario EDAN" con la guía completa.',
      'Al reabrir un borrador, el asistente te lleva directo a la primera página incompleta.'
    ]),
    H('Los pasos y qué se registra en cada uno'),
    T(['Paso', 'Qué contiene'], [
      ['1 · Datos generales', 'Localidad afectada (se fija según tu zona), evento extremo (elige el que más impacto causó; si hubo varios, registra el principal), fecha y hora del evento (con AM/PM; es distinta de la fecha de llenado), responsable/contacto y las categorías de afectación y necesidad que aplican. Las casillas que marques aquí deciden qué pasos aparecerán después. Desmarcar una categoría oculta sus datos: revisa antes de desmarcar.'],
      ['2 · Población damnificada y afectada', 'Totales estimados: población total afectada, familias afectadas y familias damnificadas (puede ser 0 si no aplica). Afectado: daño indirecto, recuperable. Damnificado: perdió su vivienda o medio de vida. Respalda con listado nominal cuando puedas.'],
      ['3 · Impacto en la población', 'Por grupo etario (niños, jóvenes, adultos, adultos mayores): fallecidos, heridos, desaparecidos y observaciones; y necesidades de primera respuesta: búsqueda, salvamento/rescate y evacuación, con opción u observación.'],
      ['4 · Salud', 'Un registro por cada establecimiento afectado: nombre, nivel de atención, daño parcial (reparable) o total (inhabilitado), personal afectado (médicos, enfermeras, otros) y necesidades de salud (botiquines, personas que requieren atención inmediata, medicamentos críticos: insulina, antirretrovirales, vacunas).'],
      ['5 · Infraestructura', 'Vías y puentes: tipo, tramo, daño parcial/total, kilómetros afectados, vía alterna y necesidades (maquinaria). Infraestructura pública: oficinas, mercados, coliseos, plazas con su daño.'],
      ['6 · Servicios básicos', 'Marca los servicios interrumpidos (agua potable, alcantarillado, energía eléctrica, gas domiciliario, telecomunicaciones, otros); al marcar se expanden detalles: magnitud del daño, alcance (sector o toda la comunidad) y necesidades. Para "otro", especifica el nombre del servicio.'],
      ['7 · Educación', 'Por cada unidad educativa: nombre, nivel, estudiantes/profesores/administrativos afectados, daño parcial/total, suspensión de clases, si funciona como albergue y pérdida de equipamiento.'],
      ['8 · Viviendas', 'Registros de daño por vivienda o conteos por localidad: daño PARCIAL (habitable con reparación) o TOTAL (inhabitable/destruida), material de construcción (adobe, ladrillo, madera: ayuda a valorar vulnerabilidad) y necesidades.'],
      ['9 · Agropecuario', 'Cultivos: tipo, hectáreas afectadas (recuperables) y perdidas (cosecha perdida). Ganado: especie, raza, animales afectados y muertos. Infraestructura productiva: bocatomas, canales, silos, cobertizos con daño parcial/total.'],
      ['10 · Protección', 'Grupos vulnerables (niñez, gestantes, adultas mayores, personas con discapacidad, enfermedades crónicas): cantidad por sexo, apoyo psicosocial y reposición de documentos. El total se calcula solo.'],
      ['11 · Necesidades humanitarias', 'Marca lo requerido con observaciones específicas: alimentos, refugio, ropa de cama, higiene, cocina, vestimenta, herramientas, almacenamiento de agua, saneamiento. Sé específico (cantidad, tipo, urgencia): facilita la respuesta.'],
      ['12 · Responsable', 'Tus datos como responsable del formulario (se autocompletan con tu usuario); verifica nombre y cargo: son obligatorios para poder enviar.'],
      ['13 · Resumen y envío', 'Revisa el resumen sección por sección: lo completo se pinta en verde y lo pendiente se señala con enlace para volver. Solo aquí puedes ENVIAR. Al enviar, el formulario pasa a estado "Enviado UGR". La UGR lo verificará en terreno; si lo rechaza, podrás editarlo, corregir y reenviar.']
    ], [95, 'auto']),
    H('Las fotografías (evidencia)'),
    UL([
      'En los registros que lo permiten (salud, vías, servicios, educación, viviendas, agro, protección…), cada ítem puede adjuntar fotografía. La toma o selección se hace en el propio ítem y se guarda con el formulario.',
      'Junto a la foto puedes fijar COORDENADAS: usa "Usar mi ubicación" (GPS del equipo) o escríbelas. La foto con coordenadas es la evidencia que la UGR usará para verificar.',
      'La miniatura se ve en el ítem y, al tocarla, se agranda en pantalla completa.',
      'Se recomienda encarecidamente adjuntar fotos con coordenadas de los daños más relevantes.'
    ]),
    H('Los consejos oficiales del botón "Ayuda", paso a paso'),
    P('Cada paso del asistente tiene su tarjeta de ayuda (la del personero). Estos son sus textos, útiles como checklist mental antes de enviar:'),
    T(['Paso', 'Consejo oficial'], [
      ['Datos generales', 'Revise cuidadosamente el tipo de evento; verifique hora AM/PM; es muy importante marcar las casillas de afectación y necesidades.'],
      ['Población', 'Escribe los totales estimados de familias damnificadas, familias afectadas y población total afectada; ingresa solo números (al menos un total mayor a cero).'],
      ['Impacto en la población', 'Marca los grupos etarios y registra heridos, fallecidos y desaparecidos por grupo (los totales se calculan solos); marca las necesidades de primera respuesta: búsqueda, salvamento y evacuación; agrega observaciones cuando sea necesario.'],
      ['Salud', 'Presiona "Agregar" por cada establecimiento afectado; indica nivel de atención y de daño; marca si hay personal de salud afectado; registra la necesidad de salud; saca una foto de respaldo de cada establecimiento.'],
      ['Infraestructura', 'Registra daños de vías y/o puentes (tipo, tramo, daño, kilómetros); registra infraestructura pública afectada y su magnitud; indica necesidades inmediatas y observaciones; foto de respaldo de cada daño.'],
      ['Servicios básicos', 'Marca los servicios afectados (energía, agua, alcantarillado, gas, telecomunicaciones); al marcar se expanden magnitud, necesidades y observaciones; foto de respaldo de cada servicio afectado.'],
      ['Educación', '"Agregar" por cada unidad educativa afectada; n° de estudiantes, profesores y administrativos; tipo de daño (parcial/total) y suspensión de clases; foto de respaldo.'],
      ['Viviendas', 'Agrega el daño por localidad; n° de viviendas con daño parcial y daño total; necesidades inmediatas; foto de respaldo de los daños.'],
      ['Agropecuario', 'Registra daños en cultivos (tipo, hectáreas afectadas y perdidas); especies pecuarias (especie, raza, afectados y muertos); infraestructura productiva; necesidades y observaciones por ítem.'],
      ['Protección', 'Marca grupos vulnerables y registra mujeres y hombres; indica apoyo psicosocial y/o reposición de documentos; el total se calcula automáticamente.'],
      ['Necesidades', 'Marca las necesidades de la localidad (alimentos, refugio, higiene…) con observaciones específicas.'],
      ['Responsable', 'Los datos se completan con tu usuario; verifica nombre y cargo: faltantes bloquean el envío.'],
      ['Resumen y envío', 'Revisa por secciones (verde = completada); puedes volver a cualquier sección desde el indicador superior; SOLO aquí se puede enviar: al presionar "Enviar" pasa a estado "Enviado UGR".']
    ], [90, 'auto']),
    EJ('Inundación en Comunidad Esperanza (municipio ficticio San Alberto): doña Julia registra el EDAN en el asistente. Paso 1: evento "Inundación", 12/03/2026 09:00 AM, marca categorías Población, Viviendas, Servicios. Paso 2: 100 afectados, 22 familias afectadas, 5 damnificadas. Paso 8: 5 viviendas con daño total con foto y coordenadas de cada una. Paso 11: necesita agua potable (sin servicio en toda la comunidad) y raciones para 22 familias. En Resumen todo verde → Enviar: el EDAN queda "Enviado UGR".')
  ),

  S('5. EDAN de la localidad: Historial, vista previa y detalle',
    H('Historial (menú EDAN Localidad → Historial)'),
    P('Lista todos los reportes EDAN de tu localidad con su estado (Borrador, Enviado UGR, En revisión, Aprobado, Rechazado). Sirve para retomar un borrador, revisar un enviado o atender una devolución.'),
    T(['Elemento / Botón', 'Qué hace'], [
      ['Buscador y filtros de estado', 'Localiza por nombre o tipo de localidad y por estado; los contadores de cada filtro indican cuántos hay.'],
      ['Tarjeta de reporte', 'Muestra localidad, tipo de evento, totales y estado con color.'],
      ['Abrir (tocar la tarjeta)', 'Entra al detalle del reporte.'],
      ['Editar (borradores)', 'Devuelve el reporte al asistente donde lo dejaste.'],
      ['Eliminar (borradores)', 'Lo borra tras un cuadro de confirmación.'],
      ['Vista previa / Enviar', 'Desde el borrador o la vista previa: revisar y enviar a la UGR.']
    ], [120, 'auto']),
    H('Vista previa del reporte (pantalla "preview")'),
    P('Resumen visual del EDAN antes de enviarlo: datos generales, secciones llenas y faltantes con señales visuales. Botones típicos: volver a editar la sección marcada y ENVIAR (solo si todo está completo).'),
    H('Detalle de un reporte (pantalla de reporte por ID)'),
    P('Documento completo y ordenado por secciones del EDAN ya guardado: totales, por grupo etario, salud, vías, servicios, educación, viviendas, agro, protección, necesidades y responsable. Incluye la evidencia fotográfica de la localidad: visor a pantalla completa con navegación por flechas o teclado, y coordenadas de cada foto. En el sidebar "Resumen": totales y estado del ciclo (quién lo aprobó). Si el reporte es borrador, desde aquí puedes seguir editándolo; si fue rechazado, corrige y reenvía desde el asistente.'),
    EJ('Luis, de Comunidad Nueva Vida, ve su EDAN "Rechazado UGR" en el Historial. Lo abre: la tarjeta roja muestra el motivo "Fecha del evento no coincide; faltan fotos de viviendas". Corrige fecha, añade 5 fotos con GPS y reenvía. En días el estado pasa a "Enviado UGR".')
  ),

  S('6. EDAN de la localidad: Mapa, Gráficos y galería',
    H('Mapa de eventos (menú EDAN Localidad → Mapa)'),
    P('Mapa interactivo de tu alcance: marcadores de eventos por municipio y fecha, leyenda de capas, filtros geográficos, zoom a municipio (doble clic), pantalla completa. Cada marcador abre una ficha con el resumen del evento y enlace para ver el reporte.'),
    H('Gráficos y tablas (menú EDAN Localidad → Gráficos y tablas)'),
    P('Panel analítico de tus EDAN: gráficos de tendencias (eventos por tipo, población afectada, daños) y tablas ordenables para exportar. Cambia de pestañas con los botones superiores; usa "Actualizar/sincronizar" para refrescar datos.'),
    H('Galería de evidencias (menú EDAN Localidad → Galería)'),
    P('Todas las fotografías de los reportes de tu alcance, con buscador (localidad, municipio o detalle del registro), filtros, paginación con botón "cargar más", visor a pantalla completa (anterior/siguiente) y botón "ver reporte" que salta al detalle del EDAN del cual proviene la foto. Si falla la carga de una imagen, "reintentar".'),
    NOTA('Las fotos se usan como evidencia de verificación: las imágenes de esta galería son las mismas que la UGR revisará antes de aprobar los EDAN.')
  ),

  S('7. EDAN Municipal: "Localidades" — verificar y consolidar (UGR)',
    P('Pantalla: menú EDAN Municipal → Revisar y consolidar. Es el escritorio de la UGR del municipio: aquí VERIFICA los EDAN enviados desde las comunidades, los aprueba o rechaza, y luego CONSOLIDA los aprobados en el EDAN Municipal. El subtítulo superior siempre dice: "X localidades · Y sin consolidar · Z consolidadas".'),
    H('Elementos de la pantalla'),
    T(['Elemento', 'Qué contiene / hace'], [
      ['Filtros geográficos', 'Según tu alcance: el municipio puede venir fijo; cascada departamento → provincia → municipio cuando aplica.'],
      ['Filtro Tipo Evento + fechas Desde/Hasta', 'Solo se listan eventos del tipo y rango de fechas (por defecto, año en curso). "Limpiar" restaura filtros.'],
      ['Chips de estado con contador', 'Todas, Borrador, Enviado UGR, En revisión UGR, Aprobado UGR, Rechazado UGR, Aprobado con ajuste… pulsa uno para filtrar.'],
      ['Banner de pendientes', 'Si hay localidades "requieren revisión", la barra lo indica: "Revise la información, verifique los datos y proceda a aprobar o rechazar para poder consolidar en un EDAN municipal."'],
      ['Buscador', 'Por nombre de comunidad o localidad.'],
      ['Línea de tiempo por fecha de evento', 'Las tarjetas se agrupan bajo encabezados "Hoy", "Ayer" o la fecha del evento.'],
      ['Tarjeta de localidad', 'Nº, comunidad, etiquetas de tipo de evento (por color de familia), estado; totales de personas, familias, damnificadas y número de fotos; etiquetas de impactos marcados (Población, Viviendas…). Si está "Enviado UGR", la tarjeta avisa que requiere tu revisión; si está consolidada, muestra "Consolidada en EDAN #N".']
    ], [100, 'auto']),
    H('Verificar antes de decidir (procedimiento UGR)'),
    P('La información llega declarada bajo juramento desde el lugar afectado; la UGR es quien corrobora que sea VERDADERA. Proceso recomendado:'),
    OL([
      'Abre la localidad desde su tarjeta: se marca automáticamente "En revisión UGR" (queda registrado que la estás trabajando) y se abre el EDAN completo, con fotos con coordenadas.',
      'Contrasta en terreno o con testigos: lugar y fecha/hora del evento; los totales vs el conteo comunitario; damnificados vs viviendas destruidas; fallecidos/heridos vs salud; servicios "daño total" vs la empresa proveedora; que cada impacto marcado exista de verdad.',
      'Revisa la evidencia fotográfica: si falta foto o la coordenada no cae en el lugar declarado, es señal de alarma.',
      'Decide: Aprobar solo lo que puedes defender; Rechazar con motivo específico ante cualquier duda.'
    ]),
    H('Botones Aprobar y Rechazar (en la tarjeta)'),
    T(['Botón', 'Qué hace'], [
      ['Aprobar (verde)', 'Deja la localidad en "Aprobado UGR". Sin pasos extra: es tu firma de verificación, queda registrado quién y cuándo aprobó. Solo con aprobadas se habilita el botón "Consolidar EDAN".'],
      ['Rechazar (rojo)', 'Abre un modal donde la OBSERVACIÓN ES OBLIGATORIA (mínimo 10 caracteres, con contador). Sin motivo, no se puede enviar. La comunidad ve ese motivo en su Historial: escríbelo claro y accionable. La localidad NO se borra: corregida y reenviada, vuelve a tu cola como "Enviado UGR".']
    ], [90, 'auto']),
    EJ('Buen motivo de rechazo: "La fecha del evento no coincide (reportan 02/06, el desborde fue 28/05). Falta sección de viviendas con 2 fotos de daño total. Corregir y reenviar."')
  ),

  S('8. EDAN Municipal: consolidar (el EDAN del lugar se convierte en EDAN Municipal)',
    P('Consolidar es convertir uno o más EDAN de la localidad —verificados y aprobados por la UGR— en el EDAN Municipal, con efecto de declaración jurada a nivel del municipio. El botón "Consolidar EDAN" (arriba) solo se habilita cuando existe al menos una localidad aprobada sin consolidar. Algunos roles de revisión solo pueden consultar: la pantalla avisa que consolidar corresponde a la UGR tras verificar.'),
    H('La regla central: mismo tipo de evento'),
    ADVERTENCIA('Puedes consolidar UNO o MÁS EDAN del lugar, pero todos deben ser del MISMO tipo de evento. Al marcar uno, los grupos de otros tipos quedan bloqueados (no se pueden marcar). Si intentas marcar otro tipo, la plataforma avisa: "Solo puede consolidar localidades del mismo tipo de evento". Pulsar "Seleccionar todos" de un tipo distinto al ya seleccionado REEMPLAZA la selección y avisa: "Selección limitada: solo puede consolidar un tipo de evento a la vez".'),
    H('Cómo se consolida, paso a paso'),
    OL([
      'Botón "Consolidar EDAN": la pantalla cambia a modo selección, agrupada POR TIPO DE EVENTO (cada grupo con su color, contador y "Seleccionar todos").',
      'Marca las localidades (o usa "Seleccionar todos" en el grupo). El banner superior muestra "N seleccionados de M aprobadas".',
      'Pulsa "Vista previa EDAN": se abre la vista previa del consolidado.',
      'Revisa la vista previa (abajo) y pulsa "Confirmar consolidación" → se abre un resumen: "Se consolidará un EDAN municipal con N localidades del evento X" → "Confirmar".',
      'Al confirmar, el EDAN Municipal queda creado y la pantalla te lleva a la lista de "EDAN consolidado". Cada localidad queda marcada "Consolidada en EDAN #N" y sale de la cola: su EDAN de origen sigue existiendo como historial.'
    ]),
    H('Qué muestra la Vista previa del consolidado'),
    UL([
      'El documento completo "EDAN CONSOLIDADO" con etiqueta "#Previa" y "Código EDAN: Pendiente de asignación": todavía no es oficial.',
      'Datos generales: tipo de evento, ubicación, fechas del evento y de llenado, número de localidades afectadas, responsable y tabla de localidades incluidas.',
      'Suma de totales: población afectada, familias afectadas y damnificadas = resultado de sumar todas las localidades.',
      'Secciones de impacto solo con las marcadas, con sumatorias y detalle por "Lugar" (localidad de origen) — puedes expandir cada localidad para ver responsable, fechas e impactos de cada una.',
      'Respaldos fotográficos: visor con navegación (flechas, Esc) y coordenadas con precisión (± m) de cada foto.',
      'Sidebar "Resumen": localidades, población, familias, damnificadas y fecha del evento.',
      'Franja final de DECLARACIÓN JURADA: "La información presentada en este formulario EDAN tiene carácter de declaración jurada…".'
    ]),
    H('El código del EDAN Municipal'),
    UL([
      'Mientras ves la previa, el código aparece como "Pendiente de asignación": el sistema lo genera SOLO al confirmar la consolidación.',
      'Formato del código: CÓDIGO DEL MUNICIPIO (6 dígitos) / AÑO / CONSECUATIVO (3 dígitos). Ej.: "070101/2026/003" = municipio 070101, año 2026, tercer EDAN municipal consolidado del año.',
      'El consecutivo es propio de cada municipio y año (no comparte series entre municipios ni entre años).',
      'El código es único e inmutable: identifica al consolidado en reportes, documentos y firma, y acompaña al expediente que lo use (el expediente RIDA toma el mismo código con sufijo "-R").',
      'El número indica solo el orden de emisión: no codifica el tipo de evento.'
    ]),
    EJ('Orden perfecto: la UGR revisa el lunes, aprueba 3 inundaciones y 1 deslizamiento, consolida primero las 3 inundaciones (nace "…/2026/003"), reingresa al modo consolidación y consolida el deslizamiento (nace "…/2026/004"). Nunca mezclar inundación + deslizamiento en un solo consolidado.'),
    H('Cuando algo salió mal'),
    T(['Situación', 'Qué puedes hacer'], [
      ['Consolidaste con datos erróneos y el EDAN sigue en estado Borrador (sin cadena iniciada)', 'Desde la pantalla del consolidado existe "Deshacer consolidación" (UGR): devuelve las localidades a la cola de consolidar. Requiere que no haya documentos PDF subidos; si los hay, la plataforma avisa "Primero elimina los PDFs" y deberás eliminarlos antes.'],
      ['La cadena de aprobación ya avanzó', 'No se puede deshacer: coordina correcciones observando niveles en el motor del consolidado.'],
      ['Una localidad rechazada vuelve reenviada', 'Aprovéjala cuando verifiques; recién entonces entra en consolidaciones futuras.']
    ], [140, 'auto']),
    NOTA('El consolidado es la base legal del municipio para la atención: sustenta el expediente RIDA, la ayuda humanitaria, almacenes y declaratorias. Verifica antes de aprobar; aprueba antes de consolidar.')
  ),

  S('9. EDAN Municipal: lista de consolidados y detalle con motor de aprobaciones',
    H('Pantalla "EDAN consolidado" (menú EDAN Municipal → EDAN consolidado)'),
    P('Lista los EDAN Municipales del municipio: código oficial, tipo de evento, fechas, totales y estado del ciclo. Filtro "Todos" o por estado, buscador (código, municipio, departamento o tipo) y selector de vista (tarjetas o tabla). Cada registro se abre con "Ver/Abrir".'),
    H('Pantalla de detalle del EDAN consolidado'),
    P('Es el documento oficial del municipio. La cabecera muestra "EDAN MUNICIPAL", el código generado, nº interno, tipo de evento, ubicación, estado con color y los tres totales grandes (afectados, familias, damnificadas). En la parte superior está el MOTOR DE APROBACIONES; luego la franja de documentos, el fotograma y el documento completo sección por sección (datos generales, totales, impacto, salud, vías, servicios, educación, viviendas, agro, protección, necesidades), con desglose por localidad de origen. Botón "Manual" (azul cian) abre el libro "Manual del EDAN consolidado".'),
    H('El motor de aprobaciones del consolidado'),
    P('Es una cadena de 4 niveles que valida el EDAN Municipal. Cada nivel muestra su estado y el nombre/fecha de quien actuó; el nivel en turno pulsa; el chip derecho resume todo: "Completado", "Espera: <nivel>", "Observado: <nivel>", "3/4".'),
    T(['Nivel', 'Quién lo aprueba y qué hace'], [
      ['1 · UGR', 'La UGR del municipio (primera validación del consolidado: que reproduzca fielmente los EDAN verificados).'],
      ['2 · VIDECI', 'Revisión técnico-normativa (tipo de evento correcto, sumas lógicas, secciones completas).'],
      ['3 · Alcalde', 'Validación política del municipio. El Alcalde debe estar asignado al EDAN (banner "Alcalde" del documento); si no, asígnalo desde ahí.'],
      ['4 · DGR', 'Cierre departamental (Gobernación). Al aprobar DGR, el chip pasa a "Completado".']
    ], [70, 'auto']),
    UL([
      'Solo puede actuar quien tenga el nivel en turno Y coincida con el territorio del EDAN (su municipio para niveles municipales; su departamento para DGR; sin verificación territorial para VIDECI). Si no ves botones en tu nivel, la cadena espera a otro u otra; verifica tu alcance.',
      '"Aprobar" muestra un resumen; "Devolver" EXIGE motivo escrito: sin texto, la plataforma no deja enviar. El motivo queda visible para todos los niveles en una franja con icono de alerta.',
      'OJO: reaprobar un nivel INVALIDA los niveles siguientes: la cadena se reconstruye desde el nivel que volvió a aprobar (nadie queda con número de antes).'
    ]),
    EJ('VIDECI devuelve el consolidado "#79" con motivo "viviendas del lugar 2 no cuadran: reportado 45, EDAN de origen 36". El consolidado pasa a "Corregir: UGR"; la UGR revisa el EDAN local, corrige con el responsable y, al revalidar la cadena, VIDECI y Alcalde vuelven a aprobar ahora sí sobre el dato correcto.')
  ),

  S('10. EDAN Municipal: flujo del PDF firmado, documentos y fotograma',
    P('El documento físico del EDAN Municipal se produce en cuatro pasos: se GENERA en la web, se FIRMA digitalmente (fuera de la plataforma, con el sistema Jacobitus y el certificado de la autoridad), se SUBE firmado a la plataforma y se VERIFICA la firma dentro de la web. La responsabilidad de aprobar y firmar cada paso es de las personas; la plataforma muestra, pero no juzga.'),
    H('Paso 1 — "Exportar PDF" (detalle del consolidado)'),
    UL([
      'Abre la vista previa del formulario EDAN (A4, secciones completas, resumen por localidad, evidencias con coordenadas, pie institucional) con progreso visible.',
      'Interruptor "Mostrar solo secciones con datos": con casilla marcada, el documento es compacto (omite secciones sin datos); con casilla vacía, se muestran todas las secciones completas. Para el documento oficial que se firmará, usa el modo completo.',
      '"Descargar PDF" guarda el archivo (nombre con el código del EDAN).'
    ]),
    H('Paso 2 — Firmar fuera de la plataforma'),
    P('La autoridad titular (Alcalde, responsable) firma digitalmente el PDF con su certificado mediante Jacobitus. Un PDF ya firmado no se re-firma encima: se re-exporta, se firma y se sube.'),
    H('Paso 3 — "Subir PDF" (en la franja de documentos)'),
    P('Botón visible para los roles de gestión municipales. El modal pide: Archivo PDF, Nombre del documento, Tipo (catálogo), Fecha y Observaciones (todo obligatorio). Antes de aceptar, la plataforma ANALIZA el archivo y muestra el resultado en un modal: "Firmas detectadas: N" (verde) — con las que el documento quedará como FIRMADO — o "Sin firmas digitales detectadas" (amarillo): puedes subirlo igual para respaldo, pero quedará marcado como pendiente de firma. Para el valor legal, sube SIEMPRE el PDF firmado.'),
    H('Paso 4 — Ver la firma dentro de la web'),
    UL([
      'En cada documento de la franja, el icono del escudo (solo si tiene firma) abre "Información de la firma digital": cada firmante (nombre, Carnet/NIT, cargo, organización, correo, fecha de firma) y los 4 chequeos de validez: no modificado, cadena de confianza, vigencia y sello de tiempo; también muestra el HASH del documento (huella digital: cambia si alguien alteró el PDF).'
    ]),
    H('La franja de documentos del consolidado'),
    T(['Acción', 'Qué hace'], [
      ['Subir PDF', 'Paso 3 arriba descrito.'],
      ['Ver', 'Visor PDF a pantalla completa con metadatos y acceso a "ver firma".'],
      ['Descargar', 'Baja el archivo original.'],
      ['Eliminar (papelera)', 'Borra PERMANENTEMENTE tras confirmación: no deshace; piénsalo con documentos de cadena avanzada.'],
      ['Filtro por estado de firma', 'Botones para ver solo Firmados o solo pendientes.']
    ], [80, 'auto']),
    NOTA('Con PDFs subidos, "Deshacer consolidación" NO está disponible (hay que eliminar los PDFs primero): es una protección del documento.'),
    H('El fotograma del EDAN'),
    UL([
      'Tira horizontal con TODAS las fotos de las localidades del consolidado (salud, vías, infraestructura, educación, viviendas, agro…), con navegación por scroll.',
      'Clic a una miniatura: visor a pantalla completa; flechas laterales o teclado para navegar; la barra inferior muestra el tipo de registro (artículo o institución educativa, etc.).',
      'En el visor, las COORDENADAS donde se tomó cada foto con precisión (± m): es tu ancla territorial para validar o devolver.'
    ]),
    EJ('Ciclo completo: UGR exporta EDAN_070101-2026-003.pdf → Alcalde lo firma con Jacobitus → UGR lo sube con nombre "EDAN 2026-003 firmado", tipo EDAN, observación "Firmado el 12/06/2026" → la tarjeta muestra sello verde "Firmado" y "Ver firmas" lista Alcalde + Concejo con cadenas válidas → recién entonces la UGR aprueba su nivel del motor.')
  ),

  S('11. EDAN Municipal: documentos, mapa de calor y validador de firmas',
    H('Pantalla "Documentos" (menú EDAN Municipal → Documentos)'),
    P('Repositorio de documentos de los EDAN Municipales: buscador (código o municipio), filtro por tipo de documento y toggle de vista (lista o agrupada por EDAN). Cada registro: nombre, tipo, fecha, badge de firma (Firmado / Sin firmar) y botones Ver, Descargar y "Ver firma" (información de la firma digital, firmantes y validez). El buscador acepta el código del EDAN (ej. "070101/2026/003"); si un registro proviene del RIDA, se muestra el código del EDAN relacionado para que quede claro a qué documento pertenece.'),
    H('Pantalla "Mapa de calor" (menú EDAN Municipal → Mapa de calor)'),
    P('Mapa coroplético por municipio: cada municipio se colorea según la cantidad de EDAN o la población afectada. Controles: filtro geográfico (según tu alcance), tipo de evento, rango de fechas, selector de métrica (EDAN consolidados / población afectada), leyenda de colores, doble clic para acercarse, clic para enfocar un municipio, botón de pantalla completa y botón "ver municipios" para la tabla del ranking.'),
    EJ('En temporada de lluvias, la UGR abre el mapa y selecciona "Inundación" con fechas de febrero: 9 municipios rojos = más EDAN consolidados en ese rango. El alcalde decide priorizar inspección en los dos más intensos.'),
    H('Pantalla "Validar firma digital" (menú EDAN Municipal → Validar firma digital)'),
    P('Herramienta para VERIFICAR que un PDF está firmado digitalmente y que la firma es válida, sin necesidad de subir nada. Pasos: arrastrar o seleccionar el PDF; botón "Validar"; el resultado muestra: firma válida o no, número de firmas detectadas, cada firmante (nombre, Carnet/NIT, cargo, organización, correo, fecha de firma) y los 4 chequeos (no modificado, cadena de confianza, vigencia, sello de tiempo), además del hash del documento y fecha de validación. Botón "limpiar archivo" para empezar de cero y menú de "descargar" para el informe de validación cuando esté disponible.'),
    NOTA('Cuando recibas un PDF "firmado" por otro canal, pásalo por esta pantalla antes de darlo por válido. Si la plataforma muestra un sello rojo de advertencia, la firma no es válida: regresa el documento a su emisor.'),
    EJ('La gobernación recibe el acta digital del municipio. Al validarla aparece "1 firma válida" con fecha 05/06/2026 y sello de tiempo en verde: acepta. En otro caso marca "documento modificado tras la firma": lo devuelve.')
  )
]
