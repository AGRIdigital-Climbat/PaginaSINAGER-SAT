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

    <!-- 1 · Ubicación (id_municipio y codigo_comunidad son OBLIGATORIOS) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">1</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Ubicación</h3>
        <p class="sm-bloque-sub">Departamento → provincia → municipio → comunidad. El envío lleva <strong>sólo municipio y código INE de comunidad</strong>.</p>
        <div class="sm-grid">
          <div class="input-group">
            <label>Departamento</label>
            <select class="input" v-model="form.id_departamento" @change="cambiarDepartamento" :disabled="fijoDepartamento || guardando">
              <option value="">Seleccione…</option>
              <option v-for="d in cat.departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </div>
          <div class="input-group">
            <label>Provincia</label>
            <select class="input" v-model="form.id_provincia" @change="cambiarProvincia" :disabled="!form.id_departamento || fijoProvincia || guardando">
              <option value="">Seleccione…</option>
              <option v-for="p in cat.provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </div>
          <div class="input-group">
            <label>Municipio <span class="sm-req">*</span></label>
            <select class="input" v-model="form.id_municipio" @change="cambiarMunicipio" :disabled="!form.id_provincia || fijoMunicipio || guardando">
              <option value="">Seleccione…</option>
              <option v-for="m in cat.municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
            </select>
          </div>
          <div class="input-group">
            <label>Comunidad <span class="sm-req">*</span></label>
            <select class="input" v-model="form.codigo_comunidad" :disabled="!form.id_municipio || guardando">
              <option value="">Seleccione…</option>
              <option v-for="c in cat.comunidades" :key="c.codigo_ine ?? c.id" :value="String(c.codigo_ine ?? c.id)">
                {{ c.nombre }}<template v-if="c.codigo_ine"> ({{ c.codigo_ine }})</template>
              </option>
            </select>
            <p class="sm-hint" v-if="form.id_municipio && !cat.comunidades.length">Sin comunidades registradas en este municipio.</p>
          </div>
        </div>
        <p class="sm-hint" v-if="nombreMunicipio">Municipio seleccionado: <strong>{{ nombreMunicipio }}</strong>.</p>
      </div>
    </div>

    <!-- 2 · Texto del observador -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">2</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Texto del observador <span class="sm-optl">opcional</span></h3>
        <p class="sm-bloque-sub">Lo que el observador dice literalmente, con sus palabras.</p>
        <div class="input-group">
          <textarea class="input" rows="3" v-model="form.texto_observador" :disabled="guardando"
            placeholder="Ej. Se declara periodo seco por persistencia de la zona de convergencia…"></textarea>
          <p class="sm-hint">Se guarda tal cual; no sustituye los bloques del paso 5.</p>
        </div>
        <div class="input-group" style="margin-top:10px">
          <label>Notas de contexto <span class="sm-optl">opcional</span></label>
          <textarea class="input" rows="2" v-model="form.notas_contexto" :disabled="guardando"
            placeholder="Ej. Observación hecha en el cantón X, a 3.800 msnm."></textarea>
        </div>
      </div>
    </div>

    <!-- 3 · Cadena biocultural (4 niveles obligatorios, en cascada) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">3</div>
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

        <!-- Fotos del indicador elegido (aparecen al seleccionarlo) -->
        <SinbFotosIndicador
          v-if="form.id_indicador_natural"
          class="sm-fotos"
          :id="form.id_indicador_natural"
          modo="tira"
          :max="8"
          :alto="54"
          titulo="Fotos del indicador seleccionado"
        />

        <p class="sm-hint" v-if="cadenaTexto"><strong>Observado:</strong> {{ cadenaTexto }}</p>
        <p class="sm-hint" v-else-if="!cargado">Cargando catálogos de la cadena…</p>
        <p class="sm-hint" v-else-if="!grupos.length">No hay grupos registrados — créelos aquí con «＋ Agregar grupo…» o en Configuración › Cadena biocultural.</p>
      </div>
    </div>

    <!-- 4 · Periodo -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">4</div>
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

    <!-- 5 · Bloques de pronóstico (categoría + escenarios) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">5</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Pronósticos por categoría</h3>
        <p class="sm-bloque-sub">Cada bloque es una categoría (LLUVIA, COSECHA, HELADA…) con sus escenarios y su confianza (ALTA · MEDIA · BAJA). Añada al menos uno.</p>

        <div v-for="(b, i) in bloques" :key="b.id_item_off" class="lar-bloque">
          <div class="lar-bloque-head">
            <span class="lar-bloque-pill">Pronóstico {{ i + 1 }}</span>
            <span v-if="nombreCat(b.id_categoria)" class="lar-bloque-cat">{{ nombreCat(b.id_categoria) }}</span>
            <span v-else class="lar-bloque-cat lar-bloque-cat--pend">Sin categoría</span>
            <span class="lar-bloque-n" :class="{ ok: b.escenarios.length }">
              {{ b.escenarios.length }} escenario{{ b.escenarios.length === 1 ? '' : 's' }}
            </span>
            <button v-if="bloques.length > 1" type="button" class="esc-quitar" :disabled="guardando" @click="quitarBloque(i)">Quitar</button>
          </div>

          <SinbCategoriaAlta :model-value="b.id_categoria" modo="select" color="#4D7C0F" colorOsc="#365314"
            suave="#FFFFFF" bordeSuave="#D9F99D" hint="Evento que se pronostica en este bloque (ej. LLUVIA, COSECHA, HELADA)."
            @update:modelValue="onCategoria(b, $event)" @error="error = $event" />

          <div class="esc-fila">
            <div class="esc-campo esc-campo--esc">
              <SinbSelectAlta recurso="escenario" etiqueta="Escenario" v-model="b.pend.id_escenario"
                :opciones="b.escenariosCat" :sin-vacio="true"
                :deshabilitado="guardando || !b.id_categoria" :cargando="b.cargandoEsc"
                :extras="{ id_categoria: b.id_categoria }"
                :placeholder="!b.id_categoria ? 'Elija la categoría' : (b.cargandoEsc ? 'Cargando…' : '— Seleccione el escenario —')"
                @creado="b.escenariosCat.push($event)" />
            </div>

            <div class="esc-campo esc-campo--conf">
              <span class="esc-etiqueta">Confianza <span class="sm-optl">opcional</span></span>
              <div class="conf-chips">
                <button v-for="c in CONFIANZAS" :key="c" type="button" class="conf-chip"
                  :class="[`conf-${c.toLowerCase()}`, { on: b.pend.confianza === c }]"
                  :disabled="guardando" @click="b.pend.confianza = b.pend.confianza === c ? '' : c">{{ c }}</button>
              </div>
            </div>

            <div class="esc-campo esc-campo--btn">
              <span class="esc-etiqueta">&nbsp;</span>
              <button type="button" class="esc-btn esc-btn--add" :disabled="!b.pend.id_escenario" @click="agregarEscenario(b)">+ Agregar</button>
            </div>
          </div>

          <p class="sm-hint" v-if="!b.id_categoria">Elija primero la categoría: los escenarios del catálogo se filtran por ella.</p>
          <p class="sm-hint" v-else-if="b.cargandoEsc">Cargando escenarios de la categoría…</p>
          <p class="sm-hint" v-else-if="!b.escenariosCat.length">Esta categoría no tiene escenarios — créelos con «＋ Agregar escenario…» en el selector, o guárdelo sin ellos.</p>

          <div v-if="b.escenarios.length" class="esc-lista">
            <div v-for="(s, j) in b.escenarios" :key="s.id_escenario_off" class="esc-item">
              <span class="esc-item-num">{{ j + 1 }}</span>
              <span class="esc-item-txt">{{ nombreEsc(b, s.id_escenario) }}</span>
              <span v-if="s.confianza" class="conf-badge" :class="`conf-${s.confianza.toLowerCase()}`">{{ s.confianza }}</span>
              <span v-else class="conf-badge conf-sin">Sin confianza</span>
              <button type="button" class="esc-quitar" :disabled="guardando" @click="b.escenarios.splice(j, 1)">Quitar</button>
            </div>
          </div>
        </div>

        <button type="button" class="esc-btn lar-mas" :disabled="guardando" @click="agregarBloque">＋ Agregar otro pronóstico</button>
      </div>
    </div>

    <!-- 6 · Recomendaciones (texto libre, opcional — RecomendacionLargoCreate) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">6</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Recomendaciones <span class="sm-optl">opcional</span></h3>
        <p class="sm-bloque-sub">Texto libre: lo que el productor recomienda hacer (época, lugar, variedad…). Añada una o varias.</p>

        <div class="esc-agregar">
          <input
            type="text"
            class="input"
            v-model="recPend"
            :disabled="guardando"
            placeholder="Ej. Sembrar después de las primeras lluvias…"
            @keyup.enter="agregarRecomendacion"
          />
          <button type="button" class="esc-btn" :disabled="guardando || !recPend.trim()" @click="agregarRecomendacion">+ Agregar</button>
        </div>

        <div v-if="recs.length" class="esc-lista">
          <div v-for="(r, i) in recs" :key="r.id_recomendacion_off" class="esc-item">
            <div class="esc-item-txt"><strong>{{ i + 1 }}.</strong> {{ r.nombre }}</div>
            <button type="button" class="esc-quitar" :disabled="guardando" @click="recs.splice(i, 1)">Quitar</button>
          </div>
        </div>

        <p class="sm-hint" v-if="!recs.length">
          Sin recomendaciones — el campo es opcional: si no se envía, el servidor no crea filas.
        </p>
        <p class="sm-hint" v-else>
          Se enviará como <strong>recomendaciones[]</strong> = <code>{ id_recomendacion_off, nombre }</code>
          (spec 1.4.0: texto libre; el id del servidor se fija solo si no viene).
        </p>
      </div>
    </div>

    <!-- 7 · Observadores (mínimo 1) -->
    <div class="sm-bloque">
      <div class="sm-bloque-num" :style="{ background: '#F7FEE7', color: '#4D7C0F' }">7</div>
      <div class="sm-bloque-body">
        <h3 class="sm-bloque-title">Observadores <span class="sm-req">*</span></h3>
        <p class="sm-bloque-sub">Debe ir al menos uno: quien observa (auto-registro) o alguien mencionado por el recolector. Sólo usuarios con rol <strong>Observador</strong>.</p>

        <div class="obs-busca">
          <span class="obs-lupa" aria-hidden="true">🔍</span>
          <input type="text" class="input" v-model="obsBusca"
            placeholder="Buscar por nombre, usuario, celular o carnet…"
            :disabled="guardando" @keyup.enter="agregarPrimero()" />
          <span class="obs-contador">{{ obsFiltrados.length }}</span>
        </div>

        <div v-if="obsBusca.trim() && obsFiltrados.length" class="obs-lista" role="listbox" aria-label="Observadores disponibles">
          <button v-for="u in obsFiltrados" :key="u.id_usuario" type="button" class="obs-op"
            :class="{ on: observadoresSel.includes(u.id_usuario) }" :disabled="guardando"
            role="option" :aria-selected="observadoresSel.includes(u.id_usuario)"
            @click="toggleObservador(u.id_usuario)">
            <span class="obs-ini">{{ iniciales(u) }}</span>
            <span class="obs-datos">
              <span class="obs-nombre">{{ u.nombre || u.usuario }}</span>
              <span class="obs-user">@{{ u.usuario }}</span>
            </span>
            <span class="obs-tick" aria-hidden="true">{{ observadoresSel.includes(u.id_usuario) ? '✓' : '+' }}</span>
          </button>
        </div>
        <p class="sm-hint" v-else-if="obsCargando">Cargando observadores…</p>
        <p class="sm-hint" v-else-if="!obsBusca.trim()">Escriba el nombre para buscar entre los {{ observadoresFiltrados.length }} observadores registrados.</p>
        <p class="sm-hint" v-else-if="!observadoresFiltrados.length">No hay usuarios con rol Observador registrados.</p>
        <p class="sm-hint" v-else>Ningún observador coincide con «{{ obsBusca }}».</p>

        <div v-if="observadoresSel.length" class="obs-chips">
          <span v-for="id in observadoresSel" :key="id" class="obs-chip">
            {{ nombreUsuario(id) }}
            <button type="button" class="obs-chip-x" :disabled="guardando"
              :aria-label="`Quitar ${nombreUsuario(id)}`" @click="toggleObservador(id)">×</button>
          </span>
        </div>
      </div>
    </div>

  </SinbModalBase>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSinbAuthStore } from '../../stores/auth'
