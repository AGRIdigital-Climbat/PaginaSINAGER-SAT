<template>
  <div class="sinb-estacionales">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronóstico de largo plazo</h1>
        <p class="sinb-page-sub">Pronósticos de <strong>meses o temporadas</strong>, con escenarios y observadores (§1.2) — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button v-if="puedeEscribir(auth.idRol)" type="button" class="btn btn-primary btn-sm" @click="modalNuevo = true">Nuevo estacional</button>
      </div>
    </div>

    <!-- Filtros tipo B (decisión 28): SIN geo — el endpoint no acepta parámetros territoriales -->
    <SinbFiltrosGeo solo-contenido @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Categoría de pronóstico</label>
          <select class="input" v-model="categoria" @change="recargar">
            <option value="">Todos</option>
            <option v-for="c in categorias" :key="c.id" :value="c.id">{{ c.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Estado</label>
          <select class="input" v-model="estado" @change="recargar">
            <option value="">Todos</option>
            <option v-for="e in ESTADOS" :key="e" :value="e">{{ etiquetaEstado(e) }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Emisión desde</label>
          <input type="date" class="input" v-model="desde" @change="recargar" />
        </div>
        <div class="filtro-group">
          <label>Emisión hasta</label>
          <input type="date" class="input" v-model="hasta" @change="recargar" />
        </div>
      </template>
    </SinbFiltrosGeo>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por código, indicador, texto u estado…" />
      </div>
      <span class="result-count">{{ total }} registro{{ total === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar los pronósticos</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div class="sinb-table-wrap">
      <table class="sinb-table">
        <thead>
          <tr>
            <th style="width:118px">Código</th>
            <th>Emisión</th>
            <th>Periodo</th>
            <th>Observación biocultural</th>
            <th>Texto del observador</th>
            <th>Estado</th>
            <th style="width:80px">Ver</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in filtradas" :key="clave(e)">
            <td><strong>{{ texto(e.codigo) }}</strong></td>
            <td>{{ fecha(e.fecha_emision) }}</td>
            <td>{{ fecha(e.periodo_inicio) }} → {{ fecha(e.periodo_fin) }}</td>
            <td>
              <template v-if="cadena(e).principal">
                <div class="cad-principal">{{ cadena(e).principal }}</div>
                <div class="cad-secundaria" v-if="cadena(e).secundario">{{ cadena(e).secundario }}</div>
              </template>
              <span v-else>—</span>
            </td>
            <td>{{ recorte(e.texto_observador) }}</td>
            <td><span class="sinb-badge" :class="claseEstado(e.estado)">{{ etiquetaEstado(e.estado) }}</span></td>
            <td>
              <router-link :to="`/sinb/pronostico/estacionales/${clave(e)}`" class="btn btn-ghost btn-sm">Ver</router-link>
            </td>
          </tr>
          <tr v-if="!filtradas.length && !cargando && !error">
            <td colspan="7" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay pronósticos estacionales para los filtros seleccionados.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
      <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina--; recargar()">← Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++; recargar()">Siguiente →</button>
      </div>
    </div>
    <SinbEstacionalModal :visible="modalNuevo" @close="modalNuevo = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbEstacionalModal from '../../components/modales/SinbEstacionalModal.vue'
import { listarEstacionales } from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo, puedeEscribir } from '../../utils/roles'

/* ═══ C3 — Lista de pronósticos estacionales (GET /sinb/pronostico-largo).
   Filtros tipo B (decisión 28): id_categoria + estado + fechas (ya no hay id_campo_pronostico).
   Columnas según la respuesta 1.4.0: codigo, cadena_biocultural, texto_observador,
   pronosticos[].categoria_nombre (ya no existen `notas` ni `nombre_categoria`). ═══ */

const TAM = 15
const ESTADOS = ['EMITIDO', 'EN_REVISION', 'ACEPTADO', 'RECHAZADO']

const auth = useSinbAuthStore()
const modalNuevo = ref(false)
const cargando = ref(false)
const error = ref('')
const items = ref<any[]>([])
const total = ref(0)
const pagina = ref(0)
const categorias = ref<any[]>([])

const categoria = ref('')
const estado = ref('')
const desde = ref('')
const hasta = ref('')
const busqueda = ref('')

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})
const paginas = computed(() => Math.max(1, Math.ceil(total.value / TAM)))

const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((e) => camposBusqueda(e).some((v) => v != null && String(v).toLowerCase().includes(q)))
})

/** Textos sobre los que busca el usuario (campos reales de la respuesta 1.4.0). */
function camposBusqueda(e: any): any[] {
  const c = e?.cadena_biocultural ?? {}
  const cats = Array.isArray(e?.pronosticos) ? e.pronosticos.map((p: any) => p.categoria_nombre) : []
  return [
    e.codigo,
    e.texto_observador,
    e.estado,
    c.grupo,
    c.indicador,
    c.caracteristica,
    c.comportamiento,
    ...cats
  ]
}

/** Observación biocultural de la fila: indicador arriba, característica → comportamiento abajo. */
function cadena(e: any) {
  const c = e?.cadena_biocultural
  if (!c) return { principal: '', secundario: '' }
  const principal = [c.grupo, c.indicador].filter(Boolean).join(' · ')
  const secundario = [c.caracteristica, c.comportamiento].filter(Boolean).join(' → ')
  return { principal, secundario }
}

function clave(e: any) { return e.id ?? e.id_pe ?? e.id_pronostico_estacional ?? Math.random() }
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }
function recorte(v: any) { if (!v) return '—'; const s = String(v); return s.length > 46 ? s.slice(0, 46) + '…' : s }
function fecha(v: any) {
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return String(v) }
}
function etiquetaEstado(e: any) {
  const mapa: Record<string, string> = { EMITIDO: 'Emitido', EN_REVISION: 'En revisión', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado' }
  return mapa[String(e ?? '').toUpperCase()] || texto(e, 'Sin estado')
}
function claseEstado(e: any) {
  const v = String(e ?? '').toUpperCase()
  if (v === 'ACEPTADO') return 'sinb-badge-verde'
  if (v === 'RECHAZADO') return 'sinb-badge-alto'
  if (v === 'EN_REVISION') return 'sinb-badge-medio'
  return 'sinb-badge-outline'
}

async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = { skip: pagina.value * TAM, limit: TAM }
  if (categoria.value) params.id_categoria = categoria.value
  if (estado.value) params.estado = estado.value
  if (desde.value) params.fecha_emision_desde = desde.value
  if (hasta.value) params.fecha_emision_hasta = hasta.value
  try {
    const res = await listarEstacionales(params)
    items.value = res.items
    total.value = res.total
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

function onGeoChange() { pagina.value = 0; recargar() }

onMounted(async () => {
  auth.asegurarCargado()
  recargar()
  try { categorias.value = await listarCatalogo('/sinb/categoria-pronostico') } catch { categorias.value = [] }
})
</script>

<style scoped>
.cad-principal { font-weight: 700; color: var(--gray-800, #1F2937); line-height: 1.35; }
.cad-secundaria { margin-top: 2px; font-size: 12.5px; color: var(--gray-500, #6B7280); line-height: 1.4; }
</style>
