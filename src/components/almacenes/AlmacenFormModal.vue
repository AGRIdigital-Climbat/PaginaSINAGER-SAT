<template>
  <div class="am-overlay" @click.self="emit('cancelar')">
    <div class="am-modal">
      <h3>{{ almacen ? 'Editar almacén' : 'Nuevo almacén municipal' }}</h3>
      <div class="am-campos">
        <label>Nombre *<input v-model="form.nombre" type="text" class="am-input" placeholder="Ej. Almacén Municipal Warnes" /></label>
        <div class="am-dos">
          <label>Código<input v-model="form.codigo" type="text" class="am-input" placeholder="Opcional, ej. ALM-WAR-01" /></label>
          <label>Nivel
            <select v-if="!bloquearNivel" v-model="form.nivel" class="am-input">
              <option v-for="n in NIVELES" :key="n.value" :value="n.value">{{ n.label }}</option>
            </select>
            <input v-else :value="NIVELES.find(n => n.value === form.nivel)?.label || form.nivel" type="text" class="am-input" disabled />
          </label>
        </div>
        <div class="am-dos">
          <label>Estado
            <select v-model="form.estado" class="am-input">
              <option v-for="e in ESTADOS" :key="e" :value="e">{{ e }}</option>
            </select>
          </label>
          <label>Capacidad (m²)<input v-model.number="form.capacidadM2" type="number" min="0" class="am-input" /></label>
        </div>

                <p v-if="fijaMunicipio" class="am-hint">Alcance fijado a tu municipio (rol UGR).</p>
        <p v-else-if="fijaDepartamento" class="am-hint">Alcance fijado a tu departamento (rol departamental).</p>
        <p v-else-if="esNacional" class="am-hint">Nivel nacional: la ubicación geográfica es opcional.</p>
        <div class="am-dos">
          <label>Departamento <span v-if="requiereDepartamento">*</span>
            <select v-model.number="form.idDepartamento" class="am-input" @change="onDepto" :disabled="cargandoGeo || bloquearDepartamento">
              <option :value="null">{{ requiereDepartamento ? 'Seleccionar...' : '— (nacional)' }}</option>
              <option v-for="d in departamentos" :key="d.id" :value="d.id">{{ d.nombre }}</option>
            </select>
          </label>
          <label>Provincia
            <select v-model.number="form.idProvincia" class="am-input" @change="onProvincia" :disabled="!provincias.length || bloquearProvincia || (!form.idDepartamento && !esNacional)">
              <option :value="null">—</option>
              <option v-for="p in provincias" :key="p.id" :value="p.id">{{ p.nombre }}</option>
            </select>
          </label>
        </div>
        <label>Municipio <span v-if="requiereMunicipio">*</span>
          <select v-model.number="form.idMunicipio" class="am-input" :disabled="(!municipiosFiltrados.length && !form.idDepartamento) || bloquearMunicipio">
            <option :value="null">{{ requiereMunicipio ? 'Seleccionar...' : '—' }}</option>
            <option v-for="m in municipiosFiltrados" :key="m.id" :value="m.id">{{ m.nombre }}</option>
          </select>
        </label>

