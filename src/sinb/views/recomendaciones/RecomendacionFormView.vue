<template>
  <div class="sinb-recomendacion-form">
    <div class="sinb-page-header">
      <div>
        <p class="sinb-kicker">Recomendaciones · SIN-B</p>
        <h1 class="sinb-page-title">{{ esEdicion ? 'Editar recomendación' : 'Nueva recomendación' }}</h1>
        <p class="sinb-page-sub">
          {{ esEdicion
            ? 'Cambie los datos de la recomendación — sólo se envía lo modificado'
            : 'Una recomendación siempre apunta a un bioindicador y a una categoría' }}
        </p>
      </div>
      <div class="sinb-page-actions">
        <span v-if="cargando" class="sinb-badge sinb-badge-outline">Cargando…</span>
        <router-link to="/sinb/recomendaciones" class="btn btn-ghost btn-sm">← Volver</router-link>
      </div>
    </div>

    <div v-if="error" class="empty-state" style="margin-bottom:16px">
      <p class="empty-state-title">{{ cargando ? 'No se pudieron cargar los catálogos' : 'No se pudo guardar la recomendación' }}</p>
      <p class="empty-state-text">{{ error }}</p>
      <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" @click="reintentar">Reintentar</button>
    </div>
    <div v-if="ok" class="wiz-ok" style="margin-bottom:16px">{{ ok }}</div>

    <div class="wiz-card">
      <div class="wiz-fields">
        <!-- 1 -->
        <div class="wiz-field">
          <label>1. Título <span class="req">*</span></label>
          <input
            type="text"
            class="input"
            maxlength="200"
            v-model="form.titulo"
            placeholder="Ej. Podar el ciruelo antes de que llegue la helada"
          />
          <p class="hint">Frase corta que resuma el acuerdo comunitario, máximo 200 caracteres. Ej. “Rotar el cultivo para descansar el suelo”.</p>
        </div>

        <!-- 2 -->
        <div class="wiz-field">
          <label>2. Categoría de recomendación <span class="req">*</span></label>
          <select class="input" v-model="form.id_categoria">
            <option value="">— Seleccione la categoría —</option>
            <option v-for="c in categorias" :key="idDe(c)" :value="idDe(c)">
              {{ nombreDe(c) }}<template v-if="descripcionDe(c)"> · {{ descripcionDe(c) }}</template>
            </option>
          </select>
          <p class="hint">
            Catálogo oficial de /sinb/categoria-recomendacion. Ej. Siembra, Manejo del agua, Sanidad vegetal.
          </p>
        </div>

        <!-- 3 -->
        <div class="wiz-field">
          <label>3. Bioindicador observado</label>
          <select class="input" v-model="form.id_indicador_natural" @change="cargarFotoIndicador">
            <option value="">— Sin bioindicador —</option>
            <option v-for="i in indicadores" :key="idDe(i)" :value="idDe(i)">
              {{ nombreDe(i) }}<template v-if="cientificoDe(i)"> · {{ cientificoDe(i) }}</template>
            </option>
          </select>
          <p class="hint">
            Ser vivo de la cadena biocultural que motivó la recomendación. Ej. Mirlo real · Turdus fuscater. Puede dejarse vacío.
          </p>
        </div>

        <!-- Foto de referencia del bioindicador elegido -->
        <div v-if="fotosIndicador.length" class="wiz-field">
          <label>Fotos de referencia del bioindicador</label>
          <div class="ref-fotos">
            <img
              v-for="(u, i) in fotosIndicador"
              :key="i"
              :src="u"
              :alt="`Foto ${i + 1} del bioindicador`"
              loading="lazy"
            />
          </div>
          <p class="hint">Fotos ya registradas en la galería de evidencias para este indicador.</p>
        </div>

        <!-- 4 -->
        <div class="wiz-field">
          <label>4. Municipio</label>
          <select class="input" v-model="form.id_municipio" @change="cambiarMunicipio">
            <option value="">— Sin municipio —</option>
            <option v-for="m in municipios" :key="m.id" :value="m.id">{{ m.nombre }}</option>
          </select>
          <p class="hint">Territorio donde se aplica la recomendación. Ej. Tupiza, Yunchus. Puede dejarse vacío.</p>
        </div>

        <!-- 5 -->
        <div class="wiz-field">
          <label>5. Comunidad</label>
          <select class="input" v-model="form.codigo_comunidad" :disabled="!form.id_municipio">
            <option value="">{{ form.id_municipio ? '— Sin comunidad —' : 'Primero elija el municipio' }}</option>
            <option v-for="c in comunidades" :key="c.id ?? c.codigo_ine" :value="c.codigo_ine ?? c.id">
              {{ c.nombre }}<template v-if="c.codigo_ine"> ({{ c.codigo_ine }})</template>
            </option>
          </select>
          <p class="hint">
            Se identifica por su código INE. Ej. 0601010. Se habilita al elegir el municipio. Puede dejarse vacío.
          </p>
        </div>

        <!-- 6 -->
        <div class="wiz-field">
          <label>6. Texto de la recomendación</label>
          <textarea
            class="input"
            rows="5"
            v-model="form.texto"
            placeholder="Ej. Sembrar después de la segunda lluvia, usando la semilla que guardamos el año pasado."
          ></textarea>
          <p class="hint">
            Descripción detallada con las palabras de la comunidad: qué hacer, cuándo y cómo. Puede dejarse vacío.
          </p>
        </div>

        <!-- 7 -->
        <div class="wiz-field">
          <label>7. Participantes</label>
          <input
            type="text"
            class="input"
            v-model="form.participantes"
            placeholder="Ej. María Q., Elena R., comuneros de Peñas"
          />
          <p class="hint">
            Quiénes participaron en el acuerdo, separados por coma. Ej. María Q., Elena R. Puede dejarse vacío.
          </p>
        </div>

        <!-- 8 (sólo lectura) -->
        <div class="wiz-field">
          <label>8. Identificador offline</label>
          <input class="input" type="text" :value="idRecOff" readonly />
          <p class="hint">
            Se genera una sola vez{{ esEdicion ? ' y sólo se conserva si el backend lo admite' : '' }}; no cambia al reintentar el envío.
          </p>
        </div>

        <div class="wiz-field">
          <label>9. Registrado por</label>
          <input class="input" type="text" :value="usuarioTexto" readonly />
          <p class="hint">El backend toma el autor del token de sesión — no se envía en el formulario.</p>
        </div>
      </div>

      <div class="wizard-nav">
        <router-link to="/sinb/recomendaciones" class="btn btn-ghost">Cancelar</router-link>
        <div class="wiz-nav-right">
          <p class="wiz-falta" v-if="faltantes.length">Para guardar le falta: <strong>{{ faltantes.join(' · ') }}</strong></p>
          <p class="wiz-falta wiz-falta-ok" v-else>✓ Listo para guardar</p>
          <button type="button" class="btn btn-primary" :disabled="guardando || cargando || faltantes.length > 0" @click="guardar">
            {{ guardando ? 'Guardando…' : esEdicion ? 'Guardar cambios' : 'Crear recomendación' }}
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
import { useCatalogosStore } from '../../stores/catalogos'
import {
  crearRecomendacion,
  actualizarRecomendacion,
  obtenerRecomendacion
} from '../../api/recomendaciones'
import { listarCategoriasRecomendacion, listarTodoCatalogo } from '../../api/catalogos'
import { listarMunicipios } from '../../api/avisos'
import { listarEvidencias } from '../../api/galeria'
import { sinbDownloadUrl } from '../../api/client'
import { mensajeError } from '../../api/env'
import { puedeEscribir } from '../../utils/roles'
import { generarIdOffline } from '../../../utils/offlineId'

