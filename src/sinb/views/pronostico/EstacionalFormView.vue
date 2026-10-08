<template>
  <div class="sinb-estacional-form">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Pronóstico de largo plazo</p>
        <h1 class="sinb-page-title">Detalle y edición</h1>
        <p class="sinb-page-sub">Periodo de <strong>meses o temporadas</strong>: la observación biocultural, sus bloques de pronóstico y sus observadores (§1.2)</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <router-link to="/sinb/pronostico/estacionales" class="btn btn-ghost btn-sm">← Volver</router-link>
        <button v-if="esEdicion && !soloLectura" type="button" class="btn btn-ghost btn-sm" @click="exportarPDF">Exportar PDF</button>
      </div>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar</p>
      <p class="empty-state-text">{{ error }}</p>
    </div>
    <div v-if="ok" class="wiz-ok" style="margin-bottom:16px">{{ ok }}</div>

    <p class="regla-registro">⏱ <strong>Regla:</strong> el pronóstico de largo plazo cubre <strong>meses o temporadas</strong> — no horas ni días (eso es el aviso o el corto plazo).</p>

    <div v-if="esEdicion && soloLectura" class="wiz-solo-lectura">{{ motivoSoloLectura }}</div>

    <div class="wiz-card">
      <div class="wiz-fields">
        <div class="wiz-field" v-if="codigo">
          <label>Código del registro</label>
          <input class="input" :value="codigo" readonly />
          <p class="hint">Generado por el servidor al crear el registro.</p>
        </div>

        <div class="wiz-field">
          <label>1. Fecha de emisión <span class="req">*</span></label>
          <input type="date" class="input" v-model="form.fecha_emision" :disabled="soloLectura" />
          <p class="hint">Día en que se emite el pronóstico. Ej. 01/10/2026.</p>
        </div>

        <div class="wiz-field">
          <label>2. Periodo cubierto — inicio <span class="req">*</span></label>
          <input type="date" class="input" v-model="form.periodo_inicio" :disabled="soloLectura" />
          <p class="hint">Primer día del periodo pronosticado (temporada), ej. 15/11/2026.</p>
        </div>

        <div class="wiz-field">
          <label>3. Periodo cubierto — fin <span class="req">*</span></label>
          <input type="date" class="input" v-model="form.periodo_fin" :min="form.periodo_inicio || undefined" :disabled="soloLectura" />
          <p class="hint">Último día del periodo pronosticado — no puede ser anterior al inicio.</p>
          <p class="hint" v-if="mesesTexto"><strong>{{ mesesTexto }}</strong></p>
        </div>

        <div class="wiz-field">
          <label>4. Estado del pronóstico</label>
          <select class="input" v-model="form.estado" :disabled="soloLectura">
            <option v-for="e in ESTADOS" :key="e" :value="e">{{ etiquetaEstado(e) }}</option>
          </select>
          <p class="hint">Flujo: Emitido → En revisión → Aceptado / Rechazado.</p>
        </div>

        <div class="wiz-field">
          <label>5. Texto del observador <span class="hint-opt">(opcional)</span></label>
          <textarea class="input" rows="3" v-model="form.texto_observador" :disabled="soloLectura"
            placeholder="Ej. Se espera un año húmedo en la zona alta…"></textarea>
          <p class="hint">Lo que el observador dice literalmente — sustituye a las notas libres antiguas.</p>
        </div>

        <div class="wiz-field">
          <label>6. Notas de contexto <span class="hint-opt">(opcional)</span></label>
          <textarea class="input" rows="2" v-model="form.notas_contexto" :disabled="soloLectura"
            placeholder="Ej. Observación hecha en el cantón X, a 3.800 msnm."></textarea>
        </div>
      </div>

      <!-- Cadena biocultural (solo lectura) -->
      <div class="wiz-seccion">
        <p class="wiz-registros-title">Cadena biocultural observada</p>
        <p class="hint" style="margin:0 0 10px">Los cuatro niveles que se registraron al crear el pronóstico (se muestran tal cual los devolvió la API).</p>
        <div class="cadena-ro" v-if="cadena.principal">
          <div class="cadena-nivel"><span class="cadena-k">Grupo</span><span class="cadena-v">{{ cadena.grupo || '—' }}</span></div>
          <div class="cadena-nivel"><span class="cadena-k">Indicador</span><span class="cadena-v">{{ cadena.indicador || '—' }}</span></div>
          <div class="cadena-nivel"><span class="cadena-k">Característica</span><span class="cadena-v">{{ cadena.caracteristica || '—' }}</span></div>
          <div class="cadena-nivel"><span class="cadena-k">Comportamiento</span><span class="cadena-v">{{ cadena.comportamiento || '—' }}</span></div>
        </div>
        <SinbFotosIndicador
          v-if="cadena.idInd"
          class="cadena-fotos"
          :id="cadena.idInd"
          modo="tira"
          :max="8"
          :alto="56"
          titulo="Fotos del indicador"
        />
        <p class="hint" v-else-if="!cadena.principal">Este registro no trae cadena biocultural (posible registro antiguo).</p>
      </div>

      <!-- Bloques de pronóstico -->
      <div class="wiz-seccion">
        <p class="wiz-registros-title">Pronósticos por categoría</p>
        <p class="hint" style="margin:0 0 10px">
          Cada bloque es una categoría con sus escenarios. Los escenarios de un bloque ya guardado se
          guardan al instante; añadir o quitar bloques se aplica al pulsar «Guardar cambios».
        </p>

        <div v-for="(b, i) in bloques" :key="b.id_item_off" class="lar-bloque">
          <div class="lar-bloque-head">
            <span class="lar-bloque-titulo">Pronóstico {{ i + 1 }}<span v-if="!b.nuevo" class="sinb-badge sinb-badge-verde" style="margin-left:8px">Guardado</span></span>
            <button v-if="!soloLectura" type="button" class="btn btn-ghost btn-sm" @click="quitarBloque(i)">Quitar bloque</button>
          </div>

          <div class="wiz-field">
            <label>Categoría <span class="req">*</span></label>
            <select class="input" v-model="b.id_categoria" :disabled="soloLectura" @change="onCategoria(b)">
              <option value="">— Seleccione la categoría —</option>
              <option v-for="c in categorias" :key="c.id" :value="c.id">{{ c.nombre }}<template v-if="c.descripcion"> — {{ c.descripcion }}</template></option>
            </select>
          </div>

          <div class="esc-agregar" v-if="!soloLectura">
            <select class="input" v-model="b.pend.id_escenario" :disabled="!b.id_categoria || b.cargandoEsc">
              <option value="">{{ !b.id_categoria ? 'Elija la categoría' : (b.cargandoEsc ? 'Cargando…' : '— Escenario —') }}</option>
              <option v-for="s in b.escenariosCat" :key="s.id" :value="s.id">
                {{ s.nombre }}<template v-if="s.valor_min != null"> ({{ s.valor_min }}-{{ s.valor_max }})</template>
              </option>
            </select>
            <select class="input" v-model="b.pend.confianza" :disabled="!b.pend.id_escenario"
              aria-label="Confianza del escenario">
              <option value="">Confianza — opcional</option>
              <option value="ALTA">ALTA</option>
              <option value="MEDIA">MEDIA</option>
              <option value="BAJA">BAJA</option>
            </select>
            <button type="button" class="esc-btn" :disabled="!b.pend.id_escenario" @click="agregarEscenario(b)">+ Agregar</button>
          </div>

          <p class="hint" v-if="b.id_categoria && !b.cargandoEsc && !b.escenariosCat.length">
            Esta categoría no tiene escenarios registrados — puede guardar el bloque sin ellos.
          </p>

          <div v-if="b.escenarios.length" class="esc-lista">
            <div v-for="(s, j) in b.escenarios" :key="s.id_escenario_off ?? s.id_escenario" class="esc-item">
              <div class="esc-item-txt"><strong>{{ nombreEsc(b, s.id_escenario) }}</strong> — confianza {{ s.confianza || 'sin asignar' }}</div>
              <button v-if="!soloLectura" type="button" class="esc-quitar" @click="quitarEscenario(b, j)">Quitar</button>
            </div>
          </div>
        </div>

        <button v-if="!soloLectura" type="button" class="btn btn-ghost btn-sm" style="width:100%" @click="agregarBloque">＋ Agregar otro pronóstico</button>
      </div>

      <!-- Recomendaciones (texto libre, spec 1.4.0) -->
      <div class="wiz-seccion">
        <p class="wiz-registros-title">Recomendaciones del productor</p>
        <p class="hint" style="margin:0 0 10px">Texto libre registrado al crear el pronóstico (lo fija el servidor).</p>
        <div v-if="recomendaciones.length" class="esc-lista">
          <div v-for="(r, i) in recomendaciones" :key="r.id_recomendacion ?? i" class="esc-item">
            <div class="esc-item-txt">{{ r.nombre }}</div>
          </div>
        </div>
        <p class="hint" v-else>Sin recomendaciones — este registro no trae ninguna.</p>
      </div>

      <!-- Observadores (§1.2) -->
      <div class="wiz-seccion">
        <p class="wiz-registros-title">Observadores mencionados (§1.2)</p>
        <p class="hint" style="margin:0 0 10px">Debe quedar al menos uno. Los cambios se aplican al instante.</p>

        <div v-if="observadoresGuardados.length" style="margin-bottom:12px">
          <div v-for="(o, i) in observadoresGuardados" :key="o.id_usuario ?? i" class="wiz-registro-item">
            <div class="wiz-registro-txt">
              {{ o.nombre || o.usuario || ('#' + o.id_usuario) }}
              <span v-if="o.usuario" class="hint" style="display:inline;margin-left:6px">@{{ o.usuario }}</span>
            </div>
            <button v-if="!soloLectura" type="button" class="btn btn-ghost btn-sm" :disabled="guardando" @click="quitarObservadorGuardado(o)">Quitar</button>
          </div>
        </div>
        <p class="hint" v-else>Sin observadores — añada al menos uno.</p>

        <div class="wiz-field" v-if="!soloLectura">
          <input class="input" type="search" v-model="obsBusca"
            placeholder="Buscar observador por nombre o usuario…" :disabled="guardando" />
          <p class="hint" v-if="!obsBusca.trim()">
            Escriba el nombre para buscar entre los {{ observadoresFiltrados.length }} observadores registrados.
          </p>

          <div v-if="obsBusca.trim() && observadoresFiltrados.length" class="esc-lista" style="margin-top:8px">
            <div v-for="u in observadoresFiltrados" :key="u.id_usuario" class="wiz-registro-item">
              <div class="wiz-registro-txt">
                {{ u.nombre || u.usuario }}
                <span class="hint" style="display:inline;margin-left:6px">@{{ u.usuario }}</span>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" :disabled="guardando"
                @click="agregarObservador(u)">+ Agregar</button>
            </div>
          </div>
          <p class="hint" v-else-if="obsBusca.trim() && !observadoresFiltrados.length">Ningún observador coincide con «{{ obsBusca }}».</p>
        </div>
      </div>

      <div class="wizard-nav">
        <router-link to="/sinb/pronostico/estacionales" class="btn btn-ghost">Cancelar</router-link>
        <div class="wiz-nav-right">
          <p class="wiz-falta" v-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
          <p class="wiz-falta wiz-falta-ok" v-else-if="!soloLectura">✓ Listo para guardar</p>
          <p class="wiz-falta" v-else>Su rol sólo permite consultar este registro.</p>
          <button v-if="!soloLectura" type="button" class="btn btn-primary" :disabled="guardando || faltantes.length > 0" @click="guardar">
            {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useSinbAuthStore } from '../../stores/auth'
