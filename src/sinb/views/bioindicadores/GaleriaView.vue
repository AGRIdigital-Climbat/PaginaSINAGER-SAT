<template>
  <div class="sinb-galeria">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Galería de fotos</h1>
        <p class="sinb-page-sub">
          Fotografías documentadas de los indicadores naturales — alcance {{ textoAlcance }}.
        </p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando… {{ progreso }}</span>
        <span v-else class="sinb-badge sinb-badge-outline">{{ filtradas.length }} foto{{ filtradas.length === 1 ? '' : 's' }}</span>
      </div>
    </div>

    <!-- Filtros: buscador, grupo e indicador natural -->
    <div class="toolbar gal-filtros">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por indicador, descripción, persona o grupo…" />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">×</button>
      </div>
      <select class="input gal-sel" v-model="grupoSel" title="Grupo biocultural">
        <option value="">Grupo: todos</option>
        <option v-for="g in grupos" :key="String(g.id)" :value="String(g.id)">{{ texto(g.nombre) }}</option>
      </select>
      <select class="input gal-sel" v-model="indicadorSel" title="Indicador natural">
        <option value="">Indicador: todos</option>
        <option v-for="i in indicadoresOrdenados" :key="String(i.id)" :value="String(i.id)">{{ nombreIndicador(i) }}</option>
      </select>
      <span v-if="hayFiltros" class="gal-limpiar" role="button" tabindex="0" @click="limpiarTodo" @keyup.enter="limpiarTodo">Limpiar ×</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar las fotos</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargar">Reintentar</button>
    </div>

    <div v-else-if="cargando && !fotos.length" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-text">Consultando las fotos de {{ totalIndicadores }} indicadores… {{ progreso }}</p>
    </div>

    <!-- Grilla masonry autoacomodable (verticales, horizontales y distintos tamaños) -->
    <div v-else-if="filtradas.length" class="gal-masonry">
      <article
        v-for="(f, i) in filtradas"
        :key="String(f.id)"
        class="gal-item"
        role="button"
        tabindex="0"
        :title="tituloDe(f)"
        @click="abrirFs(i)"
        @keyup.enter="abrirFs(i)"
      >
        <div class="gal-foto">
          <img
            v-if="srcFoto(f) && !f._sinImagen"
            :src="srcFoto(f)"
            :alt="tituloDe(f)"
            loading="lazy"
            @error="f._sinImagen = true"
          />
          <div v-else class="gal-fallback">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          </div>
          <span class="gal-badge sinb-badge sinb-badge-verde">{{ grupoDe(f) }}</span>

          <div class="gal-hover">
            <h2 class="gal-hover-titulo">{{ tituloDe(f) }}</h2>
            <p class="gal-hover-desc">{{ texto(f.descripcion, 'Sin descripción') }}</p>
            <p class="gal-hover-meta">
              {{ fechaCorta(f) }} · {{ formatoFoto(f) }} · Subida por {{ nombreDe(f.usuario) || '—' }}
            </p>
          </div>
        </div>
      </article>
    </div>

    <div v-else-if="!cargando && !error" class="empty-state">
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p class="empty-state-title">Sin fotos para los filtros</p>
      <p class="empty-state-text">Todavía no hay fotografías que coincidan con la búsqueda, el grupo o el indicador seleccionado.</p>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" @click="limpiarTodo">Limpiar filtros</button>
    </div>

    <!-- Visor a pantalla completa (zoom + siguiente/anterior) -->
    <Teleport to="body">
      <Transition name="fs-fade">
        <div
          v-if="fs && fsFoto"
          class="fs-overlay"
          @click.self="cerrarFs"
          @wheel.prevent="onRueda"
          @mousedown="empezarArrastre"
        >
          <button type="button" class="fs-cerrar" aria-label="Cerrar visor" @click="cerrarFs">✕</button>
          <span class="fs-contador">{{ fsIdx + 1 }}/{{ filtradas.length }}</span>

          <button
            v-if="fsFoto && idIndicador(fsFoto)"
            type="button"
            class="btn btn-primary btn-sm fs-ficha"
            @click="irAFicha(fsFoto)"
          >
            Ver ficha →
          </button>

          <button type="button" class="fs-nav fs-ant" aria-label="Foto anterior" :disabled="filtradas.length < 2" @click.stop="irFs(-1)">‹</button>

          <div class="fs-media" :class="{ 'fs-zoomed': fsZoom > 1 }" @dblclick.stop="zoomDoble">
            <img
              v-if="srcFoto(fsFoto) && !fsFoto._sinImagen"
              :src="srcFoto(fsFoto)"
              :alt="tituloDe(fsFoto)"
              :style="{ transform: `translate(${fsX}px, ${fsY}px) scale(${fsZoom})` }"
              draggable="false"
              @error="fsFoto._sinImagen = true"
            />
            <div v-else class="fs-fallback">Sin vista previa disponible</div>
          </div>

          <button type="button" class="fs-nav fs-sig" aria-label="Foto siguiente" :disabled="filtradas.length < 2" @click.stop="irFs(1)">›</button>

          <div class="fs-zoom-ctrls">
            <button type="button" aria-label="Alejar" title="Alejar (−)" @click.stop="zoomFs(1 / 1.25)">−</button>
            <span class="fs-zoom-nivel">{{ Math.round(fsZoom * 100) }}%</span>
            <button type="button" aria-label="Acercar" title="Acercar (+)" @click.stop="zoomFs(1.25)">＋</button>
            <button type="button" aria-label="Restablecer zoom" title="Restablecer (0)" @click.stop="resetZoom">⟳</button>
          </div>

          <div class="fs-info">
            <div class="fs-info-txt">
              <p class="fs-desc">{{ texto(fsFoto.descripcion, tituloDe(fsFoto)) }}</p>
              <p class="fs-meta">
                {{ tituloDe(fsFoto) }} · Subida por {{ nombreDe(fsFoto.usuario) || '—' }} · {{ fechaCorta(fsFoto) }} · {{ formatoFoto(fsFoto) }}
                <span class="fs-pista">← → navegar · rueda/+ − zoom · Esc cerrar</span>
              </p>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { todasLasFotos, formatoFoto, type FotoIndicador } from '../../api/galeria'
