<template>
  <div class="sinb-cadena">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Catálogos · SIN-B</p>
        <h1 class="sinb-page-title">Catálogos de la cadena biocultural</h1>
        <p class="sinb-page-sub">
          Cinco niveles en orden pedagógico: <strong>Grupo → Indicador natural → Característica → Comportamiento → Significado</strong>
        </p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <router-link to="/sinb/catalogos/otros?recurso=categoria" class="btn btn-ghost btn-sm">Categoría de pronóstico →</router-link>
        <router-link to="/sinb/catalogos/otros" class="btn btn-ghost btn-sm">Otros catálogos →</router-link>
      </div>
    </div>

    <!-- Selector de recurso: 5 píldoras en orden de la cadena -->
    <div class="cat-pils">
      <button
        v-for="(r, i) in recursos"
        :key="r.id"
        type="button"
        class="cat-pil"
        :class="{ active: r.id === activo }"
        @click="cambiarRecurso(r.id)"
      >
        <span class="cat-pil-num">{{ i + 1 }}</span>
        <span class="cat-pil-txt">{{ r.etiqueta }}</span>
        <span class="cat-pil-n">{{ (datos[r.id] || []).length }}</span>
      </button>
    </div>

    <div v-if="ok" class="wiz-ok" style="margin-bottom:16px">{{ ok }}</div>
    <div v-if="errorAviso" class="wiz-error" style="margin-bottom:16px">{{ errorAviso }}</div>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" :placeholder="recurso.placeholder" />
      </div>
      <span class="result-count">{{ filtradas.length }} de {{ filas.length }} registro{{ filas.length === 1 ? '' : 's' }}</span>
      <button v-if="escritura" type="button" class="btn btn-primary btn-sm" :disabled="cargando" @click="nuevo">
        + Nuevo {{ recurso.etiqueta.toLowerCase() }}
      </button>
      <span v-else class="sinb-badge sinb-badge-sindato">Solo lectura</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar el catálogo</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div class="sinb-table-wrap">
      <table class="sinb-table">
        <thead>
          <tr>
            <th v-for="col in recurso.columnas" :key="col.etiqueta">{{ col.etiqueta }}</th>
            <th style="width:150px">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(f, i) in visibles" :key="idDe(f) || String(pagina * TAM + i)">
            <td v-for="col in recurso.columnas" :key="col.etiqueta">
              <span v-if="col.badge" class="sinb-badge" :class="col.clase ? col.clase(f) : 'sinb-badge-sindato'">{{ col.valor(f) }}</span>
              <template v-else>{{ col.valor(f) }}</template>
            </td>
            <td class="cat-acciones">
              <button type="button" class="btn btn-ghost btn-sm" :disabled="!escritura || cargando" @click="editar(f)">Editar</button>
              <button type="button" class="btn btn-ghost btn-sm" :disabled="!escritura || cargando" @click="eliminar(f)">Eliminar</button>
            </td>
          </tr>
          <tr v-if="!visibles.length && !cargando && !error">
            <td :colspan="recurso.columnas.length + 1" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay registros de {{ recurso.etiqueta.toLowerCase() }} para la búsqueda actual.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
      <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina--">← Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++">Siguiente →</button>
      </div>
    </div>

    <!-- Panel de formulario (nuevo / editar) -->
    <div v-if="panel" class="wiz-card cat-form">
      <p class="sinb-kicker">{{ editando ? 'Editar' : 'Nuevo' }} · {{ recurso.etiqueta }}</p>
      <p class="cat-form-sub">{{ recurso.ayuda }}</p>

      <div v-if="errorForm" class="wiz-error">{{ errorForm }}</div>

      <div class="wiz-fields">
        <div class="wiz-field" v-for="(c, i) in recurso.campos" :key="c.key">
          <template v-if="c.tipo === 'select'">
            <label>{{ i + 1 }}. {{ c.etiqueta }} <span v-if="c.req" class="req">*</span></label>
            <select class="input" v-model="form[c.key]">
              <option value="">{{ c.vacio || '— Seleccione —' }}</option>
              <option v-for="o in c.opciones ? c.opciones() : []" :key="String(o.v)" :value="o.v">{{ o.t }}</option>
            </select>
            <p class="hint">{{ c.hint }}</p>
          </template>

          <template v-else-if="c.tipo === 'textarea'">
            <label>{{ i + 1 }}. {{ c.etiqueta }} <span v-if="c.req" class="req">*</span></label>
            <textarea class="input" rows="3" v-model="form[c.key]" :placeholder="c.ej || ''"></textarea>
            <p class="hint">{{ c.hint }}</p>
          </template>

          <template v-else-if="c.tipo === 'numero'">
            <label>{{ i + 1 }}. {{ c.etiqueta }} <span v-if="c.req" class="req">*</span></label>
            <input type="number" step="any" class="input" v-model="form[c.key]" :placeholder="c.ej || ''" />
            <p class="hint">{{ c.hint }}</p>
          </template>

          <template v-else-if="c.tipo === 'checkbox'">
            <label>{{ i + 1 }}. {{ c.etiqueta }}</label>
            <label class="cat-check">
              <input type="checkbox" v-model="form[c.key]" />
              <span>{{ c.check || c.etiqueta }}</span>
            </label>
            <p class="hint">{{ c.hint }}</p>
          </template>

          <template v-else>
            <label>{{ i + 1 }}. {{ c.etiqueta }} <span v-if="c.req" class="req">*</span></label>
            <input type="text" class="input" v-model="form[c.key]" :maxlength="c.max" :placeholder="c.ej || ''" />
            <p class="hint">{{ c.hint }}</p>
          </template>
        </div>
      </div>

      <div class="wizard-nav">
        <button type="button" class="btn btn-ghost" :disabled="guardando" @click="cerrarPanel">Cancelar</button>
        <div class="wiz-nav-right">
          <p class="wiz-falta" v-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
          <p class="wiz-falta wiz-falta-ok" v-else>✓ Listo para guardar</p>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="guardando || cargando || faltantes.length > 0"
            @click="guardar"
          >
            {{ guardando ? 'Guardando…' : cargando ? 'Cargando…' : editando ? 'Guardar cambios' : 'Crear ' + recurso.etiqueta.toLowerCase() }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useSinbAuthStore } from '../../stores/auth'
