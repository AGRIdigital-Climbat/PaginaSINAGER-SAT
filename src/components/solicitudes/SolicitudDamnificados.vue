<script setup lang="ts">
/* Lista de damnificados: se obtiene de los registros de familias e integrantes
   del formulario RIDA/EDAN (`GET /rida/empadronamiento/formularios/{id}/familias`).
   No existe una fuente separada de "damnificados" en el backend. */
import { computed, ref, watch } from 'vue'
import { ridaService } from '../../api/rida'
import { fecha } from '../../utils/solicitudes'
import type { Familia, Integrante } from '../../types/rida'

const props = defineProps<{ idFormularios: number[] }>()

const familias = ref<Familia[]>([])
const cargando = ref(false)
const error = ref('')
const abierta = ref<number | null>(null)

const integrantes = computed<Integrante[]>(() => familias.value.flatMap((f) => f.integrantes || []))

const kpis = computed(() => {
  const prioritarios = integrantes.value.filter(
    (i) => i.idDiscapacidad != null || i.gestanteSemanas != null || i.lactanteMeses != null
  )
  const ninos = integrantes.value.filter((i) => {
    if (!i.fechaNacimiento) return false
    const anios = (Date.now() - new Date(i.fechaNacimiento).getTime()) / 31557600000
    return anios < 12
  })
  return {
    familias: familias.value.length,
    personas: integrantes.value.length,
    jefes: integrantes.value.filter((i) => i.esJefe).length,
    vulnerables: ninos.length + prioritarios.length
  }
})

/**
 * Familias e integrantes de un formulario. Fuente principal: el formulario trae
 * familias e integrantes en la misma respuesta. `GET /formularios/{id}/familias`
 * responde 500 en el backend (verificado 2026-10-05), así que queda como respaldo.
 */
async function cargarFamiliasDeFormulario(idFormulario: number): Promise<Familia[]> {
  try {
    const formulario = await ridaService.obtenerFormulario(idFormulario)
    const fams = formulario?.familias ?? []
    if (fams.length) return fams
  } catch (e: any) {
    console.error('[solicitudes] no se pudo leer el formulario', idFormulario, e.response?.status, e.response?.data)
  }
  try {
    return await ridaService.listarFamilias(idFormulario)
  } catch (e2) {
    console.error('[solicitudes] tampoco se pudieron listar las familias', idFormulario, e2)
    return []
  }
}

async function cargar() {
  const ids = props.idFormularios ?? []
  if (!ids.length) {
    familias.value = []
    error.value = ''
    return
  }
  cargando.value = true
  error.value = ''
  try {
    const lotes = await Promise.all(ids.map(cargarFamiliasDeFormulario))
    familias.value = lotes.flat()
  } finally {
    cargando.value = false
  }
}

function alternar(idFamilia: number) {
  abierta.value = abierta.value === idFamilia ? null : idFamilia
}

function nombreCompleto(i: Integrante): string {
  const n = [i.nombre, i.apellido].filter(Boolean).join(' ').trim()
  return n || `Integrante #${i.idIntegrante}`
}

function edad(i: Integrante): string {
  if (!i.fechaNacimiento) return '—'
  const ms = Date.now() - new Date(i.fechaNacimiento).getTime()
  const anios = Math.floor(ms / 31557600000)
  if (anios >= 1) return `${anios} a`
  const meses = Math.max(0, Math.floor(ms / 2629800000))
  return `${meses} m`
}

function condiciones(i: Integrante): string[] {
  const out: string[] = []
  if (i.parentescoNombre) out.push(i.parentescoNombre)
  if (i.discapacidadNombre) out.push(i.discapacidadNombre)
  if (i.enfermedadNombre) out.push(i.enfermedadNombre)
  if (i.gestanteSemanas != null) out.push(`Gestante ${i.gestanteSemanas} sem`)
  if (i.lactanteMeses != null) out.push(`Lactante ${i.lactanteMeses} m`)
  return out
}

function jefeDe(f: Familia): Integrante | undefined {
  return (f.integrantes || []).find((i) => i.esJefe)
}

watch(() => props.idFormularios.join(','), cargar, { immediate: true })
defineExpose({ recargar: cargar })
</script>