import { listarTodoCatalogo } from '../../api/catalogos'
import { sinbDownloadUrl } from '../../api/client'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo } from '../../utils/roles'

/* ═══ Galería global de fotos — fan-out GET /sinb/indicador-natural/{id}/fotos
   sobre todos los indicadores (concurrencia limitada + caché compartida).
   Diseño: grilla masonry autoacomodable + visor a pantalla completa con zoom
   y siguiente/anterior; filtros en cliente (buscador, grupo, indicador). ═══ */

type FotoGaleria = FotoIndicador & { _sinImagen?: boolean; indicador?: any }

const route = useRoute()
const router = useRouter()
const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const progreso = ref('')
const fotos = ref<FotoGaleria[]>([])
const totalIndicadores = ref(0)

const grupos = ref<any[]>([])
const indicadores = ref<any[]>([])

const grupoSel = ref('')
const indicadorSel = ref('')
const busqueda = ref('')

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

/* ── Filtrado en cliente ── */
const filtradas = computed<FotoGaleria[]>(() => {
  const q = busqueda.value.trim().toLowerCase()
  return fotos.value.filter((f) => {
    if (indicadorSel.value && String(f.id_indicador_natural ?? '') !== indicadorSel.value) return false
    if (grupoSel.value && String(f.indicador?.id_grupo ?? '') !== grupoSel.value) return false
    if (q) {
      const hit = [
        tituloDe(f), f.descripcion, nombreDe(f.usuario), grupoDe(f)
      ].some((v) => v != null && v !== '' && String(v).toLowerCase().includes(q))
      if (!hit) return false
    }
    return true
  })
})

const indicadoresOrdenados = computed(() =>
  [...indicadores.value].sort((a: any, b: any) => nombreIndicador(a).localeCompare(nombreIndicador(b), 'es'))
)

const hayFiltros = computed(() => Boolean(grupoSel.value || indicadorSel.value || busqueda.value.trim()))

/* ── Accesos defensivos ── */
function texto(v: any, alt = '—'): string {
  if (v == null || v === '' || typeof v === 'object') return alt
  return String(v)
}

function nombreDe(obj: any): string {
  if (obj == null || obj === '') return ''
  if (typeof obj === 'string') return obj
  if (typeof obj !== 'object') return String(obj)
  for (const k of ['nombre', 'nombre_comun', 'usuario', 'name', 'codigo']) {
    const v = obj[k]
    if (v != null && v !== '') return String(v)
  }
  return ''
}

function nombreIndicador(i: any): string {
  return texto(i?.nombre_comun, texto(i?.nombre_cientifico, texto(i?.codigo, 'Indicador')))
}