import {
  grupos,
  indicadoresNaturales,
  caracteristicas,
  comportamientos,
  significados,
  listarTodoCatalogo
} from '../../api/catalogos'
import type { CrudSinb } from '../../api/crud'
import { mensajeError } from '../../api/env'
import { puedeEscribir } from '../../utils/roles'

/* ═══ C6 — Catálogos de la cadena biocultural (Grupo → Indicador natural →
   Característica → Comportamiento → Significado).
   CRUD sobre /sinb/{recurso} con los schemas *Create/*Update del spec v2.
   Las listas de catálogo se traen COMPLETAS (listarTodoCatalogo) y la
   paginación/búsqueda son locales. ═══ */

interface Opcion { v: any; t: string }

interface Campo {
  key: string
  etiqueta: string
  tipo: 'texto' | 'textarea' | 'numero' | 'select' | 'checkbox'
  req: boolean
  hint: string
  ej?: string
  max?: number
  vacio?: string
  check?: string
  opciones?: () => Opcion[]
}

interface Columna {
  etiqueta: string
  valor: (f: any) => string
  badge?: boolean
  clase?: (f: any) => string
}

interface Recurso {
  id: string
  etiqueta: string
  ayuda: string
  ruta: string
  api: CrudSinb
  envoltorios: string[]
  placeholder: string
  columnas: Columna[]
  campos: Campo[]
}

/* ── Utilidades de presentación (defensivas: siempre devuelven texto) ── */
function texto(v: any, alt = '—'): string {
  if (v == null || v === '' || typeof v === 'object') return alt
  return String(v)
}

