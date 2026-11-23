<template>
  <section id="metricas-motoria" ref="raiz" class="sec-metricas sec--banda-violeta">
    <div class="sec-in">
      <header class="sec-head" style="--ac: #6D28D9; --ac-soft: #F5F3FF">
        <span class="sec-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a4 4 0 014 4c0 .5-.1 1-.3 1.5A4 4 0 0119 12a4 4 0 01-1 2.6c.2.5.3 1 .3 1.4a4 4 0 01-6.3 3.3A4 4 0 019 22a4 4 0 01-4-4c0-.5.1-1 .3-1.4A4 4 0 014 12a4 4 0 012.3-3.6A4 4 0 016 6a4 4 0 016-3.9A4 4 0 0112 2z"/><circle cx="9" cy="10" r="1"/><circle cx="15" cy="10" r="1"/><path d="M9 15s1.2 1.5 3 1.5 3-1.5 3-1.5"/></svg>
        </span>
        <div>
          <span class="sec-kicker">MotorIA — Inteligencia sobre la información oficial</span>
          <h2>Consultas con IA sobre datos del Estado</h2>
          <p>El motor semántico indexa los documentos del Repositorio Nacional y responde con citas a la fuente. Su actividad real, en vivo:</p>
        </div>
      </header>

      <div v-if="cargado" class="tiles">
        <div class="tile">
          <span class="tile-num">{{ nf(val('documentos')) }}</span>
          <span class="tile-lbl">Documentos indexados</span>
          <span class="tile-sub">del Repositorio Nacional</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ nf(val('chunks')) }}</span>
          <span class="tile-lbl">Fragmentos vectorizados</span>
        </div>
        <div class="tile">
          <span class="tile-num">{{ nf(val('proveedores_llm')) }}</span>
          <span class="tile-lbl">Proveedores LLM activos</span>
        </div>
      </div>

      <div v-if="cargado" class="progs">
        <div class="prog">
          <div class="prog-top">
            <span class="prog-nom">Consultas de embeddings</span>
            <span class="prog-frac">{{ nf(val('uso_embeddings_exitoso')) }}/{{ nf(val('uso_embeddings')) }}</span>
          </div>
          <div class="prog-barra"><div class="prog-fill" :style="{ width: fills.emb + '%', background: '#15803D' }"></div></div>
          <div class="prog-cap">{{ pct('uso_embeddings') }} % exitosas · vectorización de documentos</div>
        </div>
        <div class="prog">
          <div class="prog-top">
            <span class="prog-nom">Consultas a modelos de lenguaje</span>
            <span class="prog-frac">{{ nf(val('uso_llm_exitoso')) }}/{{ nf(val('uso_llm')) }}</span>
          </div>
          <div class="prog-barra"><div class="prog-fill" :style="{ width: fills.llm + '%', background: pct('uso_llm') >= 50 ? '#15803D' : '#D97706' }"></div></div>
          <div class="prog-cap">{{ pct('uso_llm') }} % exitosas sobre el total registrado</div>
        </div>
      </div>

      <p class="g-note">MotorIA aún en despliegue: a medida que el país suba documentos, el conocimiento consultable crece solo.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick } from 'vue'
import { obtenerMotoriaResumen } from '../../api/publico'
import { nf, usarSeccionMetricas } from './metricas-core'

const raiz = ref<HTMLElement | null>(null)
const cargado = ref(false)
const datos = ref<Record<string, number>>({})
/* Barras: empiezan en 0 y se rellenan tras pintar, para que la transición
   CSS (1.2 s easeOutExpo) se vea subir el valor poco a poco. */
const fills = reactive({ emb: 0, llm: 0 })

const val = (llave: string) => datos.value[llave] ?? 0
/** % de éxito con divisor protegido (0 total → 0 %, no NaN). */
const pct = (base: string) => {
  const t = val(base)
  if (!t) return 0
  return Math.round((val(`${base}_exitoso`) / t) * 100)
}

usarSeccionMetricas(raiz, async () => {
  try {
    const res = await obtenerMotoriaResumen()
    datos.value = Object.fromEntries((res || []).map((x) => [x.llave, Number(x.cantidad) || 0]))
    cargado.value = true
    /* Dejar que la barra pinte con ancho 0 y luego transicionar al valor real
       (doble rAF para forzar el commit de estilos entre ambos estados). */
    await nextTick()
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fills.emb = pct('uso_embeddings')
      fills.llm = pct('uso_llm')
    }))
  } catch {
    /* API caída: la sección queda en silencio, el landing no se rompe */
  }
})
</script>
