<script setup lang="ts">
/* ═══════════════════════════════════════════════════════════════════
   FOTOGRAMA DE EVIDENCIA FOTOGRÁFICA — componente compartido.
   ─────────────────────────────────────────────────────────────────────
   Usado por:
     • RIDA evento (`/sinagersat/rida/evento/:id`) — fotos del EDAN vinculado
     • EDAN consolidado (`/sinagersat/edanmunicipal/consolidado/:id`)
   Mismo lenguaje visual que la franja de documentos: cabecera con título
   + badge de conteo y carrusel horizontal de cards. Cada foto referencia
   la LOCALIDAD (lugar del EDAN local) y el GRUPO · SECCIÓN de impacto al
   que pertenece. Clic → visor fullscreen con prev/next y teclado (← → Esc).
   Solo lectura: no incluye acciones de subida.
   ═══════════════════════════════════════════════════════════════════ */
import { computed, onBeforeUnmount, ref } from 'vue'

export interface FotoEvidencia {
  id: string
  url: string
  seccion: string
  localidad: string
  detalle?: string
  grupo?: string
}

const props = defineProps<{
  fotos: FotoEvidencia[]
  titulo: string
  subtitulo?: string
  cargando?: boolean
  error?: string
}>()

const activa = ref<number | null>(null)
const total = computed(() => props.fotos.length)
const fotoActual = computed(() =>
  activa.value !== null && activa.value < props.fotos.length ? props.fotos[activa.value] : null)

function captionSpan(f: FotoEvidencia): string {
  const base = [f.grupo, f.seccion].filter(Boolean).join(' · ')
  return f.detalle ? `${base} — ${f.detalle}` : base
}

function abrir(i: number) { activa.value = i }
function cerrar() { activa.value = null }
function siguiente() {
  if (activa.value === null || !total.value) return
  activa.value = (activa.value + 1) % total.value
}
function anterior() {
  if (activa.value === null || !total.value) return
  activa.value = (activa.value - 1 + total.value) % total.value
}

function onTecla(e: KeyboardEvent) {
  if (activa.value === null) return
  if (e.key === 'Escape') cerrar()
  else if (e.key === 'ArrowRight') siguiente()
  else if (e.key === 'ArrowLeft') anterior()
}
window.addEventListener('keydown', onTecla)
onBeforeUnmount(() => window.removeEventListener('keydown', onTecla))
</script>

<template>
  <section class="fot-evidencia">
    <div class="fot-evidencia-head">
      <div class="fot-evidencia-titulos">
        <h2>{{ titulo }}</h2>
        <p v-if="subtitulo">{{ subtitulo }}</p>
      </div>
      <span class="fot-evidencia-count">{{ fotos.length }}</span>
    </div>

    <div v-if="cargando" class="fot-evidencia-cargando">
      <div class="fot-evidencia-spin"></div>
      <span>Cargando fotografías…</span>
    </div>
    <div v-else-if="error" class="fot-evidencia-vacia">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p>{{ error }}</p>
    </div>
    <div v-else-if="!fotos.length" class="fot-evidencia-vacia">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <p>No hay fotografías de respaldo.</p>
      <p class="fot-evidencia-vacia-sub">Aquí aparecerán las fotos de las localidades y sus secciones de impacto.</p>
    </div>
    <div v-else class="fot-evidencia-scroll">
      <figure
        v-for="(f, i) in fotos"
        :key="f.id + '-' + i"
        class="fot-evidencia-item"
        :title="f.localidad + ' — ' + captionSpan(f)"
        @click="abrir(i)"
      >
        <img :src="f.url" :alt="f.detalle || f.seccion" loading="lazy" />
        <figcaption>
          <strong>{{ f.localidad || 'Sin localidad' }}</strong>
          <span>{{ captionSpan(f) }}</span>
        </figcaption>
      </figure>
    </div>

    <!-- Visor fullscreen del fotograma -->
    <Teleport to="body">
      <div v-if="fotoActual" class="fot-visor" @click.self="cerrar">
        <button type="button" class="fot-visor-nav fot-visor-nav--prev" aria-label="Anterior" @click.stop="anterior">‹</button>
        <img class="fot-visor-img" :src="fotoActual.url" :alt="fotoActual.detalle || fotoActual.seccion" />
        <button type="button" class="fot-visor-nav fot-visor-nav--next" aria-label="Siguiente" @click.stop="siguiente">›</button>
        <div class="fot-visor-info">
          {{ (activa ?? 0) + 1 }} / {{ total }} — {{ fotoActual.localidad || '—' }} — {{ captionSpan(fotoActual) }}
        </div>
        <button type="button" class="fot-visor-x" aria-label="Cerrar" @click="cerrar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.fot-evidencia {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 16px 20px;
  margin-bottom: 16px;
}
.fot-evidencia-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}
.fot-evidencia-titulos h2 { margin: 0; font-size: 16px; font-weight: 800; color: var(--gray-800); }
.fot-evidencia-titulos p { margin: 3px 0 0; font-size: 12.5px; color: var(--gray-500); }
.fot-evidencia-count {
  font-size: 12px;
  font-weight: 700;
  color: var(--gray-700);
  background: var(--gray-100);
  border: 1px solid var(--gray-200);
  border-radius: 999px;
  padding: 5px 12px;
  white-space: nowrap;
}

