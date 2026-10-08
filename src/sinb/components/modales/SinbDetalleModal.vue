<template>
  <Teleport to="body">
    <Transition name="dm-fade">
      <div v-if="visible && item" class="dm-overlay" @click.self="cerrar">
        <div class="dm-modal" role="dialog" :aria-label="titulo" :style="varsGrupo">
          <div class="dm-head">
             <div class="dm-head-text">
               <h2 class="dm-title">{{ titulo }}</h2>
               <p class="dm-com" v-if="nombreComGeo">para la comunidad: {{ nombreComGeo }}</p>
               <p class="dm-sub" v-if="subtitulo">{{ subtitulo }}</p>
             </div>
            <button type="button" class="dm-close" aria-label="Cerrar" @click="cerrar">✕</button>
          </div>

          <div class="dm-body">
            <div v-if="cargando" class="dm-carga">
              <span class="dm-ring" /> Cargando información completa…
            </div>

            <template v-else-if="d">
              <div class="dm-chips">
                <span class="dm-chip" v-for="c in cats" :key="c">
                  <i :style="{ background: colorCat(c) }" />{{ c }}
                </span>
                <span class="dm-est" :class="estClase">{{ estTxt }}</span>
              </div>

              <p class="dm-msg" v-if="msg">{{ msg }}</p>

              <div class="dm-grid">
                <div class="dm-campo" v-for="f in filas" :key="f[0]">
                  <span>{{ f[0] }}</span><b>{{ f[1] }}</b>
                </div>
              </div>

              <div class="dm-lista" v-for="s in listas" :key="s.t">
                <strong>{{ s.t }}</strong>
                <div class="dm-li" v-for="(x, i) in s.items" :key="i">
                  <b>{{ x.a }}</b>
                  <span v-if="x.b">{{ x.b }}</span>
                  <em v-if="x.c">{{ x.c }}</em>
                </div>
                <!-- Fotos del indicador: pegadas a su propia sección -->
                <SinbFotosIndicador
                  v-if="s.t.startsWith('Indicador natural') && idIndicador"
                  :id="idIndicador"
                  modo="tira"
                  :max="8"
                  :alto="54"
                />
              </div>

              <div class="dm-lista" v-if="bloques.length">
                <strong>Bloques de pronóstico</strong>
                <div class="dm-li" v-for="(b, i) in bloques" :key="i">
                  <b>{{ b.cat }}</b>
                  <span>{{ b.esc }}</span>
                  <em v-if="b.extra">{{ b.extra }}</em>
                </div>
              </div>

              <details class="dm-ids" v-if="ids.length">
                <summary>Identificadores</summary>
                <div class="dm-grid">
                  <div class="dm-campo dm-campo-id" v-for="f in ids" :key="f[0]">
                    <span>{{ f[0] }}</span><code>{{ f[1] }}</code>
                  </div>
                </div>
              </details>
            </template>
          </div>

          <div class="dm-foot">
            <span class="dm-pie">Información completa · API SIN-B</span>
            <button type="button" class="dm-btn" @click="cerrar">Cerrar</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { avisos } from '../../api/avisos'
import { estacionales, temporales } from '../../api/pronosticos'
import { comunidadesGeoJsonCacheado } from '../../api/mapas'
import SinbFotosIndicador from '../fotos/SinbFotosIndicador.vue'

/* ═══ Modal de SOLO LECTURA con TODA la información de una salida SIN-B
   (aviso / pronóstico corto / pronóstico largo). Se abre desde el botón
   "Ver más" del popup del mapa: el popup queda pequeño con lo importante
   y este modal trae el detalle completo (trae GET /{id} con fallback a
   la fila de la lista si el detalle falla). ═══ */

const props = defineProps<{
  visible: boolean
  tipo: 'aviso' | 'temporal' | 'estacional'
  item: any | null
  /** Colores del grupo (opcional): heredan el acento del modal. */
  b1?: string
  b2?: string
}>()
const emit = defineEmits<{ close: [] }>()

const d = ref<any>(null)
const cargando = ref(false)

/* Nombres de comunidad/municipio por código INE — GeoJSON de comunidades con
   caché de sesión (21k features se descarga UNA vez para todos los modales). */