import { useCatalogosStore } from '../../stores/catalogos'
import { estacionales } from '../../api/pronosticos'
import { listarCatalogo } from '../../api/catalogos'
import { mensajeError, extraerLista } from '../../api/env'
import client from '../../api/client'
import { getAlcanceGeo, type AlcanceGeo } from '../../utils/roles'
import { generarIdOffline } from '../../../utils/offlineId'
import SinbModalBase from './SinbModalBase.vue'
import SinbCategoriaAlta from './SinbCategoriaAlta.vue'
import SinbSelectAlta from './SinbSelectAlta.vue'
import SinbFotosIndicador from '../fotos/SinbFotosIndicador.vue'

/* ═══ Modal de registro de PRONÓSTICO DE LARGO PLAZO (la ruta
   /sinb/pronostico/estacionales/nuevo fue eliminada).

   POST /sinb/pronostico-largo — spec 1.4.0, cuerpo PronosticoLargoCreate:
     { fecha_emision?, texto_observador?, id_municipio*, codigo_comunidad*, id_pe_off?,
       cadena_biocultural: { id_grupo, id_indicador_natural, id_caracteristica, id_comportamiento },
       periodo: { inicio, fin },
       contexto?: { notas, ... },
       pronosticos: [ { id_item_off?, id_categoria, orden?, id_escenarios: [ { id_escenario_off?, id_escenario, confianza?: ALTA|MEDIA|BAJA } ] } ],
       recomendaciones?: [ { id_recomendacion_off?, nombre } ],   ← texto libre, opcional
       observadores: [ { id_observador_off, id_usuario, confianza? } ]   ← mínimo 1

    Los 5 identificadores *_off son UUID v4 generados CON `generarIdOffline()`
   (src/utils/offlineId.ts), una sola vez por fila y reutilizados en reintentos:
   id_pe_off (al montar), id_item_off (al añadir el bloque),
   id_escenario_off (al añadir el escenario), id_observador_off (al marcar
   el observador). El `codigo` (PE-…) lo genera el servidor. ═══ */

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()

