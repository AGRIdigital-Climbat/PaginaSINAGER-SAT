# Seguimiento de paridad — Wizard EDAN web ↔ Flutter

> **Objetivo:** que el wizard web (`src/views/ReporteFormView.vue`) sea **igual en diseño,
> funcionalidad y APIs** que la app Flutter de referencia, page por page.
>
> **Cómo usar este documento:** se ataca **una página por turno**. Al terminar la página se
> marca `✅` aquí, se compila (`vue-tsc --noEmit` + `vite build`) y recién entonces se pasa
> a la siguiente. Nada se da por hecho sin haber leído el fuente Flutter correspondiente.

---

## 0. Fuentes

| Qué | Dónde |
|---|---|
| App Flutter (referencia, **read-only**) | `temp-apprea/` (branch `feat/ajustes-finales-2026-11-15`, HEAD `7f50b186`) |
| Pasos, títulos, instrucciones y ayudas | `temp-apprea/lib/screens/role_screens/resp/edan/edan_form_wizard.dart:259-563` |
| Tarjeta de sección + botón Ayuda | `temp-apprea/lib/screens/role_screens/resp/edan/edan_section_instruction.dart` |
| Bloqueos ("Siguiente") | `temp-apprea/lib/services/edan_secciones_registry.dart` |
| Payload / APIs | `temp-apprea/lib/services/sync/edan_sync_engine_v2.dart`, `lib/services/api/edan_api_v2.dart` |
| Wizard web | `src/views/ReporteFormView.vue` (~3336 líneas) |
| Reglas/gates web | `src/utils/edanWizardRules.ts` |
| Payload web | `src/utils/edanPayloadV2.ts` |
| APIs web | `src/api/edanFormularios.ts`, `src/api/censo.ts`, `src/api/catalogos.ts` |
| Server | `https://api.climbat.net/api/v2` (OpenAPI: `https://api.climbat.net/openapi.json`, 470 rutas) |

**Regla de trabajo (acordada):** **la funcionalidad es la clave**. Hay que ser
**lo más parecido posible a Flutter, sin exigir identidad absoluta**. Orden de
prioridad al atacar cada página:

1. **Funcionalidad** — gates, cálculos, toggles, validaciones, completitud,
   mensajes de bloqueo, comportamiento al desmarcar/eliminar. *Obligatorio.*
2. **APIs** — mismos endpoints, mismo método, mismo momento de llamada.
   *Obligatorio.*
3. **Diseño** — orden de campos, labels, hints, colores. *Lo más parecido
   posible; se acepta adaptación razonable a web* (p. ej. picker nativo,
   sin swipe).

Si un literal de Flutter es un typo o no aplica en web, **se adapta**; no se
reproduce el error. Las desviaciones intencionales quedan anotadas en el
registro de cambios.

---

## 1. Leyenda de estados

| Estado | Significado |
|---|---|
| ⬜ | pendiente |
| 🟡 | en curso |
| ✅ | hecho y verificado (compila + leído en el fuente) |
| ⚠️ | hecho pero con deuda/decisión abierta |
| 🔍 | reportado por auditoría automática — **re-verificar al atacar** |

---

## 2. Estado global

| Page | Contenido | Estado | Nota |
|---|---|---|---|
| — | **Transversal A** — tarjeta de sección (diseño) | ✅ | idéntica a `EdanSeccionInstruction` |
| — | **Transversal B** — guía de ayuda (`consejosAyuda`) | ✅ | botón `Ayuda` + overlay con mascota y autocierre 8 s |
| — | **Transversal C** — gating de edición (historial/detalle) | ✅ | regla única dueña + estado {1,4}, verificada con datos reales |
| — | **Transversal D** — APIs: sin legacy `/documento`; **cascada de catálogos API→localStorage→respaldo** | ✅ | verificado: solo código muerto; D8-D10 con test de cascada (30 checks) |
| `intro` | Introducción | 🟡 | I4/I5 ✅; falta I1 (icono 64) y I2/I6 (pesos/tamaños) |
| `01` | Datos generales | 🟡 | **catálogos y datos de entrada ✅** (OT con cascada+respaldo, lugares cargando al entrar, frecuencia persistida, aviso con *Reintentar*); gates 6/6 ✅; pendientes solo cosméticos: 1.1-1.4 (estilos) y la decisión 1.9 (fecha nativa vs `dd/mm/aaaa`) |
| `02` | Población damnificada y afectada | ✅ | auditada campo a campo: 3 textos de fuente pph corregidos (municipio nombrado, `la comunidad`), divisor entero como la app, población 0 limpia familias, entrada solo-dígitos, caché RAM→localStorage→API del promedio municipal, borrador no pisado; 49/49 checks |
| `03` | Impacto en la población | ✅ | auditadas **ambas partes** (grupos etarios + primera respuesta): iconos/colores por campo, colores por casilla, textos y hints de la app, aviso reubicado, entrada solo-dígitos, badge OR vs gate AND confirmado contra el fuente; 34/34 checks. **Además se arregló un bug de CSS que afectaba a 03/10/11: la palomita nunca se pintaba** |
| `04` | Impacto en la salud | 🟡 | instrucción ✅, gate ✅, borrado ✅; falta 4.5 (estados de foto) y 4.2 |
| `05` | Impacto en infraestructuras | 🟡 | instrucción ✅, gate ✅, borrado ✅; faltan headers/hints 5.1-5.4 |
| `06` | Impacto en servicios básicos | 🟡 | instrucción ✅, gate ✅, siembra 5 canónicos ✅; falta 6.5/6.1 |
| `07` | Impacto en educación | 🟡 | instrucción ✅, gate ✅, borrado ✅; falta 7.1 (header) |
| `08` | Impacto en viviendas | 🟡 | UI padre+hijas ✅, gate ✅, validación ✅, borrado ✅, **8.8 verificado: coincide con Flutter**; limpian restos legacy (8.9) |
| `09` | Impacto agropecuario | 🟡 | instrucción ✅, gate ✅, borrado ✅; faltan literales/hints 9.1-9.5 |
| `10` | Necesidades de protección | 🟡 | instrucción ✅, gate ✅, API ✅; falta subtítulo 10.2 y 10.5 |
| `11` | Necesidades humanitarias | 🟡 | instrucción ✅, `Refugio / vivienda` ✅, label `Observaciones` ✅, gate ✅; falta 11.6 (colores) |
| `13` | Responsable del formulario | 🟡 | instrucción ✅, título ✅, filas vacías ocultas ✅, nota literal ✅; falta 13.5/13.6 |
| — | **Resumen y envío** | 🟡 | título/subtítulo/texto vacío/pie ✅, tarjeta de instrucción ✅ (antes no existía); faltan R4/R6/R8 |
| — | **Envío / confirmación** | 🟡 | salida alineada ✅ (E3); verificar E1 (cuerpo del envío), E2 (mensajes de guardado) |
| — | **Completitud (gate de Enviar)** | ✅ | 12/12 secciones coinciden con `calcularSeccionesCompletas`; 2 desviaciones intencionales documentadas |

---

## 3. Fases de ataque (orden acordado)

1. ✅ **Transversal A + B** (tarjeta de sección y ayuda): afecta a *todas* las páginas, se hace
   primero para no repetir trabajo.
2. ✅ **Transversal C** (gating de edición): historial + detalle + guardado del wizard.
3. ✅ **Verificación funcional transversal**: bloqueos de "Siguiente" (11/11 mensajes) y
   completitud de "Enviar" (12/12 secciones) — ver las dos secciones de arriba.
4. ⬜ **Páginas en orden** `intro → 01 → 02 → … → 11 → 13 → resumen → envío`, ahora
   atacando lo **funcional** primero y después los literales/hints sueltos que faltan.
5. ⬜ **Prueba end-to-end contra el server** (crear `WEB_TEST_<fecha>`, round-trip, `DELETE`).
   Requiere OK explícito: escribe en el backend.

---

# DETALLE POR PAGE

> Los campos marcados `🔍` salen de la auditoría automática y se confirman leyendo el `.dart`
> de esa página **justo antes** de implementarla.

---

## TRANSVERSAL A — Tarjeta de sección (diseño)

