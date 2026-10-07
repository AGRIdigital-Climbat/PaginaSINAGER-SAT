<template>
  <div class="sinb-avisos">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Avisos (hasta 3 días)</h1>
        <p class="sinb-page-sub">Alertas inmediatas por comunidad: se emiten y vencen en horas, <strong>máximo 3 días (72 h)</strong> · ver en el <strong>Mapa</strong> (coropleta por municipio + marcadores por comunidad) o en la <strong>Tabla de datos</strong> · alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
      </div>
    </div>

    <!-- Pestañas Mapa | Tabla de datos (la selección viaja en ?tab=) -->
    <div class="sinb-tabs">
      <button
        v-for="t in TABS"
        :key="t"
        type="button"
        class="sinb-tab"
        :class="{ active: tab === t }"
        @click="cambiarTab(t)"
      >{{ t }}</button>
    </div>

    <!-- Filtros de estado COMUNES a ambas pestañas: Activos · Vencidos · Todas
         (→ GET /sinb/avisos?vigente=true|false|—).
         En la pestaña Tabla van en esta fila; en la pestaña Mapa se pintan
         SOBRE el mapa, en la misma fila del buscador de municipios. -->
    <div v-if="tab === 'Tabla de datos'" class="avisos-estado">
      <div class="avisos-estado-chips">
        <button
          v-for="e in ESTADOS"
          :key="e.k"
          type="button"
          class="avisos-chip"
          :class="{ on: estadoSel === e.k }"
          @click="cambiarEstado(e.k)"
        >{{ e.label }}</button>
      </div>
      <select class="input avisos-tsel" v-model="tiempo" @change="pagina = 0"
        title="Mostrar avisos según su fecha de emisión">
        <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">Tiempo: {{ o.t.toLowerCase() }}</option>
      </select>
      <span class="result-count avisos-estado-total">{{ resumenEstado }}</span>
    </div>

    <div v-if="ok" class="sinb-ok-msg" style="margin-top:16px">{{ ok }}</div>

    <!-- ═══ PESTAÑA: MAPA ═══ -->
    <section v-show="tab === 'Mapa'" class="avisos-seccion">
      <div class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Mapa nacional — avisos por municipio y comunidad</span>
        </div>
        <SinbMapaAvisos :avisos="itemsFiltradas" :cargando="cargando" :error="error"
          :estado-label="estadoLabel" @reintentar="recargar">
          <!-- Chips de Estado SOBRE el mapa, en la fila del buscador -->
          <template #controles>
            <div class="avisos-estado-chips">
              <button
                v-for="e in ESTADOS"
                :key="e.k"
                type="button"
                class="avisos-chip"
                :class="{ on: estadoSel === e.k }"
                @click="cambiarEstado(e.k)"
              >{{ e.label }}</button>
            </div>
            <select class="mapa-sel" v-model="tiempo" @change="pagina = 0"
              title="Mostrar avisos según su fecha de emisión">
              <option v-for="o in OPCIONES_TIEMPO" :key="o.v" :value="o.v">Tiempo: {{ o.t.toLowerCase() }}</option>
            </select>
          </template>
        </SinbMapaAvisos>
      </div>
    </section>

    <!-- ═══ PESTAÑA: TABLA DE DATOS ═══ -->
    <section v-show="tab === 'Tabla de datos'" class="avisos-seccion">
      <!-- Filtros geo: sólo aquí (el mapa queda siempre nacional) -->
      <SinbFiltrosGeo @cambio="onGeoChange" />

      <div v-if="error" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudieron cargar los avisos</p>
        <p class="empty-state-text">{{ error }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
      </div>

      <div class="toolbar">
        <div class="search-box">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por mensaje, comunidad o municipio…" />
        </div>
        <span class="result-count">{{ filasTabla.length }} aviso{{ filasTabla.length === 1 ? '' : 's' }}</span>
      </div>

      <div class="sinb-table-wrap">
        <table class="sinb-table">
          <thead>
            <tr>
              <th>Emisión</th>
              <th>Comunidad</th>
              <th>Cód. comunidad</th>
              <th>Municipio</th>
              <th>Cód. INE</th>
              <th>Categoría</th>
              <th>Mensaje</th>
              <th>Vigencia (h)</th>
              <th>Estado</th>
              <th style="width:110px">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in paginaFilas" :key="clave(a)">
              <td class="col-emision">{{ fechaHora(emision(a)) }}</td>
              <td class="col-com-nom">{{ texto(nombreComunidad(a)) }}</td>
              <td class="col-cod">{{ texto(a.codigo_comunidad) }}</td>
              <td>{{ texto(a.nombre_municipio ?? a.municipio_nombre ?? a.municipio ?? a.id_municipio) }}</td>
              <td class="col-cod">{{ ineMunicipio(a) }}</td>
              <td>{{ nombreCategoria(a) }}</td>
              <td><span class="celda-trunca" :title="texto(a.mensaje)">{{ texto(a.mensaje) }}</span></td>
              <td>{{ horas(a) }}</td>
              <td>
                <span class="sinb-badge" :class="esVigente(a) ? 'sinb-badge-verde' : 'sinb-badge-sindato'">
                  {{ esVigente(a) ? 'Vigente' : 'Vencido' }}
                </span>
              </td>
              <td>
                <div class="acciones">
                  <!-- Sólo el creador puede eliminar y sólo mientras el aviso esté vigente -->
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm"
                    :disabled="!idAviso(a) || !puedeEliminar(a) || !!eliminando"
                    :title="motivoNoEliminar(a)"
                    @click="eliminar(a)"
                  >{{ eliminando && eliminando === idAviso(a) ? 'Quitando…' : 'Eliminar' }}</button>
                </div>
              </td>
            </tr>
            <tr v-if="!paginaFilas.length && !cargando && !error">
              <td colspan="10" style="text-align:center;color:var(--gray-400);padding:28px">
                No hay avisos para los filtros seleccionados.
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
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbMapaAvisos from '../../components/mapa/SinbMapaAvisos.vue'
import { listarTodosAvisos, avisos } from '../../api/avisos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { getComunidades } from '../../api/shared'
import { getMunicipiosGeoJson } from '../../../utils/geojsonCache'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'
import { OPCIONES_TIEMPO, corteISO, enVentana } from '../../utils/filtroTiempo'

/* ═══ Avisos (horas, máx. 3 días) con pestañas Mapa | Tabla de datos.
   · Estado (Activos · Vencidos · Todas) → GET /sinb/avisos?vigente=… — COMÚN
     a ambas pestañas; el endpoint limita limit≤100 y devuelve total:null, así
     que listarTodosAvisos pagina hasta agotar y el resto se filtra en cliente.
   · Mapa: SinbMapaAvisos (coropleta por cantidad + marcadores por comunidad,
     siempre vista nacional); el popup resalta el NOMBRE de la comunidad.
   · Tabla: filtros geo + búsqueda + paginación en CLIENTE (id_departamento/
     id_provincia NO filtran en el backend — se aplican con el GeoJSON de
     municipios). Nombre de comunidad e INE municipal resueltos con
     GET /shared/comunidades (cacheado por municipio). ═══ */

const TABS = ['Mapa', 'Tabla de datos'] as const
type Tab = typeof TABS[number]

const ESTADOS = [
  { k: 'activos', label: 'Activos' },
  { k: 'vencidos', label: 'Vencidos' },
  { k: 'todas', label: 'Todas' }
] as const
type EstadoSel = typeof ESTADOS[number]['k']

const TAM = 15

const route = useRoute()
const router = useRouter()
const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const ok = ref('')
const items = ref<any[]>([])
const categorias = ref<any[]>([])
const eliminando = ref('')

const tab = ref<Tab>('Mapa')
const estadoSel = ref<EstadoSel>('activos')
const pagina = ref(0)
const busqueda = ref('')
const tiempo = ref('')
const geoParams = ref<Record<string, any>>({})
/** id_municipio → { dep, prov, ine } desde el GeoJSON compartido (filtros en cliente). */
const munGeo = ref<Map<number, { dep: number | null; prov: number | null; ine: string | null }>>(new Map())

/** codigo_comunidad → { nombre, ineMun } vía GET /shared/comunidades (cacheado por municipio). */
const nomsCom = ref<Map<string, { nombre: string; ineMun: string }>>(new Map())
const comPromesas = new Map<number, Promise<void>>()

/** Resuelve en paralelo los nombres de comunidad y el INE municipal de los
 *  municipios presentes en el dataset (1 llamada por municipio, cacheada;
 *  si falla se reintenta en la próxima recarga). */
async function resolverComunidades() {
  const ids = [...new Set(items.value
    .map((a) => Number(a?.id_municipio))
    .filter((n) => Number.isFinite(n) && n > 0))]
  const faltan = ids.filter((id) => !comPromesas.has(id))
  await Promise.all(faltan.map((id) => {
    const p = getComunidades({ id_municipio: id, limit: 500 })
      .then((lista) => {
        for (const c of lista) {
          const cod = String(c?.codigo_ine ?? '')
          if (!cod) continue
          nomsCom.value.set(cod, {
            nombre: String(c?.nombre ?? ''),
            ineMun: String(c?.municipio?.codigo_ine ?? '')
          })
        }
      })
      .catch(() => { comPromesas.delete(id) })
    comPromesas.set(id, p)
    return p
  }))
}

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

const estadoLabel = computed(() =>
  estadoSel.value === 'activos' ? 'vigentes' : estadoSel.value === 'vencidos' ? 'vencidos' : 'registrados'
)

/** Ítems dentro del periodo elegido (el Mapa y la Tabla comparten la base). */
const itemsFiltradas = computed(() => {
  const corte = corteISO(tiempo.value)
  return corte ? items.value.filter((a) => enVentana(emision(a), corte)) : items.value
})

const resumenEstado = computed(() => {
  const n = itemsFiltradas.value.length
  const s = n === 1 ? 'aviso' : 'avisos'
  if (estadoSel.value === 'activos') return `${n} ${s} vigente${n === 1 ? '' : 's'}`
  if (estadoSel.value === 'vencidos') return `${n} ${s} vencido${n === 1 ? '' : 's'}`
  return `${n} ${s} en total`
})

/* ─── Tabla: filtros geo + búsqueda en CLIENTE sobre el dataset completo ─── */
const filasTabla = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const g = geoParams.value
  const idDep = g.id_departamento != null && g.id_departamento !== '' ? Number(g.id_departamento) : null
  const idProv = g.id_provincia != null && g.id_provincia !== '' ? Number(g.id_provincia) : null
  const idMun = g.id_municipio != null && g.id_municipio !== '' ? Number(g.id_municipio) : null
  const cod = g.codigo_comunidad ? String(g.codigo_comunidad) : ''
  return itemsFiltradas.value.filter((a) => {
    const m = Number(a?.id_municipio)
    if (idMun != null && m !== idMun) return false
    if (cod && String(a?.codigo_comunidad ?? '') !== cod) return false
    if (idDep != null || idProv != null) {
      const mg = munGeo.value.get(m)
      if (idDep != null && (!mg || mg.dep !== idDep)) return false
      if (idProv != null && (!mg || mg.prov !== idProv)) return false
    }
    if (q) {
      const codCom = String(a.codigo_comunidad ?? '')
      const nomResuelto = codCom ? nomsCom.value.get(codCom)?.nombre ?? '' : ''
      const hit = [a.mensaje, a.codigo_comunidad, nomResuelto, a.nombre_comunidad, a.municipio_nombre, a.municipio, a.categoria_nombre, a.id_categoria]
        .some((v) => v != null && String(v).toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })
})

const paginas = computed(() => Math.max(1, Math.ceil(filasTabla.value.length / TAM)))
const paginaFilas = computed(() => filasTabla.value.slice(pagina.value * TAM, pagina.value * TAM + TAM))

watch(paginas, (p) => { if (pagina.value > p - 1) pagina.value = Math.max(0, p - 1) })
watch(busqueda, () => { pagina.value = 0 })

/* ─── Helpers defensivos (toda fila/columna con fallback —) ─── */
function clave(a: any) { return a.id ?? a.id_aviso ?? a.id_aviso_off ?? Math.random() }
function idAviso(a: any): string {
  const v = a?.id ?? a?.id_aviso ?? a?.id_aviso_off ?? a?.aviso?.id ?? ''
  return v == null || v === '' ? '' : String(v)
}
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function emision(a: any) {
  return a?.fecha_emision ?? a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha ?? a?.fecha_registro ?? ''
}
function fechaHora(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return s
    return d.toLocaleString('es-BO', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })
  } catch { return s }
}
function horas(a: any) {
  const h = a?.vigencia_horas
  if (h == null || h === '') return '—'
  const n = Number(h)
  return Number.isFinite(n) ? String(n) : '—'
}
/** Nombre de la comunidad (catálogo /shared/comunidades); fallback: código. */
function nombreComunidad(a: any): string {
  const nom = a?.nombre_comunidad ?? a?.comunidad
  if (nom != null && nom !== '') return String(nom)
  const cod = String(a?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  return hit?.nombre || cod || '—'
}
/** Código INE del municipio (traído con la comunidad; fallback: GeoJSON). */
function ineMunicipio(a: any): string {
  const cod = String(a?.codigo_comunidad ?? '')
  const hit = cod ? nomsCom.value.get(cod) : undefined
  if (hit?.ineMun) return hit.ineMun
  const ine = munGeo.value.get(Number(a?.id_municipio))?.ine
  return ine ?? '—'
}
function nombreCategoria(a: any) {
  const directo = a?.categoria_nombre ?? a?.nombre_categoria ?? a?.categoria_pronostico
  if (directo != null && directo !== '') return texto(directo)
  const id = a?.id_categoria
  const c = categorias.value.find((x) => String(x.id) === String(id))
  return texto(c?.nombre ?? id)
}

/** ¿El aviso sigue vigente? Prioriza fecha_vencimiento (viene en la fila);
 *  si no, fecha_emision + vigencia_horas frente a ahora. */
function esVigente(a: any): boolean {
  const v = a?.vigente
  if (typeof v === 'boolean') return v
  if (v === 'true' || v === 1 || v === '1') return true
  if (v === 'false' || v === 0 || v === '0') return false
  const fv = a?.fecha_vencimiento
  if (fv) {
    const t = new Date(String(fv)).getTime()
    if (Number.isFinite(t)) return Date.now() < t
  }
  const horasV = Number(a?.vigencia_horas ?? 24)
  const creada = a?.fecha_emision ?? a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha
  if (!creada) return false
  const t = new Date(String(creada)).getTime()
  if (Number.isNaN(t)) return false
  const duracion = (Number.isFinite(horasV) && horasV > 0 ? horasV : 24) * 3600000
  return Date.now() - t < duracion
}

/* ─── Permisos de acción: sólo el creador (id_usuario_subio === usuario
       logueado) puede eliminar, y sólo mientras el aviso siga vigente ─── */
function miUsuarioId(): number | null {
  const id = (auth.user as any)?.userId
  return id == null || id === '' ? null : Number(id)
}
function esCreador(a: any): boolean {
  const mio = miUsuarioId()
  const creador = a?.id_usuario_subio
  if (mio == null || !Number.isFinite(mio)) return false
  if (creador == null || creador === '') return false
  return Number(creador) === mio
}
function puedeEliminar(a: any): boolean {
  return esCreador(a) && esVigente(a)
}
function motivoNoEliminar(a: any): string {
  if (!idAviso(a)) return 'Aviso sin identificador: no se puede eliminar'
  if (!esCreador(a)) return 'Sólo el usuario que creó el aviso puede eliminarlo'
  if (!esVigente(a)) return 'El aviso ya venció: no se puede eliminar'
  return 'Eliminar este aviso'
}

/* ─── Acciones ─── */
async function eliminar(a: any) {
  const id = idAviso(a)
  if (!id) return
  if (!puedeEliminar(a)) return
  const mensaje = String(a?.mensaje ?? '').slice(0, 60)
  const seguro = window.confirm(
    `¿Eliminar el aviso ${mensaje ? `"${mensaje}"` : ''}? Esta acción no se puede deshacer.`
  )
  if (!seguro) return
  eliminando.value = id
  error.value = ''
  try {
    await avisos.eliminar(id)
    ok.value = 'Aviso eliminado ✓'
    setTimeout(() => (ok.value = ''), 2500)
    await recargar()
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    eliminando.value = ''
  }
}

/* ─── Pestañas y chips de estado ─── */
function cambiarTab(t: Tab) {
  if (tab.value === t) return
  tab.value = t
  void router.replace({ query: { ...route.query, tab: t === 'Tabla de datos' ? 'tabla' : 'mapa' } })
}

function cambiarEstado(k: EstadoSel) {
  if (estadoSel.value === k) return
  estadoSel.value = k
  pagina.value = 0
  void recargar()
}

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  pagina.value = 0
}

