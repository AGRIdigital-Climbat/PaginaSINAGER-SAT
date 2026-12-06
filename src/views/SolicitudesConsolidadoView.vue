<script setup lang="ts">
/* Vista nacional: consolidado de las solicitudes del alcance, agrupado por
 * artículo. Es la lectura que necesita quien aprueba a nivel nacional
 * (departamento â†’ municipio â†’ comunidad â†’ familia â†’ necesidad â†’ artículo).
 *
 * El backend no expone `GET /rida/solicitudes/consolidado`, así que el store
 * recorre las solicitudes y suma las necesidades de cada formulario.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSolicitudesStore } from '../stores/solicitudes'
import { useAuthStore } from '../stores/auth'
import { useUmeeStore } from '../stores/umee'
import UmeeListView from './UmeeListView.vue'
import { etiquetaEtapa, fecha } from '../utils/solicitudes'

const store = useSolicitudesStore()
const auth = useAuthStore()
const umeeStore = useUmeeStore()
const route = useRoute()
const router = useRouter()

const tab = ref<'rida' | 'umee'>((route.query.tab === 'umee') ? 'umee' : 'rida')

watch(() => route.query.tab, (v) => {
  tab.value = v === 'umee' ? 'umee' : 'rida'
})
const umeeExpedientes = ref<any[]>([])

const q = ref('')

const alcanceTexto = computed(() => {
  const rol = Number(auth.idRol)
  if (rol === 6 || rol === 7 || rol === 8) return auth.municipioNombre || 'Mi municipio'
  if (rol === 5 || rol === 9) return auth.departamentoNombre || 'Mi departamento'
  return 'Nacional'
})

const filas = computed(() => {
  const t = q.value.trim().toLowerCase()
  return store.consolidado.filter((a) => {
    if (!t) return true
    return [a.articulo, a.categoria, a.codigo].filter(Boolean).some((v) => String(v).toLowerCase().includes(t))
  })
})

/** Une la vista consolidada con las solicitudes del mismo alcance. */
const solicitudes = ref<any[]>([])

async function cargar() {
  await store.cargarCatalogos()
  await Promise.all([
    store.cargarConsolidado({}),
    store.listar({ limit: 50 }).then(() => {
      solicitudes.value = store.solicitudes.filter((s: any) => {
        const nombre = String(s.nombreModalidad || '').toLowerCase()
        return !nombre.includes('umee') && !nombre.includes('respuesta')
      })
    }),
    umeeStore.listar({ limit: 50 }).then(() => {
      umeeExpedientes.value = umeeStore.expedientes
    })
  ])
}

function abrirSolicitud(id: number) {
  router.push({ name: 'solicitud-detalle', params: { id: String(id) } })
}

onMounted(cargar)
</script>

