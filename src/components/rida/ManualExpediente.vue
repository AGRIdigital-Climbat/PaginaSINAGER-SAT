<template>
  <div :id="anchorId" class="ahx-manual-full">
    <div class="ahx-manual-wrap">
      <div class="ahx-manual-toolbar">
        <span class="ahx-manual-page">Página {{ manualPage }} / {{ manualTotal }}</span>
        <div class="ahx-manual-nav">
          <button type="button" class="btn btn-ghost btn-sm" @click="speakManualPage(manualPage, $event)">{{ speakingPage === manualPage ? 'Pausar audio' : 'Escuchar' }}</button>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="!manualCanPrev" @click="manualPrev">Anterior</button>
          <button type="button" class="btn btn-secondary btn-sm" :disabled="!manualCanNext" @click="manualNext">Siguiente</button>
        </div>
      </div>

      <div class="ahx-manual-book-shell">
        <button type="button" class="ahx-book-side-btn is-prev" :disabled="!manualCanPrev" aria-label="Página anterior" @click="manualPrev">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
        <button type="button" class="ahx-book-side-btn is-next" :disabled="!manualCanNext" aria-label="Página siguiente" @click="manualNext">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"></polyline></svg>
        </button>

        <div ref="manualBookEl" class="ahx-manual-book" :class="{ 'is-cover-open': manualPage <= 1 }" :style="{ height: manualHeight + 'px' }">
          <article
            v-for="(page, idx) in effectiveManualPages"
            :key="idx"
            class="ahx-book-page"
            :class="{ 'is-cover-page': idx === 0 || !!page.backCover, 'is-step-start': !!page.isStepStart, 'is-step-page': !!page.stepKey }"
            :data-density="idx === 0 || page.backCover ? 'hard' : 'soft'"
            :style="page.accent ? ({ '--step-accent': page.accent } as any) : undefined"
          >
            <div class="ahx-book-page-inner" :class="{ 'is-cover-inner': idx === 0 || !!page.backCover }">
              <template v-if="idx === 0">
                <div class="ahx-cover" :class="{ 'con-mascota': !!portadaMascotaSrc }" :style="{ '--cover-accent': accent } as any">
                  <template v-if="portadaMascotaSrc">
                    <div class="ahx-cover-logos">
                      <span class="ahx-cover-logo-mini"><img src="/images/logo_sinager.png" alt="SINAGER" /></span>
                      <span class="ahx-cover-logo-mini"><img src="/images/LOGO_VIDECI.png" alt="VIDECI" /></span>
                    </div>
                    <p class="ahx-cover-kicker">SINAGER-SAT</p>
                    <img
                      class="ahx-cover-mascota-hero"
                      :src="portadaMascotaSrc"
                      alt="Mascota de ayuda del formulario EDAN"
                      draggable="false"
                    />
                  </template>
                  <template v-else>
                    <p class="ahx-cover-kicker">SINAGER-SAT</p>
                    <div class="ahx-cover-logo-wrap">
                      <img class="ahx-cover-logo" src="/images/LOGO_VIDECI.png" alt="VIDECI" />
                    </div>
                  </template>
                  <div class="ahx-cover-badge" :style="{ color: accent }">{{ badge }}</div>
                  <p class="ahx-cover-system">{{ sistema }}</p>
                  <h3 class="ahx-cover-title">{{ props.tituloLine1 }}<br />{{ props.tituloLine2 }}</h3>
                  <div class="ahx-cover-line"></div>
                  <p class="ahx-cover-sub">{{ portadaSub }}</p>
                  <div class="ahx-cover-meta">
                    <p class="ahx-cover-meta-label">Perfil</p>
                    <p class="ahx-cover-role">{{ perfil }}</p>
                  </div>
                  <div class="ahx-cover-foot">
                    <p class="ahx-cover-hint">Abre la siguiente página para comenzar</p>
                  </div>
                </div>
              </template>
              <template v-else-if="page.backCover">
                <div class="ahx-cover ahx-cover-back" :style="{ '--cover-accent': accent } as any">
                  <div class="ahx-cover-logo-wrap ahx-cover-logo-wrap-back">
                    <img class="ahx-cover-logo" src="/images/LOGO_VIDECI.png" alt="VIDECI" />
                  </div>
                  <div class="ahx-cover-line"></div>
                </div>
              </template>
              <template v-else-if="page.blank">
                <div class="ahx-book-blank">
                  <p class="ahx-book-blank-kicker">SINAGER-SAT</p>
                  <p class="ahx-book-blank-title">{{ props.titulo }}</p>
                  <p class="ahx-book-blank-note">Página en blanco</p>
                </div>
              </template>
              <template v-else>
                <div v-if="page.stepKey" class="ahx-book-stepbar" :style="{ background: page.accent || '#6B7280' }"></div>
                <div v-if="page.isStepStart" class="ahx-book-step-badge" :style="{ color: page.accent || '#374151', borderColor: page.accent || '#D1D5DB', background: '#fff' }">
                  <span class="ahx-book-step-dot" :style="{ background: page.accent || '#6B7280' }"></span>
                  Nuevo paso
                </div>
                <div v-else-if="page.stepKey" class="ahx-book-step-badge" :style="{ color: page.accent || '#374151', borderColor: page.accent || '#D1D5DB', background: '#fff' }">
                  <span class="ahx-book-step-dot" :style="{ background: page.accent || '#6B7280' }"></span>
                  Continuación
                </div>
                <p v-if="page.kicker" class="ahx-book-kicker">{{ page.kicker }}</p>
                <h3 v-if="page.title" class="ahx-book-title" :style="page.accent ? { color: page.accent } : undefined">{{ page.title }}</h3>
                <p v-if="page.lead" class="ahx-book-lead" :class="{ 'is-cont': !page.isStepStart && !!page.stepKey }">{{ page.lead }}</p>
                <p v-if="page.when" class="ahx-book-when"><strong>Cuándo inicia:</strong> {{ page.when.replace('Cuándo inicia: ', '') }}</p>

                <template v-for="(block, bIdx) in page.blocks" :key="bIdx">
                  <div v-if="block.kind === 'rule'" class="ahx-book-rule">
                    <p class="ahx-book-rule-title">{{ block.title }}</p>
                    <ul v-if="block.items && block.items.length">
                      <li v-for="(item, kIdx) in block.items" :key="kIdx">{{ item }}</li>
                    </ul>
                    <p v-else>{{ block.text }}</p>
                  </div>
                  <div v-else-if="block.kind === 'example'" class="ahx-book-block ahx-book-example">
                    <p class="ahx-book-block-title">{{ block.title }}</p>
                    <ul v-if="block.items && block.items.length">
                      <li v-for="(item, kIdx) in block.items" :key="kIdx">{{ item }}</li>
                    </ul>
                    <p v-else>{{ block.text }}</p>
                  </div>
                  <div v-else-if="block.kind === 'role'" class="ahx-book-block ahx-book-role">
                    <p class="ahx-book-block-title">{{ block.title }}</p>
                    <ul v-if="block.items && block.items.length">
                      <li v-for="(item, kIdx) in block.items" :key="kIdx">{{ item }}</li>
                    </ul>
                    <p v-else>{{ block.text }}</p>
                  </div>
                  <div v-else class="ahx-book-block">
                    <p class="ahx-book-block-title">{{ block.title }}</p>
                    <ul v-if="block.items && block.items.length">
                      <li v-for="(item, iIdx) in block.items" :key="iIdx">{{ item }}</li>
                    </ul>
                    <p v-else>{{ block.text }}</p>
                  </div>
                </template>

                <p v-if="page.hint" class="ahx-book-hint">{{ page.hint }}</p>
                <p v-if="page.end" class="ahx-book-end">Fin del manual.</p>
                <span class="ahx-book-num">{{ idx + 1 }}</span>
              </template>
            </div>
          </article>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PageFlip } from 'page-flip'
