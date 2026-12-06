<template>
  <section class="asig-card">
    <div class="asig-head">
      <div>
        <h2 class="asig-title">Motor de asignación por necesidades</h2>
        <p class="asig-sub">
          Flujo único: <b>E1</b> calcula necesidades (kit × empadronamiento) y <b>E2</b> asigna contra stock real (sin reserva).
        </p>
      </div>
    </div>

    <p v-if="errorGlobal" class="asig-error">{{ errorGlobal }}</p>

    <div class="asig-tabs">
      <button type="button" class="asig-tab" :class="{ active: tab === 'e1' }" @click="tab='e1'">E1. Qué se necesita</button>
      <button type="button" class="asig-tab" :class="{ active: tab === 'e2' }" @click="tab='e2'">E2. Qué puedo entregar</button>
    </div>

    <!-- E1 -->
    <div v-if="tab === 'e1'" class="asig-panel">
      <div class="asig-row">
        <button type="button" class="btn btn-secondary det-btn" :disabled="cargandoE1" @click="cargarReporteNecesidades()">
          <span v-if="cargandoE1" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ cargandoE1 ? 'Cargando…' : 'Consultar reporte' }}
        </button>
      </div>
      <p class="asig-hint"><b>Consultar reporte</b>: solo lectura, muestra lo que ya está registrado.</p>
      <p v-if="errorE1" class="asig-error">{{ errorE1 }}</p>
      <p v-if="resE1?.persistidas != null" class="asig-ok">Necesidades persistidas/actualizadas: <b>{{ resE1.persistidas }}</b>.</p>

      <template v-if="resE1">
        <div class="asig-kit-box">
          <div class="asig-kit-box-head">
            <span class="asig-kit-label">Kit usado para el cálculo (E1)</span>
            <span class="asig-kit-badge">{{ kitsE1.length ? (kitsE1.length === 1 ? '1 kit' : `${kitsE1.length} kits`) : 'Por territorio' }}</span>
          </div>
          <div v-if="kitsE1.length" class="asig-kit-list">
            <span v-for="(k, i) in kitsE1" :key="i" class="asig-kit-item">{{ etiquetaKit(k) }}</span>
          </div>
          <p v-else class="asig-kit-empty">El reporte no devolvió el detalle del kit. El cálculo usa el kit configurado para el territorio del evento (municipal/departamental/zona/nacional).</p>
        </div>

        <div class="asig-kpis">
          <div class="asig-kpi"><span>Familias</span><strong>{{ n(resE1?.totales?.familias) }}</strong></div>
          <div class="asig-kpi"><span>Personas</span><strong>{{ n(resE1?.totales?.personas ?? resE1?.totales?.personasBase) }}</strong></div>
          <div class="asig-kpi"><span>Requerido</span><strong>{{ n(resE1?.totales?.requerido) }}</strong></div>
          <div class="asig-kpi"><span>Peso (kg)</span><strong>{{ n(resE1?.totales?.pesoKg ?? resE1?.totales?.pesoTotalKg) }}</strong></div>
          <div class="asig-kpi"><span>Volumen (m³)</span><strong>{{ n(resE1?.totales?.volumenM3 ?? resE1?.totales?.volumenTotalM3) }}</strong></div>
        </div>

        <div v-if="hayPrioridadE1" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Desglose por prioridad</h3>
          <div class="asig-prioridades">
            <div v-for="p in prioridadResumenE1" :key="p.prioridad" class="asig-prio" :class="`prio-${p.prioridad}`">
              <span class="asig-prio-label">{{ p.label }}</span>
              <div class="asig-prio-vals">
                <span><b>{{ n(p.familias) }}</b> familias</span>
                <span><b>{{ n(p.personas) }}</b> personas</span>
                <span><b>{{ n(p.requerido) }}</b> requerido</span>
              </div>
            </div>
          </div>
        </div>

        <div v-if="alertasE1.length" class="asig-alertas">
          <div v-for="(a, i) in alertasE1" :key="i" class="asig-alerta">{{ textoAlerta(a) }}</div>
        </div>

        <div v-if="localidadesE1.length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Por localidad (E1)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Localidad</th>
                <th class="num">Familias</th>
                <th class="num">Personas</th>
                <th class="num">Requerido</th>
                <th v-if="hayPrioridadE1" class="num">P1 Alta</th>
                <th v-if="hayPrioridadE1" class="num">P2 Media</th>
                <th v-if="hayPrioridadE1" class="num">P3 Baja</th>
                <th>Vulnerables</th>
              </tr></thead>
              <tbody>
                <tr v-for="(l, i) in localidadesE1" :key="i">
                  <td>{{ l.localidad || '—' }}</td>
                  <td class="num">{{ n(l?.totalesLocalidad?.familias ?? l?.familias) }}</td>
                  <td class="num">{{ n(l?.totalesLocalidad?.personas ?? l?.personas) }}</td>
                  <td class="num det-strong">{{ n(l?.totalesLocalidad?.requerido ?? l?.requerido) }}</td>
                  <td v-if="hayPrioridadE1" class="num">{{ n(valorPrioridad(l, 1, 'requerido')) }}</td>
                  <td v-if="hayPrioridadE1" class="num">{{ n(valorPrioridad(l, 2, 'requerido')) }}</td>
                  <td v-if="hayPrioridadE1" class="num">{{ n(valorPrioridad(l, 3, 'requerido')) }}</td>
                  <td>{{ listaVulnerables(l).join(', ') || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="articulosE1.length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Artículos requeridos (E1)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr>
                <th>Artículo</th>
                <th v-if="hayKitEnArticulosE1">Kit</th>
                <th class="num">Cantidad requerida</th>
                <th v-if="hayPrioridadE1" class="num">P1 Alta</th>
                <th v-if="hayPrioridadE1" class="num">P2 Media</th>
                <th v-if="hayPrioridadE1" class="num">P3 Baja</th>
                <th class="num">Familias</th>
                <th class="num">Peso (kg)</th>
                <th class="num">Volumen (m³)</th>
              </tr></thead>
              <tbody>
                <tr v-for="(a, i) in articulosE1" :key="i">
                  <td>{{ a.articulo || a.nombre || '—' }}</td>
                  <td v-if="hayKitEnArticulosE1" class="asig-kit-cell">{{ kitDeArticulo(a) || '—' }}</td>
                  <td class="num det-strong">{{ n(a.requerido ?? a.cantidad ?? a.totalRequerido) }}</td>
                  <td v-if="hayPrioridadE1" class="num">{{ n(a.p1) }}</td>
                  <td v-if="hayPrioridadE1" class="num">{{ n(a.p2) }}</td>
                  <td v-if="hayPrioridadE1" class="num">{{ n(a.p3) }}</td>
                  <td class="num">{{ n(a.familias ?? a.nFamilias) }}</td>
                  <td class="num">{{ n(a.pesoKg ?? a.pesoTotalKg) }}</td>
                  <td class="num">{{ n(a.volumenM3 ?? a.volumenTotalM3) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </div>

    <!-- E2 -->
    <div v-if="tab === 'e2'" class="asig-panel">
      <div class="asig-row">
        <div class="asig-field">
          <label>Nivel de stock a considerar</label>
          <select v-model="e2.nivelAlmacen" class="asig-input">
            <option value="">Municipal + Departamental + Nacional</option>
            <option value="MUNICIPAL">Solo municipal</option>
            <option value="DEPARTAMENTAL">Municipal + Departamental</option>
            <option value="NACIONAL">Hasta nacional</option>
          </select>
        </div>
        <div class="asig-field">
          <label>Prioridad máxima</label>
          <select v-model.number="e2.prioridadMax" class="asig-input">
            <option :value="1">1 (solo alta)</option>
            <option :value="2">Hasta 2 (alta y media)</option>
            <option :value="3">Hasta 3 (todas)</option>
          </select>
        </div>
        <div class="asig-field asig-field--check">
          <label><input type="checkbox" v-model="e2.soloPendientes" /> Solo necesidades pendientes</label>
        </div>
        <div class="asig-spacer"></div>
        <button type="button" class="btn btn-secondary det-btn" :disabled="cargandoE2" @click="previsualizarAsignacion()">
          <span v-if="cargandoE2" class="loading-spinner" style="width:12px;height:12px;border-width:2px"></span>
          {{ cargandoE2 ? 'Calculando…' : 'Previsualizar asignación' }}
        </button>
      </div>
      <p class="asig-hint">E2 asigna necesidades pendientes contra stock real (sin reserva). Los filtros se aplican al previsualizar y se actualizan automáticamente después de la primera vista previa.</p>
      <p v-if="errorE2" class="asig-error">{{ errorE2 }}</p>
      <p v-if="resE2?.idPlan" class="asig-ok">Plan: <b>{{ resE2.idPlan }}</b> ({{ resE2.modo || resE2.estado || 'resultado' }}).</p>

      <template v-if="resE2">
        <div v-if="kitsE1.length" class="asig-kit-box asig-kit-box--soft">
          <div class="asig-kit-box-head">
            <span class="asig-kit-label">Kit de referencia (E1)</span>
          </div>
          <div class="asig-kit-list">
            <span v-for="(k, i) in kitsE1" :key="i" class="asig-kit-item">{{ etiquetaKit(k) }}</span>
          </div>
        </div>

        <div class="asig-kpis">
          <div class="asig-kpi"><span>Requerido</span><strong>{{ n(resE2?.totales?.requerido) }}</strong></div>
          <div class="asig-kpi ok"><span>Asignado</span><strong>{{ n(resE2?.totales?.asignado) }}</strong></div>
          <div class="asig-kpi bad"><span>Faltante</span><strong>{{ n(resE2?.totales?.faltante) }}</strong></div>
          <div class="asig-kpi"><span>Cobertura</span><strong>{{ pct(resE2?.totales?.coberturaPct) }}</strong></div>
          <div class="asig-kpi"><span>Municipal</span><strong>{{ n(resE2?.totales?.asignadoMunicipal) }}</strong></div>
          <div class="asig-kpi"><span>Departamental</span><strong>{{ n(resE2?.totales?.asignadoDepartamental) }}</strong></div>
          <div class="asig-kpi"><span>Nacional</span><strong>{{ n(resE2?.totales?.asignadoNacional) }}</strong></div>
        </div>

        <div v-if="resE2?.brechaPorNivel" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Brecha por nivel</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr><th>Escenario</th><th class="num">Asignable</th><th class="num">Faltante</th><th class="num">Cobertura</th></tr></thead>
              <tbody>
                <tr v-for="(v, k) in resE2.brechaPorNivel" :key="String(k)">
                  <td>{{ etiquetaBrecha(String(k)) }}</td>
                  <td class="num">{{ n(v?.asignable) }}</td>
                  <td class="num">{{ n(v?.faltante) }}</td>
                  <td class="num">{{ pct(v?.coberturaPct) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="(resE2?.consolidado || []).length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Consolidado para despacho (picking)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr><th>Artículo</th><th>Almacén</th><th>Nivel</th><th class="num">Requerido</th><th class="num">Asignado</th><th class="num">Faltante</th><th>Estado</th></tr></thead>
              <tbody>
                <tr v-for="(c, i) in resE2.consolidado" :key="i">
                  <td>{{ c.articulo || '—' }}</td>
                  <td>{{ c.almacen || '—' }}</td>
                  <td>{{ c.nivelOrigen || c.nivel || '—' }}</td>
                  <td class="num">{{ n(c.requerido) }}</td>
                  <td class="num det-strong">{{ n(c.asignado) }}</td>
                  <td class="num" :class="{ 'asig-faltante': Number(c.faltante) > 0 }">{{ n(c.faltante) }}</td>
                  <td>{{ c.estadoLinea || c.estado || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="(resE2?.solicitudesApoyo || []).length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Solicitudes de apoyo por faltante</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr><th>Artículo</th><th class="num">Faltante</th><th>Origen</th><th>Destino</th><th>Estado</th></tr></thead>
              <tbody>
                <tr v-for="(s, i) in resE2.solicitudesApoyo" :key="i">
                  <td>{{ s.articulo || '—' }}</td>
                  <td class="num asig-faltante">{{ n(s.cantidadFaltante ?? s.faltante) }}</td>
                  <td>{{ s.nivelOrigen || '—' }}</td>
                  <td>{{ s.nivelDestino || '—' }}</td>
                  <td>{{ s.estado || 'PENDIENTE' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-if="(resE2?.porLocalidad || []).length" class="asig-bloque">
          <h3 class="asig-bloque-titulo">Por localidad (E2)</h3>
          <div class="det-scroll">
            <table class="det-table">
              <thead><tr><th>Localidad</th><th class="num">Requerido</th><th class="num">Asignado</th><th class="num">Faltante</th><th class="num">Cobertura</th></tr></thead>
              <tbody>
                <tr v-for="(l, i) in resE2.porLocalidad" :key="i">
                  <td>{{ l.localidad || '—' }}</td>
                  <td class="num">{{ n(l?.totalesLocalidad?.requerido ?? l?.requerido) }}</td>
                  <td class="num det-strong">{{ n(l?.totalesLocalidad?.asignado ?? l?.asignado) }}</td>
                  <td class="num" :class="{ 'asig-faltante': Number(l?.totalesLocalidad?.faltante ?? l?.faltante) > 0 }">{{ n(l?.totalesLocalidad?.faltante ?? l?.faltante) }}</td>
                  <td class="num">{{ pct(coberturaLocalidad(l)) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>
    </div>


  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ayudaHumanitariaService } from '../../api/ayudaHumanitaria'

const props = defineProps<{ idSolicitud: number; idEventoRida?: number | null }>()

const tab = ref<'e1' | 'e2'>('e1')
const errorGlobal = ref('')

const cargandoE1 = ref(false)
const cargandoE2 = ref(false)
const errorE1 = ref('')
const errorE2 = ref('')

const resE1 = ref<any>(null)
const resE2 = ref<any>(null)

const e2 = ref({ nivelAlmacen: '', prioridadMax: 3, soloPendientes: true })

function n(v: any): string {
  if (v === null || v === undefined || v === '') return '—'
  const num = Number(v)
  if (!Number.isFinite(num)) return String(v)
  return num.toLocaleString('es-BO', { maximumFractionDigits: 2 })
}
function pct(v: any): string {
  if (v === null || v === undefined || v === '') return '—'
  const num = Number(v)
  if (!Number.isFinite(num)) return String(v)
  return `${num.toLocaleString('es-BO', { maximumFractionDigits: 2 })}%`
}
function textoAlerta(a: any): string {
  if (typeof a === 'string') return a
  return a?.mensaje || a?.message || a?.detail || JSON.stringify(a)
}
function etiquetaBrecha(k: string): string {
  const map: Record<string, string> = {
    solo_municipal: 'Solo municipal',
    soloMunicipal: 'Solo municipal',
    municipal_mas_depto: 'Municipal + departamental',
    municipalMasDepto: 'Municipal + departamental',
    hasta_nacional: 'Hasta nacional',
    hastaNacional: 'Hasta nacional',
    con_otras_instancias: 'Con otras instancias (donación/transferencia)',
    conOtrasInstancias: 'Con otras instancias (donación/transferencia)'
  }
  return map[k] || k
}
function listaVulnerables(l: any): string[] {
  const direct = l?.totalesLocalidad?.vulnerabilidades || l?.vulnerabilidades
  if (Array.isArray(direct)) return direct
  const perfiles = l?.porPerfilVulnerable || []
  if (Array.isArray(perfiles)) return perfiles.filter((p: any) => p?.resaltar || Number(p?.familias) > 0 || Number(p?.personas) > 0).map((p: any) => p.perfil || p.clave || p.nombre).filter(Boolean)
  return []
}
function coberturaLocalidad(l: any): number | null {
  const req = Number(l?.totalesLocalidad?.requerido ?? l?.requerido ?? 0)
  const asig = Number(l?.totalesLocalidad?.asignado ?? l?.asignado ?? 0)
  if (!Number.isFinite(req) || req <= 0) return null
  return (asig / req) * 100
}

const localidadesE1 = computed(() => Array.isArray(resE1.value?.porLocalidad) ? resE1.value.porLocalidad : [])
const alertasE1 = computed(() => Array.isArray(resE1.value?.alertas) ? resE1.value.alertas : [])

function valorPrioridad(obj: any, prioridad: number, campo: string): number {
  const arr = obj?.porPrioridad
  if (Array.isArray(arr)) {
    const row = arr.find((x: any) => Number(x?.prioridad) === prioridad)
    return Number(row?.[campo] ?? 0)
  }
  if (arr && typeof arr === 'object') {
    const v = arr[prioridad] ?? arr[String(prioridad)]
    if (v && typeof v === 'object') return Number(v[campo] ?? 0)
    return Number(v ?? 0) // objeto simple {1:13,2:0,3:0}
  }
  return 0
}

const prioridadResumenE1 = computed(() => {
  const base = [
    { prioridad: 1, label: 'P1 Alta', familias: 0, personas: 0, requerido: 0 },
    { prioridad: 2, label: 'P2 Media', familias: 0, personas: 0, requerido: 0 },
    { prioridad: 3, label: 'P3 Baja', familias: 0, personas: 0, requerido: 0 }
  ]
  for (const l of localidadesE1.value) {
    const arr = Array.isArray(l?.porPrioridad) ? l.porPrioridad : []
    for (const p of arr) {
      const idx = Number(p?.prioridad) - 1
      if (!base[idx]) continue
      base[idx].familias += Number(p?.familias ?? 0)
      base[idx].personas += Number(p?.personas ?? 0)
      base[idx].requerido += Number(p?.requerido ?? 0)
    }
  }
  return base
})
const hayPrioridadE1 = computed(() => prioridadResumenE1.value.some(p => p.familias || p.personas || p.requerido))

const articulosE1 = computed(() => {
  // agregar por_articulo de todas las localidades como resumen simple
  const rows = localidadesE1.value.flatMap((l: any) => Array.isArray(l?.porArticulo) ? l.porArticulo : [])
  const map = new Map<string, any>()
  for (const r of rows) {
    const key = String(r.idArticulo ?? r.articulo ?? '')
    const prev = map.get(key) || { ...r, requerido: 0, familias: 0, pesoKg: 0, volumenM3: 0, p1: 0, p2: 0, p3: 0 }
    prev.requerido = Number(prev.requerido || 0) + Number(r.requerido || r.cantidad || 0)
    prev.familias = Math.max(Number(prev.familias || 0), Number(r.familias || 0))
    prev.pesoKg = Number(prev.pesoKg || 0) + Number(r.pesoKg || r.pesoTotalKg || 0)
    prev.volumenM3 = Number(prev.volumenM3 || 0) + Number(r.volumenM3 || r.volumenTotalM3 || 0)
    prev.p1 += valorPrioridad(r, 1, 'requerido') || (typeof r?.porPrioridad === 'object' && !Array.isArray(r?.porPrioridad) ? Number(r.porPrioridad['1'] ?? r.porPrioridad[1] ?? 0) : 0)
    prev.p2 += valorPrioridad(r, 2, 'requerido') || (typeof r?.porPrioridad === 'object' && !Array.isArray(r?.porPrioridad) ? Number(r.porPrioridad['2'] ?? r.porPrioridad[2] ?? 0) : 0)
    prev.p3 += valorPrioridad(r, 3, 'requerido') || (typeof r?.porPrioridad === 'object' && !Array.isArray(r?.porPrioridad) ? Number(r.porPrioridad['3'] ?? r.porPrioridad[3] ?? 0) : 0)
    map.set(key, prev)
  }
  return Array.from(map.values())
})

const kitsE1 = computed(() => {
  const r = resE1.value
  if (!r || typeof r !== 'object') return [] as any[]
  const direct = r.kit || r.kitUsado || r.kitAplicado || r.kitSeleccionado || r.configuracionKit
  const raw = Array.isArray(r.kits) ? r.kits
    : (Array.isArray(r.kitsUsados) ? r.kitsUsados
      : (Array.isArray(r.kitsAplicados) ? r.kitsAplicados
        : (direct ? [direct] : [])))
  const out = raw.map((k: any) => {
    if (!k) return null
    if (typeof k === 'string' || typeof k === 'number') return { codigo: String(k), nombre: '', alcance: '', territorio: '' }
    return {
      codigo: k.codigo || k.codigoKit || k.cod || '',
      nombre: k.nombre || k.nombreKit || k.kit || '',
      alcance: k.alcance || k.nivel || '',
      territorio: k.territorio || k.nombreTerritorio || k.municipio || k.departamento || k.zona || ''
    }
  }).filter((k: any) => k && (k.codigo || k.nombre || k.alcance || k.territorio))

  if (!out.length) {
    const codigo = r.codigoKit || r.kitCodigo || ''
    const nombre = r.nombreKit || r.kitNombre || ''
    const alcance = r.alcanceKit || ''
    if (codigo || nombre) out.push({ codigo, nombre, alcance, territorio: '' })
  }

  // fallback: recoger desde localidades/artículos si el reporte lo trae por fila
  if (!out.length) {
    const seen = new Set<string>()
    for (const l of localidadesE1.value) {
      const candidates = [l?.kit, ...(Array.isArray(l?.kits) ? l.kits : [])]
      for (const k of candidates) {
        if (!k || typeof k !== 'object') continue
        const item = { codigo: k.codigo || k.codigoKit || '', nombre: k.nombre || k.nombreKit || '', alcance: k.alcance || '', territorio: k.territorio || '' }
        const key = `${item.codigo}|${item.nombre}|${item.alcance}`
        if ((item.codigo || item.nombre) && !seen.has(key)) { seen.add(key); out.push(item) }
      }
    }
  }
  return out
})

function etiquetaKit(k: any): string {
  const code = k?.codigo ? String(k.codigo) : ''
  const name = k?.nombre ? String(k.nombre) : ''
  const base = code && name ? `${code} — ${name}` : (name || code || 'Kit')
  const extra = [k?.alcance, k?.territorio].filter(Boolean).join(' · ')
  return extra ? `${base} (${extra})` : base
}

function kitDeArticulo(a: any): string {
  if (!a || typeof a !== 'object') return ''
  const k = a.kit || a.kitUsado || a.kitAplicado
  if (k && typeof k === 'object') return etiquetaKit(k)
  if (typeof k === 'string' || typeof k === 'number') return String(k)
  const codigo = a.codigoKit || a.kitCodigo || ''
  const nombre = a.nombreKit || a.kitNombre || ''
  if (codigo && nombre) return `${codigo} — ${nombre}`
  return nombre || codigo || ''
}

const hayKitEnArticulosE1 = computed(() => articulosE1.value.some((a: any) => !!kitDeArticulo(a)))

function basePayload() {
  const p: Record<string, any> = {}
  if (props.idSolicitud) p.idSolicitud = props.idSolicitud
  if (props.idEventoRida) p.idEventoRida = props.idEventoRida
  return p
}

async function cargarReporteNecesidades() {
  errorE1.value = ''
  cargandoE1.value = true
  try {
    if (!props.idEventoRida) throw new Error('No se encontró el evento RIDA.')
    resE1.value = await ayudaHumanitariaService.reporteQueSeNecesita(props.idEventoRida, {})
  } catch (e: any) {
    errorE1.value = e?.response?.data?.detail || e?.message || 'No se pudo cargar el reporte de necesidades.'
  } finally {
    cargandoE1.value = false
  }
}

// Reservada: se conserva sin enlazar al UI actual.
// async function previsualizarNecesidades() { await cargarReporteNecesidades() }

async function previsualizarAsignacion() {
  errorE2.value = ''
  cargandoE2.value = true
  try {
    const payload: Record<string, any> = {
      ...basePayload(),
      soloPendientes: e2.value.soloPendientes,
      prioridadMax: e2.value.prioridadMax
    }
    if (e2.value.nivelAlmacen) payload.nivelAlmacen = e2.value.nivelAlmacen
    resE2.value = await ayudaHumanitariaService.previewAsignacion(props.idSolicitud, payload)
  } catch (e: any) {
    errorE2.value = e?.response?.data?.detail || e?.message || 'No se pudo previsualizar la asignación.'
  } finally {
    cargandoE2.value = false
  }
}



let tE2: any = null
watch(() => [e2.value.nivelAlmacen, e2.value.prioridadMax, e2.value.soloPendientes], () => {
  if (tab.value !== 'e2' || !resE2.value) return
  clearTimeout(tE2)
  tE2 = setTimeout(() => { void previsualizarAsignacion() }, 250)
})
</script>

<style scoped>
.asig-card { background:#fff; border:1px solid #e5e7eb; border-radius:16px; padding:16px; display:flex; flex-direction:column; gap:14px; }
.asig-head { display:flex; justify-content:space-between; gap:12px; align-items:flex-start; flex-wrap:wrap; }
.asig-title { margin:0; font-size:16px; font-weight:800; color:#111827; }
.asig-sub { margin:4px 0 0; font-size:12.5px; color:#6b7280; max-width:900px; line-height:1.5; }
.asig-tabs { display:flex; gap:8px; flex-wrap:wrap; }
.asig-tab { border:1px solid #d1d5db; background:#fff; color:#374151; border-radius:999px; padding:7px 14px; font-size:12px; font-weight:700; cursor:pointer; }
.asig-tab.active { background:#eff6ff; border-color:#93c5fd; color:#1d4ed8; }
.asig-panel { display:flex; flex-direction:column; gap:12px; }
.asig-row { display:flex; gap:10px; align-items:flex-end; flex-wrap:wrap; }
.asig-field { display:flex; flex-direction:column; gap:4px; }
.asig-field label { font-size:11px; font-weight:700; color:#4b5563; }
.asig-field--check { padding-bottom:8px; }
.asig-field--check label { display:flex; gap:8px; align-items:center; font-size:12px; font-weight:600; }
.asig-field--inline { min-width: 170px; }
.asig-input { min-width:180px; border:1px solid #d1d5db; border-radius:8px; padding:8px 10px; font-size:12px; background:#fff; }
.asig-input--sm { min-width: 150px; }
.asig-spacer { flex:1; }
.asig-divider { width:1px; align-self:stretch; background:#e5e7eb; margin:0 4px; }
.asig-prioridades { display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:10px; }
.asig-prio { border:1px solid #e5e7eb; border-radius:10px; padding:10px 12px; background:#fafafa; }
.asig-prio-label { display:block; font-size:12px; font-weight:800; margin-bottom:6px; color:#374151; }
.asig-prio-vals { display:flex; flex-direction:column; gap:3px; font-size:12px; color:#4b5563; }
.asig-prio.prio-1 { border-color:#fecaca; background:#fff7f7; }
.asig-prio.prio-2 { border-color:#fde68a; background:#fffbeb; }
.asig-prio.prio-3 { border-color:#bfdbfe; background:#eff6ff; }
@media (max-width: 800px) { .asig-prioridades { grid-template-columns:1fr; } }
.asig-hint { margin:0; font-size:12px; color:#6b7280; }
.asig-error { margin:0; font-size:12px; color:#b91c1c; background:#fef2f2; border:1px solid #fecaca; padding:8px 10px; border-radius:8px; }
.asig-ok { margin:0; font-size:12px; color:#166534; background:#ecfdf5; border:1px solid #bbf7d0; padding:8px 10px; border-radius:8px; }
.asig-kit-box { background:#eff6ff; border:1px solid #bfdbfe; border-radius:12px; padding:12px 14px; }
.asig-kit-box--soft { background:#f8fafc; border-color:#e2e8f0; }
.asig-kit-box-head { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
.asig-kit-label { font-size:12px; font-weight:800; color:#1e3a8a; text-transform:uppercase; letter-spacing:.03em; }
.asig-kit-badge { display:inline-flex; align-items:center; padding:3px 10px; border-radius:999px; background:#dbeafe; color:#1d4ed8; font-size:11px; font-weight:700; }
.asig-kit-list { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
.asig-kit-item { display:inline-flex; align-items:center; padding:7px 10px; border-radius:8px; background:#fff; border:1px solid #bfdbfe; color:#1e40af; font-size:12px; font-weight:600; }
.asig-kit-empty { margin:8px 0 0; font-size:12px; color:#475569; line-height:1.5; }
.asig-kit-cell { font-size:12px; color:#1e40af; white-space:normal; min-width:180px; }

.asig-kpis { display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:10px; }
.asig-kpi { background:#f9fafb; border:1px solid #e5e7eb; border-radius:10px; padding:10px 12px; display:flex; flex-direction:column; gap:4px; }
.asig-kpi span { font-size:11px; color:#6b7280; font-weight:700; text-transform:uppercase; letter-spacing:.03em; }
.asig-kpi strong { font-size:18px; color:#111827; }
.asig-kpi.ok strong { color:#166534; }
.asig-kpi.bad strong { color:#b91c1c; }
.asig-bloque { border:1px solid #e5e7eb; border-radius:12px; padding:12px; background:#fff; }
.asig-bloque-titulo { margin:0 0 10px; font-size:13px; font-weight:800; color:#1f2937; }
.asig-alertas { display:flex; flex-direction:column; gap:8px; }
.asig-alerta { background:#fffbeb; border:1px solid #fde68a; color:#92400e; padding:8px 10px; border-radius:8px; font-size:12px; }
.asig-faltante { color:#b91c1c; font-weight:700; }
.asig-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:12px; }

/* reuse existing det-* styles context */
.det-chip { display:inline-flex; align-items:center; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:800; }
.det-chip.ok { background:#ecfdf5; color:#166534; border:1px solid #bbf7d0; }
.det-chip.warn { background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; }
.det-btn { display:inline-flex; align-items:center; gap:8px; }
.det-scroll { overflow:auto; }
.det-table { width:100%; border-collapse:collapse; font-size:12px; }
.det-table th, .det-table td { padding:8px 10px; border-bottom:1px solid #eef2f7; text-align:left; vertical-align:top; }
.det-table th { font-size:11px; color:#6b7280; text-transform:uppercase; letter-spacing:.03em; background:#f9fafb; }
.det-table .num { text-align:right; white-space:nowrap; }
.det-strong { font-weight:700; color:#111827; }
.det-vacio { margin:0; color:#6b7280; font-size:13px; padding:10px 0; }
.btn { border:none; border-radius:8px; padding:8px 14px; font-size:12px; font-weight:700; cursor:pointer; }
.btn-primary { background:#2563eb; color:#fff; }
.btn-secondary { background:#fff; color:#374151; border:1px solid #d1d5db; }
.btn:disabled { opacity:.6; cursor:not-allowed; }
.loading-spinner { border:2px solid rgba(0,0,0,.1); border-top-color:currentColor; border-radius:50%; width:14px; height:14px; animation:spin .8s linear infinite; display:inline-block; }
@keyframes spin { to { transform:rotate(360deg); } }
</style>