<template>
  <div class="sol-page">
    <header class="sol-page-head">
      <div>
        <h1>Consolidado nacional</h1>
        <p class="sol-page-sub">
          Artículos solicitados por las familias, agregados desde todas las solicitudes de {{ alcanceTexto }}.
        </p>
      </div>
      <button type="button" class="btn btn-ghost" :disabled="store.consolidadoCargando" @click="cargar">
        {{ store.consolidadoCargando ? 'Consolidando…' : 'Actualizar' }}
      </button>
    </header>

    <div class="sol-tabs">
      <button type="button" class="sol-tab" :class="{ active: tab === 'rida' }" @click="tab = 'rida'">Solicitudes RIDA</button>
      <button type="button" class="sol-tab" :class="{ active: tab === 'umee' }" @click="tab = 'umee'">Respuesta inmediata (UMEE)</button>
    </div>

    <template v-if="tab === 'rida'">
      <div v-if="store.consolidadoParcial" class="sol-aviso">
        Se consolidaron las primeras solicitudes del alcance. Para el total nacional completo hace falta
        <code>GET /rida/solicitudes/consolidado</code> en el backend.
      </div>

    <div class="sol-kpis">
      <div class="sol-kpi"><strong>{{ store.consolidadoResumen.articulos }}</strong><span>Artículos</span></div>
      <div class="sol-kpi"><strong>{{ store.consolidadoResumen.familias }}</strong><span>Familias</span></div>
      <div class="sol-kpi"><strong>{{ store.consolidadoResumen.solicitudes }}</strong><span>Solicitudes</span></div>
      <div class="sol-kpi"><strong>{{ store.consolidadoResumen.municipios }}</strong><span>Municipios</span></div>
      <div class="sol-kpi"><strong>{{ store.consolidadoResumen.unidades.join(' · ') || '—' }}</strong><span>Unidades</span></div>
    </div>

    <section class="sol-card">
      <header class="sol-card-head">
        <h2 class="sol-card-title">Por artículo</h2>
        <input v-model="q" type="search" class="sol-busca" placeholder="Buscar artículo…" />
      </header>

      <div v-if="store.consolidadoCargando" class="sol-vacio">Calculando consolidado…</div>
      <div v-else-if="store.error" class="sol-error">{{ store.error }}</div>
      <div v-else-if="!filas.length" class="sol-vacio">
        No hay necesidades registradas en las solicitudes del alcance.
      </div>

      <table v-else class="sol-tabla">
        <thead>
          <tr>
            <th>Artículo</th>
            <th>Categoría</th>
            <th class="num">Familias</th>
            <th class="num">Solicitudes</th>
            <th class="num">Cantidad total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in filas" :key="a.idArticulo">
            <td>
              <b>{{ a.articulo }}</b>
              <span v-if="a.codigo" class="sol-sub">{{ a.codigo }}</span>
            </td>
            <td class="sol-sub">{{ a.categoria }}</td>
            <td class="num">{{ a.familias }}</td>
            <td class="num">{{ a.solicitudes }}</td>
            <td class="num">
              <b>{{ a.cantidadTotal }}</b>
              <span class="sol-sub">{{ a.unidadDeMedida || '—' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="sol-card">
      <header class="sol-card-head">
        <h2 class="sol-card-title">Solicitudes del alcance</h2>
        <span class="sol-card-tag">{{ solicitudes.length }}</span>
      </header>

      <div v-if="!solicitudes.length" class="sol-vacio">No hay solicitudes en el alcance.</div>

      <table v-else class="sol-tabla">
        <thead>
          <tr>
            <th>Expediente</th>
            <th>Municipio</th>
            <th>Modalidad</th>
            <th>Estado</th>
            <th>Inicio</th>
            <th />
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in solicitudes" :key="s.idSolicitud">
            <td><b>{{ `SOL-${String(s.fechaInicio || '').slice(0, 4) || ''}-${String(s.idSolicitud).padStart(6, '0')}` }}</b></td>
            <td>{{ s.nombreMunicipio || '—' }}</td>
            <td>{{ s.nombreModalidad || '—' }}</td>
            <td><span class="sol-estado">{{ etiquetaEtapa(s.etapa) }}</span></td>
            <td class="sol-sub">{{ fecha(s.fechaInicio) }}</td>
            <td class="sol-acciones">
              <button type="button" class="btn btn-sm btn-primary" @click="abrirSolicitud(s.idSolicitud)">
                Abrir
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
    </template>

    <template v-else>
      <UmeeListView />
    </template>
  </div>
</template>

<style scoped>
.sol-page { display: flex; flex-direction: column; gap: 16px; padding: 20px;
  width: 100%;
}
.sol-page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sol-page-head h1 { margin: 0; font-size: 20px; font-weight: 700; color: var(--gray-800, #1f2937); }
.sol-page-sub { margin: 4px 0 0; font-size: 13px; color: var(--gray-500, #6b7280); }

.sol-tabs { display: flex; gap: 6px; margin-bottom: 8px; }
.sol-tab { padding: 6px 12px; border-radius: 8px; border: 1px solid var(--gray-200, #e5e7eb); background: #fff; cursor: pointer; font-size: 12.5px; }
.sol-tab.active { background: var(--gray-100, #f3f4f6); font-weight: 700; }

.sol-aviso {
  padding: 10px 12px; font-size: 12px; background: #fef3c7; color: #92400e; border-radius: 8px;
}
.sol-aviso code { font-size: 11px; }

.sol-kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.sol-kpi {
  background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px;
}
.sol-kpi strong { font-size: 18px; color: var(--gray-800, #1f2937); }
.sol-kpi span { font-size: 11px; color: var(--gray-500, #6b7280); }

.sol-card { background: var(--white, #fff); border: 1px solid var(--gray-200, #e5e7eb); border-radius: 10px; padding: 16px; }
.sol-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.sol-card-title { margin: 0; font-size: 14px; font-weight: 700; color: var(--gray-800, #1f2937); }
.sol-card-tag { font-size: 11.5px; font-weight: 700; padding: 3px 10px; border-radius: 999px; background: var(--gray-100, #f3f4f6); color: var(--gray-600, #4b5563); }

.sol-busca { font-size: 12.5px; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--gray-300, #d1d5db); width: 220px; }

.sol-vacio { padding: 18px; text-align: center; font-size: 13px; color: var(--gray-500, #6b7280); }
.sol-error { padding: 12px; font-size: 13px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }

.sol-tabla { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.sol-tabla th {
  text-align: left; padding: 8px 10px; font-size: 11px; text-transform: uppercase;
  letter-spacing: .03em; color: var(--gray-500, #6b7280); border-bottom: 1px solid var(--gray-200, #e5e7eb);
}
.sol-tabla td { padding: 8px 10px; border-bottom: 1px solid var(--gray-100, #f3f4f6); color: var(--gray-700, #374151); }
.sol-tabla .num { text-align: right; }
.sol-sub { display: block; font-size: 11px; color: var(--gray-400, #9ca3af); }
.sol-estado { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: var(--gray-100, #f3f4f6); color: var(--gray-600, #4b5563); }
.sol-acciones { text-align: right; }

@media (max-width: 900px) {
  .sol-kpis { grid-template-columns: repeat(2, 1fr); }
  .sol-page { padding: 14px; }
}
</style>
