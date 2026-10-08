<template>
  <div v-if="idStr && listas.length" class="sfotos" :class="{ 'sfotos--boton': modo === 'boton' }">
    <!-- ═══ Modo tira: miniaturas con scroll horizontal ═══ -->
    <template v-if="modo === 'tira'">
      <div v-if="titulo || galeriaLink" class="sfotos-head">
        <span v-if="titulo" class="sfotos-titulo">{{ titulo }}</span>
        <button v-if="galeriaLink" type="button" class="sfotos-galeria" @click="irGaleria">
          Ver en la galería →
        </button>
      </div>
      <div class="sfotos-tira" role="list" :style="{ '--sf-alto': alto + 'px' }">
        <button
          v-for="(f, i) in visibles"
          :key="claveFoto(f, i)"
          type="button"
          class="sfotos-thumb"
          role="listitem"
          :title="tituloDe(f)"
          @click="abrir(i)"
        >
          <img
            v-if="srcFoto(f) && !f._sinImagen"
            :src="srcFoto(f)"
            :alt="tituloDe(f)"
            loading="lazy"
            draggable="false"
            @error="f._sinImagen = true"
          />
          <span v-else class="sfotos-fallback">📷</span>
        </button>
        <button
          v-if="restantes > 0"
          type="button"
          class="sfotos-thumb sfotos-mas"
          :title="`Ver las ${listas.length} fotos`"
          @click="abrir(visibles.length)"
        >
          +{{ restantes }}
        </button>
      </div>
    </template>

    <!-- ═══ Modo botón: para celdas de tabla angostas ═══ -->
    <button
      v-else
      type="button"
      class="btn btn-ghost btn-sm sfotos-btn"
      :title="`Ver ${listas.length} foto${listas.length === 1 ? '' : 's'} del indicador`"
      @click="abrir(0)"
    >
      📷 Fotos ({{ listas.length }})
    </button>

    <!-- ═══ Visor emergente (Teleport al body, encima de modales) ═══ -->
    <Teleport to="body">
      <Transition name="sf-fade">
        <div v-if="fs && fotoFs" class="sf-overlay" @click.self="cerrarFs">
          <button type="button" class="sf-cerrar" aria-label="Cerrar visor" @click="cerrarFs">✕</button>
          <span class="sf-contador">{{ fsIdx + 1 }}/{{ listas.length }}</span>

          <button type="button" class="sf-nav sf-ant" aria-label="Foto anterior" :disabled="listas.length < 2" @click.stop="irFs(-1)">‹</button>

          <div class="sf-media">
            <img
              v-if="srcFoto(fotoFs) && !fotoFs._sinImagen"
              :src="srcFoto(fotoFs)"
              :alt="tituloDe(fotoFs)"
              draggable="false"
              @error="fotoFs._sinImagen = true"
            />
            <div v-else class="sf-fallback">Sin vista previa disponible</div>
          </div>

          <button type="button" class="sf-nav sf-sig" aria-label="Foto siguiente" :disabled="listas.length < 2" @click.stop="irFs(1)">›</button>

          <div class="sf-info">
            <p class="sf-desc">{{ texto(fotoFs.descripcion, tituloDe(fotoFs)) }}</p>
            <p class="sf-meta">
              {{ tituloDe(fotoFs) }} · {{ fechaCorta(fotoFs) }}
              <span class="sf-pista">← → navegar · Esc cerrar</span>
            </p>
            <button v-if="galeriaLink" type="button" class="btn btn-primary btn-sm sf-ver-galeria" @click="irGaleria">
              Ver en la galería →
            </button>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { fotosIndicadorCacheado, type FotoIndicador } from '../../api/galeria'
import { sinbDownloadUrl } from '../../api/client'

/* ═══ Galería inline del indicador natural — tira de miniaturas con scroll
   horizontal o botón compacto (tablas), + visor emergente propio.
   Datos: fotosIndicadorCacheado(id) (caché compartida con la galería global
   y las fichas → casi siempre sin peticiones extra).
   Si el indicador no tiene fotos NO se renderiza nada (no corresponde). ═══ */

type FotoVista = FotoIndicador & { _sinImagen?: boolean }