import type { ManualPagina } from '../../types/manual'
import { PERSONAJES } from '../../utils/edanAyudas'

const props = withDefaults(defineProps<{
  pages: ManualPagina[]
  sistema: string
  perfil: string
  badge?: string
  portadaSub?: string
  activeStep?: string | null
  accent?: string
  anchorId?: string
  titulo?: string
  tituloLine1?: string
  tituloLine2?: string
  /** Mascota de la guía + doble logo institucional en la tapa. Formato ESTÁNDAR
   *  de los modales; pasar `false` para la tapa institucional clásica. */
  portadaMascota?: boolean
}>(), {
  badge: 'RIDA',
  portadaSub: 'Guía operativa del flujo de gestión',
  activeStep: null,
  accent: '#C81E45',
  anchorId: 'manual-expediente',
  titulo: 'Manual del expediente',
  tituloLine1: 'Manual del',
  tituloLine2: 'expediente',
  portadaMascota: true
})

const emit = defineEmits<{
  (e: 'flip', payload: { page: number; stepKey: string | null }): void
}>()

const manualBookEl = ref<HTMLElement | null>(null)
let pageFlip: any = null
const manualPage = ref(1)
const manualHeight = ref(700)

/**
 * Mascota de la tapa frontal (opt-in con `portadaMascota`): los mismos
 * personajes de la guía del wizard (`PERSONAJES` de `edanAyudas.ts`). Se elige
 * **al azar al montar** el libro —el modal lo desmonta/monta en cada apertura
 * (v-if)—, igual que hace `WizardAyuda.vue`, y se mantiene estable mientras el
 * manual está abierto (no cambia al voltear hojas ni al redimensionar).
 */
const portadaMascotaSrc = ref(
  props.portadaMascota && PERSONAJES.length
    ? PERSONAJES[Math.floor(Math.random() * PERSONAJES.length)]
    : ''
)

function measureManualHeight(): number {
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const h = Math.max(520, Math.min(760, Math.floor(vh * 0.74)))
  manualHeight.value = h
  return h
}

/**
 * Invariantes del libro (page-flip con showCover=true; verificado en su fuente:
 * createSpread deja [0] suelta y agrupa desde 1): el total debe ser PAR para
 * que la última hoja —la TAPA trasera— quede SUELTA y se voltee como cubierta
 * dura. SIEMPRE devuelve un arreglo NUEVO: `manualRenderPages` es un ref y, si
 * se reasigna la MISMA referencia (mutación in-place), Vue no re-renderiza el
 * v-for, page-flip recibe nodos desincronizados y la tapa final quedaba
 * huérfana fuera del wrapper (sin animación).
 * ESTRUCTURA: [0]=tapa frontal, [1]=contraportada blank, contenido...,
 * última=tapa trasera backCover. Nunca contenido en las tapas.
 */
