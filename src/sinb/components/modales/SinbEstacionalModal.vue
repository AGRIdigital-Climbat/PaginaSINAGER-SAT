<template>
  <SinbModalBase
    :visible="visible"
    titulo="Registrar pronóstico de largo plazo"
    subtitulo="Meses o temporadas"
    color="#4D7C0F"
    colorOsc="#365314"
    :faltantes="faltantes"
    :guardando="guardando"
    :error="error"
    submit-label="Crear pronóstico"
    @close="$emit('close')"
    @submit="guardar"
  >
    <p class="sm-regla" :style="{ background: '#F7FEE7', borderColor: '#D9F99D', color: '#365314' }">
      ⏱ <span><strong>Regla:</strong> el pronóstico de largo plazo cubre <strong>meses o temporadas</strong> — no horas ni días (eso es el aviso o el corto plazo).</span>
    </p>

    <!-- 1 · Texto del observador (primero, pedido del usuario) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">1</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Texto del observador <span class="sm-optl">opcional</span></h3>
        <p class="sm-bloque-sub">Lo que el observador dice literalmente, con sus palabras.</p>
        <div class="input-group">
          <textarea class="input" rows="3" v-model="form.texto_observador" :disabled="guardando"
            placeholder="Ej. Se declara periodo seco por persistencia de la zona de convergencia…"></textarea>
          <p class="sm-hint">Se guarda tal cual; no sustituye los bloques del paso 4.</p>
        </div>
        <div class="input-group" style="margin-top:10px">
          <label>Notas de contexto <span class="sm-optl">opcional</span></label>
          <textarea class="input" rows="2" v-model="form.notas_contexto" :disabled="guardando"
            placeholder="Ej. Observación hecha en el cantón X, a 3.800 msnm."></textarea>
        </div>
      </div>
    </div>

    <!-- 2 · Cadena biocultural (4 niveles obligatorios, en cascada) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">2</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Cadena biocultural — ¿qué se observó?</h3>
        <p class="sm-bloque-sub">Los cuatro niveles son obligatorios. Cada uno filtra el siguiente: grupo → indicador natural → característica → comportamiento.</p>
        <div class="sm-grid">
          <SinbSelectAlta recurso="grupo" etiqueta="Grupo" requerido v-model="form.id_grupo"
            :opciones="grupos" placeholder="— Seleccione el grupo —"
            :deshabilitado="guardando" :sin-vacio="true" @creado="grupos.push($event)">
            <p class="sm-hint">Primer nivel: aves, plantas, mamíferos, condiciones meteorológicas…</p>
          </SinbSelectAlta>

          <SinbSelectAlta recurso="indicador" etiqueta="Indicador natural" requerido
            v-model="form.id_indicador_natural" :opciones="indicadores"
            :placeholder="form.id_grupo ? '— Seleccione el indicador —' : 'Elija primero el grupo'"
            :deshabilitado="guardando || !form.id_grupo" :cargando="cargandoNivel.indicador"
            :extras="{ id_grupo: form.id_grupo }" @creado="indicadores.push($event)">
            <p class="sm-hint">{{ textoNivel('indicador') }}</p>
          </SinbSelectAlta>

          <SinbSelectAlta recurso="caracteristica" etiqueta="Característica" requerido
            v-model="form.id_caracteristica" :opciones="caracteristicas"
            :placeholder="form.id_indicador_natural ? '— Seleccione la característica —' : 'Elija primero el indicador'"
            :deshabilitado="guardando || !form.id_indicador_natural" :cargando="cargandoNivel.caracteristica"
            :extras="{ id_indicador_natural: form.id_indicador_natural }" @creado="caracteristicas.push($event)">
            <p class="sm-hint">{{ textoNivel('caracteristica') }}</p>
          </SinbSelectAlta>

          <SinbSelectAlta recurso="comportamiento" etiqueta="Comportamiento" requerido
            v-model="form.id_comportamiento" :opciones="comportamientos"
            :placeholder="form.id_caracteristica ? '— Seleccione el comportamiento —' : 'Elija primero la característica'"
            :deshabilitado="guardando || !form.id_caracteristica" :cargando="cargandoNivel.comportamiento"
            :extras="{ id_caracteristica: form.id_caracteristica }" @creado="comportamientos.push($event)">
            <p class="sm-hint">{{ textoNivel('comportamiento') }}</p>
          </SinbSelectAlta>
        </div>

        <p class="sm-hint" v-if="cadenaTexto"><strong>Observado:</strong> {{ cadenaTexto }}</p>
        <p class="sm-hint" v-else-if="!cargado">Cargando catálogos de la cadena…</p>
        <p class="sm-hint" v-else-if="!grupos.length">No hay grupos registrados — créelos aquí con «＋ Agregar grupo…» o en Configuración › Cadena biocultural.</p>
      </div>
    </div>

    <!-- 3 · Periodo -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">3</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Periodo cubierto</h3>
        <p class="sm-bloque-sub">Primer y último día de la temporada pronosticada (meses).</p>
        <div class="sm-grid">
          <div class="input-group">
            <label>Inicio <span class="sm-req">*</span></label>
            <input type="date" class="input" v-model="form.periodo_inicio" :disabled="guardando" />
            <p class="sm-hint">Ej. 15/11/2026 (inicio de temporada).</p>
          </div>
          <div class="input-group">
            <label>Fin <span class="sm-req">*</span></label>
            <input type="date" class="input" v-model="form.periodo_fin" :min="form.periodo_inicio || undefined" :disabled="guardando" />
          </div>
        </div>
        <p class="sm-hint" v-if="mesesTexto"><strong>{{ mesesTexto }}</strong> — el fin no puede ser anterior al inicio.</p>
      </div>
    </div>

    <!-- 4 · Bloques de pronóstico (categoría + escenarios) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">4</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Pronósticos por categoría</h3>
        <p class="sm-bloque-sub">Cada bloque es una categoría (LLUVIA, COSECHA, HELADA…) con sus escenarios y su probabilidad. Añada al menos uno.</p>

        <div v-for="(b, i) in bloques" :key="b.id_item_off" class="lar-bloque">
          <div class="lar-bloque-head">
            <span class="lar-bloque-titulo">Pronóstico {{ i + 1 }}</span>
            <button v-if="bloques.length > 1" type="button" class="esc-quitar" :disabled="guardando" @click="quitarBloque(i)">Quitar bloque</button>
          </div>

          <SinbCategoriaAlta :model-value="b.id_categoria" modo="select" color="#4D7C0F" colorOsc="#365314"
            suave="#F7FEE7" bordeSuave="#D9F99D" hint="Tipo de evento que se pronostica en este bloque."
            @update:modelValue="onCategoria(b, $event)" @error="error = $event" />

          <SinbSelectAlta recurso="escenario" etiqueta="Escenario" v-model="b.pend.id_escenario"
            :opciones="b.escenariosCat" :sin-vacio="true"
            :deshabilitado="guardando || !b.id_categoria" :cargando="b.cargandoEsc"
            :extras="{ id_categoria: b.id_categoria }"
            :placeholder="!b.id_categoria ? 'Elija la categoría' : (b.cargandoEsc ? 'Cargando…' : '— Seleccione el escenario —')"
            @creado="b.escenariosCat.push($event)" />

          <div class="esc-agregar">
            <input type="number" class="input" min="0" max="100" v-model.number="b.pend.probabilidad"
              placeholder="Probabilidad % — de 0 a 100" :disabled="guardando || !b.id_categoria" />
            <button type="button" class="esc-btn" :disabled="!b.pend.id_escenario || b.pend.probabilidad == null" @click="agregarEscenario(b)">+ Agregar</button>
          </div>

          <p class="sm-hint" v-if="!b.id_categoria">Elija primero la categoría: los escenarios del catálogo se filtran por ella.</p>
          <p class="sm-hint" v-else-if="b.cargandoEsc">Cargando escenarios de la categoría…</p>
          <p class="sm-hint" v-else-if="!b.escenariosCat.length">Esta categoría no tiene escenarios — créelos con «＋ Agregar escenario…» en el selector, o guárdelo sin ellos.</p>

          <div v-if="b.escenarios.length" class="esc-lista">
            <div v-for="(s, j) in b.escenarios" :key="s.id_escenario_off" class="esc-item">
              <div class="esc-item-txt"><strong>{{ nombreEsc(b, s.id_escenario) }}</strong> — {{ s.probabilidad }} %</div>
              <button type="button" class="esc-quitar" :disabled="guardando" @click="b.escenarios.splice(j, 1)">Quitar</button>
            </div>
          </div>
        </div>

        <button type="button" class="esc-btn lar-mas" :disabled="guardando" @click="agregarBloque">＋ Agregar otro pronóstico</button>
      </div>
    </div>

    <!-- 5 · Observadores (mínimo 1) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">5</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Observadores <span class="sm-req">*</span></h3>
        <p class="sm-bloque-sub">Debe ir al menos uno: quien observa (auto-registro) o alguien mencionado por el recolector.</p>
        <div class="input-group">
          <select class="input" v-model="observadoresSel" multiple size="5" :disabled="guardando">
            <option v-for="u in usuarios" :key="u.id_usuario" :value="u.id_usuario">{{ u.nombre }} ({{ u.usuario }})</option>
          </select>
          <p class="sm-hint">Mantenga presionado Ctrl/Cmd para elegir varios.
            {{ usuarios.length ? `${usuarios.length} usuarios disponibles.` : 'No se pudo cargar la lista de usuarios.' }}</p>
        </div>
        <div class="input-group" style="margin-top:10px">
          <label>Confianza inicial <span class="sm-optl">opcional</span></label>
          <select class="input" v-model="confianzaObs" :disabled="guardando || !observadoresSel.length">
            <option value="">— Sin confianza asignada —</option>
            <option value="ALTA">Alta — quien observa está muy seguro</option>
            <option value="MEDIA">Media — segura pero con dudas</option>
            <option value="BAJA">Baja — observación débil</option>
          </select>
          <p class="sm-hint">Se aplica a los observadores seleccionados.</p>
        </div>
        <div v-if="observadoresSel.length" class="esc-lista">
          <div v-for="id in observadoresSel" :key="id" class="esc-item">
            <div class="esc-item-txt">{{ nombreUsuario(id) }}</div>
          </div>
        </div>
      </div>
    </div>

  </SinbModalBase>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSinbAuthStore } from '../../stores/auth'
