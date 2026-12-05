<template>
  <div v-if="abierto" class="guia-overlay" @click.self="cerrar">
    <div class="guia-panel" role="dialog" aria-modal="true" :aria-label="cfg.nombre" :style="{ '--gc': cfg.color, '--gc-soft': cfg.colorSoft }">
      <!-- ═══ Cabecera ═══ -->
      <header class="guia-head">
        <span class="guia-icono" v-html="cfg.icono"></span>
        <div class="guia-titulos">
          <span class="guia-eyebrow">RIDA · Guía para iniciar</span>
          <h2>{{ cfg.nombre }}</h2>
          <p>{{ cfg.resumen }}</p>
        </div>
        <button type="button" class="guia-x" aria-label="Cerrar" @click="cerrar">✕</button>
      </header>

      <div class="guia-body">
        <!-- ═══ Estado actual (si ya hay expediente) ═══ -->
        <div v-if="expediente" class="guia-estado" :class="`guia-estado--${estadoClase}`">
          <strong>{{ cfg.nombre }}</strong>
          <span>Expediente #{{ expediente.idSolicitud }} · {{ estadoTexto }}</span>
          <span v-if="expediente.faltante" class="guia-faltante">
            Falta: {{ expediente.faltante }}
          </span>
        </div>

        <!-- ═══ Pasos del proceso ═══ -->
        <section class="guia-seccion">
          <h3><span class="seccion-n">1</span> Pasos que sigue este proceso</h3>
          <ol class="guia-pasos">
            <li v-for="(p, i) in cfg.pasos" :key="i" :class="{ actual: i + 1 === pasoActual }">
              <span class="paso-n">{{ i + 1 }}</span>
              <span class="paso-t">{{ p.texto }}</span>
              <span v-if="p.rol" class="paso-rol">{{ p.rol }}</span>
              <span v-if="i + 1 === pasoActual" class="paso-ahi">Estás aquí</span>
            </li>
          </ol>
        </section>

        <!-- ═══ Documentos iniciales ═══ -->
        <section class="guia-seccion">
          <h3>
            <span class="seccion-n">2</span> Documentos iniciales obligatorios
            <span v-if="puedeSubir && docs.length" class="doc-progreso">
              {{ subidosCount }}/{{ docsObligatorios.length }}
            </span>
          </h3>

          <p v-if="motor === 'RESPUESTA_INMEDIATA'" class="guia-nota">
            La instancia 1 de la UMEE no exige PDFs: el <strong>«Evento adverso»</strong> se registra
            como comando dentro del expediente. Los documentos (informe de necesidades,
            factibilidad, solicitudes de salida) se suben en las etapas siguientes del flujo.
          </p>

          <p v-if="!tieneEvento" class="guia-nota">
            Para crear el expediente y subir los documentos, inicia el proceso desde un
            <strong>evento RIDA</strong> (bandeja o búsqueda de eventos). Aquí tienes la referencia
            de pasos y requisitos.
          </p>

          <ul v-if="docs.length" class="guia-docs">
            <template v-for="d in docs" :key="d.idRequisito ?? d.nombre">
              <!-- Documentos consolidados (REHAB): cada sub-item es una fila independiente -->
              <template v-if="d.subItems.length">
                <li class="guia-doc guia-doc--seccion">
                  <div class="doc-info">
                    <span class="doc-nombre">{{ d.nombre }}</span>
                    <span class="doc-desc">{{ d.desc }}</span>
                  </div>
                  <div class="doc-accion">
                    <template v-if="d.repoDoc">
                      <span class="doc-ok doc-ok--repo" :title="d.repoInfo">✓ Ya en repositorio</span>
                      <label
                        v-if="d.esUploader && puedeSubir"
                        class="doc-btn doc-btn--ghost"
                        title="Solo quien lo subió puede reemplazarlo"
                      >
                        Reemplazar
                        <input type="file" accept="application/pdf,.pdf" hidden @change="reemplazarRepo(d, $event)" />
                      </label>
                    </template>
                  </div>
                </li>
                <li v-for="s in d.subItems" :key="s" class="guia-doc guia-doc--sub" :class="{ listo: d.subItemsSubidos.has(s) }">
                  <div class="doc-info">
                    <span class="doc-nombre">
                      {{ s }}
                      <em class="doc-obligatorio">obligatorio</em>
                    </span>
                  </div>
                  <div class="doc-accion">
                    <span v-if="d.subItemsSubidos.has(s)" class="doc-ok">✓ Subido</span>
                    <template v-else-if="puedeSubir && catalogoOk && !d.repoDoc">
                      <label class="doc-btn">
                        Subir PDF
                        <input type="file" accept="application/pdf,.pdf" hidden @change="onSubFile(d, s, $event)" />
                      </label>
                    </template>
                    <span v-else class="doc-pendiente">Pendiente</span>
                  </div>
                </li>
              </template>
              <!-- Documentos individuales (AH y otros): fila normal -->
              <li v-else class="guia-doc" :class="{ listo: d.listo }">
                <div class="doc-info">
                  <span class="doc-nombre">
                    {{ d.nombre }}
                    <em class="doc-obligatorio">obligatorio</em>
                  </span>
                  <span class="doc-desc">{{ d.desc }}</span>
                </div>
                <div class="doc-accion">
                  <template v-if="d.listo && d.repoDoc">
                    <span class="doc-ok doc-ok--repo" :title="d.repoInfo">✓ Ya en repositorio</span>
                    <label
                      v-if="d.esUploader && puedeSubir"
                      class="doc-btn doc-btn--ghost"
                      title="Solo quien lo subió puede reemplazarlo"
                    >
                      Reemplazar
                      <input type="file" accept="application/pdf,.pdf" hidden @change="reemplazarRepo(d, $event)" />
                    </label>
                  </template>
                  <span v-else-if="d.listo" class="doc-ok">✓ Subido</span>
                  <template v-else-if="puedeSubir && catalogoOk">
                    <label class="doc-btn">
                      {{ d.file ? 'Cambiar PDF' : 'Subir PDF' }}
                      <input type="file" accept="application/pdf,.pdf" hidden @change="onFile(d, $event)" />
                    </label>
                    <span v-if="d.file" class="doc-file" :title="d.file.name">{{ d.file.name }}</span>
                  </template>
                  <span v-else class="doc-pendiente">Pendiente</span>
                </div>
              </li>
            </template>
          </ul>
          <p v-else-if="cargando" class="doc-pendiente">Consultando documentos requeridos…</p>

          <p class="guia-fundamento">
            Fundamento: Ley N° 602 de Gestión de Riesgos · D.S. N° 2342, Art. 63 — toda solicitud
            de atención debe respaldarse con informe técnico (daños, necesidades y familias
            cuantificadas).
          </p>
        </section>

        <!-- ═══ Roles ═══ -->
        <section class="guia-seccion">
          <h3><span class="seccion-n">3</span> Quién interviene</h3>
          <div class="guia-roles">
            <span v-for="r in cfg.roles" :key="r.label" class="rol-chip">
              <strong>{{ r.label }}</strong> {{ r.fa }}
            </span>
          </div>
        </section>
      </div>

      <!-- ═══ Acciones ═══ -->
      <footer class="guia-foot">
        <div class="foot-left">
          <button type="button" class="btn-sec" @click="cerrar">Cancelar</button>
          <span v-if="cerrado" class="guia-error">Expediente cerrado: no se pueden modificar documentos.</span>
          <span v-else-if="errorText" class="guia-error">{{ errorText }}</span>
        </div>
        <div class="foot-cta">
          <!-- Ya enviado en curso: solo abrir -->
          <button
            v-if="expediente && !enEdicion"
            type="button"
            class="btn-pri"
            @click="abrirExpediente"
          >
            Abrir expediente #{{ expediente.idSolicitud }} →
          </button>

          <!-- Sin contexto de evento (listas): guiar hacia el evento -->
          <button
            v-else-if="!tieneEvento"
            type="button"
            class="btn-pri"
            @click="router.push('/sinagersat/rida/eventos'); cerrar()"
          >
            Iniciar desde un evento RIDA →
          </button>

          <template v-else>
            <button
              v-if="expediente"
              type="button"
              class="btn-sec"
              @click="abrirExpediente"
            >
              Abrir sin subir
            </button>
            <button
              type="button"
              class="btn-pri"
              :disabled="cargando || (catalogoOk && faltanDocs)"
              :title="catalogoOk && faltanDocs ? 'Sube primero los documentos obligatorios' : ''"
              @click="continuar"
            >
              {{ enviando ? 'Enviando…' : ctaLabel }}
            </button>
            <span v-if="progreso" class="guia-progreso">{{ progreso }}</span>
          </template>
        </div>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { solicitudesService } from '../../api/solicitudes'