function etiquetaEstado(e: any): string {
  const mapa: Record<string, string> = { ACTIVO: 'Activo', INACTIVO: 'Inactivo', ELIMINADO: 'Eliminado' }
  return mapa[String(e ?? '').toUpperCase()] || texto(e)
}

function claseEstado(e: any): string {
  const v = String(e ?? '').toUpperCase()
  if (v === 'ACTIVO') return 'sinb-badge-verde'
  if (v === 'INACTIVO') return 'sinb-badge-medio'
  if (v === 'ELIMINADO') return 'sinb-badge-alto'
  return 'sinb-badge-sindato'
}

function idDe(f: any): string {
  if (!f || typeof f !== 'object') return ''
  if (f.id != null) return String(f.id)
  for (const k of Object.keys(f)) {
    const v = (f as any)[k]
    if (k.startsWith('id_') && typeof v === 'string' && v.includes('-')) return v
  }
  return ''
}

/* ── Catálogos padre (para los select de FK) ── */
const padres = reactive<Record<string, any[]>>({
  grupos: [],
  indicadores: [],
  caracteristicas: [],
  comportamientos: []
})

const ETIQ_PADRE: Record<string, string[]> = {
  grupos: ['nombre', 'codigo'],
  indicadores: ['nombre_comun', 'nombre_cientifico', 'codigo'],
  caracteristicas: ['caracteristica'],
  comportamientos: ['comportamiento']
}

function nombrePadre(clave: string, id: any, directo?: any): string {
  if (directo && typeof directo === 'object') {
    for (const k of ETIQ_PADRE[clave] ?? ['nombre']) if (directo[k]) return String(directo[k])
  } else if (directo != null && directo !== '') {
    return String(directo)
  }
  if (!id) return '—'
  const fila = (padres[clave] ?? []).find((x: any) => String(x?.id) === String(id))
  if (!fila) return '—'
  for (const k of ETIQ_PADRE[clave] ?? ['nombre']) if (fila[k]) return String(fila[k])
  return '—'
}

const opsGrupos = (): Opcion[] =>
  (padres.grupos ?? []).map((g: any) => ({ v: g.id, t: [g.nombre, g.codigo].filter(Boolean).join(' · ') || '—' }))

const opsIndicadores = (): Opcion[] =>
  (padres.indicadores ?? []).map((i: any) => ({
    v: i.id,
    t: [i.nombre_comun || i.nombre_cientifico, i.codigo].filter(Boolean).join(' · ') || '—'
  }))

const opsCaracteristicas = (): Opcion[] =>
  (padres.caracteristicas ?? []).map((c: any) => {
    const ind = nombrePadre('indicadores', c.id_indicador_natural, c.indicador)
    return { v: c.id, t: [texto(c.caracteristica, ''), ind === '—' ? '' : ind].filter(Boolean).join(' · ') || '—' }
  })

const opsComportamientos = (): Opcion[] =>
  (padres.comportamientos ?? []).map((c: any) => {
    const car = nombrePadre('caracteristicas', c.id_caracteristica, c.caracteristica)
    return { v: c.id, t: [texto(c.comportamiento, ''), car === '—' ? '' : car].filter(Boolean).join(' · ') || '—' }
  })