let geoComPromise: Promise<Map<string, { nombre: string; municipio: string }>> | null = null
function geoComunidades(): Promise<Map<string, { nombre: string; municipio: string }>> {
  if (!geoComPromise) {
    geoComPromise = comunidadesGeoJsonCacheado()
      .then((gj: any) => {
        const m = new Map<string, { nombre: string; municipio: string }>()
        for (const f of gj?.features ?? []) {
          const p = f?.properties ?? {}
          const nombre = String(p.nombre ?? '')
          if (!nombre) continue
          const municipio = String(p.municipio ?? '')
          for (const k of [f?.id, p.codigo_ine, p.codigo, p.codigo_comunidad]) {
            const s = k != null && k !== '' ? String(k) : ''
            if (s && !m.has(s)) m.set(s, { nombre, municipio })
          }
        }
        return m
      })
      .catch((e: any) => {
        geoComPromise = null
        throw e
      })
  }
  return geoComPromise
}

const geoNombres = ref<{ comunidad: string; municipio: string }>({ comunidad: '', municipio: '' })

async function resolverGeo(x: any) {
  const cod = String(x?.codigo_comunidad ?? '')
  if (!cod) {
    geoNombres.value = { comunidad: '', municipio: '' }
    return
  }
  try {
    const hit = (await geoComunidades()).get(cod)
    geoNombres.value = hit ? { comunidad: hit.nombre, municipio: hit.municipio } : { comunidad: '', municipio: '' }
  } catch {
    /* sin base geo: se muestran sólo los códigos */
  }
}

/** Nombre de comunidad: geo → campo de la API → nada (fallback: código INE). */
function nombreComunidad(x: any): string {
  return geoNombres.value.comunidad || String(x?.comunidad_nombre ?? x?.nombre_comunidad ?? '')
}

/** Nombre de municipio: campo de la API → geo (vía comunidad) → nada. */
function nombreMunicipio(x: any): string {
  return String(x?.municipio_nombre ?? '') || geoNombres.value.municipio
}

const varsGrupo = computed(() => {
  if (!props.b1) return {}
  return { '--dm-b1': props.b1, '--dm-b2': props.b2 || props.b1 }
})

watch(
  () => props.visible,
  async (vis) => {
    if (!vis || !props.item) {
      d.value = null
      geoNombres.value = { comunidad: '', municipio: '' }
      return
    }
    const fila = props.item
    d.value = fila
    void resolverGeo(fila)
    cargando.value = true
    try {
      const api = props.tipo === 'aviso' ? avisos : props.tipo === 'temporal' ? temporales : estacionales
      const full = await api.obtener(fila.id)
      if (full) {
        d.value = { ...fila, ...full }
        if (String(full?.codigo_comunidad ?? '') !== String(fila?.codigo_comunidad ?? '')) void resolverGeo(d.value)
      }
    } catch {
      /* sin detalle extra: la fila de la lista ya trae lo esencial */
    } finally {
      cargando.value = false
    }
  },
  { immediate: true }
)

function cerrar() {
  emit('close')
}