import { procesosService } from '../../api/procesos'
import type { ProcesoBandeja } from '../../api/procesos'
import { umeeService } from '../../api/umee'
import { umeePuenteService } from '../../api/respuestaInmediata'
import { repositorioService, type RepositorioDoc } from '../../api/repositorio'
import { useAuthStore } from '../../stores/auth'
import { useRidaEventosStore } from '../../stores/ridaEventos'
import { GUIAS, descPara, FALLBACK_DOCS, repoDocsDeEvento, repoDocParaRequisito, uploaderDeRepoDoc, nombreDeRepoDoc, fechaDeRepoDoc } from '../../utils/guiaRida'

type Motor = 'AYUDA_HUMANITARIA' | 'RESPUESTA_INMEDIATA' | 'REHABILITACION_INSUMOS'

const props = defineProps<{
  abierto: boolean
  motor: Motor
  idEventoRida: number
  /** EDAN del que nace el RIDA (para revisar documentos ya respaldados). */
  idEdan?: number | null
  /** Solicitud AH ya resuelta por la vista (evita re-consultar). */
  expedienteAh?: number | null
}>()

const auth = useAuthStore()
const store = useRidaEventosStore()

const emit = defineEmits<{
  (e: 'update:abierto', v: boolean): void
  (e: 'abrir-subida'): void
  (e: 'actualizado'): void
}>()

