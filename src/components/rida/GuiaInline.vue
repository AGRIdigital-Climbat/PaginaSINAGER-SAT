<template>
  <div class="gin" :style="{ '--gc': g.color, '--gc-soft': g.colorSoft }">
    <button type="button" class="gin-head" :aria-expanded="abierto" @click="toggle">
      <span class="gin-ic" v-html="g.icono"></span>
      <span class="gin-tit">Guía rápida · {{ g.nombre }}</span>
      <span class="gin-meta">{{ g.pasos.length }} pasos · motor de {{ niveles }} niveles</span>
      <span class="gin-chev" :class="{ abierta: abierto }">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>
      </span>
    </button>

    <div v-if="abierto" class="gin-body">
      <!-- Pasos: una línea -->
      <div class="gin-pasos">
        <template v-for="(p, i) in g.pasos" :key="i">
          <span v-if="i > 0" class="p-arrow">→</span>
          <span class="p-chip" :title="p.texto + (p.rol ? '\nRol: ' + p.rol : '')">
            <b>{{ i + 1 }}</b>{{ p.corto || p.texto }}
          </span>
        </template>
      </div>

      <!-- Documentos: una línea -->
      <div class="gin-docs" :title="docsDetalle + (enRepoNombres ? '\n\nYa en repositorio: ' + enRepoNombres : '')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
        <template v-if="motor === 'RESPUESTA_INMEDIATA'">
          <span>Instancia 1: <strong>«Evento adverso»</strong> (se registra en el expediente, sin PDFs).</span>
        </template>
        <template v-else-if="docs.length">
          <span>Documentos (instancia 1): <strong>{{ docs.length }}</strong> — {{ docs[0]?.nombre }}<template v-if="docs.length > 1">, +{{ docs.length - 1 }} más</template><template v-if="enRepoCount > 0"> · <strong>{{ enRepoCount }} ya en repositorio</strong></template></span>
        </template>
        <template v-else-if="cargandoDocs">
          <span>Consultando documentos…</span>
        </template>
        <template v-else>
          <span>Documentación según catálogo vigente.</span>
        </template>
      </div>

      <!-- Nota: una línea -->
      <div class="gin-foot">
        <span>Iniciar (subir y enviar) se hace desde el evento RIDA; aquí sigue el avance.</span>
        <router-link class="gin-link" to="/sinagersat/rida/eventos">Ir a eventos →</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { GUIAS, CADENAS_RIDA, descPara, FALLBACK_DOCS, repoDocsDeEvento, repoDocParaRequisito } from '../../utils/guiaRida'
import type { MotorGuia } from '../../utils/guiaRida'
import { solicitudesService } from '../../api/solicitudes'

const props = defineProps<{ motor: MotorGuia; idEventoRida?: number | null }>()

const g = computed(() => GUIAS[props.motor])
const niveles = computed(() => (CADENAS_RIDA[props.motor] || []).length)

const abierto = ref(localStorage.getItem('guia_rida_' + props.motor) === '1')
function toggle() {
  abierto.value = !abierto.value
  localStorage.setItem('guia_rida_' + props.motor, abierto.value ? '1' : '0')
}

const docs = ref<{ nombre: string; desc: string; tipo: number | null }[]>([])
const repoDocs = ref<any[]>([])
const cargandoDocs = ref(false)
let cargados = false

const enRepoCount = computed(() => docs.value.filter((d) => repoDocParaRequisito({ idTipoDocumento: d.tipo }, repoDocs.value)).length)
const enRepoNombres = computed(() => docs.value
  .filter((d) => repoDocParaRequisito({ idTipoDocumento: d.tipo }, repoDocs.value))
  .map((d) => d.nombre)
  .join(', '))

const docsDetalle = computed(() =>
  docs.value.map((d, i) => `${i + 1}. ${d.nombre} — ${d.desc}`).join('\n')
)

watch(abierto, async (ab) => {
  if (!ab || cargados || docs.value.length) return
  cargandoDocs.value = true
  cargados = true
  try {
    const reqs = await solicitudesService.requisitos(g.value.idModalidad)
    const api = reqs.filter((x: any) => x.esDocumento && Number(x.instancia) === 1)
    docs.value = (api.length
      ? api.map((x: any) => ({ nombre: x.nombrePaso, desc: descPara(x.nombrePaso), tipo: x.idTipoDocumento ?? null }))
      : FALLBACK_DOCS[props.motor].map((d) => ({ nombre: d.nombre, desc: d.desc, tipo: null })).map((d) => ({ nombre: d.nombre, desc: d.desc, tipo: null })))
    if (props.idEventoRida) {
      repoDocs.value = await repoDocsDeEvento(props.idEventoRida, null)
    }
  } catch {
    docs.value = FALLBACK_DOCS[props.motor].map((d) => ({ nombre: d.nombre, desc: d.desc, tipo: null }))
  } finally {
    cargandoDocs.value = false
  }
}, { immediate: true })
</script>

<style scoped>
.gin { border: 1px solid var(--gray-200); border-radius: 9px; background: var(--white); overflow: hidden; }
.gin-head {
  display: flex; align-items: center; gap: 9px; width: 100%;
  padding: 8px 12px; cursor: pointer; text-align: left;
  border: 0; background: var(--gc-soft);
}
.gin-head:hover { filter: brightness(0.985); }
.gin-ic { display: inline-flex; color: var(--gc); flex-shrink: 0; }
.gin-ic :deep(svg) { width: 17px; height: 17px; }
.gin-tit { font-size: 12px; font-weight: 800; color: var(--gray-800); white-space: nowrap; }
.gin-meta { font-size: 11px; color: var(--gray-500); flex: 1; }
.gin-chev { color: var(--gray-500); transition: transform .18s; flex-shrink: 0; }
.gin-chev.abierta { transform: rotate(180deg); }

.gin-body { padding: 9px 12px 10px; border-top: 1px solid var(--gray-200); display: flex; flex-direction: column; gap: 7px; }

.gin-pasos { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.p-arrow { color: var(--gray-300); font-size: 10px; }
.p-chip {
  display: inline-flex; align-items: center; gap: 5px; cursor: help;
  font-size: 11px; font-weight: 600; color: var(--gray-700);
  padding: 3px 9px; border-radius: 999px;
  background: var(--gray-50); border: 1px solid var(--gray-200);
}
.p-chip b {
  width: 14px; height: 14px; border-radius: 50%; font-size: 9px; font-weight: 800;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--gc); color: #fff;
}

.gin-docs {
  display: flex; align-items: center; gap: 7px; cursor: help;
  font-size: 11.5px; color: var(--gray-600);
  padding: 5px 9px; border-radius: 7px; background: var(--gray-50);
  overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.gin-docs svg { color: var(--gc); flex-shrink: 0; }

.gin-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  font-size: 11px; color: var(--gray-500);
}
.gin-link { font-weight: 700; color: var(--gc); text-decoration: none; white-space: nowrap; }
.gin-link:hover { text-decoration: underline; }
</style>