/* ─── Carga: TODOS los avisos del estado elegido (paginate hasta agotar) ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = {}
  if (estadoSel.value === 'activos') params.vigente = true
  else if (estadoSel.value === 'vencidos') params.vigente = false
  try {
    const res = await listarTodosAvisos(params)
    items.value = res.items
    void resolverComunidades()
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

onMounted(async () => {
  auth.asegurarCargado()
  if (route.query.tab === 'tabla') tab.value = 'Tabla de datos'
  void recargar()
  try { categorias.value = await listarCatalogo('/sinb/categoria-pronostico') } catch { categorias.value = [] }
  /* Mapa municipio → departamento/provincia para filtrar en cliente */
  try {
    const g = await getMunicipiosGeoJson()
    const m = new Map<number, { dep: number | null; prov: number | null; ine: string | null }>()
    for (const f of (g?.features ?? [])) {
      const id = Number(f?.properties?.id)
      if (!Number.isFinite(id)) continue
      m.set(id, {
        dep: f?.properties?.departamento?.id != null ? Number(f.properties.departamento.id) : null,
        prov: f?.properties?.provincia?.id != null ? Number(f.properties.provincia.id) : null,
        ine: f?.properties?.codigo_ine != null ? String(f.properties.codigo_ine) : null
      })
    }
    munGeo.value = m
  } catch { /* sin GeoJSON: los filtros depto/prov no podrán aplicarse */ }
})
</script>

