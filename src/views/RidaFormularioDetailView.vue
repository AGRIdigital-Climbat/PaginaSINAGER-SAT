<template>
  <div class="rida-page">
    <!-- ═══════ CABECERA DEL REGISTRO (3er nivel; "Volver" vive en el header) ═══════ -->
    <RidaSkeleton v-if="store.loading && !formulario" :filas="1" height="148px" />
    <section v-else class="rida-hero">
      <div class="hero-top">
        <div class="hero-texto">
          <span class="hero-eyebrow">Empadronamiento RIDA</span>
          <h1 class="hero-title">{{ formulario?.localidadNombre || 'Localidad' }}</h1>
          <p class="hero-sub" v-if="formulario">
            <span v-if="formulario.codigoEdan" class="hero-chip">EDAN {{ formulario.codigoEdan }}</span>
            <span v-if="eventoRida?.codigo" class="hero-chip">RIDA {{ eventoRida.codigo }}</span>
            <span class="hero-chip hero-chip-gray">Formulario local #{{ id }}</span>
          </p>
        </div>

        <div class="hero-derecha" v-if="formulario">
          <button type="button" class="btn rida-btn-manual" @click="mostrarManual = true" title="Ver manual del empadronamiento">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>
            Manual
          </button>
          <button type="button" class="btn btn-primary" @click="nuevaFamilia">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Nueva familia
          </button>
        </div>
      </div>

      <div class="hero-bottom" v-if="formulario">
        <dl class="hero-meta">
          <template v-if="eventoRida">
            <div class="hero-meta-item">
              <dt>Tipo de evento</dt>
              <dd>{{ eventoRida.tipoEvento?.nombre || '—' }}</dd>
            </div>
            <div class="hero-meta-item">
              <dt>Fecha del evento</dt>
              <dd>{{ fecha(eventoRida.fechaEvento) }}</dd>
            </div>
            <div class="hero-meta-item">
              <dt>Hora</dt>
              <dd>{{ horaCorta(eventoRida.horaEvento) }}</dd>
            </div>
            <div class="hero-meta-item">
              <dt>Ubicación</dt>
              <dd>{{ ubicacionEvento || '—' }}</dd>
            </div>
            <div class="hero-meta-item">
              <dt>Habilitado</dt>
              <dd>{{ fecha(eventoRida.fechaHabilitacion) }}</dd>
            </div>
          </template>
          <template v-else>
            <div class="hero-meta-item">
              <dt>Ubicación</dt>
              <dd>{{ ubicacion || '—' }}</dd>
            </div>
          </template>
          <div class="hero-meta-item">
            <dt>Creado</dt>
            <dd>{{ fecha(formulario.fechaCreacion) }}</dd>
          </div>
        </dl>

        <div class="hero-busqueda" v-if="familias.length">
          <RidaBuscadorPersonas v-model="busqueda" @select="onPersonaEncontrada" />
          <span class="result-count">{{ familiasVisibles.length }} de {{ familias.length }}</span>
        </div>
      </div>
    </section>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>

    <!-- ═══════ RESUMEN ═══════ -->
    <div class="rida-kpis">
      <RidaKpiCard compact label="Familias" :value="nFamilias" tone="rida" :icon="ICON_FAMILIA" />
      <RidaKpiCard compact label="Integrantes" :value="nIntegrantes" tone="info" :icon="ICON_PERSONAS" />
      <RidaKpiCard compact label="Jefes/as de hogar" :value="totalJefes" tone="success" :icon="ICON_JEFE" />
      <RidaKpiCard compact label="Con discapacidad" :value="totalDiscapacidad" tone="warning" :icon="ICON_DISCAPACIDAD" />
      <RidaKpiCard compact label="Gestantes / lactantes" :value="totalGestantesLactantes" tone="purple" :icon="ICON_GESTANTE" />
      <RidaKpiCard compact label="Necesidades" :value="nNecesidades" tone="info" :icon="ICON_NECESIDAD" />
    </div>

    <!-- ═══════ FAMILIAS ═══════ -->
    <div class="rida-seccion" v-if="formulario && familias.length">
      <div class="rida-seccion-texto">
        <h2>Familias registradas</h2>
        <p>Cada familia incluye a sus integrantes y las necesidades detectadas en el empadronamiento.</p>
      </div>
    </div>

    <RidaSkeleton v-if="store.loading && !familias.length" :filas="3" height="120px" />

    <div v-else-if="!familias.length" class="rida-empty-vacio">
      <div class="rida-empty-icon">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      </div>
      <h3>Sin familias registradas</h3>
      <p>Comienza registrando la primera familia que será empadronada en esta localidad.</p>
      <button type="button" class="btn btn-habilitar" @click="nuevaFamilia">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Registrar primera familia
      </button>
    </div>

    <div v-else-if="!familiasVisibles.length" class="rida-empty-vacio">
      <div class="rida-empty-icon">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      </div>
      <h3>Sin coincidencias</h3>
      <p>No se encontraron integrantes con el documento “{{ busqueda }}”.</p>
      <button type="button" class="btn btn-ghost" @click="busqueda = ''">Limpiar búsqueda</button>
    </div>

    <div v-else class="rida-familias">
      <RidaFamiliaCard
        v-for="f in familiasVisibles"
        :key="f.idFamilia"
        :familia="f"
        :necesidades="necesidadesPorFamilia[f.idFamilia] || 0"
        @gestionar="gestionarFamilia"
        @eliminar="confirmarEliminar"
        @necesidad="registrarNecesidad"
      />
    </div>

    <ConfirmDialog />

    <RidaFamiliaModal
      :visible="modalAbierto"
      :id-formulario="modalIdFormulario"
      :id-familia="modalIdFamilia"
      @close="cerrarModal"
    />

    <RidaNecesidadModal
      :visible="necesidadModalAbierta"
      :familia="familiaNecesidad"
      @close="cerrarNecesidadModal"
      @saved="cargarNecesidades"
    />

    <!-- Manual del empadronamiento (modal libro estandar) -->
    <ManualModal
      v-model="mostrarManual"
      :pages="manualPaginas"
      sistema="Registro de familias por localidad"
      :perfil="manualRol"
      badge="EMPADRONAMIENTO"
      portada-sub="Familias, integrantes y necesidades"
      accent="#A21CAF"
      anchor-id="empad-manual-libro"
      titulo="Manual del empadronamiento"
      titulo-line1="Manual del"
      titulo-line2="empadronamiento"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useRidaStore } from '../stores/rida'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import { ridaEventosService } from '../api/ridaEventos'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import RidaFamiliaCard from '../components/rida/RidaFamiliaCard.vue'