function tituloDe(f: any): string {
  const ind = f?.indicador
  if (ind) return texto(ind.nombre_comun, texto(ind.nombre_cientifico, texto(ind.codigo, 'Indicador')))
  return texto(f?.nombre_indicador, 'Indicador')
}

function grupoDe(f: any): string {
  return texto(f?.indicador?.grupo_nombre ?? f?.indicador?.grupo?.nombre, 'Sin grupo')
}

function idIndicador(f: any): string {
  const id = f?.id_indicador_natural ?? f?.indicador?.id
  return id != null && id !== '' ? String(id) : ''
}

function srcFoto(f: any): string {
  if (!f) return ''
  const r = f?.path_foto ?? f?.url_descarga ?? ''
  return r ? sinbDownloadUrl(r) : ''
}

function fechaCorta(f: any): string {
  const v = f?.creado_en ?? f?.fecha ?? null
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return String(v) }
}

/* ── Visor a pantalla completa (zoom + siguiente/anterior) ── */
const fs = ref(false)
const fsIdx = ref(0)
const fsZoom = ref(1)
const fsX = ref(0)
const fsY = ref(0)
const fsFoto = computed<FotoGaleria | null>(() => filtradas.value[fsIdx.value] ?? null)

function resetZoom() {
  fsZoom.value = 1
  fsX.value = 0
  fsY.value = 0
}

function abrirFs(i: number) {
  if (!filtradas.value.length) return
  fsIdx.value = Math.min(Math.max(0, i), filtradas.value.length - 1)
  resetZoom()
  fs.value = true
  document.body.style.overflow = 'hidden'
}

function cerrarFs() {
  fs.value = false
  resetZoom()
  document.body.style.overflow = ''
}

function irFs(d: number) {
  const n = filtradas.value.length
  if (n < 2) return
  fsIdx.value = (fsIdx.value + d + n) % n
  resetZoom()
}

function zoomFs(factor: number) {
  const z = Math.round(Math.min(5, Math.max(1, fsZoom.value * factor)) * 100) / 100
  fsZoom.value = z
  if (z <= 1) { fsX.value = 0; fsY.value = 0 }
}

function onRueda(e: WheelEvent) {
  if (!fs.value) return
  zoomFs(e.deltaY < 0 ? 1.15 : 1 / 1.15)
}

function zoomDoble() {
  if (fsZoom.value > 1) resetZoom()
  else { fsZoom.value = 2; fsX.value = 0; fsY.value = 0 }
}

let arrastrando = false
let arrX = 0
let arrY = 0
let arrOX = 0
let arrOY = 0

function empezarArrastre(e: MouseEvent) {
  if (!fs.value || fsZoom.value <= 1 || e.button !== 0) return
  arrastrando = true
  arrX = e.clientX
  arrY = e.clientY
  arrOX = fsX.value
  arrOY = fsY.value
  document.addEventListener('mousemove', moverArrastre)
  document.addEventListener('mouseup', terminarArrastre)
}

function moverArrastre(e: MouseEvent) {
  if (!arrastrando) return
  fsX.value = arrOX + (e.clientX - arrX)
  fsY.value = arrOY + (e.clientY - arrY)
}

function terminarArrastre() {
  arrastrando = false
  document.removeEventListener('mousemove', moverArrastre)
  document.removeEventListener('mouseup', terminarArrastre)
}

