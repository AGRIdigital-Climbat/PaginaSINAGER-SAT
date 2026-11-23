<script setup lang="ts">
import { computed } from 'vue'

interface FirmaBadge {
  clase: string
  label: string
  tooltip: string
}

const props = defineProps<{
  show: boolean
  url: string
  nombre?: string
  origen?: string
  tipo?: string
  meta?: string
  firma?: FirmaBadge | null
}>()

const emit = defineEmits<{ close: []; verFirma: [] }>()

const titulo = computed(() => props.nombre || 'Vista previa del documento')
const archivo = computed(() => {
  const n = (props.nombre || 'documento').trim()
  return n.toLowerCase().endsWith('.pdf') ? n : `${n}.pdf`
})
const esRida = computed(() => props.origen === 'rida')
const esDocPrecedente = computed(() => props.origen === 'doc_precedente' || props.origen === 'doc-precedente')
const origenClase = computed(() => (esRida.value ? 'es-rida' : esDocPrecedente.value ? 'es-doc' : 'es-edan'))
const origenTexto = computed(() => (esRida.value ? 'RIDA' : esDocPrecedente.value ? 'EDAN PRECEDENTE' : 'EDAN'))
const firmado = computed(() => props.firma?.clase === 'sig-ok')

function close() { emit('close') }
</script>

<template>
  <Transition name="rpdf">
    <div v-if="show" class="mi-modal-overlay" @click.self="close">
      <div class="mi-modal mi-modal--lg mi-modal--rpdf">
        <header class="rpdf-headwrap">
          <div class="rpdf-head">
            <div class="rpdf-id">
              <span v-if="origen" class="rpdf-chip" :class="origenClase">
                {{ origenTexto }}
              </span>
              <h3 class="rpdf-titulo" :title="titulo">{{ titulo }}</h3>
            </div>
            <div class="rpdf-acc">
              <button
                v-if="firmado"
                type="button"
                class="rpdf-btn rpdf-btn-firma"
                :title="firma?.tooltip || 'Ver todas las firmas digitales del documento'"
                @click="emit('verFirma')"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                Ver firmas
              </button>
              <a v-if="url" class="rpdf-btn" :href="url" :download="archivo" target="_blank" rel="noopener">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Descargar
              </a>
              <button class="rpdf-x" aria-label="Cerrar" @click="close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>

          <div class="rpdf-meta-row">
            <span v-if="tipo" class="rpdf-meta-item" :title="`Tipo documento: ${tipo}`">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              Tipo documento: {{ tipo }}
            </span>
            <span v-if="meta" class="rpdf-meta-item">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              {{ meta }}
            </span>
            <span
              v-if="firma"
              class="rpdf-chip rpdf-firma"
              :class="firmado ? 'sig-ok' : 'sig-none'"
              :title="firma.tooltip"
            >
              <svg v-if="firmado" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
              <svg v-else width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              {{ firma.label }}
            </span>
          </div>
        </header>

        <div class="mi-modal-body rpdf-body">
          <iframe v-if="url" :src="url" class="rpdf-iframe" :title="titulo"></iframe>
          <div v-else class="mi-empty">No se pudo cargar el documento.</div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.rpdf-enter-active, .rpdf-leave-active { transition: opacity 0.2s ease; }
.rpdf-enter-from, .rpdf-leave-to { opacity: 0; }

.mi-modal--rpdf {
  width: min(1200px, calc(100vw - 40px));
  height: 95vh;
  max-height: 95vh;
}

.rpdf-headwrap {
  flex: none;
  border-bottom: 1px solid var(--gray-200);
  background: linear-gradient(180deg, #ffffff 0%, #F8FAFC 100%);
}
.rpdf-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 16px 7px;
}
.rpdf-id { display: flex; align-items: center; gap: 10px; min-width: 0; }
.rpdf-titulo {
  margin: 0;
  font-size: 14.5px;
  font-weight: 800;
  color: #1E293B;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rpdf-acc { display: flex; align-items: center; gap: 8px; flex: none; }

.rpdf-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--gray-200);
  background: var(--white);
  color: #334155;
  font-size: 12px;
  font-weight: 700;
  font-family: inherit;
  text-decoration: none;
  cursor: pointer;
  transition: 0.15s;
}
.rpdf-btn:hover { background: #F1F5F9; border-color: var(--gray-300); }
.rpdf-btn-firma { color: #15803D; border-color: #BBF7D0; background: #F0FDF4; }
.rpdf-btn-firma:hover { background: #DCFCE7; border-color: #86EFAC; }
.rpdf-x {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  border: 0;
  background: transparent;
  color: var(--gray-500);
  cursor: pointer;
  transition: 0.15s;
}
.rpdf-x:hover { background: #F1F5F9; color: #1E293B; }

.rpdf-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 16px;
  padding: 0 16px 11px;
  font-size: 11.5px;
  color: var(--gray-500);
}
.rpdf-meta-item { display: inline-flex; align-items: center; gap: 6px; max-width: 420px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.rpdf-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  border: 1px solid;
}
.rpdf-chip.es-rida { background: #EAF3FB; color: #2980B9; border-color: #BFDCF2; }
.rpdf-chip.es-edan { background: #FFF3E9; color: #E67E22; border-color: #F6CFA9; }
.rpdf-chip.es-doc { background: #F0FDFA; color: #0D9488; border-color: #99F6E4; }
.rpdf-firma.sig-ok { background: #F0FDF4; color: #15803D; border-color: #BBF7D0; }
.rpdf-firma.sig-none { background: #F1F5F9; color: var(--gray-500); border-color: var(--gray-200); }

.rpdf-body {
  flex: 1;
  min-height: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.rpdf-iframe {
  flex: 1;
  width: 100%;
  border: 0;
  background: var(--gray-100);
}
</style>