/* ═══ C9 — Alta (POST /sinb/recomendacion-local) y edición (PUT /sinb/recomendacion-local/{id}).
    Campos del spec v2 (1.4.0): `titulo` + `id_categoria` REQUERIDOS; opcionales
    `id_rec_off`, `texto`, `id_indicador_natural`, `id_municipio`,
    `codigo_comunidad` y `participantes`. NUNCA se envía `id_usuario_subio`
    (el autor lo toma el backend del token).
    `id_rec_off` se genera UNA sola vez al montar el componente y se reutiliza
    en los reintentos (mismo patrón que AvisoFormView con `id_aviso_off`).
    Todas las respuestas vienen con schema `{}` → lectura 100 % defensiva. ═══ */

const router = useRouter()
const route = useRoute()
const auth = useSinbAuthStore()
const cat = useCatalogosStore()

/** `/recomendaciones/:id/editar` → edición; `/recomendaciones/nueva` → alta. */
const idEdicion = computed(() => {
  const p = String(route.params.id ?? '')
  return p === '' || p === 'nuevo' || p === 'nueva' ? '' : p
})
const esEdicion = computed(() => idEdicion.value !== '')

/** ID offline: una sola generación por componente (nunca en el reintento). */
const idRecOff = generarIdOffline()

const cargando = ref(false)
const guardando = ref(false)
const error = ref('')
const ok = ref('')
const catalogsOk = ref(false)

