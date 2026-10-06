<template>
  <div class="sinb-ficha-indicador">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Bioindicador · SIN-B</p>
        <h1 class="sinb-page-title">{{ tituloIndicador }}</h1>
        <p class="sinb-page-sub">{{ descripcionIndicador }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <span v-if="grupoIndicador" class="sinb-badge sinb-badge-verde">{{ grupoIndicador }}</span>
        <router-link :to="enlaceGaleria" class="btn btn-ghost btn-sm">Ver en galería</router-link>
        <router-link :to="enlaceMapa" class="btn btn-ghost btn-sm">Ver en mapa</router-link>
        <router-link to="/sinb/bioindicadores/galeria" class="btn btn-ghost btn-sm">← Volver</router-link>
      </div>
    </div>

    <div v-if="!id" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <p class="empty-state-title">No se pudo resolver el bioindicador</p>
      <p class="empty-state-text">La dirección no incluye un identificador válido. Vuelva a la galería y seleccione un indicador.</p>
      <router-link to="/sinb/bioindicadores/galeria" class="btn btn-primary btn-sm" style="margin-top:10px">Volver a la galería</router-link>
    </div>

    <template v-else>
      <div v-if="error" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudo cargar la ficha del bioindicador</p>
        <p class="empty-state-text">{{ error }}</p>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:10px">
          <button type="button" class="btn btn-primary btn-sm" @click="recargar">Reintentar</button>
          <router-link to="/sinb/bioindicadores/galeria" class="btn btn-ghost btn-sm">Volver a la galería</router-link>
        </div>
      </div>

      <!-- KPIs -->
      <div class="sinb-kpi-grid">
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>
          <div><div class="sinb-kpi-value">{{ total }}</div><div class="sinb-kpi-label">Evidencias totales</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg></div>
          <div><div class="sinb-kpi-value">{{ municipiosDistintos }} / {{ comunidadesDistintas }}</div><div class="sinb-kpi-label">Municipios / comunidades</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div>
          <div><div class="sinb-kpi-value" style="font-size:17px">{{ ultimaFecha }}</div><div class="sinb-kpi-label">Última fecha de carga</div></div>
        </div>
        <div class="sinb-kpi">
          <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg></div>
          <div><div class="sinb-kpi-value">{{ evidenciasConGps }}</div><div class="sinb-kpi-label">Con coordenadas GPS</div></div>
        </div>
      </div>

      <!-- Detalle del indicador -->
      <div class="sinb-detail-grid">
        <div><p class="sinb-field-label">Código</p><p class="sinb-field-value">{{ codigoIndicador }}</p></div>
        <div><p class="sinb-field-label">Nombre científico</p><p class="sinb-field-value">{{ nombreCientifico }}</p></div>
        <div><p class="sinb-field-label">Nombre común</p><p class="sinb-field-value">{{ nombreComun }}</p></div>
        <div><p class="sinb-field-label">Grupo biocultural</p><p class="sinb-field-value">{{ grupoIndicador }}</p></div>
        <div><p class="sinb-field-label">Identificador</p><p class="sinb-field-value" style="word-break:break-all">{{ id }}</p></div>
      </div>

      <div class="sinb-tabs">
        <button
          v-for="t in TABS"
          :key="t"
          type="button"
          class="sinb-tab"
          :class="{ active: tab === t }"
          @click="cambiarTab(t)"
        >{{ t }} ({{ t === 'Evidencias' ? total : recomendaciones.length }})</button>
      </div>

      <section v-show="tab === 'Evidencias'">
      <!-- Grid de evidencias -->
      <div class="sinb-chart-card">
        <div class="sinb-chart-head">
          <span class="sinb-chart-title">Evidencias del bioindicador</span>
          <span class="sinb-badge sinb-badge-outline">{{ total }} registro{{ total === 1 ? '' : 's' }}</span>
        </div>

        <div v-if="items.length" class="reg-grid">
          <article v-for="e in items" :key="clave(e)" class="reg-card gal-card">
            <div class="gal-media">
              <img
                v-if="srcImagen(e)"
                :src="srcImagen(e)"
                :alt="tituloIndicador"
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
              <h3 class="gal-titulo">{{ indicadorTitulo(e) }}</h3>
              <p class="gal-lugar">{{ comunidad(e) }}<template v-if="municipio(e) !== '—'"> · {{ municipio(e) }}</template></p>
              <p class="gal-lugar">Subida por {{ subio(e) }}</p>
              <div class="gal-pie">
                <span class="gal-fecha">{{ fecha(e) }}</span>
                <span class="gal-cta">{{ formato(e) }}</span>
              </div>
            </div>
          </article>
        </div>

        <div v-else-if="!cargando && !error" class="empty-state">
          <p class="empty-state-title">Sin evidencias</p>
          <p class="empty-state-text">Este bioindicador todavía no tiene fotos o archivos cargados en la galería.</p>
          <router-link to="/sinb/bioindicadores/galeria" class="btn btn-ghost btn-sm" style="margin-top:10px">Explorar la galería</router-link>
        </div>

        <div v-else-if="cargando" class="empty-state">
          <p class="empty-state-text">Cargando evidencias…</p>
        </div>

        <!-- Paginación -->
        <div v-if="items.length" class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
          <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina--; recargar()">← Anterior</button>
            <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++; recargar()">Siguiente →</button>
          </div>
        </div>
      </div>
      </section>

      <!-- ═══════════ Sección: recomendaciones del bioindicador ═══════════ -->
      <section v-show="tab === 'Recomendaciones'">
        <div class="sinb-chart-card">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">Recomendaciones de {{ tituloIndicador }}</span>
            <div class="sinb-chart-tools">
              <span class="sinb-badge sinb-badge-outline">{{ recomendaciones.length }} registro{{ recomendaciones.length === 1 ? '' : 's' }}</span>
              <button type="button" class="btn btn-ghost btn-sm" :disabled="cargandoRec" @click="cargarRecomendaciones">Actualizar</button>
            </div>
          </div>

          <div v-if="errorRec" class="empty-state">
            <p class="empty-state-title">No se pudieron cargar las recomendaciones</p>
            <p class="empty-state-text">{{ errorRec }}</p>
            <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarRecomendaciones">Reintentar</button>
          </div>

          <div v-else-if="cargandoRec && !recomendaciones.length" class="empty-state">
            <p class="empty-state-text">Cargando recomendaciones…</p>
          </div>

          <div v-else-if="recomendaciones.length" class="reg-grid">
            <article v-for="(r, i) in recomendaciones" :key="claveRec(r, i)" class="reg-card gal-card">
              <div class="gal-media">
                <img
                  v-if="srcFotoRecomendacion(r)"
                  :src="srcFotoRecomendacion(r)"
                  :alt="tituloIndicador"
                  loading="lazy"
                  @error="marcarSinImagen(r)"
                />
                <div v-else class="gal-fallback">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z"/></svg>
                  <span class="gal-iniciales">{{ inicialesIndicador() }}</span>
                </div>
                <span class="gal-badge sinb-badge sinb-badge-verde">{{ categoria(r) }}</span>
              </div>
              <div class="gal-cuerpo">
                <h3 class="gal-titulo">{{ titulo(r) }}</h3>
                <p class="gal-lugar">{{ grupoIndicador || grupo(r) }}<template v-if="comunidad(r) !== '—'"> · {{ comunidad(r) }}</template></p>
                <div class="gal-pie">
                  <span class="gal-fecha">{{ fecha(r) }}</span>
                  <router-link
                    v-if="idRecomendacion(r)"
                    :to="`/sinb/recomendaciones/${idRecomendacion(r)}`"
                    class="gal-cta"
                  >Ver detalle →</router-link>
                  <span v-else class="gal-cta gal-cta-sin">Sin detalle</span>
                </div>
              </div>
            </article>
          </div>

          <div v-else class="empty-state">
            <p class="empty-state-title">Sin recomendaciones</p>
            <p class="empty-state-text">Este bioindicador no tiene recomendaciones asociadas por ahora.</p>
            <router-link to="/sinb/recomendaciones" class="btn btn-ghost btn-sm" style="margin-top:10px">Ir a recomendaciones</router-link>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { evidenciasIndicador, recomendacionesIndicador } from '../../api/galeria'
import { indicadoresNaturales, listarCategoriasRecomendacion } from '../../api/catalogos'
import { sinbDownloadUrl } from '../../api/client'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'

/* ═══ C11 — Ficha del bioindicador (`props: true` → /sinb/bioindicadores/indicador/:id).
   GET /sinb/galeria/indicator/{id} (skip, limit) → evidencias paginadas.
   GET /sinb/indicador-natural/{id}/recomendaciones → recomendaciones del indicador.
   GET /sinb/indicador-natural (catálogo completo) → nombre/descripción/grupo.
   Los KPIs se calculan sobre un barrido defensivo de hasta 500 evidencias. ═══ */

const TAM = 12
const LIMITE_KPI = 500
const TABS = ['Evidencias', 'Recomendaciones'] as const
type Tab = (typeof TABS)[number]

const props = defineProps<{ id?: string }>()
const route = useRoute()
const auth = useSinbAuthStore()

const id = computed(() => String(props.id ?? route.params.id ?? ''))

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const total = ref(0)
const pagina = ref(0)

const tab = ref<Tab>('Evidencias')
const cargandoRec = ref(false)
const errorRec = ref('')
const recomendaciones = ref<any[]>([])

function cambiarTab(t: string) {
  tab.value = t as Tab
  if (t === 'Recomendaciones' && !recomendaciones.value.length && !cargandoRec.value) cargarRecomendaciones()
}

const info = ref<any>(null)
const kpiItems = ref<any[]>([])

const enlaceGaleria = computed(() => `/sinb/bioindicadores/galeria?indicador=${encodeURIComponent(id.value)}`)
const enlaceMapa = computed(() => `/sinb/bioindicadores/mapa?indicador=${encodeURIComponent(id.value)}`)

const paginas = computed(() => Math.max(1, Math.ceil(total.value / TAM)))

/* ─── Datos del indicador (defensivo) ─── */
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

const nombreCientifico = computed(() => t(info.value?.nombre_cientifico ?? info.value?.nombre_cientifico_indicador))
const nombreComun = computed(() => t(info.value?.nombre_comun))
const codigoIndicador = computed(() => t(info.value?.codigo))
const descripcionIndicador = computed(() =>
  t(info.value?.descripcion ?? info.value?.desc ?? info.value?.significado,
    'Ficha de evidencias documentadas para este bioindicador en la cadena biocultural.')
)
const grupoIndicador = computed(() =>
  nombreDe(info.value?.grupo ?? info.value?.grupo_biocultural) || t(info.value?.nombre_grupo, '')
)
const tituloIndicador = computed(() => {
  if (nombreComun.value !== '—') return nombreComun.value
  if (nombreCientifico.value !== '—') return nombreCientifico.value
  return nombreDe(info.value) || 'Ficha de bioindicador'
})

/* ─── KPIs ─── */
function baseKpi(): any[] { return kpiItems.value.length ? kpiItems.value : items.value }

const municipiosDistintos = computed(() => {
  const s = new Set<string>()
  for (const e of baseKpi()) {
    const v = municipio(e)
    if (v && v !== '—') s.add(v)
  }
  return s.size
})

const comunidadesDistintas = computed(() => {
  const s = new Set<string>()
  for (const e of baseKpi()) {
    const v = comunidad(e)
    if (v && v !== '—') s.add(v)
  }
  return s.size
})

const evidenciasConGps = computed(() => baseKpi().filter((e) => coords(e) != null).length)

const ultimaFecha = computed(() => {
  const ts: number[] = []
  for (const e of baseKpi()) {
    const v = e?.fecha_subida ?? e?.fecha_carga ?? e?.fecha ?? e?.created_at ?? e?.fecha_registro
    if (!v) continue
    const n = new Date(String(v)).getTime()
    if (Number.isFinite(n)) ts.push(n)
  }
  if (!ts.length) return '—'
  return new Date(Math.max(...ts)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
})

/* ─── Accesos defensivos a la fila ─── */
function t(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function clave(e: any) { return e?.id_evidencia ?? e?.id ?? e?.id_evidencia_archivo ?? Math.random() }

function indicadorTitulo(e: any): string {
  const n = e?.indicador_natural ?? e?.indicador
  return nombreDe(n) || t(e?.nombre_indicador ?? e?.indicador_nombre, 'Sin indicador')
}

function grupo(e: any): string {
  const n = e?.indicador_natural
  const g = (n && typeof n === 'object' ? (n.grupo ?? n.grupo_biocultural) : null)
    ?? e?.grupo ?? e?.grupo_biocultural
  return nombreDe(g) || t(e?.nombre_grupo, 'Sin grupo')
}

function comunidad(e: any): string {
  const registro = e?.observacion_registro ?? e?.registro ?? e?.observacion ?? e?.datos_comunidad
  const anidada = registro && typeof registro === 'object' ? (registro.comunidad ?? registro.nombre_comunidad) : null
  const directa = e?.nombre_comunidad ?? e?.comunidad ?? e?.codigo_comunidad
  return nombreDe(anidada) || nombreDe(directa) || t(directa)
}

function municipio(e: any): string {
  const registro = e?.observacion_registro ?? e?.registro ?? e?.observacion
  return nombreDe(registro && typeof registro === 'object' ? (registro.municipio ?? registro.nombre_municipio) : null)
    || t(e?.nombre_municipio ?? e?.municipio)
}

function subio(e: any): string {
  const u = e?.usuario ?? e?.usuario_subio ?? e?.user ?? e?.subido_por
    ?? e?.usuario_que_subio ?? e?.observacion_registro?.usuario_responsable
  return nombreDe(u) || t(e?.nombre_usuario, '—')
}

function fecha(e: any): string {
  const obs = e?.observacion_registro ?? e?.observacion
  const v = e?.fecha_subida ?? e?.fecha_carga ?? e?.fecha ?? e?.created_at ?? e?.fecha_registro
    ?? (obs && typeof obs === 'object' ? (obs.fecha_inicio ?? obs.fecha_registro) : null)
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return String(v) }
}

function formato(e: any): string {
  const f = e?.formato ?? e?.mime_type ?? e?.tipo ?? e?.extension
  if (f) return String(f).toUpperCase()
  const r = rutaImagen(e)
  if (r && r.includes('.')) return (r.split('.').pop() || '').toUpperCase() || '—'
  return '—'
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

const PARES: [string, string][] = [
  ['lat', 'lon'], ['lat', 'lng'], ['latitud', 'longitud'], ['latitude', 'longitude'],
  ['gps_lat', 'gps_lon'], ['lat_gps', 'lon_gps'], ['latitud_gps', 'longitud_gps'],
  ['coordenada_lat', 'coordenada_lon'], ['y', 'x']
]

function num(v: any): number | null {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function buscarCoords(src: any): [number, number] | null {
  if (!src || typeof src !== 'object') return null
  for (const [ka, kb] of PARES) {
    const a = num(src[ka])
    const b = num(src[kb])
    if (a != null && b != null && Math.abs(a) <= 90 && Math.abs(b) <= 180) return [a, b]
  }
  return null
}

function coords(e: any): [number, number] | null {
  for (const src of [e, e?.metadata, e?.datos_gps, e?.gps, e?.ubicacion, e?.observacion, e?.observacion_registro]) {
    const c = buscarCoords(src)
    if (c) return c
  }
  return null
}

/* ─── Recomendaciones del bioindicador (acceso defensivo) ─── */
function claveRec(r: any, i = 0) {
  const idr = r?.id ?? r?.id_recomendacion
  return idr != null && idr !== '' ? `rec-${idr}` : `rec-${i}`
}

function idRecomendacion(r: any): string {
  const v = r?.id ?? r?.id_recomendacion ?? r?.id_recomendacion_local
  return v != null && v !== '' ? String(v) : ''
}

function titulo(r: any): string {
  return t(r?.titulo ?? r?.texto ?? r?.descripcion ?? r?.recomendacion, 'Sin título')
}

function categoria(r: any): string {
  const c = r?.categoria ?? r?.categoria_recomendacion ?? r?.id_categoria
  if (c && typeof c === 'object') return nombreDe(c) || 'Sin categoría'
  if (c != null && c !== '') {
    const porId = String(c)
    return CATEGORIAS.get(porId) ?? (porId.length > 6 ? 'Sin categoría' : `Categoría ${porId}`)
  }
  return t(r?.nombre_categoria, 'Sin categoría')
}

/** Catálogo de categorías: id → nombre (cargado una vez, si el servidor lo expone). */
const CATEGORIAS = new Map<string, string>()

/** Foto del indicador asociada a la recomendación (cualquier ruta que traiga el servidor). */
function rutaFotoRecomendacion(r: any): string {
  const ind = r?.indicador_natural ?? r?.indicador
  const candidatos: any[] = [
    ind && typeof ind === 'object' ? (ind.foto ?? ind.imagen ?? ind.ruta_archivo ?? ind.url ?? ind.path) : null,
    r?.foto ?? r?.imagen ?? r?.ruta_archivo ?? r?.url ?? r?.path,
    r?.evidencia && typeof r.evidencia === 'object' ? (r.evidencia.ruta_archivo ?? r.evidencia.url) : null
  ]
  for (const bruto of candidatos) {
    const c = bruto && typeof bruto === 'object' ? (bruto.ruta ?? bruto.url ?? bruto.path) : bruto
    if (typeof c === 'string' && c.trim()) return c
  }
  return ''
}

function srcFotoRecomendacion(r: any): string {
  if (r?._sinImagen) return ''
  const ruta = rutaFotoRecomendacion(r)
  return ruta ? sinbDownloadUrl(ruta) : ''
}

function inicialesIndicador(): string {
  const partes = tituloIndicador.value.split(' ').filter(Boolean)
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || 'SB'
}

/* ─── Datos ─── */
async function cargarInfo() {
  info.value = null
  if (!id.value) return
  try {
    const { items: lista } = await indicadoresNaturales.listar({})
    const encontrado = lista.find((i: any) => String(i?.id ?? i?.id_indicador) === id.value)
    if (encontrado) info.value = encontrado
  } catch {
    info.value = null
  }
  try {
    const cats = await listarCategoriasRecomendacion()
    CATEGORIAS.clear()
    for (const c of cats) if (c?.id != null) CATEGORIAS.set(String(c.id), nombreDe(c) || String(c.id))
  } catch {
    /* el catálogo es opcional: si falla se muestra el id de la categoría */
  }
}

async function recargar() {
  if (!id.value) return
  cargando.value = true
  error.value = ''
  try {
    const rs = await Promise.allSettled([
      evidenciasIndicador(id.value, { skip: 0, limit: LIMITE_KPI }),
      evidenciasIndicador(id.value, { skip: pagina.value * TAM, limit: TAM })
    ])
    if (rs[0].status === 'fulfilled') {
      kpiItems.value = rs[0].value.items
      total.value = rs[0].value.total
    } else {
      kpiItems.value = []
    }
    if (rs[1].status === 'fulfilled') {
      items.value = rs[1].value.items
      total.value = rs[1].value.total
      if (!info.value && items.value.length) info.value = items.value[0]?.indicador_natural ?? null
    } else {
      items.value = []
      error.value = mensajeError(rs[1].reason)
    }
  } finally {
    cargando.value = false
  }
}

onMounted(async () => {
  auth.asegurarCargado()
  if (!id.value) return
  await cargarInfo()
  await recargar()
  cargarRecomendaciones()
})

async function cargarRecomendaciones() {
  cargandoRec.value = true
  errorRec.value = ''
  try {
    recomendaciones.value = await recomendacionesIndicador(id.value)
  } catch (e) {
    errorRec.value = mensajeError(e)
    recomendaciones.value = []
  } finally {
    cargandoRec.value = false
  }
}
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }

.reg-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; margin-top: 4px; }
.reg-card {
  position: relative; display: flex; flex-direction: column; gap: 8px;
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-lg, 16px); padding: 14px; color: inherit;
  transition: border-color .15s, box-shadow .15s, transform .15s;
}
.reg-card:hover { border-color: var(--sinb, #2ecc71); box-shadow: 0 6px 18px rgba(9, 13, 20, .07); transform: translateY(-2px); }

.gal-media { position: relative; height: 140px; border-radius: 12px; overflow: hidden; background: var(--gray-50, #f9fafb); display: flex; align-items: center; justify-content: center; }
.gal-media img { width: 100%; height: 100%; object-fit: cover; }
.gal-fallback {
  width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  background: linear-gradient(135deg, var(--sinb-50, #f0fdf4), var(--sinb-100, #dcfce7));
  color: var(--sinb-accent, #15803d);
}
.gal-iniciales { font-size: 20px; font-weight: 800; letter-spacing: .04em; color: var(--sinb-accent, #15803d); }
.gal-badge { position: absolute; top: 8px; right: 8px; max-width: calc(100% - 16px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gal-cuerpo { display: flex; flex-direction: column; gap: 4px; flex: 1; padding: 2px 4px 0; }
.gal-titulo { font-size: 14.5px; font-weight: 800; color: var(--gray-900, #111827); margin: 0; line-height: 1.25; }
.gal-lugar { font-size: 12.5px; color: var(--gray-500, #6b7280); margin: 0; line-height: 1.45; }
.gal-pie { margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--gray-200, #e5e7eb); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.gal-fecha { font-size: 12px; color: var(--gray-400, #9ca3af); font-weight: 600; }
.gal-cta { font-size: 12px; font-weight: 800; color: var(--sinb-accent, #15803d); text-transform: uppercase; letter-spacing: .04em; text-decoration: none; }
.gal-cta-sin { color: var(--gray-400, #9ca3af); font-weight: 600; text-transform: none; letter-spacing: 0; }
.sinb-chart-tools { display: flex; align-items: center; gap: 8px; }
</style>