import { estacionales } from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError, extraerLista } from '../../api/env'
import client from '../../api/client'
import { generarIdOffline } from '../../../utils/offlineId'
import SinbModalBase from './SinbModalBase.vue'
import SinbCategoriaAlta from './SinbCategoriaAlta.vue'
import SinbSelectAlta from './SinbSelectAlta.vue'

/* ═══ Modal de registro de PRONÓSTICO DE LARGO PLAZO (la ruta
   /sinb/pronostico/estacionales/nuevo fue eliminada).

   POST /sinb/pronostico-largo — spec 1.4.0, cuerpo PronosticoLargoCreate:
     { fecha_emision, texto_observador?, id_municipio?, id_pe_off,
       cadena_biocultural: { id_grupo, id_indicador_natural, id_caracteristica, id_comportamiento },
       periodo: { inicio, fin },
       contexto?: { notas, ... },
       pronosticos: [ { id_item_off, id_categoria, orden, id_escenarios: [ { id_escenario_off, id_escenario, probabilidad } ] } ],
       observadores: [ { id_observador_off, id_usuario, confianza? } ]   ← mínimo 1

   Los 4 identificadores *_off son UUID v4 generados CON `generarIdOffline()`
   (src/utils/offlineId.ts), una sola vez por fila y reutilizados en reintentos:
   id_pe_off (al montar), id_item_off (al añadir el bloque),
   id_escenario_off (al añadir el escenario), id_observador_off (al marcar
   el observador). El `codigo` (PE-…) lo genera el servidor. ═══ */

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()