import RidaFamiliaModal from '../components/rida/RidaFamiliaModal.vue'
import RidaNecesidadModal from '../components/rida/RidaNecesidadModal.vue'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import RidaBuscadorPersonas from '../components/rida/RidaBuscadorPersonas.vue'
import ConfirmDialog from '../components/motoria/ConfirmDialog.vue'
import ManualModal from '../components/rida/ManualModal.vue'
import type { ManualPagina } from '../types/manual'
import { useAuthStore } from '../stores/auth'
import { useConfirm } from '../composables/useConfirm'
import type { EventoRida, Familia, PersonaBusqueda } from '../types/rida'

const auth = useAuthStore()

const ICON_FAMILIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
const ICON_PERSONAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg>'
const ICON_JEFE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.4H22l-6 4.5 2.3 7.1-6.3-4.6L6.3 21 8.6 14 2.6 9.4h7.6z"/></svg>'
const ICON_DISCAPACIDAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="4" r="2"/><path d="M9 8h6M12 8v6h5M12 14l-3 7"/></svg>'
const ICON_GESTANTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2"/><path d="M10 22v-6H8l1-6h6a4 4 0 014 4v2h-3"/></svg>'
const ICON_NECESIDAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.6 13.4L12 22l-9-9V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.3"/></svg>'

const route = useRoute()
const store = useRidaStore()
const { confirmar } = useConfirm()

const id = computed(() => Number(route.params.id))

const formulario = computed(() => store.formularioActivo)
const familias = computed(() => store.familias)
const todosIntegrantes = computed(() => familias.value.flatMap((f) => f.integrantes || []))
const totalIntegrantes = computed(() => todosIntegrantes.value.length)
const totalJefes = computed(() => todosIntegrantes.value.filter((i) => i.esJefe).length)
const totalDiscapacidad = computed(() => todosIntegrantes.value.filter((i) => i.idDiscapacidad != null).length)
const totalGestantesLactantes = computed(
  () => todosIntegrantes.value.filter((i) => i.gestanteSemanas != null || i.lactanteMeses != null).length
)

/** Contadores del servidor con respaldo en los datos ya cargados. */
const nFamilias = computed(() => formulario.value?.nFamilias ?? familias.value.length)
const nIntegrantes = computed(() => formulario.value?.nIntegrantes ?? totalIntegrantes.value)
const nNecesidades = computed(() => formulario.value?.nNecesidades ?? totalNecesidades.value)
const totalNecesidades = computed(() =>
  Object.values(necesidadesPorFamilia.value).reduce((a, b) => a + b, 0)
)

