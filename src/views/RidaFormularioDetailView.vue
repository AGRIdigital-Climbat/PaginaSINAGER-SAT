<template>
  <div class="rida-page">
    <div class="rida-head">
      <div class="rida-head-left">
        <button type="button" class="btn btn-ghost btn-sm" @click="volver">← Volver</button>
        <div>
          <h1 class="page-title">Formulario RIDA #{{ id }}</h1>
          <p class="page-subtitle" v-if="formulario">
            {{ formulario.localidadNombre || 'Localidad' }}
            <span v-if="formulario.municipioNombre"> · {{ formulario.municipioNombre }}</span>
            <span v-if="formulario.codigoEdan"> · EDAN {{ formulario.codigoEdan }}</span>
          </p>
        </div>
      </div>
      <button type="button" class="btn btn-primary" @click="nuevaFamilia" :disabled="!formulario">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Nueva familia
      </button>
    </div>

    <div v-if="store.mensaje" class="rida-toast" :class="store.mensajeTipo">{{ store.mensaje }}</div>
    <div v-if="store.error" class="rida-alert">{{ store.error }}</div>

    <div class="rida-kpis">
      <RidaKpiCard label="Familias" :value="familias.length" tone="rida" :icon="ICON_FAMILIA" />
      <RidaKpiCard label="Integrantes" :value="totalIntegrantes" tone="info" :icon="ICON_PERSONAS" />
      <RidaKpiCard label="Jefes/as de hogar" :value="totalJefes" tone="success" :icon="ICON_JEFE" />
      <RidaKpiCard label="Con discapacidad" :value="totalDiscapacidad" tone="warning" :icon="ICON_DISCAPACIDAD" />
      <RidaKpiCard label="Gestantes / lactantes" :value="totalGestantesLactantes" tone="purple" :icon="ICON_GESTANTE" />
    </div>

    <RidaSkeleton v-if="store.loading && !familias.length" :filas="3" height="120px" />

    <div v-else-if="!familias.length" class="rida-empty-vacio">
      <div class="rida-empty-icon">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>
      </div>
      <h3>Sin familias registradas</h3>
      <p>Comienza registrando la primera familia que será empadronada en esta localidad.</p>
      <button type="button" class="btn btn-primary" @click="nuevaFamilia">Registrar primera familia</button>
    </div>

    <div v-else class="rida-familias">
      <RidaFamiliaCard
        v-for="f in familias"
        :key="f.idFamilia"
        :familia="f"
        :necesidades="necesidadesPorFamilia[f.idFamilia] || 0"
        @gestionar="gestionarFamilia"
        @eliminar="confirmarEliminar"
        @necesidad="registrarNecesidad"
      />
    </div>

    <ConfirmDialog />

    <RidaFamiliaModal
      :visible="modalAbierto"
      :id-formulario="modalIdFormulario"
      :id-familia="modalIdFamilia"
      @close="cerrarModal"
    />

    <RidaNecesidadModal
      :visible="necesidadModalAbierta"
      :familia="familiaNecesidad"
      @close="cerrarNecesidadModal"
      @saved="cargarNecesidades"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useRidaStore } from '../stores/rida'
import { ridaNecesidadesService } from '../api/ridaNecesidades'
import RidaKpiCard from '../components/rida/RidaKpiCard.vue'
import RidaFamiliaCard from '../components/rida/RidaFamiliaCard.vue'
import RidaFamiliaModal from '../components/rida/RidaFamiliaModal.vue'
import RidaNecesidadModal from '../components/rida/RidaNecesidadModal.vue'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import ConfirmDialog from '../components/motoria/ConfirmDialog.vue'
import { useConfirm } from '../composables/useConfirm'
import type { Familia } from '../types/rida'

const ICON_FAMILIA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>'
const ICON_PERSONAS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg>'
const ICON_JEFE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.4 7.4H22l-6 4.5 2.3 7.1-6.3-4.6L6.3 21 8.6 14 2.6 9.4h7.6z"/></svg>'
const ICON_DISCAPACIDAD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="4" r="2"/><path d="M9 8h6M12 8v6h5M12 14l-3 7"/></svg>'
const ICON_GESTANTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5" r="2"/><path d="M10 22v-6H8l1-6h6a4 4 0 014 4v2h-3"/></svg>'