function onTeclaFs(e: KeyboardEvent) {
  if (!fs.value) return
  const enInput = ['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)
  if (enInput && e.key !== 'Escape') return
  if (e.key === 'Escape') { cerrarFs(); e.preventDefault() }
  else if (e.key === 'ArrowRight') { irFs(1); e.preventDefault() }
  else if (e.key === 'ArrowLeft') { irFs(-1); e.preventDefault() }
  else if (e.key === '+' || e.key === '=') { zoomFs(1.25); e.preventDefault() }
  else if (e.key === '-' || e.key === '_') { zoomFs(1 / 1.25); e.preventDefault() }
  else if (e.key === '0') { resetZoom(); e.preventDefault() }
}

/* ── Acciones ── */
function irAFicha(f: FotoGaleria) {
  const id = idIndicador(f)
  if (!id) return
  cerrarFs()
  router.push(`/sinb/bioindicadores/indicador/${encodeURIComponent(id)}`)
}

function limpiarTodo() {
  grupoSel.value = ''
  indicadorSel.value = ''
  busqueda.value = ''
}

/* ── Carga: indicadores → fan-out de fotos ── */
async function cargar() {
  cargando.value = true
  error.value = ''
  progreso.value = ''
  try {
    const rs = await Promise.allSettled([
      listarTodoCatalogo('/sinb/grupo'),
      listarTodoCatalogo('/sinb/indicador-natural')
    ])
    grupos.value = rs[0].status === 'fulfilled' ? rs[0].value : []
    if (rs[1].status === 'fulfilled') indicadores.value = rs[1].value
    else throw new Error(mensajeError(rs[1].reason))

    const porId = new Map<string, any>(
      indicadores.value.map((i: any) => [String(i?.id ?? ''), i])
    )
    const ids = [...porId.keys()].filter(Boolean)
    totalIndicadores.value = ids.length

    const lista = await todasLasFotos(ids, 8, (k, n) => { progreso.value = `(${k}/${n})` })
    fotos.value = lista
      .map((f) => ({
        ...f,
        _sinImagen: false,
        indicador: porId.get(String(f?.id_indicador_natural ?? '')) ?? null
      }))
      .sort((a, b) => String(b?.creado_en ?? '').localeCompare(String(a?.creado_en ?? '')))
  } catch (e) {
    error.value = mensajeError(e)
    fotos.value = []
  } finally {
    cargando.value = false
    progreso.value = ''
  }
}

onMounted(() => {
  window.addEventListener('keydown', onTeclaFs)
  auth.asegurarCargado()
  const q = route.query.indicador
  if (q != null && q !== '') indicadorSel.value = String(q)
  void cargar()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onTeclaFs)
  terminarArrastre()
  document.body.style.overflow = ''
})
</script>

<style scoped>
.sinb-galeria { display: flex; flex-direction: column; gap: 16px; }

