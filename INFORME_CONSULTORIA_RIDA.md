# Informe de Consultoría — Producto RIDA (Registro de Intervenciones y Ayuda Humanitaria)

**Proyecto:** SINAGER-SAT | REA · EDAN · RIDA
**Módulo:** RIDA — Registro de Intervenciones y Ayuda Humanitaria
**Versión del informe:** 1.0
**Fecha:** 2026-11-04
**Rama de trabajo:** `union-completa`

---

## 1. Resumen ejecutivo

El módulo **RIDA** (Registro de Intervenciones y Ayuda Humanitaria) es el componente del Sistema Nacional de Gestión de Riesgos (SINAGER-SAT) que gestiona la atención post-evento: desde la habilitación del evento RIDA a partir de un EDAN aprobado, hasta la entrega y cierre de la ayuda humanitaria. Incluye:

- Habilitación de eventos RIDA y creación de solicitudes de ayuda.
- Flujo de visaciones (5 niveles, cadena no estricta).
- Motor de Ayuda Humanitaria (7 niveles, secuencial) con motor de cálculo de artículos.
- Motor de cálculo de necesidades (propuesta).
- Generación de PDF del estimado de entrega.
- Administración de kits/reglas de cálculo.
- Bandejas por rol y control de acceso.

El frontend es una SPA en Vue 3 + TypeScript + Vite; el backend esperado es FastAPI + PostgreSQL.

---

## 2. Arquitectura

### 2.1 Stack tecnológico
| Componente | Tecnología |
|---|---|
| Frontend | Vue 3 + TypeScript + Vite |
| Estado | Pinia |
| Router | Vue Router 4 |
| Mapas | Leaflet + ArcGIS Satellite |
| HTTP | Axios |
| PDF | pdfmake + pdf-lib |
| Excel | xlsx |
| Gráficos | ECharts |
| Backend | FastAPI (Python) |
| Base de datos | PostgreSQL |

### 2.2 Arquitectura de componentes (RIDA)

```mermaid
graph LR
    subgraph Frontend
        V1[RidaEventosView]
        V2[RidaEventoDetailView]
        V3[SolicitudDetalleView]
        V4[DeterminacionArticulos]
        V5[DeterminacionNecesidades]
        V6[ReglaCalculoEditor]
        V7[ValidacionNecesidades]
    end
    subgraph API
        A1[ayudaHumanitariaService]
        A2[solicitudesService]
        A3[ridaNecesidadesService]
        A4[ridaEventosService]
    end
    subgraph Backend
        B1[FastAPI]
        B2[(PostgreSQL)]
    end
    V1 --> V2
    V2 --> V4
    V2 --> V5
    V3 --> V7
    V3 --> V5
    V4 --> A1
    V5 --> A1
    V6 --> A1
    V7 --> A3
    A1 --> B1
    A2 --> B1
    B1 --> B2
```

### 2.3 Estructura del frontend (RIDA)
```
src/
├── api/                    # servicios HTTP (ayudaHumanitaria, solicitudes, ridaNecesidades, ridaEventos, catalogosAdmin)
├── components/
│   ├── ayuda/              # DeterminacionArticulos, DeterminacionNecesidades, ReglaCalculoEditor, AprobacionAyudaTimeline, ...
│   ├── solicitudes/        # ValidacionNecesidades, SolicitudDamnificados, SolicitudDocumentosEdan, ...
│   ├── layout/             # AppLayout
│   └── motoria/            # ConfirmDialog
├── views/
│   ├── RidaEventosView.vue
│   ├── RidaEventoDetailView.vue
│   ├── SolicitudDetalleView.vue
│   ├── SolicitudesView.vue
│   ├── SolicitudesConsolidadoView.vue
│   ├── RidaFormularioDetailView.vue
│   ├── RidaPersonasView.vue
│   ├── RidaMunicipioResumenView.vue
│   ├── CensoPoblacionView.vue
│   └── ...
├── stores/                 # solicitudes, auth, catalogos, ayuda
├── types/                  # rida, ayudaHumanitaria, solicitud
├── utils/                  # solicitudes, bandejasRida, roles, exportExcelRida, exportConsolidadoMotor
└── services/               # ridaPdfMake, ridaReporteDatos
```

### 2.4 Jerarquía de datos

