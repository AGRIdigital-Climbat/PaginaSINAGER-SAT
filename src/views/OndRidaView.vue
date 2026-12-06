<template>
  <div class="ond-view">
    <div class="page-head">
      <div>
        <span class="br-eyebrow">RIDA · OND</span>
        <h1 class="page-title">Reportes OND</h1>
        <p class="page-subtitle">KPI, operación y maquinaria consolidados.</p>
      </div>
      <div class="page-head-actions">
        <button type="button" class="btn btn-ghost" :disabled="loading" @click="cargar">
          Actualizar
        </button>
      </div>
    </div>

    <div v-if="loading" class="sol-vacio-inline">Cargando reportes…</div>
    <div v-else-if="error" class="sol-alert">{{ error }}</div>

    <template v-else>
      <div class="ond-cards">
        <section class="br-seccion">
          <header class="br-seccion-head">
            <div><h2>KPI</h2></div>
            <span class="br-count">1</span>
          </header>
          <pre class="sol-pre">{{ JSON.stringify(kpi, null, 2) }}</pre>
        </section>
        <section class="br-seccion">
          <header class="br-seccion-head">
            <div><h2>Operación</h2></div>
            <span class="br-count">{{ Array.isArray(operacion) ? operacion.length : 1 }}</span>
          </header>
          <pre class="sol-pre">{{ JSON.stringify(operacion, null, 2).slice(0, 1200) }}</pre>
        </section>
        <section class="br-seccion">
          <header class="br-seccion-head">
            <div><h2>Maquinaria</h2></div>
            <span class="br-count">{{ Array.isArray(maquinaria) ? maquinaria.length : 1 }}</span>
          </header>
          <pre class="sol-pre">{{ JSON.stringify(maquinaria, null, 2).slice(0, 1200) }}</pre>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ondService } from '../api/ond'

const loading = ref(false)
const error = ref<string | null>(null)
const kpi = ref<any>(null)
const operacion = ref<any>(null)
const maquinaria = ref<any>(null)

async function cargar() {
  loading.value = true
  error.value = null
  try {
    const [k, o, m] = await Promise.all([
      ondService.kpi(),
      ondService.operacion({ todos: true }),
      ondService.maquinaria()
    ])
    kpi.value = k
    operacion.value = o
    maquinaria.value = m
  } catch (e: any) {
    error.value = e?.response?.data?.detail || e?.message || 'Error al cargar reportes'
  } finally {
    loading.value = false
  }
}

onMounted(cargar)
</script>

<style scoped>
.ond-view { display: flex; flex-direction: column; gap: 1rem;
  width: 100%;
}
.ond-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; }
.br-seccion { background: var(--white); border: 1px solid var(--gray-100); border-radius: var(--radius-lg, 12px); padding: 1rem; }
.br-seccion-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; }
.br-seccion-head h2 { font-size: 1rem; font-weight: 700; color: var(--gray-800); margin: 0; }
.br-count { background: var(--primary-50); color: var(--primary); font-size: 0.75rem; font-weight: 700; padding: 0.15rem 0.5rem; border-radius: 999px; }
.sol-vacio-inline { padding: 1rem; text-align: center; color: var(--gray-500); font-size: 0.85rem; }
.sol-alert { padding: 0.75rem 1rem; background: #FEE2E2; color: #B91C1C; border-radius: var(--radius-md, 8px); font-size: 0.85rem; }
.sol-pre { background: var(--gray-50); padding: 0.75rem; border-radius: var(--radius, 8px); font-size: 0.75rem; max-height: 240px; overflow: auto; }
.page-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.page-title { font-size: 1.25rem; font-weight: 800; color: var(--gray-900); margin: 0; }
.page-subtitle { font-size: 0.85rem; color: var(--gray-500); margin: 0.25rem 0 0; }
.br-eyebrow { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--primary); }
.page-head-actions { display: flex; gap: 0.5rem; }
.btn { padding: 0.4rem 0.8rem; border: none; background: var(--primary); color: var(--white); border-radius: var(--radius-md, 8px); cursor: pointer; font-size: 0.85rem; font-weight: 600; }
.btn-ghost { background: transparent; color: var(--primary); border: 1px solid var(--primary); }
</style>