const router = useRouter()
const auth = useSinbAuthStore()

/** ID offline del pronóstico: una sola generación por instancia del modal. */
const idPeOff = generarIdOffline()

const guardando = ref(false)
const error = ref('')
const cargado = ref(false)

/* ── Catálogos de la cadena biocultural (cascada) ── */
const grupos = ref<any[]>([])
const indicadores = ref<any[]>([])
const caracteristicas = ref<any[]>([])
const comportamientos = ref<any[]>([])
const usuarios = ref<any[]>([])
const cargandoNivel = reactive({ indicador: false, caracteristica: false, comportamiento: false })
const errorNivel = reactive({ indicador: '', caracteristica: '', comportamiento: '' })

/** Escenario pendiente de un bloque (selector + probabilidad). */
interface PendEsc { id_escenario: string; probabilidad: number | null }
/** Escenario ya agregado al bloque. */
interface EscRow { id_escenario_off: string; id_escenario: string; probabilidad: number }
/** Un bloque de pronóstico = una categoría con sus escenarios. */
interface BloqueRow {
  id_item_off: string
  id_categoria: string
  escenariosCat: any[]
  cargandoEsc: boolean
  escenarios: EscRow[]
  pend: PendEsc
}

function nuevoBloque(): BloqueRow {
  return {
    id_item_off: generarIdOffline(),
    id_categoria: '',
    escenariosCat: [],
    cargandoEsc: false,
    escenarios: [],
    pend: { id_escenario: '', probabilidad: null }
  }
}