/* ── Recursos de la cadena (orden pedagógico) ── */
const recursos: Recurso[] = [
  {
    id: 'grupo',
    etiqueta: 'Grupo',
    ruta: '/sinb/grupo',
    api: grupos,
    envoltorios: ['grupo'],
    ayuda: 'Primer nivel: agrupa los indicadores que observa la comunidad (aves, plantas, mamíferos…).',
    placeholder: 'Buscar por código, nombre o descripción…',
    columnas: [
      { etiqueta: 'Código', valor: (f) => texto(f.codigo) },
      { etiqueta: 'Nombre', valor: (f) => texto(f.nombre) },
      { etiqueta: 'Descripción', valor: (f) => texto(f.descripcion) },
      { etiqueta: 'Estado', valor: (f) => etiquetaEstado(f.estado), badge: true, clase: (f) => claseEstado(f.estado) }
    ],
    campos: [
      {
        key: 'codigo', etiqueta: 'Código', tipo: 'texto', req: true, max: 20, ej: 'Ej. AVES',
        hint: 'Código único del grupo, máximo 20 caracteres. Ej. AVES, MAMIFEROS, PLANTAS.'
      },
      {
        key: 'nombre', etiqueta: 'Nombre', tipo: 'texto', req: true, ej: 'Ej. Aves',
        hint: 'Nombre del grupo tal como aparecerá en los formularios. Ej. Aves.'
      },
      {
        key: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', req: false,
        ej: 'Ej. Aves silvestres y domésticas del altiplano',
        hint: 'Qué reúne este grupo. Ej. “Aves silvestres y domésticas del altiplano”. Puede dejarse vacío.'
      }
    ]
  },
  {
    id: 'indicador',
    etiqueta: 'Indicador natural',
    ruta: '/sinb/indicador-natural',
    api: indicadoresNaturales,
    envoltorios: ['indicador_natural', 'indicador'],
    ayuda: 'Segundo nivel: el ser vivo o elemento de la naturaleza que se observa (pájaro, rana, hoja…).',
    placeholder: 'Buscar por código, nombre científico o nombre común…',
    columnas: [
      { etiqueta: 'Código', valor: (f) => texto(f.codigo) },
      { etiqueta: 'Nombre científico', valor: (f) => texto(f.nombre_cientifico) },
      { etiqueta: 'Nombre común', valor: (f) => texto(f.nombre_comun) },
      { etiqueta: 'Grupo', valor: (f) => nombrePadre('grupos', f.id_grupo, f.grupo ?? f.nombre_grupo) },
      { etiqueta: 'Estado', valor: (f) => etiquetaEstado(f.estado), badge: true, clase: (f) => claseEstado(f.estado) }
    ],
    campos: [
      {
        key: 'codigo', etiqueta: 'Código', tipo: 'texto', req: true, max: 20, ej: 'Ej. AV-001',
        hint: 'Código único del indicador, máximo 20 caracteres. Ej. AV-001.'
      },
      {
        key: 'nombre_cientifico', etiqueta: 'Nombre científico', tipo: 'texto', req: true, ej: 'Ej. Turdus fuscater',
        hint: 'Nombre científico en latín del indicador. Ej. Turdus fuscater.'
      },
      {
        key: 'nombre_comun', etiqueta: 'Nombre común', tipo: 'texto', req: false, ej: 'Ej. Mirlo real',
        hint: 'Nombre que la comunidad usa para nombrarlo. Ej. Mirlo real. Puede dejarse vacío.'
      },
      {
        key: 'id_grupo', etiqueta: 'Grupo', tipo: 'select', req: false, vacio: '— Sin grupo —',
        opciones: opsGrupos,
        hint: 'Grupo al que pertenece. Ej. Aves. Puede dejarse vacío.'
      },
      {
        key: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', req: false,
        ej: 'Ej. Ave de plumaje negro que habita en bosques y jardines',
        hint: 'Cómo se reconoce este indicador. Ej. “Ave de plumaje negro que habita en bosques y jardines”. Puede dejarse vacío.'
      },
      {
        key: 'requiere_consentimiento', etiqueta: 'Requiere consentimiento', tipo: 'checkbox', req: false,
        check: 'Sí, se necesita consentimiento de la comunidad',
        hint: 'Márquelo si para observar este indicador debe pedirse autorización previa. Por defecto no se requiere.'
      }
    ]
  },
  {
    id: 'caracteristica',
    etiqueta: 'Característica',
    ruta: '/sinb/caracteristica',
    api: caracteristicas,
    envoltorios: ['caracteristica'],
    ayuda: 'Tercer nivel: el atributo observable del indicador (color, canto, tamaño…).',
    placeholder: 'Buscar por característica o indicador…',
    columnas: [
      { etiqueta: 'Indicador', valor: (f) => nombrePadre('indicadores', f.id_indicador_natural, f.indicador ?? f.nombre_indicador) },
      { etiqueta: 'Característica', valor: (f) => texto(f.caracteristica) },
      { etiqueta: 'Estado', valor: (f) => etiquetaEstado(f.estado), badge: true, clase: (f) => claseEstado(f.estado) }
    ],
    campos: [
      {
        key: 'id_indicador_natural', etiqueta: 'Indicador natural', tipo: 'select', req: true,
        vacio: '— Seleccione el indicador —', opciones: opsIndicadores,
        hint: 'Indicador al que pertenece. Ej. Mirlo real · Turdus fuscater.'
      },
      {
        key: 'caracteristica', etiqueta: 'Característica', tipo: 'textarea', req: true, ej: 'Ej. Color del pecho',
        hint: 'Atributo que se observa. Ej. “Color del pecho”, “Canto al amanecer”, “Tamaño del nido”.'
      }
    ]
  },
  {
    id: 'comportamiento',
    etiqueta: 'Comportamiento',
    ruta: '/sinb/comportamiento',
    api: comportamientos,
    envoltorios: ['comportamiento'],
    ayuda: 'Cuarto nivel: qué hace o cómo se comporta el indicador observado.',
    placeholder: 'Buscar por comportamiento, característica o grupo…',
    columnas: [
      { etiqueta: 'Comportamiento', valor: (f) => texto(f.comportamiento) },
      { etiqueta: 'Característica', valor: (f) => nombrePadre('caracteristicas', f.id_caracteristica, f.caracteristica) },
      { etiqueta: 'Grupo', valor: (f) => nombrePadre('grupos', f.id_grupo, f.grupo ?? f.nombre_grupo) },
      { etiqueta: 'Estado', valor: (f) => etiquetaEstado(f.estado), badge: true, clase: (f) => claseEstado(f.estado) }
    ],
    campos: [
      {
        key: 'id_caracteristica', etiqueta: 'Característica', tipo: 'select', req: true,
        vacio: '— Seleccione la característica —', opciones: opsCaracteristicas,
        hint: 'Atributo del que surge el comportamiento. Ej. Color del pecho · Mirlo real.'
      },
      {
        key: 'id_grupo', etiqueta: 'Grupo', tipo: 'select', req: false, vacio: '— Sin grupo —',
        opciones: opsGrupos,
        hint: 'Grupo de referencia del comportamiento. Puede dejarse vacío.'
      },
      {
        key: 'comportamiento', etiqueta: 'Comportamiento', tipo: 'textarea', req: true,
        ej: 'Ej. Canta al amanecer después de la lluvia',
        hint: 'Qué hace el indicador. Ej. “Canta al amanecer después de la lluvia”, “Nidifica temprano”.'
      }
    ]
  },
  {
    id: 'significado',
    etiqueta: 'Significado',
    ruta: '/sinb/significado',
    api: significados,
    envoltorios: ['significado'],
    ayuda: 'Quinto nivel: lo que la comunidad interpreta de ese comportamiento (el sentido biocultural).',
    placeholder: 'Buscar por significado, comportamiento o categoría…',
    columnas: [
      { etiqueta: 'Significado', valor: (f) => texto(f.significado) },
      { etiqueta: 'Comportamiento', valor: (f) => nombrePadre('comportamientos', f.id_comportamiento, f.comportamiento) },
      { etiqueta: 'Categoría', valor: (f) => texto(f.categoria) },
      { etiqueta: 'Estado', valor: (f) => etiquetaEstado(f.estado), badge: true, clase: (f) => claseEstado(f.estado) }
    ],
    campos: [
      {
        key: 'id_comportamiento', etiqueta: 'Comportamiento', tipo: 'select', req: true,
        vacio: '— Seleccione el comportamiento —', opciones: opsComportamientos,
        hint: 'Comportamiento al que se asocia el significado. Ej. Canta al amanecer después de la lluvia.'
      },
      {
        key: 'id_grupo', etiqueta: 'Grupo', tipo: 'select', req: false, vacio: '— Sin grupo —',
        opciones: opsGrupos,
        hint: 'Grupo de referencia. Puede dejarse vacío.'
      },
      {
        key: 'significado', etiqueta: 'Significado', tipo: 'textarea', req: true,
        ej: 'Ej. Llueve en los próximos días',
        hint: 'Lo que la comunidad interpreta de ese comportamiento. Ej. “Llueve en los próximos días”.'
      },
      {
        key: 'categoria', etiqueta: 'Categoría', tipo: 'texto', req: false, ej: 'Ej. Clima',
        hint: 'Categoría opcional del significado. Ej. Clima, Agua, Cosecha. Puede dejarse vacío.'
      }
    ]
  }
]