import {
  estacionales, crearEscenario, eliminarEscenario, agregarObservadores, quitarObservador
} from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError, extraerLista } from '../../api/env'
import { puedeEscribir } from '../../utils/roles'
import { generarIdOffline } from '../../../utils/offlineId'
import client from '../../api/client'
import SinbFotosIndicador from '../../components/fotos/SinbFotosIndicador.vue'

/* ═══ C3 — Detalle y edición del PRONÓSTICO DE LARGO PLAZO (spec 1.4.0).

   GET  /sinb/pronostico-largo/{id} → { codigo, fecha_emision, periodo_inicio/fin,
        estado, texto_observador, cadena_biocultural, contexto, pronosticos[],
        recomendaciones[], observadores[], tipo_registro }.

   PUT  /sinb/pronostico-largo/{id}  (PronosticoLargoUpdate) — escalares siempre;
        `pronosticos[]` SÓLO si se añadió/quitó un bloque («si se envía, reemplaza
        todos los bloques hijos»). Al reenviarlo se conservan los `id_item_off` y
        `id_escenario_off` existentes (verificado contra la API el 04/10/2026).

   Escenarios de un bloque YA guardado → endpoints anidados:
         POST   /{id}/item/{id_item}/escenario?id_escenario=&confianza=
        DELETE /{id}/item/{id_item}/escenario/{id_escenario}

   Observadores → POST /sinb/pronostico/{id}/observadores y
                  DELETE /sinb/pronostico/{id}/observador/{id_usuario}?tipo_pronostico=

   Los identificadores `*_off` (id_item_off, id_escenario_off, id_observador_off)
   vienen de la API al cargar; los que se crean aquí usan `generarIdOffline()`. ═══ */

