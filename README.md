# REA - Reporte de Eventos Adversos

Sistema web para el registro, monitoreo y gestión de Reportes de Eventos Adversos del programa SINAGER-SAT (Sistema Nacional de Gestión de Riesgos - Seguimiento de Accidentes de Tránsito).

## Descripción general

REA permite a los funcionarios del sistema registrar incidentes viales y de seguridad vial en tiempo real, con geolocalización GPS, fotografías adjuntas y clasificación por tipo de evento. Los datos fluyen desde el nivel local hasta el nivel central de planificación, permitiendo una toma de decisiones basada en información oportuna.

## Arquitectura

| Componente | Tecnología |
|------------|-----------|
| Frontend | Vue 3 + TypeScript + Vite |
| Estado | Pinia |
| Router | Vue Router 4 |
| Mapas | Leaflet + OpenStreetMap / ArcGIS Satellite |
| API HTTP | Axios |
| Backend | FastAPI (Python) |
| Base de datos | PostgreSQL |

## Roles del sistema

| Rol | Nivel de acceso |
|-----|----------------|
| **Superadmin** | Acceso total: usuarios, reportes de todo el sistema, configuración |
| **Admin** | Gestión de usuarios y reportes de todo el sistema |
| **VIDECI Regional** | Reportes y seguimiento a nivel regional |
| **UGR Sectores** | Reportes y seguimiento por sectores |
| **UGR Gobernación** | Reportes y seguimiento a nivel de gobernación |
| **UGR Municipio** | Reportes de su municipio registrado. Crea y administra Responsables Locales |
| **Responsable Local** | Registro de reportes en su comunidad asignada |

## Módulos principales

### Panel Principal (Dashboard)
- Resumen de estadísticas: total de reportes, enviados, en revisión, aprobados, cerrados y rechazados
- Gráfico de distribución por estado
- Listado de reportes recientes
- Accesos rápidos a crear reporte, historial y perfil
- Sección administrativa con vista de todos los reportes del sistema (solo admin/superadmin)
- Vista de reportes municipales (solo UGR Municipio)
- Botón de sincronización para obtener datos actualizados del servidor

### Mapa de Reportes
- Mapa interactivo con capa satelital (ArcGIS World Imagery) y etiquetas superpuestas
- Marcadores con colores según estado del reporte
- Tooltip al pasar el cursor mostrando el nombre de la comunidad
- Popup al hacer clic con información resumida: estado, evento, fecha y hora
- Pestañas de vista: Mapa y Listado
- Filtro de reportes sin coordenadas GPS
- Enlace directo a Google Maps desde cada marcador
- Marcadores de tamaño aumentado para mejor visibilidad

### Registro de Reportes
- Formulario con selección geográfica en cascada: Departamento → Provincia → Municipio
- Captura automática de coordenadas GPS (con opción manual)
- Selección de tipo de evento y categorías asociadas
- Adjuntar fotografía del evento
- Vista previa antes de enviar
- Estados del reporte: Enviado → En revisión → Aprobado / Rechazado → Cerrado

### Historial de Reportes
- Tabla con todos los reportes del usuario (o del municipio para UGR Municipio)
- Filtros por estado: Todos, Enviados, En revisión, Aprobados, Cerrados, Rechazados
- Búsqueda por comunidad, tipo de evento, descripción y ubicación
- Navegación al detalle de cada reporte

### Detalle del Reporte
- Información completa: comunidad, tipo de evento, fecha, hora, descripción
- Ubicación geográfica con mapa miniatura
- Fotografía adjunta (si existe)
- Coordenadas GPS exactas
- Estado actual y fecha de registro
- Opción de eliminar el reporte (si fue creado por el usuario actual)

### Gestión de Usuarios (Admin / Superadmin / UGR Municipio)
- Listado completo de usuarios del sistema (admin/superadmin) o del municipio (UGR Municipio)
- Crear, editar y activar/desactivar usuarios
- Asignación de roles con formulario completo: datos de acceso, datos personales y ubicación geográfica
- UGR Municipio solo puede crear Responsables Locales dentro de su municipio
- Campos geográficos prellenados y bloqueados para UGR Municipio

### Perfil de Usuario
- Visualización y edición de datos personales
- Estadísticas propias: reportes enviados, aprobados y cerrados
- Actualización de nombre, celular, comunidad y ubicación

## Estados de un reporte

```
Enviado → En revisión → Aprobado → Cerrado
                       ↘ Rechazado
```

1. **Enviado** - Reporte registrado, pendiente de revisión
2. **En revisión** - Siendo revisado por un administrador
3. **Aprobado** - Reporte verificado y aprobado
4. **Rechazado** - Reporte rechazado
5. **Cerrado** - Caso cerrado o resuelto

## Funcionalidades técnicas

- **Autenticación JWT**: Sesión segura con token Bearer
- **API REST**: Comunicación con el backend vía HTTP/HTTPS
- **Geolocalización**: Captura GPS con Leaflet, marcadores personalizados por estado
- **Diseño responsivo**: Sidebar colapsable, vista móvil adaptada
- **Carga progresiva**: El mapa carga tiles primero, luego los marcadores
- **Sincronización**: Botón para refrescar datos desde el servidor
- **Manejo de errores**: Mensajes específicos por tipo de error de red o API

## Requisitos previos

- Node.js >= 18
- npm o yarn
- Conexión a internet (sistema online-only)

## Instalación

```bash
# Clonar el repositorio
git clone <url-del-repositorio>

# Entrar al directorio
cd rea-web

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo
npm run dev
```

## Scripts disponibles

| Script | Descripción |
|--------|------------|
| `npm run dev` | Servidor de desarrollo con hot reload |
| `npm run build` | Build de producción (typecheck + vite build) |
| `npm run preview` | Vista previa del build de producción |

## Paleta de colores

| Elemento | Color | Uso |
|----------|-------|-----|
| Header | `#C0392B` | Barra superior (texto blanco) |
| Fondo | `#FEF2F2` | Fondo general (texto `#451a03`) |
| Footer | `#7F1D1D` | Pie de página (texto `#FEE2E2`) |
| Botones | `#991b1b` | Acciones principales (texto blanco) |

## Estructura del proyecto

```
rea-web/
├── public/images/          # Logos de instituciones
├── src/
│   ├── api/                # Servicios HTTP (auth, reportes, catalogos, usuarios)
│   ├── components/layout/  # AppLayout, AppFooter
│   ├── router/             # Rutas y guards de autenticación
│   ├── stores/             # Pinia stores (auth, reportes, catalogos)
│   ├── styles/             # Estilos globales
│   ├── types/              # Interfaces TypeScript
│   ├── utils/              # Helpers compartidos (estados)
│   └── views/              # Vistas del sistema
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## API Backend

El frontend se conecta a una API REST con los siguientes endpoints principales:

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/auth/login` | Autenticación y obtención de token |
| POST | `/auth/register` | Registro de nuevo usuario |
| GET | `/rea/reportes` | Listar reportes (con filtros) |
| GET | `/rea/reportes/mis-reportes` | Reportes del usuario actual |
| POST | `/rea/reportes` | Crear nuevo reporte |
| POST | `/rea/reportes/con-foto` | Crear reporte con fotografía |
| GET | `/rea/estados` | Listar estados disponibles |
| GET | `/usuarios/` | Listar usuarios |
| POST | `/usuarios/` | Crear usuario |
| PUT | `/usuarios/:id` | Actualizar usuario |

## Licencia

Proyecto interno - SINAGER-SAT