/* ── Estado ── */
const TAM = 10
const auth = useSinbAuthStore()
const escritura = computed(() => puedeEscribir(auth.idRol))

const activo = ref('grupo')
const datos = reactive<Record<string, any[]>>({})
const cargados = reactive<Record<string, boolean>>({})
const cargando = ref(false)
const error = ref('')
const errorForm = ref('')
const errorAviso = ref('')
const ok = ref('')
const busqueda = ref('')
const pagina = ref(0)
const panel = ref(false)
const editando = ref('')
const guardando = ref(false)
const form = reactive<Record<string, any>>({})

const recurso = computed<Recurso>(() => recursos.find((r) => r.id === activo.value) ?? recursos[0])
const filas = computed<any[]>(() => datos[recurso.value.id] ?? [])

const filtradas = computed<any[]>(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return filas.value
  return filas.value.filter((f) => textosFila(recurso.value, f).some((s) => s.toLowerCase().includes(q)))
})
const paginas = computed(() => Math.max(1, Math.ceil(filtradas.value.length / TAM)))
const visibles = computed<any[]>(() => filtradas.value.slice(pagina.value * TAM, (pagina.value + 1) * TAM))

const faltantes = computed<string[]>(() => {
  const f: string[] = []
  for (const c of recurso.value.campos) {
    if (!c.req) continue
    const v = form[c.key]
    if (v == null || String(v).trim() === '') f.push(c.etiqueta)
  }
  return f
})