const ESTADOS = ['EMITIDO', 'EN_REVISION', 'ACEPTADO', 'RECHAZADO']

const router = useRouter()
const route = useRoute()
const auth = useSinbAuthStore()

const esEdicion = computed(() => !!route.params.id)
const idActual = computed(() => String(route.params.id ?? ''))

/** id_usuario_subio del registro (lo trae el GET /{id}) — sólo el creador edita. */
const creadorId = ref<number | null>(null)

const miId = computed(() => {
  const id = (auth.user as any)?.userId
  return id == null || id === '' ? null : Number(id)
})

/** Sólo lectura: sin permiso de escritura por rol, o (en edición) si no soy
 *  el creador del pronóstico (id_usuario_subio). Si la API no devolviera el
 *  creador se permite editar (defensivo). */
const soloLectura = computed(() => {
  if (!puedeEscribir(auth.idRol)) return true
  if (!esEdicion.value) return false
  if (creadorId.value == null) return false
  return creadorId.value !== miId.value
})

const motivoSoloLectura = computed(() =>
  !puedeEscribir(auth.idRol)
    ? 'Su rol no tiene permiso de edición.'
    : 'Sólo el usuario que creó este pronóstico puede editarlo.'
)

const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const ok = ref('')
const codigo = ref('')
const categorias = ref<any[]>([])
const usuarios = ref<any[]>([])