<label>Responsable operativo
          <select v-model.number="form.idResponsableOperativo" class="am-input" :disabled="!usuarios.length">
            <option :value="null">Sin asignar</option>
            <option v-for="u in usuarios" :key="u.id_usuario ?? u.idUsuario" :value="Number(u.id_usuario ?? u.idUsuario)">{{ u.nombre || u.usuario }}{{ u.cargo ? ' · ' + u.cargo : '' }}</option>
          </select>
        </label>

        <label>Dirección<input v-model="form.direccion" type="text" class="am-input" placeholder="Referencia física del almacén" /></label>
        <label>Descripción<textarea v-model="form.descripcion" rows="2" class="am-input" placeholder="Uso, ubicación física, observaciones…"></textarea></label>
      </div>
      <p v-if="error" class="am-err">{{ error }}</p>
      <div class="am-acciones">
        <button type="button" class="btn btn-ghost" @click="emit('cancelar')">Cancelar</button>
        <button type="button" class="btn btn-primary" :disabled="guardando" @click="guardar()">
          {{ guardando ? 'Guardando…' : (almacen ? 'Guardar cambios' : 'Crear almacén') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { almacenesService } from '../../api/almacenes'
import { catalogosService } from '../../api/catalogos'
import { usuariosService } from '../../api/usuarios'
import { detalleError, f, idAlm } from '../../utils/almUtils'
import { almacenesPuedeGestionar } from '../../utils/almacenesPermisos'
import { useAuthStore } from '../../stores/auth'
import type { Departamento, Provincia } from '../../types'

const props = defineProps<{ almacen?: any | null }>()
const emit = defineEmits<{ (e: 'saved'): void; (e: 'cancelar'): void }>()

const ESTADOS = ['ACTIVO', 'INACTIVO', 'MANTENIMIENTO']
const NIVELES = [
  { value: 'nacional', label: 'Nacional' },
  { value: 'departamental', label: 'Departamental' },
  { value: 'municipal', label: 'Municipal' }
]
const auth = useAuthStore()
const rol = Number(auth.idRol)

const a = props.almacen
const esNuevo = !a
// Alcance por rol al CREAR (al editar se respetan los valores del registro)
const fijaMunicipio = esNuevo && [6, 7, 8].includes(rol) && !!auth.idMunicipio
const fijaDepartamento = esNuevo && [5, 9].includes(rol) && !!auth.idDepartamento
const nivelFijo: 'nacional' | 'departamental' | 'municipal' | null =
  fijaMunicipio ? 'municipal' : fijaDepartamento ? 'departamental' : null

const form = ref({
  nombre: String(f(a, 'nombre', 'nombreAlmacen') ?? ''),
  codigo: String(f(a, 'codigo') ?? ''),
  nivel: (String(f(a, 'nivel') ?? '') || nivelFijo || 'municipal') as 'nacional' | 'departamental' | 'municipal',
  estado: String(f(a, 'estado') ?? 'ACTIVO'),
  descripcion: String(f(a, 'descripcion') ?? ''),
  idDepartamento: (f(a, 'idDepartamento') as number | null) ?? ((fijaMunicipio || fijaDepartamento) ? (auth.idDepartamento ?? null) : null),
  idProvincia: (f(a, 'idProvincia') as number | null) ?? (fijaMunicipio ? (auth.idProvincia ?? null) : null),
  idMunicipio: (f(a, 'idMunicipio') as number | null) ?? (fijaMunicipio ? (auth.idMunicipio ?? null) : null),
  direccion: String(f(a, 'direccion') ?? ''),
  capacidadM2: (f(a, 'capacidadM2', 'capacidad_m2') as number | null) ?? null,
  idResponsableOperativo: (f(a, 'idResponsableOperativo', 'id_responsable_operativo') as number | null) ?? null
})
const guardando = ref(false)
const error = ref('')

const esNacional = computed(() => form.value.nivel === 'nacional')
const esDepartamental = computed(() => form.value.nivel === 'departamental')
const esMunicipal = computed(() => form.value.nivel === 'municipal')
const requiereDepartamento = computed(() => !esNacional.value)
const requiereMunicipio = computed(() => esMunicipal.value)
const bloquearNivel = computed(() => !!nivelFijo)
const bloquearDepartamento = computed(() => fijaMunicipio || fijaDepartamento)
const bloquearProvincia = computed(() => fijaMunicipio)
const bloquearMunicipio = computed(() => fijaMunicipio)

/* ── catálogos en cascada ── */
/* El endpoint /shared/municipios responde snake_case (id_departamento,
   id_provincia) con objetos anidados; acceso defensivo a ambos formatos. */
const idDe = (m: any) => Number(m.idDepartamento ?? m.id_departamento ?? m.departamento?.id ?? NaN)
const idPr = (m: any) => Number(m.idProvincia ?? m.id_provincia ?? m.provincia?.id ?? NaN)

const cargandoGeo = ref(false)
const departamentos = ref<Departamento[]>([])
const provincias = ref<Provincia[]>([])
const municipios = ref<any[]>([])
const usuarios = ref<{ id_usuario?: number; idUsuario?: number; usuario: string; nombre?: string; cargo?: string }[]>([])

const municipiosFiltrados = computed(() => {
  let rows = municipios.value
  if (form.value.idDepartamento) rows = rows.filter((m) => idDe(m) === form.value.idDepartamento)
  if (form.value.idProvincia) rows = rows.filter((m) => idPr(m) === form.value.idProvincia)
  return rows
})

async function cargarGeo() {
  cargandoGeo.value = true
  try {
    departamentos.value = await catalogosService.getDepartamentos()
  } catch { departamentos.value = [] }
  try {
    municipios.value = await catalogosService.getTodosMunicipios()
  } catch { municipios.value = [] }

  // Si el municipio viene prefijado (rol 6) pero falta depto/provincia, inferirlos del catálogo.
  if (form.value.idMunicipio) {
    const mun = municipios.value.find((m: any) => Number(m.id) === Number(form.value.idMunicipio))
    if (mun) {
      if (!form.value.idDepartamento) form.value.idDepartamento = Number(idDe(mun)) || null
      if (!form.value.idProvincia) form.value.idProvincia = Number(idPr(mun)) || null
    }
  }
  if (form.value.idDepartamento) await cargarProvincias(form.value.idDepartamento)
  if (form.value.idMunicipio) await cargarUsuarios(form.value.idMunicipio)
  cargandoGeo.value = false
}

async function cargarProvincias(idDepto: number) {
  try {
    provincias.value = await catalogosService.getProvincias(idDepto)
  } catch { provincias.value = [] }
}

function onDepto() {
  form.value.idProvincia = null
  form.value.idMunicipio = null
  usuarios.value = []
  if (form.value.idDepartamento) cargarProvincias(form.value.idDepartamento)
  else provincias.value = []
}

function onProvincia() {
  form.value.idMunicipio = null
  usuarios.value = []
}

async function cargarUsuarios(idMunicipio: number) {
  try {
    const r = await usuariosService.getUsuarios({ id_municipio: idMunicipio, limit: 200 })
    usuarios.value = Array.isArray(r) ? r : []
  } catch { usuarios.value = [] }
}

function onMunicipioChange() {
  form.value.idResponsableOperativo = null
  if (form.value.idMunicipio) cargarUsuarios(form.value.idMunicipio)
  else usuarios.value = []
}

// Al cambiar municipio (o al preseleccionar al editar), cargar los usuarios del alcance.
watch(() => form.value.idMunicipio, (v, prev) => { if (prev !== undefined && v !== prev) onMunicipioChange() })
onMounted(cargarGeo)

/* ── guardado ── */
function onNivelChange() {
  if (esNacional.value) {
    if (!bloquearDepartamento.value) { form.value.idDepartamento = null; form.value.idProvincia = null; form.value.idMunicipio = null; provincias.value = [] }
  } else if (esDepartamental.value) {
    form.value.idMunicipio = null
    if (!form.value.idDepartamento) { form.value.idProvincia = null; provincias.value = [] }
  }
}
watch(() => form.value.nivel, () => { if (esNuevo) onNivelChange() })

/* -- guardado -- */
async function guardar() {
  error.value = ''
  if (!almacenesPuedeGestionar()) { error.value = 'Tu rol tiene acceso de solo lectura.'; return }
  if (!form.value.nombre.trim()) { error.value = 'El nombre es obligatorio.'; return }
  if (requiereDepartamento.value && !form.value.idDepartamento) { error.value = 'Selecciona el departamento.'; return }
  if (requiereMunicipio.value && !form.value.idMunicipio) { error.value = 'Selecciona el municipio.'; return }
  guardando.value = true
  try {
    // La provincia se usa solo para la cascada en UI; no se envía para no arriesgar 422.
    const { idProvincia, ...resto } = form.value
    const payload: any = {
      ...resto,
      codigo: form.value.codigo || undefined,
      descripcion: form.value.descripcion || undefined,
      direccion: form.value.direccion || undefined,
      idDepartamento: form.value.idDepartamento || undefined,
      idMunicipio: form.value.idMunicipio || undefined
    }
    if (a) await almacenesService.actualizarAlmacen(idAlm(a), payload)
    else await almacenesService.crearAlmacen(payload)
    emit('saved')
  } catch (e: any) {
    error.value = detalleError(e, 'No se pudo guardar el almacén.')
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.am-overlay { position: fixed; inset: 0; background: rgba(9, 13, 20, 0.6); z-index: 330; display: flex; align-items: flex-start; justify-content: center; padding: 3rem 1rem; overflow: auto; }
.am-modal { background: var(--white, #fff); border-radius: 14px; padding: 1.4rem 1.6rem; width: 100%; max-width: 780px; box-sizing: border-box; box-shadow: 0 18px 60px rgba(0, 0, 0, 0.3); }
.am-modal h3 { margin: 0 0 1rem; font-size: 1rem; color: var(--gray-900, #0f172a); }
.am-campos { display: flex; flex-direction: column; gap: 0.65rem; }
.am-campos label { display: flex; flex-direction: column; gap: 3px; font-size: 0.72rem; font-weight: 600; color: var(--gray-600, #475569); }
.am-dos { display: grid; grid-template-columns: 1fr 1fr; gap: 0.65rem; }
.am-input { border: 1px solid var(--gray-200, #e2e8f0); border-radius: 8px; padding: 7px 10px; font-size: 0.8rem; font-family: inherit; background: var(--white, #fff); color: var(--gray-800, #1e293b); width: 100%; box-sizing: border-box; }
.am-input:disabled { background: var(--gray-50, #f8fafc); color: var(--gray-400, #94a3b8); cursor: not-allowed; }
.am-hint { font-size: 0.74rem; color: #1a5c14; background: #F0F7EF; border: 1px solid #D7E8D4; border-radius: 8px; padding: 0.5rem 0.7rem; margin: 0 0 0.2rem; }
.am-err { font-size: 0.75rem; color: #B91C1C; background: #FEE2E2; border-radius: 8px; padding: 0.5rem 0.7rem; margin: 0.7rem 0 0; }
.am-acciones { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1.1rem; }
.btn { padding: 0.45rem 0.95rem; border: none; background: var(--primary, #1A365D); color: #fff; border-radius: 8px; cursor: pointer; font-size: 0.8rem; font-weight: 600; font-family: inherit; }
.btn:disabled { opacity: 0.55; cursor: wait; }
.btn-ghost { background: transparent; color: var(--primary, #1A365D); border: 1px solid var(--primary, #1A365D); }
.btn-primary { background: var(--primary, #1A365D); }
</style>