const ubicacion = computed(() =>
  [formulario.value?.municipioNombre, formulario.value?.departamentoNombre].filter(Boolean).join(' · ')
)

const eventoRida = ref<EventoRida | null>(null)
const ubicacionEvento = computed(() => {
  const e = eventoRida.value
  if (!e) return ''
  return [e.municipio?.nombre, e.provincia?.nombre, e.departamento?.nombre].filter(Boolean).join(' · ')
})
function horaCorta(h: string | null | undefined): string {
  return h ? String(h).slice(0, 5) : '—'
}
async function cargarEventoRida() {
  const evId = formulario.value?.idEventoRida
  if (!evId) { eventoRida.value = null; return }
  try {
    eventoRida.value = await ridaEventosService.obtener(evId)
  } catch {
    eventoRida.value = null
  }
}

const busqueda = ref('')

/** Filtra por número de documento de los integrantes de cada familia. */
const familiasVisibles = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return familias.value
  return familias.value.filter((f) =>
    (f.integrantes || []).some((i) => (i.numeroDocumento || '').toLowerCase().includes(q))
  )
})

/** Selección desde el motor de búsqueda: abre la familia si pertenece a este formulario. */
function onPersonaEncontrada(p: PersonaBusqueda) {
  const nombre = [p.nombre, p.apellido].filter(Boolean).join(' ').trim() || 'La persona'
  const familia = p.idFamilia ? familias.value.find((f) => f.idFamilia === p.idFamilia) : undefined
  if (familia) {
    gestionarFamilia(familia)
    store.notificar(`${nombre} → Familia #${familia.idFamilia}`, 'ok')
    return
  }
  if (p.idFamilia) {
    store.notificar(
      `${nombre} ya está empadronada en la Familia #${p.idFamilia} (${p.localidadNombre || 'otra localidad'}).`,
      'error'
    )
    return
  }
  store.notificar(`${nombre} no tiene familia registrada.`, 'error')
}

function fecha(f: string | null | undefined): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

const modalAbierto = ref(false)
const modalIdFormulario = ref<number | null>(null)
const modalIdFamilia = ref<number | null>(null)

const necesidadModalAbierta = ref(false)
const familiaNecesidad = ref<Familia | null>(null)
const necesidadesPorFamilia = ref<Record<number, number>>({})

async function recargar() {
  await store.abrirFormulario(id.value)
}

function nuevaFamilia() {
  modalIdFormulario.value = id.value
  modalIdFamilia.value = null
  modalAbierto.value = true
}

function gestionarFamilia(f: Familia) {
  modalIdFormulario.value = null
  modalIdFamilia.value = f.idFamilia
  modalAbierto.value = true
}

function registrarNecesidad(f: Familia) {
  familiaNecesidad.value = f
  necesidadModalAbierta.value = true
}

function cerrarNecesidadModal() {
  necesidadModalAbierta.value = false
  familiaNecesidad.value = null
}

async function cargarNecesidades() {
  if (!id.value) return
  try {
    const lista = await ridaNecesidadesService.listarPorFormulario(id.value)
    const conteo: Record<number, number> = {}
    for (const n of lista) {
      const idFam = Number(n.idFamilia)
      if (Number.isFinite(idFam)) conteo[idFam] = (conteo[idFam] || 0) + 1
    }
    necesidadesPorFamilia.value = conteo
  } catch {
    necesidadesPorFamilia.value = {}
  }
}

async function cerrarModal() {
  modalAbierto.value = false
  modalIdFamilia.value = null
  modalIdFormulario.value = null
  store.cerrarFamilia()
  await recargar()
  await cargarNecesidades()
}

async function confirmarEliminar(f: Familia) {
  if ((f.integrantes || []).length > 0) {
    store.notificar('No se puede eliminar: la familia tiene integrantes. Primero elimina todos sus integrantes.', 'error')
    return
  }
  const ok = await confirmar({
    titulo: 'Eliminar familia',
    mensaje: `¿Eliminar la familia #${f.idFamilia}?`,
    confirmText: 'Eliminar'
  })
  if (!ok) return
  await store.eliminarFamilia(f.idFamilia)
  await recargar()
}

/* ═══════════ MANUAL DEL EMPADRONAMIENTO (modal libro) ═══════════ */

const mostrarManual = ref(false)

const manualRol = computed(() => {
  const from = String((auth as any).rol ?? '').trim()
  if (from) return from
  const map: Record<number, string> = {
    1: 'Superadministrador', 2: 'Admin', 3: 'VIDECI Regional', 4: 'UGR Sectores',
    5: 'DGR Gobernación', 6: 'UGR Municipio', 7: 'Responsable Local', 8: 'Alcalde',
    9: 'VIDECI Departamental', 14: 'Encargado de Almacén'
  }
  return map[Number(auth.idRol)] || 'Usuario'
})

