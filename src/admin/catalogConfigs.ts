export interface CampoCatalogo {
  key: string
  label: string
  tipo: 'text' | 'textarea' | 'number' | 'select' | 'bool' | 'json'
  requerido?: boolean
  opciones?: Array<{ value: any; label: string }>
  fuente?: 'departamentos' | 'provincias' | 'categoriasAyuda' | 'articulosAyuda' | 'tiposRehabilitacion'
  dependeDe?: string
  defecto?: any
  hint?: string
}

export interface ColumnaCatalogo {
  key: string
  label: string
  formato?: 'bool' | 'bytes'
  resolver?: (item: any) => string
}

export interface CatalogoDef {
  key: string
  label: string
  labelSingular: string
  grupo: string
  idField: string
  endpoint: string
  columnas: ColumnaCatalogo[]
  campos: CampoCatalogo[]
  nombreParaRegistro?: (item: any) => string
  soloLectura?: boolean
  /** Roles (además del superadmin) que pueden agregar, editar y eliminar. */
  rolesGestion?: number[]
}

/** Mapas de resolucion de nombres, poblados por la vista de catalogos al cargar dependencias. */
export const LOOKUPS = {
  categoriasAyuda: new Map<number, string>(),
  articulosAyuda: new Map<number, string>()
}

const opcionesCultivo = ['Cereales', 'Estimulantes', 'Frutales', 'Hortalizas', 'Industriales', 'Tuberculos', 'Forrajes']
  .map(g => ({ value: g, label: g }))

const opcionesPecuario = ['Ganado mayor', 'Ganado menor', 'Camélidos', 'Aves de corral', 'Piscicultura', 'Otros']
  .map(g => ({ value: g, label: g }))

