<template>
  <div class="bp-page">
    <header class="bp-head">
      <h2>Pendientes del motor (procesos)</h2>
      <button class="btn btn-ghost" :disabled="cargando" @click="cargar">
        Actualizar
      </button>
    </header>

    <div v-if="cargando && !procesos.length" class="bp-vacio">Cargando procesos…</div>
    <div v-else-if="!procesos.length" class="bp-vacio">No hay procesos pendientes para tu rol.</div>

    <div v-else class="sol-tabla-wrap">
      <table class="sol-tabla">
        <thead>
          <tr>
            <th>Solicitud</th>
            <th>Motor</th>
            <th>Estado</th>
            <th>Nivel actual</th>
            <th>Días</th>
            <th class="sol-th-accion">Acción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in procesos" :key="p.idSolicitud">
            <td><strong class="sol-codigo">#{{ p.idSolicitud }}</strong></td>
            <td>{{ p.nombreMotor || p.motor }}</td>
            <td><span class="sol-badge">{{ p.estadoGlobal }}</span></td>
            <td>{{ p.nivelActual || '—' }}</td>
            <td>{{ p.diasEnEstado ?? '—' }}</td>
            <td class="sol-td-accion">
              <router-link :to="`/sinagersat/proceso/${p.idSolicitud}`" class="btn btn-sm btn-primary">
                Ver seguimiento
              </router-link>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { procesosService } from '../../api/procesos'
import type { ProcesoBandeja } from '../../api/procesos'

const cargando = ref(false)
const procesos = ref<ProcesoBandeja[]>([])

async function cargar() {
  cargando.value = true
  try {
    procesos.value = await procesosService.misPendientes()
  } catch (e) {
    procesos.value = []
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)
</script>

<style scoped>
.bp-page { margin-top: 1.5rem; }
.bp-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
.bp-head h2 { font-size: 1rem; font-weight: 700; color: var(--gray-800); margin: 0; }
.bp-vacio { padding: 1.5rem; text-align: center; color: var(--gray-500); background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg, 12px); }
.sol-tabla-wrap { overflow-x: auto; background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg, 12px); }
.sol-tabla { width: 100%; border-collapse: collapse; }
.sol-tabla th, .sol-tabla td { padding: 0.6rem 0.8rem; border-bottom: 1px solid var(--gray-100); text-align: left; font-size: 0.85rem; }
.sol-tabla th { font-weight: 700; color: var(--gray-600); background: var(--gray-50); }
.sol-codigo { color: var(--primary); font-weight: 700; }
.sol-badge { font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 999px; background: var(--gray-100); color: var(--gray-600); }
.sol-th-accion { text-align: right; }
.sol-td-accion { text-align: right; }
.btn { padding: 0.4rem 0.8rem; border: none; background: var(--primary); color: var(--white); border-radius: var(--radius-md, 8px); cursor: pointer; text-decoration: none; display: inline-block; font-size: 0.85rem; font-weight: 600; }
.btn-ghost { background: transparent; color: var(--primary); border: 1px solid var(--primary); }
.btn-primary { background: var(--primary); color: var(--white); }
.btn-sm { padding: 0.25rem 0.6rem; font-size: 0.8rem; }
</style>