<template>
  <div class="sol-panel">
    <header class="sol-panel-head">
      <div>
        <h3>Damnificados</h3>
        <p class="sol-panel-sub">Familias e integrantes registrados en el formulario EDAN.</p>
      </div>
      <button type="button" class="btn btn-sm btn-ghost" :disabled="cargando" @click="cargar">
        Recargar
      </button>
    </header>

    <div v-if="cargando" class="sol-hint">Cargando familias…</div>
    <div v-else-if="error" class="sol-error">{{ error }}</div>

    <template v-else>
      <div class="sol-kpis">
        <div class="sol-kpi"><strong>{{ kpis.familias }}</strong><span>Familias</span></div>
        <div class="sol-kpi"><strong>{{ kpis.personas }}</strong><span>Personas</span></div>
        <div class="sol-kpi"><strong>{{ kpis.jefes }}</strong><span>Jefes de hogar</span></div>
        <div class="sol-kpi"><strong>{{ kpis.vulnerables }}</strong><span>Con condición prioritaria</span></div>
      </div>

      <p v-if="!familias.length" class="sol-hint">
        El formulario no tiene familias registradas.
      </p>

      <div v-else class="sol-fams">
        <div v-for="f in familias" :key="f.idFamilia" class="sol-fam">
          <button type="button" class="sol-fam-head" @click="alternar(f.idFamilia)">
            <span class="sol-fam-idx">#{{ f.idFamilia }}</span>
            <span class="sol-fam-jefe">
              {{ jefeDe(f) ? nombreCompleto(jefeDe(f)!) : 'Sin jefe de hogar registrado' }}
              <em v-if="f.localidadNombre"> · {{ f.localidadNombre }}</em>
            </span>
            <span class="sol-fam-meta">
              {{ (f.integrantes || []).length }} integrantes
              <span class="sol-caret" :class="{ 'sol-caret--open': abierta === f.idFamilia }">▾</span>
            </span>
          </button>

          <ul v-if="abierta === f.idFamilia" class="sol-integrantes">
            <li v-for="i in f.integrantes" :key="i.idIntegrante" class="sol-integrante">
              <div class="sol-int-main">
                <strong>{{ nombreCompleto(i) }}</strong>
                <span class="sol-int-tags">
                  <span v-if="i.esJefe" class="sol-tag sol-tag--jefe">Jefe</span>
                  <span class="sol-tag">{{ i.sexo || '—' }}</span>
                  <span class="sol-tag">{{ edad(i) }}</span>
                  <span v-for="c in condiciones(i)" :key="c" class="sol-tag sol-tag--alerta">{{ c }}</span>
                </span>
              </div>
              <span class="sol-int-doc">{{ i.numeroDocumento || '—' }}</span>
            </li>
          </ul>

          <p v-else-if="f.observacion" class="sol-fam-obs">{{ f.observacion }}</p>
        </div>
      </div>

      <footer v-if="familias.length" class="sol-panel-foot">
        Actualizado desde el empadronamiento: {{ fecha(new Date().toISOString()) }}
      </footer>
    </template>
  </div>
</template>

<style scoped>
.sol-panel {
  background: var(--white, #fff);
  border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: var(--radius-md, 10px);
  padding: 16px;
}
.sol-panel-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.sol-panel-head h3 { font-size: 14px; font-weight: 700; color: var(--gray-800, #1f2937); margin: 0 0 3px; }
.sol-panel-sub { font-size: 12px; color: var(--gray-500, #6b7280); margin: 0; }
.sol-panel-foot { margin-top: 12px; font-size: 11px; color: var(--gray-400, #9ca3af); }
.sol-hint { padding: 16px; text-align: center; font-size: 13px; color: var(--gray-500, #6b7280); }
.sol-error { padding: 12px; font-size: 13px; color: #b91c1c; background: #fee2e2; border-radius: 8px; }

.sol-kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 14px 0; }
.sol-kpi {
  background: var(--gray-50, #f9fafb);
  border: 1px solid var(--gray-200, #e5e7eb);
  border-radius: 8px;
  padding: 9px 11px;
  display: flex; flex-direction: column; gap: 2px;
}
.sol-kpi strong { font-size: 17px; color: var(--gray-800, #1f2937); }
.sol-kpi span { font-size: 11px; color: var(--gray-500, #6b7280); }

.sol-fams { display: flex; flex-direction: column; gap: 6px; }
.sol-fam { border: 1px solid var(--gray-200, #e5e7eb); border-radius: 8px; overflow: hidden; }
.sol-fam-head {
  width: 100%; display: flex; align-items: center; gap: 10px;
  padding: 9px 12px; background: transparent; border: 0; cursor: pointer; text-align: left;
}
.sol-fam-head:hover { background: var(--gray-50, #f9fafb); }
.sol-fam-idx { font-size: 11.5px; font-weight: 700; color: var(--gray-400, #9ca3af); }
.sol-fam-jefe { flex: 1; min-width: 0; font-size: 13px; font-weight: 600; color: var(--gray-800, #1f2937); }
.sol-fam-jefe em { font-style: normal; font-weight: 400; color: var(--gray-500, #6b7280); }
.sol-fam-meta { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--gray-500, #6b7280); }
.sol-caret { transition: transform .15s; display: inline-block; }
.sol-caret--open { transform: rotate(180deg); }
.sol-fam-obs { margin: 0; padding: 0 12px 9px; font-size: 12px; color: var(--gray-500, #6b7280); }

.sol-integrantes { list-style: none; margin: 0; padding: 4px 12px 10px; display: flex; flex-direction: column; gap: 6px; }
.sol-integrante { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12.5px; }
.sol-int-main { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.sol-int-main strong { font-weight: 600; color: var(--gray-800, #1f2937); }
.sol-int-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.sol-int-doc { font-size: 11.5px; color: var(--gray-400, #9ca3af); white-space: nowrap; }
.sol-tag {
  font-size: 10.5px; padding: 1px 6px; border-radius: 999px;
  background: var(--gray-100, #f3f4f6); color: var(--gray-600, #4b5563);
}
.sol-tag--jefe { background: #dbeafe; color: #1d4ed8; }
.sol-tag--alerta { background: #fef3c7; color: #92400e; }

@media (max-width: 768px) {
  .sol-kpis { grid-template-columns: repeat(2, 1fr); }
}
</style>