const props = withDefaults(
  defineProps<{
    /** Id del indicador natural. */
    id: string | number
    /** 'tira' = miniaturas en scroll horizontal; 'botón' = botón compacto. */
    modo?: 'tira' | 'boton'
    /** Máximo de miniaturas visibles en la tira (el resto en el visor). */
    max?: number
    /** Alto de cada miniatura, en px. */
    alto?: number
    /** Etiqueta sobre la tira (vacío = sin etiqueta). */
    titulo?: string
    /** Muestra el enlace a /sinb/bioindicadores/galeria?indicador=ID. */
    galeriaLink?: boolean
  }>(),
  { modo: 'tira', max: 8, alto: 56, titulo: 'Fotos del indicador', galeriaLink: true }
)

const router = useRouter()

const fotos = ref<FotoVista[]>([])
const fs = ref(false)
const fsIdx = ref(0)
let overflowAnterior = ''

const idStr = computed(() => {
  const v = props.id
  return v != null && v !== '' ? String(v) : ''
})

/** Visible solo cuando hay al menos una foto. */
const listas = computed(() => fotos.value)
const visibles = computed(() => fotos.value.slice(0, props.max))
const restantes = computed(() => Math.max(0, fotos.value.length - visibles.value.length))

const fotoFs = computed<FotoVista | null>(() => fotos.value[fsIdx.value] ?? null)

async function cargar(id: string) {
  fotos.value = []
  if (!id) return
  try {
    const lista = await fotosIndicadorCacheado(id)
    fotos.value = (lista ?? []).map((f) => ({ ...f, _sinImagen: false }))
  } catch {
    fotos.value = []
  }
}

watch(idStr, (v) => void cargar(v), { immediate: true })

/* ── Utilidades ── */
function texto(v: any, alt = '—'): string {
  if (v == null || v === '' || typeof v === 'object') return alt
  return String(v)
}

function claveFoto(f: FotoVista, i: number): string {
  return String(f.id ?? i)
}

function tituloDe(f: FotoVista): string {
  const ind = (f as any)?.indicador
  if (ind) return texto(ind.nombre_comun, texto(ind.nombre_cientifico, texto(ind.codigo, 'Indicador')))
  return texto((f as any)?.nombre_indicador, 'Indicador')
}

function srcFoto(f: FotoVista): string {
  const r = (f as any)?.path_foto ?? (f as any)?.url_descarga ?? ''
  return r ? sinbDownloadUrl(String(r)) : ''
}

function fechaCorta(f: FotoVista): string {
  const v = (f as any)?.creado_en ?? null
  if (!v) return '—'
  try {
    return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return String(v)
  }
}

/* ── Visor ── */
function abrir(i: number) {
  if (!fotos.value.length) return
  fsIdx.value = Math.min(Math.max(0, i), fotos.value.length - 1)
  overflowAnterior = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  fs.value = true
}

function cerrarFs() {
  if (!fs.value) return
  fs.value = false
  document.body.style.overflow = overflowAnterior
}

function irFs(d: number) {
  const n = fotos.value.length
  if (n < 2) return
  fsIdx.value = (fsIdx.value + d + n) % n
}

function irGaleria() {
  const id = idStr.value
  if (!id) return
  cerrarFs()
  router.push({ path: '/sinb/bioindicadores/galeria', query: { indicador: id } })
}

function onTecla(e: KeyboardEvent) {
  if (!fs.value) return
  const enInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
  if (enInput && e.key !== 'Escape') return
  if (e.key === 'Escape') { cerrarFs(); e.preventDefault() }
  else if (e.key === 'ArrowRight') { irFs(1); e.preventDefault() }
  else if (e.key === 'ArrowLeft') { irFs(-1); e.preventDefault() }
}

watch(fs, (abierto) => {
  if (abierto) window.addEventListener('keydown', onTecla)
  else window.removeEventListener('keydown', onTecla)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onTecla)
  if (fs.value) document.body.style.overflow = overflowAnterior
})
</script>