const categorias = ref<any[]>([])
const indicadores = ref<any[]>([])
const municipios = ref<any[]>([])
const fotosIndicador = ref<string[]>([])

const form = reactive({
  titulo: '',
  id_categoria: '',
  id_indicador_natural: '',
  id_municipio: '' as string | number,
  codigo_comunidad: '',
  texto: '',
  participantes: ''
})

const comunidades = computed<any[]>(() => cat.comunidades ?? [])

const usuarioTexto = computed(() => {
  const u = auth.user
  if (u.nombre) return u.nombre
  if (u.usuario) return u.usuario
  return u.userId != null ? `Usuario #${u.userId}` : '—'
})

const faltantes = computed<string[]>(() => {
  const f: string[] = []
  if (!form.titulo.trim()) f.push('Título')
  if (!form.id_categoria) f.push('Categoría de recomendación')
  return f
})

/** ¿El error visible es de carga de catálogos o de guardado? */
const errorDeCarga = computed(() => !catalogsOk.value)

function reintentar() {
  if (errorDeCarga.value) inicializar()
  else guardar()
}

/* ─────────────── Lectura defensiva de catálogos ─────────────── */
function idDe(o: any): string {
  if (o == null) return ''
  if (typeof o !== 'object') return String(o)
  return String(o.id ?? o.uuid ?? '')
}

function nombreDe(o: any): string {
  if (o == null || o === '') return '—'
  if (typeof o !== 'object') return String(o)
  for (const k of ['nombre', 'nombre_comun', 'nombre_cientifico', 'codigo', 'descripcion']) {
    const v = o[k]
    if (v != null && v !== '') return String(v)
  }
  return '—'
}

function cientificoDe(o: any): string {
  if (!o || typeof o !== 'object') return ''
  const v = o.nombre_cientifico ?? o.nombre_cientifico_indicador
  return v != null && v !== '' ? String(v) : ''
}

function descripcionDe(o: any): string {
  if (!o || typeof o !== 'object') return ''
  const v = o.descripcion
  return v != null && v !== '' ? String(v) : ''
}

/* ─────────────── Fotos de referencia del indicador ─────────────── */
async function cargarFotoIndicador() {
  fotosIndicador.value = []
  const id = String(form.id_indicador_natural || '')
  if (!id) return
  try {
    const res = await listarEvidencias({ id_indicador_natural: id, limit: 3 })
    fotosIndicador.value = res.items
      .map((e) => rutaImagen(e))
      .filter(Boolean)
      .slice(0, 3)
  } catch {
    fotosIndicador.value = []
  }
}