```mermaid
flowchart TD
    EDAN["EDAN aprobado"] --> RIDA["Evento RIDA"]
    RIDA --> FORM["Formulario (por localidad)"]
    FORM --> FAM["Familia"]
    FAM --> INT["Integrante"]
    FAM --> NEC["Necesidad registrada"]
    RIDA --> SOL["Solicitud (1 por municipio/modalidad)"]
    SOL --> MOT["Motor de aprobaciones (7 niveles)"]
    SOL --> DET["Detalle por paso"]
    MOT --> CALC["Motor de cálculo (artículos/necesidades)"]
```

```
EDAN (aprobado) → RIDA (evento) → Formulario (por localidad) → Familia → Integrante / Necesidad
RIDA → Solicitud (1 por municipio y modalidad) → Motor de aprobaciones → Detalle por paso
```

---

## 3. Roles y permisos

| Rol | id_rol | Acceso en RIDA |
|---|---|---|
| Superadmin | 1 | Total: eventos, solicitudes, ayuda humanitaria, kits, usuarios |
| Admin | 2 | Gestión de usuarios, reportes, kits |
| VIDECI Regional | 3 | Reportes y seguimiento regional |
| UGR Sectores | 4 | Seguimiento por sectores |
| UGR Gobernación | 5 | Seguimiento departamental |
| UGR Municipio | 6 | REA de su municipio + EDAN + creación de Responsables Locales + ayuda humanitaria |
| Responsable Local | 7 | Solo registro de reportes REA en su comunidad |

Los kits/reglas de cálculo solo son gestionables por roles 1 y 2.

---

## 4. Flujos principales

### 4.1 Habilitación del RIDA y creación de solicitud
1. EDAN aprobado → RIDA habilitado.
2. `RidaEventosView` lista eventos RIDA.
3. `RidaEventoDetailView` muestra detalle por evento y sus formularios.
4. Se suben 2 PDFs (Solicitud de asistencia + Informe de validación).
5. Se crea la solicitud (una por municipio/modalidad) y se envía a revisión.

### 4.2 Ciclo de vida de la solicitud (17 etapas, 8 grupos)
Las etapas se agrupan para el usuario en 8 grupos de proceso. Cada transición se dispara con `POST /rida/solicitudes/{id}/{accion}`.

### 4.3 Motor de visaciones RIDA (5 niveles, cadena no estricta)
Niveles: recepción, revisión, validación, autorización, cierre. Cadena no estricta (permite devolver con observación).

### 4.4 Motor de Ayuda Humanitaria (7 niveles, secuencial)

```mermaid
flowchart LR
    E[evaluacion] --> D[determinacion]
    D --> A[autorizacion]
    A --> AL[almacen]
    AL --> DES[despacho]
    DES --> ENT[entrega]
    ENT --> C[cierre]
    D -.->|devolver| E
    A -.->|devolver| D
```
evaluacion → determinacion → autorizacion → almacen → despacho → entrega → cierre
Secuencial: no se puede despachar antes de autorizar. Se puede devolver el nivel anterior con observación.

Pasos VIDECI:
| Paso | Nombre | Nivel del motor |
|---|---|---|
| 4 | Evaluación Nacional | `evaluacion` |
| 5 | Determinación de artículos | `determinacion` |
| 6 | Autorización | `autorizacion` |
| 7 | Almacén / orden de despacho | `almacen` + `despacho` |
| 8 | Entrega / acta de recepción | `entrega` |
| 9 | Cierre | `cierre` |

### 4.5 Bandejas por rol
Cada rol ve las solicitudes que le corresponden según su nivel en la cadena de aprobación.

---

## 5. Motor de cálculo de artículos (paso 5)

### 5.1 Concepto
El motor calcula los **artículos a entregar** a partir del empadronamiento (familias, integrantes, necesidades) y los **kits/reglas** configurados, con los **días de asistencia**.

```mermaid
flowchart TD
    P[Empadronamiento: familias, integrantes, necesidades] --> K[Kits activos (por prioridad)]
    K --> C{Criterio}
    C -->|POR_FAMILIA| F[Población = familias]
    C -->|POR_INTEGRANTE| I[Población = integrantes]
    C -->|POR_CONDICION_ESPECIAL| CE[Población = con condición]
    F --> Q[Cantidad = base × días × población]
    I --> Q
    CE --> Q
    Q --> R[Acotar min/máx + techo]
    R --> PV[Peso/Volumen = cantidad × unitario]
    PV --> OUT[CalculoPreview: calculados[], articulos[], localidades[]]
```