const form = reactive({
  id_grupo: '',
  id_indicador_natural: '',
  id_caracteristica: '',
  id_comportamiento: '',
  periodo_inicio: '',
  periodo_fin: '',
  texto_observador: '',
  notas_contexto: ''
})

const bloques = ref<BloqueRow[]>([nuevoBloque()])
const observadoresSel = ref<number[]>([])
const confianzaObs = ref('')
/** id_usuario → id_observador_off (estable entre reintentos y cambios de selección). */
const offObservador = new Map<number, string>()

/** Fecha local en YYYY-MM-DD (sin el desfase horario de toISOString). */
function hoy() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const faltantes = computed(() => {
  const f: string[] = []
  if (!form.id_grupo) f.push('Grupo')
  if (!form.id_indicador_natural) f.push('Indicador natural')
  if (!form.id_caracteristica) f.push('Característica')
  if (!form.id_comportamiento) f.push('Comportamiento')
  if (!form.periodo_inicio) f.push('Periodo inicio')
  if (!form.periodo_fin) f.push('Periodo fin')
  if (form.periodo_inicio && form.periodo_fin && form.periodo_fin < form.periodo_inicio) f.push('El fin debe ser ≥ al inicio')
  bloques.value.forEach((b, i) => { if (!b.id_categoria) f.push(`Pronóstico ${i + 1} sin categoría`) })
  if (!observadoresSel.value.length) f.push('Observadores (mínimo 1)')
  return f
})

/** Duración del periodo — recuerda que el largo plazo es de meses/temporadas. */
const mesesTexto = computed(() => {
  if (!form.periodo_inicio || !form.periodo_fin || form.periodo_fin < form.periodo_inicio) return ''
  const d = Math.round((new Date(form.periodo_fin).getTime() - new Date(form.periodo_inicio).getTime()) / 86400000)
  if (d < 31) return `${d} días — eso es territorio del pronóstico de corto plazo`
  const m = d / 30
  return `Periodo de ${m < 2 ? m.toFixed(1) : Math.round(m)} meses (${d} días)`
})

/** Resumen de la cadena elegida. */
const cadenaTexto = computed(() => {
  const nombre = (lista: any[], id: string, campo: string) =>
    id ? (lista.find((x: any) => x.id === id)?.[campo] ?? '') : ''
  const ind = form.id_indicador_natural
    ? indicadores.value.find((x: any) => x.id === form.id_indicador_natural)
    : undefined
  const partes = [
    nombre(grupos.value, form.id_grupo, 'nombre'),
    ind ? (ind.nombre_comun || ind.nombre_cientifico || '') : '',
    nombre(caracteristicas.value, form.id_caracteristica, 'caracteristica'),
    nombre(comportamientos.value, form.id_comportamiento, 'comportamiento')
  ].filter(Boolean)
  return partes.join(' → ')
})

function textoNivel(nivel: 'indicador' | 'caracteristica' | 'comportamiento') {
  if (errorNivel[nivel]) return '⚠ ' + errorNivel[nivel]
  const vacio: Record<string, string> = {
    indicador: 'Indicadores del grupo seleccionado.',
    caracteristica: 'Características observables de ese indicador.',
    comportamiento: 'Qué hace o cómo se comporta el indicador.'
  }
  return vacio[nivel]
}