/* Carrusel horizontal (mismo patrón que la franja de documentos) */
.fot-evidencia-scroll {
  display: flex;
  gap: 12px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 2px 2px 10px;
  scrollbar-width: thin;
}
.fot-evidencia-scroll::-webkit-scrollbar { height: 8px; }
.fot-evidencia-scroll::-webkit-scrollbar-thumb {
  background: var(--gray-300, #CBD5E1);
  border-radius: 999px;
}
.fot-evidencia-item {
  flex: 0 0 auto;
  width: 210px;
  margin: 0;
  position: relative;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  overflow: hidden;
  cursor: pointer;
  background: var(--gray-100);
  transition: box-shadow 0.15s, transform 0.15s;
}
.fot-evidencia-item:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
.fot-evidencia-item img { width: 100%; height: 150px; object-fit: cover; display: block; }
/* Caption superpuesto sobre la foto: la card ocupa solo la altura de la imagen */
.fot-evidencia-item figcaption {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 18px 9px 7px;
  display: flex;
  flex-direction: column;
  gap: 1px;
  background: linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(15, 23, 42, 0.72) 55%, rgba(15, 23, 42, 0.85) 100%);
  color: #fff;
}
.fot-evidencia-item figcaption strong {
  font-size: 11.5px;
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}
.fot-evidencia-item figcaption span {
  font-size: 10px;
  line-height: 1.3;
  color: rgba(255, 255, 255, 0.88);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.fot-evidencia-cargando {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px 8px;
  font-size: 13px;
  color: var(--gray-500);
}
.fot-evidencia-spin {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 3px solid var(--gray-200);
  border-top-color: var(--gray-500);
  animation: fot-evidencia-giro 0.8s linear infinite;
}
@keyframes fot-evidencia-giro { to { transform: rotate(360deg); } }
.fot-evidencia-vacia {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 26px 16px;
  border: 2px dashed var(--gray-200);
  border-radius: var(--radius-md);
  background: var(--gray-50);
  color: var(--gray-400);
  text-align: center;
  font-size: 13px;
}
.fot-evidencia-vacia p { margin: 0; }
.fot-evidencia-vacia-sub { font-size: 11.5px; color: var(--gray-400); }

/* Visor fullscreen (mismo lenguaje que el de RIDA/EDAN, prefijo propio) */
.fot-visor {
  position: fixed;
  inset: 0;
  z-index: 1300;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
}
.fot-visor-img {
  max-width: 88vw;
  max-height: 86vh;
  object-fit: contain;
  border-radius: var(--radius-sm);
}
.fot-visor-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.fot-visor-nav:hover { background: rgba(255, 255, 255, 0.28); }
.fot-visor-nav--prev { left: 20px; }
.fot-visor-nav--next { right: 20px; }
.fot-visor-info {
  position: absolute;
  bottom: 22px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 12.5px;
  padding: 7px 14px;
  border-radius: 999px;
  white-space: nowrap;
  max-width: 90vw;
  overflow: hidden;
  text-overflow: ellipsis;
}
.fot-visor-x {
  position: absolute;
  top: 18px;
  right: 20px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.fot-visor-x:hover { background: rgba(255, 255, 255, 0.15); }
</style>