const router = useRouter()
const auth = useSinbAuthStore()
const cat = useCatalogosStore()

/* ── Alcance geográfico (roles.ts getAlcanceGeo) — municipio y comunidad
      son OBLIGATORIOS en PronosticoLargoCreate ── */
const alcanceGeo = computed<AlcanceGeo>(() => getAlcanceGeo(auth.idRol))
const fijoDepartamento = computed(() => alcanceGeo.value !== 'nacional')
const fijoProvincia = computed(() => alcanceGeo.value === 'municipio')
const fijoMunicipio = computed(() => alcanceGeo.value === 'municipio')

const nombreMunicipio = computed(() => {
  const m = cat.municipios.find((x) => String(x.id) === String(form.id_municipio))
  return String(m?.nombre ?? auth.municipioNombre ?? '')
})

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
const categoriasPron = ref<any[]>([])
const cargandoNivel = reactive({ indicador: false, caracteristica: false, comportamiento: false })
const errorNivel = reactive({ indicador: '', caracteristica: '', comportamiento: '' })

/** Opciones de confianza (spec 1.4.0: ALTA | MEDIA | BAJA, opcional). */
const CONFIANZAS = ['ALTA', 'MEDIA', 'BAJA'] as const

function nombreCat(id: string) {
  if (!id) return ''
  return String(categoriasPron.value.find((c: any) => String(c.id) === id)?.nombre ?? '')
}

