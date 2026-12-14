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
        <button type="button" class="btn btn-secondary manual-btn kits-btn-manual" style="--manual-accent:#047857" @click="mostrarManual = true" title="Ver manual de kits de ayuda humanitaria">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          Manual
        </button>
      </div>
    </div>

    <div v-if="error" class="alert alert-error">{{ error }}</div>
    <div v-if="ok" class="alert alert-ok">{{ ok }}</div>

    <div class="card note-card">
      <div class="note-icon" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
      </div>
      <div>
        <p class="note-title">¿Cómo se usa?</p>
        <p class="note-text">
          Cada kit indica qué artículos y cantidades corresponden por <b>persona</b> o por <b>familia</b>, según su territorio (municipal, departamental, zona o nacional).
          <span v-if="esRolMunicipal"> Como UGR Municipal, puedes gestionar únicamente el kit de tu municipio.</span>
        </p>
      </div>
    </div>

    <div class="card filtros">
      <div class="filtros-grid">
        <div class="field field-grow filtro-buscador">
          <label class="fb-label">Búsqueda rápida</label>
          <div class="fb-wrap">
            <input v-model="q" class="input fb-input" placeholder="Código o nombre del kit..." autocomplete="off" @keyup.enter="cargar" />
          </div>
        </div>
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

    <!-- Manual de kits (modal libro estandar: mascota + doble logo) -->
    <ManualModal
      v-model="mostrarManual"
      :pages="manualPages"
      sistema="Motor de cálculo E1"
      :perfil="manualPerfil"
      badge="KITS"
      portada-sub="Guía operativa de configuración BOM"
      accent="#047857"
      anchor-id="kits-manual-libro"
      titulo="Manual de kits de ayuda humanitaria"
      titulo-line1="Manual de kits"
      titulo-line2="de ayuda humanitaria"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ayudaHumanitariaService } from '../api/ayudaHumanitaria'
import { catalogosService } from '../api/catalogos'
import { apiV2 } from '../api/config'
import { useAuthStore } from '../stores/auth'
import { toCamelCase } from '../utils/camelCase'
import ManualModal from '../components/rida/ManualModal.vue'
import type { ManualPagina } from '../types/manual'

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

/* ═══════ Manual de kits (modal libro estándar) ═══════ */

const mostrarManual = ref(false)

const manualPerfil = computed(() => {
  const fromAuth = String(auth.rol ?? '').trim()
  if (fromAuth) return fromAuth
  const map: Record<number, string> = { 1: 'Superadmin', 2: 'Admin', 6: 'UGR Municipio' }
  return map[Number(auth.idRol)] || 'Usuario'
})

type PerfilKits = 'admin' | 'ugr' | 'visor'
const perfilKits = computed<PerfilKits>(() => {
  const id = Number(auth.idRol)
  if (id === 1 || id === 2) return 'admin'
  if (id === 6) return 'ugr'
  return 'visor'
})

const kitsTuyoPorPerfil: Record<PerfilKits, string[]> = {
  admin: [
    'Puedes crear, editar y eliminar kits de cualquier alcance (municipal, departamental, zona o nacional) y territorio.',
    'Antes de crear un kit departamental/zona/nacional, revisa en la tabla si ya existe un kit ACTIVO que cubra ese territorio: evita dos kits ambiguos para el mismo alcance.',
    'Verifica periódicamente que cada municipio con expedientes activos tenga su kit municipal vigente; si falta, créalo o desactiva el obsoleto.',
    'Documenta en "Base normativa" la fuente de cada cantidad (resolución, ficha técnica VIDECI): facilita auditorías.'
  ],
  ugr: [
    'Tu municipio queda FIJADO: el alcance se bloquea en "Municipal" y el municipio se precarga con el tuyo (el servidor solo te devuelve tus kits).',
    'Te corresponde crear y mantener el kit de TU municipio: artículos, cantidades, unidad base y condiciones coherentes con la realidad local.',
    'Mantén SIEMPRE un kit ACTIVO para tu municipio: si lo desactivas o eliminas, E1 no tendrá con qué calcular las necesidades de tus eventos.',
    'Si la ayuda debe cubrir un alcance mayor (varios municipios), coordina el kit departamental/zona con VIDECI; no lo dupliques desde tu municipio.'
  ],
  visor: [
    'Tu rol consulta los kits y su configuración (código, alcance, territorio, artículos, estado), pero no puede crear, editar ni eliminar.',
    'Usa esta pantalla para verificar qué kit aplica a un evento ANTES de autorizar o visar una solicitud en el expediente.',
    'Si detectas una cantidad o artículo incorrecto, repórtalo al Admin/Superadmin (roles 1-2) o a la UGR del municipio correspondiente.'
  ]
}