<style scoped>
.sinb-ok-msg { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }
.celda-trunca { display: block; max-width: 230px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.col-emision { white-space: nowrap; }
.col-com-nom { font-weight: 700; color: var(--gray-900, #0F172A); white-space: nowrap; }
.col-cod {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--gray-500, #6B7280);
  white-space: nowrap;
}
.acciones { display: flex; gap: 6px; flex-wrap: wrap; }

/* Selector de periodo "Tiempo:" en la fila de estado (pestaña Tabla) */
.avisos-estado .avisos-tsel { width: auto; padding: 6px 10px; font-size: 13px; white-space: nowrap; }

/* Chips de estado comunes a ambas pestañas */
.avisos-estado {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 14px;
}
.avisos-estado-chips {
  display: flex;
  gap: 4px;
  background: #fff;
  border: 1px solid var(--gray-200, #E5E7EB);
  border-radius: 999px;
  padding: 4px;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}
.avisos-chip {
  border: 0;
  background: transparent;
  border-radius: 999px;
  padding: 6px 15px;
  font-size: 13px;
  font-weight: 700;
  color: var(--gray-500, #6B7280);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.avisos-chip:hover { background: var(--gray-100, #F3F4F6); color: var(--gray-700, #374151); }
.avisos-chip.on { background: #0F172A; color: #fff; }
.avisos-estado-total { margin-left: auto; }

.avisos-seccion { margin-top: 16px; }

/* Versión de los chips SOBRE el mapa (fila glass del buscador): más compactos */
.mapa-avi-top .avisos-estado-chips { padding: 3px; gap: 2px; }
.mapa-avi-top .avisos-chip { padding: 5px 11px; font-size: 12.5px; }

@media (max-width: 720px) {
  .avisos-estado-total { margin-left: 0; }
}
</style>
