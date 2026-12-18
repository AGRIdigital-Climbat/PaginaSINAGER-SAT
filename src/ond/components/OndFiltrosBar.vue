<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useOndStore } from '../stores/ond'
import { useCatalogosStore } from '../../stores/catalogos'
import { catalogosService } from '../../api/catalogos'

/* ═══════════════════════════════════════════════════════════════════
   Barra de filtros OND — MISMO tipo/estructura que la barra del
   Repositorio Nacional (.filtros-card/.filtros-row/.filtro-group):
   Departamento → Provincia → Municipio en cascada + selects + rango de
   fechas + Limpiar. Aquí se añaden Evento y Procedencia (parámetros
   propios de los endpoints OND).
   ═══════════════════════════════════════════════════════════════════ */
const ond = useOndStore()
const catalogos = useCatalogosStore()

onMounted(async () => {
  if (!catalogos.departamentos.length) await catalogos.fetchDepartamentos()
  ond.cargarCatalogosFiltros()
  cargarGeo()
})

async function onDeptoChange() {
  ond.idProvincia = null
  ond.idMunicipio = null
  ond.provMunicipioIds = null
  if (ond.idDepartamento != null) await catalogos.fetchProvincias(ond.idDepartamento)
  else catalogos.provincias = []
  recargar()
}

async function onProvChange() {
  ond.idMunicipio = null
  if (ond.idProvincia != null && ond.idDepartamento != null) {
    await catalogos.fetchMunicipios(ond.idProvincia, ond.idDepartamento)
    await ond.cargarProvMunicipios(ond.idProvincia, ond.idDepartamento)
  } else {
    catalogos.municipios = []
    ond.provMunicipioIds = null
  }
  recargar()
}

/* Debounce corto: cambiar un filtro recarga la pestaña activa. */
let timer: ReturnType<typeof setTimeout> | null = null
function recargar() {
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => { ond.tab && ond.cargarTab() }, 180)
}

async function cambiarAgrupacion() {
  if (ond.reporteAgrupacion === 'categoria') {
    ond.idTipoEvento = null
    await ond.cargarCategoriasFiltro()
  } else {
    ond.categoriaSeleccionada = null
  }
  recargar()
}

/* Modo Aprobados/Todos: se combina en AND con el resto de filtros.
   El store limpia datasets y recarga la pestaña; los catálogos son fijos. */
function cambiarModo(historico: boolean) {
  if (ond.incluirHistorico === historico) return
  ond.setIncluirHistorico(historico)
}

async function limpiar() {
  ond.limpiarFiltros()
  catalogos.provincias = []
  catalogos.municipios = []
  q.value = ''
  abierto.value = false
  /* Los catálogos canónicos no dependen de los filtros ni del modo. */
  await ond.cargarCatalogosFiltros(true)
  recargar()
}

/* ═══ Búsqueda rápida con sugerencias (misma UX que en Registro EDAN) ═══
   No reemplaza los selects: al elegir una sugerencia APLICA el filtro
   global correspondiente (cascada de geo incluida) y recarga la
   pestaña. Índice: municipios de todo el país (GET /shared/municipios,
   público; trae depto/provincia anidados) + departamentos + eventos +
   procedencias. Carga perezosa: los municipios se piden al primer foco. */
const q = ref('')
const abierto = ref(false)
const actIdx = ref(-1)
const todosMun = ref<any[]>([])
let geoCargando = false

