<template>
  <div class="import-page">
    <div class="flow card">
      <div class="flow-head">
        <div>
          <p class="eyebrow">Importación de datos OND</p>
          <h1 class="flow-title">Importación de Excel EDAN</h1>
          <p class="flow-sub">Dos caminos: subir un Excel ya preparado o llenar los datos en esta página. En ambos casos se verifica antes de importar.</p>
        </div>
        <a class="btn btn-plantilla" :href="plantillaUrl" download="FormatoBD_EDAN_plantilla.xlsx">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/></svg>
          Descargar plantilla vacía
        </a>
      </div>
      <div class="modos">
        <button type="button" class="modo" :class="{ active: modo === 'archivo' }" @click="modo='archivo'">
          <span class="modo-n">1</span>
          <span class="modo-t"><strong>Verificar y subir</strong><small>Tengo el Excel listo</small></span>
        </button>
        <button type="button" class="modo" :class="{ active: modo === 'generar' }" @click="modo='generar'">
          <span class="modo-n">2</span>
          <span class="modo-t"><strong>Generar, completar y subir</strong><small>Lleno los datos aquí</small></span>
        </button>
      </div>
    </div>

    <!-- Camino 1: archivo propio -->
    <div v-if="modo==='archivo'" class="stage">
      <section class="card pad panel-ancha">
        <h2 class="title">Verificar y subir</h2>
        <p class="sub">Al pulsar, se revisa la estructura y las relaciones del archivo en tu navegador; si todo es consistente, se importa automáticamente.</p>

        <div v-if="archivo" class="file-card">
          <div class="file-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>
          <div class="file-info"><strong>{{ archivo.name }}</strong><span>{{ formatBytes(archivo.size) }}</span></div>
          <button type="button" class="link-danger" :disabled="cargando" @click="limpiarArchivo">Quitar</button>
        </div>
        <label v-else class="drop" @dragover.prevent @drop.prevent="onDrop">
          <input ref="fileInput" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="file-input" @change="onFileChange" />
          <div class="drop-ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/></svg></div>
          <div class="drop-tx"><strong>Arrastra el Excel o haz clic para elegirlo</strong><span>FormatoBD_EDAN.xlsx · 13 hojas</span></div>
        </label>

        <div class="actions">
          <button type="button" class="btn btn-import" :disabled="!archivo || cargando" @click="verificarYSubir">
            <span v-if="cargando" class="spinner"></span>{{ cargando ? 'Procesando…' : 'Verificar y subir' }}
          </button>
          <button v-if="archivo || error || verif" type="button" class="btn btn-ghost" :disabled="cargando" @click="limpiarTodo">Limpiar</button>
        </div>
        <div v-if="error" class="alert alert-error"><strong>No se pudo procesar.</strong><span>{{ error }}</span></div>
      </section>
    </div>

    <!-- Camino 2: generar en la web -->
    <div v-if="modo==='generar'" class="stage">
      <section class="card pad">
        <h2 class="title">Generar, completar y subir</h2>
        <p class="sub">Completa la ficha EDAN y sus comunidades. Se arma el Excel con las 13 hojas y se importa directamente.</p>
        <div class="form-grid">
          <label class="field"><span>Código EDAN *</span><input v-model="gen.codigo_edan" class="input" placeholder="070101/2026/001" /></label>
          <label class="field"><span>Departamento *</span><input v-model="gen.departamento" class="input" /></label>
          <label class="field"><span>Provincia *</span><input v-model="gen.provincia" class="input" /></label>
          <label class="field"><span>Municipio *</span><input v-model="gen.municipio" class="input" /></label>
          <label class="field"><span>Tipo de evento *</span><input v-model="gen.tipo_evento" class="input" /></label>
          <label class="field"><span>Fecha evento *</span><input v-model="gen.fecha_evento" class="input" type="date" /></label>
          <label class="field"><span>Fecha llenado</span><input v-model="gen.fecha_llenado" class="input" type="date" /></label>
          <label class="field"><span>Hora evento</span><input v-model="gen.hora_evento" class="input" type="time" /></label>
          <label class="field"><span>Nombre alcalde</span><input v-model="gen.nombre_alcalde" class="input" /></label>
          <label class="field"><span>Celular alcalde</span><input v-model="gen.celular_alcalde" class="input" /></label>
          <label class="field"><span>Población afectada</span><input v-model.number="gen.poblacion_afectada" class="input" type="number" min="0" /></label>
          <label class="field"><span>Familias afectadas</span><input v-model.number="gen.familias_afectadas" class="input" type="number" min="0" /></label>
          <label class="field"><span>Familias damnificadas</span><input v-model.number="gen.familias_damnificadas" class="input" type="number" min="0" /></label>
        </div>
      </section>
      <section class="card pad">
        <div class="block-head"><h3 class="h4" style="margin:0">Comunidades del EDAN</h3><button type="button" class="btn btn-ghost btn-sm" @click="agregarComunidad">+ Agregar comunidad</button></div>
        <div class="table-wrap">
          <table class="tabla">
            <thead><tr><th>Localidad/Comunidad</th><th>Fecha evento</th><th>Población afectada</th><th>Familias afectadas</th><th>Familias damnificadas</th><th></th></tr></thead>
            <tbody>
              <tr v-for="(c, i) in comunidades" :key="i">
                <td><input v-model="c.localidad" class="input input-sm" placeholder="Nombre de la localidad" /></td>
                <td><input v-model="c.fecha_evento" class="input input-sm" type="date" /></td>
                <td><input v-model.number="c.poblacion_afectada" class="input input-sm" type="number" min="0" /></td>
                <td><input v-model.number="c.familias_afectadas" class="input input-sm" type="number" min="0" /></td>
                <td><input v-model.number="c.familias_damnificadas" class="input input-sm" type="number" min="0" /></td>
                <td><button type="button" class="link-danger" @click="comunidades.splice(i,1)">Quitar</button></td>
              </tr>
              <tr v-if="!comunidades.length"><td colspan="6" class="muted" style="padding:14px">Agrega al menos una comunidad.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="actions" style="margin-top:14px">
          <button type="button" class="btn btn-import" :disabled="!genListo || cargando" @click="generarYSubir">
            <span v-if="cargando" class="spinner"></span>{{ cargando ? 'Procesando…' : 'Generar, completar y subir' }}
          </button>
          <button type="button" class="btn btn-ghost" :disabled="cargando" @click="guardarLocal">Solo descargar Excel</button>
        </div>
        <div v-if="errorGen" class="alert alert-error" style="margin-top:12px"><strong>Falta completar:</strong><span>{{ errorGen }}</span></div>
      </section>
    </div>

    <!-- progreso -->
    <div v-if="cargando" class="card pad progress-wrap">
      <div class="progress-top">
        <span class="progress-label">{{ fase === 'procesando' ? 'Archivo enviado · el servidor está procesando e importando…' : 'Verificando y subiendo el archivo…' }}</span>
        <b class="progress-pct">{{ fase === 'procesando' ? '' : progreso + '%' }}</b>
      </div>
      <div class="progress-track"><div class="progress-fill" :class="{ indeterminate: fase === 'procesando' }" :style="{ width: fase === 'procesando' ? '35%' : progreso + '%' }"></div></div>
      <small class="progress-hint">No cierres la página. Los archivos grandes pueden tardar unos minutos.</small>
    </div>

    <!-- errores de verificación local -->
    <section v-if="verif && verif.errores.length && !cargando" class="card pad">
      <div class="result-head">
        <div><h3 class="result-title">La verificación detectó problemas — no se subió nada</h3><p class="result-sub">Corrige el archivo y vuelve a intentarlo.</p></div>
        <span class="badge is-err">{{ verif.errores.length }} error(es)</span>
      </div>
      <div class="two-tables">
        <div>
          <div class="block-head"><h4 class="h4">Errores</h4><span class="count err">{{ verif.errores.length }}</span></div>
          <div class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Detalle</th></tr></thead><tbody><tr v-for="(e,i) in verif.errores.slice(0,200)" :key="'e'+i"><td>{{ e.hoja }}</td><td class="num">{{ e.fila || '-' }}</td><td>{{ e.detalle }}</td></tr></tbody></table></div>
        </div>
        <div>
          <div class="block-head"><h4 class="h4">Advertencias</h4><span class="count warn">{{ verif.advertencias.length }}</span></div>
          <div v-if="!verif.advertencias.length" class="empty ok">Sin advertencias.</div>
          <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Detalle</th></tr></thead><tbody><tr v-for="(e,i) in verif.advertencias.slice(0,200)" :key="'a'+i"><td>{{ e.hoja }}</td><td class="num">{{ e.fila || '-' }}</td><td>{{ e.detalle }}</td></tr></tbody></table></div>
        </div>
      </div>
    </section>

    <!-- resultado importación -->
    <section v-if="resultado && !cargando" class="card pad">
      <div class="result-head">
        <div><h3 class="result-title">Resultado de la importación</h3><p class="result-sub">{{ nombreSubido }} · {{ resultado.procedencia || '-' }}<span v-if="resultado.id_importacion"> · importación #{{ resultado.id_importacion }}</span></p></div>
        <span class="badge" :class="estadoClase">{{ estadoTexto }}</span>
      </div>
      <div class="metrics-row">
        <div class="metric"><span class="metric-label">EDAN procesadas</span><span class="metric-value">{{ n(resultado.edanes?.procesados) }}</span></div>
        <div class="metric ok"><span class="metric-label">Insertadas</span><span class="metric-value">{{ n(resultado.edanes?.insertados) }}</span></div>
        <div class="metric warn"><span class="metric-label">Omitidas</span><span class="metric-value">{{ n(resultado.edanes?.omitidos) }}</span></div>
        <div class="metric err"><span class="metric-label">Errores</span><span class="metric-value">{{ n(resultado.edanes?.errores) }}</span></div>
        <div class="metric"><span class="metric-label">Localidades insertadas</span><span class="metric-value">{{ n(resultado.localidades?.insertadas) }}</span></div>
      </div>
      <div class="detail-layout">
        <section class="tabs-card">
          <div class="tabs">
            <button v-for="tb in tabs" :key="tb.id" type="button" class="tab" :class="{ active: tabActiva === tb.id }" @click="tabActiva = tb.id">{{ tb.label }} <span class="tab-n" :class="tb.tone">{{ tb.count }}</span></button>
          </div>
          <div class="tab-panel">
            <div v-if="tabActiva === 'motivos'">
              <div v-if="!motivos.length" class="empty ok">Sin motivos reportados.</div>
              <div v-else class="motivos"><div v-for="m in motivos" :key="m.motivo" class="motivo"><span class="motivo-n">{{ m.cantidad }}</span><span class="motivo-t">{{ m.motivo }}</span></div></div>
            </div>
            <div v-else-if="tabActiva === 'no_exitosos'">
              <div v-if="!(resultado.no_exitosos || []).length" class="empty ok">Ningún registro no exitoso.</div>
              <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Código EDAN</th><th>Motivo</th></tr></thead><tbody><tr v-for="(r,i) in (resultado.no_exitosos||[]).slice(0,100)" :key="'ne'+i"><td>{{ r.hoja || '-' }}</td><td class="num">{{ r.fila ?? '-' }}</td><td class="mono">{{ r.codigo_edan || '-' }}</td><td>{{ r.motivo || '-' }}</td></tr></tbody></table></div>
            </div>
            <div v-else-if="tabActiva === 'exitosos'">
              <div v-if="!(resultado.exitosos || []).length" class="empty">No hay registros exitosos.</div>
              <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Código EDAN</th><th>Origen</th><th>Acción</th></tr></thead><tbody><tr v-for="(r,i) in (resultado.exitosos||[]).slice(0,100)" :key="'ok'+i"><td class="mono">{{ r.codigo_edan || '-' }}</td><td class="mono muted">{{ r.origen_id || '-' }}</td><td><span class="pill-ok">{{ r.accion || 'ok' }}</span></td></tr></tbody></table></div>
            </div>
            <div v-else>
              <div v-if="!(resultado.advertencias || []).length" class="empty ok">Sin advertencias.</div>
              <div v-else class="table-wrap tall"><table class="tabla"><thead><tr><th>Hoja</th><th>Fila</th><th>Código</th><th>Detalle</th></tr></thead><tbody><tr v-for="(r,i) in (resultado.advertencias||[]).slice(0,100)" :key="'ad'+i"><td>{{ r.hoja || '-' }}</td><td class="num">{{ r.fila ?? '-' }}</td><td class="mono">{{ r.codigo_edan || '-' }}</td><td>{{ r.detalle || '-' }}</td></tr></tbody></table></div>
            </div>
          </div>
        </section>
        <aside class="card side-metrics">
          <h4 class="h4">Secciones del archivo</h4>
          <div class="metric-rows"><div v-for="s in seccionesLista" :key="s.key" class="metric-row"><span>{{ s.label }}</span><b>{{ s.value }}</b></div><div v-if="!seccionesLista.length" class="metric-row"><span class="muted">Sin datos de secciones</span><b>-</b></div></div>
        </aside>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { apiV2 } from '../../api/config'
