<template>
  <div class="sinb-recomendaciones">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Recomendaciones · SIN-B</p>
        <h1 class="sinb-page-title">Recomendaciones de la comunidad</h1>
        <p class="sinb-page-sub">
          Cada recomendación apoya su foto en el bioindicador observado — alcance {{ textoAlcance }}
        </p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <router-link
          v-if="escritura"
          to="/sinb/recomendaciones/nueva"
          class="btn btn-primary btn-sm"
        >+ Nueva recomendación</router-link>
      </div>
    </div>

    <!-- Filtros: el endpoint acepta id_indicador_natural, id_categoria,
         id_municipio y codigo_comunidad (+ skip/limit). -->
    <SinbFiltrosGeo @cambio="onGeoChange" @limpiar="limpiarContenido">
      <template #extra>
        <div class="filtro-group">
          <label>Bioindicador</label>
          <select class="input" v-model="idIndicador" @change="recargar">
            <option value="">Todos</option>
            <option v-for="i in indicadores" :key="idDe(i)" :value="idDe(i)">{{ nombreDe(i) }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Categoría</label>
          <select class="input" v-model="idCategoria" @change="recargar">
            <option value="">Todas</option>
            <option v-for="c in categorias" :key="idDe(c)" :value="idDe(c)">{{ nombreDe(c) }}</option>
          </select>
        </div>
      </template>
    </SinbFiltrosGeo>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por título, texto, categoría o comunidad…" />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">×</button>
      </div>
      <span class="result-count">{{ total }} recomendación{{ total === 1 ? '' : 'es' }}</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar las recomendaciones</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div v-else-if="cargando && !items.length" class="empty-state">
      <p class="empty-state-text">Cargando recomendaciones…</p>
    </div>

    <div v-else-if="filtradas.length" class="rec-grid">
      <article
        v-for="(r, i) in filtradas"
        :key="clave(r, i)"
        class="rec-card"
        role="link"
        tabindex="0"
        @click="abrir(r)"
        @keyup.enter="abrir(r)"
      >
        <!-- Foto del bioindicador observado (evidencia fotográfica) -->
        <div class="rec-media">
          <img
            v-if="foto(r)"
            :src="foto(r)"
            :alt="indicadorNombre(r)"
            loading="lazy"
          />
          <div v-else class="rec-fallback">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span class="rec-iniciales">{{ iniciales(r) }}</span>
            <span class="rec-fallback-txt">Sin foto del bioindicador</span>
          </div>
          <span class="rec-badge sinb-badge sinb-badge-verde">{{ indicadorNombre(r) }}</span>
        </div>

        <div class="rec-cuerpo">
          <h2 class="rec-titulo">{{ titulo(r) }}</h2>
          <p class="rec-meta">
            <span class="rec-chip">{{ categoria(r) }}</span>
            <span class="rec-lugar">{{ territorio(r) }}</span>
          </p>
          <p v-if="resumen(r) !== '—'" class="rec-texto">{{ resumen(r) }}</p>
          <div class="rec-pie">
            <span class="rec-fecha">{{ fecha(r) }}</span>
            <span class="rec-cta">Ver detalle →</span>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p class="empty-state-title">Sin recomendaciones para los filtros</p>
      <p class="empty-state-text">
        No hay recomendaciones que coincidan con el bioindicador, la categoría o el territorio seleccionados.
      </p>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" @click="limpiarTodo">Limpiar filtros</button>
    </div>

    <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
      <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina = Math.max(0, pagina - 1); recargar()">← Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++; recargar()">Siguiente →</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import { listarRecomendaciones } from '../../api/recomendaciones'
import { listarCategoriasRecomendacion, listarTodoCatalogo } from '../../api/catalogos'
import { listarEvidencias } from '../../api/galeria'
import { sinbDownloadUrl } from '../../api/client'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo, puedeEscribir } from '../../utils/roles'

/* ═══ C9 — Lista de recomendaciones locales (GET /sinb/recomendacion-local).
    Filtros del spec v2 (1.4.0): id_indicador_natural, id_categoria,
    id_municipio, codigo_comunidad + skip/limit. Cada tarjeta muestra la FOTO
    del bioindicador observado, obtenida de GET /sinb/galeria/evidencias con
    `id_indicador_natural` (una foto por indicador, como mucho una por tarjeta).
    El detalle vive en /sinb/recomendaciones/:id. ═══ */

const TAM = 9
const MAX_FOTOS = 12

const router = useRouter()
const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const total = ref(0)
const pagina = ref(0)

const categorias = ref<any[]>([])
const indicadores = ref<any[]>([])
const idIndicador = ref('')
const idCategoria = ref('')
const busqueda = ref('')
const geoParams = ref<Record<string, any>>({})
/** id_indicador_natural → primera evidencia fotográfica de ese indicador. */
const fotos = ref<Record<string, string>>({})

