<template>
  <div class="sinb-galeria">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Bioindicadores · SIN-B</p>
        <h1 class="sinb-page-title">Galería de bioindicadores</h1>
        <p class="sinb-page-sub">Registros fotográficos de bioindicadores en la cadena biocultural — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <router-link to="/sinb/bioindicadores/mapa" class="btn btn-ghost btn-sm">Ver en mapa</router-link>
      </div>
    </div>

    <!-- Indicadores destacados (top de la galería): al hacer clic filtran la lista -->
    <div v-if="destacados.length" class="destacados">
      <span class="destacados-label">Indicadores destacados</span>
      <div class="destacados-lista">
        <button
          v-for="d in destacados"
          :key="claveIndicador(d) || d.nombre"
          type="button"
          class="pildora"
          :class="{ activa: indicadorSel && claveIndicador(d) === indicadorSel }"
          @click="alternarDestacado(d)"
        >
          {{ nombreIndicador(d) }}
          <span class="pildora-count">{{ conteo(d) }}</span>
        </button>
        <button
          v-if="indicadorSel"
          type="button"
          class="pildora pildora-limpiar"
          @click="quitarIndicador"
        >Quitar filtro ×</button>
      </div>
    </div>

    <!-- Filtros: el endpoint acepta geo (id_municipio / codigo_comunidad) + grupo/indicador/fechas -->
    <SinbFiltrosGeo @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Grupo biocultural</label>
          <select class="input" v-model="grupoSel" @change="pagina = 0; recargar()">
            <option value="">Todos</option>
            <option v-for="g in grupos" :key="g.id ?? g.nombre" :value="g.id">{{ g.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Bioindicador</label>
          <select class="input" v-model="indicadorSel" @change="pagina = 0; recargar()">
            <option value="">Todos</option>
            <option v-for="i in indicadores" :key="i.id ?? i.codigo" :value="i.id">{{ nombreIndicador(i) }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Formato</label>
          <select class="input" v-model="formato" @change="pagina = 0; recargar()">
            <option value="">Todos</option>
            <option v-for="f in FORMATOS" :key="f" :value="f">{{ f }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Coordenadas</label>
          <select class="input" v-model="conGps" @change="pagina = 0; recargar()">
            <option value="">Todas</option>
            <option value="si">Sólo con GPS</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Carga desde</label>
          <input type="date" class="input" v-model="desde" @change="pagina = 0; recargar()" />
        </div>
        <div class="filtro-group">
          <label>Carga hasta</label>
          <input type="date" class="input" v-model="hasta" @change="pagina = 0; recargar()" />
        </div>
      </template>
    </SinbFiltrosGeo>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por indicador, comunidad, municipio o grupo…" />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">×</button>
      </div>
      <span class="result-count">{{ total }} evidencia{{ total === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="filtrosActivos" class="gal-filtros-activos">
      <span class="gal-filtros-label">Filtros aplicados</span>
      <span class="sinb-chips">
        <span v-for="c in chipsFiltro" :key="c" class="sinb-chip">{{ c }}</span>
        <button type="button" class="btn btn-ghost btn-sm" style="margin-left:6px" @click="limpiarTodo">Limpiar ×</button>
      </span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar las evidencias</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div v-if="cargando && !items.length && !error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-text">Cargando evidencias…</p>
    </div>

    <!-- Grid de tarjetas -->
    <div v-if="filtradas.length" class="reg-grid">
      <article
        v-for="e in filtradas"
        :key="clave(e)"
        class="reg-card gal-card"
        role="link"
        tabindex="0"
        @click="abrir(e)"
        @keyup.enter="abrir(e)"
      >
        <div class="gal-media">
          <img
            v-if="srcImagen(e)"
            :src="srcImagen(e)"
            :alt="indicadorTitulo(e)"
            loading="lazy"
            @error="marcarSinImagen(e)"
          />
          <div v-else class="gal-fallback">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span class="gal-iniciales">{{ iniciales(e) }}</span>
          </div>
          <span class="gal-badge sinb-badge sinb-badge-verde">{{ grupo(e) }}</span>
        </div>
        <div class="gal-cuerpo">
          <h2 class="gal-titulo">{{ indicadorTitulo(e) }}</h2>
          <p class="gal-lugar">{{ comunidad(e) }}<template v-if="municipio(e) !== '—'"> · {{ municipio(e) }}</template></p>
          <div class="gal-pie">
            <span class="gal-fecha">{{ fecha(e) }} · {{ formatoEvidencia(e) }}<template v-if="tieneGps(e)"> · GPS</template></span>
            <span v-if="idIndicador(e)" class="gal-cta">Ver ficha →</span>
            <span v-else class="gal-cta gal-cta-sin">Sin ficha</span>
          </div>
        </div>
      </article>
    </div>

    <div v-else-if="!cargando && !error" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p class="empty-state-title">Sin evidencias para los filtros</p>
      <p class="empty-state-text">No hay registros fotográficos de bioindicadores que coincidan con la búsqueda, el grupo, el formato, el rango de fechas o el territorio seleccionado.</p>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" @click="limpiarTodo">Limpiar filtros</button>
    </div>

    <!-- Paginación -->
    <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
      <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina--; recargar()">← Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++; recargar()">Siguiente →</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import { listarEvidencias, indicadoresDestacados } from '../../api/galeria'
import { listarCatalogo } from '../../api/catalogos'
import { sinbDownloadUrl } from '../../api/client'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'

/* ═══ C11 — Galería de evidencias de bioindicadores (funcional).
   GET /sinb/galeria/evidencias → id_indicador_natural, id_grupo, id_municipio,
   codigo_comunidad, id_usuario_subio, formato, fecha_desde, fecha_hasta, con_gps,
   skip/limit (máx 500).
   GET /sinb/galeria/indicadores-destacados → píldoras de filtro.
   GET /sinb/{grupo, indicador-natural} → selects del bloque #extra.
    El spec declara schema vacío para la fila: todo el acceso es defensivo. ═══ */

const TAM = 18
const FORMATOS = ['JPG', 'PNG', 'MP3', 'WAV']

const route = useRoute()
const router = useRouter()
const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const total = ref(0)
const pagina = ref(0)

const grupoSel = ref('')
const indicadorSel = ref('')
const formato = ref('')
const conGps = ref('')
const desde = ref('')
const hasta = ref('')
const busqueda = ref('')

const grupos = ref<any[]>([])
const indicadores = ref<any[]>([])
const destacados = ref<any[]>([])
const geoParams = ref<Record<string, any>>({})

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})
const paginas = computed(() => Math.max(1, Math.ceil(total.value / TAM)))

const filtradas = computed<any[]>(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((e) =>
    [indicadorTitulo(e), comunidad(e), municipio(e), grupo(e)]
      .some((v) => v != null && v !== '' && String(v).toLowerCase().includes(q))
  )
})

/* ─── Accesos defensivos a la fila ─── */
function t(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function nombreDe(obj: any): string {
  if (obj == null || obj === '') return ''
  if (typeof obj === 'string') return obj
  if (typeof obj !== 'object') return String(obj)
  for (const k of ['nombre', 'nombre_comun', 'nombre_cientifico', 'name', 'codigo', 'descripcion']) {
    const v = obj[k]
    if (v != null && v !== '') return String(v)
  }
  return ''
}

function nombreIndicador(d: any): string { return nombreDe(d) || 'Sin indicador' }

function claveIndicador(d: any): string {
  const id = d?.id ?? d?.id_indicador_natural ?? d?.id_indicador
  return id != null && id !== '' ? String(id) : ''
}

function conteo(d: any): number {
  const v = d?.total_evidencias ?? d?.cantidad_evidencias ?? d?.n_evidencias ?? d?.evidencias ?? d?.fotos ?? d?.total ?? d?.cantidad
  if (Array.isArray(v)) return v.length
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function clave(e: any) { return e?.id_evidencia ?? e?.id ?? e?.id_evidencia_archivo ?? Math.random() }

function indicadorTitulo(e: any): string {
  const n = e?.indicador_natural ?? e?.indicador
  return nombreDe(n) || t(e?.nombre_indicador ?? e?.indicador_nombre, 'Sin indicador')
}

function idIndicador(e: any): string {
  const n = e?.indicador_natural
  const id = e?.id_indicador_natural
    ?? (n && typeof n === 'object' ? (n.id ?? n.id_indicador_natural ?? n.id_indicador) : null)
    ?? (e?.indicador && typeof e.indicador === 'object' ? e.indicador.id : null)
    ?? (typeof e?.indicador === 'string' ? e.indicador : null)
  return id != null && id !== '' ? String(id) : ''
}

function grupo(e: any): string {
  const n = e?.indicador_natural
  const g = (n && typeof n === 'object' ? (n.grupo ?? n.grupo_biocultural) : null)
    ?? e?.grupo ?? e?.grupo_biocultural
  return nombreDe(g) || t(e?.nombre_grupo, 'Sin grupo')
}

function comunidad(e: any): string {
  const registro = e?.observacion_registro ?? e?.registro ?? e?.observacion
  return nombreDe(registro && typeof registro === 'object' ? (registro.comunidad ?? registro.nombre_comunidad) : null)
    || t(e?.nombre_comunidad ?? e?.comunidad ?? e?.codigo_comunidad)
}

function municipio(e: any): string {
  const registro = e?.observacion_registro ?? e?.registro ?? e?.observacion
  return nombreDe(registro && typeof registro === 'object' ? (registro.municipio ?? registro.nombre_municipio) : null)
    || t(e?.nombre_municipio ?? e?.municipio)
}

function fecha(e: any): string {
  const registro = e?.observacion_registro ?? e?.registro ?? e?.observacion
  const v = e?.fecha_subida ?? e?.fecha_carga ?? e?.fecha ?? e?.created_at ?? e?.fecha_registro
    ?? (registro && typeof registro === 'object' ? (registro.fecha_inicio ?? registro.fecha_registro) : null)
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return String(v) }
}

function formatoEvidencia(e: any): string {
  const f = e?.formato ?? e?.mime_type ?? e?.extension
  if (f) return String(f).toUpperCase()
  const r = rutaImagen(e)
  if (r && r.includes('.')) return (r.split('.').pop() || '').toUpperCase() || '—'
  return '—'
}

function tieneGps(e: any): boolean {
  for (const src of [e, e?.metadata, e?.datos_gps, e?.gps, e?.ubicacion]) {
    if (src && typeof src === 'object') {
      for (const par of [['lat', 'lon'], ['lat', 'lng'], ['latitud', 'longitud'], ['latitude', 'longitude']]) {
        const a = Number(src[par[0]])
        const b = Number(src[par[1]])
        if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180) return true
      }
    }
  }
  return false
}

function rutaImagen(e: any): string {
  if (e?._sinImagen) return ''
  const r = e?.ruta_archivo ?? e?.ruta ?? e?.url ?? e?.archivo ?? e?.imagen ?? e?.foto ?? e?.path ?? e?.url_archivo
    ?? e?.metadata?.ruta ?? e?.metadata?.url
  if (!r) return ''
  if (typeof r === 'object') return String(r.ruta ?? r.url ?? '')
  return String(r)
}

function srcImagen(e: any): string {
  const r = rutaImagen(e)
  return r ? sinbDownloadUrl(r) : ''
}

/** Si la imagen no carga, la tarjeta queda en el bloque verde con iniciales. */
function marcarSinImagen(e: any) {
  if (e) e._sinImagen = true
}

function iniciales(e: any): string {
  const partes = indicadorTitulo(e).split(' ').filter(Boolean)
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || 'SB'
}

function abrir(e: any) {
  const id = idIndicador(e)
  if (!id) return
  router.push(`/sinb/bioindicadores/indicador/${encodeURIComponent(id)}`)
}

function alternarDestacado(d: any) {
  const id = claveIndicador(d)
  if (!id) return
  indicadorSel.value = indicadorSel.value === id ? '' : id
  pagina.value = 0
  recargar()
}

function quitarIndicador() {
  indicadorSel.value = ''
  pagina.value = 0
  recargar()
}

function limpiarTodo() {
  grupoSel.value = ''
  indicadorSel.value = ''
  formato.value = ''
  conGps.value = ''
  desde.value = ''
  hasta.value = ''
  busqueda.value = ''
  pagina.value = 0
  recargar()
}

/* ─── Chips de filtros aplicados ─── */
const filtrosActivos = computed(() => chipsFiltro.value.length > 0)

const chipsFiltro = computed(() => {
  const c: string[] = []
  if (grupoSel.value) {
    const g = grupos.value.find((x: any) => String(x?.id) === String(grupoSel.value))
    c.push(`Grupo: ${nombreDe(g) || grupoSel.value}`)
  }
  if (indicadorSel.value) {
    const i = indicadores.value.find((x: any) => String(x?.id) === String(indicadorSel.value))
    c.push(`Indicador: ${nombreDe(i) || indicadorSel.value}`)
  }
  if (formato.value) c.push(`Formato: ${formato.value}`)
  if (conGps.value === 'si') c.push('Sólo con GPS')
  if (desde.value) c.push(`Desde: ${desde.value}`)
  if (hasta.value) c.push(`Hasta: ${hasta.value}`)
  if (geoParams.value.id_municipio) c.push(`Municipio: ${geoParams.value.id_municipio}`)
  if (geoParams.value.codigo_comunidad) c.push(`Comunidad: ${geoParams.value.codigo_comunidad}`)
  if (busqueda.value.trim()) c.push(`Búsqueda: ${busqueda.value.trim()}`)
  return c
})

/* ─── Datos ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = {
    ...geoParams.value,
    skip: pagina.value * TAM,
    limit: TAM
  }
  if (grupoSel.value) params.id_grupo = grupoSel.value
  if (indicadorSel.value) params.id_indicador_natural = indicadorSel.value
  if (formato.value) params.formato = formato.value
  if (conGps.value === 'si') params.con_gps = true
  if (desde.value) params.fecha_desde = desde.value
  if (hasta.value) params.fecha_hasta = hasta.value
  try {
    const res = await listarEvidencias(params)
    items.value = res.items
    total.value = res.total
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
    total.value = 0
  } finally {
    cargando.value = false
  }
}

async function cargarDestacados() {
  try {
    destacados.value = await indicadoresDestacados({ limit: 12 })
  } catch {
    destacados.value = []
  }
}

function onGeoChange(p: Record<string, any>) {
  const g: Record<string, any> = {}
  if (p?.id_municipio != null) g.id_municipio = p.id_municipio
  if (p?.codigo_comunidad != null && p.codigo_comunidad !== '') g.codigo_comunidad = p.codigo_comunidad
  geoParams.value = g
  pagina.value = 0
  recargar()
}

onMounted(async () => {
  auth.asegurarCargado()

  // Enlace desde la ficha del indicador (?indicador=<id>)
  const q = route.query.indicador
  if (q != null && q !== '') indicadorSel.value = String(q)

  recargar()
  cargarDestacados()
  const rs = await Promise.allSettled([
    listarCatalogo('/sinb/grupo'),
    listarCatalogo('/sinb/indicador-natural')
  ])
  grupos.value = rs[0].status === 'fulfilled' ? rs[0].value : []
  indicadores.value = rs[1].status === 'fulfilled' ? rs[1].value : []
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }

.destacados { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 12px 16px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04); }
.destacados-label { display: block; font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--gray-400, #9ca3af); margin-bottom: 8px; }
.destacados-lista { display: flex; flex-wrap: wrap; gap: 8px; }
.pildora {
  display: inline-flex; align-items: center; gap: 7px;
  border: 1px solid var(--gray-200, #e5e7eb); background: var(--gray-50, #f9fafb);
  color: var(--gray-700, #374151); font-family: inherit; font-size: 12.5px; font-weight: 700;
  padding: 6px 12px; border-radius: 999px; cursor: pointer; transition: border-color .15s, color .15s, background .15s;
}
.pildora:hover { border-color: var(--sinb, #2ecc71); color: var(--sinb-accent, #15803d); }
.pildora.activa { background: var(--sinb-50, #f0fdf4); border-color: var(--sinb, #2ecc71); color: var(--sinb-accent, #15803d); }
.pildora-count { font-size: 10.5px; font-weight: 800; background: var(--gray-200, #e5e7eb); color: var(--gray-600, #4b5563); border-radius: 999px; padding: 1px 7px; }
.pildora.activa .pildora-count { background: var(--sinb, #2ecc71); color: #fff; }
.pildora-limpiar { background: transparent; border-style: dashed; }

.gal-filtros-activos { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
.gal-filtros-label { font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--gray-400, #9ca3af); }

/* Grid de tarjetas (mismo esqueleto que .reg-grid/.reg-card de RegistroView) */
.reg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; margin-top: 4px; }
.reg-card {
  position: relative; display: flex; flex-direction: column; gap: 8px;
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-lg, 16px); padding: 14px;
  text-decoration: none; color: inherit; cursor: pointer;
  transition: border-color .15s, box-shadow .15s, transform .15s;
}
.reg-card:hover { border-color: var(--sinb, #2ecc71); box-shadow: 0 6px 18px rgba(9, 13, 20, .07); transform: translateY(-2px); }
.reg-card:focus-visible { outline: 2px solid var(--sinb-accent, #15803d); outline-offset: 2px; }

.gal-media { position: relative; height: 150px; border-radius: 12px; overflow: hidden; background: var(--gray-50, #f9fafb); display: flex; align-items: center; justify-content: center; }
.gal-media img { width: 100%; height: 100%; object-fit: cover; }
.gal-fallback {
  width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  background: linear-gradient(135deg, var(--sinb-50, #f0fdf4), var(--sinb-100, #dcfce7));
  color: var(--sinb-accent, #15803d);
}
.gal-iniciales { font-size: 20px; font-weight: 800; letter-spacing: .04em; color: var(--sinb-accent, #15803d); }
.gal-badge { position: absolute; top: 8px; right: 8px; max-width: calc(100% - 16px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gal-cuerpo { display: flex; flex-direction: column; gap: 4px; flex: 1; padding: 2px 4px 0; }
.gal-titulo { font-size: 15px; font-weight: 800; color: var(--gray-900, #111827); margin: 0; line-height: 1.25; }
.gal-lugar { font-size: 12.5px; color: var(--gray-500, #6b7280); margin: 0; line-height: 1.45; }
.gal-pie { margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--gray-200, #e5e7eb); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.gal-fecha { font-size: 12px; color: var(--gray-400, #9ca3af); font-weight: 600; }
.gal-cta { font-size: 12.5px; font-weight: 800; color: var(--sinb-accent, #15803d); }
.gal-cta-sin { color: var(--gray-400, #9ca3af); font-weight: 600; }
</style>