import * as XLSX from 'xlsx'

const modo = ref<'archivo' | 'generar'>('archivo')

const archivo = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const cargando = ref(false)
const progreso = ref(0)
const fase = ref<'subiendo' | 'procesando' | ''>('')
const error = ref('')
const errorGen = ref('')
const resultado = ref<any>(null)
const verif = ref<any>(null)
const nombreSubido = ref('')
const tabActiva = ref<'motivos' | 'no_exitosos' | 'exitosos' | 'advertencias'>('no_exitosos')

const HOJAS_REQ = ['EDAN principal','4. Salud','5.1 Viales','5.2 Infra Públ.','6. Servicios','7. Educación','8. Vivienda','9.1 Agricultura','9.2 Pecuario','9.3 Infra Prod.','10. Protección','11. Necesidades Hum.','12. Comunidades']
const plantillaUrl = import.meta.env.BASE_URL + 'plantillas/FormatoBD_EDAN_plantilla.xlsx'

const n = (v: any) => { const x = Number(v); return Number.isFinite(x) ? x : 0 }
const formatBytes = (bytes: number) => { if (!bytes) return '0 B'; const k = 1024, s = ['B','KB','MB','GB']; const i = Math.min(Math.floor(Math.log(bytes)/Math.log(k)), s.length-1); return (bytes/Math.pow(k,i)).toFixed(i?1:0) + ' ' + s[i] }
const norm = (s: any) => String(s ?? '').trim().toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')