const escritura = computed(() => puedeEscribir(auth.idRol))
const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})
const paginas = computed(() => Math.max(1, Math.ceil(total.value / TAM)))

const filtradas = computed<any[]>(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((r) =>
    [titulo(r), resumen(r), categoria(r), territorio(r), indicadorNombre(r)]
      .some((v) => v != null && String(v).toLowerCase().includes(q))
  )
})

/* ─────────────── Accesos defensivos a la fila (schema `{}` en el spec) ─────────────── */
function texto(v: any, alt = '—'): string {
  return v != null && v !== '' ? String(v) : alt
}

function nombreDe(o: any): string {
  if (o == null || o === '') return '—'
  if (typeof o !== 'object') return String(o)
  for (const k of ['nombre', 'nombre_comun', 'nombre_cientifico', 'codigo', 'descripcion']) {
    const v = o[k]
    if (v != null && v !== '') return String(v)
  }
  return '—'
}

function idDe(o: any): string {
  if (o == null) return ''
  if (typeof o !== 'object') return String(o)
  return String(o.id ?? o.uuid ?? '')
}

function clave(r: any, i: number) {
  return idRecomendacion(r) || `fila-${i}`
}

function idRecomendacion(r: any): string {
  const v = r?.id ?? r?.id_recomendacion_local ?? r?.id_recomendacion ?? r?.id_rec
  return v != null && v !== '' ? String(v) : ''
}

function idIndicadorDe(r: any): string {
  const v = r?.id_indicador_natural
  if (v != null && v !== '') return String(v)
  const n = r?.indicador_natural ?? r?.indicador
  if (n && typeof n === 'object') return String(n.id ?? '')
  if (typeof n === 'string' && n !== '') return n
  return ''
}

function titulo(r: any): string {
  return texto(r?.titulo ?? r?.nombre, 'Sin título')
}

function resumen(r: any): string {
  return texto(r?.texto ?? r?.descripcion, '—')
}

function categoria(r: any): string {
  const c = r?.categoria_recomendacion ?? r?.categoria
  if (c && typeof c === 'object') return nombreDe(c)
  if (c != null && c !== '') return String(c)
  const id = r?.id_categoria
  if (id == null || id === '') return 'Sin categoría'
  const fila = categorias.value.find((x) => idDe(x) === String(id))
  return fila ? nombreDe(fila) : 'Categoría'
}

function indicadorNombre(r: any): string {
  const n = r?.indicador_natural ?? r?.indicador
  if (n && typeof n === 'object') return nombreDe(n)
  if (n != null && n !== '') return String(n)
  const id = idIndicadorDe(r)
  const fila = indicadores.value.find((x) => idDe(x) === id)
  return fila ? nombreDe(fila) : 'Sin bioindicador'
}

function territorio(r: any): string {
  const partes: string[] = []
  const mun = r?.nombre_municipio ?? (r?.municipio && typeof r.municipio === 'object' ? r.municipio.nombre : r?.municipio) ?? r?.id_municipio
  const com = r?.nombre_comunidad ?? r?.comunidad ?? r?.codigo_comunidad
  if (mun != null && mun !== '') partes.push(String(mun))
  if (com != null && com !== '') partes.push(String(com))
  return partes.length ? partes.join(' · ') : 'Sin territorio'
}

function fecha(r: any): string {
  const v = r?.fecha_registro ?? r?.fecha_creacion ?? r?.creado_en ?? r?.created_at ?? r?.fecha ?? r?.fecha_subida
  if (!v) return 'Sin fecha'
  try {
    return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return String(v)
  }
}

function iniciales(r: any): string {
  const base = indicadorNombre(r)
  if (base === 'Sin bioindicador') return 'SB'
  const partes = base.split(' ').filter(Boolean)
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || 'SB'
}

function foto(r: any): string {
  const id = idIndicadorDe(r)
  return id ? (fotos.value[id] || '') : ''
}

function abrir(r: any) {
  const id = idRecomendacion(r)
  if (!id) return
  router.push(`/sinb/recomendaciones/${encodeURIComponent(id)}`)
}

/* ─────────────────────────────── Datos ─────────────────────────────── */
function rutaImagen(e: any): string {
  if (!e || e._sinImagen) return ''
  const r = e?.ruta_archivo ?? e?.ruta ?? e?.url ?? e?.archivo ?? e?.imagen ?? e?.foto
    ?? e?.path ?? e?.url_archivo ?? e?.metadata?.ruta ?? e?.metadata?.url
  if (!r) return ''
  if (typeof r === 'object') return String(r.ruta ?? r.url ?? '')
  return String(r)
}

