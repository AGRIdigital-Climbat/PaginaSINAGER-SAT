<template>
  <div class="sinb-recomendacion-detalle">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Recomendaciones · SIN-B</p>
        <h1 class="sinb-page-title">{{ det.titulo }}</h1>
        <p class="sinb-page-sub">{{ det.subtitulo }}</p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <router-link v-if="escritura" :to="enlaceEditar" class="btn btn-ghost btn-sm">Editar</router-link>
        <router-link to="/sinb/recomendaciones" class="btn btn-ghost btn-sm">← Volver</router-link>
      </div>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">No se pudo cargar la recomendación</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="recargar">Reintentar</button>
    </div>

    <div v-else-if="cargando" class="empty-state">
      <p class="empty-state-text">Cargando recomendación…</p>
    </div>

    <template v-else>
      <div class="det-grid">
        <!-- Foto del bioindicador observado -->
        <figure class="det-media">
          <img v-if="foto" :src="foto" :alt="det.indicador" />
          <div v-else class="det-fallback">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span>Sin foto del bioindicador</span>
          </div>
          <figcaption>
            <span class="det-chip">{{ det.indicador }}</span>
            <router-link
              v-if="det.idIndicador"
              :to="`/sinb/bioindicadores/indicador/${encodeURIComponent(det.idIndicador)}`"
              class="det-ficha"
            >Ver ficha del bioindicador →</router-link>
          </figcaption>
        </figure>

        <!-- Datos de la recomendación -->
        <div class="det-panel">
          <div class="det-datos">
            <div><p class="det-label">Categoría</p><p class="det-valor">{{ det.categoria }}</p></div>
            <div><p class="det-label">Comunidad</p><p class="det-valor">{{ det.comunidad }}</p></div>
            <div><p class="det-label">Municipio</p><p class="det-valor">{{ det.municipio }}</p></div>
            <div><p class="det-label">Fecha</p><p class="det-valor">{{ det.fecha }}</p></div>
            <div><p class="det-label">Participantes</p><p class="det-valor">{{ det.participantes }}</p></div>
            <div><p class="det-label">Estado</p><p class="det-valor">{{ det.estado }}</p></div>
          </div>

          <div class="det-texto">
            <p class="det-label">Texto de la recomendación</p>
            <p class="det-texto-cuerpo">{{ det.texto }}</p>
          </div>

          <div class="wizard-nav">
            <router-link to="/sinb/recomendaciones" class="btn btn-ghost">← Volver a la lista</router-link>
            <div class="wiz-nav-right">
              <template v-if="escritura">
                <router-link :to="enlaceEditar" class="btn btn-ghost">Editar</router-link>
                <button type="button" class="btn btn-primary" :disabled="eliminando" @click="eliminar">
                  {{ eliminando ? 'Eliminando…' : 'Eliminar' }}
                </button>
              </template>
              <p v-else class="wiz-falta-ok">Su rol no tiene permisos de edición ni de eliminación.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Comentarios -->
      <div class="wiz-card com-card">
        <p class="sinb-kicker">Comentarios</p>
        <p class="com-sub">Aportes de otros usuarios sobre esta recomendación.</p>

        <div v-if="errorCom" class="wiz-error">{{ errorCom }}</div>

        <div class="com-search">
          <input
            type="text"
            class="input"
            v-model="filtroTexto"
            placeholder="Filtrar comentarios por texto…"
            @keyup.enter="buscarComentarios"
          />
          <button type="button" class="btn btn-ghost btn-sm" :disabled="cargandoCom" @click="buscarComentarios">Buscar</button>
          <button v-if="filtroTexto" type="button" class="btn btn-ghost btn-sm" @click="filtroTexto = ''; listarComentarios()">Quitar filtro</button>
        </div>

        <div v-if="cargandoCom" class="empty-state" style="padding:18px">
          <p class="empty-state-text">Cargando comentarios…</p>
        </div>

        <ul v-else-if="comentarios.length" class="com-lista">
          <li v-for="(c, i) in comentarios" :key="claveComentario(c, i)" class="com-item">
            <div class="com-cab">
              <span class="com-autor">{{ autorComentario(c) }}</span>
              <span class="com-fecha">{{ fechaComentario(c) }}</span>
            </div>
            <p class="com-texto">{{ textoComentario(c) }}</p>
          </li>
        </ul>

        <p v-else class="com-vacio">
          {{ filtroTexto ? 'Ningún comentario coincide con el texto buscado.' : 'Esta recomendación todavía no tiene comentarios.' }}
        </p>

        <!-- Alta de comentario (sólo quien puede escribir) -->
        <div v-if="escritura" class="wiz-field com-form">
          <label>Añadir comentario <span class="req">*</span></label>
          <textarea
            class="input"
            rows="3"
            v-model="nuevoComentario"
            placeholder="Ej. Coincide con lo que vimos en la siembra de enero."
          ></textarea>
          <p class="hint">Queda registrado con el usuario de su sesión. Ej. “Coincide con lo que vimos en la siembra de enero”.</p>
          <p class="wiz-falta" v-if="enviandoCom && !nuevoComentario.trim()">Para publicar le falta: <strong>Comentario</strong></p>
          <p class="wiz-falta wiz-falta-ok" v-else-if="!enviandoCom">✓ Listo para publicar</p>
          <button type="button" class="btn btn-primary" :disabled="enviandoCom || !nuevoComentario.trim()" @click="publicarComentario">
            {{ enviandoCom ? 'Publicando…' : 'Publicar comentario' }}
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  obtenerRecomendacion,
  eliminarRecomendacion,
  listarComentariosRecomendacion,
  crearComentarioRecomendacion
} from '../../api/recomendaciones'
import { listarTodoCatalogo } from '../../api/catalogos'
import { listarEvidencias } from '../../api/galeria'
import { sinbDownloadUrl } from '../../api/client'
import { mensajeError } from '../../api/env'
import { useSinbAuthStore } from '../../stores/auth'
import { puedeEscribir } from '../../utils/roles'