const router = useRouter()

/* ═══ Contenido de la guía compartido con GuiaInline (utils/guiaRida.ts) ═══ */
interface DocCfg {
  nombre: string; desc: string; instancia: number
  idRequisito: number | null; idTipoDocumento: number | null
  file: File | null; listo: boolean
  /** Doc del repositorio (evento/EDAN) que ya satisface este requisito. */
  repoDoc: RepositorioDoc | null
  /** Quién lo subió: solo ese usuario puede reemplazarlo (MD: cadena cerrada = nadie). */
  esUploader: boolean
  repoInfo: string
  /** Sub-documentos agrupados dentro de este PDF consolidado (solo informativo). */
  subItems: string[]
  /** Sub-documentos ya subidos individualmente. */
  subItemsSubidos: Set<string>
  subiendo: boolean
  error: string
}

const cfg = computed(() => GUIAS[props.motor])

/** En las listas puede abrirse sin evento RIDA (idEventoRida=0): guía informativa. */
const tieneEvento = computed(() => Number(props.idEventoRida) > 0)

/* ═══ Expediente y documentos ═══ */
const expediente = ref<ProcesoBandeja | null>(null)
const docs = ref<DocCfg[]>([])
const cargando = ref(false)
const catalogoOk = ref(true)
const errorText = ref('')

const estadoGlobal = computed(() => (expediente.value?.estadoGlobal || expediente.value?.etapa || '').toUpperCase())
/**
 * El expediente admite crear/subir mientras no haya entrado al motor: sin
 * expediente, sin etapa, en `BORRADOR` o en `ENVIADA` (creado pero aún sin
 * enviar). Al iniciar el motor pasa a `EN_APROBACION` y la guía solo abre.
 */
const enEdicion = computed(() => {
  if (!expediente.value) return true
  const e = estadoGlobal.value
  return !e || e === 'BORRADOR' || e === 'ENVIADA'
})
/** Sub-documentos agrupados dentro de un PDF consolidado (solo informativo). */
function subItemsPara(nombre: string): string[] {
  const n = nombre.toLowerCase()
  if (n.includes('documentación inicial') || n.includes('documentacion inicial')) {
    return [
      'Formulario EDAN del municipio (daños a infraestructura y vías)',
      'Informe técnico del municipio (descripción de daños)',
      'Informe legal del municipio (fundamento jurídico)',
      'Informe técnico financiero (costos de rehabilitación)',
      'Certificación presupuestaria del municipio',
      'Declaratoria de desastre del municipio'
    ]
  }
  if (n.includes('documentación social') || n.includes('documentacion social')) {
    return [
      'Fotograma del evento (fotos de daños)',
      'Lista de familias damnificadas',
      'Solicitud MAE (Ministerio de Medio Ambiente y Agua)'
    ]
  }
  return []
}
const cerrado = computed(() =>
  ['CERRADA', 'APROBADA'].includes(estadoGlobal.value)
)

/** Editable mientras no haya entrado al motor. */
const puedeSubir = computed(() => enEdicion.value && tieneEvento.value && !cerrado.value)

const docsObligatorios = computed(() => docs.value.filter((d) => d.instancia === 1))
const subidosCount = computed(() => docsObligatorios.value.filter((d) => d.listo || d.file).length)
const faltanDocs = computed(() => docsObligatorios.value.some((d) => !d.listo && !d.file))

