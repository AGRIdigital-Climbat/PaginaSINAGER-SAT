<template>
  <div class="sinb-avisos">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">Avisos (hasta 3 días)</h1>
        <p class="sinb-page-sub">Alertas inmediatas por comunidad: se emiten y vencen en horas, <strong>máximo 3 días (72 h)</strong> — alcance {{ textoAlcance }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <button v-if="puedeEscribir(auth.idRol)" type="button" class="btn btn-primary btn-sm" @click="modalNuevo = true">Nuevo aviso</button>
      </div>
    </div>

    <!-- Filtros tipo A (decisión 28): el endpoint SÍ acepta geo -->
    <SinbFiltrosGeo @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Vigencia</label>
          <select class="input" v-model="vigente" @change="recargar">
            <option value="">Todas</option>
            <option value="true">Vigentes</option>
            <option value="false">No vigentes</option>
          </select>
        </div>
      </template>
    </SinbFiltrosGeo>

    <div v-if="ok" class="sinb-ok-msg" style="margin-bottom:16px">{{ ok }}</div>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por mensaje, comunidad o municipio…" />
      </div>
      <span class="result-count">{{ total }} aviso{{ total === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar los avisos</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div class="sinb-table-wrap">
      <table class="sinb-table">
        <thead>
          <tr>
            <th>Emisión</th>
            <th>Comunidad</th>
            <th>Municipio</th>
            <th>Categoría</th>
            <th>Mensaje</th>
            <th>Vigencia (h)</th>
            <th>Estado</th>
            <th style="width:140px">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in filtradas" :key="clave(a)">
            <td class="col-emision">{{ fechaHora(emision(a)) }}</td>
            <td>{{ comunidad(a) }}</td>
            <td>{{ texto(a.nombre_municipio ?? a.municipio ?? a.id_municipio) }}</td>
            <td>{{ nombreCategoria(a) }}</td>
            <td><span class="celda-trunca" :title="texto(a.mensaje)">{{ texto(a.mensaje) }}</span></td>
            <td>{{ horas(a) }}</td>
            <td>
              <span class="sinb-badge" :class="esVigente(a) ? 'sinb-badge-verde' : 'sinb-badge-sindato'">
                {{ esVigente(a) ? 'Vigente' : 'No vigente' }}
              </span>
            </td>
            <td>
              <div class="acciones">
                <button type="button" class="btn btn-ghost btn-sm" :disabled="!idAviso(a)" @click="ver(a)">Ver</button>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  :disabled="!idAviso(a) || !!eliminando"
                  @click="eliminar(a)"
                >{{ eliminando && eliminando === idAviso(a) ? 'Quitando…' : 'Eliminar' }}</button>
              </div>
            </td>
          </tr>
          <tr v-if="!filtradas.length && !cargando && !error">
            <td colspan="8" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay avisos para los filtros seleccionados.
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
    <SinbAvisoModal :visible="modalNuevo" @close="modalNuevo = false" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import SinbAvisoModal from '../../components/modales/SinbAvisoModal.vue'
import { listarAvisos, avisos } from '../../api/avisos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo, puedeEscribir } from '../../utils/roles'

/* ═══ C4 — Lista de avisos en horas, máx. 3 días (GET /sinb/avisos).
   Filtros tipo A: geo + vigente. Alta por modal, detalle en /avisos/:id
   (la fila viaja en sessionStorage porque la API no expone GET por id). ═══ */

const TAM = 15
const CLAVE_STORAGE = 'sinb-aviso-seleccionado'

const router = useRouter()
const auth = useSinbAuthStore()
const modalNuevo = ref(false)

const cargando = ref(false)
const error = ref('')
const ok = ref('')
const items = ref<any[]>([])
const total = ref(0)
const pagina = ref(0)
const categorias = ref<any[]>([])
const eliminando = ref('')

const vigente = ref('')
const busqueda = ref('')
const geoParams = ref<Record<string, any>>({})

const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})
const paginas = computed(() => Math.max(1, Math.ceil(total.value / TAM)))

const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((a) =>
    [a.mensaje, a.codigo_comunidad, a.nombre_comunidad, a.nombre_municipio, a.municipio, a.nombre_categoria, a.id_categoria]
      .some((v) => v != null && String(v).toLowerCase().includes(q))
  )
})

