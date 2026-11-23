<script setup lang="ts">
import { ref } from 'vue'
import { ondApiUrl } from '../api/ond'
import { copiarTexto } from '../utils/copiar'

/* Botones "Copiar URL API" + "Abrir JSON" para gráficos y tarjetas KPI
   (las tablas ya los traen propios en su barra). */
const props = defineProps<{
  endpoint: string
  query?: () => Record<string, any>
}>()

const ok = ref(false)
let t: ReturnType<typeof setTimeout> | null = null

function url() { return ondApiUrl(props.endpoint, props.query ? props.query() : {}) }

async function copiar() {
  ok.value = await copiarTexto(url())
  if (t) clearTimeout(t)
  t = setTimeout(() => { ok.value = false }, 2200)
}

function abrir() { window.open(url(), '_blank', 'noopener') }
</script>

<template>
  <span class="api-bar">
    <transition name="apifb">
      <span v-if="ok" class="api-ok">✓ URL copiada</span>
    </transition>
    <button class="api-btn" @click="copiar" :title="url()">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      Copiar URL API
    </button>
    <button class="api-btn api-ico" @click="abrir" title="Abrir el JSON público de esta sección en una pestaña nueva">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      JSON
    </button>
  </span>
</template>

<style scoped>
.api-bar { display: inline-flex; align-items: center; gap: 6px; }
.api-btn { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; font-size: 11px; font-weight: 600; border: 1px solid var(--gray-200, #e2e8f0); border-radius: 7px; background: #fff; color: var(--gray-500, #64748b); cursor: pointer; transition: all .15s; }
.api-btn:hover { border-color: var(--primary-light, #2563EB); color: var(--primary-light, #2563EB); background: var(--primary-50, #EFF6FF); }
.api-ico { padding: 4px 7px; }
.api-ok { font-size: 11px; font-weight: 700; color: #047857; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 3px 9px; border-radius: 999px; }
.apifb-enter-active, .apifb-leave-active { transition: opacity .3s; }
.apifb-enter-from, .apifb-leave-to { opacity: 0; }
</style>