const estadoTexto = computed(() => {
  const e = estadoGlobal.value
  if (!e || e === 'BORRADOR') return 'En borrador — pendiente de envío'
  if (e === 'ENVIADA') return 'Enviada · pendiente de iniciar aprobación'
  if (e === 'EN_REVISION') return 'En revisión departamental'
  if (e === 'OBSERVADA' || e === 'DEVUELTA') return 'Observada · requiere corrección'
  if (e === 'VALIDADA' || e === 'POR_INICIAR') return 'Validada · falta iniciar el motor'
  if (e === 'EN_APROBACION') return 'En aprobación del motor'
  if (e === 'RECHAZADA') return 'Rechazada'
  if (e === 'CERRADA' || e === 'APROBADA') return 'Cerrada'
  return e
})
const estadoClase = computed(() => {
  const e = estadoGlobal.value
  if (e === 'OBSERVADA' || e === 'DEVUELTA' || e === 'RECHAZADA') return 'warn'
  if (e === 'CERRADA' || e === 'APROBADA') return 'ok'
  if (e === 'EN_APROBACION' || e === 'ENVIADA' || e === 'EN_REVISION' || e === 'VALIDADA') return 'info'
  return 'draft'
})
const pasoActual = computed(() => {
  if (!expediente.value) return 1
  const e = estadoGlobal.value
  if (!e || e === 'BORRADOR') return props.motor === 'RESPUESTA_INMEDIATA' ? 2 : 1
  if (e === 'ENVIADA' || e === 'EN_REVISION') return 3
  if (e === 'OBSERVADA' || e === 'DEVUELTA') return 1
  if (e === 'VALIDADA' || e === 'POR_INICIAR') return props.motor === 'RESPUESTA_INMEDIATA' ? 3 : 4
  if (e === 'EN_APROBACION') return 5
  return 6
})

const ctaLabel = computed(() => {
  if (!docs.value.length && catalogoOk.value) {
    return expediente.value ? 'Enviar y abrir expediente' : 'Crear, enviar y abrir expediente'
  }
  if (props.motor === 'RESPUESTA_INMEDIATA') {
    return expediente.value ? 'Enviar y abrir expediente' : 'Crear, enviar y abrir expediente'
  }
  return expediente.value ? 'Subir documentos y enviar' : 'Crear, subir y enviar'
})