const motivos = computed(() => {
  const pm = resultado.value?.por_motivo || {}
  return Object.entries(pm).map(([motivo, cantidad]: [string, any]) => ({ motivo, cantidad: Number(cantidad) || 0 })).sort((a, b) => b.cantidad - a.cantidad)
})
const seccionesLista = computed(() => {
  const sec = resultado.value?.secciones || {}
  return Object.entries(sec).map(([key, value]: [string, any]) => ({ key, label: String(key).replace(/_/g, ' '), value: Number(value) || 0 }))
})
const tabs = computed(() => [
  { id: 'motivos' as const, label: 'Por motivo', count: motivos.value.length, tone: '' },
  { id: 'no_exitosos' as const, label: 'No exitosos', count: (resultado.value?.no_exitosos || []).length, tone: 'err' },
  { id: 'exitosos' as const, label: 'Exitosos', count: (resultado.value?.exitosos || []).length, tone: 'ok' },
  { id: 'advertencias' as const, label: 'Advertencias', count: (resultado.value?.advertencias || []).length, tone: 'warn' },
])
const estadoTexto = computed(() => {
  if (!resultado.value) return '-'
  const err = n(resultado.value?.edanes?.errores)
  const omit = n(resultado.value?.edanes?.omitidos)
  if (err > 0) return 'Con errores'
  if (omit > 0) return 'Con omisiones'
  return 'Completada'
})
const estadoClase = computed(() => {
  const err = n(resultado.value?.edanes?.errores)
  const omit = n(resultado.value?.edanes?.omitidos)
  if (err > 0) return 'is-err'
  if (omit > 0) return 'is-warn'
  return 'is-ok'
})