function rutaImagen(e: any): string {
  const r = e?.ruta_archivo ?? e?.ruta ?? e?.url ?? e?.archivo ?? e?.imagen ?? e?.foto
    ?? e?.path ?? e?.url_archivo ?? e?.metadata?.ruta ?? e?.metadata?.url
  if (!r) return ''
  if (typeof r === 'object') {
    const v = r.ruta ?? r.url
    return v ? sinbDownloadUrl(String(v)) : ''
  }
  return sinbDownloadUrl(String(r))
}

/* ─────────────── Municipio / comunidad ─────────────── */
async function cambiarMunicipio() {
  form.codigo_comunidad = ''
  if (!form.id_municipio) {
    cat.comunidades = []
    return
  }
  await cat.fetchComunidades(Number(form.id_municipio))
}

/** Lee una FK del detalle tolerando `id_x` plano o `x: { id }` empaquetado. */
function valorFk(obj: any, base: string): any {
  if (!obj || typeof obj !== 'object') return undefined
  const directo = obj[`id_${base}`]
  if (directo != null && directo !== '') return String(directo)
  const rel = obj[base]
  if (rel == null || rel === '') return undefined
  if (typeof rel === 'object') return String(rel.id ?? '')
  return String(rel)
}

function rellenarDesdeDetalle(d: any) {
  const a: any = d && typeof d === 'object' && !Array.isArray(d) ? d : {}
  form.titulo = String(a.titulo ?? a.nombre ?? '') || ''
  form.texto = String(a.texto ?? a.descripcion ?? '') || ''
  const catId = valorFk(a, 'categoria')
  if (catId) form.id_categoria = catId
  const indId = valorFk(a, 'indicador_natural')
  if (indId) form.id_indicador_natural = indId
  const mun = a.id_municipio ?? (a.municipio && typeof a.municipio === 'object' ? a.municipio.id : a.municipio)
  if (mun != null && mun !== '') form.id_municipio = String(mun)
  const com = a.codigo_comunidad ?? (a.comunidad && typeof a.comunidad === 'object' ? a.comunidad.codigo_ine : a.comunidad)
  if (com != null && com !== '') form.codigo_comunidad = String(com)
  const part = a.participantes
  if (Array.isArray(part) && part.length) {
    form.participantes = part
      .map((x: any) => (typeof x === 'object' ? (x?.nombre ?? x?.nombres ?? JSON.stringify(x)) : String(x)))
      .join(', ')
  } else if (typeof part === 'string') {
    form.participantes = part
  }
}

async function cargarDetalle() {
  if (!idEdicion.value) return
  try {
    const d = await obtenerRecomendacion(idEdicion.value)
    rellenarDesdeDetalle(d)
    await cargarComunidadesDelFormulario()
    await cargarFotoIndicador()
  } catch (e) {
    error.value = `No se pudo cargar la recomendación: ${mensajeError(e)}`
    catalogsOk.value = true
  }
}

/** Tras rellenar el municipio del detalle, baja sus comunidades para el select. */
async function cargarComunidadesDelFormulario() {
  if (!form.id_municipio) return
  await cat.fetchComunidades(Number(form.id_municipio))
}

/* ─────────────── Catálogos + arranque ─────────────── */
async function inicializar() {
  cargando.value = true
  error.value = ''
  catalogsOk.value = false
  const rs = await Promise.allSettled([
    listarCategoriasRecomendacion(),
    listarTodoCatalogo('/sinb/indicador-natural'),
    listarMunicipios()
  ])
  categorias.value = rs[0].status === 'fulfilled' ? rs[0].value : []
  indicadores.value = rs[1].status === 'fulfilled' ? rs[1].value : []
  municipios.value = rs[2].status === 'fulfilled' ? rs[2].value : []
  catalogsOk.value = rs.some((r) => r.status === 'fulfilled')

  const fallo = rs.find((r) => r.status === 'rejected')
  if (fallo && fallo.status === 'rejected') error.value = mensajeError(fallo.reason)
  else if (!categorias.value.length && !error.value) {
    error.value = 'No hay categorías de recomendación disponibles. Créalas en Configuración → Otros catálogos.'
  }

  if (esEdicion.value) await cargarDetalle()
  else if (auth.idMunicipio) {
    form.id_municipio = String(auth.idMunicipio)
    await cambiarMunicipio()
  }
  if (auth.comunidad) form.codigo_comunidad = String(auth.comunidad)

  cargando.value = false
}