/* ═══ Carga al abrir ═══ */
async function cargar() {
  cargando.value = true
  errorText.value = ''
  expediente.value = null
  if (!tieneEvento.value) {
    /* Sin contexto de evento (listas): solo guía informativa, no se resuelve expediente. */
  } else try {
    const r = await procesosService.listar({ motor: props.motor, idEventoRida: props.idEventoRida, todos: true })
    expediente.value =
      props.motor === 'AYUDA_HUMANITARIA' && props.expedienteAh
        ? r.rows.find((p) => p.idSolicitud === props.expedienteAh) || r.rows[0] || null
        : r.rows[0] || null
  } catch {
    expediente.value = props.expedienteAh
      ? ({ idSolicitud: props.expedienteAh, motor: props.motor, etapa: '', estadoGlobal: '' } as any)
      : null
  }

  // Fallback: un borrador puede no aparecer en /rida/procesos → consultar la fuente del motor.
  if (tieneEvento.value && !expediente.value) {
    try {
      if (props.motor === 'RESPUESTA_INMEDIATA') {
        const u = await umeeService.listar({ idEventoRida: props.idEventoRida })
        const first = (u.rows || [])[0] as any
        const idSol = first?.idSolicitud ?? first?.idExpediente ?? first?.id
        if (idSol) {
          expediente.value = {
            ...(first || {}), idSolicitud: idSol, motor: props.motor,
            etapa: first?.etapa || 'BORRADOR', estadoGlobal: first?.estadoGlobal || ''
          } as any
        }
      } else {
        const pg = await solicitudesService.listar({ idEventoRida: props.idEventoRida, idModalidad: cfg.value.idModalidad })
        const first = pg.rows[0]
        if (first) {
          expediente.value = {
            idSolicitud: first.idSolicitud, motor: props.motor,
            etapa: (first as any).etapa || '', estadoGlobal: (first as any).etapa || ''
          } as any
        }
      }
    } catch { /* no existe todavía: guía en modo "por iniciar" */ }
  }

  // Documentos del catálogo + repositorio (evento + EDAN) en paralelo.
  let requisitos: any[] = []
  let repoDocs: RepositorioDoc[] = []
  try {
    [requisitos, repoDocs] = await Promise.all([
      solicitudesService.requisitos(cfg.value.idModalidad),
      repoDocsDeEvento(tieneEvento.value ? props.idEventoRida : null, props.idEdan)
    ])
  } catch { requisitos = []; repoDocs = [] }

  catalogoOk.value = requisitos.length > 0
  const IDS_BLOQUEANTES_AH = new Set([6, 74, 2, 3, 18])
  let docsApi = requisitos.filter((x) => x.esDocumento && Number(x.instancia) === 1)
  // Ayuda Humanitaria: en la guía solo se muestran los 5 documentos del modal;
  // el resto se gestiona después en la vista de detalle.
  if (props.motor === 'AYUDA_HUMANITARIA') {
    const filtrados = docsApi.filter((x: any) => x.idTipoDocumento != null && IDS_BLOQUEANTES_AH.has(Number(x.idTipoDocumento)))
    if (filtrados.length > 0) docsApi = filtrados
    // "Formulario RIDA" (id 74) contiene el listado de personas damnificadas del RIDA;
    // si el catalogo no lo devuelve, se agrega manualmente para que se pueda subir.
    if (!docsApi.some((x: any) => Number(x.idTipoDocumento) === 74)) {
      docsApi.push({ nombrePaso: 'Formulario RIDA', idRequisito: null, idTipoDocumento: 74, esDocumento: true, instancia: 1 })
    }
  }
  const mkDoc = (nombre: string, desc: string, idRequisito: number | null, idTipoDocumento: number | null): DocCfg => {
    const repoDoc = idTipoDocumento ? repoDocParaRequisito({ idTipoDocumento }, repoDocs) : null
    return {
      nombre, desc, instancia: 1, idRequisito, idTipoDocumento,
      file: null, listo: !!repoDoc,
      repoDoc,
      esUploader: !!repoDoc && uploaderDeRepoDoc(repoDoc!) === auth.userId,
      repoInfo: repoDoc ? `${nombreDeRepoDoc(repoDoc)} · ${fechaDeRepoDoc(repoDoc)}` : '',
      subItems: subItemsPara(nombre),
      subItemsSubidos: new Set(),
      subiendo: false,
      error: ''
    }
  }
  docs.value = docsApi.length
    ? docsApi.map((x) => mkDoc(x.nombrePaso, descPara(x.nombrePaso), x.idRequisito, x.idTipoDocumento ?? null))
    : catalogoOk.value
      ? []
      : FALLBACK_DOCS[props.motor].map((d) => mkDoc(d.nombre, d.desc, null, null))

  // ¿Qué documentos ya están subidos en el expediente (borrador previo)?
  const idSol = expediente.value?.idSolicitud
  if (idSol) {
    try {
      const cl = props.motor === 'RESPUESTA_INMEDIATA'
        ? await umeeService.checklist(idSol)
        : await solicitudesService.checklist(idSol)
      for (const d of docs.value) {
        const hit = cl.find((c: any) => c.idRequisito === d.idRequisito)
        d.listo = d.listo || !!hit?.completado || !!hit?.idSolicitudDocumento
      }
    } catch { /* sin checklist: todo pendiente */ }
  }
  cargando.value = false
}

watch(() => [props.abierto, props.motor], ([ab]) => { if (ab) void cargar() }, { immediate: true })



/* ═══ Acciones ═══ */
function cerrar() { emit('update:abierto', false) }

function navegar(idSol: number) {
  if (props.motor === 'AYUDA_HUMANITARIA') {
    router.push(`/sinagersat/rida/evento/${props.idEventoRida}/ayuda-humanitaria?solicitud=${idSol}`)
  } else if (props.motor === 'RESPUESTA_INMEDIATA') {
    router.push(`/sinagersat/umee/expediente/${idSol}`)
  } else {
    router.push(`/sinagersat/proceso/${idSol}`)
  }
}

function abrirExpediente() {
  const e = expediente.value
  if (!e) return
  navegar(e.idSolicitud)
  cerrar()
}

function onFile(d: DocCfg, ev: Event) {
  const f = (ev.target as HTMLInputElement).files?.[0]
  if (f) { d.file = f; if (!d.listo) d.listo = false }
}

/** Sube un sub-documento al requisito consolidado del padre. */
async function onSubFile(d: DocCfg, sub: string, ev: Event) {
  const f = (ev.target as HTMLInputElement).files?.[0]
  if (!f) return
  // Subir este sub-documento al requisito consolidado del padre
  d.subiendo = true
  d.error = ''
  ;(async () => {
    try {
      const idSol = await asegurarExpediente()
      if (!idSol) throw new Error('No se pudo crear la solicitud.')
      await solicitudesService.subirDocumento(idSol, {
        file: f,
        idRequisito: d.idRequisito!,
        fechaDocumento: new Date().toISOString().slice(0, 10),
        nombreDocumento: f.name.replace(/\.[^.]+$/, '')
      })
      d.listo = true
      d.subItemsSubidos.add(sub)
      store.notificar(`${sub} subido correctamente.`, 'ok')
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.message || 'Error al subir el documento.'
      store.notificar(msg, 'error')
    } finally {
      d.subiendo = false
    }
  })()
}