### 5.2 Modelo de kit (ReglaCalculoKit)
Campos principales:
- `criterio_aplicacion`: `POR_FAMILIA` / `POR_INTEGRANTE` / `POR_CONDICION_ESPECIAL`.
- `rango_edad_min_dias`, `rango_edad_max_dias` (edad en días).
- `requiere_gestante`, `requiere_discapacidad`, `sexo`.
- `dias_duracion` (null = 1 día).
- `redondeo`: solo `techo` (siempre hacia arriba).
- `prioridad`, `orden`, `activo`.
- `detalles[]`: `id_articulo`, `cantidad_base_diaria` (racián por persona/día), `cantidad_min`, `cantidad_max`.

### 5.3 Fórmula
```
Cantidad = cantidad_base_diaria × días × población_objetivo
           (acotada por cantidad_min/cantidad_max)
           redondeo siempre TECHO (ceil)

Peso total (kg)    = Cantidad × peso_unitario_kg
Volumen total (m³) = Cantidad × volumen_unitario_m3
```

Población objetivo según criterio:
- `POR_FAMILIA` → número de familias.
- `POR_INTEGRANTE` → número de integrantes.
- `POR_CONDICION_ESPECIAL` → integrantes que cumplen condición (gestante, discapacidad, edad, sexo).

Kits repetidos suman por artículo; mayor prioridad fija cantidad en artículos repetidos.

### 5.4 Endpoints
| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/{id}/motor-calculo/preview` | Calcula sin persistir |
| `POST` | `/{id}/motor-calculo` (`{forzar}`) | Calcula y persiste (`fuente='motor'`) |
| `PUT` | `/{id}/articulos/{id_articulo}` | Ajuste manual (`fuente='manual'`) |

### 5.5 Flujo en pantalla (DeterminacionArticulos)
1. **Calcular artículos** → preview (tablas de detalle y artículos).
2. **Editar** cantidad/observaciones (solo si persistido).
3. **Aplicar cálculo** → persiste.
4. **Aprobar determinación** → `PUT /aprobacion/determinacion`.

### 5.6 Transparencia
- `calculados[]`: una fila por detalle de kit (kit, artículo, base/día, días, población, cantidad, peso, volumen).
- `articulos[]`: total por artículo (kits repetidos suman).
- `localidades[]` (opcional): necesidad por localidad y artículo.

### 5.7 Editor de kits (ReglaCalculoEditor)
- Modal guiado con simulador en vivo (misma fórmula).
- Campos solo-UI (`codigo`, `descripcion`, `estrategia`) no se envían.
- Redondeo solo techo.

### 5.8 Archivos involucrados
| Archivo | Rol |
|---|---|
| `src/api/ayudaHumanitaria.ts` | `previewMotor`, `ejecutarMotor`, `parseMotor` |
| `src/types/ayudaHumanitaria.ts` | `CalculoPreview`, `CalculoDetalle`, `CalculoArticulo`, `ReglaCalculo` |
| `src/components/ayuda/DeterminacionArticulos.vue` | UI paso 5 |
| `src/components/ayuda/ReglaCalculoEditor.vue` | Editor de kits + simulador |
| `src/admin/catalogConfigs.ts` | Catálogo `reglasCalculo` |
| `src/views/CatalogosAdminView.vue` | Abre el editor |
| `src/views/RidaEventoDetailView.vue` | Orquesta motor + PDF |

---

## 6. Motor de cálculo de necesidades (propuesta)

### 6.1 Concepto
Generar las necesidades por familia/categoría/artículo a partir del empadronamiento y reglas de necesidad (kits con `tipo='NECESIDAD'`), en lugar de (o además de) las necesidades manuales del censo.

### 6.2 Endpoints propuestos
| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/{id}/motor-necesidades/preview` | Calcula sin persistir |
| `POST` | `/{id}/motor-necesidades` (`{forzar}`) | Calcula y persiste (`fuente='motor'`) |

### 6.3 Modelo de regla de necesidad
Extender `ReglaCalculoKit` con `tipo` (`NECESIDAD` | `ARTICULO`) y `categoria_ayuda`.