watch(busqueda, () => { pagina.value = 0 })

function textosFila(r: Recurso, f: any): string[] {
  const out: string[] = []
  for (const c of r.columnas) out.push(String(c.valor(f) ?? ''))
  for (const v of Object.values(f ?? {})) {
    if (v == null || typeof v === 'object') continue
    out.push(String(v))
  }
  return out
}

let relojOk = 0
function avisar(mensaje: string) {
  ok.value = mensaje
  window.clearTimeout(relojOk)
  relojOk = window.setTimeout(() => { ok.value = '' }, 5000)
}

let relojError = 0
function avisarError(mensaje: string) {
  errorAviso.value = mensaje
  window.clearTimeout(relojError)
  relojError = window.setTimeout(() => { errorAviso.value = '' }, 7000)
}

/* ── Carga de listas ── */
async function recargar() {
  const r = recurso.value
  cargando.value = true
  error.value = ''
  try {
    datos[r.id] = await listarTodoCatalogo(r.ruta)
    cargados[r.id] = true
  } catch (e) {
    datos[r.id] = []
    error.value = mensajeError(e)
  } finally {
    cargando.value = false
  }
}

function cambiarRecurso(id: string) {
  if (id === activo.value) return
  activo.value = id
  busqueda.value = ''
  pagina.value = 0
  cerrarPanel()
  if (cargados[id]) error.value = ''
  else recargar()
}

/* ── Panel de formulario ── */
function limpiarForm() {
  for (const k of Object.keys(form)) delete form[k]
  for (const c of recurso.value.campos) form[c.key] = c.tipo === 'checkbox' ? false : ''
}

function nuevo() {
  if (!escritura.value) return
  limpiarForm()
  editando.value = ''
  errorForm.value = ''
  panel.value = true
}