/** Escenario pendiente de un bloque (selector + confianza opcional). */
interface PendEsc { id_escenario: string; confianza: '' | 'ALTA' | 'MEDIA' | 'BAJA' }
/** Escenario ya agregado al bloque. */
interface EscRow { id_escenario_off: string; id_escenario: string; confianza: '' | 'ALTA' | 'MEDIA' | 'BAJA' }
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
    pend: { id_escenario: '', confianza: '' }
  }
}

const form = reactive({
  id_departamento: '' as number | string,
  id_provincia: '' as number | string,
  id_municipio: '' as number | string,
  codigo_comunidad: '',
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
/** id_usuario → id_observador_off (estable entre reintentos y cambios de selección). */
const offObservador = new Map<number, string>()

/* ── Selector de observadores: sólo rol Observador + búsqueda + chips ── */
const obsBusca = ref('')
const obsCargando = ref(false)

/** Usuarios con rol Observador (id_rol 13 / «Observador local»). */
const observadoresFiltrados = computed(() =>
  usuarios.value.filter((u: any) => {
    const idRol = Number(u?.id_rol ?? u?.rol?.id_rol ?? 0)
    const nombreRol = String(u?.rol?.nombre ?? '')
    return idRol === 13 || /observador/i.test(nombreRol)
  })
)

/** Lista visible = observadores que coinciden con la búsqueda
 *  (nombre, usuario, celular o carnet). */
const obsFiltrados = computed(() => {
  const q = obsBusca.value.trim().toLowerCase()
  const base = observadoresFiltrados.value
  if (!q) return base
  return base.filter((u: any) =>
    String(u.nombre ?? '').toLowerCase().includes(q) ||
    String(u.usuario ?? '').toLowerCase().includes(q) ||
    String(u.celular ?? '').toLowerCase().includes(q) ||
    String(u.carnet ?? '').toLowerCase().includes(q)
  )
})

function toggleObservador(id: number) {
  const i = observadoresSel.value.indexOf(id)
  if (i >= 0) observadoresSel.value.splice(i, 1)
  else observadoresSel.value.push(id)
}

/** Enter en el buscador añade el primer resultado (si aún no está). */
function agregarPrimero() {
  const primero = obsFiltrados.value[0]
  if (primero && !observadoresSel.value.includes(primero.id_usuario)) {
    observadoresSel.value.push(primero.id_usuario)
  }
}

function iniciales(u: any) {
  const n = String(u?.nombre ?? u?.usuario ?? '?').trim()
  return n.split(/\s+/).slice(0, 2).map((p: string) => p.charAt(0).toUpperCase()).join('')
}

/** Fecha local en YYYY-MM-DD (sin el desfase horario de toISOString). */
function hoy() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const faltantes = computed(() => {
  const f: string[] = []
  if (!form.id_municipio) f.push('Municipio')
  if (!form.codigo_comunidad) f.push('Comunidad')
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

/* ── Cascada geográfica (patrón de SinbAvisoModal) ── */
async function cambiarDepartamento() {
  form.id_provincia = ''
  form.id_municipio = ''
  form.codigo_comunidad = ''
  cat.provincias = []
  cat.municipios = []
  cat.comunidades = []
  if (form.id_departamento) await cat.fetchProvincias(Number(form.id_departamento))
}

async function cambiarProvincia() {
  form.id_municipio = ''
  form.codigo_comunidad = ''
  cat.municipios = []
  cat.comunidades = []
  if (form.id_provincia && form.id_departamento) {
    await cat.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento))
  }
}

async function cambiarMunicipio() {
  form.codigo_comunidad = ''
  cat.comunidades = []
  if (form.id_municipio) await cat.fetchComunidades(Number(form.id_municipio))
}

/** Precarga la cascada con el territorio del usuario. */
async function precargarAlcance() {
  await cat.fetchDepartamentos()
  if (auth.idDepartamento && cat.departamentos.some((d) => String(d.id) === String(auth.idDepartamento))) {
    form.id_departamento = auth.idDepartamento
  }
  if (!form.id_departamento) return

  await cat.fetchProvincias(Number(form.id_departamento))
  if (auth.idProvincia && cat.provincias.some((p) => String(p.id) === String(auth.idProvincia))) {
    form.id_provincia = auth.idProvincia
  } else if (fijoProvincia.value && cat.provincias.length) {
    form.id_provincia = cat.provincias[0].id
  }
  if (!form.id_provincia) return

  await cat.fetchMunicipios(Number(form.id_provincia), Number(form.id_departamento))
  if (auth.idMunicipio && cat.municipios.some((m) => String(m.id) === String(auth.idMunicipio))) {
    form.id_municipio = auth.idMunicipio
  } else if (fijoMunicipio.value && cat.municipios.length) {
    form.id_municipio = cat.municipios[0].id
  }
  if (!form.id_municipio) return

  await cat.fetchComunidades(Number(form.id_municipio))
  if (auth.comunidad) {
    const mi = auth.comunidad
    const hallada = cat.comunidades.find((c) => String(c.codigo_ine ?? '') === String(mi))
      ?? cat.comunidades.find((c) => String(c.nombre ?? '').toLowerCase() === String(mi).toLowerCase())
    if (hallada) form.codigo_comunidad = String(hallada.codigo_ine ?? hallada.id)
  }
}

/** Cambio de categoría de un bloque: recarga sus escenarios y limpia los elegidos. */
function onCategoria(b: BloqueRow, valor: any) {
  b.id_categoria = String(valor ?? '')
  b.escenarios = []
  b.escenariosCat = []
  b.pend = { id_escenario: '', confianza: '' }
  if (!b.id_categoria) return
  b.cargandoEsc = true
  listarCatalogo('/sinb/escenario', { id_categoria: b.id_categoria })
    .then((l) => { if (b.id_categoria) b.escenariosCat = l })
    .catch((e) => { error.value = mensajeError(e) })
    .finally(() => { b.cargandoEsc = false })
}

function agregarEscenario(b: BloqueRow) {
  if (!b.pend.id_escenario) return
  if (b.escenarios.some((s) => s.id_escenario === b.pend.id_escenario)) return
  b.escenarios.push({
    id_escenario_off: generarIdOffline(),
    id_escenario: b.pend.id_escenario,
    confianza: b.pend.confianza
  })
  b.pend = { id_escenario: '', confianza: '' }
}

/* ═══ Recomendaciones — TEXTO LIBRE (spec 1.4.0) ═══
   RecomendacionLargoCreate = { nombre (obligatorio, min 1),
     id_recomendacion_off? (≤36), id_recomendacion? (uuid|null — lo fija el
     servidor si no viene) }. Ya NO lleva `comportamientos[]` ni FK a
     sinb.recomendacion: es lo que el productor recomienda hacer.
   POST/PUT /sinb/pronostico-largo aceptan `recomendaciones[]` opcional;
   en PUT, si se envía, reemplaza todas las recomendaciones hijas. */
interface RecRow { id_recomendacion_off: string; nombre: string }

const recs = ref<RecRow[]>([])
const recPend = ref('')

function agregarRecomendacion() {
  const t = recPend.value.trim()
  if (!t) return
  recs.value.push({ id_recomendacion_off: generarIdOffline(), nombre: t })
  recPend.value = ''
}

/* ═══ Carga inicial ═══ */

async function cargar() {
  if (cargado.value) return
  error.value = ''
  obsCargando.value = true
  try {
    await precargarAlcance()
    const rs = await Promise.allSettled([
      listarCatalogo('/sinb/grupo'),
      listarCatalogo('/sinb/categoria-pronostico'),
      (async () => {
        /* GET /usuarios/?id_rol=13 → sólo Observadores locales (spec 1.4.0). */
        const res = await client.get('/usuarios/', { params: { id_rol: 13, skip: 0, limit: 500 } })
        return extraerLista(res.data)
      })()
    ])
    grupos.value = rs[0].status === 'fulfilled' ? rs[0].value : []
    categoriasPron.value = rs[1].status === 'fulfilled' ? rs[1].value : []
    usuarios.value = rs[2].status === 'fulfilled' ? (rs[2].value as any[]) : []
    cargado.value = true
    if (rs[0].status === 'rejected') error.value = mensajeError(rs[0].reason)
  } catch (e) { error.value = mensajeError(e) }
  finally { obsCargando.value = false }
}

/* ═══ Guardar: un solo POST con los 4 *_off ═══ */

async function guardar() {
  if (faltantes.value.length) return
  guardando.value = true
  error.value = ''
  try {
    const body: any = {
      fecha_emision: hoy(),
      id_municipio: Number(form.id_municipio),
      codigo_comunidad: form.codigo_comunidad,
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
          ...(s.confianza ? { confianza: s.confianza } : {})
        }))
      })),
      observadores: observadoresSel.value.map((id) => {
        let off = offObservador.get(Number(id))
        if (!off) { off = generarIdOffline(); offObservador.set(Number(id), off) }
        return { id_observador_off: off, id_usuario: Number(id) }
      })
    }
    if (form.notas_contexto.trim()) body.contexto = { notas: form.notas_contexto.trim() }

    /* recomendaciones[] — opcional, texto libre (RecomendacionLargoCreate) */
    if (recs.value.length) {
      body.recomendaciones = recs.value.map((r) => ({
        id_recomendacion_off: r.id_recomendacion_off,
        nombre: r.nombre
      }))
    }

    await estacionales.crear(body)
    emit('close')
    router.push('/sinb/pronostico/estacionales')
  } catch (e) { error.value = mensajeError(e) } finally { guardando.value = false }
}