### 6.4 Respuesta (NecesidadesPreview)
```json
{
  "idSolicitud": 123,
  "persistido": false,
  "necesidades": [
    { "idFamilia": 12, "idLocalidad": 1, "localidad": "La Paz", "idArticulo": 7, "articulo": "Arroz", "categoria": "Alimentos", "cantidad": 1, "unidad": "kit", "fuente": "motor", "idRegla": 5 }
  ],
  "resumen": { "familias": 3, "articulosDistintos": 3, "unidades": 14 }
}
```

### 6.5 Implementación frontend
- `DeterminacionNecesidades.vue`: componente con calcular/aplicar, tabla, resumen, chip, mock.
- Conectado en `RidaEventoDetailView` y `SolicitudDetalleView`.
- `ValidacionNecesidades.vue`: sección de necesidades calculadas (limpiada de código muerto).

### 6.6 Conflicto manual vs motor
- `forzar=true`: sobrescribe manuales.
- `forzar=false`: solo inserta donde no hay manual.
- Recomendación: default `forzar=false`.

---

## 7. PDF del estimado de entrega

### 7.1 Flujo

```mermaid
sequenceDiagram
    participant U as Usuario
    participant V as RidaEventoDetailView
    participant M as Motor (backend)
    participant R as Reporte RIDA
    participant P as ridaPdfMake
    U->>V: Generar PDF del estimado
    V->>V: prepararMotor()
    V->>M: ejecutarMotor(id, forzar=true)
    M-->>V: CalculoPreview
    V->>R: reporteEvento(idEvento)
    R-->>V: censo por localidad
    V->>P: construirDatosMotorCalculo(reporte, calc)
    P-->>V: DatosMotorCalculo
    V->>P: descargarPdfMotorCalculo(datos)
    P-->>U: AH_Estimado_{codigo}.pdf
```

### 7.2 Construcción de datos
- Estimados por artículo: `porUnidad = total / población`.
- Consolidado por localidad: cruza censo (reporte RIDA) con artículos del motor.
- Por familia/integrante: distribuye según criterio.
- Categorías de necesidad: conteo de familias por categoría.

### 7.3 Estructura del PDF
1. Datos del expediente (RIDA, solicitud, municipio, departamento, días, fecha).
2. Resumen (localidades, familias, integrantes, artículos, unidades, días).
3. Consolidado por localidad (tabla).
4. Estimado por familia/integrante (tabla con "por unidad").
5. Necesidades por categoría (opcional).
6. Por localidad: tabla de familias con detalle estimado.

### 7.4 Archivos
| Archivo | Rol |
|---|---|
| `src/services/ridaPdfMake.ts` | `construirDatosMotorCalculo`, `construirDocMotorCalculo`, `descargarPdfMotorCalculo` |
| `src/views/RidaEventoDetailView.vue` | Orquesta motor + PDF |

---

## 8. Administración

### 8.1 Usuarios
- CRUD completo con asignación de roles.
- UGR Municipio solo puede crear Responsables Locales (rol 7) en su municipio.
- Ubicación geográfica con selects en cascada (departamento → provincia → municipio).

### 8.2 Catálogos
- Departamentos, provincias, municipios.
- Artículos de ayuda (`/rida/necesidades/cat-articulos`).
- Reglas de cálculo (kits) — roles 1 y 2.
- Estados RIDA, modalidades, etapas.

### 8.3 Motor IA / otros
- `MotorIaAdminView`, firma digital, documentos.

---

## 9. Base de datos y migraciones

### 9.1 Migración principal (`migrations/001_motor_necesidades.sql`)
- Añade `tipo` y `categoria_ayuda` a `regla_calculo_kit`.
- Añade `fuente` e `id_regla` a `rida_necesidad` y `solicitud_articulo`.
- Constraint de redondeo solo `techo`.
- Semilla de `cat_estado_rida`.
- Índices de soporte.

### 9.2 Stored procedures (propuestos)
- `sp_ResolverExpediente`, `sp_ListarFamiliasEvento`, `sp_EvaluarKit`.
- `sp_EjecutarMotorNecesidades`, `sp_EjecutarMotorCalculo`.

---

## 10. Backend (FastAPI) — ejemplos