function asegurarTapas(input: ManualPagina[]): ManualPagina[] {
  const vacia: ManualPagina = { kicker: '', title: '', blocks: [], blank: true }
  // Copia superficial con el último elemento clonado (se le marca backCover).
  const pages = input.map((p, i) => (i === input.length - 1 ? { ...p } : p))
  // Última página = tapa trasera (blank), nunca contenido.
  const last = pages[pages.length - 1]
  if (!last?.backCover) {
    if (last?.blank) last.backCover = true
    else pages.push({ ...vacia, blank: true, backCover: true })
  }
  // Paridad: si falta, insertar blank ANTES de la tapa para que la tapa
  // trasera siga siendo la última hoja suelta.
  if (pages.length % 2 !== 0) pages.splice(pages.length - 1, 0, { ...vacia })
  return pages
}

const manualPages = computed<ManualPagina[]>(() => {
  const portada: ManualPagina = {
    kicker: `SINAGER-SAT / ${props.badge}`,
    title: props.titulo,
    lead: `${props.sistema} — Guía para ${props.perfil}`,
    blocks: [],
    hint: 'Abre el manual para ver el resumen y los pasos.'
  }
  const vacia: ManualPagina = { kicker: '', title: '', blocks: [], blank: true }
  // ESTRUCTURA DEL LIBRO (no cambiar sin revisar):
  // - index 0 = TAPA frontal (portada). NUNCA contenido.
  // - index 1 = contraportada interior (blank). NUNCA contenido.
  // - ...props.pages... = contenido real del manual.
  // - última página = TAPA trasera (backCover). NUNCA contenido.
  // El total debe ser par (requisito de page-flip / spreads) → asegurarTapas().
  return asegurarTapas([portada, { ...vacia }, ...props.pages])
})

const manualRenderPages = ref<ManualPagina[]>([])
const manualPaginating = ref(false)
const effectiveManualPages = computed(() => {
  if (manualPaginating.value) return manualRenderPages.value
  return manualRenderPages.value.length ? manualRenderPages.value : manualPages.value
})
const manualTotal = computed(() => effectiveManualPages.value.length)
const manualCanPrev = computed(() => manualPage.value > 1)
const manualCanNext = computed(() => manualPage.value < manualTotal.value)

function normStep(value?: string | null): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function manualPageForStep(stepKey: string): number {
  const key = normStep(stepKey)
  const pages = effectiveManualPages.value
  const firstStepPage = pages.findIndex(p => normStep(p.stepKey) === key && p.isStepStart)
  return firstStepPage >= 0 ? (firstStepPage + 1) : 3
}

function stepForManualPage(pageNumber: number): string | null {
  const p = effectiveManualPages.value[pageNumber - 1]
  return p?.stepKey ? p.stepKey : null
}

function stepForSpread(leftPageNumber: number): string | null {
  const pages = effectiveManualPages.value
  const right = pages[leftPageNumber]
  if (right?.isStepStart && right.stepKey) return right.stepKey
  return stepForManualPage(leftPageNumber)
}

let manualAutoStep = ''
function irAInicioPasoMotor() {
  if (!pageFlip) return
  const step = props.activeStep
  if (!step) return
  const key = normStep(step)
  if (key === manualAutoStep) return
  manualAutoStep = key
  const target = manualPageForStep(step)
  if (target > 1) {
    try { pageFlip?.flip?.(target - 1) } catch { /* noop */ }
  }
}

function goToStep(stepKey: string) {
  const page = manualPageForStep(stepKey)
  try { pageFlip?.flip?.(page - 1) } catch { /* noop */ }
}

/* ═══════ Paginación inteligente (misma lógica del manual de AH) ═══════ */
const MANUAL_PAGE_SAFE = 20
let manualResizeObserver: ResizeObserver | null = null
let manualResizeTimer: any = null
let lastManualW = 0
let lastManualH = 0; void lastManualH
let manualResizing = false

/**
 * Hojas del libro = hijos DIRECTOS de .ahx-manual-book. Se usa ':scope >' a
 * propósito: tras page-flip, las hojas viven dentro de `.stf__wrapper`
 * (descendientes). Un `querySelectorAll('.ahx-book-page')` sin scope contaría
 * tanto las hojas nuevas del v-for (hijos directos) como los fantasmas dentro
 * del wrapper → la tapa final quedaba fuera de la lista pasada a
 * `loadFromHTML` (sin `stf__item`, estática, sin animación).
 */
function bookArticles(el: HTMLElement): HTMLElement[] {
  return Array.from(el.querySelectorAll<HTMLElement>(':scope > .ahx-book-page'))
}

function applyMeasureBoxes(pages: HTMLElement[], pageW: number, pageH: number) {
  for (const p of pages) {
    p.style.width = `${pageW}px`
    p.style.height = `${pageH}px`
  }
}

function clearMeasureBoxes(pages: HTMLElement[]) {
  for (const p of pages) {
    p.style.width = ''
    p.style.height = ''
  }
}