function nombreEsc(b: BloqueRow, id: string) {
  if (!id) return '—'
  return b.escenariosCat.find((s) => s.id === id)?.nombre ?? id
}

function nombreUsuario(id: number) {
  const u = usuarios.value.find((x) => Number(x.id_usuario) === Number(id))
  return u ? `${u.nombre} (${u.usuario})` : `#${id}`
}

/* ═══ Cascada de la cadena biocultural ═══ */

async function alCambiarGrupo() {
  form.id_indicador_natural = ''
  form.id_caracteristica = ''
  form.id_comportamiento = ''
  indicadores.value = []
  caracteristicas.value = []
  comportamientos.value = []
  if (!form.id_grupo) return
  cargandoNivel.indicador = true
  errorNivel.indicador = ''
  try {
    indicadores.value = await listarCatalogo('/sinb/indicador-natural', { id_grupo: form.id_grupo })
  } catch (e) { errorNivel.indicador = mensajeError(e) }
  finally { cargandoNivel.indicador = false }
}

async function alCambiarIndicador() {
  form.id_caracteristica = ''
  form.id_comportamiento = ''
  caracteristicas.value = []
  comportamientos.value = []
  if (!form.id_indicador_natural) return
  cargandoNivel.caracteristica = true
  errorNivel.caracteristica = ''
  try {
    caracteristicas.value = await listarCatalogo('/sinb/caracteristica', { id_indicador_natural: form.id_indicador_natural })
  } catch (e) { errorNivel.caracteristica = mensajeError(e) }
  finally { cargandoNivel.caracteristica = false }
}

async function alCambiarCaracteristica() {
  form.id_comportamiento = ''
  comportamientos.value = []
  if (!form.id_caracteristica) return
  cargandoNivel.comportamiento = true
  errorNivel.comportamiento = ''
  try {
    comportamientos.value = await listarCatalogo('/sinb/comportamiento', { id_caracteristica: form.id_caracteristica })
  } catch (e) { errorNivel.comportamiento = mensajeError(e) }
  finally { cargandoNivel.comportamiento = false }
}

/* La cascada se dispara con `watch` y no con `@change` del <select>: así
   también corre cuando un nivel se elige desde «＋ Agregar …» (el componente
   emite el id nuevo por programática y el navegador no dispara `change`). */
watch(() => form.id_grupo, () => { void alCambiarGrupo() })
watch(() => form.id_indicador_natural, () => { void alCambiarIndicador() })
watch(() => form.id_caracteristica, () => { void alCambiarCaracteristica() })

/* ═══ Bloques de pronóstico ═══ */

function agregarBloque() { bloques.value.push(nuevoBloque()) }

function quitarBloque(i: number) { bloques.value.splice(i, 1) }

/** Cambio de categoría de un bloque: recarga sus escenarios y limpia los elegidos. */
function onCategoria(b: BloqueRow, valor: any) {
  b.id_categoria = String(valor ?? '')
  b.escenarios = []
  b.escenariosCat = []
  b.pend = { id_escenario: '', probabilidad: null }
  if (!b.id_categoria) return
  b.cargandoEsc = true
  listarCatalogo('/sinb/escenario', { id_categoria: b.id_categoria })
    .then((l) => { if (b.id_categoria) b.escenariosCat = l })
    .catch((e) => { error.value = mensajeError(e) })
    .finally(() => { b.cargandoEsc = false })
}

function agregarEscenario(b: BloqueRow) {
  if (!b.pend.id_escenario || b.pend.probabilidad == null) return
  const p = Number(b.pend.probabilidad)
  if (!(p >= 0 && p <= 100)) return
  if (b.escenarios.some((s) => s.id_escenario === b.pend.id_escenario)) return
  b.escenarios.push({
    id_escenario_off: generarIdOffline(),
    id_escenario: b.pend.id_escenario,
    probabilidad: p
  })
  b.pend = { id_escenario: '', probabilidad: null }
}

/* ═══ Carga inicial ═══ */