function onFileChange(e: Event) { const input = e.target as HTMLInputElement; archivo.value = input.files?.[0] || null; error.value = ''; verif.value = null }
function onDrop(e: DragEvent) { const f = e.dataTransfer?.files?.[0]; if (f) { archivo.value = f; error.value = ''; verif.value = null } }
function limpiarArchivo() { archivo.value = null; if (fileInput.value) fileInput.value.value = '' }
function limpiarTodo() { limpiarArchivo(); resultado.value = null; verif.value = null; error.value = ''; tabActiva.value = 'no_exitosos' }

/* ───────── verificación local (misma lógica que probamos contra la API) ───────── */
async function analizar(file: File) {
  const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  const errores: any[] = []
  const advertencias: any[] = []
  const names: string[] = wb.SheetNames || []
  for (const req of HOJAS_REQ) {
    if (!names.some(x => norm(x) === norm(req))) errores.push({ hoja: req, fila: '', detalle: 'Falta la hoja obligatoria (debe existir aunque esté vacía).' })
  }
  const sheetBy = (req: string) => names.find(x => norm(x) === norm(req))
  const getRows = (sn: string | undefined) => { if (!sn) return []; const ws = (wb.Sheets as any)[sn]; if (!ws) return []; return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as any[][] }
  const headerRowIndex = (rows: any[][]) => { for (let i = 0; i < Math.min(rows.length, 10); i++) { if ((rows[i] || []).map(norm).some((c: string) => c.includes('codigo edan'))) return i } return -1 }

  const codigos = new Set<string>()
  let filasPrincipal = 0
  const principal = getRows(sheetBy('EDAN principal'))
  if (principal.length) {
    const hIdx = headerRowIndex(principal)
    if (hIdx < 0) errores.push({ hoja: 'EDAN principal', fila: '', detalle: 'No se encontró la fila de encabezados (Código EDAN…).' })
    else {
      const headers = (principal[hIdx] || []).map(norm)
      const ix = (k: string) => headers.findIndex((h: string) => h.includes(k))
      const idxCodigo = ix('codigo edan'), idxDep = ix('departamento'), idxProv = ix('provincia'), idxMun = ix('municipio'), idxTipo = ix('tipo evento'), idxFecha = ix('fecha evento')
      for (const [cond, nombre] of [[idxCodigo < 0, 'Código EDAN'], [idxDep < 0, 'Departamento'], [idxProv < 0, 'Provincia'], [idxMun < 0, 'Municipio'], [idxTipo < 0, 'Tipo Evento'], [idxFecha < 0, 'Fecha Evento']] as [boolean, string][]) {
        if (cond) errores.push({ hoja: 'EDAN principal', fila: hIdx + 1, detalle: 'Falta columna: ' + nombre + '.' })
      }
      if (idxCodigo >= 0) {
        for (let i = hIdx + 1; i < principal.length; i++) {
          const row = principal[i] || []
          if (!row.filter((c: any) => String(c ?? '').trim() !== '').length) continue
          filasPrincipal++
          const filaExcel = i + 1
          const codigo = String(row[idxCodigo] ?? '').trim()
          if (!codigo) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Código EDAN vacío.' })
          else { if (codigos.has(codigo)) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Código EDAN duplicado: ' + codigo + '.' }); codigos.add(codigo) }
          if (idxDep >= 0 && !String(row[idxDep] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Departamento vacío.' })
          if (idxProv >= 0 && !String(row[idxProv] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Provincia vacía.' })
          if (idxMun >= 0 && !String(row[idxMun] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Municipio vacío.' })
          if (idxTipo >= 0 && !String(row[idxTipo] ?? '').trim()) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Tipo de evento vacío.' })
          if (idxFecha >= 0 && (row[idxFecha] === '' || row[idxFecha] == null)) errores.push({ hoja: 'EDAN principal', fila: filaExcel, detalle: 'Fecha de evento vacía.' })
        }
        if (filasPrincipal === 0) errores.push({ hoja: 'EDAN principal', fila: '', detalle: 'No hay filas de datos en EDAN principal.' })
      }
    }
  } else if (names.length) {
    errores.push({ hoja: 'EDAN principal', fila: '', detalle: 'La hoja está vacía.' })
  }

  let filasComunidades = 0
  const paresComunidad = new Set<string>()
  const com = getRows(sheetBy('12. Comunidades'))
  if (com.length) {
    const hIdx = headerRowIndex(com)
    if (hIdx >= 0) {
      const headers = (com[hIdx] || []).map(norm)
      const cCod = headers.findIndex((h: string) => h.includes('codigo edan'))
      const cId = headers.findIndex((h: string) => h === 'id')
      const cLoc = headers.findIndex((h: string) => h.includes('localidad'))
      if (cCod < 0) errores.push({ hoja: '12. Comunidades', fila: hIdx + 1, detalle: 'Falta columna: Código EDAN.' })
      for (let i = hIdx + 1; i < com.length; i++) {
        const row = com[i] || []
        if (!row.filter((c: any) => String(c ?? '').trim() !== '').length) continue
        filasComunidades++
        const cod = String(row[cCod] ?? '').trim()
        const id = cId >= 0 ? String(row[cId] ?? '').trim() : ''
        if (cLoc >= 0 && !String(row[cLoc] ?? '').trim()) errores.push({ hoja: '12. Comunidades', fila: i + 1, detalle: 'Localidad vacía.' })
        if (cod) { if (id) paresComunidad.add(cod + '|' + id); if (codigos.size && !codigos.has(cod)) errores.push({ hoja: '12. Comunidades', fila: i + 1, detalle: 'Código EDAN no existe en EDAN principal: ' + cod + '.' }) }
      }
    }
  }

  for (const name of names) {
    if (norm(name) === norm('EDAN principal') || norm(name) === norm('12. Comunidades')) continue
    const rows = getRows(name)
    const hi = headerRowIndex(rows)
    if (hi < 0) continue
    const hs = (rows[hi] || []).map(norm)
    const ci = hs.findIndex((h: string) => h.includes('codigo edan'))
    const ii = hs.findIndex((h: string) => h === 'id')
    if (ci < 0) continue
    for (let i = hi + 1; i < rows.length; i++) {
      const row = rows[i] || []
      if (!row.filter((c: any) => String(c ?? '').trim() !== '').length) continue
      const cod = String(row[ci] ?? '').trim()
      if (cod && codigos.size && !codigos.has(cod)) errores.push({ hoja: name, fila: i + 1, detalle: 'Código EDAN no existe en EDAN principal: ' + cod + '.' })
      if (ii >= 0 && paresComunidad.size) {
        const id = String(row[ii] ?? '').trim()
        if (cod && id && !paresComunidad.has(cod + '|' + id)) errores.push({ hoja: name, fila: i + 1, detalle: 'La comunidad (ID ' + id + ') del EDAN ' + cod + ' no está en 12. Comunidades.' })
      }
    }
  }

  return { errores, advertencias, hojasEncontradas: HOJAS_REQ.filter(h => names.some(x => norm(x) === norm(h))).length, filasPrincipal, filasComunidades }
}

/* ───────── subir a la API ───────── */
async function subir(file: File) {
  nombreSubido.value = file.name
  cargando.value = true
  progreso.value = 0
  fase.value = 'subiendo'
  error.value = ''
  try {
    const fd = new FormData()
    fd.append('archivo', file)
    const { data } = await apiV2.post('/edan/importar-excel-formato', fd, {
      params: { modo: 'importar' },
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 0,
      onUploadProgress: (e: any) => {
        if (e.total) {
          progreso.value = Math.min(99, Math.round((e.loaded / e.total) * 100))
          if (progreso.value >= 99) fase.value = 'procesando'
        }
      }
    })
    fase.value = 'procesando'
    progreso.value = 100
    resultado.value = (data as any)?.data ?? data
    tabActiva.value = (resultado.value?.no_exitosos?.length ? 'no_exitosos' : (resultado.value?.advertencias?.length ? 'advertencias' : 'exitosos'))
  } catch (e: any) {
    const msg = e?.response?.data?.detail || e?.response?.data?.message || e?.message || 'Error al procesar el archivo'
    error.value = typeof msg === 'string' ? msg : JSON.stringify(msg)
  } finally {
    cargando.value = false
    fase.value = ''
  }
}

async function verificarYSubir() {
  if (!archivo.value || cargando.value) return
  error.value = ''
  verif.value = null
  resultado.value = null
  cargando.value = true
  try {
    verif.value = await analizar(archivo.value)
  } catch (e: any) {
    error.value = e?.message || 'No se pudo leer el archivo'
    verif.value = null
    cargando.value = false
    return
  }
  cargando.value = false
  if (verif.value && verif.value.errores.length) return
  await subir(archivo.value)
}

/* ───────── generar en la web ───────── */
const gen = ref<any>({ codigo_edan: '', departamento: '', provincia: '', municipio: '', tipo_evento: '', fecha_evento: '', fecha_llenado: '', hora_evento: '', nombre_alcalde: '', celular_alcalde: '', poblacion_afectada: 0, familias_afectadas: 0, familias_damnificadas: 0 })
const comunidades = ref<any[]>([{ localidad: '', fecha_evento: '', poblacion_afectada: 0, familias_afectadas: 0, familias_damnificadas: 0 }])
function agregarComunidad() { comunidades.value.push({ localidad: '', fecha_evento: '', poblacion_afectada: 0, familias_afectadas: 0, familias_damnificadas: 0 }) }
const genListo = computed(() => {
  const g = gen.value
  return !!(g.codigo_edan && g.departamento && g.provincia && g.municipio && g.tipo_evento && g.fecha_evento) && comunidades.value.some(c => String(c.localidad).trim())
})

function construirWorkbook(): File {
  errorGen.value = ''
  const g = gen.value
  const faltan: string[] = []
  if (!g.codigo_edan) faltan.push('Código EDAN')
  if (!g.departamento) faltan.push('Departamento')
  if (!g.provincia) faltan.push('Provincia')
  if (!g.municipio) faltan.push('Municipio')
  if (!g.tipo_evento) faltan.push('Tipo de evento')
  if (!g.fecha_evento) faltan.push('Fecha evento')
  const locs = comunidades.value.filter(c => String(c.localidad).trim())
  if (!locs.length) faltan.push('al menos una comunidad')
  if (faltan.length) { errorGen.value = faltan.join(', '); throw new Error('form') }

  const wb = XLSX.utils.book_new()
  const aoa = (rows: any[][]) => XLSX.utils.aoa_to_sheet(rows)
  const isoAfecha = (iso: string) => { if (!iso) return ''; const [y, m, dd] = iso.split('-'); return dd + '/' + m + '/' + y }
  const sec1 = ['Sección 1. Datos Generales','','','','','','','','','','','','Sección 2. Población Afectada/Damnificada','','','Sección 3.2 Impacto en la Población', ...Array(19).fill(''), 'Sección 3.3 Primera Respuesta','','','']
  const head1 = ['Código EDAN','Estado','Departamento','Provincia','Municipio','N° Localidades','Nombre Alcalde','Celular Alcalde','Fecha Llenado','Fecha Evento','Hora Evento','Tipo Evento','Población Afectada','Familias Afectadas','Familias Damnificadas','Fallec. 0-5','Heridos 0-5','Desap. 0-5','Obs. 0-5','Fallec. 6-18','Heridos 6-18','Desap. 6-18','Obs. 6-18','Fallec. 19-60','Heridos 19-60','Desap. 19-60','Obs. 19-60','Fallec. 60+','Heridos 60+','Desap. 60+','Obs. 60+','TOTAL Fallec.','TOTAL Heridos','TOTAL Desap.','Búsqueda','Salvamento/Rescate','Evacuación','Obs. Primera Respuesta']
  const row1 = [g.codigo_edan,'Aprobado',g.departamento,g.provincia,g.municipio,locs.length,g.nombre_alcalde,g.celular_alcalde,isoAfecha(g.fecha_llenado),isoAfecha(g.fecha_evento),g.hora_evento,g.tipo_evento,n(g.poblacion_afectada),n(g.familias_afectadas),n(g.familias_damnificadas),0,0,0,'',0,0,0,'',0,0,0,'',0,0,0,'',0,0,0,'No','No','No','']
  XLSX.utils.book_append_sheet(wb, aoa([sec1, head1, row1]), 'EDAN principal')
  const sheets: Record<string, string[]> = {
    '4. Salud': ['Código EDAN','ID','Municipio','Nombre Centro de Salud','Localidad/Comunidad','Nivel de Atención','Daño Parcial','Daño Total','N° Médicos','N° Enfermeras','N° Otros','Personas con atención inmediata (4.2)','Otras necesidades (4.2)','Observaciones (4.2)'],
    '5.1 Viales': ['Código EDAN','ID','Municipio','Localidad','Tipo','Tramo','Daño Parcial (Km)','Daño Total (Km)','Necesidades Inmediatas','Observaciones'],
    '5.2 Infra Públ.': ['Código EDAN','ID','Municipio','Localidad','Comunidad','Tipo de Estructura','Daño Parcial','Daño Total','Observaciones'],
    '6. Servicios': ['Código EDAN','ID','Municipio','Localidad','Servicio','Daño Parcial','Daño Total','Necesidades Inmediatas','Observaciones'],
    '7. Educación': ['Código EDAN','ID','Municipio','Localidad','Establecimiento','Comunidad','Daño Parcial','Daño Total','Suspensión de Clases','Pérdida de Material','Funciona como Albergue','N° Estudiantes','N° Profesores','N° Administrativos','Observaciones'],
    '8. Vivienda': ['Código EDAN','ID','Municipio','Localidad','Comunidad','N° de Viviendas','Viviendas Parcial','Viviendas Total','Necesidades','Observaciones'],
    '9.1 Agricultura': ['Código EDAN','ID','Municipio','Localidad','Tipo de Cultivo','Has. Afectadas','Has. Perdidas','Necesidades','Observaciones'],
    '9.2 Pecuario': ['Código EDAN','ID','Municipio','Localidad','Especie','Raza','Animales Afectados','Animales Muertos','Necesidades','Observaciones'],
    '9.3 Infra Prod.': ['Código EDAN','ID','Municipio','Localidad','Tipo','Parcial (N°)','Total (N°)'],
    '10. Protección': ['Código EDAN','ID','Municipio','Localidad','Grupo vulnerable','Mujeres','Hombres','Total','Apoyo psicosocial','Reposición Documentos','Observaciones'],
    '11. Necesidades Hum.': ['Código EDAN','ID','Municipio','Localidad','Ayuda Humanitaria','Observación'],
  }
  for (const [name, headers] of Object.entries(sheets)) XLSX.utils.book_append_sheet(wb, aoa([headers]), name)
  const comHeaders = ['Código EDAN','ID','Municipio','Localidad','Estado Localidad','Fecha Llenado','Fecha Evento','Población Afectada','Familias Afectadas','Familias Damnificadas']
  const comRows = locs.map((c: any, i: number) => [g.codigo_edan, i + 1, g.municipio, String(c.localidad).trim(), 'Aprobado UGR', isoAfecha(g.fecha_llenado), isoAfecha(c.fecha_evento || g.fecha_evento), n(c.poblacion_afectada), n(c.familias_afectadas), n(c.familias_damnificadas)])
  XLSX.utils.book_append_sheet(wb, aoa([comHeaders, ...comRows]), '12. Comunidades')

  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  return new File([out], 'FormatoBD_EDAN_' + String(g.codigo_edan).replace(/[^\w.-]+/g, '_') + '.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

async function generarYSubir() {
  if (cargando.value) return
  resultado.value = null; verif.value = null; error.value = ''
  let file: File
  try { file = construirWorkbook() } catch { return }
  await subir(file)
}

function guardarLocal() {
  let f: File
  try { f = construirWorkbook() } catch { return }
  const url = URL.createObjectURL(f)
  const a = document.createElement('a')
  a.href = url
  a.download = f.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
</script>
<style scoped>
.import-page { display:flex; flex-direction:column; gap:18px; width:100%; color:#0f172a; }
.card { background:#fff; border:1px solid #e6eaf1; border-radius:16px; box-shadow:0 1px 3px rgba(15,23,42,.05); }
.pad { padding:22px 24px; }
.eyebrow { margin:0 0 4px; font-size:11px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:#b45309; }
.title { margin:0; font-size:22px; font-weight:800; letter-spacing:-.01em; }
.sub { margin:6px 0 18px; font-size:13.5px; color:#64748b; line-height:1.6; max-width:780px; }
.h4 { font-size:13.5px; font-weight:800; margin:0; }

.flow { padding:20px 24px; }
.flow-head { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; }
.flow-title { margin:2px 0 0; font-size:24px; font-weight:800; letter-spacing:-.01em; }
.flow-sub { margin:6px 0 16px; font-size:13px; color:#64748b; }
.btn-plantilla { flex:none; background:#b45309; border-color:#b45309; color:#fff; box-shadow:0 1px 2px rgba(180,83,9,.3); }
.btn-plantilla:hover { background:#92400e; }

.modos { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.modo { display:flex; align-items:center; gap:14px; text-align:left; border:1.5px solid #e2e8f0; background:#fbfcfe; border-radius:14px; padding:14px 18px; cursor:pointer; transition:.15s; }
.modo:hover { border-color:#b9c6d8; }
.modo.active { border-color:#1e3a5f; background:#f4f7fb; box-shadow:0 0 0 3px rgba(30,58,95,.08); }
.modo-n { width:32px; height:32px; border-radius:10px; background:#eef2f7; color:#475569; font-weight:800; display:inline-flex; align-items:center; justify-content:center; flex:none; }
.modo.active .modo-n { background:#1e3a5f; color:#fff; }
.modo-t strong { display:block; font-size:14.5px; color:#0f172a; }
.modo-t small { display:block; font-size:12px; color:#64748b; margin-top:2px; }

.stage { display:flex; flex-direction:column; gap:16px; }
.panel-ancha { max-width:100%; }

.drop { position:relative; display:flex; align-items:center; gap:16px; padding:24px; border:1.5px dashed #c3cfe0; border-radius:14px; background:linear-gradient(180deg,#fafcfe,#f6f9fc); cursor:pointer; transition:.15s; margin-bottom:16px; }
.drop:hover { border-color:#8aa3c2; background:#f4f8fc; }
.file-input { position:absolute; inset:0; opacity:0; cursor:pointer; }
.drop-ic { width:54px; height:54px; border-radius:14px; background:#fff; border:1px solid #dbe4f0; color:#1e3a5f; display:flex; align-items:center; justify-content:center; flex:none; box-shadow:0 1px 2px rgba(15,23,42,.05); }
.drop-tx { flex:1; min-width:0; }
.drop-tx strong { display:block; font-size:15px; word-break:break-word; }
.drop-tx span { display:block; font-size:12px; color:#64748b; margin-top:4px; }

.file-card { display:flex; align-items:center; gap:14px; padding:16px 18px; border:1px solid #cfe0f4; background:#f5f9ff; border-radius:14px; margin-bottom:16px; }
.file-ic { width:44px; height:44px; border-radius:12px; background:#fff; border:1px solid #e2e8f0; color:#1e3a5f; display:flex; align-items:center; justify-content:center; flex:none; }
.file-info { flex:1; min-width:0; }
.file-info strong { display:block; font-size:14px; word-break:break-word; }
.file-info span { display:block; font-size:12px; color:#64748b; margin-top:3px; }
.link-danger { border:0; background:transparent; color:#dc2626; font-weight:700; font-size:12px; cursor:pointer; padding:6px 8px; border-radius:8px; }
.link-danger:hover { background:#fef2f2; }
.link-danger:disabled { opacity:.5; cursor:not-allowed; }

.actions { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
.btn { display:inline-flex; align-items:center; gap:8px; border:1px solid transparent; border-radius:10px; padding:11px 18px; font-size:13.5px; font-weight:700; cursor:pointer; text-decoration:none; transition:.14s; color:inherit; }
.btn:disabled { opacity:.55; cursor:not-allowed; }
.btn-import { background:#059669; border-color:#059669; color:#fff; font-size:14.5px; padding:13px 26px; box-shadow:0 1px 2px rgba(5,150,105,.3); }
.btn-import:hover:not(:disabled) { background:#047857; }
.btn-ghost { border-color:#d6dee9; color:#334155; background:#fff; }
.btn-ghost:hover { background:#f1f5f9; }
.btn-sm { padding:7px 12px; font-size:12px; }
.spinner { width:14px; height:14px; border:2px solid rgba(255,255,255,.35); border-top-color:#fff; border-radius:50%; animation:spin .7s linear infinite; }
@keyframes spin { to { transform:rotate(360deg); } }

.alert { padding:12px 14px; border-radius:10px; font-size:13px; margin-top:12px; display:flex; gap:8px; }
.alert-error { background:#fef2f2; color:#991b1b; border:1px solid #fecaca; }

.progress-wrap { display:flex; flex-direction:column; gap:8px; }
.progress-top { display:flex; justify-content:space-between; align-items:center; gap:10px; }
.progress-label { font-size:13px; font-weight:700; color:#1e3a5f; }
.progress-track { height:8px; border-radius:999px; background:#e2e8f0; overflow:hidden; }
.progress-fill { height:100%; background:linear-gradient(90deg,#1e3a5f,#3b82f6); border-radius:999px; transition:width .3s; }
.progress-fill.indeterminate { animation:slide 1.3s ease-in-out infinite; }
@keyframes slide { 0% { margin-left:-35%; } 100% { margin-left:100%; } }
.progress-hint { font-size:11.5px; color:#64748b; }

.form-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:12px; }
.field { display:flex; flex-direction:column; gap:5px; }
.field span { font-size:11.5px; font-weight:700; color:#475569; }
.input { padding:9px 11px; border:1px solid #d6dee9; border-radius:9px; font-size:13px; min-height:38px; background:#fff; width:100%; box-sizing:border-box; }
.input:focus { outline:none; border-color:#1e3a5f; box-shadow:0 0 0 3px rgba(30,58,95,.09); }
.input-sm { min-height:34px; padding:7px 9px; }

.block-head { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
.table-wrap { border:1px solid #e6eaf1; border-radius:12px; overflow:auto; }
.table-wrap.tall { max-height:400px; }
.tabla { width:100%; border-collapse:collapse; font-size:12.5px; }
.tabla th,.tabla td { padding:10px 12px; border-bottom:1px solid #eef2f7; text-align:left; vertical-align:top; }
.tabla th { background:#f8fafc; color:#475569; font-weight:700; font-size:11px; text-transform:uppercase; letter-spacing:.04em; position:sticky; top:0; }
.tabla .num { text-align:right; white-space:nowrap; }
.mono { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11.5px; }
.muted { color:#64748b; }
.empty { padding:22px; text-align:center; color:#64748b; font-size:13px; background:#f8fafc; border:1px dashed #dbe3ec; border-radius:12px; }
.empty.ok { color:#047857; background:#f2fdf7; border-color:#bbf7d0; }
.pill-ok { display:inline-block; padding:2px 9px; border-radius:999px; background:#ecfdf5; color:#047857; font-size:11px; font-weight:700; }

.two-tables { display:grid; grid-template-columns:1fr 1fr; gap:18px; }
.result-head { display:flex; justify-content:space-between; align-items:flex-start; gap:16px; margin-bottom:16px; }
.result-title { margin:0; font-size:18px; font-weight:800; }
.result-sub { margin:4px 0 0; font-size:12px; color:#64748b; }
.badge { padding:7px 12px; border-radius:999px; font-size:12px; font-weight:800; flex:none; }
.badge.is-ok { background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; }
.badge.is-warn { background:#fffbeb; color:#b45309; border:1px solid #fde68a; }
.badge.is-err { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; }
.count { min-width:24px; height:24px; padding:0 8px; border-radius:999px; font-size:11.5px; font-weight:800; display:inline-flex; align-items:center; justify-content:center; }
.count.ok { background:#ecfdf5; color:#047857; } .count.err { background:#fef2f2; color:#dc2626; } .count.warn { background:#fffbeb; color:#b45309; }

.metrics-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin-bottom:16px; }
.metric { border:1px solid #e6eaf1; border-radius:12px; padding:14px 16px; background:#fbfcfe; }
.metric-label { display:block; font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:.06em; color:#64748b; }
.metric-value { display:block; margin-top:6px; font-size:28px; font-weight:800; line-height:1; }
.metric.ok .metric-value { color:#059669; } .metric.warn .metric-value { color:#d97706; } .metric.err .metric-value { color:#dc2626; }

.detail-layout { display:grid; grid-template-columns:minmax(0,2.1fr) minmax(260px,1fr); gap:16px; align-items:start; }
.tabs-card { border:1px solid #e6eaf1; border-radius:14px; overflow:hidden; background:#fff; }
.tabs { display:flex; gap:2px; padding:8px 8px 0; border-bottom:1px solid #e6eaf1; background:#f8fafc; flex-wrap:wrap; }
.tab { border:0; background:transparent; padding:10px 13px; font-size:13px; font-weight:700; color:#64748b; cursor:pointer; border-bottom:2px solid transparent; display:inline-flex; align-items:center; gap:8px; border-radius:8px 8px 0 0; }
.tab:hover { color:#1e3a5f; background:#eef3f9; }
.tab.active { color:#1e3a5f; border-bottom-color:#1e3a5f; background:#fff; }
.tab-n { min-width:20px; height:20px; padding:0 6px; border-radius:999px; background:#eef2f7; color:#475569; font-size:11px; display:inline-flex; align-items:center; justify-content:center; }
.tab-n.ok { background:#ecfdf5; color:#047857; } .tab-n.err { background:#fef2f2; color:#dc2626; } .tab-n.warn { background:#fffbeb; color:#b45309; }
.tab-panel { padding:16px; }
.side-metrics { padding:18px; }
.metric-rows { display:flex; flex-direction:column; gap:4px; }
.metric-row { display:flex; justify-content:space-between; gap:10px; font-size:12.5px; color:#475569; padding:7px 2px; border-bottom:1px dashed #eef2f7; }
.metric-row:last-child { border-bottom:0; }
.metric-row b { color:#0f172a; }
.motivos { display:flex; flex-wrap:wrap; gap:8px; }
.motivo { display:inline-flex; align-items:center; gap:8px; padding:8px 11px; background:#fff7ed; border:1px solid #fed7aa; border-radius:10px; font-size:12.5px; color:#9a3412; }
.motivo-n { font-weight:800; background:#fff; border:1px solid #fed7aa; border-radius:999px; min-width:22px; text-align:center; padding:1px 7px; }

@media (max-width:1100px) { .two-tables { grid-template-columns:1fr; } .detail-layout { grid-template-columns:1fr; } }
@media (max-width:700px) { .modos { grid-template-columns:1fr; } .actions { flex-direction:column; align-items:stretch; } .btn { justify-content:center; } }
</style>