type PerfilEmpad = 'municipio' | 'gobernacion' | 'videci' | 'nacional'
const perfilEmpad = computed<PerfilEmpad>(() => {
  const id = Number(auth.idRol)
  if (id === 6 || id === 7 || id === 8) return 'municipio'
  if (id === 4 || id === 5 || id === 14) return 'gobernacion'
  if (id === 3 || id === 9) return 'videci'
  return 'nacional'
})

const empadTuyoPorPerfil: Record<PerfilEmpad, string[]> = {
  municipio: [
    'UGR Municipio (6), Responsable Local (7) y Alcalde (8): aquí se registra la realidad hogar por hogar — es TU operación central.',
    'El Responsable Local suele ser quien empadrona en terreno: familia completa por familia completa, sin inventar ni aproximar.',
    'Verifica documentos físicos (CI o certificado de nacimiento) al digitar: el número es la llave contra duplicados.',
    'Cierra cada visita registrando las NECESIDADES de la familia por categoría: eso es lo que el motor E1 convertirá en ayuda.'
  ],
  gobernacion: [
    'Tu rol (DGR/UGR Sectores/Almacén) no viene a empadronar: usa esta pantalla para VERIFICAR la calidad del padrón antes de aprobar ayuda.',
    'Compara KPIs contra el EDAN: integrantes ≈ población afectada declarada; jefes/as ≈ número de familias; si no cuadra, observa el expediente.',
    'Almacén: las necesidades por categoría que ves aquí son las que se convertirán en artículos vía kit (E1) y en stock (E2).'
  ],
  videci: [
    'VIDECI Regional/Departamental: revisa el padrón como parte de la validación del evento (niveles de evaluación/determinación del motor).',
    'Señales de alerta: 0 familias tras días de empadronamiento, porcentaje anormal de jefes/as (debe ser ~1 por familia), necesidades vacías.',
    'Tus devoluciones ("observado") deben indicar localidad y formulario concretos para que el municipio corrija rápido.'
  ],
  nacional: [
    'Superadmin/Admin: acceso de supervisión a cualquier formulario local del país; la edición efectiva es del equipo municipal.',
    'Sirve para auditoría: cada integrante guarda documento, edad, parentesco y condiciones; nada se calcula "al ojo".',
    'Si detectas un padrón inflado o con duplicados, coordina la observación por el motor antes de tocar datos.'
  ]
}

