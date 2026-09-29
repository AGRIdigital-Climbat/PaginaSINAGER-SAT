<template>
  <Teleport to="body">
    <div v-if="visible" class="rn-overlay" @click.self="cerrar">
      <div class="rn-modal">
        <div class="rn-head">
          <div>
            <h2 class="rn-title">Necesidades</h2>
            <p class="rn-sub" v-if="familia">
              Familia #{{ familia.idFamilia }}<span v-if="jefe"> · {{ jefe }}</span>
            </p>
          </div>
          <button type="button" class="btn-close" @click="cerrar">✕</button>
        </div>

        <div class="rn-body">
          <div v-if="store.error" class="rn-alert">{{ store.error }}</div>
          <div v-if="aviso" class="rn-toast">{{ aviso }}</div>

          <!-- Sin catálogos -->
          <div v-if="sinCatalogos" class="rn-vacio">
            <p>No hay categorías o artículos de ayuda configurados.</p>
            <p class="rn-vacio-sub">Un administrador debe crearlos en <b>Configuración › Catálogos › RIDA</b>.</p>
          </div>

          <template v-else>
            <!-- FORMULARIO / CARRITO -->
            <section class="rn-seccion">
              <h3 class="rn-seccion-title">
                {{ editandoId ? 'Editar necesidad' : 'Agregar necesidad' }}
              </h3>
              <div class="rn-form">
                <div class="input-group">
                  <label class="required">Categoría</label>
                  <select v-model="form.idCategoriaAyuda" class="input" @change="onCategoriaChange">
                    <option :value="null">Seleccionar</option>
                    <option v-for="c in store.categoriasActivas" :key="c.idCategoriaAyuda" :value="c.idCategoriaAyuda">{{ c.nombre }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label class="required">Artículo</label>
                  <select v-model="form.idArticulo" class="input" :disabled="!form.idCategoriaAyuda">
                    <option :value="null">Seleccionar</option>
                    <option v-for="a in articulosFiltrados" :key="a.idArticulo" :value="a.idArticulo">
                      {{ a.nombre }}<template v-if="a.unidadDeMedida"> ({{ a.unidadDeMedida }})</template>
                    </option>
                  </select>
                </div>
                <div class="input-group">
                  <label class="required">Cantidad</label>
                  <div class="rn-cantidad">
                    <input v-model.number="form.cantidad" type="number" min="0" step="any" class="input" placeholder="0" />
                    <span v-if="unidadSeleccionada" class="rn-unidad">{{ unidadSeleccionada }}</span>
                  </div>
                </div>
                <div class="input-group">
                  <label>Prioridad</label>
                  <select v-model.number="form.prioridad" class="input">
                    <option v-for="p in PRIORIDADES" :key="p" :value="p">{{ p }}</option>
                  </select>
                </div>
                <div class="input-group">
                  <label>Estado</label>
                  <select v-model="form.estado" class="input">
                    <option :value="false">Pendiente</option>
                    <option :value="true">Entregada</option>
                  </select>
                </div>
                <div class="rn-form-actions">
                  <button v-if="editandoId" type="button" class="btn btn-ghost" @click="cancelarEdicion">Cancelar</button>
                  <button type="button" class="btn btn-primary" :disabled="!puedeAgregar" @click="agregar">
                    {{ editandoId ? 'Guardar cambios' : '+ Agregar' }}
                  </button>
                </div>
              </div>
              <p v-if="formError" class="rn-error">{{ formError }}</p>
            </section>

            <!-- CARRITO -->
            <section v-if="carrito.length" class="rn-seccion">
              <h3 class="rn-seccion-title">Por guardar ({{ carrito.length }})</h3>
              <ul class="rn-carrito">
                <li v-for="item in carrito" :key="item.key">
                  <div>
                    <strong>{{ item.articuloNombre }}</strong>
                    <span class="rn-item-sub">{{ item.categoriaNombre }} · {{ item.cantidad }} {{ item.unidadDeMedida || '' }} · Prioridad {{ item.prioridad }}</span>
                  </div>
                  <button type="button" class="btn-remove" title="Quitar" @click="quitarItem(item.key)">✕</button>
                </li>
              </ul>
              <div class="rn-actions">
                <button type="button" class="btn btn-ghost" @click="carrito = []">Vaciar</button>
                <button type="button" class="btn btn-success" :disabled="guardandoCarrito" @click="guardarCarrito">
                  Guardar necesidades
                </button>
              </div>
            </section>

            <!-- NECESIDADES REGISTRADAS -->
            <section class="rn-seccion">
              <h3 class="rn-seccion-title">Necesidades registradas</h3>
              <div v-if="store.cargando" class="rn-vacio">Cargando…</div>
              <table v-else class="rn-table">
                <thead>
                  <tr>
                    <th>Artículo</th>
                    <th>Categoría</th>
                    <th>Cantidad</th>
                    <th>Prioridad</th>
                    <th>Estado</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="n in store.necesidades" :key="n.idNecesidad">
                    <td><strong>{{ n.articuloNombre || `#${n.idArticulo}` }}</strong></td>
                    <td>{{ n.categoriaNombre || '—' }}</td>
                    <td>{{ n.cantidad }} {{ n.unidadDeMedida || '' }}</td>
                    <td>{{ n.prioridad }}</td>
                    <td>
                      <button
                        type="button"
                        class="rn-estado"
                        :class="{ ok: n.estado }"
                        :title="n.estado ? 'Marcar como pendiente' : 'Marcar como entregada'"
                        @click="toggleEstado(n)"
                      >
                        {{ n.estado ? 'Entregada' : 'Pendiente' }}
                      </button>
                    </td>
                    <td class="rn-table-actions">
                      <button type="button" class="btn btn-ghost btn-icon-sm" title="Editar" @click="editar(n)">✎</button>
                      <button type="button" class="btn btn-ghost btn-icon-sm" title="Eliminar" @click="confirmarEliminar(n)">✕</button>
                    </td>
                  </tr>
                  <tr v-if="!store.necesidades.length">
                    <td colspan="6" class="rn-empty">Sin necesidades registradas.</td>
                  </tr>
                </tbody>
              </table>
            </section>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRidaNecesidadesStore } from '../../stores/ridaNecesidades'
