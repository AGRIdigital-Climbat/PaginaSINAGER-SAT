<template>
  <div class="sinb-validacion-pendientes">
    <div class="sinb-page-header">
      <div>
        <h1 class="sinb-page-title">{{ tab === 'Pendientes' ? 'Validación de pronóstico' : 'Reporte de pronósticos' }}</h1>
        <p class="sinb-page-sub">
          {{ tab === 'Pendientes'
            ? `Pronósticos vencidos pendientes de verificación — alcance ${textoAlcance}`
            : 'Totales por tipo y por estado, con el detalle de verificaciones registradas' }}
        </p>
      </div>
      <div class="sinb-page-actions">
        <template v-if="tab === 'Pendientes'">
          <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
          <span v-if="calculando" class="sinb-badge sinb-badge-outline">Calculando…</span>
          <button type="button" class="btn btn-primary btn-sm" :disabled="calculando || cargando || !puedeValidarRol" @click="recalcular">
            {{ calculando ? 'Calculando…' : 'Recalcular verificación' }}
          </button>
        </template>
        <template v-else>
          <span v-if="cargandoReporte" class="sinb-badge sinb-badge-outline">Cargando…</span>
          <span class="sinb-badge sinb-badge-verde">GET /sinb/reporte/pronosticos</span>
          <button type="button" class="btn btn-ghost btn-sm" :disabled="cargandoReporte" @click="cargarReporte">Actualizar</button>
        </template>
      </div>
    </div>

    <div class="sinb-tabs">
      <button
        v-for="t in TABS"
        :key="t"
        type="button"
        class="sinb-tab"
        :class="{ active: tab === t }"
        @click="cambiarTab(t)"
      >{{ t }}</button>
    </div>

    <section v-show="tab === 'Pendientes'">
    <!-- Rol sin permiso de validación: la vista sigue siendo navegable, en sólo lectura -->
    <div v-if="!puedeValidarRol" class="sinb-aviso">
      <span class="sinb-badge sinb-badge-outline">Sólo lectura</span>
      <p>Su rol no permite validar — vista de sólo lectura. Puede consultar los pendientes, pero el guardado de verificaciones está deshabilitado.</p>
    </div>

    <div v-if="ok" class="wiz-ok" style="margin-bottom:16px">{{ ok }}</div>

    <!-- Filtros tipo B (decisión 28): GET/POST de verificación SIN parámetros geográficos -->
    <SinbFiltrosGeo solo-contenido @cambio="onGeoChange">
      <template #extra>
        <div class="filtro-group">
          <label>Tipo de pronóstico</label>
          <select class="input" v-model="tipo" @change="pagina = 0">
            <option value="todos">Todos</option>
            <option value="estacional">Estacional (largo plazo)</option>
            <option value="temporal">Corto plazo</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Estado</label>
          <select class="input" v-model="estado" @change="pagina = 0">
            <option value="">Todos</option>
            <option v-for="e in estadosDisponibles" :key="e" :value="e">{{ etiquetaEstado(e) }}</option>
          </select>
        </div>
        <div class="filtro-group">
          <label>Se verifica desde</label>
          <input type="date" class="input" v-model="desde" @change="pagina = 0" />
        </div>
        <div class="filtro-group">
          <label>Se verifica hasta</label>
          <input type="date" class="input" v-model="hasta" @change="pagina = 0" />
        </div>
      </template>
    </SinbFiltrosGeo>

    <div class="toolbar">
      <div class="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gray-400)" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" class="search-input" v-model="busqueda" placeholder="Buscar por identificador, campo o estado…" />
      </div>
      <span class="result-count">{{ filtradas.length }} de {{ items.length }} registro{{ items.length === 1 ? '' : 's' }}</span>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudieron cargar los pendientes</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div class="sinb-table-wrap">
      <table class="sinb-table">
        <thead>
          <tr>
            <th>Identificador</th>
            <th>Tipo</th>
            <th>Campo / categoría</th>
            <th>Vigencia</th>
            <th>Se verifica</th>
            <th>Estado</th>
            <th style="width:120px">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="(t, i) in visibles" :key="clave(t, i)">
            <tr>
              <td>{{ identificador(t) }}</td>
              <td><span class="sinb-badge" :class="claseTipo(t)">{{ etiquetaTipo(t) }}</span></td>
              <td>{{ campoTexto(t) }}</td>
              <td>{{ fecha(inicio(t)) }} → {{ fecha(fin(t)) }}</td>
              <td>{{ fecha(seVerifica(t)) }}</td>
              <td><span class="sinb-badge" :class="claseEstado(t.estado)">{{ etiquetaEstado(t.estado) }}</span></td>
              <td>
                <button type="button" class="btn btn-ghost btn-sm" @click="alternarForm(t)">
                  {{ filaAbierta === t ? 'Cerrar' : 'Verificar' }}
                </button>
              </td>
            </tr>

            <!-- Formulario de verificación manual bajo la fila elegida -->
            <tr v-if="filaAbierta === t">
              <td colspan="7" class="sinb-celda-form">
                <div class="wiz-card">
                  <p class="sinb-kicker">Verificación manual · {{ identificador(t) }}</p>

                  <div class="wiz-fields">
                    <div class="wiz-field">
                      <label>1. Tipo de pronóstico <span class="req">*</span></label>
                      <select class="input" v-model="form.tipo">
                        <option value="">— Seleccione el tipo —</option>
                        <option value="estacional">Estacional — largo plazo (temporada)</option>
                        <option value="temporal">Corto plazo — días a semanas</option>
                      </select>
                      <p class="hint">Debe coincidir con el pronóstico que está verificando. Ej. estacional para el pronóstico de temporada.</p>
                    </div>

                    <div class="wiz-field">
                      <label>2. Resultado de la validación <span class="req">*</span></label>
                      <select class="input" v-model="form.estado">
                        <option value="">— Seleccione el resultado —</option>
                        <option value="COINCIDE">Coincide — el pronóstico se cumplió</option>
                        <option value="NO_COINCIDE">No coincide — el pronóstico no se cumplió</option>
                      </select>
                      <p class="hint">Calificación en 3 niveles (§1.7): coincide / no coincide / sin datos. Ej. COINCIDE cuando el evento ocurrió en la ventana prevista.</p>
                    </div>

                    <div class="wiz-field">
                      <label>3. Observación del validador <span class="req">*</span></label>
                      <textarea class="input" rows="3" v-model="form.observacion" placeholder="Ej. Se registraron 18 mm del 12 al 14 de marzo, dentro de la ventana prevista"></textarea>
                      <p class="hint">Texto explicativo obligatorio — justifica la calificación. Ej. “Lluvia moderada del 12/03 al 14/03 en la zona norte”.</p>
                    </div>

                    <div class="wiz-field">
                      <label>4. Calificación (0 a 100)</label>
                      <input type="number" class="input" min="0" max="100" step="1" v-model.number="form.calificacion" placeholder="Ej. 85" />
                      <p class="hint">Puntaje opcional del acierto del pronóstico. Déjelo vacío si sólo registra el resultado. Ej. 85.</p>
                    </div>
                  </div>

                  <div class="wizard-nav">
                    <button type="button" class="btn btn-ghost" @click="cerrarForm">Cancelar</button>
                    <div class="wiz-nav-right">
                      <p class="wiz-falta" v-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
                      <p class="wiz-falta" v-else-if="!puedeValidarRol">Su rol no permite validar</p>
                      <p class="wiz-falta wiz-falta-ok" v-else>✓ Listo para guardar</p>
                      <button type="button" class="btn btn-primary" :disabled="!puedeValidarRol || guardando || faltantes.length > 0" @click="guardar">
                        {{ guardando ? 'Guardando…' : 'Guardar verificación' }}
                      </button>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </template>

          <tr v-if="!visibles.length && !cargando && !error">
            <td colspan="7" style="text-align:center;color:var(--gray-400);padding:28px">
              No hay pronósticos pendientes para los filtros seleccionados.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="toolbar" style="margin-top:14px;border:0;padding:0;background:transparent">
      <span class="result-count">Página {{ pagina + 1 }} de {{ paginas }}</span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina === 0 || cargando" @click="pagina--; cerrarForm()">← Anterior</button>
        <button type="button" class="btn btn-ghost btn-sm" :disabled="pagina + 1 >= paginas || cargando" @click="pagina++; cerrarForm()">Siguiente →</button>
      </div>
    </div>
    </section>

    <!-- ═══════════ TAB: REPORTE DE PRONÓSTICOS (GET /sinb/reporte/pronosticos) ═══════════ -->
    <section v-show="tab === 'Reporte de pronósticos'">
      <div v-if="errorReporte" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-title">No se pudo cargar el reporte de pronósticos</p>
        <p class="empty-state-text">{{ errorReporte }}</p>
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="cargarReporte">Reintentar</button>
      </div>

      <div v-else-if="cargandoReporte && !hayReporte" class="empty-state" style="margin-bottom:16px">
        <p class="empty-state-text">Cargando reporte de pronósticos…</p>
      </div>

      <template v-else-if="hayReporte">
        <div class="sinb-kpi-grid">
          <div v-for="k in kpisReporte" :key="k.etiqueta" class="sinb-kpi">
            <div class="sinb-kpi-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg></div>
            <div><div class="sinb-kpi-value">{{ k.valor }}</div><div class="sinb-kpi-label">{{ k.etiqueta }}</div></div>
          </div>
        </div>

        <div v-for="b in bloquesReporte" :key="b.titulo" class="sinb-chart-card">
          <div class="sinb-chart-head">
            <span class="sinb-chart-title">{{ b.titulo }}</span>
            <span v-if="b.conteo != null" class="sinb-badge sinb-badge-outline">{{ b.conteo }} registro{{ b.conteo === 1 ? '' : 's' }}</span>
          </div>

          <!-- Lista de objetos → tabla genérica -->
          <div v-if="b.filas.length" class="sinb-table-wrap">
            <table class="sinb-table">
              <thead>
                <tr><th v-for="c in b.columnas" :key="c">{{ c }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="(f, i) in b.filas" :key="i">
                  <td v-for="(c, j) in b.columnas" :key="c" :class="{ 'rep-total': j === 0 && b.filas.length > 1 && f[c] !== '' }">{{ f[c] }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Lista de valores sueltos → chips -->
          <div v-else-if="b.chips.length" class="rep-chips">
            <span v-for="(c, i) in b.chips" :key="i" class="sinb-badge sinb-badge-outline">{{ c }}</span>
          </div>

          <!-- Valor escalar u objeto anidado → pares etiqueta / valor -->
          <div v-else-if="b.pares.length" class="rep-pares">
            <div v-for="p in b.pares" :key="p.etiqueta" class="rep-par">
              <span class="sinb-field-label">{{ p.etiqueta }}</span>
              <span class="sinb-field-value">{{ p.valor }}</span>
            </div>
          </div>
        </div>
      </template>

      <div v-else class="empty-state">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gray-300)" stroke-width="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M9 15h6"/><path d="M9 11h3"/></svg>
        <p class="empty-state-title">Sin datos de reporte</p>
        <p class="empty-state-text">El reporte de pronósticos no devolvió totales ni verificaciones registradas.</p>
        <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" @click="cargarReporte">Actualizar</button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import SinbFiltrosGeo from '../../components/filtros/SinbFiltrosGeo.vue'
import { listarPendientes, calcularPendientes, guardarVerificacion } from '../../api/verificacion'
import { reportePronosticos } from '../../api/reportes'
import { mensajeError, extraerLista } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { getAlcanceGeo, puedeValidar } from '../../utils/roles'

/* ═══ C5 — Validación de pronóstico (§1.7).
   GET  /sinb/verificacion/pendientes   → lista (SIN params: ni geo ni paginación)
   POST /sinb/verificacion/calcular     → verificación AUTOMÁTICA { tipo, id_pronostico? }
   PUT  /sinb/verificacion/{id}         → validación MANUAL (query params, roles 1/2/9)
   Filtros geo: NO aplican (decisión 28) → <SinbFiltrosGeo solo-contenido>.
   La paginación es LOCAL porque el GET no acepta skip/limit. ═══ */

const TAM = 15
const ESTADOS_BASE = ['PENDIENTE_VERIFICACION', 'EN_VERIFICACION', 'COINCIDE', 'NO_COINCIDE', 'SIN_DATOS']

const auth = useSinbAuthStore()

const cargando = ref(false)
const calculando = ref(false)
const guardando = ref(false)
const error = ref('')
const ok = ref('')
const items = ref<any[]>([])
const pagina = ref(0)

const tipo = ref('todos')
const estado = ref('')
const desde = ref('')
const hasta = ref('')
const busqueda = ref('')

/** Fila con el formulario de verificación abierto (comparación por referencia). */
const filaAbierta = ref<any>(null)

const form = reactive<{
  tipo: string
  estado: string
  observacion: string
  calificacion: number | string | null
}>({ tipo: '', estado: '', observacion: '', calificacion: null })

const puedeValidarRol = computed(() => puedeValidar(auth.idRol))
const textoAlcance = computed(() => {
  const a = getAlcanceGeo(auth.idRol)
  return a === 'nacional' ? 'nacional (Bolivia)' : a
})

/* ═══ Pestañas: pendientes + reporte de pronósticos ═══ */
const TABS = ['Pendientes', 'Reporte de pronósticos'] as const
type Tab = (typeof TABS)[number]
const tab = ref<Tab>('Pendientes')
function cambiarTab(t: string) {
  tab.value = t as Tab
  if (t !== 'Reporte de pronósticos') return
  if (!reporte.value && !cargandoReporte.value) cargarReporte()
}

/* ═══ Reporte de pronósticos (GET /sinb/reporte/pronosticos) ═══ */
interface BloqueReporte {
  titulo: string
  conteo: number | null
  filas: Array<Record<string, string>>
  columnas: string[]
  chips: string[]
  pares: Array<{ etiqueta: string; valor: string }>
}

const cargandoReporte = ref(false)
const errorReporte = ref('')
const reporte = ref<any>(null)

async function cargarReporte() {
  cargandoReporte.value = true
  errorReporte.value = ''
  try {
    reporte.value = await reportePronosticos()
  } catch (e) {
    errorReporte.value = mensajeError(e)
    reporte.value = null
  } finally {
    cargandoReporte.value = false
  }
}

/** snake_case / snake-upper → "Texto con mayúscula inicial". */
function etiquetaLegible(k: string): string {
  const s = String(k).replace(/[_-]+/g, ' ').trim()
  if (!s) return '—'
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function valorLegible(v: any): string {
  if (v == null) return '—'
  if (typeof v === 'number') return new Intl.NumberFormat('es-BO').format(v)
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function esNumero(v: any): boolean {
  return typeof v === 'number' && Number.isFinite(v)
}

const hayReporte = computed(() => {
  const r = reporte.value
  return !!r && typeof r === 'object' && Object.keys(r).length > 0
})

/** KPIs: primeras 6 hojas numéricas del reporte (con su ruta como etiqueta). */
const kpisReporte = computed(() => {
  const salida: Array<{ etiqueta: string; valor: string }> = []
  const recorrer = (v: any, ruta: string[], prof: number) => {
    if (salida.length >= 6 || prof > 2 || v == null || typeof v !== 'object' || Array.isArray(v)) return
    for (const [k, val] of Object.entries(v)) {
      if (esNumero(val)) {
        salida.push({ etiqueta: [...ruta, etiquetaLegible(k)].join(' · '), valor: valorLegible(val) })
        if (salida.length >= 6) return
      } else if (val && typeof val === 'object' && !Array.isArray(val)) {
        recorrer(val, [...ruta, etiquetaLegible(k)], prof + 1)
      }
    }
  }
  recorrer(reporte.value, [], 0)
  return salida
})

/** Bloques del reporte: listas de objetos → tabla, listas sueltas → chips, resto → pares. */
const bloquesReporte = computed<BloqueReporte[]>(() => {
  const r = reporte.value
  if (!hayReporte.value) return []
  const nuevoBloque = (): BloqueReporte => ({ titulo: '', conteo: null, filas: [], columnas: [], chips: [], pares: [] })

  if (Array.isArray(r)) {
    const b = nuevoBloque()
    b.titulo = 'Detalle'
    if (r.every((x) => x && typeof x === 'object' && !Array.isArray(x))) {
      const columnas: string[] = []
      for (const fila of r) for (const k of Object.keys(fila)) if (!columnas.includes(k)) columnas.push(k)
      b.columnas = columnas.map(etiquetaLegible)
      b.filas = r.map((fila: any) => {
        const out: Record<string, string> = {}
        for (const k of columnas) out[etiquetaLegible(k)] = valorLegible(fila[k])
        return out
      })
      b.conteo = r.length
    } else {
      b.chips = r.map(valorLegible)
      b.conteo = r.length
    }
    return [b]
  }

  return Object.entries(r).map(([k, val]) => {
    const b = nuevoBloque()
    b.titulo = etiquetaLegible(k)
    if (Array.isArray(val)) {
      b.conteo = val.length
      if (val.length && val.every((x) => x && typeof x === 'object' && !Array.isArray(x))) {
        const columnas: string[] = []
        for (const fila of val) for (const c of Object.keys(fila)) if (!columnas.includes(c)) columnas.push(c)
        b.columnas = columnas.map(etiquetaLegible)
        b.filas = val.map((fila: any) => {
          const out: Record<string, string> = {}
          for (const c of columnas) out[etiquetaLegible(c)] = valorLegible(fila[c])
          return out
        })
      } else {
        b.chips = val.map(valorLegible)
      }
      return b
    }
    if (val && typeof val === 'object') {
      b.pares = Object.entries(val).map(([pk, pv]) => ({ etiqueta: etiquetaLegible(pk), valor: valorLegible(pv) }))
      return b
    }
    b.pares = [{ etiqueta: 'Total', valor: valorLegible(val) }]
    return b
  })
})

/* ─── Helpers defensivos (el GET no expone schema en el spec) ─── */
function clave(t: any, i = 0) {
  const id = t?.id_pronostico ?? t?.id_pt ?? t?.id_pe ?? t?.id ?? t?.codigo
  return id != null && id !== '' ? String(id) : `pendiente-${i}`
}
function idPronostico(t: any) {
  return t?.id_pronostico ?? t?.id_pt ?? t?.id_pe ?? t?.id ?? ''
}
function texto(v: any, alt = '—') { return v != null && v !== '' ? String(v) : alt }
function fecha(v: any) {
  if (!v) return '—'
  try { return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' }) } catch { return String(v) }
}
function fechaISO(v: any) { return v ? String(v).slice(0, 10) : '' }

function tipoFila(t: any): 'estacional' | 'temporal' | '' {
  const v = String(t?.tipo ?? t?.tipo_pronostico ?? t?.clase ?? '').toUpperCase()
  if (v.includes('ESTACIONAL') || v.includes('LARGO')) return 'estacional'
  if (v.includes('TEMPORAL') || v.includes('CORTO')) return 'temporal'
  return ''
}
function etiquetaTipo(t: any) {
  const k = tipoFila(t)
  if (k === 'estacional') return 'Estacional'
  if (k === 'temporal') return 'Corto plazo'
  const v = String(t?.tipo ?? t?.tipo_pronostico ?? '').toUpperCase()
  if (v.includes('AVISO')) return 'Aviso'
  return texto(t?.tipo ?? t?.tipo_pronostico, '—')
}
function claseTipo(t: any) {
  const k = tipoFila(t)
  if (k === 'estacional') return 'sinb-badge-outline'
  if (k === 'temporal') return 'sinb-badge-outline'
  return 'sinb-badge-sindato'
}
function identificador(t: any) {
  return texto(idPronostico(t) || t?.codigo || t?.id_verificacion)
}
function campoTexto(t: any) {
  return texto(
    t?.nombre_categoria ?? t?.categoria_pronostico ?? t?.id_categoria ??
    t?.nombre_categoria ?? t?.categoria ?? t?.indicador ?? t?.codigo ?? t?.nombre_indicador
  )
}
function inicio(t: any) {
  return t?.fecha_inicio ?? t?.periodo_inicio ?? t?.fecha_emision ?? t?.inicio
}
function fin(t: any) {
  return t?.fecha_fin ?? t?.periodo_fin ?? t?.fin
}
function seVerifica(t: any) {
  return t?.se_verifica_el ?? t?.fecha_verificacion ?? t?.fecha_se_verifica ?? fin(t)
}
function etiquetaEstado(e: any) {
  const mapa: Record<string, string> = {
    PENDIENTE_VERIFICACION: 'Pendiente de verificación',
    EN_VERIFICACION: 'En verificación',
    COINCIDE: 'Coincide',
    NO_COINCIDE: 'No coincide',
    SIN_DATOS: 'Sin datos',
    USABLE: 'Usable',
    REVISAR: 'Revisar',
    VERIFICADO: 'Verificado'
  }
  return mapa[String(e ?? '').toUpperCase()] || texto(e, 'Sin estado')
}
function claseEstado(e: any) {
  const v = String(e ?? '').toUpperCase()
  if (v === 'COINCIDE' || v === 'USABLE' || v === 'VERIFICADO') return 'sinb-badge-verde'
  if (v === 'NO_COINCIDE' || v === 'REVISAR') return 'sinb-badge-alto'
  if (v === 'PENDIENTE_VERIFICACION') return 'sinb-badge-medio'
  if (v === 'SIN_DATOS') return 'sinb-badge-sindato'
  if (v === 'EN_VERIFICACION') return 'sinb-badge-outline'
  return 'sinb-badge-outline'
}

const estadosDisponibles = computed(() => {
  const set = new Set<string>(ESTADOS_BASE)
  for (const t of items.value) {
    const e = String(t?.estado ?? '').toUpperCase()
    if (e) set.add(e)
  }
  return [...set]
})

/* ─── Filtros locales (el endpoint no acepta params) ─── */
const filtradas = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const fDesde = desde.value
  const fHasta = hasta.value
  return items.value.filter((t) => {
    if (tipo.value !== 'todos' && tipoFila(t) !== tipo.value) return false
    if (estado.value && String(t?.estado ?? '').toUpperCase() !== estado.value.toUpperCase()) return false
    const f = fechaISO(seVerifica(t))
    if ((fDesde || fHasta) && !f) return false
    if (fDesde && f < fDesde) return false
    if (fHasta && f > fHasta) return false
    if (q) {
      const campos = [identificador(t), campoTexto(t), etiquetaTipo(t), etiquetaEstado(t?.estado), t?.observacion]
      if (!campos.some((v) => v != null && String(v).toLowerCase().includes(q))) return false
    }
    return true
  })
})

const paginas = computed(() => Math.max(1, Math.ceil(filtradas.value.length / TAM)))
const visibles = computed(() => filtradas.value.slice(pagina.value * TAM, pagina.value * TAM + TAM))

/* ─── Formulario ─── */
const faltantes = computed(() => {
  const f: string[] = []
  if (!form.tipo) f.push('Tipo de pronóstico')
  if (!form.estado) f.push('Resultado de la validación')
  if (!form.observacion.trim()) f.push('Observación del validador')
  const c = form.calificacion
  if (c !== null && c !== '' && c !== undefined) {
    const n = Number(c)
    if (Number.isNaN(n) || n < 0 || n > 100) f.push('Calificación entre 0 y 100')
  }
  return f
})

function abrirForm(t: any) {
  filaAbierta.value = t
  form.tipo = tipoFila(t)
  form.estado = ''
  form.observacion = ''
  form.calificacion = null
  ok.value = ''
}
function cerrarForm() {
  filaAbierta.value = null
  form.tipo = ''
  form.estado = ''
  form.observacion = ''
  form.calificacion = null
}
function alternarForm(t: any) {
  if (filaAbierta.value === t) cerrarForm()
  else abrirForm(t)
}

async function guardar() {
  if (faltantes.value.length || !puedeValidarRol.value || !filaAbierta.value) return
  guardando.value = true
  error.value = ''
  try {
    const c = form.calificacion
    await guardarVerificacion(idPronostico(filaAbierta.value), {
      tipo: form.tipo as 'estacional' | 'temporal',
      estado: form.estado as 'COINCIDE' | 'NO_COINCIDE',
      observacion: form.observacion.trim(),
      calificacion: c === null || c === '' || c === undefined ? null : Number(c)
    })
    cerrarForm()
    await recargar()
    if (!error.value) ok.value = 'Verificación guardada ✓'
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}

/* ─── Carga ─── */
async function recargar() {
  cargando.value = true
  error.value = ''
  ok.value = ''
  try {
    const res = await listarPendientes()
    items.value = Array.isArray(res) ? res : []
    if (pagina.value > 0 && pagina.value >= paginas.value) pagina.value = Math.max(0, paginas.value - 1)
  } catch (e) {
    error.value = mensajeError(e)
    items.value = []
  } finally {
    cargando.value = false
  }
}

/** Verificación AUTOMÁTICA (POST /calcular) — el botón principal de la vista. */
async function recalcular() {
  if (!puedeValidarRol.value || calculando.value) return
  calculando.value = true
  error.value = ''
  ok.value = ''
  try {
    const r: any = await calcularPendientes(tipo.value as 'estacional' | 'temporal' | 'todos')
    const lista = Array.isArray(r) ? r : extraerLista(r)
    await recargar()
    if (!error.value) {
      ok.value = lista.length
        ? `Verificación automática recalculada ✓ — ${lista.length} pronóstico${lista.length === 1 ? '' : 's'} procesado${lista.length === 1 ? '' : 's'}`
        : 'Verificación automática recalculada ✓'
    }
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    calculando.value = false
  }
}

function onGeoChange() { pagina.value = 0; cerrarForm() }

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
.sinb-celda-form { background: var(--gray-50, #f9fafb); padding: 18px !important; }
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 12px; }
.wiz-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 26px 28px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04); }
.wiz-fields { display: flex; flex-direction: column; gap: 18px; max-width: 560px; }
.wiz-field label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.wiz-field .input { width: 100%; padding: 10px 12px; font-size: 14px; border-radius: 10px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }
.wizard-nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--gray-100, #f3f4f6); flex-wrap: wrap; }
.wiz-nav-right { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.wiz-falta { font-size: 12.5px; color: #b45309; margin: 0; }
.wiz-falta-ok { color: var(--sinb-accent, #15803d); font-weight: 600; }
.wiz-ok { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }

/* Reporte de pronósticos */
.rep-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.rep-pares { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
.rep-par { background: var(--sinb-50, #f0fdf4); border: 1px solid var(--sinb-100, #dcfce7); border-radius: var(--radius-md, 12px); padding: 12px 14px; }
.rep-par .sinb-field-label { display: block; margin-bottom: 3px; }
.rep-total { font-weight: 700; color: var(--gray-900, #111827); }
</style>