const manualPaginas = computed<ManualPagina[]>(() => [
  {
    kicker: 'La pantalla',
    title: 'Qué es el formulario de empadronamiento',
    lead: 'Es el registro NOMINAL de esta localidad: la lista real de familias damnificadas/afectadas con sus integrantes y necesidades. Es el insumo que el motor usa para calcular cuánta ayuda hace falta (kit × empadronamiento). Un buen empadronamiento = ayuda dimensionada con verdad.',
    blocks: [
      {
        title: 'Qué dice la cabecera',
        items: [
          'Nombre de la LOCALIDAD + chips: EDAN (código del municipal que originó el evento), RIDA (código del evento) y "Formulario local #N" (este padrón).',
          'Metadatos del evento: tipo, fecha, hora, ubicación y "Habilitado" (cuando nació el padrón); además "Creado" del formulario.',
          'Botones: "Manual" (este libro) y "+ Nueva familia" (alta de hogar).'
        ]
      },
      {
        title: 'Los 6 KPIs que nunca mienten',
        items: [
          'FAMILIAS: hogares empadronados.',
          'INTEGRANTES: total de personas registradas (la suma de todos los hogares).',
          'JEFES/AS DE HOGAR: debe tender a 1 por familia; si es menor, hay familias sin jefe registrado.',
          'CON DISCAPACIDAD: personas con discapacidad (prioritarias en la respuesta).',
          'GESTANTES / LACTANTES: mujeres marcadas como gestantes o con lactantes a cargo (atención inmediata).',
          'NECESIDADES: registros del modal de necesidades en toda la localidad.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Localidad "Río Seco", formulario local #40, EDAN 070101/2026/003, RIDA 070101-15: KPIs 24 familias · 89 integrantes · 24 jefes/as · 5 con discapacidad · 3 gestantes/lactantes · 61 necesidades. Si vieras 24 familias pero solo 18 jefes/as, faltan 6 jefaturas por completar.'
      }
    ],
    hint: 'El buscador de la cabecera solo aparece cuando ya hay familias registradas.',
    accent: '#A21CAF'
  },
  {
    kicker: 'Paso a paso',
    title: 'Registrar una familia (modal "Registrar familia")',
    lead: 'Se abre con "+ Nueva familia" (o con "Registrar primera familia" si el padrón está vacío). El modal tiene dos bloques y luego cambia de modo.',
    blocks: [
      {
        title: 'Bloque 1 · Datos de la familia',
        items: [
          'El identificador (Familia #N) se genera solo: no se escribe.',
          '"Tipo de albergue / vivienda": del catálogo (vivienda propia, albergue, casa de vecinos…).',
          '"Datos opcionales" ( desplegable): latitud/longitud del hogar (útil para mapas) y observaciones.'
        ]
      },
      {
        title: 'Bloque 2 · Jefe/a de familia',
        items: [
          'Es el formulario de persona YA FIJADO como jefe/a: el parentesco aparece bloqueado en "Jefe/a de hogar" (no se elige a mano).',
          'Completa primero la BÚSQUEDA por documento (ver más abajo) para no duplicar personas.',
          'Botón "Registrar familia": crea familia + jefe/a en un solo paso.'
        ]
      },
      {
        title: 'Modo "Composición familiar" (ya creada)',
        items: [
          'Tras registrar, el mismo modal muestra la composición: avatares de integrantes, chips de vulnerabilidad, observaciones y tabla de integrantes.',
          '"+ Agregar integrante": formulario de persona dentro de esta familia.',
          '"Finalizar registro" SOLO se habilita con AL MENOS 1 integrante (el tooltip avisa: "Registra al menos un integrante para finalizar"). Cerrar recarga KPIs y lista.'
        ]
      },
      {
        title: 'Ejemplo real',
        kind: 'example',
        text: 'Familia de 5: doña Julia Mamani (jefa, CI 4321098 CB, 41 años), su hijo Pedro (CI 7654321 CB, 19), dos hijas menores y la abuela con discapacidad motora. Se registra a Julia en el modal de familia, luego "Agregar integrante" ×4 con su parentesco, y "Finalizar registro". KPIs: +1 familia, +5 integrantes, +1 jefe/a, +1 con discapacidad.'
      }
    ],
    hint: 'Mientras no finalices, los cambios quedan en el modal: puedes editar integrantes antes de cerrar.',
    accent: '#2563EB'
  },
  {
    kicker: 'Integrantes',
    title: 'Registrar/editar integrantes sin errores',
    lead: 'Cada integrante pasa por tres zonas: buscador anti-duplicado, datos personales, información familiar y condiciones particulares.',
    blocks: [
      {
        title: 'Zona 1 · Buscar persona ya registrada (SIEMPRE primero)',
        items: [
          'Búsqueda SOLO por número de documento (mínimo 3 caracteres), a propósito: por nombre habría falsos positivos.',
          'Si aparece la persona: el botón "Usar" rellena todo (nombre, CI, sexo, fecha…) porque YA está empadronada en algún lugar — evita duplicados.',
          'El resultado muestra CI (carné de identidad) o CERT (certificado de nacimiento), localidad y "Familia #N": si es de OTRA familia, esa persona ya tiene padrón; regístrela donde corresponde.',
          '"Sin coincidencias… Puedes registrar a la persona de todos modos": vía libre para la alta.'
        ]
      },
      {
        title: 'Zona 2 · Datos personales',
        items: [
          'Nombre y Apellido: obligatorios (el error aparece bajo el campo al guardar o al salir del campo).',
          'Tipo de documento: CI —Carné de identidad (la opción se llama "Carné de identidad")— o CERT —Certificado de nacimiento (para NN sin CI).',
          'Número: 4-20 caracteres admitiendo letras, números, / y - — "1234567 LP" o "0012345" son válidos.',
          'Fecha de nacimiento: muestra la edad calculada; se rechazan fechas que darían >120 años.',
          'Sexo Masculino/Femenino y teléfono opcionales.'
        ]
      },
      {
        title: 'Zona 3 · Parentesco y rol de jefe/a',
        items: [
          'Parentesco del catálogo (hijo/a, nieto/a, padre/madre…) — "Jefe/a de hogar" NO es elegible: se deriva del rol para que nunca contradiga la jefatura.',
          'Solo puede haber UN jefe/a por familia: si ya existe, la tarjeta "Jefe/a de familia" se bloquea con aviso "Ya existe un jefe/a registrado en esta familia."',
          'Editar un integrante desde la tabla reutiliza el mismo formulario con sus datos cargados.'
        ]
      },
      {
        title: 'Zona 4 · Condiciones particulares (activa solo si aplica)',
        items: [
          'Gestante: solo con Sexo=Femenino; semanas 0-45.',
          'Lactante: solo F; meses de lactancia 0-36.',
          'Discapacidad: tipo del catálogo.',
          'Estas banderas alimentan los KPIs y la priorización de ayuda — no las marques "por si acaso".'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Lactante "Simone": buscar "0012345" no da nada → alta nueva; nombre Simone, tipo CERT (Certificado de nacimiento) con número 0012345, F, nacida 03/2025 (edad 1 año), parentesco hija, toggle "Lactante" con 14 meses. Queda contada en el KPI gestantes/lactantes y en el chip de vulnerabilidad de la familia.'
      }
    ],
    accent: '#4F46E5'
  },
  {
    kicker: 'Necesidades',
    title: 'Necesidades por familia: una por categoría',
    lead: 'El botón "Necesidad" de cada tarjeta abre el modal homónimo: qué categoría de ayuda REQUIERE esa familia (alimentos, refugio, salud, higiene…).',
    blocks: [
      {
        title: 'Cómo funciona',
        items: [
          'La cabecera del modal muestra la Ficha: Nº de familia, Jefe de hogar y Localidad (para confirmar que estás en el hogar correcto).',
          'La lista muestra las categorías ya registradas — MÁXIMO UNA necesidad por categoría.',
          '"+ Agregar necesidad": un selector de categorías ACTIVAS; las ya usadas aparecen "(ya registrada)" y bloqueadas.',
          'Editar o eliminar cada fila con confirmación; el botón "Finalizar" cierra actualizando los contadores.',
          'Si no hay categorías activas, el modal lo dice: "No hay categorías de ayuda configuradas" → un admin debe crearlas en Configuración › Catálogos › RIDA.'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Familia #121 de Julia Mamani requiere: "Alimentos", "Alojamiento" y "Artículos de higiene". Nada de "Educación" (sus hijos no van al colegio roto). Esas 3 necesidades cuentan para el KPI (24 familias × ~2.5 necesidades) y, con el kit del municipio, E1 convertirá: 1 kit alimentos, 1 kit refugio… por familia con esa categoría.'
      },
      {
        title: 'Por qué "una por categoría"',
        kind: 'rule',
        text: 'La necesidad modela QUÉ tipo de ayuda hace falta, no CUÁNTO: la cantidad la determina el motor con el kit × padrón. Repetir categorías ensuciaría el cálculo.'
      }
    ],
    accent: '#DB2777'
  },
  {
    kicker: 'Buscador',
    title: 'El buscador de la cabecera: localizar y auditar',
    lead: 'Arriba de la lista, el buscador trabaja por NÚMERO DE DOCUMENTO de los integrantes empadronados. Sirve para encontrar una familia y para detectar duplicados antes de registrar.',
    blocks: [
      {
        title: 'Cómo se usa',
        items: [
          'Escribe 3+ caracteres del documento: se abre una lista con avatar, nombre, badge "Jefe/a", CI/CERT, parentesco, localidad, "Familia #N" y municipio.',
          'Navega con ↑ ↓ y abre con Enter (Esc cierra, la X limpia la búsqueda).',
          'Seleccionar una persona de ESTE formulario: abre el modal de su familia y avisa "Nombre → Familia #N".',
          'Seleccionar una persona de OTRA localidad: aviso en rojo "ya está empadronada en la Familia #N (otra localidad)": NO la registres dos veces.',
          'Sin familia asignada: "no tiene familia registrada" — toca darla de alta donde corresponde.',
          'Además, la lista de familias se FILTRA por documento: el contador "N de M" muestra coincidencias sobre el total (y "Sin coincidencias" ofrece limpiar).'
        ]
      },
      {
        title: 'Ejemplo',
        kind: 'example',
        text: 'Duda si "4321098" ya está: escribes 4321098 → aparece Julia Mamani, Jefa, Familia #118, Río Seco: la familia YA existe; entra por ahí en vez de crear otra. Si el resultado dice Familia #9 (municipio Vecinal), Julia fue empadronada en otra localidad: no la dupliques aquí.'
      }
    ],
    hint: 'El buscador dentro del modal de integrante cumple la misma función en miniatura: anti-duplicado antes de dar de alta.',
    accent: '#0891B2'
  },
  {
    kicker: 'Tarjetas',
    title: 'La tarjeta de familia: leer el hogar de un vistazo',
    blocks: [
      {
        title: 'Qué trae cada tarjeta',
        items: [
          'Encabezado: Nº de familia + nombre del Jefe/a de hogar (o "Sin jefe asignado": dato a corregir).',
          'Línea de conteo: N integrantes ("Sin integrantes registrados" es alerta) + badge de necesidades.',
          'Chips de vulnerabilidad derivados de los integrantes (gestante, lactante, discapacidad, NNA…).',
          'Observaciones de la familia si fueron registradas.',
          'Botones: "Integrantes" (abre la composición para gestionar) y "Necesidad" (modal de necesidades).',
          'Papelera de eliminar: BLOQUEADA mientras la familia tenga integrantes (el tooltip lo explica: primero elimina todos sus integrantes).'
        ]
      },
      {
        title: 'Ejemplo de auditoría rápida',
        kind: 'example',
        text: 'Recorres las tarjetas buscando "Sin jefe asignado": Familia #131 aparece así → la abriste, editaste a la abuela Rosío y marcaste "Jefe/a de familia" (el toggle libre solo aparece cuando aún no hay jefe). KPI "Jefes/as" sube a 24 = 24 familias: padrón consistente.'
      }
    ],
    accent: '#B45309'
  },
  {
    kicker: 'Integración',
    title: 'Para qué sirve todo esto: del padrón a la ayuda',
    lead: 'El empadronamiento no es un formulario decorativo: es el multiplicador del motor de ayuda humanitaria.',
    blocks: [
      {
        title: 'El hilo completo',
        items: [
          'EDAN Municipal habilitado → este formulario local por cada comunidad.',
          'Familias + integrantes + condiciones (edad, gestación, discapacidad) → el padrón real.',
          'Necesidades por categoría → QUÉ hace falta en cada hogar.',
          'Motor E1: kit del territorio × padrón → cantidades por artículo y por localidad.',
          'Motor E2: asigna contra stock real de almacén → PECOSA, despacho, entrega por familia con foto y acta.',
          'Expediente de Ayuda Humanitaria del evento consolida todo: en su "Empadronamiento por localidad" verás exactamente estas cifras.'
        ]
      },
      {
        title: 'Ejemplo con números',
        kind: 'example',
        text: 'Kit de inundación del municipio: agua 4 L/persona/día, carpas 1/familia, raciones 3/persona. Padrón de 89 integrantes en 24 familias → E1 pide 356 L/día, 24 carpas, 267 raciones. Si empadronaste de menos, la ayuda llega corta a las familias reales: por eso el padrón se levanta en terreno, con documentos en mano y sin inflar.'
      },
      {
        title: 'La regla de oro',
        kind: 'rule',
        text: 'Cada persona registrada debe poder demostrarse (documento, a quien se entrevistó, dónde). Lo que se registra aquí se audita después: el registro es declaración de verdad.'
      }
    ],
    accent: '#7C3AED'
  },
  {
    kicker: 'Tu rol',
    title: 'Qué te corresponde aquí',
    lead: `Según tu rol: ${manualRol.value}.`,
    blocks: [{ title: 'Lo esperado de ti en este formulario', items: empadTuyoPorPerfil[perfilEmpad.value] }],
    hint: 'El borrado es protegido: familia con integrantes NO se elimina; integrante con necesidades no bloquea, pero revisa la coherencia.',
    accent: '#475569'
  },
  {
    kicker: 'Cierre',
    title: 'Errores frecuentes y cómo resolverlos',
    blocks: [
      {
        title: 'Validaciones que verás',
        items: [
          '"El nombre es obligatorio" / "El apellido es obligatorio": campos vacíos al guardar.',
          '"El número de documento debe tener entre 4 y 20 caracteres (letras, números, / o -)": formato inválido.',
          '"La fecha de nacimiento no es válida": vacía-coherente o edad >120.',
          '"Las semanas de gestación deben estar entre 0 y 45" / "Los meses de lactancia deben estar entre 0 y 36": rangos.',
          '"Solo se puede marcar gestación en sexo femenino": cambia el sexo o desactiva la bandera.',
          '"No se puede eliminar: la familia tiene integrantes. Primero elimina todos sus integrantes."',
          '"Ya existe un jefe/a registrado en esta familia": solo uno por hogar.'
        ]
      },
      {
        title: 'Situaciones reales y solución',
        kind: 'example',
        text: 'Niña recién nacida sin CI: usa CERT (Certificado de nacimiento) con su número de certificado. Persona que se niega a dar CI: déjalo vacío (la búsqueda anti-duplicado no lo verá; anótalo en observaciones). Familia mudándose a otra comunidad: se empadrona en su localidad actual (una persona, una familia, un formulario). Lista sin familias: el botón verde "Registrar primera familia" está en el centro de la pantalla.'
      },
      {
        title: 'Checklist de cierre del día',
        items: [
          'KPI jefes/as == KPI familias (sin jefaturas huérfanas).',
          'Ninguna tarjeta en "Sin integrantes registrados".',
          'Necesidades cubiertas en las familias visitadas.',
          'Ante inconsistencias grandes contra el EDAN, observa el expediente con datos concretos (localidad + formulario #).'
        ]
      }
    ],
    hint: 'El manual de la ficha del evento y el del expediente AH explican qué pasa con estos datos aguas arriba (solicitudes y motor).',
    accent: '#15803D',
    end: true
  }
])

/* /MANUAL DEL EMPADRONAMIENTO */

onMounted(async () => {
  await store.cargarCatalogos()
  await recargar()
  await cargarEventoRida()
  await cargarNecesidades()
})
</script>

<style scoped>
/* Botón Manual: mismo color de acento que el modal del manual de empadronamiento (#A21CAF) */
.rida-btn-manual { background:#A21CAF; color:#fff; border:1px solid #A21CAF; font-weight:700; }
.rida-btn-manual:hover { background:#86198F; border-color:#86198F; color:#fff; }
.rida-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
}

/* ═══════ Cabecera ═══════ */
.rida-hero {
  background: var(--white);
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 20px 22px;
}
.hero-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px 28px;
  flex-wrap: wrap;
}
.hero-eyebrow {
  display: block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  color: var(--rida);
}
.hero-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--gray-800);
  margin: 4px 0 0;
}
.hero-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 6px;
}
.hero-chip {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--rida-light);
  color: var(--rida-dark);
  border: 1px solid #BAE6FD;
  font-size: 12px;
  font-weight: 700;
  font-family: monospace;
}
.hero-chip-gray {
  background: var(--gray-100);
  color: var(--gray-600);
  border-color: var(--gray-200);
}
.hero-derecha {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}
.hero-reportes {
  display: inline-flex;
  gap: 8px;
  flex-wrap: wrap;
}
.hero-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  flex-wrap: wrap;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--gray-100);
}
.hero-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 32px;
  margin: 0;
}
.hero-busqueda {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.hero-meta-item {
  padding-left: 14px;
  border-left: 2px solid var(--gray-200);
}
.hero-meta-item dt {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--gray-400);
}
.hero-meta-item dd {
  font-size: 13px;
  font-weight: 600;
  color: var(--gray-700);
  margin: 2px 0 0;
  white-space: nowrap;
}