/* ─────────────── Guardado ─────────────── */
async function guardar() {
  if (faltantes.value.length || guardando.value) return
  guardando.value = true
  error.value = ''
  catalogsOk.value = true

  const participantes = String(form.participantes ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  try {
    if (esEdicion.value) {
      await actualizarRecomendacion(idEdicion.value, {
        titulo: form.titulo.trim(),
        texto: form.texto.trim() || null,
        id_categoria: form.id_categoria,
        id_indicador_natural: form.id_indicador_natural || null,
        id_municipio: form.id_municipio === '' ? null : Number(form.id_municipio),
        codigo_comunidad: form.codigo_comunidad || null,
        participantes: participantes.length ? participantes : null
      })
      ok.value = 'Cambios guardados ✓'
      setTimeout(() => router.replace(`/sinb/recomendaciones/${encodeURIComponent(idEdicion.value)}`), 700)
      return
    }

    await crearRecomendacion({
      id_rec_off: idRecOff,
      titulo: form.titulo.trim(),
      id_categoria: form.id_categoria,
      texto: form.texto.trim() || null,
      id_indicador_natural: form.id_indicador_natural || null,
      id_municipio: form.id_municipio === '' ? null : Number(form.id_municipio),
      codigo_comunidad: form.codigo_comunidad || null,
      participantes: participantes.length ? participantes : null
    })
    ok.value = 'Recomendación creada ✓'
    setTimeout(() => router.replace('/sinb/recomendaciones'), 700)
  } catch (e) {
    error.value = mensajeError(e)
  } finally {
    guardando.value = false
  }
}

onMounted(async () => {
  auth.asegurarCargado()
  if (!puedeEscribir(auth.idRol)) {
    router.replace(esEdicion.value ? `/sinb/recomendaciones/${encodeURIComponent(idEdicion.value)}` : '/sinb/recomendaciones')
    return
  }
  await inicializar()
})
</script>

<style scoped>
.sinb-kicker { font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--sinb-accent, #15803d); margin: 0 0 4px; }
.wiz-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: var(--radius-lg, 16px); padding: 26px 28px; box-shadow: 0 1px 3px rgba(9, 13, 20, 0.04); }
.wiz-fields { display: flex; flex-direction: column; gap: 18px; max-width: 560px; }
.wiz-field label { display: block; font-size: 13.5px; font-weight: 700; color: var(--gray-700, #374151); margin-bottom: 6px; }
.wiz-field .input { width: 100%; padding: 10px 12px; font-size: 14px; border-radius: 10px; }
.req { color: #dc2626; font-weight: 800; }
.hint { font-size: 12px; color: var(--gray-400, #9ca3af); margin: 6px 0 0; line-height: 1.5; }
.ref-fotos { display: flex; gap: 8px; flex-wrap: wrap; }
.ref-fotos img { width: 104px; height: 78px; object-fit: cover; border-radius: 10px; border: 1px solid var(--gray-200, #e5e7eb); }
.wizard-nav { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--gray-100, #f3f4f6); flex-wrap: wrap; }
.wiz-nav-right { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.wiz-falta { font-size: 12.5px; color: #b45309; margin: 0; }
.wiz-falta-ok { color: var(--sinb-accent, #15803d); font-weight: 600; }
.wiz-ok { background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; border-radius: 10px; padding: 12px 16px; font-size: 14px; }

@media (max-width: 768px) { .wiz-fields { max-width: 100%; } }
</style>