watch(() => props.visible, (v) => { if (v) cargar() }, { immediate: true })
onMounted(() => { if (props.visible) cargar() })
</script>

<style scoped>
/* ════ Bloque de pronóstico (paso 5) ════ */
.sm-fotos { margin-top: 10px; }
.lar-bloque {
  border: 1px solid #E5E7EB;
  border-radius: 14px;
  background: #fff;
  padding: 14px 16px 16px;
  margin-bottom: 14px;
  box-shadow: 0 1px 2px rgb(16 24 40 / .04);
}
.lar-bloque-head {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px dashed #E5E7EB;
}
.lar-bloque-pill {
  font-size: 11.5px; font-weight: 800; letter-spacing: .05em; text-transform: uppercase;
  color: #fff; background: #4D7C0F; border-radius: 999px; padding: 4px 11px;
}
.lar-bloque-cat {
  font-size: 12.5px; font-weight: 800; color: #365314;
  background: #F7FEE7; border: 1px solid #D9F99D; border-radius: 999px; padding: 4px 11px;
}
.lar-bloque-cat--pend { color: #9CA3AF; background: #F9FAFB; border-color: #E5E7EB; font-weight: 600; }
.lar-bloque-n { margin-left: auto; font-size: 12px; font-weight: 700; color: #9CA3AF; }
.lar-bloque-n.ok { color: #4D7C0F; }
.lar-mas {
  width: 100%; justify-content: center; display: flex; align-items: center;
  border-style: dashed; background: #fff;
}
.sm-optl { font-size: 11.5px; color: var(--gray-400, #9CA3AF); font-weight: 600; text-transform: none; }

/* Fila: escenario | confianza (chips) | botón */
.esc-fila {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1.3fr) auto;
  gap: 10px 12px;
  align-items: end;
  margin-top: 4px;
}
.esc-campo { min-width: 0; }
.esc-etiqueta {
  display: block; margin-bottom: 6px;
  font-size: 12.5px; font-weight: 700; color: var(--gray-600, #4B5563);
}
.esc-btn {
  flex: 0 0 auto;
  padding: 10px 16px;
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
.esc-btn--add { height: 42px; white-space: nowrap; }
.esc-agregar { display: flex; gap: 8px; flex-wrap: wrap; }
.esc-agregar input { flex: 1 1 220px; }

/* Chips de confianza (ALTA · MEDIA · BAJA) */
.conf-chips { display: flex; gap: 6px; flex-wrap: wrap; }
.conf-chip {
  padding: 9px 13px;
  border-radius: 999px;
  border: 1.5px solid #E5E7EB;
  background: #fff;
  font-size: 12.5px; font-weight: 800; letter-spacing: .03em;
  color: #6B7280;
  cursor: pointer;
  transition: background .15s, border-color .15s, color .15s, transform .1s;
}
.conf-chip:hover:not(:disabled) { transform: translateY(-1px); }
.conf-chip:disabled { opacity: .45; cursor: not-allowed; }
.conf-chip.conf-alta.on { background: #16A34A; border-color: #16A34A; color: #fff; }
.conf-chip.conf-media.on { background: #D97706; border-color: #D97706; color: #fff; }
.conf-chip.conf-baja.on { background: #DC2626; border-color: #DC2626; color: #fff; }
.conf-chip.on { box-shadow: 0 2px 6px rgb(0 0 0 / .12); }

/* Badge de confianza en la lista */
.conf-badge {
  font-size: 11px; font-weight: 800; letter-spacing: .04em;
  border-radius: 999px; padding: 3px 9px; white-space: nowrap;
}
.conf-badge.conf-alta { background: #DCFCE7; color: #15803D; }
.conf-badge.conf-media { background: #FEF3C7; color: #B45309; }
.conf-badge.conf-baja { background: #FEE2E2; color: #B91C1C; }
.conf-badge.conf-sin { background: #F3F4F6; color: #6B7280; font-weight: 600; }

/* Lista de escenarios agregados */
.esc-lista { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.esc-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: 1px solid var(--gray-200, #E5E7EB);
  border-radius: 10px;
  background: var(--gray-50, #F9FAFB);
  font-size: 13.5px;
}
.esc-item-num {
  flex: 0 0 auto;
  width: 22px; height: 22px; border-radius: 50%;
  background: #fff; border: 1px solid #D9F99D;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 11.5px; font-weight: 800; color: #4D7C0F;
}
.esc-item-txt { min-width: 0; flex: 1 1 auto; font-weight: 600; }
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

/* ════ Selector de observadores (paso 7) ════ */
.obs-busca { position: relative; display: flex; align-items: center; margin-bottom: 10px; }
.obs-lupa { position: absolute; left: 12px; font-size: 14px; opacity: .55; pointer-events: none; }
.obs-busca .input { padding-left: 36px; padding-right: 52px; }
.obs-contador {
  position: absolute; right: 10px;
  font-size: 11.5px; font-weight: 800; color: #4D7C0F;
  background: #F7FEE7; border: 1px solid #D9F99D; border-radius: 999px;
  padding: 2px 8px; pointer-events: none;
}
.obs-lista {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 8px;
  max-height: 236px;
  overflow-y: auto;
  padding: 2px;
}
.obs-op {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 11px;
  border: 1.5px solid #E5E7EB;
  border-radius: 12px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: border-color .15s, background .15s, transform .1s;
}
.obs-op:hover:not(:disabled) { border-color: #BBF7D0; background: #F7FEE7; transform: translateY(-1px); }
.obs-op:disabled { opacity: .5; cursor: not-allowed; }
.obs-op.on { border-color: #4D7C0F; background: #F7FEE7; }
.obs-ini {
  flex: 0 0 auto;
  width: 32px; height: 32px; border-radius: 50%;
  background: #ECFCCB; color: #365314;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 12.5px; font-weight: 800;
}
.obs-op.on .obs-ini { background: #4D7C0F; color: #fff; }
.obs-datos { display: flex; flex-direction: column; min-width: 0; }
.obs-nombre { font-size: 13.5px; font-weight: 700; color: #111827; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.obs-user { font-size: 12px; color: #6B7280; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.obs-tick {
  margin-left: auto;
  width: 24px; height: 24px; border-radius: 50%;
  border: 1.5px solid #E5E7EB;
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 800; color: #9CA3AF;
}
.obs-op.on .obs-tick { background: #4D7C0F; border-color: #4D7C0F; color: #fff; }

/* Chips de observadores seleccionados */
.obs-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.obs-chip {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 6px 8px 6px 13px;
  border-radius: 999px;
  background: #4D7C0F; color: #fff;
  font-size: 13px; font-weight: 700;
  box-shadow: 0 2px 6px rgb(77 124 15 / .25);
}
.obs-chip-x {
  width: 20px; height: 20px; border-radius: 50%;
  border: 0; background: rgb(255 255 255 / .22);
  color: #fff; font-size: 15px; line-height: 1;
  display: inline-flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.obs-chip-x:hover:not(:disabled) { background: rgb(255 255 255 / .4); }
.obs-chip-x:disabled { opacity: .5; cursor: not-allowed; }

@media (max-width: 720px) {
  .esc-fila { grid-template-columns: 1fr; }
  .esc-campo--btn .esc-btn { width: 100%; }
}
</style>