function norm(s: string): string {
  return String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

async function cargarGeo() {
  if (todosMun.value.length || geoCargando) return
  geoCargando = true
  try { todosMun.value = await catalogosService.getTodosMunicipios() }
  catch { /* sin municipios en el índice: sigue funcionando con el resto */ }
  finally { geoCargando = false }
}

const todasProv = computed(() => {
  const m = new Map<number, any>()
  for (const x of todosMun.value) {
    const p = x.provincia
    if (p?.id) m.set(p.id, p)
  }
  return [...m.values()]
})

interface Sugg { cat: string; val: string; sub: string; aplicar: () => void | Promise<void> }

const sugerencias = computed<Sugg[]>(() => {
  const n = norm(q.value.trim())
  if (n.length < 2) return []
  const out: Sugg[] = []
  for (const d of catalogos.departamentos) {
    if (norm(d.nombre).includes(n)) out.push({ cat: 'Departamento', val: String(d.nombre), sub: '', aplicar: () => aplicarDepto(d.id) })
  }
  for (const m of todosMun.value) {
    if (norm(m.nombre).includes(n)) {
      out.push({
        cat: 'Municipio', val: String(m.nombre),
        sub: [m.provincia?.nombre, m.departamento?.nombre].filter(Boolean).join(' · '),
        aplicar: () => aplicarMunicipio(m.id, m.id_provincia, m.id_departamento)
      })
    }
  }
  for (const p of todasProv.value) {
    if (norm(p.nombre).includes(n)) out.push({ cat: 'Provincia', val: String(p.nombre), sub: p.departamento?.nombre ?? '', aplicar: () => aplicarProvincia(p.id, p.id_departamento) })
  }
  for (const e of ond.eventosFiltro) {
    if (norm(e.nombre).includes(n)) out.push({ cat: 'Evento', val: String(e.nombre), sub: e.categoria || '', aplicar: () => aplicarEvento(e.id, e.nombre) })
  }
  for (const c of ond.categoriasFiltro) {
    if (norm(c).includes(n)) out.push({ cat: 'Categoría', val: String(c), sub: 'Categoría de evento', aplicar: () => aplicarCategoria(c) })
  }
  for (const [val, label] of [['sistema', 'Sistema'], ['excel_legacy', 'Excel histórico'], ['api_import', 'Importación API']] as const) {
    if (norm(label).includes(n) || val.includes(n)) out.push({ cat: 'Procedencia', val: label, sub: '', aplicar: () => aplicarProcedencia(val, label) })
  }
  const peso = (c: string) => ({ Departamento: 0, Municipio: 1, Provincia: 2, Evento: 3, Categoria: 4, Procedencia: 5 } as Record<string, number>)[c] ?? 6
  out.sort((a, b) => {
    const sa = norm(a.val).startsWith(n) ? 0 : 1
    const sb = norm(b.val).startsWith(n) ? 0 : 1
    return sa - sb || peso(a.cat) - peso(b.cat) || a.val.localeCompare(b.val, 'es')
  })
  return out.slice(0, 12)
})

async function aplicarDepto(id: number) {
  ond.idDepartamento = id
  ond.idProvincia = null
  ond.idMunicipio = null
  catalogos.municipios = []
  ond.provMunicipioIds = null
  await catalogos.fetchProvincias(id).catch(() => {})
  recargar()
}
async function aplicarProvincia(id: number, idDepto: number) {
  ond.idDepartamento = idDepto
  ond.idProvincia = id
  ond.idMunicipio = null
  await Promise.all([
    catalogos.fetchProvincias(idDepto).catch(() => {}),
    catalogos.fetchMunicipios(id, idDepto).catch(() => {}),
    ond.cargarProvMunicipios(id, idDepto)
  ])
  recargar()
}
async function aplicarMunicipio(id: number, idProv: number, idDepto: number) {
  ond.idDepartamento = idDepto
  ond.idProvincia = idProv
  ond.idMunicipio = id
  await Promise.all([
    catalogos.fetchProvincias(idDepto).catch(() => {}),
    catalogos.fetchMunicipios(idProv, idDepto).catch(() => {})
  ])
  recargar()
}
async function aplicarEvento(id: number, nombre: string) {
  await ond.cargarCatalogosFiltros()
  ond.reporteAgrupacion = 'tipo_evento'
  ond.categoriaSeleccionada = null
  ond.idTipoEvento = id
  q.value = nombre
  recargar()
}
async function aplicarCategoria(nombre: string) {
  await ond.cargarCatalogosFiltros()
  ond.reporteAgrupacion = 'categoria'
  ond.idTipoEvento = null
  ond.categoriaSeleccionada = nombre
  q.value = nombre
  recargar()
}
function aplicarProcedencia(val: string, label: string) {
  ond.procedencia = val
  q.value = label
  recargar()
}

function elegir(s: Sugg) {
  abierto.value = false
  actIdx.value = -1
  /* Evento/Procedencia se etiquetan solos dentro de su aplicar(); los
     demás muestran el nombre elegido en la caja. */
  if (s.cat !== 'Evento' && s.cat !== 'Categoría' && s.cat !== 'Procedencia') q.value = s.val
  s.aplicar()
}

function teclado(ev: KeyboardEvent) {
  if (ev.key === 'Escape') { abierto.value = false; return }
  if (!abierto.value || !sugerencias.value.length) return
  if (ev.key === 'ArrowDown') { ev.preventDefault(); actIdx.value = Math.min(actIdx.value + 1, sugerencias.value.length - 1) }
  else if (ev.key === 'ArrowUp') { ev.preventDefault(); actIdx.value = Math.max(actIdx.value - 1, 0) }
  else if (ev.key === 'Enter') { ev.preventDefault(); elegir(sugerencias.value[Math.max(0, actIdx.value)]) }
}

/** Trocea el valor en [antes, coincidente, después] para resaltar. */
function partes(val: string): [string, string, string] {
  const n = norm(q.value.trim())
  const i = n ? norm(val).indexOf(n) : -1
  if (i < 0) return [val, '', '']
  return [val.slice(0, i), val.slice(i, i + n.length), val.slice(i + n.length)]
}
</script>

<template>
  <div class="filtros-card">
    <div class="filtros-row">
      <div class="filtro-group filtro-buscador">
        <label>Búsqueda rápida</label>
        <div class="fb-wrap">
          <input
            v-model="q"
            type="text"
            class="input"
            placeholder="Dpto, provincia, municipio, evento o categoría…"
            autocomplete="off"
            role="combobox"
            :aria-expanded="abierto && sugerencias.length > 0"
            aria-controls="fb-sug-lista"
            @focus="abierto = true; cargarGeo()"
            @blur="abierto = false"
            @input="abierto = true; actIdx = -1"
            @keydown="teclado"
          />
          <ul v-if="abierto && sugerencias.length" id="fb-sug-lista" class="fb-sug">
            <li
              v-for="(s, i) in sugerencias"
              :key="s.cat + '|' + s.val"
              :class="{ 'fb-act': i === actIdx }"
              @mousedown.prevent="elegir(s)"
              @mouseenter="actIdx = i"
            >
              <span class="fb-cat" :data-cat="s.cat.toLowerCase()">{{ s.cat }}</span>
              <span class="fb-txt">
                <template v-for="(p, pi) in partes(s.val)" :key="pi"><b v-if="pi === 1" class="fb-hit">{{ p }}</b><template v-else>{{ p }}</template></template>
                <i v-if="s.sub" class="fb-sub">{{ s.sub }}</i>
              </span>
            </li>
          </ul>
        </div>
      </div>
      <div class="filtro-group">
        <label>Departamento</label>
        <select v-model="ond.idDepartamento" @change="onDeptoChange" class="input">
          <option :value="null">Todos</option>
          <option v-for="d in catalogos.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Provincia</label>
        <select v-model="ond.idProvincia" @change="onProvChange" class="input" :disabled="ond.idDepartamento == null">
          <option :value="null">Todas</option>
          <option v-for="p in catalogos.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group">
        <label>Municipio</label>
        <select v-model="ond.idMunicipio" @change="recargar" class="input" :disabled="ond.idProvincia == null">
          <option :value="null">Todos</option>
          <option v-for="m in catalogos.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
        </select>
      </div>
      <div class="filtro-group filtro-agrupar">
        <label>Agrupar por</label>
        <select
          v-model="ond.reporteAgrupacion"
          @change="cambiarAgrupacion"
          class="input"
          :disabled="ond.estados.catalogoTiposEvento?.cargando || ond.estados.catalogoCategoriasEvento?.cargando"
          :title="ond.estados.catalogoTiposEvento?.error || ond.estados.catalogoCategoriasEvento?.error || 'Criterio aplicado a todas las pestañas'"
        >
          <option value="tipo_evento">Tipo de evento</option>
          <option value="categoria">Categoría de evento</option>
        </select>
      </div>
      <div class="filtro-group" v-if="ond.reporteAgrupacion === 'tipo_evento'">
        <label>Evento adverso</label>
        <select
          v-model="ond.idTipoEvento"
          @change="recargar"
          class="input"
          :disabled="ond.estados.catalogoTiposEvento?.cargando"
          :title="ond.estados.catalogoTiposEvento?.error || 'Evento adverso (catálogo OND)'"
        >
          <option :value="null">Todos</option>
          <option v-for="e in ond.eventosFiltro" :key="e.id" :value="e.id">{{ e.nombre }}</option>
        </select>
        <span v-if="ond.estados.catalogoTiposEvento?.error" class="filtro-error">Sin catálogo de eventos</span>
      </div>
      <div class="filtro-group" v-else>
        <label>Categoría de evento</label>
        <select
          v-model="ond.categoriaSeleccionada"
          @change="recargar"
          class="input"
          :disabled="ond.estados.catalogoCategoriasEvento?.cargando"
          :title="ond.estados.catalogoCategoriasEvento?.error || 'Categoría de evento (catálogo OND)'"
        >
          <option :value="null">Todas</option>
          <option v-for="c in ond.categoriasFiltro" :key="c" :value="c">{{ c }}</option>
        </select>
        <span v-if="ond.estados.catalogoCategoriasEvento?.error" class="filtro-error">Sin catálogo de categorías</span>
      </div>
      <div class="filtro-group">
        <label>Procedencia</label>
        <select v-model="ond.procedencia" @change="recargar" class="input">
          <option :value="null">Todas</option>
          <option value="sistema">Sistema</option>
          <option value="excel_legacy">Excel histórico</option>
          <option value="api_import">Importación API</option>
        </select>
      </div>
      <div class="filtro-group filtro-fechas">
        <label>Rango de fechas</label>
        <div class="fechas-inputs">
          <input type="date" v-model="ond.desde" @change="recargar" class="input" title="Desde" />
          <span class="fechas-sep">–</span>
          <input type="date" v-model="ond.hasta" @change="recargar" class="input" title="Hasta" />
        </div>
      </div>
      <div class="filtro-group filtro-estado">
        <label>Registros</label>
        <div class="seg" role="group" aria-label="Modo de registros">
          <button
            type="button"
            class="seg-btn"
            :class="{ 'seg-on': !ond.incluirHistorico }"
            title="Sólo EDAN aprobados (estado 3/5)"
            @click="cambiarModo(false)"
          >Aprobados</button>
          <button
            type="button"
            class="seg-btn"
            :class="{ 'seg-on': ond.incluirHistorico }"
            title="Incluye EDAN no aprobados e histórico completo"
            @click="cambiarModo(true)"
          >Todos</button>
        </div>
      </div>
      <div class="filtros-actions">
        <button type="button" class="btn btn-ghost btn-sm" @click="limpiar" title="Limpiar filtros">Limpiar</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Copia fiel de .filtros-card de GaleriaView.vue (Repositorio Nacional). */
.filtros-card { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 10px 14px; margin-bottom: 10px; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
.filtros-row { display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: flex-end; }
.filtro-group { display: flex; flex-direction: column; gap: 3px; min-width: 132px; flex: 0 1 auto; }
.filtro-group label { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--gray-500, #64748b); }
.filtro-group .input { padding: 6px 9px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; font-size: 12.5px; background: #fff; color: var(--gray-800, #1e293b); min-height: 32px; }
.filtro-group .input:focus { outline: none; border-color: var(--primary, #1A365D); box-shadow: 0 0 0 3px rgba(26, 54, 93, .12); }
.filtro-group .input:disabled { background: var(--gray-100, #f1f5f9); color: var(--gray-400, #94a3b8); cursor: not-allowed; }
.filtro-error { font-size: 10.5px; color: var(--danger, #DC2626); }
.filtro-fechas { min-width: 230px; }
.filtro-estado { min-width: 176px; }
/* Control segmentado: riel gris claro + píldora activa en color primario,
   con la misma altura (32px) que los selects e inputs de la barra. */
.seg { display: flex; gap: 2px; height: 32px; padding: 2px; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 8px; background: var(--gray-100, #f1f5f9); }
.seg-btn { flex: 1 1 0; min-width: 0; display: inline-flex; align-items: center; justify-content: center; padding: 0 10px; font-size: 12.5px; font-weight: 600; line-height: 1; letter-spacing: .01em; border: 0; border-radius: 6px; background: transparent; color: var(--gray-600, #475569); cursor: pointer; transition: background .15s, color .15s, box-shadow .15s; }
.seg-btn:hover { background: #fff; color: var(--gray-800, #1e293b); }
.seg-btn:focus-visible { outline: 2px solid var(--primary, #1A365D); outline-offset: 1px; }
.seg-on, .seg-on:hover { background: var(--primary, #1A365D); color: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, .18); }

/* ── Búsqueda rápida (sugerencias) ── */
.filtro-buscador { min-width: 240px; flex: 1 1 240px; max-width: 340px; }
.fb-wrap { position: relative; }
.fb-sug {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 40;
  margin: 0;
  padding: 4px;
  list-style: none;
  background: #fff;
  border: 1px solid var(--gray-200, #e2e8f0);
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
  max-height: 300px;
  overflow-y: auto;
}
.fb-sug li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 7px;
  border-radius: 7px;
  cursor: pointer;
  font-size: 12.5px;
  color: var(--gray-800, #1e293b);
}
.fb-act { background: var(--primary-50, #eff6ff); }
.fb-cat {
  flex: none;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: .03em;
  text-transform: uppercase;
  border-radius: 999px;
  padding: 2px 7px;
  background: var(--gray-100, #f1f5f9);
  color: var(--gray-600, #475569);
}
.fb-cat[data-cat="departamento"] { background: #dcfce7; color: #15803d; }
.fb-cat[data-cat="municipio"] { background: #dbeafe; color: #1d4ed8; }
.fb-cat[data-cat="provincia"] { background: #dcfce7; color: #166534; }
.fb-cat[data-cat="evento"] { background: #fef3c7; color: #92400e; }
.fb-cat[data-cat="procedencia"] { background: #ede9fe; color: #6d28d9; }
.fb-txt { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fb-hit { background: #fde68a; border-radius: 3px; font-weight: 700; }
.fb-sub { font-style: normal; margin-left: 6px; font-size: 11px; color: var(--gray-400, #94a3b8); }
.fechas-inputs { display: flex; align-items: center; gap: 6px; }
.fechas-inputs .input { flex: 1; min-width: 0; }
.fechas-sep { color: var(--gray-400, #94a3b8); font-weight: 700; }
.filtros-actions { display: flex; align-items: flex-end; gap: 6px; padding-bottom: 1px; margin-left: auto; }
.btn { display: inline-flex; align-items: center; gap: 6px; border-radius: 8px; font-weight: 600; cursor: pointer; border: 1px solid transparent; }
.btn-sm { padding: 6px 12px; font-size: 12px; }
.btn-ghost { background: #fff; border-color: var(--gray-200, #e2e8f0); color: var(--gray-600, #475569); }
.btn-ghost:hover { border-color: var(--danger, #DC2626); color: var(--danger, #DC2626); background: #fef2f2; }
@media (max-width: 900px) {
  .filtros-row { flex-direction: column; }
  .filtro-group, .filtro-fechas { min-width: 100%; }
}
</style>