import { useConfirm } from '../../composables/useConfirm'
import type { Familia, Necesidad } from '../../types/rida'

const props = withDefaults(
  defineProps<{
    visible: boolean
    familia?: Familia | null
  }>(),
  { familia: null }
)

const emit = defineEmits<{ close: []; saved: [] }>()

const store = useRidaNecesidadesStore()
const { confirmar } = useConfirm()

const PRIORIDADES = [1, 2, 3, 4, 5]

interface CarritoItem {
  key: number
  idCategoriaAyuda: number
  categoriaNombre: string
  idArticulo: number
  articuloNombre: string
  unidadDeMedida: string | null
  cantidad: number
  prioridad: number
  estado: boolean
}

const carrito = ref<CarritoItem[]>([])
const editandoId = ref<number | null>(null)
const guardandoCarrito = ref(false)
const formError = ref('')
const aviso = ref('')
let itemKey = 0

const form = reactive<{
  idCategoriaAyuda: number | null
  idArticulo: number | null
  cantidad: number | null
  prioridad: number
  estado: boolean
}>({
  idCategoriaAyuda: null,
  idArticulo: null,
  cantidad: null,
  prioridad: 3,
  estado: false
})

const familia = computed(() => props.familia)
const jefe = computed(() => {
  const j = (props.familia?.integrantes || []).find((i) => i.esJefe)
  return j ? `${j.nombre || ''} ${j.apellido || ''}`.trim() : ''
})

const sinCatalogos = computed(
  () => store.catalogosCargados && !store.categoriasActivas.length
)

const articulosFiltrados = computed(() => store.articulosDeCategoria(form.idCategoriaAyuda))

const unidadSeleccionada = computed(() => {
  if (!form.idArticulo) return ''
  return articulosFiltrados.value.find((a) => a.idArticulo === form.idArticulo)?.unidadDeMedida || ''
})

const puedeAgregar = computed(
  () => !!form.idCategoriaAyuda && !!form.idArticulo && form.cantidad != null && Number(form.cantidad) > 0
)

function resetForm() {
  form.idCategoriaAyuda = null
  form.idArticulo = null
  form.cantidad = null
  form.prioridad = 3
  form.estado = false
  formError.value = ''
  editandoId.value = null
}

function onCategoriaChange() {
  form.idArticulo = null
}

async function inicializar() {
  resetForm()
  carrito.value = []
  aviso.value = ''
  await store.cargarCatalogos()
  if (props.familia) await store.cargarNecesidadesFamilia(props.familia.idFamilia)
}

watch(
  () => props.visible,
  (v) => {
    if (v) inicializar()
    else store.limpiar()
  },
  { immediate: true }
)

function cerrar() {
  emit('close')
}

function agregar() {
  formError.value = ''
  if (!puedeAgregar.value) {
    formError.value = 'Completa categoría, artículo y una cantidad mayor a 0.'
    return
  }
  const art = articulosFiltrados.value.find((a) => a.idArticulo === form.idArticulo)
  if (!art) return

  if (editandoId.value) {
    guardarEdicion(art)
    return
  }

  carrito.value.push({
    key: ++itemKey,
    idCategoriaAyuda: form.idCategoriaAyuda!,
    categoriaNombre: store.nombreCategoria(form.idCategoriaAyuda),
    idArticulo: art.idArticulo,
    articuloNombre: art.nombre,
    unidadDeMedida: art.unidadDeMedida,
    cantidad: Number(form.cantidad),
    prioridad: form.prioridad,
    estado: form.estado
  })
  resetForm()
}

async function guardarEdicion(art: { nombre: string; unidadDeMedida: string | null }) {
  if (!editandoId.value) return
  const ok = await store.actualizarNecesidad(editandoId.value, {
    idArticulo: form.idArticulo,
    idCategoriaAyuda: form.idCategoriaAyuda,
    cantidad: Number(form.cantidad),
    prioridad: form.prioridad,
    estado: form.estado
  })
  if (ok) {
    aviso.value = `Necesidad "${art.nombre}" actualizada.`
    resetForm()
    emit('saved')
  }
}