/** Reemplaza un doc que ya está en el repositorio (solo el uploader, en BORRADOR). */
async function reemplazarRepo(d: DocCfg, ev: Event) {
  const file = (ev.target as HTMLInputElement).files?.[0]
  if (!file || !d.repoDoc || !d.idTipoDocumento) return
  const repoDoc = d.repoDoc
  const idTipo = Number(d.idTipoDocumento)
  const nombre = file.name.replace(/\.[^.]+$/, '')
  const hoy = new Date().toISOString().slice(0, 10)
  try {
    if (repoDoc.id_edan || repoDoc.idEdan) {
      await repositorioService.subirDocumento({
        idEdan: Number(repoDoc.id_edan ?? repoDoc.idEdan),
        file, idTipoDocumento: idTipo, nombreDocumento: nombre,
        fechaDocumento: hoy
      })
    } else {
      await repositorioService.subirDocumentoEventoRida({
        idEventoRida: Number(repoDoc.id_evento_rida ?? repoDoc.idEventoRida ?? props.idEventoRida),
        file, idTipoDocumento: idTipo, nombreDocumento: nombre,
        fechaDocumento: hoy
      })
    }
    // Recargar repo docs para actualizar metadata
    const repoDocs = await repoDocsDeEvento(
      tieneEvento.value ? props.idEventoRida : null,
      props.idEdan
    )
    const nuevo = repoDocParaRequisito({ idTipoDocumento: idTipo }, repoDocs)
    d.repoDoc = nuevo
    d.repoInfo = nuevo ? `${nombreDeRepoDoc(nuevo)} · ${fechaDeRepoDoc(nuevo)}` : d.repoInfo
    d.listo = !!nuevo
    d.file = null
  } catch (e: any) {
    const msg = e?.response?.data?.detail || e?.message || 'No se pudo reemplazar el documento.'
    alert(msg)
  }
}

/** Crea el expediente si no existe (UMEE usa su propio endpoint; AH/REHAB, solicitudes). */
async function asegurarExpediente(): Promise<number | null> {
  if (expediente.value?.idSolicitud) return expediente.value.idSolicitud
  let nueva: any = null
  if (props.motor === 'RESPUESTA_INMEDIATA') {
    nueva = await umeeService.crear({ idEventoRida: props.idEventoRida })
  } else {
    nueva = await solicitudesService.crear({ idEventoRida: props.idEventoRida, idModalidad: cfg.value.idModalidad })
  }
  const idSol = nueva?.idSolicitud ?? nueva?.idUmee ?? nueva?.id ?? null
  if (idSol) {
    const etapa = String(nueva?.etapa ?? 'BORRADOR').toUpperCase()
    expediente.value = { ...(expediente.value as any), idSolicitud: idSol, motor: props.motor, etapa, estadoGlobal: etapa }
  }
  return idSol
}

async function subirPendientes(idSol: number) {
  const hoy = new Date().toISOString().slice(0, 10)
  const pendientes = docs.value.filter((d) => d.file && !d.listo && d.idRequisito)
  let i = 0
  for (const d of docs.value) {
    if (!d.file || d.listo || !d.idRequisito) continue
    i++
    progreso.value = `Subiendo documento ${i} de ${pendientes.length}: ${d.nombre}…`
    if (props.motor === 'RESPUESTA_INMEDIATA') {
      const fd = new FormData()
      fd.append('file', d.file)
      fd.append('id_requisito', String(d.idRequisito))
      fd.append('id_tipo_documento', String(d.idTipoDocumento ?? ''))
      await umeeService.subirDocumento(idSol, fd)
    } else {
      await solicitudesService.subirDocumento(idSol, {
        file: d.file,
        idRequisito: d.idRequisito,
        fechaDocumento: hoy,
        nombreDocumento: d.file.name.replace(/\.[^.]+$/, '')
      })
    }
    d.listo = true
    d.file = null
  }
}

const enviando = ref(false)
const progreso = ref('')

/** Extrae el mensaje real del backend (409/403 incluidos) sin ocultarlo. */
function mensajeError(e: any, fallback: string): string {
  const detail = e?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d?.msg || JSON.stringify(d)).join(' · ')
  }
  return typeof detail === 'string' ? detail : (e?.message || fallback)
}