/* ═══ C9 — Detalle de recomendación (/sinb/recomendaciones/:id).
    GET /sinb/recomendacion-local/{id}                  → ficha (schema `{}`: lectura defensiva)
    GET /sinb/recomendacion-local/{id}/comentarios[?texto=]
    POST /sinb/recomendacion-local/{id}/comentarios?texto=…
    DELETE /sinb/recomendacion-local/{id}
    La foto es la primera evidencia del bioindicador (GET /sinb/galeria/evidencias).
    Editar/Eliminar/comentar sólo con `puedeEscribir`. ═══ */

const route = useRoute()
const router = useRouter()
const auth = useSinbAuthStore()

const id = computed(() => String(route.params.id ?? ''))

const cargando = ref(false)
const eliminando = ref(false)
const error = ref('')

const detalle = ref<any>(null)
const indicadores = ref<any[]>([])
const foto = ref('')

const cargandoCom = ref(false)
const enviandoCom = ref(false)
const errorCom = ref('')
const comentarios = ref<any[]>([])
const filtroTexto = ref('')
const nuevoComentario = ref('')

const escritura = computed(() => puedeEscribir(auth.idRol))
const enlaceEditar = computed(() => `/sinb/recomendaciones/${encodeURIComponent(id.value)}/editar`)

/* ─────────────── Lectura defensiva de la ficha ─────────────── */
function texto(v: any, alt = '—'): string {
  return v != null && v !== '' ? String(v) : alt
}

function nombreDe(o: any): string {
  if (o == null || o === '') return ''
  if (typeof o !== 'object') return String(o)
  for (const k of ['nombre', 'nombre_comun', 'nombre_cientifico', 'codigo', 'descripcion']) {
    const v = o[k]
    if (v != null && v !== '') return String(v)
  }
  return ''
}

function fecha(v: any): string {
  if (!v) return 'Sin fecha'
  try {
    return new Date(String(v)).toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return String(v)
  }
}

function participantes(a: any): string {
  const p = a?.participantes
  if (Array.isArray(p) && p.length) {
    return p
      .map((x: any) => (typeof x === 'object' ? (x?.nombre ?? x?.nombres ?? JSON.stringify(x)) : String(x)))
      .join(' · ')
  }
  if (typeof p === 'string' && p.trim()) return p
  return 'Sin participantes registrados'
}