function overflowBlockIndex(pageEl: HTMLElement): number {
  const inner = pageEl.querySelector<HTMLElement>('.ahx-book-page-inner')
  if (!inner) return -1
  const padB = parseFloat(getComputedStyle(inner).paddingBottom) || 0
  const limit = inner.getBoundingClientRect().bottom - padB - MANUAL_PAGE_SAFE
  const blocks = Array.from(inner.querySelectorAll<HTMLElement>(':scope > .ahx-book-rule, :scope > .ahx-book-block'))
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].getBoundingClientRect().bottom > limit) return i
  }
  // Pistas/cierre que empujan el contenido fuera de la hoja. Se excluyen los
  // elementos absolutos (número de página, barra de paso): están anclados al
  // borde inferior y marcaban falso desborde en todas las hojas.
  const children = Array.from(inner.children).filter((el) => {
    if (el.classList.contains('ahx-book-stepbar')) return false
    const st = getComputedStyle(el)
    return st.position !== 'absolute' && st.position !== 'fixed'
  })
  let lastBottom = 0
  for (const child of children) lastBottom = Math.max(lastBottom, child.getBoundingClientRect().bottom)
  if (blocks.length && lastBottom > limit) return blocks.length - 1
  return -1
}

function continuationTitle(title: string): string {
  const base = String(title || '').replace(/\s*\(continuación\)\s*$/i, '')
  return base ? `${base} (continuación)` : 'Continuación'
}

function continuationPage(page: ManualPagina, blocks: ManualPagina['blocks']): ManualPagina {
  return {
    kicker: page.kicker,
    title: continuationTitle(page.title),
    lead: page.lead ? `${String(page.lead).replace(/\s*·?\s*continuación\s*$/i, '')} · continuación` : 'Continuación',
    blocks,
    accent: page.accent,
    stepKey: page.stepKey,
    isStepStart: false,
    hint: page.hint,
    end: page.end,
  }
}

function splitManualPage(page: ManualPagina, blockIndex: number): [ManualPagina, ManualPagina] {
  const first: ManualPagina = { ...page, blocks: page.blocks.slice(0, blockIndex), hint: undefined, end: false }
  const cont = continuationPage(page, page.blocks.slice(blockIndex))
  return [first, cont]
}

function splitLongItemBlock(page: ManualPagina, pageEl: HTMLElement): [ManualPagina, ManualPagina] | null {
  const firstBlock = page.blocks[0]
  if (!firstBlock?.items || firstBlock.items.length < 2) return null
  const inner = pageEl.querySelector<HTMLElement>('.ahx-book-page-inner')
  const blockEl = inner?.querySelector<HTMLElement>(':scope > .ahx-book-block, :scope > .ahx-book-rule')
  const lis = blockEl ? Array.from(blockEl.querySelectorAll<HTMLElement>('li')) : []
  if (!inner || !lis.length) return null
  const padB = parseFloat(getComputedStyle(inner).paddingBottom) || 0
  const limit = inner.getBoundingClientRect().bottom - padB - MANUAL_PAGE_SAFE
  let take = 0
  for (const li of lis) {
    if (take < firstBlock.items.length && li.getBoundingClientRect().bottom <= limit) take++
    else break
  }
  if (take <= 0 || take >= firstBlock.items.length) return null
  const first: ManualPagina = {
    ...page,
    blocks: [{ ...firstBlock, items: firstBlock.items.slice(0, take) }, ...page.blocks.slice(1)],
    hint: undefined,
    end: false,
  }
  const restBlock = { ...firstBlock, title: `${firstBlock.title} (continuación)`, items: firstBlock.items.slice(take) }
  const cont = continuationPage(page, [restBlock, ...page.blocks.slice(1)])
  return [first, cont]
}

async function paginateManualPages(pageW: number, pageH: number): Promise<HTMLElement[]> {
  const el = manualBookEl.value
  if (!el) return []
  manualPaginating.value = true
  try {
    manualRenderPages.value = []
    await nextTick()

    let pages = manualPages.value
    for (let pass = 0; pass < 10; pass++) {
      manualRenderPages.value = pages
      await nextTick()
      const nodes = bookArticles(el)
      applyMeasureBoxes(nodes, pageW, pageH)
      const updates: Array<{ index: number; pair: [ManualPagina, ManualPagina] | null }> = []
      nodes.forEach((node, i) => {
        const data = pages[i]
        if (!data || data.blank) return
        const blockIndex = overflowBlockIndex(node)
        if (blockIndex < 0) return
        if (blockIndex === 0) {
          // Nunca generar una hoja solo con el título: si el primer bloque no
          // cabe, se parten sus ítems (o se deja fluir) en vez de crear una
          // página inicial vacía y otra de continuación.
          updates.push({ index: i, pair: splitLongItemBlock(data, node) })
          return
        }
        updates.push({ index: i, pair: splitManualPage(data, blockIndex) })
      })
      if (!updates.length || updates.every(u => !u.pair)) break
      for (const u of updates.sort((a, b) => b.index - a.index)) {
        if (!u.pair) continue
        pages = [...pages.slice(0, u.index), u.pair[0], u.pair[1], ...pages.slice(u.index + 1)]
      }
    }

    // Tras partir hojas, la lista puede quedar impar o con la tapa trasera
    // desplazada: re-asegurar paridad + tapa final antes de renderizar.
    pages = asegurarTapas(pages)
    manualRenderPages.value = pages
    await nextTick()
    manualPaginating.value = false
    await nextTick()
    const finalNodes = bookArticles(el)
    clearMeasureBoxes(finalNodes)
    return finalNodes
  } finally {
    manualPaginating.value = false
  }
}

