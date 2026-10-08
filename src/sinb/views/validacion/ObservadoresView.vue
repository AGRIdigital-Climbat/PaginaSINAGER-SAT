<template>
  <div class="sinb-observadores-ranking">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Ranking de observadores</h1>
        <p class="sinb-page-sub">
          Posición y aportes por tipo — pronósticos largo/corto plazo, avisos, recomendaciones y evidencias
        </p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="cargando" @click="recargar">Actualizar</button>
      </div>
    </div>

    <!-- El ranking es de sólo lectura; el aviso replica el de Validación -->
    <div v-if="!puedeValidarRol" class="sinb-aviso">
      <span class="sinb-badge sinb-badge-outline">Sólo lectura</span>
      <p>Su rol no permite validar — puede consultar el ranking, pero no participa en la verificación de pronósticos.</p>
    </div>

    <!-- Filtros: el endpoint acepta rol, id_municipio, desde, hasta, limite y skip -->
    <SinbFiltrosGeo @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Rol</label>
          <select class="input" v-model="rol" @change="refiltrar">
            <option value="">Todos</option>
            <option value="12">Recolector</option>
            <option value="13">Observador</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Aportes desde</label>
          <input type="date" class="input" v-model="desde" @change="refiltrar" />
        </div>
        <div class="filtro-group">
          <label>Aportes hasta</label>
          <input type="date" class="input" v-model="hasta" @change="refiltrar" />
        </div>
        <div class="filtro-group">
          <label>Cantidad</label>
          <input type="number" class="input" min="1" max="100" step="1" v-model.number="limite" @change="refiltrar" />
        </div>
      </template>
    </SinbFiltrosGeo>

    <!-- KPIs calculados del payload -->
    <div class="sinb-kpi-grid">
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg></div>
        <div><div class="sinb-kpi-value">{{ num(items.length) }}</div><div class="sinb-kpi-label">Observadores en el ranking</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg></div>
        <div><div class="sinb-kpi-value">{{ num(kpiAportes) }}</div><div class="sinb-kpi-label">Aportes totales</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg></div>
        <div><div class="sinb-kpi-value">{{ num(kpiTop) }}</div><div class="sinb-kpi-label">Mejor aporte</div></div>
      </div>
      <div class="sinb-kpi">
        <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg></div>
        <div><div class="sinb-kpi-value">{{ num(kpiPromedio) }}</div><div class="sinb-kpi-label">Aporte promedio</div></div>
      </div>
    </div>

    <div class="toolbar" style="margin-top:18px">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por observador o rol…" />
        <button v-if="busqueda" type="button" class="search-clear" @click="busqueda = ''">×</button>
      </div>
      <span class="result-count">{{ filtradas.length }} de {{ items.length }} observador{{ items.length === 1 ? '' : 'es' }}</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar el ranking de observadores</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <!-- Esqueleto de carga -->
    <div v-else-if="cargando && !items.length" class="sinb-table-wrap">
      <table class="sinb-table">
        <tbody>
          <tr v-for="f in FILAS_ESQUELETO" :key="f">
            <td v-for="c in COLUMNAS_ESQUELETO" :key="c"><span class="skel" :style="{ width: c }"></span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="sinb-table-wrap">
      <table class="sinb-table">
        <thead>
          <tr>
            <th style="width:64px">Posición</th>
            <th>Observador</th>
            <th style="width:120px">Rol</th>
            <th style="width:110px">Pronóstico largo</th>
            <th style="width:110px">Pronóstico corto</th>
            <th style="width:90px">Avisos</th>
            <th style="width:120px">Recomendaciones</th>
            <th style="width:110px">Evidencias</th>
            <th style="width:100px">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(o, i) in visibles" :key="clave(o, i)">
            <td>
              <span class="sinb-badge" :class="clasePosicion(posicion(o, i))">{{ posicion(o, i) }}</span>
            </td>
            <td>{{ nombre(o) }}</td>
            <td><span class="sinb-badge sinb-badge-outline">{{ etiquetaRol(o) }}</span></td>
            <td>{{ num(aporte(o, 'largo')) }}</td>
            <td>{{ num(aporte(o, 'corto')) }}</td>
            <td>{{ num(aporte(o, 'avisos')) }}</td>
            <td>{{ num(aporte(o, 'recomendaciones')) }}</td>
            <td>{{ num(aporte(o, 'evidencias')) }}</td>
            <td><strong>{{ num(totalAportes(o)) }}</strong></td>
          </tr>
          <tr v-if="!visibles.length">
            <td colspan="9" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay observadores en el ranking para los filtros seleccionados.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
      <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="irA(pagina - 1)">← Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="irA(pagina + 1)">Siguiente →</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import { rankingObservadores } from '../../api/verificacion'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { puedeValidar } from '../../utils/roles'