const det = computed(() => {
  const a: any = detalle.value ?? {}
  const idInd = String(a.id_indicador_natural ?? (a.indicador_natural && typeof a.indicador_natural === 'object' ? a.indicador_natural.id : '') ?? '')
  const fila = idInd ? indicadores.value.find((x: any) => String(x?.id ?? '') === idInd) : null

  const catRel = a.categoria_recomendacion ?? a.categoria
  const catNombre = catRel && typeof catRel === 'object' ? nombreDe(catRel) : (catRel != null && catRel !== '' ? String(catRel) : '')
  const catId = String(a.id_categoria ?? (catRel && typeof catRel === 'object' ? catRel.id : '') ?? '')

  const nombreIndicador = nombreDe(a.indicador_natural ?? a.indicador) || nombreDe(fila) || (idInd ? 'Bioindicador' : 'Sin bioindicador')
  const tituloRec = texto(a.titulo ?? a.nombre, 'Recomendación sin título')

  const partesTerritorio: string[] = []
  const mun = a.nombre_municipio ?? (a.municipio && typeof a.municipio === 'object' ? a.municipio.nombre : a.municipio) ?? a.id_municipio
  const com = a.nombre_comunidad ?? (a.comunidad && typeof a.comunidad === 'object' ? a.comunidad.nombre : a.comunidad) ?? a.codigo_comunidad
  if (mun != null && mun !== '') partesTerritorio.push(String(mun))
  if (com != null && com !== '') partesTerritorio.push(String(com))

  return {
    titulo: tituloRec,
    subtitulo: `${nombreIndicador} · ${partesTerritorio.length ? partesTerritorio.join(' · ') : 'sin territorio'}`,
    idIndicador: idInd,
    indicador: nombreIndicador,
    categoria: catNombre || (catId ? 'Categoría' : 'Sin categoría'),
    comunidad: com != null && com !== '' ? String(com) : 'Sin comunidad',
    municipio: mun != null && mun !== '' ? String(mun) : 'Sin municipio',
    fecha: fecha(a.fecha_registro ?? a.fecha_creacion ?? a.creado_en ?? a.created_at ?? a.fecha ?? a.fecha_subida),
    estado: texto(a.estado, '—'),
    texto: texto(a.texto ?? a.descripcion, 'Sin texto de la recomendación'),
    participantes: participantes(a)
  }
})

/* ─────────────── Comentarios ─────────────── */
function claveComentario(c: any, i: number) {
  const v = c?.id ?? c?.id_comentario ?? c?.id_comentario_recomendacion
  return v != null && v !== '' ? String(v) : `com-${i}`
}

function textoComentario(c: any): string {
  return texto(c?.texto ?? c?.comentario ?? c?.contenido ?? c?.mensaje, '(sin texto)')
}

function autorComentario(c: any): string {
  const u = c?.usuario ?? c?.usuario_comentario ?? c?.user ?? c?.autor
  return nombreDe(u) || texto(c?.nombre_usuario ?? c?.nombre_autor, 'Usuario SIN-B')
}

function fechaComentario(c: any): string {
  const v = c?.fecha ?? c?.fecha_creacion ?? c?.creado_en ?? c?.created_at ?? c?.fecha_registro
  return fecha(v)
}

async function listarComentarios() {
  if (!id.value) return
  cargandoCom.value = true
  errorCom.value = ''
  try {
    const res = await listarComentariosRecomendacion(id.value, filtroTexto.value)
    comentarios.value = res.items
  } catch (e) {
    comentarios.value = []
    errorCom.value = mensajeError(e)
  } finally {
    cargandoCom.value = false
  }
}

async function buscarComentarios() {
  await listarComentarios()
}

async function publicarComentario() {
  const textoNuevo = nuevoComentario.value.trim()
  if (!textoNuevo || enviandoCom.value) return
  enviandoCom.value = true
  errorCom.value = ''
  try {
    await crearComentarioRecomendacion(id.value, textoNuevo)
    nuevoComentario.value = ''
    await listarComentarios()
  } catch (e) {
    errorCom.value = mensajeError(e)
  } finally {
    enviandoCom.value = false
  }
}

/* ─────────────── Datos ─────────────── */
async function cargarFoto(a: any) {
  foto.value = ''
  const idInd = a?.id_indicador_natural ?? (a?.indicador_natural && typeof a.indicador_natural === 'object' ? a.indicador_natural.id : null)
  if (idInd == null || idInd === '') return
  try {
    const res = await listarEvidencias({ id_indicador_natural: String(idInd), limit: 1 })
    const ev = res.items?.[0]
    const r = ev?.ruta_archivo ?? ev?.ruta ?? ev?.url ?? ev?.archivo ?? ev?.imagen ?? ev?.foto ?? ev?.path ?? ev?.url_archivo
    if (r) foto.value = sinbDownloadUrl(typeof r === 'object' ? String(r.ruta ?? r.url ?? '') : String(r))
  } catch {
    foto.value = ''
  }
}

async function recargar() {
  if (!id.value) {
    error.value = 'La dirección no incluye un identificador de recomendación válido.'
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const d = await obtenerRecomendacion(id.value)
    // Schema `{}` → si no hay objeto, se deja el error de carga.
    if (d && typeof d === 'object' && Object.keys(d).length) detalle.value = d
    else detalle.value = d ?? null
    if (!detalle.value || typeof detalle.value !== 'object') {
      error.value = 'La recomendación no tiene contenido legible en esta sesión.'
      return
    }
    await cargarFoto(detalle.value)
    await listarComentarios()
  } catch (e) {
    detalle.value = null
    error.value = mensajeError(e)
  } finally {
    cargando.value = false
  }
}

