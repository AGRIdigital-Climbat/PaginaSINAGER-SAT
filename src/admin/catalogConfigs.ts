export interface CampoCatalogo {
  key: string
  label: string
  tipo: 'text' | 'textarea' | 'number' | 'select' | 'bool' | 'json'
  requerido?: boolean
  opciones?: Array<{ value: any; label: string }>
  fuente?: 'departamentos' | 'provincias' | 'categoriasAyuda' | 'articulosAyuda'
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
    label: 'Reglas del motor de cálculo',
    labelSingular: 'Regla de cálculo',
    grupo: 'RIDA',
    idField: 'id_regla',
    endpoint: '/ayuda-humanitaria/reglas-calculo',
    columnas: [
      { key: 'id_regla', label: 'ID' },
      { key: 'codigo', label: 'Código' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'id_articulo', label: 'Artículo', resolver: (i) => LOOKUPS.articulosAyuda.get(Number(i.id_articulo)) || i.articulo_nombre || `#${i.id_articulo}` },
      { key: 'id_categoria_ayuda', label: 'Categoría', resolver: (i) => LOOKUPS.categoriasAyuda.get(Number(i.id_categoria_ayuda)) || i.categoria_nombre || (i.id_categoria_ayuda != null ? `#${i.id_categoria_ayuda}` : '-') },
      { key: 'base', label: 'Base' },
      { key: 'agregacion', label: 'Agregación' },
      { key: 'factor', label: 'Factor' },
      { key: 'cantidad_min', label: 'Cant. mín.' },
      { key: 'cantidad_max', label: 'Cant. máx.' },
      { key: 'redondeo', label: 'Redondeo' },
      { key: 'prioridad', label: 'Prioridad' },
      { key: 'activo', label: 'Activo', formato: 'bool' }
    ],
    campos: [
      { key: 'codigo', label: 'Código', tipo: 'text', requerido: true, hint: 'Código corto único, ej. REG-ARROZ' },
      { key: 'nombre', label: 'Nombre', tipo: 'text', requerido: true, hint: 'Ej. Ración de arroz por familia' },
      { key: 'id_articulo', label: 'Artículo', tipo: 'select', fuente: 'articulosAyuda', requerido: true, hint: 'Artículo cuya cantidad calcula esta regla' },
      { key: 'id_categoria_ayuda', label: 'Categoría de ayuda', tipo: 'select', fuente: 'categoriasAyuda', hint: 'Opcional: categoría del artículo' },
      { key: 'base', label: 'Base de cálculo', tipo: 'select', requerido: true, opciones: [
        { value: 'familia', label: 'Familia' },
        { value: 'integrante', label: 'Integrante' },
        { value: 'necesidad', label: 'Necesidad' }
      ], hint: 'Sobre qué entidad se aplica el cálculo' },
      { key: 'agregacion', label: 'Agregación', tipo: 'select', defecto: 'count', opciones: [
        { value: 'count', label: 'Conteo' },
        { value: 'sum', label: 'Suma' },
        { value: 'count_familias', label: 'Conteo de familias' }
      ], hint: 'Cómo se agrega el valor base' },
      { key: 'factor', label: 'Factor', tipo: 'number', defecto: 1, hint: 'Multiplicador aplicado al resultado' },
      { key: 'cantidad_min', label: 'Cantidad mínima', tipo: 'number', defecto: 0, hint: 'Mínimo garantizado (0 = sin mínimo)' },
      { key: 'cantidad_max', label: 'Cantidad máxima', tipo: 'number', hint: 'Deje vacío para sin tope' },
      { key: 'redondeo', label: 'Redondeo', tipo: 'select', defecto: 'techo', opciones: [
        { value: 'ninguno', label: 'Ninguno' },
        { value: 'techo', label: 'Techo' },
        { value: 'piso', label: 'Piso' }
      ], hint: 'Redondeo del resultado final' },
      { key: 'prioridad', label: 'Prioridad', tipo: 'number', defecto: 100, hint: 'Menor = se evalúa antes' },
      { key: 'condiciones', label: 'Condiciones (JSON)', tipo: 'json', hint: 'Arreglo de condiciones, ej. [{"campo":"edad","op":">=","valor":60}]' },
      { key: 'activo', label: 'Activo', tipo: 'bool', defecto: true, hint: 'Sí: la regla participa del cálculo' }
    ],
    nombreParaRegistro: (i) => i.nombre || i.codigo || `#${i.id_regla}`
  }
]