const form = reactive({
  fecha_emision: '',
  periodo_inicio: '',
  periodo_fin: '',
  estado: 'EMITIDO',
  texto_observador: '',
  notas_contexto: ''
})

const cadena = reactive({
  principal: '',
  grupo: '',
  indicador: '',
  caracteristica: '',
  comportamiento: '',
  idInd: ''
})
const contextoBase = reactive<{ latitud: any; longitud: any; altitud: any }>({ latitud: null, longitud: null, altitud: null })

interface BloqueRow {
  id?: string
  id_item_off: string
  nuevo: boolean
  id_categoria: string
  escenariosCat: any[]
  cargandoEsc: boolean
  escenarios: any[]
  pend: { id_escenario: string; confianza: string }
}

const bloques = ref<BloqueRow[]>([])
/** true si se añadió/quitó un bloque o cambió su categoría → hay que enviar `pronosticos[]`. */
const estructuraCambiada = ref(false)

const observadoresGuardados = ref<any[]>([])
const recomendaciones = ref<any[]>([])
/** Búsqueda de observadores (rol Observador = 13) — mismo criterio que el modal. */
const obsBusca = ref('')

/** Usuarios con rol Observador (13); si la lista no trae roles se muestran todos. */
const observadoresCatalogo = computed(() => {
  const us = usuarios.value as any[]
  const obs = us.filter((u) => Number(u?.id_rol) === 13)
  return obs.length ? obs : us
})

const observadoresFiltrados = computed(() => {
  const q = obsBusca.value.trim().toLowerCase()
  return observadoresCatalogo.value.filter((u) =>
    !observadoresGuardados.value.some((o) => Number(o.id_usuario) === Number(u.id_usuario)) &&
    (!q ||
      String(u.nombre ?? '').toLowerCase().includes(q) ||
      String(u.usuario ?? '').toLowerCase().includes(q) ||
      String(u.celular ?? '').includes(q) ||
      String(u.carnet ?? '').toLowerCase().includes(q))
  )
})

const faltantes = computed(() => {
  const f: string[] = []
  if (!form.fecha_emision) f.push('Fecha de emisión')
  if (!form.periodo_inicio) f.push('Periodo inicio')
  if (!form.periodo_fin) f.push('Periodo fin')
  if (form.periodo_inicio && form.periodo_fin && form.periodo_fin < form.periodo_inicio) f.push('El fin debe ser ≥ al inicio')
  bloques.value.forEach((b, i) => { if (!b.id_categoria) f.push(`Pronóstico ${i + 1} sin categoría`) })
  return f
})