/** Una foto de referencia por cada bioindicador presente en la página. */
async function cargarFotos(lista: any[]) {
  const ids = [...new Set(lista.map(idIndicadorDe).filter(Boolean))].slice(0, MAX_FOTOS)
  const rs = await Promise.allSettled(
    ids.map((id) => listarEvidencias({ id_indicador_natural: id, limit: 1 }).then((r) => [id, r.items?.[0]] as const))
  )
  const mapa: Record<string, string> = {}
  for (const r of rs) {
    if (r.status !== 'fulfilled') continue
    const [id, ev] = r.value
    const ruta = rutaImagen(ev)
    if (ruta) mapa[id] = sinbDownloadUrl(ruta)
  }
  fotos.value = mapa
}

async function recargar() {
  pagina.value = 0
  const res = await consultar()
  await cargarFotos(res)
}

async function consultar(): Promise<any[]> {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = { skip: pagina.value * TAM, limit: TAM }
  const mun = geoParams.value.id_municipio
  if (mun != null && mun !== '') params.id_municipio = mun
  const com = geoParams.value.codigo_comunidad
  if (com != null && com !== '') params.codigo_comunidad = com
  if (idIndicador.value) params.id_indicador_natural = idIndicador.value
  if (idCategoria.value) params.id_categoria = idCategoria.value
  try {
    const r = await listarRecomendaciones(params)
    items.value = r.items
    total.value = r.total
    return r.items
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
    total.value = 0
    return []
  } finally {
    cargando.value = false
  }
}

function onGeoChange(p: Record<string, any>) {
  geoParams.value = {
    id_municipio: p?.id_municipio ?? null,
    codigo_comunidad: p?.codigo_comunidad ?? null
  }
  recargar()
}

function limpiarContenido() {
  idIndicador.value = ''
  idCategoria.value = ''
  busqueda.value = ''
}

function limpiarTodo() {
  limpiarContenido()
  geoParams.value = {}
  recargar()
}

watch(busqueda, () => { pagina.value = 0 })

onMounted(async () => {
  auth.asegurarCargado()
  const rs = await Promise.allSettled([
    listarCategoriasRecomendacion(),
    listarTodoCatalogo('/sinb/indicador-natural')
  ])
  categorias.value = rs[0].status === 'fulfilled' ? rs[0].value : []
  indicadores.value = rs[1].status === 'fulfilled' ? rs[1].value : []
  await consultar()
  await cargarFotos(items.value)
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }

/* Grid de tarjetas con foto (mismo esqueleto .reg-grid/.reg-card de RegistroView y GaleriaView) */
.rec-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; margin-top: 4px; }
.rec-card {
  position: relative; display: flex; flex-direction: column; gap: 8px;
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-lg, 16px); padding: 14px; color: inherit; cursor: pointer;
  transition: border-color .15s, box-shadow .15s, transform .15s;
}
.rec-card:hover { border-color: var(--sinb, #2ecc71); box-shadow: 0 6px 18px rgba(9, 13, 20, .07); transform: translateY(-2px); }
.rec-card:focus-visible { outline: 2px solid var(--sinb-accent, #15803d); outline-offset: 2px; }

.rec-media { position: relative; height: 158px; border-radius: 12px; overflow: hidden; background: var(--gray-50, #f9fafb); display: flex; align-items: center; justify-content: center; }
.rec-media img { width: 100%; height: 100%; object-fit: cover; }
.rec-fallback {
  width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  background: linear-gradient(135deg, var(--sinb-50, #f0fdf4), var(--sinb-100, #dcfce7));
  color: var(--sinb-accent, #15803d);
}
.rec-iniciales { font-size: 20px; font-weight: 800; letter-spacing: .04em; color: var(--sinb-accent, #15803d); }
.rec-fallback-txt { font-size: 11.5px; font-weight: 600; color: var(--sinb-600, #16a34a); }
.rec-badge { position: absolute; top: 8px; right: 8px; max-width: calc(100% - 16px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.rec-cuerpo { display: flex; flex-direction: column; gap: 5px; flex: 1; padding: 2px 4px 0; }
.rec-titulo { font-size: 15px; font-weight: 800; color: var(--gray-900, #111827); margin: 0; line-height: 1.25; }
.rec-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0; }
.rec-chip { font-size: 11.5px; font-weight: 700; color: var(--sinb-accent, #15803d); background: var(--sinb-50, #f0fdf4); border: 1px solid var(--sinb-200, #bbf7d0); border-radius: 999px; padding: 2px 9px; }
.rec-lugar { font-size: 12.5px; color: var(--gray-500, #6b7280); }
.rec-texto { font-size: 12.5px; color: var(--gray-600, #4b5563); margin: 0; line-height: 1.5; }
.rec-pie { margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--gray-200, #e5e7eb); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.rec-fecha { font-size: 12px; color: var(--gray-400, #9ca3af); font-weight: 600; }
.rec-cta { font-size: 12.5px; font-weight: 800; color: var(--sinb-accent, #15803d); }
</style>