/* ═══ Ranking de observadores por aportes — spec v2 (1.4.0).
   GET /sinb/observadores/ranking (rol, id_municipio, desde, hasta, limite,
   skip · todos). La tabla pagina EN EL SERVIDOR: `Cantidad` es el tamaño de
   página (`limite`) y `skip = página × limite`; el endpoint devuelve
   `total: null`, así que la última página se detecta porque vino corta.
   La búsqueda por texto es local sobre la página cargada. El spec no declara
   schema → todo acceso a la fila es defensivo. ═══ */

const FILAS_ESQUELETO = [1, 2, 3, 4, 5]
const COLUMNAS_ESQUELETO = ['40px', '60%', '70px', '70px', '70px', '50px', '80px', '70px', '60px']

/** Tipos de aporte que muestra la tabla (en el orden de las columnas). */
const TIPOS_APORTE = ['largo', 'corto', 'avisos', 'recomendaciones', 'evidencias']

/** Alias de las claves de conteo por tipo de aporte (el spec no fija nombres). */
const CLAVES: Record<string, string[]> = {
  largo: ['n_pronosticos_largo', 'pronosticos_largo', 'n_pronosticos_largo_plazo', 'pronostico_largo', 'largo_plazo', 'n_largo'],
  corto: ['n_pronosticos_corto', 'pronosticos_corto', 'n_pronosticos_corto_plazo', 'pronostico_corto', 'corto_plazo', 'n_corto'],
  avisos: ['n_avisos', 'avisos'],
  recomendaciones: ['n_recomendaciones', 'recomendaciones'],
  evidencias: ['n_evidencias', 'evidencias', 'n_fotos', 'fotos']
}

const auth = useSinbAuthStore()

const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const pagina = ref(0)
/** Última página exacta conocida (el endpoint no informa `total`). */
const ultimaConocida = ref(false)

const rol = ref('')
const desde = ref('')
const hasta = ref('')
/** Filas por página (`limite` del endpoint, 1..100). */
const limite = ref(20)
const busqueda = ref('')
const geoParams = ref<Record<string, any>>({})

const pageSize = computed(() => Math.min(Math.max(Number(limite.value) || 20, 1), 100))

const puedeValidarRol = computed(() => puedeValidar(auth.idRol))

/* ─── Helpers defensivos ─── */
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function num(v: any): string {
  const x = Number(v)
  if (v == null || v === '' || Number.isNaN(x)) return '—'
  return new Intl.NumberFormat('es-BO').format(x)
}

function entero(v: any): number | null {
  if (v == null || v === '') return null
  const x = Number(v)
  return Number.isFinite(x) ? x : null
}

function clave(o: any, i = 0) {
  const id = o?.id_usuario ?? o?.fk_id_usuario ?? o?.id
  return id != null && id !== '' ? `obs-${id}` : `obs-${i}`
}

function nombre(o: any): string {
  const directo = o?.nombre ?? o?.nombre_usuario ?? o?.usuario ?? o?.observador ?? o?.nombre_completo
  if (directo != null && directo !== '') return String(directo)
  const id = o?.id_usuario ?? o?.fk_id_usuario ?? o?.id
  return id != null && id !== '' ? `Observador #${id}` : '—'
}

const ROLES: Record<string, string> = { '12': 'Recolector', '13': 'Observador' }
function etiquetaRol(o: any): string {
  const v = o?.rol
  if (v == null || v === '') return texto(o?.nombre_rol ?? o?.rol_nombre, '—')
  return ROLES[String(v)] ?? texto(v, '—')
}

