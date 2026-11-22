<template>
  <div class="umee-page">
    <header class="umee-head">
      <div>
        <h1>Expediente UMEE #{{ id }}</h1>
        <p v-if="store.expedienteActivo" class="umee-sub">
          {{ store.expedienteActivo.nombreMunicipio || '—' }} · {{ store.expedienteActivo.nombreDepartamento || '—' }}
        </p>
      </div>
      <button type="button" class="btn btn-ghost" @click="volver">Volver</button>
    </header>

    <div v-if="store.cargandoDetalle" class="umee-cargando">Cargando expediente…</div>
    <div v-else-if="store.error" class="umee-error">{{ store.error }}</div>

    <template v-else-if="store.expedienteActivo">
      <nav class="umee-tabs">
        <button v-for="t in tabs" :key="t.id" type="button" class="umee-tab" :class="{ active: tab === t.id }" @click="tab = t.id">
          {{ t.label }}
        </button>
      </nav>

      <!-- Checklist / Documentos -->
      <section v-if="tab === 'checklist'" class="umee-card">
        <h2>Checklist de requisitos</h2>
        <table class="umee-tabla">
          <thead>
            <tr>
              <th>Orden</th>
              <th>Requisito</th>
              <th>Instancia</th>
              <th>Documento</th>
              <th>Fecha subida</th>
              <th>Válido</th>
              <th>Observaciones</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in store.checklist" :key="r.idRequisito">
              <td>{{ r.orden }}</td>
              <td>{{ r.nombrePaso }}</td>
              <td>{{ r.instancia }}</td>
              <td>
                <template v-if="r.idDocumento">
                  <span class="umee-doc-ok">Doc #{{ r.idDocumento }}</span>
                </template>
                <template v-else>—</template>
              </td>
              <td>{{ r.fechaSubida ? String(r.fechaSubida).slice(0, 10) : '—' }}</td>
              <td>{{ r.valido === null ? '—' : (r.valido ? 'Sí' : 'No') }}</td>
              <td>{{ r.observacionesDoc || '—' }}</td>
              <td>
                <template v-if="r.esDocumento">
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    class="umee-file"
                    @change="onFile(r, $event)"
                  />
                  <button
                    type="button"
                    class="btn btn-sm btn-primary"
                    :disabled="!files[r.idRequisito]"
                    @click="subir(r)"
                  >
                    Subir
                  </button>
                </template>
                <template v-else>—</template>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-if="!store.checklist.length" class="umee-vacio">Sin requisitos.</p>
      </section>

      <!-- Comandos -->
      <section v-if="tab === 'comandos'" class="umee-card">
        <h2>Comandos de incidente</h2>
        <table class="umee-tabla">
          <thead><tr><th>ID</th><th>Nombre</th></tr></thead>
          <tbody>
            <tr v-for="c in store.comandos" :key="c.idComando || c.id">
              <td>{{ c.idComando || c.id }}</td>
              <td>{{ c.nombre || c.descripcion || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="!store.comandos.length" class="umee-vacio">Sin comandos registrados.</p>
      </section>

      <!-- Requerimientos -->
      <section v-if="tab === 'requerimientos'" class="umee-card">
        <h2>Requerimientos</h2>
        <table class="umee-tabla">
          <thead><tr><th>ID</th><th>Descripción</th></tr></thead>
          <tbody>
            <tr v-for="r in store.requerimientos" :key="r.idRequerimiento || r.id">
              <td>{{ r.idRequerimiento || r.id }}</td>
              <td>{{ r.descripcion || r.nombre || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="!store.requerimientos.length" class="umee-vacio">Sin requerimientos.</p>
      </section>

      <!-- Disponibilidad -->
      <section v-if="tab === 'disponibilidad'" class="umee-card">
        <h2>Disponibilidad de stock</h2>
        <p class="umee-vacio">Consulta de stock disponible (filtros por almacén/artículo). Próximamente.</p>
      </section>

      <!-- Salidas -->
      <section v-if="tab === 'salidas'" class="umee-card">
        <h2>Solicitudes de salida</h2>
        <table class="umee-tabla">
          <thead><tr><th>ID</th><th>Estado</th></tr></thead>
          <tbody>
            <tr v-for="s in store.solicitudesSalida" :key="s.idSolicitudSalida || s.id">
              <td>{{ s.idSolicitudSalida || s.id }}</td>
              <td>{{ s.estado || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="!store.solicitudesSalida.length" class="umee-vacio">Sin solicitudes de salida.</p>
      </section>

      <!-- Entregas -->
      <section v-if="tab === 'entregas'" class="umee-card">
        <h2>Entregas</h2>
        <table class="umee-tabla">
          <thead><tr><th>ID</th><th>Estado</th></tr></thead>
          <tbody>
            <tr v-for="e in store.entregas" :key="e.idEntrega || e.id">
              <td>{{ e.idEntrega || e.id }}</td>
              <td>{{ e.estado || '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="!store.entregas.length" class="umee-vacio">Sin entregas registradas.</p>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUmeeStore } from '../stores/umee'
import { umeeService } from '../api/umee'

const route = useRoute()
const router = useRouter()

function volver() {
  router.back()
}
const store = useUmeeStore()

const id = computed(() => Number(route.params.id))
const tab = ref('checklist')

const tabs = [
  { id: 'checklist', label: 'Checklist' },
  { id: 'comandos', label: 'Comandos' },
  { id: 'requerimientos', label: 'Requerimientos' },
  { id: 'disponibilidad', label: 'Disponibilidad' },
  { id: 'salidas', label: 'Salidas' },
  { id: 'entregas', label: 'Entregas' }
]

const files = ref<Record<number, File | null>>({})

function onFile(r: any, e: Event) {
  const input = e.target as HTMLInputElement
  files.value[r.idRequisito] = input.files?.[0] || null
}

async function subir(r: any) {
  const file = files.value[r.idRequisito]
  if (!file) return
  const fd = new FormData()
  fd.append('file', file)
  fd.append('id_requisito', String(r.idRequisito))
  fd.append('id_tipo_documento', String(r.idTipoDocumento ?? ''))
  await umeeService.subirDocumento(id.value, fd)
  await store.cargarChecklist(id.value)
  files.value[r.idRequisito] = null
}

onMounted(() => {
  if (Number.isFinite(id.value) && id.value > 0) {
    store.obtener(id.value)
  }
})
</script>

<style scoped>
.umee-page { display: flex; flex-direction: column; gap: 16px; padding: 20px; }
.umee-head { display: flex; align-items: center; justify-content: space-between; }
.umee-head h1 { margin: 0; font-size: 20px; font-weight: 700; color: var(--gray-800, #1f2937); }
.umee-sub { margin: 4px 0 0; font-size: 13px; color: var(--gray-500, #6b7280); }
.umee-cargando, .umee-vacio { padding: 18px; text-align: center; font-size: 13px; color: var(--gray-500, #6b7280); }
.umee-error { padding: 12px; font-size: 13px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }
.umee-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.umee-tab { padding: 6px 12px; border-radius: 8px; border: 1px solid var(--gray-200, #e5e7eb); background: #fff; cursor: pointer; font-size: 12.5px; }
.umee-tab.active { background: var(--gray-100, #f3f4f6); font-weight: 700; }
.umee-card { background: #fff; border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 16px; }
.umee-card h2 { margin: 0 0 12px; font-size: 14px; font-weight: 700; }
.umee-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.umee-tabla th { text-align: left; padding: 8px 10px; font-size: 11px; text-transform: uppercase; color: var(--gray-500, #6b7280); border-bottom: 1px solid var(--gray-200, #e5e7eb); }
.umee-tabla td { padding: 8px 10px; border-bottom: 1px solid var(--gray-100, #f3f4f6); color: var(--gray-700, #374151); }
</style>