async function initManualBook() {
  if (manualResizing) return
  manualResizing = true
  await nextTick()
  try {
    destroyManualBook()
    const el = manualBookEl.value
    if (!el) return
    const container = el.parentElement as HTMLElement | null
    const containerW = Math.round((container?.getBoundingClientRect().width || el.getBoundingClientRect().width || 800))
    const h = measureManualHeight()
    lastManualW = containerW
    lastManualH = h
    await nextTick()
    const shell = manualBookEl.value?.parentElement as HTMLElement | null
    const st = shell ? getComputedStyle(shell) : null
    const padX = st ? (parseFloat(st.paddingLeft) || 0) + (parseFloat(st.paddingRight) || 0) : 16
    const pageW = Math.max(220, Math.min(520, Math.floor((containerW - padX - 16) / 2)))
    const pages = await paginateManualPages(pageW, h)
    if (!pages.length) return
    pageFlip = new (PageFlip as any)(el, {
      width: pageW,
      height: h,
      size: 'fixed',
      minWidth: 280,
      maxWidth: 520,
      minHeight: 400,
      maxHeight: 1400,
      maxShadowOpacity: 0.15,
      showCover: true,
      usePortrait: false,
      mobileScrollSupport: true,
      useMouseEvents: false,
      swipeDistance: 30,
      clickEventForward: true,
      flippingTime: 700,
      startPage: 0,
      drawShadow: true,
    })
    pageFlip.loadFromHTML(pages)
    manualPage.value = 1
    pageFlip.on('flip', (e: any) => {
      manualPage.value = Number(e?.data ?? 0) + 1
      stopManualSpeech()
      emit('flip', { page: manualPage.value, stepKey: stepForSpread(manualPage.value) })
    })
    manualAutoStep = ''
    irAInicioPasoMotor()
    setupManualResizeObserver()
  } catch (e) {
    console.error('[manual] init error', e)
  } finally {
    manualResizing = false
  }
}

function destroyManualBook() {
  stopManualSpeech()
  const block = pageFlip?.block as HTMLElement | undefined
  // `PageFlip.destroy()` elimina el nodo contenedor, que es administrado por
  // Vue. Evitamos esa eliminación para poder reinicializar sobre el mismo nodo;
  // las páginas se vuelven a renderizar desde cero en `paginateManualPages`.
  if (block) block.remove = () => {}
  try { pageFlip?.destroy?.() } catch { /* noop */ }
  pageFlip = null
  if (block) {
    block.classList.remove('stf__parent')
    block.style.minWidth = ''
    block.style.minHeight = ''
    block.style.display = ''
  }
  // Limpiar restos del libro anterior: las hojas quedan dentro de
  // `.stf__wrapper` tras page-flip. Se devuelven como hijos directos del
  // contenedor (así las espera el v-for de Vue) y se elimina el wrapper; si
  // no, el siguiente init mediría hojas fantasma y la tapa final perdería su
  // posición/animación.
  const book = manualBookEl.value || (block ? block.querySelector<HTMLElement>('.ahx-manual-book') : null)
  if (book) {
    const wrappers = Array.from(book.querySelectorAll<HTMLElement>(':scope > .stf__wrapper'))
    for (const w of wrappers) {
      for (const child of Array.from(w.children)) book.appendChild(child)
      w.remove()
    }
  }
}

function setupManualResizeObserver() {
  if (manualResizeObserver) return
  if (typeof ResizeObserver === 'undefined') return
  manualResizeObserver = new ResizeObserver(() => {
    if (manualResizing) return
    const container = manualBookEl.value?.parentElement as HTMLElement | null
    if (!container) return
    const w = Math.round(container.getBoundingClientRect().width)
    if (Math.abs(w - lastManualW) < 10) return
    clearTimeout(manualResizeTimer)
    manualResizeTimer = setTimeout(() => { void initManualBook() }, 200)
  })
  const target = manualBookEl.value?.parentElement || manualBookEl.value
  if (target) manualResizeObserver.observe(target)
}

function manualPrev() { pageFlip?.flipPrev?.() }
function manualNext() { pageFlip?.flipNext?.() }

function scrollIntoView() {
  const el = document.getElementById(props.anchorId)
  if (!el) return
  let scroller: HTMLElement | null = el.parentElement as HTMLElement | null
  while (scroller) {
    const st = getComputedStyle(scroller)
    if ((st.overflowY === 'auto' || st.overflowY === 'scroll' || st.overflowY === 'overlay') && scroller.scrollHeight > scroller.clientHeight + 10) break
    scroller = scroller.parentElement as HTMLElement | null
  }
  if (scroller) {
    const top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 16
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY - 90
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  }
}

const speakingPage = ref<number | null>(null)

function stopManualSpeech() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  speakingPage.value = null
}