/* ═══════ Avisos ═══════ */
.rida-toast {
  padding: 12px 16px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 600;
}
.rida-toast.ok { background: var(--success-light); color: var(--success-dark); }
.rida-toast.error { background: var(--danger-light); color: var(--danger-dark); }
.rida-alert {
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
}

/* ═══════ KPIs ═══════ */
.rida-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(138px, 1fr));
  gap: 10px;
}

/* ═══════ Acciones ═══════ */

/* ═══════ Sección familias ═══════ */
.rida-seccion {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 14px;
  flex-wrap: wrap;
}
.rida-seccion-texto h2 {
  font-size: 17px;
  font-weight: 800;
  color: var(--gray-800);
  margin: 0;
}
.rida-seccion-texto p {
  font-size: 12.5px;
  color: var(--gray-500);
  margin: 4px 0 0;
  max-width: 640px;
}
/* ═══════ Búsqueda ═══════ */
.result-count {
  font-size: 12px;
  font-weight: 600;
  color: var(--gray-400);
  white-space: nowrap;
}

/* ═══════ Botón RIDA ═══════ */
.btn-habilitar {
  background: var(--rida);
  color: var(--white);
}
.btn-habilitar:hover:not(:disabled) {
  background: var(--rida-dark);
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(41, 128, 185, 0.3);
}

/* ═══════ Familias ═══════ */
.rida-familias {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 14px;
}

/* ═══════ Vacío ═══════ */
.rida-empty-vacio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
  padding: 48px 20px;
  background: var(--bg-card);
  border: 1px dashed var(--gray-300);
  border-radius: var(--radius-md);
}
.rida-empty-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--rida-light);
  color: var(--rida);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.rida-empty-vacio h3 {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-700);
}
.rida-empty-vacio p {
  font-size: 13px;
  color: var(--gray-500);
  max-width: 340px;
}

@media (max-width: 768px) {
  .hero-top { flex-direction: column; align-items: flex-start; }
  .hero-derecha { justify-content: flex-start; }
  .hero-meta-item dd { white-space: normal; }
  .rida-seccion { flex-direction: column; align-items: flex-start; }
  .hero-busqueda { width: 100%; }
}
</style>