/** AH/REHAB usan `POST /solicitudes/{id}/enviar`; UMEE su puente propio. */
async function enviarExpediente(idSol: number) {
  if (props.motor === 'RESPUESTA_INMEDIATA') {
    await umeePuenteService.enviar(idSol)
  } else {
    await solicitudesService.transicion(idSol, 'enviar')
  }
}

async function continuar() {
  if (enviando.value || cargando.value) return
  enviando.value = true
  errorText.value = ''
  progreso.value = 'Creando expediente…'
  try {
    const idSol = await asegurarExpediente()
    if (!idSol) throw new Error('No se pudo crear el expediente.')
    progreso.value = 'Subiendo documentos…'
    await subirPendientes(idSol)
    /* El envío valida/inicia el motor en una sola llamada. Si falla, se muestra
       el motivo real y no se navega: el usuario puede completar y reintentar. */
    progreso.value = 'Enviando e iniciando aprobación…'
    await enviarExpediente(idSol)
    navegar(idSol)
    cerrar()
  } catch (e: any) {
    errorText.value = mensajeError(e, 'No se pudo completar la acción.')
  } finally {
    enviando.value = false
    progreso.value = ''
    emit('actualizado')
  }
}
</script>

<style scoped>
.guia-overlay {
  position: fixed; inset: 0; z-index: 1200;
  background: rgba(15, 23, 42, 0.55);
  display: flex; align-items: center; justify-content: center;
  padding: 18px;
}
.guia-panel {
  width: min(920px, 100%); max-height: 92vh;
  display: flex; flex-direction: column;
  background: #fff; border-radius: 12px; overflow: hidden;
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.35);
}
.guia-head {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 16px 18px; background: var(--gc-soft);
  border-bottom: 1px solid var(--gray-200);
}
.guia-icono {
  width: 44px; height: 44px; border-radius: 10px; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: #fff; color: var(--gc); border: 1px solid var(--gc);
}
.guia-titulos { flex: 1; min-width: 0; }
.guia-eyebrow { font-size: 10.5px; font-weight: 800; letter-spacing: .7px; text-transform: uppercase; color: var(--gc); }
.guia-titulos h2 { margin: 2px 0 3px; font-size: 18px; font-weight: 800; color: var(--gray-900); }
.guia-titulos p { margin: 0; font-size: 12.5px; color: var(--gray-600); line-height: 1.45; }
.guia-x {
  border: 0; background: transparent; font-size: 15px; cursor: pointer;
  color: var(--gray-500); padding: 4px 6px; border-radius: 6px;
}
.guia-x:hover { background: rgba(0, 0, 0, 0.06); }

.guia-body { padding: 14px 18px; overflow-y: auto; display: flex; flex-direction: column; gap: 16px; }