function speakManualPage(pageNumber: number, evt?: Event) {
  evt?.stopPropagation()
  if (!('speechSynthesis' in window)) return
  if (speakingPage.value === pageNumber) {
    stopManualSpeech()
    return
  }
  const page = manualBookEl.value?.querySelectorAll<HTMLElement>('.ahx-book-page')[pageNumber - 1]
  if (!page) return
  const text = Array.from(page.querySelectorAll('h3,p,li'))
    .map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('. ')
  stopManualSpeech()
  const utter = new SpeechSynthesisUtterance(text)
  utter.lang = 'es-BO'
  const voices = window.speechSynthesis.getVoices()
  const esVoice = voices.find(v => v.lang?.toLowerCase().startsWith('es-bo'))
    || voices.find(v => v.lang?.toLowerCase().startsWith('es'))
  if (esVoice) utter.voice = esVoice
  utter.rate = 1
  utter.onend = () => { if (speakingPage.value === pageNumber) speakingPage.value = null }
  utter.onerror = () => { if (speakingPage.value === pageNumber) speakingPage.value = null }
  speakingPage.value = pageNumber
  window.speechSynthesis.speak(utter)
}

function onWindowResize() {
  clearTimeout(manualResizeTimer)
  manualResizeTimer = setTimeout(() => { void initManualBook() }, 220)
}

watch(() => props.pages, () => { void initManualBook() }, { deep: true })
watch(() => props.perfil, () => { void initManualBook() })
watch(() => props.activeStep, () => {
  if (!pageFlip) return
  void nextTick().then(irAInicioPasoMotor)
})

onMounted(() => {
  window.addEventListener('resize', onWindowResize)
  void initManualBook()
})

onBeforeUnmount(() => {
  destroyManualBook()
  try { manualResizeObserver?.disconnect() } catch { /* noop */ }
  manualResizeObserver = null
  clearTimeout(manualResizeTimer)
  window.removeEventListener('resize', onWindowResize)
})

defineExpose({ goToStep, prev: manualPrev, next: manualNext, init: initManualBook, scrollIntoView })
</script>