function desenvolver(d: any, envoltorios: string[]): any {
  if (d && typeof d === 'object' && !Array.isArray(d)) {
    for (const k of envoltorios) {
      const v = d[k]
      if (v && typeof v === 'object' && !Array.isArray(v)) return v
    }
  }
  return d && typeof d === 'object' ? d : {}
}

/** Nombres alternativos de la relación empaquetada en la respuesta. */
const REL_ALIAS: Record<string, string> = { indicador_natural: 'indicador', categoria_pronostico: 'categoria' }

/** Lee una FK tolerando formatos de respuesta: `id_grupo` plano o
    `grupo: { id, … }` empaquetado (depende de cómo el backend arme el GET). */
function valorRelacion(obj: any, key: string): any {
  if (!obj || typeof obj !== 'object') return undefined
  const directo = obj[key]
  if (directo != null && directo !== '') return directo
  if (!key.startsWith('id_')) return undefined
  const base = key.slice(3)
  const alias = REL_ALIAS[base] ?? base
  const rel = obj[alias] ?? obj[base]
  if (rel == null || rel === '') return undefined
  if (typeof rel === 'object') return rel.id ?? undefined
  return rel
}

function rellenar(obj: any) {
  for (const c of recurso.value.campos) {
    let v = c.tipo === 'select' ? valorRelacion(obj, c.key) : obj?.[c.key]
    if (c.tipo === 'checkbox') {
      form[c.key] = v === true || v === 1 || v === 'true'
      continue
    }
    if (v == null) v = ''
    form[c.key] = v
  }
}

async function editar(f: any) {
  if (!escritura.value) return
  const id = idDe(f)
  if (!id) {
    avisarError('No se pudo identificar el registro para editar.')
    return
  }
  const r = recurso.value
  // Precarga inmediata desde la fila de la tabla…
  limpiarForm()
  rellenar(f)
  editando.value = id
  errorForm.value = ''
  panel.value = true
  // …y refresco exacto con GET /sinb/{recurso}/{id}.
  cargando.value = true
  try {
    const d: any = await r.api.obtener(id)
    rellenar(desenvolver(d, r.envoltorios))
  } catch (e) {
    errorForm.value = `No se pudo cargar el registro para editar: ${mensajeError(e)}`
  } finally {
    cargando.value = false
  }
}

function cerrarPanel() {
  if (guardando.value) return
  panel.value = false
  editando.value = ''
  errorForm.value = ''
}

function armarBody(r: Recurso): Record<string, any> {
  const body: Record<string, any> = {}
  for (const c of r.campos) {
    const v = form[c.key]
    if (c.tipo === 'checkbox') {
      body[c.key] = v === true
      continue
    }
    if (c.tipo === 'numero') {
      const n = v === '' || v == null ? NaN : Number(v)
      body[c.key] = Number.isNaN(n) ? null : n
      continue
    }
    if (c.tipo === 'select') {
      body[c.key] = v === '' || v == null ? null : v
      continue
    }
    const s = typeof v === 'string' ? v.trim() : v
    body[c.key] = s === '' || s == null ? null : s
  }
  return body
}