function posicion(o: any, i: number): number {
  const v = entero(o?.posicion ?? o?.posicion_ranking ?? o?.puesto ?? o?.lugar)
  return v ?? pagina.value * pageSize.value + i + 1
}
function clasePosicion(p: number) {
  if (p <= 3) return 'sinb-badge-verde'
  if (p <= 10) return 'sinb-badge-outline'
  return 'sinb-badge-sindato'
}

/** Conteo de un tipo de aporte (0 si la clave no viene en la fila). */
function aporte(o: any, tipo: string): number {
  for (const k of CLAVES[tipo] ?? []) {
    const v = entero(o?.[k])
    if (v != null) return v
  }
  return 0
}

/** Total de aportes: el que trae la fila o la suma de los conteos por tipo. */
function totalAportes(o: any): number {
  const v = entero(o?.total ?? o?.total_aportes ?? o?.n_total)
  if (v != null) return v
  return TIPOS_APORTE.reduce((acc, t) => acc + aporte(o, t), 0)
}

/* ─── KPIs del payload cargado ─── */
const kpiAportes = computed(() => items.value.reduce((a, o) => a + totalAportes(o), 0))
const totales = computed(() => items.value.map(totalAportes))
const kpiTop = computed(() => (totales.value.length ? Math.max(...totales.value) : 0))
const kpiPromedio = computed(() =>
  totales.value.length
    ? Math.round(totales.value.reduce((a, b) => a + b, 0) / totales.value.length)
    : 0
)

/* ─── Búsqueda local sobre la página cargada + paginación EN EL SERVIDOR ─── */
const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((o) =>
    [nombre(o), etiquetaRol(o)].some((v) => v != null && String(v).toLowerCase().includes(q))
  )
})
/** Sin `total` de la API: la página corta es la última; si vino llena puede
 *  haber más (se conoce la actual + la siguiente). */
const paginas = computed(() => {
  if (ultimaConocida.value) return Math.max(1, pagina.value + 1)
  return Math.max(1, pagina.value + (items.value.length >= pageSize.value ? 2 : 1))
})
const visibles = computed(() => filtradas.value)

/* ─── Carga: página vía skip/limit (la API pagina) ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  try {
    const res = await rankingObservadores({
      rol: rol.value ? Number(rol.value) : null,
      id_municipio: geoParams.value.id_municipio ?? null,
      desde: desde.value || undefined,
      hasta: hasta.value || undefined,
      limite: pageSize.value,
      skip: pagina.value * pageSize.value
    })
    items.value = res.items
    /* Página corta = última conocida; si vino llena puede haber más. */
    ultimaConocida.value = res.items.length > 0 && res.items.length < pageSize.value
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

/** Cambio de filtro: vuelve a la 1ª página y recarga. */
function refiltrar() {
  pagina.value = 0
  void recargar()
}

/** Navegación de páginas (la página sale de la API con skip). */
function irA(p: number) {
  if (p < 0 || p === pagina.value) return
  pagina.value = p
  void recargar()
}

function onGeoChange(p: Record<string, any>) {
  geoParams.value = p?.id_municipio != null ? { id_municipio: p.id_municipio } : {}
  refiltrar()
}

onMounted(() => {
  auth.asegurarCargado()
  recargar()
})
</script>

<style scoped>
.sinb-aviso {
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
  background: var(--white, #fff); border: 1px dashed var(--gray-300, #d1d5db);
  border-radius: var(--radius-lg, 16px); padding: 12px 16px; margin-bottom: 16px;
}
.sinb-aviso p { margin: 0; font-size: 13px; color: var(--gray-600, #4b5563); }
.skel {
  display: block; height: 12px; border-radius: 999px;
  background: linear-gradient(90deg, var(--gray-100, #f3f4f6) 25%, var(--gray-200, #e5e7eb) 37%, var(--gray-100, #f3f4f6) 63%);
  background-size: 400% 100%;
  animation: skel 1.4s ease infinite;
}
@keyframes skel {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}
</style>