.guia-estado {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px;
  padding: 9px 13px; border-radius: 9px; font-size: 12.5px;
  border: 1px solid var(--gray-200); background: var(--gray-50); color: var(--gray-700);
}
.guia-estado strong { font-size: 12px; text-transform: uppercase; letter-spacing: .4px; }
.guia-estado--info { background: #EFF6FF; border-color: #BFDBFE; color: #1D4ED8; }
.guia-estado--warn { background: #FFFBEB; border-color: #FDE68A; color: #92400E; }
.guia-estado--ok { background: #F0FDF4; border-color: #BBF7D0; color: #166534; }
.guia-estado--draft { background: var(--gray-50); border-color: var(--gray-300); }
.guia-faltante { flex-basis: 100%; font-size: 12px; opacity: .9; }

.guia-seccion h3 {
  display: flex; align-items: center; gap: 8px;
  margin: 0 0 8px; font-size: 13.5px; font-weight: 800; color: var(--gray-800);
}
.seccion-n {
  width: 18px; height: 18px; border-radius: 50%; flex-shrink: 0;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--gray-900); color: #fff; font-size: 11px;
}

.guia-pasos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.guia-pasos li {
  display: flex; align-items: baseline; gap: 9px;
  padding: 7px 10px; border-radius: 8px; font-size: 12.5px; color: var(--gray-700);
  border: 1px solid transparent;
}
.guia-pasos li.actual { background: var(--gc-soft, #EFF6FF); border-color: #DBEAFE; color: var(--gray-900); }
.paso-n {
  width: 20px; height: 20px; border-radius: 50%; flex-shrink: 0; align-self: center;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--gray-100); color: var(--gray-600); font-size: 11px; font-weight: 800;
}
li.actual .paso-n { background: var(--gc, #2563eb); color: #fff; }
.paso-t { flex: 1; line-height: 1.4; }
.paso-rol {
  font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px;
  background: var(--gray-100); color: var(--gray-600); white-space: nowrap;
}
.paso-ahi { font-size: 10px; font-weight: 800; color: var(--gc, #2563eb); text-transform: uppercase; letter-spacing: .4px; white-space: nowrap; }

.guia-docs { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.guia-doc {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 10px 12px; border: 1px solid var(--gray-200); border-radius: 9px; background: #fff;
}
.guia-doc.listo { border-color: #BBF7D0; background: #F0FDF4; }
.guia-doc--seccion {
  background: var(--gray-50); border-style: dashed; border-color: var(--gray-300);
  padding: 8px 12px;
}
.guia-doc--seccion .doc-nombre { font-size: 12px; color: var(--gray-600); }
.guia-doc--sub { margin-left: 0; border-left: 3px solid var(--gc, #2563eb); }
.doc-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.doc-nombre { font-size: 12.5px; font-weight: 700; color: var(--gray-800); display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.doc-nombre em { font-style: normal; font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .4px; padding: 1px 7px; border-radius: 999px; }
.doc-obligatorio { background: #FEE2E2; color: #B91C1C; }
.doc-opcional { background: var(--gray-100); color: var(--gray-600); }
.doc-desc { font-size: 11.5px; color: var(--gray-500); line-height: 1.4; }
.doc-subs {
  margin: 4px 0 0 0; padding: 0 0 0 16px;
  font-size: 11px; color: var(--gray-600); line-height: 1.5;
  list-style: disc;
}
.doc-subs li { padding: 0; }
.doc-accion { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.doc-ok { font-size: 11.5px; font-weight: 800; color: #16A34A; }
.doc-ok--repo { color: #1D4ED8; }
.doc-pendiente { font-size: 11px; color: var(--gray-400); font-weight: 600; }
.doc-btn {
  font-size: 11.5px; font-weight: 700; padding: 5px 12px; border-radius: 7px; cursor: pointer;
  border: 1px solid var(--gc, #2563eb); color: var(--gc, #2563eb); background: #fff; white-space: nowrap;
}
.doc-btn:hover { background: var(--gc-soft, #EFF6FF); }
.doc-btn--ghost { border-color: var(--gray-300); color: var(--gray-600); }
.doc-btn--ghost:hover { background: var(--gray-100); border-color: var(--gray-400); }
.doc-file { font-size: 11px; color: var(--gray-600); max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.guia-nota { margin: 0 0 8px; font-size: 12px; color: var(--gray-600); background: var(--gray-50); border: 1px dashed var(--gray-300); border-radius: 8px; padding: 9px 12px; line-height: 1.5; }
.guia-fundamento { margin: 10px 0 0; font-size: 11px; color: var(--gray-500); line-height: 1.45; border-left: 3px solid var(--gray-200); padding-left: 9px; }
.doc-progreso { margin-left: auto; font-size: 11px; font-weight: 800; color: var(--gc, #2563eb); background: var(--gc-soft, #EFF6FF); padding: 2px 9px; border-radius: 999px; }

.guia-roles { display: flex; flex-wrap: wrap; gap: 7px; }
.rol-chip {
  font-size: 11.5px; padding: 5px 11px; border-radius: 999px;
  background: var(--gray-50); border: 1px solid var(--gray-200); color: var(--gray-600);
}
.rol-chip strong { color: var(--gray-800); }

.guia-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 18px; border-top: 1px solid var(--gray-200); background: var(--gray-50);
}
.foot-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
.foot-cta { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
.guia-error { font-size: 11.5px; color: #B91C1C; background: #FEE2E2; border: 1px solid #FECACA; padding: 3px 10px; border-radius: 7px; }
.guia-progreso { font-size: 11.5px; color: var(--gc, #2563eb); background: var(--gc-soft, #EFF6FF); border: 1px solid var(--gc, #2563eb); padding: 3px 10px; border-radius: 7px; font-weight: 600; }
.btn-sec {
  font-size: 12.5px; font-weight: 600; padding: 8px 15px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--gray-300); background: #fff; color: var(--gray-700);
}
.btn-sec:hover { background: var(--gray-100); }
.btn-pri {
  font-size: 12.5px; font-weight: 700; padding: 8px 16px; border-radius: 8px; cursor: pointer;
  border: 0; background: var(--gc, #2563eb); color: #fff;
}
.btn-pri:disabled { opacity: .5; cursor: not-allowed; }
</style>
