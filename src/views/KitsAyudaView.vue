<template>
  <div class="kits-page">
    <div class="kits-top">
      <div>
        <p class="kits-kicker">RIDA · Ayuda humanitaria</p>
        <h1 class="kits-title">Kits de ayuda humanitaria</h1>
        <p class="kits-sub">Define los kits geográficos (BOM) que usa el motor E1 para calcular necesidades según el empadronamiento.</p>
      </div>
      <div class="kits-top-actions">
        <button class="btn btn-secondary" @click="cargar" :disabled="cargando">{{ cargando ? 'Actualizando…' : 'Actualizar' }}</button>
        <button class="btn btn-primary" @click="abrirNuevo" :disabled="!puedeGestionar">+ Nuevo kit</button>
      </div>
    </div>

    <div v-if="error" class="alert alert-error">{{ error }}</div>
    <div v-if="ok" class="alert alert-ok">{{ ok }}</div>

    <div class="card note-card">
      <div class="note-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      </div>
      <div>
        <p class="note-title">?C?mo se usa?</p>
        <p class="note-text">
          Cada kit indica qué artículos y cantidades corresponden por <b>persona</b> o por <b>familia</b>, según su territorio (municipal, departamental, zona o nacional).
          <span v-if="esRolMunicipal"> Como UGR Municipal, puedes gestionar únicamente el kit de tu municipio.</span>
        </p>
      </div>
    </div>

    <div class="card filtros">
      <div class="filtros-grid">
        <label class="field field-grow">
          <span>Buscar</span>
          <input v-model="q" class="input" placeholder="Código o nombre del kit..." @keyup.enter="cargar" />
        </label>
        <label class="field">
          <span>Alcance</span>
          <select v-model="filtroAlcance" class="input">
            <option value="">Todos</option>
            <option value="MUNICIPAL">Municipal</option>
            <option value="DEPARTAMENTAL">Departamental</option>
            <option value="ZONA">Zona</option>
            <option value="NACIONAL">Nacional</option>
          </select>
        </label>
        <div class="field field-actions">
          <span class="field-label-spacer">&nbsp;</span>
          <button class="btn btn-secondary" @click="cargar" :disabled="cargando">Filtrar</button>
        </div>
      </div>
    </div>

    <div class="card table-card">
      <div class="table-head">
        <div>
          <h2 class="table-title">Kits registrados</h2>
          <p class="table-sub">{{ kitsFiltrados.length }} kit(s){{ q || filtroAlcance ? ` (filtrado de ${kits.length})` : '' }}</p>
        </div>
      </div>

      <div v-if="cargando" class="loading">Cargando kits...</div>
      <div v-else class="table-wrap">
        <table class="tabla">
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>Alcance</th>
              <th>Territorio</th>
              <th class="num">Artículos</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="kitsFiltrados.length === 0">
              <td colspan="7" class="empty">No hay kits para mostrar.</td>
            </tr>
            <tr v-for="k in kitsFiltrados" :key="k.idKit ?? k.id">
              <td class="mono">{{ k.codigo || '—' }}</td>
              <td>
                <div class="name-cell">
                  <span class="name-main">{{ k.nombre || '—' }}</span>
                  <span v-if="k.baseNormativa" class="name-sub">{{ k.baseNormativa }}</span>
                </div>
              </td>
              <td>{{ alcanceLabel(k.alcance) }}</td>
              <td>{{ territorioKit(k) }}</td>
              <td class="num">{{ Array.isArray(k.detalles) ? k.detalles.length : '—' }}</td>
              <td>
                <span :class="(k.activo === false || k.activo === 0) ? 'estado-off' : 'estado-on'">
                  {{ (k.activo === false || k.activo === 0) ? 'Inactivo' : 'Activo' }}
                </span>
              </td>
              <td class="acciones">
                <button class="btn-link" @click="editar(k)" :disabled="!puedeEditarKit(k)">Editar</button>
                <button class="btn-link danger" @click="eliminar(k)" :disabled="!puedeEditarKit(k)">Eliminar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="modalAbierto" class="modal-backdrop" @click.self="cerrarModal">
      <div class="modal">
        <div class="modal-header">
          <div>
            <p class="modal-kicker">{{ form.idKit ? 'Editar configuración' : 'Nuevo registro' }}</p>
            <h2>{{ form.idKit ? 'Editar kit' : 'Nuevo kit' }}</h2>
          </div>
          <button class="btn-close" @click="cerrarModal" aria-label="Cerrar">×</button>
        </div>
        <div class="modal-body">
          <div v-if="formError" class="alert alert-error">{{ formError }}</div>
          <div v-if="cargandoDetalle" class="loading">Cargando detalle del kit...</div>

          <template v-else>
            <div class="form-section">
              <h3 class="section-title">Datos del kit</h3>
              <div class="form-grid">
                <label class="field">
                  <span>Código *</span>
                  <input v-model="form.codigo" class="input" placeholder="Ej. KIT-SCZ-01" />
                </label>
                <label class="field">
                  <span>Nombre *</span>
                  <input v-model="form.nombre" class="input" placeholder="Ej. Kit inundación Santa Cruz" />
                </label>
                <label class="field">
                  <span>Alcance *</span>
                  <select v-model="form.alcance" class="input" :disabled="esRolMunicipal">
                    <option value="MUNICIPAL">Municipal</option>
                    <option value="DEPARTAMENTAL">Departamental</option>
                    <option value="ZONA">Zona</option>
                    <option value="NACIONAL">Nacional</option>
                  </select>
                </label>

                <label class="field" v-if="form.alcance === 'MUNICIPAL'">
                  <span>Municipio *</span>
                  <select v-model.number="form.idMunicipio" class="input" :disabled="esRolMunicipal">
                    <option :value="null">Seleccione...</option>
                    <option v-for="m in municipios" :key="m.idMunicipio ?? m.id" :value="Number(m.idMunicipio ?? m.id)">
                      {{ m.nombre || m.municipio }}
                    </option>
                  </select>
                </label>
                <label class="field" v-if="form.alcance === 'DEPARTAMENTAL'">
                  <span>Departamento *</span>
                  <select v-model.number="form.idDepartamento" class="input">
                    <option :value="null">Seleccione...</option>
                    <option v-for="d in departamentos" :key="d.idDepartamento ?? d.id" :value="Number(d.idDepartamento ?? d.id)">
                      {{ d.nombre || d.departamento }}
                    </option>
                  </select>
                </label>
                <label class="field" v-if="form.alcance === 'ZONA'">
                  <span>Zona geográfica *</span>
                  <select v-model.number="form.idZona" class="input">
                    <option :value="null">Seleccione...</option>
                    <option v-for="z in zonas" :key="z.idZona ?? z.id" :value="Number(z.idZona ?? z.id)">
                      {{ z.nombre || z.codigo }}
                    </option>
                  </select>
                </label>

                <label class="field">
                  <span>Objetivo de referencia</span>
                  <select v-model="form.objetivo" class="input">
                    <option value="">(opcional)</option>
                    <option value="POR_PERSONA">Por persona</option>
                    <option value="POR_FAMILIA">Por familia</option>
                  </select>
                </label>
                <label class="field field-full">
                  <span>Base normativa (opcional)</span>
                  <input v-model="form.baseNormativa" class="input" placeholder="Ej. Ley 602 art. 5; DS 2342 art. 61" />
                </label>
                <label class="field check-field">
                  <span class="field-label-spacer">&nbsp;</span>
                  <span class="check"><input type="checkbox" v-model="form.activo" /> Kit activo</span>
                </label>
              </div>
            </div>

            <div class="form-section">
              <div class="detalles-head">
                <div>
                  <h3 class="section-title">Artículos del kit (BOM)</h3>
                  <p class="section-sub">Define la cantidad base por artículo. El motor multiplica por personas o familias según la unidad base.</p>
                </div>
                <button class="btn btn-secondary btn-sm" @click="agregarDetalle">+ Agregar artículo</button>
              </div>
              <div class="detalles-wrap">
                <table class="tabla tabla-sm">
                  <thead>
                    <tr>
                      <th style="min-width:260px">Artículo</th>
                      <th style="width:140px">Cantidad base</th>
                      <th style="width:170px">Unidad base</th>
                      <th style="width:180px">Condición</th>
                      <th style="width:90px"></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="form.detalles.length === 0">
                      <td colspan="5" class="empty">Agrega al menos un artículo al kit.</td>
                    </tr>
                    <tr v-for="(d, i) in form.detalles" :key="i">
                      <td>
                        <select v-model.number="d.idArticulo" class="input input-sm">
                          <option :value="0">Seleccione un artículo...</option>
                          <option v-for="a in articulos" :key="a.idArticulo ?? a.id" :value="Number(a.idArticulo ?? a.id)">
                            {{ a.nombre || a.articulo }}{{ a.unidadMedida || a.unidad ? ` (${a.unidadMedida || a.unidad})` : '' }}
                          </option>
                        </select>
                      </td>
                      <td><input v-model.number="d.cantidadBase" type="number" min="0" step="0.01" class="input input-sm" /></td>
                      <td>
                        <select v-model="d.unidadBase" class="input input-sm">
                          <option value="POR_PERSONA">Por persona</option>
                          <option value="POR_FAMILIA">Por familia</option>
                        </select>
                      </td>
                      <td>
                        <select v-model="d.condicion" class="input input-sm">
                          <option value="TODOS">Todos</option>
                          <option value="GESTANTE">Gestante</option>
                          <option value="LACTANTE">Lactante</option>
                          <option value="NNA_0_5">NNA 0-5</option>
                          <option value="NNA_6_12">NNA 6-12</option>
                          <option value="ADULTO_MAYOR">Adulto mayor</option>
                          <option value="DISCAPACIDAD">Discapacidad</option>
                          <option value="SEXO_F">Sexo F</option>
                          <option value="SEXO_M">Sexo M</option>
                        </select>
                      </td>
                      <td class="acciones"><button class="btn-link danger" @click="form.detalles.splice(i,1)">Quitar</button></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="cerrarModal">Cancelar</button>
          <button class="btn btn-primary" @click="guardar" :disabled="guardando || cargandoDetalle">{{ guardando ? 'Guardando...' : 'Guardar kit' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import { catalogosService } from '../api/catalogos'
import { apiV2 } from '../api/config'
import { useAuthStore } from '../stores/auth'
import { toCamelCase } from '../utils/camelCase'

const auth = useAuthStore()
const cargando = ref(false)
const cargandoDetalle = ref(false)
const guardando = ref(false)
const error = ref('')
const ok = ref('')
const formError = ref('')
const q = ref('')
const filtroAlcance = ref('')
const kits = ref<any[]>([])
const departamentos = ref<any[]>([])
const municipios = ref<any[]>([])
const zonas = ref<any[]>([])
const articulos = ref<any[]>([])
const modalAbierto = ref(false)

const rol = computed(() => Number(auth.idRol ?? 0))
const esRolMunicipal = computed(() => rol.value === 6)
const puedeGestionar = computed(() => [1, 2, 6].includes(rol.value))

function puedeEditarKit(k: any) {
  if ([1, 2].includes(rol.value)) return true
  if (rol.value === 6) {
    const kitMun = Number(k.idMunicipio ?? k.id_municipio ?? 0)
    const myMun = Number(auth.idMunicipio ?? (auth as any).idMunicipio ?? 0)
    return k.alcance === 'MUNICIPAL' && !!kitMun && kitMun === myMun
  }
  return false
}

const form = ref<any>(nuevoForm())

watch(() => form.value.alcance, (alcance) => {
  if (alcance !== 'MUNICIPAL') form.value.idMunicipio = esRolMunicipal.value ? form.value.idMunicipio : null
  if (alcance !== 'DEPARTAMENTAL') form.value.idDepartamento = null
  if (alcance !== 'ZONA') form.value.idZona = null
  if (esRolMunicipal.value) {
    form.value.alcance = 'MUNICIPAL'
    form.value.idMunicipio = Number(auth.idMunicipio ?? 0) || null
  }
})

function nuevoForm() {
  return {
    idKit: null,
    codigo: '',
    nombre: '',
    alcance: esRolMunicipal.value ? 'MUNICIPAL' : 'MUNICIPAL',
    idMunicipio: esRolMunicipal.value ? Number(auth.idMunicipio ?? (auth as any).idMunicipio ?? 0) || null : null,
    idDepartamento: null,
    idZona: null,
    objetivo: 'POR_FAMILIA',
    baseNormativa: '',
    activo: true,
    detalles: [] as any[]
  }
}

const kitsFiltrados = computed(() => {
  const term = q.value.trim().toLowerCase()
  return kits.value.filter((k) => {
    if (filtroAlcance.value && String(k.alcance) !== filtroAlcance.value) return false
    if (term) {
      const hay = `${k.codigo || ''} ${k.nombre || ''}`.toLowerCase()
      if (!hay.includes(term)) return false
    }
    return true
  })
})

function territorioKit(k: any) {
  if (k.alcance === 'MUNICIPAL') return nombreMunicipio(k.idMunicipio) || (k.idMunicipio ? `Municipio #${k.idMunicipio}` : 'Municipio no definido')
  if (k.alcance === 'DEPARTAMENTAL') return nombreDepartamento(k.idDepartamento) || (k.idDepartamento ? `Departamento #${k.idDepartamento}` : 'Departamento no definido')
  if (k.alcance === 'ZONA') return nombreZona(k.idZona) || (k.idZona ? `Zona #${k.idZona}` : 'Zona no definida')
  if (k.alcance === 'NACIONAL') return 'Todo el país'
  return '—'
}

function alcanceLabel(alcance: string) {
  const map: Record<string, string> = { MUNICIPAL: 'Municipal', DEPARTAMENTAL: 'Departamental', ZONA: 'Zona', NACIONAL: 'Nacional' }
  return map[String(alcance || '').toUpperCase()] || alcance || '—'
}
function nombreDepartamento(id: any) {
  const n = Number(id)
  const d = departamentos.value.find((x) => Number(x.idDepartamento ?? x.id) === n)
  return d?.nombre || d?.departamento || null
}
function nombreMunicipio(id: any) {
  const n = Number(id)
  const m = municipios.value.find((x) => Number(x.idMunicipio ?? x.id) === n)
  return m?.nombre || m?.municipio || null
}
function nombreZona(id: any) {
  const n = Number(id)
  const z = zonas.value.find((x) => Number(x.idZona ?? x.id) === n)
  return z?.nombre || z?.codigo || null
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const params: any = { todos: true }
    if (esRolMunicipal.value) {
      const myMun = Number(auth.idMunicipio ?? (auth as any).idMunicipio ?? 0)
      if (myMun) params.idMunicipio = myMun
    }
    kits.value = await ayudaHumanitariaService.listarKits(params)
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'No se pudieron cargar los kits.'
  } finally {
    cargando.value = false
  }
}

async function cargarCatalogos() {
  try {
    const [deps, zons] = await Promise.all([
      catalogosService.getDepartamentos().catch(() => []),
      ayudaHumanitariaService.listarZonas({ todos: true }).catch(() => [])
    ])
    departamentos.value = Array.isArray(deps) ? deps : []
    zonas.value = Array.isArray(zons) ? zons : []
  } catch { /* no bloqueante */ }

  try {
    const res = await catalogosService.getTodosMunicipios().catch(() => [])
    municipios.value = Array.isArray(res) ? res : []
  } catch {
    municipios.value = []
  }

  try {
    const { data } = await apiV2.get('/rida/necesidades/cat-articulos', { params: { limit: 500 } })
    const body = toCamelCase(data?.data ?? data)
    articulos.value = Array.isArray(body) ? body : (Array.isArray(body?.items) ? body.items : [])
  } catch {
    articulos.value = []
  }
}

function abrirNuevo() {
  formError.value = ''
  ok.value = ''
  form.value = nuevoForm()
  modalAbierto.value = true
}

async function editar(k: any) {
  formError.value = ''
  ok.value = ''
  const id = Number(k.idKit ?? k.id ?? 0)
  modalAbierto.value = true
  cargandoDetalle.value = true
  try {
    const det = id ? await ayudaHumanitariaService.obtenerKit(id) : k
    const src = det && typeof det === 'object' ? det : k
    form.value = {
      idKit: src.idKit ?? src.id ?? id ?? null,
      codigo: src.codigo ?? '',
      nombre: src.nombre ?? '',
      alcance: src.alcance ?? 'MUNICIPAL',
      idMunicipio: src.idMunicipio ?? null,
      idDepartamento: src.idDepartamento ?? null,
      idZona: src.idZona ?? null,
      objetivo: src.objetivo ?? '',
      baseNormativa: src.baseNormativa ?? '',
      activo: src.activo !== false && src.activo !== 0,
      detalles: (src.detalles || []).map((d: any) => ({
        idArticulo: Number(d.idArticulo ?? 0),
        cantidadBase: Number(d.cantidadBase ?? 0),
        unidadBase: d.unidadBase || 'POR_PERSONA',
        condicion: d.condicion || 'TODOS'
      }))
    }
  } catch (e: any) {
    formError.value = e?.response?.data?.detail || e?.message || 'No se pudo cargar el detalle del kit.'
  } finally {
    cargandoDetalle.value = false
  }
}

function cerrarModal() {
  modalAbierto.value = false
}

function agregarDetalle() {
  form.value.detalles.push({ idArticulo: 0, cantidadBase: 1, unidadBase: 'POR_PERSONA', condicion: 'TODOS' })
}

function validar() {
  if (!form.value.codigo?.trim()) return 'El código es obligatorio.'
  if (!form.value.nombre?.trim()) return 'El nombre es obligatorio.'
  if (!form.value.alcance) return 'El alcance es obligatorio.'
  if (form.value.alcance === 'MUNICIPAL' && !form.value.idMunicipio) return 'Selecciona un municipio.'
  if (form.value.alcance === 'DEPARTAMENTAL' && !form.value.idDepartamento) return 'Selecciona un departamento.'
  if (form.value.alcance === 'ZONA' && !form.value.idZona) return 'Selecciona una zona.'
  if (!form.value.detalles.length) return 'Agrega al menos un artículo.'
  for (const d of form.value.detalles) {
    if (!d.idArticulo) return 'Selecciona el artículo en todas las filas.'
    if (Number(d.cantidadBase) <= 0) return 'La cantidad base debe ser mayor a 0.'
  }
  return ''
}

async function guardar() {
  formError.value = ''
  ok.value = ''
  const msg = validar()
  if (msg) { formError.value = msg; return }
  guardando.value = true
  try {
    const payload: any = {
      codigo: form.value.codigo.trim(),
      nombre: form.value.nombre.trim(),
      alcance: form.value.alcance,
      objetivo: form.value.objetivo || null,
      baseNormativa: form.value.baseNormativa || null,
      activo: !!form.value.activo,
      detalles: form.value.detalles.map((d: any) => ({
        idArticulo: Number(d.idArticulo),
        cantidadBase: Number(d.cantidadBase),
        unidadBase: d.unidadBase,
        condicion: d.condicion
      }))
    }
    if (form.value.alcance === 'MUNICIPAL') payload.idMunicipio = Number(form.value.idMunicipio)
    if (form.value.alcance === 'DEPARTAMENTAL') payload.idDepartamento = Number(form.value.idDepartamento)
    if (form.value.alcance === 'ZONA') payload.idZona = Number(form.value.idZona)

    if (form.value.idKit) {
      await ayudaHumanitariaService.actualizarKit(form.value.idKit, payload)
      ok.value = 'Kit actualizado correctamente.'
    } else {
      await ayudaHumanitariaService.crearKit(payload)
      ok.value = 'Kit creado correctamente.'
    }
    modalAbierto.value = false
    await cargar()
  } catch (e: any) {
    formError.value = e?.response?.data?.detail || e?.message || 'No se pudo guardar el kit.'
  } finally {
    guardando.value = false
  }
}

async function eliminar(k: any) {
  if (!confirm(`¿Eliminar el kit "${k.nombre || k.codigo}"?`)) return
  error.value = ''; ok.value = ''
  try {
    await ayudaHumanitariaService.eliminarKit(Number(k.idKit ?? k.id))
    ok.value = 'Kit eliminado.'
    await cargar()
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'No se pudo eliminar el kit.'
  }
}

onMounted(async () => {
  await Promise.all([cargar(), cargarCatalogos()])
})
</script>

<style scoped>
.kits-page { padding: 24px; max-width: 1400px; }
.kits-top { display:flex; justify-content:space-between; gap:16px; align-items:flex-start; margin-bottom:18px; flex-wrap:wrap; }
.kits-kicker { margin:0 0 4px; font-size:12px; font-weight:700; color:#2563eb; text-transform:uppercase; letter-spacing:.04em; }
.kits-title { margin:0; font-size:28px; color:#111827; line-height:1.2; }
.kits-sub { margin:8px 0 0; color:#6b7280; font-size:14px; max-width:760px; }
.kits-top-actions { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }

.card { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:18px; margin-bottom:16px; box-shadow:0 1px 2px rgba(0,0,0,.03); }
.note-card { display:flex; gap:14px; align-items:flex-start; background:#f8fbff; border-color:#dbeafe; }
.note-icon { width:34px; height:34px; border-radius:10px; background:#eff6ff; color:#2563eb; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.note-title { margin:0; font-size:14px; font-weight:700; color:#1f2937; }
.note-text { margin:4px 0 0; font-size:13px; color:#4b5563; line-height:1.55; }

.filtros-grid { display:grid; grid-template-columns: minmax(0,1fr) 220px auto; gap:14px; align-items:end; }
.field { display:flex; flex-direction:column; gap:6px; min-width:0; }
.field > span, .field label { font-size:12px; font-weight:600; color:#374151; }
.field-grow { min-width:0; }
.field-actions { justify-content:flex-end; }
.field-label-spacer { display:block; font-size:12px; }
.input { border:1px solid #d1d5db; border-radius:10px; padding:10px 12px; font-size:14px; background:#fff; color:#111827; min-width:0; }
.input:focus { outline:none; border-color:#93c5fd; box-shadow:0 0 0 3px rgba(59,130,246,.12); }
.input-sm { padding:8px 10px; font-size:13px; border-radius:8px; }

.table-head { display:flex; justify-content:space-between; gap:12px; align-items:flex-start; margin-bottom:14px; }
.table-title { margin:0; font-size:18px; color:#111827; }
.table-sub { margin:4px 0 0; font-size:13px; color:#6b7280; }
.table-wrap { overflow:auto; }
.tabla { width:100%; border-collapse:collapse; font-size:14px; }
.tabla th, .tabla td { padding:12px 10px; border-bottom:1px solid #e5e7eb; text-align:left; vertical-align:middle; }
.tabla th { font-size:12px; color:#6b7280; font-weight:600; white-space:nowrap; background:#fafafa; }
.tabla-sm th, .tabla-sm td { padding:10px 8px; font-size:13px; }
.num { text-align:right; white-space:nowrap; }
.empty { color:#6b7280; text-align:center; padding:24px 10px !important; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:12px; color:#374151; }
.name-cell { display:flex; flex-direction:column; gap:2px; }
.name-main { color:#111827; font-weight:500; }
.name-sub { font-size:12px; color:#6b7280; }
.estado-on { color:#166534; font-size:13px; font-weight:500; }
.estado-off { color:#b91c1c; font-size:13px; font-weight:500; }
.acciones { white-space:nowrap; }
.btn-link { background:none; border:none; color:#2563eb; cursor:pointer; padding:0; font-size:13px; font-weight:500; margin-right:12px; }
.btn-link:hover:not(:disabled) { text-decoration:underline; }
.btn-link.danger { color:#dc2626; margin-right:0; }
.btn-link:disabled { opacity:.45; cursor:not-allowed; }

.btn { border:none; border-radius:10px; padding:10px 16px; font-weight:700; cursor:pointer; font-size:14px; display:inline-flex; align-items:center; gap:8px; }
.btn-primary { background:#2563eb; color:#fff; }
.btn-primary:hover:not(:disabled) { background:#1d4ed8; }
.btn-secondary { background:#fff; border:1px solid #d1d5db; color:#374151; }
.btn-secondary:hover:not(:disabled) { background:#f9fafb; }
.btn-sm { padding:8px 12px; font-size:13px; }
.btn:disabled { opacity:.6; cursor:not-allowed; }

.alert { padding:12px 14px; border-radius:10px; margin-bottom:14px; font-size:14px; }
.alert-error { background:#fef2f2; color:#991b1b; border:1px solid #fecaca; }
.alert-ok { background:#ecfdf5; color:#166534; border:1px solid #bbf7d0; }
.loading { color:#6b7280; padding:20px 0; font-size:14px; }

.modal-backdrop { position:fixed; inset:0; background:rgba(15,23,42,.42); display:flex; align-items:center; justify-content:center; padding:20px; z-index:1000; }
.modal { background:#fff; border-radius:16px; width:min(1120px, 100%); max-height:92vh; overflow:auto; border:1px solid #e5e7eb; box-shadow:0 20px 50px rgba(0,0,0,.18); }
.modal-header { display:flex; justify-content:space-between; align-items:flex-start; padding:18px 22px; border-bottom:1px solid #e5e7eb; gap:16px; }
.modal-kicker { margin:0 0 4px; font-size:11px; font-weight:700; color:#2563eb; text-transform:uppercase; letter-spacing:.04em; }
.modal-header h2 { margin:0; font-size:22px; color:#111827; }
.btn-close { border:none; background:#f3f4f6; width:34px; height:34px; border-radius:8px; font-size:22px; line-height:1; cursor:pointer; color:#6b7280; }
.btn-close:hover { background:#e5e7eb; color:#111827; }
.modal-body { padding:20px 22px; }
.modal-footer { padding:16px 22px; border-top:1px solid #e5e7eb; display:flex; justify-content:flex-end; gap:10px; background:#fafafa; border-radius:0 0 16px 16px; }

.form-section { margin-bottom:20px; }
.form-section:last-child { margin-bottom:0; }
.section-title { margin:0; font-size:16px; color:#111827; }
.section-sub { margin:4px 0 0; font-size:13px; color:#6b7280; }
.form-grid { display:grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap:14px; margin-top:14px; }
.field-full { grid-column: span 2; }
.check-field { justify-content:flex-end; }
.check { display:inline-flex; gap:8px; align-items:center; font-size:14px; color:#374151; font-weight:500; min-height:42px; }
.detalles-head { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; margin-bottom:12px; flex-wrap:wrap; }
.detalles-wrap { overflow:auto; border:1px solid #eef2f7; border-radius:12px; }

@media (max-width: 980px) {
  .form-grid { grid-template-columns: 1fr; }
  .field-full { grid-column:auto; }
  .filtros-grid { grid-template-columns: 1fr; }
  .kits-top-actions { width:100%; justify-content:flex-start; }
}
</style>