/* ── Helpers de formato (mismas reglas que los popups del mapa) ── */
function fechaHora(v: any): string {
  if (!v) return '—'
  const s = String(v)
  try {
    const dt = new Date(s)
    if (Number.isNaN(dt.getTime())) return s.slice(0, 16).replace('T', ' ')
    return dt.toLocaleString('es-BO', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })
  } catch {
    return s
  }
}
function fechaCorta(v: any): string {
  if (!v) return '—'
  const s = String(v)
  try {
    const dt = new Date(s)
    if (Number.isNaN(dt.getTime())) return s.slice(0, 10)
    return dt.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' })
  } catch {
    return s
  }
}
function etiquetaEstado(e: any): string {
  const mapa: Record<string, string> = { EMITIDO: 'Emitido', EN_REVISION: 'En revisión', ACEPTADO: 'Aceptado', RECHAZADO: 'Rechazado' }
  return mapa[String(e ?? '').toUpperCase()] || (e != null && e !== '' ? String(e) : 'Sin estado')
}
function claseEstado(e: any): string {
  const v = String(e ?? '').toUpperCase()
  if (v === 'ACEPTADO') return 'ace'
  if (v === 'RECHAZADO') return 'rec'
  if (v === 'EN_REVISION') return 'rev'
  return 'emi'
}
function etiquetaConfianza(c: any): string {
  const mapa: Record<string, string> = { ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' }
  return mapa[String(c ?? '').toUpperCase()] || '—'
}
function nombreCat(a: any): string {
  const v = a?.categoria_nombre ?? a?.nombre_categoria ?? a?.categoria_pronostico ?? a?.id_categoria
  return v != null && v !== '' ? String(v) : 'Sin categoría'
}
function esVigente(a: any): boolean {
  const v = a?.vigente
  if (typeof v === 'boolean') return v
  if (v === 'true' || v === 1 || v === '1') return true
  if (v === 'false' || v === 0 || v === '0') return false
  const fv = a?.fecha_vencimiento
  if (fv) {
    const t = new Date(String(fv)).getTime()
    if (Number.isFinite(t)) return Date.now() < t
  }
  const horasV = Number(a?.vigencia_horas ?? 24)
  const creada = a?.fecha_emision ?? a?.fecha_creacion ?? a?.creado_en ?? a?.created_at ?? a?.fecha
  if (!creada) return false
  const t = new Date(String(creada)).getTime()
  if (Number.isNaN(t)) return false
  const duracion = (Number.isFinite(horasV) && horasV > 0 ? horasV : 24) * 3600000
  return Date.now() - t < duracion
}

const PALETA = ['#4F46E5', '#7C3AED', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#14B8A6']
function colorCat(nombre: string): string {
  let h = 0
  for (let i = 0; i < nombre.length; i++) h = (h * 31 + nombre.charCodeAt(i)) >>> 0
  return PALETA[h % PALETA.length]
}

/* ── Secciones calculadas ── */
const nombreComGeo = computed(() => (d.value ? nombreComunidad(d.value) : ''))
const nombreMunGeo = computed(() => (d.value ? nombreMunicipio(d.value) : ''))

const titulo = computed(() =>
  props.tipo === 'aviso'
    ? nombreComGeo.value ? 'Aviso' : 'Detalle del aviso'
    : props.tipo === 'temporal'
      ? 'Pronóstico de corto plazo'
      : 'Pronóstico de largo plazo'
)

const subtitulo = computed(() => {
  const x = d.value
  if (!x) return ''
  const parts: string[] = []
  if (x.codigo) parts.push(String(x.codigo))
  const mun = nombreMunGeo.value
  if (mun) parts.push(mun)
  if (!nombreComGeo.value && x.codigo_comunidad) parts.push(`Com. INE ${x.codigo_comunidad}`)
  return parts.join(' · ')
})

const msg = computed(() => {
  const x = d.value
  if (!x) return ''
  const v = props.tipo === 'aviso' ? x.mensaje : x.texto_observador
  return v != null && v !== '' ? String(v) : ''
})

const cats = computed<string[]>(() => {
  const x = d.value
  if (!x) return []
  if (props.tipo === 'estacional') {
    const bs: any[] = Array.isArray(x.pronosticos) ? x.pronosticos : []
    const names = bs
      .map((b: any) => b?.categoria_nombre)
      .filter((v: any) => v != null && v !== '')
      .map((v: any) => String(v))
    if (names.length) return [...new Set(names)]
  }
  return [String(nombreCat(x))]
})

const estTxt = computed(() => (props.tipo === 'aviso' ? (esVigente(d.value) ? 'Vigente' : 'Vencido') : etiquetaEstado(d.value?.estado)))
const estClase = computed(() => (props.tipo === 'aviso' ? (esVigente(d.value) ? 'on' : 'off') : claseEstado(d.value?.estado)))

const filas = computed<Array<[string, string]>>(() => {
  const x = d.value
  if (!x) return []
  const out: Array<[string, string]> = []
  const p = (l: string, v: any) => {
    if (v != null && v !== '' && v !== '—') out.push([l, String(v)])
  }
  p('Código', x.codigo)
  p('Municipio', nombreMunicipio(x))
  p('Comunidad', nombreComunidad(x))
  p('Código comunidad', x.codigo_comunidad)
  if (props.tipo === 'aviso') {
    p('Emitido', fechaHora(x.fecha_emision))
    p('Vence', fechaHora(x.fecha_vencimiento))
    p('Vigencia', x.vigencia_horas != null && x.vigencia_horas !== '' ? `${x.vigencia_horas} h` : '')
    p('Emisor', x.emisor_nombre)
    p('Creado', fechaHora(x.fecha_emision ?? x.fecha_creacion ?? x.creado_en))
  } else if (props.tipo === 'temporal') {
    p('Emisión', fechaCorta(x.fecha_emision))
    p('Inicio', fechaCorta(x.fecha_inicio))
    p('Fin', fechaCorta(x.fecha_fin))
    p('Confianza', etiquetaConfianza(x.confianza))
    p('Estado', etiquetaEstado(x.estado))
    p('Tipo', x.tipo_registro)
    p('Creado', fechaHora(x.creado_en))
  } else {
    p('Emisión', fechaCorta(x.fecha_emision))
    p('Inicio', fechaCorta(x.periodo_inicio))
    p('Fin', fechaCorta(x.periodo_fin))
    const bs = Array.isArray(x.pronosticos) ? x.pronosticos : []
    /* Confianza en estacionales: vive en b.escenarios[] (spec 1.4.0). */
    const conf = bs
      .flatMap((b: any) => (Array.isArray(b?.escenarios) ? b.escenarios : []))
      .map((s: any) => s?.confianza)
      .find((v: any) => v != null && v !== '')
      ?? bs.map((b: any) => b?.confianza).find((v: any) => v != null && v !== '')
    p('Confianza', etiquetaConfianza(conf))
    p('Estado', etiquetaEstado(x.estado))
    p('Tipo', x.tipo_registro)
    p('Creado', fechaHora(x.creado_en))
    p('Actualizado', fechaHora(x.actualizado_en))
  }
  return out
})

type Li = { a: string; b?: string; c?: string }

const listas = computed<Array<{ t: string; items: Li[] }>>(() => {
  const x = d.value
  if (!x || props.tipo === 'aviso') return []
  const out: Array<{ t: string; items: Li[] }> = []
  const obs = Array.isArray(x.observadores) ? x.observadores : []
  if (obs.length) {
    out.push({
      t: 'Observadores',
      items: obs.map((o: any) => ({
        a: String(o?.nombre ?? o?.usuario ?? '—'),
        b: [o?.usuario, o?.confianza].filter(Boolean).join(' · '),
        c: o?.fecha_asignacion ? fechaHora(o.fecha_asignacion) : ''
      }))
    })
  }
  if (props.tipo === 'estacional') {
    const c = x.cadena_biocultural
    if (c && [c.grupo, c.indicador, c.caracteristica, c.comportamiento].some((v: any) => v != null && v !== '')) {
      out.push({
        t: 'Indicador natural (cadena biocultural)',
        items: [
          {
            a: String(c.indicador ?? '') || '—',
            b: [c.caracteristica, c.comportamiento].filter(Boolean).join(' → '),
            c: c.grupo ? `Grupo: ${c.grupo}` : ''
          }
        ]
      })
    }
    const ctx = x.contexto
    if (ctx && [ctx.latitud, ctx.longitud, ctx.altitud, ctx.notas].some((v: any) => v != null && v !== '')) {
      const geo = [ctx.latitud, ctx.longitud].filter((v: any) => v != null && v !== '').join(', ')
      out.push({
        t: 'Contexto',
        items: [
          {
            a: geo || '—',
            b: [ctx.altitud != null && ctx.altitud !== '' ? `${ctx.altitud} msnm` : '', ctx.notas ?? ''].filter(Boolean).join(' · ')
          }
        ]
      })
    }
    const recs = Array.isArray(x.recomendaciones) ? x.recomendaciones : []
    if (recs.length) {
      out.push({
        t: 'Recomendaciones',
        items: recs.map((r: any) => ({
          /* Spec 1.4.0: texto libre { id, id_recomendacion_off, nombre }. */
          a: String(r?.nombre ?? r?.recomendacion_nombre ?? '—')
        }))
      })
    }
  }
  return out
})

/** Indicador natural mencionado en la cadena del estacional (para su galería). */
const idIndicador = computed(() => {
  if (props.tipo !== 'estacional') return ''
  const id = d.value?.cadena_biocultural?.id_indicador_natural
  return id != null && id !== '' ? String(id) : ''
})

const bloques = computed<Array<{ cat: string; esc: string; extra: string }>>(() => {
  const x = d.value
  if (!x || props.tipo !== 'estacional') return []
  const bs = Array.isArray(x.pronosticos) ? x.pronosticos : []
  return bs.map((b: any) => {
    const escs = Array.isArray(b?.escenarios) ? b.escenarios : []
    const esc = escs.length
      ? escs.map((s: any) => `${s?.nombre ?? '—'}${s?.confianza ? ' · ' + etiquetaConfianza(s.confianza) : s?.probabilidad != null ? ' · ' + s.probabilidad + '%' : ''}`).join('  |  ')
      : 'Sin escenarios'
    const extra = [
      b?.fuente ?? '',
      b?.metodo_validacion ?? '',
      b?.ejecutar_en ? `Ejecutar ${fechaCorta(b.ejecutar_en)}` : ''
    ]
      .filter(Boolean)
      .join(' · ')
    return { cat: String(b?.categoria_nombre ?? '—'), esc, extra }
  })
})

const ids = computed<Array<[string, string]>>(() => {
  const x = d.value
  if (!x) return []
  const out: Array<[string, string]> = []
  const p = (l: string, v: any) => {
    if (v != null && v !== '') out.push([l, String(v)])
  }
  p('ID', x.id)
  p('ID PT', x.id_pt_off)
  p('ID categoría', x.id_categoria)
  p('ID municipio', x.id_municipio)
  p('Subido por (usuario)', x.id_usuario_subio)
  return out
})
</script>

<style scoped>
.dm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1100;
  padding: 24px;
  overflow-y: auto;
}
.dm-modal {
  background: #fff;
  border-radius: 16px;
  width: min(680px, 100%);
  max-height: calc(100vh - 48px);
  margin: auto;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.35);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.dm-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  flex-shrink: 0;
  background: linear-gradient(135deg, var(--dm-b1, #4f46e5) 0%, var(--dm-b2, #7c3aed) 100%);
  color: #fff;
}
.dm-head-text { min-width: 0; }
.dm-title { margin: 0; font-size: 17px; font-weight: 800; }
.dm-com {
  margin: 2px 0 0;
  font-size: 14px;
  font-weight: 800;
  color: rgba(255, 255, 255, 0.96);
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.dm-sub {
  margin: 3px 0 0;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.9);
  overflow-wrap: anywhere;
}
.dm-close {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 10px;
  border: none;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 15px;
  cursor: pointer;
}
.dm-close:hover { background: rgba(255, 255, 255, 0.3); }
.dm-body { padding: 18px 20px 20px; overflow-y: auto; flex: 1; min-height: 0; }

.dm-carga {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13.5px;
  color: #64748b;
  font-weight: 600;
  padding: 26px 0;
  justify-content: center;
}
.dm-ring {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 3px solid #e0e7ff;
  border-top-color: var(--dm-b1, #4f46e5);
  animation: dmSpin 0.8s linear infinite;
}
@keyframes dmSpin { to { transform: rotate(360deg); } }

.dm-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.dm-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #334155;
}
.dm-chip i { width: 8px; height: 8px; border-radius: 50%; }
.dm-est {
  font-size: 11px;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 999px;
  letter-spacing: 0.03em;
  color: #fff;
}
.dm-est.on, .dm-est.ace { background: #10b981; }
.dm-est.off { background: #e2e8f0; color: #475569; }
.dm-est.emi { background: #4f46e5; }
.dm-est.rev { background: #f59e0b; }
.dm-est.rec { background: #ef4444; }

.dm-msg {
  margin: 12px 0 0;
  background: #f8fafc;
  border-left: 3px solid var(--dm-b1, #4f46e5);
  border-radius: 0 8px 8px 0;
  padding: 9px 11px;
  font-size: 13.5px;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.dm-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 16px;
  margin-top: 14px;
}
.dm-campo {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  background: #f8fafc;
  border: 1px solid #eef2f7;
  border-radius: 9px;
  padding: 7px 10px;
  min-width: 0;
}
.dm-campo span { font-size: 11.5px; color: #64748b; font-weight: 600; flex-shrink: 0; }
.dm-campo b {
  font-size: 12.5px;
  color: #0f172a;
  font-weight: 700;
  text-align: right;
  overflow-wrap: anywhere;
  min-width: 0;
}

.dm-lista {
  margin-top: 14px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 9px 11px;
}
.dm-lista strong {
  display: block;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  margin-bottom: 6px;
}
.dm-li { display: flex; flex-direction: column; gap: 1px; font-size: 12.5px; padding: 4px 0; }
.dm-li + .dm-li { border-top: 1px dashed #e5e7eb; }
.dm-li b { color: #0f172a; font-weight: 700; overflow-wrap: anywhere; }
.dm-li span { color: #64748b; overflow-wrap: anywhere; }
.dm-li em { color: #94a3b8; font-style: normal; font-size: 11px; }

.dm-ids { margin-top: 14px; }
.dm-ids summary {
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 700;
  color: #64748b;
  user-select: none;
}
.dm-ids .dm-grid { margin-top: 8px; }
.dm-campo-id code {
  font: 600 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  color: var(--dm-b1, #4f46e5);
  overflow-wrap: anywhere;
  text-align: right;
}

.dm-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 20px;
  border-top: 1px solid #f3f4f6;
  background: #fff;
  flex-shrink: 0;
}
.dm-pie { font-size: 12.5px; color: #9ca3af; }
.dm-btn {
  padding: 9px 22px;
  border-radius: 11px;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  border: 1.5px solid transparent;
  background: var(--dm-b1, #4f46e5);
  color: #fff;
  transition: filter .15s;
}
.dm-btn:hover { filter: brightness(.88); }

.dm-fade-enter-active, .dm-fade-leave-active { transition: opacity 0.18s ease; }
.dm-fade-enter-from, .dm-fade-leave-to { opacity: 0; }

@media (max-width: 720px) {
  .dm-overlay { padding: 0; }
  .dm-modal { width: 100%; max-height: 100%; height: 100%; border-radius: 0; }
  .dm-grid { grid-template-columns: 1fr; }
}
</style>