export const CATALOGOS: CatalogoDef[] = [
  /* ═══════════ GEOLOGRAFA ═══════════ */
  {
    key: 'departamentos',
    label: 'Departamentos',
    labelSingular: 'Departamento',
    grupo: 'Geografía',
    idField: 'id',
    endpoint: '/shared/departamentos',
    columnas: [
      { key: 'id', label: 'ID' },
      { key: 'codigo_ine', label: 'Código INE' },
      { key: 'nombre', label: 'Nombre' }
    ],
    campos: [
      { key: 'codigo_ine', label: 'Código INE', tipo: 'text', requerido: true, hint: 'Código numérico oficial, ej. 01' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Nombre oficial, ej. Departamento de Chuquisaca' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id}`
  },
  {
    key: 'provincias',
    label: 'Provincias',
    labelSingular: 'Provincia',
    grupo: 'Geografía',
    idField: 'id',
    endpoint: '/shared/provincias',
    columnas: [
      { key: 'id', label: 'ID' },
      { key: 'codigo_ine', label: 'Código INE' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'id_departamento', label: 'Departamento', resolver: (i) => i.departamento?.nombre || i.departamento_nombre || String(i.id_departamento ?? '-') }
    ],
    campos: [
      { key: 'codigo_ine', label: 'Código INE', tipo: 'text', requerido: true, hint: 'Código numérico oficial, ej. 0110' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Nombre oficial, ej. Oropeza' },
      { key: 'id_departamento', label: 'Departamento', tipo: 'select', fuente: 'departamentos', requerido: true, hint: 'Seleccione el departamento al que pertenece la provincia' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id}`
  },
  {
    key: 'municipios',
    label: 'Municipios',
    labelSingular: 'Municipio',
    grupo: 'Geografía',
    idField: 'id',
    endpoint: '/shared/municipios',
    columnas: [
      { key: 'id', label: 'ID' },
      { key: 'codigo_ine', label: 'Código INE' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'id_departamento', label: 'Departamento', resolver: (i) => i.departamento?.nombre || i.departamento_nombre || String(i.id_departamento ?? '-') },
      { key: 'id_provincia', label: 'Provincia', resolver: (i) => i.provincia?.nombre || i.provincia_nombre || String(i.id_provincia ?? '-') }
    ],
    campos: [
      { key: 'codigo_ine', label: 'Código INE', tipo: 'text', requerido: true, hint: 'Código numérico oficial, ej. 011001' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Nombre oficial, ej. Sucre' },
      { key: 'id_departamento', label: 'Departamento', tipo: 'select', fuente: 'departamentos', requerido: true, hint: 'Seleccione primero el departamento' },
      { key: 'id_provincia', label: 'Provincia', tipo: 'select', fuente: 'provincias', dependeDe: 'id_departamento', requerido: true, hint: 'Se mostrarán solo las provincias del departamento elegido' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id}`
  },

  /* ═══════════ EDAN ═══════════ */
  {
    key: 'tiposEvento',
    label: 'Tipos de evento',
    labelSingular: 'Tipo de evento',
    grupo: 'EDAN',
    idField: 'id_tipo_evento',
    endpoint: '/edan/tipo-evento',
    columnas: [
      { key: 'id_tipo_evento', label: 'ID' },
      { key: 'grupo', label: 'Grupo' },
      { key: 'categoria', label: 'Categoría' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Tipo de evento, ej. Inundación, Sequía, Incendio' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Explique brevemente en qué consiste este tipo de evento' },
      { key: 'grupo', label: 'Grupo', tipo: 'text', defecto: '', hint: 'Agrupación del evento, ej. Hidrológico, Climatológico' },
      { key: 'categoria', label: 'Categoría', tipo: 'text', defecto: '', hint: 'Categoría del evento, ej. Natural, Tecnológico' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id_tipo_evento}`
  },
  {
    key: 'estados',
    label: 'Estados EDAN',
    labelSingular: 'Estado EDAN',
    grupo: 'EDAN',
    idField: 'id_estado',
    endpoint: '/edan/estados',
    columnas: [
      { key: 'id_estado', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'orden', label: 'Orden' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Estado del evento, ej. Activo, En proceso, Finalizado' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa qué significa este estado' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0, hint: 'Posición de visualización, ej. 1, 2, 3 (menor = primero)' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id_estado}`
  },
  {
    key: 'tiposLocalidad',
    label: 'Tipos de localidad',
    labelSingular: 'Tipo de localidad',
    grupo: 'EDAN',
    idField: 'id_tipo_localidad',
    endpoint: '/edan/tipo-localidad',
    columnas: [
      { key: 'id_tipo_localidad', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'orden', label: 'Orden' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Tipo de localidad, ej. Comunidad, Barrio, OTB' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa qué tipo de localidad es' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0, hint: 'Posición de visualización, ej. 1, 2, 3 (menor = primero)' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id_tipo_localidad}`
  },
  {
    key: 'localidadesEstado',
    label: 'Estados de localidad',
    labelSingular: 'Estado de localidad',
    grupo: 'EDAN',
    idField: 'id_edan_localidad_estado',
    endpoint: '/edan/localidades-estado',
    columnas: [
      { key: 'id_edan_localidad_estado', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'orden', label: 'Orden' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Estado de la localidad, ej. Registrada, Verificada, Atendida' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa qué significa este estado' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0, hint: 'Posición de visualización, ej. 1, 2, 3 (menor = primero)' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id_edan_localidad_estado}`
  },
  {
    key: 'gruposVulnerables',
    label: 'Grupos vulnerables',
    labelSingular: 'Grupo vulnerable',
    grupo: 'EDAN',
    idField: 'id_grupo_vulnerable',
    endpoint: '/edan/grupo-vulnerable',
    columnas: [
      { key: 'id_grupo_vulnerable', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true, hint: 'Código corto único, ej. GV-01' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Grupo vulnerable, ej. Mujeres embarazadas, Adultos mayores' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa al grupo y su situación de vulnerabilidad' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0, hint: 'Posición de visualización, ej. 1, 2, 3 (menor = primero)' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: disponible para usar en los reportes' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_grupo_vulnerable}`
  },
  {
    key: 'gruposEtarios',
    label: 'Grupos etarios',
    labelSingular: 'Grupo etario',
    grupo: 'EDAN',
    idField: 'id_grupo_etario',
    endpoint: '/edan/grupo-etario',
    columnas: [
      { key: 'id_grupo_etario', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true, hint: 'Código corto único, ej. GE-01' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Rango de edad, ej. 0-4 años, 5-17 años, 18-59 años' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa el grupo etario' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0, hint: 'Posición de visualización, ej. 1, 2, 3 (menor = primero)' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: disponible para usar en los reportes' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_grupo_etario}`
  },

  /* ═══════════ AGRICULTURA Y PECUARIA ═══════════ */
  {
    key: 'cultivos',
    label: 'Cultivos agrícolas',
    labelSingular: 'Cultivo',
    grupo: 'Agricultura y Pecuaria',
    idField: 'id',
    endpoint: '/shared/cultivos',
    columnas: [
      { key: 'id', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'grupo', label: 'Grupo' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Cultivo, ej. Maíz, Papa, Trigo, Quinua' },
      { key: 'grupo', label: 'Grupo', tipo: 'select', requerido: true, opciones: opcionesCultivo, hint: 'Seleccione el grupo agrícola al que pertenece el cultivo' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id}`
  },
  {
    key: 'pecuario',
    label: 'Especies pecuarias',
    labelSingular: 'Especie pecuaria',
    grupo: 'Agricultura y Pecuaria',
    idField: 'id',
    endpoint: '/shared/pecuario',
    columnas: [
      { key: 'id', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'grupo', label: 'Grupo' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Especie, ej. Ganado bovino, Oveja, Llama' },
      { key: 'grupo', label: 'Grupo', tipo: 'select', requerido: true, opciones: opcionesPecuario, hint: 'Seleccione el grupo pecuario al que pertenece la especie' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id}`
  },

  /* ═══════════ REPOSITORIO ═══════════ */
  {
    key: 'tiposDocumento',
    label: 'Tipos de documento',
    labelSingular: 'Tipo de documento',
    grupo: 'Repositorio',
    idField: 'id_tipo_documento',
    endpoint: '/repositorio/tipos',
    columnas: [
      { key: 'id_tipo_documento', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'activo', label: 'Activo', formato: 'bool' },
      { key: 'tamano_maximo_bytes', label: 'Tamaño máx.', formato: 'bytes' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true, hint: 'Código corto único, ej. REA_EDAN' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Nombre del tipo de documento, ej. Reporte EDAN Localidad' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Indique para qué se usa este tipo de documento' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0, hint: 'Posición de visualización, ej. 1, 2, 3 (menor = primero)' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: se puede adjuntar documentos de este tipo' },
      { key: 'requiere_versionado', label: 'Requiere versionado', tipo: 'bool', defecto: false, hint: 'Sí: el sistema guardará versiones históricas del documento' },
      { key: 'extensiones_permitidas', label: 'Extensiones permitidas', tipo: 'text', defecto: 'pdf', hint: 'Sin punto y separadas por coma, ej. pdf, jpg, png' },
      { key: 'tamano_maximo_bytes', label: 'Tamaño máximo (bytes)', tipo: 'number', defecto: 52428800, hint: 'Límite en bytes, ej. 52428800 = 50 MB, 10485760 = 10 MB' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_tipo_documento}`
  },

  /* ═══════════ SEGURIDAD ═══════════ */
  {
    key: 'roles',
    label: 'Roles',
    labelSingular: 'Rol',
    grupo: 'Seguridad',
    idField: 'id_rol',
    endpoint: '/usuarios/roles',
    columnas: [
      { key: 'id_rol', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Nombre del rol, ej. Super Administrador, Operador' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa qué puede hacer un usuario con este rol' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id_rol}`
  },
  {
    key: 'aplicaciones',
    label: 'Aplicaciones',
    labelSingular: 'Aplicación',
    grupo: 'Seguridad',
    idField: 'id_aplicacion',
    endpoint: '/usuarios/aplicaciones',
    columnas: [
      { key: 'id_aplicacion', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true, hint: 'Código corto único, ej. SINAGER_SAT' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Nombre de la aplicación, ej. Sistema de Gestión de Riesgos' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa la finalidad de la aplicación' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: la aplicación se encuentra operativa' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_aplicacion}`
  },
  {
    key: 'acciones',
    label: 'Acciones',
    labelSingular: 'Acción',
    grupo: 'Seguridad',
    idField: 'id_accion',
    endpoint: '/usuarios/acciones',
    columnas: [
      { key: 'id_accion', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true, hint: 'Código de la acción, ej. CREATE, READ, UPDATE, DELETE' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Nombre descriptivo, ej. Crear, Leer, Actualizar, Eliminar' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_accion}`
  },

  /* ═══════════ RIDA · NECESIDADES ═══════════ */
  {
    key: 'categoriasAyuda',
    label: 'Categorías de ayuda',
    labelSingular: 'Categoría de ayuda',
    grupo: 'RIDA',
    idField: 'id_categoria_ayuda',
    endpoint: '/rida/necesidades/cat-categorias',
    columnas: [
      { key: 'id_categoria_ayuda', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'n_articulos', label: 'Artículos' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', hint: 'Código corto único, ej. ALIM' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Ej. Alimentos, Higiene, Abrigo' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa la categoría de ayuda' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: disponible para registrar necesidades' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_categoria_ayuda}`
  },
  {
    key: 'articulosAyuda',
    label: 'Artículos de ayuda',
    labelSingular: 'Artículo de ayuda',
    grupo: 'RIDA',
    idField: 'id_articulo',
    endpoint: '/rida/necesidades/cat-articulos',
    columnas: [
      { key: 'id_articulo', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'id_categoria_ayuda', label: 'Categoría', resolver: (i) => i.categoria_nombre || i.categoriaNombre || String(i.id_categoria_ayuda ?? '-') },
      { key: 'unidad_de_medida', label: 'Unidad' },
      { key: 'peso_unitario_kg', label: 'Peso (kg)' },
      { key: 'costo_referencia_bs', label: 'Costo (Bs)' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'id_categoria_ayuda', label: 'Categoría', tipo: 'select', fuente: 'categoriasAyuda', requerido: true, hint: 'Categoría a la que pertenece el artículo' },
      { key: 'codigo', label: 'Código', tipo: 'text', hint: 'Código corto único, ej. ARR-1K' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Ej. Arroz 1 kg, Cobija polar' },
      { key: 'peso_unitario_kg', label: 'Peso unitario (kg)', tipo: 'number', hint: 'Peso por unidad en kilogramos' },
      { key: 'costo_referencia_bs', label: 'Costo de referencia (Bs)', tipo: 'number', hint: 'Costo estimado por unidad' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: disponible para registrar necesidades' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_articulo}`
  },
  {
    key: 'tiposSolicitud',
    label: 'Tipos de solicitud',
    labelSingular: 'Tipo de solicitud',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_modalidad',
    endpoint: '/rida/solicitudes/cat-modalidades',
    columnas: [
      { key: 'id_modalidad', label: 'ID' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Ej. Ayuda humanitaria, Rehabilitación' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea', hint: 'Describa en qué consiste este tipo de solicitud' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: disponible para crear solicitudes' }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id_modalidad}`
  },
  {
    key: 'reglasCalculo',
    label: 'Reglas del motor de cálculo (kits)',
    labelSingular: 'Regla de cálculo',
    grupo: 'RIDA',
    idField: 'id_regla',
    rolesGestion: [1, 2],
    endpoint: '/ayuda-humanitaria/reglas-calculo',
    columnas: [
      { key: 'id_regla', label: 'ID' },
      { key: 'nombre_regla', label: 'Nombre' },
      { key: 'criterio_aplicacion', label: 'Criterio' },
      { key: 'dias_duracion', label: 'Días' },
      { key: 'redondeo', label: 'Redondeo' },
      { key: 'prioridad', label: 'Prioridad' },
      { key: 'orden', label: 'Orden' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'nombre_regla', label: 'Nombre del kit', tipo: 'text', requerido: true, hint: 'Ej. Kit de alimentos por familia (30 días)' },
      { key: 'criterio_aplicacion', label: 'Criterio de aplicación', tipo: 'select', requerido: true, opciones: [
        { value: 'POR_FAMILIA', label: 'Por familia' },
        { value: 'POR_INTEGRANTE', label: 'Por integrante' },
        { value: 'POR_CONDICION_ESPECIAL', label: 'Por condición especial' }
      ], hint: 'Define cómo la población objetivo multiplica las cantidades' },
      { key: 'rango_edad_min_dias', label: 'Edad mínima (días)', tipo: 'number', hint: 'Opcional. Filtra integrantes por edad mínima en días' },
      { key: 'rango_edad_max_dias', label: 'Edad máxima (días)', tipo: 'number', hint: 'Opcional. Filtra integrantes por edad máxima en días' },
      { key: 'requiere_gestante', label: 'Solo gestantes', tipo: 'bool', defecto: false, hint: 'Sí: el kit aplica únicamente a personas gestantes' },
      { key: 'requiere_discapacidad', label: 'Solo con discapacidad', tipo: 'bool', defecto: false, hint: 'Sí: el kit aplica únicamente a personas con discapacidad' },
      { key: 'sexo', label: 'Sexo', tipo: 'select', opciones: [
        { value: '', label: 'Cualquiera' },
        { value: 'M', label: 'Masculino' },
        { value: 'F', label: 'Femenino' }
      ], hint: 'Opcional. Restringe el kit a un sexo' },
      { key: 'dias_duracion', label: 'Días de duración', tipo: 'number', hint: 'Días que cubre el kit. Deje vacío para 1 día' },
      { key: 'redondeo', label: 'Redondeo', tipo: 'select', defecto: 'techo', opciones: [
        { value: 'techo', label: 'Techo (siempre arriba)' }
      ], hint: 'Redondeo del resultado final. Siempre hacia arriba (techo).' },
      { key: 'prioridad', label: 'Prioridad', tipo: 'number', defecto: 100, hint: 'Menor = se evalúa antes y fija la cantidad en artículos repetidos' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 1, hint: 'Orden de presentación del kit' },
      { key: 'detalles', label: 'Artículos del kit (JSON)', tipo: 'json', requerido: true, hint: 'Arreglo: [{"id_articulo":1,"cantidad_base_diaria":0.25,"cantidad_min":1,"cantidad_max":null}]' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: el kit participa del cálculo' }
    ],
    nombreParaRegistro: (i) => i.nombre_regla || `#${i.id_regla}`
  },

  /* ─────────── RIDA · EMPADRONAMIENTO (solo lectura) ─────────── */
  {
    key: 'parentescos',
    label: 'Parentescos',
    labelSingular: 'Parentesco',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_parentesco',
    endpoint: '/rida/empadronamiento/cat-parentesco',
    columnas: [
      { key: 'id_parentesco', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_parentesco}`
  },
  {
    key: 'tiposAlbergue',
    label: 'Tipos de albergue',
    labelSingular: 'Tipo de albergue',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_cat_tipo_albergue',
    endpoint: '/rida/empadronamiento/cat-tipo-albergue',
    columnas: [
      { key: 'id_cat_tipo_albergue', label: 'ID' },
      { key: 'nombre', label: 'Nombre' }
    ],
    campos: [
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true }
    ],
    nombreParaRegistro: (i) => i.nombre || `#${i.id_cat_tipo_albergue}`
  },
  {
    key: 'tiposDiscapacidad',
    label: 'Tipos de discapacidad',
    labelSingular: 'Tipo de discapacidad',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_discapacidad',
    endpoint: '/rida/empadronamiento/cat-tipo-discapacidad',
    columnas: [
      { key: 'id_discapacidad', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'requiere_movilidad', label: 'Requiere movilidad', formato: 'bool' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'requiere_movilidad', label: 'Requiere movilidad', tipo: 'bool', defecto: false },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_discapacidad}`
  },
  {
    key: 'tiposDocumentoIdentidad',
    label: 'Tipos de documento de identidad',
    labelSingular: 'Tipo de documento de identidad',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_tipo_documento_identidad',
    endpoint: '/rida/empadronamiento/cat-tipo-documento-identidad',
    columnas: [
      { key: 'id_tipo_documento_identidad', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'orden', label: 'Orden' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0 },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_tipo_documento_identidad}`
  },

  /* ─────────── RIDA · EVENTO (solo lectura) ─────────── */
  {
    key: 'estadosEventoRida',
    label: 'Estados de evento RIDA',
    labelSingular: 'Estado de evento RIDA',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_estado_evento',
    endpoint: '/rida/evento/cat-estado-evento',
    columnas: [
      { key: 'id_estado_evento', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_estado_evento}`
  },

  /* ─────────── RIDA · SOLICITUDES (solo lectura) ─────────── */
  {
    key: 'etapasSolicitud',
    label: 'Etapas de solicitud',
    labelSingular: 'Etapa de solicitud',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_etapa',
    endpoint: '/rida/solicitudes/cat-etapas',
    columnas: [
      { key: 'id_etapa', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'orden', label: 'Orden' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0 },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_etapa}`
  },
  {
    key: 'requisitosSolicitud',
    label: 'Requisitos de solicitud',
    labelSingular: 'Requisito de solicitud',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_requisito',
    endpoint: '/rida/solicitudes/cat-requisitos',
    columnas: [
      { key: 'id_requisito', label: 'ID' },
      { key: 'id_modalidad', label: 'ID modalidad' },
      { key: 'orden', label: 'Orden' },
      { key: 'nombre_paso', label: 'Paso / requisito' },
      { key: 'instancia', label: 'Instancia' },
      { key: 'es_documento', label: 'Documento', formato: 'bool' },
      { key: 'es_hito_aprobacion', label: 'Hito aprobación', formato: 'bool' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'id_modalidad', label: 'ID modalidad', tipo: 'number', requerido: true },
      { key: 'orden', label: 'Orden', tipo: 'number', requerido: true },
      { key: 'nombre_paso', label: 'Paso / requisito', tipo: 'text', requerido: true },
      { key: 'instancia', label: 'Instancia', tipo: 'text', requerido: true },
      { key: 'es_documento', label: 'Es documento', tipo: 'bool', defecto: false },
      { key: 'es_hito_aprobacion', label: 'Es hito de aprobación', tipo: 'bool', defecto: false },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre_paso || `#${i.id_requisito}`
  },

  /* ─────────── RIDA · UMEE (solo lectura) ─────────── */
  {
    key: 'unidadesMilitares',
    label: 'Unidades militares',
    labelSingular: 'Unidad militar',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_unidad_militar',
    endpoint: '/rida/umee/cat-unidades-militares',
    columnas: [
      { key: 'id_unidad_militar', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'comando', label: 'Comando' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'comando', label: 'Comando', tipo: 'text' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_unidad_militar}`
  },

  /* ─────────── RIDA · REHABILITACIÓN Y RECONSTRUCCIÓN (CRUD) ─────────── */
  {
    key: 'unidadesMedida',
    label: 'Unidades de medida',
    labelSingular: 'Unidad de medida',
    grupo: 'RIDA',
    idField: 'id_unidad_medida',
    endpoint: '/rida/necesidades/cat-unidades-medida',
    columnas: [
      { key: 'id_unidad_medida', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'n_articulos', label: 'Artículos' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', hint: 'Código corto, ej. KG, LT, UND' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Ej. Kilogramo, Litro, Unidad' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_unidad_medida}`
  },
  {
    key: 'tiposRehabilitacion',
    label: 'Tipos de rehabilitación',
    labelSingular: 'Tipo de rehabilitación',
    grupo: 'RIDA',
    idField: 'id_tipo_rehabilitacion',
    endpoint: '/rida/necesidades/cat-tipos-rehabilitacion',
    columnas: [
      { key: 'id_tipo_rehabilitacion', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'modalidad_nombre', label: 'Modalidad' },
      { key: 'n_insumos', label: 'Insumos' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', hint: 'Código corto único' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Ej. Rehabilitación de viviendas' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea' },
      { key: 'id_modalidad', label: 'ID modalidad (opcional)', tipo: 'number', hint: 'ID de modalidad asociada, si corresponde' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_tipo_rehabilitacion}`
  },
  {
    key: 'insumosRehabilitacion',
    label: 'Insumos de rehabilitación',
    labelSingular: 'Insumo de rehabilitación',
    grupo: 'RIDA',
    idField: 'id_insumo',
    endpoint: '/rida/necesidades/cat-insumos-rehabilitacion',
    columnas: [
      { key: 'id_insumo', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'id_tipo_rehabilitacion', label: 'Tipo', resolver: (i) => i.tipo_nombre || String(i.id_tipo_rehabilitacion ?? '-') },
      { key: 'unidad_de_medida', label: 'Unidad' },
      { key: 'costo_referencia_bs', label: 'Costo ref. (Bs)' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'id_tipo_rehabilitacion', label: 'Tipo de rehabilitación', tipo: 'select', fuente: 'tiposRehabilitacion', requerido: true },
      { key: 'codigo', label: 'Código', tipo: 'text', hint: 'Código corto único' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'unidad_de_medida', label: 'Unidad de medida', tipo: 'text', hint: 'Ej. unidad, m2, kg' },
      { key: 'costo_referencia_bs', label: 'Costo de referencia (Bs)', tipo: 'number' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_insumo}`
  },

  /* ─────────── RIDA · AYUDA HUMANITARIA ─────────── */
  {
    key: 'estadosAyudaHumanitaria',
    label: 'Estados de ayuda humanitaria',
    labelSingular: 'Estado de ayuda humanitaria',
    grupo: 'RIDA',
    soloLectura: true,
    idField: 'id_estado_rida',
    endpoint: '/ayuda-humanitaria/estados',
    columnas: [
      { key: 'id_estado_rida', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'tono', label: 'Tono' },
      { key: 'orden', label: 'Orden' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'tono', label: 'Tono', tipo: 'text' },
      { key: 'orden', label: 'Orden', tipo: 'number', defecto: 0 },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_estado_rida}`
  },
  {
    key: 'parametrosPrioridad',
    label: 'Parámetros de prioridad (vulnerabilidad)',
    labelSingular: 'Parámetro de prioridad',
    grupo: 'RIDA',
    idField: 'id_parametro',
    endpoint: '/ayuda-humanitaria/parametros-prioridad',
    columnas: [
      { key: 'id_parametro', label: 'ID' },
      { key: 'clave', label: 'Clave' },
      { key: 'peso', label: 'Peso' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'clave', label: 'Clave', tipo: 'text', requerido: true, hint: 'Identificador único del parámetro (ej. GESTANTE, ADULTO_MAYOR)' },
      { key: 'peso', label: 'Peso', tipo: 'number', requerido: true, hint: 'Peso numérico para el cálculo de prioridad' },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.clave || `#${i.id_parametro}`
  },
  {
    key: 'zonasGeograficas',
    label: 'Zonas geográficas',
    labelSingular: 'Zona geográfica',
    grupo: 'RIDA',
    idField: 'id',
    endpoint: '/ayuda-humanitaria/zonas-geograficas',
    columnas: [
      { key: 'id', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'descripcion', label: 'Descripción' },
      { key: 'estado', label: 'Estado' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true, hint: 'Código único de la zona' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true },
      { key: 'descripcion', label: 'Descripción', tipo: 'textarea' },
      { key: 'altitud_media_m', label: 'Altitud media (m)', tipo: 'number' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id}`
  }
]