async function eliminar() {
  if (!id.value || eliminando.value) return
  const seguro = window.confirm(
    '¿Eliminar esta recomendación?\nEsta acción no se puede deshacer y también borra sus comentarios.'
  )
  if (!seguro) return
  eliminando.value = true
  error.value = ''
  try {
    await eliminarRecomendacion(id.value)
    router.replace('/sinb/recomendaciones')
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    eliminando.value = false
  }
}

onMounted(async () => {
  auth.asegurarCargado()
  try {
    indicadores.value = await listarTodoCatalogo('/sinb/indicador-natural')
  } catch {
    indicadores.value = []
  }
  await recargar()
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }
.det-grid { display: grid; grid-template-columns: minmax(280px, 400px) 1fr; gap: 20px; align-items: start; }

.det-media { margin: 0; background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 14px; box-shadow: 0 1px 3px rgba(9, 13, 20, .04); }
.det-media img { width: 100%; height: 240px; object-fit: cover; border-radius: 12px; display: block; }
.det-fallback {
  width: 100%; height: 240px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
  background: linear-gradient(135deg, var(--sinb-50, #f0fdf4), var(--sinb-100, #dcfce7));
  color: var(--sinb-accent, #15803d); font-size: 12.5px; font-weight: 700;
}
.det-media figcaption { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
.det-chip { font-size: 12px; font-weight: 700; color: var(--sinb-accent, #15803d); background: var(--sinb-50, #f0fdf4); border: 1px solid var(--sinb-200, #bbf7d0); border-radius: 999px; padding: 3px 10px; }
.det-ficha { font-size: 12.5px; font-weight: 800; color: var(--sinb-accent, #15803d); text-decoration: none; }
.det-ficha:hover { text-decoration: underline; }

.det-panel { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 22px 24px; box-shadow: 0 1px 3px rgba(9, 13, 20, .04); }
.det-datos { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 14px; }
.det-label { font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--gray-400, #9ca3af); margin: 0 0 3px; }
.det-valor { font-size: 14px; font-weight: 700; color: var(--gray-900, #111827); margin: 0; line-height: 1.4; }
.det-texto { margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--gray-100, #f3f4f6); }
.det-texto-cuerpo { font-size: 14.5px; color: var(--gray-700, #374151); margin: 6px 0 0; line-height: 1.6; white-space: pre-wrap; }

.wizard-nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--gray-100, #f3f4f6); flex-wrap: wrap; }
.wiz-nav-right { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.wiz-falta-ok { font-size: 12.5px; color: var(--sinb-accent, #15803d); font-weight: 600; margin: 0; }

.wiz-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 22px 24px; box-shadow: 0 1px 3px rgba(9, 13, 20, .04); }
.com-card { margin-top: 20px; }
.com-sub { font-size: 13px; color: var(--gray-500, #6b7280); margin: 0 0 16px; }
.wiz-error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; border-radius: 10px; padding: 12px 16px; font-size: 14px; margin: 0 0 16px; }
.com-search { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 16px; }
.com-search .input { flex: 1 1 260px; max-width: 420px; padding: 9px 12px; font-size: 14px; border-radius: 10px; }
.com-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.com-item { border: 1px solid var(--gray-200, #e5e7eb); border-radius: 12px; padding: 12px 14px; background: var(--gray-50, #f9fafb); }
.com-cab { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.com-autor { font-size: 13px; font-weight: 800; color: var(--sinb-accent, #15803d); }
.com-fecha { font-size: 11.5px; color: var(--gray-400, #9ca3af); font-weight: 600; }
.com-texto { font-size: 14px; color: var(--gray-700, #374151); margin: 6px 0 0; line-height: 1.55; white-space: pre-wrap; }
.com-vacio { font-size: 13.5px; color: var(--gray-400, #9ca3af); margin: 0; }
.com-form { margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--gray-100, #f3f4f6); }
.com-form label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.com-form .input { width: 100%; padding: 10px 12px; font-size: 14px; border-radius: 10px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 10px; line-height: 1.5; }
.wiz-falta { font-size: 12.5px; color: #b45309; margin: 0 0 10px; }

@media (max-width: 900px) {
  .det-grid { grid-template-columns: 1fr; }
  .det-media img, .det-fallback { height: 200px; }
}
</style>