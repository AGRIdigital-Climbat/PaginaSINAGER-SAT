<template>
  <Teleport to="body">
    <div v-if="visible" class="rn-overlay" @click.self="cerrar">
      <div class="rn-modal">
        <div class="rn-head">
          <div>
            <h2 class="rn-title">Necesidades</h2>
            <div class="rn-ficha" v-if="familia">
              <span class="rn-ficha-item"><b>Nº de familia:</b> #{{ familia.idFamilia }}</span>
              <span
                v-if="familia.idFamiliaOff"
                class="rn-ficha-item"
                :title="`Código de la familia: ${familia.idFamiliaOff}`"
              ><b>Código:</b> {{ cortoUuid(familia.idFamiliaOff) }}</span>
              <span class="rn-ficha-item"><b>Jefe de hogar:</b> {{ jefe || 'Sin jefe asignado' }}</span>
              <span class="rn-ficha-item"><b>Localidad:</b> {{ familia.localidadNombre || '—' }}</span>
            </div>
          </div>
          <button type="button" class="btn-close" @click="cerrar">✕</button>
        </div>

        <div class="rn-body">
          <div v-if="store.error" class="rn-alert">{{ store.error }}</div>
          <div v-if="aviso" class="rn-toast">{{ aviso }}</div>

          <!-- Sin catálogos -->
          <div v-if="sinCatalogos" class="rn-vacio">
            <p>No hay categorías de ayuda configuradas.</p>
            <p class="rn-vacio-sub">Un administrador debe crearlas en <b>Configuración › Catálogos › RIDA</b>.</p>
          </div>

          <template v-else>
            <!-- ═══ LISTA DE NECESIDADES REGISTRADAS ═══ -->
            <div v-if="!modoForm" class="rn-lista">
              <div class="rn-lista-head">
                <div>
                  <h3 class="rn-bloque-title">Necesidades que la familia requiere</h3>
                  <p class="rn-bloque-sub">
                    {{ store.necesidades.length }} registrad{{ store.necesidades.length === 1 ? 'a' : 'as' }} ·
                    una por categoría de ayuda
                  </p>
                </div>
              </div>

              <div v-if="store.cargando" class="rn-vacio">Cargando…</div>
              <div v-else class="rn-table-wrap">
              <table class="rn-table">
                <thead>
                  <tr>
                    <th>Categoría</th>
                    <th class="rn-off">ID offline</th>
                    <th class="rn-acc">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(n, idx) in store.necesidades" :key="n.idNecesidad" :class="{ 'rn-alt': idx % 2 === 1 }">
                    <td><strong>{{ n.categoriaNombre || `#${n.idCategoriaAyuda}` }}</strong></td>
                    <td class="rn-off">
                      <span v-if="n.idNecesidadOff" class="rn-off-id" :title="n.idNecesidadOff">
                        {{ cortoUuid(n.idNecesidadOff) }}
                      </span>
                      <span v-else class="rn-none" title="Registrada antes de generar el id offline">—</span>
                    </td>
                    <td class="rn-table-actions">
                      <div class="rn-actions-inner">
                      <button type="button" class="rn-btn rn-btn-edit" title="Editar necesidad" @click="editar(n)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button type="button" class="rn-btn rn-btn-del" title="Eliminar necesidad" @click="confirmarEliminar(n)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                      </button>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="!store.necesidades.length">
                    <td colspan="3" class="rn-empty">La familia aún no requiere ninguna necesidad registrada.</td>
                  </tr>
                </tbody>
              </table>
              </div>
            </div>

            <!-- ═══ NUEVA / EDITAR NECESIDAD ═══ -->
            <div v-else class="rn-bloque">
              <div class="rn-bloque-num" :class="{ 'is-edit': !!editandoId }">
                <svg v-if="editandoId" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <svg v-else width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
              </div>
              <div class="rn-bloque-body">
                <h3 class="rn-bloque-title">{{ editandoId ? 'Editar necesidad' : 'Nueva necesidad' }}</h3>
                <p class="rn-bloque-sub">
                  {{ editandoId ? 'Modifica la categoría y guarda los cambios.' : 'Registra una categoría de ayuda para esta familia.' }}
                </p>

                <div class="rn-form">
                  <div class="input-group">
                    <label class="required">Categoría</label>
                    <select v-model="form.idCategoriaAyuda" class="input">
                      <option :value="null">Seleccionar</option>
                      <option
                        v-for="c in store.categoriasActivas"
                        :key="c.idCategoriaAyuda"
                        :value="c.idCategoriaAyuda"
                        :disabled="categoriasUsadas.has(c.idCategoriaAyuda) && form.idCategoriaAyuda !== c.idCategoriaAyuda"
                      >{{ c.nombre }}{{ categoriasUsadas.has(c.idCategoriaAyuda) ? ' (ya registrada)' : '' }}</option>
                    </select>
                  </div>
                </div>
                <p v-if="formError" class="rn-error">{{ formError }}</p>
              </div>
            </div>
          </template>
        </div>

        <div v-if="!sinCatalogos" class="rn-foot">
          <!-- Modo: lista de necesidades -->
          <template v-if="!modoForm">
            <button type="button" class="btn btn-secondary" @click="nuevaNecesidad">+ Agregar necesidad</button>
            <button
              type="button"
              class="btn rn-btn-primary"
              title="Cerrar el modal"
              @click="finalizar"
            >
              Finalizar
            </button>
          </template>

          <!-- Modo: nueva / editar necesidad -->
          <template v-else>
            <span></span>
            <div class="rn-foot-actions">
              <button type="button" class="btn btn-ghost" @click="salirForm">Cancelar</button>
              <button type="button" class="btn btn-primary" :disabled="!puedeAgregar || guardando" :title="!puedeAgregar ? 'Selecciona una categoría' : ''" @click="agregar">
                {{ guardando ? 'Guardando…' : (editandoId ? 'Guardar cambios' : 'Guardar necesidad') }}
              </button>
            </div>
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