async function cargar() {
  if (cargado.value) return
  error.value = ''
  try {
    const rs = await Promise.allSettled([
      listarCatalogo('/sinb/grupo'),
      (async () => {
        const res = await client.get('/usuarios/', { params: { skip: 0, limit: 100 } })
        return extraerLista(res.data)
      })()
    ])
    grupos.value = rs[0].status === 'fulfilled' ? rs[0].value : []
    usuarios.value = rs[1].status === 'fulfilled' ? (rs[1].value as any[]) : []
    cargado.value = true
    if (rs[0].status === 'rejected') error.value = mensajeError(rs[0].reason)
  } catch (e) { error.value = mensajeError(e) }
}

/* ═══ Guardar: un solo POST con los 4 *_off ═══ */

async function guardar() {
  if (faltantes.value.length) return
  guardando.value = true
  error.value = ''
  try {
    const body: any = {
      fecha_emision: hoy(),
      id_pe_off: idPeOff,
      texto_observador: form.texto_observador.trim() || null,
      cadena_biocultural: {
        id_grupo: form.id_grupo,
        id_indicador_natural: form.id_indicador_natural,
        id_caracteristica: form.id_caracteristica,
        id_comportamiento: form.id_comportamiento
      },
      periodo: { inicio: form.periodo_inicio, fin: form.periodo_fin },
      pronosticos: bloques.value.map((b, i) => ({
        id_item_off: b.id_item_off,
        id_categoria: b.id_categoria,
        orden: i,
        id_escenarios: b.escenarios.map((s) => ({
          id_escenario_off: s.id_escenario_off,
          id_escenario: s.id_escenario,
          probabilidad: s.probabilidad
        }))
      })),
      observadores: observadoresSel.value.map((id) => {
        let off = offObservador.get(Number(id))
        if (!off) { off = generarIdOffline(); offObservador.set(Number(id), off) }
        const fila: any = { id_observador_off: off, id_usuario: Number(id) }
        if (confianzaObs.value) fila.confianza = confianzaObs.value
        return fila
      })
    }
    if (auth.idMunicipio) body.id_municipio = Number(auth.idMunicipio)
    if (form.notas_contexto.trim()) body.contexto = { notas: form.notas_contexto.trim() }

    await estacionales.crear(body)
    emit('close')
    router.push('/sinb/pronostico/estacionales')
  } catch (e) { error.value = mensajeError(e) } finally { guardando.value = false }
}

watch(() => props.visible, (v) => { if (v) cargar() }, { immediate: true })
onMounted(() => { if (props.visible) cargar() })
</script>

<style scoped>
.lar-bloque {
  border: 1px solid #D9F99D;
  border-radius: 12px;
  background: #F7FEE7;
  padding: 13px 14px 14px;
  margin-bottom: 12px;
}
.lar-bloque-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.lar-bloque-titulo {
  font-size: 12.5px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase;
  color: #365314;
}
.lar-mas {
  width: 100%; justify-content: center; display: flex; align-items: center;
  border-style: dashed; background: #fff;
}
.sm-optl { font-size: 11.5px; color: var(--gray-400, #9CA3AF); font-weight: 600; text-transform: none; }

.esc-agregar { display: flex; gap: 8px; flex-wrap: wrap; }
.esc-agregar input { flex: 1 1 220px; }
.esc-btn {
  flex: 0 0 auto;
  padding: 9px 16px;
  border-radius: 10px;
  border: 1.5px solid #4D7C0F;
  background: #fff;
  color: #365314;
  font-size: 13.5px;
  font-weight: 800;
  cursor: pointer;
}
.esc-btn:hover:not(:disabled) { background: #F7FEE7; }
.esc-btn:disabled { opacity: .45; cursor: not-allowed; }
.esc-lista { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.esc-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid var(--gray-200, #E5E7EB);
  border-radius: 10px;
  background: var(--gray-50, #F9FAFB);
  font-size: 13.5px;
}
.esc-item-txt { min-width: 0; }
.esc-quitar {
  border: 1px solid #FECACA;
  background: #fff;
  color: #B91C1C;
  border-radius: 8px;
  padding: 5px 11px;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}
.esc-quitar:hover:not(:disabled) { background: #FEF2F2; }
.esc-quitar:disabled { opacity: .5; cursor: not-allowed; }
</style>