### 10.1 Archivos de ejemplo
- `backend_example_motor.py`: endpoints de motor de necesidades y artículos, schemas, helpers.
- `backend_example_kits.py`: CRUD de kits con validación de redondeo.

### 10.2 Validaciones clave
- `dias_duracion` entero positivo.
- `cantidad_base_diaria` > 0.
- No duplicar artículo en dos detalles de un kit.
- Rangos de edad consistentes.
- Redondeo solo `techo`.
- Motor solo corre en etapa `EN_APROBACION` o posterior.

---

## 11. Tests

### 11.1 Frontend
- Build (`npm run build`) pasa sin errores de TypeScript.

### 11.2 Backend (propuestos)
- `tests/test_motor.py`: redondeo, aplicación de kits, fórmula de cantidad, acotación.
- (Pendiente) tests de endpoint con `TestClient`.

---

## 12. Pendientes y riesgos

1. Backend no expone aún `motor-necesidades` ni `motor-calculo` (endpoints propuestos).
2. La respuesta del motor no tiene schema en OpenAPI → frontend parsea de forma tolerante.
3. Volumen unitario no existe en `CatArticulo` documentado.
4. `dias_asistencia` global vs derivado de `dias_duracion` del kit — a confirmar.
5. Conflicto manual vs motor en necesidades — política a definir.
6. Tests de integración frontend-backend pendientes.

---

## 13. Capturas de pantalla (referencia)

> Las capturas se obtienen ejecutando `npm run dev` y navegando a las vistas indicadas. Se recomienda incluirlas en el informe final.

| # | Vista | Ruta | Qué muestra |
|---|---|---|---|
| 1 | Listado de eventos RIDA | `/sinagersat/rida/eventos` | Eventos habilitados, filtros |
| 2 | Detalle de evento RIDA | `/sinagersat/rida/evento/:id` | Formularios por localidad, fase de atención |
| 3 | Ayuda humanitaria (motor) | `/sinagersat/rida/evento/:id/ayuda-humanitaria` | Determinación de necesidades + artículos, autorización, despacho |
| 4 | Determinación de artículos | (embebido) | Tabla de detalle del cálculo y artículos editables |
| 5 | Editor de kits | Catálogos → Reglas del motor | Formulario guiado + simulador |
| 6 | Solicitud (detalle) | `/sinagersat/solicitud/:id` | Necesidades del censo + artículos del motor |
| 7 | Validación de necesidades | (embebido en solicitud) | Necesidades por familia + motor |
| 8 | PDF del estimado | (descarga) | `AH_Estimado_{codigo}.pdf` |

### 13.1 Diagrama de flujo del motor de cálculo (resumen)

```mermaid
flowchart TD
    A[Calcular artículos] --> B[Preview sin persistir]
    B --> C[Editar cantidades/observaciones]
    C --> D[Aplicar cálculo (persiste)]
    D --> E[Aprobar determinación]
    E --> F[Habilita autorización]
```

## 14. Anexo: archivos clave

| Archivo | Rol |
|---|---|
| `src/api/ayudaHumanitaria.ts` | Servicios HTTP del motor |
| `src/types/ayudaHumanitaria.ts` | Tipos del motor |
| `src/components/ayuda/DeterminacionArticulos.vue` | UI paso 5 (artículos) |
| `src/components/ayuda/DeterminacionNecesidades.vue` | UI motor de necesidades + mock |
| `src/components/ayuda/ReglaCalculoEditor.vue` | Editor de kits + simulador |
| `src/services/ridaPdfMake.ts` | PDF del estimado |
| `src/views/RidaEventoDetailView.vue` | Orquesta motor + PDF |
| `src/views/SolicitudDetalleView.vue` | Necesidades + artículos motor |
| `src/components/solicitudes/ValidacionNecesidades.vue` | Necesidades del censo |
| `src/admin/catalogConfigs.ts` | Catálogo de kits |
| `migrations/001_motor_necesidades.sql` | Migración BD |
| `backend_example_motor.py` | Ejemplo FastAPI motor |
| `backend_example_kits.py` | CRUD kits |
| `tests/test_motor.py` | Tests |
| `PROPUESTA_MOTOR_CALCULO_NECESIDADES.md` | Propuesta detallada |
| `INFORME_CONSULTORIA_RIDA.md` | Este informe |

---

**Fin del informe.**