const modoForm = ref(false)
const editandoId = ref<number | null>(null)
const guardando = ref(false)
const formError = ref('')
const aviso = ref('')

/** Una necesidad es la categoría de ayuda que la familia requiere. */
const form = reactive<{ idCategoriaAyuda: number | null }>({
  idCategoriaAyuda: null
})

const familia = computed(() => props.familia)
const jefe = computed(() => {
  const j = (props.familia?.integrantes || []).find((i) => i.esJefe)
  return j ? `${j.nombre || ''} ${j.apellido || ''}`.trim() : ''
})

const sinCatalogos = computed(
  () => store.catalogosCargados && !store.categoriasActivas.length
)

const puedeAgregar = computed(() => form.idCategoriaAyuda != null)

/** Categorías ya registradas para esta familia (excluye la que se está editando). */
const categoriasUsadas = computed(() =>
  new Set(
    store.necesidades
      .filter((n) => n.idNecesidad !== editandoId.value)
      .map((n) => n.idCategoriaAyuda)
  )
)

function resetForm() {
  form.idCategoriaAyuda = null
  formError.value = ''
  editandoId.value = null
}

async function inicializar() {
  resetForm()
  aviso.value = ''
  modoForm.value = false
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

async function agregar() {
  formError.value = ''
  if (!puedeAgregar.value) {
    formError.value = 'Selecciona una categoría.'
    return
  }

  if (editandoId.value) {
    guardarEdicion()
    return
  }

  if (!props.familia || guardando.value) return
  const idCategoria = form.idCategoriaAyuda!
  if (categoriasUsadas.value.has(idCategoria)) {
    formError.value = `La familia ya tiene una necesidad de "${store.nombreCategoria(idCategoria)}". Elige otra categoría.`
    return
  }
  guardando.value = true
  const nombre = store.nombreCategoria(idCategoria)
  const r = await store.crearNecesidad(props.familia.idFamilia, {
    idCategoriaAyuda: idCategoria,
    idFormulario: props.familia.idFormulario
  })
  guardando.value = false
  if (!r) {
    formError.value = store.error || 'No se pudo guardar la necesidad.'
    return
  }
  aviso.value = `Necesidad "${nombre}" guardada.`
  resetForm()
  modoForm.value = false
  emit('saved')
}

async function guardarEdicion() {
  if (!editandoId.value || form.idCategoriaAyuda == null) return
  if (categoriasUsadas.value.has(form.idCategoriaAyuda)) {
    formError.value = `La familia ya tiene una necesidad de "${store.nombreCategoria(form.idCategoriaAyuda)}". Elige otra categoría.`
    return
  }
  const nombre = store.nombreCategoria(form.idCategoriaAyuda)
  const ok = await store.actualizarNecesidad(editandoId.value, {
    idCategoriaAyuda: form.idCategoriaAyuda
  })
  if (ok) {
    aviso.value = `Necesidad "${nombre}" actualizada.`
    resetForm()
    modoForm.value = false
    emit('saved')
  }
}

function nuevaNecesidad() {
  resetForm()
  aviso.value = ''
  modoForm.value = true
}

function salirForm() {
  resetForm()
  modoForm.value = false
}

function finalizar() {
  emit('saved')
  emit('close')
}

function editar(n: Necesidad) {
  editandoId.value = n.idNecesidad
  form.idCategoriaAyuda = n.idCategoriaAyuda
  formError.value = ''
  aviso.value = ''
  modoForm.value = true
}

/** UUID abreviado para la tabla; el valor completo va en el title. */
function cortoUuid(uuid: string): string {
  return uuid.length > 13 ? `${uuid.slice(0, 8)}…` : uuid
}

async function confirmarEliminar(n: Necesidad) {
  const ok = await confirmar({
    titulo: 'Eliminar necesidad',
    mensaje: `¿Eliminar "${n.categoriaNombre || 'la necesidad'}"?`,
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
  align-items: center;
  justify-content: center;
  z-index: 1150;
  padding: 24px;
  overflow-y: auto;
}
.rn-modal {
  background: var(--white);
  border-radius: var(--radius-lg);
  width: min(1000px, 100%);
  height: min(700px, calc(100vh - 48px));
  margin: auto;
  box-shadow: var(--shadow-xl);
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 48px);
  overflow: hidden;
}
.rn-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 18px 24px;
  border-bottom: 1px solid var(--gray-100);
  background: linear-gradient(135deg, var(--rida) 0%, var(--rida-dark) 100%);
  flex-shrink: 0;
}
.rn-head .btn-close {
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.15);
  color: var(--white);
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
.rn-ficha {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 16px;
  margin-top: 6px;
  font-size: 12px;
  color: var(--rida-light);
}
.rn-ficha-item b {
  color: var(--white);
  font-weight: 700;
}
.rn-head .btn-close:hover {
  background: rgba(255, 255, 255, 0.3);
  color: var(--white);
}
.rn-body {
  padding: 20px 24px 24px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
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
.rn-bloque-body .rn-seccion {
  margin-top: 20px;
  border-top: 1px solid var(--gray-100);
  padding-top: 16px;
}
.rn-seccion + .rn-seccion {
  border-top: 1px solid var(--gray-100);
  padding-top: 18px;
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
.rn-foot {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 24px;
  background: var(--gray-50);
  border-top: 1px solid var(--gray-100);
}
.rn-lista {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.rn-lista-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
.rn-bloque {
  display: flex;
  gap: 14px;
  animation: rnIn 0.2s ease;
}
.rn-bloque-num {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--rida-light);
  color: var(--rida);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}
.rn-bloque-num.is-edit { background: var(--warning-light); color: var(--warning); }
.rn-bloque-body { flex: 1; min-width: 0; }
.rn-bloque-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--gray-800);
}
.rn-bloque-sub {
  font-size: 13px;
  color: var(--gray-500);
  margin: 2px 0 14px;
}
@keyframes rnIn {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}
.rn-foot-hint {
  font-size: 12px;
  color: var(--gray-400);
}
.rn-foot-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.rn-btn-primary {
  background: var(--rida);
  border: 1.5px solid var(--rida);
  color: var(--white);
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.rn-btn-primary:hover:not(:disabled) {
  background: var(--rida-dark);
  border-color: var(--rida-dark);
  color: var(--white);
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
.rn-actions {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 12px;
}
.rn-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--gray-100);
  border-radius: var(--radius-md);
  background: var(--white);
}
.rn-off-id {
  display: inline-block;
  max-width: 92px;
  font-family: monospace;
  font-size: 11.5px;
  color: var(--rida-dark);
  background: var(--rida-light);
  border: 1px solid #BAE6FD;
  border-radius: 5px;
  padding: 2px 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: help;
}
.rn-none {
  color: var(--gray-300);
  font-weight: 700;
}
.rn-table {
  width: 100%;
  min-width: 780px;
  border-collapse: collapse;
  border-spacing: 0;
  font-size: 13px;
  background: var(--white);
}
.rn-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  text-align: left;
  padding: 10px 12px;
  background: var(--gray-50);
  color: var(--gray-500);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  border-bottom: 2px solid var(--gray-200);
  white-space: nowrap;
}
.rn-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--gray-100);
  color: var(--gray-700);
  vertical-align: middle;
}
.rn-table tbody tr:last-child td { border-bottom: none; }
.rn-alt td { background: var(--gray-50); }
.rn-table tbody tr:hover td { background: var(--rida-light); }
.rn-table .rn-num,
.rn-table th.rn-num { text-align: center; }
.rn-table .rn-acc,
.rn-table th.rn-acc { text-align: right; }
.rn-table-actions {
  text-align: right;
  white-space: nowrap;
}
.rn-actions-inner {
  display: inline-flex;
  gap: 6px;
  justify-content: flex-end;
  align-items: center;
}
.rn-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 1.5px solid transparent;
  cursor: pointer;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease,
    box-shadow 0.18s ease, transform 0.18s ease;
}
.rn-btn:active:not(:disabled) { transform: translateY(1px); }
.rn-btn:focus-visible { outline: 2px solid var(--rida-accent); outline-offset: 2px; }
.rn-btn-edit { background: var(--rida-light); border-color: var(--rida); color: var(--rida-dark); }
.rn-btn-edit:hover:not(:disabled) {
  background: var(--rida);
  border-color: var(--rida);
  color: var(--white);
  box-shadow: 0 4px 10px rgba(41, 128, 185, 0.28);
}
.rn-btn-del { background: var(--danger-light); color: var(--danger); }
.rn-btn-del:hover:not(:disabled) {
  background: var(--danger);
  border-color: var(--danger);
  color: var(--white);
  box-shadow: 0 4px 10px rgba(220, 38, 38, 0.28);
}
.rn-empty {
  text-align: center;
  color: var(--gray-400);
  padding: 24px;
}
</style>