**Flutter:** `edan_section_instruction.dart:24-116` + montaje `edan_form_wizard.dart:1382-1394`.

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| A1 | Fila superior | `Icon(icono, 22, primario)` + 12px + `titulo` (14 / w700 / primario) | círculo con **número** (`01`…`13`) + título | reemplazar número por el **icono** de la página | ✅ |
| A2 | Fila inferior | badge estado + `Spacer` + botón **Ayuda** | solo badge, a la derecha | añadir botón **Ayuda** | ✅ |
| A3 | Badge estado | `'Completada'` si completa, **`'Pendiente'`** si no (`:1440-1443`) | el literal `"Completada"` estaba **hardcodeado** en las 12 páginas | hacerlo dinámico | ✅ |
| A4 | Texto de instrucción | **NO se pinta** en Flutter (el `build` no lo usa) | se pintaba como párrafo | **se conserva visible** — desviación intencional (funcionalidad primero); además es el fallback de la ayuda | ✅ |
| A5 | Container | `padding 16`, fondo `primary 6%`, borde `primary 20%`, `radius 12` | `padding 14/16`, `--primary-50`, `--primary-100` | ajustar a 6% / 20% / radius 12 | ✅ |
| A6 | `SizedBox(14)` antes del contenido | 14px | el componente no controla el gap | lo maneja el padre | ✅ |

---

## TRANSVERSAL B — Guía de ayuda (botón `Ayuda`)

**Flutter:** `consejosAyuda` por página (`edan_form_wizard.dart:285-549`), apertura
`_mostrarAyuda` (`:1448-1464`), mascotas `kPersonajeImagenes` (`:98-102`).

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| B1 | Botón | pill azul `#2563EB`, icono `help_outline` 16 + `'Ayuda'` (12/w700 blanco), padding 12×7, elevation 2 | no existía | creado en `WizardSectionInstruction.vue` | ✅ |
| B2 | Overlay | `TutorialGuide`: personaje, `TutorialPosition.centerLeft`, dirección `right`, **autocierre 8 s** | no existía | creado `src/components/wizard/WizardAyuda.vue` | ✅ |
| B3 | Título | `tituloAyuda ?? '¿Cómo llenar "<titulo>"?'` (`:1460`) | — | `tituloAyudaDePagina` en `src/utils/edanAyudas.ts` | ✅ |
| B4 | Consejos | `consejosAyuda ?? [instruccion]` (`:1461`) | — | `consejosDePagina` (fallback = instrucción) | ✅ |
| B5 | Personajes | `assets/images/imagen1..3.png` (elegido **al azar**) | no estaban en la web | copiados a `public/personajes/` | ✅ |
| B6 | Switch maestro | `kAyudasHabilitadas = true` (`:94`) | — | `AYUDAS_HABILITADAS` | ✅ |

**Textos de ayuda por página** (fuente: `edan_form_wizard.dart`, copiarlos **verbatim**):

| Page | `tituloAyuda` | # consejos | Estado |
|---|---|---|---|
| intro | — (sin tarjeta, no aplica) | 0 | n/a |
| 01 | `Datos generales` | 3 (`:286-288`) | ✅ |
| 02 | `Población damnificada` | 2 (`:303-305`) | ✅ |
| 03 | `Impacto en la población` | 3 (`:323-327`) | ✅ |
| 04 | `Impacto en la salud` | 5 (`:345-352`) | ✅ |
| 05 | `Impacto en infraestructuras` | 4 (`:369-374`) | ✅ |
| 06 | `Servicios básicos` | 3 (`:392-396`) | ✅ |
| 07 | `Impacto en educación` | 4 (`:414-418`) | ✅ |
| 08 | `Impacto en viviendas` | 4 (`:434-437`) | ✅ |
| 09 | `Impacto agropecuario` | 4 (`:455-461`) | ✅ |
| 10 | `Necesidades de protección` | 3 (`:479-483`) | ✅ |
| 11 | `Necesidades humanitarias` | 2 (`:499-502`) | ✅ |
| 13 | `Responsable` | 2 (`:520-523`) | ✅ |
| resumen | `Resumen y envío` | 3 (`:543-548`) | ✅ |

> Los 31 consejos están en `src/utils/edanAyudas.ts`, copiados verbatim de
> `edan_form_wizard.dart` (leído directamente, no desde la auditoría).

---

## TRANSVERSAL C — Gating de edición (historial / detalle / wizard)

**Regla única:** editable ⇔ `id_usuario === userId` **Y** `estado ∈ {1 (borrador), 4 (rechazado)}`.

| # | Punto | Flutter / regla | Web antes | Acción | Estado |
|---|---|---|---|---|---|
| C1 | Helper | — | `esFormularioEditable` / `motivoNoEditable` en `edanWizardRules.ts:37-65` | — | ✅ |
| C2 | **Wizard** | dueño + estado {1,4} | el banner de solo-lectura existía pero **no bloqueaba nada**: "Guardar borrador" hacía `PUT` sobre un documento **ya enviado** y lo devolvía a estado 1 | guard en `guardarDraft` (rechaza y muestra el motivo) + botón deshabilitado con `!puedeEditar` + `duenoId` capturado al cargar | ✅ |
| C3 | Historial | dueño + estado {1,4} | `esBorrador(r)` (solo estado **1**) + gate de rol → un EDAN **devuelto (4) no ofrecía Editar** aunque el wizard sí lo permite | `puedeEditarReporte(r)` = `esFormularioEditable(id_usuario, estadoNum(r), userId)`; "Eliminar" conserva su semántica en `puedeEliminarReporte(r)` | ✅ |
| C4 | Detalle | dueño + estado {1,4} | solo `id_usuario === auth.userId`, **sin mirar el estado** | `puedeEditarReporte` + nota `motivoNoEditar` cuando está bloqueado; `estadoNumReporte` normaliza estado vacío → 1 (igual que historial y wizard) | ✅ |
| C5 | Motivo en listados | `observacion_estado` | banner existed pero sin confirmar que el endpoint lo entregue | **verificado en vivo**: `GET /edan/localidades/filtrar` devuelve `observacion_estado` (eje. `"Ajusta el nombre es incorrecto"`) | ✅ |
| C6 | `id_usuario` en la lista | — | riesgo de fail-closed ocultar todos los botones | **verificado en vivo**: 39/39 filas traen `id_usuario` (`SIN_ID_USUARIO=0`) → el helper fail-closed es seguro | ✅ |

---

## TRANSVERSAL D — APIs

| # | Tema | Estado | Nota |
|---|---|---|---|
| D1 | Ciclo crear/editar por `/edan/formularios/completo` (POST/PUT, rebote 409↔404) | ✅ | `src/api/edanFormularios.ts` |
| D2 | Legacy `/edan/localidades/documento` | ✅ | solo código muerto (`edanV2.ts:89,97,105`), **sin llamadores** |
| D3 | `DELETE` explícito de filas (POST no borra ausentes) | ✅ | `vaciarBorrados` |
| D4 | Fotos: `POST /edan/fotografias` (multipart `uuid_fotografia`, `tipo_entidad`, `uuid_registro`, `sha256`, `archivo`) | ✅ | deferred con token `pend:` |
| D5 | Catálogos: `/edan/tipo-evento`, `/edan/tipo-localidad`, `/edan/grupo-etario`, `/edan/grupo-vulnerable`, `/shared/cultivos`, `/shared/pecuario` | ✅ | coinciden con Flutter (`api_service.dart:514-569`, `1246`) |
| D6 | Censo: `/shared/censo/manzanos/por-nombre`, `/shared/comunidades`, `/shared/comunidades/{c}/poblacion`, `/shared/censo/poblacion/municipio/{id}` | ✅ | coinciden con Flutter (`api_service.dart:1259-1299`) |
| D7 | Probar todo end-to-end contra el server | ⬜ | requiere OK explícito (escribe en backend) |
| D8 | **Cascada de catálogos** API → caché → respaldo (Flutter: API → SQLite → `kTiposLocalidadId`, `edan_page01.dart:394-396`) | ✅ | web: API → **localStorage** (`src/utils/catalogoCache.ts`) → respaldo duro (`src/utils/catalogosRespaldo.ts`: 21 tipos de localidad, 4 etarios, 8 vulnerables). Store `cargar()` registra `fallas` + `origen` |
| D9 | Envoltorio de respuesta: `data.data \|\| data` rompía con formas distintas | ✅ | `extraerLista()` central; si no es lista → **error visible**, no select mudo |
| D10 | Aviso visible de catálogo no cargado con botón *Reintentar* | ✅ | `src/components/wizard/CatalogoAviso.vue`, conectado en page01 (OT y evento) |

---

## PAGE `intro` — Introducción

**Flutter:** `edan_form_wizard.dart:556-559` (`_introTexto`), `_intro()` `:585-667`.

