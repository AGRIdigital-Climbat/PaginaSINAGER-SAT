<template>
  <div class="sinb-temporales">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Pronóstico de corto plazo</h1>
        <p class="sinb-page-sub">Pronósticos temporales de días a <strong>semanas</strong>, por categoría y confianza — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button v-if="puedeEscribir(auth.idRol)" type="button" class="btn btn-primary btn-sm" @click="modalNuevo = true">Nuevo temporal</button>
      </div>
    </div>

    <!-- Filtros tipo B (decisión 28): el endpoint no acepta geo -->
    <SinbFiltrosGeo solo-contenido @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Categoría</label>
          <select class="input" v-model="categoria" @change="recargar">
            <option value="">Todas</option>
            <option v-for="c in categorias" :key="c.id" :value="c.id">{{ c.nombre }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Confianza</label>
          <select class="input" v-model="confianza" @change="recargar">
            <option value="">Todas</option>
            <option value="ALTA">Alta</option>
            <option value="MEDIA">Media</option>
            <option value="BAJA">Baja</option>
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
      </template>
    </SinbFiltrosGeo>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por valor esperado o categoría…" />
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
            <th>Emisión</th>
            <th>Vigencia</th>
            <th>Categoría</th>
            <th>Valor esperado</th>
            <th>Confianza</th>
            <th>Estado</th>
            <th style="width:110px">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in filtradas" :key="clave(t)">
            <td>{{ fecha(t.fecha_emision) }}</td>
            <td>{{ fecha(t.fecha_inicio) }} → {{ fecha(t.fecha_fin) }}</td>
            <td>{{ texto(t.nombre_categoria ?? t.categoria_pronostico ?? t.id_categoria) }}</td>
            <td>{{ texto(t.texto_observador) }}</td>
            <td><span class="sinb-badge" :class="claseConfianza(t.confianza)">{{ (t.confianza || '—').toLowerCase() }}</span></td>
            <td><span class="sinb-badge" :class="claseEstado(t.estado)">{{ etiquetaEstado(t.estado) }}</span></td>
            <td>
              <router-link :to="`/sinb/pronostico/temporales/${clave(t)}`" class="btn btn-ghost btn-sm">Ver</router-link>
            </td>
          </tr>
          <tr v-if="!filtradas.length && !cargando && !error">
            <td colspan="7" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay pronósticos temporales para los filtros seleccionados.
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
    <SinbTemporalModal :visible="modalNuevo" @close="modalNuevo = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbTemporalModal from '../../components/modales/SinbTemporalModal.vue'
import { listarTemporales } from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo, puedeEscribir } from '../../utils/roles'

/* ═══ C3 — Lista de pronósticos temporales (GET /sinb/pronostico-corto).
   Filtros tipo B: id_categoria, confianza, estado, fecha_emision_desde (ya no hay id_campo_pronostico). ═══ */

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
const confianza = ref('')
const estado = ref('')
const desde = ref('')
const busqueda = ref('')

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})
const paginas = computed(() => Math.max(1, Math.ceil(total.value / TAM)))

const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((t) =>
    [t.texto_observador, t.notas, t.nombre_categoria, t.categoria_pronostico, t.id_categoria, t.confianza]
      .some((v) => v != null && String(v).toLowerCase().includes(q))
  )
})

function clave(t: any) { return t.id_pt ?? t.id_pronostico_temporal ?? t.id ?? Math.random() }
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }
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
function claseConfianza(c: any) {
  if (c === 'ALTA') return 'sinb-badge-verde'
  if (c === 'MEDIA') return 'sinb-badge-medio'
  if (c === 'BAJA') return 'sinb-badge-alto'
  return 'sinb-badge-sindato'
}

async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = { skip: pagina.value * TAM, limit: TAM }
  if (categoria.value) params.id_categoria = categoria.value
  if (confianza.value) params.confianza = confianza.value
  if (estado.value) params.estado = estado.value
  if (desde.value) params.fecha_emision_desde = desde.value
  try {
    const res = await listarTemporales(params)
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
  const rs = await Promise.allSettled([
    listarCatalogo('/sinb/categoria-pronostico')
  ])
  categorias.value = rs[0].status === 'fulfilled' ? rs[0].value : []
})
</script>
