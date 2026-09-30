<template>
  <div class="rida-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">RIDA · Buscar Personas</h1>
        <p class="page-subtitle">
          Motor de búsqueda de integrantes ya empadronados. Úsalo para verificar antes de registrar
          y evitar duplicados.
        </p>
      </div>
      <button type="button" class="btn btn-ghost" @click="limpiar">Limpiar</button>
    </div>

    <section class="rida-panel">
      <div class="rida-filtros">
        <div class="input-group">
          <label>Búsqueda libre</label>
          <input
            v-model="filtros.busqueda"
            type="text"
            class="input"
            placeholder="Nombre, apellido o documento…"
            @keyup.enter="buscar"
          />
        </div>
        <div class="input-group">
          <label>Nombre</label>
          <input v-model="filtros.nombre" type="text" class="input" placeholder="Ej. Juan" @keyup.enter="buscar" />
        </div>
        <div class="input-group">
          <label>Apellido</label>
          <input v-model="filtros.apellido" type="text" class="input" placeholder="Ej. Pérez" @keyup.enter="buscar" />
        </div>
        <div class="input-group">
          <label>Tipo de documento</label>
          <select v-model="filtros.tipoDocumento" class="input">
            <option value="">Todos</option>
            <option value="CARNET">Cédula</option>
            <option value="CERTIFICADO">Certificado</option>
          </select>
        </div>
        <div class="input-group">
          <label>Número de documento</label>
          <input v-model="filtros.numeroDocumento" type="text" class="input" placeholder="Ej. 12345678" @keyup.enter="buscar" />
        </div>
        <div class="input-group">
          <label>Sexo</label>
          <select v-model="filtros.sexo" class="input">
            <option value="">Todos</option>
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
          </select>
        </div>
        <div class="input-group">
          <label>Jefe de familia</label>
          <select v-model="filtros.esJefe" class="input">
            <option value="">Todos</option>
            <option :value="true">Sí</option>
            <option :value="false">No</option>
          </select>
        </div>
        <div class="input-group">
          <label>Parentesco</label>
          <select v-model="filtros.idParentesco" class="input">
            <option :value="null">Todos</option>
            <option v-for="p in parentescos" :key="p.id" :value="p.id">{{ p.nombre }}</option>
          </select>
        </div>
      </div>
      <div class="rida-panel-foot">
        <span class="rida-count">
          <template v-if="buscando">Buscando…</template>
          <template v-else-if="buscado">{{ total }} resultado{{ total === 1 ? '' : 's' }}</template>
        </span>
        <button type="button" class="btn btn-primary" :disabled="buscando" @click="buscar">Buscar</button>
      </div>
    </section>

    <RidaSkeleton v-if="buscando && !personas.length" :filas="4" height="64px" />

    <div v-else-if="!personas.length" class="rida-empty card">
      <p v-if="!buscado">Usa los filtros para buscar personas empadronadas.</p>
      <p v-else>No se encontraron personas con esos criterios.</p>
    </div>

    <div v-else class="card">
      <div class="card-body">
        <table class="rida-table">
          <thead>
            <tr>
              <th>#</th><th>Nombre</th><th>Documento</th><th class="rida-c">ID offline</th><th>Nacimiento</th><th>Sexo</th>
              <th>Parentesco</th><th>Jefe</th><th>Localidad</th><th>Municipio</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in personas" :key="String(p.idIntegrante)">
              <td class="rida-id">#{{ p.idIntegrante ?? '—' }}</td>
              <td><strong>{{ [p.nombre, p.apellido].filter(Boolean).join(' ') || '—' }}</strong></td>
              <td>
                <span v-if="p.numeroDocumento">
                  <span class="rida-tipo">{{ p.tipoDocumento || 'DOC' }}</span>
                  {{ p.numeroDocumento }}
                </span>
                <span v-else>—</span>
              </td>
              <td class="rida-c">
                <span v-if="p.idIntegranteOff" class="rida-off" :title="p.idIntegranteOff">
                  {{ cortoUuid(p.idIntegranteOff) }}
                </span>
                <span v-else>—</span>
              </td>
              <td>{{ p.fechaNacimiento ? fecha(p.fechaNacimiento) : '—' }}</td>
              <td>{{ p.sexo === 'M' ? 'M' : p.sexo === 'F' ? 'F' : '—' }}</td>
              <td>{{ p.parentescoNombre || '—' }}</td>
              <td><span v-if="p.esJefe" class="badge badge-success">Sí</span><span v-else>—</span></td>
              <td>{{ p.localidadNombre || '—' }}</td>
              <td>{{ p.municipioNombre || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRidaStore } from '../stores/rida'
import { ridaService } from '../api/rida'
import { mergeScopeParams } from '../utils/scope'
import RidaSkeleton from '../components/rida/RidaSkeleton.vue'
import type { PersonaBusqueda } from '../types/rida'

const store = useRidaStore()

const personas = ref<PersonaBusqueda[]>([])
const buscando = ref(false)
const buscado = ref(false)
const total = ref(0)

const filtros = reactive({
  busqueda: '',
  nombre: '',
  apellido: '',
  numeroDocumento: '',
  tipoDocumento: '',
  sexo: '',
  esJefe: '' as '' | boolean,
  idParentesco: null as number | null
})

const parentescos = computed(() => store.parentescos)

function hayFiltros(): boolean {
  return Object.values(filtros).some((v) => v !== '' && v !== null)
}

async function buscar() {
  if (!hayFiltros()) {
    personas.value = []
    buscado.value = true
    total.value = 0
    return
  }
  buscando.value = true
  try {
    personas.value = await ridaService.buscarPersonas(
      mergeScopeParams({
        busqueda: filtros.busqueda || undefined,
        nombre: filtros.nombre || undefined,
        apellido: filtros.apellido || undefined,
        numeroDocumento: filtros.numeroDocumento || undefined,
        tipoDocumento: filtros.tipoDocumento || undefined,
        sexo: filtros.sexo || undefined,
        esJefe: filtros.esJefe === '' ? undefined : filtros.esJefe,
        idParentesco: filtros.idParentesco,
        limit: 200
      })
    )
    total.value = personas.value.length
    buscado.value = true
  } catch (e: any) {
    store.notificar(e.response?.data?.detail || e.response?.data?.message || 'No se pudo realizar la búsqueda', 'error')
    personas.value = []
    total.value = 0
    buscado.value = true
  } finally {
    buscando.value = false
  }
}

function limpiar() {
  filtros.busqueda = ''
  filtros.nombre = ''
  filtros.apellido = ''
  filtros.numeroDocumento = ''
  filtros.tipoDocumento = ''
  filtros.sexo = ''
  filtros.esJefe = ''
  filtros.idParentesco = null
  personas.value = []
  buscado.value = false
  total.value = 0
}

function fecha(f: string | null | undefined): string {
  if (!f) return '—'
  const d = new Date(f)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO')
}

/** UUID abreviado para la tabla; el valor completo va en el title. */
function cortoUuid(uuid: string): string {
  return uuid.length > 13 ? `${uuid.slice(0, 8)}…` : uuid
}

onMounted(async () => {
  await store.cargarCatalogos()
})
</script>

<style scoped>
.rida-page { display: flex; flex-direction: column; gap: 20px; }
.page-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
.page-title { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; color: var(--rida-dark); }
.page-subtitle { font-size: 13px; color: var(--gray-500); margin-top: 4px; max-width: 78ch; }
.rida-panel {
  background: var(--bg-card);
  border: 1px solid var(--gray-200);
  border-left: 4px solid var(--rida-accent);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: 18px 20px;
}
.rida-filtros {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}
.input-group { display: flex; flex-direction: column; gap: 4px; }
.input-group label { font-size: 12px; font-weight: 600; color: var(--gray-600); }
.rida-panel-foot {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--gray-100);
}
.rida-count { font-size: 13px; color: var(--gray-500); margin-right: auto; font-weight: 600; }
.rida-empty { text-align: center; color: var(--gray-500); padding: 40px 16px; }
.rida-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.rida-table th {
  text-align: left;
  padding: 10px 12px;
  background: var(--gray-50);
  color: var(--gray-500);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  border-bottom: 1px solid var(--gray-100);
}
.rida-table td { padding: 12px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
.rida-id { font-family: monospace; color: var(--gray-500); }
.rida-tipo {
  display: inline-block;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--rida-dark);
  background: var(--rida-light);
  border-radius: 4px;
  padding: 2px 6px;
  margin-right: 6px;
}
</style>