| # | Elemento | Flutter (literal) | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| I1 | Icono | `Icons.assessment_outlined`, size **64**, color primario | SVG "clipboard" 48 | cambiar a 64 + icono de evaluación | ⬜ |
| I2 | Título | `Formulario EDAN` (22 / w800) | `Formulario EDAN` ✓ | verificar tamaño/peso | ⬜ |
| I3 | Párrafo 1 | `El EDAN (…) … provocados por un evento adverso..` ← **doble punto final, literal** | termina en `…evento adverso.` (un punto) | copiar verbatim | ⬜ |
| I4 | Párrafo 2 | `Complete cada sección según corresponda al evento. Deslice hacia la izquierda para avanzar entre secciones o presione "SIGUIENTE"; Presione el ícono de guardar en la parte superior para salvar la información.` | adaptado a web: `…Presione "SIGUIENTE" para avanzar entre secciones; presione el botón de guardar en la parte superior para salvar la información.` | **hecho** — se quita solo la mención de swipe (D-1) | ✅ |
| I5 | Caja 1 | `Si crea el EDAN y no lo completa, guárdelo presionando el ícono de guardar en la parte superior.` (fondo `primary 8%`, borde 35%, radio 12, icono de guardar) | **no existía** | **añadida** (`.intro-caja` con icono save) | ✅ |
| I6 | Caja 2 | `Para enviar, complete todas las secciones y presione "Enviar" desde el resumen final.` (fondo `primary 6%`, borde 20%, texto 12) | existe como `.intro-aviso` ✓ | verificar estilos | ⬜ |
| I7 | Completitud | `nombre.trim().isNotEmpty && idTipoEvento != null` | `seccionCompleta('intro')` ✓ | verificar | ⬜ |
| I8 | API | ninguna | ninguna ✓ | — | ✅ |

---

## PAGE `01` — Datos generales

**Flutter:** `edan_page01.dart`. **Instrucción:** `Registre la localidad afectada y marque los impactos. Los impactos marcados determinan las secciones del formulario.` ✅ *(ya coincide)*

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 1.1 | `Ubicación:` | `_sectionTitle` (barra 4px primario, fondo 7%, radio 8, 16/w800) | `.fl-section-title` | verificar estilo | ⬜ |
| 1.2 | Caja geografía | 3 filas `Departamento/Provincia/Municipio`, etiqueta 13/w600, valor 14/w600 o `'—'` | `.geo-box` + `geoFilas` ✓ | verificar | ⬜ |
| 1.3 | `Afectación:` | `_sectionTitle` | ✓ | verificar | ⬜ |
| 1.4 | Toggle tipos | `Mostrar solo los de mi departamento` / `Mostrar todos los tipos` | ✓ (`.ot-toggle`) | verificar | ⬜ |
| 1.5 | `Organización territorial *` | dropdown, hint `Seleccione`, filtrado por `_tiposPrioritariosPorDepartamento`, **y respaldo de 21 tipos si el catálogo viene vacío** (`edan_page01.dart:394-396`) | ✓ mismo filtro; ahora con cascada API→caché→respaldo + `CatalogoAviso` | — | ✅ *verificado con test de cascada* |
| 1.6 | **Ámbito** | `ChoiceChip` Urbano/Rural con label `Ámbito: ` (`edan_page01.dart:586-605`) | chips `Urbano`/`Rural` (default `rural`) ✓ | — | ✅ *confirmado en el fuente* |
| 1.7 | `Nombre de lugar *` | `_cargarLista()` se llama **siempre** al entrar a la página (`edan_page01.dart:161`) | **bug corregido**: solo corría en edición → el panel llegaba vacío. Ahora carga al montar y al abrir el panel; y si no hay municipio o falló la red, dice el motivo | — | ✅ |
| 1.8 | `Evento extremo *` | dropdown con cabeceras `MÁS FRECUENTES` / `OTROS EVENTOS`, item huérfano añadido si el id no está (`:1017-1022`) | ✓ + item huérfano + `CatalogoAviso` | — | ✅ |
| 1.9 | `Fecha de ocurrencia *` | `hint 'dd/mm/aaaa'`, readOnly + picker, `firstDate = hoy-2años`, `lastDate = hoy` | `<input type="date">` con min/max ✓ | ⚠️ decisión: ¿input nativo o replicar `dd/mm/aaaa`? | ⚠️ |
| 1.10 | `Hora de ocurrencia *` | dropdown `01..12` (`$h:00`) + AM/PM | ✓, hora y AM/PM **arrancan vacíos** ✓ | verificar | ⬜ |
| 1.11 | Afectaciones: aviso | `Marca las casillas de las categorías afectadas por el evento. Mas adelante completa los detalles.` ← **`Mas` sin tilde, literal** | `…Más adelante…` (con tilde) | copiar verbatim (o decidir corregir la app) | ⬜ |
| 1.12 | 9 checkboxes | orden: población, salud, infraestructuras, servicios, educación, viviendas, agropecuaria, protección, humanitarias | ✓ | verificar | ⬜ |
| 1.13 | Acoplamiento demográfico | `En población` ↔ `Necesidades en protección` marcan/desmarcan **juntos**; siembran 1 fila de población y 8 de protección | ✓ (`:1713-1718`) | verificar siembra | ⬜ |
| 1.14 | Siembra de servicios | marcar `En servicios básicos` siembra los 5 canónicos | ✓ | verificar | ⬜ |
| 1.15 | Al destildar | `_syncSecciones` → `vaciarSecciones` **en el acto** + purga de fotos | ✓ + encola `DELETE` | verificar | ⬜ |
| 1.16 | Gates | 6 mensajes (`edan_secciones_registry.dart:483-507`) | ✓ idénticos | — | ✅ *verificado en auditoría* |
| 1.17 | Frecuencia de eventos | persistida por usuario en SharedPreferences (`evento_frecuencia_$uid`, `edan_page01.dart:882-915`) y recargada al entrar (`:157`) | **localStorage** `edan:evento_frecuencia:<userId>` (`src/utils/eventoFrecuencia.ts`), se carga al montar y se salva en cada elección | — | ✅ |
| 1.18 | APIs | censo ×4 + catálogos ✓ | ✓ mismas rutas y mismos parámetros | — | ✅ |
| 1.19 | Selects vacíos sin explicación | la app nunca queda vacía (SQLite + `kTiposLocalidadId`) | cascada D8 + `CatalogoAviso` con *Reintentar*; el panel de lugares explica municipio ausente / red caída | — | ✅ |

---

## PAGE `02` — Población damnificada y afectada

**Instrucción:** `Ingrese los totales estimados de población afectada y familias damnificadas.` ✅

| # | Elemento | Flutter | Web | Acción | Estado |
|---|---|---|---|---|---|
| 2.1 | `N° Población total afectada *` | hint `Ej: 75`, `errorText` condicional, `digitsOnly` | ✓ placeholder + `.is-error`; **entrada ahora solo dígitos** (`digitsOnly` de `:186`) | — | ✅ |
| 2.2 | Error de censo | `La cantidad es mayor a la registrada en el censo 2024 ($censo)` | ✓ literal idéntico, **no bloquea** | — | ✅ |
| 2.3 | `N° Total de familias afectadas *` | hint `Ej: 15` + itálico 11 px con la **fuente del pph** (3 textos) | ✓; corregidos los 2 textos que faltaban: el municipio ahora se **nombra** y rural dice `la comunidad` | — | ✅ |
| 2.4 | `N° Total de familias damnificadas *` | hint `Ej: 10`, `digitsOnly`, sin autocálculo | ✓ con su propio `onDamnificadasInput` (antes `v-model.number`, que admitía `.`/`-`/`e`) | — | ✅ |
| 2.5 | Definiciones | `ExpansionTile` colapsado, título 12 azul (`blue.shade700`), 3 filas con **concepto en negrita** + cuerpo 11 px `height 1.35` | ✓ título y cuerpo alineados; textos verbatim (`DEFINICIONES_PAGE02`) | — | ✅ |
| 2.6 | Autocálculo | `ceil(poblacion / pph)`, cascada sector → municipio → 5; divisor **entero** (`?.toInt()`); un valor distinto lo pasa a manual; **población 0 limpia el campo** (`:141-145`) | ✓; corregido: ahora borra la población y limpia familias, y el divisor se trunca a entero (antes 4.4 divida tal cual) | — | ✅ |
| 2.7 | Al abrir la página | `_asegurarYAutocalcular` (`:74-97`): trae el pph del municipio si falta y **solo autocalcula si el campo está vacío** (no pisa un borrador) | ✓ mismo orden, y la comprobación de "vacío" se hace después del `await`, como la app | — | ✅ |
| 2.8 | Gates | 3 mensajes (`page 2: ingrese…`) | ✓ idénticos | — | ✅ |
| 2.9 | API | `/shared/censo/poblacion/municipio/{id}` vía cascada **RAM → SharedPreferences → API** con resumen de 5 campos (`reporte_provider.dart:719-760`) | ✓ misma ruta; cascada replicada con localStorage `edan:censo_pph_municipio:<id>` (`src/utils/censoMunicipioCache.ts`) | — | ✅ |
| 2.10 | Transitorios | `pphMunicipio*`, `personasPorHogar*`, censos y `ambitoLugar` **nunca viajan** al payload | ✓ ausentes del builder (`edanPayloadV2.ts`) | — | ✅ |