<style scoped>
.ahx-manual-full { display: block; }
.ahx-manual-wrap { display: flex; flex-direction: column; gap: 0.55rem; max-width: 100%; }
.ahx-manual-toolbar { display: flex; align-items: center; justify-content: center; gap: 0.5rem 0.75rem; flex-wrap: wrap; max-width: 100%; padding: 0; border-bottom: none; margin: 0 0 0.35rem; }
.ahx-manual-page { font-size: 0.76rem; color: var(--gray-600); font-weight: 700; }
.ahx-manual-nav { display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; justify-content: center; }
.ahx-manual-book-shell { border: 1px solid var(--gray-200); border-radius: 10px; background: #F7F7F5; padding: 8px 52px; overflow: visible; max-width: 100%; width: 100%; position: relative; box-sizing: border-box; }
.ahx-book-side-btn { position: absolute; top: 50%; transform: translateY(-50%); width: 38px; height: 72px; border: 1px solid #D8D8D8; background: rgba(255, 255, 255, 0.96); color: #555; border-radius: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 8; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06); }
.ahx-book-side-btn:hover:not(:disabled) { background: #fff; color: #222; border-color: #BDBDBD; }
.ahx-book-side-btn:disabled { opacity: 0.35; cursor: default; }
.ahx-book-side-btn.is-prev { left: 7px; }
.ahx-book-side-btn.is-next { right: 7px; }
.ahx-manual-book { width: 100%; min-height: 320px; margin: 0 auto; position: relative; }
.ahx-book-page { background: #FFFEFC; border: 1px solid #E7E5E4; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.6); overflow: hidden; }
.ahx-book-page.is-cover-page { background: #B91C3C; border: 1px solid #9F1634; box-shadow: none; overflow: hidden; }
.ahx-book-page.is-cover-page .ahx-book-page-inner { padding: 0; }
.ahx-cover { height: 100%; min-height: 100%; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 2.4rem 2.2rem; background: linear-gradient(165deg, color-mix(in srgb, var(--cover-accent, #C81E45) 82%, #ffffff 18%) 0%, var(--cover-accent, #C81E45) 38%, color-mix(in srgb, var(--cover-accent, #C81E45) 78%, #000000 22%) 100%); color: #fff; position: relative; overflow: hidden; box-shadow: inset 12px 0 20px -12px rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.18), inset 0 0 0 10px rgba(255,255,255,.04); }
.ahx-cover::before { content: ''; position: absolute; top: 14px; left: 14px; right: 14px; bottom: 14px; border: 1px solid rgba(255,255,255,.28); border-radius: 4px; pointer-events: none; }
.ahx-cover::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 30% 15%, rgba(255,255,255,.20), transparent 45%), radial-gradient(ellipse at 70% 85%, rgba(0,0,0,.18), transparent 50%), repeating-linear-gradient(135deg, rgba(255,255,255,.015) 0px, rgba(255,255,255,.015) 2px, transparent 2px, transparent 8px); pointer-events: none; }
.ahx-cover > * { position: relative; z-index: 1; }
.ahx-cover-kicker { margin: 0 0 1rem; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.22em; text-transform: uppercase; color: rgba(255,255,255,.88); }
.ahx-cover-logo-wrap { width: 136px; height: 136px; border-radius: 999px; background: linear-gradient(180deg,#ffffff,#f3f4f6); display: flex; align-items: center; justify-content: center; margin: 0 0 1rem; box-shadow: 0 10px 24px rgba(0,0,0,.22), 0 0 0 6px rgba(255,255,255,.10); padding: 16px; flex-shrink: 0; }
.ahx-cover-logo { width: 100%; height: 100%; object-fit: contain; display: block; }
.ahx-cover-badge { display: inline-flex; align-items: center; justify-content: center; padding: 0.5rem 1.2rem; border-radius: 999px; background: rgba(255,255,255,.96); font-size: 0.9rem; font-weight: 900; letter-spacing: 0.12em; margin-bottom: 1.1rem; box-shadow: 0 4px 10px rgba(0,0,0,.12); }
.ahx-cover-system { margin: 0 0 0.45rem; font-size: 0.84rem; font-weight: 700; color: rgba(255,255,255,.92); text-transform: uppercase; letter-spacing: 0.1em; }
.ahx-cover-title { margin: 0; font-size: 2.35rem; line-height: 1.08; color: #fff; font-weight: 900; max-width: 340px; text-shadow: 0 2px 10px rgba(0,0,0,.18); }
.ahx-cover-line { width: 90px; height: 3px; background: linear-gradient(90deg, transparent, rgba(255,255,255,.9), transparent); margin: 1.1rem 0; border-radius: 2px; }
.ahx-cover-sub { margin: 0; font-size: 0.9rem; color: rgba(255,255,255,.92); line-height: 1.65; max-width: 320px; }
.ahx-cover-meta { margin-top: 1.1rem; padding-top: 0.9rem; border-top: 1px solid rgba(255,255,255,.18); min-width: 180px; }
.ahx-cover-meta-label { margin: 0 0 0.2rem; font-size: 0.6rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.14em; color: rgba(255,255,255,.72); }
.ahx-cover-role { margin: 0; font-size: 0.98rem; font-weight: 800; color: #fff; line-height: 1.4; }
.ahx-cover-hint { margin-top: auto; padding-top: 1.4rem; font-size: 0.7rem; color: rgba(255,255,255,.75); font-style: italic; letter-spacing: .02em; }
/* Tapa con mascota (formato ESTÁNDAR de los modales, `portadaMascota` por defecto):
   F1 logos institucionales en círculos blancos pequeños pegados a los extremos
   (SINAGER izq., VIDECI der.), F2 texto "SINAGER-SAT", F3 la mascota aleatoria
   (personajes de la guía) en el lugar del círculo grande. Con
   `:portada-mascota="false"` la tapa queda como la institucional clásica
   (kicker + círculo grande VIDECI). `con-mascota` comprime márgenes/tamaños
   para que todo quepa en la hoja sin recortes (portada centrada + overflow:hidden). */
.ahx-cover-logos { display: flex; align-items: center; justify-content: space-between; width: 100%; margin: -0.15rem -0.55rem 0.35rem; }
.ahx-cover-logo-mini { width: 46px; height: 46px; border-radius: 999px; background: linear-gradient(180deg, #ffffff, #f3f4f6); display: flex; align-items: center; justify-content: center; box-shadow: 0 5px 14px rgba(0, 0, 0, 0.22), 0 0 0 3px rgba(255, 255, 255, 0.10); padding: 6px; flex: none; }
.ahx-cover-logo-mini img { width: 100%; height: 100%; object-fit: contain; display: block; }
.ahx-cover-mascota-hero { height: clamp(112px, 16vh, 144px); width: auto; max-width: 46%; object-fit: contain; margin: 0 0 0.55rem; filter: drop-shadow(0 0 7px rgba(255, 255, 255, 0.75)) drop-shadow(0 0 15px rgba(255, 255, 255, 0.38)) drop-shadow(0 6px 10px rgba(0, 0, 0, 0.22)); pointer-events: none; user-select: none; }
.ahx-cover-foot { margin-top: auto; padding-top: 1rem; display: flex; align-items: flex-end; justify-content: center; width: 100%; min-height: 0; }
.ahx-cover-foot .ahx-cover-hint { margin-top: 0; padding-top: 0; }
.con-mascota.ahx-cover { padding: 1.35rem 1.6rem; }
.con-mascota .ahx-cover-kicker { margin-top: 0.1rem; margin-bottom: 0.5rem; }
.con-mascota .ahx-cover-badge { padding: 0.35rem 1rem; margin-bottom: 0.6rem; font-size: 0.82rem; }
.con-mascota .ahx-cover-system { margin-bottom: 0.25rem; font-size: 0.78rem; }
.con-mascota .ahx-cover-title { font-size: 1.85rem; }
.con-mascota .ahx-cover-line { margin: 0.6rem 0; }
.con-mascota .ahx-cover-sub { font-size: 0.84rem; }
.con-mascota .ahx-cover-meta { margin-top: 0.5rem; padding-top: 0.45rem; }
.con-mascota .ahx-cover-foot { padding-top: 0.45rem; }
.ahx-cover-back { justify-content: center; align-items: center; gap: 1.4rem; }
.ahx-cover-back .ahx-cover-logo-wrap-back { width: 170px; height: 170px; margin: 0; }
.ahx-cover-back .ahx-cover-line { width: 80px; margin: 0; }
.ahx-book-page,
.ahx-book-page-inner,
.ahx-manual-book .stf__item,
.ahx-manual-book .stf__block,
.ahx-manual-book .--soft,
.ahx-manual-book .--hard { background-color: #FFFEFC !important; }
.ahx-book-page-inner { height: 100%; padding: 1.35rem 1.45rem 2.2rem 1.45rem; position: relative; overflow: hidden; box-sizing: border-box; }
.ahx-book-page.is-step-page .ahx-book-page-inner { padding: 1.35rem 1.45rem 2.2rem 1.7rem; }
.ahx-book-stepbar { position: absolute; top: 0; bottom: 0; width: 7px; height: auto; border-radius: 0; left: auto; right: auto; }
.stf__item.--left .ahx-book-stepbar { left: 0 !important; right: auto !important; }
.stf__item.--right .ahx-book-stepbar { right: 0 !important; left: auto !important; }
.stf__item.--left .ahx-book-page.is-step-page .ahx-book-page-inner { padding-left: 1.7rem; padding-right: 1.45rem; }
.stf__item.--right .ahx-book-page.is-step-page .ahx-book-page-inner { padding-right: 1.7rem; padding-left: 1.45rem; }
.ahx-book-page.is-cover-page .ahx-book-stepbar { right: 0 !important; left: auto !important; }
.ahx-book-step-badge { display: inline-flex; align-items: center; gap: 0.4rem; margin: 0 0 0.45rem; padding: 0.2rem 0.55rem; border: 1px solid #D1D5DB; border-radius: 999px; font-size: 0.6rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; }
.ahx-book-step-dot { width: 8px; height: 8px; border-radius: 999px; flex: 0 0 auto; }
.ahx-book-kicker { margin: 0 0 0.2rem; font-size: 0.6rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: var(--gray-500); }
.ahx-book-title { margin: 0; font-size: 1.1rem; line-height: 1.2; color: var(--gray-900); }
.ahx-book-lead { margin: 0.35rem 0 0.65rem; font-size: 0.74rem; color: var(--gray-600); line-height: 1.55; }
.ahx-book-when { margin: 0.35rem 0 0.55rem; font-size: 0.72rem; color: var(--gray-600); line-height: 1.5; }
.ahx-book-rule { margin: 0 0 0.65rem 0; padding: 0.6rem 0.7rem; background: #FAFAFA; border: 1px solid var(--gray-200); border-radius: 8px; }
.ahx-book-rule-title { margin: 0 0 0.2rem; font-size: 0.64rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--gray-600); }
.ahx-book-rule p:last-child { margin: 0; font-size: 0.72rem; color: var(--gray-700); line-height: 1.5; }
.ahx-book-rule ul, .ahx-book-example ul, .ahx-book-role ul { margin: 0; padding-left: 0.95rem; font-size: 0.72rem; color: var(--gray-700); line-height: 1.5; }
.ahx-book-rule ul li + li, .ahx-book-example ul li + li, .ahx-book-role ul li + li { margin-top: 0.16rem; }
.ahx-book-block { margin-top: 0.5rem; }
.ahx-book-block-title { margin: 0 0 0.18rem; font-size: 0.64rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: var(--gray-500); }
.ahx-book-block p { margin: 0; font-size: 0.73rem; color: var(--gray-700); line-height: 1.55; }
.ahx-book-block ul { margin: 0; padding-left: 0.95rem; font-size: 0.73rem; color: var(--gray-700); line-height: 1.55; }
.ahx-book-block li + li { margin-top: 0.14rem; }
.ahx-book-example { background: #FAFAFA; border: 1px solid var(--gray-200); border-radius: 8px; padding: 0.5rem 0.6rem; margin-left: 0; }
.ahx-book-example .ahx-book-block-title { margin-bottom: 0.12rem; }
.ahx-book-role { background: #F8FAFC; border: 1px solid #DDE3EA; border-radius: 8px; padding: 0.5rem 0.6rem; margin-left: 0; }
.ahx-book-role .ahx-book-block-title { color: #475569; margin-bottom: 0.12rem; }
.ahx-book-hint { margin: 0.7rem 0 0; font-size: 0.68rem; color: var(--gray-500); font-style: italic; }
.ahx-book-end { margin: 0.8rem 0 0; font-size: 0.72rem; color: var(--gray-500); font-style: italic; }
.ahx-book-num { position: absolute; right: 14px; bottom: 10px; font-size: 0.68rem; color: var(--gray-400); font-weight: 600; }
.ahx-book-blank { height: 100%; min-height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #9CA3AF; padding: 2rem; }
.ahx-book-blank-kicker { margin: 0 0 0.6rem; font-size: 0.68rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #B0B7C3; }
.ahx-book-blank-title { margin: 0; font-size: 1.2rem; font-weight: 800; color: #9CA3AF; }
.ahx-book-blank-sub { margin: 0.35rem 0 0; font-size: 0.76rem; color: #A8B0BA; }
.ahx-book-blank-note { margin: 1.2rem 0 0; font-size: 0.7rem; color: #B5BDC6; font-style: italic; max-width: 220px; line-height: 1.5; }
.ahx-book-page.is-step-page .ahx-book-block-title { color: var(--step-accent, #6B7280); }
.ahx-book-lead.is-cont { font-style: italic; }
@media (max-width: 760px) {
  .ahx-book-side-btn { display: none; }
  .ahx-manual-book-shell { padding: 8px; }
}

.ahx-cover-back { justify-content: center; align-items: center; gap: 1.2rem; }
.ahx-cover-back .ahx-cover-logo-wrap-back { width: 180px; height: 180px; margin: 0; }
.ahx-cover-back .ahx-cover-line { width: 72px; margin: 0; }
</style>