const mesesTexto = computed(() => {
  if (!form.periodo_inicio || !form.periodo_fin || form.periodo_fin < form.periodo_inicio) return ''
  const d = Math.round((new Date(form.periodo_fin).getTime() - new Date(form.periodo_inicio).getTime()) / 86400000)
  if (d < 31) return `${d} días — eso es territorio del pronóstico de corto plazo`
  const m = d / 30
  return `Periodo de ${m < 2 ? m.toFixed(1) : Math.round(m)} meses (${d} días)`
})

function etiquetaEstado(e: string) {
  return { EMITIDO: 'Emitido', EN_REVISION: 'En revisión', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado' }[e] || e
}

function nombreEsc(b: BloqueRow, id: string) {
  if (!id) return '—'
  return b.escenariosCat.find((s) => s.id === id)?.nombre ?? id
}

function nuevoBloque(idCategoria = ''): BloqueRow {
  return {
    id_item_off: generarIdOffline(),
    nuevo: true,
    id_categoria: idCategoria,
    escenariosCat: [],
    cargandoEsc: false,
    escenarios: [],
    pend: { id_escenario: '', confianza: '' }
  }
}

/* ═══ Carga ═══ */

async function cargarEscenarios(b: BloqueRow) {
  if (!b.id_categoria) { b.escenariosCat = []; return }
  b.cargandoEsc = true
  try { b.escenariosCat = await listarCatalogo('/sinb/escenario', { id_categoria: b.id_categoria }) }
  catch { b.escenariosCat = [] }
  finally { b.cargandoEsc = false }
}

function onCategoria(b: BloqueRow) {
  b.escenarios = []
  b.pend = { id_escenario: '', confianza: '' }
  if (b.id_categoria && !b.nuevo) estructuraCambiada.value = true
  cargarEscenarios(b)
}

async function cargarDetalle(id: string) {
  const d: any = await estacionales.obtener(id)
  const obj = d?.pronostico ?? d?.estacional ?? d ?? {}
  creadorId.value = obj.id_usuario_subio == null || obj.id_usuario_subio === '' ? null : Number(obj.id_usuario_subio)

  codigo.value = String(obj.codigo ?? '')
  form.fecha_emision = String(obj.fecha_emision ?? '').slice(0, 10)
  form.periodo_inicio = String(obj.periodo_inicio ?? '').slice(0, 10)
  form.periodo_fin = String(obj.periodo_fin ?? '').slice(0, 10)
  form.estado = obj.estado ?? 'EMITIDO'
  form.texto_observador = obj.texto_observador ?? ''

  const ctx = obj.contexto ?? {}
  contextoBase.latitud = ctx.latitud ?? null
  contextoBase.longitud = ctx.longitud ?? null
  contextoBase.altitud = ctx.altitud ?? null
  form.notas_contexto = ctx.notas ?? ''

  const c = obj.cadena_biocultural ?? {}
  cadena.grupo = c.grupo ?? ''
  cadena.indicador = c.indicador ?? ''
  cadena.caracteristica = c.caracteristica ?? ''
  cadena.comportamiento = c.comportamiento ?? ''
  cadena.idInd = c.id_indicador_natural ?? ''
  cadena.principal = [c.grupo, c.indicador].filter(Boolean).join(' · ')

  const items = Array.isArray(obj.pronosticos) ? obj.pronosticos : []
  bloques.value = items.map((p: any) => ({
    id: p.id ? String(p.id) : undefined,
    id_item_off: p.id_item_off ?? generarIdOffline(),
    nuevo: false,
    id_categoria: p.id_categoria ?? '',
    escenariosCat: [],
    cargandoEsc: false,
    escenarios: (Array.isArray(p.escenarios) ? p.escenarios : []).map((s: any) => ({
      id: s.id,
      id_escenario_off: s.id_escenario_off,
      id_escenario: s.id_escenario,
      confianza: s.confianza ?? ''
    })),
    pend: { id_escenario: '', confianza: '' }
  }))
  if (!bloques.value.length) bloques.value = [nuevoBloque()]

  observadoresGuardados.value = Array.isArray(obj.observadores) ? obj.observadores : []
  recomendaciones.value = Array.isArray(obj.recomendaciones) ? obj.recomendaciones : []

  await Promise.all(bloques.value.map((b) => cargarEscenarios(b)))
}

/* ═══ Bloques ═══ */

function agregarBloque() {
  bloques.value.push(nuevoBloque())
  estructuraCambiada.value = true
}

function quitarBloque(i: number) {
  bloques.value.splice(i, 1)
  estructuraCambiada.value = true
  if (!bloques.value.length) bloques.value = [nuevoBloque()]
}

/** Escenario: en un bloque ya guardado se aplica YA; en un bloque nuevo, al guardar. */
async function agregarEscenario(b: BloqueRow) {
  if (!b.pend.id_escenario) return
  if (b.escenarios.some((s) => s.id_escenario === b.pend.id_escenario)) return
  const conf = b.pend.confianza
  const fila = {
    id: undefined as string | undefined,
    id_escenario_off: generarIdOffline(),
    id_escenario: b.pend.id_escenario,
    confianza: conf
  }
  if (!b.nuevo && b.id && esEdicion.value) {
    try {
      await crearEscenario(idActual.value, b.id, fila.id_escenario, conf || null)
    } catch (e) { error.value = mensajeError(e); return }
  }
  b.escenarios.push(fila)
  b.pend = { id_escenario: '', confianza: '' }
}

async function quitarEscenario(b: BloqueRow, i: number) {
  const s = b.escenarios[i]
  if (!b.nuevo && b.id && esEdicion.value) {
    try {
      await eliminarEscenario(idActual.value, b.id, s.id_escenario)
    } catch (e) { error.value = mensajeError(e); return }
  }
  b.escenarios.splice(i, 1)
}

/* ═══ Observadores (aplicación inmediata) ═══ */

async function agregarObservador(u: any) {
  if (!u) return
  const id = Number(u.id_usuario)
  if (observadoresGuardados.value.some((o) => Number(o.id_usuario) === id)) return
  guardando.value = true
  error.value = ''
  try {
    await agregarObservadores(idActual.value, 'estacional', [id])
    observadoresGuardados.value.push({ id_usuario: id, nombre: u.nombre, usuario: u.usuario })
    obsBusca.value = ''
    ok.value = 'Observador agregado ✓'
    setTimeout(() => (ok.value = ''), 2500)
  } catch (e) { error.value = mensajeError(e) } finally { guardando.value = false }
}

async function quitarObservadorGuardado(o: any) {
  if (observadoresGuardados.value.length <= 1) {
    error.value = 'El pronóstico debe conservar al menos un observador.'
    return
  }
  try {
    await quitarObservador(idActual.value, o.id_usuario, 'estacional')
    observadoresGuardados.value = observadoresGuardados.value.filter((x) => x !== o)
    ok.value = 'Observador quitado ✓'
    setTimeout(() => (ok.value = ''), 2500)
  } catch (e) { error.value = mensajeError(e) }
}

/* ═══ Guardar ═══ */

async function guardar() {
  if (faltantes.value.length || soloLectura.value) return
  guardando.value = true
  error.value = ''
  try {
    const payload: any = {
      fecha_emision: form.fecha_emision,
      texto_observador: form.texto_observador.trim() || null,
      estado: form.estado,
      periodo: { inicio: form.periodo_inicio, fin: form.periodo_fin },
      contexto: {
        latitud: contextoBase.latitud,
        longitud: contextoBase.longitud,
        altitud: contextoBase.altitud,
        notas: form.notas_contexto.trim() || null
      }
    }
    if (estructuraCambiada.value) {
      payload.pronosticos = bloques.value.map((b, i) => ({
        id_item_off: b.id_item_off,
        id_categoria: b.id_categoria,
        orden: i,
        id_escenarios: b.escenarios.map((s) => ({
          ...(s.id_escenario_off ? { id_escenario_off: s.id_escenario_off } : {}),
          id_escenario: s.id_escenario,
          ...(s.confianza ? { confianza: s.confianza } : {})
        }))
      }))
    }
    const conBloques = estructuraCambiada.value
    await estacionales.actualizar(idActual.value, payload)
    if (conBloques) {
      /* El PUT reconstruyó los hijos: recarga para re-sincronizar los ids del
         servidor (b.id) y poder seguir agregando escenarios con los endpoints
         anidados sin perder cambios. */
      await cargarDetalle(idActual.value)
    }
    estructuraCambiada.value = false
    ok.value = 'Cambios guardados ✓'
    setTimeout(() => (ok.value = ''), 3000)
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}

function exportarPDF() { window.dispatchEvent(new CustomEvent('sinb-pdf-estacional', { detail: { id: idActual.value } })) }

onMounted(async () => {
  auth.asegurarCargado()
  if (!esEdicion.value) {
    router.replace('/sinb/pronostico/estacionales')
    return
  }
  cargando.value = true
  try {
    const rs = await Promise.allSettled([
      listarCatalogo('/sinb/categoria-pronostico'),
      (async () => {
        /* GET /usuarios/?id_rol=13 → sólo Observadores locales (spec 1.4.0). */
        const res = await client.get('/usuarios/', { params: { id_rol: 13, skip: 0, limit: 200 } })
        return extraerLista(res.data)
      })(),
      cargarDetalle(idActual.value)
    ])
    categorias.value = rs[0].status === 'fulfilled' ? rs[0].value : []
    usuarios.value = rs[1].status === 'fulfilled' ? (rs[1].value as any[]) : []
    if (rs[2].status === 'rejected') error.value = mensajeError(rs[2].reason)
  } finally {
    cargando.value = false
  }
})
</script>

<style scoped>
.wiz-solo-lectura {
  background: #FFFBEB;
  border: 1px solid #FDE68A;
  color: #92400E;
  border-radius: 10px;
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 16px;
}
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }
.wiz-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 26px 28px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04); }
.wiz-fields { display: flex; flex-direction: column; gap: 18px; max-width: 560px; }
.wiz-field label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.wiz-field .input { width: 100%; padding: 10px 12px; font-size: 14px; border-radius: 10px; }
.req { color: #dc2626; font-weight: 800; }
.hint-opt { font-size: 11.5px; color: var(--gray-400, #9ca3af); font-weight: 600; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }
.wiz-seccion { margin-top: 24px; border-top: 1px dashed var(--gray-200, #e5e7eb); padding-top: 16px; }
.wiz-registros-title { font-size: 12.5px; font-weight: 800; color: var(--gray-700, #374151); text-transform: uppercase; letter-spacing: .05em; margin: 0 0 8px; }
.wiz-registro-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; background: var(--gray-50, #f9fafb); border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 10px 14px; margin-bottom: 8px; font-size: 13.5px; }
.wizard-nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--gray-100, #f3f4f6); flex-wrap: wrap; }
.wiz-nav-right { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.wiz-falta { font-size: 12.5px; color: #b45309; margin: 0; }
.wiz-falta-ok { color: var(--sinb-accent, #15803d); font-weight: 600; }
.wiz-ok { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }

/* ── Regla de temporalidad explícita ── */
.regla-registro { margin: 0 0 16px; background: #F7FEE7; border: 1px solid #D9F99D; color: #365314; border-radius: 10px; padding: 10px 14px; font-size: 13.5px; line-height: 1.55; }
.regla-registro strong { color: #1A2E05; }

/* ── Cadena biocultural (solo lectura) ── */
.cadena-ro { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.cadena-fotos { margin-top: 10px; }
.cadena-nivel { border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; background: var(--gray-50, #f9fafb); padding: 10px 12px; }
.cadena-k { display: block; font-size: 11px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: var(--gray-400, #9ca3af); }
.cadena-v { display: block; margin-top: 3px; font-size: 13.5px; font-weight: 700; color: var(--gray-800, #1f2937); line-height: 1.4; }

/* ── Bloques de pronóstico ── */
.lar-bloque { border: 1px solid #D9F99D; border-radius: 12px; background: #F7FEE7; padding: 13px 14px 14px; margin-bottom: 12px; }
.lar-bloque-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.lar-bloque-titulo { font-size: 12.5px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase; color: #365314; display: inline-flex; align-items: center; }

.esc-agregar { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; }
.esc-agregar .input { min-width: 180px; flex: 2 1 220px; }
.esc-agregar input.input { flex: 1 1 110px; max-width: 140px; }
.esc-btn { padding: 9px 16px; border-radius: 10px; border: 1.5px solid #4D7C0F; background: #fff; color: #365314; font-size: 13.5px; font-weight: 800; cursor: pointer; }
.esc-btn:hover:not(:disabled) { background: #ECFDF5; }
.esc-btn:disabled { opacity: .45; cursor: not-allowed; }
.esc-lista { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.esc-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; background: #fff; font-size: 13.5px; }
.esc-item-txt { min-width: 0; }
.esc-quitar { border: 1px solid #FECACA; background: #fff; color: #B91C1C; border-radius: 8px; padding: 5px 11px; font-size: 12.5px; font-weight: 700; cursor: pointer; }
.esc-quitar:hover { background: #FEF2F2; }
</style>