const manualPages = computed<ManualPagina[]>(() => [
  {
    kicker: 'Manual de kits',
    title: '¿Qué es un kit de ayuda humanitaria?',
    lead: 'Un kit es la "receta" oficial de ayuda: los artículos y cantidades que VIDECI entrega por persona o por familia tras un evento adverso. El motor E1 lo multiplica por el empadronamiento para calcular las necesidades de cada expediente.',
    blocks: [
      {
        title: 'Ejemplo rápido',
        kind: 'example',
        text: 'Kit "agua segura": 4 litros de agua por persona. Si el empadronamiento del evento tiene 45 personas, E1 calcula 45 × 4 = 180 litros como necesidad.'
      },
      {
        title: 'Clave',
        kind: 'rule',
        text: 'Un kit NO es una entrega ni un despacho: es la base de cálculo. Solo los kits ACTIVOS y del territorio correcto alimentan a E1; los inactivos quedan jubilados sin borrar el historial.'
      }
    ],
    hint: 'Las cantidades que definas aquí impactan directamente en las necesidades, PECOSAs y entregas de los expedientes RIDA: registra solo lo respaldado por la normativa (Ley N° 602, DS 2342).',
    accent: '#047857'
  },
  {
    kicker: 'La pantalla',
    title: 'Qué puedes hacer en esta ruta',
    lead: 'Funcionalidades web de "Kits de ayuda humanitaria":',
    blocks: [
      {
        title: 'Listado y filtros',
        items: [
          'Tabla de kits: código, nombre (con su base normativa como subtítulo), alcance, territorio, N° de artículos del BOM, estado Activo/Inactivo y acciones.',
          '"Buscar": localiza por código o nombre (Enter o botón "Filtrar").',
          '"Alcance": filtra por Municipal, Departamental, Zona o Nacional.',
          '"Actualizar": recarga los kits y también los catálogos (departamentos, municipios, zonas y artículos).'
        ]
      },
      {
        title: 'Gestión',
        items: [
          '"+ Nuevo kit": abre el formulario de registro (habilitado solo para roles 1, 2 y 6).',
          '"Editar" / "Eliminar" por fila: deshabilitados si el kit no es de tu municipio (rol 6) o si tu rol es solo consulta.',
          'Eliminar pide confirmación; para "jubilar" un kit sin borrarlo es mejor desmarcarlo como inactivo.',
          'Colores de estado: verde = Activo (participa del cálculo), rojo = Inactivo.'
        ]
      }
    ],
    hint: 'El contador bajo el título ("N kit(s)") avisa si estás viendo el listado filtrado o completo.',
    accent: '#2563EB'
  },
  {
    kicker: 'Formulario',
    title: 'Datos del kit: qué llenar en "Nuevo kit"',
    lead: 'Campos de la primera sección del modal, con ejemplos:',
    blocks: [
      {
        title: 'Identificación',
        items: [
          'Código (obligatorio): identificador único y legible. Ej.: "KIT-SCZ-01", "KIT-SOR-HELADA-01".',
          'Nombre (obligatorio): describir evento/uso. Ej.: "Kit inundación Santa Cruz".',
          'Base normativa (opcional): Ej.: "Ley 602 art. 5; DS 2342 art. 61". Se muestra bajo el nombre en la tabla.'
        ]
      },
      {
        title: 'Alcance y territorio',
        items: [
          'Municipal → selecciona el municipio (obligatorio). Es el kit que usará E1 para los eventos de ese municipio.',
          'Departamental → selecciona el departamento (obligatorio).',
          'Zona → selecciona la zona geográfica (obligatorio).',
          'Nacional → sin selector: aplica a todo el país (usa "Todo el país" en la tabla).'
        ]
      },
      {
        title: 'Objetivo y estado',
        items: [
          'Objetivo de referencia (opcional): "Por persona" o "Por familia" como orientación general del kit; cada artículo del BOM define su propia unidad.',
          'Kit activo (casilla): marcado = participa del cálculo; desmarcado = queda fuera sin eliminarlo.'
        ]
      }
    ],
    hint: 'Convención recomendada: KIT-<Departamento>-[EVENTO]-<NN> — así el buscador y los reportes se ordenan solos.',
    accent: '#0E7490'
  },
  {
    kicker: 'Formulario',
    title: 'Artículos del kit (BOM): cómo armarlo bien',
    lead: 'Cada fila del BOM = un artículo con cantidad base, unidad base y condición. El motor E1 multiplica según la unidad y filtra según la condición.',
    blocks: [
      {
        title: 'Unidad base (con cuentas de ejemplo)',
        items: [
          'Por persona: total = cantidad base × personas empadronadas. Ej.: 1 colchón × 45 personas = 45 colchones.',
          'Por familia: total = cantidad base × familias. Ej.: 1 kit de cocina × 10 familias = 10 kits.',
          'Admite decimales: 2.5 kg de arroz por familia es válido (útil para raciones).'
        ]
      },
      {
        title: 'Condición (a quién aplica el artículo)',
        items: [
          'Todos: aplica a todo el empadronamiento (agua, alimentos, refugio).',
          'Gestante / Lactante / NNA 0-5 / NNA 6-12 / Adulto mayor / Discapacidad: suma solo las personas marcadas con esa condición (leche fortificada, pañales, ayudas de movilidad).',
          'Sexo F / Sexo M: suma solo ese sexo. Ej.: kit de higiene femenina, 1 por persona Sexo F.'
        ]
      },
      {
        title: 'Ejemplo mezclado',
        kind: 'example',
        text: 'Kit con 3 filas: agua 4 L por persona (Todos), kit de higiene femenina 1 por persona (Sexo F), pañales 2 por persona (NNA 0-5). Con 45 personas empadronadas, 22 del sexo femenino y 6 menores de 5: E1 calcula 180 L, 22 kits de higiene y 12 pañales.'
      }
    ],
    hint: 'Usa "+ Agregar artículo" por cada ítem y "Quitar" para borrar filas; "Selecciona el artículo en todas las filas" si alguna quedó vacía.',
    accent: '#7C3AED'
  },
  {
    kicker: 'Ejemplos',
    title: 'Ejemplos de armado por tipo de evento',
    lead: 'Recetas típicas para inspirarte (ajusta cantidades a tu normativa y realidad territorial):',
    blocks: [
      {
        title: 'Inundación — KIT-SCZ-01 (Municipal, por familia)',
        kind: 'example',
        items: [
          'Carpas familiares 1 por familia (Todos) · Colchones 1 por persona (Todos)',
          'Agua embotellada 4 L por persona (Todos) · Alimentos no perecederos 1 kit por familia (Todos)',
          'Kit de higiene 1 por familia (Todos) + kit de higiene femenina 1 por persona (Sexo F)'
        ]
      },
      {
        title: 'Helada — KIT-SOR-HELADA-01 (Municipal, por familia)',
        kind: 'example',
        items: [
          'Mantas 2 por familia (Todos) · Ropa de abrigo 1 por persona (NNA 0-5 y Adulto mayor: en dos filas)',
          'Cocinilla a gas 1 por familia · Recarga de gas 1 por familia'
        ]
      },
      {
        title: 'Sequía — KIT-CHQ-SEQ-01 (Departamental, por persona)',
        kind: 'example',
        items: [
          'Agua para consumo 8 L por persona (Todos): en sequía la necesidad de agua sube',
          'Alimento para ganado 50 kg por familia (Todos) · Sales minerales 1 por familia'
        ]
      },
      {
        title: 'Sismo — KIT-CBA-SISMO-01 (Zona, por familia)',
        kind: 'example',
        items: [
          'Botiquín de primeros auxilios 1 por familia · Faros/linternas 1 por familia',
          'Alimentos listos para comer 3 raciones por persona (Todos) · Lonas 1 por familia'
        ]
      }
    ],
    hint: 'Cubre las necesidades básicas: refugio, descanso, agua, alimentos, higiene y abrigo. Usa artículos que existan en el catálogo con su unidad real.',
    accent: '#B45309'
  },
  {
    kicker: 'Integración',
    title: 'Cómo usan los kits los expedientes del evento',
    lead: 'En el detalle de un evento (Ayuda Humanitaria), el motor E1 calcula necesidades con kit × empadronamiento, y E2 asigna contra stock real de almacén.',
    blocks: [
      {
        title: 'Dónde se ve',
        items: [
          'Panel "Kits y necesidades (E1/E2)": la caja "Kit usado para el cálculo (E1)" muestra las etiquetas código — nombre de los kits aplicados.',
          'Si el reporte no devuelve el detalle, verás "Por territorio": el cálculo usó el kit configurado para el territorio del evento (municipal, departamental, zona o nacional).',
          'En la tabla de artículos de E1, la columna "Kit" indica de qué kit salió cada necesidad.'
        ]
      },
      {
        title: 'Cómo llegar',
        items: [
          'Desde el expediente hay un botón "Configurar kits" que trae directo a esta pantalla.',
          'El cálculo puede ejecutarse primero en simulación (dry run): revisa el resultado y luego aplica el cálculo operativo para que quede persistido en el expediente.'
        ]
      }
    ],
    hint: 'Si a un evento le faltan necesidades calculadas o salen en cero, la primera causa suele ser un kit inactivo o mal apuntado al municipio: verifica aquí.',
    accent: '#1D4ED8'
  },
  {
    kicker: 'Tu rol',
    title: 'Qué te corresponde',
    lead: `Personalizado según tu rol: ${manualPerfil.value}.`,
    blocks: [{ title: 'Acciones según tu rol en la gestión de kits', items: kitsTuyoPorPerfil[perfilKits.value] }],
    hint: 'Roles 1-2 gestionan todo el país; rol 6 solo su municipio; los demás consultan. Las reglas completas están en la pantalla y en el Manual del expediente del evento.',
    accent: '#475569'
  },
  {
    kicker: 'Cierre',
    title: 'Validaciones y buenas prácticas',
    lead: 'El modal bloquea el guardado hasta que el kit esté completo y coherente.',
    blocks: [
      {
        title: 'Validaciones al guardar',
        items: [
          'Código, nombre y alcance obligatorios.',
          'Territorio obligatorio según alcance: municipio, departamento o zona.',
          'Al menos un artículo en el BOM; todos los artículos deben estar seleccionados.',
          'Cantidad base mayor a 0 en todas las filas (sin filas en blanco).',
          'Si el servidor rechaza algo, el error aparece en rojo dentro del modal: corrige y reintenta.'
        ]
      },
      {
        title: 'Buenas prácticas',
        items: [
          'Prefiere desactivar antes que eliminar: los cálculos históricos referencian el kit usado.',
          'Un kit ACTIVO por municipio con expedientes; evita duplicados ambiguos en el mismo alcance y territorio.',
          'Revisa los kits cada gestión o cuando cambien los artículos del catálogo (unidades y nombres).',
          'Anota la base normativa: la UGR y las auditorías la piden al verificar el cálculo.'
        ]
      }
    ],
    hint: 'Para el flujo completo de aprobación de ayuda, usa el "Manual del expediente" dentro del evento (RIDA · Ayuda Humanitaria).',
    accent: '#0F766E',
    end: true
  }
])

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
/* Botón Manual: mismo color de acento que el modal del manual de kits (#047857) */
.kits-btn-manual { --manual-accent:#047857; background: var(--manual-accent) !important; color:#fff !important; border-color: var(--manual-accent) !important; }

.card { background:#fff; border:1px solid #e5e7eb; border-radius:14px; padding:18px; margin-bottom:16px; box-shadow:0 1px 2px rgba(0,0,0,.03); }
.note-card { display:flex; gap:14px; align-items:flex-start; background:#f8fbff; border-color:#dbeafe; }
.note-icon { width:34px; height:34px; border-radius:10px; background:#eff6ff; color:#2563eb; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
.note-title { margin:0; font-size:14px; font-weight:700; color:#1f2937; }
.note-text { margin:4px 0 0; font-size:13px; color:#4b5563; line-height:1.55; }

.filtros-grid { display:grid; grid-template-columns: minmax(0,1fr) 220px auto; gap:14px; align-items:end; }
/* Búsqueda rápida */
.filtro-buscador { position: relative; }
.fb-label { font-size: 0.72rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: .4px; }
.fb-wrap { position: relative; }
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