/* ── Filtros ── */
.gal-filtros { flex-wrap: wrap; align-items: center; }
.gal-sel { width: auto; min-width: 150px; font-size: 13px; padding: 8px 10px; border-radius: 10px; }
.gal-limpiar {
  font-size: 12px; font-weight: 800; color: var(--gray-500, #6b7280);
  border: 1px dashed var(--gray-300, #d1d5db); border-radius: 999px;
  padding: 6px 12px; cursor: pointer;
}
.gal-limpiar:hover { color: var(--sinb-accent, #15803d); border-color: var(--sinb-accent, #15803d); }

/* ── Grilla masonry autoacomodable: mosaico continuo, sin recortar fotos ── */
.gal-masonry { column-count: 4; column-gap: 12px; column-fill: balance; }
@media (max-width: 1280px) { .gal-masonry { column-count: 3; } }
@media (max-width: 900px) { .gal-masonry { column-count: 3; column-gap: 10px; } }
@media (max-width: 700px) { .gal-masonry { column-count: 2; column-gap: 10px; } }
@media (max-width: 420px) { .gal-masonry { column-count: 2; column-gap: 8px; } }

.gal-item {
  break-inside: avoid; margin-bottom: 12px;
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 14px; overflow: hidden; cursor: pointer;
  transition: border-color .15s, box-shadow .15s, transform .15s;
}
.gal-item:hover, .gal-item:focus-visible {
  border-color: var(--sinb, #2ecc71); box-shadow: 0 10px 24px rgba(9, 13, 20, .1); transform: translateY(-2px);
  outline: none;
}
.gal-foto { position: relative; background: var(--gray-50, #f9fafb); }
.gal-foto img { display: block; width: 100%; height: auto; max-height: none; object-fit: contain; }
.gal-fallback {
  height: 150px; display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, var(--sinb-50, #f0fdf4), var(--sinb-100, #dcfce7));
  color: var(--sinb-accent, #15803d);
}
.gal-badge { position: absolute; top: 8px; right: 8px; max-width: calc(100% - 16px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Info al pasar el cursor */
.gal-hover {
  position: absolute; left: 0; right: 0; bottom: 0;
  padding: 26px 12px 10px;
  background: linear-gradient(to top, rgba(2, 6, 23, .92), rgba(2, 6, 23, .55) 55%, rgba(2, 6, 23, 0));
  color: #f1f5f9; opacity: 0; transform: translateY(6px);
  transition: opacity .18s ease, transform .18s ease;
  pointer-events: none;
}
.gal-item:hover .gal-hover, .gal-item:focus-visible .gal-hover { opacity: 1; transform: translateY(0); }
.gal-hover-titulo { margin: 0; font-size: 13.5px; font-weight: 800; line-height: 1.3; }
.gal-hover-desc {
  margin: 3px 0 0; font-size: 12px; line-height: 1.4; color: #cbd5e1;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.gal-hover-meta { margin: 5px 0 0; font-size: 11px; font-weight: 700; color: #94a3b8; }

/* ── Visor a pantalla completa (zoom + siguiente/anterior) ── */
.fs-overlay {
  position: fixed; inset: 0; z-index: 1500;
  background: rgba(14, 14, 14, .94);
  display: flex; align-items: center; justify-content: center;
}
.fs-media {
  max-width: 94vw; max-height: 74vh;
  display: flex; align-items: center; justify-content: center;
  transition: transform .12s ease; will-change: transform;
  user-select: none;
}
.fs-media img { max-width: 94vw; max-height: 74vh; object-fit: contain; display: block; border-radius: 4px; box-shadow: 0 24px 60px rgba(0, 0, 0, .55); pointer-events: none; }
.fs-media.fs-zoomed { cursor: grab; }
.fs-media.fs-zoomed:active { cursor: grabbing; }
.fs-fallback { color: #94a3b8; font-size: 14px; padding: 48px; }
.fs-cerrar {
  position: absolute; top: 14px; right: 16px; z-index: 3;
  width: 40px; height: 40px; border-radius: 999px; border: 0;
  background: rgba(148, 163, 184, .16); color: #e2e8f0;
  font-size: 20px; font-weight: 700; line-height: 1; cursor: pointer;
}
.fs-cerrar:hover { background: #DC2626; color: #fff; }
.fs-contador {
  position: absolute; top: 20px; left: 20px; z-index: 3;
  background: rgba(148, 163, 184, .16); color: #e2e8f0;
  font-size: 13px; font-weight: 800; padding: 6px 12px; border-radius: 999px;
}
.fs-ficha {
  position: absolute; top: 18px; left: 50%; transform: translateX(-50%); z-index: 3;
  box-shadow: 0 8px 22px rgba(0, 0, 0, .35);
}
.fs-nav {
  position: absolute; top: 50%; transform: translateY(-50%); z-index: 3;
  width: 48px; height: 48px; border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, .3); background: rgba(15, 23, 42, .72);
  color: #e2e8f0; font-size: 30px; line-height: 1; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s ease;
}
.fs-nav:hover { background: rgba(15, 23, 42, .95); border-color: rgba(226, 232, 240, .5); }
.fs-nav:disabled { opacity: .38; cursor: default; }
.fs-nav:disabled:hover { background: rgba(15, 23, 42, .72); border-color: rgba(148, 163, 184, .3); }
.fs-ant { left: 16px; }
.fs-sig { right: 16px; }
.fs-zoom-ctrls {
  position: absolute; bottom: 92px; left: 50%; transform: translateX(-50%); z-index: 3;
  display: flex; align-items: center; gap: 6px;
  background: rgba(15, 23, 42, .78); border: 1px solid rgba(148, 163, 184, .28);
  padding: 6px 10px; border-radius: 999px;
}
.fs-zoom-ctrls button {
  width: 32px; height: 32px; border-radius: 999px; border: 0;
  background: transparent; color: #e2e8f0; font-size: 17px; font-weight: 800; cursor: pointer;
}
.fs-zoom-ctrls button:hover { background: rgba(148, 163, 184, .25); }
.fs-zoom-nivel { color: #cbd5e1; font-size: 12.5px; font-weight: 800; min-width: 44px; text-align: center; }
.fs-info {
  position: absolute; bottom: 0; left: 0; right: 0; z-index: 3;
  padding: 16px 20px 16px;
  background: linear-gradient(to top, rgba(14, 14, 14, .96), rgba(14, 14, 14, 0));
  color: #cbd5e1;
}
.fs-desc { margin: 0; font-size: 14.5px; font-weight: 700; color: #f1f5f9; }
.fs-meta { margin: 6px 0 0; font-size: 12.5px; color: #94a3b8; font-weight: 600; }
.fs-pista { opacity: .7; margin-left: 14px; }
.fs-fade-enter-active, .fs-fade-leave-active { transition: opacity .18s ease; }
.fs-fade-enter-from, .fs-fade-leave-to { opacity: 0; }
</style>
