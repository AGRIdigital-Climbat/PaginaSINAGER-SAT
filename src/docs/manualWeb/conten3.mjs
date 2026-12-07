// PARTE 3 — Almacenes (lista, workspace, reportes), Censo 2024 y Anexos.
import { S, P, UL, OL, H, H3, T, EJ, NOTA, ADVERTENCIA } from './h.mjs'

export const parte3 = [
  S('22. Almacenes: lista y workspace (la bodega del sistema)',
    P('Menú Almacenes → Almacenes. Lista los almacenes de tu alcance geográfico (nacional, departamental o municipal): nombre, código, tipo/alcance, estado (ACTIVO / MANTENIMIENTO / INACTIVO), ubicación y ocupación (capacidad y m³ en stock). Cada tarjeta lleva al WORKSPACE del almacén (pantalla de operación); el botón "Manual" (celeste) abre el libro con la guía completa de cada workspace, y "Ver reportes" salta a los reportes globales.'),
    H('Workspace: cabecera y 4 KPIs-clickables'),
    UL([
      'Cabecera: nombre, nivel (nacional/departamental/municipal), estado con color, ubicación + dirección, fecha de actualización; botones "Actualizar", "Reportes" (globales) y "Manual". Si tu rol es de solo lectura (administrador/super), la pantalla lo indica con el aviso "Modo lectura".',
      'KPIs (son botones): ARTÍCULOS en inventario → pestaña Inventario; STOCK BAJO/AGOTADO (ámbar si hay) → Inventario filtrado "Agotado/bajo"; VENCIDOS/POR VENCER (rojo si hay) → Inventario filtrado "Vencidos"; PEDIDOS PENDIENTES (ámbar) → Resumen con cola en "Pedidos".',
      'Franja de alertas: repite lo urgente con sus accesos directos ("Ver inventario", "Revisar", "Ver pedidos").'
    ]),
    H('Pestaña RESUMEN: la cola operativa'),
    UL([
      'Cola con chips Todo / Pedidos (N) / Por despachar (N) / En reparto (N): los pedidos son solicitudes de salida esperando aprobación (botones "Aprobar" / "Rechazar" — el rechazo pide motivo en un cuadro); las órdenes por despachar se gestionan con "Ver orden" o "Despachar" (confirma y descuenta stock); las "en reparto" se resuelven en "Gestionar reparto".'
    ]),
    T(['Acción rápida (botones grandes)', 'Qué hace'], [
      ['Registrar ingreso (NEA)', 'Suma mercadería al stock y deja el movimiento de ENTRADA en el kardex (se explica abajo).'],
      ['Nueva solicitud de salida', 'Pide mercadería al almacén: motivo + artículos; queda PENDIENTE de aprobación (así separas quien necesita de quien autoriza).'],
      ['Nueva orden de despacho (PECOSA)', 'Salida directa: fecha, QUIÉN RECIBE/destino (nombre, comunidad o referencia), opcional "Solicitud aprobada" vinculada, casilla "Despachar ahora" (si la marcas, descuenta stock al guardar con botón "Crear y despachar") y artículos con cantidad y LOTE opcional (FEFO: el lote que vence antes, sale primero).'],
      ['Entradas recientes + "Ver"', 'Últimos ingresos (fecha, tipo, donante/proveedor, nº artículos); "Ver" abre el detalle con sus líneas.']
    ], [130, 'auto']),
    H('Pestaña INVENTARIO'),
    UL([
      'Stock por ARTÍCULO y LOTE: nombre + código/SKU, lote, vence, cantidad + unidad, etiqueta de estado: Disponible (verde), Por vencer ≤90 días (ámbar), Vence en 30 días (naranja), Vencido y Agotado (rojo).',
      'Buscador (artículo, código o lote), filtro Estado, Orden (Nombre / Cantidad para detectar quiebres / Vencimiento para urgencia FEFO).',
      'Botones: "+ Registrar ingreso" y "Exportar Excel" (baja lo filtrado: artículo, código, lote, vencimiento, cantidad, unidad, estado).'
    ]),
    H('Pestaña MOVIMIENTOS (Kardex)'),
    UL([
      'Historial de ENTRADAS, SALIDAS y AJUSTES con fecha, tipo, artículo, cantidad con signo (+ verde / − rojo) y motivo/referencia: la suma cuadra con el inventario.',
      'Filtros tipo (Entrada/Salida/Ajuste) y rango Desde/Hasta con "Aplicar"; si el servidor no acepta el filtro, se aplica local y la página lo aclara con una nota. "Exportar Excel" baja el kardex filtrado.',
      'Un conteo físico con diferencia se corrige con un movimiento de AJUSTE (con motivo, ej. "merma por humedad"), NUNCA editando movimientos pasados.'
    ]),
    H('Pestaña REPORTES del almacén'),
    P('Seis tarjetas (unidades en stock, agotados, lotes vencidos/por vencer, entradas, órdenes, solicitudes pendientes) + últimos movimientos + "Exportar kardex" + enlace "Abrir reportes globales". Si tu almacén muestra "Artículos agotados 4 / Vencidos 2 / Pedidos 3 pendientes", ya sabes por dónde empezar.'),
    H('Registrar ingreso (NEA): el formulario más completo'),
    UL([
      'Cómo llegó (obligatorio): COMPRA · DONACION · TRANSFERENCIA (viene de otro almacén) · DEVOLUCION (reingreso de excedentes de una orden). Fecha (obligatoria) y hora.',
      'Vínculos opcionales: RIDA o solicitud de ayuda (deja el ingreso atado al evento que lo motivó).',
      'Donante/proveedor (opcional pero valioso): nombre, tipo (ONG, Gobierno, Empresa, Persona, Organismo internacional, Otro), NIT y contacto.',
      'Artículos (obligatorio ≥1, una fila por ítem): artículo del catálogo (se autocompletan unidad de referencia, valor unitario Bs y volumen m³ cuando el catálogo los trae), cantidad (>0), unidad (editable si el empaque real difiere; la de referencia se marca "(ref.)"), LOTE (nº de partida impreso en el empaque; obligatorio en la práctica para perecederos: trazabilidad + vencimientos), VENCE, valor unit. (Bs), volumen unit. (m³) — cada fila muestra su "Total línea: X m³" y el modal el "Volumen total estimado" (planificación de bodega/transporte) —, observación por ítem y observaciones generales (condición de la mercadería).',
      'Al guardar: inventario sube, el kardex registra la ENTRADA y los totales (unidades, m³) quedan disponibles para auditoría.'
    ]),
    H('El ciclo del almacén (resumen)'),
    P('Solicitud de salida → Aprobar → Orden de despacho (PECOSA) → Despachar (descuenta stock) → EN REPARTO: registrar entregas familia por familia (jefe/a, CI, foto; barra "registradas/pendentes"; mini-progresos Solicitado vs Entregado) → Acta de descargo y Acta al municipio (firma con nombre y cargo) → Cerrar orden (no admite más entregas; pendientes se devuelven con ingreso tipo DEVOLUCION). El kardex queda cuadrado: SALIDA − y ENTRADA + de lo devuelto.'),
    ADVERTENCIA('La plataforma muestra sumas, unidades, pesos y volúmenes "con demasiado potencial" — pero la verificación recae en el usuario: aprobar un pedido, despachar una orden o firmar un acta es declarar que viste y apruebas la cantidad correcta contra el stock y la necesidad real. Antes de cerrar una orden, verifica entregas pendientes y devoluciones; antes de aprobar, revisa el inventario (si un artículo está agotado o vencido, no apruebes en cero: reabastece o transfiere).'),
    EJ('Donación de ACNUR (Organismo internacional): ingreso tipo DONACION, 200 carpas lote CAR-2026-A (vence 01/03/2029, valor 120 Bs, vol. unit. 0,15 m³ → Total línea 30 m³) y 1.000 L de agua. El municipio pide 40 kits: solicitud SOL-45 → aprueba → PECOSA a la "Junta vecinal Río Seco" con lote KIT-ALIM-2026-B, DESPACHAR AHORA descuenta stock; se entregan 38 familias con foto, 2 devuelven (DEVOLUCION +2 kits), actas firmadas y orden cerrada. Todo queda en el kardex.')
  ),

  S('23. Almacenes: Reportes globales y Cobertura de necesidades',
    P('Menú Almacenes → Reportes (o "Abrir reportes globales" desde un workspace). Comparativo consolidado de tus almacenes en alcance, calculado consultando stock, kardex y salidas de cada almacén (puede tardar unos segundos). Botón "Manual" (celeste) abre el libro "Manual de reportes de almacenes".'),
    H('Qué contiene'),
    T(['Zona', 'Qué responde'], [
      ['7 KPIs globales', 'Almacenes en alcance · artículos distintos · unidades en stock (formato local 12.500) · en espera de acción (pedidos + por despachar, ámbar si >0) · lotes por vencer ≤90 días (rojo si >0) · artículos agotados (rojo) · repartos en curso (azul).'],
      ['Gráfico de barras', 'Entradas vs salidas por mes (últimos 12): verde entra, rojo sale; cursor sobre las barras para el valor exacto. Pico de salidas sin entradas = el stock cae: planifica reposición.'],
      ['Gráfico de dona', 'Órdenes por estado: Por despachar (ámbar) / En reparto (azul) / Cerradas (verde). Muchas por despachar acumuladas = cuello de botella.'],
      ['Tabla comparativa por almacén', 'Semáforo por fila: ROJO tiene lotes por vencer (prioridad 1), ÁMBAR tiene pendientes o por despachar, VERDE al día. Columnas: artículos, unidades, en espera, por despachar, en reparto, por vencer, agotados; botón "Abrir" al workspace; pie TOTAL.'],
      ['Exportar Excel', 'Baja la tabla comparativa completa (para actas e informes).']
    ], [95, 'auto']),
    H('Bloque "Cobertura de necesidades"'),
    UL([
      'Agrupa por archivo RIDA (pestañas: código, municipio, nº de necesidades y estado; las cerradas se ocultan por defecto — casilla "Incluir RIDA cerradas" para historial).',
      'Del archivo elegido: necesidades, con pendiente, unidades pendientes y % DE COBERTURA (verde ≥100, ámbar ≥50, rojo <50).',
      'Tabla por necesidad: Requerido · Cubierto · Pendiente · barra de avance con %.',
      'Lectura sugerida antes de autorizar en el expediente: la cobertura te dice si lo autorizado ya fue efectivamente cubierto con stock real.'
    ]),
    NOTA('En volúmenes grandes, la plataforma puede mostrar una nota técnica sobre cómo se calcula la cobertura (por ejemplo, si el backend aún no separa la cifra por archivo). Si la ves, interpreta el dato como total del alcance y no como cifra individual por RIDA.'),
    EJ('Antes de la reunión mensual: KPIs "Agotados 4 / Vencidos 2 / Pedidos 3 pendientes" en rojo-ámbar; el semáforo marca el almacén municipal con ROJO (vencimientos); abres ese workspace, despachas los lotes próximos a vencer con FEFO y exportas Excel para el acta. Cobertura del RIDA-015: 180 cubiertos de 300 requeridos = 60% (ámbar) → queda pendiente una nueva PECOSA.')
  ),

  S('24. Censo 2024: población, viviendas y hogares de referencia',
    P('Menú Censo → Datos Censo 2024. Es la línea base demográfica oficial (Censo 2024 por INE): la referencia contra la que se validan los totales del EDAN. No se captura ni edita aquí: se consulta, se filtra y se exporta.'),
    H('Qué contiene'),
    T(['Elemento', 'Qué hace'], [
      ['Modos de visualización', 'Población · Viviendas · Hogares (y derivadas: personas por hogar, manzanos, comunidades, unidades censales). Cambia el KPI y el mapa a la vez.'],
      ['Navegación jerárquica (nivel)', 'Puedes subir o bajar por la división territorial: departamento → provincia → municipio → unidad censal/manzano/comunidad (según el modo). El breadcrumb de nivel te dice dónde estás.'],
      ['Tabla', 'Columnas por nivel (Código INE, Nombre, Departamento, Provincia, Municipio, Manzanos, Comunidades, Unidades censales, Viviendas, Hogares, Personas/hog., Área); buscador por nombre o CÓDIGO INE; orden por columnas; paginación.'],
      ['Mapa', 'Coroplético por municipio o unidad censal con selector de métrica (población, viviendas, hogares…), zoom, doble clic para enfocarse y pantalla completa.'],
      ['Filtros geográficos', 'Selectores de departamento/provincia/municipio (según tu alcance) + botón limpiar.'],
      ['Descargar', 'Exporta la tabla vista (CSV/Excel) para tu propio análisis; "Actualizar" refresca datos.']
    ], [110, 'auto']),
    H('Cómo se usa en la práctica operativa'),
    UL([
      'Contexto para el EDAN: si una comunidad reporta POBLACIÓN AFECTADA mayor que su población total censal, es señal de error (o de que el área del evento es más grande): verifícalo antes de aprobar.',
      'Estimación rápida: viviendas del censo como base para estimar familias cuando el conteo local es incompleto.',
      'El municipio/depto/provincia del censo coincide con los catálogos que verás en EDAN y RIDA: son las mismas divisiones administrativas.'
    ]),
    EJ('Un EDAN de la Comunidad Central del municipio 070101 reporta "población afectada 1.200". En Censo 2024, la unidad censal muestra 860 habitantes: la UGR devuelve el formulario pidiendo revisar el total (quizás se contó población flotante). En un evento de lluvia, la estimación de familias afectadas usa las ~4 personas/hogar del propio censo como referencia.')
  ),

  S('25. Anexo A — El flujo de punta a punta (todo junto, con un solo ejemplo)',
    H('Caso ficticio: "Inundación Río Grande", municipio San Alberto (código 070101), marzo de 2026'),
    OL([
      'RESPONSABLE LOCAL (Comunidad Esperanza) levanta en el asistente EDAN Localidad (Nuevo Reporte) 100 afectados, 22 familias afectadas, 5 damnificadas, 5 viviendas con daño total con fotos + GPS, servicios sin agua en toda la comunidad, necesidades de agua/alimentos. Guarda borrador, completa y ENVÍA → estado "Enviado UGR".',
      'Las otras 2 comunidades (Nuevo Amanecer, Villa Sol) hacen lo mismo.',
      'UGR MUNICIPAL abre EDAN Municipal → Localidades: banner "3 localidades requieren revisión". Abre cada EDAN (queda "En revisión"), verifica en terreno totales y fotos, aprueba 2 y rechaza 1 con motivo ("fecha no coincide; faltan fotos de viviendas").',
      'La comunidad rechazada corrige en su asistente y REENVÍA; la UGR la verifica y aprueba: 3 aprobadas.',
      'UGR pulsa "Consolidar EDAN", selecciona las 3 (todas tipo Inundación), revisa la VISTA PREVIA (100+80+92 = 272 personas; 22+18+22 = 62 familias; 5+4+3 = 12 damnificadas; foto viewer con coordenadas), CONFIRMA: nace el EDAN MUNICIPAL "070101/2026/003". Las 3 tarjetas quedan "Consolidada en EDAN #42".',
      'UGR "Exportar PDF" del consolidado → Alcalde firma con Jacobitus → UGR "Subir PDF" al carrusel de documentos → sello "Firmado" con firmas válidas (verificar con pantalla Validar firma digital).',
      'Motor del consolidado: UGR aprueba → VIDECI (nacional) revisa estándares y aprueba → Alcalde (asignado en la ficha) aprueba → DGR (Gobernación) aprueba → chip "Completado".',
      'UGR habilita el RIDA desde el consolidado (o verifica en Eventos que ya aparece: "RIDA 070101/2026-003-R").',
      'Ficha del evento: fase Ayuda Humanitaria → la guía pide 5 documentos (EDAN firmado ✓ ya detectado, RIDA exportado, informe técnico, informe financiero, declaratoria); la UGR sube los pendientes y ENVÍA → expediente ENVIADO, luego EN APROBACIÓN en el motor.',
      'Empadronamiento por localidad: "Registrar familias" en las 3 comunidades; 62 familias con jefes/as, 272 integrantes con CI/CERT, edades, grupos etarios, 5 gestantes, 3 lactantes, 8 con discapacidad; y las NECESIDADES por familia (alimentos, alojamiento, higiene…).',
      'Motor E1 del expediente: usa el kit municipal "KIT-SAB-01 Inundación" (agua 4 L/persona/día, kit alimentos 1/familia, kit higiene 1/familia, leche NNA por condición) → determinación: 1.088 L/día, 62 kits alimentos, 62 kits higiene, 12 leches… La UGR revisa el CONSOLIDADO POR LOCALIDAD (E1) y aprueba niveles; Autorización del VIDECI regional; Almacén crea la PECOSA.',
      'Despacho: el almacén departamental transfiere 62 kits al municipal (EGRESO en uno; INGRESO tipo TRANSFERENCIA en el otro, con lote y FEFO). El municipal DESPACHA la PECOSA (stock −), registra las 62 ENTREGAS por familia con foto; acta de descargo + acta al municipio; cierra la orden; nivel de cierre del expediente con acta de recepción → "Completado".',
      'Reportes: cobertura del RIDA pasa de 0% a 100% (verde) en Reportes de almacenes; el mapa de calor del municipio colorea San Alberto según el rango de EDAN/población afectada; el censo 2024 queda como referencia demográfica de la zona.'
    ]),
    NOTA('Cada número que viste en el expediente proviene del paso anterior con trazabilidad completa: quién lo registró, quién lo verificó y quién lo aprobó, con fecha.')
  ),

  S('26. Anexo B — Glosario rápido de términos y estados',
    T(['Término', 'Significado en la plataforma'], [
      ['EDAN', 'Evaluación de Daños y Análisis de Necesidades. El EDAN de la LOCALIDAD se llena en terreno; el EDAN MUNICIPAL nace de la consolidación y tiene efecto de declaración jurada a nivel municipal.'],
      ['RIDA', 'Registro de Intervenciones y Ayuda Humanitaria: expediente operativo habilitado a partir del EDAN Municipal aprobado.'],
      ['Declaración jurada', 'Carácter legal de la información: debe ser verdadera y verificable; la plataforma la recuerda en la vista previa y en los formularios.'],
      ['Empadronamiento', 'Registro nominal de familias, integrantes (documento, edad, parentesco, condiciones) y necesidades, por localidad.'],
      ['Consolidar', 'Fusionar uno o más EDAN del lugar, del MISMO tipo de evento, aprobados por la UGR, en un EDAN Municipal con código.'],
      ['Código del EDAN', 'MUNICIPIO/AÑO/CONSECUTIVO (ej. 070101/2026/003), generado al confirmar la consolidación; el RIDA toma "código-R".'],
      ['Motor / niveles / gates', 'Cadena de aprobación por niveles en orden fijo; un "gate" es el requisito que debe cumplirse para aprobar ese nivel (documento, PECOSA creada, orden de despacho, necesidades persistidas, acta…).'],
      ['PECOSA', 'Orden/constancia de despacho de ayuda desde un almacén. Estados típicos: por despachar → en reparto → cerrada.'],
      ['NEA', 'Nota de Entrada de Almacenes: registro de ingreso (compra, donación, transferencia, devolución) con lote, vence, valor y volumen.'],
      ['FEFO', 'First Expired, First Out: al despachar, primero sale el lote que vence antes.'],
      ['BOM del kit', 'Lista de artículos del kit con cantidad base, unidad (por persona / por familia) y condición de destino.'],
      ['E1 / E2', 'Motor E1 calcula necesidades (kit × empadronamiento); E2 asigna contra stock real de almacén.'],
      ['Cobertura', '% de la necesidad requerida ya cubierta (en Reportes de almacenes por RIDA; verde ≥100, ámbar ≥50, rojo <50).'],
      ['Observado / Devolver / Rechazar', 'Un nivel devolvió el trámite con motivo obligatorio; vuelve al paso anterior para corrección y reingresa al flujo.'],
      ['Ajuste (kardex)', 'Movimiento manual que corrige el inventario por conteo físico (merma, daño) con motivo.'],
      ['Fotograma', 'Tira de evidencia fotográfica por localidad/sección, con coordenadas en el visor.'],
      ['Jacobitus', 'Herramienta de firma digital (fuera de la web) con la que se firma el PDF exportado antes de subirlo.']
    ], [95, 'auto'])
  ),

  S('27. Anexo C — Dudas frecuentes, donde encontrar ayuda y uso responsable',
    H('Mapa rápido: "tengo una duda sobre…"'),
    T(['Si tu duda es sobre…', 'Ve a… y consulta el…'], [
      ['Llenar un formulario EDAN en la comunidad', 'EDAN Localidad → Nuevo Reporte; libro "Manual del formulario EDAN" (botón Manual del asistente).'],
      ['Verificar, aprobar, rechazar o consolidar EDAN', 'EDAN Municipal → Localidades; libro "Manual de verificación y consolidación" (botón Manual, violeta).'],
      ['Aprobar el EDAN consolidado, firmar y subir el PDF, ver firmas', 'EDAN Municipal → EDAN consolidado → detalle; libro "Manual del EDAN consolidado" (botón Manual, celeste).'],
      ['Crear solicitudes, guías de modalidades, empadronar o exportar el RIDA', 'RIDA → Eventos → ficha del evento; libro "Manual del RIDA" (botón Manual, verde oliva).'],
      ['Faltas de familia/persona/duplicados/necesidades', 'RIDA → ficha del evento → localidad (empadronamiento); libro "Manual del empadronamiento" (botón Manual, magenta).'],
      ['Armar o ajustar kits', 'RIDA → Kits de ayuda; libro "Manual de kits" (botón Manual, esmeralda).'],
      ['Mover stock: ingresos, pedidos, PECOSA, entregas', 'Almacenes → workspace del almacén; libro "Manual del almacén" (botón Manual, índigo).'],
      ['Semáforos y cobertura por RIDA', 'Almacenes → Reportes; libro "Manual de reportes de almacenes" (botón Manual, índigo).'],
      ['UMEE o Rehabilitación e Insumos', 'RIDA → la modalidad; libros "Manual del expediente UMEE" (rojo) y "Manual de Rehabilitación e Insumos" (ámbar).'],
      ['Población de referencia del censo', 'Censo → Datos Censo 2024 (este documento, sección 24).'],
      ['Pronósticos, avisos o bioindicadores (SINB)', 'Página de inicio → acceso SINB (capítulo 30).'],
      ['Cifras nacionales consolidadas (OND)', 'Página de inicio → OND (capítulo 31).'],
      ['Documentos y EDAN precedente entre niveles', 'Página de inicio → REPOSITORIO NACIONAL (capítulo 32).'],
      ['Cambios de catálogos, usuarios o sincronización', 'Menú Configuración, si tu rol lo tiene (capítulo 33).']
    ], [140, 'auto']),
    H('Dudas frecuentes'),
    T(['Pregunta', 'Respuesta'], [
      ['¿Puedo consolidar una inundación y un deslizamiento juntos?', 'No: la consolidación solo mezcla localidades del mismo tipo de evento; serían dos EDAN Municipales distintos.'],
      ['Rechacé una localidad por error, ¿se perdió su EDAN?', 'No: nada se borra con el rechazo; corrige y reenvía, y vuelve a tu cola.'],
      ['Subí el PDF con firmas pero la tarjeta dice "Revisar firma"', 'Vuelve a "Validar firma digital" para ver qué chequeo falló (modificado / cadena / vigencia / sello); el documento puede subir sin firmas solo como respaldo.'],
      ['El botón de mi nivel del motor no aparece', 'Debe ser tu turno (nivel en espera con puntito), tu rol del nivel Y tu territorio: verifica alcance geográfico; si otro usuario ya actuó, recarga.'],
      ['No puedo eliminar una familia del empadronamiento', 'Primero elimina todos sus integrantes; es una protección del registro.'],
      ['Un pedido de almacén no me deja "Despachar"', 'El despacho descuenta stock: verifica que no esté agotado o vencido el lote; transfiere desde otro almacén si hace falta.'],
      ['¿Dónde veo qué kit usó un cálculo?', 'En el expediente AH, la caja "Kit usado para el cálculo (E1)" y la columna Kit del reporte.'],
      ['¿Un documento puede reemplazarse?', 'Sí, si es del RIDA y lo subiste tú: "Reemplazar" sube nueva versión (el historial de fechas se conserva en el repositorio).']
    ], [110, 'auto']),
    H('Uso responsable de la plataforma'),
    UL([
      'Registra solo lo que viste o te fue acreditado: todo tiene trazabilidad personal y fecha (quién, cuándo, qué).',
      'No apruebes sin verificar; la verificación es TU responsabilidad institucional, no de la plataforma (que muestra y calcula, pero no juzga).',
      'No compartas tu sesión ni registres con la de otra persona.',
      'Usa nombres de archivo claros con fechas (ej. "EDAN 2026-003 firmado 12-06") y observaciones accionables en rechazos y devoluciones: aceleran la cadena completa.',
      'Ante un error que ya avanzó por niveles, coordina la corrección con los roles involucrados en orden (devolver por el motor); no borres a ciegas.',
      'Reporta anomalías (datos de otros municipios, estados imposibles) a tu administración — nunca modifiques fuera de tu alcance.'
    ]),
    NOTA('Este manual cubre TODA la plataforma visible: EDAN (localidad y municipal), RIDA (eventos, empadronamiento, ayuda humanitaria, kits, respuesta inmediata, rehabilitación), Almacenes, Censo, Hogar, las plataformas hermanas (SINB, OND, Repositorio Nacional) y, en modo orientación, las pantallas de Configuración. El anexo D tiene el mapa completo de pantallas.')
  )
]