/* ─── Helpers defensivos (toda fila/columna con fallback —) ─── */
function clave(a: any) { return a.id_aviso ?? a.id ?? a.id_aviso_off ?? Math.random() }
function idAviso(a: any): string {
  const v = a?.id_aviso ?? a?.id ?? a?.id_aviso_off ?? a?.aviso?.id ?? ''
  return v == null || v === '' ? '' : String(v)
}
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }

function emision(a: any) {
  return a?.fecha_emision ?? a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha ?? a?.fecha_registro ?? ''
}
function fechaHora(v: any) {
  if (!v) return '—'
  const s = String(v)
  try {
    const d = new Date(s)
    if (Number.isNaN(d.getTime())) return s
    return d.toLocaleString('es-BO', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })
  } catch { return s }
}
function horas(a: any) {
  const h = a?.vigencia_horas
  if (h == null || h === '') return '—'
  const n = Number(h)
  return Number.isFinite(n) ? String(n) : '—'
}
function comunidad(a: any) {
  const cod = a?.codigo_comunidad
  const nom = a?.nombre_comunidad ?? a?.comunidad
  if (cod && nom) return `${cod} · ${nom}`
  return texto(cod ?? nom)
}
function nombreCategoria(a: any) {
  const directo = a?.nombre_categoria ?? a?.categoria_pronostico
  if (directo != null && directo !== '') return texto(directo)
  const id = a?.id_categoria
  const c = categorias.value.find((x) => String(x.id) === String(id))
  return texto(c?.nombre ?? id)
}

/** ¿El aviso sigue vigente? Usa el campo `vigente` si viene; si no, calcula
 *  fecha de creación + vigencia_horas frente a ahora. */
function esVigente(a: any): boolean {
  const v = a?.vigente
  if (typeof v === 'boolean') return v
  if (v === 'true' || v === 1 || v === '1') return true
  if (v === 'false' || v === 0 || v === '0') return false
  const horasV = Number(a?.vigencia_horas ?? 24)
  const creada = a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha_emision ?? a?.fecha
  if (!creada) return false
  const t = new Date(String(creada)).getTime()
  if (Number.isNaN(t)) return false
  const duracion = (Number.isFinite(horasV) && horasV > 0 ? horasV : 24) * 3600000
  return Date.now() - t < duracion
}

/* ─── Acciones ─── */
function ver(a: any) {
  const id = idAviso(a)
  if (!id) return
  try { sessionStorage.setItem(CLAVE_STORAGE, JSON.stringify(a)) } catch { /* almacenamiento no disponible */ }
  router.push(`/sinb/pronostico/avisos/${id}`)
}

async function eliminar(a: any) {
  const id = idAviso(a)
  if (!id) return
  const mensaje = String(a?.mensaje ?? '').slice(0, 60)
  const seguro = window.confirm(
    `¿Eliminar el aviso ${mensaje ? `"${mensaje}"` : ''}? Esta acción no se puede deshacer.`
  )
  if (!seguro) return
  eliminando.value = id
  error.value = ''
  try {
    await avisos.eliminar(id)
    ok.value = 'Aviso eliminado ✓'
    setTimeout(() => (ok.value = ''), 2500)
    await recargar()
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    eliminando.value = ''
  }
}

/* ─── Carga ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  const params: Record<string, any> = { ...geoParams.value, skip: pagina.value * TAM, limit: TAM }
  if (vigente.value) params.vigente = vigente.value === 'true'
  try {
    const res = await listarAvisos(params)
    items.value = res.items
    total.value = res.total
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

function onGeoChange(params: Record<string, any>) {
  geoParams.value = params
  pagina.value = 0
  recargar()
}

onMounted(async () => {
  auth.asegurarCargado()
  recargar()
  try { categorias.value = await listarCatalogo('/sinb/categoria-pronostico') } catch { categorias.value = [] }
})
</script>

<style scoped>
.sinb-ok-msg { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }
.celda-trunca { display: block; max-width: 230px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.col-emision { white-space: nowrap; }
.acciones { display: flex; gap: 6px; flex-wrap: wrap; }
</style>