function quitarItem(key: number) {
  carrito.value = carrito.value.filter((i) => i.key !== key)
}

async function guardarCarrito() {
  if (!props.familia || !carrito.value.length) return
  guardandoCarrito.value = true
  formError.value = ''
  let creadas = 0
  for (const item of carrito.value) {
    const r = await store.crearNecesidad(props.familia.idFamilia, {
      idArticulo: item.idArticulo,
      idCategoriaAyuda: item.idCategoriaAyuda,
      cantidad: item.cantidad,
      prioridad: item.prioridad,
      estado: item.estado,
      idFormulario: props.familia.idFormulario
    })
    if (r) creadas++
  }
  guardandoCarrito.value = false
  carrito.value = []
  aviso.value = `${creadas} necesidad(es) guardada(s).`
  emit('saved')
}

function editar(n: Necesidad) {
  editandoId.value = n.idNecesidad
  form.idCategoriaAyuda = n.idCategoriaAyuda
  form.idArticulo = n.idArticulo
  form.cantidad = Number(n.cantidad) || null
  form.prioridad = n.prioridad ?? 3
  form.estado = !!n.estado
  formError.value = ''
}

function cancelarEdicion() {
  resetForm()
}

async function toggleEstado(n: Necesidad) {
  await store.actualizarNecesidad(n.idNecesidad, { estado: !n.estado })
  emit('saved')
}

async function confirmarEliminar(n: Necesidad) {
  const ok = await confirmar({
    titulo: 'Eliminar necesidad',
    mensaje: `¿Eliminar "${n.articuloNombre || 'la necesidad'}"?`,
    confirmText: 'Eliminar'
  })
  if (!ok) return
  await store.eliminarNecesidad(n.idNecesidad)
  emit('saved')
}
</script>

<style scoped>
.rn-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  z-index: 1150;
  padding: 40px 20px;
  overflow-y: auto;
}
.rn-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: min(820px, 100%);
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 80px);
  overflow: hidden;
}
.rn-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  padding: 20px 24px;
  border-bottom: 1px solid var(--gray-100);
  background: linear-gradient(135deg, var(--rida) 0%, var(--rida-dark) 100%);
}
.rn-title {
  font-size: 18px;
  font-weight: 800;
  color: var(--white);
}
.rn-sub {
  font-size: 13px;
  color: var(--rida-light);
  margin-top: 2px;
  opacity: 0.9;
}
.rn-head .btn-close {
  background: rgba(255, 255, 255, 0.15);
  color: var(--white);
}
.rn-head .btn-close:hover {
  background: rgba(255, 255, 255, 0.3);
  color: var(--white);
}
.rn-body {
  padding: 20px 24px 24px;
  overflow-y: auto;
}
.rn-alert {
  padding: 10px 14px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
  margin-bottom: 12px;
}
.rn-toast {
  padding: 10px 14px;
  border-radius: var(--radius);
  background: var(--success-light);
  color: var(--success-dark);
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 12px;
}
.rn-vacio {
  text-align: center;
  color: var(--gray-500);
  padding: 32px 16px;
  background: var(--rida-light);
  border-radius: var(--radius-md);
}
.rn-vacio-sub {
  font-size: 12px;
  color: var(--gray-400);
  margin-top: 6px;
}
.rn-seccion {
  margin-bottom: 22px;
}
.rn-seccion-title {
  font-size: 13px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--rida);
  margin-bottom: 12px;
}
.rn-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 14px;
  align-items: end;
}
.rn-form-actions {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.rn-cantidad {
  display: flex;
  align-items: center;
  gap: 8px;
}
.rn-unidad {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--rida-accent);
  background: var(--rida-light);
  padding: 4px 10px;
  border-radius: 20px;
  white-space: nowrap;
}
.rn-error {
  color: var(--danger);
  font-size: 12px;
  font-weight: 600;
  margin-top: 8px;
}
.rn-carrito {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rn-carrito li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius);
  background: var(--gray-50);
}
.rn-item-sub {
  display: block;
  font-size: 12px;
  color: var(--gray-500);
}
.rn-actions {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 12px;
}
.rn-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.rn-table th {
  text-align: left;
  padding: 10px 12px;
  background: var(--gray-50);
  color: var(--gray-500);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  border-bottom: 1px solid var(--gray-100);
  white-space: nowrap;
}
.rn-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
  vertical-align: middle;
}
.rn-table-actions {
  display: flex;
  gap: 4px;
  justify-content: flex-end;
}
.rn-estado {
  border: 1.5px solid var(--warning);
  background: var(--warning-light);
  color: var(--warning);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  padding: 3px 12px;
  border-radius: 20px;
  cursor: pointer;
  transition: var(--transition);
}
.rn-estado.ok {
  border-color: var(--success);
  background: var(--success-light);
  color: var(--success);
}
.rn-empty {
  text-align: center;
  color: var(--gray-400);
  padding: 24px;
}
</style>