const route = useRoute()
const router = useRouter()
const store = useRidaStore()
const { confirmar } = useConfirm()

const id = computed(() => Number(route.params.id))
const formulario = computed(() => store.formularioActivo)
const familias = computed(() => store.familias)
const todosIntegrantes = computed(() => familias.value.flatMap((f) => f.integrantes || []))
const totalIntegrantes = computed(() => todosIntegrantes.value.length)
const totalJefes = computed(() => todosIntegrantes.value.filter((i) => i.esJefe).length)
const totalDiscapacidad = computed(() => todosIntegrantes.value.filter((i) => i.idDiscapacidad != null).length)
const totalGestantesLactantes = computed(
  () => todosIntegrantes.value.filter((i) => i.gestanteSemanas != null || i.lactanteMeses != null).length
)

const modalAbierto = ref(false)
const modalIdFormulario = ref<number | null>(null)
const modalIdFamilia = ref<number | null>(null)

const necesidadModalAbierta = ref(false)
const familiaNecesidad = ref<Familia | null>(null)
const necesidadesPorFamilia = ref<Record<number, number>>({})

function volver() {
  router.push({ name: 'rida-historial' })
}

async function recargar() {
  await store.abrirFormulario(id.value)
}

function nuevaFamilia() {
  modalIdFormulario.value = id.value
  modalIdFamilia.value = null
  modalAbierto.value = true
}

function gestionarFamilia(f: Familia) {
  modalIdFormulario.value = null
  modalIdFamilia.value = f.idFamilia
  modalAbierto.value = true
}

function registrarNecesidad(f: Familia) {
  familiaNecesidad.value = f
  necesidadModalAbierta.value = true
}

function cerrarNecesidadModal() {
  necesidadModalAbierta.value = false
  familiaNecesidad.value = null
}

async function cargarNecesidades() {
  if (!id.value) return
  try {
    const lista = await ridaNecesidadesService.listarPorFormulario(id.value)
    const conteo: Record<number, number> = {}
    for (const n of lista) {
      const idFam = Number(n.idFamilia)
      if (Number.isFinite(idFam)) conteo[idFam] = (conteo[idFam] || 0) + 1
    }
    necesidadesPorFamilia.value = conteo
  } catch {
    necesidadesPorFamilia.value = {}
  }
}

async function cerrarModal() {
  modalAbierto.value = false
  modalIdFamilia.value = null
  modalIdFormulario.value = null
  store.cerrarFamilia()
  await recargar()
  await cargarNecesidades()
}

async function confirmarEliminar(f: Familia) {
  const ok = await confirmar({
    titulo: 'Eliminar familia',
    mensaje: `¿Eliminar la familia #${f.idFamilia} y todos sus integrantes?`,
    confirmText: 'Eliminar'
  })
  if (!ok) return
  await store.eliminarFamilia(f.idFamilia)
  await recargar()
}

onMounted(async () => {
  await store.cargarCatalogos()
  await recargar()
  await cargarNecesidades()
})
</script>

<style scoped>
.rida-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.rida-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.rida-head-left {
  display: flex;
  align-items: center;
  gap: 14px;
}
.page-title {
  font-size: 20px;
  font-weight: 800;
  color: var(--rida-dark);
}
.page-subtitle {
  font-size: 13px;
  color: var(--gray-500);
  margin-top: 2px;
}
.rida-toast {
  padding: 12px 16px;
  border-radius: var(--radius);
  font-size: 13px;
  font-weight: 600;
}
.rida-toast.ok { background: var(--success-light); color: var(--success-dark); }
.rida-toast.error { background: var(--danger-light); color: var(--danger-dark); }
.rida-alert {
  padding: 12px 16px;
  border-radius: var(--radius);
  background: var(--danger-light);
  color: var(--danger-dark);
  font-size: 13px;
}
.rida-kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.rida-familias {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 14px;
}
.rida-empty-vacio {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
  padding: 48px 20px;
  background: var(--bg-card);
  border: 1px dashed var(--gray-300);
  border-radius: var(--radius-md);
}
.rida-empty-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--rida-light);
  color: var(--rida);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.rida-empty-vacio h3 {
  font-size: 16px;
  font-weight: 700;
  color: var(--gray-700);
}
.rida-empty-vacio p {
  font-size: 13px;
  color: var(--gray-500);
  max-width: 340px;
}
</style>