<style scoped>
.sfotos { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.sfotos--boton { display: block; }

.sfotos-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.sfotos-titulo {
  font-size: 11.5px; font-weight: 800; letter-spacing: .02em;
  color: var(--gray-500, #6b7280); text-transform: uppercase;
}
.sfotos-galeria {
  border: 0; background: transparent; padding: 0; cursor: pointer;
  font-size: 11.5px; font-weight: 800; color: var(--sinb-accent, #15803d);
}
.sfotos-galeria:hover { text-decoration: underline; }

/* ── Tira con scroll horizontal ── */
.sfotos-tira {
  display: flex; align-items: center; gap: 6px;
  overflow-x: auto; overflow-y: hidden;
  padding-bottom: 3px;
  scroll-snap-type: x proximity;
  -webkit-overflow-scrolling: touch;
}
.sfotos-tira::-webkit-scrollbar { height: 6px; }
.sfotos-tira::-webkit-scrollbar-thumb { background: var(--gray-300, #d1d5db); border-radius: 999px; }
.sfotos-tira::-webkit-scrollbar-track { background: transparent; }

.sfotos-thumb {
  flex: 0 0 auto; position: relative;
  height: var(--sf-alto, 56px);
  width: calc(var(--sf-alto, 56px) * 4 / 3);
  padding: 0; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px;
  overflow: hidden; cursor: pointer; scroll-snap-align: start;
  background: var(--gray-50, #f9fafb);
  transition: border-color .15s ease, box-shadow .15s ease, transform .15s ease;
}
.sfotos-thumb:hover, .sfotos-thumb:focus-visible {
  border-color: var(--sinb-accent, #15803d);
  box-shadow: 0 4px 12px rgba(9, 13, 20, .12);
  transform: translateY(-1px); outline: none;
}
.sfotos-thumb img {
  display: block; width: 100%; height: 100%; object-fit: cover;
}
.sfotos-fallback {
  display: flex; align-items: center; justify-content: center;
  width: 100%; height: 100%; font-size: 16px; opacity: .55;
  background: linear-gradient(135deg, var(--sinb-50, #f0fdf4), var(--sinb-100, #dcfce7));
}
.sfotos-mas {
  display: flex; align-items: center; justify-content: center;
  font-size: 12.5px; font-weight: 800; color: var(--gray-600, #4b5563);
  background: var(--gray-100, #f3f4f6);
}

/* ── Botón compacto ── */
.sfotos-btn { white-space: nowrap; }

/* ── Visor emergente ── */
.sf-overlay {
  position: fixed; inset: 0; z-index: 1600;
  background: rgba(14, 14, 14, .94);
  display: flex; align-items: center; justify-content: center;
}
.sf-media { display: flex; align-items: center; justify-content: center; }
.sf-media img {
  max-width: 92vw; max-height: 74vh; object-fit: contain; display: block;
  border-radius: 4px; box-shadow: 0 24px 60px rgba(0, 0, 0, .55);
  pointer-events: none;
}
.sf-fallback { color: #94a3b8; font-size: 14px; padding: 48px; }
.sf-cerrar {
  position: absolute; top: 14px; right: 16px; z-index: 3;
  width: 40px; height: 40px; border-radius: 999px; border: 0;
  background: rgba(148, 163, 184, .16); color: #e2e8f0;
  font-size: 20px; font-weight: 700; line-height: 1; cursor: pointer;
}
.sf-cerrar:hover { background: #DC2626; color: #fff; }
.sf-contador {
  position: absolute; top: 20px; left: 20px; z-index: 3;
  background: rgba(148, 163, 184, .16); color: #e2e8f0;
  font-size: 13px; font-weight: 800; padding: 6px 12px; border-radius: 999px;
}
.sf-nav {
  position: absolute; top: 50%; transform: translateY(-50%); z-index: 3;
  width: 48px; height: 48px; border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, .3); background: rgba(15, 23, 42, .72);
  color: #e2e8f0; font-size: 30px; line-height: 1; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s ease;
}
.sf-nav:hover { background: rgba(15, 23, 42, .95); border-color: rgba(226, 232, 240, .5); }
.sf-nav:disabled { opacity: .38; cursor: default; }
.sf-ant { left: 16px; }
.sf-sig { right: 16px; }
.sf-info {
  position: absolute; bottom: 0; left: 0; right: 0; z-index: 3;
  padding: 16px 20px 18px;
  background: linear-gradient(to top, rgba(14, 14, 14, .96), rgba(14, 14, 14, 0));
  color: #cbd5e1; display: flex; flex-direction: column; gap: 6px; align-items: flex-start;
}
.sf-desc { margin: 0; font-size: 14.5px; font-weight: 700; color: #f1f5f9; }
.sf-meta { margin: 0; font-size: 12.5px; color: #94a3b8; font-weight: 600; }
.sf-pista { opacity: .7; margin-left: 14px; }
.sf-ver-galeria { margin-top: 4px; }
.sf-fade-enter-active, .sf-fade-leave-active { transition: opacity .18s ease; }
.sf-fade-enter-from, .sf-fade-leave-to { opacity: 0; }
</style>