---

## PAGE `03` — Impacto en la población

**Instrucción (corregida ✅):** `Registre el impacto por grupo etario y las necesidades de primera respuesta. Cada grupo tiene su propio ID.`

| # | Elemento | Flutter | Web | Acción | Estado |
|---|---|---|---|---|---|
| 3.0 | **Estructura** | UNA página con DOS bloques (`edan_page03.dart:7`: *"grupos etarios + primera respuesta"*); parte 1 `:144-166`, parte 2 `:168-205` | igual (un solo paso del wizard) | auditar ambas partes por separado | ✅ |
| 3.1 | Título parte 1 | `Impacto en la población por grupo etario` (15/w700 `#1E293B`) | `.fl-block-titulo` (15/w700) ✓ | — | ✅ |
| 3.2 | Subtítulo | `Marque los grupos etarios afectados y registre el número de individuos según las categorias.` ← **`categorias` sin tilde (literal)**; 12 px `#64748B` | mismo texto con tilde (criterio D: no copiar typos) y **12 px** ahora vía `.p03-desc` | — | ✅ |
| 3.3 | Tarjeta por grupo | `Card` color `#F8FAFC`, borde `#E2E8F0`, radio 10; título `CheckboxListTile` 13/**w700**; al desmarcar limpia 3 números + observación (`:293-303`) | `.ge-card` ahora `#F8FAFC`/`#E2E8F0` y label **w700**; el vaciado ya existía (`aplicarToggleGrupoEtario`) | — | ✅ |
| 3.4 | Campos del grupo | `N° Heridos` `#2563EB` + `medical_services`, `N° Fallecidos` `#C0392B` + `person_off`, `N° Desaparecidos` `#8B5CF6` + `person_search`; label 13/w500 con **icono 16**; hints `Ej: 18`/`Ej: 6`/`Ej: 2`; entrada **digitsOnly** (`:416`) | **faltaban icono y color** y admitían `.`/`-`/`e`; ahora `CAMPOS_GRUPO_ETARIO` (icono+color+hint) y `onEnteroInput` | — | ✅ |
| 3.5 | `Observaciones` del grupo | label `#334155` sin icono, hint `Ej: Menores trasladados`, 2 líneas | ✓ hint ya coincidente; label ahora con el estilo de `_campoTitulo` | — | ✅ |
| 3.6 | Posición del aviso | El aviso de suma va **después** de las tarjetas y antes del título de la parte 2 (`:161-166`) | estaba **antes** de las tarjetas | movido | ✅ |
| 3.7 | Texto del aviso | `La suma de grupos etarios ($suma) supera el total de población afectada ($total). Verifica los datos antes de continuar.` | ✓ idéntico (comparado carácter por carácter en test 4.1) | — | ✅ |
| 3.8 | Caja de totales | **No se pinta en la página**: `_sincronizarTotales` (`:120-130`) solo escribe los agregados en el modelo, que usa el resumen | no la pinta ✓ | resuelto leyendo las 454 líneas del fuente | ✅ |
| 3.9 | Título parte 2 | `Necesidades de primera respuesta` — encabezado plano 15/w700, **sin dos puntos** | decía `Necesidades **en** primera respuesta:` con **barra azul** y dentro de una tarjeta `.fl-block` que la app no tiene | corregido (texto, estilo y wrapper) | ✅ |
| 3.10 | Checks parte 2 | 3 casillas con **color propio** en borde/icono/relleno: Búsqueda `#2563EB`, Salvamento `#059669`, Evacuación `#EA580C`; el icono va en SU color **también sin marcar** (`:239`) | eran checks genéricos (gris hasta marcar, azul al marcar); ahora `PRIMERA_RESPUESTA.color` + `.is-tinted` + `--chk-color` | — | ✅ |
| 3.11 | `Observaciones` parte 2 | hint `Ej: Recursos solicitados a la UGR` | hint **inventado** (`Observaciones sobre necesidades de primera respuesta...`) | copiado el literal | ✅ |
| 3.12 | Badge vs gate | Badge `'03'` = `_seccionTieneDatos03` = grupos **OR** primera respuesta, **AND** `suma ≤ total` (`edan_resumen_page.dart:34,61-64`). El gate del "Siguiente" sí exige **las dos** partes (2 mensajes) | coincidencial (OR + `suma ≤ total`); asimetría es de la app, no descuido | verificado en tests 8.1-8.5 y 8.2b | ✅ |
| 3.13 | Gates | `Población: agregue datos en al menos un grupo etario` + `Población: complete el registro de primera respuesta` | ✓ orden e idénticos | tests 5.1-5.6, 7.1-7.6 | ✅ |
| 3.14 | Catálogo / payload | 4 grupos ids **1-4** obligatorios con `imp_impacto_poblacion=true`; `rango` NO viaja con id presente (R7); uuid determinista (R4) | ✓ | tests 9.1-9.6 (4 filas, ids exactos, sin `rango`, uuid reproducible) | ✅ |
| 3.15 | API | `GET /edan/grupo-etario` (vía provider con caché) | ✓ misma ruta + cascada caché/respaldo de page01 | — | ✅ |
| 3.16 | **Bug transversal hallado** | la casilla de un grupo marcado se ve **rellena** | no existía ninguna regla `:checked + .fl-check-indicator`, y en `.ge-card`/`.vul-card`/`.hu-card` el label no lleva `.fl-check`, así que **la palomita nunca se pintaba** (solo cambiaba el borde de la tarjeta). Afectaba también a page10 y page11 | añadido el selector con `--chk-color` | ✅ |

---

## PAGE `04` — Impacto en la salud

**Instrucción (corregida ✅):** `Registre los establecimientos de salud afectados y las necesidades de salud. Puede agregar varios establecimientos.`

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 4.1 | Header subsección | `Establecimientos de salud` + botón `Agregar` | `WizardSectionHeader` ✓ | verificar | ⬜ |
| 4.2 | Aviso | `Presiona "Agregar" para registrar cada establecimiento de salud afectado; puedes agregar varios.` 🔍 | `Presiona en agregar para registrar la afectación en un establecimiento de salud. Puedes agregar más de uno.` | **verificar literal** y alinear | 🔍 |
| 4.3 | Modal | `Localidad*`, `Nombre del establecimiento*`, `Nivel de atención`, `Nivel de daño`, personal afectado | ✓ | verificar labels/hints (`'0'`, `Escribe otras necesidades`, `Escribe observaciones`) | ⬜ |
| 4.4 | Necesidad de salud 1:1 | `Botiquín` / `Número de personas que requieren atención inmediata` / `Otras necesidades` / `Observaciones` | ✓ | copiar hints | ⬜ |
| 4.5 | Estado de foto (tarjeta) | `Foto OK` / `Sin foto — es importante sacar una foto` / `Tocar para capturar coordenadas y tomar la foto` / `Coordenadas: pendiente` | `WizardFotoItem` con textos propios | alinear literales | 🔍 |
| 4.6 | Eliminar | confirm `¿Eliminar establecimiento?` + `Se eliminará el registro de salud "«nombre»".` (`page04:215`) | estaba `¿Eliminar registro?` genérico | **copiado** | ✅ |
| 4.7 | Vacío | `No hay datos para guardar` | no existe (modal con `submit-disabled`) | decidir | ⚠️ |
| 4.8 | Gates | `Salud: complete el registro de necesidad de salud` + `Salud: agregue al menos un establecimiento` | ✓ | — | ✅ |
| 4.9 | APIs | `salud-establecimientos` + `necesidad-salud`, `DELETE` + foto | ✓ | — | ✅ |

---

## PAGE `05` — Impacto en infraestructuras

**Instrucción:** `Registre daños en vías, puentes e infraestructura pública.` ✅

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 5.1 | Subsección 1 | `Daños de vias y/o puentes` ← **sin tilde en "vias", literal** | `Vías y puentes` | copiar verbatim / decidir | ⬜ |
| 5.2 | Hints vias | `Ej: Tramo 1`, `Ej: 3.5`, `Ej: Maquinaria para despeje` | `Ej: Carretera a ...`, `0` | copiar | ⬜ |
| 5.3 | Subsección 2 | `Infraestructura pública` | ✓ | verificar | ⬜ |
| 5.4 | Hints infra | `Ej: San José`, `Ej: Biblioteca municipal`, `Ej: Requiere evaluación estructural` | `Ej: Central`, `Ej: Almacén…` | copiar | ⬜ |
| 5.5 | Modal vias | `Tipo de daño*` (Vía/Puente), `Tramo*`, `Km de daño`, nivel, observaciones | ✓ | verificar | ⬜ |
| 5.6 | Modal infra | `Comunidad*`, `Tipo de estructura*` (10 opciones + Otros), `Especifique`, nivel, obs | ✓ | verificar las 10 opciones | ⬜ |
| 5.7 | Eliminar | `¿Eliminar vía o puente?` / `¿Eliminar infraestructura?` con sus mensajes (`page05:343/360`) | confirm genérico | **copiado** | ✅ |
| 5.8 | Gate | `Infraestructura: agregue un tramo vial o una estructura` | ✓ | — | ✅ |
| 5.9 | APIs | `danos-viales` + `danos-infra-publica` | ✓ | — | ✅ |

---

## PAGE `06` — Impacto en servicios básicos

**Instrucción (corregida ✅):** `Indique el estado de los servicios básicos (agua, luz, alcantarillado, gas, telecomunicaciones).`

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 6.1 | Vacío | `No hay servicios básicos registrados.` (12, secundario) | no aplica (siempre hay 5) | ⚠️ | ⚠️ |
| 6.2 | Bloque por servicio | Card radio 12, `CheckboxListTile` con icono + label 13/**w700** | `.sv-card`/`.sv-row` con label 13/w700 ✓ | verificar | ⬜ |
| 6.3 | Labels canónicos | `Energía eléctrica`, `Agua potable`, `Alcantarillado`, `Gas domiciliario`, `Telecomunicaciones` | ✓ | — | ✅ |
| 6.4 | Al expandir | magnitud de daño, necesidades, observaciones (`Ej: Abastecimiento de agua`, `Ej: Fugas visibles`) | ✓ | verificar | ⬜ |
| 6.5 | Al desmarcar | limpia `danoParcial/danoTotal/necesidadesInmediatas/observaciones` | ✓ (`aplicarToggleServicio`) — **pero conserva foto/coords** | verificar contra `_servicioBlock:176-186` | 🔍 |
| 6.6 | Gate | `Servicios básicos: agregue al menos un servicio` | ✓ | — | ✅ |
| 6.7 | APIs | `servicios-basicos` + foto | ✓ | — | ✅ |

---

## PAGE `07` — Impacto en educación

**Instrucción:** `Registre unidades educativas afectadas, suspensión de clases y personal.` ✅

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 7.1 | Header | `Unidades educativas afectadas` + `Agregar` | `Unidades educativas` | alinear | ⬜ |
| 7.2 | Aviso | 🔍 literal | `Presiona en agregar para registrar una unidad educativa afectada…` | verificar | 🔍 |
| 7.3 | Modal | nombre, comunidad, checks (suspensión/pérdida/albergue), nivel de daño, estudiantes/profesores/administrativos, obs | ✓ | verificar labels + hints | ⬜ |
| 7.4 | Eliminar | `¿Eliminar unidad educativa?` + `Se eliminará el registro "«nombre»".` (`page07:229`) | genérico | **copiado** | ✅ |
| 7.5 | Aviso suma | mismo literal que 03/04/10 | ✓ | verificar | ⬜ |
| 7.6 | Gate | `Educación: agregue al menos una unidad educativa` | ✓ | — | ✅ |
| 7.7 | APIs | `unidades-educativas` | ✓ | — | ✅ |

---

## PAGE `08` — Impacto en viviendas

**Instrucción (corregida ✅):** `Registre viviendas con daño parcial y total.`

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 8.1 | Encabezado | icono `home_outlined` 20 + `Daños en viviendas` (15/w700) | ✓ `.viv-head` | verificar | ⬜ |
| 8.2 | Campos padre | `Localidad` (hint = nombre), `Necesidades inmediatas`, `Observaciones` | ✓ | verificar orden/hints | ⬜ |
| 8.3 | Contadores | `Total viviendas con daño total` (error) y `Total viviendas con daño parcial` (`#B26A00`), número 20px | ✓ derivados de hijas | verificar | ⬜ |
| 8.4 | Lista de hijas | abre `EdanViviendaSheet` | tiles `.viv-hija` + modal ✓ | verificar | ⬜ |
| 8.5 | Sheet (modal) | tipo **sin preselección** al crear, coordenadas (GPS en móvil / manuales en escritorio), foto **obligatoria** | ✓ | verificar | ⬜ |
| 8.6 | Validación | `Completá latitud y longitud válidas.` / `Completá: <faltantes>.` | ✓ | — | ✅ |
| 8.7 | Eliminar | `¿Eliminar vivienda?` + `Se quitará esta vivienda del detalle.` | ✓ | — | ✅ |
| 8.8 | **`seccionCompleta`** | 🔍→✅ **verificado**: la regla de Flutter es `danosVivienda.isNotEmpty` (`edan_resumen_page.dart:85`), **NO** exige hija | `danosVivienda.length > 0` | **ya coincidía**: la desalineación gate↔completitud existe en la propia app (gate pide ≥1 hija en `:446`); se conserva la paridad y no se "arregla" | ✅ |
| 8.9 | Restos legacy | — | `danoParcial/danoTotal` en `crearItem`, fallback de contadores, `EDITOR_TITULOS.vivienda` sin usar | limpiar | ⬜ |
| 8.10 | Gate | `Vivienda: agregue al menos una vivienda con daño` | ✓ | — | ✅ |
| 8.11 | APIs | `danos-vivienda` 1:1 + `viviendas[]`, `DELETE` sub-recurso, foto `tipo_entidad='vivienda'` | ✓ | probar end-to-end | ⬜ |
| 8.12 | Multi-padre legacy | doc "11" (311) tiene 2 padres, 0 hijas | parser lo soporta | conservar | ⚠️ |

---

## PAGE `09` — Impacto agropecuario

**Instrucción (corregida ✅):** `Registre daños en cultivos, pecuarios e infraestructura productiva. Cada ítem tiene su propio ID.`

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 9.1 | Subsección 1 | `Daños en Agricultura` / `Daños en agricultura` 🔍 | `Cultivos afectados` | verificar literal | 🔍 |
| 9.2 | Hints cultivo | `Seleccione un cultivo`, `Ej: 8`, `Ej: 3`, `Ej: Semillas, fertilizantes`, `Ej: Cultivo de maíz sin regadío` | `Seleccione un cultivo`, sin hints numéricos | copiar | ⬜ |
| 9.3 | Subsección 2 | `Daños en pecuarios` 🔍 | `Especies pecuarias afectadas` | verificar | 🔍 |
| 9.4 | Hints pecuario | `Seleccione una especie`, `Ej: Holstein`, `Ej: 40`, `Ej: 5`, `Ej: Concentrado, sal mineral, forraje` | parcial | copiar | ⬜ |
| 9.5 | Subsección 3 | `Infraestructura productiva` | ✓ | verificar | ⬜ |
| 9.6 | Modales | cultivo / especie / infra productiva | ✓ | verificar labels | ⬜ |
| 9.7 | Eliminar | `¿Eliminar cultivo?` / `¿Eliminar especie?` / `¿Eliminar infraestructura?` (`page09:640/657/674`) | genérico | **copiado** | ✅ |
| 9.8 | Vacío | `No hay datos para guardar` | no existe | decidir | ⚠️ |
| 9.9 | Gate | `Agropecuario: agregue al menos una fila en agricultura, pecuarios o infra productiva` | ✓ | — | ✅ |
| 9.10 | APIs | `GET /shared/cultivos`, `GET /shared/pecuario` + 3 secciones | ✓ | — | ✅ |

---

## PAGE `10` — Necesidades de protección

**Instrucción (corregida ✅):** `Registre la población vulnerable por sexo y la necesidad de apoyo psicológico.`

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 10.1 | Título | `Población vulnerable por grupo y sexo` | ✓ | — | ✅ |
| 10.2 | Subtítulo | `Marque los grupos vulnerables afectados y registre el número de personas según las categorías.` 🔍 | `…por grupo.` | verificar y copiar | 🔍 |
| 10.3 | Card | `#F8FAFC` / borde `#E2E8F0` / radio 10, label 13/**w700** | ✓ `.vul-card` | verificar | ⬜ |
| 10.4 | Campos | `N° Mujeres` (`Ej: 15`) + `N° Hombres` (`Ej: 10`), solo-mujeres oculta hombres | ✓ | verificar | ⬜ |
| 10.5 | `Total` | derivado (`mujeres + hombres`) 🔍 ¿editable o readonly? | readonly | verificar `_sincronizarTotal` | 🔍 |
| 10.6 | Toggles | `¿Requiere apoyo psicosocial?` / `¿Requiere reposición de documento de identidad?` (Sí/No, tri-estado) | ✓ | verificar | ⬜ |
| 10.7 | `Observaciones` | hint `Ej: Necesita acompañamiento` 🔍 | ✓ placeholder | verificar | 🔍 |
| 10.8 | Aviso suma | `La suma de personas vulnerables ($suma) supera el total de población afectada ($total). Verifica los datos antes de continuar.` | ✓ | verificar literal | ⬜ |
| 10.9 | Catálogo | 8 filas obligatorias ids 1-8 | ✓ `syncVulnerables` | verificar nombres | ⬜ |
| 10.10 | Gates | `Protección: agregue datos en al menos un grupo` + fallback `Faltan datos por completar en esta página` | ✓ | — | ✅ |
| 10.11 | APIs | `GET /edan/grupo-vulnerable` | ✓ | — | ✅ |

---

## PAGE `11` — Necesidades humanitarias

**Instrucción (corregida ✅):** `Marque las necesidades humanitarias de la localidad.`

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 11.1 | Título | `Ayuda humanitaria requerida` | ✓ | — | ✅ |
| 11.2 | Desc | `Marque las necesidades de ayuda humanitaria que requiere la población afectada.` | ✓ | — | ✅ |
| 11.3 | Label #2 | **`Refugio / vivienda`** (`edan_page11.dart:88`, y el resumen lo repite en `:914`) | estaba `Refugio y vivienda` | **corregido** | ✅ |
| 11.4 | Resto de labels | `Alimentos`, `Ropa de cama`, `Artículos de higiene`, `Artículos de cocina`, `Prendas de vestir`, `Herramientas`, `Almacenamiento de agua`, `Baños` | ✓ | — | ✅ |
| 11.5 | Campo al marcar | `_campoTitulo(titulo: 'Observaciones')` → **label `Observaciones`** + textarea 2 líneas con hint (`edan_page11.dart:274-286`) | solo textarea con placeholder | **label añadido** (`.hu-obs-titulo`) | ✅ |
| 11.6 | Card | `#F8FAFC` / borde `#E2E8F0` / radio 10, icono 20 con color propio | ✓ `.hu-card` | verificar colores por ítem | 🔍 |
| 11.7 | Gate | `Necesidades: complete el registro de necesidades humanitarias` | ✓ | — | ✅ |
| 11.8 | APIs | `necesidad-humanitaria` (1:1) | ✓ | — | ✅ |

---

## PAGE `13` — Responsable del formulario

**Instrucción (corregida ✅):** `Datos del responsable. Se completan automáticamente con los datos del usuario.`

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| 13.1 | Título de tarjeta | **`Datos del usuario registrado`** (14/w700) (`edan_page13.dart:70`) | `.resp-head` con icono + nombre + cargo | **cambiado** a `.resp-titulo` con el literal de la app | ✅ |
| 13.2 | Filas | `Nombre`, `Cargo`, `Teléfono`, `Carnet`, `Correo`, `Departamento`, `Provincia`, `Municipio`; **ancho label 100**, valor 13/w600 | mismos labels ✓ | verificar ancho/peso | ⬜ |
| 13.3 | Filas vacías | **no se pintan** (`SizedBox.shrink`, `:28`) | pintaban `'—'` | **filtradas** (`responsableFilas.filter(...)`) | ✅ |
| 13.4 | Nota | `La información del responsable se completa automáticamente con los datos del usuario que registra el formulario.` (12, secundario) | texto propio de la web (`…se toman del usuario autenticado…`) | **copiado literal** (`.resp-nota`) | ✅ |
| 13.5 | Estilos tarjeta | fondo `AppColors.background`, borde `AppColors.divider`, radio 12, padding 14 | `.resp-card` | verificar | ⬜ |
| 13.6 | Autorelleno | desde token: `nombre`, `cargo`, `celular`, `correo` (solo si vacíos) | `form.responsable` desde `auth` ✓ | verificar | ⬜ |
| 13.7 | Gate | sin gate propio; `seccionCompleta` = `nombre && cargo` | ✓ | verificar | ⬜ |
| 13.8 | API | ninguna | ninguna ✓ | — | ✅ |

---

## RESUMEN Y ENVÍO

**Instrucción:** `Revise el resumen de la información. Solo aquí puede enviar el formulario a "Enviado UGR".` ⬜ *pendiente*

| # | Elemento | Flutter (`edan_resumen_page.dart`) | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| R1 | Título | `Vista previa de la evaluación` (`:171`) | `Resumen y envío` | **cambiado** | ✅ |
| R2 | Subtítulo | `Solo lectura. Revise la información antes de enviar; puede volver a las secciones para modificar.` (`:184-185`) | `Revise la información antes de enviar el formulario.` | **copiado literal** | ✅ |
| R3 | Instrucción (tarjeta) | se pinta también en resumen (solo `intro` excluida, `edan_form_wizard.dart:1382`) | no se pintaba → **los 3 consejos de ayuda del resumen eran inalcanzables** | **añadida** (`pagina="resumen"` + Ayuda) | ✅ |
| R4 | Chip de sección | `Sección completada` / `Sección pendiente` | ✓ | verificar | ⬜ |
| R5 | Sección vacía | `Sección no marcada, actualmente sin datos, solo marque si es necesario.` (`:324-325`) | `Sin datos registrados.` | **copiado literal** | ✅ |
| R6 | Etiqueta de foto | `Fotografía de respaldo` | 🔍 | verificar | 🔍 |
| R7 | Footer | `Al presionar "Enviar", el formulario cambiará a estado "Enviado UGR".` **solo si `_puedeEnviar()`** (`:192`) | no existía | **añadido**, condicionado a `formularioCompleto` | ✅ |
| R8 | Colores por sección | `:350-379` | `RESUMEN_COLORS` | verificar | ⬜ |
| R9 | Gate de Enviar | tooltip `Faltan secciones por completar` + estado ∈ {1,4} | ✓ (`puedeEnviar`) | — | ✅ |
| R10 | Regla de completitud | `calcularSeccionesCompletas` (`edan_resumen_page.dart:30-53`) | `seccionCompleta` (`edanWizardRules.ts:342-388`) | **verificada sección por sección** → ver §"Verificación de completitud" | ✅ |

---

## VERIFICACIÓN DE BLOQUEOS ("Siguiente")

Comparación literal mensaje por mensaje entre
`temp-apprea/lib/services/edan_secciones_registry.dart` y
`src/utils/edanWizardRules.ts` (`bloqueosPaso`).

| Grupo | Flutter | Web | Resultado |
|---|---|---|---|
| Página 1 | 6 mensajes (`:483`, `:486`, `:489`, `:492`, `:495`, `:507`) | 6 mensajes (`:238-246`) | ✅ idénticos |
| Página 2 | 3 mensajes (`:513`, `:516`, `:519`) | 3 mensajes (`:252-256`) | ✅ idénticos |
| Secciones 1:N | `Población/Salud/Infraestructura/Servicios/Educación/Vivienda/Agropecuario/Protección` (`:412-:460`) | mismos 8 (`:262-:315`) | ✅ idénticos |
| Registros 1:1 | `Población: complete el registro de primera respuesta`, `Salud: …necesidad de salud`, `Necesidades: …necesidades humanitarias` (`:398-:402`) | los 3 presentes (`:264`, `:272`, `:321`) | ✅ idénticos |
| Vivienda | exige **≥1 hija**, no los contadores del padre (`:439-447`, bug 2026-11-02) | `alMenosUnaHija` (`:296-300`) | ✅ |
| Páginas sin gate | `intro`, `13` nunca bloquean (`:337`, `:474`) | `case 'intro'/'resumen'/'responsable' → []` (`:231-234`) | ✅ |
| Tooltip | 1 mensaje → ese texto; varios → `Faltan datos por completar en esta página` (`edan_form_wizard.dart:1410-1414`) | `tooltipBloqueo` | ✅ |

---

## VERIFICACIÓN DE COMPLETITUD (gate de "Enviar")

Regla de Flutter: `formularioCompleto(l)` = `calcularSeccionesCompletas(l).values.every(...)`
donde el mapa **solo incluye las claves de los grupos activos** (más `01`, `02`, `13` siempre).
En la web `formularioCompletoV2` itera los `steps` **visibles** (que ya dependen de `imp_*`)
y excluye `intro`/`resumen` — equivalencia correcta.

| Sección | Flutter | Web | Resultado |
|---|---|---|---|
| 01 | `nombre` + `idTipoEvento` (`:32`) | `!!nombre && id_tipo_evento > 0` | ✅ |
| 02 | cualquiera de los 3 totales > 0 (`:33-35`) | ídem | ✅ |
| 03 | `any(tieneDatosGlobales)` o primera respuesta con datos **y** `sumaGrupos ≤ total` (`:37`, `:62-65`) | ídem | ✅ |
| 04 | `establecimientos.length>0` o necesidad-salud con datos **y** `sumaPersonal + numeroPersonas ≤ total` (`:39-40`) | ídem | ✅ |
| 05 | viales o infra no vacío (`:41`) | ídem | ✅ |
| 06 | `any(s.tieneDatos)` con foto/coords (`:42`, modelo `:1051-1059`) | `servicioConDatos` replica las 8 condiciones | ✅ |
| 07 | `unidades.length>0` **y** `sumaUnidades ≤ total` (`:44`) | ídem | ✅ |
| 08 | `danosVivienda.length>0` (`:45`, `:84-86`) | ídem | ✅ |
| 09 | agricultura o pecuarios o infra productiva no vacíos (`:46`) | ídem | ✅ |
| 10 | `any(g.tieneDatos)` **y** `sumaProtección ≤ total` (`:48`, modelo `:1684-1690`) | `vulnerableConDatos` replica las 5 condiciones | ✅ |
| 11 | `necesidadHumanitaria.tieneDatos`: cualquier check o cualquier `obs_*` (`:49`, modelo `:2020-2032`) | `humanitariaConDatos` con las 9 + 9 claves | ✅ |
| 13 | `responsable.nombre` y `responsable.cargo` no vacíos (`:50-51`) | ídem | ✅ |

**Dos desviaciones intencionales (funcionalidad primero):**

1. `grupoEtarioConDatos` (web) también acepta **solo observaciones**; el
   `tieneDatosGlobales` de Flutter (`edan.dart:400-401`) mira solo
   heridos/fallecidos/desaparecidos. La web es más permisiva: un grupo con
   observación escrita no bloquea el envío. Se conserva así por criterio
   funcional.
2. En Flutter `_seccionCompleta('resumen')` devuelve **`false` siempre**
   (`edan_form_wizard.dart:577`), por lo que el badge de la tarjeta del
   resumen nunca dice "Completada". La web lo enlaza a `formularioCompleto`,
   que es el estado real del formulario.

---

## ENVÍO / GUARDADO / SALIDA

| # | Elemento | Flutter | Web actual | Acción | Estado |
|---|---|---|---|---|---|
| E1 | Diálogo | título `Confirmar envío`, icono `warning_amber_rounded` `#F59E0B`, cuerpo `La información será revisada para análisis. Corresponde hacer el documento legal del EDAN municipal por parte del UGR.\n\nEs información con declaración jurada.`, botones `Cancelar`/`Enviar` (verde `#4CAF50`) | ✓ (`:2589`) | verificar literal y colores | ⬜ |
| E2 | Guardar | vacío → `No se puede guardar un EDAN vacío. Complete al menos el nombre de la localidad y el tipo de evento.`; éxito → `Borrador guardado`; error → `No se pudo guardar: $causa` + acción `Copiar` | ✓ parcial (`TEXTOS.edanVacio`) | verificar todos | ⬜ |
| E3 | Salir con cambios | `¿Salir del formulario?` + `Tiene cambios sin guardar.`, botones `Cancelar` / `Salir sin guardar` / `Guardar y salir` (verde `#4CAF50`) | los 3 botones ya existían; título/mensaje adaptados | **alineado** | ✅ |
| E4 | Envío | `Formulario enviado a UGR` / mensajes de sin-conexión | `Formulario enviado a UGR` ✓ | verificar | ⬜ |
| E5 | Guardar icono | icono en AppBar con tooltip `Guardar borrador` | botón `Guardar borrador` ✓ | verificar | ⬜ |
| E6 | Indicador | `Paso N de M` + círculos + salto libre | ✓ | verificar | ⬜ |
| E7 | Navegación | `Anterior` / `Siguiente` / `Enviar`; swipe cerrado **si hay bloqueos** | ✓ (Siguiente deshabilitado + tooltip + línea de bloqueo) | verificar | ⬜ |
| E8 | IA flotante | `AsistenteIaFormFab` (`:1426-1433`) | no existe | **decidir alcance** | ⚠️ |
| E9 | Sin conexión | mensajes `Sin conexión: guardado como pendiente…` | no aplica (web siempre online) | decidir | ⚠️ |

---

## DECISIONES ABIERTAS (requieren tu OK)

| # | Pregunta | Mi recomendación |
|---|---|---|
| D-1 | ¿Conservar el literal `Deslice hacia la izquierda…` en la intro si en web no hay swipe? | **Resuelto:** se adapta a web (sin mencionar swipe); la funcionalidad manda |
| D-2 | ¿Corregir los typos de la app (`Mas adelante`, `categorias`, `vias`) o reproducirlos? | **Resuelto:** **no** se reproducen (criterio "funcionalidad primero, parecido no idéntico"); la web mantiene el español correcto |
| D-3 | ¿Pintar o no el texto de instrucción en la tarjeta? Flutter **no** lo pinta | **Resuelto:** se pinta (funcionalidad primero); única desviación intencional respecto a Flutter |
| D-4 | Fecha: `<input type="date">` nativo o replicar `dd/mm/aaaa` con picker | nativo (mejor UX en escritorio), salvo que exijas 1:1 |
| D-5 | ¿Traer la guía de ayuda con mascota (`imagen1-3.png`) o solo el botón `Ayuda` con lista? | traerla completa (es parte del diseño Flutter) |
| D-6 | ¿Incluir el FAB de IA (`AsistenteIaFormFab`)? | fuera de alcance por ahora (no hay contrato de API definido en el port) |
| D-7 | `No hay datos para guardar` (04/05/09): ¿lo añadimos? | sí, es validación literal de la app |

---

## REGISTRO DE CAMBIOS

| Fecha | Qué se hizo | Verificación |
|---|---|---|
| 2026-11-16 | Creado este documento de seguimiento | — |
| 2026-11-16 | **8 instrucciones corregidas** (03, 04, 06, 08, 09, 10, 11, 13) contra `edan_form_wizard.dart:259-563` | leído el fuente, editado en `ReporteFormView.vue` |
| 2026-11-16 | Page08 (vivienda) reescrita a 1 padre + N hijas | `vue-tsc` 0 errores + `vite build` exit 0 |
| 2026-11-16 | Helpers `esFormularioEditable` / `motivoNoEditable` en `edanWizardRules.ts` | creados, **aún sin usar** |
| 2026-11-16 | Bug corregido en payload: `coordenada_lat` usaba `coordenada_lon` como fallback | `edanPayloadV2.ts:624` |
| 2026-11-16 | **Transversal A**: `WizardSectionInstruction.vue` reescrita — icono de sección en vez de número, badge dinámico `Completada`/`Pendiente`, sin párrafo de instrucción (como Flutter), botón `Ayuda`; 12 llamadas migradas (`pagina=` + `:icono=`) | `vue-tsc` 0 errores + `vite build` exit 0 |
| 2026-11-16 | **Transversal B**: guía de ayuda — `src/utils/edanAyudas.ts` (31 consejos + 13 títulos verbatim), `WizardAyuda.vue` (mascota al azar, autocierre 8 s, cierre con Escape/click), imágenes a `public/personajes/imagen1-3.png` | `vue-tsc` 0 errores + `vite build` exit 0 |
| 2026-11-16 | Criterio reordenado por indicación del usuario: **funcionalidad > APIs > diseño** (parecido, no idéntico). Se **revierte** la ocultación del texto de instrucción (A4) porque empeoraba el llenado | — |
| 2026-11-16 | **Transversal C** (gating): guard en `guardarDraft` + botón "Guardar borrador" deshabilitado cuando `!puedeEditar` (evitaba PUT sobre un EDAN ya enviado); historial con `puedeEditarReporte`/`puedeEliminarReporte`; detalle con `puedeEditarReporte` + nota `motivoNoEditar`; `estadoNumReporte` normaliza estado vacío → 1 | verificado en vivo: 39/39 filas con `id_usuario`, `observacion_estado` presente; `vue-tsc` 0 + `vite build` exit 0 |
| 2026-11-16 | **Verificación de completitud** (gate de Enviar) sección por sección contra `calcularSeccionesCompletas`: 12/12 coinciden; 2 desviaciones intencionales documentadas | leído `edan_resumen_page.dart:28-100` + `edanWizardRules.ts:85-402` |
| 2026-11-16 | Diálogos de eliminación por tipo (4.6, 5.7, 7.4, 9.7) con título y mensaje de la app; salida alineada a `¿Salir del formulario?` + `Tiene cambios sin guardar.` | `vue-tsc` 0 + `vite build` exit 0 |
| 2026-11-16 | Page11: label `Refugio / vivienda` (11.3) + label `Observaciones` sobre el textarea (11.5) | verificado `edan_page11.dart:88` y `:274-286` |
| 2026-11-16 | Page13: título `Datos del usuario registrado`, filas vacías ocultas, nota literal de la app | verificado `edan_page13.dart:28,70,91-95` |
| 2026-11-16 | Intro: párrafo 2 adaptado + **caja 1** añadida (I4, I5) | `vue-tsc` 0 + `vite build` exit 0 |
| 2026-11-16 | Resumen: título/subtítulo/texto vacío/pie condicionados; **tarjeta de instrucción añadida** (antes los 3 consejos de ayuda del resumen eran inalcanzables) | verificado `edan_resumen_page.dart:171-198` y `edan_form_wizard.dart:1382` |
| 2026-11-16 | **Page00 (intro) auditada**: indicador, regla de completitud de la intro, tarjeta de instrucción oculta, cajas y textos → coincide; quedan I1/I2/I6 (tamaños) y la decisión del header (botón *Enviar* visible en page00, cuando en la app solo existe en la última página). FAB del asistente IA: **omitido por OK del usuario** | leído `edan_form_wizard.dart:262-266,556-667,1355-1423` + `edan_step_indicator.dart` + `edan_navigation_bar.dart` |
| 2026-11-16 | **Page01 — cascada de catálogos** (D8/D9/D10): `src/utils/catalogoCache.ts` (localStorage, sustituto del SQLite de la app) + `src/utils/catalogosRespaldo.ts` (21 tipos de localidad de `kTiposLocalidadId`, 4 grupos etarios, 8 vulnerables, `tipoLocalidadIdPorNombre`/`nombreCanonico` con la misma normalización de tildes) + `src/components/wizard/CatalogoAviso.vue` conectado en OT y evento | **30/30 checks** ejecutando el store real con adapter de axios stubbeado (envoltorio `{success,message,data}`); `vue-tsc` 0 errores en page01 + `vite build` exit 0 |
| 2026-11-16 | **Bug P0 corregido**: `cargarLugares()` solo corría en la rama de edición, así que en `/edanlocal/nuevo` "Nombre de lugar" no tenía opciones nunca. Ahora carga al montar (`initState` de la app, `edan_page01.dart:161`) y al abrir el panel; y si falta el municipio o cayó la red, el panel **dice el motivo** en vez de quedarse mudo | verificado en el fuente de la app y en `ReporteFormView.vue` (rama de montaje); compilación limpia |
| 2026-11-16 | Frecuencia de eventos persistida por usuario en localStorage (`edan:evento_frecuencia:<id>`, antes solo memoria de pestaña) + item huérfano para ids de evento obsoletos + campo `tipo_evento_nombre` en el modelo y en el parser | `src/utils/eventoFrecuencia.ts` con 6 checks de orden/top 5/desempate/basura; `vue-tsc` 0 |
| 2026-11-16 | Store de catálogos: `catch { lista = [] }` silencioso → `fallas` + `origen` visibles; `fetchCatalogs` ya no descarta los 3 catálogos por uno que falle; provincias/municipios **excluidos** de la caché (dependen de filtro) | test de cascada escenarios A-I |
| 2026-11-16 | **Page02 auditada campo a campo** contra `edan_page02.dart` (303 líneas, leído completo) | diferencias 2.3/2.6/2.7 corregidas; el resto ya coincidía |
| 2026-11-16 | Page02 — textos de la fuente del promedio: ahora el municipio **se nombra** (`… el del municipio Monte Pata (Censo 2024)`, `:132-135`) y rural sin nombre dice **`la comunidad`** (antes "el comunidad", `:124`) | checks 1.1-1.7 comparando el carácter por carácter contra el literal de la app |
| 2026-11-16 | Page02 — **divisor entero**: la app guarda el promedio con `.toInt()` (`edan_page01.dart:849`, `edan_page02.dart:86`), así que con 4.4 calcula sobre 4. Se trunca en `resolverPph` y en las 3 asignaciones del modelo. **Cambia números**: con pph 4.4 y población 75, antes 18 familias, ahora 19 (como la app) | checks 6.13-6.16 |
| 2026-11-16 | Page02 — borrar la población **limpia** familias calculadas (antes quedaba el valor viejo); entrada **solo dígitos** en los 3 campos (el `type=number` dejaba `.`, `-`, `e`; damnificadas usaba `v-model.number`); al reabrir un borrador ya no se pisa un valor guardado (la app solo autocalcula si el campo está vacío, `:91-93`) | checks 3.1-3.6 y 4.1-4.6 |
| 2026-11-16 | Page02 — `src/utils/censoMunicipioCache.ts`: cascada **RAM → localStorage → API** del promedio del municipio (`edan:censo_pph_municipio:<id>`, los mismos 5 campos que persiste el provider). Antes la web consultaba la red sin guardar, así que al recargar perdía el promedio real y caía al nacional 5 | checks 6.1-6.12 (incluye: promedio 0 no se cachea; sin caché y sin red → `null`) |
| 2026-11-16 | Page02 — definiciones con el concepto **en negrita** y tipografía de la app (título 12 px `#1976D2`, cuerpo 11 px `height 1.35`); `DEFINICIONES_PAGE02` divide `titulo`/`texto` sin perder literal | checks 5.1-5.8: `titulo + ': ' + texto` es idéntico al texto de la app |
| 2026-11-16 | Hallazgo no corregido (fuera de page02): existen **dos instancias axios** `apiV2` con el mismo `baseURL` y el mismo token — `src/api/config.ts:79-119` (la usa `censo.ts`) y `src/api/edanV2.ts:7` (la usan `catalogos.ts` y el cliente V2). Funcionalmente equivalentes, pero dupliquen el stub en las pruebas | inspectado al escribir el test (la primera versión dio `red=0`) |
| 2026-11-16 | **Page03 auditada en sus dos partes** contra `edan_page03.dart` (454 líneas, leído completo): parte 1 grupos etarios `:144-166`, parte 2 primera respuesta `:168-205`. Confirmado que es **una página con dos bloques**, no dos páginas | tabla 3.0-3.16 reescrita con evidencia |
| 2026-11-16 | Page03 — **bug de CSS que afectaba a 03, 10 y 11**: no existía ningún selector `:checked + .fl-check-indicator`, y en `.ge-card`/`.vul-card`/`.hu-card` el label no lleva la clase `.fl-check`, así que **la palomita nunca se pintaba llena** (solo cambiaba el borde de la tarjeta). Añadido con soporte de `--chk-color` por ítem | verificado leyendo todas las reglas de `.fl-check-indicator` del archivo (no había ninguna por `:checked`) |
| 2026-11-16 | Page03 — campos del grupo con **icono y color de la app** (heridos `#2563EB`, fallecidos `#C0392B`, desaparecidos `#8B5CF6`), entrada **solo-dígitos** (`onEnteroInput`), tarjeta `#F8FAFC` y título **w700**; aviso de suma **movido después** de las tarjetas como en la app (`:161-166`) | `CAMPOS_GRUPO_ETARIO` + tests 1.x/3.x/4.x |
| 2026-11-16 | Page03 — parte 2: título corregido a **`Necesidades de primera respuesta`** (decía «en» y con barra azul dentro de una tarjeta que la app no tiene), **colores por casilla** (`#2563EB`/`#059669`/`#EA580C`, icono siempre en su color como `:239`) y hint real `Ej: Recursos solicitados a la UGR` (el anterior estaba inventado) | tests 7.1-7.6 |
| 2026-11-16 | Page03 — verificada la **asimetría gate/badge**, que es de la app y no un descuido: el badge usa **OR** (`_seccionTieneDatos03`, `edan_resumen_page.dart:61-64`) mientras el "Siguiente" exige **ambas** partes. Mi test asumía AND en el badge y estaba mal; se corrigió el test, no el código | tests 8.1-8.5 y 8.2b; 34/34 en verde |
| 2026-11-16 | Page03 — payload verificado: 4 filas con ids **1-4** exactos (R3), `rango` ausente cuando hay id (R7) y `uuid_registro` **determinista** (R4, reproducible entre dos construcciones) | tests 9.1-9.6 sobre `construirPayloadV2` real |
| 2026-11-16 | Nota de estilo: `.wizard-page` ya es `flex-direction: column; gap: 14px`, así que **no se añaden márgenes** a los bloques de página (los que probé en page03 se sumaban al gap y aflojaban más que la app). Convención: espaciado por gap, márgenes solo internos | corregido antes de compilar |