async function guardar() {
  if (faltantes.value.length || guardando.value) return
  const r = recurso.value
  guardando.value = true
  errorForm.value = ''
  try {
    const body = armarBody(r)
    if (editando.value) {
      await r.api.actualizar(editando.value, body)
      avisar(`Cambios guardados en ${r.etiqueta.toLowerCase()} ✓`)
    } else {
      await r.api.crear(body)
      avisar(`${r.etiqueta} creado ✓`)
    }
    panel.value = false
    editando.value = ''
    await recargar()
  } catch (e) {
    errorForm.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}

async function eliminar(f: any) {
  if (!escritura.value) return
  const r = recurso.value
  const id = idDe(f)
  if (!id) {
    avisarError('No se pudo identificar el registro para eliminar.')
    return
  }
  const nombre = r.columnas.length ? r.columnas[0].valor(f) : id
  const seguro = window.confirm(
    `¿Eliminar "${nombre}" de ${r.etiqueta.toLowerCase()}?\nEsta acción no se puede deshacer.`
  )
  if (!seguro) return
  cargando.value = true
  error.value = ''
  try {
    await r.api.eliminar(id)
    avisar(`Se eliminó: ${nombre} ✓`)
    if (editando.value === id) cerrarPanel()
    await recargar()
  } catch (e) {
    avisarError(mensajeError(e))
  } finally {
    cargando.value = false
  }
}

onMounted(async () => {
  auth.asegurarCargado()
  recargar()
  const rs = await Promise.allSettled([
    listarTodoCatalogo('/sinb/grupo'),
    listarTodoCatalogo('/sinb/indicador-natural'),
    listarTodoCatalogo('/sinb/caracteristica'),
    listarTodoCatalogo('/sinb/comportamiento')
  ])
  padres.grupos = rs[0].status === 'fulfilled' ? rs[0].value : []
  padres.indicadores = rs[1].status === 'fulfilled' ? rs[1].value : []
  padres.caracteristicas = rs[2].status === 'fulfilled' ? rs[2].value : []
  padres.comportamientos = rs[3].status === 'fulfilled' ? rs[3].value : []
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }
.wiz-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 26px 28px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04); }
.wiz-fields { display: flex; flex-direction: column; gap: 18px; max-width: 560px; }
.wiz-field label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.wiz-field .input { width: 100%; padding: 10px 12px; font-size: 14px; border-radius: 10px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }
.wizard-nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--gray-100, #f3f4f6); flex-wrap: wrap; }
.wiz-nav-right { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.wiz-falta { font-size: 12.5px; color: #b45309; margin: 0; }
.wiz-falta-ok { color: var(--sinb-accent, #15803d); font-weight: 600; }
.wiz-ok { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }
.wiz-error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; border-radius: 10px; padding: 12px 16px; font-size: 14px; margin: 0 0 16px; }

.cat-pils { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 18px; }
.cat-pil {
  display: inline-flex; align-items: center; gap: 8px;
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 999px; padding: 8px 14px 8px 8px;
  font-size: 13px; font-weight: 700; color: var(--gray-600, #4b5563);
  cursor: pointer; transition: border-color .15s, box-shadow .15s, color .15s;
}
.cat-pil:hover:not(.active) { border-color: var(--sinb, #2ecc71); color: var(--sinb-accent, #15803d); }
.cat-pil.active { background: var(--sinb-50, #f0fdf4); border-color: var(--sinb, #2ecc71); color: var(--sinb-accent, #15803d); box-shadow: 0 1px 3px rgba(9, 13, 20, .06); }
.cat-pil-num {
  width: 22px; height: 22px; border-radius: 50%;
  background: var(--gray-100, #f3f4f6); color: var(--gray-500, #6b7280);
  font-size: 11.5px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center;
}
.cat-pil.active .cat-pil-num { background: var(--sinb-accent, #15803d); color: #fff; }
.cat-pil-n {
  background: var(--gray-100, #f3f4f6); border-radius: 999px;
  padding: 1px 8px; font-size: 11px; font-weight: 800; color: var(--gray-500, #6b7280);
}
.cat-pil.active .cat-pil-n { background: var(--sinb-100, #dcfce7); color: var(--sinb-accent, #15803d); }

.cat-form { margin-top: 20px; }
.cat-form-sub { font-size: 13px; color: var(--gray-500, #6b7280); margin: 0 0 20px; line-height: 1.5; max-width: 720px; }
.cat-form .wiz-error { margin-bottom: 18px; }
.cat-check { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; color: var(--gray-700, #374151); cursor: pointer; }
.cat-check input { width: 16px; height: 16px; accent-color: var(--sinb-accent, #15803d); }
.cat-acciones { white-space: nowrap; }
.cat-acciones .btn { margin-right: 6px; }

@media (max-width: 768px) {
  .wiz-fields { max-width: 100%; }
  .cat-pils { gap: 6px; }
}
</style>
